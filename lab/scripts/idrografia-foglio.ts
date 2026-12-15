// T701 (ADR-0370): a hydrographic sheet as the kernel makes it (src/kernel/hydro.ts, hydrosample.ts), on the seed's world with a seed and a
// nature, without a Genesis and without a call; its numbers (those of the tables of docs/design/idrografia.md § 4.5) and its map.
//
//   npx vite-node lab/scripts/idrografia-foglio.ts -- [--mondo collinare|vero|arcipelago] [--tema western|pirates|…] [--seme 1337 | --semi a,b,…]
//                                                     [--foglio i,j] [--foto <cartella>] [--json f]
//
// With --foglio other than 0,0 the sheets between it and the first along the row are made first (west to east, or east to west), each taking
// the fronts of the one before: the map then shows the rivers that come in. Nothing is written in any universe.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Kernel } from '../../src/kernel/kernel';
import { bundledFiles } from '../../src/kernel/bundle';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { WORLD_THEMES } from '../../src/kernel/themes';
import { encodeSheet, fallsOf, riverWidth, sheetErrors, sheetFrame, type HydroSamples, type HydroSheet, type Side } from '../../src/kernel/hydro';
import { SheetSampling, sheetFrom } from '../../src/kernel/hydrosample';
import { png } from './png';

const args = process.argv.filter((a) => a !== '--').slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const kind = opt('--mondo') ?? 'collinare';
const theme = opt('--tema');
const seeds = (opt('--semi') ?? opt('--seme') ?? '1337').split(',').map(Number);
const [wantI, wantJ] = (opt('--foglio') ?? '0,0').split(',').map(Number);
const foto = opt('--foto');
const json = opt('--json');
const say = (s: string) => console.log(s);

const reports: unknown[] = [];
for (const seed of seeds) await sheetOfSeed(seed);

async function sheetOfSeed(seed: number): Promise<void> {
  const cfg = JSON.parse(bundledFiles['universe.json']!);
  const nature = kind === 'arcipelago' ? { geography: 'archipelago', relief: 'true' } : kind === 'vero' ? { geography: 'continent', relief: 'true' } : { geography: 'continent' };
  const files: Record<string, string> = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, seed, nature: { ...cfg.nature, ...nature } }, null, 2) + '\n' };
  if (theme) {
    const t = WORLD_THEMES.find((w) => w.id === theme);
    if (!t) throw new Error(`--tema: uno fra ${WORLD_THEMES.map((w) => w.id).join(', ')}`);
    files['prompts/theme.md'] = t.text;
  }
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
  const source = k.hydroSource();
  if (!source) throw new Error('questo mondo non ha acqua da far scorrere (il vuoto)');
  const premises = k.hydroPremises();
  const S = k.config.chunkSize;

  /** The sheets from the first to the one asked for, along its row then its column: each takes the fronts of the one before. */
  const made = new Map<string, { sheet: HydroSheet; samples: HydroSamples; sampleMs: number; routeMs: number }>();
  function make(i: number, j: number): void {
    const frame = sheetFrame(0, i, j, S, premises.cell);
    let t = performance.now();
    const job = new SheetSampling(source!, frame);
    job.step();
    const sampleMs = performance.now() - t;
    const around: Partial<Record<Side, HydroSheet>> = {};
    ([[0, -1, 0], [1, 1, 0], [2, 0, -1], [3, 0, 1]] as const).forEach(([side, dx, dy]) => {
      const nb = made.get(`${i + dx},${j + dy}`);
      if (nb) around[side] = nb.sheet;
    });
    t = performance.now();
    const sheet = sheetFrom(job.samples, seed, premises, { around });
    made.set(`${i},${j}`, { sheet, samples: job.samples, sampleMs, routeMs: performance.now() - t });
  }
  for (let i = 0; i !== wantI; i += Math.sign(wantI)) make(i, 0);
  for (let j = 0; j !== wantJ; j += Math.sign(wantJ)) if (!made.has(`${wantI},${j}`)) make(wantI, j);
  make(wantI, wantJ);

  const { sheet, samples, sampleMs, routeMs } = made.get(`${wantI},${wantJ}`)!;
  const frame = samples.frame;
  const n = frame.n;
  const ends: Record<string, number> = {}, from: Record<string, number> = {};
  for (const rv of sheet.rivers) (ends[rv.end] = (ends[rv.end] ?? 0) + 1), (from[rv.from] = (from[rv.from] ?? 0) + 1);
  const falls = fallsOf(sheet);
  const text = encodeSheet(sheet);
  const land = samples.sea.reduce((s, v) => s + (v ? 0 : 1), 0);
  const report = {
    kind, theme, seed, sheet: [wantI, wantJ], cell: frame.cell, premises,
    ms: { samples: Math.round(sampleMs), route: Math.round(routeMs) },
    sea: +(1 - land / (n * n)).toFixed(3),
    rivers: sheet.rivers.length, from, ends, riverCells: sheet.rivers.reduce((s, r) => s + r.cells.length, 0),
    widthAtEnd: sheet.rivers.reduce<Record<number, number>>((acc, r) => ((acc[riverWidth(r.q[r.q.length - 1], premises)] = (acc[riverWidth(r.q[r.q.length - 1], premises)] ?? 0) + 1), acc), {}),
    inflows: sheet.inflows.length,
    lakes: sheet.lakes.length, lakeCells: sheet.lakes.map((l) => l.cells.length).sort((a, b) => b - a), salt: sheet.lakes.filter((l) => l.terminal).length, dug: sheet.lakes.filter((l) => l.dug).length,
    falls: falls.length, fallsOverJump: falls.filter((f) => f.high).length, highestFall: Math.max(0, ...falls.map((f) => f.drop)),
    deltas: sheet.rivers.filter((r) => r.delta).length, dryBeds: sheet.rivers.filter((r) => r.dry).length,
    cutCells: sheet.rivers.reduce((s, r) => s + r.cut.filter((c) => c > 0).length, 0), deepestCut: Math.max(0, ...sheet.rivers.flatMap((r) => r.cut)),
    errors: sheetErrors(sheet), bytes: text.length,
  };
  say(`# ${kind}${theme ? ` (${theme})` : ''}, seme ${seed}, foglio ${wantI},${wantJ}: ${n} × ${n} celle di ${frame.cell} caselle; campione ${(sampleMs / 1000).toFixed(1)} s, bacini ${routeMs.toFixed(0)} ms`);
  say(`  mare ${(report.sea * 100).toFixed(1)} %; ${report.rivers} fiumi (${JSON.stringify(from)}), dove finiscono ${JSON.stringify(ends)}; ${report.riverCells} celle di fiume; larghezza alla fine ${JSON.stringify(report.widthAtEnd)}`);
  say(`  laghi ${report.lakes} (${report.salt} salati, ${report.dug} di pianura; celle ${JSON.stringify(report.lakeCells.slice(0, 12))}); ingressi dai fogli accanto ${report.inflows}`);
  say(`  cascate ${report.falls} (oltre il salto ${report.fallsOverJump}, la più alta ${report.highestFall} livelli); delta ${report.deltas}; letti asciutti ${report.dryBeds}; celle di letto scavato ${report.cutCells} (al più ${report.deepestCut} livelli)`);
  say(`  il foglio scritto: ${(text.length / 1024).toFixed(1)} KB; errori ${JSON.stringify(report.errors)}`);

  if (foto) {
    mkdirSync(foto, { recursive: true });
    // A pixel a tile for a cell of 6 (864 pixels a side), and for the islands.
    const scale = frame.cell;
    const W = n * scale;
    const data = new Uint8ClampedArray(W * W * 4);
    let lo = Infinity, hi = -Infinity;
    for (let c = 0; c < n * n; c++) if (!samples.sea[c]) (lo = Math.min(lo, samples.elev[c])), (hi = Math.max(hi, samples.elev[c]));
    const put = (x: number, y: number, rgb: readonly [number, number, number]) => {
      if (x < 0 || y < 0 || x >= W || y >= W) return;
      const p = (Math.floor(y) * W + Math.floor(x)) * 4;
      data[p] = rgb[0];
      data[p + 1] = rgb[1];
      data[p + 2] = rgb[2];
      data[p + 3] = 255;
    };
    for (let y = 0; y < W; y++)
      for (let x = 0; x < W; x++) {
        const c = Math.floor(y / scale) * n + Math.floor(x / scale);
        if (samples.sea[c]) put(x, y, [29, 63, 115]);
        else {
          const v = hi > lo ? (samples.elev[c] - lo) / (hi - lo) : 0.5;
          const g = Math.round(105 + 135 * v);
          put(x, y, [Math.round(g * 0.93), g, Math.round(g * 0.8)]);
        }
      }
    const centre = (c: number): [number, number] => [((c % n) + 0.5) * scale, (Math.floor(c / n) + 0.5) * scale];
    const disc = (x: number, y: number, r: number, rgb: readonly [number, number, number]) => {
      for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) if (dx * dx + dy * dy <= r * r + 0.3) put(x + dx, y + dy, rgb);
    };
    const line = (a: [number, number], b: [number, number], w: number, rgb: readonly [number, number, number]) => {
      const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2));
      for (let s = 0; s <= steps; s++) disc(a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps, w / 2, rgb);
    };
    sheet.lakes.forEach((lake) => {
      const rgb: [number, number, number] = lake.terminal ? [222, 226, 214] : lake.dug ? [90, 200, 200] : [62, 175, 214];
      for (const c of lake.cells) for (let y = 0; y < scale; y++) for (let x = 0; x < scale; x++) put((c % n) * scale + x, Math.floor(c / n) * scale + y, rgb);
    });
    const SIDE_STEP = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;
    for (const rv of sheet.rivers) {
      const last = rv.cells.length - 1;
      for (const c of rv.dry ?? []) disc(...centre(c), 0.8, [214, 176, 110]);
      for (let i = 0; i < last; i++) line(centre(rv.cells[i]), centre(rv.cells[i + 1]), riverWidth(rv.q[i], premises), rv.cut[i] > 2 ? [20, 50, 170] : [40, 110, 235]);
      const end = centre(rv.cells[last]);
      if (rv.to >= 0) line(end, centre(rv.to), riverWidth(rv.q[last], premises), [40, 110, 235]);
      else if (rv.end === 'edge' && rv.side !== undefined) line(end, [end[0] + SIDE_STEP[rv.side][0] * scale * 0.5, end[1] + SIDE_STEP[rv.side][1] * scale * 0.5], riverWidth(rv.q[last], premises), [230, 60, 230]);
      else disc(...end, 2, [240, 210, 40]);
      if (rv.cells.length === 1 && rv.to < 0) disc(...end, 1, [40, 110, 235]);
      for (const branch of rv.delta ?? []) for (let i = 0; i + 1 < branch.length; i++) line(centre(branch[i]), centre(branch[i + 1]), 1.5, [120, 190, 255]);
      if (rv.from === 'spring') disc(...centre(rv.cells[0]), 1.5, [40, 220, 90]);
      else if (rv.from === 'inflow') disc(...centre(rv.cells[0]), 2.5, [255, 255, 255]);
    }
    for (const f of falls) {
      const a = centre(f.from), b = centre(f.to);
      disc((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1.5, f.high ? [255, 30, 30] : [255, 150, 60]);
    }
    const file = path.join(foto, `foglio-${kind}${theme ? `-${theme}` : ''}-${seed}${wantI || wantJ ? `-${wantI}_${wantJ}` : ''}.png`);
    writeFileSync(file, png({ w: W, h: W, data }));
    say(`  la carta: ${file} (${W} pixel di lato: verde le sorgenti, rosso le cascate oltre il salto, arancio le altre, viola dove un fiume esce dal foglio, bianco dove entra, giallo dove si secca, sabbia il letto asciutto, celeste i laghi, bianchi i salati, più scuro il letto scavato)`);
  }
  reports.push(report);
}

if (json) {
  mkdirSync(path.dirname(json), { recursive: true });
  writeFileSync(json, JSON.stringify(reports.length === 1 ? reports[0] : reports, null, 1) + '\n');
}
process.exit(0);
