// MarkovJunior of mxgmn, the reference and our engine (T500, docs/design/markov-allineamento.md, lab/banco/conformita/README.md).
//
// The reference (lab/banco/conformita/riferimento.ts) is the original line by line in TypeScript, with System.Random of .NET
// (dotnet-random.ts). What the original printed, built from github.com/mxgmn/MarkovJunior at 42aaf24 (lab/banco/markov/README.md) and run
// by lab/scripts/conformita-mj.ts, is in lab/banco/conformita/uscite.json and lab/banco/markov/originale.json (T498): here the reference
// is held to it, voxel by voxel, steps and end included. Then our engine: an `it` fixes what it does today (the switch of the semantics
// off, every program of today), and «come l'originale» what the original does with the same program, the same start and the same seeds,
// with the switch on (T526, ADR-0263): an `it` where T500's chain has aligned the case, an `it.fails` where it has not yet. The day a
// task of the chain runs a case as the original, its `it.fails` passes and fails the suite, and becomes an `it`.

import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CASES, casoLine, codaLine, EXAMPLES, gridHash, REPO_2D, REPO_3D, REPO_SEARCH, SEEDS_OF_CASES } from '../lab/banco/conformita/casi';
import { runReference, VARIANTS } from '../lab/banco/conformita/riferimento';
import { OFFICIAL_FILES } from '../lab/mjx/official/index';
import { run, runOn, type Grid3, type Program3 } from '../src/mj/engine';
import { dotnetQueue, INFERENCE_LIMITS } from '../src/mj/infer';
import { compileMjx, mjxIncludes } from '../src/mj/model';
import { MJX_LIMITS } from '../src/mj/run';

interface Outcome {
  letters: string;
  steps: number;
  finished: boolean;
}
interface Recorded {
  caso: { seeds: number[]; draws: number; lines: string[] };
  coda: { seeds: number[]; ops: number; lines: string[] };
  ricerca: Record<string, { size: [number, number, number]; steps: number; seeds: Record<string, { steps: number; finished: boolean; hash: string }> }>;
  piani: Record<string, { size: [number, number, number]; steps: number; seeds: Record<string, { steps: number; finished: boolean; hash: string }> }>;
  programmi: Record<string, Record<string, Outcome | string>>;
  modelli: Record<string, { size: [number, number, number]; steps: number; seeds: Record<string, { steps: number; finished: boolean; hash: string }> }>;
  esempi: Record<string, Record<string, { steps: number; finished: boolean; hash: string }>>;
}

const BENCH = 'lab/banco/conformita';
const recorded = JSON.parse(fs.readFileSync(`${BENCH}/uscite.json`, 'utf8')) as Recorded;
const flat = (t: string) => t.replace(/\s+/g, '');
const program = (name: string) => ({ xml: fs.readFileSync(`${BENCH}/programmi/${name}.xml`, 'utf8').trim(), start: flat(fs.readFileSync(`${BENCH}/programmi/${name}.txt`, 'utf8')) });

/** The reference from a grid written in letters: its letters, steps and end. */
function reference(xml: string, size: [number, number, number], seed: number, steps: number, start?: string): Outcome {
  const r = runReference(xml, size, seed, steps, {}, start);
  return { letters: flat(r.text), steps: r.steps, finished: r.finished };
}

/**
 * Our engine from a grid written in letters (the first value is the empty cell), as the original starts from it. The program is the
 * original's text, read as it is with the original's errors (T531: `original`, `strict`); `semantics` the switch (T526).
 */
function ours(xml: string, size: [number, number, number], seed: number, steps: number, start: string, semantics?: 'mj'): Outcome {
  // Without `semantics`, the flow of before (T533: the contract 0.11 runs under the original's; ours is said where it is measured).
  const m = compileMjx(xml, { size, original: true, strict: true, semantics: semantics ?? 'ours' });
  const values = /values="([^"]*)"/.exec(xml)![1];
  const alphabet = ['.', ...[...values].slice(1)];
  const g: Grid3 = { X: size[0], Y: size[1], Z: size[2], cells: new Uint8Array(size[0] * size[1] * size[2]), alphabet, log: [], epoch: 0 };
  for (let i = 0; i < start.length; i++) g.cells[i] = Math.max(0, alphabet.indexOf(start[i] === values[0] ? '.' : start[i]));
  const r = runOn(g, m.program, seed, steps);
  return { letters: Array.from(r.grid.cells, (c) => (c === 0 ? values[0] : r.grid.alphabet[c])).join(''), steps: r.steps, finished: r.finished };
}

describe('System.Random di .NET', () => {
  it('la copia tira gli stessi numeri di .NET: Next, Next(n) e NextDouble, bit per bit, anche coi semi negativi', () => {
    expect(recorded.caso.lines).toHaveLength(recorded.caso.seeds.length);
    for (let i = 0; i < recorded.caso.seeds.length; i++) expect(casoLine(recorded.caso.seeds[i], recorded.caso.draws)).toBe(recorded.caso.lines[i]);
  });
});

describe('PriorityQueue di .NET (la frontiera di Search, T530)', () => {
  it('la copia del riferimento e quella del motore tolgono ciò che toglie .NET, anche fra priorità pari', () => {
    expect(recorded.coda.lines).toHaveLength(recorded.coda.seeds.length);
    for (let i = 0; i < recorded.coda.seeds.length; i++) {
      const seed = recorded.coda.seeds[i];
      expect(codaLine(seed, recorded.coda.ops), `riferimento, seme ${seed}`).toBe(recorded.coda.lines[i]);
      expect(codaLine(seed, recorded.coda.ops, dotnetQueue()), `motore, seme ${seed}`).toBe(recorded.coda.lines[i]);
    }
  });
});

describe('il riferimento è l’originale', () => {
  it('sui programmi delle differenze: la stessa griglia, gli stessi passi, la stessa fine, gli stessi errori', () => {
    for (const c of CASES) {
      const { xml, start } = program(c.name);
      for (const [seed, o] of Object.entries(recorded.programmi[c.name])) {
        if (typeof o === 'string') expect(() => reference(xml, c.size, Number(seed), c.steps, start), `${c.name} ${seed}`).toThrow();
        else expect(reference(xml, c.size, Number(seed), c.steps, start), `${c.name} ${seed}`).toEqual(o);
      }
    }
  });

  it('sui programmi di T498 (lab/banco/markov/): ciò che l’originale vi ha stampato', () => {
    const rec = JSON.parse(fs.readFileSync('lab/banco/markov/originale.json', 'utf8')) as Record<string, Record<string, Outcome>>;
    let n = 0;
    for (const name of Object.keys(rec).filter((k) => k.startsWith('d'))) {
      const xml = fs.readFileSync(`lab/banco/markov/programmi/${name}.xml`, 'utf8').trim();
      const start = flat(fs.readFileSync(`lab/banco/markov/programmi/${name}.txt`, 'utf8'));
      for (const [seed, o] of Object.entries(rec[name])) {
        expect(reference(xml, [start.length, 1, 1], Number(seed), name.startsWith('d8') ? 200 : 1000, start), `${name} ${seed}`).toEqual(o);
        n++;
      }
    }
    expect(n).toBe(16);
  });

  // The 3D models of the original's repository (their text in lab/banco/conformita/mxgmn/, the resources as text in lab/mjx/official/resources/)
  // that the reference runs in a moment; all 36 it reads, on 3 seeds, are checked by lab/scripts/conformita-mj.ts -- --modelli --originale.
  const QUICK = ['Growth', 'MazeGrowth', 'MazeTrail', 'NoDeadEnds', 'Noise', 'OddScale3D', 'ParallelGrowth', 'RegularSAW', 'RegularSAWRestart', 'River', 'StrangeDungeon', 'Counting', 'Keys', 'Hills', 'Voronoi', 'StochasticVoronoi', 'Partitioning', 'Surface', 'ClosedSurface', 'EscherSurface', 'Apartemazements', 'PillarsOfEternity', 'ModernHouse', 'SeaVilla', 'SoftPath', 'StairsPath', 'Knots3D', 'ColoredKnots', 'SelectLongKnots', 'SubmergedKnots', 'CarmaTower', 'DualRetraction3D'];
  it(`sui modelli 3D di mxgmn (${QUICK.length}, seme 1): la stessa griglia voxel per voxel dell’originale, gli stessi passi`, { timeout: 120_000 }, () => {
    for (const name of QUICK) {
      const m = REPO_3D.find((o) => o.name === name)!;
      const r = recorded.modelli[name];
      expect(r.size, name).toEqual(m.size);
      expect(r.steps, name).toBe(m.steps);
      const out = runReference(fs.readFileSync(`${BENCH}/mxgmn/${name}.xml`, 'utf8'), m.size, 1, r.steps, OFFICIAL_FILES);
      expect({ steps: out.steps, finished: out.finished, hash: gridHash(out.text.trim()) }, name).toEqual(r.seeds['1']);
    }
  });

  // The 2D models of the repository with `search` (T530): the reference's Search.Run is the original's (the others, CompleteSAW on seeds 2-3
  // and CompleteSAWSmart, the script checks: lab/scripts/conformita-mj.ts -- --ricerca --originale).
  it('sui modelli 2D con search (SequentialSokoban, SokobanLevel2, CompleteSAW col seme 1): la stessa griglia dell’originale, gli stessi passi', { timeout: 120_000 }, () => {
    const QUICK_SEARCH: Array<[string, number[]]> = [['SequentialSokoban', [1, 2, 3]], ['SokobanLevel2', [1, 2, 3]], ['CompleteSAW', [1]]];
    for (const [name, seeds] of QUICK_SEARCH) {
      const m = REPO_SEARCH.find((o) => o.name === name)!;
      const xml = fs.readFileSync(`${BENCH}/mxgmn/${name}.xml`, 'utf8');
      for (const seed of seeds) {
        const out = runReference(xml, m.size, seed, m.steps, OFFICIAL_FILES);
        expect({ steps: out.steps, finished: out.finished, hash: gridHash(out.text.trim()) }, `${name} ${seed}`).toEqual(recorded.ricerca[name].seeds[String(seed)]);
      }
    }
  });

  // WaveDungeon (2D, a wfc on a sample), which the headless original reads since T530: the reference is the original, the weights of the
  // overlap model counted on the grid's size included.
  it('su WaveDungeon (2D, la wfc a sovrapposizione): la stessa griglia dell’originale su tre semi, i pesi dell’originale compresi', { timeout: 60_000 }, () => {
    const m = REPO_2D.find((o) => o.name === 'WaveDungeon')!;
    const xml = fs.readFileSync(`${BENCH}/mxgmn/${m.name}.xml`, 'utf8');
    for (const seed of [1, 2, 3]) {
      const out = runReference(xml, m.size, seed, m.steps, OFFICIAL_FILES);
      expect({ steps: out.steps, finished: out.finished, hash: gridHash(out.text.trim()) }, `seme ${seed}`).toEqual(recorded.piani[m.name].seeds[String(seed)]);
    }
  });

  it('sull’esempio del borgo coi sentieri (path): la stessa griglia dell’originale su tre semi', () => {
    for (const e of EXAMPLES) {
      const xml = fs.readFileSync(`${BENCH}/esempi/${e.name}.xml`, 'utf8');
      for (const seed of e.seeds) {
        const out = runReference(xml, e.size, seed, e.steps);
        expect({ steps: out.steps, finished: out.finished, hash: gridHash(out.text.trim()) }, `${e.name} ${seed}`).toEqual(recorded.esempi[e.name][String(seed)]);
      }
    }
  });
});

describe('il nostro motore contro l’originale, una differenza alla volta', () => {
  // What our engine does today with seed 1 (lab/banco/conformita/README.md, the table of the differences).
  const TODAY: Record<string, Outcome | 'errore'> = {
    'c1-d-ignorato': { letters: 'BBBB', steps: 0, finished: true },
    'c2-la-map-chiude': { letters: 'WWWW', steps: 3, finished: true },
    'c3-path-dal-vicino': { letters: 'RBBGWWWWWR', steps: 1, finished: false },
    'c4-path-senza-colore': 'errore',
    'c5-conv-passi': { letters: `${'R'.repeat(31)}${'B'.repeat(29)}`, steps: 30, finished: true },
    'c6-conv-moore-3d': { letters: 'RRRRRRRR', steps: 1, finished: true },
    'c7-conv-non-registra': { letters: 'BB', steps: 3, finished: true },
    'c8-unione-nel-nodo': 'errore',
    'c9-conv-2d-periodica': { letters: 'BBBBBBRRRBBRRRBBRRRBBBBBB', steps: 1, finished: true },
    'c10-prl-sovrapposte': { letters: 'RBB', steps: 1, finished: false },
    'c11-path-per-spigoli': { letters: 'RWBBWBBWG', steps: 1, finished: false },
  };
  const WHAT: Record<string, string> = {
    'c1-d-ignorato': 'l’originale ignora d="2": i due nodi girano anche in 3D',
    'c2-la-map-chiude': 'quando i nodi di una map finiscono, la corsa è finita: ciò che viene dopo non gira',
    'c3-path-dal-vicino': 'path parte dal from più vicino all’arrivo (un poco di rumore solo fra i pari)',
    'c4-path-senza-colore': 'path senza color disegna col primo simbolo di from',
    'c5-conv-passi': 'una convolution gira tutti i passi che dice, non al più 30',
    'c6-conv-moore-3d': 'Moore in 3D non c’è (VonNeumann e NoCorners): l’originale non carica il programma',
    'c7-conv-non-registra': 'ciò che una convolution scrive non lo vede un nodo di regole che ha già cercato: un’eredità dell’originale',
    'c8-unione-nel-nodo': 'un’unione dentro un nodo di regole non è della griglia: l’originale non carica il programma',
    'c9-conv-2d-periodica': 'su una griglia piana e periodica la convolution conta i vicini del piano, una volta sola',
    'c10-prl-sovrapposte': 'una prl scrive solo dove la cella cambia rispetto a com’era: due regole sulla stessa cella non si coprono a caso',
    'c11-path-per-spigoli': 'path con edges va anche per spigoli: in diagonale, una cella invece di tre',
  };
  // What our engine with the switch on already does as the original, case by case, on every seed the original was run with: the compiler
  // reads the original's text (T531, A1-6: c8); the rules and their matches (T527, A1-2: c10); the branches (T528, A1-3: c2, the map that
  // ends the run); `d`, path, the convolution (T529, A1-4: c1, c3-c7, c9, c11). Every case of the differences.
  const ALIGNED = new Set(CASES.map((c) => c.name));
  for (const c of CASES) {
    const { xml, start } = program(c.name);
    it(`${c.name}, il nostro motore oggi`, () => {
      const today = TODAY[c.name];
      if (today === 'errore') expect(() => ours(xml, c.size, 1, c.steps, start)).toThrow();
      else expect(ours(xml, c.size, 1, c.steps, start)).toEqual(today);
    });
    (ALIGNED.has(c.name) ? it : it.fails)(`${c.name}, come l’originale (l’interruttore acceso, ${SEEDS_OF_CASES.length} semi): ${WHAT[c.name]}`, () => {
      for (const [seed, original] of Object.entries(recorded.programmi[c.name])) {
        if (typeof original === 'string') expect(() => ours(xml, c.size, Number(seed), c.steps, start, 'mj'), `${c.name} ${seed}`).toThrow();
        else expect(ours(xml, c.size, Number(seed), c.steps, start, 'mj'), `${c.name} ${seed}`).toEqual(original);
      }
    });
  }

  /** A model of mxgmn's repository from its text, run by our engine with the switch on: what uscite.json keeps of the C#'s run. */
  const model = (name: string, seed: number, edit: (xml: string) => string = (x) => x) => {
    const m = [...REPO_3D, ...REPO_SEARCH, ...REPO_2D].find((o) => o.name === name)!;
    const xml = edit(fs.readFileSync(`${BENCH}/mxgmn/${name}.xml`, 'utf8'));
    const files = mjxIncludes(xml, (f) => OFFICIAL_FILES[f], { original: true });
    const p = compileMjx(xml, { size: m.size, files, original: true, semantics: 'mj' }).program as Program3;
    // The original's -1 is no limit (StochasticVoronoi): a run of ours always has one.
    const r = run(p, seed, m.steps > 0 ? m.steps : 5_000_000, MJX_LIMITS);
    const bg = /values="\s*(.)/.exec(xml)![1];
    const text = Array.from({ length: r.grid.Z }, (_, z) => Array.from({ length: r.grid.Y }, (_, y) => Array.from({ length: r.grid.X }, (_, x) => { const c = r.grid.cells[x + y * r.grid.X + z * r.grid.X * r.grid.Y]; return c === 0 ? bg : r.grid.alphabet[c]; }).join('')).join('\n')).join('\n\n');
    return { steps: r.steps, finished: r.finished, hash: gridHash(text) };
  };

  // A1-2's row (T527): the original's symmetries, matches, one, all and their steps, voxel by voxel on the three seeds of uscite.json.
  const ROW = ['Growth', 'MazeGrowth', 'RegularSAW', 'ParallelGrowth'];
  it(`${ROW.join(', ')} come l’originale, voxel per voxel (l’interruttore acceso, tre semi: lo stesso caso, le stesse simmetrie, lo stesso ordine delle corrispondenze, gli stessi passi)`, () => {
    for (const name of ROW) for (const seed of [1, 2, 3]) expect(model(name, seed), `${name} ${seed}`).toEqual(recorded.modelli[name].seeds[String(seed)]);
  });

  // A1-3's row (T528): the original's branches, the turn, the empty step of a branch that finishes, a markov from its first child with
  // its children's steps for the whole loop, the map that ends the run. RegularSAWRestart (a root markov whose last child works), Keys (a
  // markov inside a sequence), OddScale3D (a sequence and a markov inside a map: the same grid as before A1-3, now with the original's
  // steps); NoDeadEnds, Noise and River were already the original's after A1-2.
  const BRANCHES = ['RegularSAWRestart', 'Keys', 'OddScale3D', 'NoDeadEnds', 'Noise', 'River'];
  it(`${BRANCHES.join(', ')} come l’originale, voxel per voxel (l’interruttore acceso, tre semi: i rami dell’originale, i loro passi e la fine)`, { timeout: 120_000 }, () => {
    for (const name of BRANCHES) for (const seed of [1, 2, 3]) expect(model(name, seed), `${name} ${seed}`).toEqual(recorded.modelli[name].seeds[String(seed)]);
  });

  // A1-4's row (T529): `d` ignored (StrangeDungeon, two nodes with d="2" and d="3", c1), path (from the nearest start with its own
  // generator, the original's directions, a success even without drawing: CarmaTower's five paths, c3, c4, c11) and the convolution (the
  // steps it says, the kernels of its grid, the chance, what it writes out of the list of changes: CarmaTower's two, c5-c7, c9).
  const NODES = ['StrangeDungeon', 'CarmaTower'];
  it(`${NODES.join(', ')} come l’originale, voxel per voxel (l’interruttore acceso, tre semi: d ignorato, path e convolution dell’originale)`, { timeout: 120_000 }, () => {
    for (const name of NODES) for (const seed of [1, 2, 3]) expect(model(name, seed), `${name} ${seed}`).toEqual(recorded.modelli[name].seeds[String(seed)]);
  });

  // A1-5's row (T530): the wfc takes the original's steps (WFCNode.Go: the good seed and the new grid, empty; one observation a step; the
  // step that writes the patterns; its nodes; the end), with our two corrections, on which no model of the repository depends on twenty seeds
  // (lab/banco/conformita/misure.md, ADR-0276). The 14 models with a wfc had the original's grid since A1-4, now its steps too; and
  // SubmergedKnots, which the 50 000 steps of the run stop in the middle of the nodes of its wfc.
  const WAVES = ['Apartemazements', 'ClosedSurface', 'ColoredKnots', 'Escher', 'EscherSurface', 'Knots3D', 'OrientedEscher', 'Partitioning', 'PeriodicEscher', 'PillarsOfEternity', 'SelectLongKnots', 'Surface', 'SeaVilla', 'ModernHouse', 'SubmergedKnots'];
  it(`${WAVES.length} modelli con la wfc come l’originale, voxel per voxel su tre semi, coi passi e la fine (l’interruttore acceso: un’osservazione per passo)`, { timeout: 180_000 }, () => {
    for (const name of WAVES) for (const seed of [1, 2, 3]) expect(model(name, seed), `${name} ${seed}`).toEqual(recorded.modelli[name].seeds[String(seed)]);
  });

  // What else the switch on already gives as the original after A1-2 (their own rows are later: the convolution, path's neighbours, the
  // fields, the observations): kept so that no task of the chain loses them. Measured with lab/scripts/conformita-mj.ts -- --modelli --mj.
  const ALREADY = ['Counting', 'DualRetraction3D', 'Hills', 'MazeTrail', 'OpenCave3D', 'SoftPath', 'StairsPath', 'StochasticVoronoi', 'Voronoi'];
  it(`anche ${ALREADY.length} altri modelli 3D di mxgmn con l’interruttore acceso, voxel per voxel su tre semi`, { timeout: 180_000 }, () => {
    for (const name of ALREADY) for (const seed of [1, 2, 3]) expect(model(name, seed), `${name} ${seed}`).toEqual(recorded.modelli[name].seeds[String(seed)]);
  });

  it('Surface come l’originale (l’interruttore acceso): la wfc osserva una cella per passo (509 passi col seme 1)', () => {
    expect(model('Surface', 1).steps).toBe(recorded.modelli.Surface.seeds['1'].steps);
  });

  it('tutti i 36 modelli 3D del repository sono l’originale con l’interruttore acceso: ognuno in una riga della catena', () => {
    const rows = new Set([...ROW, ...BRANCHES, ...NODES, ...WAVES, ...ALREADY]);
    expect([...rows].sort()).toEqual(REPO_3D.map((m) => m.name).sort());
  });

  // The 2D models of the repository with `search` (T530, casi.ts: REPO_SEARCH): on a flat grid the original's Search.Run (the frontier
  // .NET's PriorityQueue, its forward estimate), within our ceilings. The time of a search is a ceiling of ours (INFERENCE_LIMITS.searchMs,
  // 10 s), which a busy machine reaches on CompleteSAWSmart: raised here, so that what is checked is the search and not the clock.
  it('i modelli 2D con search come l’originale, voxel per voxel coi passi e la fine (l’interruttore acceso: Search.Run dell’originale)', { timeout: 300_000 }, () => {
    const was = INFERENCE_LIMITS.searchMs;
    INFERENCE_LIMITS.searchMs = 240_000;
    try {
      const SEARCHED: Array<[string, number[]]> = [['CompleteSAW', [1, 2, 3]], ['CompleteSAWSmart', [1, 2]], ['SequentialSokoban', [1, 2, 3]], ['SokobanLevel2', [1, 2, 3]]];
      for (const [name, seeds] of SEARCHED) for (const seed of seeds) expect(model(name, seed), `${name} ${seed}`).toEqual(recorded.ricerca[name].seeds[String(seed)]);
    } finally {
      INFERENCE_LIMITS.searchMs = was;
    }
  });

  // The two corrections of the wfc we keep (ADR-0263): WaveDungeon's weights are counted on its sample, so our grid is not the original's on
  // any seed, and it is the reference's with the two switched on: the only difference from the original is that one.
  it('WaveDungeon da noi è il riferimento con le nostre due correzioni della wfc, e non l’originale (i pesi sul campione)', { timeout: 60_000 }, () => {
    const m = REPO_2D.find((o) => o.name === 'WaveDungeon')!;
    const xml = fs.readFileSync(`${BENCH}/mxgmn/${m.name}.xml`, 'utf8');
    for (const seed of [1, 2, 3]) {
      VARIANTS.wfcEveryCell = VARIANTS.overlapSampleSize = true;
      let mended: ReturnType<typeof runReference>;
      try {
        mended = runReference(xml, m.size, seed, m.steps, OFFICIAL_FILES);
      } finally {
        VARIANTS.wfcEveryCell = VARIANTS.overlapSampleSize = false;
      }
      const o = model(m.name, seed);
      expect(o, `seme ${seed}`).toEqual({ steps: mended.steps, finished: mended.finished, hash: gridHash(mended.text.trim()) });
      expect(o.hash, `seme ${seed}: l’originale`).not.toBe(recorded.piani[m.name].seeds[String(seed)].hash);
    }
  });

  it('un modello con search che l’originale risolve oltre i nostri tetti (SokobanLevel1: 390 000 stati) da noi si ferma, non finito', { timeout: 120_000 }, () => {
    const r = recorded.ricerca.SokobanLevel1.seeds['1'];
    expect(r.finished).toBe(true);
    const o = model('SokobanLevel1', 1);
    expect(o.finished).toBe(false);
    expect(o.steps).toBeLessThan(r.steps);
  });

  it('il borgo coi sentieri gira anche da noi: ogni porta collegata alla rete (con un altro caso)', () => {
    const e = EXAMPLES[0];
    const xml = fs.readFileSync(`${BENCH}/esempi/${e.name}.xml`, 'utf8');
    const m = compileMjx(xml, { size: e.size });
    for (const seed of e.seeds) {
      const r = run(m.program as Program3, seed, e.steps);
      const count = (ch: string) => Array.from(r.grid.cells).filter((c) => r.grid.alphabet[c] === ch).length;
      expect(r.finished).toBe(true);
      expect(count('H') / 20).toBe(10);
      expect(count('d')).toBe(10);
      expect(count('D')).toBe(0);
      expect(count('W')).toBeGreaterThan(40);
    }
  });
});
