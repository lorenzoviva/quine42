// T704 (ADR-0381): the hydrography of a universe born before it, measured on copies of universes on disk (never one a world is running on;
// nothing is written: the repository is in memory and the plans are only read). For each universe two kernels on the local models: one
// as every kernel before this one opened it (no Genesis in its log: no hydrography), and this kernel as a server opens it (its Genesis in
// the log, its maps listed: the hydrography beyond what it had seen). Criterion 16: every place it had seen laid by both, the same draft,
// tiles and levels, alone and then with the new places beside the old waters loaded; where the old waters that leave the seen land end
// (the sea, a lake, the edge of the sheet, where they dry), whether each meets its river on the border, and the step there.
//   npx vite-node lab/scripts/idrografia-visto.ts -- universes/<nome> [universes/<nome> …] [--json lab/idrografia/visto.json]
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { readConfig } from '../../src/kernel/universe';
import { Kernel, type Chunk } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { frameOf, parseSheet, sheetPath, sheetOfPlace, type HydroSheet } from '../../src/kernel/hydro';
import { LEVEL } from '../../src/kernel/relief';
import { planetLocal, planetPlace } from '../../src/kernel/planets';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';
import type { UniverseBackend } from '../../src/kernel/universes';

const args = process.argv.slice(2).filter((a) => a !== '--');
const jsonAt = args.indexOf('--json');
const jsonOut = jsonAt >= 0 ? args[jsonAt + 1] : undefined;
const dirs = args.filter((a, i) => !a.startsWith('--') && (jsonAt < 0 || i !== jsonAt + 1));
const say = (s: string) => console.log(s);

const models = () => {
  const ai = new MockAiModels();
  ai.latency = 0;
  return ai;
};

interface Laid {
  draft: string;
  tiles: string;
  levels: number[];
}
function laid(k: Kernel, cx: number, cy: number): Laid {
  const S = k.config.chunkSize;
  const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
  const levels: number[] = [];
  for (let r = 0; r < S; r++) for (let c = 0; c < S; c++) levels.push(Math.round(k.groundAt(cx * S + c, cy * S + r) / LEVEL));
  return { draft: ch.draft, tiles: ch.tiles, levels };
}

const report: Record<string, unknown> = {};
for (const dir0 of dirs) {
  const dir = path.resolve(dir0);
  const name = path.basename(dir);
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const files: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = await fs.readFile(path.join(dir, p), 'utf8');
  const up = prepareUniverse(files, bundledFiles);
  const cfg = readConfig(up.files).config;
  const maps = (await fs.readdir(path.join(dir, 'maps'))).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
  const store: ChunkStore = {
    async load(key) {
      const t = await fs.readFile(path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`), 'utf8').catch(() => undefined);
      return t ? (JSON.parse(t) as ChunkRecord) : undefined;
    },
    async save() {},
    async clear() {},
  };
  // The repository of the universe as a server gives it: its maps listed, its log with the Genesis; nothing reaches the disk.
  const backend: UniverseBackend = {
    name,
    listMaps: async () => maps.map((file) => ({ file, name: '', layout: '' })),
    commit: async () => null,
    checkout: async () => null,
    reset: async () => undefined,
  };
  const past = execFileSync('git', ['log', '--format=%h%x09%s', '--grep=^genesi:', '-n', '1'], { cwd: dir, encoding: 'utf8' })
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((l) => {
      const [id, message] = l.split('\t');
      return { id, message, author: 'Concilio', time: 0 };
    });
  const t0 = performance.now();
  const before = await Kernel.boot({ files: up.files, store: memoryStore(), ai: models(), chunks: store });
  const tBoot0 = performance.now();
  const after = await Kernel.boot({ files: up.files, store: memoryStore(), ai: models(), chunks: store, backend, past: past as never });
  const bootMs = performance.now() - tBoot0;
  say(`\n## ${name} (${cfg.name}, seme ${cfg.seed}, ${cfg.nature.relief === 'true' ? 'rilievo vero' : 'colline'}${cfg.nature.geography === 'archipelago' ? ', arcipelago' : ''}${cfg.nature.planets?.length ? `, ${cfg.nature.planets.length} pianeti` : ''})`);
  say(`  prima: idrografia ${before.hydroWorld()}; dopo: ${after.hydroWorld()} (tarda ${after.lateHydro()}), avvio ${Math.round(bootMs)} ms`);
  if (!after.lateHydro()) {
    report[name] = { late: false };
    continue;
  }
  // The places it had seen, as the kernel listed them (its world, its signature).
  const seen = [...(after as unknown as { lateSeen: { places: Set<string> } }).lateSeen.places].map((k) => k.split(',').map(Number) as [number, number]);
  const seenSet = new Set(seen.map(([x, y]) => `${x},${y}`));
  // Every seen place by both kernels.
  const tPlan = performance.now();
  for (const [cx, cy] of seen) await before.planAhead(cx, cy);
  const tSheet = performance.now();
  for (const [cx, cy] of seen) await after.planAhead(cx, cy);
  const afterMs = performance.now() - tSheet;
  const was = new Map(seen.map(([cx, cy]) => [`${cx},${cy}`, laid(before, cx, cy)]));
  const diff = (): { places: number; tiles: number; levels: number; worst: string[] } => {
    let places = 0, tiles = 0, levels = 0;
    const worst: string[] = [];
    for (const [cx, cy] of seen) {
      const a = laid(after, cx, cy), b = was.get(`${cx},${cy}`)!;
      const t = [...a.tiles].filter((c, i) => c !== b.tiles[i]).length;
      const l = a.levels.filter((v, i) => v !== b.levels[i]).length;
      if (t || l || a.draft !== b.draft) {
        places++;
        if (worst.length < 6) worst.push(`${cx},${cy}: ${t} caselle, ${l} livelli${a.draft !== b.draft ? ', bozza' : ''}`);
      }
      tiles += t;
      levels += l;
    }
    return { places, tiles, levels, worst };
  };
  const alone = diff();
  say(`  criterio 16, i ${seen.length} luoghi visti caricati da soli: ${alone.places} diversi (${alone.tiles} caselle, ${alone.levels} livelli) ${alone.worst.join('; ')}`);
  // The sheets made, and the old waters.
  const S = after.config.chunkSize;
  const sheets = new Map<string, HydroSheet>();
  for (const [cx, cy] of seen) {
    const band = (after as unknown as { bandOf(x: number): number }).bandOf(cx);
    const [i, j] = sheetOfPlace(band ? planetLocal(cx, band, S) : cx, cy);
    const p = sheetPath(band, i, j);
    if (!sheets.has(p) && after.files[p]) sheets.set(p, parseSheet(after.files[p])!);
  }
  const ends: Record<string, number> = {};
  const olds: Array<{ sheet: HydroSheet; k: number; cx: number; cy: number; vertical: boolean; fx: number; fy: number; tx: number; ty: number }> = [];
  let blockedPlaces = 0;
  for (const [p, sheet] of sheets) {
    blockedPlaces += sheet.seen?.length ?? 0;
    const f = frameOf(sheet);
    const shift = (x: number) => x + (sheet.band ? planetPlace(sheet.band, S) * S : 0);
    const tileOf = (c: number) => [shift(f.x0 + (c % f.n) * f.cell), f.y0 + Math.floor(c / f.n) * f.cell];
    sheet.inflows.forEach((w, k) => {
      if (w.from === undefined) return;
      // The river it starts, or the water its cell is already of (a river that runs there, a lake; else the sea: no river starts in it).
      let r = sheet.rivers.findIndex((rv) => rv.from === 'inflow' && rv.source === k);
      if (r < 0) r = sheet.rivers.findIndex((rv) => rv.cells.includes(w.cell));
      let end = r >= 0 ? sheet.rivers[r].end : sheet.lakes.some((l) => l.cells.includes(w.cell)) ? 'lake' : 'sea';
      for (let guard = 0; r >= 0 && guard < 4096 && end === 'river'; guard++) {
        const to = sheet.rivers[r].to;
        r = sheet.rivers.findIndex((o, n) => n !== r && o.cells.includes(to));
        end = r < 0 ? 'river' : sheet.rivers[r].end;
      }
      ends[end] = (ends[end] ?? 0) + 1;
      const [fx, fy] = tileOf(w.from), [tx, ty] = tileOf(w.cell);
      olds.push({ sheet, k, cx: Math.floor(tx / S), cy: Math.floor(ty / S), vertical: Math.floor(fx / S) !== Math.floor(tx / S), fx, fy, tx, ty });
    });
    say(`  ${p}: ${sheet.rivers.length} fiumi, ${sheet.lakes.length} laghi, ${sheet.seen?.length ?? 0} luoghi visti nel foglio, ${sheet.inflows.filter((w) => w.from !== undefined).length} acque vecchie`);
  }
  say(`  le acque vecchie che escono dal visto (${olds.length}), dove finiscono: ${JSON.stringify(ends)}`);
  // The new places beside them: whether each old water meets its river on the border, and the step there.
  const liquid = (x: number, y: number) => {
    const ch = after.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`);
    return !!ch && after.palette[ch.tiles[(y - ch.cy * S) * S + (x - ch.cx * S)]]?.layer === 'liquid';
  };
  for (const o of olds) if (!seenSet.has(`${o.cx},${o.cy}`)) await after.planAhead(o.cx, o.cy);
  let met = 0;
  const steps: Record<string, number> = {};
  const unmet: string[] = [];
  for (const o of olds) {
    const line = (seenSide: boolean) =>
      Array.from({ length: S }, (_, a): [number, number] =>
        o.vertical
          ? [o.fx < o.tx ? (seenSide ? o.cx * S - 1 : o.cx * S) : seenSide ? o.cx * S + S : o.cx * S + S - 1, o.cy * S + a]
          : [o.cx * S + a, o.fy < o.ty ? (seenSide ? o.cy * S - 1 : o.cy * S) : seenSide ? o.cy * S + S : o.cy * S + S - 1],
      );
    const a = line(true), b = line(false);
    const at = b.findIndex(([x, y], n) => liquid(x, y) && liquid(a[n][0], a[n][1]));
    if (at < 0) {
      if (unmet.length < 6) unmet.push(`${o.cx},${o.cy}`);
      continue;
    }
    met++;
    const step = Math.round(after.groundAt(b[at][0] + 0.5, b[at][1] + 0.5) / LEVEL) - Math.round(after.groundAt(a[at][0] + 0.5, a[at][1] + 0.5) / LEVEL);
    steps[step] = (steps[step] ?? 0) + 1;
  }
  say(`  sul bordo: ${met} su ${olds.length} si incontrano col fiume nuovo${unmet.length ? ` (non: ${unmet.join(' ')})` : ''}; il salto (nuovo − vecchio, livelli): ${JSON.stringify(steps)}`);
  const beside = diff();
  say(`  criterio 16 coi luoghi nuovi accanto caricati: ${beside.places} diversi (${beside.tiles} caselle, ${beside.levels} livelli) ${beside.worst.join('; ')}`);
  say(`  tempi: prima ${Math.round(tSheet - tPlan)} ms per posare il visto, dopo ${Math.round(afterMs)} ms (il foglio compreso)`);
  report[name] = { seen: seen.length, inSheets: blockedPlaces, sheets: [...sheets.keys()], alone, oldWaters: olds.length, ends, met, steps, beside, bootMs: Math.round(bootMs), totalMs: Math.round(performance.now() - t0) };
}
if (jsonOut) await fs.writeFile(jsonOut, `${JSON.stringify(report, null, 2)}\n`);
process.exit(0);
