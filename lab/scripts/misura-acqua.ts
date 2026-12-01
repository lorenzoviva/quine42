// L'acqua che scorre (T483, A1 di T459, D3 di D67): quanto costa l'acqua del mondo come automa `flow` a due celle per lato di casella,
// sull'implementazione vera (`src/kernel/automata.ts`) e sul kernel del seme. (1) Il passo del campo intero sulla finestra di riferimento di
// T459 (6 × 5 luoghi, 216 × 180 celle), tutto sveglio, contro gli 1,244 ms di T482 (ADR-0254): ciò che il carico fisso conta; con i muri e
// i lati chiusi (le cascate) e col sonno a blocchi quando l'acqua è ferma. (2) Il kernel del seme con l'acqua dichiarata: il tick degli
// automi e quello dell'acqua (`flowTick`) a riposo, mentre una buca scavata accanto a uno stagno si riempie, e quanto costa legare una
// finestra dai piani (`syncWindow` da capo). Senza modelli, senza browser.
//
//   npx vite-node lab/scripts/misura-acqua.ts -- [--ripeti 300] [--json lab/terreno-3d/misure/acqua.json] [--md lab/terreno-3d/misure/acqua.md]

import { performance } from 'node:perf_hooks';
import { writeFileSync } from 'node:fs';
import { automatonLoadMs, FlowField, flowSubsteps, LOAD_BUDGET_MS, SHUT } from '../../src/kernel/automata';
import { Kernel } from '../../src/kernel/kernel';
import { bundledFiles } from '../../src/kernel/bundle';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { DEFAULT_NATURE } from '../../src/kernel/nature';
import { LEVEL } from '../../src/kernel/relief';
import { KERNEL_REACH, REACH } from '../../src/kernel/reach';

// Every loaded place planned, as the tests see the world (`tests/setup/reach-wide.ts`): the pond lies across two places at the start.
KERNEL_REACH.current = { ...REACH, near: Infinity };

const args = process.argv.slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const REPEAT = Number(opt('--ripeti') ?? 300);
const DT = 1 / 60;

const stats = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))]!;
  return { median: q(0.5), p95: q(0.95), max: s[s.length - 1]!, mean: xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length) };
};
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** The reference window at two cells a tile side: a sea on the west, land rising east, a lake in the middle; awake or still. */
function refField(opts: { walls?: boolean; shut?: boolean; wave?: boolean }): FlowField {
  const W = 216, H = 180;
  const f = new FlowField(0, 0, W, H, 0.5, { level: 0 });
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (x < 24) {
        f.bed[i] = -2;
        f.source[i] = 1;
        f.depth[i] = 2;
        continue;
      }
      const lake = (x - 120) ** 2 + (y - 90) ** 2 < 40 ** 2;
      f.bed[i] = lake ? 1 : 2 + ((x * 7 + y * 13) % 5) * 0.05;
      if (lake) {
        f.depth[i] = opts.wave && x < 110 ? 1.4 : 1;
        f.rest[i] = 2;
        f.hasRest = true;
      }
      if (opts.walls && x % 36 === 0 && y % 7 === 0) {
        f.wall[i] = 1;
        f.hasWalls = true;
      }
      if (opts.shut && x === 108) {
        f.shut[i] = SHUT.e;
        f.hasShut = true;
      }
    }
  return f;
}

function timeSteps(f: FlowField, wakeAll: boolean, n = REPEAT): number[] {
  for (let i = 0; i < 30; i++) {
    if (wakeAll) f.wakeAll();
    f.step(DT);
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    if (wakeAll) f.wakeAll();
    const t0 = performance.now();
    f.step(DT);
    out.push(performance.now() - t0);
  }
  return out;
}

// 1. The field by itself.
const fieldRows = [
  { label: 'tutto sveglio, senza muri (il caso pieno di D3)', s: stats(timeSteps(refField({ wave: true }), true)) },
  { label: 'tutto sveglio, con muri e una cascata chiusa', s: stats(timeSteps(refField({ wave: true, walls: true, shut: true }), true)) },
  { label: 'a riposo (i blocchi dormono)', s: stats(timeSteps(refField({}), false)) },
  { label: "un'onda nel lago (i blocchi svegli che servono)", s: stats(timeSteps(refField({ wave: true }), false, 120)) },
];
const cells = 216 * 180;

// 2. The seed's kernel with the water declared.
async function boot(): Promise<Kernel> {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, rilievo: { mare: 0 }, nature: { ...DEFAULT_NATURE, automata: [{ id: 'water', family: 'flow' }] } }) };
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
  for (let i = 0; i < 4000 && (k.chunks.get('0,0')?.stage !== 'planned' || k.chunks.get('1,0')?.stage !== 'planned'); i++) {
    k.tick(DT);
    await new Promise((r) => setTimeout(r, 5));
  }
  if (k.chunks.get('1,0')?.stage !== 'planned') throw new Error('i luoghi della prova non sono pianificati');
  return k;
}
const k = await boot();
const S = k.config.chunkSize;
const water = Object.keys(k.palette).find((c) => k.palette[c]!.layer === 'liquid' && k.palette[c]!.depth === 'shallow')!;
const [west, east] = [k.chunks.get('0,0')!, k.chunks.get('1,0')!];
const pond = (t: string, cols: number[]) => [...t].map((c, i) => (cols.includes(i % S) && i >= 5 * S && i < 11 * S ? water : c)).join('');
west.tiles = pond(west.tiles, [S - 2, S - 1]);
east.tiles = pond(east.tiles, [0, 1]);
const a = k.automata as unknown as { tick: (...x: unknown[]) => void };
const kk = k as unknown as { waterTick: () => void };
const parts = { automata: [] as number[], water: [] as number[] };
const tick0 = a.tick.bind(k.automata), water0 = kk.waterTick.bind(k);
a.tick = (...x: unknown[]) => {
  const t0 = performance.now();
  tick0(...x);
  parts.automata.push(performance.now() - t0);
};
kk.waterTick = () => {
  const t0 = performance.now();
  water0();
  parts.water.push(performance.now() - t0);
};
// The levels of the places first (made again when a place comes, with or without the water): then the bind alone.
const tl = performance.now();
for (const ch of k.chunks.values()) k.groundAt(ch.cx * S, ch.cy * S);
const levelsMs = performance.now() - tl;
const t0 = performance.now();
k.automata.reset();
k.automata.syncWindow();
const bindMs = performance.now() - t0;
const grids = () => k.automata.gridsOf('water') as FlowField[];
const windowCells = grids().reduce((n, f) => n + f.n, 0);
const run = (n: number) => {
  parts.automata.length = 0;
  parts.water.length = 0;
  for (let i = 0; i < n; i++) k.tick(DT);
  return { automata: stats(parts.automata), water: stats(parts.water) };
};
run(60);
const atRest = run(REPEAT);
const before = k.groundAt(S - 1, 7) / LEVEL;
let dug = 0;
for (let r = 5; r < 11; r++) for (const c of [S + 2, S + 3]) if (k.dig(c, r, -4)) dug++;
if (dug !== 12) throw new Error(`scavate ${dug} caselle su 12`);
const filling = run(240);
let settled = 0;
while (grids().some((f) => f.moving) && settled < 6000) {
  k.tick(DT);
  settled++;
}
const after = k.groundAt(S - 1, 7) / LEVEL;
const filled = [5, 6, 7, 8, 9, 10].every((r) => [S + 2, S + 3].every((c) => k.palette[k.tileAt(c, r) ?? '']?.layer === 'liquid'));
if (!filled) throw new Error('la buca non si è riempita');

const rows = {
  load: { staticMs: automatonLoadMs({ id: 'water', family: 'flow' }), budget: LOAD_BUDGET_MS, substeps: flowSubsteps({ family: 'flow' }) },
  field: fieldRows.map((r) => ({ label: r.label, median: r3(r.s.median), p95: r3(r.s.p95), max: r3(r.s.max), nsPerCell: r3((r.s.median * 1e6) / cells) })),
  kernel: { windowCells, bindMs: r3(bindMs), levelsMs: r3(levelsMs), atRest, filling, settledSeconds: r3((240 + settled) / 60), pond: { before, after } },
};

const out = opt('--json');
if (out) writeFileSync(out, JSON.stringify(rows, null, 2));
const md = [
  '# L’acqua che scorre (T483): le misure in Node',
  '',
  `\`npx vite-node lab/scripts/misura-acqua.ts\` (Node ${process.version}, ${REPEAT} passi a riga). Il carico statico del \`flow\` ai predefiniti di D3: ${r3(rows.load.staticMs)} ms/tick su ${rows.load.budget} (${rows.load.substeps} sottopasso a passo).`,
  '',
  '## Il campo da solo, 216 × 180 celle (la finestra di riferimento a due celle per lato di casella)',
  '',
  '| caso | mediana ms | p95 | max | ns/cella |',
  '|---|---:|---:|---:|---:|',
  ...rows.field.map((r) => `| ${r.label} | ${r.median} | ${r.p95} | ${r.max} | ${r.nsPerCell} |`),
  '',
  'T482 (ADR-0254) misurava il passo intero a 1,244 ms (32 ns a cella) senza sonno né sorgenti.',
  '',
  '## Il kernel del seme con l’acqua dichiarata',
  '',
  `La finestra: ${windowCells} celle (${k.chunks.size} luoghi caricati); legarla tutta dai piani (\`syncWindow\` da capo, coi livelli dei luoghi già fatti): ${rows.kernel.bindMs} ms; i livelli dei luoghi, fatti prima: ${rows.kernel.levelsMs} ms. Quando la finestra scorre si legano solo le celle dei luoghi nuovi.`,
  '',
  '| fase | automi, mediana ms/tick | p95 | max | acqua nei piani (`flowTick`), mediana | p95 | max |',
  '|---|---:|---:|---:|---:|---:|---:|',
  `| a riposo | ${r3(atRest.automata.median)} | ${r3(atRest.automata.p95)} | ${r3(atRest.automata.max)} | ${r3(atRest.water.median)} | ${r3(atRest.water.p95)} | ${r3(atRest.water.max)} |`,
  `| una buca di 12 caselle si riempie (4 s) | ${r3(filling.automata.median)} | ${r3(filling.automata.p95)} | ${r3(filling.automata.max)} | ${r3(filling.water.median)} | ${r3(filling.water.p95)} | ${r3(filling.water.max)} |`,
  '',
  `Tutti i blocchi dormono di nuovo dopo ${rows.kernel.settledSeconds} s di mondo; lo stagno era al livello ${before} ed è al livello ${after} (le sorgenti del disegno).`,
  '',
];
const mdOut = opt('--md');
if (mdOut) writeFileSync(mdOut, md.join('\n'));
console.log(md.join('\n'));
