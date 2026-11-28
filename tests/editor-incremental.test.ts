import { describe, expect, it } from 'vitest';
import { appendedNodes, classifyEdit, countedRun, lookKey, randomAfter, resumeRun, runKey, type CountedRun } from '../lab/editor/incremental';
import { buildPlaybackTracks, continueTracks, getOrComputeFrameMesh, relookTracks } from '../lab/editor/playback';
import { meshVoxels } from '../src/mj/mesh';
import { compileMjx, type MjxModel } from '../src/mj/model';
import { randomFor } from '../src/mj/random';
import type { Semantics } from '../src/mj/random';
import type { Vec3 } from '../src/mj/engine';

// What the editor redoes after an edit (T519): an edit that touches only the look of the palette keeps the run, and nodes written at the
// end take the run up from where it ended, with the grid of the whole run, voxel for voxel, wherever the classification allows it.

interface Opts {
  files?: Record<string, string>;
  size?: Vec3;
  semantics?: Semantics;
}
// Written when a program that did not say its semantics ran under ours: from the contract 0.11 (T533, ADR-0278) the default is the
// original's, so what these tests mean by saying none is said here.
const compile = (xml: string, o: Opts = {}): MjxModel =>
  compileMjx(xml, { ...(o.files ? { files: o.files } : {}), ...(o.size ? { size: o.size } : {}), semantics: o.semantics ?? 'ours' });

const classify = (before: string, after: string, o: Opts = {}, seed = 1, finished = true) =>
  classifyEdit({ model: compile(before, o), seed, finished }, { model: compile(after, o), seed });

const letters = (r: CountedRun) => Array.from(r.grid.cells, (c) => r.grid.alphabet[c]).join('');

/** The run of `after` taken up from the end of the run of `before`, against the whole run of `after`, seed by seed. */
function resumesLikeWholeRun(before: string, after: string, o: Opts = {}, seeds = [1, 2, 3, 4, 5]) {
  const b = compile(before, o);
  const a = compile(after, o);
  let moved = 0;
  for (const seed of seeds) {
    const held = countedRun(b, seed, { snapshots: 4 });
    expect(held.finished, `seme ${seed}: la corsa di prima finisce`).toBe(true);
    const cls = classifyEdit({ model: b, seed, finished: held.finished }, { model: a, seed });
    expect(cls.kind, `seme ${seed}: ${cls.why}`).toBe('append');
    const whole = countedRun(a, seed);
    const resumed = resumeRun(a, cls.tail!, { grid: held.grid, draws: held.draws, steps: held.steps, unused: held.unused ?? [] }, seed, { snapshots: 4 });
    expect([resumed.grid.X, resumed.grid.Y, resumed.grid.Z], `seme ${seed}`).toEqual([whole.grid.X, whole.grid.Y, whole.grid.Z]);
    expect(resumed.grid.alphabet, `seme ${seed}`).toEqual(whole.grid.alphabet);
    expect(letters(resumed), `seme ${seed}: voxel per voxel`).toBe(letters(whole));
    expect(Buffer.from(resumed.grid.cells).equals(Buffer.from(whole.grid.cells)), `seme ${seed}: i codici`).toBe(true);
    // The generator ends where the whole run's does: what follows would draw the same numbers too.
    expect(resumed.draws, `seme ${seed}: le estrazioni`).toBe(whole.draws);
    expect(resumed.finished).toBe(whole.finished);
    // The frames of the nodes written come after those held.
    for (const s of resumed.snapshots ?? []) expect(s.step).toBeGreaterThan(held.steps - 1);
    if (letters(resumed) !== Array.from(held.grid.cells, (c) => held.grid.alphabet[c]).join('') || resumed.grid.X !== held.grid.X) moved++;
  }
  // The nodes written did something: the test is not of a run that stands still.
  expect(moved).toBeGreaterThan(0);
}

const DAMA = `<tileset values="BXY">
  <tiles><tile name="X">X</tile><tile name="Y" weight="3">Y</tile></tiles>
  <neighbors>
    <neighbor left="X" right="X"/><neighbor left="Y" right="Y"/>
    <neighbor top="X" bottom="X"/><neighbor top="Y" bottom="Y"/>
  </neighbors>
</tileset>`;

const GROW = `<one in="B" out="R" steps="12"/><all in="RB" out="*G" steps="2"/>`;

describe("la modifica dell'editor, classificata (T519)", () => {
  const base = `<sequence values="BRGW" size="20 20 1">${GROW}<color symbol="R" value="aa2222"/></sequence>`;

  it("colori, vetro, luce, nascosto e nome sono solo l'aspetto: la corsa resta", () => {
    for (const color of ['<color symbol="R" value="22aa22"/>', '<color symbol="R" value="aa2222" alpha="0.4"/>', '<color symbol="R" value="aa2222" glow="True"/>', '<color symbol="R" value="aa2222" hidden="True"/>', '<color symbol="R" value="aa2222" name="vetro"/>']) {
      const after = base.replace('<color symbol="R" value="aa2222"/>', color);
      const c = classify(base, after);
      expect(c, color).toMatchObject({ kind: 'look', look: true });
      // The same key, the same grid.
      expect(letters(countedRun(compile(after), 3))).toBe(letters(countedRun(compile(base), 3)));
    }
  });

  it('un commento, gli spazi, un colore per una lettera che nessuno scrive non cambiano niente', () => {
    expect(classify(base, base.replace('<one', '<!-- cresce -->\n  <one'))).toMatchObject({ kind: 'same' });
    expect(classify(base, base.replace('<one in="B"', '<one   in="B"'))).toMatchObject({ kind: 'same' });
    expect(classify(base, base.replace('</sequence>', '<color symbol="Q" value="123456"/></sequence>'))).toMatchObject({ kind: 'same' });
  });

  it('una regola, il seme, la scatola cambiati rifanno tutto', () => {
    expect(classify(base, base.replace('steps="12"', 'steps="13"')).kind).toBe('full');
    expect(classifyEdit({ model: compile(base), seed: 1, finished: true }, { model: compile(base), seed: 2 })).toMatchObject({ kind: 'full', why: 'il seme è cambiato' });
    expect(classify(base, base.replace('size="20 20 1"', 'size="21 20 1"')).kind).toBe('full');
    expect(classify(base, base.replace('values="BRGW"', 'values="BRGWQ"')).kind).toBe('full');
  });

  it('un nodo in fondo è una ripresa, uno nel mezzo no', () => {
    const tail = base.replace('<color', '<one in="B" out="W" steps="5"/><color');
    const c = classify(base, tail);
    expect(c).toMatchObject({ kind: 'append', look: false });
    expect(c.tail).toEqual([{ type: 'one', rules: [{ in: '.', out: 'W' }], steps: 5, symmetry: 'all' }].map((n) => expect.objectContaining({ type: n.type, steps: n.steps })));
    expect(classify(base, base.replace('<all', '<one in="B" out="W" steps="5"/><all')).kind).toBe('full');
    // A new colour too: the run goes on, the meshes of the frames kept are out of date.
    expect(classify(base, tail.replace('aa2222', '2222aa'))).toMatchObject({ kind: 'append', look: true });
  });

  it('una corsa di prima non finita non si riprende', () => {
    expect(classify(base, base.replace('<color', '<one in="B" out="W" steps="5"/><color'), {}, 1, false)).toMatchObject({ kind: 'full', why: 'la corsa di prima non era finita' });
  });

  it('dentro un markov o dopo una wfc che può saltare i suoi nodi non si riprende', () => {
    const markov = `<sequence values="BRW" size="12 12 1"><one in="B" out="R" steps="3"/><markov><one in="RB" out="RR" steps="9"/></markov></sequence>`;
    expect(classify(markov, markov.replace('</markov>', '<one in="B" out="W" steps="2"/></markov>')).kind).toBe('full');
    const files = { 'dama.xml': DAMA };
    const wfc = `<sequence values="BW"><all in="B" out="W"/><wfc values="BXY" tileset="dama"><rule in="W" out="X|Y"/></wfc></sequence>`;
    const c = classify(wfc, wfc.replace('</wfc>', '<one in="X" out="Y" steps="2"/></wfc>'), { files, size: [4, 4, 1] });
    expect(c).toMatchObject({ kind: 'full' });
    expect(c.why).toMatch(/wfc/);
  });

  it('con la semantica di MarkovJunior solo in fondo alla radice, e senza map né wfc', () => {
    const mj: Opts = { semantics: 'mj' };
    const nested = `<sequence values="BRW" size="12 12 1"><one in="B" out="R" steps="3"/><sequence><one in="RB" out="RR" steps="4"/></sequence></sequence>`;
    expect(classify(nested, nested.replace('</sequence></sequence>', '<one in="B" out="W" steps="2"/></sequence></sequence>'), mj).kind).toBe('full');
    // The same edit under ours goes on.
    expect(classify(nested, nested.replace('</sequence></sequence>', '<one in="B" out="W" steps="2"/></sequence></sequence>')).kind).toBe('append');
    const mapped = `<sequence values="BW" size="4 4 1"><one in="B" out="W" steps="3"/><map scale="2 2 1" values="BWR"><rule in="W" out="RR/RR"/><rule in="B" out="BB/BB"/></map></sequence>`;
    expect(classify(mapped, mapped.replace('</map>', '</map><one in="B" out="R" steps="2"/>'), mj).kind).toBe('full');
    expect(classify(mapped, mapped.replace('</map>', '</map><one in="B" out="R" steps="2"/>')).kind).toBe('append');
  });

  it('dove stanno i nodi nuovi: in fondo al ramo di destra, anche dentro una map', () => {
    const m = compile(`<sequence values="BW" size="4 4 1"><one in="B" out="W" steps="3"/><map scale="2 2 1" values="BWR"><rule in="W" out="RR/RR"/><rule in="B" out="BB/BB"/></map></sequence>`);
    const inside = compile(`<sequence values="BW" size="4 4 1"><one in="B" out="W" steps="3"/><map scale="2 2 1" values="BWR"><rule in="W" out="RR/RR"/><rule in="B" out="BB/BB"/><one in="B" out="R" steps="2"/></map></sequence>`);
    const found = appendedNodes(m.program.program, inside.program.program);
    expect(found?.path.map((s) => s.grid === true)).toEqual([false, true]);
    expect(found?.tail.map((n) => n.type)).toEqual(['one']);
    expect(appendedNodes(m.program.program, m.program.program)).toBeUndefined();
  });

  it('la chiave della corsa tiene le lettere in ordine, quella dell’aspetto i colori', () => {
    const a = compile(base);
    const b = compile(base.replace('aa2222', '2222aa'));
    expect(runKey(a)).toBe(runKey(b));
    expect(lookKey(a)).not.toBe(lookKey(b));
  });
});

describe('la corsa ripresa dalla fine è la corsa intera, voxel per voxel (T519)', () => {
  it('il generatore riportato al punto dà gli stessi numeri', () => {
    for (const semantics of [undefined, 'mj'] as const) {
      const a = randomFor(semantics, 77);
      for (let i = 0; i < 1000; i++) (i % 3 === 0 ? a.next() : i % 3 === 1 ? a.int(17) : a.seed());
      const b = randomAfter(semantics, 77, 1000);
      for (let i = 0; i < 50; i++) expect(b.int(1000)).toBe(a.int(1000));
      expect(b.draws).toBe(1050);
    }
  });

  it('one, all, prl con p in fondo alla radice', () => {
    resumesLikeWholeRun(`<sequence values="BRGW" size="20 20 1">${GROW}</sequence>`, `<sequence values="BRGW" size="20 20 1">${GROW}<one in="B" out="W" steps="25"/><prl in="G" out="W" p="0.4"/><all in="WB" out="*R" steps="1"/></sequence>`);
  });

  it('dopo un markov che ha finito', () => {
    const before = `<sequence values="BRW" size="16 16 1"><one in="B" out="R" steps="3"/><markov><one in="RB" out="RR" steps="40"/><all in="RRB" out="**W" steps="2"/></markov></sequence>`;
    resumesLikeWholeRun(before, before.replace('</markov></sequence>', '</markov><one in="R" out="W" steps="10"/></sequence>'));
  });

  it('in una sequenza dentro la radice', () => {
    const before = `<sequence values="BRW" size="16 16 1"><one in="B" out="R" steps="3"/><sequence><one in="RB" out="RR" steps="12"/></sequence></sequence>`;
    resumesLikeWholeRun(before, before.replace('</sequence></sequence>', '<one in="B" out="W" steps="9"/></sequence></sequence>'));
  });

  it('dentro una map, dopo la map, e in una map che non aveva nodi', () => {
    const map = (inner: string, after = '') =>
      `<sequence values="BW" size="6 6 1"><one in="B" out="W" steps="5"/><map scale="3 3 1" values="BWR"><rule in="W" out="WWW/WRW/WWW"/><rule in="B" out="BBB/BBB/BBB"/>${inner}</map>${after}</sequence>`;
    const nodes = '<one in="RW" out="RR" steps="6"/>';
    resumesLikeWholeRun(map(nodes), map(nodes + '<all in="RB" out="*W" steps="1"/>'));
    resumesLikeWholeRun(map(nodes), map(nodes, '<one in="B" out="R" steps="7"/>'));
    resumesLikeWholeRun(map(''), map('<one in="B" out="R" steps="7"/>'));
  });

  it('in 3D', () => {
    const before = `<sequence values="BRGW" size="10 10 8"><one in="B" out="R" steps="30"/><all in="R B" out="* G" steps="2"/></sequence>`;
    resumesLikeWholeRun(before, before.replace('</sequence>', '<one in="B" out="W" steps="40"/><prl in="G" out="W" p="0.3"/></sequence>'));
  });

  it('un path, coi suoi numeri presi dal generatore della corsa', () => {
    const before = `<sequence values="BRGW" size="20 20 1"><one in="B" out="R" steps="1"/><one in="B" out="G" steps="1"/></sequence>`;
    resumesLikeWholeRun(before, before.replace('</sequence>', '<path from="R" to="G" on="B" color="W"/><path from="G" to="R" on="B" color="W" inertia="True"/></sequence>'));
  });

  it('dopo una wfc, una convchain, un field e i pezzi', () => {
    const files = { 'dama.xml': DAMA, 'campione.txt': '#1#2#1#2/#2#1#2#1/#1#2#1#2/#2#1#2#1' };
    const wfc = `<sequence values="BW"><all in="B" out="W"/><wfc values="BXY" tileset="dama"><rule in="W" out="X|Y"/></wfc><one in="B" out="W" steps="1"/></sequence>`;
    // After the wave at the root: ours goes on after it. Written after a node that follows it, the wave is not on the way.
    resumesLikeWholeRun(wfc, wfc.replace('</sequence>', '<one in="[XY]" out="W" steps="3"/></sequence>'), { files, size: [5, 5, 1] });
    const chain = `<sequence values="B#1#2W" size="12 12 1"><color symbol="#1" value="000000"/><color symbol="#2" value="ffffff"/><convchain sample="campione" n="2" on="B" black="#1" white="#2" steps="2"/></sequence>`;
    resumesLikeWholeRun(chain, chain.replace('</sequence>', '<one in="#1" out="W" steps="6"/></sequence>'), { files });
    const field = `<sequence values="BRGW" size="12 12 1"><one in="B" out="R" steps="1"/><one in="B" out="G" steps="1"/><one in="RB" out="RR" steps="5"><field for="R" to="G" on="B"/></one></sequence>`;
    resumesLikeWholeRun(field, field.replace('</one></sequence>', '</one><one in="RB" out="RW" steps="6"><field for="R" to="G" on="BW"/></one></sequence>'));
    const pieces = `<sequence values="BRW" size="32 32 1"><one in="B" out="R" steps="6"/><pieces piece="8" margin="2"><all in="RB" out="RR" steps="2"/></pieces></sequence>`;
    resumesLikeWholeRun(pieces, pieces.replace('</pieces></sequence>', '</pieces><one in="B" out="W" steps="10"/></sequence>'));
  });

  it('con la semantica di MarkovJunior in fondo alla radice, anche dopo un markov che ricomincia', () => {
    // The markov and the sequence inside are asked again once done, their `steps` counted anew (T528): they go on until they find nothing.
    const before = `<sequence values="BRGW" size="16 16 1"><one in="B" out="R" steps="8"/><markov><all in="RB" out="RG" steps="2"/></markov><sequence><all in="RG" out="RR" steps="1"/></sequence></sequence>`;
    resumesLikeWholeRun(before, before.replace(/<\/sequence>$/, '<one in="B" out="W" steps="20"/><all in="WB" out="*R" steps="1"/></sequence>'), { semantics: 'mj' });
  });
});

describe('dove la classificazione dice di rifare tutto, la ripresa darebbe un’altra griglia (T519)', () => {
  /** Whether the run taken up anyway differs from the whole run for some seed. */
  function differs(before: string, after: string, o: Opts = {}): boolean {
    const b = compile(before, o);
    const a = compile(after, o);
    const tail = appendedNodes(b.program.program, a.program.program)?.tail;
    expect(tail).toBeDefined();
    return [1, 2, 3, 4, 5, 6].some((seed) => {
      const held = countedRun(b, seed);
      const resumed = resumeRun(a, tail!, { grid: held.grid, draws: held.draws, steps: held.steps, unused: [] }, seed);
      return letters(resumed) !== letters(countedRun(a, seed));
    });
  }

  it('in fondo a un markov, che ricomincia dal primo figlio', () => {
    const markov = `<sequence values="BRW" size="12 12 1"><one in="B" out="R" steps="3"/><markov><one in="RB" out="RR" steps="9"/></markov></sequence>`;
    const after = markov.replace('</markov>', '<one in="B" out="W" steps="2"/></markov>');
    expect(classify(markov, after).kind).toBe('full');
    expect(differs(markov, after)).toBe(true);
  });

  it('con la semantica di MarkovJunior in una sequenza dentro la radice, che finita ricomincia coi figli', () => {
    const nested = `<sequence values="BRW" size="12 12 1"><one in="B" out="R" steps="3"/><sequence><one in="RB" out="RR" steps="4"/></sequence></sequence>`;
    const after = nested.replace('</sequence></sequence>', '<one in="R" out="W" steps="2"/></sequence></sequence>');
    expect(classify(nested, after, { semantics: 'mj' }).kind).toBe('full');
    expect(differs(nested, after, { semantics: 'mj' })).toBe(true);
  });
});

describe('i fotogrammi tenuti, ridipinti o continuati (T519)', () => {
  const xml = `<sequence values="BRGW" size="12 12 1">${GROW}<color symbol="R" value="aa2222"/></sequence>
<animation name="battito" frames="3"><prl in="R" out="W" p="0.5" steps="1"/></animation>
<action name="spegni"><all in="G" out="W"/></action>`;

  it('il fotogramma finale è la griglia finale con la sua mesh, una volta sola', () => {
    const m = compile(xml);
    const r = countedRun(m, 2, { snapshots: 6 });
    const mesh = meshVoxels(r.grid, m.program.palette, { vpt: 20 });
    const tracks = buildPlaybackTracks(m, r.grid, m.program.palette, 2, 20, r.snapshots, true, mesh);
    const gen = tracks.find((t) => t.kind === 'generation')!;
    const last = gen.frames[gen.frames.length - 1];
    expect(last.grid.cells).toBe(r.grid.cells);
    expect(last.mesh).toBe(mesh);
    expect(last.label).toContain('Completato');
    // No frame after it with the same grid.
    expect(gen.frames.filter((f) => f.label.includes('Completato'))).toHaveLength(1);
    expect(tracks.find((t) => t.kind === 'animation')!.frames[0].mesh).toBe(mesh);
    expect(tracks.find((t) => t.kind === 'action')!.frames[0].mesh).toBe(mesh);
  });

  it("un altro aspetto: la mesh nuova sui fotogrammi che sono la griglia finale, gli altri ridisegnati quando si mostrano", () => {
    const m = compile(xml);
    const r = countedRun(m, 2, { snapshots: 6 });
    const tracks = buildPlaybackTracks(m, r.grid, m.program.palette, 2, 20, r.snapshots, true, meshVoxels(r.grid, m.program.palette, { vpt: 20 }));
    const other = compile(xml.replace('<color symbol="R" value="aa2222"/>', '<color symbol="R" value="aa2222" hidden="True"/>'));
    const mesh = meshVoxels(r.grid, other.program.palette, { vpt: 20 });
    const again = relookTracks(tracks, mesh, 7);
    const gen = again.find((t) => t.kind === 'generation')!;
    expect(gen.frames[gen.frames.length - 1]).toMatchObject({ mesh, grid: { solidCount: 7, cells: r.grid.cells } });
    expect(gen.frames.slice(0, -1).every((f) => f.mesh === undefined && f.grid.solidCount < 0)).toBe(true);
    expect(again.find((t) => t.kind === 'animation')!.frames[0].mesh).toBe(mesh);
    // Shown, a frame takes the mesh and the count of the new look: the hidden red is not counted.
    const first = gen.frames[1];
    getOrComputeFrameMesh(first, other.program.palette, 20);
    expect(first.grid.solidCount).toBe(Array.from(first.grid.cells).filter((c) => c !== 0 && first.grid.alphabet[c] !== 'R').length);
    // The tracks held are not touched.
    expect(tracks.find((t) => t.kind === 'generation')!.frames[1].mesh).toBeDefined();
  });

  it('una corsa ripresa continua la generazione dai fotogrammi tenuti', () => {
    const before = compile(xml);
    const after = compile(xml.replace('<color', '<one in="B" out="W" steps="9"/><color'));
    const held = countedRun(before, 3, { snapshots: 4 });
    const heldTracks = buildPlaybackTracks(before, held.grid, before.program.palette, 3, 20, held.snapshots, true);
    const cls = classifyEdit({ model: before, seed: 3, finished: true }, { model: after, seed: 3 });
    const r = resumeRun(after, cls.tail!, { grid: held.grid, draws: held.draws, steps: held.steps, unused: [] }, 3, { snapshots: 4 });
    const tail = buildPlaybackTracks(after, r.grid, after.program.palette, 3, 20, r.snapshots, true);
    const tracks = continueTracks(heldTracks, tail, false);
    const gen = tracks.find((t) => t.kind === 'generation')!;
    const was = heldTracks.find((t) => t.kind === 'generation')!.frames;
    expect(gen.frames.slice(0, was.length).map((f) => f.mesh)).toEqual(was.map((f) => f.mesh));
    expect(gen.frames.map((f) => f.index)).toEqual(gen.frames.map((_, i) => i));
    expect(gen.frames.map((f) => f.step)).toEqual([...gen.frames.map((f) => f.step)].sort((a, b) => a - b));
    expect(gen.frames[gen.frames.length - 1]).toMatchObject({ label: `Passo ${r.steps} (Completato)` });
    expect(gen.frames[gen.frames.length - 1].grid.cells).toBe(r.grid.cells);
    expect(gen.frames.filter((f) => f.label.includes('Completato'))).toHaveLength(1);
    // The animation is of the new grid.
    expect(tracks.find((t) => t.kind === 'animation')).toBe(tail.find((t) => t.kind === 'animation'));
    // Nodes written that did nothing: the last frame is still the grid held, once.
    const idle = compile(xml.replace('<color', '<one in="Q" out="W"/><color'));
    const c2 = classifyEdit({ model: before, seed: 3, finished: true }, { model: idle, seed: 3 });
    expect(c2.kind).toBe('append');
    const r2 = resumeRun(idle, c2.tail!, { grid: held.grid, draws: held.draws, steps: held.steps, unused: [] }, 3, { snapshots: 4 });
    const t2 = continueTracks(heldTracks, buildPlaybackTracks(idle, r2.grid, idle.program.palette, 3, 20, r2.snapshots, true), true);
    const g2 = t2.find((t) => t.kind === 'generation')!;
    expect(g2.frames).toHaveLength(was.length);
    expect(g2.frames[g2.frames.length - 1].mesh).toBeDefined();
  });
});

describe('i passi dei fotogrammi ripresi (T519)', () => {
  it("vanno avanti dall'ultimo fotogramma tenuto, non dai passi dei pezzi", () => {
    const xml = `<sequence values="BRW" size="32 32 1"><one in="B" out="R" steps="6"/><pieces piece="8" margin="2"><all in="RB" out="RR" steps="2"/></pieces></sequence>`;
    const before = compile(xml);
    const after = compile(xml.replace('</pieces></sequence>', '</pieces><one in="B" out="W" steps="10"/></sequence>'));
    const held = countedRun(before, 1, { snapshots: 4 });
    const last = held.snapshots![held.snapshots!.length - 1].step;
    // The steps reported count the pieces' too: the frames do not.
    expect(held.steps).toBeGreaterThan(last);
    const cls = classifyEdit({ model: before, seed: 1, finished: true }, { model: after, seed: 1 });
    const r = resumeRun(after, cls.tail!, { grid: held.grid, draws: held.draws, steps: held.steps, frameStep: last, unused: [] }, 1, { snapshots: 4 });
    const steps = r.snapshots!.map((s) => s.step);
    expect(steps[0]).toBeGreaterThan(last);
    expect(steps[steps.length - 1]).toBe(last + 10);
  });
});
