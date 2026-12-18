// T700: the least habitable floor, 9 tiles² where one walks on the ground storey, 3 tiles wide (a room of 3 × 3, the author's of 15/12),
// measured in the universes on disk; offline, without calls, writing nothing in them unless `--ripara` is given:
//   npx vite-node lab/scripts/taglia-minima.ts -- <universo>… [--raggio 3] [--tag <tag>] [--semi 6] [--taratura] [--solo-complessi]
//     [--foto <cartella>] [--anche <id,…>] [--json <file>] [--ripara]
// T722 (TM6): `--ripara` applies the free density bridge (`vpt` in `models/index.json`) to every Medium / legacy small-lot building under the
// habitable floor where enlarging the same voxels reaches 9 tiles² × 3 wide with a standing door and fits its lots (within 0.5 tile overhang):
// never while a multiplayer world is lit or another generation holds the lock (gate of ADR-0143), tagging `prima-di-taglia-minima` before
// committing (never overwriting an existing tag), and printing `finito — N passi in questa esecuzione` for the pipeline generator (T709).
// Every universe is read as the browser takes it (`prepareUniverse`, a kernel on the local models), its places within `--raggio` of the start
// reloaded from their plans (`reloadPlanned`: the maps on disk, never planned anew). The measure of a building (`floorOf`) is on the walk the
// Sculptor's checks measure on (`walkIn`: from the ground in front, through the door the action `open` takes away): on the ground storey, the
// covered floor where a body's centre stands reached from the door, widened by the body's half-width (tiles² of floor), how wide it is inside (the
// shorter side of its box, on the rows a body wide), its largest room and its largest square (the «sala»), the same under a ceiling a storey high.
// Then:
//  1. every lot within the radius with the building it wears (the Sculptor's structure, the world's common house, the seed's, a card's, a complex,
//     the ghost of one that waits for its model), its program run at the lot's seed as the world runs it;
//  2. every building of the library (classes `structure` and `building`) at its first seed, with what it is: a dwelling (`isDwelling`, the common
//     houses, the role `dwelling`), a landmark nobody enters (`landmarkClassOf`), another building one enters; for a Medium under the floor, the
//     density that would show the same voxels with the floor and a door a person goes through, on its lot (the free bridge, as `--ripara`);
//  3. the lots of the radius by their sides;
//  4. the buildings of the complexes, massing by massing on `--semi` seeds, in bays of 2 × 2 tiles, as one sees them: with or without a square of
//     2 × 2 covered bays on the ground (rooms, porticoes, the stair core: a floor 3 tiles wide needs one); since T721 (TM5) what the kernel
//     made of the small ones (`smallBuildings`: the small ones before, the bays joined to the building beside, the annexes of one bay and their
//     cap, the bays become terraces) and what is left without the square that is not an annex (none); `--solo-complessi` measures only these;
//  5. `--taratura`: boxes of known size (a room of 3 × 3 inside, the Medium proposed, today's Medium, a corridor) measured the same way;
//  6. `--foto`: the buildings under the floor and the world's common houses at the scale of the world (80 pixels a tile) beside the generic
//     person, front and side, with the plan of the ground storey (what a body walks on reached from the door in green, the tiles drawn); and one
//     sheet per universe with the person, the smallest Medium worn, the common house of a small lot and of a large one, a Large, side by side.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { BODY_R, habitablePartsOf, headroomAbove, isGhostModel, largestSquare, MODELS_INDEX, runForm, stepOf, vptOf, walkIn, type ModelInfo } from '../../src/kernel/forms';
import { annexCap, apartColumns, runMassing } from '../../src/kernel/complex';
import { kernelModel } from '../../src/kernel/regenerate';
import { classFit } from '../../src/mj/check';
import { NARROW, roomsOf } from '../../src/kernel/interior';
import { classOf, growsByRules, isDwelling, landmarkClassOf, PARTS, partVoxels, tilesOf } from '../../src/mj/classes';
import { cartoonRender, render, sheet, type Picture } from '../../src/mj/photo';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';
import type { Grid3, PaletteEntry } from '../../src/mj/engine';
import { takeGeneration } from '../../server/generation';
import { png } from './png';

/** Backup tag placed on HEAD before `--ripara` writes `models/index.json` (T722, never overwrites an existing tag). */
export const BEFORE_TAG = 'prima-di-taglia-minima';

/** The least floor of a building one enters (the author's of 15/12): a square of 3 × 3 tiles where one walks on the ground storey. */
const LEAST_SIDE = 3;
/** The seed's generics (the «Casa a graticcio», the «Casetta»): aurora's common houses. */
const GENERICS = new Set(['structure', 'building']);
const r2 = (v: number) => Math.round(v * 100) / 100;
const it = (v: number) => r2(v).toFixed(2).replace('.', ',');
const tiles = (v: readonly number[]) => v.map(it).join(' × ');
/** Under the floor, one voxel of tolerance: the side is measured in voxels. */
const under = (side: number, vpt: number) => side * vpt < LEAST_SIDE * vpt - 1;
/** Under the floor of 9 tiles² (the same tolerance, a voxel on each side of the square). */
const scant = (floor: number, vpt: number) => floor < ((LEAST_SIDE * vpt - 1) / vpt) ** 2;
/**
 * The verdict on a ground storey: under 9 tiles² of floor reached from the door, or narrower than 3 tiles inside (the shorter side of the box
 * of that floor: a building one walks in, not a corridor), is under the least habitable floor (`soglia`); a building over it with no room of
 * 3 × 3 (its largest square of floor, the rooms as they are divided) is noted apart (`sala`).
 */
export const verdict = (f: Pick<Floor, 'floor' | 'inside' | 'side' | 'vpt'>): '' | 'soglia' | 'sala' =>
  scant(f.floor, f.vpt) || under(f.inside, f.vpt) ? 'soglia' : under(f.side, f.vpt) ? 'sala' : '';
const VERDICT = { soglia: '**sotto la soglia**', sala: 'nessuna sala 3 × 3', '': 'no' } as const;

/** The free density bridge found for a Medium / legacy small building under the habitable floor (T700, T722). */
export interface Bridge {
  vpt: number;
  box: number[];
  floor: number;
  inside: number;
  door?: number;
  storeys: number;
  lot: boolean;
  why?: string;
}

/** A single model enlarged by `enlargeByDensity`. */
export interface DensityFix {
  id: string;
  from: number;
  to: number;
  box: number[];
  floor: number;
  inside: number;
  door?: number;
  worn: number;
}

/** Outcome of `enlargeByDensity` on one universe (T722). */
export interface DensityRepairResult {
  universe: string;
  fixes: DensityFix[];
  skipped: Array<{ id: string; reason: string }>;
  tag?: 'made' | 'there';
  commit?: string;
  error?: string;
}

/** The ground storey of a building as a body finds it from its door. */
interface Floor {
  vpt: number;
  /** The visible box, tiles. */
  box: [number, number, number];
  /** Storeys reached on foot (over the ground). */
  storeys: number;
  /** The tallest door leaf the action `open` takes away (tiles), if any. */
  door?: number;
  /** The side of the largest square of covered floor where a body walks on the ground storey, reached from the door, wall to wall (tiles). */
  side: number;
  /** How wide the building is inside: the shorter side of the box of that floor (partitions, a stair, a hearth do not narrow it; the door's way out does not widen it). */
  inside: number;
  /** Its area, tiles² of the body's centre. */
  area: number;
  /** The floor a body walks on there, tiles² of floor (the centres widened by the body's half-width): «tiles of floor». */
  floor: number;
  /** The largest room of it (cut at the passages narrower than `NARROW`, as `storeyFloors`), tiles² of floor. */
  room: number;
  /** The same square under a ceiling a storey high (1.875 tiles, `PARTS.storey`). */
  upright: number;
  /** The square of the covered floor where a body stands on the ground storey, reached or not. */
  any: number;
  /** The highest ceiling over the ground storey, tiles. */
  clear: number;
  grid?: Grid3;
  palette?: Record<string, PaletteEntry>;
  /** How it was run (to measure it again at another density). */
  run?: { base: number; actions: Parameters<typeof walkIn>[4]; seed: number };
  /** The plan of the ground storey: 0 outside, 1 wall at body height, 2 covered floor not reached, 3 walked from the door; X × Y. */
  plan?: Uint8Array;
}

/** What a program is on its ground storey (`walkIn` from the front, the door open): see `Floor`. */
export function floorOf(grid: Grid3, palette: Record<string, PaletteEntry>, vpt: number, base: number, actions: Parameters<typeof walkIn>[4], seed: number, box: [number, number, number]): Floor {
  const w = walkIn(grid, palette, vpt, base, actions, seed);
  const clearV = partVoxels(vpt).storey.clear;
  const parts = habitablePartsOf(w, vpt, clearV, base);
  const { g, levels } = w;
  const X = g.X, Y = g.Y;
  const step = stepOf(vpt);
  const body = Math.round(2 * BODY_R * vpt);
  const covered = (i: number, z: number) => headroomAbove(levels, i, z) !== undefined;
  const reached = w.celle.filter((c) => c.z >= base - step && covered(c.x + c.y * X, c.z));
  // The ground storey: the lowest storey reached; with none (less covered floor than a storey's), the height most of the reached floor is at, up to a tile over the ground.
  let zg: number | undefined = parts.storeys[0];
  if (zg === undefined && reached.length) {
    const n = new Map<number, number>();
    for (const c of reached) if (c.z <= base + vpt) n.set(c.z, (n.get(c.z) ?? 0) + 1);
    zg = [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
  }
  const doors = parts.doors.length ? Math.max(...parts.doors.map((d) => d.height)) / vpt : undefined;
  const out: Floor = { vpt, box, storeys: parts.storeys.length, ...(doors !== undefined ? { door: doors } : {}), side: 0, inside: 0, area: 0, floor: 0, room: 0, upright: 0, any: 0, clear: 0 };
  if (zg === undefined) return out;
  const mask = new Uint8Array(X * Y), up = new Uint8Array(X * Y), anyMask = new Uint8Array(X * Y);
  let area = 0, top = 0;
  for (const c of reached) {
    if (Math.abs(c.z - zg) > 1) continue;
    const i = c.x + c.y * X;
    const head = headroomAbove(levels, i, c.z)!;
    if (!mask[i]) (mask[i] = 1), area++;
    top = Math.max(top, head);
    if (head >= clearV) up[i] = 1;
  }
  // Covered floor where a body stands, reached or not (as `standingCells`): a room the door does not lead to is still a room's size.
  for (let y = 0; y < Y; y++)
    for (let x = 0; x < X; x++) {
      const i = x + y * X;
      for (let l = levels.start[i]; l < levels.start[i + 1]; l++) {
        const z = levels.z[l];
        if (Math.abs(z - zg) > 1) continue;
        const head = headroomAbove(levels, i, z);
        if (head === undefined || head <= step || w.blocks(x, y, z)) continue;
        anyMask[i] = 1;
      }
    }
  // The floor a body walks on: every centre widened by the body's half-width (its box a square, as `rampBlocks` reads it), so a room of
  // 48 voxels at 16 a tile is 48 voxels of floor (the centres stand `ceil(R - 0.5)` voxels off its walls).
  void body;
  const half = Math.max(0, Math.ceil(BODY_R * vpt - 0.5));
  const widen = (cells: Iterable<number>) => {
    const out = new Uint8Array(X * Y);
    for (const i of cells) {
      const x0 = i % X, y0 = Math.floor(i / X);
      for (let dy = -half; dy <= half; dy++)
        for (let dx = -half; dx <= half; dx++) {
          const x = x0 + dx, y = y0 + dy;
          if (x >= 0 && y >= 0 && x < X && y < Y) out[x + y * X] = 1;
        }
    }
    return out;
  };
  const ones = (m: Uint8Array) => {
    const out: number[] = [];
    for (let i = 0; i < m.length; i++) if (m[i]) out.push(i);
    return out;
  };
  const count = (m: Uint8Array) => m.reduce((n, v) => n + v, 0);
  const side = (m: Uint8Array) => largestSquare(widen(ones(m)), X, Y) / vpt;
  const floorMask = widen(ones(mask));
  // How wide it is inside: the shorter side of the box of that floor (the walls between its rooms, a stair or a hearth in the middle do not
  // narrow it; a building one bay wide, a corridor, a cell do). A square of the floor would be broken by a stair block (T700: the Large ones).
  let x0 = X, x1 = -1, y0 = Y, y1 = -1;
  for (let i = 0; i < X * Y; i++)
    if (floorMask[i]) {
      const x = i % X, y = Math.floor(i / X);
      x0 = Math.min(x0, x), x1 = Math.max(x1, x), y0 = Math.min(y0, y), y1 = Math.max(y1, y);
    }
  // The door's way out (the floor reached in front of the walls) is not the inside: the box is taken on the rows with floor at least a body wide.
  const wideRows: number[] = [];
  for (let y = y0; y <= y1; y++) {
    let n = 0;
    for (let x = x0; x <= x1; x++) n += floorMask[x + y * X];
    if (n >= 2 * half + 2 * Math.round(0.3 * vpt)) wideRows.push(y);
  }
  const insideSide = x1 < 0 ? 0 : Math.min(x1 - x0 + 1, wideRows.length ? Math.max(...wideRows) - Math.min(...wideRows) + 1 : 0) / vpt;
  const centres = new Set<number>(ones(mask));
  const rooms = roomsOf(centres, X, Y, Math.round(NARROW * vpt)).map((r) => count(widen(r)) / (vpt * vpt)).sort((a, b) => b - a);
  // The plan: walls at body height over the ground storey, covered floor, the walk.
  const plan = new Uint8Array(X * Y);
  const solid = g.alphabet.map((c) => !!palette[c]?.color && !palette[c]?.hidden && c !== '.');
  const XY = X * Y;
  const anyFloor = widen(ones(anyMask));
  for (let i = 0; i < XY; i++) {
    if (floorMask[i]) plan[i] = 3;
    else if (anyFloor[i]) plan[i] = 2;
    else
      for (let z = zg + step + 1; z <= Math.min(g.Z - 1, zg + Math.ceil(0.7 * vpt)); z++)
        if (solid[g.cells[i + z * XY]]) {
          plan[i] = 1;
          break;
        }
  }
  return { ...out, side: side(mask), inside: insideSide, area: area / (vpt * vpt), floor: count(floorMask) / (vpt * vpt), room: rooms[0] ?? 0, upright: side(up), any: side(anyMask), clear: top / vpt, plan };
}

/** Where a program came from: the last commit that wrote it, read as the kernel writes its messages (T675's `originOf`). */
function originOf(message: string, seedSame: boolean): string {
  if (seedSame) return 'seme';
  if (/, come «.*» \(([^)]+)\) della libreria/.test(message)) return 'riuso della libreria';
  if (/lo stesso programma di un'altra taglia/.test(message)) return "programma di un'altra taglia";
  if (/il modello venuto con le carte|carte portate prima della Genesi/.test(message)) return 'carta';
  if (/rigenera/i.test(message)) return 'rigenerazione';
  if (/^(Concilio: )?scultore: /.test(message)) return 'Scultore';
  if (/nasce dal seme/.test(message)) return 'seme alla nascita';
  return `altro: ${message.slice(0, 40)}`;
}

/** The plan of a ground storey as a picture, 80 pixels a tile: what a body walks on from the door green, the covered floor not reached grey-green, walls dark, tile lines. */
function planPicture(f: Floor, X: number, Y: number): Picture | undefined {
  if (!f.plan) return undefined;
  const px = Math.max(1, Math.round(80 / f.vpt));
  const W = X * px, H = Y * px;
  const data = new Uint8ClampedArray(W * H * 4);
  const colours: Array<[number, number, number]> = [
    [112, 150, 84],
    [60, 52, 48],
    [150, 170, 140],
    [126, 214, 120],
  ];
  for (let y = 0; y < Y; y++)
    for (let x = 0; x < X; x++) {
      // The front (large y) at the bottom, as the photos look at it.
      const c = colours[f.plan[x + y * X]];
      for (let dy = 0; dy < px; dy++)
        for (let dx = 0; dx < px; dx++) {
          const o = ((y * px + dy) * W + x * px + dx) * 4;
          data.set([...c, 255], o);
        }
    }
  // The tiles, from the middle of the box as the world lays it (the model's centre is a lot's centre).
  const line = (o: number) => data.set([30, 30, 30, 255], o);
  for (let k = -16; k <= 16; k++) {
    const vx = X / 2 + k * f.vpt, vy = Y / 2 + k * f.vpt;
    if (vx >= 0 && vx <= X) for (let y = 0; y < H; y++) line((y * W + Math.min(W - 1, Math.round(vx * px))) * 4);
    if (vy >= 0 && vy <= Y) for (let x = 0; x < W; x++) line((Math.min(H - 1, Math.round(vy * px)) * W + x) * 4);
  }
  return { w: W, h: H, data };
}

/** Minimum sorted lot bounds `(short, long)` across all lots that wear a model: a box fits within half a tile overhang per side (`MEDIUM_OVERHANG`). */
interface LotBounds {
  short: number;
  long: number;
}

const fitsLot = (box: readonly number[], bounds: LotBounds = { short: 4, long: 4 }): boolean => {
  const s0 = Math.min(box[0], box[1]), s1 = Math.max(box[0], box[1]);
  return s0 <= bounds.short + 0.5 && s1 <= bounds.long + 0.5;
};

/**
 * The free density bridge for a Medium / legacy small building under the habitable floor (T700, T722): the largest density under its own
 * (never under 8) at which the same voxels reach 9 tiles² × 3 wide inside with a door a person goes through standing (`PARTS.door.height`),
 * measured again at every density because a larger voxel raises steps.
 */
export function findDensityBridge(f: Floor | undefined, bounds?: LotBounds): Bridge | null {
  if (!f?.grid || !f.palette || !f.run) return null;
  let why = '';
  for (let v = f.vpt - 1; v >= 8; v--) {
    const scale = f.vpt / v;
    const g = floorOf(f.grid, f.palette, v, f.run.base, f.run.actions, f.run.seed, f.box.map((t) => t * scale) as [number, number, number]);
    if (verdict(g) === 'soglia') continue;
    if (g.door !== undefined && g.door * v < PARTS.door.height * v - 1) {
      why = `porta ${it(g.door)} a vpt ${v}`;
      continue;
    }
    return {
      vpt: v,
      box: g.box,
      floor: g.floor,
      inside: g.inside,
      ...(g.door !== undefined ? { door: g.door } : {}),
      storeys: g.storeys,
      lot: fitsLot(g.box, bounds),
    };
  }
  return why ? { vpt: 0, box: [], floor: 0, inside: 0, storeys: 0, lot: false, why } : null;
}

/** Whether a library entry is an enterable Medium or legacy small-lot building eligible for the free density bridge (never landmarks, seed, kernel, Large+, cards). */
function isDensityRepairCandidate(id: string, info: ModelInfo, files: Record<string, string>): boolean {
  const cls = classOf(info.class);
  if (!cls || !['structure', 'building'].includes(cls.id)) return false;
  if (kernelModel(id, info) || /^(prop-|complex-|ghost-)/.test(id) || typeof info.brought === 'string') return false;
  if (bundledFiles[`models/${id}.xml`] !== undefined && bundledFiles[`models/${id}.xml`] === files[`models/${id}.xml`]) return false;
  if (growsByRules(cls, info.size)) return false;
  if (info.class === 'building' && !id.startsWith('casa-comune-') && !id.startsWith('struttura-')) return false;
  if (landmarkClassOf(info.name ?? id.replace(/^(struttura|obj)-/, '').replace(/-/g, ' '))) return false;
  return true;
}

/**
 * Free density enlargement for a universe on disk (T722, TM6): lowers `vpt` in `models/index.json` for every eligible Medium / legacy small
 * building under `HABITABLE` whose enlarged voxels reach the habitable floor with a standing door and fit their lots (within 0.5 tile overhang).
 * When `repair` is true, takes the ADR-0143 generation gate (`takeGeneration`), tags `prima-di-taglia-minima` before writing (without overwriting
 * an existing tag), updates `models/index.json` (clearing any stale `floor`), and commits as `Kernel`. Idempotent: a second run finds nothing.
 */
export async function enlargeByDensity(
  universeDir: string,
  opts: { radius?: number; repair?: boolean; tag?: string; log?: (line: string) => void } = {},
): Promise<DensityRepairResult> {
  const dir = path.resolve(universeDir);
  const name = path.basename(dir);
  const R = opts.radius ?? 3;
  const repair = opts.repair ?? true;
  const tagName = opts.tag ?? BEFORE_TAG;
  const log = opts.log ?? (() => {});
  const held = repair ? takeGeneration(path.dirname(dir), name) : undefined;
  if (held && 'error' in held) return { universe: name, fixes: [], skipped: [], error: held.error };
  try {
    const git = (...a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', maxBuffer: 1e9, windowsHide: true });
    const tracked = git('ls-files', '-z').split('\0').filter(Boolean);
    const files: Record<string, string> = {};
    for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = await fs.readFile(path.join(dir, p), 'utf8');
    const up = prepareUniverse(files, bundledFiles);
    const mapFile = (key: string) => path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`);
    const store: ChunkStore = {
      async load(key) {
        const t = await fs.readFile(mapFile(key), 'utf8').catch(() => undefined);
        return t ? (JSON.parse(t) as ChunkRecord) : undefined;
      },
      async save() {},
      async clear() {},
    };
    const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks: store });
    for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) await k.reloadPlanned(x, y);

    const lotBounds = new Map<string, LotBounds>();
    const wornBy = new Map<string, number>();
    for (const id of k.ecs.query('structure', 'form', 'pos', 'origin')) {
      const f = k.ecs.get(id, 'form') as { model: string };
      const p = k.ecs.get(id, 'pos') as { x: number; y: number };
      const o = (k.ecs.get(id, 'origin') as { key: string }).key;
      const ch = k.chunkAt(p.x, p.y);
      if (!ch) continue;
      wornBy.set(f.model, (wornBy.get(f.model) ?? 0) + 1);
      const b = ch.lots[Number(o.slice(o.lastIndexOf('#s') + 2))];
      if (!b) continue;
      const s0 = Math.min(b.x1 - b.x0 + 1, b.y1 - b.y0 + 1);
      const s1 = Math.max(b.x1 - b.x0 + 1, b.y1 - b.y0 + 1);
      const prev = lotBounds.get(f.model);
      lotBounds.set(f.model, prev ? { short: Math.min(prev.short, s0), long: Math.min(prev.long, s1) } : { short: s0, long: s1 });
    }

    const fixes: DensityFix[] = [];
    const skipped: Array<{ id: string; reason: string }> = [];
    for (const [id, info] of Object.entries(k.forms.models())) {
      if (!isDensityRepairCandidate(id, info, up.files)) continue;
      const req = k.forms.request(id, 1, undefined, { bare: true });
      if (!req || req.complex) continue;
      let f: Floor;
      try {
        const r = runForm(req);
        const vpt = req.vpt ?? vptOf(info);
        const fit = classFit(r.grid, r.palette, vpt, tilesOf(classOf(info.class)!, info.size));
        f = {
          ...floorOf(r.grid as Grid3, r.palette, vpt, req.base ?? 0, r.model.actions, req.seed, fit.tiles),
          grid: r.grid as Grid3,
          palette: r.palette,
          run: { base: req.base ?? 0, actions: r.model.actions, seed: req.seed },
        };
      } catch (e) {
        skipped.push({ id, reason: `non gira: ${(e as Error).message.slice(0, 100)}` });
        continue;
      }
      if (verdict(f) !== 'soglia') continue;
      const b = findDensityBridge(f, lotBounds.get(id));
      if (!b || !b.vpt) {
        skipped.push({ id, reason: b?.why ?? 'nessuna densità fino a 8' });
        continue;
      }
      if (!b.lot) {
        skipped.push({ id, reason: `a vpt ${b.vpt} (${tiles(b.box.slice(0, 2))}) non sta nel lotto` });
        continue;
      }
      fixes.push({
        id,
        from: f.vpt,
        to: b.vpt,
        box: b.box,
        floor: b.floor,
        inside: b.inside,
        ...(b.door !== undefined ? { door: b.door } : {}),
        worn: wornBy.get(id) ?? 0,
      });
    }

    if (!repair || !fixes.length) {
      log(`${name}: ${fixes.length} voci ingrandibili per densità${skipped.length ? ` (${skipped.length} da riscolpire)` : ''}`);
      return { universe: name, fixes, skipped };
    }

    // Backup tag before writing (never overwrites an existing tag).
    let tag: 'made' | 'there' = 'there';
    try {
      git('rev-parse', '--verify', '--quiet', `refs/tags/${tagName}`);
    } catch {
      git('tag', tagName, 'HEAD');
      tag = 'made';
    }

    const file = path.join(dir, MODELS_INDEX);
    const index = JSON.parse(await fs.readFile(file, 'utf8')) as Record<string, Record<string, unknown>>;
    const applied: DensityFix[] = [];
    for (const fix of fixes) {
      if (!index[fix.id]) continue;
      const { floor: _stale, ...rest } = index[fix.id];
      index[fix.id] = { ...rest, vpt: fix.to };
      applied.push(fix);
    }
    if (!applied.length) return { universe: name, fixes: [], skipped, tag };

    await fs.writeFile(file, `${JSON.stringify(index, null, 1)}\n`);
    git('add', '--', MODELS_INDEX);
    git(
      '-c', 'user.name=Kernel',
      '-c', 'user.email=kernel@rune.local',
      'commit', '-q', '-m',
      `riparazione (T722, taglia minima): ${applied.map((x) => `${x.id} a vpt ${x.to}`).join(', ')}, ingrandimento gratuito per densità`,
    );
    const commit = git('rev-parse', '--short', 'HEAD').trim();
    log(`riparato ${name}: ${applied.map((x) => `${x.id} ${x.from}→${x.to} (${tiles(x.box.slice(0, 2))}, ${it(x.floor)} caselle²)`).join(', ')} (tag ${tagName}: ${tag}, commit ${commit})`);
    return { universe: name, fixes: applied, skipped, tag, commit };
  } finally {
    held?.release();
  }
}

async function main(): Promise<void> {
const args = process.argv.slice(2).filter((a) => a !== '--');
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const R = Number(opt('--raggio') ?? 3);
const TAG = opt('--tag');
const PHOTOS = opt('--foto');
const JSON_OUT = opt('--json');
const SEEDS = Math.max(1, Math.min(32, Number(opt('--semi') ?? 6)));
const repair = args.includes('--ripara');
const dirs = args.filter((a, i) => !a.startsWith('--') && !['--raggio', '--tag', '--foto', '--json', '--semi', '--anche'].includes(args[i - 1]));

if (repair) {
  let total = 0;
  for (const d of dirs) {
    const r = await enlargeByDensity(d, { radius: R, repair: true, log: (l) => console.log(l) });
    if (r.error) {
      console.log(`errore: ${r.error} — 0 passi in questa esecuzione`);
      process.exit(1);
    }
    total += r.fixes.length;
  }
  console.log(`finito — ${total} passi in questa esecuzione`);
  process.exit(0);
}

const report: Record<string, unknown> = {};
const summary: string[] = [];

/**
 * `--taratura`: the measure on boxes of known size, walls of 2 voxels, a door of 12 × 30 voxels open in the front wall, a flat roof: what a
 * room of 3 × 3 tiles inside, the Medium proposed (4 × 4 at 16), today's Medium (2.5 at 20) and a corridor 2 tiles wide measure.
 */
if (args.includes('--taratura')) {
  const box = (vpt: number, inX: number, inY: number, height = 36, wall = 2) => {
    const X = inX + 2 * wall, Y = inY + 2 * wall, Z = height + 1;
    const cells = new Uint8Array(X * Y * Z);
    for (let z = 0; z < Z; z++)
      for (let y = 0; y < Y; y++)
        for (let x = 0; x < X; x++) {
          const i = x + y * X + z * X * Y;
          if (z === height) cells[i] = 2;
          else if (x < wall || x >= X - wall || y < wall || y >= Y - wall) cells[i] = Math.abs(x + 0.5 - X / 2) <= 6 && y >= Y - wall && z < 30 ? 0 : 1;
        }
    const grid = { X, Y, Z, cells, alphabet: ['.', 'W', 'R'], log: [], epoch: 0 } as unknown as Grid3;
    const palette: Record<string, PaletteEntry> = { W: { color: '#c8b89a' } as PaletteEntry, R: { color: '#8a3b2a' } as PaletteEntry };
    return floorOf(grid, palette, vpt, 0, [], 1, [X / vpt, Y / vpt, Z / vpt]);
  };
  const cases: Array<[string, Floor]> = [
    ['un monolocale di 3 × 3 caselle dentro (48 voxel a 16)', box(16, 48, 48)],
    ['la Media proposta, 4 × 4 caselle a 16 (60 voxel dentro)', box(16, 60, 60)],
    ['la Media di oggi, 2,5 caselle a 20 (46 voxel dentro)', box(20, 46, 46)],
    ['un corridoio di 2 × 6 caselle dentro a 16', box(16, 32, 96)],
    ['un monolocale di 3 × 3 dentro a 20 (60 voxel)', box(20, 60, 60, 44)],
  ];
  console.log('\n| scatola di prova | pavimento dalla porta (caselle²) | largo dentro | quadrato | in piedi | verdetto |');
  console.log('|---|---|---|---|---|---|');
  for (const [what, f] of cases) console.log(`| ${what} | ${it(f.floor)} | ${it(f.inside)} | ${it(f.side)} | ${it(f.upright)} | ${VERDICT[verdict(f)]} |`);
}

for (const d of dirs) {
  const dir = path.resolve(d);
  const name = path.basename(dir);
  const git = (...a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 });
  const started = Date.now();
  const tracked = (TAG ? git('ls-tree', '-r', '--name-only', '-z', TAG) : git('ls-files', '-z')).split('\0').filter(Boolean);
  const files: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = TAG ? git('show', `${TAG}:${p}`) : await fs.readFile(path.join(dir, p), 'utf8');
  const up = prepareUniverse(files, bundledFiles);
  const plans = new Map<string, ChunkRecord>();
  const mapFile = (key: string) => path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`);
  const store: ChunkStore = {
    async load(key) {
      const t = await fs.readFile(mapFile(key), 'utf8').catch(() => undefined);
      if (!t) return undefined;
      plans.set(key.slice(key.lastIndexOf(':') + 1), JSON.parse(t) as ChunkRecord);
      return JSON.parse(t) as ChunkRecord;
    },
    async save() {},
    async clear() {},
  };
  const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks: store });

  // Where every program came from: the last commit that wrote it.
  const origins = new Map<string, { kind: string; when: string }>();
  let current: { when: string; message: string } | undefined;
  for (const line of git('log', '--format=\x01%ad|%s', '--date=format:%d/%m %H:%M', '--name-only', ...(TAG ? [TAG] : []), '--', 'models/').split('\n')) {
    if (line.startsWith('\x01')) {
      const [when, ...rest] = line.slice(1).split('|');
      current = { when, message: rest.join('|') };
      continue;
    }
    const m = /^models\/(.+)\.xml$/.exec(line.trim());
    if (!m || !current || origins.has(m[1])) continue;
    const seedSame = bundledFiles[`models/${m[1]}.xml`] !== undefined && bundledFiles[`models/${m[1]}.xml`] === up.files[`models/${m[1]}.xml`];
    origins.set(m[1], { kind: originOf(current.message, seedSame), when: current.when });
  }
  const origin = (id: string) => origins.get(id) ?? { kind: bundledFiles[`models/${id}.xml`] !== undefined ? 'seme' : up.files[`models/${id}.xml`] === undefined ? 'mai scolpito' : '?', when: '' };

  // `--solo-complessi`: only the massings (section 4), no place reloaded.
  const onlyComplexes = args.includes('--solo-complessi');
  if (!onlyComplexes) for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) await k.reloadPlanned(x, y);

  const cache = new Map<string, Floor>();
  const measure = (model: string, seed: number): Floor | undefined => {
    const key = `${model}#${seed}`;
    if (cache.has(key)) return cache.get(key);
    const info = k.forms.info(model);
    const req = k.forms.request(model, seed, undefined, { bare: true });
    let out: Floor | undefined;
    if (req && !req.complex)
      try {
        const r = runForm(req);
        const vpt = req.vpt ?? vptOf(info);
        const fit = classFit(r.grid, r.palette, vpt, tilesOf(classOf(info?.class ?? 'object')!, info?.size));
        out = { ...floorOf(r.grid as Grid3, r.palette, vpt, req.base ?? 0, r.model.actions, req.seed, fit.tiles), grid: r.grid as Grid3, palette: r.palette, run: { base: req.base ?? 0, actions: r.model.actions, seed: req.seed } };
      } catch (e) {
        console.log(`  (${model} non gira: ${(e as Error).message.slice(0, 120)})`);
      }
    cache.set(key, out as Floor);
    return out;
  };

  /**
   * The bridge (free, until a regeneration sculpts it again): the largest density under its own at which the same voxels give the building the
   * least floor (9 tiles² reached from the door, 3 tiles wide inside) and a door a person goes through standing (the leaf `open` takes away at
   * least `PARTS.door.height`, 1.875 tiles), as `--ripara` (ADR-0334) and T685's capsule at 14 did; never under 8. Measured again at every
   * density: a voxel larger makes a threshold of 3 voxels a higher step (`stepOf`), and the walk may no longer go in. `lot`: whether its box
   * stands on the lots it is worn on (half a tile over the lot at most, into the ring of free ground every building has), or on a lot of 4.
   */
  const bridges = new Map<string, Bridge | null>();
  const lotBounds = new Map<string, LotBounds>();
  const bridgeOf = (model: string, f: Floor | undefined) => {
    if (!f?.grid || !f.palette || !f.run) return undefined;
    if (bridges.has(model)) {
      const cached = bridges.get(model);
      return cached && cached.vpt ? cached : undefined;
    }
    const found = findDensityBridge(f, lotBounds.get(model));
    bridges.set(model, found);
    return found && found.vpt ? found : undefined;
  };

  // --- 1. The lots ------------------------------------------------------------------------------------------------------------------------
  const house = k.terrain?.manifest.commonHouse;
  interface LotRow {
    place: string;
    lot: string;
    w: number;
    h: number;
    lotClass: string;
    concept: string;
    size?: string;
    model: string;
    wanted?: string;
    kind: string;
    landmark: boolean;
    floor?: Floor;
  }
  const lots: LotRow[] = [];
  for (const id of k.ecs.query('structure', 'form', 'pos', 'origin')) {
    const s = k.ecs.get(id, 'structure') as { model?: string; concept: string; class: string; size?: string };
    const f = k.ecs.get(id, 'form') as { model: string; wanted?: string; seed: number };
    const p = k.ecs.get(id, 'pos') as { x: number; y: number };
    const o = (k.ecs.get(id, 'origin') as { key: string }).key;
    const ch = k.chunkAt(p.x, p.y);
    if (!ch) continue;
    const b = ch.lots[Number(o.slice(o.lastIndexOf('#s') + 2))];
    const w = b ? b.x1 - b.x0 + 1 : 0, h = b ? b.y1 - b.y0 + 1 : 0;
    const complex = f.model.startsWith('complex-');
    const ghost = isGhostModel(f.model);
    // A common house is the structure of a lot the plan asks nothing of (`lotsOf`): the world's (`casa-comune-<class>-<hash>`) or, in a world
    // without one (aurora), the seed's generic of the lot's class.
    const kind = complex
      ? 'complesso'
      : ghost
        ? 'fantasma'
        : f.model.startsWith('casa-comune-')
          ? 'casa comune'
          : !s.model && GENERICS.has(f.model)
            ? 'casa comune del seme'
            : k.forms.info(f.model)?.brought
              ? 'carta'
              : origin(f.model).kind;
    if (b) {
      const s0 = Math.min(w, h), s1 = Math.max(w, h);
      const prev = lotBounds.get(f.model);
      lotBounds.set(f.model, prev ? { short: Math.min(prev.short, s0), long: Math.min(prev.long, s1) } : { short: s0, long: s1 });
    }
    lots.push({ place: ch.key, lot: b ? `${w}×${h}` : 'blocco', w, h, lotClass: s.class, concept: s.concept, ...(s.size ? { size: s.size } : {}), model: f.model, ...(f.wanted ? { wanted: f.wanted } : {}), kind, landmark: !!landmarkClassOf(s.concept), ...(!complex && !ghost ? { floor: measure(f.model, f.seed) } : {}) });
  }

  // --- 2. The library's buildings ---------------------------------------------------------------------------------------------------------
  interface EntryRow {
    id: string;
    info: ModelInfo;
    what: 'abitazione' | 'paesaggio costruito' | 'edificio';
    origin: string;
    floor?: Floor;
    worn: number;
  }
  const wornBy = new Map<string, number>();
  for (const l of lots) wornBy.set(l.model, (wornBy.get(l.model) ?? 0) + 1);
  const library: EntryRow[] = [];
  for (const [id, info] of onlyComplexes ? [] : Object.entries(k.forms.models())) {
    const cls = classOf(info.class);
    if (!cls || !['structure', 'building'].includes(cls.id) || /^(corona-|schermo-|circuito-|part-|prop-|complex-|ghost-)/.test(id)) continue;
    const label = `${info.name ?? ''} ${id}`;
    const what = landmarkClassOf(info.name ?? id.replace(/^(struttura|obj)-/, '').replace(/-/g, ' ')) ? 'paesaggio costruito' : id.startsWith('casa-comune-') || info.role === 'dwelling' || isDwelling(label) ? 'abitazione' : 'edificio';
    library.push({ id, info, what, origin: info.brought ? `carta (${info.brought})` : origin(id).kind, floor: measure(id, 1), worn: wornBy.get(id) ?? 0 });
  }

  // --- 4. The buildings of the complexes ----------------------------------------------------------------------------------------------------
  interface MassingRow {
    massing: string;
    /** Buildings as one sees them, after the kernel's pass (T721). */
    buildings: number;
    /** Of them, not annexes and without a square of 2 × 2 covered bays on the ground (none since T721). */
    narrow: number;
    /** The smallest covered ground of a building that is not an annex (bays). */
    least: number;
    footprints: number[];
    /** The annexes (T721), the most at a seed, the seeds over the cap. */
    annexes: number;
    annexMost: number;
    overCap: number;
    /** What the kernel's pass found and did (T721): the small buildings before (of one bay), the bays joined, the bays become terraces. */
    before: { buildings: number; small: number; single: number };
    merged: number;
    terraces: number;
  }
  const massings: MassingRow[] = [];
  const mod = k.complexModule();
  const usedMassings = new Set(lots.filter((l) => l.kind === 'complesso').map((l) => l.model));
  if (mod && (k.config.complexes === true || usedMassings.size))
    for (const m of mod.massings) {
      const xml = k.files[mod.dir + m.program];
      if (!xml) continue;
      const row: MassingRow = { massing: m.name, buildings: 0, narrow: 0, least: Infinity, footprints: [], annexes: 0, annexMost: 0, overCap: 0, before: { buildings: 0, small: 0, single: 0 }, merged: 0, terraces: 0 };
      for (let seed = 1; seed <= SEEDS; seed++) {
        let run;
        try {
          run = runMassing(mod, m, xml, seed, 10_000);
        } catch {
          continue;
        }
        const { massing, buildings, small } = run;
        row.before.buildings += small.before.buildings;
        row.before.small += small.before.small;
        row.before.single += small.before.single;
        row.merged += small.merged;
        row.terraces += small.terraces;
        let annexes = 0, lived = 0;
        for (const b of buildings)
          for (const part of apartColumns(b.columns)) {
            // The covered floor of its ground storey: rooms (H), porticoes and pilotis (P), its stair core (q, Q), as the measure of a building
            // counts covered floor; a floor 3 tiles wide wants a square of 2 × 2 bays of them (a bay is 2 tiles, its walls on its edges).
            const X = massing.X, Y = massing.Y;
            const mask = new Uint8Array(X * Y);
            let rooms = 0;
            for (const c of part) {
              const l = massing.letter(c.x, c.y, 0);
              if (l === 'H' || l === 'P' || l === 'q' || l === 'Q') (mask[c.x + c.y * X] = 1), rooms++;
            }
            row.buildings++;
            if (b.annex) {
              annexes++;
              continue;
            }
            lived++;
            if (largestSquare(mask, X, Y) < 2) row.narrow++;
            row.least = Math.min(row.least, rooms);
            row.footprints.push(rooms);
          }
        row.annexes += annexes;
        row.annexMost = Math.max(row.annexMost, annexes);
        if (annexes > annexCap(lived)) row.overCap++;
      }
      massings.push(row);
    }
  const complexOn = mod ? `${mod.setting}${k.config.complexes === true ? ' (accesi)' : ' (spenti)'}` : 'nessuno';

  // --- The report ------------------------------------------------------------------------------------------------------------------------
  console.log(`\n## ${name}${TAG ? ` (al tag ${TAG})` : ''}\n`);
  console.log(`- casa comune: ${house ? `«${house.slice(0, 70)}»` : 'nessuna: i generici del seme'}; complessi: ${complexOn}; lotti entro ${R} luoghi: ${lots.length}`);
  // The lots by sides.
  const bySide = new Map<string, { n: number; cls: string }>();
  for (const l of lots) if (l.lot !== 'blocco') bySide.set(`${Math.min(l.w, l.h)}×${Math.max(l.w, l.h)}`, { n: (bySide.get(`${Math.min(l.w, l.h)}×${Math.max(l.w, l.h)}`)?.n ?? 0) + 1, cls: l.lotClass });
  console.log(`- lotti per lato (corto×lungo, muri compresi): ${[...bySide].sort((a, b) => b[1].n - a[1].n).map(([s, v]) => `${s} ${v.n} (${v.cls})`).join(', ')}`);
  const bridgeText = (model: string, f: Floor | undefined, enters: boolean) => {
    if (!f || !enters || verdict(f) !== 'soglia' || growsByRules(classOf(k.forms.info(model)?.class ?? 'object')!, k.forms.info(model)?.size)) return '';
    const b = bridgeOf(model, f);
    const no = bridges.get(model)?.why;
    return b ? `a vpt ${b.vpt}: ${tiles(b.box.slice(0, 2))}${b.lot ? '' : ' (non sta nel lotto)'}, ${it(b.floor)} caselle², porta ${b.door !== undefined ? it(b.door) : '-'}` : no ? `nessuna (${no}): si riscolpisce` : 'nessuna fino a 8: si riscolpisce';
  };
  console.log(`\n| lotto | origine | voce (classe, taglia, vpt) | lotti | scatola visibile | piani · porta | pavimento dalla porta · stanza più grande (caselle²) | largo dentro · quadrato dalla porta · in piedi (caselle) | sotto la soglia | ponte gratuito (densità) |`);
  console.log('|---|---|---|---|---|---|---|---|---|---|');
  const groups = new Map<string, LotRow[]>();
  for (const l of lots) groups.set(`${l.model}|${l.kind}`, [...(groups.get(`${l.model}|${l.kind}`) ?? []), l]);
  const rows = [...groups.values()].sort((a, b) => (a[0].floor?.floor ?? 99) - (b[0].floor?.floor ?? 99));
  const range = (xs: number[]) => `${it(Math.min(...xs))}${Math.max(...xs) - Math.min(...xs) > 0.005 ? `-${it(Math.max(...xs))}` : ''}`;
  for (const ls of rows) {
    const l = ls[0];
    const f = l.floor;
    const e = k.forms.info(l.model);
    const sizes = [...new Set(ls.map((x) => x.lot))].join(', ');
    const fs_ = ls.filter((x) => x.floor).map((x) => x.floor!);
    const worst = fs_.sort((a, b) => a.floor - b.floor || a.side - b.side)[0];
    const flag = l.kind === 'complesso' ? 'vedi i complessi' : l.kind === 'fantasma' ? `aspetta ${l.wanted ?? '?'}` : worst ? `${VERDICT[verdict(worst)]}${verdict(worst) && l.landmark ? ' (non si entra)' : ''}` : '?';
    console.log(`| ${l.lotClass} ${sizes} | ${l.kind} | \`${l.model}\` «${l.concept.slice(0, 44)}» (${e?.class ?? '-'}, ${e?.size ?? classOf(e?.class)?.taglia ?? '-'}, ${f?.vpt ?? '-'}) | ${ls.length} in ${new Set(ls.map((x) => x.place)).size} luoghi | ${f ? tiles(f.box) : '-'} | ${f ? `${f.storeys} · ${f.door !== undefined ? it(f.door) : '-'}` : '-'} | ${fs_.length ? `${range(fs_.map((x) => x.floor))} · ${range(fs_.map((x) => x.room))}` : '-'} | ${fs_.length ? `${range(fs_.map((x) => x.inside))} · ${range(fs_.map((x) => x.side))} · ${it(worst.upright)}` : '-'} | ${flag} | ${bridgeText(l.model, worst, !l.landmark && l.kind !== 'complesso' && l.kind !== 'fantasma')} |`);
  }
  const habitable = lots.filter((l) => l.floor && !l.landmark);
  const count = (xs: LotRow[], v: 'soglia' | 'sala') => xs.filter((l) => l.floor && !l.landmark && verdict(l.floor) === v).length;
  const byKind = new Map<string, LotRow[]>();
  for (const l of lots) byKind.set(l.kind, [...(byKind.get(l.kind) ?? []), l]);
  const kinds = [...byKind].map(([kk, xs]) => `${kk} ${count(xs, 'soglia')}+${count(xs, 'sala')}/${xs.length}`).join('; ');
  console.log(`\nLotti con un edificio che si entra: ${habitable.length}; sotto la soglia (9 caselle² di pavimento dalla porta, 3 di larghezza dentro i muri): ${count(lots, 'soglia')}; sopra la soglia ma senza una sala di 3 × 3: ${count(lots, 'sala')}. Per origine (soglia + sala / lotti): ${kinds}.`);
  const byClass = new Map<string, LotRow[]>();
  for (const l of habitable) {
    const e = k.forms.info(l.model);
    const kk = `${l.lotClass} su lotto, voce ${e?.class ?? '-'} ${e?.size ?? classOf(e?.class)?.taglia ?? '-'}`;
    byClass.set(kk, [...(byClass.get(kk) ?? []), l]);
  }
  console.log(`Per classe e taglia (soglia + sala / lotti): ${[...byClass].map(([kk, xs]) => `${kk} ${count(xs, 'soglia')}+${count(xs, 'sala')}/${xs.length}`).join('; ')}.`);

  console.log(`\nLa libreria (classi structure e building, seme 1):\n`);
  console.log(`| voce | che cos'è | classe · taglia · vpt | da dove | lotti nel raggio | scatola visibile | piani · porta | pavimento · stanza più grande (caselle²) | largo dentro · quadrato · in piedi (caselle) | sotto la soglia | ponte gratuito (densità) |`);
  console.log('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const e of library.sort((a, b) => (a.floor?.floor ?? 99) - (b.floor?.floor ?? 99))) {
    const f = e.floor;
    console.log(`| \`${e.id}\` «${(e.info.name ?? '').slice(0, 40)}» | ${e.what} | ${e.info.class} · ${e.info.size ?? classOf(e.info.class)?.taglia} · ${f?.vpt ?? '-'} | ${e.origin} | ${e.worn} | ${f ? tiles(f.box) : '-'} | ${f ? `${f.storeys} · ${f.door !== undefined ? it(f.door) : '-'}` : '-'} | ${f ? `${it(f.floor)} · ${it(f.room)}` : '-'} | ${f ? `${it(f.inside)} · ${it(f.side)} · ${it(f.upright)}` : '-'} | ${f ? `${VERDICT[verdict(f)]}${verdict(f) && e.what === 'paesaggio costruito' ? ' (non si entra)' : ''}` : '?'} | ${bridgeText(e.id, f, e.what !== 'paesaggio costruito')} |`);
  }
  const libStats = (pred: (e: EntryRow) => boolean) => {
    const xs = library.filter(pred).filter((e) => e.floor);
    return `${xs.filter((e) => verdict(e.floor!) === 'soglia').length}+${xs.filter((e) => verdict(e.floor!) === 'sala').length}/${xs.length}`;
  };
  console.log(`\nNella libreria (sotto la soglia + senza sala 3 × 3 / voci): abitazioni ${libStats((e) => e.what === 'abitazione')}, altri edifici che si entrano ${libStats((e) => e.what === 'edificio')}, paesaggio costruito ${libStats((e) => e.what === 'paesaggio costruito')}; Medie e building ${libStats((e) => !growsByRules(classOf(e.info.class)!, e.info.size))}, dalla Grande in su ${libStats((e) => growsByRules(classOf(e.info.class)!, e.info.size))}.`);
  if (massings.length) {
    console.log(`\nI complessi (${mod?.setting}), per massa, ${SEEDS} semi, gli edifici come si vedono (T721: \`smallBuildings\`):\n`);
    console.log('| massa | prima: edifici · senza 2 × 2 vani coperti a terra · di un vano | vani fusi | vani a terrazza | dopo: edifici · annessi (al più a un seme · semi oltre il tetto) | abitati senza 2 × 2 vani | il più piccolo abitato (vani) |');
    console.log('|---|---|---|---|---|---|---|');
    for (const m of massings) console.log(`| ${m.massing} | ${m.before.buildings} · ${m.before.small} · ${m.before.single} | ${m.merged} | ${m.terraces} | ${m.buildings} · ${m.annexes} (${m.annexMost} · ${m.overCap}) | ${m.narrow} | ${m.least === Infinity ? '-' : m.least} |`);
  }
  console.log(`\n(${Math.round((Date.now() - started) / 1000)} s)`);
  summary.push(`| ${name} | ${habitable.length} | ${count(lots, 'soglia')} + ${count(lots, 'sala')} | ${kinds} | ${libStats((e) => e.what === 'abitazione')} | ${libStats((e) => e.what === 'edificio')} | ${libStats((e) => !growsByRules(classOf(e.info.class)!, e.info.size))} | ${libStats((e) => growsByRules(classOf(e.info.class)!, e.info.size))} | ${massings.reduce((s, m) => s + m.narrow, 0)}/${massings.reduce((s, m) => s + m.buildings, 0)} |`);

  report[name] = {
    tag: TAG,
    radius: R,
    commonHouse: house,
    complexes: complexOn,
    lots: lots.map((l) => ({ ...l, floor: l.floor ? { ...l.floor, grid: undefined, palette: undefined, plan: undefined, run: undefined } : undefined, bridge: bridges.get(l.model)?.vpt ? bridges.get(l.model) : undefined })),
    library: library.map((e) => ({ id: e.id, name: e.info.name, class: e.info.class, size: e.info.size, vpt: e.floor?.vpt, what: e.what, origin: e.origin, worn: e.worn, floor: e.floor ? { ...e.floor, grid: undefined, palette: undefined, plan: undefined, run: undefined } : undefined, bridge: bridges.get(e.id)?.vpt ? bridges.get(e.id) : undefined, bridgeWhy: bridges.get(e.id)?.why })),
    massings,
  };

  // --- 5. The photographs ------------------------------------------------------------------------------------------------------------------
  if (PHOTOS) {
    await fs.mkdir(PHOTOS, { recursive: true });
    const person = measure('person', 1);
    const at = (f: Floor | undefined, view: number): Picture | undefined => (f?.grid && f.palette ? render(f.grid, f.palette, view, cartoonRender(Math.max(1, Math.round(80 / f.vpt)))) : undefined);
    const me = at(person, 0);
    const shot = async (file: string, f: Floor | undefined) => {
      const views = [0, 1].map((v) => at(f, v)).filter((p): p is Picture => !!p);
      const plan = f?.grid ? planPicture(f, f.grid.X, f.grid.Y) : undefined;
      if (!views.length || !me) return;
      await fs.writeFile(path.join(PHOTOS, file), png(sheet([me, ...views, ...(plan ? [plan] : [])], 1, 8, [112, 150, 84])));
    };
    const done = new Set<string>();
    // What `--anche` names (the reference column of thalassa, a Large one to look at).
    for (const id of (opt('--anche') ?? '').split(',').filter((x) => x && k.forms.info(x))) {
      done.add(id);
      await shot(`${name}-${id}.png`, measure(id, 1));
    }
    // The lots' buildings under the floor and the common houses; the library's dwellings under it.
    for (const l of lots) {
      if (!l.floor || done.has(l.model)) continue;
      if (!(verdict(l.floor) === 'soglia' || l.kind.startsWith('casa comune'))) continue;
      done.add(l.model);
      await shot(`${name}-${l.model}.png`, l.floor);
    }
    for (const e of library) {
      if (!e.floor || done.has(e.id) || e.what !== 'abitazione' || verdict(e.floor) !== 'soglia') continue;
      done.add(e.id);
      await shot(`${name}-${e.id}.png`, e.floor);
    }
    // The sheet: the person, the smallest Medium worn on a lot, the common houses of a small and of a large lot, front views at the same scale.
    const worn = lots.filter((l) => l.floor && !l.landmark && l.kind !== 'casa comune' && l.kind !== 'casa comune del seme');
    const medium = worn.filter((l) => !growsByRules(classOf(k.forms.info(l.model)?.class ?? 'object')!, k.forms.info(l.model)?.size)).sort((a, b) => a.floor!.floor - b.floor!.floor)[0];
    const small = lots.find((l) => l.kind.startsWith('casa comune') && l.lotClass === 'building' && l.floor);
    const large = lots.find((l) => l.kind.startsWith('casa comune') && l.lotClass === 'structure' && l.floor);
    const big = worn.filter((l) => growsByRules(classOf(k.forms.info(l.model)?.class ?? 'object')!, k.forms.info(l.model)?.size))[0];
    const pics = [me, ...[medium, small, large, big].map((l) => at(l?.floor, 0))].filter((p): p is Picture => !!p);
    if (pics.length > 1) await fs.writeFile(path.join(PHOTOS, `${name}-a-confronto.png`), png(sheet(pics, 1, 12, [112, 150, 84])));
    console.log(`foto: ${done.size} edifici e il confronto (${[medium, small, large, big].map((l) => l?.model ?? '-').join(', ')})`);
  }
}
console.log(`\n| universo | lotti con un edificio che si entra | sotto la soglia + senza sala 3 × 3 | per origine (soglia + sala / lotti) | abitazioni della libreria | altri edifici della libreria | Medie e building della libreria | Grandi e oltre della libreria | edifici dei complessi senza 2 × 2 vani |`);
console.log('|---|---|---|---|---|---|---|---|---|');
for (const s of summary) console.log(s);
if (JSON_OUT) await fs.writeFile(JSON_OUT, JSON.stringify(report, null, 1));
console.log(`\nSoglia: al piano terra, raggiunte a piedi dalla porta, almeno ${LEAST_SIDE * LEAST_SIDE} caselle² di pavimento coperto dove un corpo cammina, larghe almeno ${LEAST_SIDE} caselle (il lato corto del riquadro di quel pavimento: tramezzi, una scala o un camino in mezzo non lo stringono, la via della porta non lo allarga); «sala»: senza un quadrato di ${LEAST_SIDE} × ${LEAST_SIDE} nelle stanze come sono divise. Un voxel di tolleranza.`);
process.exit(0);
}

/**
 * Whether this script is being run directly as a CLI (T758): `vite-node` without `--script` leaves `argv[1]` on `vite-node.mjs` / `cli.mjs`
 * and strips the script path from `argv`, whereas `vite-node --script` puts this file in `argv[1]`. Never runs under Vitest.
 */
export function isDirectRun(argv: readonly string[] = process.argv, env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.VITEST) return false;
  const entry = argv[1];
  if (!entry) return false;
  return /taglia-minima\.ts$/i.test(entry) || /(?:^|[\\/])vite-node(?:[\\/]|$|\.)/i.test(entry);
}

if (isDirectRun()) void main();
