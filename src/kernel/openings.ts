// The openings of a complex from the pool of the library (T725, C3 of the chain of docs/design/catena-delle-scale.md §§ 5.1-5.2; the author's
// D3 C of T680: «estraiamo dal pool della libreria, ogni porta/portone/serranda/etc ha dei tag o una descrizione»). The plan of a complex
// (complexplan.ts) says the type of every door; the set dresses each as the same bare opening (planfabric.ts). Here the leaf in it:
//
//   - **the voice**: a model of the library of the class `opening` (src/mj/classes.ts), its tags on closed axes in its entry of
//     `models/index.json` (`ModelInfo.opening`, `OpeningTags`): the type (`main` the portone, `front` the door of a home, `inner` between two
//     rooms, `shop`, `garage`, `terrace`, `gate` the gate of a yard), the light it closes (12, 14 or 20 voxels: the openings the set and the
//     door masonry make), how it opens (`swing`, `fold` two leaves, `roll` the shutter that goes up, `slide`), what it is made of, the setting it
//     is of. One program a type, the instances seeds (rule 11); the leaf takes the colour of its building's palette, as the shutters do;
//   - **the draw** (`drawOpening`): among the openings of the door's type and light the setting has, weighed by the building's typology (what
//     its walls are made of), one model a type for every building (a palazzo has its own doors), its seed by the building; a draw by the
//     highest weighted hash of every voice (rendezvous), so a voice the library gains takes only the doors it wins, never moves the others;
//   - **the place and the proof** (`fitOpening`): the door's opening measured on the complex's voxels (its columns, its floor and its lintel,
//     the wall's thickness), the leaf brought to it (the scale that holds: the opening's width and height), and proved in its two states:
//     **shut** it fills the opening (`OPENING_FILL`: no body passes), **open** it stands in the air of the room beside its jamb (or rolled up,
//     or slid along the wall), off the band of the room's open sides and off the apron of every other door of the bay (the study of T680 found
//     a leaf closing the door on the next wall of a corner), and leaves the opening free. A leaf that does not hold in both stays out: the bare
//     opening, as before (`OpeningRecord.bare`);
//   - **what is drawn** (`dressOpenings`): every leaf open (the real doors, with their state on the instance, are C4): the passage the kernel's
//     walk proved stays as it was, and the complex's proof walks the voxels with the leaves in them.
//
// Pure: a function of (voxels, fabric, plan, pieces, seed): the same leaves on every machine.

import { hash32 } from './rng';
import { BAY, BODY_H, STOREY, type Face, type Fabric } from './bricks';
import { wayMouths, type WayMouth } from './complexprops';
import type { FurniturePiece } from './furnish';
import type { ComplexPlan, DoorType } from './complexplan';
import type { TypologySpec } from './complex';
import type { LeafSides } from './doors';

const C = BAY;

/** The class of the library the openings are of (src/mj/classes.ts). */
export const OPENING_CLASS = 'opening';
/** What an opening is: the types of the plan's doors (`DOOR_TYPES` but the stair's), and the gate of a yard. */
export const OPENING_TYPES = ['main', 'front', 'inner', 'shop', 'garage', 'terrace', 'gate'] as const;
export type OpeningType = (typeof OPENING_TYPES)[number];
/** The lights an opening closes, in voxels at 16 a tile: a narrow door, the set's door (14, ADR-0388), a widened one. */
export const OPENING_LIGHTS = [12, 14, 20] as const;
/** How an opening opens: on a hinge, two leaves on their hinges, a shutter rolled up into its box, a leaf slid along the wall. */
export const OPENING_HOWS = ['swing', 'fold', 'roll', 'slide'] as const;
export type OpeningHow = (typeof OPENING_HOWS)[number];
/** What an opening is made of. */
export const OPENING_STUFF = ['wood', 'glass', 'iron', 'steel'] as const;
export type OpeningStuff = (typeof OPENING_STUFF)[number];
/** The types the seed writes for every setting with complexes (§ 5.1: the six of T680); the gate is the Council's. */
export const SEED_OPENING_TYPES: readonly OpeningType[] = ['main', 'front', 'inner', 'shop', 'garage', 'terrace'];

/** The tags of an opening on their closed axes (`ModelInfo.opening`): read without trusting them (`readOpening`). */
export interface OpeningTags {
  type: OpeningType;
  light: number;
  how: OpeningHow;
  stuff: OpeningStuff[];
  /** The setting it is of (`aurora`, `neapolis`, `steampunk`…); absent, any. */
  setting?: string;
}

/** The tags of an entry, or undefined where they do not read (an opening without them is no voice of the pool). */
export function readOpening(raw: unknown): OpeningTags | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const o = raw as Record<string, unknown>;
  const type = OPENING_TYPES.find((t) => t === o.type);
  const how = OPENING_HOWS.find((h) => h === o.how);
  const light = OPENING_LIGHTS.find((l) => l === o.light);
  if (!type || !how || light === undefined) return undefined;
  const stuff = (Array.isArray(o.stuff) ? o.stuff : []).filter((s): s is OpeningStuff => (OPENING_STUFF as readonly unknown[]).includes(s));
  const setting = typeof o.setting === 'string' && /^[a-z][a-z0-9-]{0,39}$/.test(o.setting) ? o.setting : undefined;
  return { type, light, how, stuff: [...new Set(stuff)].slice(0, OPENING_STUFF.length), ...(setting ? { setting } : {}) };
}

/** The model of the seed of a setting for a type (`opening-<setting>-<type>`); the Council's carry a suffix after it. */
export const openingModelId = (setting: string, type: OpeningType): string => `opening-${setting}-${type}`;

/** The type of opening a door of the plan takes: its own; the stair's door is one between two rooms where a home's (decided by who dresses). */
export const DOOR_OPENING: Readonly<Record<DoorType, OpeningType>> = { main: 'main', front: 'front', inner: 'inner', shop: 'shop', garage: 'garage', terrace: 'terrace', stair: 'inner' };

/** What a door of each type is called (the world's language of the seed): what a shortfall of the library says. */
export const OPENING_WORDS: Readonly<Record<OpeningType, { name: string; look: string }>> = {
  main: { name: 'portone', look: 'the street door of a building, two tall leaves' },
  front: { name: 'porta di casa', look: 'the door of a home on its landing, one solid leaf' },
  inner: { name: 'porta fra due stanze', look: 'a light door between two rooms, one leaf' },
  shop: { name: 'porta della bottega', look: 'the glazed door of a shop on the street' },
  garage: { name: 'serranda', look: 'the shutter of a garage or of a carriage house' },
  terrace: { name: 'portafinestra', look: 'a glazed door onto a terrace, two leaves' },
  gate: { name: 'cancello', look: 'the gate of a yard' },
};

// ---------------------------------------------------------------- the pool and the draw

/** A voice of the pool: the model, its tags, its weight among the voices of its type (1 if the entry says none, `ModelInfo.weight`). */
export interface OpeningEntry {
  model: string;
  tags: OpeningTags;
  weight: number;
}

/** A voice with its pieces, one a seed (`OPENING_SEEDS`): what the form of a complex brings. */
export interface OpeningPiece extends OpeningEntry {
  pieces: FurniturePiece[];
}

/** The seeds of an opening a complex brings: the buildings take one each. */
export const OPENING_SEEDS = 2;

/** The share of an opening's face a leaf shut must fill (its front view): what is less, a body may pass. */
export const OPENING_FILL = 0.9;

/**
 * The pool of a setting (§ 5.1): the models of the class `opening` the library has, with tags that read, of that setting or of none, sorted by
 * id. `has` whether the program is there.
 */
export function openingPool(library: Readonly<Record<string, { class?: string; opening?: unknown; weight?: unknown } | undefined>>, has: (id: string) => boolean, setting: string): OpeningEntry[] {
  const out: OpeningEntry[] = [];
  for (const id of Object.keys(library).sort()) {
    const e = library[id];
    if (e?.class !== OPENING_CLASS || !has(id)) continue;
    const tags = readOpening(e.opening);
    if (!tags || (tags.setting && tags.setting !== setting)) continue;
    const w = typeof e.weight === 'number' && Number.isFinite(e.weight) ? Math.max(0, Math.min(10, e.weight)) : 1;
    if (w > 0) out.push({ model: id, tags, weight: w });
  }
  return out;
}

/** The types of the seed a pool has no voice for (§ 5.1: «un'apertura senza voci», a shortfall of the library). */
export const openingsLacking = (pool: readonly Pick<OpeningEntry, 'tags'>[]): OpeningType[] => SEED_OPENING_TYPES.filter((t) => !pool.some((e) => e.tags.type === t));

/** What a typology's walls ask of its doors (the typology's tags, § 5.1): concrete steel and glass, brick and stone wood and iron. */
const WALL_STUFF: Readonly<Record<string, readonly OpeningStuff[]>> = { concrete: ['steel', 'glass'], brick: ['wood', 'iron'], stone: ['wood', 'iron'], smooth: ['wood'] };

/** The weight of a voice for a building: its own, three times where what it is made of is what the building's walls ask. */
export function openingWeight(e: OpeningEntry, typology: Pick<TypologySpec, 'texture'> | undefined): number {
  const asks = WALL_STUFF[typology?.texture ?? 'smooth'] ?? WALL_STUFF.smooth;
  return e.weight * (e.tags.stuff.some((s) => asks.includes(s)) ? 3 : 1);
}

/** The light of a voice the opening of `width` voxels takes: the nearest of `OPENING_LIGHTS`. */
export const lightOf = (width: number): number => OPENING_LIGHTS.reduce((a, b) => (Math.abs(b - width) < Math.abs(a - width) ? b : a));

/**
 * The voice an opening of a building takes (§ 5.1): among the pool's of its type and of its light (any light where none is of it), the one with
 * the highest weighted hash of the seed, the building and the type (rendezvous: a voice gained later takes only the doors it wins). Undefined
 * where the pool has none of the type.
 */
export function drawOpening<E extends OpeningEntry>(pool: readonly E[], type: OpeningType, width: number, typology: Pick<TypologySpec, 'texture'> | undefined, seed: number, building: number): E | undefined {
  const ofType = pool.filter((e) => e.tags.type === type);
  const light = lightOf(width);
  const lit = ofType.filter((e) => e.tags.light === light);
  const list = lit.length ? lit : ofType;
  let best: E | undefined;
  let bestKey = Infinity;
  for (const e of list) {
    const w = openingWeight(e, typology);
    if (!(w > 0)) continue;
    let h = hash32(seed, 7253, building, OPENING_TYPES.indexOf(type));
    for (let i = 0; i < e.model.length; i++) h = hash32(h, e.model.charCodeAt(i));
    const u = ((h >>> 0) + 0.5) / 2 ** 32;
    const key = -Math.log(u) / w;
    if (key < bestKey) (bestKey = key), (best = e);
  }
  return best;
}

// ---------------------------------------------------------------- the opening on the voxels

/** A point of a bay from its place along a side (`u`) and its depth from that side's outer face (`t`; negative, the bay beyond). */
export const sideAt = (side: number, u: number, t: number): [number, number] => (side === 0 ? [C - 1 - t, u] : side === 2 ? [t, u] : side === 1 ? [u, C - 1 - t] : [u, t]);

/** The opening of a door measured on the voxels, seen from the bay the leaf opens into. */
export interface OpeningGap {
  /** The bay (its column and storey) and its side the door is on. */
  bx: number;
  by: number;
  bz: number;
  side: number;
  /** The columns of the opening along the side, its first and last voxel free over the floor (in the storey's 32). */
  u0: number;
  u1: number;
  z0: number;
  z1: number;
  /** The layers of the wall beyond this bay's own two (the neighbour's wall between two rooms: 2; on the open: 0). */
  outer: number;
}

/** The thickness of a bay's wall on a side (the set's, `PlanKit.depth`): the first layer of the room is this deep. */
export const WALL_LAYERS = 2;

/** A grid of voxels of a complex before the stretch (32 a storey). */
export interface OpeningGrid {
  X: number;
  Y: number;
  Z: number;
  cells: Uint8Array;
}

const cellIndex = (g: OpeningGrid, gx: number, gy: number, gz: number): number => (gx < 0 || gy < 0 || gz < 0 || gx >= g.X || gy >= g.Y || gz >= g.Z ? -1 : gx + gy * g.X + gz * g.X * g.Y);

/** The voxel of a bay's point (u along the side, t across it, z over the storey's floor of the voxels) in the grid, or -1 outside it. */
function voxelOf(g: OpeningGrid, bx: number, by: number, bz: number, side: number, u: number, t: number, z: number): number {
  const [lx, ly] = sideAt(side, u, t);
  return cellIndex(g, bx * C + lx, by * C + ly, bz * STOREY + z);
}

/**
 * The opening of a side of a bay on the voxels, or undefined: the run of columns free through the whole wall (this bay's two layers and
 * `outer` of the bay beyond) at a man's height, eight to twenty-four wide, the nearest to where the plan put it (`off`); its floor and its
 * lintel from its middle column, eighteen voxels high at least.
 */
export function gapOf(g: OpeningGrid, bx: number, by: number, bz: number, side: number, outer: number, off?: 'lo' | 'hi'): OpeningGap | undefined {
  const freeAt = (u: number, z: number) => {
    for (let t = -outer; t < WALL_LAYERS; t++) {
      const i = voxelOf(g, bx, by, bz, side, u, t, z);
      if (i < 0 || g.cells[i] !== 0) return false;
    }
    return true;
  };
  const runs: Array<[number, number]> = [];
  let start = -1;
  for (let u = 0; u <= C; u++) {
    const free = u < C && freeAt(u, 10) && freeAt(u, 20);
    if (free && start < 0) start = u;
    else if (!free && start >= 0) (runs.push([start, u - 1]), (start = -1));
  }
  const want = off === 'lo' ? C * 0.25 : off === 'hi' ? C * 0.75 : (C - 1) / 2;
  const fit = runs.filter(([a, b]) => b - a + 1 >= 8 && b - a + 1 <= 24).sort((p, q) => Math.abs((p[0] + p[1]) / 2 - want) - Math.abs((q[0] + q[1]) / 2 - want) || p[0] - q[0])[0];
  if (!fit) return undefined;
  const [u0, u1] = fit;
  const mid = (u0 + u1) >> 1;
  let z0 = -1;
  for (let z = 0; z <= 10; z++)
    if (freeAt(mid, z)) {
      z0 = z;
      break;
    }
  if (z0 < 0) return undefined;
  let z1 = z0;
  while (z1 + 1 < STOREY && freeAt(mid, z1 + 1)) z1++;
  if (z1 - z0 + 1 < 18) return undefined;
  return { bx, by, bz, side, u0, u1, z0, z1, outer };
}

/** A leaf brought to an opening: its voxels by place across it (`u` 0…W−1), its thickness (`d`, 0 the outside) and its height, as colour codes. */
interface Leaf {
  W: number;
  D: number;
  H: number;
  /** 0 nothing, else 1 + the index of its colour in `colours`. */
  cells: Uint8Array;
  colours: Array<{ letter: string; colour: string; name: string }>;
}

/** A piece's drawn colours, by its code: its letter, its colour (hex without `#`), its name. */
function pieceColours(p: FurniturePiece): Map<number, { letter: string; colour: string; name: string }> {
  const out = new Map<number, { letter: string; colour: string; name: string }>();
  for (let c = 1; c < p.alphabet.length; c++) {
    const e = p.palette[p.alphabet[c]];
    if (e?.color && !e.hidden) out.set(c, { letter: p.alphabet[c], colour: e.color.replace('#', '').slice(0, 6).toLowerCase(), name: e.name ?? 'anta' });
  }
  return out;
}

/** The most colours a leaf brings into a complex. */
export const OPENING_COLOURS = 8;

/** A piece brought to the opening's width, the wall's two layers at most and its height (nearest voxel: the scale that holds). */
function leafOf(p: FurniturePiece, W: number, H: number): Leaf | undefined {
  const map = pieceColours(p);
  if (!map.size || map.size > OPENING_COLOURS) return undefined;
  const list = [...map.values()];
  const index = new Map([...map.keys()].map((c, i) => [c, i + 1]));
  const D = Math.max(1, Math.min(WALL_LAYERS, p.Y));
  const cells = new Uint8Array(W * D * H);
  for (let z = 0; z < H; z++)
    for (let d = 0; d < D; d++)
      for (let u = 0; u < W; u++) {
        const sx = Math.min(p.X - 1, Math.floor(((u + 0.5) * p.X) / W)), sy = Math.min(p.Y - 1, Math.floor(((d + 0.5) * p.Y) / D)), sz = Math.min(p.Z - 1, Math.floor(((z + 0.5) * p.Z) / H));
        cells[u + d * W + z * W * D] = index.get(p.cells[sx + sy * p.X + sz * p.X * p.Y]) ?? 0;
      }
  return { W, D, H, cells, colours: list };
}

/** A leaf placed: where its voxels go in the grid, with the colour of each (1 + its index in the leaf's colours). */
export interface PlacedVoxels {
  at: Int32Array;
  colour: Uint8Array;
}

/** What the proof of an opening found: the share its shut leaf fills, where the leaf stands open, which jamb it turns on. */
export interface OpeningFit {
  fill: number;
  shut: PlacedVoxels;
  open: PlacedVoxels;
  hinge?: 'lo' | 'hi';
  colours: Leaf['colours'];
  /** What the leaf open costs its bay (`leafCost`): the places a person stood and stands no more. */
  cost?: number;
}

/**
 * Where a door's leaf may not stand open in its bay (the study of T680 § 10, point 4): the apron of every other door of the bay (the floor
 * before its opening, its columns and two more each side, half a bay deep), and the band of every side open inside the room (a leaf there
 * would divide it). A set of the bay's columns (x + y·32), and the storey's height it holds to.
 */
export interface OpeningKeepOff {
  columns: Set<number>;
}

/** The apron of an opening, as columns of its bay (x + y·32): its columns and two more each side, from its wall to half a bay deep (16). */
export function apronOf(gap: Pick<OpeningGap, 'side' | 'u0' | 'u1'>): number[] {
  const out: number[] = [];
  for (let t = 0; t < C / 2; t++)
    for (let u = Math.max(0, gap.u0 - 2); u <= Math.min(C - 1, gap.u1 + 2); u++) {
      const [x, y] = sideAt(gap.side, u, t);
      out.push(x + y * C);
    }
  return out;
}

/** The band of an open side of a bay (columns x + y·32): the three layers its faces are read on (`PROP_BAND`). */
export function bandOf(side: number): number[] {
  const out: number[] = [];
  for (let t = 0; t < 3; t++)
    for (let u = 0; u < C; u++) {
      const [x, y] = sideAt(side, u, t);
      out.push(x + y * C);
    }
  return out;
}

/**
 * The fit of a piece in an opening, or undefined where it does not hold (the header): brought to the opening, shut in the bay's two layers
 * of the wall (it must fill `OPENING_FILL` of its face), open as it opens (`how`): on the jamb `prefer` says first, then the other; open only
 * into air, inside its bay, off the `keep` columns at a man's height, the opening itself free.
 */
export function fitOpening(g: OpeningGrid, gap: OpeningGap, piece: FurniturePiece, how: OpeningHow, keep: ReadonlySet<number>, prefer: 'lo' | 'hi' = 'lo', cost?: (open: PlacedVoxels) => number | undefined): OpeningFit | undefined {
  const W = gap.u1 - gap.u0 + 1, H = gap.z1 - gap.z0 + 1;
  const leaf = leafOf(piece, W, H);
  if (!leaf) return undefined;
  const { D } = leaf;
  // Shut: in this bay's two layers of the wall, its outside toward the bay beyond.
  const shutAt: number[] = [], shutColour: number[] = [];
  let filled = 0;
  for (let z = 0; z < H; z++)
    for (let u = 0; u < W; u++) {
      let any = false;
      for (let d = 0; d < D; d++) {
        const c = leaf.cells[u + d * W + z * W * D];
        if (!c) continue;
        any = true;
        const i = voxelOf(g, gap.bx, gap.by, gap.bz, gap.side, gap.u0 + u, WALL_LAYERS - D + d, gap.z0 + z);
        if (i < 0) return undefined;
        shutAt.push(i), shutColour.push(c);
      }
      if (any) filled++;
    }
  const fill = filled / (W * H);
  if (fill < OPENING_FILL) return undefined;
  const shut: PlacedVoxels = { at: Int32Array.from(shutAt), colour: Uint8Array.from(shutColour) };
  // The face of the leaf toward the room: what an open leaf shows (one voxel thick).
  const face = (u: number, z: number): number => {
    for (let d = D - 1; d >= 0; d--) {
      const c = leaf.cells[u + d * W + z * W * D];
      if (c) return c;
    }
    return 0;
  };
  const free = (u: number, t: number, z: number): number => {
    if (u < 0 || u >= C || t < WALL_LAYERS || t >= C) return -1;
    const [x, y] = sideAt(gap.side, u, t);
    if (z < BODY_H + 2 && keep.has(x + y * C)) return -1;
    const i = voxelOf(g, gap.bx, gap.by, gap.bz, gap.side, u, t, gap.z0 + z);
    return i >= 0 && g.cells[i] === 0 ? i : -1;
  };
  // The column a leaf turns on: the one beside the opening where it is air in the room; where a wall stands there (a door at the end of its
  // side) the opening's own first column, the leaf against that wall: so it takes the least floor (in a room of one bay a leaf in the middle
  // left a person few places to stand).
  const jamb = (lo: boolean): number => {
    const beside = lo ? gap.u0 - 1 : gap.u1 + 1;
    for (let z = 0; z < H; z++) for (let t = WALL_LAYERS; t < WALL_LAYERS + W; t++) if (free(beside, t, z) < 0) return lo ? gap.u0 : gap.u1;
    return beside;
  };
  /** The voxels of a leaf (or of its part from `k0` to `k1`) turned open on a jamb, or undefined where one is not free. */
  const swung = (lo: boolean, k0: number, k1: number, at: number[], colour: number[]): boolean => {
    const hu = jamb(lo);
    for (let z = 0; z < H; z++)
      for (let k = k0; k <= k1; k++) {
        const c = face(k, z);
        if (!c) continue;
        const t = WALL_LAYERS + (lo ? k - k0 : k1 - k);
        const i = free(hu, t, z);
        if (i < 0) return false;
        at.push(i), colour.push(c);
      }
    return true;
  };
  const tryOpen = (lo: boolean): PlacedVoxels | undefined => {
    const at: number[] = [], colour: number[] = [];
    if (how === 'roll') return { at: new Int32Array(0), colour: new Uint8Array(0) };
    if (how === 'swing' && !swung(lo, 0, W - 1, at, colour)) return undefined;
    if (how === 'fold') {
      const half = Math.ceil(W / 2);
      if (!swung(true, 0, half - 1, at, colour) || !swung(false, half, W - 1, at, colour)) return undefined;
    }
    if (how === 'slide')
      for (let z = 0; z < H; z++)
        for (let k = 0; k < W; k++) {
          const c = face(k, z);
          if (!c) continue;
          const i = free(lo ? gap.u0 - W + k : gap.u1 + 1 + k, WALL_LAYERS, z);
          if (i < 0) return undefined;
          at.push(i), colour.push(c);
        }
    return { at: Int32Array.from(at), colour: Uint8Array.from(colour) };
  };
  const sides = how === 'swing' || how === 'slide' ? (prefer === 'lo' ? [true, false] : [false, true]) : [true];
  // Of the jambs that hold, the one whose leaf costs least (`cost`: the floor it takes; undefined, it does not hold), the preferred first.
  let best: OpeningFit | undefined;
  for (const lo of sides) {
    const open = tryOpen(lo);
    const c = open ? (cost ? cost(open) : 0) : undefined;
    if (!open || c === undefined || (best && c >= best.cost!)) continue;
    best = { fill, shut, open, ...(how === 'swing' || how === 'slide' ? { hinge: lo ? ('lo' as const) : ('hi' as const) } : {}), colours: leaf.colours, cost: c };
  }
  return best;
}

/** The width of a person of the world in voxels at 16 a tile (`PERSON_R` 0,35 a side): a way a leaf leaves is as wide, or as it was. */
export const PERSON_W = 12;

/** The columns of a bay (x + y·32) where something stands at a man's height over its floor (`z0`, the first free voxel of the storey). */
export function bayBlocked(g: OpeningGrid, bx: number, by: number, bz: number, z0: number): Uint8Array {
  const out = new Uint8Array(C * C);
  for (let z = z0 + 3; z < Math.min(STOREY, z0 + BODY_H + 2); z++)
    for (let y = 0; y < C; y++)
      for (let x = 0; x < C; x++) {
        const i = cellIndex(g, bx * C + x, by * C + y, bz * STOREY + z);
        if (i >= 0 && g.cells[i]) out[x + y * C] = 1;
      }
  return out;
}

/**
 * Where a square body of side `w` stands in a bay reached from its passages (`wayMouths`): its corner's positions (x + y·N, N = 32 − w + 1),
 * 1 where it stands free and is reached from a passage, standing against its side within its run, then step by step.
 */
function reachedIn(blocked: Uint8Array, mouths: readonly WayMouth[], w: number): Uint8Array {
  const N = C - w + 1;
  const out = new Uint8Array(Math.max(0, N * N));
  if (N <= 0) return out;
  const S = new Int32Array((C + 1) * (C + 1));
  for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) S[x + 1 + (y + 1) * (C + 1)] = blocked[x + y * C] + S[x + (y + 1) * (C + 1)] + S[x + 1 + y * (C + 1)] - S[x + y * (C + 1)];
  const free = (x: number, y: number) => S[x + w + (y + w) * (C + 1)] - S[x + (y + w) * (C + 1)] - S[x + w + y * (C + 1)] + S[x + y * (C + 1)] === 0;
  const at = (m: WayMouth, x: number, y: number) => {
    const [side, u] = m.d === 0 ? [x === N - 1, y] : m.d === 2 ? [x === 0, y] : m.d === 1 ? [y === N - 1, x] : [y === 0, x];
    return side && u >= m.u0 && u + w - 1 <= m.u1;
  };
  const queue: number[] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (free(x, y) && mouths.some((m) => at(m, x, y))) (out[x + y * N] = 1), queue.push(x + y * N);
  for (let h = 0; h < queue.length; h++) {
    const i = queue[h], x = i % N, y = Math.floor(i / N);
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      if (nx < 0 || ny < 0 || nx >= N || ny >= N || out[nx + ny * N] || !free(nx, ny)) continue;
      out[nx + ny * N] = 1;
      queue.push(nx + ny * N);
    }
  }
  return out;
}

/** Whether a body of side `w` stands free with its corner at a position (x + y·N) of a bay. */
function freeAt(blocked: Uint8Array, w: number, i: number): boolean {
  const N = C - w + 1, x = i % N, y = Math.floor(i / N);
  for (let yy = y; yy < y + w; yy++) for (let xx = x; xx < x + w; xx++) if (blocked[xx + yy * C]) return false;
  return true;
}

/**
 * What a leaf open costs its bay (T725), or undefined where it does not hold: it takes only the floor it stands on (every place a person,
 * `PERSON_W`, or the widest body that stood there, reached from the bay's passages, its doors and its sides open inside the room, and still
 * free with the leaf, still reached: two leaves of a corner room with two doors could make an L round the floor before them, the bay still
 * reached, the room beyond them no longer); the cost the places reached before and no more. `before` the bay's columns at a man's height.
 */
export function leafCost(before: Uint8Array, faces: readonly Face[], open: PlacedVoxels, g: OpeningGrid, bx: number, by: number, bz: number, z0: number): number | undefined {
  const mouths = wayMouths(faces.slice(0, 4));
  if (!mouths.length || !open.at.length) return 0;
  const after = new Uint8Array(before);
  const plane = g.X * g.Y;
  for (let k = 0; k < open.at.length; k++) {
    const i = open.at[k];
    const z = Math.floor(i / plane) - bz * STOREY;
    if (z < z0 + 3 || z >= z0 + BODY_H + 2) continue;
    const x = (i % g.X) - bx * C, y = Math.floor((i % plane) / g.X) - by * C;
    if (x >= 0 && y >= 0 && x < C && y < C) after[x + y * C] = 1;
  }
  for (let w = PERSON_W; w > 0; w--) {
    const was = reachedIn(before, mouths, w);
    if (!was.some((v) => v)) continue;
    const now = reachedIn(after, mouths, w);
    let lost = 0, had = 0;
    for (let i = 0; i < was.length; i++) {
      if (was[i]) had++;
      if (!was[i] || now[i]) continue;
      if (freeAt(after, w, i)) return undefined;
      lost++;
    }
    // A bay where a person stood (the proof's measure, `personOut`: a body's own square of places) keeps it.
    if (w === PERSON_W && had >= PERSON_W * PERSON_W && had - lost < PERSON_W * PERSON_W) return undefined;
    return lost;
  }
  return 0;
}

// ---------------------------------------------------------------- the openings of a complex

/** What became of a door of the plan (in its order): the voice its leaf is, how it opens, the jamb; or why it stays a bare opening. */
export interface OpeningRecord {
  model?: string;
  /** The seed of the voice (1…`OPENING_SEEDS`) its building took. */
  seed?: number;
  how?: OpeningHow;
  hinge?: 'lo' | 'hi';
  /** The bay the leaf opens into (its column and storey): the door's own, or the room beyond it. */
  into?: [number, number, number];
  /** The columns the leaf stands on open, in the complex's voxels (x0, y0, x1, y1; the stretch moves only the heights): kept by the furnishing. */
  box?: [number, number, number, number];
  /**
   * The columns the leaf sweeps between shut and open (T726, the arc of a leaf on its hinge, the path of one that slides), with its two places:
   * their box in the complex's voxels (x0, y0, x1, y1). Kept by the furnishing too, so that a door one may shut and open moves through nothing.
   */
  arc?: [number, number, number, number];
  /**
   * A bare opening: `stair` the stair's own door onto a common part (the stair of everyone stays open), `pool` no voice of its type in the
   * pool, `fit` no voice holds in both states there, `gap` the voxels have no opening where the plan says one, `away` the complex's proof
   * found a way a leaf closes near it (complex.ts).
   */
  bare?: 'stair' | 'pool' | 'fit' | 'gap' | 'away';
}

/** What the openings of a complex did. */
export interface OpeningsRun {
  doors: OpeningRecord[];
  /** The leaves placed, in both their states (T726): what the form takes out of the grid as the complex's real doors (doors.ts). */
  leaves: LeafSides[];
  placed: number;
  bare: number;
  /** The voices worn, by model, and how many doors each. */
  models: Record<string, number>;
}

/** What the grid of a complex gives the openings: its voxels (32 a storey, before the stretch) and the code of a colour (`Colours.near`). */
export interface OpeningsGrid extends OpeningGrid {
  code: (key: string, name: string, colour: string) => number | undefined;
}

const INDOOR = new Set(['room', 'corridor', 'stair', 'core', 'turret']);

/** The letters of an opening's program the building colours (the class's convention): the leaf from its shutters, the glass its own. */
const LEAF_LETTER = 'L', GLASS_LETTER = 'G';

/**
 * The openings of a woven complex (the header): every door of the plan in its order, its leaf open in the bay it opens into (the room; on a
 * core's landing only a shutter that rolls up), drawn from the pool for its building, its seed the building's; the doors of the stair onto a
 * common part bare. `only`: the bays a leaf may stand in (the complex's proof found a way a leaf closes near the others).
 */
export function dressOpenings(grid: OpeningsGrid, f: Fabric, plan: ComplexPlan, buildings: ReadonlyArray<{ typology: Pick<TypologySpec, 'id' | 'texture' | 'palette'> }>, pool: readonly OpeningPiece[], seed: number, only?: (bay: number) => boolean): OpeningsRun {
  const run: OpeningsRun = { doors: [], leaves: [], placed: 0, bare: 0, models: {} };
  const { X, Y, Z } = f;
  const plane = X * Y;
  const family = (x: number, y: number, z: number) => (x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z >= Z ? 'air' : f.set.patterns[f.at[x + y * X + z * plane]].brick.family);
  const DXs = [1, 0, -1, 0], DYs = [0, 1, 0, -1];
  // Every door seen from the bays its leaf may open into: the room of each side (the door's own first), else (a core's own street door)
  // the landing; the opening measured from each.
  interface View {
    bay: [number, number, number];
    side: number;
    gap?: OpeningGap;
  }
  const views: View[][] = plan.doors.map((d) => {
    const [x, y, z] = d.at;
    const nx = x + DXs[d.d], ny = y + DYs[d.d];
    const here = family(x, y, z), there = family(nx, ny, z);
    const view = (bay: [number, number, number], side: number, beyond: string): View => ({ bay, side, gap: gapOf(grid, bay[0], bay[1], bay[2], side, INDOOR.has(beyond) ? WALL_LAYERS : 0, d.off) });
    const out: View[] = [];
    if (here === 'room') out.push(view([x, y, z], d.d, there));
    if (there === 'room') out.push(view([nx, ny, z], (d.d + 2) % 4, here));
    if (!out.length && INDOOR.has(here)) out.push(view([x, y, z], d.d, there));
    else if (!out.length && INDOOR.has(there)) out.push(view([nx, ny, z], (d.d + 2) % 4, here));
    return out;
  });
  // The aprons of the doors of every bay, from every side a door is measured from.
  const aprons = new Map<number, Array<{ door: number; columns: number[] }>>();
  views.forEach((vs, k) => {
    for (const v of vs) {
      if (!v.gap) continue;
      const key = v.bay[0] + v.bay[1] * X + v.bay[2] * plane;
      aprons.set(key, [...(aprons.get(key) ?? []), { door: k, columns: apronOf({ side: v.side, u0: v.gap.u0, u1: v.gap.u1 }) }]);
    }
  });
  // One voice a type for every building, its seed the building's.
  const chosen = new Map<string, OpeningPiece | null>();
  const voiceFor = (type: (typeof OPENING_TYPES)[number], width: number, b: number): OpeningPiece | undefined => {
    const key = `${b}|${type}|${lightOf(width)}`;
    if (!chosen.has(key)) chosen.set(key, drawOpening(pool, type, width, buildings[b]?.typology, seed, b) ?? null);
    return chosen.get(key) ?? undefined;
  };
  const indexOf = (b: readonly number[]) => b[0] + b[1] * X + b[2] * plane;
  plan.doors.forEach((door, k) => {
    const bare = (why: NonNullable<OpeningRecord['bare']>) => {
      run.doors.push({ bare: why });
      run.bare++;
    };
    const vs = views[k];
    // The stair's own door onto a common part or a hall stays open; into a home's room (a whole house) it is a door between two rooms.
    if (door.type === 'stair') {
      const room = vs.map((v) => plan.roomOf[indexOf(v.bay)]).find((r) => r >= 0) ?? -1;
      const unit = room >= 0 ? plan.units[plan.rooms[room].unit] : undefined;
      if (!unit || unit.kind !== 'dwelling') return bare('stair');
    }
    const measured = vs.filter((v) => v.gap);
    if (!measured.length) return bare('gap');
    const free = only ? measured.filter((v) => only(indexOf(v.bay))) : measured;
    if (!free.length) return bare('away');
    const type = DOOR_OPENING[door.type];
    const voice = voiceFor(type, measured[0].gap!.u1 - measured[0].gap!.u0 + 1, door.building);
    if (!voice || !voice.pieces.length) return bare('pool');
    const n = hash32(seed, 7254, door.building, OPENING_TYPES.indexOf(type)) % voice.pieces.length;
    const prefer: 'lo' | 'hi' = door.off === 'hi' ? 'hi' : door.off === 'lo' ? 'lo' : hash32(seed, 7255, k) % 2 ? 'hi' : 'lo';
    // Of the rooms it may open into, the one where the leaf costs least.
    let fit: OpeningFit | undefined;
    let into: View | undefined;
    for (const v of free) {
      // A leaf opens only into a room. On the landing of a core (its own street door) only a shutter that rolls up: a portone open there
      // closed the way to the flights (seen at the second seed of the lot of neapolis: the whole first storey lost); it stays open, as by day.
      if (family(...v.bay) !== 'room' && voice.tags.how !== 'roll') continue;
      const bayIndex = indexOf(v.bay);
      const keep = new Set<number>();
      for (const a of aprons.get(bayIndex) ?? []) if (a.door !== k) for (const c of a.columns) keep.add(c);
      // The band of the room's open sides: a leaf there would divide it.
      const p = f.set.patterns[f.at[bayIndex]];
      for (let d = 0; d < 4; d++) if (d !== v.side && p.faces[d]?.k === 'P') for (const c of bandOf(d)) keep.add(c);
      const before = bayBlocked(grid, v.bay[0], v.bay[1], v.bay[2], v.gap!.z0);
      const got = fitOpening(grid, v.gap!, voice.pieces[n], voice.tags.how, keep, prefer, (open) => leafCost(before, p.faces, open, grid, v.bay[0], v.bay[1], v.bay[2], v.gap!.z0));
      if (got && (!fit || got.cost! < fit.cost!)) (fit = got), (into = v);
    }
    if (!fit || !into) return bare('fit');
    // Its colours in the complex's: the leaf of its building's shutters (but between two rooms its own), the glass the building's.
    const t = buildings[door.building]?.typology;
    const codes = fit.colours.map((c) => {
      if (c.letter === LEAF_LETTER && type !== 'inner' && t) return grid.code(`${t.id}:facade:G`, 'persiana', t.palette.shutter);
      if (c.letter === GLASS_LETTER && t?.palette.glass) return grid.code(`${t.id}:facade:L`, 'vetro', t.palette.glass);
      if (c.letter === GLASS_LETTER) return grid.code('shared:glass', 'vetro', '4f7fa8');
      return grid.code(`opening:${c.colour}`, c.name, c.colour);
    });
    if (codes.some((c) => c === undefined)) return bare('fit');
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    for (let i = 0; i < fit.open.at.length; i++) {
      const at = fit.open.at[i];
      grid.cells[at] = codes[fit.open.colour[i] - 1]!;
      const x = at % grid.X, y = Math.floor((at % (grid.X * grid.Y)) / grid.X);
      (x0 = Math.min(x0, x)), (y0 = Math.min(y0, y)), (x1 = Math.max(x1, x)), (y1 = Math.max(y1, y));
    }
    // What the leaf sweeps (T726): the box of its two places, the arc of a leaf on its hinge in front of the opening.
    let a0 = x0, b0 = y0, a1 = x1, b1 = y1;
    for (let i = 0; i < fit.shut.at.length; i++) {
      const at = fit.shut.at[i];
      const x = at % grid.X, y = Math.floor((at % (grid.X * grid.Y)) / grid.X);
      (a0 = Math.min(a0, x)), (b0 = Math.min(b0, y)), (a1 = Math.max(a1, x)), (b1 = Math.max(b1, y));
    }
    run.doors.push({ model: voice.model, seed: n + 1, how: voice.tags.how, ...(fit.hinge ? { hinge: fit.hinge } : {}), into: [...into.bay] as [number, number, number], ...(x1 >= 0 ? { box: [x0, y0, x1, y1] as [number, number, number, number] } : {}), ...(a1 >= 0 ? { arc: [a0, b0, a1, b1] as [number, number, number, number] } : {}) });
    run.leaves.push({ door: k, shut: { at: fit.shut.at, colour: fit.shut.colour }, open: { at: fit.open.at, colour: fit.open.colour }, codes: codes as number[] });
    run.placed++;
    run.models[voice.model] = (run.models[voice.model] ?? 0) + 1;
  });
  return run;
}
