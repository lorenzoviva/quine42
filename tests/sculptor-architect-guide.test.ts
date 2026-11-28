// The guide of T469 (S3 of T458 § 5) in the Sculptor's prompt: the loops in the core and in the architect's prompt, the textures with
// `<convchain>` (and what a `<wfc>` is not for), the cellar, the Gargantuan's full scale in pieces with the rule of the margin; `path longest`
// and `(xyz+)` for the landscaper, the translucent letters for the joiner and the mason. The pieces of program the prompt shows are taken
// from it and run: they do what the prompt says they do. Since T535 (A1-10 of T500) the prompt teaches the semantics of the original, on
// since the contract 0.11 (ADR-0278): a sequence or a markov inside a node is a loop, `p` is a coin in a `prl` only, `path` runs again while a
// start reaches a goal, a map's nodes are its children and end the run; the idioms run here on the aligned engine (`semantics: 'mj'`, the
// default), and the ones that only the original reads so are run under our semantics of before too, to show they would not hold there.

import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { filesOf, sculptorRole, sculptorSection } from '../src/kernel/agents/sculptor';
import { WORLD_NODE_LIMITS } from '../src/kernel/validator';
import { run, type Grid3, type GridLimits } from '../src/mj/engine';
import { compileMjx } from '../src/mj/model';
import { FORM_LIMITS, FORM_PIECES, runMjx } from '../src/mj/run';
import { boxOf, classOf } from '../src/mj/classes';

const architect = sculptorRole(bundledFiles, 'architect');
const core = sculptorRole(bundledFiles, 'landscaper');
/** A section of the architect's prompt, from its title to the next. */
function section(title: string): string {
  const at = architect.indexOf(`## ${title}`);
  expect(at, title).toBeGreaterThanOrEqual(0);
  const next = architect.indexOf('\n## ', at + 3);
  return architect.slice(at, next < 0 ? undefined : next);
}
/** The letters of a layer of a grid (the empty cell `B`). */
const layer = (g: Grid3, z = 0) => Array.from(g.cells.subarray(z * g.X * g.Y, (z + 1) * g.X * g.Y), (c) => (c === 0 ? 'B' : g.alphabet[c])).join('');
const count = (s: string, ch: string) => [...s].filter((c) => c === ch).length;

describe('la guida di T469 nel prompt dello Scultore', () => {
  it('il nucleo insegna il ciclo, la map frazionaria e clear, a ogni mestiere e alle azioni, con la semantica dell’originale', () => {
    for (const text of [core, sculptorRole(bundledFiles, 'actions')]) {
      expect(text).toContain('run as the original runs them');
      expect(text).toContain('Loops: `<markov>` asks its children from the first at every step');
      expect(text).toContain('Inside a node it is a loop');
      expect(text).toContain('`<markov><sequence>…</sequence></markov>` repeats');
      expect(text).toContain('`p` is a coin in a `prl` only, a `one` never reads it');
      expect(text).toContain('what follows a `map` never runs');
      expect(text).toContain('<markov><one in="S[RT]" out="s*" symmetry="(xyz)"/><path …/></markov>');
      expect(text).toContain('Ready shapes are anchors, never the body');
      // The flow of before is gone: the last child that starts all again, `p` as a weight.
      expect(text).not.toContain('when the LAST one works');
      expect(text).not.toContain('p="weight"');
    }
    expect(core).toContain('Shapes and `all` alone give the same model at every seed');
    expect(core).toContain('scale="1/3 1/3 1"');
    expect(core).toContain('clear="False"');
  });

  it("l'Architetto porta i cicli, le trame con convchain e la wfc, la cantina e i pezzi con la regola del margine", () => {
    const loops = section('Loops: grow until a mark stops it');
    expect(loops).toContain('then is asked again from its first child, until');
    expect(loops).toContain('<prl in="C" out="e" p="0.5" steps="1"/>');
    expect(loops).not.toContain('LAST');
    const method = section('The method: three levels, one program');
    expect(method).toContain('never inside a\n`<sequence>`');
    expect(/```xml\n([\s\S]*?)```/.exec(method)![1].match(/<sequence/g)).toHaveLength(1);
    const textures = section('Textures: `<convchain>` on the plan');
    expect(textures).toContain('<sample>');
    expect(textures).toContain('65 536 cells');
    expect(textures).toContain('A `<wfc>` makes a grid of its own');
    const cellar = section('Under the ground: a cellar');
    expect(cellar).toContain('<import file="part-cellar"/>');
    expect(cellar).toContain('a body walking down from the door');
    const pieces = section("A Gargantuan's full scale in pieces");
    expect(pieces).toContain('<pieces piece="125" margin="24">');
    expect(pieces).toContain('reaches no farther than the margin gives the whole grid, voxel by voxel');
    expect(pieces).toContain('part-battlements counts from the corners');
  });

  it('le sezioni: path longest e (xyz+) al Paesaggista, le lettere traslucide al Mobiliere e al Capomastro, a nessun altro', () => {
    const landscaper = sculptorSection(bundledFiles, 'landscaper');
    expect(landscaper).toContain('longest="True"');
    expect(landscaper).toContain('symmetry="(xyz+)"');
    for (const s of ['joiner', 'mason'] as const) expect(sculptorSection(bundledFiles, s), s).toMatch(/alpha="0\.4"/);
    for (const s of ['landscaper', 'tailor', 'figurist', 'coachbuilder'] as const) expect(sculptorSection(bundledFiles, s), s).not.toContain('alpha=');
    for (const s of ['joiner', 'tailor', 'figurist', 'mason', 'coachbuilder'] as const) expect(sculptorSection(bundledFiles, s), s).not.toContain('longest=');
  });

  it('il ciclo del mastio del prompt gira: cresce nella sua stanza a un anello per giro finché il segno o il bordo della stanza non lo ferma', () => {
    const loops = section('Loops: grow until a mark stops it');
    const loop = /```xml\n([\s\S]*?)```/.exec(loops)![1];
    const room = /The room first: `([^`]*)`/.exec(loops)![1];
    // A plan of 40 × 40: the lot E, the centre H; the room, a first square of 9 × 9, the loop of the prompt.
    const xml = `<sequence values="BHEiuz" symmetry="(xy)" ground="E" origin="True" size="40 40 1">
      ${room}
      <all steps="4"><rule in="[Hi][Eu]" out="*i"/><rule in="[Hi]*/*[Eu]" out="**/*i"/></all>
      ${loop}
    </sequence>`;
    const p = compileMjx(xml).program;
    const sides = new Set<number>();
    for (let seed = 1; seed <= 8; seed++) {
      const r = run(p, seed);
      expect(r.finished).toBe(true);
      const t = layer(r.grid);
      // The marks are gone, the room is ground again; the keep is a square around the centre, never in the seven cells of the edge.
      expect(count(t, 'z') + count(t, 'u')).toBe(0);
      const cells = [...t].flatMap((c, i) => (c === 'i' || c === 'H' ? [[i % 40, Math.floor(i / 40)]] : []));
      const xs = cells.map(([x]) => x), ys = cells.map(([, y]) => y);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      expect(cells.length).toBe((x1 - x0 + 1) * (y1 - y0 + 1));
      expect(Math.min(x0, y0)).toBeGreaterThanOrEqual(7);
      expect(Math.max(x1, y1)).toBeLessThanOrEqual(32);
      expect(x1 - x0 + 1).toBeGreaterThanOrEqual(9);
      sides.add(x1 - x0 + 1);
    }
    // The size is the seeds': the rare mark stops it at another ring.
    expect(sides.size).toBeGreaterThan(1);
  });

  it('la trama del prompt gira dentro i tetti del mondo, su uno strato solo, e oltre 65 536 celle il mondo la rifiuta', () => {
    const chain = /`(<convchain\s[\s\S]*?<\/convchain>)`/.exec(section('Textures: `<convchain>` on the plan'))![1];
    const xml = (size: string) => `<sequence values="BcEl" ground="c" size="${size}">${chain}</sequence>`;
    const r = runMjx(compileMjx(xml('60 60 4')), 2, { ceilings: WORLD_NODE_LIMITS });
    expect(r.finished).toBe(true);
    const ground = layer(r.grid);
    // Flagstones and grass in patches, both of them; the layers above are untouched.
    expect(count(ground, 'l')).toBeGreaterThan(0.2 * 3600);
    expect(count(ground, 'c')).toBeGreaterThan(0.2 * 3600);
    expect(layer(r.grid, 1) + layer(r.grid, 2)).toBe('B'.repeat(7200));
    expect(() => runMjx(compileMjx(xml('260 260 2')), 1, { ceilings: WORLD_NODE_LIMITS })).toThrow(/nel mondo lavora su al più 65536 celle/);
  });

  it('i pezzi del prompt: con il margine 24 porte e scale della rocca a Gargantuesca sono quelle della griglia intera, col 12 la scala si spezza', () => {
    // The fort of the bench written as the Sculptor would with the guide (lab/banco/taglie/scultore-rocca-ciclo.xml): its doors and its
    // stairs (part-door, part-stair) in the pieces of the prompt, everything after them cut, against the same nodes on the whole grid.
    const rocca = fs.readFileSync('lab/banco/taglie/scultore-rocca-ciclo.xml', 'utf8');
    const open = /<pieces piece="125" margin="24">/.exec(section("A Gargantuan's full scale in pieces"))![0];
    // The map's nodes are its own children since the migration 0.10 → 0.11 opened the sequence they were in (T533).
    const from = rocca.indexOf('<!-- 2. The doors'), to = rocca.indexOf('<!-- 4. Battlements'), end = rocca.indexOf('    </map>\n  </map>');
    const cut = (inner: string) => rocca.slice(0, from) + inner + '\n' + rocca.slice(end);
    const files = filesOf(rocca, bundledFiles);
    const limits: GridLimits = { ...FORM_LIMITS, pieces: FORM_PIECES };
    const size = boxOf(classOf('structure')!, 'gargantuan');
    const grid = (xml: string) => run(compileMjx(xml, { size, files }).program, 1, 5_000_000, limits, { deadline: 120_000 }).grid;
    const whole = grid(cut(rocca.slice(from, to)));
    const differ = (margin: string) => {
      const g = grid(cut(open.replace('"24"', `"${margin}"`) + rocca.slice(from, to) + '</pieces>'));
      let n = 0;
      for (let i = 0; i < g.cells.length; i++) if (g.alphabet[g.cells[i]] !== whole.alphabet[whole.cells[i]]) n++;
      return n;
    };
    expect(differ('24')).toBe(0);
    expect(differ('12')).toBeGreaterThan(0);
  }, 120_000);
  // T535 (A1-10): the idioms of the original's semantics in the prompt, run on the aligned engine.
  const blocks = (text: string) => [...text.matchAll(/```xml\n([\s\S]*?)```/g)].map((m) => m[1]);
  const cells = (g: Grid3, letters: string) => Array.from(g.cells).filter((c) => c !== 0 && letters.includes(g.alphabet[c])).length;
  const plan = (g: Grid3) => layer(g);

  it("la composizione sta fra i figli della map: dentro una sequenza l'originale la rifà a ogni giro, la nostra di prima no", () => {
    // The body of the prompt's composition (a line through H, by chance one more cell in front, four to each side), on the plan of a
    // Large between the two maps of the method, once as the map's own children and once wrapped in a sequence.
    const body = blocks(section('A. The composition'))[0].split('\n').slice(1, 5).join('\n');
    expect(body).toContain('steps="3"');
    const block = (c: string) => `<rule in="${c}" out="${Array(5).fill(c.repeat(5)).join('/')}"/>`;
    const xml = (inner: string) => `<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
      <map scale="1/5 1/5 1" values="BHEh"><rule in="E" out="E"/><rule in="H" out="H"/>${inner}
        <map scale="5 5 1" values="BHEh">${block('E')}${block('H')}${block('h')}</map></map></sequence>`;
    const body5 = (inner: string, semantics: 'mj' | 'ours', seed: number) => {
      const r = run(compileMjx(xml(inner), { size: [100, 100, 10], semantics }).program, seed, 20_000, FORM_LIMITS);
      expect(r.finished).toBe(true);
      return cells(r.grid, 'hH') / 25;
    };
    for (let seed = 1; seed <= 4; seed++) {
      // As the map's children: 9 × 9 cells, or 9 × 10 when the coin of the front end falls.
      expect([81, 90]).toContain(body5(body, 'mj', seed));
      // In a sequence: the original asks it again while a round finds something, and the body grows to the edge of the plan (20 × 20).
      expect(body5(`<sequence>${body}</sequence>`, 'mj', seed)).toBe(400);
      // Ours of before ran it once: there the sequence changed nothing.
      expect(body5(`<sequence>${body}</sequence>`, 'ours', seed)).toBe(body5(body, 'ours', seed));
    }
  });

  it('i piani a moneta del prompt: un giro per piano, una moneta su una cella sola, il ciclo finisce e i semi danno altri piani', () => {
    const loop = blocks(section('Loops: grow until a mark stops it'))[1];
    const xml = `<sequence values="BeXZFC" symmetry="(xy)" ground="e" size="5 5 160">${loop}</sequence>`;
    const storeys = new Set<number>();
    for (let seed = 1; seed <= 10; seed++) {
      const r = run(compileMjx(xml).program, seed, 50_000, FORM_LIMITS);
      expect(r.finished).toBe(true);
      const g = r.grid;
      // No waiting layer nor coin is left; every storey is 31 of wall and a whole slab, the next storey on it.
      expect(cells(g, 'ZC')).toBe(0);
      const slabs = Array.from({ length: g.Z }, (_, z) => layer(g, z)).flatMap((t, z) => (t === 'F'.repeat(25) ? [z] : []));
      expect(slabs.length).toBeGreaterThanOrEqual(1);
      slabs.forEach((z, k) => expect(z).toBe(31 + 32 * k));
      for (let z = 0; z < slabs[slabs.length - 1]; z++) if (!slabs.includes(z)) expect(layer(g, z)).toBe('X'.repeat(25));
      expect(cells(g, 'F')).toBe(25 * slabs.length);
      storeys.add(slabs.length);
    }
    expect(storeys.size).toBeGreaterThan(1);
  });

  it('le vie del prompt con path: ogni porta ha la sua via fino alla strada, il ciclo finisce, ogni seme altre vie', () => {
    const ways = /<markov><one in="yr"[^\n]*<\/markov>/.exec(section('A. The composition'))![0];
    const xml = `<sequence values="BcryY" symmetry="(xy)" ground="c" size="30 30 1"><one in="c" out="r" steps="1"/><one in="c" out="y" steps="6"/>${ways}</sequence>`;
    const seen = new Set<string>();
    for (let seed = 1; seed <= 5; seed++) {
      const r = run(compileMjx(xml).program, seed, 50_000);
      expect(r.finished).toBe(true);
      const t = plan(r.grid);
      expect(count(t, 'y')).toBe(0);
      expect(count(t, 'Y')).toBe(6);
      // The ways are one network: from a cell of road every other is reached over road, and every door touches it.
      const road = [...t].flatMap((c, i) => (c === 'r' ? [i] : []));
      const reached = new Set([road[0]]);
      for (const at of reached) for (const n of [at - 1, at + 1, at - 30, at + 30]) if (n >= 0 && n < 900 && Math.abs((n % 30) - (at % 30)) <= 1 && t[n] === 'r') reached.add(n);
      expect(reached.size).toBe(road.length);
      [...t].forEach((c, i) => c === 'Y' && expect([i - 1, i + 1, i - 30, i + 30].some((n) => t[n] === 'r' && Math.abs((n % 30) - (i % 30)) <= 1)).toBe(true));
      seen.add(t);
    }
    expect(seen.size).toBe(5);
  });

  it('il path del nucleo: da solo ridisegna finché trova, nel ciclo del prompt ogni partenza ha una via e il ciclo finisce', () => {
    const idiom = /`(<markov><one in="S\[RT\]"[^`]*)`/.exec(core)![1].replace('<path …/>', '<path from="S" to="T" on="B" color="R" inertia="True"/>');
    const xml = (inner: string) => `<sequence values="BTSRs" symmetry="(xy)" size="9 9 9"><one in="B" out="T" steps="1"/><one in="B" out="S" steps="4"/>${inner}</sequence>`;
    for (let seed = 1; seed <= 5; seed++) {
      const r = run(compileMjx(xml(idiom)).program, seed, 5000);
      expect(r.finished).toBe(true);
      expect(cells(r.grid, 'S')).toBe(0);
      expect(cells(r.grid, 's')).toBe(4);
    }
    // Alone, with what it draws among the goals, it draws nothing new for ever.
    expect(run(compileMjx(xml('<path from="S" to="TR" on="B" color="R"/>')).program, 1, 5000).finished).toBe(false);
  });
});
