// T702 (ADR-0372): what the tests of the hydrography in the world share: a universe born with its hydrography (as a Genesis of today
// leaves it), the places along its rivers, and what is asked of them once the kernel laid them.
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore, type KeyValueStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { LEVEL } from '../src/kernel/relief';
import { frameOf, parseSheet, sheetPath, type HydroRiver, type HydroSheet } from '../src/kernel/hydro';
import type { WORLD_THEMES } from '../src/kernel/themes';
import { worldFiles, type Nature } from './idrografia-criteri';

/** The files of a universe born with its hydrography: the seed's with another seed and nature, and the mark the Genesis writes. */
export function wateredFiles(nature: Nature, seed: number, theme?: (typeof WORLD_THEMES)[number]['id'], hydro = true): Record<string, string> {
  const files = worldFiles(nature, seed, theme);
  const cfg = JSON.parse(files['universe.json']);
  return { ...files, 'universe.json': JSON.stringify({ ...cfg, nature: { ...cfg.nature, ...(hydro ? { hydro: true } : {}) } }, null, 2) + '\n' };
}

export async function wateredWorld(nature: Nature, seed: number, theme?: (typeof WORLD_THEMES)[number]['id'], store: KeyValueStore = memoryStore(), files = wateredFiles(nature, seed, theme)): Promise<Kernel> {
  return Kernel.boot({ files, store, ai: new MockAiModels() });
}

/**
 * The universe of a kernel as it was born before the hydrography (T702): the same files, its nature without `hydro`, opened by a new
 * kernel. What a Genesis of before T702 left: the rivers and the ponds are its generator's.
 */
export async function bornBefore(k: Kernel): Promise<Kernel> {
  const files = { ...k.repo.working };
  const cfg = JSON.parse(files['universe.json']);
  delete cfg.nature?.hydro;
  files['universe.json'] = `${JSON.stringify(cfg, null, 2)}\n`;
  const ai = new MockAiModels();
  ai.latency = 0;
  return Kernel.boot({ files, store: memoryStore(), ai });
}

/** The first sheet of the world's band 0, as the kernel wrote it in the universe. */
export function firstSheet(k: Kernel): HydroSheet {
  const sheet = parseSheet(k.files[sheetPath(0, 0, 0)]);
  if (!sheet) throw new Error('il foglio 0_0_0 non è scritto');
  return sheet;
}

/** The places of a river of a sheet, in the order its water crosses them (each once), with the place its water goes on to. */
export function placesOf(sheet: HydroSheet, rv: HydroRiver): Array<[number, number]> {
  const f = frameOf(sheet);
  const out: Array<[number, number]> = [];
  const seen = new Set<string>();
  const add = (c: number) => {
    const p: [number, number] = [f.px0 + Math.floor((c % f.n) / f.per), f.py0 + Math.floor(Math.floor(c / f.n) / f.per)];
    if (seen.has(p.join())) return;
    seen.add(p.join());
    out.push(p);
  };
  rv.cells.forEach(add);
  if (rv.to >= 0) add(rv.to);
  return out;
}

/** The rivers of a sheet that reach the sea from a spring through the most places, the longest first. */
export function longRivers(sheet: HydroSheet): HydroRiver[] {
  return sheet.rivers.filter((r) => r.from === 'spring' && r.end === 'sea').sort((a, b) => placesOf(sheet, b).length - placesOf(sheet, a).length || b.cells.length - a.cells.length);
}

/** What a place laid by the kernel is, for a comparison between two kernels: its draft, its tiles, the level of every tile. */
export function laid(k: Kernel, cx: number, cy: number): { draft: string; tiles: string; levels: number[] } {
  const S = k.config.chunkSize;
  const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
  const levels: number[] = [];
  for (let r = 0; r < S; r++) for (let c = 0; c < S; c++) levels.push(Math.round(k.groundAt(cx * S + c, cy * S + r) / LEVEL));
  return { draft: ch.draft, tiles: ch.tiles, levels };
}

/** Whether a tile of the loaded world is water, and its level. */
export function waterAt(k: Kernel, x: number, y: number): number | undefined {
  const S = k.config.chunkSize;
  const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`);
  if (!ch) return undefined;
  const code = ch.tiles[(y - ch.cy * S) * S + (x - ch.cx * S)];
  return k.palette[code]?.layer === 'liquid' ? Math.round(k.groundAt(x, y) / LEVEL) : undefined;
}

/**
 * From a tile of water down the loaded world, by tiles of water side by side whose level never rises: whether the water arrives at
 * `arrived(x, y)` (the sea, a lake). The tiles seen, at most `cap`.
 */
export function flowsTo(k: Kernel, x0: number, y0: number, arrived: (x: number, y: number) => boolean, cap = 20000): { arrived: boolean; seen: number; lowest: number } {
  const start = waterAt(k, x0, y0);
  if (start === undefined) return { arrived: false, seen: 0, lowest: NaN };
  const seen = new Set<string>([`${x0},${y0}`]);
  const queue: Array<[number, number, number]> = [[x0, y0, start]];
  let lowest = start;
  for (let q = 0; q < queue.length && seen.size < cap; q++) {
    const [x, y, lv] = queue[q];
    if (arrived(x, y)) return { arrived: true, seen: seen.size, lowest };
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, ny = y + dy;
      const key = `${nx},${ny}`;
      if (seen.has(key)) continue;
      const nl = waterAt(k, nx, ny);
      if (nl === undefined || nl > lv) continue;
      seen.add(key);
      lowest = Math.min(lowest, nl);
      queue.push([nx, ny, nl]);
    }
  }
  return { arrived: false, seen: seen.size, lowest };
}
