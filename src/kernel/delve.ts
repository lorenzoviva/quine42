// The delves (T736, C14 of the chain of docs/design/catena-delle-scale.md §§ 6.5, 8.2; docs/design/reti-su-piu-blocchi.md § 7.5; D8 A of
// T679; ADR-0406): the mines and the dungeons of a world as an underground by blocks, with no complex over it, on several floors joined by
// stairs and shafts, entered by a mouth in a lot or in the flank of a hill. Every floor of a delve is a storey as the others are: a program
// of the library divides it into units (the plan of T723, `complexplan.ts`), its halls are kinds of unit of the universe (the vein hall, the
// crypt, the cell), and what is in them are spots and Lua.
//
//   - **The voice** (`DelveSpec`, the field `delves` of a data module; `delveErrors`, `readDelves`): what the world calls it, what it is
//     (`mine`, `dungeon`), the setting it is for, the words with which a region of the atlas says it, its blocks in places, its floors, the
//     programs of its floors (`plans` of its module, by name), the kinds of unit of its halls and of its corridors (`units` of its module,
//     with the spots of each), its mouth (`lot`, `hill`) and what stands at it.
//   - **The grid** of a floor: a cell is a bay of 2 × 2 tiles with a wall of one tile between two cells, five cells a side of a place
//     (tiles 2-15) and between two places of the delve the gap (tiles 17 and 0 of the two places): one grid across all its blocks, so a
//     gallery under a border is a cell as the others.
//   - **The composition** (`composeDelve`, pure: the voice, the seed, the ground of its places): the floors, eighteen levels under the
//     lowest ground of its places (under the deepest cellar and its cover) and eight from one to the next; the mouth, a stair from a tile of
//     the ground to the first floor (its first steps open to the sky, the pits, then covered as a tunnel is); between two floors a stair of
//     four steps (and in a mine a shaft with its rungs); a gallery under every border between two of its blocks on every floor; the
//     skeleton, the corridors the kernel draws from the way in of a floor to every landing and gallery (what is everybody's, § 3.7 of the
//     study: the program only says who stands where); the program of the floor on the sheet of a storey, with the steps of the fallback
//     (the next seed, the next program, then the kernel's own rule); the reading (every hall its kind, its least and most bays, one door on
//     a corridor or a landing, every cell reached from the way in: rule 10); the spots of every hall.
//   - **The mark** (`PlanDelve`, `ChunkPlan.delve`): what a place of the delve has, written once when the delve is bound and copied in the
//     plan of each of its places: the tiles of its layers (the mouth's, then a floor each), the levels of the steps, the pits, the shafts,
//     the things. A place is laid again from its mark, whatever the library says since (the study's § 3.6).
//   - **On a place** (`delveOn`): the layers of the mark as bores of the nets under the ground (`netunder.ts`: one more layer a floor),
//     walked as a tunnel is (`workFloor`), drawn as the galleries are.
//
// Pure: a function of the voice, of its module, of the seed and of the ground of its places; never the clock, never what is loaded.

import { STEP } from './network';
import { hash32, hashStr } from './rng';
import { BORE_CLEAR, NO_WORK, UNDER_KINDS, type UnderKind } from './seatworks';
import { SHEET_LIMITS, SIDES, drawOrder, letterAt, newSheet, put, runSheet, sheetParts, sheetProgramErrors, stepDown, type Sheet, type SheetCell } from './sheet';
import { STOREY_SHEET, leastBays, planLibrary, plansErrors, unitsErrors, type PlanLibrary, type StoreyPlan, type StoreyPlanSpec, type UnitType, type UnitTypeSpec } from './complexplan';
import type { FileMap } from './types';

// ---------------------------------------------------------------- the format

/** What a delve is: a mine (its veins, its carts) or a dungeon (its crypts, its cells): a closed axis, what the world calls it is in its name. */
export const DELVE_KINDS = ['mine', 'dungeon'] as const;
export type DelveKind = (typeof DELVE_KINDS)[number];
/** Where its mouth is: on a lot of a place (a stair from the ground, what stands beside it), in the flank of a hill (a portal into the slope). */
export const DELVE_MOUTHS = ['lot', 'hill'] as const;
export type DelveMouth = (typeof DELVE_MOUTHS)[number];
/** Where a spot of a hall is: against its rock (`wall`), or in its middle, with the hall all round. */
export const DELVE_SPOT_AT = ['wall', 'middle'] as const;
export type DelveSpotAt = (typeof DELVE_SPOT_AT)[number];

/** The registry of the delves bound in a world (written only by the kernel, never to a client): where each is, and the marks of its places. */
export const DELVES_FILE = 'world/delves.json';

/** The bounds of a voice (rule 7). */
export const DELVE_LIMITS = { delves: 16, side: 3, floors: 5, names: 8, plans: 6, halls: 6, spots: 4, most: 4, name: 120, concept: 300, tags: 6 } as const;

/** The first tile of the first cell of a place, the tiles from a cell to the next (two of floor, one of wall), the cells of bays a side of a block. */
export const DELVE_EDGE = 2;
export const DELVE_PITCH = 3;
export const DELVE_BAYS = 5;
/** The side of a place a delve is laid on: its five cells, the wall before the first, and the half of the gap after the last. */
export const DELVE_PLACE = DELVE_EDGE + DELVE_PITCH * DELVE_BAYS + 1;
/** Levels from the lowest ground over a delve to its first floor: under the deepest cellar of a model (three tiles) and its cover. */
export const DELVE_DEPTH = 18;
/** Levels from a floor to the next one down: a body under its vault, the rock between; four steps of a stair, a shaft within the climb. */
export const DELVE_RISE = 8;
/** The most steps of the stair of a mouth: it stays inside a place. */
export const MOUTH_MOST = 13;
/** Levels of cover over a bore: its vault and one of earth (as the nets under the ground, `UNDER_COVER`). */
const COVER = BORE_CLEAR + 1;

/** The salts of the draws of a delve. */
export const DELVE_SALTS = { floor: 7461, stair: 7462, shaft: 7463, mouth: 7464, gallery: 7465, unit: 7466, spot: 7467, nothing: 7468, pick: 7469, bind: 7470, door: 7471, hall: 7472, hole: 7473 } as const;
/** The share of the spots of a hall where nothing stands (as the props of ADR-0327: «nothing» is always among the choices). */
export const DELVE_NOTHING = 0.2;
/** The version of the mark a place of a delve is laid from. */
export const DELVE_MARK = 1;

/** A spot of a kind of unit of a delve (`units[].spots`): where in the hall, the name of the spot (`delve.vein`), how many at most. */
export interface DelveSpotSpec {
  at: DelveSpotAt;
  name: string;
  most?: number;
}

/** A kind of unit of the module of a delve: the planimetry's (`UnitTypeSpec`), with the spots of its halls. */
export interface DelveUnitSpec extends UnitTypeSpec {
  spots?: DelveSpotSpec[];
}

/**
 * A voice of the library (`delves` of a data module): what the world calls it and its region on the map where it lies on the free land
 * (`place`), what it is, the setting it is for, the words with which a region of the atlas says it, its blocks in places, its floors, the
 * programs of its floors by name among its module's `plans` (tried in order; absent, the kernel's rule), the kinds of unit of its halls the
 * kernel's rule draws among (`halls`, by weight) and of its corridors (`way`, a common part), its mouth and the model of what stands at it,
 * a shaft beside every stair (a mine's), the fewest halls of a floor.
 */
export interface DelveSpec {
  id: string;
  name: string;
  place: string;
  concept: string;
  kind: DelveKind;
  setting?: string;
  names?: string[];
  blocks: [number, number];
  floors: number;
  plans?: string[];
  halls: Record<string, number>;
  way: string;
  mouth: DelveMouth;
  head?: string;
  shafts?: true;
  least?: number;
  environments?: string[];
  tags?: string[];
}

/** A kind of unit of a delve as the kernel reads it: its program read, its spots. */
export type DelveUnit = UnitType & { spots?: DelveSpotSpec[] };

/** A voice as the kernel reads it: its module, the plans and the kinds of unit of its module. */
export interface DelveVoice extends DelveSpec {
  module: string;
  units: ReadonlyMap<string, DelveUnit>;
  plansOf: ReadonlyMap<string, StoreyPlan>;
}

const NAME_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;
const SPOT_NAME_RE = /^[a-z][a-z0-9-]{0,19}(\.[a-z][a-z0-9-]{0,19}){0,2}$/;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
const text = (v: unknown, most: number): v is string => typeof v === 'string' && !!v.trim() && v.length <= most;

/** What is wrong with the spots of a kind of unit (rule 2): where, the name of the spot, how many. */
export function delveSpotsErrors(raw: unknown, at: string): string[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.length > DELVE_LIMITS.spots) return [`${at}: spots, al più ${DELVE_LIMITS.spots} posti { at, name, most }`];
  const out: string[] = [];
  for (const s of raw) {
    if (!isObj(s) || Object.keys(s).some((k) => k !== 'at' && k !== 'name' && k !== 'most')) out.push(`${at}: un posto è { at, name, most }`);
    else if (!(DELVE_SPOT_AT as readonly unknown[]).includes(s.at)) out.push(`${at}: spots, at uno tra ${DELVE_SPOT_AT.join(', ')}`);
    else if (typeof s.name !== 'string' || !SPOT_NAME_RE.test(s.name)) out.push(`${at}: spots, name il nome di un posto (delve.vein)`);
    else if (s.most !== undefined && !whole(s.most, 1, DELVE_LIMITS.most)) out.push(`${at}: spots.${s.name}, most un intero da 1 a ${DELVE_LIMITS.most}`);
  }
  return out;
}

/**
 * What is wrong with a manifest's `delves` (rule 2): the shape of every voice; with its module (`units`, `plans`), that its halls are kinds of
 * unit of the module that are no common part, its corridors one that is, its programs among the module's, the spots of its kinds of unit.
 */
export function delveErrors(raw: unknown, mod?: { units?: unknown; plans?: unknown }): string[] {
  if (!Array.isArray(raw) || !raw.length) return ['delves deve essere una lista non vuota'];
  const out: string[] = [];
  if (raw.length > DELVE_LIMITS.delves) out.push(`delves: al più ${DELVE_LIMITS.delves}`);
  const units = new Map<string, string>();
  if (mod && Array.isArray(mod.units)) for (const u of mod.units) if (isObj(u) && typeof u.id === 'string') units.set(u.id, String(u.unit));
  const plans = new Set<string>();
  if (mod && Array.isArray(mod.plans)) for (const p of mod.plans) if (isObj(p) && typeof p.name === 'string') plans.add(p.name);
  const ids = new Set<string>();
  for (const v of raw) {
    if (!isObj(v) || typeof v.id !== 'string' || !NAME_RE.test(v.id)) {
      out.push('un ipogeo senza un id semplice');
      continue;
    }
    const at = `ipogeo ${v.id}`;
    if (ids.has(v.id)) out.push(`${at}: id ripetuto`);
    ids.add(v.id);
    if (!text(v.name, DELVE_LIMITS.name)) out.push(`${at}: name, ciò che il mondo lo chiama`);
    if (!text(v.place, DELVE_LIMITS.name)) out.push(`${at}: place, il nome della sua regione sulla carta`);
    if (!text(v.concept, DELVE_LIMITS.concept)) out.push(`${at}: concept, in una riga`);
    if (!(DELVE_KINDS as readonly unknown[]).includes(v.kind)) out.push(`${at}: kind uno tra ${DELVE_KINDS.join(', ')}`);
    if (v.setting !== undefined && (typeof v.setting !== 'string' || !NAME_RE.test(v.setting))) out.push(`${at}: setting, il nome di un'ambientazione`);
    if (v.names !== undefined && (!Array.isArray(v.names) || v.names.length > DELVE_LIMITS.names || !v.names.every((n) => text(n, 40)))) out.push(`${at}: names, al più ${DELVE_LIMITS.names} parole con cui una regione lo dice`);
    if (!Array.isArray(v.blocks) || v.blocks.length !== 2 || !v.blocks.every((n) => whole(n, 1, DELVE_LIMITS.side))) out.push(`${at}: blocks [larghezza, altezza] in luoghi, da 1 a ${DELVE_LIMITS.side}`);
    if (!whole(v.floors, 2, DELVE_LIMITS.floors)) out.push(`${at}: floors, i piani sotto il suolo, da 2 a ${DELVE_LIMITS.floors}`);
    if (v.plans !== undefined) {
      if (!Array.isArray(v.plans) || !v.plans.length || v.plans.length > DELVE_LIMITS.plans || !v.plans.every((n) => typeof n === 'string' && NAME_RE.test(n))) out.push(`${at}: plans, al più ${DELVE_LIMITS.plans} programmi di piano del modulo per nome`);
      else if (mod) for (const n of v.plans as string[]) if (!plans.has(n)) out.push(`${at}: plans nomina «${n}», che il modulo non ha`);
    }
    if (!isObj(v.halls) || !Object.keys(v.halls).length || Object.keys(v.halls).length > DELVE_LIMITS.halls || !Object.values(v.halls).every((w) => typeof w === 'number' && Number.isFinite(w) && w >= 0 && w <= 100) || !Object.values(v.halls).some((w) => (w as number) > 0)) out.push(`${at}: halls, da 1 a ${DELVE_LIMITS.halls} tipi di unità delle sue sale coi pesi`);
    else if (mod) for (const id of Object.keys(v.halls)) if (!units.has(id) || units.get(id) === 'common') out.push(`${at}: halls, «${id}» non è un tipo di unità del modulo che sia una sala`);
    if (typeof v.way !== 'string' || !NAME_RE.test(v.way)) out.push(`${at}: way, il tipo di unità dei suoi corridoi`);
    else if (mod && units.get(v.way) !== 'common') out.push(`${at}: way, «${v.way}» non è una parte comune del modulo`);
    if (!(DELVE_MOUTHS as readonly unknown[]).includes(v.mouth)) out.push(`${at}: mouth uno tra ${DELVE_MOUTHS.join(', ')}`);
    if (v.head !== undefined && (typeof v.head !== 'string' || !/^[\w.-]{1,80}$/u.test(v.head))) out.push(`${at}: head, l'id di un modello della libreria`);
    if (v.shafts !== undefined && v.shafts !== true) out.push(`${at}: shafts, solo true (un pozzo accanto a ogni scala)`);
    if (v.least !== undefined && !whole(v.least, 1, 12)) out.push(`${at}: least, le sale di un piano almeno, da 1 a 12`);
    if (v.environments !== undefined && (!Array.isArray(v.environments) || v.environments.length > 4 || !v.environments.every((e) => typeof e === 'string' && /^[\w.-]{1,40}$/u.test(e)))) out.push(`${at}: environments, al più 4 ambienti`);
    if (v.tags !== undefined && (!Array.isArray(v.tags) || v.tags.length > DELVE_LIMITS.tags || !v.tags.every((t) => typeof t === 'string' && NAME_RE.test(t)))) out.push(`${at}: tags, al più ${DELVE_LIMITS.tags} nomi semplici`);
  }
  if (mod && Array.isArray(mod.units)) for (const u of mod.units) if (isObj(u) && typeof u.id === 'string') out.push(...delveSpotsErrors(u.spots, `tipo di unità ${u.id}`));
  return out;
}

/**
 * What is wrong with a data module of delves as a whole (rule 2): its voices, its kinds of unit and its programs of the floors (the shapes of
 * the planimetry); with its files, the programs too: there, and what their entry says they leave.
 */
export function delveModuleErrors(m: { delves?: unknown; units?: unknown; plans?: unknown }, files?: Readonly<FileMap>, dir = ''): string[] {
  const out = [...delveErrors(m.delves, m)];
  if (m.units === undefined) out.push('delves vuole units: le sale e i corridoi sono tipi di unità del modulo');
  else out.push(...unitsErrors(m.units));
  const units = Array.isArray(m.units) ? m.units.flatMap((u) => (isObj(u) && typeof u.id === 'string' ? [{ id: u.id, unit: u.unit as UnitTypeSpec['unit'] }] : [])) : [];
  if (m.plans !== undefined) out.push(...plansErrors(m.plans, units));
  if (!files || out.length) return out;
  for (const u of (m.units ?? []) as UnitTypeSpec[]) out.push(...sheetProgramErrors(files[dir + u.program], Object.keys(u.letters), 'UEOSXN', `tipo di unità ${u.id}`));
  for (const p of (m.plans ?? []) as StoreyPlanSpec[]) out.push(...sheetProgramErrors(files[dir + p.program], Object.keys(p.letters), STOREY_SHEET, `programma di piano ${p.name}`));
  return out;
}

/**
 * The voices of the library (`delves` of the data modules), read without trusting them: a voice whose shape does not hold, or whose kinds of
 * unit its module does not have with their programs, is left out; a program of its floors the module does not have is dropped (the kernel's
 * rule serves). In the order of the modules, then of the voices.
 */
export function readDelves(files: FileMap): DelveVoice[] {
  const out: DelveVoice[] = [];
  for (const path of Object.keys(files).sort()) {
    const m = /^modules\/([^/]+)\/manifest\.json$/.exec(path);
    // Only a manifest that says them is read.
    if (!m || !files[path].includes('"delves"')) continue;
    let man: unknown;
    try {
      man = JSON.parse(files[path]);
    } catch {
      continue;
    }
    if (!isObj(man) || man.kind !== 'data' || !Array.isArray(man.delves)) continue;
    const dir = `modules/${m[1]}/`;
    const lib: PlanLibrary | undefined = Array.isArray(man.units) && !unitsErrors(man.units).length ? planLibrary({ dir, units: man.units as UnitTypeSpec[], plans: Array.isArray(man.plans) && !plansErrors(man.plans, man.units as UnitTypeSpec[]).length ? (man.plans as StoreyPlanSpec[]) : [] }, files) : undefined;
    if (!lib) continue;
    const units = new Map<string, DelveUnit>();
    for (const [id, u] of lib.units) units.set(id, { ...u, ...(Array.isArray((u as DelveUnitSpec).spots) && !delveSpotsErrors((u as DelveUnitSpec).spots, id).length ? { spots: (u as DelveUnitSpec).spots } : {}) });
    for (const raw of man.delves.slice(0, DELVE_LIMITS.delves)) {
      if (delveErrors([raw]).length) continue;
      const v = raw as unknown as DelveSpec;
      const halls = Object.keys(v.halls).filter((id) => units.get(id) && units.get(id)!.unit !== 'common');
      if (!halls.length || units.get(v.way)?.unit !== 'common') continue;
      const plans = (v.plans ?? []).filter((n) => lib.plans.has(n));
      out.push({ ...v, ...(v.plans ? { plans } : {}), module: String(man.id ?? m[1]), units, plansOf: lib.plans });
    }
  }
  return out;
}

// ---------------------------------------------------------------- the grid of a floor

/** The cells across `n` blocks: five bays a block and the gap between two. */
const across = (n: number) => (DELVE_BAYS + 1) * n - 1;
/** Whether a cell index along an axis is of a bay (else of the gap between two blocks). */
const bayAt = (u: number) => u % (DELVE_BAYS + 1) < DELVE_BAYS;

/** The grid of the floors of a footprint: its cells, the corner of its first place in tiles of the world. */
interface Grid {
  w: number;
  h: number;
  CW: number;
  CH: number;
  X0: number;
  Y0: number;
  S: number;
}

const cellIdx = (g: Grid, u: number, q: number) => q * g.CW + u;
const cellUQ = (g: Grid, c: number): [number, number] => [c % g.CW, Math.floor(c / g.CW)];
const inGrid = (g: Grid, u: number, q: number) => u >= 0 && q >= 0 && u < g.CW && q < g.CH;
/** What a cell is: a bay, a gap between two blocks (its axis: 0 the border runs along y, crossed along x; 1 the other), or never (where two gaps cross). */
function cellKind(u: number, q: number): 'bay' | 'gap0' | 'gap1' | 'none' {
  const bu = bayAt(u), bq = bayAt(q);
  return bu && bq ? 'bay' : !bu && bq ? 'gap0' : bu && !bq ? 'gap1' : 'none';
}
/** The block of a bay cell. */
const blockOfCell = (u: number, q: number): [number, number] => [Math.floor(u / (DELVE_BAYS + 1)), Math.floor(q / (DELVE_BAYS + 1))];
/** The tile of the world at the corner (0, 0) of a cell. */
const cellTile = (g: Grid, u: number, q: number): [number, number] => [g.X0 + DELVE_EDGE + DELVE_PITCH * u, g.Y0 + DELVE_EDGE + DELVE_PITCH * q];
/** A tile of a cell by its index in the cell: 0 (0, 0), 1 (1, 0), 2 (0, 1), 3 (1, 1). */
function tileIn(g: Grid, u: number, q: number, t: number): [number, number] {
  const [x, y] = cellTile(g, u, q);
  return [x + (t & 1), y + (t >> 1)];
}
/** The two tiles of the wall from a cell to the one beside it on side `s` (0 +x, 1 +y, 2 −x, 3 −y): the lower coordinate first. */
function wallTiles(g: Grid, u: number, q: number, s: number): [[number, number], [number, number]] {
  const [x, y] = cellTile(g, u, q);
  if (s === 0) return [[x + 2, y], [x + 2, y + 1]];
  if (s === 2) return [[x - 1, y], [x - 1, y + 1]];
  if (s === 1) return [[x, y + 2], [x + 1, y + 2]];
  return [[x, y - 1], [x + 1, y - 1]];
}
const wallKey = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`);
const opposite = (s: number) => (s + 2) % 4;

/**
 * The tiles of a cell's row across a direction `d` (the tiles at the end toward +d with `far`, else those toward −d): two of the four. The
 * row a landing is on, the row a stair takes.
 */
function rowOf(d: number, far: boolean): [number, number] {
  const hi = far === (d === 0 || d === 1);
  return d % 2 === 0 ? (hi ? [1, 3] : [0, 2]) : hi ? [2, 3] : [0, 1];
}
/** The tile of a wall on a flank of a cell (a side across `d`) that touches the row of `rowOf(d, far)`: its index in `wallTiles`. */
const flankDoor = (d: number, far: boolean): 0 | 1 => (far === (d === 0 || d === 1) ? 1 : 0);

/** What a cell reserved on a floor is: the head of a stair down (`d` the way it goes), its foot (the mouth's too), a shaft's top or foot, a gallery. */
type Role = { kind: 'head'; d: number } | { kind: 'foot'; d: number } | { kind: 'top'; hole: number } | { kind: 'bottom'; hole: number } | { kind: 'gallery'; axis: 0 | 1 };

/** How a role opens on a side: wholly, by one of the two tiles of the wall (a door), or not at all. */
type Side = 'full' | 0 | 1 | 'shut';

function sideOf(r: Role, s: number): Side {
  if (r.kind === 'gallery') return s % 2 === r.axis ? 'full' : 'shut';
  if (r.kind === 'head') return s === r.d ? 'shut' : s === opposite(r.d) ? 'full' : flankDoor(r.d, false);
  if (r.kind === 'foot') return s === opposite(r.d) ? 'shut' : s === r.d ? 'full' : flankDoor(r.d, true);
  // A shaft's cell opens on every side; a door away from the hole where it touches it.
  const ah = r.hole & 1, bh = r.hole >> 1;
  const touches = s === 0 ? ah === 1 : s === 2 ? ah === 0 : s === 1 ? bh === 1 : bh === 0;
  if (!touches) return 'full';
  return ((s % 2 === 0 ? 1 - bh : 1 - ah) as 0 | 1);
}

// ---------------------------------------------------------------- the composition

/** What a tile of the world is, for a delve: land a mouth opens on, water and rock it digs under, none it never digs (the void, the start). */
export type DelveGround = 'land' | 'water' | 'rock' | 'none';

/** What a delve is composed from (`composeDelve`): pure functions of the world. */
export interface DelveSite {
  seed: number;
  /** The side of a place in tiles. */
  S: number;
  /** The top-left place of its footprint. */
  at: [number, number];
  /** The level of the ground of a tile of the world (the relief's; under a water its bed). */
  level: (x: number, y: number) => number;
  kind: (x: number, y: number) => DelveGround;
  /** The modules of the library made for a spot (`spot` in their manifest), with their weights; none: nothing stands on it. */
  made?: (name: string) => ReadonlyArray<{ id: string; weight: number }>;
}

/** A tile of a layer of a delve: its floor in levels, what it is, and of which unit of its floor (a hall, a corridor). */
interface Dug {
  level: number;
  kind: DelveTileKind;
  unit?: number;
  door?: true;
}

/** What a tile of a delve is: a hall, a corridor, a stair, the foot of a shaft (a mine's halls and corridors are stopes and adits). */
export const DELVE_TILES = { h: 'hall', w: 'way', a: 'adit', o: 'stope', s: 'stair', p: 'shaft' } as const satisfies Record<string, UnderKind>;
export type DelveTileKind = (typeof DELVE_TILES)[keyof typeof DELVE_TILES];
const TILE_CODE: Record<DelveTileKind, string> = { hall: 'h', way: 'w', adit: 'a', stope: 'o', stair: 's', shaft: 'p' };

/** A unit of a floor: its kind of unit, whether it is a corridor, its cells, the letter the program left (none: the skeleton, the rule). */
export interface DelveUnitRead {
  floor: number;
  type: string;
  common: boolean;
  cells: number[];
}

/** A floor as it was read: the units of its cells, the walls open (wholly or by one tile, a door), the program that laid it (`rule`: the kernel's). */
interface FloorRead {
  cellUnit: Map<number, number>;
  units: DelveUnitRead[];
  open: Map<string, 'full' | 0 | 1>;
  plan: string;
  /** Why the programs of the voice did not hold, where the kernel's rule laid the floor: the first reason of each. */
  why?: string[];
}

/** The mark of a place of a delve (`ChunkPlan.delve`): its layers and what is on them, the place is laid again from it. */
export interface PlanDelve {
  v: number;
  /** The voice, its footprint's top-left place and size, this place's block in it. */
  id: string;
  at: [number, number];
  wh: [number, number];
  b: [number, number];
  /** The level of each floor, the highest first. */
  f: number[];
  /** The tiles of each layer, a character a tile (`DELVE_TILES`, `.` none): the mouth's first, then a floor each. */
  t: string[];
  /** Of each layer, the tiles not at its floor's level (the steps of a stair, the mouth's): tile → level. */
  s?: Array<Record<string, number>>;
  /** The pits of the mouth: tile → the level its ground is laid at. */
  p?: Record<string, number>;
  /** The tiles before the mouth and on its way: nothing stands there, no lot. */
  o?: number[];
  /** The shafts: [the layer of its foot, its tile, the tile one steps off on at the top]. */
  c?: Array<[number, number, number]>;
  /** The things on the spots of its halls: [layer, tile, module, the side it faces (0 +x, 1 +y, 2 −x, 3 −y; `sideYaw`)]. */
  k?: Array<[number, number, string, number]>;
  /** What stands at the mouth: [tile, the side it faces, model]. */
  h?: [number, number, string];
}

/** A delve composed: its floors, the marks of its places, and what it is made of (for who measures and for the tests). */
export interface DelveLayout {
  id: string;
  at: [number, number];
  w: number;
  h: number;
  floors: number[];
  marks: Record<string, PlanDelve>;
  units: DelveUnitRead[];
  /** The program of each floor (`rule`: the kernel's own), why the voice's did not hold there, the stairs and shafts, the mouth. */
  plans: string[];
  whys: string[][];
  stairs: number;
  shafts: number;
  mouth: { steps: number; pits: number; place: string };
  things: number;
}

/** The steps of a mouth chosen: the cell of its foot on the first floor and the way it goes down, its tiles from the top, the tile before it. */
interface MouthPick {
  u: number;
  q: number;
  d: number;
  /** From the top: the two tiles of each step, its level, whether it is open to the sky. */
  steps: Array<{ tiles: [[number, number], [number, number]]; level: number; pit: boolean }>;
  before: [[number, number], [number, number]];
  head?: { x: number; y: number; turn: number };
  score: number;
}

/** The levels of the floors of a delve whose lowest ground is `lowest`. */
export const delveFloors = (lowest: number, floors: number): number[] => Array.from({ length: floors }, (_, k) => lowest - DELVE_DEPTH - k * DELVE_RISE);

/**
 * A delve composed on its footprint (the header): pure, from the voice, the seed and the ground of its places. Undefined parts are refused
 * with the reason: a footprint over the void or the start, a place not of 18 tiles, no tile where a mouth opens, a floor that does not hold
 * even by the kernel's rule.
 */
export function composeDelve(v: DelveVoice, site: DelveSite): DelveLayout | { why: string } {
  const { S, seed } = site;
  if (S !== DELVE_PLACE) return { why: `un ipogeo vuole luoghi di ${DELVE_PLACE} caselle` };
  const [w, h] = v.blocks;
  const g: Grid = { w, h, CW: across(w), CH: across(h), X0: site.at[0] * S, Y0: site.at[1] * S, S };
  const F = v.floors;
  const mine = v.kind === 'mine';
  const salt = hash32(seed | 0, site.at[0], site.at[1], hashStr(v.id));

  // 1. The ground: never over the void; the floors under the lowest ground of all its places.
  let lowest = Infinity, wet = 0;
  for (let y = g.Y0; y < g.Y0 + h * S; y++)
    for (let x = g.X0; x < g.X0 + w * S; x++) {
      const k = site.kind(x, y);
      if (k === 'none') return { why: 'sopra il vuoto o la partenza' };
      if (k === 'water') wet++;
      const lv = site.level(x, y);
      if (!Number.isFinite(lv)) return { why: 'un suolo senza quota' };
      lowest = Math.min(lowest, Math.round(lv));
    }
  if (wet * 4 > w * h * S * S) return { why: "più di un quarto d'acqua sopra" };
  const L = delveFloors(lowest, F);

  // 2. The mouth.
  const mouth = chooseMouth(v, g, site, L[0], salt);
  if (!mouth) return { why: 'nessuna casella dove aprire la bocca' };

  // 3. The cells reserved on each floor, and the walls the stairs take.
  const roles: Array<Map<number, Role>> = Array.from({ length: F }, () => new Map());
  const shut: Array<Set<string>> = Array.from({ length: F }, () => new Set());
  const entries: number[] = [];
  const M = cellIdx(g, mouth.u, mouth.q);
  roles[0].set(M, { kind: 'foot', d: mouth.d });
  const back = (c: number, d: number) => {
    const [u, q] = cellUQ(g, c);
    return cellIdx(g, u - SIDES[d][0], q - SIDES[d][1]);
  };
  shut[0].add(wallKey(back(M, mouth.d), M));
  entries.push(M);
  const crowded = (k: number, c: number): boolean => {
    const [u, q] = cellUQ(g, c);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (roles[k].has(cellIdx(g, u + dx, q + dy)) && inGrid(g, u + dx, q + dy)) return true;
    return false;
  };
  const bays: number[] = [];
  for (let q = 0; q < g.CH; q++) for (let u = 0; u < g.CW; u++) if (cellKind(u, q) === 'bay') bays.push(cellIdx(g, u, q));
  const dist = (a: number, b: number) => {
    const [au, aq] = cellUQ(g, a), [bu, bq] = cellUQ(g, b);
    return Math.abs(au - bu) + Math.abs(aq - bq);
  };
  const sameBlock = (a: number, b: number) => {
    const [au, aq] = cellUQ(g, a), [bu, bq] = cellUQ(g, b);
    const [ai, aj] = blockOfCell(au, aq), [bi, bj] = blockOfCell(bu, bq);
    return ai === bi && aj === bj;
  };
  let stairs = 0, shafts = 0;
  const climbs: Array<{ floor: number; c: number; hole: number }> = [];
  for (let k = 0; k + 1 < F; k++) {
    // The stair from floor k to k + 1: four bays in a line in one block (the head's front, the head, the foot, the foot's front), the head
    // free on k, the foot free on k + 1, as far as it may be from where floor k is entered (another block weighs more: the galleries walked).
    let best: { a: number; d: number; score: number } | undefined;
    for (const a of bays)
      for (let d = 0; d < 4; d++) {
        const [u, q] = cellUQ(g, a);
        const line = [-1, 0, 1, 2].map((n) => [u + SIDES[d][0] * n, q + SIDES[d][1] * n] as const);
        if (!line.every(([x, y]) => inGrid(g, x, y) && cellKind(x, y) === 'bay' && sameBlock(a, cellIdx(g, x, y)))) continue;
        const b = cellIdx(g, line[2][0], line[2][1]);
        if (roles[k].has(a) || crowded(k, a) || roles[k + 1].has(b) || crowded(k + 1, b)) continue;
        if (shut[k].has(wallKey(a, b))) continue;
        const score = dist(a, entries[k]) * 4 + (sameBlock(a, entries[k]) ? 0 : 16) + (hash32(salt, k, a, d, DELVE_SALTS.stair) % 7);
        if (!best || score > best.score) best = { a, d, score };
      }
    if (!best) return { why: `nessuna scala dal piano ${k + 1} al ${k + 2}` };
    const b = cellIdx(g, cellUQ(g, best.a)[0] + SIDES[best.d][0], cellUQ(g, best.a)[1] + SIDES[best.d][1]);
    roles[k].set(best.a, { kind: 'head', d: best.d });
    roles[k + 1].set(b, { kind: 'foot', d: best.d });
    shut[k].add(wallKey(best.a, b));
    shut[k + 1].add(wallKey(best.a, b));
    entries.push(b);
    stairs++;
    // A mine's shaft beside it: a bay free on both floors, away from the stair and from where the floor is entered.
    if (v.shafts) {
      let pick: { c: number; score: number } | undefined;
      for (const c of bays) {
        if (roles[k].has(c) || roles[k + 1].has(c) || crowded(k, c) || crowded(k + 1, c)) continue;
        const score = Math.min(dist(c, best.a), dist(c, entries[k])) * 4 + (hash32(salt, k, c, DELVE_SALTS.shaft) % 5);
        if (!pick || score > pick.score) pick = { c, score };
      }
      if (pick) {
        const hole = hash32(salt, k, pick.c, DELVE_SALTS.hole) % 4;
        roles[k].set(pick.c, { kind: 'top', hole });
        roles[k + 1].set(pick.c, { kind: 'bottom', hole });
        climbs.push({ floor: k + 1, c: pick.c, hole });
        shafts++;
      }
    }
  }
  // The galleries under the borders between two of its blocks: one a border a floor, where the bays on its two sides open toward it.
  for (let k = 0; k < F; k++)
    for (let q = 0; q < g.CH; q++)
      for (let u = 0; u < g.CW; u++) {
        const kind = cellKind(u, q);
        if (kind !== 'gap0' && kind !== 'gap1') continue;
        // The first cell of each border segment chooses for all its five.
        const along = kind === 'gap0' ? q : u;
        if (along % (DELVE_BAYS + 1) !== 0) continue;
        const axis: 0 | 1 = kind === 'gap0' ? 0 : 1;
        const order = [0, 1, 2, 3, 4].sort((a, b) => hash32(salt, k, u, q, a, DELVE_SALTS.gallery) - hash32(salt, k, u, q, b, DELVE_SALTS.gallery));
        for (const n of order) {
          const cu = axis === 0 ? u : u + n, cq = axis === 0 ? q + n : q;
          const c = cellIdx(g, cu, cq);
          const sides = axis === 0 ? [0, 2] : [1, 3];
          const ok = sides.every((s) => {
            const nc = cellIdx(g, cu + SIDES[s][0], cq + SIDES[s][1]);
            const r = roles[k].get(nc);
            return !r || sideOf(r, opposite(s)) !== 'shut';
          });
          if (!ok) continue;
          roles[k].set(c, { kind: 'gallery', axis });
          break;
        }
      }

  // 4. Every floor: the skeleton, the program, the reading.
  const reads: FloorRead[] = [];
  for (let k = 0; k < F; k++) {
    const r = composeFloor(v, g, k, roles[k], shut[k], entries[k], hash32(salt, k, DELVE_SALTS.floor));
    if (typeof r === 'string') return { why: `piano ${k + 1}: ${r}` };
    reads.push(r);
  }

  // 5. The tiles of every layer: the mouth's (0), then a floor each (k + 1).
  const layers: Array<Map<string, Dug>> = Array.from({ length: F + 1 }, () => new Map());
  const key = (x: number, y: number) => `${x},${y}`;
  const dig = (layer: number, x: number, y: number, d: Dug) => {
    const old = layers[layer].get(key(x, y));
    if (!old || (old.kind !== 'stair' && d.kind === 'stair')) layers[layer].set(key(x, y), d);
  };
  for (let k = 0; k < F; k++) floorTiles(g, k, L, roles[k], reads[k], mine, (layer, x, y, d) => dig(layer, x, y, d));
  // The mouth's way down: its steps over the first floor (the last two, and the wall before its foot, are the first floor's).
  const pits = new Map<string, number>();
  const mouthTiles = new Set<string>();
  for (const st of mouth.steps) {
    for (const [x, y] of st.tiles) {
      mouthTiles.add(key(x, y));
      if (st.pit) pits.set(key(x, y), st.level);
      else if (st.level >= L[0] + COVER) dig(0, x, y, { level: st.level, kind: 'stair' });
    }
  }
  for (const [x, y] of mouth.before) mouthTiles.add(key(x, y));

  // 6. The spots of the halls: against their rock or in their middle, nothing on a share of them, never where a body passes.
  const things: Array<{ layer: number; x: number; y: number; module: string; turn: number }> = [];
  if (site.made)
    for (let k = 0; k < F; k++) {
      const layer = layers[k + 1];
      reads[k].units.forEach((unit, ui) => {
        if (unit.common) return;
        const type = v.units.get(unit.type);
        if (!type?.spots?.length) return;
        const mineTiles = [...layer.entries()].filter(([, d]) => d.unit === ui && d.level === L[k] && !d.door).map(([kk]) => kk.split(',').map(Number) as [number, number]);
        const taken = new Set<string>();
        for (const spot of type.spots!) {
          const pool = site.made!(spot.name);
          if (!pool.length) continue;
          const cands = mineTiles
            .filter(([x, y]) => !taken.has(key(x, y)) && spotFits(layer, L[k], ui, x, y, spot.at, taken))
            .sort((a, b) => hash32(salt, k, a[0], a[1], DELVE_SALTS.spot) - hash32(salt, k, b[0], b[1], DELVE_SALTS.spot));
          let put = 0;
          for (const [x, y] of cands) {
            if (put >= (spot.most ?? 1)) break;
            if (!spotFits(layer, L[k], ui, x, y, spot.at, taken)) continue;
            if (hash32(salt, x, y, DELVE_SALTS.nothing) / 4294967296 < DELVE_NOTHING) continue;
            const pick = pickByWeight(pool, hash32(salt, x, y, DELVE_SALTS.pick));
            if (!pick) continue;
            // Never where it would cut its hall in two: a solid thing on the tile, and every other tile of the hall still reached from its door.
            if (!hallStaysWhole(layer, L[k], ui, new Set([...taken, key(x, y)]))) continue;
            taken.add(key(x, y));
            things.push({ layer: k + 1, x, y, module: pick, turn: spot.at === 'wall' ? wallTurn(layer, L[k], x, y) : hash32(salt, x, y, DELVE_SALTS.spot) % 4 });
            put++;
          }
        }
      });
    }

  // 7. The marks of its places.
  const marks: Record<string, PlanDelve> = {};
  let mouthPlace = '';
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const cx = site.at[0] + i, cy = site.at[1] + j;
      const px = cx * S, py = cy * S;
      const local = (x: number, y: number) => (x >= px && y >= py && x < px + S && y < py + S ? (y - py) * S + (x - px) : -1);
      const t: string[] = [];
      const s: Array<Record<string, number>> = [];
      layers.forEach((layer, li) => {
        const row = new Array<string>(S * S).fill('.');
        const off: Record<string, number> = {};
        for (const [kk, d] of layer) {
          const [x, y] = kk.split(',').map(Number);
          const i0 = local(x, y);
          if (i0 < 0) continue;
          row[i0] = TILE_CODE[d.kind];
          if (li === 0 || d.level !== L[li - 1]) off[i0] = d.level;
        }
        t.push(row.join(''));
        s.push(off);
      });
      const mark: PlanDelve = { v: DELVE_MARK, id: v.id, at: [site.at[0], site.at[1]], wh: [w, h], b: [i, j], f: [...L], t };
      if (s.some((o) => Object.keys(o).length)) mark.s = s;
      const p: Record<string, number> = {};
      for (const [kk, lv] of pits) {
        const [x, y] = kk.split(',').map(Number);
        const i0 = local(x, y);
        if (i0 >= 0) p[i0] = lv;
      }
      if (Object.keys(p).length) mark.p = p;
      const o = [...mouthTiles].map((kk) => kk.split(',').map(Number)).map(([x, y]) => local(x, y)).filter((i0) => i0 >= 0).sort((a, b) => a - b);
      if (o.length) {
        mark.o = o;
        mouthPlace = `${cx},${cy}`;
      }
      const c: Array<[number, number, number]> = [];
      for (const cl of climbs) {
        const [u, q] = cellUQ(g, cl.c);
        const [fx, fy] = tileIn(g, u, q, cl.hole);
        const outT = cl.hole ^ 1;
        const [ox, oy] = tileIn(g, u, q, outT);
        const fi = local(fx, fy), oi = local(ox, oy);
        if (fi >= 0 && oi >= 0) c.push([cl.floor + 1, fi, oi]);
      }
      if (c.length) mark.c = c;
      const k = things.flatMap((th) => {
        const i0 = local(th.x, th.y);
        return i0 >= 0 ? [[th.layer, i0, th.module, th.turn] as [number, number, string, number]] : [];
      });
      if (k.length) mark.k = k;
      if (mouth.head && v.head) {
        const hi = local(mouth.head.x, mouth.head.y);
        if (hi >= 0) mark.h = [hi, mouth.head.turn, v.head];
      }
      marks[`${cx},${cy}`] = mark;
    }
  return {
    id: v.id,
    at: [site.at[0], site.at[1]],
    w,
    h,
    floors: L,
    marks,
    units: reads.flatMap((r) => r.units),
    plans: reads.map((r) => r.plan),
    whys: reads.map((r) => r.why ?? []),
    stairs,
    shafts,
    mouth: { steps: mouth.steps.length, pits: mouth.steps.filter((x) => x.pit).length, place: mouthPlace },
    things: things.length,
  };
}

/** One of a pool by weight, from a hash. */
function pickByWeight(pool: ReadonlyArray<{ id: string; weight: number }>, hv: number): string | undefined {
  const sorted = [...pool].filter((e) => e.weight > 0).sort((a, b) => (a.id < b.id ? -1 : 1));
  const total = sorted.reduce((n, e) => n + e.weight, 0);
  if (!(total > 0)) return undefined;
  let r = ((hv >>> 0) / 2 ** 32) * total;
  for (const e of sorted) {
    r -= e.weight;
    if (r < 0) return e.id;
  }
  return sorted[sorted.length - 1].id;
}

/**
 * The mouth of a delve (the header): a stair from a tile of the ground of one of its places down to the first floor, along the row of a cell,
 * its foot a cell of the first floor. Its steps one a tile, a level apart at most two (a step); the first open to the sky (a pit), the next
 * ones too while the ground over them does not cover their vault, then covered. On a lot it is sought where the ground is flat and low (two
 * pits, what stands at it beside); in the flank of a hill where the ground rises fastest into the slope (the portal), then as on a lot.
 */
function chooseMouth(v: DelveVoice, g: Grid, site: DelveSite, L1: number, salt: number): MouthPick | undefined {
  const lot: MouthPick[] = [], hill: MouthPick[] = [];
  for (let q = 0; q < g.CH; q++)
    for (let u = 0; u < g.CW; u++) {
      if (cellKind(u, q) !== 'bay') continue;
      for (let d = 0; d < 4; d++) {
        const p = mouthAt(g, site, L1, u, q, d, salt);
        if (!p) continue;
        lot.push(p);
        if (p.rise >= 4) hill.push({ ...p, score: p.rise * 8 - p.steps.length * 2 - p.steps.filter((x) => x.pit).length * 4 + (hash32(salt, u, q, d, DELVE_SALTS.mouth) % 3) });
      }
    }
  const best = (list: MouthPick[]) => list.sort((a, b) => b.score - a.score)[0];
  if (v.mouth === 'hill' && hill.length) return best(hill);
  return best(lot);
}

/** A mouth whose foot is the cell (u, q) of the first floor going down along `d`: its steps, or undefined where it does not fit or open. */
function mouthAt(g: Grid, site: DelveSite, L1: number, u: number, q: number, d: number, salt: number): (MouthPick & { rise: number }) | undefined {
  const [dx, dy] = SIDES[d];
  const [cx, cy] = cellTile(g, u, q);
  // The landing is the far row of the foot; the axis coordinate of its tile and the two tiles across.
  const far = rowOf(d, true);
  const t0 = far[0];
  let ax = cx + (t0 & 1), ay = cy + (t0 >> 1);
  const across = (x: number, y: number): [[number, number], [number, number]] => (dx !== 0 ? [[x, cy], [x, cy + 1]] : [[cx, y], [cx + 1, y]]);
  const place = [Math.floor(ax / g.S), Math.floor(ay / g.S)];
  const inPlace = (x: number, y: number) => {
    const lx = x - place[0] * g.S, ly = y - place[1] * g.S;
    return lx >= DELVE_EDGE && ly >= DELVE_EDGE && lx <= g.S - 3 && ly <= g.S - 3;
  };
  const groundOf = (x: number, y: number) => Math.round(site.level(x, y));
  // From the landing (the far row of the foot, the first floor's level) back up, a step a tile, until the tile whose ground is within a step
  // over the last one: the tile before the mouth.
  const landing = across(ax, ay);
  if (!landing.every(([x, y]) => inPlace(x, y))) return undefined;
  const steps: MouthPick['steps'] = [{ tiles: landing, level: L1, pit: false }];
  for (let n = 1; n <= MOUTH_MOST + 1; n++) {
    ax -= dx;
    ay -= dy;
    const tiles = across(ax, ay);
    if (!tiles.every(([x, y]) => inPlace(x, y))) return undefined;
    const ground = Math.min(...tiles.map(([x, y]) => groundOf(x, y)));
    const top = steps[steps.length - 1].level;
    // The ground fell under the stair: it would come out in the air.
    if (top > ground) return undefined;
    if (top >= ground - STEP) {
      // `tiles` is the tile before the mouth: land one walks, level, within a step over the first step.
      if (!tiles.every(([x, y]) => site.kind(x, y) === 'land')) return undefined;
      if (Math.max(...tiles.map(([x, y]) => groundOf(x, y))) - ground > 1) return undefined;
      steps.reverse();
      // The first step is always open to the sky: the threshold of its pit, or of its portal.
      steps[0].pit = true;
      for (const st of steps) if (st.pit && !st.tiles.every(([x, y]) => site.kind(x, y) === 'land')) return undefined;
      if (!steps.some((st) => st.pit)) return undefined;
      const rise = Math.min(...steps.slice(1, 3).flatMap((st) => st.tiles.map(([x, y]) => groundOf(x, y)))) - ground;
      const flat = steps.slice(0, 3).reduce((n2, st) => n2 + st.tiles.reduce((m, [x, y]) => m + Math.abs(groundOf(x, y) - ground), 0), 0);
      const pits = steps.filter((st) => st.pit).length;
      // What stands at it on a lot: on the land beside the tile before the mouth, turned toward it.
      const side = [(d + 1) % 4, (d + 3) % 4]
        .map((s) => {
          const [sx, sy] = SIDES[s];
          const [bx, by] = sx > 0 || sy > 0 ? tiles[1] : tiles[0];
          return { x: bx + sx, y: by + sy, turn: (d + 2) % 4 };
        })
        .find((p) => inPlace(p.x, p.y) && site.kind(p.x, p.y) === 'land');
      const score = -flat * 2 - steps.length * 3 - Math.abs(pits - 2) * 4 + (hash32(salt, u, q, d, DELVE_SALTS.mouth) % 3);
      return { u, q, d, steps, before: tiles, ...(side ? { head: side } : {}), score, rise };
    }
    if (n > MOUTH_MOST) return undefined;
    // A step: open to the sky where the ground does not cover its vault with a level of earth, else covered (never over the void).
    if (tiles.some(([x, y]) => site.kind(x, y) === 'none')) return undefined;
    const level = top + STEP;
    steps.push({ tiles, level, pit: ground - (level + BORE_CLEAR) < 1 });
  }
  return undefined;
}

/** Why a floor does not hold, or how it was read: the program of the voice by steps, then the kernel's rule. */
function composeFloor(v: DelveVoice, g: Grid, k: number, roles: Map<number, Role>, shut: Set<string>, entry: number, salt: number): FloorRead | string {
  const skeleton = skeletonOf(g, roles, shut, entry);
  if (typeof skeleton === 'string') return skeleton;
  const plans = (v.plans ?? []).map((n) => v.plansOf.get(n)).filter((p): p is StoreyPlan => !!p);
  const stepped = stepDown(plans, SHEET_LIMITS.tries, (plan, n) => {
    const sheet = floorSheet(g, roles, shut, skeleton);
    const why = runSheet(sheet, plan.xml, hash32(salt, n));
    if (why) return why;
    return readFloor(v, g, k, roles, shut, entry, skeleton, sheet, plan, hash32(salt, n, 1));
  });
  if (stepped.got) return stepped.got;
  const rule = ruleFloor(v, g, k, roles, shut, entry, skeleton, salt);
  return typeof rule === 'string' || !stepped.why.length ? rule : { ...rule, why: stepped.why };
}

/** Whether a body passes from a cell to the one beside it on side `s`, as the roles and the stairs let it: the kind of opening, or none. */
function passage(g: Grid, roles: Map<number, Role>, shut: Set<string>, a: number, s: number): Side | undefined {
  const [u, q] = cellUQ(g, a);
  const nu = u + SIDES[s][0], nq = q + SIDES[s][1];
  if (!inGrid(g, nu, nq)) return undefined;
  const b = cellIdx(g, nu, nq);
  if (shut.has(wallKey(a, b))) return undefined;
  const ka = cellKind(u, q), kb = cellKind(nu, nq);
  const ra = roles.get(a), rb = roles.get(b);
  if ((ka !== 'bay' && !ra) || (kb !== 'bay' && !rb)) return undefined;
  const oa = ra ? sideOf(ra, s) : 'full', ob = rb ? sideOf(rb, opposite(s)) : 'full';
  if (oa === 'shut' || ob === 'shut') return undefined;
  if (oa === 'full') return ob;
  if (ob === 'full') return oa;
  return oa === ob ? oa : undefined;
}

/**
 * The skeleton of a floor (the header): the corridors the kernel draws from the cell it is entered by to every landing and gallery of it,
 * the nearest first, through the free bays (what is everybody's: a program says only who stands where). The free bays it takes; a landing
 * no corridor reaches is a floor that does not hold.
 */
function skeletonOf(g: Grid, roles: Map<number, Role>, shut: Set<string>, entry: number): Set<number> | string {
  const skeleton = new Set<number>();
  const joined = new Set<number>([entry]);
  const targets = [...roles.keys()].filter((c) => c !== entry).sort((a, b) => a - b);
  const free = (c: number) => !roles.has(c) && cellKind(...cellUQ(g, c)) === 'bay';
  for (let guard = 0; guard < targets.length + 1; guard++) {
    const left = targets.filter((t) => !joined.has(t));
    if (!left.length) return skeleton;
    // From all that is joined at once: the nearest target not joined yet, through free bays and the joined.
    const prev = new Map<number, number>();
    const queue: number[] = [];
    for (const c of [...joined, ...skeleton]) {
      prev.set(c, -1);
      queue.push(c);
    }
    let hit = -1;
    for (let i = 0; i < queue.length && hit < 0; i++) {
      const c = queue[i];
      for (let s = 0; s < 4; s++) {
        if (passage(g, roles, shut, c, s) === undefined) continue;
        const [u, q] = cellUQ(g, c);
        const n = cellIdx(g, u + SIDES[s][0], q + SIDES[s][1]);
        if (prev.has(n)) continue;
        if (roles.has(n) && !joined.has(n)) {
          prev.set(n, c);
          hit = n;
          break;
        }
        if (!free(n) && !joined.has(n)) continue;
        prev.set(n, c);
        queue.push(n);
      }
    }
    if (hit < 0) return 'un pianerottolo o una galleria che nessun corridoio raggiunge';
    joined.add(hit);
    for (let c = prev.get(hit)!; c >= 0; c = prev.get(c) ?? -1) if (free(c)) skeleton.add(c);
  }
  return skeleton;
}

/**
 * The sheet of a floor (the planimetry's sheet of a storey, `STOREY_SHEET`): `T` its landings and its shafts, `S` its galleries, `O` the
 * skeleton, `e` a free bay beside them where a hall's door may stand, `U` the other free bays, `X` the rock (the gaps between blocks and
 * the ring of the sheet).
 */
function floorSheet(g: Grid, roles: Map<number, Role>, shut: Set<string>, skeleton: Set<number>): Sheet {
  const sheet = newSheet(STOREY_SHEET, { x0: 0, y0: 0, x1: g.CW - 1, y1: g.CH - 1 });
  for (let q = -1; q <= g.CH; q++)
    for (let u = -1; u <= g.CW; u++) {
      if (!inGrid(g, u, q)) {
        put(sheet, u, q, 0, 'X');
        continue;
      }
      const c = cellIdx(g, u, q);
      const r = roles.get(c);
      put(sheet, u, q, 0, r ? (r.kind === 'gallery' ? 'S' : 'T') : skeleton.has(c) ? 'O' : cellKind(u, q) === 'bay' ? 'U' : 'X');
    }
  for (let q = 0; q < g.CH; q++)
    for (let u = 0; u < g.CW; u++) {
      const c = cellIdx(g, u, q);
      if (letterAt(sheet, u, q, 0) !== 'U') continue;
      for (let s = 0; s < 4; s++) {
        const nu = u + SIDES[s][0], nq = q + SIDES[s][1];
        if (!inGrid(g, nu, nq)) continue;
        const n = cellIdx(g, nu, nq);
        if ((roles.has(n) || skeleton.has(n)) && passage(g, roles, shut, c, s) !== undefined) {
          put(sheet, u, q, 0, 'e');
          break;
        }
      }
    }
  return sheet;
}

/**
 * A floor as its program left it (the header): the skeleton a corridor of the voice's kind, every part of a letter of the program a unit of
 * the kind its letter draws (`drawOrder` with the salt), what it left undecided the rock; then what holds whatever the program is (`settle`).
 */
function readFloor(v: DelveVoice, g: Grid, k: number, roles: Map<number, Role>, shut: Set<string>, entry: number, skeleton: Set<number>, sheet: Sheet, plan: StoreyPlan, salt: number): FloorRead | string {
  const units: DelveUnitRead[] = [];
  const cellUnit = new Map<number, number>();
  if (skeleton.size) {
    units.push({ floor: k, type: v.way, common: true, cells: [...skeleton].sort((a, b) => a - b) });
    for (const c of skeleton) cellUnit.set(c, 0);
  }
  const cells: Array<SheetCell & { c: number }> = [];
  for (let q = 0; q < g.CH; q++)
    for (let u = 0; u < g.CW; u++) {
      const c = cellIdx(g, u, q);
      if (cellKind(u, q) === 'bay' && !roles.has(c) && !skeleton.has(c)) cells.push({ i: c, c, x: u, y: q, z: 0 });
    }
  for (const part of sheetParts(sheet, cells)) {
    const ids = part.cells.map((p) => p.c);
    // `O` written by the program is more of the skeleton: a corridor of the voice's kind; a free bay left free, or any other letter the
    // kernel prepares, is the rock.
    if (part.letter === 'O') {
      units.push({ floor: k, type: v.way, common: true, cells: ids });
      for (const c of ids) cellUnit.set(c, units.length - 1);
      continue;
    }
    if (part.letter === '.' || STOREY_SHEET.includes(part.letter)) continue;
    const pool = plan.pools[part.letter];
    if (!pool) return `una casella resta "${part.letter}"`;
    const type = drawOrder(pool, hash32(salt, Math.min(...ids), DELVE_SALTS.unit))[0]?.type ?? pool[0].type;
    if (!type || !v.units.has(type.id)) return `una casella resta "${part.letter}"`;
    const n = units.length;
    units.push({ floor: k, type: type.id, common: type.unit === 'common', cells: ids });
    for (const c of ids) cellUnit.set(c, n);
  }
  return settle(v, g, roles, shut, entry, { cellUnit, units, open: new Map(), plan: plan.name }, salt);
}

/**
 * The kernel's rule for a floor (the fallback, criterion 10): the skeleton, then halls grown from the bays beside it, each of a kind the voice
 * draws among its halls, as large as that kind takes (four bays at most); the rest rock. Whatever the library has, a floor holds.
 */
function ruleFloor(v: DelveVoice, g: Grid, k: number, roles: Map<number, Role>, shut: Set<string>, entry: number, skeleton: Set<number>, salt: number): FloorRead | string {
  const units: DelveUnitRead[] = [];
  const cellUnit = new Map<number, number>();
  if (skeleton.size) {
    units.push({ floor: k, type: v.way, common: true, cells: [...skeleton].sort((a, b) => a - b) });
    for (const c of skeleton) cellUnit.set(c, 0);
  }
  const free = (c: number) => !roles.has(c) && !skeleton.has(c) && !cellUnit.has(c) && cellKind(...cellUQ(g, c)) === 'bay';
  const halls = Object.entries(v.halls)
    .filter(([id, wgt]) => wgt > 0 && v.units.get(id) && v.units.get(id)!.unit !== 'common')
    .map(([id, weight]) => ({ id, weight }));
  const seeds: number[] = [];
  for (let q = 0; q < g.CH; q++)
    for (let u = 0; u < g.CW; u++) {
      const c = cellIdx(g, u, q);
      if (!free(c)) continue;
      if ([0, 1, 2, 3].some((s) => {
        const nu = u + SIDES[s][0], nq = q + SIDES[s][1];
        return inGrid(g, nu, nq) && (skeleton.has(cellIdx(g, nu, nq)) || roles.has(cellIdx(g, nu, nq))) && passage(g, roles, shut, c, s) !== undefined;
      })) seeds.push(c);
    }
  seeds.sort((a, b) => hash32(salt, a, DELVE_SALTS.hall) - hash32(salt, b, DELVE_SALTS.hall));
  for (const seedCell of seeds) {
    if (!free(seedCell)) continue;
    const id = pickByWeight(halls, hash32(salt, seedCell, DELVE_SALTS.unit));
    const type = id ? v.units.get(id) : undefined;
    if (!type) continue;
    const least = leastBays(type);
    const most = Math.max(least, Math.min(type.bays?.max ?? 4, 4));
    const want = least + (hash32(salt, seedCell, 3) % (most - least + 1));
    const grown = [seedCell];
    const seen = new Set(grown);
    for (let i = 0; i < grown.length && grown.length < want; i++) {
      const [u, q] = cellUQ(g, grown[i]);
      const order = [0, 1, 2, 3].sort((a, b) => hash32(salt, grown[i], a) - hash32(salt, grown[i], b));
      for (const s of order) {
        if (grown.length >= want) break;
        const nu = u + SIDES[s][0], nq = q + SIDES[s][1];
        if (!inGrid(g, nu, nq)) continue;
        const n = cellIdx(g, nu, nq);
        if (seen.has(n) || !free(n) || shut.has(wallKey(grown[i], n))) continue;
        seen.add(n);
        grown.push(n);
      }
    }
    if (grown.length < least) continue;
    const n = units.length;
    units.push({ floor: k, type: type.id, common: false, cells: grown.sort((a, b) => a - b) });
    for (const c of grown) cellUnit.set(c, n);
  }
  return settle(v, g, roles, shut, entry, { cellUnit, units, open: new Map(), plan: 'rule' }, salt);
}

/**
 * What holds whatever a program is (the header): a hall under the least bays of its kind is rock, over the most a floor that does not hold;
 * the walls inside a unit and between corridors (the skeleton, a corridor of the program, a landing, a gallery) open; every hall one door,
 * on a corridor first, then a landing, then a gallery; every cell dug reached from the cell the floor is entered by; the fewest halls.
 */
function settle(v: DelveVoice, g: Grid, roles: Map<number, Role>, shut: Set<string>, entry: number, read: FloorRead, salt: number): FloorRead | string {
  const { cellUnit, units, open } = read;
  const neighbour = (c: number, s: number): number | undefined => {
    const [u, q] = cellUQ(g, c);
    const nu = u + SIDES[s][0], nq = q + SIDES[s][1];
    return inGrid(g, nu, nq) ? cellIdx(g, nu, nq) : undefined;
  };
  // Beside a corridor, a landing or a gallery, through a wall that may open: where a hall's door may stand.
  const besideWay = (c: number): boolean =>
    [0, 1, 2, 3].some((s) => {
      const n = neighbour(c, s);
      if (n === undefined || passage(g, roles, shut, c, s) === undefined) return false;
      const un = cellUnit.get(n);
      return roles.has(n) || (un !== undefined && units[un].common);
    });
  // A hall over the most bays of its kind is divided into halls of its kind (the program says who stands where, the kernel how many): from
  // a bay beside a corridor, as many bays as its kind takes, then again with what is left.
  for (const n of units.map((_, i) => i)) {
    const unit = units[n];
    if (unit.common) continue;
    const type = v.units.get(unit.type);
    if (!type) return `il tipo di unità «${unit.type}» non c'è`;
    const most = type.bays?.max ?? Infinity;
    if (unit.cells.length <= most) continue;
    const left = new Set(unit.cells);
    const pieces: number[][] = [];
    while (left.size) {
      const sorted = [...left].sort((a, b) => a - b);
      const start = sorted.find(besideWay) ?? sorted[0];
      const piece = [start];
      left.delete(start);
      for (let i = 0; i < piece.length && piece.length < most; i++)
        for (let s = 0; s < 4 && piece.length < most; s++) {
          const nb = neighbour(piece[i], s);
          if (nb === undefined || !left.has(nb) || shut.has(wallKey(piece[i], nb))) continue;
          piece.push(nb);
          left.delete(nb);
        }
      pieces.push(piece.sort((a, b) => a - b));
    }
    unit.cells = pieces[0];
    for (const piece of pieces.slice(1)) {
      const m = units.length;
      units.push({ ...unit, cells: piece });
      for (const c of piece) cellUnit.set(c, m);
    }
  }
  // A hall under the least bays of its kind is rock.
  for (const unit of units) {
    if (unit.common) continue;
    if (unit.cells.length < leastBays(v.units.get(unit.type)!)) {
      for (const c of unit.cells) cellUnit.delete(c);
      unit.cells = [];
    }
  }
  const dugCell = (c: number) => roles.has(c) || cellUnit.has(c);
  const hallOf = (c: number) => {
    const n = cellUnit.get(c);
    return n !== undefined && !units[n].common ? n : undefined;
  };
  // The walls that open of themselves: inside a unit, between two corridors (and landings, galleries).
  const doors = new Map<number, Array<{ key: string; how: 'full' | 0 | 1; rank: number; order: number }>>();
  for (let q = 0; q < g.CH; q++)
    for (let u = 0; u < g.CW; u++) {
      const a = cellIdx(g, u, q);
      if (!dugCell(a)) continue;
      for (const s of [0, 1]) {
        const nu = u + SIDES[s][0], nq = q + SIDES[s][1];
        if (!inGrid(g, nu, nq)) continue;
        const b = cellIdx(g, nu, nq);
        if (!dugCell(b)) continue;
        const how = passage(g, roles, shut, a, s);
        if (how === undefined || how === 'shut') continue;
        const ha = hallOf(a), hb = hallOf(b);
        if (ha !== undefined && ha === hb) open.set(wallKey(a, b), 'full');
        else if (ha === undefined && hb === undefined) open.set(wallKey(a, b), how);
        else if (ha !== undefined && hb !== undefined) continue;
        else {
          // A hall beside a corridor, a landing or a gallery: a door it may have.
          const hall = (ha ?? hb)!;
          const other = ha !== undefined ? b : a;
          const r = roles.get(other);
          const rank = r ? (r.kind === 'gallery' ? 2 : 1) : 0;
          const door: 0 | 1 = how === 'full' ? ((hash32(salt, a, b, DELVE_SALTS.door) & 1) as 0 | 1) : how;
          const list = doors.get(hall) ?? [];
          list.push({ key: wallKey(a, b), how: door, rank, order: Math.min(a, b) * 4 + s });
          doors.set(hall, list);
        }
      }
    }
  let halls = 0;
  for (let n = 0; n < units.length; n++) {
    const unit = units[n];
    if (unit.common || !unit.cells.length) continue;
    const list = (doors.get(n) ?? []).sort((a, b) => a.rank - b.rank || a.order - b.order);
    if (!list.length) {
      // A hall with no way in is rock: nothing is dug that a body does not reach.
      for (const c of unit.cells) cellUnit.delete(c);
      unit.cells = [];
      continue;
    }
    open.set(list[0].key, list[0].how);
    halls++;
  }
  // Every cell dug reached from where the floor is entered.
  const reached = new Set<number>([entry]);
  const queue = [entry];
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i];
    const [u, q] = cellUQ(g, c);
    for (let s = 0; s < 4; s++) {
      const nu = u + SIDES[s][0], nq = q + SIDES[s][1];
      if (!inGrid(g, nu, nq)) continue;
      const n = cellIdx(g, nu, nq);
      if (reached.has(n) || !open.has(wallKey(c, n))) continue;
      reached.add(n);
      queue.push(n);
    }
  }
  for (const c of [...roles.keys(), ...cellUnit.keys()]) if (!reached.has(c)) return 'un vano che dal pianerottolo non si raggiunge';
  if (halls < (v.least ?? 1)) return `${halls} sale, ne vuole almeno ${v.least ?? 1}`;
  // Units emptied are left as they are: their index is the tiles'.
  return { ...read, cellUnit, units, open };
}

/** The tiles of a floor (the header): every cell dug, its walls open, the corners inside a unit; the landings and the stairs as their roles say. */
function floorTiles(g: Grid, k: number, L: number[], roles: Map<number, Role>, read: FloorRead, mine: boolean, dig: (layer: number, x: number, y: number, d: Dug) => void): void {
  const lv = L[k];
  const layer = k + 1;
  const hallKind: DelveTileKind = mine ? 'stope' : 'hall', wayKind: DelveTileKind = mine ? 'adit' : 'way';
  const kindOfCell = (c: number): { kind: DelveTileKind; unit?: number } => {
    const n = read.cellUnit.get(c);
    if (n === undefined) return { kind: wayKind };
    return { kind: read.units[n].common ? wayKind : hallKind, unit: n };
  };
  for (let q = 0; q < g.CH; q++)
    for (let u = 0; u < g.CW; u++) {
      const c = cellIdx(g, u, q);
      const r = roles.get(c);
      const own = kindOfCell(c);
      if (!r && !read.cellUnit.has(c)) continue;
      const at = (t: number, d: Dug) => {
        const [x, y] = tileIn(g, u, q, t);
        dig(layer, x, y, d);
      };
      if (!r || r.kind === 'gallery') {
        for (let t = 0; t < 4; t++) at(t, { level: lv, ...own });
      } else if (r.kind === 'head') {
        for (const t of rowOf(r.d, false)) at(t, { level: lv, kind: wayKind });
        for (const t of rowOf(r.d, true)) at(t, { level: lv - STEP, kind: 'stair' });
      } else if (r.kind === 'foot') {
        for (const t of rowOf(r.d, true)) at(t, { level: lv, kind: wayKind });
        for (const t of rowOf(r.d, false)) at(t, { level: lv + STEP, kind: 'stair' });
        // The wall before it, on the side the stair comes from: its middle step.
        const back = opposite(r.d);
        for (const [x, y] of wallTiles(g, u, q, back)) dig(layer, x, y, { level: lv + 2 * STEP, kind: 'stair' });
      } else if (r.kind === 'top') {
        for (let t = 0; t < 4; t++) if (t !== r.hole) at(t, { level: lv, kind: wayKind });
      } else {
        for (let t = 0; t < 4; t++) at(t, { level: lv, kind: t === r.hole ? 'shaft' : wayKind });
      }
      // The walls toward +x and +y it opens.
      for (const s of [0, 1]) {
        const nu = u + SIDES[s][0], nq = q + SIDES[s][1];
        if (!inGrid(g, nu, nq)) continue;
        const n = cellIdx(g, nu, nq);
        const how = read.open.get(wallKey(c, n));
        if (how === undefined) continue;
        const a = read.cellUnit.get(c), b = read.cellUnit.get(n);
        const sameHall = a !== undefined && a === b && !read.units[a].common;
        const hallSide = [a, b].find((x) => x !== undefined && !read.units[x].common);
        const kind = sameHall ? hallKind : wayKind;
        const tiles = wallTiles(g, u, q, s);
        if (how === 'full') for (const [x, y] of tiles) dig(layer, x, y, { level: lv, kind, ...(sameHall ? { unit: a } : {}) });
        else {
          const [x, y] = tiles[how];
          dig(layer, x, y, { level: lv, kind: hallSide !== undefined ? hallKind : wayKind, door: true, ...(hallSide !== undefined ? { unit: hallSide } : {}) });
        }
      }
      // The corner toward +x +y: inside one unit (or between corridors) whose four walls there are open wholly.
      if (inGrid(g, u + 1, q + 1)) {
        const four = [c, cellIdx(g, u + 1, q), cellIdx(g, u, q + 1), cellIdx(g, u + 1, q + 1)];
        const walls = [wallKey(four[0], four[1]), wallKey(four[0], four[2]), wallKey(four[1], four[3]), wallKey(four[2], four[3])];
        if (walls.every((wk) => read.open.get(wk) === 'full')) {
          const us = four.map((x) => read.cellUnit.get(x));
          const sameHall = us[0] !== undefined && us.every((x) => x === us[0]) && !read.units[us[0]].common;
          const allWays = four.every((x) => !roles.has(x) || roles.get(x)!.kind === 'gallery') && us.every((x) => x === undefined || read.units[x].common);
          if (sameHall || allWays) {
            const [x, y] = cellTile(g, u, q);
            dig(layer, x + 2, y + 2, { level: lv, kind: sameHall ? hallKind : wayKind, ...(sameHall ? { unit: us[0] } : {}) });
          }
        }
      }
    }
}

const NEAR4: ReadonlyArray<readonly [number, number]> = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/** Whether a spot of a hall may be at a tile: against its rock (a side of undug earth) or in its middle (its hall all round), never beside a door. */
function spotFits(layer: Map<string, Dug>, level: number, unit: number, x: number, y: number, at: DelveSpotAt, taken: ReadonlySet<string>): boolean {
  const here = layer.get(`${x},${y}`);
  if (!here || here.unit !== unit || here.level !== level || here.door) return false;
  let rock = 0, same = 0;
  for (const [dx, dy] of NEAR4) {
    const n = layer.get(`${x + dx},${y + dy}`);
    if (!n) rock++;
    else if (n.door || n.unit !== unit || n.level !== level) return false;
    else same++;
    if (taken.has(`${x + dx},${y + dy}`)) return false;
  }
  return at === 'wall' ? rock >= 1 && same >= 1 : same === 4;
}

/** Whether a hall stays whole with solid things on some of its tiles: every other tile of it reached from its door. */
function hallStaysWhole(layer: Map<string, Dug>, level: number, unit: number, solid: ReadonlySet<string>): boolean {
  const tiles = [...layer.entries()].filter(([, d]) => d.unit === unit && d.level === level).map(([k]) => k);
  const door = tiles.find((k) => layer.get(k)!.door) ?? tiles[0];
  if (!door) return true;
  const open = new Set(tiles.filter((k) => !solid.has(k)));
  if (!open.has(door)) return false;
  const seen = new Set([door]);
  const queue = [door];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i].split(',').map(Number);
    for (const [dx, dy] of NEAR4) {
      const n = `${x + dx},${y + dy}`;
      if (open.has(n) && !seen.has(n)) seen.add(n), queue.push(n);
    }
  }
  return seen.size === open.size;
}

/** The side a thing against the rock of its tile faces (0 +x, 1 +y, 2 −x, 3 −y): away from the first side of earth. */
function wallTurn(layer: Map<string, Dug>, level: number, x: number, y: number): number {
  // Earth at −y faces +y, at +x faces −x, at +y faces −y, at −x faces +x.
  const order: Array<[number, number, number]> = [[0, -1, 1], [1, 0, 2], [0, 1, 3], [-1, 0, 0]];
  for (const [dx, dy, side] of order) {
    const n = layer.get(`${x + dx},${y + dy}`);
    if (!n || n.level !== level) return side;
  }
  return 1;
}

/** The yaw that turns a model's front (its `+y`) toward a side (0 +x, 1 +y, 2 −x, 3 −y), as the precincts turn what stands on a lot. */
export const sideYaw = (side: number): number => [Math.PI / 2, 0, -Math.PI / 2, Math.PI][side & 3];

// ---------------------------------------------------------------- the registry

/** A delve bound in a world (`world/delves.json`): which, its footprint in places, its region on the atlas, the marks of its places. */
export interface DelveBound {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  region: string;
  marks: Record<string, PlanDelve>;
}

/** Whether a place is one of a delve bound. */
export const inDelve = (b: Pick<DelveBound, 'x' | 'y' | 'w' | 'h'>, cx: number, cy: number): boolean => cx >= b.x && cy >= b.y && cx < b.x + b.w && cy < b.y + b.h;

/** The delves bound in a world, read without trusting them (a file of the universe): what does not hold is left out, a mark that does not read too. */
export function readDelvesBound(files: FileMap, S: number): DelveBound[] {
  let raw: unknown;
  try {
    raw = JSON.parse(files[DELVES_FILE] ?? '{}');
  } catch {
    return [];
  }
  const list = isObj(raw) && Array.isArray(raw.delves) ? raw.delves : [];
  const out: DelveBound[] = [];
  for (const e of list.slice(0, 64)) {
    if (!isObj(e) || typeof e.id !== 'string' || !NAME_RE.test(e.id) || out.some((o) => o.id === e.id)) continue;
    if (!whole(e.x, -100_000, 100_000) || !whole(e.y, -100_000, 100_000) || !whole(e.w, 1, DELVE_LIMITS.side) || !whole(e.h, 1, DELVE_LIMITS.side) || typeof e.region !== 'string' || !e.region) continue;
    const marks: Record<string, PlanDelve> = {};
    if (isObj(e.marks))
      for (const [k, m] of Object.entries(e.marks)) {
        const [cx, cy] = k.split(',').map(Number);
        const read = readPlanDelve(m, S);
        if (read && read.id === e.id && inDelve(e as never, cx, cy) && `${cx},${cy}` === k) marks[k] = read;
      }
    out.push({ id: e.id, x: e.x, y: e.y, w: e.w, h: e.h, region: e.region.slice(0, 80), marks });
  }
  return out;
}

/** The registry's text. */
export const writeDelvesBound = (list: readonly DelveBound[]): string => JSON.stringify({ delves: list }) + '\n';

// ---------------------------------------------------------------- the mark, and a place

const CODE_KIND: Record<string, DelveTileKind> = Object.fromEntries(Object.entries(TILE_CODE).map(([k, c]) => [c, k as DelveTileKind]));

/** The levels a mark may say (as `readUnder`): what the ground of a world is, and no more. */
const LEVEL_RANGE = 4096;

/**
 * The mark of a place of a delve read without trusting it (a plan is a file of the universe): its version, its layers of `S · S` codes,
 * levels within range; undefined where it does not hold.
 */
export function readPlanDelve(raw: unknown, S: number): PlanDelve | undefined {
  if (!isObj(raw) || raw.v !== DELVE_MARK || typeof raw.id !== 'string' || !NAME_RE.test(raw.id)) return undefined;
  const pair = (v: unknown, lo: number, hi: number): v is [number, number] => Array.isArray(v) && v.length === 2 && v.every((n) => whole(n, lo, hi));
  if (!pair(raw.at, -100_000, 100_000) || !pair(raw.wh, 1, DELVE_LIMITS.side) || !pair(raw.b, 0, DELVE_LIMITS.side - 1)) return undefined;
  if (!Array.isArray(raw.f) || raw.f.length < 1 || raw.f.length > DELVE_LIMITS.floors || !raw.f.every((n) => whole(n, -LEVEL_RANGE, LEVEL_RANGE))) return undefined;
  if (!Array.isArray(raw.t) || raw.t.length !== raw.f.length + 1 || !raw.t.every((t) => typeof t === 'string' && t.length === S * S && [...t].every((ch) => ch === '.' || ch in CODE_KIND))) return undefined;
  const out: PlanDelve = { v: DELVE_MARK, id: raw.id, at: raw.at as [number, number], wh: raw.wh as [number, number], b: raw.b as [number, number], f: raw.f as number[], t: raw.t as string[] };
  const tileOk = (k: string) => {
    const i = Number(k);
    return Number.isInteger(i) && i >= 0 && i < S * S && String(i) === k;
  };
  if (Array.isArray(raw.s) && raw.s.length === out.t.length) {
    out.s = raw.s.map((o) => {
      const m: Record<string, number> = {};
      if (isObj(o)) for (const [k, lv] of Object.entries(o)) if (tileOk(k) && whole(lv, -LEVEL_RANGE, LEVEL_RANGE)) m[k] = lv;
      return m;
    });
  }
  if (isObj(raw.p)) {
    const p: Record<string, number> = {};
    for (const [k, lv] of Object.entries(raw.p)) if (tileOk(k) && whole(lv, -LEVEL_RANGE, LEVEL_RANGE)) p[k] = lv;
    if (Object.keys(p).length) out.p = p;
  }
  if (Array.isArray(raw.o)) {
    const o = raw.o.filter((i) => whole(i, 0, S * S - 1)) as number[];
    if (o.length) out.o = [...new Set(o)].slice(0, S * S);
  }
  if (Array.isArray(raw.c)) {
    const c = raw.c.filter((e): e is [number, number, number] => Array.isArray(e) && e.length === 3 && whole(e[0], 2, out.t.length - 1) && whole(e[1], 0, S * S - 1) && whole(e[2], 0, S * S - 1));
    if (c.length) out.c = c.slice(0, 32);
  }
  if (Array.isArray(raw.k)) {
    const k = raw.k.filter((e): e is [number, number, string, number] => Array.isArray(e) && e.length === 4 && whole(e[0], 1, out.t.length - 1) && whole(e[1], 0, S * S - 1) && typeof e[2] === 'string' && /^[\w.-]{1,80}$/u.test(e[2]) && whole(e[3], 0, 3));
    if (k.length) out.k = k.slice(0, 96);
  }
  if (Array.isArray(raw.h) && raw.h.length === 3 && whole(raw.h[0], 0, S * S - 1) && whole(raw.h[1], 0, 3) && typeof raw.h[2] === 'string' && /^[\w.-]{1,80}$/u.test(raw.h[2])) out.h = raw.h as [number, number, string];
  return out;
}

/** A delve on a place (`delveOn`): its layers as the bores of the nets under the ground take them, its pits, the tiles kept, its shafts. */
export interface DelveOn {
  layers: Array<{ level: Int16Array; kind: Uint8Array }>;
  pits: Record<string, number>;
  mouths: number[];
  climbs: Array<{ tile: number; foot: number; top: number; out: number }>;
}

/** The layers of a place's mark (pure): a tile of a layer at its floor's level or at the level the mark says of it; its kind an index of `UNDER_KINDS` plus one. */
export function delveOn(mark: PlanDelve, S: number): DelveOn {
  const layers = mark.t.map((row, li) => {
    const level = new Int16Array(S * S).fill(NO_WORK);
    const kind = new Uint8Array(S * S);
    const base = li === 0 ? undefined : mark.f[li - 1];
    for (let i = 0; i < S * S; i++) {
      const ch = row[i];
      if (ch === '.' || !(ch in CODE_KIND)) continue;
      const lv = mark.s?.[li]?.[i] ?? base;
      if (lv === undefined) continue;
      level[i] = lv;
      kind[i] = UNDER_KINDS.indexOf(CODE_KIND[ch]) + 1;
    }
    return { level, kind };
  });
  const climbs = (mark.c ?? []).flatMap(([li, tile, out]) => {
    const foot = layers[li]?.level[tile], top = mark.f[li - 2];
    return foot !== undefined && foot !== NO_WORK && top !== undefined ? [{ tile, foot, top, out }] : [];
  });
  return { layers, pits: { ...(mark.p ?? {}) }, mouths: [...(mark.o ?? [])], climbs };
}
