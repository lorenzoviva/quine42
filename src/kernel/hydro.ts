// The hydrography of the world (T701, ADR-0370; docs/design/idrografia.md § 3-4, docs/architettura/idrografia.md): the layer 2a of the chain
// of the scales, between the map of the world and the ground of its places. A **sheet** of 48 × 48 places in cells of a third of a place is
// flooded from the sea (Priority-Flood, Barnes 2014): every cell knows where its water goes and at what level, a hollow fills to its rim and
// is a lake; the rain of the climate, less what a dry land takes back, adds up downstream into a discharge; where it is a stream's a river
// runs, from its spring to the sea, to a lake, to a larger river, to the sheet's edge (the next sheet takes it there) or to where it dries.
// Each place then reads its **water fronts** (where a river crosses each of its four sides, how wide, at what level), its lakes, its springs.
//
// Pure and deterministic: the samples of the sheet (`hydrosample.ts`), the seed, the premises of the setting and what is already written
// around (the neighbours' fronts, the seen land) decide everything; never what is loaded, never the order in which places are asked.
// Nothing here reads a place: a layer of the chain receives from above and from the seed (catena-delle-scale.md § 2.4).
//
// What it guarantees, and the tests keep (criteria 14, 15 and 17 of the study):
// - **no level rises downstream**: the water of every cell is the highest ground on its way out, so it never lies lower upstream. What must
//   lie lower than the flood gives (a lake deeper than its premise, a river that comes in from a sheet already written, a hollow against a
//   wall) is **carved** in the ground the flood reads, and the flood runs again: the levels are always a flood's, never a patch over one;
// - **every river arrives somewhere**: the sea, a lake, a river, the edge of the sheet, or where it dries; a river is a chain of cells
//   down the flood's tree, so it is never a ring, and it starts at a spring, at a lake or where it comes in, so it is never a stub;
// - **the fronts are the same from both sides**: a front is a function of the link between two cells, never of the place that asks.

import { hash32 } from './rng';
import { JUMP, STEP } from './network';
import type { WorldNature } from './nature';
import { regionAt, type Atlas, type AtlasWater } from './atlas';
import { drawHydroName, givenHydro, NAME_SALTS, type NameEntry } from './names';

// --- The sheet and its frame ----------------------------------------------------------------------------------------------------------

/** Where the sheets are written in a universe (rule 8c: under `world/`): `world/hydro/<band>_<i>_<j>.json`. */
export const HYDRO_DIR = 'world/hydro/';
/** The version of a sheet's file and of the rule that draws its fronts: a sheet of another version is not read. */
export const HYDRO_VERSION = 1;
/** Places a side of a sheet. */
export const SHEET_PLACES = 48;
/** Tiles a side of the cell the premises are written for: a third of a place of 18. */
export const HYDRO_CELL = 6;
/** The levels a sheet may say (the hills of a planet lifted to the world's sea, the peaks of the true relief). */
export const HYDRO_LEVELS: readonly [number, number] = [-128, 255];

/** The sides of a place and of a sheet, in the order of the gates (`gates`, layout.ts): west, east, north, south. */
export type Side = 0 | 1 | 2 | 3;
export const SIDES: readonly Side[] = [0, 1, 2, 3];
export const SIDE_NAMES = ['west', 'east', 'north', 'south'] as const;
/** The side a neighbour sees the same edge from. */
export const opposite = (s: Side): Side => (s ^ 1) as Side;
const SIDE_STEP: ReadonlyArray<readonly [number, number]> = [[-1, 0], [1, 0], [0, -1], [0, 1]];

/** A sheet's place among the sheets of its band, and its measures. */
export interface SheetFrame {
  /** The band of the world (0, or a planet's): a sheet lies in its band's own places, the first centred on its origin. */
  band: number;
  i: number;
  j: number;
  /** Tiles a side of a place, of a cell; cells a side of a place, of the sheet. */
  place: number;
  cell: number;
  per: number;
  n: number;
  /** The sheet's first place and its first tile, in the band's own coordinates. */
  px0: number;
  py0: number;
  x0: number;
  y0: number;
}

/** The cell a sheet of places of `place` tiles has when the premises ask for `wanted`: the divisor of the place's side nearest to it. */
export function cellFor(place: number, wanted: number): number {
  const S = Number.isInteger(place) && place > 0 ? place : 18;
  let best = S;
  for (let d = 1; d <= S; d++) if (S % d === 0 && (Math.abs(d - wanted) < Math.abs(best - wanted) || (Math.abs(d - wanted) === Math.abs(best - wanted) && d > best))) best = d;
  return best;
}

/** The frame of the sheet (i, j) of a band, for places of `place` tiles and the cell the premises ask for. */
export function sheetFrame(band: number, i: number, j: number, place: number, cell: number): SheetFrame {
  const c = cellFor(place, cell);
  const half = SHEET_PLACES / 2;
  const px0 = i * SHEET_PLACES - half, py0 = j * SHEET_PLACES - half;
  return { band, i, j, place, cell: c, per: place / c, n: (SHEET_PLACES * place) / c, px0, py0, x0: px0 * place, y0: py0 * place };
}

/** The sheet a place is on (the place in its band's own coordinates): the first is centred on the origin. */
export function sheetOfPlace(cx: number, cy: number): [number, number] {
  const half = SHEET_PLACES / 2;
  return [Math.floor((cx + half) / SHEET_PLACES), Math.floor((cy + half) / SHEET_PLACES)];
}

/**
 * The tiles around the origin of a band the kernel keeps clear, on both axes: the start square of the generator's draft, a planet's pad
 * (`PAD`, planets.ts). No water lies there: the cells that hold them are a wall of the first sheet, as the seen land is.
 */
export const START_TILES: readonly [number, number] = [-3, 5];

/** The cells of a sheet that hold the start of its band (`START_TILES`): none but on the first sheet. */
export function startCells(frame: SheetFrame): number[] {
  const out: number[] = [];
  const lo = Math.floor(START_TILES[0] / frame.cell), hi = Math.floor(START_TILES[1] / frame.cell);
  const gx0 = frame.x0 / frame.cell, gy0 = frame.y0 / frame.cell;
  for (let gy = lo; gy <= hi; gy++)
    for (let gx = lo; gx <= hi; gx++) {
      const x = gx - gx0, y = gy - gy0;
      if (x >= 0 && y >= 0 && x < frame.n && y < frame.n) out.push(y * frame.n + x);
    }
  return out;
}

/** The file of a sheet in its universe. */
export const sheetPath = (band: number, i: number, j: number): string => `${HYDRO_DIR}${band}_${i}_${j}.json`;

// --- The premises of a setting (docs/design/idrografia.md § 4.6) ------------------------------------------------------------------------

/**
 * What a setting fixes of its waters, written at the Genesis beside the nature of the world and fixed as it is: data of the world, never a
 * program. The discharge and the size of a lake are in **cells of reference** (`HYDRO_CELL`² tiles of full rain), whatever the sheet's cell.
 */
export interface HydroPremises {
  /** Tiles a side of a cell of the sheet (the divisor of the place's side nearest to it, `cellFor`): 6, 3 for islands. */
  cell: number;
  /** How much of the humidity of the draft's climate falls as rain: 1 all of it, a half on the frontier. */
  rain: number;
  /** What a cell of dry land takes back from what crosses it, as a share of a cell of full rain, times its dryness squared. */
  evaporation: number;
  /** The discharge from which water is a stream. */
  stream: number;
  /** A hollow is a lake from this many levels deep and this many cells of reference. */
  lakeDepth: number;
  lakeCells: number;
  /** The deepest a lake lies over its lowest cell: a hollow deeper than that keeps a lake that deep, its rim cut where its river leaves (a gorge). */
  lakeMax: number;
  /** The widest a lake lies, in cells of reference: a plain shut by massifs keeps a lake that wide at most, its rim cut as far: no inland sea. */
  lakeArea: number;
  /** Lakes of the plain (D2 A of T698: the hills have no hollows): how many a hundred cells of river that cross a wide plain have; 0 none. */
  plainLakes: number;
  /** A river splits into a delta at the sea from this discharge, where its last cells are within `deltaRise` levels of the sea. */
  deltaQ: number;
  deltaRise: number;
  /** The widest river, in tiles; a stream is one tile. */
  maxWidth: number;
  /** How far a course wanders from its cells' line, at most, in tiles (the course in the place reads it). */
  meander: number;
  /** A small relief of the seed over the cells' for the flood alone, in levels end to end: on a flat the water finds a way that winds. */
  jitter: number;
  /** Whether a river that dries leaves its bed beyond (the arroyo of the frontier). */
  dryBeds: boolean;
  /** Whether the rivers are frozen (a planet of ice: a ground one walks). */
  frozen: boolean;
}

/** The kernel's ceilings on the premises: whatever a universe says, each stays inside them (rule 7). */
export const HYDRO_LIMITS: Readonly<Record<Exclude<keyof HydroPremises, 'dryBeds' | 'frozen'>, readonly [number, number]>> = {
  cell: [3, 9],
  rain: [0.1, 2],
  evaporation: [0, 1.5],
  stream: [2, 200],
  lakeDepth: [1, 8],
  lakeCells: [1, 64],
  lakeMax: [2, 24],
  lakeArea: [4, 4096],
  plainLakes: [0, 20],
  deltaQ: [20, 5000],
  deltaRise: [0, 8],
  maxWidth: [1, 9],
  meander: [0, 4],
  // Under a level end to end, so that the flood's small relief never puts a higher ground under a lower one.
  jitter: [0, 0.98],
};
const WHOLE: ReadonlySet<string> = new Set(['cell', 'lakeDepth', 'lakeCells', 'lakeMax', 'lakeArea', 'deltaRise', 'maxWidth']);

/** A temperate continent of hills (the settings of today but the frontier, the islands and space): the numbers of the study's proof. */
export const HYDRO_TEMPERATE: Readonly<HydroPremises> = Object.freeze({
  cell: HYDRO_CELL, rain: 1, evaporation: 0.35, stream: 24, lakeDepth: 2, lakeCells: 3, lakeMax: 8, lakeArea: 200, plainLakes: 3, deltaQ: 220, deltaRise: 2, maxWidth: 7, meander: 2, jitter: 0.9, dryBeds: false, frozen: false,
});
/** The frontier (§ 4.6, T706): scarce rain, dry land drinks hard; fewer rivers, dry beds where they end, salt lakes in the hollows. */
export const HYDRO_DRY: Readonly<Partial<HydroPremises>> = Object.freeze({ rain: 0.55, evaporation: 1.3, stream: 8, dryBeds: true });
/** The islands (§ 4.4, § 4.6): small basins, a finer cell, streams that fall into the sea, ponds inside the islands. */
export const HYDRO_ISLANDS: Readonly<Partial<HydroPremises>> = Object.freeze({ cell: 3, evaporation: 0.3, stream: 4, lakeCells: 2, deltaQ: 120, maxWidth: 3 });

/** The premises said, within the ceilings: a number that is not one, or out of range, is the nearest it may be; what is not said is `base`'s. */
export function repairHydroPremises(raw: unknown, base: Readonly<HydroPremises> = HYDRO_TEMPERATE): HydroPremises {
  const r = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const out = { ...base } as HydroPremises & Record<string, number | boolean>;
  for (const [k, [lo, hi]] of Object.entries(HYDRO_LIMITS)) {
    const v = r[k];
    const n = typeof v === 'number' && Number.isFinite(v) ? v : (base as unknown as Record<string, number>)[k];
    const within = Math.min(hi, Math.max(lo, n));
    out[k] = WHOLE.has(k) ? Math.round(within) : within;
  }
  // A lake as deep as the premise asks is never over the deepest a lake lies.
  out.lakeMax = Math.max(out.lakeMax, out.lakeDepth);
  out.dryBeds = typeof r.dryBeds === 'boolean' ? r.dryBeds : base.dryBeds;
  out.frozen = typeof r.frozen === 'boolean' ? r.frozen : base.frozen;
  return out;
}

/**
 * The premises of a world nobody wrote them for, from its nature (of the world, or of a planet: `natureOfBand`): the true relief has its
 * lakes in its hollows and none of the plain; an archipelago the islands'; a land with the desert and without the jungle is a dry one; a land
 * of the frozen climate alone has its rivers frozen. `theme`, what the setting of the Genesis says over them (`WorldTheme.hydro`); `said`,
 * what the universe wrote, over both. Always within the ceilings.
 */
export function hydroPremisesOf(nature: Pick<WorldNature, 'geography' | 'relief' | 'climates'> | undefined, theme?: Partial<HydroPremises>, said?: unknown): HydroPremises {
  const climates = nature?.climates;
  const fromNature: Partial<HydroPremises> = {
    ...(nature?.relief === 'true' ? { plainLakes: 0 } : {}),
    ...(climates && climates.includes('desert') && !climates.includes('jungle') ? HYDRO_DRY : {}),
    ...(climates && climates.length === 1 && climates[0] === 'frozen' ? { frozen: true, evaporation: 0.2 } : {}),
    ...(nature?.geography === 'archipelago' ? HYDRO_ISLANDS : {}),
  };
  const base = repairHydroPremises({ ...fromNature, ...(theme ?? {}) });
  return said === undefined ? base : repairHydroPremises(said, base);
}

const HYDRO_KEYS = Object.keys(HYDRO_TEMPERATE) as Array<keyof HydroPremises>;

/** Whether two sets of hydrography premises agree on every field. */
export function sameHydro(a: Readonly<HydroPremises>, b: Readonly<HydroPremises>): boolean {
  return HYDRO_KEYS.every((k) => a[k] === b[k]);
}

/** The width of a river of discharge q, in tiles: a stream is one, it grows with the logarithm of the discharge. */
export function riverWidth(q: number, p: Pick<HydroPremises, 'stream' | 'maxWidth'>): number {
  const over = Number.isFinite(q) && q > p.stream ? q / p.stream : 1;
  return Math.max(1, Math.min(p.maxWidth, Math.round(1 + 1.4 * Math.log2(over))));
}

// --- What a sheet is made of -------------------------------------------------------------------------------------------------------

/** What the kernel samples of the world on the cells of a sheet, without making a place (`hydrosample.ts`). */
export interface HydroSamples {
  frame: SheetFrame;
  seaLevel: number;
  /** The land's level in every cell: the lowest of its tiles, never under the sea. */
  elev: Int16Array;
  /** 1 where the cell is the open sea: the water's way out. */
  sea: Uint8Array;
  /** How wet the climate of the cell is, 0..1 (the humidity of the draft). */
  rain: Float32Array;
}

/** Water that comes into a sheet: a river that leaves a sheet already written (`side`), or an old river that leaves the seen land. */
export interface Inflow {
  cell: number;
  /** Its discharge, and the level of its water where it comes in: the sheet's water never lies higher from there on. */
  q: number;
  level: number;
  /** The side of the sheet it crosses, coming from the sheet beyond; absent for a river of the seen land. */
  side?: Side;
  /** Which river of the sheet beyond it is (its index there), for those that name it. */
  river?: number;
  /**
   * For an old river of the seen land (T704, D1 B of T698): the cell of the seen land it leaves from, beside `cell` across a side of two
   * places, and where along that side its water crosses (tiles from the first of the side, the middle of the old water): the new river takes
   * it from there, so the old water and the new meet on the border.
   */
  from?: number;
  at?: number;
}

export interface RouteInput {
  samples: HydroSamples;
  /** The seed of the band (the world's, or the planet's): the flood's small relief and the lakes of the plain draw from it. */
  seed: number;
  premises: HydroPremises;
  /** Cells no new water runs on (the seen land, D1 B of T698): neither crossed nor flowed into. */
  blocked?: Uint8Array;
  inflows?: readonly Inflow[];
  /** The sides the water may leave by: those with no sheet written beyond. All of them if not said; a side something comes in from is shut. */
  open?: readonly [boolean, boolean, boolean, boolean];
  /** The places of the sheet seen when it is made (T704: `HydroSheet.seen`), written with it. */
  seen?: readonly number[];
}

export type RiverFrom = 'spring' | 'lake' | 'inflow';
export type RiverEnd = 'sea' | 'lake' | 'river' | 'edge' | 'dry';
export const RIVER_ENDS: readonly RiverEnd[] = ['sea', 'lake', 'river', 'edge', 'dry'];

/** A river of a sheet: a chain of cells down the flood's tree, from where it starts to its last cell. */
export interface HydroRiver {
  /** Where it starts: a spring, the lake it leaves, or where it comes into the sheet. */
  from: RiverFrom;
  /** With `lake`, the lake's cell its water leaves from; with `inflow`, which of the sheet's inflows; -1 for a spring. */
  source: number;
  cells: number[];
  /** The level of its water on every cell: whole levels, never higher downstream. */
  level: number[];
  /** Its discharge on every cell, in cells of reference of full rain. */
  q: number[];
  /** How many levels its water lies under the ground of every cell: the bed carved (beyond a step, a gorge). */
  cut: number[];
  end: RiverEnd;
  /** The cell its water goes on to: the sea's, the lake's, the river's it joins; -1 at the edge and where it dries. */
  to: number;
  /** With `edge`, the side it leaves by. */
  side?: Side;
  /** A delta: the branches that leave it for the sea, each a chain of cells: the cell of the river it leaves from, its own, the sea's it reaches. */
  delta?: number[][];
  /** The dry bed beyond where it dries, where the premises keep it. */
  dry?: number[];
}

export interface HydroLake {
  cells: number[];
  /** The level of its water: its rim's; for a lake that does not spill, as high as what comes in keeps it. */
  level: number;
  depth: number;
  /** A lake the dry land drinks before it spills (a salt lake): no river leaves it. */
  terminal: boolean;
  /** The cell of the lake its water leaves from, and the cell it goes on to (the sea's, a river's, another lake's); -1 for a terminal lake. */
  outlet: number;
  spill: number;
  /** The discharge that leaves it (0 for a terminal lake): a stream's or more, a river starts where it spills. */
  q: number;
  /** A lake of the plain: its hollow is not the relief's, the ground is dug to its bed. */
  dug: boolean;
}

/** A sheet as it is written and read: the rivers, the lakes, what comes in. */
export interface HydroSheet {
  version: number;
  band: number;
  i: number;
  j: number;
  place: number;
  cell: number;
  seed: number;
  sea: number;
  premises: HydroPremises;
  inflows: Inflow[];
  lakes: HydroLake[];
  rivers: HydroRiver[];
  /**
   * The places of the sheet that were seen when it was made (T704, D1 B of T698: a universe born before the hydrography), as `lx + ly × 48`
   * in the sheet, in order: walls no new water ran on, laid as their plans have them. Absent in a world born with the hydrography.
   */
  seen?: number[];
}

export const frameOf = (s: Pick<HydroSheet, 'band' | 'i' | 'j' | 'place' | 'cell'>): SheetFrame => sheetFrame(s.band, s.i, s.j, s.place, s.cell);

// --- The flood ---------------------------------------------------------------------------------------------------------------------

/** A river born stays one while it carries this share of a stream: under it, it dries. */
export const DRY_SHARE = 0.5;
/** The cells of a dry bed, at most. */
export const DRY_BED_MAX = 48;
/** The cells of a branch of a delta, at most, and how far the branches open from the river's line (radians). */
export const DELTA_REACH = 10;
export const DELTA_TURN = 0.7;
/** The floods of a sheet, at most: each carves what the one before found too high, and none was seen to need more than a few. */
export const HYDRO_PASSES = 16;
/** How many times the lakes that do not spill are looked for: emptying one may leave another above it. */
export const SALT_ROUNDS = 4;
/** A lake of the plain: how far around a river's cell the land must lie within so many levels of it (a wide plain), and how far two of them lie apart. */
export const PLAIN_REACH = 3;
export const PLAIN_RISE = 2;
export const PLAIN_APART = 12;

const R_SEA = -1, R_SINK = -2, R_NONE = -3, R_EDGE = -4;
const U32 = 1 / 4294967296;
const h01 = (seed: number, a: number, b: number, salt: number): number => hash32(seed, a, b, salt) * U32;

/** A value noise of the seed, 0..1, smooth between the whole points. */
export function valueNoise(seed: number, x: number, y: number, salt: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  const sx = x - ix, sy = y - iy;
  const fx = sx * sx * (3 - 2 * sx), fy = sy * sy * (3 - 2 * sy);
  const a = h01(seed, ix, iy, salt), b = h01(seed, ix + 1, iy, salt), c = h01(seed, ix, iy + 1, salt), d = h01(seed, ix + 1, iy + 1, salt);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

/** A binary heap of cells by level, ties by the order they came in (a flat drains in the order the flood reached it). */
class Heap {
  private k: Float64Array;
  private s: Int32Array;
  private c: Int32Array;
  size = 0;
  constructor(capacity: number) {
    this.k = new Float64Array(capacity);
    this.s = new Int32Array(capacity);
    this.c = new Int32Array(capacity);
  }
  private less(i: number, j: number): boolean {
    return this.k[i] < this.k[j] || (this.k[i] === this.k[j] && this.s[i] < this.s[j]);
  }
  private swap(i: number, j: number): void {
    const k = this.k[i], s = this.s[i], c = this.c[i];
    this.k[i] = this.k[j];
    this.s[i] = this.s[j];
    this.c[i] = this.c[j];
    this.k[j] = k;
    this.s[j] = s;
    this.c[j] = c;
  }
  push(key: number, seq: number, cell: number): void {
    let i = this.size++;
    this.k[i] = key;
    this.s[i] = seq;
    this.c[i] = cell;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(i, p)) break;
      this.swap(i, p);
      i = p;
    }
  }
  pop(): number {
    const top = this.c[0];
    const last = --this.size;
    if (last > 0) {
      this.swap(0, last);
      for (let i = 0; ; ) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < last && this.less(l, m)) m = l;
        if (r < last && this.less(r, m)) m = r;
        if (m === i) break;
        this.swap(i, m);
        i = m;
      }
    }
    return top;
  }
}

const DX8 = [-1, 0, 1, -1, 1, -1, 0, 1], DY8 = [-1, -1, -1, 0, 0, 1, 1, 1];
const DX4 = [1, -1, 0, 0], DY4 = [0, 0, 1, -1];

/**
 * Whether the water may go from a cell to one beside it: side by side always; corner to corner only inside a place or across one of its
 * sides, never across the corner of four places, so that every link between two places crosses one side, and has its front there.
 */
export function linked(per: number, ax: number, ay: number, bx: number, by: number): boolean {
  const dx = bx - ax, dy = by - ay;
  if (Math.abs(dx) > 1 || Math.abs(dy) > 1 || (!dx && !dy)) return false;
  if (!dx || !dy) return true;
  return Math.floor(ax / per) === Math.floor(bx / per) || Math.floor(ay / per) === Math.floor(by / per);
}

/** The sheet of a world's samples: its basins, its lakes, its rivers. */
/**
 * Whether `from` and `at` say where an old river of the seen land comes into a cell (T704): `from` a cell beside it by a side, in another
 * place (the link crosses the side between them), `at` a tile along that side.
 */
function oldFrom(n: number, per: number, place: number, cell: number, from: unknown, at: unknown): boolean {
  if (!isInt(from) || from < 0 || from >= n * n || !isInt(at) || at < 0 || at >= place) return false;
  const x = cell % n, y = (cell - x) / n, fx = from % n, fy = (from - fx) / n;
  if (Math.abs(x - fx) + Math.abs(y - fy) !== 1) return false;
  return Math.floor(x / per) !== Math.floor(fx / per) || Math.floor(y / per) !== Math.floor(fy / per);
}

export function routeSheet(input: RouteInput): HydroSheet {
  const { samples, seed } = input;
  const f = samples.frame;
  const p = repairHydroPremises(input.premises);
  const n = f.n, N = n * n, per = f.per;
  const sea = samples.seaLevel;
  const isSea = samples.sea;
  const blocked = input.blocked;
  const dead = (c: number): boolean => !!blocked?.[c];
  // The ground the flood reads: the samples', never under the sea, and what the passes carve in it.
  const elev0 = new Int16Array(N), elev = new Int16Array(N);
  for (let c = 0; c < N; c++) elev0[c] = elev[c] = isSea[c] ? sea : Math.max(sea, Math.round(Number.isFinite(samples.elev[c]) ? samples.elev[c] : sea));
  // The seed's small relief (a value noise of four cells, in the cells of the world: the same across two sheets), under half a level either way.
  const gx0 = Math.round(f.x0 / f.cell), gy0 = Math.round(f.y0 / f.cell);
  const jitter = new Float64Array(N);
  if (p.jitter > 0) for (let c = 0; c < N; c++) jitter[c] = Math.min(0.98, p.jitter) * (valueNoise(seed, (gx0 + (c % n)) / 4, (gy0 + Math.floor(c / n)) / 4, 7001) - 0.5);

  // What comes in: on a cell of the sheet, at a level never under the sea; a side something comes in from is shut.
  const open: boolean[] = [...(input.open ?? [true, true, true, true])];
  const inflows: Inflow[] = [];
  const borderCell = (side: Side, k: number): number => (side === 0 ? k * n : side === 1 ? k * n + n - 1 : side === 2 ? k : (n - 1) * n + k);
  const onSide = (c: number, side: Side): boolean => (side === 0 ? c % n === 0 : side === 1 ? c % n === n - 1 : side === 2 ? c < n : c >= N - n);
  for (const raw of input.inflows ?? []) {
    if (!Number.isInteger(raw.cell) || raw.cell < 0 || raw.cell >= N || !Number.isFinite(raw.q) || !Number.isFinite(raw.level)) continue;
    const side = raw.side;
    if (side !== undefined && (!SIDES.includes(side) || !onSide(raw.cell, side))) continue;
    if (side !== undefined) open[side] = false;
    // An old river of the seen land (T704) leaves a cell beside it across the side of two places, where along that side it says.
    const old = side === undefined && oldFrom(n, per, f.place, raw.cell, raw.from, raw.at);
    inflows.push({ cell: raw.cell, q: Math.max(0, Math.round(raw.q * 10) / 10), level: Math.max(sea, Math.round(raw.level)), ...(side !== undefined ? { side } : {}), ...(Number.isInteger(raw.river) ? { river: raw.river } : {}), ...(old ? { from: raw.from!, at: raw.at! } : {}) });
  }
  inflows.sort((a, b) => a.cell - b.cell || (a.side ?? -1) - (b.side ?? -1));
  /** The inflow a river that starts on a cell is: the first that comes in there (the sea takes what comes into it). */
  const inflowAt = new Int32Array(N).fill(-1);
  const inflowQ = new Float64Array(N);
  const inflowCap = new Int16Array(N).fill(32767);
  inflows.forEach((w, k) => {
    if (dead(w.cell) || isSea[w.cell]) return;
    if (inflowAt[w.cell] < 0) inflowAt[w.cell] = k;
    inflowQ[w.cell] += w.q;
    inflowCap[w.cell] = Math.min(inflowCap[w.cell], w.level);
    elev[w.cell] = Math.min(elev[w.cell], w.level);
  });

  // The walls: the cells of a shut side and those beside the seen land. No water lies on them over the ground: a lake never stands against a
  // sheet already written, nor against a place already seen.
  const wall = new Uint8Array(N);
  for (const side of SIDES) if (!open[side]) for (let k = 0; k < n; k++) wall[borderCell(side, k)] = 1;
  if (blocked)
    for (let c = 0; c < N; c++) {
      if (!blocked[c]) continue;
      const x = c % n, y = (c - x) / n;
      for (let d = 0; d < 8; d++) {
        const ux = x + DX8[d], uy = y + DY8[d];
        if (ux >= 0 && uy >= 0 && ux < n && uy < n) wall[uy * n + ux] = 1;
      }
    }

  // The lakes that keep their water and the hollows a dry land empties (`dryOut`): once found they are where their basin ends, as the sea
  // is; a cell of theirs holds the level of its water (its ground's, for a hollow left dry).
  const NO_SINK = -32768;
  const sunk = new Int16Array(N).fill(NO_SINK);

  // --- One flood of the ground as it is now.
  const lvl = new Int16Array(N);
  const receiver = new Int32Array(N);
  const rank = new Int32Array(N);
  const closed = new Uint8Array(N);
  const heap = new Heap(N);
  /** The side a cell on the edge leaves by, if any is open: the east and the west before the north and the south. */
  const exitSide = (c: number): Side | undefined => {
    const x = c % n, y = (c - x) / n;
    if (x === 0 && open[0]) return 0;
    if (x === n - 1 && open[1]) return 1;
    if (y === 0 && open[2]) return 2;
    if (y === n - 1 && open[3]) return 3;
    return undefined;
  };
  const flood = (): void => {
    closed.fill(0);
    receiver.fill(R_NONE);
    rank.fill(-1);
    heap.size = 0;
    let seq = 0, popped = 0;
    for (let c = 0; c < N; c++) {
      if (dead(c)) closed[c] = 1;
      else if (isSea[c]) {
        closed[c] = 1;
        lvl[c] = sea;
        receiver[c] = R_SEA;
        heap.push(sea, seq++, c);
      } else if (sunk[c] !== NO_SINK) {
        closed[c] = 1;
        lvl[c] = sunk[c];
        receiver[c] = R_SINK;
        heap.push(sunk[c] - 0.5, seq++, c);
      }
    }
    for (let c = 0; c < N; c++) {
      if (closed[c]) continue;
      const side = exitSide(c);
      // Where something comes in the water does not leave.
      if (side === undefined || inflowAt[c] >= 0) continue;
      closed[c] = 1;
      lvl[c] = elev[c];
      receiver[c] = R_EDGE - side;
      heap.push(elev[c] + jitter[c], seq++, c);
    }
    for (;;) {
      while (heap.size) {
        const c = heap.pop();
        rank[c] = popped++;
        const x = c % n, y = (c - x) / n;
        for (let d = 0; d < 8; d++) {
          const ux = x + DX8[d], uy = y + DY8[d];
          if (ux < 0 || uy < 0 || ux >= n || uy >= n) continue;
          const u = uy * n + ux;
          if (closed[u] || !linked(per, x, y, ux, uy)) continue;
          closed[u] = 1;
          lvl[u] = Math.max(elev[u], lvl[c]);
          receiver[u] = c;
          // The key of a cell is the level of its water with its own small relief: a hollow drains in the order the flood filled it.
          heap.push(Math.max(elev[u] + jitter[u], lvl[c] - 0.5), seq++, u);
        }
      }
      // What the flood never reached has no way out (shut in by the seen land and the sides): the water of its lowest cell sinks there.
      let low = -1;
      for (let c = 0; c < N; c++) if (!closed[c] && (low < 0 || elev[c] + jitter[c] < elev[low] + jitter[low])) low = c;
      if (low < 0) break;
      closed[low] = 1;
      lvl[low] = elev[low];
      receiver[low] = R_SINK;
      heap.push(elev[low] + jitter[low], seq++, low);
    }
  };

  // --- The hollows of a flood: the cells whose water lies over their ground, joined by their sides; all at one level.
  interface Hollow {
    cells: number[];
    level: number;
    bottom: number;
    low: number;
  }
  const hollowOf = new Int32Array(N);
  const wet = (c: number): boolean => !isSea[c] && !dead(c) && sunk[c] === NO_SINK && lvl[c] > elev[c];
  const hollows = (): Hollow[] => {
    hollowOf.fill(-1);
    const out: Hollow[] = [];
    for (let s = 0; s < N; s++) {
      if (hollowOf[s] >= 0 || !wet(s)) continue;
      const id = out.length;
      const cells = [s];
      hollowOf[s] = id;
      let low = s;
      for (let q = 0; q < cells.length; q++) {
        const c = cells[q];
        if (elev[c] < elev[low] || (elev[c] === elev[low] && c < low)) low = c;
        const x = c % n, y = (c - x) / n;
        for (let d = 0; d < 4; d++) {
          const ux = x + DX4[d], uy = y + DY4[d];
          if (ux < 0 || uy < 0 || ux >= n || uy >= n) continue;
          const u = uy * n + ux;
          if (hollowOf[u] >= 0 || !wet(u)) continue;
          hollowOf[u] = id;
          cells.push(u);
        }
      }
      out.push({ cells, level: lvl[s], bottom: elev[low], low });
    }
    return out;
  };

  /** Carves the way out of a cell down to a level: every cell on it whose water lies higher, as far as the water lies higher. */
  const carve = (from: number, cap: number): boolean => {
    let changed = false;
    for (let c = from, guard = 0; c >= 0 && guard <= N; guard++) {
      if (lvl[c] <= cap) break;
      if (elev[c] > cap) {
        elev[c] = cap;
        changed = true;
      }
      c = receiver[c];
    }
    return changed;
  };

  /** Floods until nothing lies higher than it may: what comes in, a lake over its depth, water on a wall. */
  const settle = (): Hollow[] => {
    for (let pass = 0; ; pass++) {
      flood();
      const hs = hollows();
      if (pass >= HYDRO_PASSES) return hs;
      let changed = false;
      for (let c = 0; c < N; c++) if (inflowAt[c] >= 0 && lvl[c] > inflowCap[c] && carve(c, inflowCap[c])) changed = true;
      for (const h of hs) {
        let cap = h.bottom + p.lakeMax;
        for (const c of h.cells) if (wall[c] && elev[c] < cap) cap = elev[c];
        // Wider than a lake lies: the highest level that leaves no more cells than that under it.
        if (h.cells.length > lakeCellsMax) {
          const under = new Map<number, number>();
          for (const c of h.cells) under.set(elev[c], (under.get(elev[c]) ?? 0) + 1);
          let wide = h.bottom;
          for (let L = h.bottom + 1, count = 0; L <= h.level; L++) {
            count += under.get(L - 1) ?? 0;
            if (count > lakeCellsMax) break;
            wide = L;
          }
          cap = Math.min(cap, wide);
        }
        if (h.level > cap && carve(h.low, cap)) changed = true;
      }
      if (!changed) return hs;
    }
  };

  // --- What a settled flood says: the lakes, the tree with every lake leaving by one cell, the discharge, the rivers' cells.
  const area = (f.cell * f.cell) / (HYDRO_CELL * HYDRO_CELL);
  const lakeCellsMin = Math.max(1, Math.ceil(p.lakeCells / area));
  const lakeCellsMax = Math.max(lakeCellsMin, Math.floor(p.lakeArea / area));
  const lakeOf = new Int32Array(N);
  const q = new Float64Array(N);
  const river = new Uint8Array(N);
  const order = new Int32Array(N);
  const head = new Int32Array(N + 1), next = new Int32Array(N);
  interface Pool {
    hollow: Hollow;
    outlet: number;
    spill: number;
    terminal: boolean;
    /** What its cells hold together: what comes into any of them, and what each gains or loses. */
    held: number;
  }
  let pools: Pool[] = [];
  let reached = 0;
  const saltLakes: Hollow[] = [];
  /** What a cell adds to the water that crosses it, in cells of reference: its rain, less what a dry land takes back. */
  const gain = (c: number): number => {
    const rain = Math.min(1, Math.max(0, p.rain * (Number.isFinite(samples.rain[c]) ? samples.rain[c] : 0.5)));
    return (rain - p.evaporation * (1 - rain) * (1 - rain)) * area;
  };
  const read = (hs: Hollow[]): void => {
    lakeOf.fill(-1);
    pools = [];
    for (const h of hs) {
      if (h.level - h.bottom < p.lakeDepth || h.cells.length < lakeCellsMin) continue;
      const id = pools.length;
      for (const c of h.cells) lakeOf[c] = id;
      // The lake leaves by the cell the flood entered it from: the first of its cells whose water goes out of it.
      let outlet = -1;
      for (const c of h.cells) if (receiver[c] >= 0 && lakeOf[receiver[c]] !== id && (outlet < 0 || rank[c] < rank[outlet])) outlet = c;
      pools.push({ hollow: h, outlet, spill: outlet >= 0 ? receiver[outlet] : -1, terminal: false, held: 0 });
    }
    for (const h of saltLakes) {
      for (const c of h.cells) lakeOf[c] = pools.length;
      pools.push({ hollow: h, outlet: -1, spill: -1, terminal: true, held: 0 });
    }
    // Every other cell of the lake drains to that one, inside the lake (the flood may have let it out elsewhere along a rim at one level).
    for (const pool of pools) {
      if (pool.outlet < 0) continue;
      const id = lakeOf[pool.outlet];
      const seen = new Set<number>([pool.outlet]);
      const line = [pool.outlet];
      for (let k = 0; k < line.length; k++) {
        const c = line[k];
        const x = c % n, y = (c - x) / n;
        for (let d = 0; d < 4; d++) {
          const ux = x + DX4[d], uy = y + DY4[d];
          if (ux < 0 || uy < 0 || ux >= n || uy >= n) continue;
          const u = uy * n + ux;
          if (lakeOf[u] !== id || seen.has(u)) continue;
          seen.add(u);
          receiver[u] = c;
          line.push(u);
        }
      }
    }
    // The tree from its roots (the sea, the edge, a sink) upstream: who gives to whom, and an order with every cell after the one it gives to.
    head.fill(-1);
    for (let c = 0; c < N; c++) {
      const r = receiver[c];
      if (r < 0) continue;
      next[c] = head[r];
      head[r] = c;
    }
    reached = 0;
    for (let c = 0; c < N; c++) if (receiver[c] !== R_NONE && receiver[c] < 0) order[reached++] = c;
    for (let k = 0; k < reached; k++) for (let u = head[order[k]]; u >= 0; u = next[u]) order[reached++] = u;
    // The discharge: the rain of the climate, less what a dry land takes back, down the tree from the highest; what comes in, where it does.
    q.fill(0);
    for (let k = reached - 1; k >= 0; k--) {
      const c = order[k];
      if (isSea[c]) continue;
      const pool = lakeOf[c] >= 0 ? pools[lakeOf[c]] : undefined;
      if (pool && pool.outlet >= 0) {
        // A lake is one water: what comes into any of its cells and what they gain or lose add up, and leave by its one cell (the last
        // of its cells in this order). A lake the dry land drinks before it spills keeps its water: nothing goes on from it.
        pool.held += q[c] + inflowQ[c] + gain(c);
        q[c] = c === pool.outlet ? Math.max(0, pool.held) : 0;
        if (c !== pool.outlet) continue;
        if (q[c] < 1) {
          pool.terminal = true;
          q[c] = 0;
          continue;
        }
      } else q[c] = Math.max(0, q[c] + inflowQ[c] + gain(c));
      const r = receiver[c];
      if (r >= 0 && !isSea[r]) q[r] += q[c];
    }
    // The rivers' cells, from the highest: where the discharge is a stream's, and below while it is still a share of one.
    river.fill(0);
    const low = p.stream * DRY_SHARE;
    for (let k = reached - 1; k >= 0; k--) {
      const c = order[k];
      if (isSea[c] || lakeOf[c] >= 0) continue;
      if (inflowAt[c] >= 0 || q[c] >= p.stream) {
        river[c] = 1;
        continue;
      }
      if (q[c] < low) continue;
      for (let u = head[c]; u >= 0; u = next[u]) {
        const pool = lakeOf[u] >= 0 ? pools[lakeOf[u]] : undefined;
        if (river[u] || (pool && !pool.terminal && pool.outlet === u)) {
          river[c] = 1;
          break;
        }
      }
    }
  };

  // --- The lakes of the plain (D2 A): where a river crosses a wide plain the seed digs a hollow now and then; the flood fills it to its rim,
  // the river comes in on one side and leaves on the other.
  const dug = new Uint8Array(N);
  const digPlainLakes = (): boolean => {
    if (!(p.plainLakes > 0)) return false;
    const R = PLAIN_REACH;
    const sites: Array<{ c: number; draw: number }> = [];
    for (let c = 0; c < N; c++) {
      if (!river[c] || inflowAt[c] >= 0 || q[c] < 1.5 * p.stream || elev[c] !== elev0[c] || lvl[c] !== elev[c]) continue;
      const x = c % n, y = (c - x) / n;
      if (x < R + 2 || y < R + 2 || x >= n - R - 2 || y >= n - R - 2) continue;
      let plain = true;
      for (let dy = -R - 1; dy <= R + 1 && plain; dy++)
        for (let dx = -R - 1; dx <= R + 1 && plain; dx++) {
          const u = (y + dy) * n + x + dx;
          if (isSea[u] || dead(u) || wall[u] || lakeOf[u] >= 0 || inflowAt[u] >= 0) plain = false;
          else if (Math.max(Math.abs(dx), Math.abs(dy)) <= R && (Math.abs(elev0[u] - elev0[c]) > PLAIN_RISE || elev[u] !== elev0[u])) plain = false;
        }
      // The river comes from beyond the shore: it is one for as many cells upstream, so that it runs into the lake and out of it.
      let up = c;
      for (let k = 0; k <= R && up >= 0; k++) {
        let best = -1;
        for (let u = head[up]; u >= 0; u = next[u]) if (river[u] && (best < 0 || q[u] > q[best])) best = u;
        up = best;
      }
      if (!plain || up < 0) continue;
      const draw = h01(seed, gx0 + x, gy0 + y, 7003);
      if (draw < p.plainLakes / 100) sites.push({ c, draw });
    }
    sites.sort((a, b) => a.draw - b.draw || a.c - b.c);
    const taken: number[] = [];
    let any = false;
    for (const { c } of sites) {
      const x = c % n, y = (c - x) / n;
      if (taken.some((t) => Math.max(Math.abs((t % n) - x), Math.abs(Math.floor(t / n) - y)) < PLAIN_APART)) continue;
      taken.push(c);
      // Its shore: a closed curve around the cell, wobbling as an island's does; its bed a level under the premise's depth below the lowest
      // water of the cells it takes, so that it is a lake that deep whichever of them the river leaves by.
      const gx = gx0 + x, gy = gy0 + y;
      const radius = 1.3 + 1.2 * h01(seed, gx, gy, 7005);
      const phase = [h01(seed, gx, gy, 7007) * Math.PI * 2, h01(seed, gx, gy, 7009) * Math.PI * 2];
      const inside: number[] = [];
      let base = 32767;
      for (let dy = -R; dy <= R; dy++)
        for (let dx = -R; dx <= R; dx++) {
          const theta = Math.atan2(dy, dx);
          const shore = radius * (1 + 0.22 * Math.sin(2 * theta + phase[0]) + 0.14 * Math.sin(3 * theta + phase[1]));
          if (Math.hypot(dx, dy) > Math.min(R, shore)) continue;
          const u = (y + dy) * n + x + dx;
          inside.push(u);
          base = Math.min(base, lvl[u]);
        }
      const bed = base - p.lakeDepth - 1;
      for (const u of inside) {
        if (elev[u] > bed) {
          elev[u] = bed;
          any = true;
        }
        dug[u] = 1;
      }
    }
    return any;
  };

  // --- The lakes that do not spill (the salt lakes): a lake the dry land drinks before it reaches its rim lies only as high as what comes in
  // keeps it, from its lowest cell up; where not even its lowest cells are kept wet the hollow is dry, and what runs into it sinks there.
  const dryOut = (): boolean => {
    let any = false;
    for (const pool of pools) {
      if (!pool.terminal || pool.outlet < 0) continue;
      const h = pool.hollow, id = hollowOf[h.low];
      let arrives = 0;
      for (const c of h.cells) {
        arrives += inflowQ[c];
        for (let u = head[c]; u >= 0; u = next[u]) if (hollowOf[u] !== id) arrives += q[u];
      }
      let kept: number[] = [], level = h.bottom;
      for (let L = h.bottom + 1; L < h.level; L++) {
        // The cells under that level joined to the lowest by their sides; never on a wall.
        const under = [h.low];
        const seen = new Set<number>(under);
        let held = arrives, walled = false;
        for (let k = 0; k < under.length && !walled; k++) {
          const c = under[k], x = c % n, y = (c - x) / n;
          if (wall[c]) walled = true;
          held += gain(c);
          for (let d = 0; d < 4; d++) {
            const ux = x + DX4[d], uy = y + DY4[d];
            if (ux < 0 || uy < 0 || ux >= n || uy >= n) continue;
            const u = uy * n + ux;
            if (hollowOf[u] !== id || elev[u] >= L || seen.has(u)) continue;
            seen.add(u);
            under.push(u);
          }
        }
        if (walled || held < 0) break;
        kept = under;
        level = L;
      }
      if (kept.length) {
        for (const c of kept) sunk[c] = level;
        saltLakes.push({ cells: kept, level, bottom: h.bottom, low: h.low });
      } else sunk[h.low] = elev[h.low];
      any = true;
    }
    return any;
  };
  const converge = (): void => {
    read(settle());
    for (let round = 0; round < SALT_ROUNDS && dryOut(); round++) read(settle());
  };

  converge();
  if (digPlainLakes()) converge();

  // --- The lakes as they are written.
  const round1 = (v: number): number => Math.round(v * 10) / 10;
  const lakes: HydroLake[] = pools.map((pool) => {
    const h = pool.hollow;
    return {
      cells: [...h.cells].sort((a, b) => a - b),
      level: h.level,
      depth: Math.max(1, h.level - h.bottom),
      terminal: pool.terminal,
      outlet: pool.terminal ? -1 : pool.outlet,
      spill: pool.terminal ? -1 : pool.spill,
      q: pool.terminal ? 0 : round1(q[pool.outlet]),
      dug: h.cells.some((c) => dug[c] === 1),
    };
  });

  // --- The rivers: each from the cell where it ends, up the tree along the larger discharge, to where it starts.
  /**
   * The cell upstream a river goes on from: of the rivers that give to it, the one with the largest discharge. None where something comes
   * in, nor where a lake spills more water than any river brings: there the river starts, and the rivers that come in are its tributaries.
   */
  const main = (c: number): number => {
    if (inflowAt[c] >= 0) return -1;
    let best = -1, spilled = -1;
    for (let u = head[c]; u >= 0; u = next[u]) {
      if (river[u] && (best < 0 || q[u] > q[best] || (q[u] === q[best] && u < best))) best = u;
      const pool = lakeOf[u] >= 0 ? pools[lakeOf[u]] : undefined;
      if (pool && !pool.terminal && pool.outlet === u) spilled = Math.max(spilled, q[u]);
    }
    return best >= 0 && spilled >= q[best] ? -1 : best;
  };
  const riverAt = new Int32Array(N).fill(-1);
  const rivers: HydroRiver[] = [];
  for (let k = 0; k < reached; k++) {
    const last = order[k];
    if (!river[last]) continue;
    const r = receiver[last];
    // Not the last cell of a river: the river goes on into the next, along its larger branch.
    if (r >= 0 && river[r] && main(r) === last) continue;
    const cells: number[] = [];
    for (let c = last; c >= 0; c = main(c)) cells.push(c);
    cells.reverse();
    const first = cells[0];
    let from: RiverFrom = 'spring', source = -1;
    if (inflowAt[first] >= 0) (from = 'inflow'), (source = inflowAt[first]);
    else
      for (let u = head[first]; u >= 0; u = next[u]) {
        const pool = lakeOf[u] >= 0 ? pools[lakeOf[u]] : undefined;
        if (pool && !pool.terminal && pool.outlet === u) (from = 'lake'), (source = u);
      }
    let end: RiverEnd, to = -1, side: Side | undefined;
    if (r <= R_EDGE) (end = 'edge'), (side = (R_EDGE - r) as Side);
    else if (r < 0) end = 'dry';
    else if (isSea[r]) (end = 'sea'), (to = r);
    else if (lakeOf[r] >= 0) (end = 'lake'), (to = r);
    else if (river[r]) (end = 'river'), (to = r);
    else end = 'dry';
    const id = rivers.length;
    for (const c of cells) riverAt[c] = id;
    rivers.push({
      from,
      source,
      cells,
      level: cells.map((c) => lvl[c]),
      q: cells.map((c) => round1(q[c])),
      cut: cells.map((c) => Math.max(0, elev0[c] - lvl[c])),
      end,
      to,
      ...(side !== undefined ? { side } : {}),
    });
  }

  // --- The dry beds: beyond a river that dries, the way its water would go, to the next water or as far as a bed is kept.
  const taken = new Uint8Array(N);
  if (p.dryBeds)
    for (const rv of rivers) {
      if (rv.end !== 'dry') continue;
      const bed: number[] = [];
      for (let c = receiver[rv.cells[rv.cells.length - 1]]; c >= 0 && bed.length < DRY_BED_MAX; c = receiver[c]) {
        if (isSea[c] || lakeOf[c] >= 0 || river[c] || taken[c]) break;
        bed.push(c);
        taken[c] = 1;
      }
      if (bed.length) rv.dry = bed;
    }

  // --- The deltas: a large river that meets the sea on a flat coast opens into two more branches, on either side of its mouth.
  const cx = (c: number): number => (c % n) + 0.5, cy = (c: number): number => Math.floor(c / n) + 0.5;
  rivers.forEach((rv, id) => {
    const len = rv.cells.length;
    if (rv.end !== 'sea' || rv.q[len - 1] < p.deltaQ || rv.cells.slice(-4).some((c) => lvl[c] - sea > p.deltaRise)) return;
    const fork = rv.cells[Math.max(0, len - 4)];
    const ang = Math.atan2(cy(rv.to) - cy(fork), cx(rv.to) - cx(fork));
    const branches: number[][] = [];
    for (const turn of [-DELTA_TURN, DELTA_TURN]) {
      // The branch: the cell of the river it leaves from, its own cells, the sea's cell it reaches.
      const own: number[] = [];
      let at = fork, leave = fork, mouth = -1, stop = false;
      for (let s = 1; s <= DELTA_REACH * 4 && own.length < DELTA_REACH && !stop; s++) {
        const x = Math.floor(cx(fork) + Math.cos(ang + turn) * s * 0.5), y = Math.floor(cy(fork) + Math.sin(ang + turn) * s * 0.5);
        if (x < 0 || y < 0 || x >= n || y >= n) break;
        const c = y * n + x;
        if (c === at) continue;
        // Across the corner of four places the branch goes round by the lower of the two cells between.
        const ax = at % n, ay = (at - ax) / n;
        const steps = linked(per, ax, ay, x, y) ? [c] : [elev[ay * n + x] <= elev[y * n + ax] ? ay * n + x : y * n + ax, c];
        for (const u of steps) {
          if (isSea[u]) {
            mouth = u;
            stop = true;
            break;
          }
          if (riverAt[u] === id && !own.length) {
            leave = u;
            continue;
          }
          if (dead(u) || lakeOf[u] >= 0 || riverAt[u] >= 0 || taken[u] || elev0[u] - sea > p.deltaRise + 1) {
            stop = true;
            break;
          }
          own.push(u);
        }
        at = c;
      }
      if (mouth < 0 || !own.length) continue;
      for (const c of own) taken[c] = 1;
      branches.push([leave, ...own, mouth]);
    }
    if (branches.length) rv.delta = branches;
  });

  const seen = [...new Set((input.seen ?? []).filter((v) => Number.isInteger(v) && v >= 0 && v < SHEET_PLACES * SHEET_PLACES))].sort((a, b) => a - b);
  return { version: HYDRO_VERSION, band: f.band, i: f.i, j: f.j, place: f.place, cell: f.cell, seed, sea, premises: p, inflows, lakes, rivers, ...(seen.length ? { seen } : {}) };
}

// --- What a sheet gives to others: its exits to the next sheet, the water of each place --------------------------------------------------

const cellOnSide = (n: number, side: Side, k: number): number => (side === 0 ? k * n : side === 1 ? k * n + n - 1 : side === 2 ? k : (n - 1) * n + k);
const alongSide = (n: number, side: Side, c: number): number => (side < 2 ? Math.floor(c / n) : c % n);
const isOnSide = (n: number, side: Side, c: number): boolean => (side === 0 ? c % n === 0 : side === 1 ? c % n === n - 1 : side === 2 ? c < n : c >= n * n - n);

/** A river that leaves a sheet by a side: the cell along the side, its discharge and the level of its water there. */
export interface SheetExit {
  k: number;
  q: number;
  level: number;
  river: number;
}

/** The rivers of a sheet that leave it by a side, along the side. */
export function exitsOf(sheet: HydroSheet, side: Side): SheetExit[] {
  const n = frameOf(sheet).n;
  const out: SheetExit[] = [];
  sheet.rivers.forEach((rv, river) => {
    if (rv.end !== 'edge' || rv.side !== side) return;
    const last = rv.cells.length - 1;
    out.push({ k: alongSide(n, side, rv.cells[last]), q: rv.q[last], level: rv.level[last], river });
  });
  return out.sort((a, b) => a.k - b.k);
}

/**
 * What a new sheet takes as fixed from the sheets already written beside it (§ 4.1 of the study): the rivers that leave them toward it come
 * in where they left, with their discharge and their level, and the side toward a sheet already written is shut (its water finds another
 * way: nothing new enters what is written). A neighbour of another band, place or cell is a wall and gives nothing.
 */
export function inflowsFrom(frame: SheetFrame, around: Partial<Record<Side, HydroSheet | undefined>>): { inflows: Inflow[]; open: [boolean, boolean, boolean, boolean] } {
  const inflows: Inflow[] = [];
  const open: [boolean, boolean, boolean, boolean] = [true, true, true, true];
  for (const side of SIDES) {
    const nb = around[side];
    if (!nb) continue;
    open[side] = false;
    const [dx, dy] = SIDE_STEP[side];
    if (nb.band !== frame.band || nb.place !== frame.place || nb.cell !== frame.cell || nb.i !== frame.i + dx || nb.j !== frame.j + dy) continue;
    for (const e of exitsOf(nb, opposite(side))) inflows.push({ cell: cellOnSide(frame.n, side, e.k), q: e.q, level: e.level, side, river: e.river });
  }
  return { inflows, open };
}

/** Where a river crosses a side of a place: the same for the two places of the side. */
export interface WaterFront {
  side: Side;
  /** Its first tile along the side (from the side's first), and how many tiles wide. */
  at: number;
  width: number;
  /** The level of the water as it crosses: the upstream cell's (the place downstream may have it lower: a rapid or a fall on the side). */
  level: number;
  /** Whether the water leaves the place here. */
  out: boolean;
  /** A river, a branch of a delta, or the dry bed of a river that dried (its level, the one it dried at). */
  kind: WaterKind;
  /** Which river of the sheet (a river that comes in from another sheet has another index there); -1 for one that only passes the side. */
  river: number;
}
export type WaterKind = 'river' | 'delta' | 'dry';

/** A stretch of a river inside a place: its cells there, in the order the water runs. */
export interface WaterReach {
  river: number;
  kind: WaterKind;
  /** The cells (in cells of the place), the level of the water, its width in tiles, how deep the bed is carved. */
  cells: Array<{ x: number; y: number; level: number; width: number; cut: number }>;
}

/** The part of a lake a place has. */
export interface PlaceLake {
  lake: number;
  level: number;
  depth: number;
  terminal: boolean;
  dug: boolean;
  /** Its cells in the place: `x + y * per`. */
  cells: number[];
}

/** The water the hydrography gives a place: its fronts, the reaches between them, its lakes, its springs. */
export interface PlaceWater {
  fronts: WaterFront[];
  reaches: WaterReach[];
  lakes: PlaceLake[];
  springs: Array<{ x: number; y: number; level: number; river: number }>;
}

/**
 * The first tile of a front along its side: centred where the link crosses, inside the side and a tile from its corners where it fits, and
 * off the gate of the side if one is said (the gate stays ground on a bank). A function of the link and the side alone.
 */
export function frontAt(centre: number, width: number, place: number, gate?: number, corner = false): number {
  const w = Math.max(1, Math.min(Math.round(width), place));
  // `corner`: an old river of the seen land (T704) may cross up to the corner, where its old water did.
  const margin = !corner && w <= place - 2 ? 1 : 0;
  const lo = margin, hi = place - w - margin;
  let at = Math.min(hi, Math.max(lo, Math.round(centre - w / 2)));
  if (gate !== undefined && Number.isInteger(gate) && gate >= at && gate < at + w) {
    const up = gate + 1, down = gate - w;
    if (up <= hi && (down < lo || up - at <= at - down)) at = up;
    else if (down >= lo) at = down;
  }
  return at;
}

/**
 * Whether the water of a lake leaves it as a stream one sees: into a river or another lake where it spills half a stream or more, into the
 * sea (a cell of no water of the sheet) where it spills a whole one (less than that, on a land that drinks it, is no stream).
 */
function spills(sheet: HydroSheet, lake: HydroLake, wet: ReadonlySet<number>): boolean {
  if (lake.outlet < 0 || lake.spill < 0) return false;
  return lake.q >= sheet.premises.stream * (wet.has(lake.spill) ? DRY_SHARE : 1);
}

/** The cells of the rivers and of the lakes of a sheet. */
function wetCells(sheet: HydroSheet): Set<number> {
  const wet = new Set<number>();
  for (const rv of sheet.rivers) for (const c of rv.cells) wet.add(c);
  for (const lake of sheet.lakes) for (const c of lake.cells) wet.add(c);
  return wet;
}

/** A link of a sheet that crosses a side of a place, as that place sees it. */
interface Crossing {
  side: Side;
  /** Where the link crosses, in tiles along the side from its first. */
  centre: number;
  width: number;
  level: number;
  out: boolean;
  kind: WaterKind;
  river: number;
  /** An old river of the seen land (T704): it crosses where its water left the seen place, on the gate too (the seen side is water there). */
  old?: true;
}

/** What a cell of a strand is to the water that runs on it, where it is not one of its own cells. */
export type StrandRole = 'source' | 'edge' | 'sea' | 'lake' | 'river';

/**
 * A cell on the way of a water through a place (T702): in cells of the place (0 to `per − 1` inside it; one off, where the way goes on
 * beyond a side), the level of the water there, how wide it runs from there on, how deep its bed is carved.
 */
export interface StrandNode {
  x: number;
  y: number;
  level: number;
  width: number;
  cut: number;
  /** Whether the cell is the place's. */
  own: boolean;
  /** Where the link from this node crosses the side between the two places (T704: an old river of the seen land), tiles along the side. */
  at?: number;
  /**
   * What the cell is, where the water only starts from it or ends in it: the cell it comes from (`source`: the lake it leaves, the river a
   * branch or a dry bed leaves, the cell beyond the side of the sheet), the cell beyond the side it leaves the sheet by (`edge`), the water
   * it ends in (`sea`, `lake`, `river`).
   */
  role?: StrandRole;
}

/**
 * A stretch of a water as a place draws it (T702): the cells of its way that are the place's, with the cell before and the cell after
 * them, which may lie beyond a side (the link between the two crosses it: a front) or be the water it starts from or ends in.
 */
export interface WaterStrand {
  river: number;
  kind: WaterKind;
  nodes: StrandNode[];
  /** Whether its first cell is where a river starts from nothing: a spring. */
  spring: boolean;
}

interface SheetIndex {
  frame: SheetFrame;
  /** By place (`lx + ly * SHEET_PLACES`): what crosses its sides, its reaches, its lakes, its springs, its strands. */
  crossings: Map<number, Crossing[]>;
  water: Map<number, Omit<PlaceWater, 'fronts'>>;
  strands: Map<number, WaterStrand[]>;
  /** The lake of every cell (its index), -1 where there is none. */
  lakeOf: Int32Array;
}

const indexes = new WeakMap<HydroSheet, SheetIndex>();

/** Where the link between two cells side by side or corner to corner crosses the side between their places, in tiles along the side from its first: the cells in cells of either place. */
export const crossingCentre = (vertical: boolean, ax: number, ay: number, bx: number, by: number, cell: number): number => ((vertical ? ay + by : ax + bx) / 2 + 0.5) * cell;

function indexOf(sheet: HydroSheet): SheetIndex {
  const hit = indexes.get(sheet);
  if (hit) return hit;
  const frame = frameOf(sheet);
  const { n, per, cell } = frame;
  const P = SHEET_PLACES;
  const crossings = new Map<number, Crossing[]>();
  const water = new Map<number, Omit<PlaceWater, 'fronts'>>();
  const strands = new Map<number, WaterStrand[]>();
  const placeOf = (x: number, y: number): number => (x < 0 || y < 0 || x >= n || y >= n ? -1 : Math.floor(x / per) + Math.floor(y / per) * P);
  const waterOf = (pl: number): Omit<PlaceWater, 'fronts'> => {
    let w = water.get(pl);
    if (!w) water.set(pl, (w = { reaches: [], lakes: [], springs: [] }));
    return w;
  };
  const cross = (pl: number, c: Crossing): void => {
    if (pl < 0) return;
    const list = crossings.get(pl);
    if (list) list.push(c);
    else crossings.set(pl, [c]);
  };
  /** A link from the cell (ax, ay) to (bx, by), either of which may lie just off the sheet: its crossing, for the two places it parts. */
  const link = (ax: number, ay: number, bx: number, by: number, width: number, level: number, kind: WaterKind, river: number, at?: number): void => {
    const pax = Math.floor(ax / per), pay = Math.floor(ay / per), pbx = Math.floor(bx / per), pby = Math.floor(by / per);
    if (pax === pbx && pay === pby) return;
    // Never across a corner (`linked`): the link parts two places side by side.
    const vertical = pax !== pbx;
    // An old river of the seen land (T704) crosses where its water left the seen place.
    const centre = at !== undefined ? at + 0.5 : vertical ? crossingCentre(true, ax, ay - pay * per, bx, by - pay * per, cell) : crossingCentre(false, ax - pax * per, ay, bx - pax * per, by, cell);
    const sideA: Side = vertical ? (pbx > pax ? 1 : 0) : pby > pay ? 3 : 2;
    const old = at !== undefined ? { old: true as const } : {};
    cross(placeOf(ax, ay), { side: sideA, centre, width, level, out: true, kind, river, ...old });
    cross(placeOf(bx, by), { side: opposite(sideA), centre, width, level, out: false, kind, river, ...old });
  };
  const xy = (c: number): [number, number] => [c % n, Math.floor(c / n)];
  const p = sheet.premises;
  const lakeOf = new Int32Array(n * n).fill(-1);
  const levelAt = new Map<number, number>();
  sheet.rivers.forEach((rv) => rv.cells.forEach((c, k) => levelAt.set(c, rv.level[k])));
  sheet.lakes.forEach((lake, id) => {
    for (const c of lake.cells) {
      lakeOf[c] = id;
      levelAt.set(c, lake.level);
    }
  });
  /** The cells of a chain inside each place it crosses, as reaches in the order of the water. */
  const reach = (river: number, kind: WaterKind, cells: readonly number[], at: (k: number) => { level: number; width: number; cut: number }): void => {
    let cur: WaterReach | undefined, curPlace = -1;
    cells.forEach((c, k) => {
      const [x, y] = xy(c);
      const pl = placeOf(x, y);
      if (!cur || pl !== curPlace) {
        cur = { river, kind, cells: [] };
        curPlace = pl;
        waterOf(pl).reaches.push(cur);
      }
      cur.cells.push({ x: x % per, y: y % per, ...at(k) });
    });
  };
  /** A cell on the way of a water, in the cells of the sheet (just off it, where the way crosses a side of the sheet). */
  interface ChainNode {
    x: number;
    y: number;
    level: number;
    width: number;
    cut: number;
    role?: StrandRole;
    /** Where the link from this node crosses the side of its place (T704: an old river of the seen land). */
    at?: number;
  }
  /**
   * The way of a water, cell by cell: its fronts where a link parts two places (as wide and as high as the cell upstream), and for every
   * place it touches its strands: each run of its links with an end in the place.
   */
  const chain = (river: number, kind: WaterKind, nodes: readonly ChainNode[], spring: boolean): void => {
    const open = new Map<number, { strand: WaterStrand; last: number }>();
    const local = (pl: number, v: ChainNode): StrandNode => {
      const px = pl % P, py = Math.floor(pl / P);
      return { x: v.x - px * per, y: v.y - py * per, level: v.level, width: v.width, cut: v.cut, own: placeOf(v.x, v.y) === pl, ...(v.role ? { role: v.role } : {}), ...(v.at !== undefined ? { at: v.at } : {}) };
    };
    const start = (pl: number, k: number): { strand: WaterStrand; last: number } => {
      const strand: WaterStrand = { river, kind, nodes: [local(pl, nodes[k])], spring: spring && k === 0 };
      const list = strands.get(pl);
      if (list) list.push(strand);
      else strands.set(pl, [strand]);
      const made = { strand, last: k };
      open.set(pl, made);
      return made;
    };
    if (nodes.length === 1) {
      const pl = placeOf(nodes[0].x, nodes[0].y);
      if (pl >= 0) start(pl, 0);
      return;
    }
    for (let k = 0; k + 1 < nodes.length; k++) {
      const a = nodes[k], b = nodes[k + 1];
      link(a.x, a.y, b.x, b.y, a.width, a.level, kind, river, a.at);
      const pa = placeOf(a.x, a.y), pb = placeOf(b.x, b.y);
      for (const pl of pa === pb ? [pa] : [pa, pb]) {
        if (pl < 0) continue;
        let cur = open.get(pl);
        if (!cur || cur.last !== k) cur = start(pl, k);
        cur.strand.nodes.push(local(pl, b));
        cur.last = k + 1;
      }
    }
  };
  const wet = wetCells(sheet);
  /** The river that starts where a lake spills, if any. */
  const fromLake = new Map<number, number>();
  sheet.rivers.forEach((rv, id) => {
    if (rv.from === 'lake') fromLake.set(rv.source, id);
  });
  sheet.rivers.forEach((rv, id) => {
    const last = rv.cells.length - 1;
    const width = rv.q.map((q) => riverWidth(q, p));
    reach(id, 'river', rv.cells, (k) => ({ level: rv.level[k], width: width[k], cut: rv.cut[k] }));
    const nodes: ChainNode[] = [];
    if (rv.from === 'lake') {
      // It leaves its lake from the cell the lake spills from, as wide as what the lake spills.
      const lake = sheet.lakes[lakeOf[rv.source]];
      const [x, y] = xy(rv.source);
      nodes.push({ x, y, level: lake?.level ?? rv.level[0], width: riverWidth(lake?.q ?? rv.q[0], p), cut: 0, role: 'source' });
    } else if (rv.from === 'inflow') {
      // What comes in from the sheet beyond a side: the front is the river's that left it, as it left.
      const w = sheet.inflows[rv.source];
      if (w && w.side !== undefined) {
        const [x, y] = xy(w.cell);
        nodes.push({ x: x + SIDE_STEP[w.side][0], y: y + SIDE_STEP[w.side][1], level: w.level, width: riverWidth(w.q, p), cut: 0, role: 'source' });
      } else if (w && w.from !== undefined && w.at !== undefined) {
        // An old river of the seen land (T704): it comes from the seen place, across the side where its water left it.
        const [x, y] = xy(w.from);
        nodes.push({ x, y, level: w.level, width: riverWidth(w.q, p), cut: 0, role: 'source', at: w.at });
      }
    }
    rv.cells.forEach((c, k) => {
      const [x, y] = xy(c);
      nodes.push({ x, y, level: rv.level[k], width: width[k], cut: rv.cut[k] });
    });
    const [lx, ly] = xy(rv.cells[last]);
    if (rv.end === 'edge' && rv.side !== undefined) nodes.push({ x: lx + SIDE_STEP[rv.side][0], y: ly + SIDE_STEP[rv.side][1], level: rv.level[last], width: width[last], cut: 0, role: 'edge' });
    else if (rv.to >= 0 && rv.end !== 'edge' && rv.end !== 'dry') {
      const [x, y] = xy(rv.to);
      nodes.push({ x, y, level: Math.min(rv.level[last], levelAt.get(rv.to) ?? sheet.sea), width: width[last], cut: 0, role: rv.end });
    }
    chain(id, 'river', nodes, rv.from === 'spring');
    if (rv.from === 'spring') {
      const [x, y] = xy(rv.cells[0]);
      waterOf(placeOf(x, y)).springs.push({ x: x % per, y: y % per, level: rv.level[0], river: id });
    }
    for (const branch of rv.delta ?? []) {
      const w = Math.max(1, width[last] - 2);
      reach(id, 'delta', branch.slice(1, -1), () => ({ level: sheet.sea, width: w, cut: 0 }));
      // The branch leaves its river at the river's level there, and lies at the sea's from its first cell.
      const leave = rv.level[rv.cells.indexOf(branch[0])] ?? sheet.sea;
      chain(id, 'delta', branch.map((c, k) => ({ x: c % n, y: Math.floor(c / n), level: k === 0 ? leave : sheet.sea, width: w, cut: 0, ...(k === 0 ? { role: 'source' as const } : k === branch.length - 1 ? { role: 'sea' as const } : {}) })), false);
    }
    if (rv.dry?.length) {
      reach(id, 'dry', rv.dry, () => ({ level: rv.level[last], width: width[last], cut: 0 }));
      chain(id, 'dry', [rv.cells[last], ...rv.dry].map((c, k) => ({ x: c % n, y: Math.floor(c / n), level: rv.level[last], width: width[last], cut: 0, ...(k === 0 ? { role: 'source' as const } : {}) })), false);
    }
  });
  // What comes in from the sheet beyond a side where no river starts (the sea took it): its front all the same.
  sheet.inflows.forEach((w, k) => {
    if (w.side === undefined || sheet.rivers.some((rv) => rv.from === 'inflow' && rv.source === k)) return;
    const [x, y] = xy(w.cell);
    link(x + SIDE_STEP[w.side][0], y + SIDE_STEP[w.side][1], x, y, riverWidth(w.q, p), w.level, 'river', -1);
  });
  sheet.lakes.forEach((lake, id) => {
    const parts = new Map<number, PlaceLake>();
    for (const c of lake.cells) {
      const [x, y] = xy(c);
      const pl = placeOf(x, y);
      let part = parts.get(pl);
      if (!part) {
        parts.set(pl, (part = { lake: id, level: lake.level, depth: lake.depth, terminal: lake.terminal, dug: lake.dug, cells: [] }));
        waterOf(pl).lakes.push(part);
      }
      part.cells.push((x % per) + (y % per) * per);
    }
    // Where its water leaves it as a stream into another water (no river starts there: the river that does has the link as its own).
    if (lake.outlet >= 0 && lake.spill >= 0 && !fromLake.has(lake.outlet) && spills(sheet, lake, wet)) {
      const [ax, ay] = xy(lake.outlet), [bx, by] = xy(lake.spill);
      const w = riverWidth(lake.q, p);
      const into: StrandRole = lakeOf[lake.spill] >= 0 ? 'lake' : wet.has(lake.spill) ? 'river' : 'sea';
      chain(-1, 'river', [{ x: ax, y: ay, level: lake.level, width: w, cut: 0, role: 'source' }, { x: bx, y: by, level: Math.min(lake.level, levelAt.get(lake.spill) ?? sheet.sea), width: w, cut: 0, role: into }], false);
    }
  });
  const made: SheetIndex = { frame, crossings, water, strands, lakeOf };
  indexes.set(sheet, made);
  return made;
}

const NO_WATER: Readonly<PlaceWater> = Object.freeze({ fronts: [], reaches: [], lakes: [], springs: [] });

/**
 * The water of a place of a sheet (the place in its band's own coordinates): `undefined` if the place is not on the sheet. `gates`, the
 * gates of the place as the layout has them ([west, east, north, south], tiles of the place): a front keeps off the gate of its side.
 */
export function placeWater(sheet: HydroSheet, cx: number, cy: number, gates?: readonly number[]): PlaceWater | undefined {
  const { frame, crossings, water } = indexOf(sheet);
  const lx = cx - frame.px0, ly = cy - frame.py0;
  if (!Number.isInteger(lx) || !Number.isInteger(ly) || lx < 0 || ly < 0 || lx >= SHEET_PLACES || ly >= SHEET_PLACES) return undefined;
  const pl = lx + ly * SHEET_PLACES;
  const list = crossings.get(pl), w = water.get(pl);
  if (!list && !w) return NO_WATER;
  const S = frame.place;
  const fronts: WaterFront[] = (list ?? []).map((c) => ({ side: c.side, at: frontAt(c.centre, c.width, S, c.old ? undefined : gateAlong(gates, c.side, S), !!c.old), width: c.width, level: c.level, out: c.out, kind: c.kind, river: c.river }));
  fronts.sort((a, b) => a.side - b.side || a.at - b.at || a.width - b.width || a.level - b.level || Number(a.out) - Number(b.out) || a.kind.localeCompare(b.kind));
  return { fronts, reaches: w?.reaches ?? [], lakes: w?.lakes ?? [], springs: w?.springs ?? [] };
}

/** A front as the place beyond its side sees it. */
export const mirrorFront = (f: WaterFront): WaterFront => ({ ...f, side: opposite(f.side), out: !f.out });

/** The side of a place a cell just beyond it lies on (the cell in cells of the place), or undefined for a cell of the place. */
export function sideOfCell(x: number, y: number, per: number): Side | undefined {
  return x < 0 ? 0 : x >= per ? 1 : y < 0 ? 2 : y >= per ? 3 : undefined;
}

/** The gate of a side of a place along the side, from the gates as the layout has them ([west, east, north, south], tiles of the place). */
export function gateAlong(gates: readonly number[] | undefined, side: Side, place: number): number | undefined {
  const g = gates?.[side];
  return g === undefined || !Number.isInteger(g) ? undefined : side < 2 ? Math.floor(g / place) : g % place;
}

const NO_STRANDS: readonly WaterStrand[] = Object.freeze([]);

/**
 * The strands of a place of a sheet (T702): every stretch of a river, of a branch of a delta, of a dry bed that runs on it, with the cell
 * it comes from and the cell it goes on to. `undefined` if the place is not on the sheet. The link between a cell of the place and one
 * beyond a side is where the place has a front (`placeWater`): the same link, the same width, the same level.
 */
export function placeStrands(sheet: HydroSheet, cx: number, cy: number): readonly WaterStrand[] | undefined {
  const { frame, strands } = indexOf(sheet);
  const lx = cx - frame.px0, ly = cy - frame.py0;
  if (!Number.isInteger(lx) || !Number.isInteger(ly) || lx < 0 || ly < 0 || lx >= SHEET_PLACES || ly >= SHEET_PLACES) return undefined;
  return strands.get(lx + ly * SHEET_PLACES) ?? NO_STRANDS;
}

/**
 * The lakes around a place of a sheet (T702): of every cell of the place and of the ring of cells around it (`(per + 2)²` cells, the
 * place's first at (1, 1)), the lake it is of (its index in the sheet), -1 where it is of none or off the sheet. `undefined` if the place is
 * not on the sheet, or has no lake on it nor beside it.
 */
export function lakesAround(sheet: HydroSheet, cx: number, cy: number): Int32Array | undefined {
  const { frame, lakeOf } = indexOf(sheet);
  const lx = cx - frame.px0, ly = cy - frame.py0;
  if (!sheet.lakes.length || !Number.isInteger(lx) || !Number.isInteger(ly) || lx < 0 || ly < 0 || lx >= SHEET_PLACES || ly >= SHEET_PLACES) return undefined;
  const { n, per } = frame;
  const side = per + 2;
  const out = new Int32Array(side * side).fill(-1);
  let any = false;
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const gx = lx * per + x - 1, gy = ly * per + y - 1;
      if (gx < 0 || gy < 0 || gx >= n || gy >= n) continue;
      const id = lakeOf[gy * n + gx];
      if (id < 0) continue;
      out[y * side + x] = id;
      any = true;
    }
  return any ? out : undefined;
}

/** Where the water drops more than a step: between two cells of a river, into what a river ends in, out of a lake. */
export interface WaterFall {
  /** The river it is on; -1 where a lake spills into another water. */
  river: number;
  from: number;
  to: number;
  drop: number;
  /** Beyond the jump of the earth (`JUMP`): not swum up (D3 A of T698). */
  high: boolean;
}

/** The falls of a sheet. */
export function fallsOf(sheet: HydroSheet): WaterFall[] {
  const levelAt = new Map<number, number>();
  sheet.rivers.forEach((rv) => rv.cells.forEach((c, k) => levelAt.set(c, rv.level[k])));
  for (const lake of sheet.lakes) for (const c of lake.cells) levelAt.set(c, lake.level);
  const out: WaterFall[] = [];
  const fall = (river: number, from: number, to: number, drop: number): void => {
    if (drop > STEP) out.push({ river, from, to, drop, high: drop > JUMP });
  };
  sheet.rivers.forEach((rv, id) => {
    const last = rv.cells.length - 1;
    for (let k = 0; k < last; k++) fall(id, rv.cells[k], rv.cells[k + 1], rv.level[k] - rv.level[k + 1]);
    if (rv.to >= 0) fall(id, rv.cells[last], rv.to, rv.level[last] - (levelAt.get(rv.to) ?? sheet.sea));
  });
  // Where a lake spills lower than it lies: the fall is the river's that starts there (-1 where its water goes into another water).
  const wet = wetCells(sheet);
  for (const lake of sheet.lakes)
    if (spills(sheet, lake, wet)) fall(sheet.rivers.findIndex((rv) => rv.from === 'lake' && rv.source === lake.outlet), lake.outlet, lake.spill, lake.level - (levelAt.get(lake.spill) ?? sheet.sea));
  return out;
}

// --- A sheet checked, written, read -------------------------------------------------------------------------------------------------

/** The most rivers and lakes a sheet may say, and the most cells a side. */
export const HYDRO_MAX_WATERS = 4096;
export const HYDRO_MAX_SIDE = 512;

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const levelOk = (v: unknown): v is number => isInt(v) && v >= HYDRO_LEVELS[0] && v <= HYDRO_LEVELS[1];

/**
 * What is wrong with a sheet (rule 2, rule 7): its frame, every river a chain of linked cells whose levels never rise downstream and which
 * ends in the sea, in a lake, in a river, at the edge or where it dries (never in itself, never in nothing), every lake a body of cells at
 * one level, no cell of two waters. A sheet the kernel made has none; a sheet read from a universe is kept only if it has none.
 */
export function sheetErrors(sheet: HydroSheet): string[] {
  const out: string[] = [];
  const err = (s: string): false => {
    if (out.length < 32) out.push(s);
    return false;
  };
  if (!sheet || typeof sheet !== 'object') return ['un foglio è un oggetto'];
  if (sheet.version !== HYDRO_VERSION) return [`versione ${String(sheet.version)}: questo kernel legge la ${HYDRO_VERSION}`];
  if (!isInt(sheet.band) || sheet.band < 0 || sheet.band > 8) err('band: la fascia del mondo, da 0 a 8');
  if (!isInt(sheet.i) || !isInt(sheet.j) || Math.abs(sheet.i) > 1e5 || Math.abs(sheet.j) > 1e5) err('i, j: il posto del foglio fra i fogli');
  if (!isInt(sheet.place) || sheet.place < 2 || sheet.place > 64) return [...out, 'place: il lato di un luogo in caselle'];
  if (!isInt(sheet.cell) || sheet.cell < 1 || sheet.place % sheet.cell !== 0) return [...out, 'cell: un divisore del lato di un luogo'];
  const n = (SHEET_PLACES * sheet.place) / sheet.cell;
  if (n > HYDRO_MAX_SIDE) return [...out, `cell: un foglio di ${n} celle di lato, oltre le ${HYDRO_MAX_SIDE}`];
  const N = n * n, per = sheet.place / sheet.cell;
  if (!Number.isSafeInteger(sheet.seed)) err('seed: il seme della fascia');
  if (!levelOk(sheet.sea)) return [...out, 'sea: il livello del mare'];
  if (!sheet.premises || typeof sheet.premises !== 'object') return [...out, 'premises: le premesse del foglio'];
  if (!Array.isArray(sheet.inflows) || !Array.isArray(sheet.lakes) || !Array.isArray(sheet.rivers)) return [...out, 'inflows, lakes, rivers: tre elenchi'];
  if (sheet.inflows.length > 4 * n || sheet.lakes.length > HYDRO_MAX_WATERS || sheet.rivers.length > HYDRO_MAX_WATERS) return [...out, 'troppi fiumi, laghi o ingressi'];
  const cellOk = (c: unknown): c is number => isInt(c) && c >= 0 && c < N;
  // The seen places (T704): places of the sheet, in order, once each.
  const seenSet = new Set<number>();
  if (sheet.seen !== undefined) {
    if (!Array.isArray(sheet.seen) || sheet.seen.length > SHEET_PLACES * SHEET_PLACES) err('seen: i luoghi visti del foglio');
    else
      sheet.seen.forEach((v, k) => {
        if (!isInt(v) || v < 0 || v >= SHEET_PLACES * SHEET_PLACES || (k > 0 && v <= sheet.seen![k - 1])) err('seen: luoghi del foglio, in ordine e una volta sola');
        else seenSet.add(v);
      });
  }
  const placeIn = (c: number): number => Math.floor((c % n) / per) + Math.floor(Math.floor(c / n) / per) * SHEET_PLACES;
  const joined = (a: number, b: number): boolean => linked(per, a % n, Math.floor(a / n), b % n, Math.floor(b / n));
  sheet.inflows.forEach((w, k) => {
    const at = `inflows[${k}]`;
    if (!w || typeof w !== 'object') return err(`${at}: un oggetto`);
    if (!cellOk(w.cell)) return err(`${at}.cell: una cella del foglio`);
    if (!isNum(w.q) || w.q < 0 || w.q > 1e6) err(`${at}.q: una portata`);
    if (!levelOk(w.level) || w.level < sheet.sea) err(`${at}.level: un livello mai sotto il mare`);
    if (w.side !== undefined && (!SIDES.includes(w.side) || !isOnSide(n, w.side, w.cell))) err(`${at}.side: il lato del foglio su cui sta la cella`);
    if (w.river !== undefined && (!isInt(w.river) || w.river < 0)) err(`${at}.river: il fiume del foglio accanto`);
    if (w.from !== undefined || w.at !== undefined) {
      // An old river of the seen land (T704): from a seen place, beside its cell across the side of two places.
      if (w.side !== undefined || !oldFrom(n, per, sheet.place, w.cell, w.from, w.at)) err(`${at}.from, at: la cella del visto accanto e la casella del lato`);
      else if (!seenSet.has(placeIn(w.from!)) || seenSet.has(placeIn(w.cell))) err(`${at}.from: da un luogo visto a uno nuovo`);
    }
    return true;
  });
  // 0 land; 1 + k the lake k; -1 - k the river k; `OTHER` a branch of a delta or a dry bed.
  const OTHER = 0x7fffffff;
  const owner = new Int32Array(N);
  const levelOf = new Int16Array(N);
  sheet.lakes.forEach((lake, k) => {
    const at = `lakes[${k}]`;
    if (!lake || typeof lake !== 'object') return err(`${at}: un oggetto`);
    if (!Array.isArray(lake.cells) || !lake.cells.length || lake.cells.length > N) return err(`${at}.cells: le sue celle`);
    if (!levelOk(lake.level) || lake.level < sheet.sea) return err(`${at}.level: un livello mai sotto il mare`);
    if (!isInt(lake.depth) || lake.depth < 1 || lake.depth > 64) err(`${at}.depth: la sua profondità in livelli`);
    if (typeof lake.terminal !== 'boolean' || typeof lake.dug !== 'boolean') err(`${at}: terminal e dug, vero o falso`);
    if (!isNum(lake.q) || lake.q < 0 || lake.q > 1e6) err(`${at}.q: la portata che ne esce`);
    let before = -1;
    for (const c of lake.cells) {
      if (!cellOk(c) || c <= before) return err(`${at}.cells: celle del foglio, in ordine e una volta sola`);
      if (owner[c]) return err(`${at}.cells: la cella ${c} è già di un altro lago`);
      before = c;
    }
    for (const c of lake.cells) (owner[c] = 1 + k), (levelOf[c] = lake.level);
    // One body: every cell reached from the first by the sides.
    const seen = new Set<number>([lake.cells[0]]);
    const line = [lake.cells[0]];
    for (let q = 0; q < line.length; q++) {
      const c = line[q], x = c % n, y = (c - x) / n;
      for (let d = 0; d < 4; d++) {
        const ux = x + DX4[d], uy = y + DY4[d];
        if (ux < 0 || uy < 0 || ux >= n || uy >= n) continue;
        const u = uy * n + ux;
        if (owner[u] !== 1 + k || seen.has(u)) continue;
        seen.add(u);
        line.push(u);
      }
    }
    if (seen.size !== lake.cells.length) err(`${at}.cells: un lago è un corpo solo`);
    if (lake.terminal ? lake.outlet !== -1 || lake.spill !== -1 : !cellOk(lake.outlet) || !cellOk(lake.spill)) return err(`${at}: outlet e spill, due celle (o -1 per un lago che non versa)`);
    return true;
  });
  sheet.lakes.forEach((lake, k) => {
    if (!lake || typeof lake !== 'object' || lake.terminal || !cellOk(lake.outlet) || !cellOk(lake.spill)) return;
    if (owner[lake.outlet] !== 1 + k || owner[lake.spill] === 1 + k || !joined(lake.outlet, lake.spill)) err(`lakes[${k}]: versa da una sua cella in una cella accanto che non è sua`);
  });
  const riverOk: boolean[] = sheet.rivers.map((rv, k) => {
    const at = `rivers[${k}]`;
    if (!rv || typeof rv !== 'object') return err(`${at}: un oggetto`);
    const len = Array.isArray(rv.cells) ? rv.cells.length : 0;
    if (!len || len > N) return err(`${at}.cells: le sue celle`);
    for (const key of ['level', 'q', 'cut'] as const) if (!Array.isArray(rv[key]) || rv[key].length !== len) return err(`${at}.${key}: un numero per cella`);
    for (let i = 0; i < len; i++) {
      const c = rv.cells[i];
      if (!cellOk(c)) return err(`${at}.cells: celle del foglio`);
      if (owner[c]) return err(`${at}.cells: la cella ${c} è già di un'altra acqua`);
      owner[c] = -1 - k;
      if (i && !joined(rv.cells[i - 1], c)) return err(`${at}.cells: ogni cella accanto alla precedente, mai per l'angolo di quattro luoghi`);
      if (!levelOk(rv.level[i]) || rv.level[i] < sheet.sea) return err(`${at}.level: livelli interi mai sotto il mare`);
      // Criterion 14: no level rises downstream.
      if (i && rv.level[i] > rv.level[i - 1]) return err(`${at}.level: il livello sale a valle alla cella ${c}`);
      levelOf[c] = rv.level[i];
      if (!isNum(rv.q[i]) || rv.q[i] < 0 || rv.q[i] > 1e6) return err(`${at}.q: portate`);
      if (!isInt(rv.cut[i]) || rv.cut[i] < 0 || rv.cut[i] > 512) return err(`${at}.cut: livelli di letto scavato`);
    }
    return true;
  });
  const claim = (c: unknown, at: string): boolean => {
    if (!cellOk(c)) return err(`${at}: celle del foglio`);
    if (owner[c]) return err(`${at}: la cella ${c} è già di un'altra acqua`);
    owner[c] = OTHER;
    return true;
  };
  sheet.rivers.forEach((rv, k) => {
    if (!riverOk[k]) return;
    const at = `rivers[${k}]`;
    const first = rv.cells[0], last = rv.cells[rv.cells.length - 1], lastLevel = rv.level[rv.level.length - 1];
    // Never a stub: it starts at a spring, where a lake spills, or where it comes in.
    if (rv.from === 'spring') {
      if (rv.source !== -1) err(`${at}.source: -1 per una sorgente`);
    } else if (rv.from === 'lake') {
      const lake = cellOk(rv.source) && owner[rv.source] > 0 && owner[rv.source] !== OTHER ? sheet.lakes[owner[rv.source] - 1] : undefined;
      if (!lake || lake.terminal || lake.outlet !== rv.source || lake.spill !== first) err(`${at}: nasce dalla cella da cui un lago versa, nella cella in cui versa`);
      else if (lake.level < rv.level[0]) err(`${at}.level: sale uscendo dal lago`);
    } else if (rv.from === 'inflow') {
      const w = isInt(rv.source) ? sheet.inflows[rv.source] : undefined;
      if (!w || typeof w !== 'object' || w.cell !== first) err(`${at}: nasce dove entra un fiume del foglio`);
      else if (isInt(w.level) && w.level < rv.level[0]) err(`${at}.level: sale entrando nel foglio`);
    } else err(`${at}.from: spring, lake o inflow`);
    // Criterion 15: it arrives somewhere.
    if (!RIVER_ENDS.includes(rv.end)) return void err(`${at}.end: ${RIVER_ENDS.join(', ')}`);
    if ((rv.side !== undefined) !== (rv.end === 'edge')) err(`${at}.side: solo per un fiume che esce dal foglio`);
    if (rv.end === 'edge') {
      if (rv.side === undefined || !SIDES.includes(rv.side) || !isOnSide(n, rv.side, last) || rv.to !== -1) err(`${at}: esce dal lato su cui sta la sua ultima cella`);
    } else if (rv.end === 'dry') {
      if (rv.to !== -1) err(`${at}.to: -1 dove si secca`);
    } else if (!cellOk(rv.to) || !joined(last, rv.to)) err(`${at}.to: la cella accanto in cui va la sua acqua`);
    else if (rv.end === 'sea') {
      if (owner[rv.to] && owner[rv.to] !== OTHER) err(`${at}.to: il mare non è la cella di un fiume o di un lago`);
    } else if (rv.end === 'lake') {
      if (owner[rv.to] <= 0 || owner[rv.to] === OTHER) err(`${at}.to: una cella di un lago`);
      else if (levelOf[rv.to] > lastLevel) err(`${at}.level: sale entrando nel lago`);
    } else if (owner[rv.to] >= 0 || owner[rv.to] === -1 - k) err(`${at}.to: una cella di un altro fiume`);
    else if (levelOf[rv.to] > lastLevel) err(`${at}.level: sale entrando nel fiume`);
    if (rv.delta !== undefined) {
      if (rv.end !== 'sea' || !Array.isArray(rv.delta) || !rv.delta.length || rv.delta.length > 2) return void err(`${at}.delta: al più due rami, di un fiume che arriva al mare`);
      for (const branch of rv.delta) {
        if (!Array.isArray(branch) || branch.length < 3 || branch.length > DELTA_REACH + 2) return void err(`${at}.delta: un ramo dalla cella del fiume a quella del mare`);
        if (!cellOk(branch[0]) || owner[branch[0]] !== -1 - k) return void err(`${at}.delta: un ramo parte da una cella del suo fiume`);
        for (let i = 1; i < branch.length; i++) {
          const c = branch[i];
          if (i < branch.length - 1 ? !claim(c, `${at}.delta`) : !cellOk(c) || (owner[c] !== 0 && owner[c] !== OTHER)) return void err(`${at}.delta: celle libere fino al mare`);
          if (!joined(branch[i - 1], c)) return void err(`${at}.delta: ogni cella accanto alla precedente`);
        }
      }
    }
    if (rv.dry !== undefined) {
      if (rv.end !== 'dry' || !Array.isArray(rv.dry) || !rv.dry.length || rv.dry.length > DRY_BED_MAX) return void err(`${at}.dry: il letto asciutto di un fiume che si secca`);
      for (let i = 0; i < rv.dry.length; i++) {
        if (!claim(rv.dry[i], `${at}.dry`)) return;
        if (!joined(i ? rv.dry[i - 1] : last, rv.dry[i])) return void err(`${at}.dry: ogni cella accanto alla precedente`);
      }
    }
  });
  // Never a ring: from every river down the rivers it joins, one ends elsewhere.
  if (!out.length) {
    const state = new Uint8Array(sheet.rivers.length);
    for (let k = 0; k < sheet.rivers.length; k++) {
      const path: number[] = [];
      for (let cur = k; state[cur] !== 2; ) {
        if (state[cur] === 1) {
          err(`rivers[${k}]: un anello di fiumi che entrano l'uno nell'altro`);
          break;
        }
        state[cur] = 1;
        path.push(cur);
        const rv = sheet.rivers[cur];
        if (rv.end !== 'river') break;
        cur = -1 - owner[rv.to];
      }
      for (const r of path) state[r] = 2;
    }
  }
  return out;
}

/** A sheet as text: one line a lake, one a river, so that two versions of it differ by the waters that changed. */
export function encodeSheet(sheet: HydroSheet): string {
  const head = { version: sheet.version, band: sheet.band, i: sheet.i, j: sheet.j, place: sheet.place, cell: sheet.cell, seed: sheet.seed, sea: sheet.sea, premises: sheet.premises };
  const rows = (list: readonly unknown[]): string => (list.length ? `[\n${list.map((v) => `  ${JSON.stringify(v)}`).join(',\n')}\n ]` : '[]');
  const lakes = sheet.lakes.map((l) => ({ cells: l.cells, level: l.level, depth: l.depth, terminal: l.terminal, outlet: l.outlet, spill: l.spill, q: l.q, dug: l.dug }));
  const rivers = sheet.rivers.map((r) => ({
    from: r.from,
    source: r.source,
    cells: r.cells,
    level: r.level,
    q: r.q,
    cut: r.cut,
    end: r.end,
    to: r.to,
    ...(r.side !== undefined ? { side: r.side } : {}),
    ...(r.delta ? { delta: r.delta } : {}),
    ...(r.dry ? { dry: r.dry } : {}),
  }));
  const inflows = sheet.inflows.map((w) => ({ cell: w.cell, q: w.q, level: w.level, ...(w.side !== undefined ? { side: w.side } : {}), ...(w.river !== undefined ? { river: w.river } : {}), ...(w.from !== undefined ? { from: w.from, at: w.at } : {}) }));
  const seen = sheet.seen?.length ? `,\n "seen": ${JSON.stringify(sheet.seen)}` : '';
  return `${JSON.stringify(head).slice(0, -1)},\n "inflows": ${rows(inflows)},\n "lakes": ${rows(lakes)},\n "rivers": ${rows(rivers)}${seen}\n}\n`;
}

/**
 * A sheet read from a universe without trusting it (rule 7): what is not a whole sheet of this version, of the band, the place among the
 * sheets and the measures asked for, or breaks one of its guarantees (`sheetErrors`), is no sheet: `undefined`, and whoever asked makes it
 * again or does without. Its premises are read within the ceilings.
 */
export function parseSheet(text: unknown, expect?: Partial<Pick<HydroSheet, 'band' | 'i' | 'j' | 'place' | 'seed'>>): HydroSheet | undefined {
  if (typeof text !== 'string' || text.length > 8_000_000) return undefined;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const list = (v: unknown): unknown[] | undefined => (Array.isArray(v) ? v : undefined);
  const inflows = list(r.inflows), lakes = list(r.lakes), rivers = list(r.rivers);
  if (!inflows || !lakes || !rivers || !r.premises || typeof r.premises !== 'object') return undefined;
  const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
  const sheet: HydroSheet = {
    version: r.version as number,
    band: r.band as number,
    i: r.i as number,
    j: r.j as number,
    place: r.place as number,
    cell: r.cell as number,
    seed: r.seed as number,
    sea: r.sea as number,
    premises: repairHydroPremises(r.premises),
    inflows: inflows.map((v) => {
      const w = obj(v);
      return { cell: w.cell as number, q: w.q as number, level: w.level as number, ...(w.side !== undefined ? { side: w.side as Side } : {}), ...(w.river !== undefined ? { river: w.river as number } : {}), ...(w.from !== undefined || w.at !== undefined ? { from: w.from as number, at: w.at as number } : {}) };
    }),
    lakes: lakes.map((v) => {
      const l = obj(v);
      return { cells: l.cells as number[], level: l.level as number, depth: l.depth as number, terminal: l.terminal as boolean, outlet: l.outlet as number, spill: l.spill as number, q: l.q as number, dug: l.dug as boolean };
    }),
    rivers: rivers.map((v) => {
      const rv = obj(v);
      return {
        from: rv.from as RiverFrom,
        source: rv.source as number,
        cells: rv.cells as number[],
        level: rv.level as number[],
        q: rv.q as number[],
        cut: rv.cut as number[],
        end: rv.end as RiverEnd,
        to: rv.to as number,
        ...(rv.side !== undefined ? { side: rv.side as Side } : {}),
        ...(rv.delta !== undefined ? { delta: rv.delta as number[][] } : {}),
        ...(rv.dry !== undefined ? { dry: rv.dry as number[] } : {}),
      };
    }),
    ...(r.seen !== undefined ? { seen: r.seen as number[] } : {}),
  };
  if (expect) for (const k of ['band', 'i', 'j', 'place', 'seed'] as const) if (expect[k] !== undefined && sheet[k] !== expect[k]) return undefined;
  try {
    return sheetErrors(sheet).length ? undefined : sheet;
  } catch {
    return undefined;
  }
}

/**
 * Names the rivers and lakes of a hydrographic sheet from the reserve (`world/names.json`, T706, ADR-0373): ranks prominent rivers (near the
 * start, crossing regions, carrying dry beds, main stems, longer/larger) and lakes (salt/terminal lakes, near the start, larger) so the most
 * notable waters are named first; never invents a name when the reserve runs out; never duplicates waters already on the atlas. A river that
 * comes in from a sheet beside (`Inflow.river`) keeps the name its water had there (T747), taking nothing of the reserve. Pure.
 */
export function nameSheetWaters(
  sheet: HydroSheet,
  atlas: Atlas,
  entries: readonly NameEntry[],
  seed: number,
): { waters: AtlasWater[]; taken: Array<{ name: string; at: string }> } {
  const frame = sheetFrame(sheet.band, sheet.i, sheet.j, sheet.place, sheet.cell);
  const tag = `${sheet.band}_${sheet.i}_${sheet.j}`;
  const existing = new Set((atlas.waters ?? []).map((w) => `${w.kind}:${w.sheet}`));
  const byId = new Map((atlas.waters ?? []).map((w) => [w.id, w]));
  /** The river of the sheet beside that a river coming in from it carries on (T747): the same water, the same name and spring. */
  const upstream = (r: HydroRiver): AtlasWater | undefined => {
    if (r.from !== 'inflow') return undefined;
    const w = sheet.inflows[r.source];
    if (w?.side === undefined || w.river === undefined) return undefined;
    const [dx, dy] = SIDE_STEP[w.side];
    return byId.get(`river-${sheet.band}_${sheet.i + dx}_${sheet.j + dy}-${w.river}`);
  };
  const used = new Set((atlas.waters ?? []).map((w) => w.name));
  const waters: AtlasWater[] = [];
  const taken: Array<{ name: string; at: string }> = [];

  const cellPlace = (c: number): [number, number] => {
    const x = c % frame.n;
    const y = (c - x) / frame.n;
    return [frame.px0 + Math.floor(x / frame.per), frame.py0 + Math.floor(y / frame.per)];
  };
  const placesOf = (cells: readonly number[]): Array<[number, number]> => {
    const seen = new Set<string>();
    const out: Array<[number, number]> = [];
    for (const c of cells) {
      const [cx, cy] = cellPlace(c);
      const k = `${cx},${cy}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push([cx, cy]);
    }
    return out;
  };
  const regionOf = (places: ReadonlyArray<[number, number]>): string | undefined => {
    if (sheet.band !== 0) return undefined;
    for (const [cx, cy] of places) {
      const r = regionAt(atlas, cx, cy);
      if (r && !r.master && r.island === undefined) return r.id;
    }
    return undefined;
  };

  const riverOrder = sheet.rivers
    .map((r, idx) => {
      const all = r.dry?.length ? [...r.cells, ...r.dry] : r.cells;
      const places = placesOf(all);
      const maxQ = r.q.reduce((m, v) => (v > m ? v : m), 0);
      const dist = places.reduce((m, [x, y]) => Math.min(m, Math.max(Math.abs(x), Math.abs(y))), Infinity);
      const reg = regionOf(places);
      const hasDry = !!(r.dry && r.dry.length > 0);
      const main = r.end !== 'river';
      const score = (dist <= 6 ? 40 : dist <= 12 ? 15 : 0) + (reg ? 25 : 0) + (hasDry ? 20 : 0) + (main ? 15 : 0) + Math.min(30, places.length * 2) + Math.min(20, Math.log2(1 + maxQ) * 3);
      return { r, idx, all, places, reg, hasDry, maxQ, score };
    })
    .sort((a, b) => b.score - a.score || b.places.length - a.places.length || b.maxQ - a.maxQ || a.idx - b.idx);

  for (const item of riverOrder) {
    if (!item.places.length) continue;
    const sheetKey = `${tag}:${item.idx}`;
    const atKey = `river:${sheetKey}`;
    if (existing.has(atKey)) continue;
    const carried = upstream(item.r);
    const already = carried?.name ?? givenHydro(entries, atKey);
    const picked = already ? undefined : drawHydroName(entries, 'river', item.reg, hash32(seed, sheet.i * 1009 + item.idx, sheet.j * 1009 + 1, NAME_SALTS.river), used);
    const name = already ?? picked?.name;
    // The reserve ran out: the rivers that carry a name from upstream are still named.
    if (!name) continue;
    used.add(name);
    if (!already) taken.push({ name, at: atKey });
    const spring = item.r.from === 'spring' && item.r.cells.length ? cellPlace(item.r.cells[0]) : carried?.spring;
    const mouth = item.all.length ? cellPlace(item.all[item.all.length - 1]) : undefined;
    waters.push({
      id: `river-${tag}-${item.idx}`,
      name,
      kind: 'river',
      ...(sheet.band ? { band: sheet.band } : {}),
      sheet: sheetKey,
      center: item.places[Math.floor(item.places.length / 2)],
      places: item.places,
      ...(spring ? { spring } : {}),
      ...(mouth ? { mouth } : {}),
      end: item.r.end,
      ...(item.hasDry ? { dry: true as const } : {}),
      ...(sheet.premises.frozen ? { frozen: true as const } : {}),
    });
  }

  const lakeOrder = sheet.lakes
    .map((l, idx) => {
      const places = placesOf(l.cells);
      const dist = places.reduce((m, [x, y]) => Math.min(m, Math.max(Math.abs(x), Math.abs(y))), Infinity);
      const reg = regionOf(places);
      const score = (l.terminal ? 30 : 0) + (dist <= 8 ? 25 : dist <= 16 ? 10 : 0) + (reg ? 20 : 0) + Math.min(30, l.cells.length * 2);
      return { l, idx, places, reg, score };
    })
    .sort((a, b) => b.score - a.score || b.l.cells.length - a.l.cells.length || a.idx - b.idx);

  for (const item of lakeOrder) {
    if (!item.places.length) continue;
    const sheetKey = `${tag}:${item.idx}`;
    const atKey = `lake:${sheetKey}`;
    if (existing.has(atKey)) continue;
    const already = givenHydro(entries, atKey);
    const picked = already ? undefined : drawHydroName(entries, 'lake', item.reg, hash32(seed, sheet.i * 1009 + item.idx, sheet.j * 1009 + 2, NAME_SALTS.lake), used);
    const name = already ?? picked?.name;
    if (!name) break;
    used.add(name);
    if (!already) taken.push({ name, at: atKey });
    waters.push({
      id: `lake-${tag}-${item.idx}`,
      name,
      kind: 'lake',
      ...(sheet.band ? { band: sheet.band } : {}),
      sheet: sheetKey,
      center: item.places[Math.floor(item.places.length / 2)],
      places: item.places,
      ...(item.l.terminal ? { terminal: true as const } : {}),
      ...(sheet.premises.frozen ? { frozen: true as const } : {}),
    });
  }

  return { waters, taken };
}
