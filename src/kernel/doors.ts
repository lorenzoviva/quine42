// The real doors (T726, C4 of the chain of docs/design/catena-delle-scale.md § 5.3; the author's D3 A of T696: «chiuse casa e stanze, aperti
// di giorno portoni e botteghe, senza chiave»). The leaves of a complex's doors come from the pool of the library (openings.ts, T725) and
// were drawn open in its voxels; here they become doors that open and shut:
//
//   - **the leaf out of the body**: when a complex's form is made (`complexDoors`), every leaf leaves its grid and goes with the form as a
//     piece in its two states (`DoorLeaf`: shut in the opening, open where it stands open, its floor): opening a door moves a piece, it
//     never makes the form again (a block is a grid of tens of millions of voxels with two hundred doors);
//   - **the state on the instance** (`FormComp.doors`, `doorOpen`): the doors not as the rule says, by key. The rule: shut the doors of a
//     home, between two rooms, onto a terrace, of a garage; open by day the portoni and the shops (`HOURLY_DOORS`), shut by night. A door
//     of the hour turned by someone is turned for that half of the day only (its key stamped with it): at dawn and at dusk the rule is
//     the rule again. Saved by origin with the game, on the wire with the form;
//   - **the collision** (`doorGround`): the ground of the form without the leaves, each leaf blocking the floor of its storey under the
//     columns it stands on in its state; and the ground of the ways, every door open (a person opens what is shut on their way);
//   - **the people** (`DoorKeeper`): a person whose way goes through a shut door opens it as they reach it and shuts it behind them, of a
//     complex or of a house the Sculptor made. Of the kernel, never of Lua.
//
// Pure but `DoorKeeper`, whose world is a port: the same doors on every machine.

import { STOREY } from './bricks';
import type { DoorType } from './complexplan';
import type { Levels } from '../mj/mesh';
import type { OpeningHow, OpeningRecord, OpeningType } from './openings';

/** A box of a leaf in the grid of its complex (voxels, after the stretch): its corner, its sides, its cells (codes of the complex's alphabet, x fastest, base64). */
export interface LeafBox {
  x: number;
  y: number;
  z: number;
  X: number;
  Y: number;
  Z: number;
  cells: string;
}

/** A door of a complex with its leaf (T726): who it is, what rule it follows, how it opens, the floor it stands on, its leaf shut and open. */
export interface DoorLeaf {
  /** `doorKey` of its door in the plan. */
  key: string;
  type: OpeningType;
  how: OpeningHow;
  /** The first free voxel over the slab of its storey in the grid (after the stretch): where the leaf stands. */
  floor: number;
  shut: LeafBox;
  /** Where it stands open; absent for a shutter rolled up into its box. */
  open?: LeafBox;
}

/** The key of a door of a plan: its bay (column, row, storey) and the side it is on. */
export const doorKey = (at: readonly number[], d: number): string => `${at[0]},${at[1]},${at[2]},${d}`;

/** A flip of the state as the instance keeps it: a door's key, stamped with the half of the day for a door of the hour. */
const FLIP_RE = /^\d{1,4},\d{1,4},\d{1,3},[0-3](@\d{1,9})?$/;

/** The most doors an instance keeps turned from the rule. */
export const MAX_DOOR_FLIPS = 512;

/** The flips of an instance as the kernel takes them (`FormComp.doors`, the save, the wire): keys that read, sorted, unique, capped; undefined if none. */
export function readFlips(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out = [...new Set(raw.filter((k): k is string => typeof k === 'string' && k.length <= 32 && FLIP_RE.test(k)))].sort().slice(0, MAX_DOOR_FLIPS);
  return out.length ? out : undefined;
}

/** The doors whose rule is the hour (D3 A): the portone and the shop, open by day, shut by night. */
export const HOURLY_DOORS: ReadonlySet<OpeningType> = new Set(['main', 'shop']);

/** What the rule wants of a door (D3 A): open by day the portoni and the shops, every other door shut. */
export const doorRuleOpen = (type: OpeningType, day: boolean): boolean => HOURLY_DOORS.has(type) && day;

/**
 * The half of the day of a time (`Kernel.daylight`: the sun is up while its phase is under half a turn): even by day, odd by night. Under a
 * still light (`nature.day` 0) always the day.
 */
export function doorPeriod(time: number, daySeconds: number, still = false): number {
  if (still || !(daySeconds > 0) || !Number.isFinite(time)) return 0;
  return Math.floor((time / daySeconds + 0.12) * 2);
}

/** Whether a half of the day is the day. */
export const isDayPeriod = (period: number): boolean => ((period % 2) + 2) % 2 === 0;

/** Whether a door is open now: the rule, turned where the instance says (`flips`, a door of the hour only for the half of the day it says). */
export function doorOpen(leaf: Pick<DoorLeaf, 'key' | 'type'>, flips: ReadonlySet<string> | undefined, period: number): boolean {
  const hourly = HOURLY_DOORS.has(leaf.type);
  const rule = doorRuleOpen(leaf.type, isDayPeriod(period));
  const turned = !!flips && (hourly ? flips.has(`${leaf.key}@${period}`) : flips.has(leaf.key));
  return rule !== turned;
}

/**
 * The flips with a door set open or shut now: its old ones gone, a new one where the state is not the rule's, the stale ones of the hour
 * (another half of the day) gone too. Sorted; undefined if none is left.
 */
export function withDoor(flips: readonly string[] | undefined, leaf: Pick<DoorLeaf, 'key' | 'type'>, open: boolean, period: number): string[] | undefined {
  const keep = (flips ?? []).filter((f) => {
    const [k, p] = f.split('@');
    return k !== leaf.key && (p === undefined || Number(p) === period);
  });
  if (open !== doorRuleOpen(leaf.type, isDayPeriod(period))) keep.push(HOURLY_DOORS.has(leaf.type) ? `${leaf.key}@${period}` : leaf.key);
  return readFlips(keep);
}

/** The flips without the stale ones of the hour (another half of the day): the same array where none is. */
export function freshFlips(flips: readonly string[] | undefined, period: number): string[] | undefined {
  if (!flips?.length) return undefined;
  const out = flips.filter((f) => {
    const at = f.indexOf('@');
    return at < 0 || Number(f.slice(at + 1)) === period;
  });
  return out.length === flips.length ? [...flips] : out.length ? out : undefined;
}

// ---------------------------------------------------------------- the cells of a leaf

/** Bytes as base64, in pieces (a leaf of a portone is some thousands). */
export function encodeCells(cells: Uint8Array): string {
  let s = '';
  for (let i = 0; i < cells.length; i += 0x2000) s += String.fromCharCode(...cells.subarray(i, i + 0x2000));
  return btoa(s);
}

const decoded = new WeakMap<object, Uint8Array>();

/** The cells of a leaf's box (x fastest), read once: a box that does not read is empty (rule 7). */
export function leafCells(box: LeafBox): Uint8Array {
  let c = decoded.get(box);
  if (c) return c;
  const n = box.X * box.Y * box.Z;
  c = new Uint8Array(Math.max(0, n));
  try {
    const s = atob(box.cells);
    for (let i = 0; i < Math.min(n, s.length); i++) c[i] = s.charCodeAt(i);
  } catch {
    /* empty */
  }
  decoded.set(box, c);
  return c;
}

const columnsOf = new WeakMap<object, Int32Array>();

/** The columns of a grid `X` wide a leaf's box stands on (some cell of it over the column). */
export function leafColumns(box: LeafBox, X: number): Int32Array {
  let out = columnsOf.get(box);
  if (out) return out;
  const cells = leafCells(box);
  const list: number[] = [];
  for (let y = 0; y < box.Y; y++)
    for (let x = 0; x < box.X; x++) {
      let any = false;
      for (let z = 0; z < box.Z && !any; z++) any = cells[x + y * box.X + z * box.X * box.Y] !== 0;
      if (any) list.push(box.x + x + (box.y + y) * X);
    }
  out = Int32Array.from(list);
  columnsOf.set(box, out);
  return out;
}

// ---------------------------------------------------------------- the leaves out of the complex's grid

/** A leaf as the openings placed it (openings.ts), in the grid before the stretch: its voxels shut and open, each with its colour (1 + an index of `codes`). */
export interface LeafSides {
  /** The door's index in the plan. */
  door: number;
  shut: { at: Int32Array; colour: Uint8Array };
  open: { at: Int32Array; colour: Uint8Array };
  /** The complex's code of each colour of the leaf. */
  codes: number[];
}

/** A grid of voxels (cells written in place). */
interface CellGrid {
  X: number;
  Y: number;
  Z: number;
  cells: Uint8Array;
}

/**
 * The doors of a woven complex with their leaves (the header), taken out of its grid: each leaf the openings placed (`sides`, on the grid
 * `pre` before the stretch) whose door still wears a voice (`opening.model`: the furnishing may have left it bare), in its two states on the
 * grid after the stretch (`storey` voxels a storey, the underground `base` voxels under it); its open voxels, drawn in the grid, cleared
 * there. Pure; the grid written in place.
 */
export function complexDoors(grid: CellGrid, pre: Pick<CellGrid, 'X' | 'Y' | 'Z'>, doors: ReadonlyArray<{ at: readonly number[]; d: number; type: DoorType; opening?: OpeningRecord }>, sides: readonly LeafSides[], storey: number, base: number): DoorLeaf[] {
  const out: DoorLeaf[] = [];
  const XY = grid.X * grid.Y;
  const preXY = pre.X * pre.Y;
  /** The layers after the stretch a layer before it becomes (`stretchVoxels`). */
  const layers = (zs: number): [number, number] => (storey === STOREY ? [zs, zs] : [Math.ceil((zs * storey) / STOREY), Math.ceil(((zs + 1) * storey) / STOREY) - 1]);
  const boxOf = (v: { at: Int32Array; colour: Uint8Array }, codes: readonly number[], clear: boolean): LeafBox | undefined => {
    if (!v.at.length) return undefined;
    const pts: Array<[number, number, number, number]> = [];
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -1, y1 = -1, z1 = -1;
    for (let n = 0; n < v.at.length; n++) {
      const i = v.at[n];
      const x = i % pre.X, y = Math.floor(i / pre.X) % pre.Y, zs = Math.floor(i / preXY);
      const code = codes[v.colour[n] - 1];
      if (!code || x >= grid.X || y >= grid.Y) continue;
      const [a, b] = layers(zs);
      for (let z = a + base; z <= b + base && z < grid.Z; z++) {
        pts.push([x, y, z, code]);
        (x0 = Math.min(x0, x)), (y0 = Math.min(y0, y)), (z0 = Math.min(z0, z)), (x1 = Math.max(x1, x)), (y1 = Math.max(y1, y)), (z1 = Math.max(z1, z));
      }
    }
    if (!pts.length) return undefined;
    const X = x1 - x0 + 1, Y = y1 - y0 + 1, Z = z1 - z0 + 1;
    const cells = new Uint8Array(X * Y * Z);
    for (const [x, y, z, code] of pts) {
      cells[x - x0 + (y - y0) * X + (z - z0) * X * Y] = code;
      // The leaf drawn open in the grid leaves it (only what is still its colour: nothing else stands in its columns).
      if (clear) {
        const g = x + y * grid.X + z * XY;
        if (grid.cells[g] === code) grid.cells[g] = 0;
      }
    }
    return { x: x0, y: y0, z: z0, X, Y, Z, cells: encodeCells(cells) };
  };
  for (const s of sides) {
    const d = doors[s.door];
    const o = d?.opening;
    if (!d || !o?.model || !o.how) continue;
    const shut = boxOf(s.shut, s.codes, false);
    if (!shut) continue;
    const open = boxOf(s.open, s.codes, true);
    let zsLow = Infinity;
    for (let n = 0; n < s.shut.at.length; n++) zsLow = Math.min(zsLow, Math.floor(s.shut.at[n] / preXY));
    out.push({ key: doorKey(d.at, d.d), type: d.type === 'stair' ? 'inner' : d.type, how: o.how, floor: base + layers(zsLow)[0], shut, ...(open ? { open } : {}) });
  }
  return out;
}

const OPENING_TYPE_SET: ReadonlySet<string> = new Set(['main', 'front', 'inner', 'shop', 'garage', 'terrace', 'gate']);
const OPENING_HOW_SET: ReadonlySet<string> = new Set(['swing', 'fold', 'roll', 'slide']);
const BASE64_RE = /^[A-Za-z0-9+/]*={0,2}$/;
/** The most voxels a leaf's box may hold (a leaf of a portone is some thousands): what says more is not a leaf. */
export const LEAF_VOXELS = 1 << 16;

/** A box of a leaf as it came (a form on disk, a worker), within a grid of the sides given; undefined if it does not read. */
function readLeafBox(raw: unknown, X: number, Y: number, Z: number): LeafBox | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const b = raw as Record<string, unknown>;
  const n = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : undefined);
  const x = n(b.x, 0, X - 1), y = n(b.y, 0, Y - 1), z = n(b.z, 0, Z - 1);
  if (x === undefined || y === undefined || z === undefined) return undefined;
  const W = n(b.X, 1, X - x), D = n(b.Y, 1, Y - y), H = n(b.Z, 1, Z - z);
  if (W === undefined || D === undefined || H === undefined || W * D * H > LEAF_VOXELS) return undefined;
  if (typeof b.cells !== 'string' || b.cells.length > Math.ceil((W * D * H) / 3) * 4 || !BASE64_RE.test(b.cells)) return undefined;
  return { x, y, z, X: W, Y: D, Z: H, cells: b.cells };
}

/** The doors of a form as they came (a form on disk, a worker), within its grid; what does not read is left out, at most `MAX_DOOR_FLIPS`. */
export function readDoorLeaves(raw: unknown, X: number, Y: number, Z: number): DoorLeaf[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: DoorLeaf[] = [];
  for (const r of raw.slice(0, MAX_DOOR_FLIPS)) {
    if (!r || typeof r !== 'object') continue;
    const d = r as Record<string, unknown>;
    const shut = readLeafBox(d.shut, X, Y, Z);
    const open = d.open === undefined ? undefined : readLeafBox(d.open, X, Y, Z);
    if (typeof d.key !== 'string' || !FLIP_RE.test(d.key) || d.key.includes('@') || !OPENING_TYPE_SET.has(String(d.type)) || !OPENING_HOW_SET.has(String(d.how)) || !shut || (d.open !== undefined && !open)) continue;
    if (typeof d.floor !== 'number' || !Number.isInteger(d.floor) || d.floor < 0 || d.floor >= Z) continue;
    out.push({ key: d.key, type: d.type as OpeningType, how: d.how as OpeningHow, floor: d.floor, shut, ...(open ? { open } : {}) });
  }
  return out.length ? out : undefined;
}

// ---------------------------------------------------------------- the collision

/** The floor of a column nearest to a height (`levelAt` of forms.ts, here so that this file reads no runner). */
function levelNear(levels: Levels, i: number, at: number): number {
  let best = levels.start[i];
  for (let l = best + 1; l < levels.start[i + 1]; l++) if (Math.abs(levels.z[l] - at) < Math.abs(levels.z[best] - at)) best = l;
  return best;
}

/** What a body stands on in a model (forms.ts `Ground`, without importing it). */
export interface DoorGround {
  floor: Uint8Array;
  block: Uint8Array;
  levels: Levels;
  hole?: Uint8Array;
}

/**
 * The ground of a complex with its doors (the header): the form's ground without the leaves, each leaf (`open(k)`: its state) blocking the
 * floor of its storey under the columns it stands on, and the ground storey's column where that floor is the ground storey's (`base` the
 * form's ground in voxels, as `groundOfForm` reads it). A copy of what changes; the form's arrays are never written.
 */
export function doorGround<G extends DoorGround>(g: G, leaves: readonly DoorLeaf[], open: (k: number) => boolean, X: number, vpt: number, base: number): G {
  const step = Math.round(0.2 * vpt);
  const block = new Uint8Array(g.levels.block);
  const ground = new Uint8Array(g.block);
  leaves.forEach((leaf, k) => {
    const box = open(k) ? leaf.open : leaf.shut;
    if (!box) return;
    for (const c of leafColumns(box, X)) {
      if (c < 0 || c + 1 >= g.levels.start.length) continue;
      const l = levelNear(g.levels, c, leaf.floor);
      if (l >= g.levels.start[c + 1] || Math.abs(g.levels.z[l] - leaf.floor) > step) continue;
      block[l] = 1;
      const groundLevel = base > 0 ? levelNear(g.levels, c, base) : g.levels.start[c];
      if (groundLevel === l) ground[c] = 1;
    }
  });
  return { ...g, block: ground, levels: { ...g.levels, block } };
}

// ---------------------------------------------------------------- where a door is, for the people

/** A box of columns of a grid (voxels, both ends in). */
export interface DoorBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** The columns of a leaf's box. */
export const leafRect = (b: LeafBox): DoorBox => ({ x0: b.x, y0: b.y, x1: b.x + b.X - 1, y1: b.y + b.Y - 1 });

/** What a leaf sweeps between its two places (its arc on its hinge, its path along the wall): the box of both. */
export function leafSweep(leaf: Pick<DoorLeaf, 'shut' | 'open'>): DoorBox {
  const a = leafRect(leaf.shut);
  if (!leaf.open) return a;
  const b = leafRect(leaf.open);
  return { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) };
}

/** What a door is called in a menu (the world's language of the seed): «il portone», «la porta di casa»… */
export function doorWords(leaf: Pick<DoorLeaf, 'type' | 'how'>): string {
  switch (leaf.type) {
    case 'main':
      return 'il portone';
    case 'front':
      return 'la porta di casa';
    case 'shop':
      return 'la porta della bottega';
    case 'garage':
      return leaf.how === 'roll' ? 'la serranda' : 'le porte della rimessa';
    case 'terrace':
      return 'la portafinestra';
    case 'gate':
      return 'il cancello';
    default:
      return 'la porta';
  }
}

/** The tile action of a door (T726): a client says only the tile of the door it turns, the server finds it within the wanderer's reach. */
export const DOOR_ACTION = '_door';
/** How near a door a body is on its storey (tiles: its feet within this of the door's floor). */
export const DOOR_STOREY = 0.6;
/** Every how many ticks the people look at the doors on their way. */
export const DOOR_TICKS = 6;
/**
 * How near a door a wanderer turns it (tiles): from its wall, beyond its jambs, and from the tile a menu or a client names; what stands
 * between them and the door (ahead of them by more than `between`, less than `aside` to the side) takes E instead (`Kernel.doorBefore`).
 */
export const DOOR_USE = { reach: 1.3, beside: 0.4, tile: 1.3, between: 0.2, aside: 0.6 } as const;

/** A door where it stands (carpet space): its middle, along it and across it (unit vectors), half its width and its thickness, its floor (tiles). */
export interface DoorFrame {
  x: number;
  y: number;
  ux: number;
  uy: number;
  nx: number;
  ny: number;
  half: number;
  thick: number;
  floor: number;
}

/**
 * Whether a body at (px, py) going to (gx, gy) goes through a door now (the header): within `reach` of its wall, beside its opening, and its
 * goal beyond the wall (or in its thickness) where the way between crosses the opening.
 */
export function goesThrough(f: DoorFrame, px: number, py: number, gx: number, gy: number, reach: number): boolean {
  const t = (x: number, y: number) => (x - f.x) * f.nx + (y - f.y) * f.ny;
  const u = (x: number, y: number) => (x - f.x) * f.ux + (y - f.y) * f.uy;
  const tp = t(px, py), up = u(px, py), tg = t(gx, gy), ug = u(gx, gy);
  if (![tp, up, tg, ug].every(Number.isFinite) || Math.abs(tp) > reach || Math.abs(up) > f.half + 0.5) return false;
  if (Math.abs(tg) <= f.thick) return Math.abs(ug) <= f.half + 0.25;
  if (Math.sign(tp) === Math.sign(tg)) return false;
  const at = tp / (tp - tg);
  return Math.abs(up + (ug - up) * at) <= f.half + 0.25;
}

/** Whether a body is past a door (its middle farther than `past` from its wall, or beside it): who opened it may shut it behind them. */
export const pastDoor = (f: DoorFrame, px: number, py: number, past: number): boolean => Math.abs((px - f.x) * f.nx + (py - f.y) * f.ny) > past || Math.abs((px - f.x) * f.ux + (py - f.y) * f.uy) > f.half + past;

// ---------------------------------------------------------------- the people and the doors

/** A door of the world as the people meet it: whose it is (the structure, the door's key: `MODEL_DOOR` for a sculpted house's), whether it is open, where. */
export interface DoorSpot extends DoorFrame {
  sid: number;
  key: string;
  open: boolean;
}

/** The key of the door(s) of a house the Sculptor made (its `open` and `close` actions): `'model'` for one leaf, `'model#0'`, `'model#1'`… for several. */
export const MODEL_DOOR = 'model';

/** Whether a door spot key belongs to a house the Sculptor made (`MODEL_DOOR`, one leaf or several). */
export const isModelDoorKey = (key: string): boolean => key === MODEL_DOOR || key.startsWith(`${MODEL_DOOR}#`);

/**
 * The door leaves of a house the Sculptor made (T726, T808): each 26-connected piece of voxels changed by its `open` action whose horizontal
 * footprint is a door's (thinner than half a tile across, at most two tiles wide), sorted deterministically. Splitting by connected piece
 * keeps multi-door houses (a front door and an inner or yard door) from collapsing into one bounding box wider than a door.
 */
export function modelDoorBoxes(
  shut: { X: number; Y: number; Z: number; cells: Uint8Array; alphabet: readonly string[] },
  open: { cells: Uint8Array; alphabet: readonly string[] },
  vpt: number,
): Array<DoorBox & { z0: number }> {
  const { X, Y, Z } = shut;
  const XY = X * Y;
  const changed: number[] = [];
  for (let i = 0; i < shut.cells.length; i++) if (shut.alphabet[shut.cells[i]] !== open.alphabet[open.cells[i]]) changed.push(i);
  if (!changed.length) return [];
  const set = new Set(changed);
  const out: Array<DoorBox & { z0: number }> = [];
  for (const start of changed) {
    if (!set.has(start)) continue;
    set.delete(start);
    const stack = [start];
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -1, y1 = -1;
    while (stack.length) {
      const c = stack.pop()!;
      const x = c % X, y = Math.floor(c / X) % Y, z = Math.floor(c / XY);
      (x0 = Math.min(x0, x)), (y0 = Math.min(y0, y)), (z0 = Math.min(z0, z)), (x1 = Math.max(x1, x)), (y1 = Math.max(y1, y));
      for (let dz = -1; dz <= 1; dz++)
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy, nz = z + dz;
            if (nx < 0 || ny < 0 || nz < 0 || nx >= X || ny >= Y || nz >= Z) continue;
            const n = nx + ny * X + nz * XY;
            if (!set.has(n)) continue;
            set.delete(n);
            stack.push(n);
          }
    }
    if (Math.min(x1 - x0, y1 - y0) + 1 <= vpt / 2 && Math.max(x1 - x0, y1 - y0) + 1 <= 2 * vpt) out.push({ x0, y0, x1, y1, z0 });
  }
  return out.sort((a, b) => a.z0 - b.z0 || a.y0 - b.y0 || a.x0 - b.x0);
}

/** A person as the doors see them: where they are, how high their feet, how wide, where they go now (the `goal` of their walk). */
export interface DoorPerson {
  id: number;
  x: number;
  y: number;
  z: number;
  goal?: { x: number; y: number };
}

/** What the keeper of the people's doors asks of the world (the kernel implements it). */
export interface DoorWorld {
  /** The people walking now (not the wanderers, not the animals). */
  people(): DoorPerson[];
  /** A person by id, if still in the world. */
  person(id: number): DoorPerson | undefined;
  /** The doors near a point on the storey of feet at `z` (tiles). */
  doorsNear(x: number, y: number, z: number): DoorSpot[];
  /** A door as it is now, or undefined if it is no longer there. */
  spot(sid: number, key: string): DoorSpot | undefined;
  /** Sets a door open or shut; false when it cannot now (a body in its way). */
  setDoor(spot: DoorSpot, open: boolean, by: number): boolean;
}

/** How near its wall a person opens a door on their way (tiles), and how far past it they shut it. */
export const DOOR_REACH = 1.2;
export const DOOR_PAST = 0.8;
/** How long a door a person opened waits for its way to be free to be shut behind them (seconds of the world): then it stays open. */
export const DOOR_WAIT = 30;

/**
 * The doors of the people (the header): each tick asked, a person whose way goes through a shut door within reach opens it; the doors a
 * person opened are shut behind them once they are past and nobody stands in their way, or left open when someone else turned them (or
 * after `DOOR_WAIT`). What it remembers is only what the people did since the world began: a door left open by a save stays open.
 */
export class DoorKeeper {
  private opened = new Map<string, { sid: number; key: string; by: number; since: number }>();

  /** How many doors the people opened and will shut. */
  get held(): number {
    return this.opened.size;
  }

  /** The doors the people hold open now, to shut behind them: what a save leaves out (they pass, the door is shut). */
  holding(): Array<{ sid: number; key: string }> {
    return [...this.opened.values()].map((r) => ({ sid: r.sid, key: r.key }));
  }

  tick(w: DoorWorld, now: number): void {
    for (const [k, rec] of this.opened) {
      const spot = w.spot(rec.sid, rec.key);
      if (!spot?.open) {
        this.opened.delete(k);
        continue;
      }
      const who = w.person(rec.by);
      if (who && (!pastDoor(spot, who.x, who.y, DOOR_PAST) || (who.goal && goesThrough(spot, who.x, who.y, who.goal.x, who.goal.y, DOOR_REACH)))) continue;
      if (w.setDoor(spot, false, rec.by) || now - rec.since > DOOR_WAIT) this.opened.delete(k);
    }
    for (const p of w.people()) {
      if (!p.goal) continue;
      for (const spot of w.doorsNear(p.x, p.y, p.z)) {
        if (spot.open || !goesThrough(spot, p.x, p.y, p.goal.x, p.goal.y, DOOR_REACH)) continue;
        if (w.setDoor(spot, true, p.id)) this.opened.set(`${spot.sid}|${spot.key}`, { sid: spot.sid, key: spot.key, by: p.id, since: now });
      }
    }
  }

  /** Forgets everything (a world loaded again). */
  clear(): void {
    this.opened.clear();
  }
}
