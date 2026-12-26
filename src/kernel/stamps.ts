// Structure stamps: castles with moats and drawbridges, fortresses, wizard towers, temples, pyramids,
// hut villages, stables, barracks, dungeons, dragon lairs, and custom shapes written by the Cartographer.
// Models cannot draw a castle cell by cell (they cannot count); the Cartographer only says "a castle here"
// in its layout program ({type: "stamp", shape: "castle"}) and the kernel draws it with the world's own tile codes.
// Twelve shapes live in the seed module `world.stamps`: ten grids and houses (T779; earlier generations `at20` and `at16` are read from
// the bundled seed, K4), and `dungeon` and `lair`, each a program that follows the land of its place (T780, stampprogram.ts). What the
// kernel draws itself is `harbour` (T443, ADR-0230); the two procedures the dungeon and the lair were stay here only to draw again the
// places drawn with them.

import seedStampsManifest from '../../universe/modules/world.stamps/manifest.json';
import { MEDIUM_OVERHANG, STRUCTURE_VPT, TILE, type SizeTier } from '../mj/classes';
import { isCrossingTerrain } from './crossings';
import { crossingOf, isVoid, terrainPhysics } from './nature';
import { reservedName } from './paths';
import { onTerrace } from './relief';
import type { Rng } from './rng';
import { drawStamp, stampProgramErrors, type StampProgram } from './stampprogram';
import type { TerrainDef } from './types';

/** The stamp that is a procedure of the kernel (`harbour`: its pier is looked for on the shores of its place): never redefined as data. */
export const PROCEDURAL_STAMPS = ['harbour'] as const;
export type ProceduralStampShape = (typeof PROCEDURAL_STAMPS)[number];

/** The ten shapes of the seed module `world.stamps` that are grids or houses (T779). */
export const DATA_STAMP_SHAPES = ['house', 'castle', 'fortress', 'tower', 'temple', 'pyramid', 'huts', 'pen', 'barracks', 'well'] as const;

/**
 * The shapes of the seed a program draws (T780). Up to the plans without the mark (`ChunkPlan.stampPrograms`, `StampCut.programs`) they were two
 * procedures of the kernel, which draw those places again as they were; nothing written since can ask for them.
 */
export const PROGRAM_STAMP_SHAPES = ['dungeon', 'lair'] as const;
export type ProgramStampShape = (typeof PROGRAM_STAMP_SHAPES)[number];
const wasProcedure = (shape: string): shape is ProgramStampShape => shape === 'dungeon' || shape === 'lair';

/** All built-in stamp shapes of the seed, in canonical order (the shapes of `world.stamps` and the kernel's own). */
export const STAMP_SHAPES = ['house', 'castle', 'fortress', 'tower', 'temple', 'pyramid', 'huts', 'pen', 'barracks', 'dungeon', 'lair', 'well', 'harbour'] as const;
export type BuiltinStampShape = (typeof STAMP_SHAPES)[number];
/** Any stamp shape id: built-in or a custom shape defined in a universe's `world.stamps` module. */
export type StampShape = BuiltinStampShape | (string & {});

/** Roles a stamp draws with (ids since T310b, `ruoli-timbri`); resolved from the palette when the program does not say. */
export interface StampCodes {
  wall: string;
  floor: string;
  door: string;
  water: string;
  bridge: string;
  ground: string;
  road: string;
  rock: string;
  fence: string;
  /** The pier of a harbour (T443): a tile walked over the water, planks, a jetty. */
  pier: string;
  /** The reefs off a harbour (T443): rock just under the water, swum over, where a hull runs aground; '' if the world has none. */
  reef: string;
}

export const STAMP_ROLES: Array<keyof StampCodes> = ['wall', 'floor', 'door', 'water', 'bridge', 'ground', 'road', 'rock', 'fence', 'pier', 'reef'];

/** One letter per role in a data stamp's `rows` grid (`.` leaves the ground unchanged). */
export const STAMP_LETTERS: Readonly<Record<keyof StampCodes, string>> = {
  wall: 'W',
  floor: 'F',
  door: 'D',
  water: '~',
  bridge: 'B',
  ground: 'G',
  road: 'R',
  rock: 'K',
  fence: 'X',
  pier: 'P',
  reef: 'E',
};

/** Reverse lookup from a single character in `rows` to its stamp role. */
export const STAMP_LETTER_ROLE: Readonly<Record<string, keyof StampCodes>> = Object.fromEntries(
  Object.entries(STAMP_LETTERS).map(([role, ch]) => [ch, role as keyof StampCodes]),
);

/**
 * The codes of this world that play each role: by layer, by the terrain's id (the seed's, English since the contract 0.2) and by its
 * name, in the Italian of today and in English (the Cartographer names the terrains of a Genesis in the language of the world; the
 * other languages are T239's).
 */
export function defaultCodes(palette: Record<string, TerrainDef>, pathCode = 'p'): StampCodes {
  const codes = Object.entries(palette).filter(([c, t]) => c !== '?' && !isCrossingTerrain(t));
  const by = (pred: (t: TerrainDef) => boolean, fallback: string) => codes.find(([, t]) => pred(t))?.[0] ?? fallback;
  const named = (ids: string[], re: RegExp, fallback: string) => codes.find(([, t]) => (t.id !== undefined && ids.includes(t.id)) || re.test(t.name))?.[0] ?? fallback;
  const wall = by((t) => t.layer === 'wall', 'h');
  // Bridges and piers are outdoor walked floors (T505): never an `indoor` floor, which `findLots` turns into a building lot.
  const bridge = codes.find(([, t]) => crossingOf(t) === 'walk' && !t.indoor && ((t.id !== undefined && ['drawbridge', 'bridge'].includes(t.id)) || /ponte|levatoi|bridge/i.test(t.name)))?.[0] ?? pathCode;
  return {
    wall,
    floor: by((t) => t.layer === 'floor' && !!t.indoor, 'f'),
    door: by((t) => t.layer === 'door', 'd'),
    water: named(['moat'], /fossat|acqua(?! profonda)|moat|water(?! deep)/i, by((t) => t.layer === 'liquid', 'w')),
    bridge,
    ground: by((t) => t.layer === 'ground' && !t.solid && !/sentier|strada|campo|path|road|field/i.test(t.name), 'g'),
    road: pathCode,
    rock: by((t) => t.layer === 'rock', wall),
    fence: named(['fence', 'palisade'], /recint|staccionat|palizzat|steccat|fence|palisade|paddock/i, wall),
    // A pier is walked and outdoor: a terrain the world calls so, if it is walked and not indoor, otherwise the bridge's (T443, T505).
    pier: codes.find(([, t]) => crossingOf(t) === 'walk' && !t.indoor && ((t.id !== undefined && ['pier', 'jetty', 'dock', 'boardwalk'].includes(t.id)) || /molo|pontil|banchin|tavolat|pier|jetty|dock|boardwalk/i.test(t.name)))?.[0] ?? bridge,
    reef: by((t) => crossingOf(t) === 'swim' && terrainPhysics(t).depth === 'reef', ''),
  };
}

/** What the terrain of a role is, where a role has one kind of terrain: a code of an environment written for another world may be anything here. */
const ROLE_TERRAIN: Partial<Record<keyof StampCodes, (t: TerrainDef) => boolean>> = {
  wall: (t) => t.layer === 'wall',
  floor: (t) => t.layer === 'floor' && t.indoor === true,
  door: (t) => t.layer === 'door',
  water: (t) => t.layer === 'liquid',
  ground: (t) => t.layer === 'ground' && !t.solid,
  rock: (t) => t.layer === 'rock',
};

/**
 * The codes of a stamp that mean what they say in a palette (T780): a role whose code is no terrain there, or a terrain that cannot play it (the
 * `l` of the seed's stone floor in a world where it is a hedge), says nothing, and the layout takes the world's own (`defaultCodes`). For the
 * environments of the seed a Genesis keeps.
 */
export function fittingCodes(codes: Partial<StampCodes>, palette: Readonly<Record<string, TerrainDef>>): Partial<StampCodes> {
  return Object.fromEntries(Object.entries(codes).filter(([role, c]) => palette[c] && (ROLE_TERRAIN[role as keyof StampCodes]?.(palette[c]) ?? true)));
}

type Pat = Array<Array<keyof StampCodes | null>>;

const grid = (w: number, h: number, fill: keyof StampCodes | null = null): Pat => Array.from({ length: h }, () => Array<keyof StampCodes | null>(w).fill(fill));

function rect(p: Pat, x0: number, y0: number, x1: number, y1: number, edge: keyof StampCodes, inside?: keyof StampCodes): void {
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const onEdge = x === x0 || x === x1 || y === y0 || y === y1;
      if (onEdge) p[y][x] = edge;
      else if (inside) p[y][x] = inside;
    }
}

function house(p: Pat, x0: number, y0: number, w: number, h: number, doorX?: number): void {
  rect(p, x0, y0, x0 + w - 1, y0 + h - 1, 'wall', 'floor');
  p[y0 + h - 1][doorX ?? x0 + Math.floor(w / 2)] = 'door';
}

/**
 * How the stamps of a place cut their lots (T407, ADR-0211): for the structures at `vpt` voxels a tile. At `STRUCTURE_VPT` (16, the
 * structures that grow by rules since T405, ADR-0209) every building a stamp draws holds the structure of the size `STAMP_SIZES` says, and a
 * stamp never covers what another stamp of the place took (`claimed`, its whole box) nor a building of the program (`built`: the codes of
 * walls, doors and inner floors): one lot, one structure, inside it. At TILE (20) the stamps of before, for the plans of before
 * (`ChunkPlan.vpt` absent): their places keep their tiles, their edits are per tile.
 */
export interface StampCut {
  vpt: number;
  /** Codes a stamp never covers: the buildings the program drew before it. */
  built?: string;
  /** Cells the stamps of this place took, their whole box: written by each stamp, read by the next. */
  claimed?: Set<number>;
  /** Cells of piers laid by `harbour` in this place (T505): never overwritten by rules or stamps, never turned into lots, never given solid obstacles. */
  piers?: Set<number>;
  /** How a body crosses the codes of this world, for the harbour (T443): the layout says it from the palette. */
  ground?: StampGround;
  /** Base relief levels of this place (T475, only in true-relief worlds): a stamp sits on a terrace and never straddles a cliff. */
  levels?: ArrayLike<number>;
  /**
   * The buildings of a plan from the metre (T718, ADR-0377; `ChunkPlan.metric`): the huts and the stable of a pen are 4 × 4, walls included,
   * and hold a Medium structure whole; absent, those of before, of 3 × 3 and 4 × 3, as the places of before were drawn.
   */
  metric?: boolean;
  /**
   * The universe's stamp definitions (`world.stamps`, T779): used for new/metric places and custom shapes written by the Cartographer;
   * earlier generations (`at20`, `at16`) of the seed's ten shapes are always read from the bundled seed (`SEED_STAMPS`, K4).
   */
  stamps?: Readonly<Record<string, StampDef>>;
  /** The plan is of T780 or later (`ChunkPlan.stampPrograms`): the dungeon and the lair are their programs' (`stampProgramOf`); absent, the procedures they were. */
  programs?: boolean;
  /** What the shapes with a program tell the layout (T780, `drawStamp`): the tiles they drew, which no path cuts while there is another way. */
  drawn?: Set<number>;
  /** The tiles of the land their ways in open onto, joined to the place first. */
  fronts?: Set<number>;
  /** The tiles one walks of the shapes dug in the rock (`StampDef.dug`): halls and corridors, never the lot of a building. */
  dug?: Set<number>;
  /** Of those, the ones inside, neither a door nor beside the land: where the things a plan puts inside go. */
  halls?: Set<number>;
}

/** The codes of a world by how a body crosses them (T443): the harbour lays its pier from what is walked over what is swum. */
export interface StampGround {
  /** Codes walked. */
  walked: string;
  /** Codes swum. */
  swum: string;
  /** Codes of deep water, where a ship of any draught floats. */
  deep: string;
  /** Codes of the void (T445), which no stamp draws on. */
  none?: string;
}

/** The ground of a palette as the harbour reads it (T443). */
export function stampGround(palette: Record<string, TerrainDef>): StampGround {
  const codes = Object.entries(palette).filter(([c]) => c.length === 1 && c !== '?');
  const of = (pred: (t: TerrainDef) => boolean) => codes.filter(([, t]) => pred(t)).map(([c]) => c).join('');
  return {
    walked: of((t) => crossingOf(t) === 'walk'),
    swum: of((t) => crossingOf(t) === 'swim'),
    deep: of((t) => crossingOf(t) === 'swim' && terrainPhysics(t).depth === 'deep'),
    none: of(isVoid),
  };
}

/** The ground of the seed's base codes, for a stamp run without a layout. */
const BASE_GROUND: StampGround = { walked: 'gpsnfdmz', swum: 'wo', deep: 'o' };

/**
 * The longer side, walls included, under which a building of a plan of before is a small house's (`lotsOf`: class `building`, at most 4 × 4).
 * In a plan from the metre (T718, ADR-0377) every building is a structure's, and the lots under `LARGE_LOT` hold the Medium.
 */
export const SMALL_LOT = 5;
/** The least side, walls included, of a building that holds a Large structure at 16 voxels a tile (6.25 tiles; ADR-0211: the seed's of 7 × 7). */
export const LARGE_LOT = 7;
/**
 * The least side, walls included, of a building of an environment written from now (T718, ADR-0377): the Medium structure from the metre,
 * 4 × 4 tiles, stands on it whole; from `MEDIUM_LOT` to 6 a building holds the Medium, from `LARGE_LOT` the Large.
 */
export const MEDIUM_LOT = 4;

/**
 * A building of a structure's class (`SMALL_LOT` or more on its longer side) that does not hold a Large at 16 (T651, ADR-0334): neither a
 * small house nor a structure's lot. On it a structure the Cartographer asks smaller stays Medium, 2.5 tiles, half its lot (`claimSizes` cannot
 * raise it), beside the world's common houses drawn Large: the toy houses of neapolis's centre, from an environment of its Genesis with houses
 * of 5 × 5. Only in the places of before (T718): in a plan from the metre a building of 5 or 6 holds the Medium of 4 × 4, 80-67 % of its side.
 */
export const oddLot = (w: number, h: number): boolean => Math.max(w, h) >= SMALL_LOT && Math.min(w, h) < LARGE_LOT;

/**
 * A building narrower than the Medium structure (T718, ADR-0377): under `MEDIUM_LOT` on its shorter side, walls included. No room of 9 tiles²
 * (`HABITABLE`) fits in it, and the Medium of 4 juts out of it (half a tile a side on the lots of 3, `MEDIUM_OVERHANG`): the environments
 * written from now draw none (`validateEnvironment`, `oddBuildings`); those of before keep theirs.
 */
export const narrowLot = (w: number, h: number): boolean => Math.min(w, h) < MEDIUM_LOT;

/**
 * Whether a lot holds the Medium structure from the metre (T718, ADR-0377): at least 3 on its shorter side, walls included, where the 4 tiles
 * of the Medium jut out half a tile a side at most (`MEDIUM_OVERHANG`). A narrower lot (an environment of before drew some: a covered floor of
 * 2 × 2 in a shipyard) holds no building one enters: in a plan from the metre it stays as the plans of before have it, and never wears the Medium.
 */
export const holdsMedium = (w: number, h: number): boolean => Math.min(w, h) >= MEDIUM_LOT - 2 * MEDIUM_OVERHANG;

/**
 * The class of the structure a lot holds, by its longer side (`lotsOf`, `claimSizes`, T718, ADR-0377): in a plan from the metre every lot's is
 * a structure's (the Medium under `LARGE_LOT`), but one that does not hold the Medium (`holdsMedium`: its callers pass `metric` false for it);
 * in a plan of before a lot under `SMALL_LOT` is a small building's, as it was laid.
 */
export const lotClass = (side: number, metric: boolean): 'structure' | 'building' => (metric || side >= SMALL_LOT ? 'structure' : 'building');

/**
 * The size a lot gives what stands on it with no size of its own, a common house or a generic (T718, ADR-0377): the Medium on the lots under
 * `LARGE_LOT` of a plan from the metre; undefined elsewhere (its class's own: the Large of a structure, as before).
 */
export const lotSize = (side: number, metric: boolean): SizeTier | undefined => (metric && side < LARGE_LOT ? 'medium' : undefined);

/**
 * Whether a lot holds a box of `tiles` at the size `t` (`claimSizes`, the composer), by the lot's longer side as the kernel has always measured
 * it: the box's longer side within it, and in a plan from the metre the Medium jutting out `MEDIUM_OVERHANG` a side at most (T718: the one-room
 * house of 4 stands on the lots of 3, into their ring of free ground).
 */
export const lotHolds = (tiles: readonly number[], side: number, t: SizeTier, metric: boolean): boolean =>
  Math.max(tiles[0] ?? 0, tiles[1] ?? 0) <= side + (metric && t === 'medium' ? 2 * MEDIUM_OVERHANG : 0);

/**
 * The size of the structure the lot of each built-in shape holds at `STRUCTURE_VPT` (T407): the tiles of that size (`tilesOf`) fit in the lot,
 * walls included, both ways; a structure the Cartographer asks larger goes down to it (`claimSizes`). `building`: lots under 5 tiles, the
 * class `building` of a small house (2.5 tiles), in a plan of before; in a plan from the metre (T718, `StampCut.metric`) the huts and the
 * stable of a pen are 4 × 4 and hold the Medium structure. The shapes without a lot have none.
 */
export const STAMP_SIZES: Readonly<Record<BuiltinStampShape, SizeTier | 'building' | undefined>> = {
  house: 'large',
  castle: 'large',
  fortress: 'large',
  tower: 'large',
  temple: 'huge',
  pyramid: 'large',
  huts: 'building',
  pen: 'building',
  barracks: 'large',
  dungeon: 'large',
  lair: undefined,
  well: undefined,
  harbour: undefined,
};

// --- Stamp data schema, bundled seed (K4) and validator (T779) ------------------------------------------------------------------------

/** A data pattern for one generation: a fixed grid of role letters (`rows`), or a rectangular house of drawn size (`w` then `h`). */
export type StampPatternSpec =
  | { rows: string[] }
  | { house: { w: [number, number]; h: [number, number] } };

/** A stamp shape entry in `Manifest.stamps` (`world.stamps/manifest.json`, T779): one of `rows`, `house`, `program`. */
export interface StampDef {
  /** Short description of the shape (shown to the Cartographer). */
  description?: string;
  /** Fixed grid of role letters (`STAMP_LETTERS`, `.` leaves ground as is). */
  rows?: string[];
  /** Parametric rectangular house with south-centre door, width and height drawn in order (`w` then `h`). */
  house?: { w: [number, number]; h: [number, number] };
  /** The lines of a MarkovJunior program that draws it on the land of its place, a letter a role (T780, ADR-0445; stampprogram.ts). */
  program?: string[];
  /** With `program`: what one walks of it is dug in the rock: halls and corridors, never the lot of a building. */
  dug?: true;
  /** With `program`: the box in tiles, [width, height], its drawing has where the land is open; on a narrow land it has what fits. */
  least?: [number, number];
  /** Earlier generations (K4): read only from the bundled seed (`SEED_STAMPS`) for plans before T407 (`at20`) and before T718 (`at16`). */
  at20?: StampPatternSpec;
  at16?: StampPatternSpec;
}

/** Ceilings enforced by the validator on `Manifest.stamps` (K2, rule 2). */
export const STAMP_LIMITS = {
  maxShapes: 64,
  minSide: 1,
  maxSide: 16,
  minHouse: MEDIUM_LOT,
  maxHouse: 16,
  maxDesc: 160,
} as const;

export const STAMP_ID_RE = /^[a-z][a-z0-9_-]{1,31}$/;
const STAMP_CTRL_RE = /[\r\n\t<>]/;
const WALKABLE_ROLES: ReadonlySet<keyof StampCodes> = new Set(['ground', 'road', 'bridge', 'door', 'pier', 'floor']);

/** The seed's stamp shapes, the ten grids and houses in their three generations, read once from the bundled manifest (single source of truth, K4). */
export const SEED_STAMPS: Readonly<Record<string, StampDef>> = (seedStampsManifest as unknown as { stamps: Record<string, StampDef> }).stamps;

/** Whether `shape` is the kernel's own procedure (`harbour`). */
export const isProceduralStamp = (shape: string): shape is ProceduralStampShape => shape === 'harbour';

/** Whether `shape` is known: the kernel's own, one of the seed's, or a custom shape in `stamps`. */
export const hasStampShape = (shape: string, stamps?: Readonly<Record<string, StampDef>>): boolean =>
  isProceduralStamp(shape) || Object.hasOwn(SEED_STAMPS, shape) || (!!stamps && Object.hasOwn(stamps, shape));

/** All known stamp shape ids for a universe (built-ins first, then any custom shapes from `stamps`). */
export function knownStampShapes(stamps?: Readonly<Record<string, StampDef>>): string[] {
  const out: string[] = [...STAMP_SHAPES];
  if (stamps) {
    for (const id of Object.keys(stamps)) if (!out.includes(id)) out.push(id);
  }
  return out;
}

/** What a universe says of a shape: its own entry, else the seed's. */
const stampDefOf = (shape: string, stamps?: Readonly<Record<string, StampDef>>): StampDef | undefined =>
  stamps && Object.hasOwn(stamps, shape) ? stamps[shape] : Object.hasOwn(SEED_STAMPS, shape) ? SEED_STAMPS[shape] : undefined;

/** The program a shape is drawn by on this plan, if it is: not the dungeon nor the lair of a plan of before, which keep the drawing they had (K4). */
export function stampProgramOf(shape: string, cut?: Pick<StampCut, 'programs' | 'stamps'>): StampProgram | undefined {
  if (wasProcedure(shape) && !cut?.programs) return undefined;
  const def = stampDefOf(shape, cut?.stamps);
  return def?.program ? (def as StampProgram) : undefined;
}

/** Whether a shape is dug in the rock (`StampDef.dug`): what one walks of it is no lot of a building. */
export const isDugStamp = (shape: string, stamps?: Readonly<Record<string, StampDef>>): boolean => stampDefOf(shape, stamps)?.dug === true;

/** Reads a data stamp pattern into a role grid, consuming the exact RNG draws declared (`0` for `rows`, `2` for `house`: `w` then `h`). */
export function patternFromData(spec: StampPatternSpec | StampDef, rng: Rng): Pat {
  if ('rows' in spec && Array.isArray(spec.rows)) {
    return spec.rows.map((row) => [...row].map((ch) => (ch === '.' ? null : (STAMP_LETTER_ROLE[ch] ?? null))));
  }
  if ('house' in spec && spec.house) {
    const [w0, w1] = spec.house.w;
    const [h0, h1] = spec.house.h;
    const w = w0 + rng.int(w1 - w0 + 1);
    const h = h0 + rng.int(h1 - h0 + 1);
    const p = grid(w, h);
    house(p, 0, 0, w, h);
    return p;
  }
  return grid(1, 1);
}

const isPlainObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const letterHelp = (): string => `${Object.entries(STAMP_LETTERS).map(([r, l]) => `${l}=${r}`).join(', ')}, .=lascia`;

/**
 * Validates one stamp pattern (`rows`, `house` or `program`; a generation of before is never a program). Unless `historical` is true (for `at20`/`at16`), enforces rule 10 and metre-scale lot
 * invariants: every indoor floor cell enclosed by walls/doors, every building lot at least `MEDIUM_LOT × MEDIUM_LOT` with at least one
 * door, and every door and indoor floor reachable on foot from outside the stamp box.
 */
export function stampPatternErrors(raw: unknown, at: string, opts: { historical?: boolean } = {}): string[] {
  if (!isPlainObj(raw)) return [`${at}: deve essere un oggetto con "rows", "house" o "program"`];
  const hasRows = raw.rows !== undefined;
  const hasHouse = raw.house !== undefined;
  const hasProgram = raw.program !== undefined;
  if (Number(hasRows) + Number(hasHouse) + Number(hasProgram) > 1) return [`${at}: usa una sola fra "rows", "house" e "program"`];
  if (!hasRows && !hasHouse && !hasProgram) return [`${at}: richiede "rows" (griglia di lettere), "house" oppure "program"`];
  if (!hasProgram && (raw.dug !== undefined || raw.least !== undefined)) return [`${at}: "dug" e "least" valgono solo con "program"`];
  if (hasProgram) return opts.historical ? [`${at}: una generazione di prima è una griglia o una casa, mai un programma`] : stampProgramErrors(raw, at);

  if (hasHouse) {
    const h = raw.house;
    if (!isPlainObj(h)) return [`${at}.house: deve essere { w: [min, max], h: [min, max] }`];
    const errs: string[] = [];
    const minAllowed = opts.historical ? 3 : STAMP_LIMITS.minHouse;
    for (const axis of ['w', 'h'] as const) {
      const pair = h[axis];
      if (!Array.isArray(pair) || pair.length !== 2 || !Number.isInteger(pair[0]) || !Number.isInteger(pair[1])) {
        errs.push(`${at}.house.${axis}: coppia di interi [min, max]`);
        continue;
      }
      const [lo, hi] = pair as [number, number];
      if (lo < minAllowed || hi > STAMP_LIMITS.maxHouse || lo > hi) {
        errs.push(`${at}.house.${axis}: intervallo non valido (${lo}..${hi}, ammesso ${minAllowed}..${STAMP_LIMITS.maxHouse})`);
      }
    }
    return errs;
  }

  // Fixed grid: `rows`.
  const rows = raw.rows;
  if (!Array.isArray(rows) || rows.length < STAMP_LIMITS.minSide || rows.length > STAMP_LIMITS.maxSide) {
    return [`${at}.rows: lista di ${STAMP_LIMITS.minSide}..${STAMP_LIMITS.maxSide} righe (un luogo è 18×18 con 1 casella di bordo)`];
  }
  const ph = rows.length;
  let pw = 0;
  const pat: Pat = [];
  let nonEmpty = 0;
  for (let y = 0; y < ph; y++) {
    if (typeof rows[y] !== 'string') return [`${at}.rows[${y}]: deve essere una stringa`];
    const chars = [...rows[y]];
    if (y === 0) {
      pw = chars.length;
      if (pw < STAMP_LIMITS.minSide || pw > STAMP_LIMITS.maxSide) {
        return [`${at}.rows: larghezza ${pw} fuori intervallo (${STAMP_LIMITS.minSide}..${STAMP_LIMITS.maxSide})`];
      }
    } else if (chars.length !== pw) {
      return [`${at}.rows: riga ${y + 1} lunga ${chars.length}, attesa ${pw} (tutte le righe devono avere la stessa lunghezza)`];
    }
    const row: Array<keyof StampCodes | null> = [];
    for (let x = 0; x < pw; x++) {
      const ch = chars[x];
      if (ch === '.') {
        row.push(null);
      } else if (Object.hasOwn(STAMP_LETTER_ROLE, ch)) {
        row.push(STAMP_LETTER_ROLE[ch]);
        nonEmpty++;
      } else {
        return [`${at}.rows: lettera sconosciuta «${ch}» alla riga ${y + 1}, colonna ${x + 1} (ammesse: ${letterHelp()})`];
      }
    }
    pat.push(row);
  }
  if (!nonEmpty) return [`${at}.rows: griglia vuota (solo ".")`];
  if (opts.historical) return [];

  const errs: string[] = [];
  const DIRS4: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const DIRS8: Array<[number, number]> = [...DIRS4, [1, 1], [-1, -1], [1, -1], [-1, 1]];

  // 1. Every indoor floor cell must be enclosed by walls/doors/floor (never on the outer edge or adjacent to outdoor cells).
  let unenclosed = false;
  for (let y = 0; y < ph && !unenclosed; y++) {
    for (let x = 0; x < pw && !unenclosed; x++) {
      if (pat[y][x] !== 'floor') continue;
      if (x === 0 || y === 0 || x === pw - 1 || y === ph - 1) {
        errs.push(`${at}: pavimento interno (F) sul bordo in (${x + 1},${y + 1}): deve essere chiuso da muri (W) o porte (D)`);
        unenclosed = true;
        break;
      }
      for (const [dx, dy] of DIRS4) {
        const nb = pat[y + dy][x + dx];
        if (nb !== 'floor' && nb !== 'wall' && nb !== 'door') {
          errs.push(`${at}: pavimento interno (F) non chiuso da muri (W) o porte (D) in (${x + 1},${y + 1})`);
          unenclosed = true;
          break;
        }
      }
    }
  }

  // 2. Every connected component of indoor floor (building lot) must have a door and be at least MEDIUM_LOT × MEDIUM_LOT walls included.
  const seenFloor = new Set<number>();
  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      const start = y * pw + x;
      if (pat[y][x] !== 'floor' || seenFloor.has(start)) continue;
      const q = [start];
      seenFloor.add(start);
      let x0 = x, y0 = y, x1 = x, y1 = y;
      let hasDoor = false;
      while (q.length) {
        const cur = q.pop()!;
        const cx = cur % pw, cy = (cur - cx) / pw;
        for (const [dx, dy] of DIRS8) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= pw || ny >= ph) continue;
          const r = pat[ny][nx];
          const n = ny * pw + nx;
          if (r === 'floor') {
            if (!seenFloor.has(n) && Math.abs(dx) + Math.abs(dy) === 1) {
              seenFloor.add(n);
              q.push(n);
            }
            x0 = Math.min(x0, nx); y0 = Math.min(y0, ny); x1 = Math.max(x1, nx); y1 = Math.max(y1, ny);
          } else if (r === 'wall' || r === 'door') {
            if (r === 'door' && Math.abs(dx) + Math.abs(dy) === 1) hasDoor = true;
            x0 = Math.min(x0, nx); y0 = Math.min(y0, ny); x1 = Math.max(x1, nx); y1 = Math.max(y1, ny);
          }
        }
      }
      if (!hasDoor) errs.push(`${at}: edificio senza porta (D) accanto al pavimento interno (F)`);
      const lw = x1 - x0 + 1, lh = y1 - y0 + 1;
      if (narrowLot(lw, lh)) {
        errs.push(`${at}: edificio di ${lw}×${lh} caselle (almeno ${MEDIUM_LOT}×${MEDIUM_LOT} muri compresi, per una struttura Media)`);
      }
    }
  }

  // 3. Rule 10: every door and every indoor floor cell must be reachable on foot from outside the stamp's bounding box.
  const gw = pw + 2, gh = ph + 2;
  const reached = new Uint8Array(gw * gh);
  const walkableCell = (gx: number, gy: number): boolean => {
    if (gx === 0 || gy === 0 || gx === gw - 1 || gy === gh - 1) return true;
    const role = pat[gy - 1][gx - 1];
    return role === null || WALKABLE_ROLES.has(role);
  };
  const bfs = [0];
  reached[0] = 1;
  for (let head = 0; head < bfs.length; head++) {
    const cur = bfs[head];
    const gx = cur % gw, gy = (cur - gx) / gw;
    for (const [dx, dy] of DIRS4) {
      const nx = gx + dx, ny = gy + dy;
      if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
      const ni = ny * gw + nx;
      if (reached[ni] || !walkableCell(nx, ny)) continue;
      reached[ni] = 1;
      bfs.push(ni);
    }
  }
  let shut = false;
  for (let y = 0; y < ph && !shut; y++) {
    for (let x = 0; x < pw && !shut; x++) {
      const role = pat[y][x];
      if ((role === 'door' || role === 'floor') && !reached[(y + 1) * gw + (x + 1)]) {
        errs.push(`${at}: una porta o un interno non è raggiungibile dall'esterno del timbro (lascia un varco, una strada o un ponte nei muri, recinti e fossati)`);
        shut = true;
      }
    }
  }

  return errs;
}

/** Validates one stamp shape definition (id + pattern + optional description and historical generations). */
export function stampShapeErrors(id: string, raw: unknown, opts: { allowBuiltin?: boolean } = {}): string[] {
  const errs: string[] = [];
  if (typeof id !== 'string' || !STAMP_ID_RE.test(id) || reservedName(id)) {
    return [`timbro «${String(id)}»: id non valido (2-32 caratteri: lettere minuscole, cifre, "-" o "_")`];
  }
  if (isProceduralStamp(id)) {
    return [`timbro «${id}»: è una procedura del kernel e non si definisce nei dati`];
  }
  if (!opts.allowBuiltin && Object.hasOwn(SEED_STAMPS, id)) {
    return [`timbro «${id}»: è già una forma del seme`];
  }
  const at = `timbro «${id}»`;
  if (!isPlainObj(raw)) return [`${at}: deve essere un oggetto`];
  if (raw.description !== undefined) {
    if (typeof raw.description !== 'string' || !raw.description.trim() || raw.description.length > STAMP_LIMITS.maxDesc || STAMP_CTRL_RE.test(raw.description)) {
      errs.push(`${at}.description: testo breve tra 1 e ${STAMP_LIMITS.maxDesc} caratteri`);
    }
  }
  errs.push(...stampPatternErrors(raw, at));
  if (raw.at20 !== undefined) errs.push(...stampPatternErrors(raw.at20, `${at}.at20`, { historical: true }));
  if (raw.at16 !== undefined) errs.push(...stampPatternErrors(raw.at16, `${at}.at16`, { historical: true }));
  return errs;
}

/** Validates `Manifest.stamps` (K2, rule 2): map of shape id → `StampDef` within `STAMP_LIMITS`. */
export function stampsErrors(raw: unknown): string[] {
  if (!isPlainObj(raw)) return ['stamps: deve essere un oggetto (id → forma di timbro)'];
  const entries = Object.entries(raw);
  if (entries.length > STAMP_LIMITS.maxShapes) return [`stamps: al più ${STAMP_LIMITS.maxShapes} forme (sono ${entries.length})`];
  const errs: string[] = [];
  for (const [id, def] of entries) {
    errs.push(...stampShapeErrors(id, def, { allowBuiltin: true }));
    if (errs.length >= 12) break;
  }
  return errs.slice(0, 12);
}

// --- The procedures of before T780 (`dungeon`, `lair`): only for the plans drawn with them (K4), never touched ---------------------------

function dungeonPattern(rng: Rng, vpt: number): Pat {
  const at20 = vpt === TILE;
  const p = grid(14, 14, 'rock');
  const rooms: Array<[number, number, number, number]> = [];
  for (let k = 0; k < 4; k++) {
    const w = 3 + rng.int(2);
    const h = 3 + rng.int(2);
    const x = at20 ? 1 + rng.int(14 - w - 2) : k % 2 === 0 ? 1 + rng.int(3) : 13 - w - rng.int(3);
    const y = at20 ? 1 + rng.int(14 - h - 3) : k < 2 ? 1 + rng.int(3) : 12 - h - rng.int(3);
    rooms.push([x, y, w, h]);
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) p[yy][xx] = 'floor';
  }
  const centre = (r: [number, number, number, number]) => [r[0] + (r[2] >> 1), r[1] + (r[3] >> 1)];
  const dig = (a: number[], b: number[]) => {
    for (let x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++) p[a[1]][x] = 'floor';
    for (let y = Math.min(a[1], b[1]); y <= Math.max(a[1], b[1]); y++) p[y][b[0]] = 'floor';
  };
  for (let k = 1; k < rooms.length; k++) dig(centre(rooms[k - 1]), centre(rooms[k]));
  const last = centre(rooms[rooms.length - 1]);
  dig(last, [last[0], 12]);
  p[13][last[0]] = 'door';
  return p;
}

function lairPattern(rng: Rng): Pat {
  // A cave in the rock: an irregular hollow and a mouth.
  const p = grid(12, 10, 'rock');
  for (let y = 1; y < 9; y++)
    for (let x = 1; x < 11; x++) {
      const d = Math.hypot((x - 5.5) / 4.5, (y - 4.5) / 3.6);
      if (d < 0.75 + rng.next() * 0.25) p[y][x] = 'ground';
    }
  for (let y = 5; y < 10; y++) p[y][5] = 'ground';
  p[9][6] = 'ground';
  return p;
}

/**
 * The pattern of a shape (role per cell; null = leave the ground as it is), where it has one: a shape a program draws has none (`drawStamp`).
 * - `harbour` is a procedure of the kernel, and so are `dungeon` and `lair` in a plan without the mark of the programs (T780, `programs`);
 * - earlier generations (`vpt === TILE`, or `!metric`) of the seed's ten shapes are read from the bundled seed (`SEED_STAMPS`, K4);
 * - current (`metric`) places and custom shapes written by the Cartographer read from `stamps` (`world.stamps`), falling back to `SEED_STAMPS`.
 */
export function shapePattern(
  shape: StampShape,
  rng: Rng,
  vpt: number = STRUCTURE_VPT,
  metric = false,
  stamps?: Readonly<Record<string, StampDef>>,
  programs = false,
): Pat {
  if (shape === 'harbour') return grid(1, 1);
  if (shape === 'dungeon' && !programs) return dungeonPattern(rng, vpt);
  if (shape === 'lair' && !programs) return lairPattern(rng);
  const seed = Object.hasOwn(SEED_STAMPS, shape) ? SEED_STAMPS[shape] : undefined;
  const own = stamps && Object.hasOwn(stamps, shape) ? stamps[shape] : undefined;
  let spec: StampPatternSpec | StampDef | undefined;
  if (vpt === TILE) spec = seed?.at20 ?? own;
  else if (!metric) spec = seed?.at16 ?? own;
  else spec = own ?? seed;
  return spec ? patternFromData(spec, rng) : grid(1, 1);
}

/**
 * Stamps a shape on a grid (in place): tries random spots where it fits inside, away from fixed
 * cells, over cells it may cover (`on`, default: anything not solid-liquid), and keeps the first fit.
 * At `STRUCTURE_VPT` (T407) its whole box stays off what the stamps before it took and off the buildings of the program (`StampCut`), its
 * walls and fences off the border and the fixed cells (the gates are reached around it), and every way in on its edge opens onto a tile
 * one can reach. A shape with a program (T780) has no box: it is drawn on the land the place gives it (`drawStamp`).
 */
export function stamp(cells: string[], w: number, h: number, fixed: Set<number> | undefined, shape: StampShape, codes: StampCodes, rng: Rng, on?: string, cut?: StampCut): boolean {
  if (shape === 'harbour') return !!harbour(cells, w, h, fixed, codes, rng, cut);
  const program = stampProgramOf(shape, cut);
  if (program) return drawStamp(cells, w, h, fixed, program, codes, rng, on, cut);
  const vpt = cut?.vpt ?? STRUCTURE_VPT;
  const pat = shapePattern(shape, rng, vpt, cut?.metric === true, cut?.stamps, cut?.programs === true);
  const apart = vpt !== TILE;
  const ph = pat.length;
  const pw = pat[0].length;
  if (pw > w - 2 || ph > h - 2) return false;
  for (let tries = 0; tries < 60; tries++) {
    const x0 = 1 + rng.int(w - pw - 1);
    const y0 = 1 + rng.int(h - ph - 1);
    let ok = true;
    for (let y = 0; y < ph && ok; y++)
      for (let x = 0; x < pw && ok; x++) {
        const i = (y0 + y) * w + x0 + x;
        const role = pat[y][x];
        if (cut?.piers?.has(i) || (apart && cut?.claimed?.has(i))) ok = false;
        else if (role && (fixed?.has(i) || (on && !on.includes(cells[i])) || (apart && cut?.built?.includes(cells[i])))) ok = false;
        // A wall or a fence of a stamp at 16 never touches the border (T407): a gate there would be shut in, walls are never dug.
        else if (apart && (role === 'wall' || role === 'fence') && [i - 1, i + 1, i - w, i + w].some((n) => fixed?.has(n))) ok = false;
        // Nor beside a building of the program: the tile around it, where its door opens, stays as it is.
        else if (apart && role && [i - 1, i + 1, i - w, i + w].some((n) => cut?.built?.includes(cells[n]))) ok = false;
      }
    if (!ok) continue;
    // In a true-relief world (T475), a stamp sits cleanly on a terrace and never straddles a cliff.
    if (cut?.levels && !onTerrace(cut.levels, w, x0, y0, pw, ph, (x, y) => pat[y][x] !== null)) continue;
    // At 16 (T407) every way in on the edge of the stamp (a door, a bridge, a road) opens onto a tile one can reach: not the border of the
    // place nor a cell of the lot of a block (fixed), not another building nor what another stamp took; it is taken, so the next keeps off.
    const fronts: number[] = [];
    if (apart) {
      for (let y = 0; y < ph && ok; y++)
        for (let x = 0; x < pw && ok; x++) {
          const role = pat[y][x];
          if (role !== 'door' && role !== 'bridge' && role !== 'road') continue;
          for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
            const px = x + dx, py = y + dy;
            if (px >= 0 && py >= 0 && px < pw && py < ph) continue;
            const nx = x0 + px, ny = y0 + py, n = ny * w + nx;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h || fixed?.has(n) || cut?.claimed?.has(n) || cut?.built?.includes(cells[n])) ok = false;
            else fronts.push(n);
          }
        }
      if (!ok) continue;
    }
    for (const n of fronts) cut?.claimed?.add(n);
    for (let y = 0; y < ph; y++)
      for (let x = 0; x < pw; x++) {
        const role = pat[y][x];
        const i = (y0 + y) * w + x0 + x;
        if (role) cells[i] = codes[role];
        if (apart) cut?.claimed?.add(i);
      }
    return true;
  }
  return false;
}

// --- The harbour (T443, ADR-0230) ----------------------------------------------------------------------------------------------------

/** How far a pier goes into the deep water: its last tiles stand in it, and a ship of any draught moors alongside its head. */
export const PIER_INTO_DEEP = 2;
/** The longest pier the kernel lays, in tiles of water: a shore whose deep water is further has a pier over the shallows only. */
export const MAX_PIER = 8;
/** Where the water is shallow all the way (a lake, a lagoon), a short pier of at most this many tiles: it never crosses the water. */
export const SHALLOW_PIER = 3;
/** How far from a pier's line the reefs lie, in tiles across it, and from its head: off the harbour, beside its way in. */
const REEF_FROM = 3;
const REEF_TO = 5;

/** A pier laid by the kernel: its tiles from the shore out (the first is the first tile of water), the way it goes, the reefs off it. */
export interface Pier {
  cells: number[];
  dx: number;
  dy: number;
  reefs: number[];
}

/**
 * Whether a pier's head touches the water (T443): a tile of `water` beside it or beyond it that is not the pier (the deep codes: where a
 * ship of any draught moors alongside). The guarantee of a harbour: a pier that does not reach the water is no pier.
 */
export function pierTouches(cells: readonly string[], w: number, h: number, pier: readonly number[], water: string): boolean {
  const head = pier[pier.length - 1];
  if (head === undefined) return false;
  const x = head % w, y = (head - x) / w;
  const own = new Set(pier);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
    const n = ny * w + nx;
    if (!own.has(n) && water.includes(cells[n])) return true;
  }
  return false;
}

/**
 * The harbour (T443, ADR-0230): from a shore walked two tiles deep, a pier of `pier` tiles straight out over the water one swims, until
 * `PIER_INTO_DEEP` of its tiles stand in the deep water (at most `MAX_PIER`; where the water is shallow all the way, a short one of `SHALLOW_PIER`). The shores that reach the deep
 * water come first, the shortest pier among them. Its head touches the deep water where it reached it, the water anyway: if not, the kernel
 * lengthens it by one tile, and a shore where even so it does not is not taken. Off its head, beside its way in, where the world has a reef
 * terrain, two or three tiles of reef. Never on the border of the place, nor on what another stamp took; its tiles, its root and the tile
 * behind are taken. Returns the pier laid, or undefined where the place has no shore for it (inland: the stamp draws nothing).
 */
export function harbour(cells: string[], w: number, h: number, fixed: Set<number> | undefined, codes: StampCodes, rng: Rng, cut?: StampCut): Pier | undefined {
  const ground = cut?.ground ?? BASE_GROUND;
  const swum = (i: number) => ground.swum.includes(cells[i]);
  const deep = (i: number) => ground.deep.includes(cells[i]);
  const walked = (i: number) => ground.walked.includes(cells[i]) && !cut?.built?.includes(cells[i]);
  const free = (x: number, y: number) => x >= 1 && y >= 1 && x < w - 1 && y < h - 1 && !fixed?.has(y * w + x) && !cut?.claimed?.has(y * w + x);
  const DIRS: Array<[number, number]> = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  type Root = { x: number; y: number; dx: number; dy: number };
  // Every root: a tile walked with another walked behind it, the water ahead (and on a walkable shore when true relief is active, T475).
  const roots: Root[] = [];
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      if (!free(x, y) || !walked(y * w + x)) continue;
      for (const [dx, dy] of DIRS) {
        if (!free(x + dx, y + dy) || !swum((y + dy) * w + x + dx) || !free(x - dx, y - dy) || !walked((y - dy) * w + x - dx)) continue;
        if (cut?.levels) {
          const wLv = cut.levels[(y + dy) * w + x + dx];
          const rLv = cut.levels[y * w + x];
          const bLv = cut.levels[(y - dy) * w + x - dx];
          if (Math.abs(rLv - wLv) > 2 || Math.abs(bLv - rLv) > 2) continue;
        }
        roots.push({ x, y, dx, dy });
      }
    }
  const lay = (r: Root): number[] | undefined => {
    const out: number[] = [];
    let into = 0;
    for (let k = 1; k <= MAX_PIER && into < PIER_INTO_DEEP; k++) {
      const x = r.x + r.dx * k, y = r.y + r.dy * k;
      if (!free(x, y) || !swum(y * w + x)) break;
      out.push(y * w + x);
      if (into || deep(y * w + x)) into++;
    }
    if (!into && out.length > SHALLOW_PIER) out.length = SHALLOW_PIER;
    const water = into ? ground.deep : ground.swum;
    if (out.length && !pierTouches(cells, w, h, out, water)) {
      // The kernel's check: lengthened by one tile; a shore where it still does not touch the water is not taken.
      const head = out[out.length - 1];
      const nx = (head % w) + r.dx, ny = Math.floor(head / w) + r.dy;
      if (!free(nx, ny) || !swum(ny * w + nx)) return undefined;
      out.push(ny * w + nx);
      if (!pierTouches(cells, w, h, out, water)) return undefined;
    }
    // A pier of one tile is a step into the water, not a pier.
    return out.length >= 2 ? out : undefined;
  };
  const laid = roots
    .map((r) => ({ r, k: rng.next(), cells: lay(r) }))
    .filter((t): t is { r: Root; k: number; cells: number[] } => !!t.cells)
    .map((t) => ({ ...t, reaches: t.cells.some(deep) ? 0 : 1 }))
    .sort((a, b) => a.reaches - b.reaches || a.cells.length - b.cells.length || a.k - b.k);
  const best = laid[0];
  if (!best) return undefined;
  const { r, cells: pier } = best;
  for (const i of pier) {
    cells[i] = codes.pier;
    cut?.claimed?.add(i);
    cut?.piers?.add(i);
  }
  // The root and the tile behind it stay to walk to the pier: no other stamp covers them.
  cut?.claimed?.add(r.y * w + r.x);
  cut?.claimed?.add((r.y - r.dy) * w + r.x - r.dx);
  const reefs: number[] = [];
  if (codes.reef) {
    const head = pier[pier.length - 1];
    const hx = head % w, hy = (head - hx) / w;
    const nearPier = (x: number, y: number) => pier.some((p) => Math.max(Math.abs((p % w) - x), Math.abs(Math.floor(p / w) - y)) < 2);
    // Beside the way in: across the pier's line, never on it, on the sea's side of the shore.
    const spots: number[] = [];
    for (let y = hy - REEF_TO; y <= hy + REEF_TO; y++)
      for (let x = hx - REEF_TO; x <= hx + REEF_TO; x++) {
        const across = Math.abs(r.dx ? y - hy : x - hx);
        // On the sea's side: past the pier's root, the way it goes out (never in a lagoon behind the shore).
        const out = (x - r.x) * r.dx + (y - r.y) * r.dy;
        if (across < REEF_FROM || out < 1 || !free(x, y) || !swum(y * w + x) || nearPier(x, y)) continue;
        spots.push(y * w + x);
      }
    if (spots.length) {
      const first = spots[rng.int(spots.length)];
      reefs.push(first);
      const fx = first % w, fy = (first - fx) / w;
      for (const [dx, dy] of DIRS) {
        const n = (fy + dy) * w + fx + dx;
        if (reefs.length < 3 && spots.includes(n) && rng.next() < 0.7) reefs.push(n);
      }
      for (const i of reefs) {
        cells[i] = codes.reef;
        cut?.claimed?.add(i);
      }
    }
  }
  return { cells: pier, dx: r.dx, dy: r.dy, reefs };
}
