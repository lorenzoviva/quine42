// T698: the worlds the scripts of docs/design/idrografia.md read, and the generator patched for them (lab only, never in the game). A
// universe on disk with its seen places laid as they are (copies, never the originals), or the seed's kernel with another seed and nature.
// Two functions are added to the generator only here: `water_origin` (which of its choices made a tile water) and `cell_samples` (the land's
// level, the continent, the humidity and the hills' noise at the cells of a sheet, without making a place).
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { DEFAULT_NATURE } from '../../src/kernel/nature';
import { groundAt as islandGround, islandRelief, islandsOfPlace } from '../../src/kernel/islands';
import { planetLocal } from '../../src/kernel/planets';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';
import type { ChunkPlan } from '../../src/kernel/agents/cartography';
import type { FileMap } from '../../src/kernel/types';

/**
 * Where the draft's water comes from, tile by tile (the choices of `tile_at` replayed): R the river's line, P a pond or an oasis
 * (`h < 0.3`), C the coastal water, O the open sea; r where the river's line runs and something else came first (the start square, the
 * shore, a rock of the hills); `.` elsewhere. And the samples of a row of cells of a sheet: for each, the lowest level of the true relief over
 * `sub × sub` points of the cell, and at its centre the continent, the humidity and the hills' noise (`lv,cont,umid,h`, `;` between cells).
 */
const LAB_LUA = `
-- T698 (lab only): where the draft's water comes from.
function M.water_origin(cx, cy, seed, size)
  local out, C = {}, {}
  local nature = world.nature()
  local islands = is_data(nature) and nature.geography == "archipelago"
  local true_relief = is_data(nature) and nature.relief == "true"
  local climates = admitted_climates(nature)
  for row = 0, size - 1 do
    for col = 0, size - 1 do
      local wx, wy = cx * size + col, cy * size + row
      local code = tile_at(C, wx, wy, seed, islands, true_relief, climates)
      local fiume = math.abs(vnoise(C, wx / 55, wy / 55, seed + 17) - 0.5) < 0.014
      local o = "."
      if code == "o" then o = "O"
      elseif code == "w" then
        local _, _, cont = bioma(C, wx, wy, seed)
        if (not islands) and cont < 0.28 then o = "C"
        elseif fiume then o = "R"
        else o = "P" end
      elseif fiume then o = "r" end
      out[#out + 1] = o
    end
  end
  return table.concat(out)
end

-- T698 (lab only): the samples of a row of cells of a sheet. The sandbox passes four arguments: the points a side, the step and the count in
-- one (sub * 1000000 + step * 1000 + count); the true relief is read at sub points a side, the hills (the kernel's) only for the climate.
function M.cell_samples(x0, y0, meta, seed)
  local out, C = {}, {}
  local sub, step, count = meta // 1000000, (meta // 1000) % 1000, meta % 1000
  for i = 0, count - 1 do
    local cx = x0 + i * step
    local low = nil
    for a = 0, sub - 1 do
      for b = 0, sub - 1 do
        local wx = cx + math.floor((a + 0.5) * step / sub)
        local wy = y0 + math.floor((b + 0.5) * step / sub)
        local lv = relief_at(C, wx, wy, seed)
        if low == nil or lv < low then low = lv end
      end
    end
    local mx, my = cx + math.floor(step / 2), y0 + math.floor(step / 2)
    local _, umid, cont = bioma(C, mx, my, seed)
    local h = fbm(C, mx, my, seed)
    out[#out + 1] = string.format("%d,%.4f,%.4f,%.4f", low, cont, umid, h)
  end
  return table.concat(out, ";")
end
`;

export function patched(files: FileMap): FileMap {
  const p = 'modules/world.terrain/logic.lua';
  const src = files[p];
  if (!src || !/\nreturn M\s*$/.test(src)) throw new Error(`${p}: non è il generatore del seme (manca «return M» in fondo)`);
  return { ...files, [p]: src.replace(/\nreturn M\s*$/, `\n${LAB_LUA}\nreturn M\n`) };
}

interface Inside {
  draftBand?: number;
  draftBefore: { climates?: boolean; nature?: boolean };
  bandSeed(b: number): number;
  lattice(cx: number): string | undefined;
  courseOf(cx: number, cy: number): unknown;
}

/** The origin of a tile of the hydrography (T708, `hydroInfoAt`): the river (its springs and deltas too), the lake, the dry bed. */
const HYDRO_ORIGIN: Record<string, string> = { river: 'R', delta: 'R', spring: 'R', lake: 'P', dry: 'D' };

/** The origin of the draft's water of a place, as `genDraft` would draw it for that plan (its band, its marks). */
export function originOf(k: Kernel, cx: number, cy: number, plan?: Pick<ChunkPlan, 'climates' | 'nature' | 'hydro'>): string {
  const S = k.config.chunkSize;
  const kk = k as unknown as Inside;
  const band = k.bandOf(cx);
  kk.draftBand = band;
  kk.draftBefore = { climates: !!plan && plan.climates !== true, nature: !!plan && plan.nature !== true };
  let value: unknown;
  try {
    value = k.runModule('world.terrain', 'water_origin', band ? planetLocal(cx, band, S) : cx, cy, kk.bandSeed(band), S).value;
  } finally {
    kk.draftBand = undefined;
    kk.draftBefore = {};
  }
  let o = typeof value === 'string' && value.length === S * S ? value : '?'.repeat(S * S);
  // The archipelago (T441): the kernel's islands decide the sea, the shallows and the beach over the generator's.
  if (kk.lattice(cx) === 'archipelago' && !(plan && plan.nature !== true)) {
    const f = islandsOfPlace(k.config.seed, cx, cy, S);
    const out: string[] = [];
    for (let i = 0; i < S * S; i++) {
      const g = islandGround(f, cx * S + (i % S) + 0.5, cy * S + Math.floor(i / S) + 0.5).ground;
      out.push(g === 'sea' ? 'O' : g === 'shallows' ? 'S' : g === 'beach' ? '.' : o[i] === 'O' ? 'L' : o[i]);
    }
    o = out.join('');
  }
  // A place with the mark of the hydrography (T708): its waters are the sheet's, as the kernel lays them (the river's line of the noise is
  // not drawn there): R a river, P a lake, D the bed of a river that dried; the generator's sea and coast as they are.
  if (plan?.hydro === true) {
    kk.courseOf(cx, cy);
    const out: string[] = [];
    for (let i = 0; i < S * S; i++) {
      const info = k.hydroInfoAt(cx * S + (i % S) + 0.5, cy * S + Math.floor(i / S) + 0.5);
      out.push(info ? (HYDRO_ORIGIN[info.kind] ?? 'R') : o[i] === 'R' || o[i] === 'P' || o[i] === 'r' ? '.' : o[i]);
    }
    o = out.join('');
  }
  return o;
}

export async function filesOf(dir: string): Promise<FileMap> {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const raw: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) raw[p] = await fs.readFile(path.join(dir, p), 'utf8');
  return prepareUniverse(raw, bundledFiles).files;
}

/** The places a universe on disk has seen: one plan in maps/ each (`<nome>_<seme>_<hash>_<cx>_<cy>.json`). */
export async function seenPlaces(dir: string): Promise<Array<[number, number]>> {
  const maps = (await fs.readdir(path.join(dir, 'maps'))).filter((f) => f.endsWith('.json'));
  return maps.map((f) => /_(-?\d+)_(-?\d+)\.json$/.exec(f)).filter((m): m is RegExpExecArray => !!m).map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
}

/** A universe on disk with every plan of its name and seed laid as it is (`reloadPlanned`: never planned anew). */
export async function seenWorld(dir: string): Promise<{ k: Kernel; name: string; loaded: number; plans: number }> {
  const files = patched(await filesOf(dir));
  const store: ChunkStore = {
    async load(key) {
      const t = await fs.readFile(path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`), 'utf8').catch(() => undefined);
      return t ? (JSON.parse(t) as ChunkRecord) : undefined;
    },
    async save() {},
    async clear() {},
  };
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: store });
  const places = await seenPlaces(dir);
  let loaded = 0;
  for (const [cx, cy] of places) if (await k.reloadPlanned(cx, cy)) loaded++;
  return { k, name: path.basename(dir), loaded, plans: places.length };
}

/** The kinds of world the scripts make from the seed: the hills of today, the true relief of a continent, an archipelago. */
export type WorldKind = 'collinare' | 'vero' | 'arcipelago';

/** The seed's kernel with another seed and nature (no Genesis, no call): the generator of the seed, as `rete-gradini.ts` does. */
export async function seedWorld(kind: string, seed: number): Promise<Kernel> {
  const cfg = JSON.parse(bundledFiles['universe.json']!);
  const terrain = JSON.parse(bundledFiles['modules/world.terrain/manifest.json']!);
  const nature = { ...DEFAULT_NATURE, ...(kind === 'arcipelago' ? { geography: 'archipelago', relief: 'true' } : kind === 'vero' ? { relief: 'true' } : {}) };
  // With the true relief the mountain is bare rock one walks (as the Genesis makes it, `baseCodesFor(true)`).
  if (nature.relief === 'true') terrain.tiles.k = { id: 'mountain', name: 'monte', description: 'roccia nuda di montagna', color: '#6e6a66', solid: false, cross: 'walk', layer: 'ground', speed: 0.9 };
  const files = patched({
    ...bundledFiles,
    'universe.json': JSON.stringify({ ...cfg, seed, nature }, null, 2) + '\n',
    'modules/world.terrain/manifest.json': JSON.stringify(terrain, null, 2) + '\n',
  });
  return Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
}

/** What a sheet of cells is made of, sampled from the world without making a place (§ 4.2 of the study: the sheet the kernel prepares). */
export interface SheetSamples {
  n: number;
  cell: number;
  x0: number;
  y0: number;
  elev: Float32Array;
  sea: Uint8Array;
  rain: Float32Array;
  seaLevel: number;
  /** Milliseconds the samples took. */
  ms: number;
}

/**
 * The samples of a sheet of `n × n` cells of `cell` tiles from the tile (x0, y0): the land's level (the lowest of `sub × sub` points, every tile
 * of the cell by default; the
 * hills' relief of the kernel, or the generator's true relief, under the kernel's islands in an archipelago), the open sea (the generator's
 * continent, or the kernel's sea around its islands), the humidity of the climate as the rain.
 */
export function sampleSheet(k: Kernel, kind: string, n: number, cell: number, x0: number, y0: number, sub = cell): SheetSamples {
  const t0 = performance.now();
  const N = n * n;
  const elev = new Float32Array(N), rain = new Float32Array(N);
  const sea = new Uint8Array(N);
  const trueRelief = kind !== 'collinare';
  const islands = kind === 'arcipelago';
  const seed = k.config.seed;
  for (let j = 0; j < n; j++) {
    // A row in pieces of 36 cells: a call of the sandbox reads at most 36 · sub² points (its ceiling on the instructions of a call).
    const cells: string[] = [];
    for (let i0 = 0; i0 < n; i0 += 36) {
      const count = Math.min(36, n - i0);
      const row = k.runModule('world.terrain', 'cell_samples', x0 + i0 * cell, y0 + j * cell, (trueRelief ? sub : 1) * 1000000 + cell * 1000 + count, seed).value;
      const got = typeof row === 'string' ? row.split(';') : [];
      for (let i = 0; i < count; i++) cells.push(got[i] ?? '0,0.5,0.5,0.5');
    }
    for (let i = 0; i < n; i++) {
      const c = j * n + i;
      const [lv, cont, umid, h] = (cells[i] ?? '0,0.5,0.5,0.5').split(',').map(Number);
      const mx = x0 + i * cell + Math.floor(cell / 2), my = y0 + j * cell + Math.floor(cell / 2);
      rain[c] = Math.max(0, Math.min(1, umid));
      if (islands) {
        const g = islandGround(islandsOfPlace(seed, mx, my, 1), mx + 0.5, my + 0.5).ground;
        sea[c] = g === 'sea' || g === 'shallows' ? 1 : 0;
        // The kernel's islands over the generator's relief, one tile (a place one tile wide), at the centre and at the sub-samples' lowest.
        const lifted = islandRelief(Int16Array.of(lv), Int16Array.of(lv), seed, mx, my, 1).levels[0];
        elev[c] = sea[c] ? Math.min(0, lifted) : lifted;
      } else if (trueRelief) {
        sea[c] = cont < 0.24 || (cont < 0.28 && h < 0.45) ? 1 : 0;
        elev[c] = lv;
      } else {
        sea[c] = cont < 0.24 || (cont < 0.28 && h < 0.45) ? 1 : 0;
        let low = Infinity;
        for (let a = 0; a < sub; a++)
          for (let b = 0; b < sub; b++) low = Math.min(low, k.relief.level(x0 + i * cell + Math.floor(((a + 0.5) * cell) / sub), y0 + j * cell + Math.floor(((b + 0.5) * cell) / sub)));
        // The land never lies under the sea (`worldLevels`): what is lower is the sea's level.
        elev[c] = Math.max(low, k.seaLevel);
      }
    }
  }
  return { n, cell, x0, y0, elev, sea, rain, seaLevel: k.seaLevel, ms: performance.now() - t0 };
}
