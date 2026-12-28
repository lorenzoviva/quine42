// The complex of the modular structures in the game (T592, M2 of the chain of docs/design/strutture-modulari.md § 11; ADR-0297). A complex
// is many buildings woven at once on the lot of one place or on the lot of a block of 2 × 2 places (ADR-0206, ADR-0208), from a module of
// the universe (ADR-0295: the structural set, `bricks`; here beside it the massings and the typologies, the author's D9 to T568), in the
// order of the fifth trial (lab/strutture-modulari/coerenti/, T568), all of it in the kernel:
//
//   1. the **massing**, a MarkovJunior program of the module (`massings`), run by the engine on the grid of bays the kernel prepares (the
//      ring of the lot, the cross of streets of a block): what every bay is (`MASSING_ROLES`), and on top the **layer of the buildings**,
//      every column of a building holding its symbol, drawn once by the program itself (the choice): its typology (`typologies`), before
//      the wave;
//   2. the **masks** of every bay (`cellMasks`, brickfabric.ts): the party walls, the shops' doors, the door at the head of an outdoor
//      stair, the fences of the gardens;
//   3. the **wave** on the set with its masks, the solver of the engine's `wfc` (`WfcSolver`) within the world's ceilings; a seed whose
//      wave does not close passes to the next;
//   4. the **stitching** (T543's, with the masks: never between two buildings): where a bay rule 10 wants is not reached and a reached
//      one stands beside it, the two are dressed again with a passage between;
//   5. the **voxels**, every bay in its building's palette (its typology's), the outdoor stair in the one of the house it climbs to;
//   6. the **two passes** of the kernel (complexpasses.ts): the facades and the roofs, a terrace only where a stair leads (D7 A);
//   7. the **height of the storeys** of the universe (D3 A, `bricks.storey`): the voxels stretched from the 32 a storey of the bricks;
//   8. the **proof of the seed** with the kernel's walk (D8 A, `walkIn` on the final voxels, from outside): every bay the graph of the faces
//      reaches the walk reaches, and every room of a ground storey is reached; a seed that leaves one out passes to the next;
//   9. the **record** (`fabricRecord`): bay by bay the brick, its tags and props, the building and the room, and the rooms with their
//      function (`BuildingUse` from the typology), what the Scenografo reads (the author's 29/11: the rooms' functions reach whoever
//      furnishes).
//
// Everything is a function of (module, massing, seed): no draw from the clock, the same voxels on every machine. What the voxels are for a
// body (collision, floors, the walk) is the kernel's as for every form; the complex is a form (forms.ts, `FormRequest.complex`) with its own
// key, made by `runForm` here and in the browser's worker.

import { compileMjx } from '../mj/model';
import { runOn, type Grid3, type PaletteEntry, type Vec3 } from '../mj/engine';
import { FORM_LIMITS, FORM_PIECES } from '../mj/run';
import type { Semantics } from '../mj/random';
import { numberedSymbol, symbolName } from '../mj/symbols';
import { CONTRADICTORY_START, DX, DY, DZ, waveBytes, WfcSolver } from '../mj/wfc';
import { WAVE_WHY, waveWhy, waveWhyText } from './wavewhy';
import { hash32, hashStr, Rng } from './rng';
import { THEME_SETTINGS } from './themes';
import type { FileMap } from './types';
import { BAY, BODY_H, BRICK_VPT, brickSet, MASSING_ROLES, WALL_LETTERS, STOREY, UNDER_TAGS, brickSetErrors, goes, reachedBays, rolesOf, sidesMeet, stacks, stretchVoxels, structuralSet, transform, underSetErrors, walkable, type Brick, type BrickSet, type BrickSetSpec, type Fabric, type Pattern } from './bricks';
import { dressProps, PROP_TALL, type DressedProp, type PropLook, type PropsRun, type PropVoice } from './complexprops';
import { BUILDING_USES, ROOM_USES, builtRole, cellMasks, fabricRecord, type BuildingUse, type FabricRecord, type Masks, type RoomUse } from './brickfabric';
import { dressFacades, roofComplex, roofPlans, type FacadeRun, type RoofKind, type RoofRun } from './complexpasses';
import { layMerlons, layRelief } from './battlements';
import { facadeCoherence, type Coherence } from './coherence';
import { groundOfForm, PERSON_R, walkIn, type Ground } from './forms';
import { MAX_PLANETS } from './nature';
import { readRole, ROLES, type Role } from './distributions';
import { PIECE_MARK, pieceCode, type UnderPiece } from './undernet';
import { drain, type Steps } from './steps';
import { mendWays, planErrors, planLibrary, planOf, planZones, type ZoneKind, type ComplexPlan, type DoorType, type PlanLibrary, type PlanUse, type StoreyPlanSpec, type TypologyPlan, type UnitKind, type UnitTypeSpec } from './complexplan';
import { homeUnits } from './homes';
import { dressPlan, planKit } from './planfabric';
import { balconyClear, balconyRoom, balconyDoors, balconyFloor, balconyPlaces, layBalconies, type BalconyPlace } from './balconies';
import { dressOpenings, type OpeningPiece, type OpeningRecord, type OpeningsRun } from './openings';
import type { LeafSides } from './doors';
import { UNDER_BASE, UNDER_LAYERS, underCodes, askWithin, exitOpen, fedFloors, joinUnder, ownExits, underNetsOf, preparedUnder, programLetters, readUnder, stackUnder, underCut, underInfo, underMasks, undoJoints, type UnderAsk, type UnderInfo, type UnderMassing } from './complexunder';

// ---------------------------------------------------------------- the format: massings and typologies beside the set (D9)

/** Where a complex stands: the lot of one place, the lot of a block of 2 × 2 places. */
export const COMPLEX_GROUNDS = ['lot', 'block'] as const;
export type ComplexGround = (typeof COMPLEX_GROUNDS)[number];

/**
 * Bays a side of a ground's grid, its ring included (T543): the lot of one place, 7 × 7 bays, 224 voxels, 14 tiles at 16 a tile (a place of
 * 18 with a ring of two); the lot of a block of 2 × 2 places, 15 × 15 bays with a cross of streets through it, 480 voxels, 30 tiles.
 */
export const GROUND_BAYS: Readonly<Record<ComplexGround, number>> = { lot: 7, block: 15 };
/** The tiles a side of a ground's grid takes at `BRICK_VPT`. */
export const groundTiles = (g: ComplexGround): number => (GROUND_BAYS[g] * BAY) / BRICK_VPT;

/** The heights of a storey a universe may choose (D3 A to T568), in voxels at 16 a tile: never under the bricks' 32 (a body needs it). */
export const STOREY_RANGE = { min: STOREY, max: 48 } as const;

/** The first number of the buildings' symbols in a massing: `#100 + 4k + h` is a building of the typology k (h a class the program keeps). */
export const FIRST_BUILDING_SYMBOL = 100;

/** The letters of a storey one lives in: rooms, porticoes and pilotis, the stair core's segments under the roof (massing.ts re-says them). */
export const STOREY_LETTERS: ReadonlySet<string> = new Set([...'HBPqQkKjJiIpo']);

/**
 * The bounds of what a module says of its complexes (rule 7). Never more than 25 typologies: a program that draws its buildings itself is known by
 * its symbols `#1nn` (`drawsItself`, massing.ts). Sixteen until T846: the seed's, the castle's and those of two great works more go over it.
 */
export const COMPLEX_LIMITS = { massings: 16, typologies: 24, layers: 12, program: 60_000, name: 40, concept: 80, quarters: 24 } as const;

/** A massing of the module: a program on the grid of bays of a ground (T568's, `lab/strutture-modulari/coerenti/masse.ts`). */
export interface MassingSpec {
  /** A simple name, unique in the module. */
  name: string;
  /** What the world calls a complex of it (in the world's language): the concept of its structure. */
  concept: string;
  ground: ComplexGround;
  /** Its MarkovJunior program, a path in the module's folder (`massings/<name>.xml`). */
  program: string;
  /** Layers of bays (the storeys and the roofs over them); the grid has one more on top, the layer of the buildings. */
  layers: number;
  /** How often the local models ask it among the module's of its ground (default 1). */
  weight?: number;
  /** The flow of before (T543's massing, measured under it): absent, the contract's semantics. */
  flow?: 'ours';
  /**
   * What it promises of its buildings (T594, M4): the kernel measures it on the seeds of proof and a massing that breaks them does not come in
   * (`proveMassing`, massing.ts); beside the module's `premises`, the author's for the universe, which every massing of the module keeps.
   */
  premises?: MassingPremises;
  /**
   * The body of the void it is woven on (T597, M7; D11 A to T568): `station`, a station of the void (ADR-0233: the corridors of its hulls, its
   * domes, the decks of its piers); such a massing stands only on a station, and on a station only such a massing. Absent, a town of the land.
   */
  body?: MassingBody;
  /**
   * A building on a lot of its own (T615, D1 of T596: neapolis's tower): the module's bound on the number of buildings does not hold for it,
   * only its own. The seed's modules say it, and the great works the Council writes (T846); a massing of houses it writes never does (agents/architect.ts).
   */
  landmark?: true;
  /**
   * The program of its underground (T612, U2 of docs/design/sottosuolo-a-blocchi.md; the author's D5 A to T598): a MarkovJunior program in the
   * module's folder (`massings/<name>.xml`), on the grid the kernel prepares under the complex (src/kernel/complexunder.ts), woven with the
   * module's set of the underground (`under`). Absent, nothing under the ground.
   */
  under?: string;
  /**
   * The typology every building of it wears (T742, the precincts: neapolis's shopping centre), an id of the module's `typologies`, whatever
   * index the choice of its program holds (`#100 + 4k + h`: k moves where a universe's list of typologies is not the seed's); no quarter
   * draws another. Only the seed's modules say it, as `landmark`.
   */
  typology?: string;
  /**
   * The typologies its symbols name (T837), ids of the module's `typologies`: the k of `#100 + 4k + h` counts in this list, not in the
   * module's, so a massing of more typologies (walls, their towers, the halls inside) is the same in a universe whose list is another; no
   * quarter nor storeys draw others. Beside it never `typology`.
   */
  typologies?: string[];
  /**
   * The wings of its buildings (T837): typology → the typology of the building it is a part of, both of `typologies`. The columns of the two
   * side by side are one building (one plan, no party wall between them), each wearing its own typology: the towers of a wall, its gate.
   */
  wings?: Record<string, string>;
  /**
   * How much stands outdoors (T837), where it is not as much as among houses (complexprops.ts): the share of the places left empty (`bare`, 0-1), at
   * most how many of the same thing (`most`). A court of arms is not a yard of eleven wells, the land under a wall no kitchen garden.
   */
  props?: { bare?: number; most?: number };
}

/** The bodies of the void a massing may be for (T597): the station. */
export const MASSING_BODIES = ['station'] as const;
export type MassingBody = (typeof MASSING_BODIES)[number];

/** A bound of a premise: absent, no bound on that side. */
export interface PremiseBound {
  min?: number;
  max?: number;
}

/**
 * The premises of a massing (T594, M4; the author's of 28/11: how tall, apart or side by side, how much green, how large), measured on the
 * massing's letters (massing.ts, `measureMassing`): `storeys` and `footprint` hold for every building of every seed (storeys of rooms, bays
 * of ground), `buildings` for every seed; `touching` (the share of the buildings with a column beside another's) and `green` (the share of
 * the open ground inside the ring that is a garden) on average over the seeds.
 */
export interface MassingPremises {
  storeys?: PremiseBound;
  footprint?: PremiseBound;
  buildings?: PremiseBound;
  touching?: PremiseBound;
  green?: PremiseBound;
  /**
   * The share of the buildings by their storeys (T689, ADR-0365; the author's of 6/12: aurora mostly of one or two storeys, rarely of three):
   * storeys («1»-«12») → weight, read by the kernel, never only a ceiling. Every building of a complex draws its storeys from it, from the
   * seed and its first column, and the kernel lowers the taller ones (`storeysByShares` in `runMassing`); the structures the Sculptor
   * writes take theirs from it (`structureStoreys`, massing.ts). Absent, the buildings keep the storeys their massing gives.
   */
  storeyShares?: StoreyShares;
  /**
   * The share of the buildings whose top storey is set back (T728, C6 of docs/design/catena-delle-scale.md § 4.8; D7 B of T680): the
   * attic, the last storey smaller than the one under it, with the home's terrace before it on the side of the street. A share 0-1, read
   * by the kernel after the storeys (`setBackAttics` in `runMassing`): it never changes how many storeys a building has. Absent, none.
   */
  attic?: number;
}

/** The weights of the buildings by their storeys (T689): the storeys as a whole number «1»-«12», the weight 0-1. */
export type StoreyShares = Record<string, number>;
export const PREMISE_KEYS = ['storeys', 'footprint', 'buildings', 'touching', 'green'] as const;
/** The range of every premise: the shares 0-1, the storeys up to the layers, the bays up to a block's, the buildings to a hundred. */
export const PREMISE_RANGE: Readonly<Record<(typeof PREMISE_KEYS)[number], { lo: number; hi: number; whole: boolean }>> = {
  storeys: { lo: 0, hi: 12, whole: true },
  footprint: { lo: 1, hi: 225, whole: true },
  buildings: { lo: 1, hi: 100, whole: true },
  touching: { lo: 0, hi: 1, whole: false },
  green: { lo: 0, hi: 1, whole: false },
};

/** The networks under the ground an underground may dig (T614): the cellars under the cores, the sewers, the metro (or what a setting makes of it). */
export const UNDER_KINDS = ['cellar', 'sewer', 'metro'] as const;
export type UnderKind = (typeof UNDER_KINDS)[number];

/**
 * The author's premises for the undergrounds of a universe (T614, U4 of docs/design/sottosuolo-a-blocchi.md; D4 A and D5 A to T598), beside
 * the massings' (`underPremises` of the module of the set): the networks its programs of the underground may dig (`nets`: never another one),
 * and `cellars`, the share of the stair cores of the ground storey that go down to a cellar, on average over the seeds of proof
 * (`proveUnder`, massing.ts). What every program of the underground of the module keeps, the seed's and the Architect's.
 */
export interface UnderPremises {
  nets: UnderKind[];
  cellars?: PremiseBound;
}

/** What is wrong with the premises of the undergrounds (rule 2): the networks known and once each, the share of the cellars 0-1. */
export function underPremisesErrors(raw: unknown, at = 'underPremises'): string[] {
  if (!isObj(raw)) return [`${at}: un oggetto { nets, cellars? }`];
  const out: string[] = [];
  for (const k of Object.keys(raw)) if (k !== 'nets' && k !== 'cellars') out.push(`${at}: ${k} non è una premessa del sottosuolo (nets, cellars)`);
  const nets = raw.nets;
  if (!Array.isArray(nets) || nets.some((n) => !(UNDER_KINDS as readonly unknown[]).includes(n)) || new Set(nets).size !== nets.length) out.push(`${at}.nets: le reti che il sottosuolo scava, una volta ciascuna fra ${UNDER_KINDS.join(', ')}`);
  const c = raw.cellars;
  if (c !== undefined) {
    if (!isObj(c) || Object.keys(c).some((x) => x !== 'min' && x !== 'max') || (c.min === undefined && c.max === undefined)) out.push(`${at}.cellars: { min, max }, almeno uno`);
    else {
      for (const side of ['min', 'max'] as const) if (c[side] !== undefined && (typeof c[side] !== 'number' || !Number.isFinite(c[side]) || (c[side] as number) < 0 || (c[side] as number) > 1)) out.push(`${at}.cellars.${side}: un numero da 0 a 1`);
      if (typeof c.min === 'number' && typeof c.max === 'number' && c.min > c.max) out.push(`${at}.cellars: min oltre max`);
      if (Array.isArray(nets) && !nets.includes('cellar') && typeof c.min === 'number' && c.min > 0) out.push(`${at}.cellars: delle cantine senza la rete delle cantine (nets)`);
    }
  }
  return out;
}

/** What is wrong with the shares of the storeys (T689): whole storeys 1-12, weights 0-1, one at least above 0. */
export function storeySharesErrors(raw: unknown, at = 'premises.storeyShares'): string[] {
  if (!isObj(raw)) return [`${at}: un oggetto { "1": peso, "2": peso, … }`];
  const out: string[] = [];
  const hi = PREMISE_RANGE.storeys.hi;
  for (const [k, v] of Object.entries(raw)) {
    if (!/^\d+$/.test(k) || Number(k) < 1 || Number(k) > hi) out.push(`${at}: ${k} non è un numero di piani da 1 a ${hi}`);
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1) out.push(`${at}.${k}: un peso da 0 a 1`);
  }
  if (!out.length && !Object.values(raw).some((v) => (v as number) > 0)) out.push(`${at}: almeno un numero di piani con un peso`);
  return out;
}

/**
 * The shares of the storeys a massing of a module keeps (T689, ADR-0365), as weights that sum to 1 by storeys: its own, else the module's
 * (the author's for the universe); a landmark (neapolis's tower) only its own, a station of the void none (its hall and its modules are the
 * station's). Undefined where none is said, or what is said does not hold.
 */
export function storeySharesFor(mod: Pick<ComplexModule, 'premises'>, m: Pick<MassingSpec, 'premises' | 'landmark' | 'body'>): Record<number, number> | undefined {
  if (m.body) return undefined;
  const raw = m.premises?.storeyShares ?? (m.landmark === true ? undefined : mod.premises?.storeyShares);
  return normalShares(raw);
}

/**
 * The share of the attics a massing of a module keeps (T728): its own, else the module's; a landmark only its own, a station none (as
 * `storeySharesFor`). Undefined where none is said or it is 0.
 */
export function atticFor(mod: Pick<ComplexModule, 'premises'>, m: Pick<MassingSpec, 'premises' | 'landmark' | 'body'>): number | undefined {
  if (m.body) return undefined;
  const raw = m.premises?.attic ?? (m.landmark === true ? undefined : mod.premises?.attic);
  return typeof raw === 'number' && Number.isFinite(raw) && raw > 0 && raw <= 1 ? raw : undefined;
}

/** Shares as weights summing to 1 by whole storeys, undefined if they do not hold (`storeySharesErrors`). */
export function normalShares(raw: unknown): Record<number, number> | undefined {
  if (raw === undefined || storeySharesErrors(raw).length) return undefined;
  const entries = Object.entries(raw as StoreyShares).filter(([, v]) => v > 0);
  const total = entries.reduce((a, [, v]) => a + v, 0);
  return Object.fromEntries(entries.map(([k, v]) => [Number(k), v / total]));
}

/** The storeys drawn from shares at a point between 0 and 1 (the lowest first). */
export function drawnStoreys(shares: Readonly<Record<number, number>>, at: number): number {
  const keys = Object.keys(shares).map(Number).sort((a, b) => a - b);
  for (const k of keys) {
    at -= shares[k];
    if (at < 0) return k;
  }
  return keys[keys.length - 1];
}

/** What is wrong with premises (rule 2): known keys, bounds in their range, the min under the max; the shares of the storeys (T689). */
export function premisesErrors(raw: unknown, at = 'premises'): string[] {
  if (!isObj(raw)) return [`${at}: un oggetto`];
  const out: string[] = [];
  for (const [k, v] of Object.entries(raw)) {
    if (k === 'storeyShares') {
      out.push(...storeySharesErrors(v, `${at}.storeyShares`));
      continue;
    }
    if (k === 'attic') {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1) out.push(`${at}.attic: la quota degli edifici con l'attico, un numero da 0 a 1`);
      continue;
    }
    const r = PREMISE_RANGE[k as (typeof PREMISE_KEYS)[number]];
    if (!r) {
      out.push(`${at}: ${k} non è una premessa (${PREMISE_KEYS.join(', ')}, storeyShares, attic)`);
      continue;
    }
    if (!isObj(v) || Object.keys(v).some((x) => x !== 'min' && x !== 'max') || (v.min === undefined && v.max === undefined)) {
      out.push(`${at}.${k}: { min, max }, almeno uno`);
      continue;
    }
    for (const side of ['min', 'max'] as const) {
      const n = v[side];
      if (n === undefined) continue;
      if (typeof n !== 'number' || !Number.isFinite(n) || n < r.lo || n > r.hi || (r.whole && !Number.isInteger(n))) out.push(`${at}.${k}.${side}: ${r.whole ? 'un intero' : 'un numero'} da ${r.lo} a ${r.hi}`);
    }
    if (typeof v.min === 'number' && typeof v.max === 'number' && v.min > v.max) out.push(`${at}.${k}: min oltre max`);
  }
  return out;
}

/** The windows of a facade; the `slit` (T837) a narrow cut in a wall that is not lived behind: no glass, no frame. */
export const WINDOW_KINDS = ['shutters', 'framed', 'ribbon', 'glazing', 'small', 'twin', 'arched', 'porthole', 'slit'] as const;
export type WindowKind = (typeof WINDOW_KINDS)[number];

/** The colours of a typology (hex, rrggbb). */
export interface TypologyPalette {
  wall: string;
  /** The plinth, the rustication, the treads and the pillars, the second wall of a style. */
  wall2: string;
  /** String courses, cornices, sills, the caps of the parapets. */
  trim: string;
  frame: string;
  shutter: string;
  /** The roof tiles, two shades (one row and the next). */
  roof: string;
  roof2: string;
  terrace: string;
  core: string;
  slab: string;
  /** The timber frame, the fins of a tower, the panels of a tenement; the brass of the clocks and of the gears (T616). */
  accent: string;
  sign: string;
  /**
   * The glass of its windows (T616, the steampunk's warm light of the windows): absent, the glass every complex shares (`GLASS_COLOUR`). Its
   * name stays «vetro», so the measures still read the windows.
   */
  glass?: string;
}
export const PALETTE_KEYS = ['wall', 'wall2', 'trim', 'frame', 'shutter', 'roof', 'roof2', 'terrace', 'core', 'slab', 'accent', 'sign'] as const;

/** How a building's stair core reads from outside (T593, the author's «tromba delle scale» of T543's palazzine). */
export const STAIRWELLS = ['windows', 'strip', 'blind'] as const;
export type Stairwell = (typeof STAIRWELLS)[number];

/** The edge of a terrace (T837): the parapet of its bricks (absent), or merlons over it on a row of corbels (battlements.ts). */
export const PARAPETS = ['merlons'] as const;
/** The most a wall stands out of its bay (T837): never as far as a body is wide, so nothing it stands beside is shut. */
export const RELIEF_MOST = 8;
export type Parapet = (typeof PARAPETS)[number];

/**
 * The functions of a building's rooms as its typology says them (T593, the author's 29/11: a tavern, a saloon, a hotel room...): on the
 * ground and on the storeys above, the largest room first; the rooms past the list take its last. Absent, the kernel's of its `use`
 * (`assignRoomUses`).
 */
export interface TypologyRooms {
  ground?: RoomUse[];
  upper?: RoomUse[];
}

/**
 * A typology (T568, T593): what a building chooses once, before the wave, the same for all its facades and storeys. The module says it as
 * data (ADR-0297); the kernel holds it to the coherence of the fifth trial (`typologyErrors`, `proveTypology`, ADR-0299); the Council writes
 * it (D2 A: the Architect the forms, the Artist the palette).
 */
export interface TypologySpec {
  id: string;
  /** What one sees, in the world's language. */
  name: string;
  /** What the building is for (`BuildingUse`): the function of its rooms. */
  use: BuildingUse;
  palette: TypologyPalette;
  window: WindowKind;
  /** Windows a bay: 1 in the middle, 2 at a quarter and three quarters, 0.5 every other bay. */
  pitch: 1 | 2 | 0.5;
  /** Sill and height of a window above the storey's floor, its width (voxels, a storey 32). */
  sill: number;
  height: number;
  width: number;
  balconies: 'none' | 'first' | 'all' | 'top';
  courses: boolean;
  cornice: 'cornice' | 'plain' | 'eaves' | 'none';
  plinth: (typeof PLINTHS)[number];
  ground: 'shops' | 'dwelling' | 'pilotis';
  /** The roof: pitched, hipped, or the dome of a hall of a station (T597: round on its outline, its drum and its shell). */
  roof: (typeof ROOF_SHAPES)[number];
  /** The roof's rise for a voxel inward: 1 (45°) or 0.5 (the low roofs of the south). */
  slope: 1 | 0.5;
  dormers: boolean;
  chimneys: number;
  timber: boolean;
  texture: 'smooth' | 'stone' | 'brick' | 'concrete';
  signs: boolean;
  /** Panels under the ribbons of windows (the tenements). */
  panels?: boolean;
  /** Fins at the edges of the bays (a tower). */
  fins?: boolean;
  /** How its stair core reads from outside (T593): the rooms' windows (absent), a tall slit a storey one over the other, none. */
  stairwell?: Stairwell;
  /** Whether its rooms may take the mezzanine (the set's brick with the tag `mezzanine`, T591); absent, they may. */
  mezzanine?: boolean;
  /** The functions of its rooms (T593); absent, the kernel's of its `use`. */
  rooms?: TypologyRooms;
  /**
   * The massings whose buildings it may dress (T595, M5) besides those whose program draws it (its symbols in the program): a typology the
   * Council writes for the quarter of a region names the massing it is for, and the kernel draws it there by the quarter's weights.
   */
  massings?: string[];
  /**
   * The storeys of the buildings it dresses (T689, ADR-0365), absent any: a quarter draws it only for a building of those storeys, if it has
   * another typology for the others (aurora's inn of pink plaster, a house of the village, never a palazzo of three storeys).
   */
  storeys?: PremiseBound;
  /**
   * The ornaments of the steampunk (T616, the author's 30/11: the Victorian London with its details), all only look, absent none: a clock's
   * dial on the top storey of every facade (`clock`), gears and flywheels of brass on the wall between the windows (`gears`), copper pipes
   * that leave a facade, run along it and go back into it elsewhere (`pipes`), the tall iron stacks of a works through a pitched roof
   * (`stacks`, how many), the lantern and its pinnacle on top of a dome (`lantern`).
   */
  clock?: boolean;
  gears?: boolean;
  pipes?: boolean;
  stacks?: number;
  lantern?: boolean;
  /**
   * A building that encloses (T837: a wall round a court with its towers, a cloister, a caravanserai): its roof is a way, walked from a tower to
   * the next and up from the court, so what stands on it is reached from it; it may be a bay deep, for nobody lives in it; its rooms open on the
   * court, and every stair of it on whatever is beside. Absent, a building one lives in, its terraces the homes'.
   */
  walk?: boolean;
  /**
   * Where one enters it (T837): `court`, only from the open ground a gate leads to (`p` of the massing), never from the street nor from
   * outside. Absent, the street first.
   */
  entry?: (typeof ENTRIES)[number];
  /** The edge of its terraces and of its towers' tops (T837): merlons. Absent, the set's parapet. */
  parapet?: Parapet;
  /** How far its walls stand out toward the land outside (T837), in voxels, up to `RELIEF_MOST`: a tower out of the line of its wall. Absent, not at all. */
  relief?: number;
  /**
   * What is under it (T837): a tag of the bricks of the underground (`UNDER_TAGS`) its cellars take where the set has them (the cells of a
   * dungeon). Absent, any of the set's that no typology has to ask.
   */
  cellar?: string;
  /**
   * The programs of its storeys (T723, C1 of docs/design/catena-delle-scale.md; ADR-0386), by the names of the module's `plans`: on the
   * ground, above, on the top storey (absent, as above), each one or a few in order; they divide a storey into units of the module's kinds
   * of unit (complexplan.ts). Absent, or where none holds, the kernel's rule lays the storey out. Its shape is the plans' to check
   * (`planErrors`): one that does not hold leaves the building to the rule, never the module without its complexes.
   */
  plan?: TypologyPlan;
}

/**
 * A quarter (T595, M5; D10 A to T568): the concentration of a region, the program of the distribution of the mass the author's D9 wants in the
 * module (it travels with the set): how often each massing of the module stands in a place of the region, and how often each typology dresses
 * a building there («palazzine 60 %, popolari 30 %, una villetta ogni tanto»). The Cartographer chooses one for a region, or writes it; a
 * quarter written is never changed (the complexes seen keep their buildings): a region that wants other weights gets a new one.
 */
export interface QuarterSpec {
  /** A simple name, unique in the module. */
  name: string;
  /** What the world calls such a quarter, in the world's language. */
  concept: string;
  /** Massing name → weight (0-1): the massings a place of the region is drawn from, by ground; absent or 0 never. */
  massings: Record<string, number>;
  /** Typology id → weight (0-1): what each building drew is drawn again by these, among the typologies its massing may dress; absent or 0 never. */
  typologies: Record<string, number>;
  /**
   * Variant of a brick of the set → the share (0-1) of the bays woven with its brick that wear it (T595: the set grown for this quarter); a
   * complex of another quarter, or of none, never wears it.
   */
  variants?: Record<string, number>;
  /**
   * The band it is of (T597, M7; D11 A to T568: massings and typologies by planet): a planet's (1-8), or the orbit's (0), in a world of the
   * void with planets; only the places of that band draw it. Absent, a quarter of the world without planets.
   */
  band?: number;
  /**
   * How dense the grid of the streets is in a region of this quarter (T730, ADR-0396; `gridOf`, district.ts): `every` border, one line
   * in two (`sparse`), `none`. Absent, what the environment of the region says.
   */
  grid?: 'every' | 'sparse' | 'none';
  /**
   * What it is for (T837): a role of the axis of the distributions (`ROLES`, distributions.ts). A quarter with one is the great work of a place
   * that asks that role (`EnvironmentDef.role`, or a distribution led by it): one of a region, one of a ward, whatever the place is called; no
   * settlement ever draws it. Absent, a quarter of houses.
   */
  role?: Role;
  /**
   * Of a great work (T846): it stands beside what the environment of its land draws, not in its place (a harbour on its shore, with the piers of
   * that shore round it). Absent, what the environment draws is the work itself, and gives way to it (a castle).
   */
  beside?: true;
  /**
   * Of a great work (T846): only a land led by its role has it. A promise of that role («la chiesa di San Rocco») is a building of the library as ever,
   * never another sanctuary. Absent, what is promised by that role is the work (T795: a stronghold promised is a castle).
   */
  land?: true;
}

/**
 * The author's premises for the great works of a module (T846, ADR-0462; `workPremises`): a role one of its lands may ask a whole work of, what
 * such a work is in that setting (for the Architect, `library.work`), whether it stands beside what its land draws (`QuarterSpec.beside`) and whether only
 * lands have it, never a promise (`QuarterSpec.land`). A role not here is asked of nobody.
 */
export interface WorkPremise {
  role: Role;
  about: string;
  beside?: true;
  land?: true;
}
/** The longest `about` of a premise of the great works. */
export const WORK_ABOUT = 600;

/** What is wrong with the premises of the great works (rule 2): a list, each role of the axis once, what it is. */
export function workPremisesErrors(raw: unknown, at = 'workPremises'): string[] {
  if (!Array.isArray(raw) || raw.length > ROLES.length) return [`${at}: una lista { role, about, beside?, land? }`];
  const out: string[] = [];
  const roles = new Set<unknown>();
  raw.forEach((p, i) => {
    const w = `${at}[${i}]`;
    if (!isObj(p) || Object.keys(p).some((k) => k !== 'role' && k !== 'about' && k !== 'beside' && k !== 'land')) return void out.push(`${w}: { role, about, beside?, land? }`);
    if (!readRole(p.role)) out.push(`${w}: role, uno tra ${ROLES.join(', ')}`);
    else if (roles.has(p.role)) out.push(`${w}: ${String(p.role)} due volte`);
    roles.add(p.role);
    if (typeof p.about !== 'string' || !p.about.trim() || p.about.length > WORK_ABOUT) out.push(`${w}: about, che cos'è una grande opera così, al più ${WORK_ABOUT} caratteri`);
    if (p.beside !== undefined && p.beside !== true) out.push(`${w}: beside, solo true (sta accanto a ciò che la sua terra disegna)`);
    if (p.land !== undefined && p.land !== true) out.push(`${w}: land, solo true (l'ha solo una terra, mai una promessa)`);
  });
  return out;
}

/**
 * The roles a land of a world may be a great work of (T837, T846): those a quarter of its module has, then those the author's premises say, with what such
 * a work is. What an environment may declare (`EnvironmentDef.role`); none in the void.
 */
export function greatRoles(mod: Pick<ComplexModule, 'quarters' | 'workPremises'> | undefined): Array<{ role: Role; about?: string }> {
  const out = new Map<Role, { role: Role; about?: string }>();
  for (const q of mod?.quarters ?? []) if (q.role && q.band === undefined) out.set(q.role, { role: q.role });
  for (const p of mod?.workPremises ?? []) out.set(p.role, { role: p.role, about: p.about });
  return [...out.values()];
}

/** Where one enters a building (T837): from the court a gate leads to. */
export const ENTRIES = ['court'] as const;

/** The roofs a typology may have (T597: the dome). */
export const ROOF_SHAPES = ['pitched', 'hipped', 'dome'] as const;

/** The plinths of a ground storey: the dark stone band, the rustication, a stone band, the whole storey in brick (T543's, T593), none. */
export const PLINTHS = ['basalt', 'rusticated', 'stone', 'brick', 'none'] as const;

const NAME_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;
export const MASSING_PROGRAM_RE = /^massings\/[a-z0-9][a-z0-9-]{0,39}\.xml$/;
const HEX = /^[0-9a-f]{6}$/i;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const oneOf = <T extends string | number>(list: readonly T[], v: unknown): v is T => (list as readonly unknown[]).includes(v);
const whole = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;

/** What is wrong with a manifest's `massings` (rule 2). */
export function massingsErrors(raw: unknown): string[] {
  if (!Array.isArray(raw) || !raw.length) return ['massings deve essere una lista non vuota'];
  const out: string[] = [];
  if (raw.length > COMPLEX_LIMITS.massings) out.push(`massings: al più ${COMPLEX_LIMITS.massings}`);
  const names = new Set<string>();
  for (const m of raw) {
    if (!isObj(m) || typeof m.name !== 'string' || !NAME_RE.test(m.name)) {
      out.push('una massa senza un nome semplice');
      continue;
    }
    const at = `massa ${m.name}`;
    if (names.has(m.name)) out.push(`${at}: nome ripetuto`);
    names.add(m.name);
    if (typeof m.concept !== 'string' || !m.concept.trim() || m.concept.length > COMPLEX_LIMITS.concept) out.push(`${at}: concept, ciò che il mondo la chiama`);
    if (!oneOf(COMPLEX_GROUNDS, m.ground)) out.push(`${at}: ground uno tra ${COMPLEX_GROUNDS.join(', ')}`);
    if (typeof m.program !== 'string' || !MASSING_PROGRAM_RE.test(m.program)) out.push(`${at}: program, "massings/<nome>.xml" nella cartella del modulo`);
    if (!whole(m.layers, 2, COMPLEX_LIMITS.layers)) out.push(`${at}: layers, un intero da 2 a ${COMPLEX_LIMITS.layers}`);
    if (m.weight !== undefined && (typeof m.weight !== 'number' || !Number.isFinite(m.weight) || m.weight < 0 || m.weight > 100)) out.push(`${at}: weight un numero da 0 a 100`);
    if (m.flow !== undefined && m.flow !== 'ours') out.push(`${at}: flow, solo "ours" (il flusso di prima)`);
    if (m.premises !== undefined) out.push(...premisesErrors(m.premises, `${at}: premises`));
    if (m.body !== undefined && !oneOf(MASSING_BODIES, m.body)) out.push(`${at}: body, solo ${MASSING_BODIES.join(', ')}`);
    if (m.body === 'station' && m.ground !== 'lot') out.push(`${at}: una stazione sta sul lotto di un luogo (ground lot)`);
    if (m.landmark !== undefined && m.landmark !== true) out.push(`${at}: landmark, solo true (un edificio sul suo lotto)`);
    if (m.under !== undefined) {
      if (typeof m.under !== 'string' || !MASSING_PROGRAM_RE.test(m.under)) out.push(`${at}: under, il programma del sottosuolo, "massings/<nome>.xml" nella cartella del modulo`);
      else if (m.under === m.program) out.push(`${at}: under è un programma suo, non quello della massa`);
      if (m.body !== undefined) out.push(`${at}: una stazione del vuoto non ha sottosuolo`);
    }
    if (m.typology !== undefined && (typeof m.typology !== 'string' || !NAME_RE.test(m.typology))) out.push(`${at}: typology, l'id della tipologia che vestono tutti i suoi edifici`);
    // T837: the typologies its symbols name, and which of them are wings of another's building.
    if (m.typologies !== undefined) {
      const list = m.typologies;
      if (!Array.isArray(list) || !list.length || list.length > COMPLEX_LIMITS.typologies || !list.every((t) => typeof t === 'string' && NAME_RE.test(t)) || new Set(list).size !== list.length) out.push(`${at}: typologies, gli id delle tipologie che i suoi simboli nominano, una volta ciascuno (al più ${COMPLEX_LIMITS.typologies})`);
      if (m.typology !== undefined) out.push(`${at}: typology o typologies, non tutte e due`);
    }
    if (m.props !== undefined) {
      const p = m.props as Record<string, unknown>;
      if (!isObj(p) || Object.keys(p).some((k) => k !== 'bare' && k !== 'most') || (p.bare !== undefined && !(typeof p.bare === 'number' && p.bare >= 0 && p.bare <= 1)) || (p.most !== undefined && !whole(p.most, 1, 64))) out.push(`${at}: props { bare, most }: la quota dei posti all'aperto che restano vuoti (0-1), quante al più della stessa cosa (1-64)`);
    }
    if (m.wings !== undefined) {
      const list: unknown[] = Array.isArray(m.typologies) ? m.typologies : [];
      if (!isObj(m.wings) || Object.entries(m.wings).some(([a, b]) => a === b || !list.includes(a) || !list.includes(b) || (m.wings as Record<string, unknown>)[b as string] !== undefined)) out.push(`${at}: wings, tipologia → la tipologia dell'edificio di cui è un'ala, tutte e due fra typologies, mai un'ala di un'ala`);
    }
  }
  return out;
}

/** What is wrong with a manifest's `typologies` (rule 2): the shape the passes read; M3 adds the checks of the coherence. */
export function typologiesErrors(raw: unknown): string[] {
  if (!Array.isArray(raw) || !raw.length) return ['typologies deve essere una lista non vuota'];
  const out: string[] = [];
  if (raw.length > COMPLEX_LIMITS.typologies) out.push(`typologies: al più ${COMPLEX_LIMITS.typologies}`);
  const ids = new Set<string>();
  for (const t of raw) {
    if (!isObj(t) || typeof t.id !== 'string' || !NAME_RE.test(t.id)) {
      out.push('una tipologia senza un id semplice');
      continue;
    }
    const at = `tipologia ${t.id}`;
    if (ids.has(t.id)) out.push(`${at}: id ripetuto`);
    ids.add(t.id);
    if (typeof t.name !== 'string' || !t.name.trim() || t.name.length > 200) out.push(`${at}: name, ciò che si vede`);
    if (!oneOf(BUILDING_USES, t.use)) out.push(`${at}: use uno tra ${BUILDING_USES.join(', ')}`);
    if (!isObj(t.palette) || PALETTE_KEYS.some((k) => typeof (t.palette as Record<string, unknown>)[k] !== 'string' || !HEX.test((t.palette as Record<string, string>)[k]))) out.push(`${at}: palette, ${PALETTE_KEYS.join(', ')} (rrggbb)`);
    else if ((t.palette as Record<string, unknown>).glass !== undefined && (typeof (t.palette as Record<string, unknown>).glass !== 'string' || !HEX.test((t.palette as Record<string, string>).glass))) out.push(`${at}: palette.glass, il vetro delle finestre (rrggbb)`);
    if (!oneOf(WINDOW_KINDS, t.window)) out.push(`${at}: window uno tra ${WINDOW_KINDS.join(', ')}`);
    if (!oneOf([1, 2, 0.5], t.pitch)) out.push(`${at}: pitch 1, 2 o 0.5`);
    if (!whole(t.sill, 0, 24) || !whole(t.height, 4, 28) || !whole(t.width, 4, 26)) out.push(`${at}: sill, height e width in voxel di un piano di 32`);
    if (!oneOf(['none', 'first', 'all', 'top'], t.balconies)) out.push(`${at}: balconies none, first, all o top`);
    if (!oneOf(['cornice', 'plain', 'eaves', 'none'], t.cornice)) out.push(`${at}: cornice cornice, plain, eaves o none`);
    if (!oneOf(PLINTHS, t.plinth)) out.push(`${at}: plinth uno tra ${PLINTHS.join(', ')}`);
    if (!oneOf(['shops', 'dwelling', 'pilotis'], t.ground)) out.push(`${at}: ground shops, dwelling o pilotis`);
    if (!oneOf(ROOF_SHAPES, t.roof)) out.push(`${at}: roof uno tra ${ROOF_SHAPES.join(', ')}`);
    if (!oneOf([1, 0.5], t.slope)) out.push(`${at}: slope 1 o 0.5`);
    if (!whole(t.chimneys, 0, 4)) out.push(`${at}: chimneys da 0 a 4`);
    if (!oneOf(['smooth', 'stone', 'brick', 'concrete'], t.texture)) out.push(`${at}: texture smooth, stone, brick o concrete`);
    for (const f of ['courses', 'dormers', 'timber', 'signs'] as const) if (typeof t[f] !== 'boolean') out.push(`${at}: ${f} booleano`);
    for (const f of ['panels', 'fins', 'mezzanine', 'clock', 'gears', 'pipes', 'lantern', 'walk'] as const) if (t[f] !== undefined && typeof t[f] !== 'boolean') out.push(`${at}: ${f} booleano`);
    if (t.stacks !== undefined && !whole(t.stacks, 0, 3)) out.push(`${at}: stacks, le ciminiere di ferro, da 0 a 3`);
    if (t.storeys !== undefined && premisesErrors({ storeys: t.storeys }, at).length) out.push(`${at}: storeys { min, max }, i piani degli edifici che veste, interi da 1 a ${PREMISE_RANGE.storeys.hi}`);
    if (t.stairwell !== undefined && !oneOf(STAIRWELLS, t.stairwell)) out.push(`${at}: stairwell uno tra ${STAIRWELLS.join(', ')}`);
    if (t.entry !== undefined && !oneOf(ENTRIES, t.entry)) out.push(`${at}: entry, solo ${ENTRIES.join(', ')} (si entra dal cortile, mai dalla strada)`);
    if (t.relief !== undefined && !whole(t.relief, 0, RELIEF_MOST)) out.push(`${at}: relief, i voxel di cui i suoi muri escono verso la campagna, da 0 a ${RELIEF_MOST}`);
    if (t.parapet !== undefined && !oneOf(PARAPETS, t.parapet)) out.push(`${at}: parapet, solo ${PARAPETS.join(', ')}`);
    if (t.cellar !== undefined && !oneOf(UNDER_TAGS, t.cellar)) out.push(`${at}: cellar, il tag dei tasselli del sottosuolo che vuole, uno tra ${UNDER_TAGS.join(', ')}`);
    if (t.massings !== undefined && (!Array.isArray(t.massings) || t.massings.length > COMPLEX_LIMITS.massings || !t.massings.every((m) => typeof m === 'string' && NAME_RE.test(m)))) out.push(`${at}: massings, i nomi delle masse che veste (al più ${COMPLEX_LIMITS.massings})`);
    if (t.rooms !== undefined) {
      const r = t.rooms;
      const list = (v: unknown) => v === undefined || (Array.isArray(v) && v.length >= 1 && v.length <= 8 && v.every((u) => oneOf(ROOM_USES, u)));
      if (!isObj(r) || Object.keys(r).some((k) => k !== 'ground' && k !== 'upper') || !list(r.ground) || !list(r.upper)) out.push(`${at}: rooms { ground, upper }, da 1 a 8 funzioni tra ${ROOM_USES.join(', ')}`);
    }
    // The coherence of its data (T593): only if its shape holds.
    if (!out.some((e) => e.startsWith(`${at}:`))) for (const e of typologyErrors(t as unknown as TypologySpec)) out.push(`${at}: ${e}`);
  }
  return out;
}

/**
 * The thresholds of a typology's coherence (T593, ADR-0299), from the measures of the fifth trial (docs/design/strutture-modulari.md § 14.4:
 * windows one over the other 92-100 %, bays at one step 62-86 %, sides with an opening 89-100 %, one shape of window and one colour a
 * building): `reads`, how far (the three channels together, 0-765) what must read on a wall stands from it, the measure's own bound of «a
 * colour and its shades»; the others what the probe of a typology (`proveTypology`) must measure (the windows aligned from 85 %: on the
 * probe's ground the doors stand under the windows of a ribbon, and the seed's coherent typologies measure 88-100 %).
 */
export const TYPOLOGY_COHERENCE = { reads: 64, aligned: 0.85, rhythm: 0.6, filled: 0.8, shapes: 2, colours: 4 } as const;

/** The colour of the glass of every complex (the facades' shared material). */
export const GLASS_COLOUR = '4f7fa8';

/** How far two hex colours stand, the three channels together (0-765). */
export function colourDistance(a: string, b: string): number {
  const p = (h: string) => {
    const n = parseInt(h.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const x = p(a), y = p(b);
  return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]);
}

/** The rooms only a public building has (its hall), and the hotel rooms only an inn. */
const PUBLIC_ROOMS: readonly RoomUse[] = ['shop', 'tavern', 'saloon', 'bar', 'dining-hall'];

/**
 * What is incoherent in a typology's data (T593, rule 2; its shape is `typologiesErrors`'): the windows that do not fit their share of the
 * bay or their storey (a window the facade could not lay out is a building without windows), the balconies of a window that has no French
 * one, the panels without a ribbon, a timber frame on concrete, a shop without shops on the ground; the colours that must read on the wall and
 * would be its shade (the frames, the sills and the cornices, the shutters, the roof, the glass; the beams, the panels and the fins where it
 * has them); the rooms of a public hall in a dwelling, the hotel rooms outside an inn. Empty: coherent as data; `proveTypology` measures it.
 */
export function typologyErrors(t: TypologySpec): string[] {
  const out: string[] = [];
  const w = t.window;
  const axes = w === 'ribbon' || w === 'glazing' ? 1 : t.pitch === 2 ? 2 : 1;
  const margin = w === 'shutters' || w === 'small' ? 8 : 2;
  if (w !== 'ribbon' && w !== 'twin' && t.width + margin > BAY / axes)
    out.push(`finestre: ${t.width} voxel${margin === 8 ? ' con le persiane' : ''} non stanno in ${axes === 2 ? 'mezza campata' : 'una campata'} (al più ${BAY / axes - margin})`);
  if (t.sill < 3) out.push(`finestre: il davanzale a ${t.sill} voxel tocca il marcapiano (almeno 3)`);
  if (t.sill + t.height > STOREY - 2) out.push(`finestre: davanzale ${t.sill} e altezza ${t.height} passano il piano (al più ${STOREY - 2} in tutto)`);
  if (t.balconies !== 'none' && w !== 'shutters' && w !== 'framed') out.push(`balconies ${t.balconies}: un balcone vuole la portafinestra, solo con window shutters o framed`);
  if (t.panels && w !== 'ribbon') out.push('panels: i pannelli stanno sotto un nastro di finestre (window ribbon)');
  if (t.timber && t.texture === 'concrete') out.push('timber: il graticcio non sta sul cemento');
  if (t.use === 'shop' && t.ground !== 'shops') out.push('use shop: una bottega vuole ground shops');
  // The ornaments (T616): the lantern stands on a dome, the iron stacks through a pitched or hipped roof.
  if (t.lantern && t.roof !== 'dome') out.push('lantern: la lanterna sta in cima a una cupola (roof dome)');
  if (t.stacks && t.roof === 'dome') out.push('stacks: le ciminiere di ferro passano un tetto a falde o a padiglione, non una cupola');
  // What defends and what one lives in (T837): the merlons are of a building one enters from the court, a slit is no window of a shop.
  if (t.parapet === 'merlons' && t.entry !== 'court') out.push('parapet merlons: i merli stanno su ciò che difende un cortile (entry court)');
  if (t.window === 'slit' && (t.entry !== 'court' || t.ground === 'shops')) out.push('window slit: le feritoie stanno su ciò che difende un cortile (entry court), mai su una bottega né su una casa');
  const p = t.palette;
  const reads: Array<[string, string, boolean]> = [
    ['frame', p.frame, true],
    ['trim', p.trim, true],
    ['roof', p.roof, true],
    ['shutter', p.shutter, w === 'shutters' || w === 'small'],
    ['accent', p.accent, t.timber || !!t.panels || !!t.fins || !!t.clock || !!t.gears],
  ];
  for (const [key, colour, wanted] of reads)
    if (wanted && colourDistance(colour, p.wall) < TYPOLOGY_COHERENCE.reads) out.push(`palette.${key} ${colour} è una sfumatura del muro ${p.wall}: non si legge (distanza ${colourDistance(colour, p.wall)}, almeno ${TYPOLOGY_COHERENCE.reads})`);
  if (colourDistance(p.glass ?? GLASS_COLOUR, p.wall) < TYPOLOGY_COHERENCE.reads) out.push(`palette.wall ${p.wall} è del colore del vetro: le finestre non si leggono`);
  const rooms = [...(t.rooms?.ground ?? []), ...(t.rooms?.upper ?? [])];
  if (t.use === 'dwelling' && rooms.some((r) => PUBLIC_ROOMS.includes(r))) out.push('rooms: una sala pubblica in un\'abitazione (use dwelling)');
  if (t.use !== 'inn' && rooms.includes('hotel-room')) out.push('rooms: le camere d\'albergo solo in una locanda (use inn)');
  return out;
}

/** A weight of a quarter: a number from 0 to 1. */
const weightOk = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;

/**
 * What is wrong with a manifest's `quarters` (T595, rule 2): a simple name each, unique, its concept, weights from 0 to 1 only for the
 * module's massings and typologies, a massing and a typology at least with a weight.
 */
export function quartersErrors(raw: unknown, massings: readonly string[], typologies: readonly string[], variants: readonly string[] = []): string[] {
  if (!Array.isArray(raw)) return ['quarters deve essere una lista'];
  const out: string[] = [];
  if (raw.length > COMPLEX_LIMITS.quarters) out.push(`quarters: al più ${COMPLEX_LIMITS.quarters}`);
  const names = new Set<string>();
  for (const q of raw) {
    if (!isObj(q) || typeof q.name !== 'string' || !NAME_RE.test(q.name)) {
      out.push('un quartiere senza un nome semplice');
      continue;
    }
    const at = `quartiere ${q.name}`;
    if (names.has(q.name)) out.push(`${at}: nome ripetuto`);
    names.add(q.name);
    if (typeof q.concept !== 'string' || !q.concept.trim() || q.concept.length > COMPLEX_LIMITS.concept) out.push(`${at}: concept, ciò che il mondo lo chiama`);
    for (const [field, known] of [['massings', massings], ['typologies', typologies]] as const) {
      const w = q[field];
      if (!isObj(w)) {
        out.push(`${at}: ${field}, un peso da 0 a 1 per nome`);
        continue;
      }
      const bad = Object.keys(w).filter((k) => !known.includes(k));
      if (bad.length) out.push(`${at}: ${field} che il modulo non ha: ${bad.slice(0, 4).join(', ')}`);
      if (Object.values(w).some((v) => !weightOk(v))) out.push(`${at}: ${field}, ogni peso da 0 a 1`);
      if (!Object.values(w).some((v) => weightOk(v) && v > 0)) out.push(`${at}: ${field}, almeno uno con un peso`);
    }
    if (q.band !== undefined && !whole(q.band, 0, MAX_PLANETS)) out.push(`${at}: band, la fascia: 0 l'orbita, da 1 a ${MAX_PLANETS} un pianeta`);
    if (q.role !== undefined && !readRole(q.role)) out.push(`${at}: role, uno tra ${ROLES.join(', ')}`);
    if (q.beside !== undefined && (q.beside !== true || q.role === undefined)) out.push(`${at}: beside, solo true e solo per una grande opera (role)`);
    if (q.land !== undefined && (q.land !== true || q.role === undefined)) out.push(`${at}: land, solo true e solo per una grande opera (role)`);
    if (q.grid !== undefined && q.grid !== 'every' && q.grid !== 'sparse' && q.grid !== 'none') out.push(`${at}: grid, quanto è fitta la griglia delle vie: uno tra every, sparse, none`);
    if (q.variants !== undefined) {
      const w = q.variants;
      if (!isObj(w) || Object.values(w).some((v) => !weightOk(v))) out.push(`${at}: variants, una quota da 0 a 1 per variante`);
      else {
        const bad = Object.keys(w).filter((k) => !variants.includes(k));
        if (bad.length) out.push(`${at}: variants che il set non ha: ${bad.slice(0, 4).join(', ')}`);
      }
    }
  }
  return out;
}

/** What is wrong with the complexes a manifest says: its massings and typologies, and the storey of its set (`bricks.storey`). */
export function complexErrors(m: { bricks?: unknown; massings?: unknown; typologies?: unknown; premises?: unknown; quarters?: unknown; under?: unknown; underPremises?: unknown; workPremises?: unknown }): string[] {
  const out: string[] = [];
  // The author's premises for the great works (T846) stand beside the quarters they become.
  if (m.workPremises !== undefined) {
    if (m.massings === undefined) out.push('workPremises sta accanto a massings: le premesse delle grandi opere del modulo');
    out.push(...workPremisesErrors(m.workPremises));
  }
  if (m.quarters !== undefined) {
    if (m.massings === undefined) out.push('quarters sta accanto a massings: i quartieri scelgono fra le masse e le tipologie del modulo');
    else {
      const names = (v: unknown, key: 'name' | 'id') => (Array.isArray(v) ? v.flatMap((x) => (isObj(x) && typeof x[key] === 'string' ? [x[key] as string] : [])) : []);
      const variants = isObj(m.bricks) && Array.isArray(m.bricks.bricks) ? m.bricks.bricks.flatMap((b) => (isObj(b) && typeof b.name === 'string' && typeof b.variantOf === 'string' ? [b.name] : [])) : [];
      out.push(...quartersErrors(m.quarters, names(m.massings, 'name'), names(m.typologies, 'id'), variants));
    }
  }
  // The massings a typology says it dresses (T595) are the module's.
  if (Array.isArray(m.typologies) && Array.isArray(m.massings)) {
    const known = new Set(m.massings.flatMap((x) => (isObj(x) && typeof x.name === 'string' ? [x.name] : [])));
    for (const t of m.typologies) if (isObj(t) && Array.isArray(t.massings) && t.massings.some((x) => typeof x === 'string' && !known.has(x))) out.push(`tipologia ${String(t.id)}: massings che il modulo non ha`);
    // The typology a massing's buildings all wear (T742) is the module's.
    const ids = new Set(m.typologies.flatMap((t) => (isObj(t) && typeof t.id === 'string' ? [t.id] : [])));
    for (const x of m.massings) if (isObj(x) && typeof x.typology === 'string' && !ids.has(x.typology)) out.push(`massa ${String(x.name)}: typology ${x.typology}, una tipologia che il modulo non ha`);
    // And so are those its symbols name (T837).
    for (const x of m.massings) {
      const lost = isObj(x) && Array.isArray(x.typologies) ? x.typologies.filter((t) => typeof t === 'string' && !ids.has(t)) : [];
      if (lost.length) out.push(`massa ${String((x as Record<string, unknown>).name)}: typologies che il modulo non ha: ${lost.slice(0, 4).join(', ')}`);
    }
  }
  if (m.premises !== undefined) {
    if (m.massings === undefined) out.push('premises sta accanto a massings: le premesse delle masse del modulo');
    out.push(...premisesErrors(m.premises));
  }
  if ((m.massings !== undefined || m.typologies !== undefined) && m.bricks === undefined) out.push('massings e typologies stanno accanto a bricks, nel modulo del set strutturale');
  if (m.massings !== undefined) out.push(...massingsErrors(m.massings));
  // The underground of a massing (T612) is woven with the module's set of the underground.
  if (Array.isArray(m.massings) && m.under === undefined && m.massings.some((x) => isObj(x) && x.under !== undefined)) out.push('massings[].under vuole il set del sottosuolo del modulo (under), accanto a bricks');
  // The author's premises for the undergrounds (T614) stand beside the set of the underground.
  if (m.underPremises !== undefined) {
    if (m.under === undefined) out.push('underPremises sta accanto a under: le premesse dei sottosuoli del modulo');
    out.push(...underPremisesErrors(m.underPremises));
  }
  if (m.typologies !== undefined) out.push(...typologiesErrors(m.typologies));
  if ((m.massings === undefined) !== (m.typologies === undefined)) out.push('massings e typologies vanno insieme: la massa sceglie fra le tipologie');
  const storey = isObj(m.bricks) ? m.bricks.storey : undefined;
  if (storey !== undefined && !whole(storey, STOREY_RANGE.min, STOREY_RANGE.max)) out.push(`bricks.storey: l'altezza di un piano, un intero da ${STOREY_RANGE.min} a ${STOREY_RANGE.max} voxel`);
  return out;
}

// ---------------------------------------------------------------- the modules of complexes

/** A module of the universe that makes complexes: its set, its massings and typologies, the height of its storeys. */
export interface ComplexModule {
  id: string;
  /** The module's folder (`modules/<id>/`). */
  dir: string;
  setting: string;
  spec: BrickSetSpec;
  massings: MassingSpec[];
  typologies: TypologySpec[];
  storey: number;
  /** The author's premises for the universe (T594): what every massing of the module keeps, beside its own. */
  premises?: MassingPremises;
  /** The quarters of the module (T595): the concentrations its regions choose among. */
  quarters: QuarterSpec[];
  /** The author's premises for its undergrounds (T614): the networks they may dig, the share of the cores with a cellar. */
  underPremises?: UnderPremises;
  /** The author's premises for its great works (T846): the roles a land of it may ask one of. */
  workPremises?: WorkPremise[];
  /**
   * The set of its underground (T611, ADR-0306), where it holds (`underSetErrors`): the massings with a program of the underground weave it
   * under their complexes (T612). One that does not hold leaves the complexes as they were.
   */
  under?: BrickSetSpec;
  /**
   * Its kinds of unit and the programs of its storeys (T723, ADR-0386; complexplan.ts), where they hold (`planErrors`): what the plans of
   * its complexes are laid out with. Absent, or where they do not hold, the kernel's rule lays every storey out.
   */
  units?: UnitTypeSpec[];
  plans?: StoreyPlanSpec[];
}

/** The modules of a universe that make complexes (a valid set, massings and typologies), in the order of their ids. */
export function complexModules(files: FileMap): ComplexModule[] {
  const out: ComplexModule[] = [];
  for (const path of Object.keys(files).sort()) {
    const m = /^modules\/([^/]+)\/manifest\.json$/.exec(path);
    if (!m) continue;
    let raw: unknown;
    try {
      raw = JSON.parse(files[path]);
    } catch {
      continue;
    }
    if (!isObj(raw) || raw.kind !== 'data' || !isObj(raw.bricks) || raw.massings === undefined) continue;
    if (brickSetErrors(raw.bricks, 'surface').length || complexErrors(raw).length) continue;
    const spec = raw.bricks as unknown as BrickSetSpec;
    const storey = typeof (raw.bricks as Record<string, unknown>).storey === 'number' ? ((raw.bricks as Record<string, unknown>).storey as number) : STOREY;
    const under = raw.under !== undefined && !underSetErrors(raw).length ? (raw.under as unknown as BrickSetSpec) : undefined;
    // Its plans (T723): entries that do not hold leave the storeys to the kernel's rule, never the module without its complexes.
    const planned = raw.units !== undefined && !planErrors(raw).length;
    out.push({ id: String(raw.id), dir: path.slice(0, -'manifest.json'.length), setting: spec.setting, spec, massings: raw.massings as MassingSpec[], typologies: raw.typologies as TypologySpec[], storey, ...(isObj(raw.premises) ? { premises: raw.premises as MassingPremises } : {}), quarters: Array.isArray(raw.quarters) ? (raw.quarters as QuarterSpec[]) : [], ...(under ? { under } : {}), ...(under && isObj(raw.underPremises) ? { underPremises: raw.underPremises as unknown as UnderPremises } : {}), ...(Array.isArray(raw.workPremises) ? { workPremises: raw.workPremises as WorkPremise[] } : {}), ...(planned ? { units: raw.units as UnitTypeSpec[], ...(Array.isArray(raw.plans) ? { plans: raw.plans as StoreyPlanSpec[] } : {}) } : {}) });
  }
  return out;
}

/**
 * The height of a complex's storeys (D3 A): its module's, within the world's cells (`FORM_LIMITS`): a block of five layers holds at most 34
 * voxels a storey, the lot of a place 48 at eleven layers.
 */
export function complexStorey(mod: Pick<ComplexModule, 'storey'>, m: Pick<MassingSpec, 'ground' | 'layers'>): number {
  const side = GROUND_BAYS[m.ground] * BAY;
  return Math.max(STOREY, Math.min(mod.storey, Math.floor(FORM_LIMITS.cells / (side * side * m.layers))));
}

/** The box of a complex in voxels: its ground's side, its layers at the height of its storeys. */
export function complexBox(mod: Pick<ComplexModule, 'storey'>, m: Pick<MassingSpec, 'ground' | 'layers'>): Vec3 {
  const side = GROUND_BAYS[m.ground] * BAY;
  return [side, side, m.layers * complexStorey(mod, m)];
}

/** The words of an environment that is a settlement, in Italian and in English (the world's language and the internal one, ADR-0165). */
const SETTLEMENT_WORDS = {
  yes: [
    /\b(casa|case|casette|borgo|borghi|villaggio|villaggi|paese|paesi|quartiere|quartieri|isolato|isolati|rione|rioni|palazzo|palazzi|palazzina|palazzine|condominio|condomini|cittadina|vicolo|vicoli|botteghe|officine|capanne)\b/,
    /\b(houses|village|villages|town|towns|city|quarter|quarters|district|districts|neighbourhood|neighborhood|tenements|workshops|shops|hamlet|huts)\b/,
  ],
  no: [
    /\b(fort[ei]|fortezza|fortino|castell[oi]|rocca|torre|torri|tempio|templi|santuario|monastero|abbazia|convento|caserma|bastione|cittadella|tana|rovine|sotterraneo)\b/,
    /\b(forts?|fortress|castles?|keep|towers?|temples?|shrines?|monastery|abbey|barracks|bastion|citadel|lair|ruins|dungeon)\b/,
  ],
};

/**
 * Whether an environment is a settlement a complex may stand in (T592): open to the sky (not an interior), and its name or its description
 * says houses, a village, a quarter, a town; never a fort, a temple, a tower, a lair, ruins.
 */
export function settles(env: { name?: string; description?: string; environment?: string } | undefined): boolean {
  if (!env || env.environment === 'indoor') return false;
  const t = `${env.name ?? ''} ${env.description ?? ''}`.toLowerCase();
  return SETTLEMENT_WORDS.yes.some((re) => re.test(t)) && !SETTLEMENT_WORDS.no.some((re) => re.test(t));
}

/**
 * The module of complexes of a universe (T592): the one of the setting it says (`universe.json → setting`, T620: said once, never guessed
 * again; none when no module has it), else the one of its theme's setting when the theme is a text of the list word for word; never from
 * the universe's name (T676c: every universe born from the seed is named `aurora`, and the 0.12 → 0.13 migration already wrote `setting`
 * from the name once). None for a world of its own (until its Council writes a set, M5).
 */
export function complexModuleOf(files: FileMap, theme: string | undefined, said?: string): ComplexModule | undefined {
  const mods = complexModules(files);
  if (said) return mods.find((m) => m.setting === said);
  const setting = theme ? THEME_SETTINGS[theme] : undefined;
  return setting ? mods.find((m) => m.setting === setting) : undefined;
}

/**
 * The model a complex of a massing wears in the world (forms.ts): one id a module and a massing, never a program of `models/`; with the
 * quarter of its region (T595) after a dot, which no simple name holds; with the piece of the world's networks under the ground it receives
 * (T613, undernet.ts) after `PIECE_MARK`, so two places with another piece wear two forms.
 */
export const complexModelId = (setting: string, massing: string, quarter?: string, piece?: UnderPiece, open?: number): string =>
  `complex-${setting}-${massing}`.slice(0, 60) + (quarter ? `.${quarter}` : '') + (open ? `${OPEN_MARK}${(open & 255).toString(16)}` : '') + (piece ? `${PIECE_MARK}${pieceCode(piece)}` : '');
export const isComplexModel = (id: string | undefined): boolean => !!id && id.startsWith('complex-');
/**
 * What follows, in the id of a complex's model, the sides of its lot that give on a seat of the nets of the world (T730, ADR-0396): the
 * mask of `openMask` in the form's own frame, in hex; before the piece of the world's networks. Two lots that give on other streets wear
 * two forms.
 */
export const OPEN_MARK = '~w';
/** Where the marks of a complex's model start in its id (the open sides, the piece of the networks): -1 where it has none. */
const marksAt = (id: string): number => {
  const a = id.indexOf(OPEN_MARK), b = id.indexOf(PIECE_MARK);
  return a < 0 ? b : b < 0 ? a : Math.min(a, b);
};
/** The id of a complex's model without its marks (T613, T730): its entry of the library, its interior, are of this one. */
export const complexBaseId = (id: string): string => (isComplexModel(id) && marksAt(id) >= 0 ? id.slice(0, marksAt(id)) : id);
/** The marks of a complex's model read from its id: the mask of its open sides and the code of its piece, each where it has one; undefined where what follows the id is neither. */
export function complexMarks(id: string): { base: string; open?: number; piece?: string } | undefined {
  const at = isComplexModel(id) ? marksAt(id) : -1;
  if (at < 0) return { base: id };
  const m = /^(?:~w([0-9a-f]{1,2}))?(?:~u(.+))?$/.exec(id.slice(at));
  if (!m) return undefined;
  const open = m[1] !== undefined ? parseInt(m[1], 16) : undefined;
  return open === 0 ? undefined : { base: id.slice(0, at), ...(open !== undefined ? { open } : {}), ...(m[2] !== undefined ? { piece: m[2] } : {}) };
}

/**
 * The mask of the sides and of the corners of a lot that give on a seat (T730): bits 0-3 its sides (east, south, west, north), bits 4-7
 * its corners (south-east, south-west, north-west, north-east: the corner `c` lies between the side `c` and the next). `held(x, y)`,
 * whether a tile of the lot (from its first, `tiles` a side) is held by a seat. A side gives on a seat where a bay of its edge between the
 * corners has a tile of it; a corner where its own bay has.
 */
export function openMask(tiles: number, held: (x: number, y: number) => boolean): number {
  const n = Math.floor(tiles / BAY_TILES);
  const bay = (bx: number, by: number): boolean => {
    for (let dy = 0; dy < BAY_TILES; dy++) for (let dx = 0; dx < BAY_TILES; dx++) if (held(bx * BAY_TILES + dx, by * BAY_TILES + dy)) return true;
    return false;
  };
  let mask = 0;
  for (let k = 1; k < n - 1; k++) {
    if (bay(n - 1, k)) mask |= 1;
    if (bay(k, n - 1)) mask |= 2;
    if (bay(0, k)) mask |= 4;
    if (bay(k, 0)) mask |= 8;
  }
  if (bay(n - 1, n - 1)) mask |= 16;
  if (bay(0, n - 1)) mask |= 32;
  if (bay(0, 0)) mask |= 64;
  if (bay(n - 1, 0)) mask |= 128;
  return mask;
}
/** Tiles a side of a bay of a complex. */
const BAY_TILES = BAY / BRICK_VPT;

/** A mask of open sides turned from the world's frame into the frame of a form: `side`, where a side of the world goes (`localSide`). */
export function turnMask(mask: number, side: (world: number) => number): number {
  let out = 0;
  for (let w = 0; w < 4; w++) {
    const l = side(w) & 3;
    if (mask & (1 << w)) out |= 1 << l;
    if (mask & (16 << w)) out |= 16 << l;
  }
  return out;
}

/**
 * Takes away from the voxels of a complex the edge of its lot that gives on a seat (T730, ADR-0396; the study's § 6.1 of T696): the bays
 * of its ring on the sides and at the corners of the mask (in the form's frame) are emptied from the ground up (`base`: the voxels of
 * its underground stay); there the sidewalk of the street is the place's, and what the set put on its own street (a lamp, a bench) is
 * not drawn. Over a column dug under the ground (the seam of its sewer, T735) the slab of the lane stays (its lowest voxel): the hole of
 * the form is there, and who walks the sidewalk over it walks on that slab, never into the sewer. In place.
 */
export function openRing(grid: { X: number; Y: number; Z: number; cells: Uint8Array | Uint16Array }, mask: number, base = 0): void {
  const n = Math.floor(grid.X / BAY);
  if (!mask || n < 3 || grid.Y < n * BAY) return;
  const XY = grid.X * grid.Y;
  const clear = (bx: number, by: number) => {
    const from = Math.max(0, base);
    for (let y = by * BAY; y < (by + 1) * BAY; y++)
      for (let x = bx * BAY; x < (bx + 1) * BAY; x++) {
        const i = y * grid.X + x;
        // The slab over what is dug under it stays.
        let dug = false;
        for (let z = 0; z < from && !dug; z++) dug = grid.cells[i + z * XY] !== 0;
        for (let z = from + (dug ? 1 : 0); z < grid.Z; z++) grid.cells[i + z * XY] = 0;
      }
  };
  for (const [x, y] of ringBays(n, mask)) clear(x, y);
}

/** The bays of the ring of a lot of `n` bays a side that are the street's by the mask (`openRing`): no outdoor thing stands there either (T834). */
export function ringBays(n: number, mask: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let k = 1; k < n - 1; k++) {
    if (mask & 1) out.push([n - 1, k]);
    if (mask & 2) out.push([k, n - 1]);
    if (mask & 4) out.push([0, k]);
    if (mask & 8) out.push([k, 0]);
  }
  if (mask & 16) out.push([n - 1, n - 1]);
  if (mask & 32) out.push([0, n - 1]);
  if (mask & 64) out.push([0, 0]);
  if (mask & 128) out.push([n - 1, 0]);
  return out;
}

/** The files a complex reads: its module's manifest and programs (what its form's key is made of, and what a worker receives). */
export function moduleFiles(files: FileMap, dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of Object.keys(files).sort()) if (p.startsWith(dir) && (p === `${dir}manifest.json` || p.endsWith('.xml'))) out[p] = files[p];
  return out;
}

/** The structural sets read, by the hash of their module's files: a worker reads a set once, whatever number of complexes it makes. */
const setCache = new Map<number, { set?: BrickSet; errors: string[] }>();
export function setOf(mod: ComplexModule, files: Record<string, string>): BrickSet {
  const key = hashStr(Object.keys(files).filter((p) => p.endsWith('manifest.json') || p.includes('/bricks/')).map((p) => `${p}\n${files[p]}`).join('\n'));
  let got = setCache.get(key);
  if (!got) {
    got = structuralSet(mod.spec, files, mod.dir);
    if (setCache.size > 8) setCache.delete(setCache.keys().next().value!);
    setCache.set(key, got);
  }
  if (!got.set) throw new Error(`il set ${mod.setting} non si legge: ${got.errors.slice(0, 3).join('; ')}`);
  return got.set;
}

/** The structural set of a module of complexes, read once by the print of its files (T595: the props' fits read it); throws if it does not read. */
export const complexSet = (mod: ComplexModule, files: Record<string, string>): BrickSet => setOf(mod, files);

const wallless = new WeakMap<BrickSet, BrickSet>();
/**
 * The set a massing is woven with (T846): without the bricks of the walls and the towers where none of its letters is theirs. No bay could take them, so
 * the wave draws the same without them, and every house of a town does not carry forty patterns more for the great works its set can weave.
 */
export function setFor(set: BrickSet, m: Pick<ComplexMassing, 'X' | 'Y' | 'Z' | 'letter'>): BrickSet {
  for (let z = 0; z < m.Z; z++) for (let y = 0; y < m.Y; y++) for (let x = 0; x < m.X; x++) if (WALL_LETTERS.has(m.letter(x, y, z))) return set;
  let lean = wallless.get(set);
  if (!lean) {
    const ofWalls = (b: Brick) => Object.values(b.roles).every((r) => [...r].every((l) => WALL_LETTERS.has(l)));
    lean = set.bricks.some(ofWalls) ? brickSet(set.spec, [...set.bricks.filter((b) => !ofWalls(b)), ...[...set.variants.values()].flat()]) : set;
    wallless.set(set, lean);
  }
  return lean;
}

// ---------------------------------------------------------------- the massing

/**
 * The grid a massing starts from, a cell a bay and a layer a storey, as the kernel prepares it with what the world says (T543): `O` the ring
 * around the lot, `S` the cross of streets through a block, `U` where the massing works; `layers` of bays and the layer of the buildings.
 */
export function preparedGround(ground: ComplexGround, layers: number): Grid3 {
  const n = GROUND_BAYS[ground];
  const X = n, Y = n, Z = layers + 1;
  const cells = new Uint8Array(X * Y * Z);
  const mid = (n - 2 - 1) / 2;
  for (let y = 0; y < Y; y++)
    for (let x = 0; x < X; x++) {
      const ring = x === 0 || y === 0 || x === X - 1 || y === Y - 1;
      const street = ground === 'block' && (x - 1 === mid || y - 1 === mid);
      cells[x + y * X] = ring ? 3 : street ? 1 : 2;
    }
  return { X, Y, Z, cells, alphabet: ['.', 'S', 'U', 'O'], log: [], epoch: 0 };
}

/** A massing as the complex reads it: the letter of every bay (`MASSING_ROLES`), the building of every column. */
export interface ComplexMassing {
  X: number;
  Y: number;
  /** Layers of bays (the layer of the buildings not counted). */
  Z: number;
  /** The letter of a bay; out of the grid the street on the ground, the air above. */
  letter: (x: number, y: number, z: number) => string;
  /** The building of a column (an index into `buildings`), -1 none. */
  building: (x: number, y: number) => number;
}

/** A building of a complex: the typology it drew, its columns with the layer of the top of each, its tallest. */
export interface ComplexBuilding {
  index: number;
  typology: TypologySpec;
  columns: Array<{ x: number; y: number; top: number }>;
  storeys: number;
  box: { x0: number; y0: number; x1: number; y1: number };
  /** An annex (T721): a building of one bay, never lived in, its rooms storerooms (`smallBuildings`). */
  annex?: true;
  /** The columns (x + y·X) of its wings (T837, `MassingSpec.wings`) and what each wears in place of the building's typology. */
  looks?: ReadonlyMap<number, TypologySpec>;
}

const massingPrograms = new Map<string, ReturnType<typeof compileMjx>>();

/**
 * The typologies a building of class `h` of a massing may wear (T595), by their index in the module: those its program draws for that class
 * (a symbol `#100 + 4k + h` in it), and those that name the massing (`TypologySpec.massings`, what the Council writes for a quarter).
 */
export function wearableTypologies(mod: Pick<ComplexModule, 'typologies'>, m: Pick<MassingSpec, 'name'>, xml: string): (h: number) => number[] {
  const drawn = new Set((xml.match(/#\d{3,}/g) ?? []).map((s) => Number(s.slice(1)) - FIRST_BUILDING_SYMBOL).filter((n) => n >= 0));
  return (h) => mod.typologies.flatMap((t, k) => (drawn.has(4 * k + h) || t.massings?.includes(m.name) ? [k] : []));
}

/** The buildings of a massing as one sees them, with what their program drew: the columns of one symbol side by side, its typology and class. */
interface DrawnPart {
  columns: Array<{ x: number; y: number }>;
  k: number;
  h: number;
  /** Its storeys one lives in (T689), for the typologies that say theirs; absent, any. */
  storeys?: number;
}

/**
 * The typologies of a quarter (T595, D10 A): every building as one sees it (the columns of one symbol side by side: two houses apart are two)
 * draws its own, once, before the wave, by the quarter's weights among those its massing may dress (`wearableTypologies`), from its seed and
 * its first column (never from the order things happened in); a building beside one that drew a typology takes another, if the quarter has
 * another for it (never the same building twice side by side). A building the quarter has no weight for keeps what its program drew.
 * Pure and stable: a typology the module gains later, with no weight in this quarter, changes nothing.
 */
export function quarterTypologies(mod: Pick<ComplexModule, 'typologies'>, m: Pick<MassingSpec, 'name'>, xml: string, q: Pick<QuarterSpec, 'typologies'>, parts: readonly DrawnPart[], X: number, Y: number, seed: number): number[] {
  const can = wearableTypologies(mod, m, xml);
  const owner = new Int32Array(X * Y).fill(-1);
  parts.forEach((p, i) => p.columns.forEach((c) => (owner[c.x + c.y * X] = i)));
  const weight = (k: number) => {
    const w = q.typologies[mod.typologies[k].id];
    return typeof w === 'number' && Number.isFinite(w) && w > 0 ? Math.min(1, w) : 0;
  };
  // A typology that says its storeys (T689) is drawn only for a building of those, if the quarter has another for it.
  const fits = (k: number, n: number | undefined) => n === undefined || fitsStoreys(mod.typologies[k], n);
  const out: number[] = [];
  parts.forEach((p, i) => {
    const weighed = can(p.h).filter((k) => weight(k) > 0);
    const sized = weighed.filter((k) => fits(k, p.storeys));
    const options = sized.length ? sized : weighed;
    if (!options.length) return out.push(p.k);
    const near = new Set<number>();
    for (const c of p.columns)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = c.x + dx, y = c.y + dy;
        const j = x >= 0 && y >= 0 && x < X && y < Y ? owner[x + y * X] : -1;
        if (j >= 0 && j < i) near.add(out[j]);
      }
    const fresh = options.filter((k) => !near.has(k));
    const pool = fresh.length ? fresh : options;
    const total = pool.reduce((n, k) => n + weight(k), 0);
    const first = p.columns.reduce((a, c) => (c.y < a.y || (c.y === a.y && c.x < a.x) ? c : a));
    let at = (hash32(seed, 5953, first.x, first.y, p.h) / 2 ** 32) * total;
    let pick = pool[pool.length - 1];
    for (const k of pool) {
      at -= weight(k);
      if (at < 0) {
        pick = k;
        break;
      }
    }
    out.push(pick);
  });
  return out;
}

/**
 * Runs a massing at a seed (the engine, its program from the module): its letters and its buildings, the typology each drew; with a quarter
 * (T595) every building as one sees it is its own, with the typology the quarter draws for it (`quarterTypologies`). Throws why not.
 */
export function runMassing(mod: ComplexModule, m: MassingSpec, xml: string, seed: number, deadline = 10_000, quarter?: Pick<QuarterSpec, 'typologies'>): { massing: ComplexMassing; buildings: ComplexBuilding[]; ms: number; small: SmallRun; attics: number } {
  const t0 = performance.now();
  const grid = preparedGround(m.ground, m.layers);
  const semantics: Semantics = m.flow === 'ours' ? 'ours' : 'mj';
  const key = `${semantics}|${grid.X},${grid.Y},${grid.Z}|${xml}`;
  let p = massingPrograms.get(key);
  if (!p) {
    p = compileMjx(xml, { size: [grid.X, grid.Y, grid.Z], semantics });
    if (massingPrograms.size > 32) massingPrograms.delete(massingPrograms.keys().next().value!);
    massingPrograms.set(key, p);
  }
  const { X, Y } = grid;
  const Z = m.layers;
  const r = runOn(grid, p.program, hash32(seed, 4321), 4_000_000, FORM_LIMITS, { deadline, semantics });
  if (!r.finished) throw new Error(`la massa ${m.name} non finisce`);
  if (grid.X !== X || grid.Y !== Y || grid.Z !== Z + 1) throw new Error(`la massa ${m.name} cambia la griglia`);
  const raw = (x: number, y: number, z: number) => grid.alphabet[grid.cells[x + y * X + z * X * Y]];
  const letterAt = (x: number, y: number, z: number) => {
    if (x < 0 || y < 0 || x >= X || y >= Y || z < 0 || z >= Z) return z === 0 ? 'S' : 'A';
    const ch = raw(x, y, z);
    return ch === '.' ? 'A' : ch;
  };
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) if (!(letterAt(x, y, z) in MASSING_ROLES)) throw new Error(`la massa ${m.name} lascia "${symbolName(letterAt(x, y, z))}" in ${x},${y},${z}`);
  // The typologies its symbols name (T837): by id in its own list, whatever the module's holds.
  const named = m.typologies?.map((id) => mod.typologies.find((t) => t.id === id));
  if (named?.some((t) => !t)) throw new Error(`la massa ${m.name} nomina tipologie che il modulo non ha`);
  // The buildings too small to live in (T721, ADR-0380): joined to the one beside, annexes, terraces; before the storeys, which draw on them.
  // A building that encloses (T837) is no small one: nobody lives in it, a bay deep.
  const small = smallBuildings(grid, Z, named ? (n) => !!named[Math.floor(n / 4)]?.walk || m.wings?.[named[Math.floor(n / 4)]?.id ?? ''] !== undefined : undefined);
  // The universe's storeys (T689, ADR-0365): every building drawn from the shares of the premises, the taller lowered.
  const shares = storeySharesFor(mod, m);
  if (shares) storeysByShares(grid, Z, shares, seed, ownStoreys(mod, m, xml));
  // The attics (T728): the top storey of a share of the buildings set back from the street, its terrace before it; after the storeys, which
  // they never change.
  const attic = atticFor(mod, m);
  const attics = attic ? setBackAttics(grid, Z, attic, seed) : 0;
  // The layer of the buildings: a symbol a building, its typology the k of `#100 + 4k + h`.
  let bmap = new Int32Array(X * Y).fill(-1);
  const bySymbol = new Map<string, ComplexBuilding>();
  let buildings: ComplexBuilding[] = [];
  const drew = new Map<ComplexBuilding, { k: number; h: number }>();
  // T742: a massing that says its typology (a precinct's) dresses every building with it by id, whatever k its choice holds.
  const own = m.typology !== undefined ? mod.typologies.find((t) => t.id === m.typology) : undefined;
  const topOf = (x: number, y: number) => {
    let top = 0;
    for (let z = 0; z < Z; z++) if (builtRole(letterAt(x, y, z))) top = z;
    return top;
  };
  for (let y = 0; y < Y; y++)
    for (let x = 0; x < X; x++) {
      const ch = raw(x, y, Z);
      const name = symbolName(ch);
      const n = name.startsWith('#') ? Number(name.slice(1)) - FIRST_BUILDING_SYMBOL : -1;
      const k = n >= 0 ? Math.floor(n / 4) : -1;
      if (k < 0 || (!own && k >= (named ?? mod.typologies).length)) continue;
      let b = bySymbol.get(ch);
      if (!b) {
        b = { index: buildings.length, typology: own ?? named?.[k] ?? mod.typologies[k], columns: [], storeys: 0, box: { x0: x, y0: y, x1: x, y1: y } };
        bySymbol.set(ch, b);
        buildings.push(b);
        drew.set(b, { k, h: n % 4 });
      }
      const top = topOf(x, y);
      b.columns.push({ x, y, top });
      b.storeys = Math.max(b.storeys, top);
      b.box = { x0: Math.min(b.box.x0, x), y0: Math.min(b.box.y0, y), x1: Math.max(b.box.x1, x), y1: Math.max(b.box.y1, y) };
      bmap[x + y * X] = b.index;
    }
  const storeysAt = (x: number, y: number) => {
    let n = 0;
    for (let z = 0; z < Z; z++) if (STOREY_LETTERS.has(letterAt(x, y, z))) n++;
    return n;
  };
  // The massing's own typology (T742) is kept: neither the quarter nor the storeys draw another. Nor those its symbols name (T837): each
  // building as one sees it, its wings with it.
  if (named) ({ buildings, bmap } = namedBuildings(buildings, m.wings ?? {}, mod.typologies, X, Y));
  else if (!own) {
    if (quarter) ({ buildings, bmap } = quarterBuildings(mod, m, xml, quarter, buildings, drew, X, Y, seed, storeysAt));
    else refitStoreys(mod, m, xml, buildings, drew, seed, storeysAt);
  }
  if (small.annexes.length) ({ buildings, bmap } = withAnnexes(buildings, small.annexes, X, Y));
  const map = bmap;
  const massing: ComplexMassing = { X, Y, Z, letter: letterAt, building: (x, y) => (x < 0 || y < 0 || x >= X || y >= Y ? -1 : map[x + y * X]) };
  return { massing, buildings, ms: performance.now() - t0, small, attics };
}

/**
 * The annexes a building of its own each (T721): a column of an annex leaves the building of its symbol (two parts apart with one symbol, the
 * complexes without a quarter) and is a building with its typology, `annex`; the order of the buildings, then the annexes by their column.
 */
function withAnnexes(buildings: readonly ComplexBuilding[], annexes: readonly number[], X: number, Y: number): { buildings: ComplexBuilding[]; bmap: Int32Array } {
  const at = new Set(annexes);
  const made = (b: ComplexBuilding, columns: ComplexBuilding['columns'], annex: boolean): ComplexBuilding => {
    const xs = columns.map((c) => c.x), ys = columns.map((c) => c.y);
    return { index: 0, typology: b.typology, columns, storeys: Math.max(0, ...columns.map((c) => c.top)), box: { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }, ...(annex ? { annex: true as const } : {}) };
  };
  const kept: ComplexBuilding[] = [];
  const split: ComplexBuilding[] = [];
  for (const b of buildings) {
    const own = b.columns.filter((c) => !at.has(c.x + c.y * X));
    if (own.length === b.columns.length) kept.push(b);
    else if (own.length) kept.push(made(b, own, false));
    for (const c of b.columns) if (at.has(c.x + c.y * X)) split.push(made(b, [c], true));
  }
  const out = [...kept, ...split.sort((a, b) => a.columns[0].x + a.columns[0].y * X - (b.columns[0].x + b.columns[0].y * X))];
  const bmap = new Int32Array(X * Y).fill(-1);
  out.forEach((b, index) => {
    b.index = index;
    for (const c of b.columns) bmap[c.x + c.y * X] = index;
  });
  return { buildings: out, bmap };
}

/**
 * The buildings of a massing whose symbols name their typologies (T837): every building as one sees it (the columns of one typology side by
 * side, with those of its wings), in the order of its first column; the columns of a wing keep what they wear (`looks`). A wing that touches no
 * building it is of stands alone, with its own typology.
 */
function namedBuildings(drawn: readonly ComplexBuilding[], wings: Readonly<Record<string, string>>, typologies: readonly TypologySpec[], X: number, Y: number): { buildings: ComplexBuilding[]; bmap: Int32Array } {
  const byBody = new Map<string, Array<ComplexBuilding['columns'][number] & { wears: TypologySpec }>>();
  for (const b of drawn) {
    const body = wings[b.typology.id] ?? b.typology.id;
    const list = byBody.get(body) ?? [];
    for (const c of b.columns) list.push({ ...c, wears: b.typology });
    byBody.set(body, list);
  }
  const parts: Array<{ typology: TypologySpec; columns: Array<ComplexBuilding['columns'][number] & { wears: TypologySpec }> }> = [];
  for (const [body, columns] of byBody)
    for (const part of apartColumns(columns)) {
      const own = part.some((c) => c.wears.id === body) ? typologies.find((t) => t.id === body) : undefined;
      parts.push({ typology: own ?? part[0].wears, columns: part });
    }
  const firstOf = (p: (typeof parts)[number]) => p.columns.reduce((n, c) => Math.min(n, c.x + c.y * X), Infinity);
  parts.sort((a, b) => firstOf(a) - firstOf(b));
  const bmap = new Int32Array(X * Y).fill(-1);
  const buildings = parts.map((p, index): ComplexBuilding => {
    const looks = new Map<number, TypologySpec>();
    for (const c of p.columns) {
      bmap[c.x + c.y * X] = index;
      if (c.wears.id !== p.typology.id) looks.set(c.x + c.y * X, c.wears);
    }
    const columns = p.columns.map(({ x, y, top }) => ({ x, y, top }));
    const xs = columns.map((c) => c.x), ys = columns.map((c) => c.y);
    return { index, typology: p.typology, columns, storeys: Math.max(0, ...columns.map((c) => c.top)), box: { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }, ...(looks.size ? { looks } : {}) };
  });
  return { buildings, bmap };
}

/** Whether a typology dresses a building of `n` storeys (T689): its own bound on them, absent any. */
const fitsStoreys = (t: Pick<TypologySpec, 'storeys'>, n: number): boolean => !t.storeys || ((t.storeys.min === undefined || n >= t.storeys.min) && (t.storeys.max === undefined || n <= t.storeys.max));

/**
 * The buildings of a massing without a quarter (the complexes of before the quarters, T689): a building whose typology does not dress its
 * storeys takes one that does among those its massing may wear for its class (`wearableTypologies`), from the seed and its first column;
 * if none does, it keeps its own. Nothing changes where no typology says its storeys.
 */
function refitStoreys(mod: ComplexModule, m: MassingSpec, xml: string, buildings: ComplexBuilding[], drew: ReadonlyMap<ComplexBuilding, { k: number; h: number }>, seed: number, storeysAt: (x: number, y: number) => number): void {
  if (!mod.typologies.some((t) => t.storeys)) return;
  const can = wearableTypologies(mod, m, xml);
  for (const b of buildings) {
    const n = Math.max(0, ...b.columns.map((c) => storeysAt(c.x, c.y)));
    if (fitsStoreys(b.typology, n)) continue;
    const pool = can(drew.get(b)!.h).filter((k) => fitsStoreys(mod.typologies[k], n));
    if (!pool.length) continue;
    const first = b.columns.reduce((a, c) => (c.y < a.y || (c.y === a.y && c.x < a.x) ? c : a));
    b.typology = mod.typologies[pool[hash32(seed, 6892, first.x, first.y) % pool.length]];
  }
}

/** The seeds a massing's own storeys are measured on (T689): fixed, never the clock. */
export const SHARE_SEEDS = Array.from({ length: 32 }, (_v, i) => i + 1);

const ownStoreysCache = new Map<string, Record<number, number>>();

/**
 * The storeys a massing gives its buildings of itself (T689, ADR-0365), before the shares of the storeys lower any: the share of its
 * buildings by storeys, its program run bare on `SHARE_SEEDS`, every building as one sees it; by program. A seed that does not run counts
 * nothing; none, empty.
 */
export function ownStoreys(mod: ComplexModule, m: MassingSpec, xml: string): Record<number, number> {
  const key = `${m.ground}|${m.layers}|${m.flow ?? ''}|${xml}`;
  const known = ownStoreysCache.get(key);
  if (known) return known;
  const bare: ComplexModule = { ...mod, premises: undefined };
  const own: MassingSpec = { ...m, premises: m.premises ? { ...m.premises, storeyShares: undefined, attic: undefined } : undefined };
  const count: Record<number, number> = {};
  let all = 0;
  for (const seed of SHARE_SEEDS) {
    try {
      const { massing, buildings } = runMassing(bare, own, xml, seed);
      for (const b of buildings)
        for (const part of apartColumns(b.columns)) {
          let tall = 0;
          for (const c of part) {
            let n = 0;
            for (let z = 0; z < massing.Z; z++) if (STOREY_LETTERS.has(massing.letter(c.x, c.y, z))) n++;
            tall = Math.max(tall, n);
          }
          count[tall] = (count[tall] ?? 0) + 1;
          all++;
        }
    } catch {
      // A seed that does not run counts nothing (the world takes the next one).
    }
  }
  const out = Object.fromEntries(Object.entries(count).map(([k, n]) => [Number(k), n / all]));
  if (ownStoreysCache.size > 32) ownStoreysCache.delete(ownStoreysCache.keys().next().value!);
  ownStoreysCache.set(key, out);
  return out;
}

/**
 * What every storey takes of the buildings tall enough for it (T689), from the top down: storeys → the share of the buildings still
 * standing at it or above that stop there. The storeys from the top take their share of the universe's from the buildings the massing makes
 * at least so tall (`own`), what is left goes on down, and the one storey takes the rest. A share a storey cannot fill (too few buildings
 * so tall) goes to the storey under it, never straight to the ground: a massing of houses of two storeys in a universe of 45 / 45 / 10 keeps
 * 55 % of them. Without `own`, as if every building were as tall as the tallest share: the shares themselves.
 */
export function storeyTakes(shares: Readonly<Record<number, number>>, own: Readonly<Record<number, number>> = {}): Record<number, number> {
  const top = Math.max(...Object.keys(shares).map(Number), ...Object.keys(own).map(Number));
  const left: Record<number, number> = {};
  const known = Object.values(own).reduce((a, b) => a + b, 0) > 0;
  for (let t = 1; t <= top; t++) left[t] = known ? (own[t] ?? 0) : t === top ? 1 : 0;
  const takes: Record<number, number> = {};
  let carry = 0;
  for (let t = top; t >= 2; t--) {
    let standing = 0;
    for (let s = t; s <= top; s++) standing += left[s];
    const want = (shares[t] ?? 0) + carry;
    const take = standing > 0 ? Math.min(1, want / standing) : 0;
    takes[t] = take;
    carry = Math.max(0, want - take * standing);
    for (let s = t; s <= top; s++) left[s] *= 1 - take;
  }
  takes[1] = 1;
  return takes;
}

/** The letters of a stair core (its ground, its storeys, its top): on a building of one storey its ground is a room. */
const CORE_LETTERS = new Set([...'qQkKjJ']);

/**
 * The storeys of the buildings by the universe's shares (T689, ADR-0365), on the grid of a massing just run: every building as one sees it
 * (the columns of a symbol of the layer of the buildings side by side) draws its storeys from the shares, from the seed and its first column
 * (never from the clock), and a taller one is lowered, column by column. The shares are of all the buildings, and the massing's own
 * storeys (`own`, `ownStoreys`) count: every storey from the top takes its share from the buildings at least so tall (`storeyTakes`), a
 * building goes down from its own storeys until one takes it (a borgo of many small houses and a few tall ones keeps the small, the tall
 * mostly of two storeys, rarely three). Lowered: the storeys under its top one go (the top storey, the top of its core, its roof and what
 * stands on it come down), on one storey the core's ground is a room. Never lower than an outdoor stair or a bridge
 * beside it arrives (`z` `Z` `N` at a layer: a door there), nor to one storey where a turret stands or no room letter is in the
 * program; a building whose storeys are not one on the other from the ground stays as it is. How many it lowered.
 */
export function storeysByShares(grid: Grid3, Z: number, shares: Readonly<Record<number, number>>, seed: number, own: Readonly<Record<number, number>> = {}): number {
  const { X, Y } = grid;
  const plane = X * Y;
  const name = (x: number, y: number, z: number) => symbolName(grid.alphabet[grid.cells[x + y * X + z * plane]]);
  const air = grid.alphabet.indexOf('A') >= 0 ? grid.alphabet.indexOf('A') : grid.alphabet.indexOf('.');
  const room = grid.alphabet.indexOf('H');
  if (air < 0) return 0;
  const bySymbol = new Map<string, Array<{ x: number; y: number }>>();
  for (let y = 0; y < Y; y++)
    for (let x = 0; x < X; x++) {
      const sym = name(x, y, Z);
      if (!sym.startsWith('#') || Number(sym.slice(1)) < FIRST_BUILDING_SYMBOL) continue;
      let list = bySymbol.get(sym);
      if (!list) bySymbol.set(sym, (list = []));
      list.push({ x, y });
    }
  type Part = { part: Array<{ x: number; y: number }>; height: Map<number, number>; tall: number; least: number; even: boolean };
  const parts: Part[] = [];
  for (const columns of bySymbol.values())
    for (const part of apartColumns(columns)) {
      const own = new Set(part.map((c) => c.x + c.y * X));
      const height = new Map<number, number>();
      let tall = 0, least = 1, even = true;
      for (const c of part) {
        let n = 0;
        while (n < Z && STOREY_LETTERS.has(name(c.x, c.y, n))) n++;
        for (let z = n; z < Z; z++) if (STOREY_LETTERS.has(name(c.x, c.y, z))) even = false;
        height.set(c.x + c.y * X, n);
        tall = Math.max(tall, n);
        for (let z = 0; z < Z; z++) {
          const ch = name(c.x, c.y, z);
          if (ch === 'T' || ch === 'V' || (room < 0 && CORE_LETTERS.has(ch))) least = Math.max(least, 2);
        }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const x = c.x + dx, y = c.y + dy;
          if (x < 0 || y < 0 || x >= X || y >= Y || own.has(x + y * X)) continue;
          for (let z = 0; z < Z; z++) if ('zZN'.includes(name(x, y, z))) least = Math.max(least, z + 1);
        }
      }
      parts.push({ part, height, tall, least, even });
    }
  const takes = storeyTakes(shares, own);
  let lowered = 0;
  for (const { part, height, tall, least, even } of parts) {
    if (!even || tall < 2) continue;
    const first = part.reduce((a, c) => (c.y < a.y || (c.y === a.y && c.x < a.x) ? c : a));
    // Down from its own storeys until one takes it, by one draw (the rest of the point at every storey it passes).
    let at = hash32(seed, 6890, first.x, first.y) / 2 ** 32;
    let drawn = 1;
    for (let t = tall; t >= 2; t--) {
      const take = takes[t] ?? 0;
      if (at < take) {
        drawn = t;
        break;
      }
      at = take < 1 ? (at - take) / (1 - take) : 0;
    }
    const want = Math.max(least, drawn);
    if (want >= tall) continue;
    lowered++;
    for (const c of part) {
      const n = height.get(c.x + c.y * X)!;
      const cut = n - want;
      if (cut <= 0) continue;
      const at = (z: number) => c.x + c.y * X + z * plane;
      for (let z = Math.max(1, want - 1); z < Z - cut; z++) grid.cells[at(z)] = grid.cells[at(z + cut)];
      for (let z = Z - cut; z < Z; z++) grid.cells[at(z)] = air;
      if (want === 1 && CORE_LETTERS.has(name(c.x, c.y, 0))) grid.cells[at(0)] = room;
    }
  }
  return lowered;
}

// ---------------------------------------------------------------- the attics (T728, C6)

/**
 * What an attic keeps (T728): the storeys a building has at least (the attic over a whole storey), the room bays its storey keeps in every
 * part of it (a home: a kitchen, a bathroom and a bedroom, a bay each).
 */
export const ATTIC = { storeys: 2, rooms: 3 } as const;

/** The letters of a landing of a stair core and of its flights on a storey or at its top. */
const LANDING = new Set([...'kj']);
const FLIGHTS = new Set([...'KJ']);

/**
 * The attics of a massing just run (T728, C6 of docs/design/catena-delle-scale.md § 4.8; the author's D7 B of T680), on its grid, after the
 * universe's storeys: every building as one sees it of `ATTIC.storeys` or more, whose storeys stand one on the other from the ground, draws
 * from the share (from the seed and its first column, never the clock) whether its top storey is an attic. Then the rooms of its top storey
 * that give onto the street on one side (the side with most of them: else a yard, a garden) become a terrace `R`, the air over them: the
 * home of the top storey has the terrace before it, and the plan gives it its door (the French window of the pool, `terrace`). Never the
 * room before a landing of the stair, one beside an outdoor stair, a bridge or the turret; and only where what stays of the top storey is in
 * parts of `ATTIC.rooms` room bays at least, each beside a landing on a side away from its flights (so its door from the stair is there,
 * and `mendWays` lowers nothing). How many storeys a building has never changes: the storeys' shares stay as they were drawn. How many attics.
 */
export function setBackAttics(grid: Grid3, Z: number, share: number, seed: number): number {
  const { X, Y } = grid;
  const plane = X * Y;
  const name = (x: number, y: number, z: number) => {
    if (x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z > Z) return 'A';
    const ch = symbolName(grid.alphabet[grid.cells[x + y * X + z * plane]]);
    return ch === '.' ? 'A' : ch;
  };
  const terrace = grid.alphabet.indexOf('R');
  const air = grid.alphabet.indexOf('A') >= 0 ? grid.alphabet.indexOf('A') : grid.alphabet.indexOf('.');
  if (terrace < 0 || air < 0 || share <= 0) return 0;
  const bySymbol = new Map<string, Array<{ x: number; y: number }>>();
  for (let y = 0; y < Y; y++)
    for (let x = 0; x < X; x++) {
      const sym = name(x, y, Z);
      if (!sym.startsWith('#') || Number(sym.slice(1)) < FIRST_BUILDING_SYMBOL) continue;
      let list = bySymbol.get(sym);
      if (!list) bySymbol.set(sym, (list = []));
      list.push({ x, y });
    }
  const D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
  let made = 0;
  for (const columns of bySymbol.values())
    for (const part of apartColumns(columns)) {
      const own = new Set(part.map((c) => c.x + c.y * X));
      const height = new Map<number, number>();
      let tall = 0, even = true;
      for (const c of part) {
        let n = 0;
        while (n < Z && STOREY_LETTERS.has(name(c.x, c.y, n))) n++;
        for (let z = n; z < Z; z++) if (STOREY_LETTERS.has(name(c.x, c.y, z))) even = false;
        height.set(c.x + c.y * X, n);
        tall = Math.max(tall, n);
      }
      if (!even || tall < ATTIC.storeys) continue;
      const first = part.reduce((a, c) => (c.y < a.y || (c.y === a.y && c.x < a.x) ? c : a));
      if (hash32(seed, 7281, first.x, first.y) / 2 ** 32 >= share) continue;
      const t = tall - 1;
      const top = part.filter((c) => height.get(c.x + c.y * X) === tall);
      const rooms = top.filter((c) => name(c.x, c.y, t) === 'B' && 'RF'.includes(name(c.x, c.y, t + 1)));
      // The landings of the top storey and the bay before each (in the line of the core, away from its flights): that room stays.
      const landings: Array<{ x: number; y: number; flights: number }> = [];
      const kept = new Set<number>();
      for (const c of top) {
        if (!LANDING.has(name(c.x, c.y, t))) continue;
        const f = D4.findIndex(([dx, dy]) => own.has(c.x + dx + (c.y + dy) * X) && FLIGHTS.has(name(c.x + dx, c.y + dy, t)));
        landings.push({ x: c.x, y: c.y, flights: f });
        if (f >= 0) kept.add(c.x - D4[f][0] + (c.y - D4[f][1]) * X);
      }
      if (!landings.length) continue;
      // What a room may not leave: an outdoor stair, a bridge or the turret beside it, at its storey or over it.
      const tied = (c: { x: number; y: number }) => D4.some(([dx, dy]) => [t, t + 1].some((z) => 'zZNTV'.includes(name(c.x + dx, c.y + dy, z))));
      // The side it is set back from: the one with most rooms onto the street (twice), else onto a yard or a garden, the air over it.
      const facing = (c: { x: number; y: number }, d: number): number => {
        const nx = c.x + D4[d][0], ny = c.y + D4[d][1];
        if (own.has(nx + ny * X) || name(nx, ny, t) !== 'A') return 0;
        for (let z = 1; z < t; z++) if (name(nx, ny, z) !== 'A') return 0;
        const g = name(nx, ny, 0);
        return g === 'S' ? 2 : g === 'Y' || g === 'G' ? 1 : 0;
      };
      let side = -1, best = 0;
      for (let d = 0; d < 4; d++) {
        const score = rooms.reduce((n, c) => n + facing(c, d), 0);
        if (score > best) (best = score), (side = d);
      }
      if (side < 0) continue;
      // What stays of the top storey must hold: parts of rooms beside a landing, away from its flights, of a home's bays at least.
      const holds = (back: ReadonlySet<number>): boolean => {
        const stays = rooms.filter((c) => !back.has(c.x + c.y * X));
        if (stays.length < ATTIC.rooms) return false;
        const left = new Set(stays.map((c) => c.x + c.y * X));
        const seen = new Set<number>();
        for (const c of stays) {
          const k0 = c.x + c.y * X;
          if (seen.has(k0)) continue;
          const group: number[] = [k0];
          seen.add(k0);
          for (let i = 0; i < group.length; i++) {
            const gx = group[i] % X, gy = Math.floor(group[i] / X);
            for (const [dx, dy] of D4) {
              const k = gx + dx + (gy + dy) * X;
              if (left.has(k) && !seen.has(k)) seen.add(k), group.push(k);
            }
          }
          const reached = group.some((k) =>
            landings.some((l) => {
              const dx = (k % X) - l.x, dy = Math.floor(k / X) - l.y;
              if (Math.abs(dx) + Math.abs(dy) !== 1) return false;
              return l.flights < 0 || D4[l.flights][0] !== dx || D4[l.flights][1] !== dy;
            }),
          );
          if (group.length < ATTIC.rooms || !reached) return false;
        }
        return true;
      };
      // The rooms onto that side, the ends of the front first (the fewest rooms beside them), set back one by one while what stays holds.
      const around = (c: { x: number; y: number }) => D4.filter(([dx, dy]) => rooms.some((r) => r.x === c.x + dx && r.y === c.y + dy)).length;
      const front = rooms.filter((c) => facing(c, side) > 0 && !kept.has(c.x + c.y * X) && !tied(c)).sort((a, b) => around(a) - around(b) || a.y - b.y || a.x - b.x);
      const back = new Set<number>();
      for (const c of front) {
        back.add(c.x + c.y * X);
        if (!holds(back)) back.delete(c.x + c.y * X);
      }
      if (!back.size) continue;
      for (const k of back) {
        const x = k % X, y = Math.floor(k / X);
        grid.cells[x + y * X + t * plane] = terrace;
        for (let z = t + 1; z < Z; z++) grid.cells[x + y * X + z * plane] = air;
      }
      made++;
    }
  return made;
}

// ---------------------------------------------------------------- the buildings too small to live in (T721, TM5)

/** The bays of a building's ground a floor is made of (T721): rooms, porticoes and pilotis, the stair core: its covered floor. */
const COVERED_GROUND = new Set([...'HPqQ']);
/** The bays of a building's ground a room of another may open onto (T721): a room, a portico. */
const OPEN_GROUND = new Set([...'HP']);

/**
 * The buildings of a complex and their ground (T721, TM5 of docs/design/taglia-minima-abitabile.md; ADR-0380): a building one lives in has on
 * its ground a square of `side` × `side` covered bays (4 × 4 tiles: a bay is 2 tiles with its walls on its edges, and a floor 3 tiles wide,
 * `HABITABLE`, needs two); an **annex**, a building of one bay (a storeroom, a shed, a garage, a dressing room: the author's of 15/12 to D6 of
 * T700), is never lived in and is rare: at most `annexShare` of the buildings one lives in (one for every three), `annexLeast` at least.
 */
export const SMALL_BUILDINGS = { side: 2, annexShare: 1 / 3, annexLeast: 1 } as const;

/** The annexes a complex keeps with `lived` buildings one lives in (T721). */
export const annexCap = (lived: number): number => Math.max(SMALL_BUILDINGS.annexLeast, Math.floor(lived * SMALL_BUILDINGS.annexShare));

/** What the kernel made of the small buildings of a massing at a seed (`smallBuildings`, T721). */
export interface SmallRun {
  /** The buildings as one sees them before: how many, how many without the square of covered bays, how many of one bay. */
  before: { buildings: number; small: number; single: number };
  /** Bays of small buildings joined to a building beside them (the inner wall open: a room extended), or to one another into one that has the square. */
  merged: number;
  /** The columns of the annexes (x + y·X): a bay each. */
  annexes: number[];
  /** Bays of small buildings that became open ground: a paved terrace on the ground, where one walks. */
  terraces: number;
  /**
   * The inner walls to open on the ground (`c·4 + d`, the column and the side as the wave counts them, `DX` `DY`): between a room of a small
   * building joined and a room of the one it joined, on both sides; after the wave the kernel dresses the two bays again with a passage
   * inside where the set allows it (`openWalls`), so the room extends.
   */
  opened: number[];
}

/** Whether a set of columns (x + y·X) holds a square of `side` × `side`. */
function holdsSquare(cells: ReadonlySet<number>, X: number, side: number): boolean {
  for (const c of cells) {
    const x = c % X, y = Math.floor(c / X);
    let all = true;
    for (let j = 0; j < side && all; j++) for (let i = 0; i < side && all; i++) all = cells.has(x + i + (y + j) * X);
    if (all) return true;
  }
  return false;
}

/**
 * The small buildings of a massing just run (T721, TM5; the author's of 15/12 to D6 of T700), on its grid, before the universe's storeys
 * (`storeysByShares`): every building as one sees it (the columns of a symbol of the layer of the buildings side by side) without a square of
 * 2 × 2 covered bays on its ground (`SMALL_BUILDINGS`) is
 * 1. **joined** to the small ones beside it, where together they hold the square (the fewest of them: as many buildings as can be, the lot of
 *    a place is a small quarter); else to a building beside it that has one, where a room or a portico of the small one meets a room or a
 *    portico of the other (the one it meets most, the smallest of those): the symbol of the other, its columns with their storeys (a low roof
 *    beside the other's storey a terrace where a door leads), the inner walls between their rooms in `opened`; again, until nothing changes;
 * 2. else an **annex**, if it is of one bay (a room or a portico) and the complex has fewer than `annexCap` of the buildings one lives in;
 *    a building one bay wide and longer keeps, while there is room among the annexes, one room of it as an annex of one storey;
 * 3. else, and what an annex does not keep, **open ground**: a paved terrace on the ground (`Y`, where a body walks; the garden or the street
 *    where the program has no yard), the air above, a bridge that reached it gone.
 * By the order of the columns, never the clock: pure and stable. What it did. `apart` (T837): the symbols (from `FIRST_BUILDING_SYMBOL`) of the
 * buildings the rule does not look at, a wall round a court with its towers: never small, never a host.
 */
export function smallBuildings(grid: Grid3, Z: number, apart?: (symbol: number) => boolean): SmallRun {
  const { X, Y } = grid;
  const plane = X * Y;
  const name = (x: number, y: number, z: number) => symbolName(grid.alphabet[grid.cells[x + y * X + z * plane]]);
  const letter = (c: number, z: number) => {
    const n = name(c % X, Math.floor(c / X), z);
    return n === '.' ? 'A' : n;
  };
  const code = (ch: string) => grid.alphabet.indexOf(ch);
  const air = code('A') >= 0 ? code('A') : code('.');
  const ground = [code('Y'), code('G'), code('S')].find((i) => i >= 0) ?? -1;
  const out: SmallRun = { before: { buildings: 0, small: 0, single: 0 }, merged: 0, annexes: [], terraces: 0, opened: [] };
  if (air < 0 || ground < 0) return out;
  type Part = { cols: number[]; covered: Set<number>; symbol: number; lived: boolean; gone: boolean };
  const bySymbol = new Map<number, Array<{ x: number; y: number }>>();
  for (let y = 0; y < Y; y++)
    for (let x = 0; x < X; x++) {
      const sym = name(x, y, Z);
      if (!sym.startsWith('#') || Number(sym.slice(1)) < FIRST_BUILDING_SYMBOL || apart?.(Number(sym.slice(1)) - FIRST_BUILDING_SYMBOL)) continue;
      const v = grid.cells[x + y * X + Z * plane];
      let list = bySymbol.get(v);
      if (!list) bySymbol.set(v, (list = []));
      list.push({ x, y });
    }
  const parts: Part[] = [];
  for (const [symbol, columns] of bySymbol)
    for (const part of apartColumns(columns)) {
      const cols = part.map((c) => c.x + c.y * X);
      const covered = new Set(cols.filter((c) => COVERED_GROUND.has(letter(c, 0))));
      parts.push({ cols, covered, symbol, lived: holdsSquare(covered, X, SMALL_BUILDINGS.side), gone: false });
    }
  parts.sort((a, b) => Math.min(...a.cols) - Math.min(...b.cols));
  out.before = { buildings: parts.length, small: parts.filter((p) => !p.lived).length, single: parts.filter((p) => !p.lived && p.cols.length === 1).length };
  if (!out.before.small) return out;
  const owner = new Int32Array(plane).fill(-1);
  parts.forEach((p, i) => p.cols.forEach((c) => (owner[c] = i)));
  /** The parts beside part i where a room or a portico of it meets a room or a portico of theirs. */
  const meeting = (i: number): number[] => {
    const near = new Set<number>();
    for (const c of parts[i].cols) {
      if (!OPEN_GROUND.has(letter(c, 0))) continue;
      const x = c % X, y = Math.floor(c / X);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= X || ny >= Y) continue;
        const j = owner[nx + ny * X];
        if (j >= 0 && j !== i && !parts[j].gone && OPEN_GROUND.has(letter(nx + ny * X, 0))) near.add(j);
      }
    }
    return [...near].sort((a, b) => a - b);
  };
  const join = (from: number, into: number) => {
    const a = parts[from], b = parts[into];
    // The inner walls between its rooms and the rooms of the building it joins, on the ground: opened (the room extends).
    for (const c of a.cols) {
      if (letter(c, 0) !== 'H') continue;
      const x = c % X, y = Math.floor(c / X);
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d], ny = y + DY[d];
        if (nx < 0 || ny < 0 || nx >= X || ny >= Y || owner[nx + ny * X] !== into || letter(nx + ny * X, 0) !== 'H') continue;
        out.opened.push(c * 4 + d, (nx + ny * X) * 4 + ((d + 2) % 4));
      }
    }
    for (const c of a.cols) {
      grid.cells[c + Z * plane] = b.symbol;
      owner[c] = into;
      b.cols.push(c);
    }
    for (const c of a.covered) b.covered.add(c);
    b.lived = holdsSquare(b.covered, X, SMALL_BUILDINGS.side);
    out.merged += a.cols.length;
    a.gone = true;
  };
  /** How many rooms and porticoes of part i meet rooms and porticoes of part j. */
  const contact = (i: number, j: number): number => {
    let n = 0;
    for (const c of parts[i].cols) {
      if (!OPEN_GROUND.has(letter(c, 0))) continue;
      const x = c % X, y = Math.floor(c / X);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < X && ny < Y && owner[nx + ny * X] === j && OPEN_GROUND.has(letter(nx + ny * X, 0))) n++;
      }
    }
    return n;
  };
  /** The fewest small buildings beside part i that, joined to it, hold the square (one at a time, the first that makes it, else the largest); none. */
  const grow = (i: number): number[] | undefined => {
    const group = [i];
    let covered = new Set(parts[i].covered);
    for (let k = 0; k < 4; k++) {
      const near = [...new Set(group.flatMap(meeting))].filter((j) => !parts[j].lived && !group.includes(j)).sort((a, b) => a - b);
      if (!near.length) return undefined;
      const fits = near.find((j) => holdsSquare(new Set([...covered, ...parts[j].covered]), X, SMALL_BUILDINGS.side));
      const j = fits ?? near.reduce((a, b) => (parts[b].covered.size > parts[a].covered.size ? b : a));
      group.push(j);
      covered = new Set([...covered, ...parts[j].covered]);
      if (fits !== undefined) return group;
    }
    return undefined;
  };
  for (let changed = true; changed; ) {
    changed = false;
    // Small buildings side by side that together hold the square: one building, the fewest of them (as many buildings as can be).
    parts.forEach((p, i) => {
      if (p.lived || p.gone) return;
      const group = grow(i);
      if (!group) return;
      const host = group.reduce((a, b) => (parts[b].covered.size > parts[a].covered.size ? b : a));
      for (const j of group) if (j !== host) join(j, host);
      changed = true;
    });
    if (changed) continue;
    // A small building beside one that has the square: joined to the one it meets most (the inner wall open), the smallest of those.
    parts.forEach((p, i) => {
      if (p.lived || p.gone) return;
      const hosts = meeting(i).filter((j) => parts[j].lived);
      if (!hosts.length) return;
      const host = hosts.reduce((a, b) => {
        const ca = contact(i, a), cb = contact(i, b);
        return cb > ca || (cb === ca && parts[b].covered.size < parts[a].covered.size) ? b : a;
      });
      join(i, host);
      changed = true;
    });
  }
  /** A column to open ground: the paved terrace on the ground, the air above, and a bridge that reached it. */
  const clear = (c: number, from = 0) => {
    const x = c % X, y = Math.floor(c / X);
    for (let z = from; z < Z; z++) {
      grid.cells[c + z * plane] = z === 0 ? ground : air;
      if (z > 0)
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < X && ny < Y && name(nx, ny, z) === 'N') grid.cells[nx + ny * X + z * plane] = air;
        }
    }
    if (from === 0) grid.cells[c + Z * plane] = air;
  };
  /** A column of an annex to one storey: what roofed its top storey comes down over its ground. */
  const lower = (c: number) => {
    let n = 0;
    while (n < Z && STOREY_LETTERS.has(letter(c, n))) n++;
    if (n <= 1) return;
    const top = n < Z ? letter(c, n) : '';
    const roof = top === 'R' || top === 'F' ? code(top) : code('F') >= 0 ? code('F') : code('R');
    clear(c, 1);
    if (roof >= 0 && Z > 1) grid.cells[c + plane] = roof;
  };
  const lived = parts.filter((p) => !p.gone && p.lived).length;
  const cap = annexCap(lived);
  const small = parts.filter((p) => !p.gone && !p.lived);
  // The buildings of one bay first: they are annexes as they are; then one room of a narrow one, while there is room.
  for (const p of [...small.filter((q) => q.cols.length === 1), ...small.filter((q) => q.cols.length > 1)]) {
    const keep = out.annexes.length < cap ? [...p.cols].sort((a, b) => a - b).find((c) => OPEN_GROUND.has(letter(c, 0))) : undefined;
    for (const c of p.cols) {
      if (c === keep) continue;
      clear(c);
      out.terraces++;
    }
    if (keep !== undefined) {
      lower(keep);
      out.annexes.push(keep);
    }
    p.gone = true;
  }
  return out;
}

/**
 * The buildings of a massing in a quarter (T595): every building as one sees it its own (the columns of one symbol side by side), in the order
 * of its first column, with the typology the quarter draws for it (`quarterTypologies`).
 */
function quarterBuildings(mod: ComplexModule, m: MassingSpec, xml: string, q: Pick<QuarterSpec, 'typologies'>, drawn: readonly ComplexBuilding[], drew: ReadonlyMap<ComplexBuilding, { k: number; h: number }>, X: number, Y: number, seed: number, storeysAt: (x: number, y: number) => number): { buildings: ComplexBuilding[]; bmap: Int32Array } {
  const parts: Array<DrawnPart & { cols: ComplexBuilding['columns'] }> = [];
  for (const b of drawn) {
    const d = drew.get(b)!;
    for (const part of apartColumns(b.columns)) parts.push({ columns: part, cols: part, k: d.k, h: d.h, storeys: Math.max(0, ...part.map((c) => storeysAt(c.x, c.y))) });
  }
  const firstOf = (p: { columns: Array<{ x: number; y: number }> }) => p.columns.reduce((n, c) => Math.min(n, c.x + c.y * X), Infinity);
  parts.sort((a, b) => firstOf(a) - firstOf(b));
  const ks = quarterTypologies(mod, m, xml, q, parts, X, Y, seed);
  const bmap = new Int32Array(X * Y).fill(-1);
  const buildings = parts.map((p, index): ComplexBuilding => {
    for (const c of p.cols) bmap[c.x + c.y * X] = index;
    const xs = p.cols.map((c) => c.x), ys = p.cols.map((c) => c.y);
    return { index, typology: mod.typologies[ks[index]], columns: p.cols, storeys: Math.max(0, ...p.cols.map((c) => c.top)), box: { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) } };
  });
  return { buildings, bmap };
}

/** The columns of a building side by side, part by part (two houses apart with one symbol are two). */
export function apartColumns<C extends { x: number; y: number }>(columns: readonly C[]): C[][] {
  const left = new Map(columns.map((c) => [`${c.x},${c.y}`, c]));
  const out: C[][] = [];
  for (const start of columns) {
    if (!left.has(`${start.x},${start.y}`)) continue;
    const part: C[] = [];
    const stack = [start];
    left.delete(`${start.x},${start.y}`);
    while (stack.length) {
      const c = stack.pop()!;
      part.push(c);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const key = `${c.x + dx},${c.y + dy}`;
        const n = left.get(key);
        if (n) left.delete(key), stack.push(n);
      }
    }
    out.push(part.sort((a, b) => a.y - b.y || a.x - b.x));
  }
  return out;
}

// ---------------------------------------------------------------- the wave and the stitching

/** The ceilings of a complex's wave: the world's (`WORLD_NODE_LIMITS` of the validator), the engine's tries. */
export const COMPLEX_WAVE = { cells: 32_768, bytes: 32 * 2 ** 20, patterns: 1024, tries: 100 } as const;

/** The wave of a massing with its masks: the engine's solver, the bans of every bay in the order of the cells, the generator from the seed. */
export function weave(set: BrickSet, masks: Masks, X: number, Y: number, Z: number, seed: number, deadline = 20_000): { at?: Int32Array; tries: number; ms: number; why?: string } {
  const t0 = performance.now();
  const P = set.patterns.length;
  if (X * Y * Z > COMPLEX_WAVE.cells || P > COMPLEX_WAVE.patterns || waveBytes(X * Y * Z, P, 6, false) > COMPLEX_WAVE.bytes) return { tries: 0, ms: 0, why: 'oltre i tetti del mondo' };
  const solver = new WfcSolver({ MX: X, MY: Y, MZ: Z, weights: set.weights, propagator: set.propagator, periodic: false, shannon: false });
  for (let i = 0; i < X * Y * Z; i++) {
    const mask = masks.at[i];
    for (let t = 0; t < P; t++) if (!mask[t] && solver.allows(i, t)) solver.ban(i, t);
  }
  const now = () => performance.now();
  const out = solver.solve(new Rng(seed), COMPLEX_WAVE.tries, now() + deadline, now);
  return { ...(out.observed ? { at: out.observed } : {}), tries: out.observed ? out.tries + 1 : out.tries, ms: now() - t0, ...(out.why ? { why: out.why } : out.late ? { why: 'fuori tempo' } : {}) };
}

/** The bays a body may come from: the walkable bays of the ground on the streets and on the ring around the grid (the place around). */
export function fabricSources(f: Fabric, m: ComplexMassing): number[] {
  const out: number[] = [];
  for (let y = 0; y < f.Y; y++)
    for (let x = 0; x < f.X; x++) {
      const ring = x === 0 || y === 0 || x === f.X - 1 || y === f.Y - 1;
      if ((ring || m.letter(x, y, 0) === 'S') && walkable(f.set.patterns[f.at[x + y * f.X]])) out.push(x + y * f.X);
    }
  return out;
}

/**
 * What rule 10 wants reached in a complex: rooms, corridors, stairs, cores, the turret, and the terraces (`R`: lived in, where a stair leads);
 * the slab of a pitched roof (`F`) is not a place one goes.
 */
export const wantedBay = (m: ComplexMassing) => (p: Pattern, i: number, X: number, Y: number): boolean => {
  if (['room', 'corridor', 'stair', 'core', 'turret'].includes(p.brick.family)) return true;
  if (p.brick.family !== 'roof') return false;
  return m.letter(i % X, Math.floor(i / X) % Y, Math.floor(i / (X * Y))) === 'R';
};

/** The families of the open bays (T697): a street or a lane, a yard or a garden, a portico. */
export const OPEN_FAMILIES: ReadonlySet<string> = new Set(['street', 'yard', 'portico']);

/** An open bay of the ground (T697): what a person of the world walks into from outside, and the stitching reaches as it reaches a room. */
export const openGround = (p: Pattern, i: number, X: number, Y: number): boolean => i < X * Y && OPEN_FAMILIES.has(p.brick.family) && walkable(p);

/**
 * The dressings a bay may take again (T543's stitching; T721's walls): the patterns of a bay of one cell that its mask allows, of its family, with
 * a passage or a door on side d, that meet every neighbour but `skip` and lose none of its passages; the brick it has first, then by weight.
 */
function dressingsOf(f: Fabric, masks: Masks): (i: number, d: number, skip: number) => Pattern[] {
  const { X, Y, Z, at, set } = f;
  const P = set.patterns;
  const index = (x: number, y: number, z: number) => (x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z >= Z ? -1 : x + y * X + z * X * Y);
  return (i, d, skip) => {
    const p = P[at[i]];
    if (p.brick.size.some((n) => n !== 1)) return [];
    const x = i % X, y = Math.floor(i / X) % Y, z = Math.floor(i / (X * Y));
    const mask = masks.at[i];
    const out: Pattern[] = [];
    for (const q of P) {
      if (!mask[q.index] || q.brick.family !== p.brick.family || q.brick.size.some((n) => n !== 1)) continue;
      if (q.faces[d].k !== 'P' && q.faces[d].k !== 'D') continue;
      let ok = true;
      for (let e = 0; e < 6 && ok; e++) {
        const j = index(x + DX[e], y + DY[e], z + DZ[e]);
        if (j < 0 || j === skip) continue;
        const n = P[at[j]];
        ok = e < 4 ? sidesMeet(q.faces[e], n.faces[(e + 2) % 4]) : e === 4 ? stacks(q.faces[4], n.faces[5], !!n.brick.spans) : stacks(n.faces[4], q.faces[5], !!q.brick.spans);
        if (ok && e < 4 && goes(p, n, e)) ok = goes(q, n, e);
      }
      if (ok) out.push(q);
    }
    return out.sort((a, b) => (b.brick === p.brick ? 1 : 0) - (a.brick === p.brick ? 1 : 0) || b.weight - a.weight || a.index - b.index);
  };
}

/** Whether side d of a pattern is a passage inside a building (an open side between two bays of one room). */
const openInside = (p: Pattern, d: number): boolean => {
  const f = p.faces[d];
  return f.k === 'P' && f.io === 'i';
};

/**
 * The inner walls of the small buildings joined (T721, `SmallRun.opened`), after the wave: where a room of the ground meets a room of the building
 * it joined and the wave left a wall between them, the two bays are dressed again (as the stitching does, `dressingsOf`: their masks, their
 * family, every other neighbour met, no passage lost) with an open side inside toward each other, so they are one room (`fabricRooms`); where the
 * set has no such pair, the wall stays (the room has its own door). In place on `f.at`; how many walls it opened.
 */
export function openWalls(f: Fabric, masks: Masks, opened: readonly number[]): number {
  const { X, Y, at, set } = f;
  const P = set.patterns;
  const dressings = dressingsOf(f, masks);
  let n = 0;
  for (const code of opened) {
    const c = Math.floor(code / 4), d = code % 4;
    const x = c % X, y = Math.floor(c / X);
    const nx = x + DX[d], ny = y + DY[d];
    if (nx < 0 || ny < 0 || nx >= X || ny >= Y) continue;
    const i = c, j = nx + ny * X, od = (d + 2) % 4;
    const pa = P[at[i]], pb = P[at[j]];
    if (pa.brick.family !== 'room' || pb.brick.family !== 'room') continue;
    if (openInside(pa, d) && openInside(pb, od)) continue;
    const sidesA = [...(openInside(pa, d) ? [pa] : []), ...dressings(i, d, j).filter((q) => openInside(q, d))];
    const sidesB = [...(openInside(pb, od) ? [pb] : []), ...dressings(j, od, i).filter((q) => openInside(q, od))];
    found: for (const qa of sidesA)
      for (const qb of sidesB) {
        if (!sidesMeet(qa.faces[d], qb.faces[od]) || !goes(qa, qb, d)) continue;
        at[i] = qa.index;
        at[j] = qb.index;
        n++;
        break found;
      }
  }
  return n;
}

/**
 * T543's stitching with the kernel's masks: where a wanted bay is not reached and a reached one stands beside it, the two bays are dressed
 * again with patterns their masks allow, of the same family, that meet every neighbour and lose no passage, with a passage there. The masks
 * hold the party walls: the stitching never opens a building onto another. In place on `f.at`.
 */
export function stitch(f: Fabric, masks: Masks, sources: readonly number[], wanted: (p: Pattern, i: number) => boolean, rounds = 4000): { opened: number; lost: number } {
  const { X, Y, Z, at, set } = f;
  const P = set.patterns;
  const index = (x: number, y: number, z: number) => (x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z >= Z ? -1 : x + y * X + z * X * Y);
  const dressings = dressingsOf(f, masks);
  let opened = 0;
  const seen = reachedBays(f, sources);
  const flood = (start: number) => {
    const stack = [start];
    seen[start] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % X, y = Math.floor(i / X) % Y, z = Math.floor(i / (X * Y));
      for (let e = 0; e < 6; e++) {
        const j = index(x + DX[e], y + DY[e], z + DZ[e]);
        if (j < 0 || seen[j] || !goes(P[at[i]], P[at[j]], e)) continue;
        seen[j] = 1;
        stack.push(j);
      }
    }
  };
  for (let round = 0; round < rounds; round++) {
    let done = false;
    outer: for (let z = 0; z < Z; z++)
      for (let y = 0; y < Y; y++)
        for (let x = 0; x < X; x++) {
          const i = x + y * X + z * X * Y;
          const pb = P[at[i]];
          if (seen[i] || !walkable(pb) || !wanted(pb, i)) continue;
          for (let d = 0; d < 4; d++) {
            const j = index(x + DX[d], y + DY[d], z);
            if (j < 0 || !seen[j]) continue;
            const pa = P[at[j]];
            const od = (d + 2) % 4;
            if (!walkable(pa) || goes(pa, pb, od)) continue;
            const sidesA = pa.faces[od].k === 'P' || pa.faces[od].k === 'D' ? [pa, ...dressings(j, od, i)] : dressings(j, od, i);
            if (!sidesA.length) continue;
            const sidesB = pb.faces[d].k === 'P' || pb.faces[d].k === 'D' ? [pb, ...dressings(i, d, j)] : dressings(i, d, j);
            for (const qa of sidesA)
              for (const qb of sidesB) {
                if (!sidesMeet(qa.faces[od], qb.faces[d]) || !goes(qa, qb, od)) continue;
                at[j] = qa.index;
                at[i] = qb.index;
                opened += (qa !== pa ? 1 : 0) + (qb !== pb ? 1 : 0);
                flood(i);
                done = true;
                break outer;
              }
          }
        }
    if (!done) break;
  }
  const after = reachedBays(f, sources);
  let lost = 0;
  for (let i = 0; i < at.length; i++) if (!after[i] && walkable(P[at[i]]) && wanted(P[at[i]], i)) lost++;
  return { opened, lost };
}

// ---------------------------------------------------------------- the voxels, in the buildings' palettes

/**
 * The letters of a complex's voxels: one engine character (a numbered symbol) for every colour the complex uses, with its name and colour,
 * at most 255 (the engine's cells are bytes): the shared ones, the outside's, and for every typology in play its own materials.
 */
export class Colours {
  readonly alphabet: string[] = ['.'];
  readonly palette: Record<string, PaletteEntry> = {};
  private byKey = new Map<string, number>();
  code(key: string, name: string, color: string): number {
    let i = this.byKey.get(key);
    if (i !== undefined) return i;
    i = this.alphabet.length;
    if (i > 255) throw new Error('più di 255 colori in un complesso');
    const ch = numberedSymbol(10 + i);
    this.alphabet.push(ch);
    this.palette[ch] = { name, color: `#${color.replace('#', '')}` };
    this.byKey.set(key, i);
    return i;
  }
  /** The letter of a colour of a thing of the universe (T834), with its light and its glass: one a look. */
  look(l: PropLook): number {
    const i = this.code(`prop:${l.color}|${l.glow ? 1 : 0}|${l.alpha ?? 1}`, 'arredo', l.color);
    const e = this.palette[this.alphabet[i]];
    if (l.glow) e.glow = true;
    if (l.alpha !== undefined) e.alpha = l.alpha;
    return i;
  }
  /**
   * The code of a colour, or past the 255 letters the nearest one the complex has (T697): what dresses a complex (its facades, its roofs)
   * never takes away what stands under it (before, a block of `neapolis` filled the letters with its facades and lost its underground).
   */
  near(key: string, name: string, color: string): number {
    const i = this.byKey.get(key);
    if (i !== undefined) return i;
    if (this.alphabet.length <= 255) return this.code(key, name, color);
    let best = 1, bestDist = Infinity;
    for (let c = 1; c < this.alphabet.length; c++) {
      const e = this.palette[this.alphabet[c]];
      // Never what gives light or lets it through (T834): a wall is neither.
      if (e?.glow || e?.alpha !== undefined) continue;
      const d = colourDistance(e?.color ?? '#888888', color);
      if (d < bestDist) (best = c), (bestDist = d);
    }
    this.byKey.set(key, best);
    return best;
  }
}

/**
 * The colours of an underground in a complex's letters (T697), before the passes dress it: the railing of the mouths, the iron of the
 * manholes, every letter its dug columns hold (the keys `joinUnder` and `stackUnder` ask, no more: the furniture of a block wants the
 * rest). Where the letters are already full they are not: the joints say it, the complex stands without its underground (rule 7).
 */
export function reserveUnderColours(under: Fabric, um: UnderMassing, cols: Colours): void {
  const L = under.set.spec.letters;
  try {
    cols.code('under:Y', L.Y?.name ?? 'ringhiera', L.Y?.color ?? '4a4d52');
    cols.code('under:J', L.J?.name ?? 'ferro', L.J?.color ?? '3e4247');
    for (const i of underCodes(under, um)) {
      const ch = under.set.alphabet[i];
      cols.code(`under:${ch}`, L[ch]?.name ?? ch, L[ch]?.color ?? '888888');
    }
  } catch {
    // Full: the joints find it so.
  }
}

/** The voxels of a complex: its grid in the letters of `colours`, the building of every column of bays (-1 none). */
export interface ComplexVoxels {
  grid: Grid3;
  colours: Colours;
  bmap: Int32Array;
}

/** What a building's palette gives a part a structural letter names (`BrickLetter.own`). */
const PART: Record<string, (typeof PALETTE_KEYS)[number]> = { wall: 'wall', core: 'core', slab: 'slab', trim: 'trim', terrace: 'terrace', frame: 'frame', tread: 'wall2', pillar: 'wall2' };

/** The table from the set's codes to the complex's for a building of typology `a` (or the outside, without one). */
export function structureTable(set: BrickSet, cols: Colours, a: TypologySpec | undefined): Uint16Array {
  const out = new Uint16Array(set.alphabet.length);
  set.alphabet.forEach((ch, i) => {
    if (i === 0) return;
    const l = set.spec.letters[ch];
    const part = l?.own ? PART[l.own] : undefined;
    // The railing of a stair up to the walls, of the well of a tower (T837), is of their stone.
    if (a?.walk && ch === 'Y') out[i] = cols.code(`${a.id}:${ch}`, 'parapetto', a.palette.wall2);
    else if (part && a) out[i] = cols.code(`${a.id}:${ch}`, l.name, a.palette[part]);
    else out[i] = cols.code(`set:${ch}`, l?.name ?? ch, l?.color ?? '888888');
  });
  return out;
}

/** The complex's grid from the wave (`at`, a pattern a bay), every bay in its building's palette. */
export function assemble(set: BrickSet, m: ComplexMassing, buildings: readonly ComplexBuilding[], at: Int32Array, colours = new Colours()): ComplexVoxels {
  const X = m.X, Y = m.Y, Z = m.Z;
  const C = BAY, H = STOREY;
  const GX = X * C, GY = Y * C, GZ = Z * H;
  const cells = new Uint8Array(GX * GY * GZ);
  const bmap = new Int32Array(X * Y);
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) bmap[x + y * X] = m.building(x, y);
  const outside = structureTable(set, colours, undefined);
  const tables = buildings.map((b) => structureTable(set, colours, b.typology));
  // The wings (T837) in their own palette.
  const wings = new Map<string, Uint16Array>();
  const walls = buildings.findIndex((b) => b.typology.walk);
  for (const b of buildings) for (const t of new Set(b.looks?.values() ?? [])) if (!wings.has(t.id)) wings.set(t.id, structureTable(set, colours, t));
  for (let bz = 0; bz < Z; bz++)
    for (let by = 0; by < Y; by++)
      for (let bx = 0; bx < X; bx++) {
        const p = set.patterns[at[bx + by * X + bz * X * Y]];
        if (p.brick.family === 'air') continue;
        let b = bmap[bx + by * X];
        // An outdoor stair is of the building it climbs to (the one beside its bays); a bridge, a street, a yard the setting's.
        if (b < 0 && p.brick.family === 'xstair')
          for (let d = 0; d < 4; d++) {
            const nx = bx + DX[d], ny = by + DY[d];
            if (nx >= 0 && ny >= 0 && nx < X && ny < Y && bmap[nx + ny * X] >= 0) {
              b = bmap[nx + ny * X];
              break;
            }
          }
        // The stair up to the way on the walls (T837) is of the walls, whatever else it leans on.
        if (p.brick.family === 'xstair' && walls >= 0) b = walls;
        const wing = b >= 0 ? buildings[b].looks?.get(bx + by * X) : undefined;
        const table = b >= 0 && p.brick.family !== 'bridge' ? (wing ? wings.get(wing.id)! : tables[b]) : outside;
        const v = p.voxels.cells;
        for (let z = 0; z < H; z++)
          for (let y = 0; y < C; y++) {
            const row = bx * C + (by * C + y) * GX + (bz * H + z) * GX * GY;
            const src = y * C + z * C * C;
            for (let x = 0; x < C; x++) {
              const c = v[src + x];
              if (c) cells[row + x] = table[c];
            }
          }
      }
  return { grid: { X: GX, Y: GY, Z: GZ, cells, alphabet: colours.alphabet, log: [], epoch: 0 }, colours, bmap };
}

// ---------------------------------------------------------------- the complex

/**
 * What the builder makes, as a number: raised when a change of this file, of the two passes or of the set's reading changes the voxels of a
 * complex, so a form kept before (the page's cache on disk, ADR-0108) is made again; it is in the key of every complex's form (`formKey`).
 */
// 6 since T614: a core under the top of its stair goes down with the set's segment of a storey (`UnderCore.segment`); 7 since T635: the row
// of the metro's line fixed for the line, the seams the block's own stairs reach (`UnderMassing.own`); 8 since T645: the set's voxels of a prop
// never drawn, a model of the library by place and height in their place or nothing (`dressProps`); 9 since T697: a model leaves a way of a
// tile in a street or a lane, the stitching reaches the open bays of the ground, the proof walks on foot and with a person's body, the colours
// of the underground counted before the passes, a letter its program leaves undecided the earth; 10 since T683: a cellar grows under all its
// building (`spreadCellars`); 11 since T721: the buildings too small to live in joined to the one beside, annexes of one bay, terraces
// (`smallBuildings`); 12 since T710: the bays over a mouth's flights are no open ground for the proof (the seed it keeps may change); 13 since
// T724: the inside of every building is its plan's (complexplan.ts), dressed by the set (planfabric.ts): the rooms by their walls, the stair
// cores with the doors the plan says, no corridor cells; the massing mended where it left rooms with no way in; every bay of every storey proved;
// 14 since T725: the leaves of the doors from the pool of the library (openings.ts), the masonry of the doors and the windows by the plan's
// functions on the sheet of the facades (no window on a garage or a storeroom, the small one of a bathroom, the shop window); 15 since T726: the
// leaves leave the grid of the form, which carries them apart in both their states (`FormResult.doors`, doors.ts), and the furnishing keeps
// free what a leaf sweeps between them (`OpeningRecord.arc`); 16 since T727: the record's rooms with every function of the plan (the hall, the
// garage, the fitting rooms, the vending machines) and the plan's zones (`PlanInfo.zones`); the voxels as before; 17 since T728: the attics
// (`setBackAttics`, the top storey set back with the home's terrace), the walkable balconies (balconies.ts: the door, the slab, the railing,
// laid after the facades), a terrace's door from the first room of a home beside it that is no bathroom; 18 since T735: where the edge of its
// lot gives on a street the slab of its lane stays over a column dug under it (`openRing`: the seam of its sewer, fed by the line of the border);
// 19 since T834: the things of the universe's own list in its places, at their measure (one of three tiles in two bays), with their light and their
// glass, never under a pitched roof; what is a building (its bays, its rooms, its doors) as before, seed by seed.
export const COMPLEX_VERSION = 19;

/** The rooms of an annex (T721): storerooms, on the ground and above. */
export const ANNEX_ROOMS = { ground: ['storeroom'], upper: ['storeroom'] } as const satisfies { ground: readonly RoomUse[]; upper: readonly RoomUse[] };

/** The milliseconds a complex may take, all its seeds together (the world's longest form, `MAX_FORM_TIME`). */
export const COMPLEX_TIME = 30_000;
/**
 * Seeds past the one asked a complex tries (the next ones by 1000, `nextComplexSeed`), when the wave refuses or the walk leaves a room out
 * (D8 A); eight in all (T617, D2 A of T596): a seed of a place that does not weave takes the next that does, the same for everyone (`#semi`),
 * and past the last the form fails and the world notes the shortfall. A wave that refuses refuses at once (~0,2 s): the time is the waves'.
 */
export const COMPLEX_RETRIES = 7;

/** The seed a complex tries after `seed` (T617): by count, never by the clock, so every kernel takes the same. */
export const nextComplexSeed = (seed: number, k: number): number => (seed + 1000 * k) >>> 0;

/** What the proof of a seed found (D8 A): bays reached by the graph and by the walk, by one only, rooms of the ground left out. */
export interface ComplexProof {
  both: number;
  onlyGraph: string[];
  onlyWalk: number;
  /** Bays of rooms and corridors of a ground storey nobody reaches (rule 10: every room on the ground is reached from a door). */
  groundOut: string[];
  /**
   * Bays of rooms of the storeys above the ground where the body does not arrive (T724): asked of a complex woven on its plan, where every
   * bay of every unit has its way in (before, a bay sealed on a storey above passed the proof).
   */
  storeysOut?: string[];
  /**
   * Bays of rooms of any storey where a person of the world (`PERSON_R`) does not stand (T724), on a complex woven on its plan: who lives
   * there walks home. Measured, not asked of the seed: the wanderer's body is the proof's.
   */
  personOut?: string[];
  /**
   * Open bays of the ground (streets, lanes, yards, gardens, porticoes) a person of the world (`PERSON_R`) does not reach on foot from outside
   * (T697, V1 of docs/design/reti-su-piu-blocchi.md): a lane that a cart closes, a yard with no way in.
   */
  openOut?: string[];
  /**
   * The walkable balconies (T728) the wanderer's body does not stand on from inside its home: a door that does not open on its slab, a
   * railing that closes it. Laid ones only, on a complex woven on its plan.
   */
  balconiesOut?: string[];
  /**
   * The underground (T612), where the complex has one: the bays a body stands in that the walk reached from the street, those it did not, and
   * whether the world's cellar rule holds (every floor under the ground reached from the ground storey: without it nobody goes down).
   */
  under?: { both: number; missing: string[]; cellar: boolean };
  ms: number;
}

/** What the form of a complex says besides its voxels: for the cursor, the Narrator and the Scenografo (`FormResult.complex`). */
export interface ComplexInfo {
  setting: string;
  massing: string;
  /** The quarter of its region (T595), if it was woven in one: its buildings drew their typologies by its weights. */
  quarter?: string;
  /** The seed the complex was made at (the one asked, or a later one, D8 A). */
  seed: number;
  /** Voxels a storey (D3 A). */
  storey: number;
  /**
   * The buildings: the typology each drew, its use, its storeys, its box in bays; an annex (T721) of one bay, its rooms storerooms; the bricks of the
   * underground its cellar asked (T837, `TypologySpec.cellar`: the cells of a dungeon), which nothing of a cellar furnishes; whether it encloses
   * (`TypologySpec.walk`), its rooms in a row round a court.
   */
  buildings: Array<{ typology: string; name: string; use: BuildingUse; storeys: number; box: [number, number, number, number]; annex?: true; cellar?: string; walk?: true }>;
  /** The rooms with their function (`fabricRecord`), and the bays with their tags and props, boxes in the complex's voxels. */
  record: FabricRecord;
  /**
   * The plan of its storeys (T724, complexplan.ts), when the complex was woven on one: its units, their rooms, the doors with their type,
   * whose every terrace is. Not saved: made again the same by every kernel, as the record. Absent, the wave decided the inside (a set that
   * cannot dress a plan).
   */
  plan?: PlanInfo;
  /** The proof of the seed it was made at; `problems` if no seed passed (the best one is kept: rule 7, a complex never breaks the place). */
  proof: ComplexProof;
  problems?: string[];
  /** The props of its bays (T595, T645): how many wear a model of the library, how many stayed the set's, how many places stayed empty. */
  props?: { dressed: number; kept: number; none: number };
  /**
   * The leaves of its doors (T725, openings.ts), when the plan has doors and the form brought the pool: how many doors wear a voice of the
   * library, how many stay a bare opening, the voices worn and how many doors each. Every door's own is in `plan.doors[].opening`.
   */
  openings?: { placed: number; bare: number; models: Record<string, number> };
  /**
   * A seed before the one taken lost to the clock, not to its wave (T617): another machine may take another, so the form is half a one, never
   * kept (`finished` false, ADR-0108).
   */
  late?: true;
  /** The bays that wear a variant of their brick (T595), the set grown with the world. */
  variants?: number;
  /**
   * What the kernel made of the buildings too small to live in (T721, `smallBuildings`): the bays joined to the building beside and the inner
   * walls opened between their rooms, the annexes of one bay, the bays become terraces on the ground. Absent, it found none.
   */
  small?: { merged: number; opened: number; annexes: number; terraces: number };
  /**
   * Its underground (T612, ADR-0314), when one was woven and holds: the voxels under the ground (its grid starts that much lower, `Form.base`),
   * what is dug, its stairs, its manholes and their climbs, the seams. Absent, the complex stands on the ground as before.
   */
  under?: UnderInfo;
  /** Why the underground its massing has is not there (T612): it did not weave, or the walk did not reach it and it was taken away (rule 7). */
  underProblem?: string;
  /**
   * What the program of the underground dug at this seed (T614, what `proveUnder` measures against the author's premises): the cores of the
   * ground storey that could go down, the cellars, whether a sewer and a line were dug. Absent where the massing has no underground.
   */
  underDug?: { cores: number; cellars: number; sewer: boolean; metro: boolean };
  /**
   * What the world's networks offered the complex that it did not dig (T613, U3; ADR-0316): `sewer` (no stair reaches its backbone), `metro`
   * (the line found no station), `metro-crossing` (a second line through the block); the shortfalls where a network renounces (ADR-0130).
   */
  renounced?: string[];
}

/** A bay of a complex: its column and its storey. */
export type BayAt = [number, number, number];

/**
 * The plan of a complex as its form says it (T724): plain data of `ComplexPlan`, the bays as columns and storeys. A unit: its building, its
 * storeys, what it is, its kind of unit of the module and what the world calls it (absent where the kernel's rule laid it out), its bays, its
 * rooms (places in `rooms`), the bay behind its door (the common parts have none). A room: its unit, its function (the plan's, `PLAN_USES`:
 * the record's rooms say only those the furnishing knows), its bays. A door: the bay it is a door of, its side (0 +x, 1 +y, 2 -x, 3 -y), its
 * type, the end of the side it stands at beside the landing of a stair. A terrace: `common`, a unit's, nobody's.
 */
export interface PlanInfo {
  units: Array<{ building: number; storey: number; top: number; kind: UnitKind; type?: string; name?: string; bays: BayAt[]; rooms: number[]; entrance?: BayAt }>;
  rooms: Array<{ unit: number; use: PlanUse; storey: number; bays: BayAt[] }>;
  /** A door; `opening` (T725) the leaf it wears from the pool, or why it stays a bare opening, where the form brought the pool. */
  doors: Array<{ at: BayAt; d: number; type: DoorType; off?: 'lo' | 'hi'; building: number; opening?: OpeningRecord }>;
  terraces: Array<{ building: number; layer: number; bays: BayAt[]; owner: 'common' | 'none' | number }>;
  /**
   * The zones of its rooms (T727, `planZones`): what is smaller than a bay (the till, the fitting rooms, a vending machine…), each a strip of a
   * bay of its room against a wall (`d`), where the furnishing puts the pieces that say that place.
   */
  zones?: Array<{ room: number; zone: ZoneKind; bay: BayAt; d: number }>;
  /** The walkable balconies (T728): the room's bay and its side (their doors are among `doors`, `terrace`), the building, the home. */
  balconies?: Array<{ at: BayAt; d: number; building: number; unit: number }>;
  /** How many storeys and units a program of the library laid out, how many the kernel's rule. */
  made: { storeys: { program: number; rule: number }; units: { program: number; rule: number } };
  /** What the massing left with no way in and the kernel mended (`mendWays`): bays lowered to a roof, columns given to the building beside. */
  mended?: { lowered: number; moved: number };
  /** What the plan could not do (units nobody reaches, rooms without a door), if anything. */
  problems?: string[];
}

/** The plan of a complex as plain data (`PlanInfo`). */
export function planInfo(plan: ComplexPlan, mended?: { lowered: number; moved: number }, openings?: Pick<OpeningsRun, 'doors'>, lib?: Pick<PlanLibrary, 'units'>): PlanInfo {
  const plane = plan.X * plan.Y;
  const pos = (i: number): BayAt => [i % plan.X, Math.floor(i / plan.X) % plan.Y, Math.floor(i / plane)];
  const zones = planZones(plan, lib);
  return {
    ...(zones.length ? { zones: zones.map((z) => ({ room: z.room, zone: z.zone, bay: pos(z.bay), d: z.d })) } : {}),
    units: plan.units.map((u) => ({ building: u.building, storey: u.storey, top: u.top, kind: u.kind, ...(u.type ? { type: u.type } : {}), ...(u.name ? { name: u.name } : {}), bays: u.bays.map(pos), rooms: [...u.rooms], ...(u.entrance >= 0 ? { entrance: pos(u.entrance) } : {}) })),
    rooms: plan.rooms.map((r) => ({ unit: r.unit, use: r.use, storey: r.storey, bays: r.bays.map(pos) })),
    doors: plan.doors.map((d, k) => ({ at: [...d.at] as BayAt, d: d.d, type: d.type, ...(d.off ? { off: d.off } : {}), building: d.building, ...(openings?.doors[k] ? { opening: { ...openings.doors[k] } } : {}) })),
    terraces: plan.terraces.map((t) => ({ building: t.building, layer: t.layer, bays: t.bays.map(pos), owner: t.owner })),
    made: { storeys: { ...plan.made.storeys }, units: { ...plan.made.units } },
    ...(mended && (mended.lowered || mended.moved) ? { mended: { lowered: mended.lowered, moved: mended.moved } } : {}),
    ...(plan.problems.length ? { problems: plan.problems.slice(0, 8) } : {}),
  };
}

/**
 * The record of a complex woven on its plan (T724): its rooms are the plan's (the bays of a room open onto each other, a wall or a door
 * between two rooms), so each takes its unit and its function from the plan. Every function of the plan since T727 (C5): the common hall,
 * the garage, the fitting rooms and the vending machines too (before, the hall was an entrance and the others had none).
 */
function withPlan(r: FabricRecord, plan: ComplexPlan): FabricRecord {
  const plane = plan.X * plan.Y;
  const known = new Set<string>(ROOM_USES);
  const rooms = r.rooms.map((room) => {
    const [x, y, z] = room.bays[0];
    const k = plan.roomOf[x + y * plan.X + z * plane];
    const of = k >= 0 ? plan.rooms[k] : undefined;
    if (!of) return room;
    const use: RoomUse | undefined = known.has(of.use) ? of.use : undefined;
    const { use: _was, ...rest } = room;
    return { ...rest, ...(use ? { use } : {}), unit: of.unit };
  });
  return { ...r, rooms };
}

export interface ComplexResult {
  grid: Grid3;
  palette: Record<string, PaletteEntry>;
  info: ComplexInfo;
  ms: { massing: number; masks: number; wave: number; stitch: number; under: number; voxels: number; facades: number; roofs: number; proof: number; total: number };
  facades: FacadeRun;
  roofs: RoofRun;
  /** The roofs' kinds, building by building (terraces where a stair leads, D7 A). */
  roofKinds: RoofKind[];
  tries: number;
  /** The coherence of its facades, measured before the stretch (T593), when asked (`measure`). */
  coherence?: Coherence;
  /**
   * The leaves of its doors in both their states (T726, openings.ts), on the grid before the stretch (`pre`): what its form takes out of the
   * grid as its real doors (`complexDoors`, doors.ts). Never in `info`: a form carries the doors themselves.
   */
  leaves?: LeafSides[];
  pre?: { X: number; Y: number; Z: number };
  /** The things of the universe that stand in its places (T834), on the grid before the stretch: its form says them as things (`complexThings`). */
  things?: DressedProp[];
}

/** A thing of the universe in a complex as its form says it (T834): the model, the key of the list, its box and its voxels in the finished grid. */
export interface ComplexThing {
  id: string;
  prop: string;
  box: [number, number, number, number, number, number];
  cells: number[];
  /** What gives light of it: its colour, and how high its middle is over the floor of the thing (voxels). */
  light?: { color: string; high: number };
}

/** The share of its voxels a thing keeps at the end to be one still: the passes after it write only in air, a joint may take its floor away. */
const THING_LEFT = 0.6;

/**
 * The things of a complex in its finished grid (T834): the storeys stretched to the universe's height, the underground (`base` voxels) under them, the
 * edge that is the street's gone (`openRing`). Of each, the voxels that are still its own; one that lost most of itself is no thing, and what is left
 * of it leaves the grid.
 */
export function complexThings(grid: Pick<Grid3, 'X' | 'Y' | 'Z' | 'cells' | 'alphabet'>, palette: Record<string, PaletteEntry>, things: readonly DressedProp[], storey: number, base: number): ComplexThing[] {
  const XY = grid.X * grid.Y;
  return things.flatMap((t): ComplexThing[] => {
    const cells: number[] = [];
    const box: ComplexThing['box'] = [Infinity, Infinity, Infinity, -1, -1, -1];
    let was = 0, lit = 0, high = 0;
    const colours = new Map<string, number>();
    t.cells.forEach((g, n) => {
      const z = Math.floor(g / XY), i = g - z * XY;
      // The layers this one is stretched to (`stretchVoxels` copies layer floor(k · 32 / storey) into k).
      for (let k = Math.ceil((z * storey) / STOREY); Math.floor((k * STOREY) / storey) === z; k++) {
        was++;
        const at = i + (k + base) * XY;
        if (at >= grid.cells.length || grid.cells[at] !== t.codes[n]) continue;
        cells.push(at);
        const x = i % grid.X, y = Math.floor(i / grid.X);
        (box[0] = Math.min(box[0], x)), (box[1] = Math.min(box[1], y)), (box[2] = Math.min(box[2], k + base)), (box[3] = Math.max(box[3], x)), (box[4] = Math.max(box[4], y)), (box[5] = Math.max(box[5], k + base));
        const e = palette[grid.alphabet[t.codes[n]]];
        if (e?.glow && e.color) (lit++, (high += k + base), colours.set(e.color, (colours.get(e.color) ?? 0) + 1));
      }
    });
    if (!cells.length || cells.length < THING_LEFT * was) {
      for (const i of cells) grid.cells[i] = 0;
      return [];
    }
    const color = [...colours].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];
    return [{ id: t.model, prop: t.kind, box, cells, ...(color ? { light: { color, high: Math.round(high / lit - box[2]) } } : {}) }];
  });
}

/**
 * The proof of a seed with the kernel's walk on the final voxels, from outside (D8 A): what the graph reaches, the walk reaches. With its
 * underground (T612, `under`: its woven bays, the voxels joined under the complex, `base` of them), one walk on the voxels joined, from the
 * street: the world's cellar rule (`groundOfForm` with the base: every floor under the ground reached from the ground storey) and every bay of
 * the underground a body stands in reached by the body.
 */
export function proveComplex(f: Fabric, m: ComplexMassing, reached: Uint8Array, grid: Grid3, palette: Record<string, PaletteEntry>, storey: number, under?: { fabric: Fabric; base: number; fed?: Array<[number, number, number]>; mouths?: ReadonlySet<number> }, everyStorey = false, balconies?: readonly BalconyPlace[]): ComplexProof {
  const t0 = performance.now();
  const g = { X: grid.X, Y: grid.Y, Z: grid.Z, cells: grid.cells, alphabet: grid.alphabet };
  const base = under?.base ?? 0;
  // The rule by network (T613): the floors of the seams the next block feeds are reached as the street is, by the cellar rule and by the walk.
  const fed = under?.fed?.length ? under.fed : undefined;
  // The ground of the voxels once, for both walks (T697).
  const ground: Ground = groundOfForm(g, palette, BRICK_VPT, base, under ? fed : undefined);
  // On foot (T697): the people of the world and the wanderer who does not jump go in as the proof says (before, it jumped).
  const walked = walkIn(g, palette, BRICK_VPT, base, [], 1, { jumps: false, ground, ...(fed ? { also: fed } : {}) });
  const { X, Y, Z } = f;
  const byWalk = new Uint8Array(X * Y * Z);
  const u = under?.fabric;
  const byWalkUnder = u ? new Uint8Array(u.X * u.Y * u.Z) : undefined;
  for (const c of walked.celle) {
    const bx = Math.floor(c.x / BAY), by = Math.floor(c.y / BAY);
    if (bx < 0 || by < 0 || bx >= X || by >= Y) continue;
    // Under the ground (T612): the bay of the underground the feet are in (the flights of a core that goes down are its cellar stair's).
    if (u && byWalkUnder && c.z < base) {
      byWalkUnder[bx + by * X + Math.min(u.Z - 1, Math.max(0, Math.floor(c.z / STOREY))) * X * Y] = 1;
      continue;
    }
    const bz = Math.min(Z - 1, Math.max(0, Math.floor((c.z - base) / storey)));
    byWalk[bx + by * X + bz * X * Y] = 1;
  }
  const wanted = wantedBay(m);
  let both = 0, onlyWalk = 0;
  const onlyGraph: string[] = [], groundOut: string[] = [], storeysOut: string[] = [];
  for (let i = 0; i < X * Y * Z; i++) {
    const p = f.set.patterns[f.at[i]];
    if (!walkable(p) || !wanted(p, i, X, Y)) continue;
    const x = i % X, y = Math.floor(i / X) % Y, z = Math.floor(i / (X * Y));
    const a = !!reached[i], b = !!byWalk[i];
    if (a && b) both++;
    else if (a) onlyGraph.push(`${x},${y},${z} ${p.brick.name}`);
    else if (b) onlyWalk++;
    if (z === 0 && !a && !b && (p.brick.family === 'room' || p.brick.family === 'corridor') && m.building(x, y) >= 0) groundOut.push(`${x},${y},0 ${p.brick.name}`);
    // On its plan (T724) every bay of a room of every storey is walked: the graph alone is not a body.
    if (everyStorey && z > 0 && !b && p.brick.family === 'room' && m.building(x, y) >= 0) storeysOut.push(`${x},${y},${z} ${p.brick.name}`);
  }
  // The open bays of the ground with a person's body (T697): from outside, on foot, on the ground storey.
  const person = walkIn(g, palette, BRICK_VPT, base, [], 1, { jumps: false, radius: PERSON_R, ground });
  const byPerson = new Uint8Array(X * Y);
  const BODY = Math.ceil(2 * PERSON_R * BRICK_VPT);
  const feet = new Uint16Array(X * Y);
  // Storey by storey too (T724): where a person stands in the rooms above the ground.
  const feetAt = everyStorey ? new Uint16Array(X * Y * Z) : undefined;
  for (const c of person.celle) {
    const bx = Math.floor(c.x / BAY), by = Math.floor(c.y / BAY);
    if (bx < 0 || by < 0 || bx >= X || by >= Y) continue;
    if (feetAt && c.z >= base - 3) feetAt[bx + by * X + Math.min(Z - 1, Math.max(0, Math.floor((c.z - base) / storey))) * X * Y]++;
    if (c.z < base - 3 || c.z >= base + storey - BODY_H) continue;
    feet[bx + by * X]++;
  }
  // Reached: a patch a body stands on (its own square); less is the rim of a neighbour's floor.
  for (let i = 0; i < X * Y; i++) byPerson[i] = feet[i] >= BODY * BODY ? 1 : 0;
  const personOut: string[] = [];
  if (feetAt)
    for (let i = 0; i < X * Y * Z; i++) {
      const p = f.set.patterns[f.at[i]];
      if (p.brick.family === 'room' && walkable(p) && m.building(i % X, Math.floor(i / X) % Y) >= 0 && feetAt[i] < BODY * BODY) personOut.push(`${i % X},${Math.floor(i / X) % Y},${Math.floor(i / (X * Y))} ${p.brick.name}`);
    }
  // The walkable balconies (T728): the wanderer's feet on the slab inside its railing, at the floor of its storey.
  const balconiesOut: string[] = [];
  for (const p of balconies ?? []) {
    const fl = balconyFloor(p, storey, base);
    const on = walked.celle.some((c) => c.x >= fl.x0 && c.x <= fl.x1 && c.y >= fl.y0 && c.y <= fl.y1 && c.z >= fl.z - 3 && c.z <= fl.z + (storey >> 1));
    if (!on) balconiesOut.push(`${p.at.join(',')} ${p.d}`);
  }
  const above = { ...(everyStorey ? { storeysOut, personOut } : {}), ...(balconies?.length ? { balconiesOut } : {}) };
  // The bays over the flights of a mouth (T710) are no ground: the joints opened their slab over the stair that comes up (`joinUnder`), a
  // railing round it; they are the stair's, which the walk of the underground proves (`under.missing`).
  const mouths = under?.mouths;
  const openOut: string[] = [];
  for (let i = 0; i < X * Y; i++) {
    const p = f.set.patterns[f.at[i]];
    if (openGround(p, i, X, Y) && !byPerson[i] && !mouths?.has(i)) openOut.push(`${i % X},${Math.floor(i / X)},0 ${p.brick.name}`);
  }
  if (!u || !byWalkUnder) return { both, onlyGraph, onlyWalk, groundOut, ...above, openOut, ms: performance.now() - t0 };
  // Every bay of the underground a body stands in, reached from the street (the cellar rule first: without it nobody goes down).
  const missing: string[] = [];
  let down = 0;
  for (let i = 0; i < u.at.length; i++) {
    const p = u.set.patterns[u.at[i]];
    if (!walkable(p)) continue;
    if (byWalkUnder[i]) down++;
    else missing.push(`${i % X},${Math.floor(i / X) % Y},${Math.floor(i / (X * Y)) - u.Z} ${p.brick.name}`);
  }
  return { both, onlyGraph, onlyWalk, groundOut, ...above, openOut, under: { both: down, missing, cellar: !!ground.hole }, ms: performance.now() - t0 };
}

/**
 * A complex of a module's massing at a seed, from the massing to the record (the steps of the header). A seed whose wave does not close or
 * whose proof leaves a room out passes to the next (`nextComplexSeed`, up to `COMPLEX_RETRIES` and `COMPLEX_TIME`); if none passes, the best
 * proved is kept with its problems. Throws if no seed gives a complex at all (the form fails: the place keeps its lot, the world notes the
 * shortfall). A chain the clock cut (a wave out of time, the seeds' time over) says `late` (T617). With `explain`, a wave whose bans contradict
 * each other says the bays that do (`waveWhy`, T618): what the proof of a massing hands back to the Architect.
 */
export function buildComplex(mod: ComplexModule, files: Record<string, string>, massingName: string, seed: number, o: ComplexOptions = {}): ComplexResult {
  return drain(buildComplexSteps(mod, files, massingName, seed, o));
}

/** How a complex is woven (`buildComplex`). */
export interface ComplexOptions {
  deadline?: number;
  retries?: number;
  bare?: boolean;
  measure?: boolean | 'above';
  quarter?: string;
  /** The things of the universe that stand in its places (T834, worldprops.ts), those whose model the library has. Absent, the places stay empty. */
  props?: readonly PropVoice[];
  /** The sides and the corners of its lot that are the street's (T730, `openRing` in its form): no thing stands in those bays. */
  open?: number;
  under?: boolean;
  explain?: boolean;
  net?: UnderAsk;
  /** `false`: woven as before the plan (T724), the wave deciding the inside of the buildings: what a measure compares with. */
  plan?: boolean;
  /**
   * The pool of the openings of its setting (T725, `openingPool` with their pieces): the leaves of the doors of its plan. Absent, the doors
   * stay bare openings (a measure, a typology's proof, a test of the walk).
   */
  openings?: readonly OpeningPiece[];
}

/**
 * `buildComplex` in steps (T650): it yields before every seed past the first, before the dressing of a seed and before every dressing again,
 * the steps of seconds a block takes (its proof the longest); the time it stood still between two steps is not its time (`COMPLEX_TIME`).
 */
export function* buildComplexSteps(mod: ComplexModule, files: Record<string, string>, massingName: string, seed: number, o: ComplexOptions = {}): Steps<ComplexResult> {
  let t0 = performance.now();
  let until = t0 + (o.deadline ?? COMPLEX_TIME);
  /** A turn to the world: the time it stood still moves the clock of the complex as well. */
  const pause = (waited: number | undefined) => {
    t0 += waited ?? 0;
    until += waited ?? 0;
  };
  const m = mod.massings.find((x) => x.name === massingName);
  if (!m) throw new Error(`il modulo ${mod.id} non ha la massa ${massingName}`);
  // The quarter of its region (T595): a name the module no longer has weaves as the module's own draw.
  const quarter = quarterOf(mod, o.quarter);
  const xml = files[mod.dir + m.program];
  if (xml === undefined) throw new Error(`manca ${mod.dir}${m.program}`);
  if (xml.length > COMPLEX_LIMITS.program) throw new Error(`il programma della massa ${m.name} è troppo lungo`);
  const full = setOf(mod, files);
  // The library of the plans of the module (T724): a set that cannot dress a plan is woven as before.
  const lib = o.plan !== false && planKit(full) ? libraryOf(mod, files) : undefined;
  const storey = complexStorey(mod, m);
  // Its underground (T612): the program of the massing and the module's set of it; never on a complex woven bare (the proof of a massing, of a
  // typology: what is under the ground is not theirs), nor where the joined grid would pass the world's largest form.
  const underXml = m.under && mod.under && !o.bare && o.under !== false ? files[mod.dir + m.under] : undefined;
  const box = complexBox(mod, m);
  const underSet = underXml !== undefined && box[0] * box[1] * (box[2] + UNDER_BASE) <= FORM_PIECES.cells ? underSetOf(mod, files) : undefined;
  // The world's piece of its networks (T613, U3; undernet.ts): where the world says none, as before them, the metro along x under a block.
  // Within the networks the module's set of the underground has (T614): the world offers no other.
  const asked: UnderAsk | undefined = o.net ?? (m.ground === 'block' ? { metro: 0 } : undefined);
  const nets = underNetsOf(mod.under);
  const ask: UnderAsk | undefined = asked ? askWithin(asked, nets) : !nets.sewer ? { sewer: [] } : undefined;
  let best: ComplexResult | undefined;
  let bestScore = Infinity;
  // The open bays a person does not reach (T697): they choose between two dressings or two seeds of the same score, never a seed more.
  const openOf = (d: { result: ComplexResult }) => d.result.info.proof.openOut?.length ?? 0;
  const better = (a: { result: ComplexResult; score: number }, b: { result: ComplexResult; score: number }) => a.score < b.score || (a.score === b.score && openOf(a) < openOf(b));
  const why: string[] = [];
  const retries = o.retries ?? COMPLEX_RETRIES;
  let late = false;
  let tried = 0;
  for (let k = 0; k <= retries; k++) {
    if (k > 0) pause(yield);
    if (k > 0 && performance.now() > until) {
      late = true;
      why.push(`fuori tempo dopo ${k} semi`);
      break;
    }
    const s = nextComplexSeed(seed, k);
    tried++;
    const left = () => Math.max(1000, until - performance.now());
    const ms = { massing: 0, masks: 0, wave: 0, stitch: 0, under: 0, voxels: 0, facades: 0, roofs: 0, proof: 0, total: 0 };
    let ta = performance.now();
    let massing: ComplexMassing, buildings: ComplexBuilding[], small: SmallRun;
    try {
      ({ massing, buildings, small } = runMassing(mod, m, xml, s, Math.min(10_000, left()), quarter));
    } catch (e) {
      why.push(`seme ${s}: ${(e as Error).message}`);
      continue;
    }
    // The bricks its letters may take (T846), and what they give to dress a plan (T724).
    const set = setFor(full, massing);
    const kit = o.plan === false ? undefined : planKit(set);
    // The plan of its storeys (T724): the massing mended so that every room has a way in, then the units, the rooms and the doors of every
    // storey of every building; what follows is woven on the massing as mended.
    let plan: ComplexPlan | undefined;
    let mended: { lowered: number; moved: number } | undefined;
    if (kit) {
      const got = mendWays(massing, buildings);
      ({ massing, buildings } = got);
      mended = { lowered: got.lowered, moved: got.moved };
      plan = planOf(massing, buildings, s, lib);
      // An outdoor stair the plan gave no door at its head (its room there a bathroom, a storeroom) climbs to a blind wall: it is not there.
      massing = withoutBlindStairs(massing, plan);
    }
    // Where the walkable balconies may stand (T728): laid after the wave, where the guard finds their room free.
    const places = kit && plan && !o.bare ? balconyPlaces(massing, buildings, plan, s) : [];
    // The room they want, where no outdoor thing goes (T834): a building has its balconies whatever stands before it.
    const kept = new Set<number>();
    if (o.props?.length)
      for (const p of places)
        balconyRoom(p, (x, y, z) => {
          if (x >= 0 && y >= 0 && z >= 0) kept.add(x + y * massing.X * BAY + z * massing.X * BAY * massing.Y * BAY);
          return true;
        });
    ms.massing = performance.now() - ta;
    ta = performance.now();
    // An annex (T721) never has the shop's doors: a storeroom, a shed.
    const view = { X: massing.X, Y: massing.Y, Z: massing.Z, letter: massing.letter, building: massing.building, shops: (b: number) => !buildings[b]?.annex && buildings[b]?.typology.ground === 'shops', allows: allowsOf(buildings), oneFloor: (b: number) => !!buildings[b]?.typology.walk || !!buildings[b]?.typology.parapet };
    let masks: Masks;
    // The set the wave runs on: the module's, or on a plan the one that dresses it (the rooms by their walls, the cores with its doors).
    let woven = set;
    try {
      if (kit && plan) ({ set: woven, masks } = dressPlan(kit, view, plan));
      else masks = cellMasks(set, view);
    } catch (e) {
      why.push(`seme ${s}: ${(e as Error).message}`);
      continue;
    }
    ms.masks = performance.now() - ta;
    ta = performance.now();
    const w = weave(woven, masks, massing.X, massing.Y, massing.Z, s, Math.min(20_000, left()));
    ms.wave = performance.now() - ta;
    if (!w.at) {
      if (w.why === 'fuori tempo') late = true;
      // The bays that contradict the wave, for who mends the massing (T618): only when asked, the world takes the next seed.
      let said = w.why ?? 'nessun tentativo';
      if (o.explain && w.why === CONTRADICTORY_START) {
        const found = waveWhy(woven, masks, view, { ms: Math.min(WAVE_WHY.ms, Math.max(0, until - performance.now())) });
        if (found) said = `${said}: ${waveWhyText(found)}`;
      }
      why.push(`seme ${s}: l'onda non si chiude (${said})`);
      continue;
    }
    ta = performance.now();
    const fabric: Fabric = { set: woven, X: massing.X, Y: massing.Y, Z: massing.Z, at: w.at };
    // The inner walls of the small buildings joined (T721): a passage inside where the set allows it, the room extended. On a plan the
    // walls are the plan's: those of them it left open inside a room.
    const walls = plan ? plannedOpen(plan, small.opened) : small.opened.length ? openWalls(fabric, masks, small.opened) : 0;
    const sources = fabricSources(fabric, massing);
    const wanted = wantedBay(massing);
    // The open bays of the ground too (T697): a yard with no way in gets one, as a room does.
    stitch(fabric, masks, sources, (p, i) => wanted(p, i, massing.X, massing.Y) || openGround(p, i, massing.X, massing.Y));
    const reached = reachedBays(fabric, sources);
    ms.stitch = performance.now() - ta;
    // The underground of the seed (T612): its massing from the program on the grid the kernel prepares under the complex, its masks, its wave,
    // the graph from the tops of its stairs. What does not weave leaves the complex on the ground, and says why (rule 7).
    ta = performance.now();
    let under: { um: UnderMassing; fabric: Fabric } | undefined;
    let underProblem: string | undefined;
    let dug: ComplexInfo['underDug'];
    // What the world offered and is not dug (T613): the piece's own renounce (two lines crossing), what the program left out.
    let renounced: string[] = [...(ask?.renounced ?? [])];
    if (underSet && underXml !== undefined) {
      try {
        const woven = weaveUnderground(underSet, underXml, massing, fabric, s, Math.min(UNDER_TIME, left()), ask, (b) => buildings[b]?.typology.cellar);
        renounced = [...renounced, ...woven.um.dropped];
        dug = { cores: woven.um.cores, cellars: woven.um.nets.cellars, sewer: woven.um.nets.sewer, metro: woven.um.nets.metro };
        if (woven.fabric) under = { um: woven.um, fabric: woven.fabric };
      } catch (e) {
        underProblem = (e as Error).message;
      }
    }
    ms.under = performance.now() - ta;
    // The voxels, the props, the two passes, the stretch and the proof of the seed; `only` the bays whose props may wear a model (T595). In steps
    // (T656): the facades, the roofs and the proof each in a turn of the world's own, which a block of steampunk held 5 to 14 s in one go.
    // `doors`: whether `only` holds for the leaves of the doors too (T725): only where the seed lost a way, never for an open bay a person
    // does not reach (a cart in a yard took away the leaves of the rooms beside it).
    const dressed = function* (only?: (bay: number) => boolean, doors = true): Steps<{ result: ComplexResult; score: number }> {
      let ta = performance.now();
      const ms2 = { ...ms };
      let facades: FacadeRun = { facades: 0, cells: 0, sheet: { X: 0, Y: 0, Z: 0 }, ms: 0, windows: 0, balconies: 0, failed: 0, ornaments: { clocks: 0, gears: 0, pipes: 0 } };
      let roofs: RoofRun = { plans: [], ms: 0, cells: 0, chimneys: 0, dormers: 0, failed: 0, stacks: 0, lanterns: 0 };
      // The variants of the set's bricks (T595): drawn after the wave, bay by bay; the same faces, so the same structure. Never on the bays a
      // mouth of the underground opens on (T612): they stay the plain bays the mouth was chosen on.
      const mouths = under ? mouthBays(under.um) : undefined;
      const may = mouths?.size ? (bay: number) => !mouths.has(bay) && (!only || only(bay)) : only;
      const worn = wearVariants(fabric.set, fabric.at, s, quarter?.variants, may);
      const fab: Fabric = { ...fabric, set: worn.set, at: worn.at };
      const voxels = assemble(fab.set, massing, buildings, fab.at);
      // The colours of the underground before what dresses the complex (T697): the props, the facades and the roofs take what is left.
      if (under) reserveUnderColours(under.fabric, under.um, voxels.colours);
      const plans = roofPlans(massing, buildings, fab, reached);
      // The things of the universe in the places of its bays (T595, T645, T834): the set's voxels of a prop never drawn, in their place one of the
      // list by place and by the building's height, or nothing; before the passes, as they stood. Never under a pitched roof, whose bays the
      // roofs clear, nor on the mouths of the underground, whose slab goes with what stood on it. A complex woven bare keeps the set's.
      let props: PropsRun | undefined;
      if (!o.bare) {
        const cols = voxels.colours;
        const code = (l: PropLook) => {
          try {
            return cols.look(l);
          } catch {
            return undefined;
          }
        };
        const roofed = new Set(plans.filter((q) => q.kind !== 'terrace').flatMap((q) => q.bays.map(([x, y]) => x + y * massing.X + q.layer * massing.X * massing.Y)));
        const ring = new Set(o.open ? ringBays(massing.X, o.open).map(([x, y]) => x + y * massing.X) : []);
        const shut = (bay: number) => roofed.has(bay) || !!mouths?.has(bay) || ring.has(bay % (massing.X * massing.Y));
        const tall = (bay: number) => {
          const x = bay % massing.X, y = Math.floor(bay / massing.X) % massing.Y;
          return !!m.landmark || (buildings[massing.building(x, y)]?.storeys ?? Math.floor(bay / (massing.X * massing.Y))) >= PROP_TALL;
        };
        props = dressProps(fab.set, fab, { X: voxels.grid.X, Y: voxels.grid.Y, Z: voxels.grid.Z, cells: voxels.grid.cells, code }, o.props ?? [], s, { tall, shut, kept, ...(only ? { only } : {}), ...m.props });
      }
      // The balconies whose room nothing of the ground rises into (T728): the guard, before the facades leave their walls without windows.
      const balconies = places.filter((p) => balconyClear(voxels.grid, p));
      /** The plan with the doors of the balconies laid (`terrace`): what the leaves of the pool and the record read. */
      const withBalconies = (p: ComplexPlan): ComplexPlan => (balconies.length ? { ...p, doors: [...p.doors, ...balconyDoors(balconies)] } : p);
      ms2.voxels = performance.now() - ta;
      if (!o.bare) {
        pause(yield);
        ta = performance.now();
        // The windows and the masonry of the doors by the plan (T725); a typology's measure is of its own facade, the rhythm it says.
        facades = dressFacades(voxels, massing, buildings, fab, s, Math.min(20_000, left()), o.measure ? undefined : plan, new Set(balconies.map((p) => `${p.at.join(',')},${p.d}`)));
        ms2.facades = performance.now() - ta;
        // The walkable balconies (T728): the set's door through the wall, the slab, the railing.
        if (kit && balconies.length) {
          const tables = new Map<number, Uint16Array>();
          const table = (b: number) => {
            let t = tables.get(b);
            if (!t) tables.set(b, (t = structureTable(fab.set, voxels.colours, buildings[b]?.typology)));
            return t;
          };
          const slab = (b: number) => voxels.colours.near(`${buildings[b]?.typology.id}:facade:b`, 'balcone', buildings[b]?.typology.palette.trim ?? 'b0a89a');
          layBalconies(voxels.grid, kit, balconies, { table, slab, rail: voxels.colours.near('shared:railing', 'ringhiera', '2a2a2a') });
        }
        pause(yield);
        ta = performance.now();
        roofs = roofComplex(voxels, massing, plans, s, Math.min(10_000, left()));
        // The merlons of what defends (T837), over the parapets the roofs left: only where a typology says them.
        layRelief(voxels, massing, buildings);
        layMerlons(voxels, massing, buildings, fab, plans);
        ms2.roofs = performance.now() - ta;
      }
      // The leaves of the doors from the pool (T725): open, beside their jambs; the proof walks them. Only where `only` lets a bay keep its
      // models: a way the proof found closed near them takes them away, as it does the props.
      let openings: OpeningsRun | undefined;
      if (!o.bare && plan && o.openings?.length) {
        const near = (key: string, name: string, colour: string) => {
          try {
            return voxels.colours.near(key, name, colour);
          } catch {
            return undefined;
          }
        };
        openings = dressOpenings({ X: voxels.grid.X, Y: voxels.grid.Y, Z: voxels.grid.Z, cells: voxels.grid.cells, code: near }, fab, withBalconies(plan), buildings, o.openings, s, doors ? only : undefined);
      }
      const coherence = o.measure ? facadeCoherence(voxels.grid, voxels.colours.palette, massing.X, massing.Y, buildings, { from: o.measure === 'above' ? 1 : 0, core: (x, y, z) => CORE_ROLES.has(massing.letter(x, y, z)) }) : undefined;
      const palette = voxels.colours.palette;
      // The joints and the earth by column (T612): on the voxels before the stretch the core that goes down, the mouths, the covers; under the
      // stretched complex the underground, in the columns where something is dug.
      let grid: Grid3 | undefined;
      let joint: ReturnType<typeof joinUnder> | undefined;
      let lost = underProblem;
      if (under) {
        const code = (key: string, name: string, colour: string) => voxels.colours.code(key, name, colour);
        try {
          joint = joinUnder(voxels.grid, fab, under.fabric, under.um, (b) => structureTable(fab.set, voxels.colours, buildings[b]?.typology), code);
          grid = stackUnder(stretchVoxels(voxels.grid, storey), under.fabric, under.um, code);
        } catch (e) {
          if (joint) undoJoints(voxels.grid, joint.undo);
          joint = undefined;
          lost = `i giunti non si fanno: ${(e as Error).message}`;
        }
      }
      grid ??= stretchVoxels(voxels.grid, storey);
      pause(yield);
      ta = performance.now();
      const fed = joint && under ? fedFloors(under.fabric, under.um) : [];
      const proof = proveComplex(fab, massing, reached, grid, palette, storey, joint && under ? { fabric: under.fabric, base: UNDER_BASE, fed, mouths: mouthFlights(under.um) } : undefined, !!plan, o.bare ? undefined : balconies);
      // An underground the walk does not reach (or the world's cellar rule refuses) is taken away: the complex as it was woven, never worse.
      // The surface the walk measured with it holds without it: the joints only open what a body crosses (the mouths, the core's flights).
      if (joint && proof.under && (!proof.under.cellar || proof.under.missing.length)) {
        lost = proof.under.cellar ? `il cammino non arriva in ${proof.under.missing.length} vani sotto terra (${proof.under.missing.slice(0, 3).join('; ')})` : 'la regola delle cantine non regge';
        undoJoints(voxels.grid, joint.undo);
        joint = undefined;
        delete proof.under;
        grid = stretchVoxels(voxels.grid, storey);
      }
      ms2.proof = performance.now() - ta;
      // The rooms and their functions: the plan's (T724), or what the wave made read by size.
      const read = plan ? withPlan(fabricRecord(fab, massing.building), plan) : fabricRecord(fab, massing.building, (b) => buildings[b]?.typology.use ?? 'dwelling', (b) => (buildings[b]?.annex ? ANNEX_ROOMS : buildings[b]?.typology.rooms));
      const made = scaledRecord(withDressed(read, fab, props), storey);
      // What stood on the bays of the mouths went with their slab (T612): the record says what is.
      const open = joint && mouths?.size ? withoutMouths(made, mouths, massing.X) : { record: made, dressed: 0, kept: 0, none: 0 };
      const record = open.record;
      const info: ComplexInfo = {
        setting: mod.setting,
        massing: m.name,
        ...(quarter ? { quarter: quarter.name } : {}),
        ...(props ? { props: { dressed: props.dressed.length - open.dressed, kept: Math.max(0, props.kept - open.kept), none: Math.max(0, props.none.length - open.none) } } : {}),
        ...(worn.worn ? { variants: worn.worn } : {}),
        ...(small.before.small ? { small: { merged: small.merged, opened: walls, annexes: small.annexes.length, terraces: small.terraces } } : {}),
        seed: s,
        storey,
        buildings: buildings.map((b) => ({ typology: b.typology.id, name: b.typology.name, use: b.typology.use, storeys: b.storeys, box: [b.box.x0, b.box.y0, b.box.x1, b.box.y1], ...(b.annex ? { annex: true as const } : {}), ...(b.typology.cellar ? { cellar: b.typology.cellar } : {}), ...(b.typology.walk ? { walk: true as const } : {}) })),
        record,
        ...(plan ? { plan: { ...planInfo(withBalconies(plan), mended, openings, lib), ...(balconies.length ? { balconies: balconies.map((p) => ({ at: [...p.at] as BayAt, d: p.d, building: p.building, unit: p.unit })) } : {}) } } : {}),
        ...(openings ? { openings: { placed: openings.placed, bare: openings.bare, models: openings.models } } : {}),
        proof,
        ...(joint && under ? { under: underInfo(under.um, joint.manholes, fed) } : {}),
        ...(lost ? { underProblem: lost } : {}),
        ...(dug ? { underDug: dug } : {}),
        ...(renounced.length ? { renounced } : {}),
      };
      ms2.total = performance.now() - t0;
      const result: ComplexResult = { grid, palette, info, ms: ms2, facades, roofs, roofKinds: plans.map((p) => p.kind), tries: w.tries, ...(coherence ? { coherence } : {}), ...(openings?.leaves.length ? { leaves: openings.leaves, pre: { X: voxels.grid.X, Y: voxels.grid.Y, Z: voxels.grid.Z } } : {}), ...(props?.dressed.length ? { things: props.dressed } : {}) };
      return { result, score: proof.onlyGraph.length + 4 * proof.groundOut.length + 4 * (proof.storeysOut?.length ?? 0) + (facades.failed + roofs.failed) * 0.5 + (proof.balconiesOut?.length ?? 0) };
    };
    let done: { result: ComplexResult; score: number };
    pause(yield);
    try {
      done = yield* dressed();
      // A model of the library that closes a way the set's prop left open (T595, rule 10): the bays beside what the walk lost leave their
      // places empty (T645); if it is still lost, every bay does. Never a complex worse than without them.
      // An open bay of the ground a person does not reach (T697) does the same where a model stands in it or beside it; what the set itself
      // closes is said in the proof, never a seed more: a block's seed takes seconds, and the next ones close the same. (T710: what T697 found
      // there were the doors narrower than a person, round a yard reached only through them, and the mouths of the underground counted as
      // ground; the doors are as wide as a portone, and the bays over a mouth's flights are the stair's.)
      const openAt = (r: ComplexResult) => (r.info.proof.openOut ?? []).map((t) => t.split(' ')[0].split(',').map(Number));
      const modelBy = (r: ComplexResult) => openAt(r).some(([lx, ly]) => r.info.record.bays.some((b) => b.at[2] === 0 && Math.abs(b.at[0] - lx) <= 1 && Math.abs(b.at[1] - ly) <= 1 && b.props?.some((p) => p.model)));
      // The leaves of the doors (T725) the same: a way a leaf closes takes away the leaves near it, then all of them.
      const worn = (r: ComplexResult) => (r.info.props?.dressed ?? 0) + (r.info.openings?.placed ?? 0) > 0;
      if (worn(done.result) && (done.score > 0 || (!!done.result.info.props?.dressed && modelBy(done.result)))) {
        const lost = [...done.result.info.proof.onlyGraph, ...done.result.info.proof.groundOut, ...(done.result.info.proof.storeysOut ?? []), ...(done.result.info.proof.balconiesOut ?? [])].map((t) => t.split(' ')[0].split(',').map(Number)).concat(openAt(done.result));
        const X = massing.X, Y = massing.Y;
        const far = (bay: number) => {
          const x = bay % X, y = Math.floor(bay / X) % Y;
          return !lost.some(([lx, ly]) => Math.abs(lx - x) <= 1 && Math.abs(ly - y) <= 1);
        };
        // The props near what was lost first (where there are), then the leaves of the doors with them (T725: seen in the browser, a complex
        // over its underground lost a way and the leaves of a dozen doors went with the props that closed it), then everything.
        const near = (only: (bay: number) => boolean, doors: boolean): [(bay: number) => boolean, boolean] => [only, doors];
        const tries = done.score > 0 ? [...(done.result.info.props?.dressed ? [near(far, false)] : []), near(far, true), near(() => false, true)] : [near(far, false)];
        for (const [only, doors] of tries) {
          pause(yield);
          const again = yield* dressed(only, doors);
          if (better(again, done)) done = again;
          // An open bay no model stands by is the set's own to close (T834): taking the others away opens nothing.
          if (done.score === 0 && !modelBy(done.result)) break;
        }
      }
    } catch (e) {
      why.push(`seme ${s}: ${(e as Error).message}`);
      continue;
    }
    const { result, score } = done;
    const proof = result.info.proof;
    if (score === 0) {
      if (late) result.info.late = true;
      return result;
    }
    why.push(`seme ${s}: ${[...proof.onlyGraph.map((b) => `solo il grafo ${b}`), ...proof.groundOut.map((b) => `stanza a terra fuori ${b}`), ...(proof.storeysOut ?? []).map((b) => `stanza di un piano fuori ${b}`), ...(proof.openOut ?? []).map((b) => `vano aperto chiuso ${b}`)].slice(0, 4).join('; ') || 'un passo non è finito'}`);
    if (!best || better(done, { result: best, score: bestScore })) (best = result), (bestScore = score);
  }
  if (!best) throw new Error(`nessun seme regge il complesso ${mod.setting}/${m.name} (${tried} da ${seed}${late ? ', fuori tempo' : ''}): ${why.slice(0, 3).join(' | ')}`);
  best.info.problems = why.slice(0, 8);
  if (late) best.info.late = true;
  best.ms.total = performance.now() - t0;
  return best;
}

/** The milliseconds the underground of a seed may take to weave (its program and its waves): the complex's own steps come first. */
export const UNDER_TIME = 4_000;

/** The library of the plans of a module (T724), read once by the print of its files, as its set is. */
const libraryCache = new Map<number, PlanLibrary | null>();
function libraryOf(mod: ComplexModule, files: Record<string, string>): PlanLibrary | undefined {
  if (!mod.units?.length) return undefined;
  const key = hashStr(Object.keys(files).filter((p) => p.endsWith('manifest.json') || p.includes('/plans/')).map((p) => `${p}\n${files[p]}`).join('\n'));
  let got = libraryCache.get(key);
  if (got === undefined) {
    got = planLibrary(mod, files) ?? null;
    if (libraryCache.size > 8) libraryCache.delete(libraryCache.keys().next().value!);
    libraryCache.set(key, got);
  }
  return got ?? undefined;
}

/**
 * The homes of a complex at its seed (T819, ADR-0444), before anything of it is woven: its massing run and its storeys laid out, as `buildComplex`
 * does with the first seed that runs (30-60 ms against the seconds of the whole). How many households a place has reads it when the place is
 * composed. A seed whose massing does not run passes to the next, a few of them; none, one home.
 */
export function complexHomes(mod: ComplexModule, files: FileMap, massing: string, seed: number, quarter?: Pick<QuarterSpec, 'typologies'>): number {
  const m = mod.massings.find((x) => x.name === massing);
  const xml = m && files[mod.dir + m.program];
  if (!m || xml === undefined) return 1;
  const lib = libraryOf(mod, moduleFiles(files, mod.dir));
  for (let k = 0; k < 3; k++) {
    const s = nextComplexSeed(seed, k);
    try {
      const run = runMassing(mod, m, xml, s, 10_000, quarter);
      const { massing: mended, buildings } = mendWays(run.massing, run.buildings);
      return homeUnits(planInfo(planOf(mended, buildings, s, lib), undefined, undefined, lib)).length;
    } catch {
      continue;
    }
  }
  return 1;
}

/**
 * The massing without the outdoor stairs of the ground whose head the plan gave no door (T724, `ComplexPlan.heads`): the foot and the head
 * become the open ground beside them (a yard, a street, a garden), the bays over them the air. Rule 10 in small: what looks like a way up
 * leads somewhere. The massing given where every stair has its door.
 */
export function withoutBlindStairs(m: ComplexMassing, plan: ComplexPlan): ComplexMassing {
  const blind = plan.heads.filter((h) => !h.door);
  if (!blind.length) return m;
  const { X, Y } = m;
  const plane = X * Y;
  const over = new Map<number, string>();
  for (const h of blind) {
    const x = h.bay % X, y = Math.floor(h.bay / X) % Y, z = Math.floor(h.bay / plane);
    // Only a stair that stands on the ground: one from a terrace to another keeps its place.
    if (z !== 1) continue;
    const hx = x + DX[h.d], hy = y + DY[h.d], fx = hx + DX[h.d], fy = hy + DY[h.d];
    // The open ground beside its foot, the commonest of it (a yard where the massing says none).
    const count: Record<string, number> = {};
    for (const [cx, cy] of [[hx, hy], [fx, fy]])
      for (let d = 0; d < 4; d++) {
        const L = m.letter(cx + DX[d], cy + DY[d], 0);
        if (L === 'Y' || L === 'S' || L === 'G') count[L] = (count[L] ?? 0) + 1;
      }
    const ground = Object.keys(count).sort((a, b) => count[b] - count[a] || (a < b ? -1 : 1))[0] ?? 'Y';
    for (const [cx, cy] of [[hx, hy], [fx, fy]]) {
      if (cx < 0 || cy < 0 || cx >= X || cy >= Y) continue;
      over.set(cx + cy * X, ground);
      over.set(cx + cy * X + plane, 'A');
    }
  }
  if (!over.size) return m;
  return { ...m, letter: (x, y, z) => (x >= 0 && y >= 0 && z >= 0 && x < X && y < Y && z < m.Z ? (over.get(x + y * X + z * plane) ?? m.letter(x, y, z)) : m.letter(x, y, z)) };
}

/** The inner walls of the small buildings joined (T721, `SmallRun.opened`) that the plan left open inside a room (T724): pairs of sides. */
function plannedOpen(plan: ComplexPlan, opened: readonly number[]): number {
  let n = 0;
  for (const code of opened) if (plan.sides(Math.floor(code / 4))?.[code % 4]?.kind === 'open') n++;
  return n >> 1;
}

/** The set of the underground of a module (T612), read once by the print of its files; undefined where it does not read (the complexes go on). */
const underCache = new Map<number, BrickSet | null>();
export const complexUnderSet = (mod: ComplexModule, files: Record<string, string>): BrickSet | undefined => underSetOf(mod, files);
function underSetOf(mod: ComplexModule, files: Record<string, string>): BrickSet | undefined {
  if (!mod.under) return undefined;
  const key = hashStr(Object.keys(files).filter((p) => p.endsWith('manifest.json') || p.includes('/under/')).map((p) => `${p}\n${files[p]}`).join('\n'));
  let got = underCache.get(key);
  if (got === undefined) {
    const r = structuralSet(mod.under, files, mod.dir);
    got = r.set && !r.set.problems.length ? r.set : null;
    if (underCache.size > 8) underCache.delete(underCache.keys().next().value!);
    underCache.set(key, got);
  }
  return got ?? undefined;
}

/**
 * The underground of a seed of a complex (T612): the program of its massing on the grid the kernel prepares (`preparedUnder`, `readUnder`),
 * the masks, the wave of the set of the underground (the seed's, then two of its own), and the graph from the tops of its stairs, which must
 * reach every bay a body stands in (or the seams the next block feeds, T613). With the world's piece (`ask`, T613). No fabric where nothing is
 * dug (the massing says what the world offered and was not dug); throws why it does not hold.
 */
export function weaveUnderground(set: BrickSet, xml: string, m: ComplexMassing, surface: Fabric, seed: number, deadline: number = UNDER_TIME, ask?: UnderAsk, cellars?: (building: number) => string | undefined): { um: UnderMassing; fabric?: Fabric } {
  const until = performance.now() + deadline;
  const um = readUnder(xml, preparedUnder(m, surface, ask, programLetters(xml)), m, seed, deadline);
  if (!um.dug) return { um };
  const masks = underMasks(set, um, cellars);
  let why = '';
  for (let k = 0; k < 3; k++) {
    if (k > 0 && performance.now() > until) break;
    const w = weave(set, masks, um.X, um.Y, um.Z, nextComplexSeed(hash32(seed, 4424), k), Math.max(500, until - performance.now()));
    if (!w.at) {
      why = `l'onda del sottosuolo non si chiude (${w.why ?? 'nessun tentativo'})`;
      continue;
    }
    const fabric: Fabric = { set, X: um.X, Y: um.Y, Z: um.Z, at: w.at };
    const cut = underCut(fabric, um, reachedBays);
    if (!cut.length) {
      // The seams as woven (T635): a fed one closed is no way in (the next seed); one closed is no exit, nothing joins it to the next block.
      const shut = um.exits.map((e) => !exitOpen(fabric, um, e));
      if (um.exits.some((e, i) => e.fed && shut[i])) {
        why = 'una cucitura raggiunta dal blocco accanto resta chiusa';
        continue;
      }
      if (shut.some(Boolean)) um.exits = um.exits.filter((_, i) => !shut[i]);
      // Which seams the block's own stairs reach (T635): only those feed the next block.
      um.own = ownExits(fabric, um, reachedBays);
      return { um, fabric };
    }
    why = `nessuna scala porta in ${cut.length} vani sotto terra (${cut.slice(0, 3).join('; ')})`;
  }
  throw new Error(why || 'il sottosuolo non si tesse in tempo');
}

// ---------------------------------------------------------------- the underpasses (T635, U3b)

/** The id of the model of an underpass (T635): a form the kernel weaves from the set of the underground of a setting, never a program of models/. */
export const underpassModelId = (setting: string, net: 'sewer' | 'metro', bays: number): string => `underpass-${setting}-${net}-${bays}`;

/** What an underpass's id says (`underpassModelId`), read without trusting it (ids come from the wire): its setting, network and bays. */
export function readUnderpassId(id: string): { setting: string; net: 'sewer' | 'metro'; bays: number } | undefined {
  const m = /^underpass-([a-z0-9-]{1,60})-(sewer|metro)-([1-6])$/.exec(id);
  return m ? { setting: m[1], net: m[2] as 'sewer' | 'metro', bays: Number(m[3]) } : undefined;
}

/** What the form of an underpass says (T635): its network and its length in bays, and its underground as a complex's says it (the floors of its two ends fed). */
export type UnderpassInfo = UnderInfo & { net: 'sewer' | 'metro'; length: number };

/**
 * The massing of the underground of an underpass (T635): `bays` bays of the network along x, one wide, on its layer (the sewers right under the
 * street, the metro under them), the earth over and under it; open at both ends, and both ends fed: the next blocks reach them.
 */
export function underpassMassing(net: 'sewer' | 'metro', bays: number): UnderMassing {
  const X = Math.max(1, Math.floor(bays)), Y = 1, Z = UNDER_LAYERS;
  const z = net === 'sewer' ? 1 : 0;
  const l = net === 'sewer' ? 'W' : 'G';
  const letter = (x: number, y: number, zz: number) => (x >= 0 && x < X && y === 0 && zz === z ? l : 'E');
  return {
    X,
    Y,
    Z,
    letter,
    owner: () => -1,
    stairs: [],
    manholes: [],
    exits: [
      { at: [X - 1, 0, z], side: 0, net, fed: true },
      { at: [0, 0, z], side: 2, net, fed: true },
    ],
    counts: { [l]: X, E: X * (Z - 1) },
    dug: X,
    nets: { cellars: 0, sewer: net === 'sewer', metro: net === 'metro' },
    dropped: [],
    cores: 0,
    own: [false, false],
  };
}

/** Voxels of the slab over an underpass (T635): as the street's over the bays of a complex, at its ground. */
const UNDERPASS_SLAB = 2;

/**
 * The form of an underpass (T635, U3b): the bays of its network woven with the set of the underground of the module (the seed's wave, then two
 * of its own), the earth of its columns and a slab over them at the ground, as a complex's underground is (`stackUnder`); a body walks it from
 * either end, which the next blocks reach (`fedFloors`), and the world's cellar rule holds from there (`groundOfForm`). Throws why not.
 */
export function buildUnderpass(mod: ComplexModule, files: Record<string, string>, net: 'sewer' | 'metro', bays: number, seed: number, deadline: number = UNDER_TIME): { grid: Grid3; palette: Record<string, PaletteEntry>; info: UnderpassInfo } {
  const set = underSetOf(mod, files);
  if (!set) throw new Error(`il modulo ${mod.id} non ha il set del sottosuolo`);
  const um = underpassMassing(net, bays);
  const masks = underMasks(set, um);
  const until = performance.now() + deadline;
  let why = '';
  for (let k = 0; k < 3; k++) {
    if (k > 0 && performance.now() > until) break;
    const w = weave(set, masks, um.X, um.Y, um.Z, nextComplexSeed(hash32(seed, 4425), k), Math.max(500, until - performance.now()));
    if (!w.at) {
      why = `l'onda del passante non si chiude (${w.why ?? 'nessun tentativo'})`;
      continue;
    }
    const fabric: Fabric = { set, X: um.X, Y: um.Y, Z: um.Z, at: w.at };
    const cut = underCut(fabric, um, reachedBays);
    if (cut.length || um.exits.some((e) => !exitOpen(fabric, um, e))) {
      why = cut.length ? `il passante non si percorre (${cut.slice(0, 2).join('; ')})` : 'una testa del passante resta chiusa';
      continue;
    }
    const colours = new Colours();
    const code = (key: string, name: string, colour: string) => colours.code(key, name, colour);
    // The slab: the colour of the earth of the set (its brick's topmost voxel), as the ground over it.
    const earth = set.patterns.find((q) => rolesOf(q).includes('E'));
    let ch = '';
    if (earth) for (let i = 0; i < earth.voxels.cells.length && !ch; i++) if (earth.voxels.cells[i]) ch = set.alphabet[earth.voxels.cells[i]];
    const slab = code(`under:${ch || 'E'}`, set.spec.letters[ch]?.name ?? 'terra', set.spec.letters[ch]?.color ?? '6b5a45');
    const X = um.X * BAY, Y = um.Y * BAY;
    const surface: Grid3 = { X, Y, Z: UNDERPASS_SLAB, cells: new Uint8Array(X * Y * UNDERPASS_SLAB).fill(slab), alphabet: colours.alphabet, log: [], epoch: 0 };
    const grid = stackUnder(surface, fabric, um, code);
    const fed = fedFloors(fabric, um);
    const ground = groundOfForm(grid, colours.palette, BRICK_VPT, UNDER_BASE, fed);
    if (!ground.hole) {
      why = 'la regola delle cantine non regge dai due capi';
      continue;
    }
    return { grid: { ...grid, alphabet: colours.alphabet }, palette: colours.palette, info: { ...underInfo(um, [], fed), net, length: um.X } };
  }
  throw new Error(why || 'il passante non si tesse in tempo');
}

/** The bays of the ground storey a mouth of an underground opens on (T612, `mouthAllowed`): they wear no variant of their brick. */
function mouthBays(um: UnderMassing): Set<number> {
  return new Set(um.stairs.filter((s) => s.kind !== 'cellar').flatMap((s) => [s.landing[0] + s.landing[1] * um.X, s.flights[0] + s.flights[1] * um.X]));
}

/** The bays over the flights of the mouths (T710): no ground any more, the stair's (the proof of the open bays leaves them to the underground's). */
function mouthFlights(um: UnderMassing): Set<number> {
  return new Set(um.stairs.filter((s) => s.kind !== 'cellar').map((s) => s.flights[0] + s.flights[1] * um.X));
}

/**
 * The record without the props of the bays a mouth opens on (T612): what stood on their slab went with it (`joinUnder`); and how many of the
 * props it took that wore a model of the library, how many were the set's.
 */
function withoutMouths(r: FabricRecord, mouths: ReadonlySet<number>, X: number): { record: FabricRecord; dressed: number; kept: number; none: number } {
  let dressed = 0, kept = 0, none = 0;
  const bays = r.bays.map((b) => {
    if (!b.props || b.at[2] !== 0 || !mouths.has(b.at[0] + b.at[1] * X)) return b;
    for (const p of b.props) {
      if (p.model) dressed++;
      else if (p.none) none++;
      else kept++;
    }
    const { props: _gone, ...rest } = b;
    return rest;
  });
  return { record: dressed + kept + none ? { ...r, bays } : r, dressed, kept, none };
}

/** The massing's letters of a stair core and its turret (the stairwell the measure sets apart, T593). */
const CORE_ROLES = new Set([...'qQkKjJTViIW']);

/** What a building's typology lets its bays take (T593): the mezzanine only where it does not refuse it. */
export function allowsOf(buildings: readonly ComplexBuilding[]): ((b: number, p: Pattern) => boolean) | undefined {
  if (!buildings.some((b) => b.typology.mezzanine === false)) return undefined;
  return (b, p) => buildings[b]?.typology.mezzanine !== false || !p.brick.tags.includes('mezzanine');
}

// ---------------------------------------------------------------- the probe of a typology (T593)

/** The name and the file of the probe's massing, in no module: the kernel's (`probeXml`). */
export const PROBE_MASSING = 'probe';

/**
 * The probe of a typology (T593, ADR-0299): one building of 4 × 3 bays and three storeys on the lot of a place, the streets around it, its
 * stair core on a side (so the stairwell is seen), under a roof; on pilotis if the typology says so. The roles are those of every set of the
 * seed (`MASSING_ROLES`): a module whose set lacks one cannot probe (its massings are still proved by the complex).
 */
export function probeXml(t: Pick<TypologySpec, 'ground'>): string {
  const g = t.ground === 'pilotis' ? 'P' : 'H';
  const sym = `#${FIRST_BUILDING_SYMBOL}`;
  return `<sequence values="ASUOHBFPqQkKjJvwW${sym}" symmetry="(xy)">
  <color symbol="${sym}" value="808080"/>
  <one>
    <rule in="UUUU/UUUU/UUUU" out="vvvv/wvvv/Wvvv"/>
  </one>
  <prl>
    <rule in="A A A A v" out="${sym} A A A v"/>
    <rule in="A A A A w" out="${sym} A A A w"/>
    <rule in="A A A A W" out="${sym} A A A W"/>
  </prl>
  <prl>
    <rule in="A A A v" out="F B B ${g}"/>
    <rule in="A A A w" out="F j k q"/>
    <rule in="A A A W" out="F J K Q"/>
  </prl>
  <prl in="U" out="S"/>
  <prl in="O" out="S"/>
</sequence>`;
}

export interface TypologyProof {
  /** What the probe measured (undefined if it could not be built). */
  coherence?: Coherence;
  /** What falls short of `TYPOLOGY_COHERENCE`, or why the probe could not be built; empty: the typology holds. */
  problems: string[];
  ms: number;
}

/**
 * Holds a typology to the coherence of the fifth trial (T593, rule 2): its data (`typologyErrors`), then the probe (`probeXml`) built by the
 * complex's own steps in the module's set and measured (`facadeCoherence`): the windows one over the other, the bays at one step (not for a
 * window every other bay), the sides with an opening, the shapes of window and the colours of the building within `TYPOLOGY_COHERENCE`;
 * over a ground of shops or of pilotis from the first storey, the stair core apart (its stairwell is its own).
 */
export function proveTypology(mod: ComplexModule, files: Record<string, string>, t: TypologySpec, seed = 1): TypologyProof {
  const t0 = performance.now();
  const data = typologyErrors(t);
  if (data.length) return { problems: data, ms: performance.now() - t0 };
  const program = `massings/${PROBE_MASSING}.xml`;
  // The probe's building of three storeys stays so (T689): the universe's shares of the storeys are for its complexes, not for the probe.
  const probe: ComplexModule = { ...mod, premises: undefined, massings: [{ name: PROBE_MASSING, concept: 'la prova di una tipologia', ground: 'lot', program, layers: 4 }], typologies: [t] };
  let r: ComplexResult;
  try {
    r = buildComplex(probe, { ...files, [mod.dir + program]: probeXml(t) }, PROBE_MASSING, seed, { retries: 1, measure: t.ground === 'dwelling' ? true : 'above', deadline: 15_000 });
  } catch (e) {
    return { problems: [`la prova non si costruisce: ${(e as Error).message}`], ms: performance.now() - t0 };
  }
  const c = r.coherence!;
  const T = TYPOLOGY_COHERENCE;
  const problems: string[] = [];
  const pct = (v: number) => `${Math.round(100 * v)} %`;
  if (!c.windows) problems.push('nessuna finestra sulle facciate della prova');
  if (c.aligned !== null && c.aligned < T.aligned) problems.push(`finestre una sopra l'altra ${pct(c.aligned)} (almeno ${pct(T.aligned)})`);
  if (t.pitch !== 0.5 && c.rhythm !== null && c.rhythm < T.rhythm) problems.push(`campate a ritmo ${pct(c.rhythm)} (almeno ${pct(T.rhythm)})`);
  if (c.filled < T.filled) problems.push(`lati con un'apertura ${pct(c.filled)} (almeno ${pct(T.filled)})`);
  if (c.shapes > T.shapes) problems.push(`${c.shapes} forme di finestra (al più ${T.shapes})`);
  if (c.colours > T.colours) problems.push(`${c.colours} colori sulle facciate (al più ${T.colours})`);
  return { coherence: c, problems, ms: performance.now() - t0 };
}

/**
 * The variants of the bricks of a woven complex (T595): of a quarter that says them (`QuarterSpec.variants`, the share of the bays of their
 * brick each one takes), every bay whose brick has one wears it or the brick, drawn from the seed and the bay (`only`: the bays that may);
 * the variant's pattern is the brick's in the same symmetry with the variant's voxels, the same faces (`variantProblems`), so the graph, the
 * masks and the stitching of the wave hold as they were.
 */
export function wearVariants(set: BrickSet, at: Int32Array, seed: number, shares: Readonly<Record<string, number>> | undefined, only?: (bay: number) => boolean): { set: BrickSet; at: Int32Array; worn: number } {
  if (!set.variants.size || !shares || !Object.values(shares).some((v) => v > 0)) return { set, at, worn: 0 };
  const patterns = [...set.patterns];
  const made = new Map<string, number>();
  const out = new Int32Array(at);
  let worn = 0;
  for (let i = 0; i < at.length; i++) {
    const p = set.patterns[at[i]];
    const vs = (set.variants.get(p.brick.name) ?? []).filter((v) => (shares[v.name] ?? 0) > 0);
    if (!vs.length || (only && !only(i))) continue;
    // The shares of the variants, the rest the brick's (more than all of them: each its part of all).
    const sum = vs.reduce((n, v) => n + Math.min(1, shares[v.name]), 0);
    let r = (hash32(seed, 5971, i) / 2 ** 32) * Math.max(1, sum);
    let v: Brick | undefined;
    for (const x of vs) {
      r -= Math.min(1, shares[x.name]);
      if (r < 0) {
        v = x;
        break;
      }
    }
    if (!v) continue;
    const key = `${v.name}|${p.t}`;
    let k = made.get(key);
    if (k === undefined) {
      k = patterns.length;
      patterns.push({ ...p, index: k, brick: v, voxels: transform(v.voxels, p.t) });
      made.set(key, k);
    }
    out[i] = k;
    worn++;
  }
  return { set: { ...set, patterns, weights: patterns.map((p) => p.weight) }, at: out, worn };
}

/**
 * The record with the props that wear a model of the library (T595): their kind, their model, their box as dressed; and the places left empty
 * (T645): the set's kind and box, `none`.
 */
function withDressed(r: FabricRecord, f: Fabric, run: PropsRun | undefined): FabricRecord {
  if (!run?.dressed.length && !run?.none.length) return r;
  const byAt = new Map(r.bays.map((b, i) => [b.at.join(','), i]));
  const bays = r.bays.map((b) => (b.props ? { ...b, props: b.props.map((p) => ({ ...p })) } : b));
  for (const d of run.dressed) {
    const x = d.bay % f.X, y = Math.floor(d.bay / f.X) % f.Y, z = Math.floor(d.bay / (f.X * f.Y));
    const i = byAt.get(`${x},${y},${z}`);
    const was = f.set.patterns[f.at[d.bay]].brick.props?.[d.prop]?.kind;
    const list = i !== undefined ? bays[i].props : undefined;
    const j = list ? list.findIndex((p) => p.kind === was && !p.model) : -1;
    if (list && j >= 0) list[j] = { kind: d.kind, box: d.box, model: d.model };
  }
  for (const e of run.none) {
    const x = e.bay % f.X, y = Math.floor(e.bay / f.X) % f.Y, z = Math.floor(e.bay / (f.X * f.Y));
    const i = byAt.get(`${x},${y},${z}`);
    const was = f.set.patterns[f.at[e.bay]].brick.props?.[e.prop]?.kind;
    const list = i !== undefined ? bays[i].props : undefined;
    const j = list ? list.findIndex((p) => p.kind === was && !p.model && !p.none) : -1;
    if (list && j >= 0) list[j] = { ...list[j], none: true };
  }
  return { ...r, bays };
}

/** A record's boxes at the height of the universe's storeys (D3 A): z from the bricks' 32 to `storey`. */
function scaledRecord(r: FabricRecord, storey: number): FabricRecord {
  if (storey === STOREY) return r;
  const z = (v: number) => Math.floor((v * storey) / STOREY);
  return { ...r, bays: r.bays.map((b) => (b.props ? { ...b, props: b.props.map((p) => ({ ...p, box: [p.box[0], p.box[1], z(p.box[2]), p.box[3], p.box[4], z(p.box[5] + 1) - 1] as typeof p.box })) } : b)) };
}

/**
 * The rooms a complex is furnished by: its record's. Until T727 (C5) also, on every storey of a building where the record had no room, its
 * corridor bays (T682, a function each): since the set wears the plan (T724, ADR-0391) no storey is woven of corridors alone, and a
 * record's rooms are the plan's.
 */
export function furnishingRooms(info: Pick<ComplexInfo, 'record'>): FabricRecord['rooms'] {
  return info.record.rooms;
}

/** The storey of a complex a floor at height `z` of its grid is on (T682): from the ground, 0 its ground storey, as its record counts them. */
export function complexStoreyAt(info: Pick<ComplexInfo, 'storey' | 'under'>): (z: number) => number {
  const base = info.under?.base ?? 0;
  return (z) => Math.floor((z + 1 - base) / info.storey);
}

/**
 * The function of the room a voxel of a complex stands in (the bay under a body's feet, on its storey), from the record: what the furnishing
 * reads to match the Scenografo's rules by function (`InteriorRule.use`).
 */
export function roomUseAt(info: Pick<ComplexInfo, 'record' | 'storey' | 'under'> & Partial<Pick<ComplexInfo, 'buildings'>>): (x: number, y: number, z: number) => RoomUse | undefined {
  const byBay = new Map<string, RoomUse>();
  for (const r of furnishingRooms(info)) if (r.use) for (const [bx, by, bz] of r.bays) byBay.set(`${bx},${by},${bz}`, r.use);
  // With its underground (T612) the grid starts `base` voxels under the ground: the storeys are counted from the ground, nothing under it.
  const base = info.under?.base ?? 0;
  return (x, y, z) => (z < base ? undefined : byBay.get(`${Math.floor(x / BAY)},${Math.floor(y / BAY)},${Math.floor((z - base) / info.storey)}`));
}

/**
 * The choice of a massing for a ground (rule 7: by weight, from the place), or undefined if the module has none of it: by the module's weights,
 * or by the quarter of the region (T595), which may want none on that ground.
 */
export function massingFor(mod: ComplexModule, ground: ComplexGround, pick: number, quarter?: Pick<QuarterSpec, 'massings'>, body?: MassingBody): MassingSpec | undefined {
  // A station of the void draws among the station's massings by their own weights (T597): a quarter weighs the towns of the land.
  const weightOf = (m: MassingSpec) => {
    const w = quarter && !body ? quarter.massings[m.name] : (m.weight ?? 1);
    return typeof w === 'number' && Number.isFinite(w) && w > 0 ? w : 0;
  };
  const list = mod.massings.filter((m) => m.ground === ground && m.body === body && weightOf(m) > 0);
  const total = list.reduce((n, m) => n + weightOf(m), 0);
  if (!total) return undefined;
  let at = (pick % 1_000_000) / 1_000_000 * total;
  for (const m of list) {
    at -= weightOf(m);
    if (at < 0) return m;
  }
  return list[list.length - 1];
}

/** The seeds a complex of a place takes (T595): many, so two places never weave the same complex (a structure worn again has 4096). */
export const COMPLEX_SEED_SPAN = 2 ** 24;

/** The seed of the complex of a place (T595): from the world's seed and the place (shared seeds, ADR-0055), one of `COMPLEX_SEED_SPAN`. */
export const complexSeed = (worldSeed: number, cx: number, cy: number): number => 1 + (hash32(worldSeed, cx, cy, 5950) % COMPLEX_SEED_SPAN);

/** The quarter of a module by name (T595), if it has it. */
export const quarterOf = (mod: Pick<ComplexModule, 'quarters'>, name: string | undefined): QuarterSpec | undefined => (name ? mod.quarters.find((q) => q.name === name) : undefined);

/**
 * The quarters of a module a place of a band may draw (T597, M7; D11 A to T568: massings and typologies by planet): in a world with planets
 * (`band` a number) those of that band only; in a world without, those of no band (a quarter of a planet never comes down to the land).
 */
export const quartersOfBand = (mod: Pick<ComplexModule, 'quarters'>, band: number | undefined): QuarterSpec[] => mod.quarters.filter((q) => q.band === band);

/**
 * The kernel's rule for a band without a quarter (T597; the local models' answer, rule 7): one of the module's quarters of no band, drawn from
 * the band's seed, with its weights drawn again from the seed (a planet is never another's copy: the same massings and typologies, other
 * shares, never 0 where the quarter had them), named after it (`<quarter>-<band>`), of that band. Undefined if the module has none.
 */
export function bandQuarterRule(mod: Pick<ComplexModule, 'quarters'>, band: number, seed: number, concept?: string): QuarterSpec | undefined {
  const base = quartersOfBand(mod, undefined);
  if (!base.length) return undefined;
  const q = base[hash32(seed, band, 5970) % base.length];
  const shake = (w: Record<string, number>, salt: number): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(w)) out[k] = v > 0 ? Math.round(Math.min(1, Math.max(0.05, v * (0.4 + (hash32(seed, band, salt, hashStr(k)) % 1200) / 1000))) * 100) / 100 : v;
    return out;
  };
  const taken = new Set(mod.quarters.map((x) => x.name));
  let name = `${q.name}-${band}`.slice(0, 40);
  for (let n = 2; taken.has(name); n++) name = `${q.name}-${band}-${n}`.slice(0, 40);
  return { name, concept: (concept ?? q.concept).slice(0, COMPLEX_LIMITS.concept), massings: shake(q.massings, 5971), typologies: shake(q.typologies, 5972), ...(q.variants ? { variants: { ...q.variants } } : {}), band };
}

/** How often a new place with houses is a complex (T592), how many of them are of a block of 2 × 2, how far from the start they stand. */
export const COMPLEX_DRAW = { chance: 0.3, blocks: 0.35, from: 2 } as const;

/**
 * Whether the seed draws a complex at a place (T592, T597): the first of the draws of `Kernel.askComplex` (a share `chance` of the places, from
 * the world's seed and the place), pure, so the globe of a planet can paint where the complexes stand without weaving anything; and whether
 * that complex is of a block (`blocks`). The place must still be a settlement (or a station) when it is planned.
 */
export function complexDrawn(seed: number, cx: number, cy: number, chance: number = COMPLEX_DRAW.chance, blocks: number = COMPLEX_DRAW.blocks): { block: boolean; pick: number } | undefined {
  if ((hash32(seed, cx, cy, 5920) % 1000) / 1000 >= chance) return undefined;
  return { block: (hash32(seed, cx, cy, 5922) % 1000) / 1000 < blocks, pick: hash32(seed, cx, cy, 5921) };
}
