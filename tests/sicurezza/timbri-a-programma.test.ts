// V-079 (T780, ADR-0445): a shape of `world.stamps` may be a MarkovJunior program, run by the kernel at every place that lays it, in a file the
// master writes and the seed brings. What must hold: how long a place takes does not depend on what the file says; a program reads nothing, and makes
// the sheet no larger; it writes only on the land the kernel gives it; whatever it draws, one can walk from a gate to the others; what is refused
// leaves the seed's shapes, whole; the Council, which writes shapes, never writes a program; no program goes out to a client (rule 8f).

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { Council } from '../../src/kernel/agents/council';
import { planGenesis } from '../../src/kernel/agents/genesis';
import type { TextCall } from '../../src/kernel/ai/models';
import { bundledFiles } from '../../src/kernel/bundle';
import { Kernel } from '../../src/kernel/kernel';
import { layout } from '../../src/kernel/layout';
import { memoryStore } from '../../src/kernel/repo';
import type { Sandbox } from '../../src/kernel/sandbox';
import { ENDLESS, SHEET_LIMITS } from '../../src/kernel/sheet';
import { drawProgram, STAMP_PROGRAM_LIMITS, stampProgramErrors, type StampProgram } from '../../src/kernel/stampprogram';
import { SEED_STAMPS, stampsErrors, type StampDef } from '../../src/kernel/stamps';
import type { TerrainDef } from '../../src/kernel/types';
import { Validator } from '../../src/kernel/validator';
import { playerFiles, publicFiles } from '../../src/session/files';

const S = 18;
const STAMPS = 'modules/world.stamps/manifest.json';
const palette: Record<string, TerrainDef> = JSON.parse(bundledFiles['modules/world.terrain/manifest.json']).tiles;
/** A place all its own but the border, and one with a road and a pond in it. */
const OPEN = Uint8Array.from({ length: S * S }, (_, i) => (i % S && i >= S && i % S < S - 1 && i < S * (S - 1) ? 1 : 0));
const HELD = OPEN.map((v, i) => (Math.floor(i / S) === 9 ? 0 : v && i % S > 12 ? 2 : v));

/** A program of these lines over and over, as long as the ceilings let it be. */
function longest(head: string, body: string, tail: string): string[] {
  let text = head;
  while (text.length + body.length + tail.length < SHEET_LIMITS.program && text.split('\n').length + 4 < STAMP_PROGRAM_LIMITS.lines) text += body;
  return (text + tail).split('\n');
}
const star = (n: number) => Array.from({ length: n }, () => '*'.repeat(n)).join('/');
/** What costs the engine most within the ceilings: large patterns that never rest, an automaton with no end, many rules a step. */
const HEAVY: Record<string, string[]> = {
  'avanti e indietro': longest(
    "<markov values='ZHLKG' symmetry='(xy)'>\n",
    `<all in='${star(6)}/*****Z' out='${star(6)}/*****K'/>\n<all in='${star(6)}/*****K' out='${star(6)}/*****Z'/>\n`,
    '</markov>',
  ),
  'un automa senza fine': longest(
    "<markov values='ZHLKG'>\n<convolution neighborhood='Moore'>\n",
    "<rule in='Z' out='K' values='Z' sum='0..8' p='0.5'/>\n<rule in='K' out='Z' values='K' sum='0..8' p='0.5'/>\n",
    '</convolution></markov>',
  ),
  'molte regole a passo': longest("<markov values='ZHLKG' symmetry='(xy)'>\n<one>\n", "<rule in='Z*****Z' out='K*****K'/><rule in='K*****K' out='Z*****Z'/>\n", '</one></markov>'),
};

describe('V-079 · i disegni dei timbri come programmi nei dati', () => {
  it('V-079 quanto un luogo aspetta lo dice il tetto dei passi, e chi non finisce si prova una volta sola', () => {
    for (const [name, program] of Object.entries(HEAVY)) {
      expect(program.join('\n').length, name).toBeGreaterThan(SHEET_LIMITS.program * 0.9);
      const t0 = performance.now();
      const d = drawProgram({ program }, OPEN, S, S, 7);
      const once = performance.now() - t0;
      expect(d, name).toBe(ENDLESS);
      // 1.2 s the worst found, on a free machine: the ceiling leaves room for a busy one.
      expect(once, name).toBeLessThan(15_000);
      expect(stampProgramErrors({ program }, 't').join(), name).toMatch(/non finisce/);
    }
    // The same place again costs nothing: its drawing, or why there is none, is kept.
    const t0 = performance.now();
    for (let n = 0; n < 1000; n++) drawProgram({ program: HEAVY['avanti e indietro'] }, OPEN, S, S, 7);
    expect(performance.now() - t0).toBeLessThan(5_000);
  }, 120_000);

  it('V-079 righe, caratteri e nodi hanno un tetto: i conti prima di ogni prova', () => {
    const t0 = performance.now();
    expect(stampProgramErrors({ program: Array.from({ length: 200_000 }, () => '<all in="Z" out="K"/>') }, 't')).toHaveLength(1);
    expect(stampProgramErrors({ program: ['x'.repeat(5_000_000)] }, 't')).toHaveLength(1);
    expect(stampProgramErrors({ program: Array.from({ length: 100 }, () => `<!--${' '.repeat(380)}-->`) }, 't').join()).toMatch(/caratteri/);
    for (const bad of [{}, null, 7, 'testo', [{}], [['a']], [null], [7]]) expect(stampProgramErrors({ program: bad }, 't').length, JSON.stringify(bad)).toBeGreaterThan(0);
    expect(performance.now() - t0).toBeLessThan(5_000);
  });

  it('V-079 un programma non legge file, non allarga il foglio, non chiede onde né tessere', () => {
    const root = (body: string) => [`<sequence values='ZHLKG'>${body}</sequence>`];
    const forbidden = {
      'una regola da un file': root("<all file='segreto'/>"),
      'un disegno da un file': root("<all fin='../universe' fout='../universe'/>"),
      'un altro programma': root("<import file='casa'/>"),
      'una mappa': root("<map scale='2 2 1' values='ZHLKG'><rule in='Z' out='K'/></map>"),
      'le tessere': root("<wfc sample='x' n='2' values='ZHLKG'/>"),
      'un’osservazione': root("<one in='Z' out='K'><observe value='K' from='Z' to='G'/></one>"),
      'una ricerca': root("<one in='Z' out='K' search='True' limit='1000000'><observe value='K' from='Z' to='G'/></one>"),
      'un campo': root("<one in='Z' out='K'><field for='Z' to='K' on='Z'/></one>"),
    };
    for (const [name, program] of Object.entries(forbidden)) {
      expect(stampProgramErrors({ program }, 't').length, name).toBeGreaterThan(0);
      // Neither does one that got past the validator break the place: a word, or a drawing on the land it was given.
      const d = drawProgram({ program }, HELD, S, S, 3);
      if (typeof d !== 'string') for (const i of d.roles.keys()) expect(HELD[i], name).not.toBe(0);
    }
  });

  it('V-079 ciò che scrive fuori dalla sua terra non si prende, e da un varco si arriva agli altri qualunque cosa disegni', () => {
    const everywhere = ["<sequence values='ZHLKWG'>", "<all in='H' out='W'/>", "<all in='L' out='W'/>", "<all in='Z' out='G'/>", "<one steps='3' in='G' out='W'/>", '</sequence>'];
    const d = drawProgram({ program: everywhere }, HELD, S, S, 5);
    if (typeof d !== 'string') for (const i of d.roles.keys()) if (HELD[i] === 0) throw new Error(`disegna sulla casella ${i}, che non è sua`);
    // All rock with a hall by the edge: it passes the proof (it has its way in), and shuts every way of the place but the kernel's.
    const wall = ["<sequence values='ZHLKG'>", "<one steps='1' in='ZZZZ/ZZZZ/ZZZZ/ZZZZ' out='****/*GG*/*GG*/**G*'/>", "<all in='Z' out='K'/>", "<one steps='1' in='GK' out='GZ'/>", '</sequence>'];
    const stamps = { ...SEED_STAMPS, muraglia: { program: wall } as StampDef };
    let shut = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const draft = Array.from({ length: S }, () => 'g'.repeat(S));
      const r = layout(draft, palette, { cx: seed, cy: 3, seed: 11, pathCode: 'p', swim: true, metric: true, stampPrograms: true, stamps, program: { type: 'stamp', shape: 'muraglia' } });
      for (const g of r.gates) if (!r.reachable.has(g)) shut++;
      // The border is the ground it was.
      for (let i = 0; i < S; i++) for (const [x, y] of [[i, 0], [i, S - 1], [0, i], [S - 1, i]]) expect('gp').toContain(r.grid[y][x]);
    }
    expect(shut).toBe(0);
  });

  it('V-079 un modulo rifiutato lascia intere le forme del seme, col guasto detto', async () => {
    for (const patch of [
      (m: Record<string, StampDef>) => (m.dungeon.program = HEAVY['un automa senza fine']),
      (m: Record<string, StampDef>) => (m.lair.program = ["<sequence values='ZHLKG'><all file='x'/></sequence>"]),
      (m: Record<string, StampDef>) => (m.pozzo = { program: ["<sequence values='ZK'><all in='Z' out='K'/></sequence>"] }),
    ]) {
      const m = JSON.parse(bundledFiles[STAMPS]);
      patch(m.stamps);
      expect(stampsErrors(m.stamps).length).toBeGreaterThan(0);
      const k = await Kernel.boot({ files: { ...bundledFiles, [STAMPS]: JSON.stringify(m, null, 2) + '\n' }, seed: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
      expect(k.modules.has('world.stamps')).toBe(false);
      expect(k.faults.list().some((f) => f.key === 'seed:world.stamps')).toBe(true);
      expect(k.stampCatalog().dungeon).toEqual(SEED_STAMPS.dungeon);
      expect(k.stampCatalog().lair).toEqual(SEED_STAMPS.lair);
      expect(k.stampCatalog().pozzo).toBeUndefined();
    }
  }, 120_000);

  it('V-079 il Concilio scrive forme, mai programmi: ciò che ne mette in `new_stamps` cade', async () => {
    const own: StampProgram & { id: string } = { id: 'caverna', program: ["<sequence values='ZHLKG'><one steps='1' in='ZZZ/ZZZ/ZZZ' out='KKK/KGK/*G*'/></sequence>"], dug: true };
    expect(stampProgramErrors({ program: own.program, dug: true }, 't')).toEqual([]);
    class Writes extends MockAiModels {
      async text(call: TextCall): Promise<string> {
        if (call.task !== 'genesis.layouts') return super.text(call);
        const base = JSON.parse(await super.text(call));
        base.new_stamps = [own, { ...own, id: 'mista', rows: ['KKK', 'KGK', '.G.'] }];
        return JSON.stringify(base);
      }
    }
    const council = new Council(new Writes(), () => ({ files: bundledFiles, palette, catalog: [] }));
    const v = new Validator({} as Sandbox);
    const drafts = [Array.from({ length: S }, () => 'g'.repeat(S))];
    const plan = await planGenesis(council, 'Un mondo di caverne.', bundledFiles, (id, def, pal, strata, stamps) => v.validateEnvironment(id, def, pal, drafts, strata, stamps));
    const saved = JSON.parse(plan.files[STAMPS] ?? bundledFiles[STAMPS]).stamps as Record<string, StampDef>;
    expect(saved.caverna).toBeUndefined();
    for (const [id, def] of Object.entries(saved)) if (!Object.hasOwn(SEED_STAMPS, id)) expect(def.program, id).toBeUndefined();
    if (saved.mista) expect(saved.mista).toEqual({ rows: ['KKK', 'KGK', '.G.'] });
  }, 60_000);

  it('V-079 a un client non arriva nessuna forma, né programma', () => {
    const line = SEED_STAMPS.dungeon.program![5];
    for (const files of [playerFiles(bundledFiles), publicFiles(bundledFiles)]) {
      expect(JSON.stringify(files)).not.toContain(JSON.stringify(line).slice(1, -1));
      const m = files[STAMPS] ? JSON.parse(files[STAMPS]) : {};
      expect(m.stamps).toBeUndefined();
    }
  });
});
