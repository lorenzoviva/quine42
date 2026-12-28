// The plan of the storeys of a complex (T723, C1 of the chain of docs/design/catena-delle-scale.md §§ 2-4; ADR-0386; the proposal of T680,
// docs/design/planimetria-complessi.md, with the author's answers of 6/12 and of 15/12): the two layers of the chain between the massing and
// the walls, as programs of the library on sheets the kernel prepares (sheet.ts).
//
//   - **the storey** (layer 7): a program of the module (`plans`) divides the room bays of a storey of a building into **units**, each of a
//     **kind of unit** (`units`), and draws the common parts (the hall from the street door to the stair, the gallery);
//   - **the unit** (layer 8): the program of its kind of unit lays out its **rooms**, each with its function.
//
// The program says who stands where; the kernel guarantees what must hold whatever the program is: every unit has one way in, from the common
// parts or from the open ground; nobody's home is on the way to another; a unit has the fewest bays and the rooms its kind asks (a dwelling a
// kitchen, a bathroom and a bedroom: the author's minimums); nobody enters through a bathroom; every room has one door, a tree from the
// unit's door. A program that does not hold goes down by steps: the next seed, the next entry of the pool, then the kernel's own rule
// (T680's, brought here with the minimums), which lays out any massing; a world without programs is plainer, never broken.
//
// The pool is said by name, never drawn among all the entries of the module: a typology names the programs of its storeys (`plan`), a program
// of a storey the kinds of unit of its letters. So an entry the module gains later changes nothing of what was composed (the study's § 3.6).
//
// Nothing here is woven yet: no voxel of a complex changes with this file. The plan is a pure function of the massing, of what each building
// is (its typology), of the module's entries and of the seed; who dresses it (the masks of the wave, the walls, the doors) comes next (C2).
// Pure: never the clock, never the order things load in.

import type { ComplexBuilding, ComplexMassing, TypologySpec } from './complex';
import { ROOM_USES, builtRole, type BuildingUse, type RoomUse } from './brickfabric';
import { hash32 } from './rng';
import { DX, DY } from '../mj/wfc';
import { SHEET_LIMITS, drawOrder, hint, newSheet, put, runSheet, sheetParts, sheetProgramErrors, shortOf, stepDown, type Sheet, type SheetCell } from './sheet';

// ---------------------------------------------------------------- the format: the kinds of unit and the programs of the storeys

/**
 * What a unit is: the common parts (the hall, the gallery), a dwelling, rooms to let, a shop, the public hall of a tavern or of a restaurant
 * (with its kitchen), a garage, a storeroom. A closed axis: what the world calls each is in the names of the module's entries.
 */
export const UNIT_KINDS = ['common', 'dwelling', 'lodging', 'shop', 'hall', 'garage', 'storage'] as const;
export type UnitKind = (typeof UNIT_KINDS)[number];

/**
 * What a room of the plan is for: the kernel's functions of a room (`ROOM_USES`), the common hall and the gallery (`hall`), where a vehicle or
 * a mount stands (`garage`), the fitting rooms of a clothes shop (`fitting`), the vending machines (`vending`) among them since the furnishing
 * reads them (T727, C5): one axis.
 */
export const PLAN_USES = ROOM_USES;
export type PlanUse = RoomUse;

/** The doors of a plan: the street door of a building, the door of a home, a door between two rooms, a shop's, a garage's, a terrace's, the stair's own. */
export const DOOR_TYPES = ['main', 'front', 'inner', 'shop', 'garage', 'terrace', 'stair'] as const;
export type DoorType = (typeof DOOR_TYPES)[number];

/** The bounds of what a module says of its plans (rule 7). */
export const PLAN_LIMITS = { units: 48, plans: 48, pool: 6, name: 200, concept: 80, need: 4, bays: 64, split: 4, tags: 6, zones: 4 } as const;

/**
 * What is smaller than a bay in a room (T727, C5; catena § 4.6): the fitting rooms (two or three booths with their curtain), the till by the
 * door, a vending machine, the corner where one cooks in a living room, the closet in a wall. A zone is furniture, never walls: a strip of a
 * bay against one of its walls, a tile deep, where the furnishing puts the pieces of the library that say that place.
 */
export const ZONE_KINDS = ['fitting', 'till', 'vending', 'kitchenette', 'closet'] as const;
export type ZoneKind = (typeof ZONE_KINDS)[number];
/** Where in its room a zone stands: by the door it is entered from, or at the far end. */
export const ZONE_PLACES = ['door', 'back'] as const;
export type ZonePlace = (typeof ZONE_PLACES)[number];

/** A zone of a kind of unit (`UnitTypeSpec.zones`): which, in the first room of which function, where. */
export interface ZoneSpec {
  zone: ZoneKind;
  use: RoomUse;
  at?: ZonePlace;
}

/** The kernel's zones for what a unit is, where its kind says none (T727): a shop's till by its door. */
export const KIND_ZONES: Readonly<Partial<Record<UnitKind, readonly ZoneSpec[]>>> = {
  shop: [{ zone: 'till', use: 'shop', at: 'door' }],
};

/** The zones of a unit: its kind's own, or the kernel's for what it is. */
export const zonesOf = (kind: UnitKind, t?: Pick<UnitTypeSpec, 'zones'>): readonly ZoneSpec[] => t?.zones ?? KIND_ZONES[kind] ?? [];

/** The letters the kernel prepares on the sheet of a storey and on the sheet of a unit: a program decides none of them. */
export const STOREY_SHEET = 'UeTSOX';
export const UNIT_SHEET = 'UEOSXN';

/**
 * A kind of unit of the module (`units`): what the world calls it, what it is (`unit`), the program of its rooms on the sheet of a unit
 * (`plans/<name>.xml`), the function of the rooms of every letter the program leaves, its minimums (`needs`: the fewest rooms of a function,
 * beside the kernel's own for what it is, `KIND_NEEDS`; `bays.min`: the fewest bays it takes). `whole`: a whole house, one unit on all the
 * storeys of its building, the stair its own, its minimums counted on all its storeys together.
 */
export interface UnitTypeSpec {
  id: string;
  name: string;
  unit: UnitKind;
  program: string;
  letters: Record<string, PlanUse>;
  needs?: Partial<Record<PlanUse, number>>;
  bays?: { min?: number; max?: number };
  whole?: true;
  tags?: string[];
  /** Its zones (T727): what is smaller than a bay in its rooms; absent, the kernel's for what it is (`KIND_ZONES`). */
  zones?: ZoneSpec[];
  /**
   * Where its door is first (T742, the precincts): `common`, on a common part where the unit touches one (a shop of a gallery opens on the
   * gallery), before the open ground; elsewhere as what it is. `stair` (T846, the halls of a great work): a plain door on the open ground, and above it
   * the stair's, as a home has; never a shop's. Absent, as what it is (a shop on the street first).
   */
  opens?: 'common' | 'stair';
}

/**
 * A program of a storey of the module (`plans`): what the world calls such a storey, its program on the sheet of a storey
 * (`plans/<name>.xml`), and the kind of unit of every letter it leaves on a bay: an id of `units`, or several with their weights (the kernel
 * draws one a unit, from the seed and the unit's place). `bays`: the room bays of a storey it is for (a gallery only on a large one).
 * `split`: the bays from which a part of the storey holds two units, three…: the kernel offers the program that many ways in from the stair.
 * `small`: what a part too small for every unit of its letters becomes (a garage on a street, a storeroom), by weight.
 */
export interface StoreyPlanSpec {
  name: string;
  concept: string;
  program: string;
  letters: Record<string, string | Record<string, number>>;
  bays?: { min?: number; max?: number };
  split?: number[];
  small?: Record<string, number>;
}

/**
 * The programs of the storeys a typology names (`TypologySpec.plan`): on the ground, above, on the top storey; each a name or a few, in order.
 * `first` (T837) the storey over the ground where there are others above it (the great hall of a keep), else as `upper`.
 */
export interface TypologyPlan {
  ground?: string | string[];
  first?: string | string[];
  upper?: string | string[];
  top?: string | string[];
}
export const PLAN_LEVELS = ['ground', 'first', 'upper', 'top'] as const;
export type PlanLevel = (typeof PLAN_LEVELS)[number];

const NAME_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;
export const PLAN_PROGRAM_RE = /^plans\/[a-z0-9][a-z0-9-]{0,39}\.xml$/;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
const weightOk = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;

/**
 * What the kernel asks of a unit for what it is, whatever its kind says (the author's of 6/12: a dwelling a kitchen, a bathroom and a
 * bedroom; rooms to let a room, the bathroom as it comes). A shop and a public hall ask what their own kind says (a clothes shop its
 * fitting rooms).
 */
export const KIND_NEEDS: Readonly<Record<UnitKind, Readonly<Partial<Record<PlanUse, number>>>>> = {
  common: {},
  dwelling: { kitchen: 1, bathroom: 1, bedroom: 1 },
  lodging: { 'hotel-room': 1 },
  shop: {},
  hall: {},
  garage: { garage: 1 },
  storage: { storeroom: 1 },
};

/** Why a layout is put aside where an outdoor stair arrives in a room nobody goes through (T724). */
const HEAD_ROOM = 'una scala esterna arriva in un bagno o in un ripostiglio';

/** The rooms nobody goes through to reach another: a bathroom, a storeroom, the fitting rooms. */
const DEAD: ReadonlySet<PlanUse> = new Set<PlanUse>(['bathroom', 'storeroom', 'fitting']);

/** The minimums of a kind of unit: the kernel's for what it is and its own, the larger of the two. */
export function needsOf(t: Pick<UnitTypeSpec, 'unit' | 'needs'>): Partial<Record<PlanUse, number>> {
  const out: Partial<Record<PlanUse, number>> = { ...KIND_NEEDS[t.unit] };
  for (const [use, n] of Object.entries(t.needs ?? {})) out[use as PlanUse] = Math.max(out[use as PlanUse] ?? 0, n ?? 0);
  return out;
}

/** The fewest bays a kind of unit takes: its own, and a bay for every room it must have (a room is a bay at least). */
export function leastBays(t: Pick<UnitTypeSpec, 'unit' | 'needs' | 'bays'>): number {
  const rooms = Object.values(needsOf(t)).reduce((a: number, n) => a + (n ?? 0), 0);
  return Math.max(1, t.bays?.min ?? 1, rooms);
}

/** The programs of a storey a typology names for a level: its own, else for the top one and the first those above the ground. */
export const plansAt = (t: Pick<TypologySpec, 'plan'>, level: PlanLevel): string[] => namesOf(t.plan?.[level] ?? (level === 'top' || level === 'first' ? t.plan?.upper : undefined));

/** What is wrong with a manifest's `units` (rule 2): the shape of every kind of unit. */
export function unitsErrors(raw: unknown): string[] {
  if (!Array.isArray(raw) || !raw.length) return ['units deve essere una lista non vuota'];
  const out: string[] = [];
  if (raw.length > PLAN_LIMITS.units) out.push(`units: al più ${PLAN_LIMITS.units}`);
  const ids = new Set<string>();
  for (const u of raw) {
    if (!isObj(u) || typeof u.id !== 'string' || !NAME_RE.test(u.id)) {
      out.push('un tipo di unità senza un id semplice');
      continue;
    }
    const at = `tipo di unità ${u.id}`;
    if (ids.has(u.id)) out.push(`${at}: id ripetuto`);
    ids.add(u.id);
    if (typeof u.name !== 'string' || !u.name.trim() || u.name.length > PLAN_LIMITS.name) out.push(`${at}: name, ciò che il mondo lo chiama`);
    if (!(UNIT_KINDS as readonly unknown[]).includes(u.unit)) out.push(`${at}: unit uno tra ${UNIT_KINDS.join(', ')}`);
    if (typeof u.program !== 'string' || !PLAN_PROGRAM_RE.test(u.program)) out.push(`${at}: program, "plans/<nome>.xml" nella cartella del modulo`);
    const letters = u.letters;
    const uses = new Set<string>();
    if (!isObj(letters) || !Object.keys(letters).length || Object.keys(letters).length > SHEET_LIMITS.letters) out.push(`${at}: letters, da 1 a ${SHEET_LIMITS.letters} lettere → funzione della stanza`);
    else
      for (const [l, use] of Object.entries(letters)) {
        if (!/^[A-Za-z]$/.test(l) || UNIT_SHEET.includes(l)) out.push(`${at}: "${l}" non è una lettera sua (${[...UNIT_SHEET].join(' ')} le prepara il kernel)`);
        if (!(PLAN_USES as readonly unknown[]).includes(use)) out.push(`${at}: letters.${l}, una funzione tra ${PLAN_USES.join(', ')}`);
        else uses.add(use as string);
      }
    if (u.needs !== undefined) {
      if (!isObj(u.needs)) out.push(`${at}: needs, funzione → quante stanze al minimo`);
      else
        for (const [use, n] of Object.entries(u.needs)) {
          if (!(PLAN_USES as readonly unknown[]).includes(use) || !whole(n, 1, PLAN_LIMITS.need)) out.push(`${at}: needs.${use}, un intero da 1 a ${PLAN_LIMITS.need} per una funzione di stanza`);
          else if (uses.size && !uses.has(use)) out.push(`${at}: needs.${use}, ma nessuna sua lettera è ${use}`);
        }
    }
    // What it is asks rooms too (a dwelling a kitchen, a bathroom, a bedroom): its letters must be able to make them.
    if ((UNIT_KINDS as readonly unknown[]).includes(u.unit) && uses.size) for (const use of Object.keys(KIND_NEEDS[u.unit as UnitKind])) if (!uses.has(use)) out.push(`${at}: una unità ${String(u.unit)} ha ${use}, ma nessuna sua lettera lo è`);
    if (u.bays !== undefined) {
      const b = u.bays;
      if (!isObj(b) || Object.keys(b).some((k) => k !== 'min' && k !== 'max') || (b.min === undefined && b.max === undefined) || (b.min !== undefined && !whole(b.min, 1, PLAN_LIMITS.bays)) || (b.max !== undefined && !whole(b.max, 1, PLAN_LIMITS.bays))) out.push(`${at}: bays { min, max }, i vani che prende, interi da 1 a ${PLAN_LIMITS.bays}`);
      else if (typeof b.min === 'number' && typeof b.max === 'number' && b.min > b.max) out.push(`${at}: bays, min oltre max`);
    }
    if (u.whole !== undefined && u.whole !== true) out.push(`${at}: whole, solo true (una casa intera)`);
    if (u.whole === true && u.unit !== 'dwelling') out.push(`${at}: whole vale per un'abitazione (unit dwelling)`);
    // T742: the door on a common part first; a common part has no door of its own, a garage opens only on a street.
    if (u.opens !== undefined && u.opens !== 'common' && u.opens !== 'stair') out.push(`${at}: opens, "common" (la porta su una parte comune) o "stair" (sul suolo aperto, e di sopra sulla scala)`);
    else if (u.opens !== undefined && (u.unit === 'common' || u.unit === 'garage')) out.push(`${at}: opens vale per un'unità con la porta sua, mai una parte comune né una rimessa`);
    if (u.tags !== undefined && (!Array.isArray(u.tags) || u.tags.length > PLAN_LIMITS.tags || !u.tags.every((t) => typeof t === 'string' && NAME_RE.test(t)))) out.push(`${at}: tags, al più ${PLAN_LIMITS.tags} nomi semplici`);
    if (u.zones !== undefined) {
      if (!Array.isArray(u.zones) || u.zones.length > PLAN_LIMITS.zones) out.push(`${at}: zones, al più ${PLAN_LIMITS.zones} zone { zone, use, at }`);
      else
        for (const z of u.zones) {
          if (!isObj(z) || Object.keys(z).some((k) => k !== 'zone' && k !== 'use' && k !== 'at')) out.push(`${at}: una zona è { zone, use, at }`);
          else if (!(ZONE_KINDS as readonly unknown[]).includes(z.zone)) out.push(`${at}: zones, zone una tra ${ZONE_KINDS.join(', ')}`);
          else if (!(ROOM_USES as readonly unknown[]).includes(z.use) || (uses.size && !uses.has(z.use as string))) out.push(`${at}: zones.${String(z.zone)}, use la funzione di una sua stanza`);
          else if (z.at !== undefined && !(ZONE_PLACES as readonly unknown[]).includes(z.at)) out.push(`${at}: zones.${String(z.zone)}, at uno tra ${ZONE_PLACES.join(', ')}`);
        }
    }
  }
  return out;
}

/** What is wrong with a manifest's `plans` (rule 2): the shape of every program of a storey, the kinds of unit it names among `units`. */
export function plansErrors(raw: unknown, units: ReadonlyArray<Pick<UnitTypeSpec, 'id' | 'unit'>>): string[] {
  if (!Array.isArray(raw) || !raw.length) return ['plans deve essere una lista non vuota'];
  const out: string[] = [];
  if (raw.length > PLAN_LIMITS.plans) out.push(`plans: al più ${PLAN_LIMITS.plans}`);
  const kindOf = new Map(units.map((u) => [u.id, u.unit]));
  const names = new Set<string>();
  for (const p of raw) {
    if (!isObj(p) || typeof p.name !== 'string' || !NAME_RE.test(p.name)) {
      out.push('un programma di piano senza un nome semplice');
      continue;
    }
    const at = `programma di piano ${p.name}`;
    if (names.has(p.name)) out.push(`${at}: nome ripetuto`);
    names.add(p.name);
    if (typeof p.concept !== 'string' || !p.concept.trim() || p.concept.length > PLAN_LIMITS.concept) out.push(`${at}: concept, ciò che il mondo chiama un piano così`);
    if (typeof p.program !== 'string' || !PLAN_PROGRAM_RE.test(p.program)) out.push(`${at}: program, "plans/<nome>.xml" nella cartella del modulo`);
    const pool = (v: unknown, where: string): void => {
      const ids = typeof v === 'string' ? [v] : isObj(v) ? Object.keys(v) : [];
      if (!ids.length || ids.length > PLAN_LIMITS.pool) return void out.push(`${at}: ${where}, un tipo di unità o al più ${PLAN_LIMITS.pool} coi loro pesi`);
      if (isObj(v) && (Object.values(v).some((w) => !weightOk(w)) || !Object.values(v).some((w) => weightOk(w) && w > 0))) out.push(`${at}: ${where}, ogni peso da 0 a 100, uno almeno sopra 0`);
      const unknown = ids.filter((id) => !kindOf.has(id));
      if (unknown.length) out.push(`${at}: ${where}, tipi di unità che il modulo non ha: ${unknown.slice(0, 4).join(', ')}`);
      else if (where !== 'small' && new Set(ids.map((id) => kindOf.get(id))).size > 1) out.push(`${at}: ${where}, i tipi di una lettera sono unità della stessa specie (unit)`);
    };
    if (!isObj(p.letters) || !Object.keys(p.letters).length || Object.keys(p.letters).length > SHEET_LIMITS.letters) out.push(`${at}: letters, da 1 a ${SHEET_LIMITS.letters} lettere → tipo di unità`);
    else
      for (const [l, v] of Object.entries(p.letters)) {
        if (!/^[A-Za-z]$/.test(l) || STOREY_SHEET.includes(l)) out.push(`${at}: "${l}" non è una lettera sua (${[...STOREY_SHEET].join(' ')} le prepara il kernel)`);
        pool(v, `letters.${l}`);
      }
    if (p.small !== undefined) {
      if (!isObj(p.small)) out.push(`${at}: small, tipo di unità → peso`);
      else {
        pool(p.small, 'small');
        const wrong = Object.keys(p.small).filter((id) => kindOf.has(id) && !['garage', 'storage', 'shop'].includes(kindOf.get(id)!));
        if (wrong.length) out.push(`${at}: small, solo rimesse, ripostigli e botteghe (${wrong.slice(0, 3).join(', ')} no): mai un'abitazione sotto il suo minimo`);
      }
    }
    if (p.bays !== undefined) {
      const b = p.bays;
      if (!isObj(b) || Object.keys(b).some((k) => k !== 'min' && k !== 'max') || (b.min === undefined && b.max === undefined) || (b.min !== undefined && !whole(b.min, 1, 225)) || (b.max !== undefined && !whole(b.max, 1, 225))) out.push(`${at}: bays { min, max }, i vani di stanza di un piano per cui è scritto`);
      else if (typeof b.min === 'number' && typeof b.max === 'number' && b.min > b.max) out.push(`${at}: bays, min oltre max`);
    }
    if (p.split !== undefined && (!Array.isArray(p.split) || !p.split.length || p.split.length > PLAN_LIMITS.split || !p.split.every((n, k) => whole(n, 2, 225) && (k === 0 || n > (p.split as number[])[k - 1])))) out.push(`${at}: split, i vani da cui una parte del piano tiene due unità, tre…: interi crescenti, al più ${PLAN_LIMITS.split}`);
  }
  return out;
}

/** The programs a level of a typology's plan names. */
const namesOf = (v: unknown): string[] => (typeof v === 'string' ? [v] : Array.isArray(v) ? (v.filter((x) => typeof x === 'string') as string[]) : []);

/** What is wrong with the `plan` of a typology (rule 2): the programs of its storeys by name, one or a few a level. */
export function typologyPlanErrors(raw: unknown): string[] {
  if (!isObj(raw) || !Object.keys(raw).length) return ['plan { ground, upper, top }, i programmi dei suoi piani per nome'];
  const out: string[] = [];
  for (const [k, v] of Object.entries(raw)) {
    if (!(PLAN_LEVELS as readonly string[]).includes(k)) out.push(`plan: ${k} non è un piano (${PLAN_LEVELS.join(', ')})`);
    else if (!(typeof v === 'string' ? NAME_RE.test(v) : Array.isArray(v) && v.length >= 1 && v.length <= PLAN_LIMITS.pool && v.every((n) => typeof n === 'string' && NAME_RE.test(n)))) out.push(`plan.${k}: il nome di un programma di piano, o al più ${PLAN_LIMITS.pool} in ordine`);
  }
  return out;
}

/**
 * What is wrong with the plans a manifest says (rule 2): `units` and `plans` beside the massings and the typologies, the programs the
 * typologies name among `plans`. With `files` (the module's, `dir` its folder) the programs too: there, and what their entry says they leave.
 */
export function planErrors(m: { massings?: unknown; typologies?: unknown; units?: unknown; plans?: unknown }, files?: Readonly<Record<string, string>>, dir = ''): string[] {
  const out: string[] = [];
  if ((m.units !== undefined || m.plans !== undefined) && m.massings === undefined) out.push('units e plans stanno accanto a massings: le planimetrie dei complessi del modulo');
  if (m.plans !== undefined && m.units === undefined) out.push('plans vuole units: un programma di piano nomina i tipi di unità del modulo');
  if (m.units !== undefined) out.push(...unitsErrors(m.units));
  const units = Array.isArray(m.units) ? m.units.flatMap((u) => (isObj(u) && typeof u.id === 'string' && (UNIT_KINDS as readonly unknown[]).includes(u.unit) ? [{ id: u.id, unit: u.unit as UnitKind }] : [])) : [];
  if (m.plans !== undefined) out.push(...plansErrors(m.plans, units));
  const plans = new Set(Array.isArray(m.plans) ? m.plans.flatMap((p) => (isObj(p) && typeof p.name === 'string' ? [p.name] : [])) : []);
  if (Array.isArray(m.typologies))
    for (const t of m.typologies) {
      if (!isObj(t) || t.plan === undefined) continue;
      const shape = typologyPlanErrors(t.plan);
      out.push(...shape.map((e) => `tipologia ${String(t.id)}: ${e}`));
      if (shape.length || !isObj(t.plan)) continue;
      const unknown = Object.values(t.plan).flatMap(namesOf).filter((n) => !plans.has(n));
      if (unknown.length) out.push(`tipologia ${String(t.id)}: plan nomina programmi di piano che il modulo non ha: ${[...new Set(unknown)].slice(0, 4).join(', ')}`);
    }
  if (!files || out.length) return out;
  for (const u of (m.units ?? []) as UnitTypeSpec[]) out.push(...sheetProgramErrors(files[dir + u.program], Object.keys(u.letters), UNIT_SHEET, `tipo di unità ${u.id}`));
  for (const p of (m.plans ?? []) as StoreyPlanSpec[]) out.push(...sheetProgramErrors(files[dir + p.program], Object.keys(p.letters), STOREY_SHEET, `programma di piano ${p.name}`));
  return out;
}

/** A kind of unit with its program read. */
export interface UnitType extends UnitTypeSpec {
  xml: string;
}

/** A program of a storey with its program read and the kinds of unit of its letters. */
export interface StoreyPlan extends StoreyPlanSpec {
  xml: string;
  pools: Record<string, Array<{ id: string; weight: number; type: UnitType }>>;
  smalls: Array<{ id: string; weight: number; type: UnitType }>;
}

/** The plans of a module as the kernel reads them: its kinds of unit and its programs of the storeys, by name. */
export interface PlanLibrary {
  units: ReadonlyMap<string, UnitType>;
  plans: ReadonlyMap<string, StoreyPlan>;
}

/**
 * The library of the plans of a module from its entries and its files (`moduleFiles`): an entry whose program is not among the files is
 * left out, and a program of a storey that names a kind of unit left out with it (the kernel's rule serves in their place). Undefined where
 * the module says none.
 */
export function planLibrary(mod: { dir: string; units?: readonly UnitTypeSpec[]; plans?: readonly StoreyPlanSpec[] }, files: Readonly<Record<string, string>>): PlanLibrary | undefined {
  if (!mod.units?.length) return undefined;
  const units = new Map<string, UnitType>();
  for (const u of mod.units) {
    const xml = files[mod.dir + u.program];
    if (typeof xml === 'string' && xml.length <= SHEET_LIMITS.program) units.set(u.id, { ...u, xml });
  }
  const plans = new Map<string, StoreyPlan>();
  for (const p of mod.plans ?? []) {
    const xml = files[mod.dir + p.program];
    if (typeof xml !== 'string' || xml.length > SHEET_LIMITS.program) continue;
    const pool = (v: string | Record<string, number>) => (typeof v === 'string' ? [{ id: v, weight: 1 }] : Object.entries(v).map(([id, weight]) => ({ id, weight }))).map((e) => ({ ...e, type: units.get(e.id)! }));
    const pools: StoreyPlan['pools'] = {};
    let complete = true;
    for (const [l, v] of Object.entries(p.letters)) {
      pools[l] = pool(v);
      if (pools[l].some((e) => !e.type)) complete = false;
    }
    if (!complete) continue;
    plans.set(p.name, { ...p, xml, pools, smalls: pool(p.small ?? {}).filter((e) => e.type) });
  }
  return { units, plans };
}

// ---------------------------------------------------------------- the massing as the plan reads it

const ROOM = new Set(['H', 'B']);
/** The landings of the segments of a stair core and their flights. */
const LANDING: Readonly<Record<string, string>> = { q: 'Q', k: 'K', j: 'J' };
/** The landings of a stair that winds in one bay (T837): its flights are in the same bay, behind the side it looks to. */
const WINDING = new Set([...'iI']);
/** What stands behind a wall with no window: a room, the stair core, its turret; a tower and the gate through a building (T837). */
const INDOOR = new Set([...'HBqQkKjJTViIWpo']);
const CORE = new Set([...'qQkKjJTViIW']);
const OPEN_GROUND = new Set(['S', 'Y', 'G', 'P']);
/** The letters of a storey one lives in (complex.ts, `STOREY_LETTERS`). */
const STOREY = new Set([...'HBPqQkKjJiIpo']);

/**
 * The open ground outside every court (T837): what one reaches from the ring of the grid without passing under a gate (`p`). The rest of the
 * open ground is a court: where the doors of a building one enters from the court are.
 */
export function outerGround(m: Pick<ComplexMassing, 'X' | 'Y' | 'letter' | 'building'>): ReadonlySet<number> {
  const { X, Y } = m;
  const open = (x: number, y: number) => m.building(x, y) < 0;
  const out = new Set<number>();
  const stack: number[] = [];
  const enter = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= X || y >= Y || out.has(x + y * X) || !open(x, y)) return;
    out.add(x + y * X);
    stack.push(x + y * X);
  };
  for (let x = 0; x < X; x++) enter(x, 0), enter(x, Y - 1);
  for (let y = 0; y < Y; y++) enter(0, y), enter(X - 1, y);
  while (stack.length) {
    const c = stack.pop()!;
    for (let d = 0; d < 4; d++) enter((c % X) + DX[d], Math.floor(c / X) + DY[d]);
  }
  return out;
}

/** The bays from which a room of a building that encloses has the door of a tower's stair too (T837): enough walls are left. */
const WIDE_ROOM = 4;

/** A door of a landing of the stair core: on its front (opposite its flights) or on a flank, toward a room bay of its building. */
interface Way {
  landing: number;
  d: number;
  to: number;
  flank: boolean;
  /** A door on a flank stands at an end of the side: the landing is 12 voxels deep, at the front of its bay (`lo` the voxels 2-13, `hi` 18-29). */
  off?: 'lo' | 'hi';
}

/** Where a door of the ground storey may stand: on a street or on a lane of the ring (`S`), on a yard, a garden, a portico. */
interface GroundDoor {
  cls: 'S' | 'Y' | 'G' | 'P';
  /** A street proper (a vehicle passes), not a lane of the ring. */
  street: boolean;
}

function reading(m: ComplexMassing, buildings: readonly ComplexBuilding[] = []) {
  const { X, Y, Z } = m;
  // The buildings one enters from the court (T837), and the ground that is outside every court.
  const court = new Set(buildings.filter((b) => b.typology.entry === 'court').map((b) => b.index));
  const outer = court.size ? outerGround(m) : undefined;
  const plane = X * Y;
  const idx = (x: number, y: number, z: number) => x + y * X + z * plane;
  const pos = (i: number): [number, number, number] => [i % X, Math.floor(i / X) % Y, Math.floor(i / plane)];
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < X && y < Y;
  const step = (i: number, d: number): number => {
    const x = (i % X) + DX[d], y = (Math.floor(i / X) % Y) + DY[d];
    return inside(x, y) ? x + y * X + Math.floor(i / plane) * plane : -1;
  };
  const letter = (i: number) => m.letter(i % X, Math.floor(i / X) % Y, Math.floor(i / plane));
  const building = (i: number) => m.building(i % X, Math.floor(i / X) % Y);
  /** What stands beyond a side: the letter there (out of the grid the street on the ground, the air above). */
  const beyond = (i: number, d: number) => m.letter((i % X) + DX[d], (Math.floor(i / X) % Y) + DY[d], Math.floor(i / plane));
  const room = (i: number, b: number) => i >= 0 && building(i) === b && ROOM.has(letter(i));
  /** A wall with no window: beyond it a room or a stair of a building, or the slab of a roof against it. */
  const blind = (i: number, d: number): boolean => {
    const j = step(i, d);
    return (j >= 0 && building(j) >= 0 && INDOOR.has(letter(j))) || beyond(i, d) === 'F';
  };
  const doorOn = (i: number, d: number): GroundDoor | undefined => {
    if (i >= plane) return undefined;
    const L = beyond(i, d);
    if (!OPEN_GROUND.has(L)) return undefined;
    const j = step(i, d);
    const nb = j >= 0 ? building(j) : -1;
    // Never a door on the ground outside of a building one enters from its court (T837).
    if (outer && court.has(building(i)) && (j < 0 || outer.has(j))) return undefined;
    // The portico of another building is its own: between two buildings a wall, always.
    if (L === 'P') return nb < 0 || nb === building(i) ? { cls: 'P', street: false } : undefined;
    if (nb >= 0) return undefined;
    if (L === 'S') return { cls: 'S', street: true };
    // The lanes around a lot (the ring of its grid) are its front, as a street is.
    const x = (i % X) + DX[d], y = (Math.floor(i / X) % Y) + DY[d];
    const ring = !inside(x, y) || x === 0 || y === 0 || x === X - 1 || y === Y - 1;
    return ring && L === 'Y' ? { cls: 'S', street: false } : { cls: L as 'Y' | 'G', street: false };
  };
  // The side a winding stair looks to (T837): its landing is the front half of its bay, so it opens on that side and on the two beside it. The
  // one that leaves out the least of what stands around it, storey by storey (the rooms and the terraces of its building, the court): the same
  // for all its storeys, for the stair is one.
  const fronts = new Map<number, number>();
  const frontOf = (column: number): number => {
    const known = fronts.get(column);
    if (known !== undefined) return known;
    const near = [0, 0, 0, 0];
    for (let z = 0; z < Z; z++) {
      const i = column + z * plane;
      if (!WINDING.has(letter(i))) continue;
      for (let d = 0; d < 4; d++) {
        const j = step(i, d);
        if (j >= 0 && building(j) === building(i) && (ROOM.has(letter(j)) || letter(j) === 'R')) near[d] += 2;
        else if (doorOn(i, d)) near[d] += 1;
      }
    }
    const reach = (f: number) => near[f] + near[(f + 1) % 4] + near[(f + 3) % 4];
    const best = [0, 1, 2, 3].reduce((a, f) => (reach(f) > reach(a) || (reach(f) === reach(a) && near[f] > near[a]) ? f : a));
    fronts.set(column, best);
    return best;
  };
  return { X, Y, Z, plane, N: plane * Z, idx, pos, inside, step, letter, building, beyond, room, blind, doorOn, frontOf };
}
type Reading = ReturnType<typeof reading>;

/** The bays of `allowed` reached from `from` by side, nearest first. */
function flood(g: Reading, from: number, allowed: ReadonlySet<number>): number[] {
  const out = [from];
  const seen = new Set([from]);
  for (let k = 0; k < out.length; k++)
    for (let d = 0; d < 4; d++) {
      const j = g.step(out[k], d);
      if (j >= 0 && allowed.has(j) && !seen.has(j)) seen.add(j), out.push(j);
    }
  return out;
}

/** Bays side by side, part by part, in the order of their first bay. */
function components(g: Reading, bays: readonly number[]): number[][] {
  const left = new Set(bays);
  const out: number[][] = [];
  for (const i of [...bays].sort((a, b) => a - b)) {
    if (!left.has(i)) continue;
    const part = flood(g, i, left);
    for (const j of part) left.delete(j);
    out.push(part);
  }
  return out;
}

/** A storey of a building as the plan reads it: its room bays part by part, the landings of its stair with their doors, the ways in from outside. */
interface StoreyRead {
  b: ComplexBuilding;
  z: number;
  rooms: number[];
  parts: number[][];
  landings: number[];
  /** The doors of the landings toward its rooms: the front of a landing before its flanks, the landings in their order. */
  ways: Way[];
  /** The door sides of a landing of the ground that give on the open ground: where the stair's own street door may stand. */
  mains: Array<{ landing: number; d: number; flank: boolean; off?: 'lo' | 'hi' }>;
  /** The heads of the outdoor stairs beside its rooms. */
  heads: Array<{ bay: number; d: number }>;
}

function readStorey(g: Reading, b: ComplexBuilding, z: number): StoreyRead {
  const rooms: number[] = [];
  const landings: number[] = [];
  const ways: Way[] = [];
  const mains: StoreyRead['mains'] = [];
  const heads: StoreyRead['heads'] = [];
  for (const c of [...b.columns].sort((p, q) => p.y - q.y || p.x - q.x)) {
    const i = g.idx(c.x, c.y, z);
    const L = g.letter(i);
    if (ROOM.has(L)) {
      rooms.push(i);
      // The head of an outdoor stair (the massing's: `u` under `Z` beside a room), where the stair arrives: its top opens away from its
      // foot (`x`), so the room is the one in line with it, never one on a flank of its landing (T724: a railing stands there).
      if (z > 0)
        for (let d = 0; d < 4; d++) {
          const head = g.step(i, d);
          if (head < 0 || g.letter(head) !== 'Z' || g.letter(head - g.plane) !== 'u') continue;
          const foot = g.step(head, d);
          if (foot >= 0 && g.letter(foot - g.plane) === 'x') heads.push({ bay: i, d });
        }
      continue;
    }
    if (WINDING.has(L)) {
      // A winding stair (T837): the landing in the front half of its bay, its doors before it and on its two flanks, at their front end.
      landings.push(i);
      const front = g.frontOf(i % g.plane);
      const off = front >= 2 ? 'lo' : 'hi';
      for (const d of [front, (front + 3) % 4, (front + 1) % 4]) {
        const j = g.step(i, d);
        if (g.room(j, b.index)) ways.push({ landing: i, d, to: j, flank: d !== front, ...(d !== front ? { off } : {}) });
        else if (g.doorOn(i, d)) mains.push({ landing: i, d, flank: d !== front, ...(d !== front ? { off } : {}) });
      }
      continue;
    }
    if (!(L in LANDING)) continue;
    const flights = [0, 1, 2, 3].find((d) => g.step(i, d) >= 0 && g.building(g.step(i, d)) === b.index && g.letter(g.step(i, d)) === LANDING[L]);
    if (flights === undefined) continue;
    landings.push(i);
    const front = (flights + 2) % 4;
    // The landing lies at the front of its bay: along a flank it is the low end where the front is -x or -y, the high end otherwise.
    const off = front >= 2 ? 'lo' : 'hi';
    for (const d of [front, (flights + 1) % 4, (flights + 3) % 4]) {
      const j = g.step(i, d);
      if (g.room(j, b.index)) ways.push({ landing: i, d, to: j, flank: d !== front, ...(d !== front ? { off } : {}) });
      else if (g.doorOn(i, d)) mains.push({ landing: i, d, flank: d !== front, ...(d !== front ? { off } : {}) });
    }
  }
  ways.sort((p, q) => Number(p.flank) - Number(q.flank) || p.landing - q.landing || p.d - q.d);
  return { b, z, rooms, parts: components(g, rooms), landings, ways, mains, heads };
}

/** Whether a part of a storey has a way in: a door of a landing, the head of an outdoor stair, on the ground a side on the open ground. */
function hasWay(g: Reading, s: StoreyRead, part: readonly number[]): boolean {
  const mine = new Set(part);
  if (s.ways.some((w) => mine.has(w.to)) || s.heads.some((h) => mine.has(h.bay))) return true;
  return s.z === 0 && part.some((i) => [0, 1, 2, 3].some((d) => g.doorOn(i, d)));
}

// ---------------------------------------------------------------- the massing mended: the bays with no way in

/** What the kernel mended of a massing so that every room has a way in (`mendWays`). */
export interface Mended {
  massing: ComplexMassing;
  buildings: ComplexBuilding[];
  /** Room bays of the storeys above the ground lowered to the roof of their column: no door of the stair reaches them. */
  lowered: number;
  /** Columns of rooms of the ground storey given to the building beside: shut in by other buildings, they had no way of their own. */
  moved: number;
  /** Rooms the kernel could give no way (shut in, with no building beside to join). */
  problems: string[];
}

/**
 * The massing with a way into every room (the study of T680, § 10 point 7: what a massing leaves with no way in is its defect, and the plan
 * mends it as the massing of neapolis already does for a bay alone: «a bay of a palazzo that no other bay of its storey touches is the roof
 * of its column»). A part of a storey above the ground that no door of a landing of its building reaches (it stands beyond the flights of
 * the stair) and no outdoor stair climbs to is **lowered**: its columns end under it, with the roof they had (a terrace, a slab), the air
 * above, a bridge that reached it gone. A part of the ground storey with no side on the open ground and no door of the stair (shut in by
 * other buildings) is **given to the building beside** it meets most: the wall between them is no longer a party wall. Again, until nothing
 * changes. Pure; the massing given is not changed, and where nothing is mended it is the one given.
 *
 * It is the plan's reading of the massing: the complexes of today are still woven on the massing as it was (no voxel changes with T723),
 * and who dresses the plan weaves this one (C2).
 */
export function mendWays(m: ComplexMassing, buildings: readonly ComplexBuilding[]): Mended {
  const { X, Y, Z } = m;
  const plane = X * Y;
  const over = new Map<number, string>();
  const owner = new Map<number, number>();
  const problems: string[] = [];
  let lowered = 0, moved = 0;
  const view = (): ComplexMassing => ({
    X,
    Y,
    Z,
    letter: (x, y, z) => (x >= 0 && y >= 0 && z >= 0 && x < X && y < Y && z < Z ? (over.get(x + y * X + z * plane) ?? m.letter(x, y, z)) : m.letter(x, y, z)),
    building: (x, y) => (x >= 0 && y >= 0 && x < X && y < Y ? (owner.get(x + y * X) ?? m.building(x, y)) : -1),
  });
  const rebuilt = (cur: ComplexMassing): ComplexBuilding[] =>
    buildings.map((b) => {
      const columns: ComplexBuilding['columns'] = [];
      for (let y = 0; y < Y; y++)
        for (let x = 0; x < X; x++) {
          if (cur.building(x, y) !== b.index) continue;
          let top = 0;
          for (let z = 0; z < Z; z++) if (builtRole(cur.letter(x, y, z))) top = z;
          columns.push({ x, y, top });
        }
      const xs = columns.map((c) => c.x), ys = columns.map((c) => c.y);
      return { ...b, columns, storeys: Math.max(0, ...columns.map((c) => c.top)), box: columns.length ? { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) } : b.box };
    });
  let cur = m;
  let list = [...buildings];
  const shut = new Set<string>();
  for (let round = 0; round < 16; round++) {
    const g = reading(cur, list);
    let changed = false;
    for (const b of list)
      for (let z = 0; z < Z; z++) {
        const s = readStorey(g, b, z);
        for (const part of s.parts) {
          if (hasWay(g, s, part)) continue;
          if (z > 0) {
            for (const i of part) {
              const [x, y] = g.pos(i);
              let top = z;
              while (top < Z && STOREY.has(cur.letter(x, y, top))) top++;
              const roof = top < Z ? cur.letter(x, y, top) : '';
              over.set(i, roof === 'R' || roof === 'F' ? roof : 'F');
              lowered++;
              for (let zz = z; zz < Z; zz++) {
                if (zz > z) {
                  if (ROOM.has(cur.letter(x, y, zz))) lowered++;
                  over.set(g.idx(x, y, zz), 'A');
                }
                // A bridge that reached the bay at that storey has lost its end.
                for (let d = 0; d < 4; d++) {
                  const nx = x + DX[d], ny = y + DY[d];
                  if (g.inside(nx, ny) && cur.letter(nx, ny, zz) === 'N') over.set(g.idx(nx, ny, zz), 'A');
                }
              }
            }
            changed = true;
            continue;
          }
          // On the ground: the building beside it meets most, where a room of it meets a room of the other.
          const meets = new Map<number, number>();
          for (const i of part)
            for (let d = 0; d < 4; d++) {
              const j = g.step(i, d);
              if (j >= 0 && g.building(j) >= 0 && g.building(j) !== b.index && ROOM.has(g.letter(j))) meets.set(g.building(j), (meets.get(g.building(j)) ?? 0) + 1);
            }
          const key = `${b.index}|${part[0]}`;
          const host = [...meets].sort((p, q) => q[1] - p[1] || p[0] - q[0])[0]?.[0];
          if (host === undefined || shut.has(key)) {
            if (!shut.has(key)) problems.push(`edificio ${b.index}: ${part.length} vani a terra chiusi da ogni lato (${part.map((i) => g.pos(i).slice(0, 2).join(',')).join(' ')})`);
            shut.add(key);
            continue;
          }
          shut.add(key);
          for (const i of part) owner.set(i % plane, host);
          moved += part.length;
          changed = true;
        }
      }
    if (!changed) break;
    cur = view();
    list = rebuilt(cur);
  }
  if (!over.size && !owner.size) return { massing: m, buildings: [...buildings], lowered: 0, moved: 0, problems };
  return { massing: cur, buildings: list, lowered, moved, problems };
}

// ---------------------------------------------------------------- the plan

/** A side of a bay as the plan wants it: open inside a room, a wall, a door (in the middle of the side, or at the end where the landing of a stair core lies). */
export interface PlanSide {
  kind: 'open' | 'wall' | 'door';
  off?: 'lo' | 'hi';
}

export interface PlanDoor {
  /** The bay it is a door of and its side (0 +x, 1 +y, 2 -x, 3 -y). */
  at: [number, number, number];
  d: number;
  type: DoorType;
  off?: 'lo' | 'hi';
  building: number;
}

export interface PlanUnit {
  building: number;
  /** Its lowest storey, and its highest (a whole house: the storeys of its building). */
  storey: number;
  top: number;
  kind: UnitKind;
  /** Its kind of unit of the module, where a program of the library laid its rooms out; absent, the kernel's rule did. */
  type?: string;
  /** What the world calls it (the name of its kind of unit); absent with the rule. */
  name?: string;
  /** The program of the storey that cut it; absent, the kernel's rule. */
  plan?: string;
  /** The kinds of unit its rooms were asked of, in the order they were tried; absent, none was (the kernel's rule laid them out). */
  asked?: string[];
  bays: number[];
  rooms: number[];
  /** The bay behind its door (the common parts have none: -1). */
  entrance: number;
}

export interface PlanRoom {
  unit: number;
  use: PlanUse;
  storey: number;
  bays: number[];
  /** Walls of its bays onto the open: where a window may stand. */
  open: number;
}

export interface PlanTerrace {
  building: number;
  layer: number;
  bays: number[];
  /** `common` the stair's turret opens on it; a unit, the home beside it; `none` nobody reaches it (it is roofed). */
  owner: 'common' | 'none' | number;
}

/** What made a plan: how many storeys and units a program of the library laid out, how many the kernel's rule, and why the rule had to. */
export interface PlanMade {
  storeys: { program: number; rule: number };
  units: { program: number; rule: number };
  /** Runs of a program on a sheet, and those that held at their first seed. */
  runs: number;
  first: number;
  /** Why a program did not hold (the first reason of each fallback), counted. */
  why: Record<string, number>;
}

export interface ComplexPlan {
  X: number;
  Y: number;
  Z: number;
  units: PlanUnit[];
  rooms: PlanRoom[];
  doors: PlanDoor[];
  terraces: PlanTerrace[];
  /** The unit and the room of every bay (-1 none). */
  unitOf: Int32Array;
  roomOf: Int32Array;
  /** The four sides of a bay the plan decides (a bay of a room, the landing of a stair core); undefined where the wave is free. */
  sides: (i: number) => PlanSide[] | undefined;
  /**
   * The heads of the massing's outdoor stairs (T724): the bay of the room each arrives before and its side, and whether the plan gave it a
   * door there. One with none climbs to a blind wall: who weaves the plan takes that stair away.
   */
  heads: Array<{ bay: number; d: number; door: boolean }>;
  /** The side every winding stair looks to (T837), by its column (x + y·X). */
  fronts?: ReadonlyMap<number, number>;
  /** It has a court (T837): a building of it is entered from there (`TypologySpec.entry`). */
  court?: true;
  /** What the plan could not do: units nobody reaches, rooms without a door. */
  problems: string[];
  made: PlanMade;
}

/** A zone of a plan (T727): its room, what it is, the bay it stands in and the wall it stands against (0 +x, 1 +y, 2 -x, 3 -y). */
export interface PlanZone {
  room: number;
  zone: ZoneKind;
  bay: number;
  d: number;
}

/**
 * The zones of a plan (T727, catena § 4.6): for every unit, those of its kind of unit (`zonesOf`), each in the first of its rooms of the
 * zone's function: by the door (the bay of the room a door of the plan opens into, the first) or at the back (the bay of the room farthest
 * from its doors, walking its bays), against a wall of that bay that is neither open onto the room's other bays nor a door's, the one
 * opposite the door first. A room with no such wall has no zone. Pure: the same plan, the same zones.
 */
export function planZones(plan: Pick<ComplexPlan, 'X' | 'Y' | 'units' | 'rooms' | 'doors' | 'roomOf'>, lib?: Pick<PlanLibrary, 'units'>): PlanZone[] {
  const plane = plan.X * plan.Y;
  const step = (i: number, d: number): number => {
    const x = i % plan.X, y = Math.floor(i / plan.X) % plan.Y;
    const nx = x + DX[d], ny = y + DY[d];
    return nx < 0 || ny < 0 || nx >= plan.X || ny >= plan.Y ? -1 : i + DX[d] + DY[d] * plan.X;
  };
  // The doors of every bay, by side: a door is on both bays it joins.
  const doorSides = new Map<number, Set<number>>();
  const addSide = (i: number, d: number) => (doorSides.get(i) ?? doorSides.set(i, new Set()).get(i)!).add(d);
  for (const door of plan.doors) {
    const i = door.at[0] + door.at[1] * plan.X + door.at[2] * plane;
    addSide(i, door.d);
    const j = step(i, door.d);
    if (j >= 0) addSide(j, (door.d + 2) % 4);
  }
  const out: PlanZone[] = [];
  plan.units.forEach((u) => {
    const specs = zonesOf(u.kind, u.type ? lib?.units.get(u.type) : undefined);
    const taken = new Set<string>();
    for (const spec of specs) {
      const k = u.rooms.find((r) => plan.rooms[r]?.use === spec.use);
      if (k === undefined) continue;
      const room = plan.rooms[k];
      const own = new Set(room.bays);
      const doorBays = room.bays.filter((b) => doorSides.has(b));
      const from = doorBays.length ? doorBays : room.bays.slice(0, 1);
      // The bays of the room by how far they are from its doors.
      const dist = new Map<number, number>(from.map((b) => [b, 0]));
      const queue = [...from];
      for (let q = 0; q < queue.length; q++)
        for (let d = 0; d < 4; d++) {
          const j = step(queue[q], d);
          if (j >= 0 && own.has(j) && !dist.has(j)) dist.set(j, dist.get(queue[q])! + 1), queue.push(j);
        }
      const order = spec.at === 'back' ? [...room.bays].sort((a, b) => (dist.get(b) ?? 0) - (dist.get(a) ?? 0) || a - b) : [...from, ...room.bays.filter((b) => !from.includes(b))];
      let got: PlanZone | undefined;
      for (const bay of order) {
        const doors = doorSides.get(bay) ?? new Set<number>();
        const opposite = [...doors].map((d) => (d + 2) % 4);
        for (const d of [...opposite, 0, 1, 2, 3]) {
          const j = step(bay, d);
          if (doors.has(d) || (j >= 0 && own.has(j)) || taken.has(`${bay},${d}`)) continue;
          got = { room: k, zone: spec.zone, bay, d };
          break;
        }
        if (got) break;
      }
      if (!got) continue;
      taken.add(`${got.bay},${got.d}`);
      out.push(got);
    }
  });
  return out;
}

/** How the kernel's rule lays a storey out where no program does (T680's premises, with the least bays of a dwelling). */
export const PLAN_RULE = { two: 6, three: 9, garages: 0.4, garagesMost: 2, stores: 1 } as const;

/** The public hall of a public building: what its room on the street is. */
const PUBLIC: Partial<Record<BuildingUse, PlanUse>> = { tavern: 'tavern', saloon: 'saloon', bar: 'bar', restaurant: 'dining-hall', inn: 'tavern' };

/** A unit as a storey is laid out, before its door: what it is, the kinds of unit to try for its rooms in order, its bays. */
interface Laid {
  kind: UnitKind;
  types: UnitType[];
  bays: number[];
  /** The program of the storey that cut it. */
  plan?: string;
}

interface DoorDraft {
  i: number;
  d: number;
  type: DoorType;
  off?: 'lo' | 'hi';
}

/** A unit of a building with its door, before it comes into the plan. */
interface Draft extends Laid {
  z: number;
  top: number;
  door?: DoorDraft;
  entrance: number;
  /** Its other doors: the street door and the stair's of a common part, the stair inside a public hall. */
  extra: DoorDraft[];
  /** What its door opens on: the open ground, the landing of a core (its column), a common part (the draft). */
  from?: { open: true } | { core: number } | { common: Draft };
}

/** A storey of a building laid out, with the doors of its units. */
interface Settled {
  drafts: Draft[];
  /** The street doors of the stair itself. */
  mains: DoorDraft[];
}

/** The rooms of a unit as a program or the rule lays them out: the room of its door first. */
interface RoomDraft {
  use: PlanUse;
  bays: number[];
}

/**
 * The plan of a complex from its massing (the header): storey by storey of every building the units, their doors and their rooms, from the
 * programs of the library the typologies name (`lib`, `TypologySpec.plan`) and, where there are none or they do not hold, from the kernel's
 * rule. The massing is the one given: who wants every room with a way in mends it first (`mendWays`).
 */
export function planOf(m: ComplexMassing, buildings: readonly ComplexBuilding[], seed: number, lib?: PlanLibrary): ComplexPlan {
  const g = reading(m, buildings);
  const fronts = new Map<number, number>();
  const { X, Y, Z, N } = g;
  const units: PlanUnit[] = [];
  const rooms: PlanRoom[] = [];
  const doors: PlanDoor[] = [];
  const problems: string[] = [];
  const unitOf = new Int32Array(N).fill(-1);
  const roomOf = new Int32Array(N).fill(-1);
  const doorAt = new Map<string, PlanDoor>();
  const landingSides = new Map<number, PlanSide[]>();
  const made: PlanMade = { storeys: { program: 0, rule: 0 }, units: { program: 0, rule: 0 }, runs: 0, first: 0, why: {} };
  /** The bays where an outdoor stair of the massing arrives (T724): no bathroom nor storeroom of a home stands there, its door is there. */
  const headBays = new Set<number>();
  const headSides = new Set<string>();
  const headList: ComplexPlan['heads'] = [];
  const noted = (why: string) => void (made.why[why] = (made.why[why] ?? 0) + 1);

  const addDoor = (i: number, d: number, type: DoorType, end?: 'lo' | 'hi') => {
    if (doorAt.has(`${i}|${d}`)) return;
    const j = g.step(i, d);
    // A door between two bays of rooms stands at the low end of its side (T724): a bay is two tiles by two with its walls, and a door in
    // the middle of a side leaves no wall a piece of furniture stands against; with every door of a room toward the low end of its side
    // the corner away from them all stays free, whatever doors the room has. A door of a landing stands where the landing is; one onto
    // the open ground, a terrace, the head of a stair in the middle of its side, where the facade has it.
    const off = end ?? (j >= 0 && unitOf[i] >= 0 && unitOf[j] >= 0 ? 'lo' : undefined);
    const door: PlanDoor = { at: g.pos(i), d, type, ...(off ? { off } : {}), building: g.building(i) };
    doors.push(door);
    doorAt.set(`${i}|${d}`, door);
    if (j >= 0) doorAt.set(`${j}|${(d + 2) % 4}`, door);
    for (const [bay, side] of [[i, d], [j, (d + 2) % 4]] as const) {
      const sides = landingSides.get(bay);
      if (sides) sides[side] = { kind: 'door', ...(off ? { off } : {}) };
    }
  };
  const openWalls = (i: number): number => [0, 1, 2, 3].filter((d) => !g.blind(i, d)).length;
  const addRoom = (unit: number, use: PlanUse, bays: readonly number[]): number => {
    const r = rooms.length;
    const sorted = [...bays].sort((a, b) => a - b);
    rooms.push({ unit, use, storey: g.pos(sorted[0])[2], bays: sorted, open: sorted.reduce((n, i) => n + openWalls(i), 0) });
    units[unit].rooms.push(r);
    for (const i of sorted) roomOf[i] = r;
    return r;
  };

  /** A door of a unit onto the open ground: the first class of `prefer` it has a side on (`T` a street proper only), one of its sides by the seed. */
  const outside = (bays: readonly number[], prefer: string): { i: number; d: number } | undefined => {
    for (const c of prefer) {
      const list: Array<{ i: number; d: number }> = [];
      for (const i of bays)
        for (let d = 0; d < 4; d++) {
          const o = g.doorOn(i, d);
          if (o && (c === 'T' ? o.street : o.cls === c)) list.push({ i, d });
        }
      if (list.length) return list[hash32(seed, 61, Math.min(...bays), c.charCodeAt(0)) % list.length];
    }
    return undefined;
  };

  // ------------------------------------------------------------ the sheet of a storey and its program

  /** The sheet of a storey of a building: its free room bays, those where the door of a unit may stand, its landings, what stands around. */
  const storeySheet = (s: StoreyRead, free: ReadonlySet<number>, entries: ReadonlySet<number>): Sheet => {
    const all = [...s.rooms, ...s.landings].map((i) => g.pos(i));
    const sheet = newSheet(STOREY_SHEET, { x0: Math.min(...all.map((p) => p[0])), y0: Math.min(...all.map((p) => p[1])), x1: Math.max(...all.map((p) => p[0])), y1: Math.max(...all.map((p) => p[1])) });
    const landing = new Set(s.landings);
    const around = (i: number, d: number): string => {
      const j = g.step(i, d);
      if (j >= 0 && landing.has(j)) return 'T';
      const o = g.doorOn(i, d);
      if (o) return o.cls === 'S' ? 'S' : 'O';
      return i >= g.plane && !g.blind(i, d) ? 'O' : 'X';
    };
    for (const i of s.rooms) {
      const [x, y] = g.pos(i);
      if (!free.has(i)) {
        put(sheet, x, y, 0, 'X');
        continue;
      }
      put(sheet, x, y, 0, entries.has(i) ? 'e' : 'U');
      for (let d = 0; d < 4; d++) if (!free.has(g.step(i, d))) hint(sheet, x + DX[d], y + DY[d], 0, around(i, d), 'TSOX');
    }
    for (const i of s.landings) {
      const [x, y] = g.pos(i);
      put(sheet, x, y, 0, 'T');
    }
    // The open ground a door of a landing gives on: the stair's own street door.
    for (const o of s.mains) {
      const [x, y] = g.pos(o.landing);
      hint(sheet, x + DX[o.d], y + DY[o.d], 0, g.doorOn(o.landing, o.d)!.cls === 'S' ? 'S' : 'O', 'TSOX');
    }
    return sheet;
  };

  /** What a part too small for the units of a program becomes: a garage on a street proper, a storeroom; the module's kinds where it names them. */
  const smallUnit = (s: StoreyRead, part: readonly number[], plan: StoreyPlan | undefined, counts: { garages: number }): Laid => {
    const street = s.z === 0 && !!outside(part, 'T');
    const pool = (plan?.smalls ?? []).filter((e) => (e.type.unit !== 'garage' || (street && counts.garages < PLAN_RULE.garagesMost)) && (e.type.unit !== 'shop' || (s.z === 0 && !!outside(part, 'SYPG'))) && leastBays(e.type) <= part.length && (e.type.bays?.max ?? Infinity) >= part.length);
    const drawn = drawOrder(pool, hash32(seed, 7307, part[0]))[0]?.type;
    if (drawn) {
      if (drawn.unit === 'garage') counts.garages++;
      return { kind: drawn.unit, types: [drawn], bays: [...part], ...(plan ? { plan: plan.name } : {}) };
    }
    // No kind of the module for it: the kernel's own, a garage on a street by its share, else a storeroom.
    const said = plan ? { plan: plan.name } : {};
    if (street && part.length <= 2 && counts.garages < PLAN_RULE.garagesMost && (hash32(seed, 67, part[0]) % 100) / 100 < PLAN_RULE.garages) {
      counts.garages++;
      return { kind: 'garage', types: [], bays: [...part], ...said };
    }
    return { kind: 'storage', types: [], bays: [...part], ...said };
  };

  /** A storey laid out by a program of the library at a seed: its units, or why not. `less` the ways in from the stair it gives up, a part. */
  const runStorey = (s: StoreyRead, plan: StoreyPlan, less: number, k: number, counts: { garages: number }): Laid[] | string => {
    const sizes = Object.values(plan.pools).flatMap((pool) => pool.filter((e) => e.type.unit !== 'common').map((e) => leastBays(e.type)));
    const least = sizes.length ? Math.min(...sizes) : 1;
    const laid: Laid[] = [];
    const free = new Set<number>();
    const entries = new Set<number>();
    for (const part of s.parts) {
      // A part too small for the units of the program, and an annex of one bay (T721: never lived in): a garage, a storeroom, of the module's kinds.
      if (s.b.annex || part.length < least) {
        laid.push(smallUnit(s, part, plan, counts));
        continue;
      }
      const mine = new Set(part);
      for (const i of part) free.add(i);
      // The ways in from the stair, the front of a landing first, then the heads of the outdoor stairs: as many as the part may hold units.
      const most = Math.max(1, 1 + (plan.split ?? []).filter((n) => part.length >= n).length - less);
      const cands = [...new Set([...s.ways.filter((w) => mine.has(w.to)).map((w) => w.to), ...s.heads.filter((h) => mine.has(h.bay)).map((h) => h.bay)])];
      for (const i of plan.split ? cands.slice(0, most) : cands) entries.add(i);
    }
    if (!free.size) return laid;
    const sheet = storeySheet(s, free, entries);
    const why = runSheet(sheet, plan.xml, hash32(seed, 7219, Math.min(...free), less, k));
    if (why) return why;
    const cells: SheetCell[] = [...free].sort((a, b) => a - b).map((i) => ({ i, x: g.pos(i)[0], y: g.pos(i)[1], z: 0 }));
    const cut: Array<Laid & { letter: string }> = [];
    for (const part of sheetParts(sheet, cells)) {
      const pool = plan.pools[part.letter];
      if (!pool) return `una casella resta "${part.letter}"`;
      const bays = part.cells.map((c) => c.i);
      const types = drawOrder(pool, hash32(seed, 7301, Math.min(...bays))).map((e) => e.type);
      cut.push({ kind: types[0]?.unit ?? pool[0].type.unit, types, bays, plan: plan.name, letter: part.letter });
    }
    // A unit under the least bays of its kinds is joined to the unit of its kind beside it that it meets most (the wall between them opens);
    // one with none beside is what a part too small becomes.
    const fits = (u: Laid) => u.kind === 'common' || u.types.some((t) => leastBays(t) <= u.bays.length);
    for (let guard = 0; guard < 64; guard++) {
      const small = cut.filter((u) => !fits(u)).sort((a, b) => a.bays.length - b.bays.length || Math.min(...a.bays) - Math.min(...b.bays))[0];
      if (!small) break;
      const mine = new Set(small.bays);
      let host: (typeof cut)[number] | undefined, best = 0;
      for (const u of cut) {
        if (u === small || u.kind !== small.kind || u.types[0]?.id !== small.types[0]?.id) continue;
        let n = 0;
        for (const i of u.bays) for (let d = 0; d < 4; d++) if (mine.has(g.step(i, d))) n++;
        if (n > best || (n === best && n > 0 && host && Math.min(...u.bays) < Math.min(...host.bays))) (host = u), (best = n);
      }
      cut.splice(cut.indexOf(small), 1);
      if (host) host.bays.push(...small.bays);
      else laid.push(smallUnit(s, small.bays, plan, counts));
    }
    for (const u of cut) {
      const types = u.types.filter((t) => leastBays(t) <= u.bays.length && (t.bays?.max ?? Infinity) >= u.bays.length);
      laid.push({ kind: u.kind, types: types.length ? types : u.types.slice(0, 1), bays: u.bays, plan: plan.name });
    }
    return laid;
  };

  // ------------------------------------------------------------ the rule of a storey (T680's, with the least bays of a dwelling)

  /** The bays shared out among the seeds, each seed's part grown a bay a turn from its own (a part is never cut in two). */
  const share = (seeds: readonly number[], bays: readonly number[]): number[][] => {
    const owner = new Map<number, number>();
    const parts = seeds.map((x) => [x]);
    seeds.forEach((x, k) => owner.set(x, k));
    const all = new Set(bays);
    for (let grew = true; grew; ) {
      grew = false;
      for (let k = 0; k < parts.length; k++) {
        let best = -1;
        for (const i of parts[k]) {
          for (let d = 0; d < 4 && best < 0; d++) {
            const j = g.step(i, d);
            if (j >= 0 && all.has(j) && !owner.has(j)) best = j;
          }
          if (best >= 0) break;
        }
        if (best < 0) continue;
        owner.set(best, k);
        parts[k].push(best);
        grew = true;
      }
    }
    return parts;
  };

  /**
   * A storey laid out by the kernel's rule: on the ground of a building with a stair the common hall, the shortest way of bays from the door
   * of the stair to the open ground (the street first); the public hall of a public building; the shops of a ground of shops, one every two
   * bays of its front; a garage where a small part gives on a street; what is too small for a dwelling a storeroom; the rest dwellings (the
   * rooms of an inn above its hall), one a way in, as many as the part is large, each of three bays at least.
   */
  const ruleStorey = (s: StoreyRead, counts: { garages: number; stores: number }): Laid[] => {
    const b = s.b;
    const use = b.typology.use;
    const z = s.z;
    const laid: Laid[] = [];
    const hall = PUBLIC[use];
    // A building that encloses (T837): nobody lives in it. Storerooms of two or three bays, each from a bay with a door on the court or a stair.
    if (b.typology.walk) {
      for (const comp of s.parts) {
        const mine = new Set(comp);
        const doored = [...comp].sort((p, q) => p - q).filter((i) => s.ways.some((w) => w.to === i) || [0, 1, 2, 3].some((d) => g.doorOn(i, d)));
        const seeds: number[] = [];
        for (const i of doored) if (!seeds.some((j) => j === i || [0, 1, 2, 3].some((d) => g.step(i, d) === j))) seeds.push(i);
        for (const bays of share(seeds.length ? seeds.slice(0, Math.max(1, Math.ceil(comp.length / 2))) : [comp[0]], [...mine])) laid.push({ kind: 'storage', types: [], bays });
      }
      return laid;
    }
    for (const comp of s.parts) {
      // An annex (T721): never lived in, a garage on a street or a storeroom.
      if (b.annex) {
        laid.push(smallUnit(s, comp, undefined, counts));
        continue;
      }
      const mine = new Set(comp);
      // The ground storey of a building with a stair: a common hall from the stair's door to the open ground (the shortest way of bays, the
      // street first), one a stair, unless the stair has its own street door, a hall already reaches it, or the building is one public hall
      // (the stair is then inside it); a stair the hall of another shuts in joins that hall.
      const halls = new Set<number>();
      const hallUnits: Laid[] = [];
      if (z === 0 && !hall)
        for (const landing of [...new Set(s.ways.filter((w) => mine.has(w.to)).map((w) => w.landing))]) {
          const ws = s.ways.filter((w) => w.landing === landing && mine.has(w.to) && !halls.has(w.to));
          if (s.mains.some((o) => o.landing === landing) || ws.length < s.ways.filter((w) => w.landing === landing && mine.has(w.to)).length || !ws.length) continue;
          const start = ws[0].to;
          const prev = new Map<number, number>();
          const order = [start];
          const seen = new Set([start]);
          for (let k = 0; k < order.length; k++)
            for (let d = 0; d < 4; d++) {
              const j = g.step(order[k], d);
              if (j >= 0 && mine.has(j) && !halls.has(j) && !seen.has(j)) seen.add(j), prev.set(j, order[k]), order.push(j);
            }
          let end = -1;
          for (const c of 'SYPG') {
            end = order.find((i) => [0, 1, 2, 3].some((d) => g.doorOn(i, d)?.cls === c)) ?? -1;
            if (end >= 0) break;
          }
          // No way of its own to the open ground: the hall of another stair, where its bays meet one.
          const joins = end < 0 ? order.find((i) => [0, 1, 2, 3].some((d) => halls.has(g.step(i, d)))) : undefined;
          if (end < 0 && joins === undefined) continue;
          const path = [end >= 0 ? end : joins!];
          while (path[path.length - 1] !== start) path.push(prev.get(path[path.length - 1])!);
          const host = joins === undefined ? undefined : hallUnits.find((u) => u.bays.some((i) => [0, 1, 2, 3].some((d) => g.step(i, d) === joins)));
          if (host) host.bays.push(...path);
          else {
            hallUnits.push({ kind: 'common', types: [], bays: path });
            laid.push(hallUnits[hallUnits.length - 1]);
          }
          for (const i of path) halls.add(i);
        }
      const parts = halls.size ? components(g, comp.filter((i) => !halls.has(i))) : [comp];
      for (const part of parts) {
        const set = new Set(part);
        const into = s.ways.filter((w) => set.has(w.to));
        const onHall = part.some((i) => [0, 1, 2, 3].some((d) => halls.has(g.step(i, d))));
        const out = z === 0 ? outside(part, 'SYGP') : undefined;
        // A public building's ground: its hall, the door on the street.
        if (z === 0 && hall && out) {
          laid.push({ kind: 'hall', types: [], bays: part });
          continue;
        }
        // A ground of shops: a shop every two bays of its front, each with its door there; what has no front is behind.
        if (z === 0 && b.typology.ground === 'shops' && !hall && out) {
          const cls = g.doorOn(out.i, out.d)!.cls;
          const front = part.filter((i) => [0, 1, 2, 3].some((d) => g.doorOn(i, d)?.cls === cls));
          const seeds = front.filter((_i, k) => k % 2 === 0).slice(0, Math.max(1, Math.floor(part.length / 2)));
          for (const shop of share(seeds, part)) laid.push({ kind: 'shop', types: [], bays: shop });
          continue;
        }
        // Small rooms of a ground storey nobody lives in: a garage where a street passes, one storeroom a building from the common hall.
        if (z === 0 && part.length <= 2 && !hall && !into.length && outside(part, 'T') && counts.garages < PLAN_RULE.garagesMost && (hash32(seed, 67, part[0]) % 100) / 100 < PLAN_RULE.garages) {
          counts.garages++;
          laid.push({ kind: 'garage', types: [], bays: part });
          continue;
        }
        if (z === 0 && part.length === 1 && !into.length && onHall && counts.stores < PLAN_RULE.stores && [0, 1, 2, 3].every((d) => g.blind(part[0], d))) {
          counts.stores++;
          laid.push({ kind: 'storage', types: [], bays: part });
          continue;
        }
        // Dwellings (the rooms of an inn above its hall): one a way in, as many as the part is large.
        const lodging = use === 'inn' && z > 0;
        const kind: UnitKind = lodging ? 'lodging' : 'dwelling';
        const least = lodging ? 1 : leastBays({ unit: 'dwelling' });
        // A part under the least bays of a dwelling is not one: a storeroom of the building (never a dwelling without its bathroom).
        if (part.length < least) {
          laid.push({ kind: 'storage', types: [], bays: part });
          continue;
        }
        const entries: number[] = [];
        for (const w of into) if (!entries.includes(w.to)) entries.push(w.to);
        if (halls.size) for (const i of part) if (!entries.includes(i) && [0, 1, 2, 3].some((d) => halls.has(g.step(i, d)))) entries.push(i);
        for (const h of s.heads) if (set.has(h.bay) && !entries.includes(h.bay)) entries.push(h.bay);
        if (!entries.length && out) entries.push(out.i);
        if (!entries.length) {
          laid.push({ kind, types: [], bays: part });
          continue;
        }
        let n = Math.min(entries.length, part.length >= PLAN_RULE.three ? 3 : part.length >= PLAN_RULE.two ? 2 : 1, Math.max(1, Math.floor(part.length / least)));
        let shares = share(entries.slice(0, n), part);
        // A share under the least takes one way in less and is shared again.
        while (n > 1 && shares.some((bays) => bays.length < least)) {
          n--;
          shares = share(entries.slice(0, n), part);
        }
        for (const bays of shares) laid.push({ kind, types: [], bays });
      }
    }
    return laid;
  };

  // ------------------------------------------------------------ the doors of the units of a storey

  /**
   * The doors of a storey laid out: every common part its door of the stair and, on the ground, its street door; the stair its own street
   * door where a landing gives on the open ground; every other unit one way in, by what it is (a home from the stair, from the common parts,
   * from the head of an outdoor stair, from the open ground; a shop and a public hall from the street; a garage only from a street proper; a
   * storeroom from the common parts). A unit with none is joined to the unit of its kind beside it that has one; else the storey does not hold
   * (`strict`), or the unit stays without a door and the plan says so (the last step of the fallback: the plan of any massing is whole).
   */
  const settle = (s: StoreyRead, given: readonly Laid[], strict = true): Settled | string => {
    const laid = given.map((u) => ({ ...u, bays: [...u.bays] }));
    const doorless = new Set<Laid>();
    const at = new Map<number, number>();
    const index = () => {
      at.clear();
      laid.forEach((u, k) => u.bays.forEach((i) => at.set(i, k)));
    };
    index();
    const onCommon = (k: number): { i: number; d: number; c: number } | undefined => {
      for (const i of [...laid[k].bays].sort((a, b) => a - b))
        for (let d = 0; d < 4; d++) {
          const c = at.get(g.step(i, d));
          if (c !== undefined && c !== k && laid[c].kind === 'common') return { i, d, c };
        }
      return undefined;
    };
    const waysOf = (k: number) => s.ways.filter((w) => at.get(w.to) === k);
    const headOf = (k: number) => s.heads.find((h) => at.get(h.bay) === k);
    /** The door of a unit by what it is, or none. */
    interface Got {
      door: DoorDraft;
      entrance: number;
      /** What it opens on: the open ground, the stair (the column of its core), a common part (its place among the units). */
      open?: true;
      core?: number;
      common?: number;
    }
    const doorOf = (k: number): Got | undefined => {
      const u = laid[k];
      const w = waysOf(k)[0];
      const c = onCommon(k);
      const h = headOf(k);
      const viaWay = (type: DoorType): Got | undefined => (w ? { door: { i: w.landing, d: w.d, type, ...(w.off ? { off: w.off } : {}) }, entrance: w.to, core: w.landing % g.plane } : undefined);
      const viaCommon = (type: DoorType): Got | undefined => (c ? { door: { i: c.i, d: c.d, type }, entrance: c.i, common: c.c } : undefined);
      const viaHead = (type: DoorType): Got | undefined => (h ? { door: { i: h.bay, d: h.d, type }, entrance: h.bay, open: true } : undefined);
      const viaOpen = (type: DoorType, prefer: string): Got | undefined => {
        const o = s.z === 0 ? outside(u.bays, prefer) : undefined;
        return o ? { door: { ...o, type }, entrance: o.i, open: true } : undefined;
      };
      // T837: in a building that encloses every room opens on the court, or on the stair beside it.
      if (s.b.typology.walk) return viaOpen('inner', 'YPGS') ?? viaWay('inner') ?? viaCommon('inner');
      // A hall of a building one enters from its court (T837), or that says so of itself (T846, `opens`), has a door of its own, never a shop's, and
      // upstairs the stair's.
      if ((s.b.typology.entry === 'court' || u.types[0]?.opens === 'stair') && (u.kind === 'hall' || u.kind === 'shop')) return viaOpen('front', 'YPGS') ?? viaCommon('front') ?? viaWay('front');
      // T742: a kind that opens on the common parts (a shop of a gallery) has its door there where it touches one, before the open ground.
      const first = u.types[0]?.opens === 'common' ? viaCommon(u.kind === 'dwelling' || u.kind === 'lodging' ? 'front' : u.kind === 'shop' || u.kind === 'hall' ? 'shop' : 'inner') : undefined;
      if (first) return first;
      // A whole house has its door on the open ground where it stands on it: its stair is its own, behind that door.
      if (u.kind === 'dwelling' && u.types[0]?.whole) return viaOpen('front', 'SYGP') ?? viaWay('front') ?? viaCommon('front') ?? viaHead('front');
      if (u.kind === 'dwelling' || u.kind === 'lodging') return viaWay('front') ?? viaCommon('front') ?? viaHead('front') ?? viaOpen('front', 'SYGP');
      if (u.kind === 'shop' || u.kind === 'hall') return viaOpen('shop', 'SYPG') ?? viaCommon('shop') ?? (u.kind === 'shop' ? viaWay('shop') : undefined);
      if (u.kind === 'garage') return viaOpen('garage', 'T');
      return viaCommon('inner') ?? viaWay('inner') ?? viaOpen('inner', 'YPGS');
    };
    // A unit with no way in: joined to the unit of its kind beside it that has one.
    for (let guard = 0; guard < 32; guard++) {
      const lost = laid.findIndex((u, k) => u.kind !== 'common' && !doorless.has(u) && !doorOf(k));
      if (lost < 0) break;
      const mine = new Set(laid[lost].bays);
      let host = -1, best = 0;
      laid.forEach((u, k) => {
        if (k === lost || u.kind !== laid[lost].kind || u.types[0]?.id !== laid[lost].types[0]?.id || !doorOf(k)) return;
        let n = 0;
        for (const i of u.bays) for (let d = 0; d < 4; d++) if (mine.has(g.step(i, d))) n++;
        if (n > best) (host = k), (best = n);
      });
      if (host < 0) {
        if (strict) return `un'unità (${laid[lost].kind}) di ${laid[lost].bays.length} vani senza ingresso al piano ${s.z}`;
        doorless.add(laid[lost]);
        continue;
      }
      laid[host].bays.push(...laid[lost].bays);
      laid.splice(lost, 1);
      index();
    }
    const drafts: Draft[] = laid.map((u) => ({ ...u, z: s.z, top: s.z, entrance: -1, extra: [] }));
    const served = new Set<number>();
    for (const [k, u] of laid.entries()) {
      if (u.kind !== 'common') continue;
      const ws = waysOf(k);
      if (!ws.length && strict) return 'una parte comune che non tocca la scala';
      // One door a landing: its front before a flank.
      for (const w of ws) {
        if (served.has(w.landing)) continue;
        served.add(w.landing);
        drafts[k].extra.push({ i: w.landing, d: w.d, type: 'stair', ...(w.off ? { off: w.off } : {}) });
      }
      if (s.z === 0) {
        const o = outside(u.bays, 'SYPG');
        if (!o && strict) return 'un androne senza un lato sulla strada o sul cortile';
        if (o) (drafts[k].extra.push({ ...o, type: 'main' }), (drafts[k].from = { open: true }));
      } else if (ws.length) drafts[k].from = { core: ws[0].landing % g.plane };
    }
    for (const [k, u] of laid.entries()) {
      if (u.kind === 'common') continue;
      const got = doorOf(k);
      // Without a way in (only where the plan is not strict): the unit is there, and the plan says nobody reaches it.
      if (!got) continue;
      drafts[k].door = got.door;
      drafts[k].entrance = got.entrance;
      drafts[k].from = got.common !== undefined ? { common: drafts[got.common] } : got.core !== undefined ? { core: got.core } : { open: true };
      // The stair inside a public hall: its door, the front of a landing before a flank. Not where the hall is itself entered from that stair (T837,
      // the hall of a keep whose rooms look on no court): the stair keeps a door of its own; nor in a building that encloses, whose stairs have
      // their own rule (the way on the walls, below).
      if (u.kind === 'hall' && !s.b.typology.walk)
        for (const w of waysOf(k)) {
          if (served.has(w.landing) || got.core === w.landing % g.plane) continue;
          served.add(w.landing);
          drafts[k].extra.push({ i: w.landing, d: w.d, type: 'stair', ...(w.off ? { off: w.off } : {}) });
        }
    }
    // The stair's own street door, where no common part serves it: its front before a flank.
    const mains: DoorDraft[] = [];
    for (const landing of s.landings) {
      if (served.has(landing)) continue;
      const o = s.mains.find((x) => x.landing === landing && !x.flank) ?? s.mains.find((x) => x.landing === landing);
      if (o) mains.push({ i: landing, d: o.d, type: 'main', ...(o.off ? { off: o.off } : {}) });
    }
    return { drafts, mains };
  };

  // ------------------------------------------------------------ a building: its storeys, the whole houses, who reaches whom

  /** The programs of a storey a typology names for a level, among the library's, those written for a storey of so many room bays. */
  const poolOf = (t: TypologySpec, level: PlanLevel, bays: number): StoreyPlan[] => {
    return plansAt(t, level).flatMap((n) => {
      const p = lib?.plans.get(n);
      return p && (p.bays?.min ?? 0) <= bays && (p.bays?.max ?? Infinity) >= bays ? [p] : [];
    });
  };

  /**
   * The units of a building from its storeys laid out: the units of a kind of unit that is a whole house joined through the stair they open
   * on (one home on all its storeys, the stair its own), and whether everybody is reached without crossing somebody's home: the open ground,
   * the common parts, a public hall and the stairs they lead to are everybody's. Why not, or the units; where the plan is not `strict` the
   * units as they are, and what nobody reaches said among the plan's problems.
   */
  const building = (reads: readonly StoreyRead[], settled: readonly Settled[], strict = true): { drafts: Draft[]; mains: DoorDraft[] } | string => {
    let drafts = settled.flatMap((x) => x.drafts);
    const given = settled.flatMap((x) => x.mains);
    const ways = reads.flatMap((s) => s.ways);
    // The whole houses: the parts of one kind of unit that open on the same stair.
    const wholes = drafts.filter((u) => u.kind === 'dwelling' && u.types[0]?.whole);
    const group = new Map<Draft, Draft>();
    const root = (u: Draft): Draft => {
      let r = u;
      while (group.get(r) && group.get(r) !== r) r = group.get(r)!;
      return r;
    };
    for (const u of wholes) group.set(u, u);
    const byCore = new Map<string, Draft>();
    for (const u of wholes) {
      const mine = new Set(u.bays);
      for (const w of ways) {
        if (!mine.has(w.to)) continue;
        const key = `${w.landing % g.plane}|${u.types[0].id}`;
        const other = byCore.get(key);
        if (other) group.set(root(u), root(other));
        else byCore.set(key, u);
      }
    }
    const houses = new Map<Draft, Draft[]>();
    for (const u of wholes) houses.set(root(u), [...(houses.get(root(u)) ?? []), u]);
    for (const parts of houses.values()) {
      if (parts.length < 2) continue;
      parts.sort((a, b) => a.z - b.z || Math.min(...a.bays) - Math.min(...b.bays));
      // Its door: on the open ground where it has a storey there, else the door of the stair of its lowest storey.
      const first = parts.find((p) => p.from && 'open' in p.from) ?? parts[0];
      const house: Draft = { ...first, bays: parts.flatMap((p) => p.bays), z: parts[0].z, top: parts[parts.length - 1].z, extra: [] };
      drafts = drafts.filter((u) => !parts.includes(u));
      drafts.push(house);
    }
    drafts.sort((a, b) => a.z - b.z || Math.min(...a.bays) - Math.min(...b.bays));
    // A stair that is a whole house's own, entered from its door on the open ground, has no street door of its own: one door a home.
    const mains = given.filter((o) => {
      const users = new Set<Draft>();
      for (const w of ways) if (w.landing % g.plane === o.i % g.plane) for (const u of drafts) if (u.bays.includes(w.to)) users.add(u);
      const [only] = [...users];
      return !(users.size === 1 && only.kind === 'dwelling' && only.types[0]?.whole && only.from && 'open' in only.from);
    });
    // Who is reached without crossing a home: the stairs a street door leads to, and those a common part or a public hall that is itself
    // reached leads to (theirs is everybody's way); a home is reached from the open ground, from such a stair, from such a common part.
    const open = new Set<number>();
    for (const o of mains) open.add(o.i % g.plane);
    // The stairs of a building that encloses (T837) are one way, from the court and along the walls.
    if (reads[0]?.b.typology.walk) for (const s of reads) for (const i of s.landings) open.add(i % g.plane);
    const entered = new Set<Draft>();
    const enters = (u: Draft): boolean => {
      const from = u.from;
      if (!from) return false;
      if ('open' in from) return true;
      if ('core' in from) return open.has(from.core) || (u.kind === 'common' && u.extra.some((x) => x.type === 'stair' && open.has(x.i % g.plane)));
      return entered.has(from.common);
    };
    for (let grew = true; grew; ) {
      grew = false;
      for (const u of drafts) {
        if (entered.has(u) || !enters(u)) continue;
        entered.add(u);
        grew = true;
        if (u.kind === 'common' || u.kind === 'hall') for (const x of u.extra) if (x.type === 'stair') open.add(x.i % g.plane);
      }
    }
    for (const u of drafts) {
      if (entered.has(u)) continue;
      const why = !u.from ? `un'unità (${u.kind}) senza ingresso` : u.kind === 'common' ? 'una parte comune che nessuno raggiunge' : `al piano ${u.z} si arriva solo passando per la casa di qualcuno (la scala non ha un androne né un portone)`;
      if (strict) return why;
      if (u.from) problems.push(`edificio ${reads[0].b.index}: ${why}`);
    }
    return { drafts, mains };
  };

  // ------------------------------------------------------------ the rooms of a unit

  /** The stairs a whole house owns: the doors of the landings toward its bays, core by core. */
  const stairsOf = (u: Draft, ways: readonly Way[]): Map<number, Way[]> => {
    const out = new Map<number, Way[]>();
    if (u.top === u.z && !u.types[0]?.whole) return out;
    const mine = new Set(u.bays);
    for (const w of ways) if (mine.has(w.to)) out.set(w.landing % g.plane, [...(out.get(w.landing % g.plane) ?? []), w]);
    return out;
  };

  /** The bays of a unit from the bay behind its door, nearest first: by side on a storey, and from a storey to another by its own stair. */
  const orderOf = (u: Draft, stairs: ReadonlyMap<number, Way[]>): number[] => {
    const mine = new Set(u.bays);
    const start = mine.has(u.entrance) ? u.entrance : Math.min(...u.bays);
    const out = [start];
    const seen = new Set([start]);
    for (let k = 0; k < out.length; k++) {
      for (let d = 0; d < 4; d++) {
        const j = g.step(out[k], d);
        if (j >= 0 && mine.has(j) && !seen.has(j)) seen.add(j), out.push(j);
      }
      for (const ws of stairs.values()) if (ws.some((w) => w.to === out[k])) for (const w of ws) if (!seen.has(w.to)) seen.add(w.to), out.push(w.to);
    }
    for (const i of [...mine].sort((a, b) => a - b)) if (!seen.has(i)) out.push(i);
    return out;
  };

  /** What stands beyond a side of a bay of a unit, on its sheet: the stair or the common part (`N`), the street (`S`), the open (`O`), a blind wall (`X`). */
  const besideUnit = (i: number, d: number, commons: ReadonlySet<number>, landings: ReadonlySet<number>): string => {
    const j = g.step(i, d);
    if (j >= 0 && (commons.has(j) || (landings.has(j) && g.building(j) === g.building(i)))) return 'N';
    // Where an outdoor stair arrives (T724): a stair beside, as the core's is, so a program keeps the bathroom away from it.
    if (headSides.has(`${i}|${d}`)) return 'N';
    const o = g.doorOn(i, d);
    if (o?.cls === 'S') return 'S';
    return g.blind(i, d) ? 'X' : 'O';
  };

  /** The sheet of a unit: its bays, the bay behind its door, what stands beyond every side; a layer a storey of it. */
  const unitSheet = (u: Draft, commons: ReadonlySet<number>, landings: ReadonlySet<number>): Sheet => {
    const ps = u.bays.map((i) => g.pos(i));
    const sheet = newSheet(UNIT_SHEET, { x0: Math.min(...ps.map((p) => p[0])), y0: Math.min(...ps.map((p) => p[1])), x1: Math.max(...ps.map((p) => p[0])), y1: Math.max(...ps.map((p) => p[1])), z0: u.z, z1: u.top });
    const mine = new Set(u.bays);
    for (const i of u.bays) {
      const [x, y, z] = g.pos(i);
      put(sheet, x, y, z, i === u.entrance ? 'E' : 'U');
      for (let d = 0; d < 4; d++) if (!mine.has(g.step(i, d))) hint(sheet, x + DX[d], y + DY[d], z, besideUnit(i, d, commons, landings), 'NSOX');
    }
    return sheet;
  };

  /**
   * Whether the rooms of a unit hold what the kernel guarantees: the minimums (`needs`), nobody enters through a bathroom, a storeroom or
   * the fitting rooms, and every room is reached from the room of the door without crossing one (from a storey to another by the unit's own
   * stair, which no such room leads to). Why not, or nothing.
   */
  const roomsWrong = (u: Draft, list: readonly RoomDraft[], needs: Readonly<Partial<Record<PlanUse, number>>>, stairs: ReadonlyMap<number, Way[]>, lenient = false): string | undefined => {
    const have: Record<string, number> = {};
    for (const r of list) have[r.use] = (have[r.use] ?? 0) + 1;
    const short = shortOf(have, needs);
    if (short.length) return `manca ${short.join(', ')}`;
    const of = new Map<number, number>();
    list.forEach((r, k) => r.bays.forEach((i) => of.set(i, k)));
    // The common parts have no door of their own: any of their rooms is the first.
    const first = u.kind === 'common' ? 0 : of.get(u.entrance);
    if (first === undefined) return 'la stanza della porta non c\'è';
    if (list.length > 1 && DEAD.has(list[first].use)) return `si entra da ${list[first].use}`;
    const reached = new Set([first]);
    const climbed = new Set<number>();
    // A home entered from its stair (a house above a shop) has it from the start.
    if (u.from && 'core' in u.from && stairs.has(u.from.core)) climbed.add(u.from.core);
    const queue = [first];
    const visit = (k: number | undefined) => {
      if (k !== undefined && !reached.has(k)) (reached.add(k), queue.push(k));
    };
    for (const core of climbed) for (const w of stairs.get(core)!) visit(of.get(w.to));
    for (let q = 0; q < queue.length; q++) {
      const k = queue[q];
      if (DEAD.has(list[k].use) && list.length > 1) continue;
      for (const i of list[k].bays) {
        for (let d = 0; d < 4; d++) visit(of.get(g.step(i, d)));
        for (const [core, ws] of stairs) {
          if (climbed.has(core) || !ws.some((w) => w.to === i)) continue;
          climbed.add(core);
          for (const w of ws) visit(of.get(w.to));
        }
      }
    }
    if (reached.size < list.length) return 'una stanza si raggiunge solo attraverso un bagno o un ripostiglio';
    // Where an outdoor stair arrives a door stands (T724): never a bathroom, a storeroom, the fitting rooms of a unit of more rooms. What
    // a program is asked first, not what it must (`lenient`): where none of its seeds keeps to it, the stair that would climb to that
    // wall is not there (`ComplexPlan.heads`), and the unit is still its program's.
    if (!lenient && list.length > 1 && list.some((r) => DEAD.has(r.use) && r.bays.some((i) => headBays.has(i)))) return HEAD_ROOM;
    return undefined;
  };

  /** The rooms of a unit from the program of a kind of unit at a seed, or why not. */
  const runUnit = (u: Draft, type: UnitType, k: number, commons: ReadonlySet<number>, landings: ReadonlySet<number>, stairs: ReadonlyMap<number, Way[]>, lenient = false): RoomDraft[] | string => {
    const sheet = unitSheet(u, commons, landings);
    const why = runSheet(sheet, type.xml, hash32(seed, 7103, Math.min(...u.bays), k));
    if (why) return why;
    const cells: SheetCell[] = [...u.bays].sort((a, b) => a - b).map((i) => ({ i, x: g.pos(i)[0], y: g.pos(i)[1], z: g.pos(i)[2] }));
    const list: RoomDraft[] = [];
    for (const part of sheetParts(sheet, cells)) {
      const use = type.letters[part.letter];
      if (!use) return `una casella resta "${part.letter}"`;
      list.push({ use, bays: part.cells.map((c) => c.i) });
    }
    return roomsWrong(u, list, needsOf(type), stairs, lenient) ?? list;
  };

  /**
   * The rooms of a unit by the kernel's rule, with the minimums of what it is: from the bay behind its door the room of the door (the living
   * room of a home of four rooms or more, its kitchen in a smaller one), then rooms of one or two bays; the bathroom the room farthest from
   * the door (a dead end of the way through the unit), the kitchen beside the room of the door, a storeroom only where a bay is blind and
   * the home is large, the rest bedrooms. A shop its floor and a back room where it is large; a public hall its room, the kitchen at the far
   * end, a storeroom behind it.
   */
  const ruleRooms = (u: Draft, use: BuildingUse, stairs: ReadonlyMap<number, Way[]>): RoomDraft[] => {
    const order = orderOf(u, stairs);
    const n = order.length;
    if (u.kind === 'common') return [{ use: 'hall', bays: order }];
    if (u.kind === 'garage') return [{ use: 'garage', bays: order }];
    if (u.kind === 'storage') return [{ use: 'storeroom', bays: order }];
    const mine = new Set(u.bays);
    const blindBay = (i: number) => [0, 1, 2, 3].every((d) => mine.has(g.step(i, d)) || g.blind(i, d));
    if (u.kind === 'shop') return n >= 4 ? [{ use: 'shop', bays: order.slice(0, -1) }, { use: 'storeroom', bays: order.slice(-1) }] : [{ use: 'shop', bays: order }];
    if (u.kind === 'hall') {
      const room = PUBLIC[use] ?? 'tavern';
      // The kitchen at the far end, behind it one storeroom where the hall is large: the hall stays in one piece.
      const last = order[n - 1];
      if (n >= 7) {
        const k = [0, 1, 2, 3].map((d) => g.step(last, d)).find((j) => j >= 0 && mine.has(j) && j !== order[0]);
        const left = new Set(order.filter((i) => i !== last && i !== k));
        if (k !== undefined && flood(g, order[0], left).length === left.size) return [{ use: room, bays: [...left] }, { use: 'kitchen', bays: [k] }, { use: 'storeroom', bays: [last] }];
      }
      return n >= 4 ? [{ use: room, bays: order.slice(0, -1) }, { use: 'kitchen', bays: [last] }] : [{ use: room, bays: order }];
    }
    // A home or rooms to let. The room of the door: a bay in a small home, the nearest bays of its storey in a large one (a square before a row).
    const lodging = u.kind === 'lodging';
    const want = n <= 4 ? 1 : n <= 6 ? 2 : Math.max(2, Math.min(4, Math.round(n * 0.3)));
    const first = [order[0]];
    const taken = new Set(first);
    const z0 = g.pos(order[0])[2];
    while (first.length < want) {
      let best = -1, score = -1;
      for (const j of order) {
        if (taken.has(j) || g.pos(j)[2] !== z0) continue;
        let touch = 0;
        for (let d = 0; d < 4; d++) if (taken.has(g.step(j, d))) touch++;
        if (!touch) continue;
        const sc = touch * 4 + (blindBay(j) ? 0 : 1);
        if (sc > score) (score = sc), (best = j);
      }
      if (best < 0) break;
      first.push(best);
      taken.add(best);
    }
    const list: number[][] = [first];
    // The rest, part by part of a storey: rooms of two bays along a row, a bay alone where none is left beside it; in a home under six bays
    // a bay a room, so its kitchen, its bathroom and its bedroom are three.
    const pair = n >= 6;
    const rank = new Map(order.map((i, k) => [i, k]));
    for (const part of components(g, order.filter((i) => !taken.has(i)))) {
      const left = new Set(part);
      for (const i of [...part].sort((a, b) => rank.get(a)! - rank.get(b)!)) {
        if (!left.has(i)) continue;
        left.delete(i);
        const room = [i];
        if (pair && left.size >= 1) {
          const mate = [0, 1, 2, 3].map((d) => g.step(i, d)).find((j) => left.has(j));
          if (mate !== undefined) left.delete(mate), room.push(mate);
        }
        list.push(room);
      }
    }
    if (lodging) {
      // A bathroom where the unit has a dead end to spare: its farthest room of one bay.
      const last = list.length >= 2 && list[list.length - 1].length === 1 && !headBays.has(list[list.length - 1][0]) ? list.length - 1 : -1;
      return list.map((bays, k) => ({ use: k === last ? 'bathroom' : 'hotel-room', bays }));
    }
    // Three rooms at least where the home has the bays: a room of two bays is cut in two.
    for (let guard = 0; guard < 4 && list.length < 3; guard++) {
      const k = list.findIndex((r, at) => at > 0 && r.length > 1);
      const cut = k >= 0 ? k : list[0].length > 1 ? 0 : -1;
      if (cut < 0) break;
      list.push([list[cut].pop()!]);
    }
    const rest = list.slice(1);
    const uses = new Map<number[], PlanUse>();
    const farness = (bays: number[]) => Math.min(...bays.map((i) => rank.get(i)!));
    // The bathroom: the room farthest from the door (nobody goes through it), a small and a blind one before a large one with a window.
    // Never where an outdoor stair arrives (T724), if another room may be it.
    const headed = (r: number[]) => r.some((i) => headBays.has(i));
    const bySize = [...rest].sort((a, b) => a.length - b.length || Number(b.every(blindBay)) - Number(a.every(blindBay)) || farness(b) - farness(a));
    const bath = bySize.find((r) => roomsOk(r) && !headed(r)) ?? bySize.find(roomsOk) ?? [...rest].sort((a, b) => farness(b) - farness(a))[0];
    function roomsOk(room: number[]): boolean {
      // The room is a dead end: without it the rest of the home is still in one piece from the door.
      const others = new Set(order.filter((i) => !room.includes(i)));
      const seen = new Set([order[0]]);
      const queue = [order[0]];
      for (let q = 0; q < queue.length; q++) {
        for (let d = 0; d < 4; d++) {
          const j = g.step(queue[q], d);
          if (j >= 0 && others.has(j) && !seen.has(j)) seen.add(j), queue.push(j);
        }
        for (const ws of stairs.values()) if (ws.some((w) => w.to === queue[q])) for (const w of ws) if (others.has(w.to) && !seen.has(w.to)) seen.add(w.to), queue.push(w.to);
      }
      return seen.size === others.size;
    }
    if (bath) uses.set(bath, 'bathroom');
    const free = () => rest.filter((r) => !uses.has(r));
    const beside = (r: number[]) => r.some((i) => [0, 1, 2, 3].some((d) => first.includes(g.step(i, d))));
    // The room of the door is the kitchen where the home has three rooms; in a larger one it is the living room, the kitchen beside it.
    let door: PlanUse = 'kitchen';
    if (rest.length >= 3) {
      door = 'living';
      const kitchen = free().find((r) => beside(r) && !r.every(blindBay)) ?? free().find(beside) ?? free()[0];
      if (kitchen) uses.set(kitchen, 'kitchen');
    }
    if (rest.length >= 5) {
      const store = free().find((r) => r.length === 1 && r.every(blindBay) && roomsOk(r) && !headed(r));
      if (store && free().length > 1) uses.set(store, 'storeroom');
    }
    const laid: RoomDraft[] = [{ use: door, bays: first }, ...rest.map((bays) => ({ use: uses.get(bays) ?? ('bedroom' as PlanUse), bays }))];
    // A bedroom of one bay holds no bed (a bay is two tiles by two with its walls, T724): two of them side by side on a storey are one room.
    for (let k = 0; k < laid.length; k++) {
      if (laid[k].use !== 'bedroom' || laid[k].bays.length !== 1) continue;
      const i = laid[k].bays[0];
      const mate = laid.findIndex((r, at) => at > k && r.use === 'bedroom' && r.bays.length === 1 && [0, 1, 2, 3].some((d) => g.step(i, d) === r.bays[0]));
      if (mate < 0) continue;
      laid[k] = { use: 'bedroom', bays: [i, laid[mate].bays[0]] };
      laid.splice(mate, 1);
    }
    return laid;
  };

  /**
   * One door a room, a tree from the room of the unit's door: toward the room reached before it, the room of the door first, never through a
   * bathroom or a storeroom if another way is there; from a storey to another of a whole house by its stair, whose doors are its own.
   */
  const linkRooms = (unit: number, first: number, order: readonly number[], stairs: ReadonlyMap<number, Way[]>, climbed: Set<number>) => {
    const mine = units[unit].rooms;
    const reached = new Set([first]);
    const rank = new Map(order.map((i, k) => [i, k]));
    const through = (r: number) => (DEAD.has(rooms[r].use) ? 1 : 0);
    for (let guard = 0; guard < mine.length + stairs.size * 2 + 2; guard++) {
      if (reached.size === mine.length) break;
      let best: { cost: number; apply: () => void } | undefined;
      const offer = (cost: number, apply: () => void) => {
        if (!best || cost < best.cost) best = { cost, apply };
      };
      for (const r of mine) {
        if (reached.has(r)) continue;
        for (const i of rooms[r].bays)
          for (let d = 0; d < 4; d++) {
            const j = g.step(i, d);
            if (j < 0 || roomOf[j] < 0 || !reached.has(roomOf[j]) || unitOf[j] !== unit) continue;
            offer(through(roomOf[j]) * 1000 + (roomOf[j] === first ? 0 : 10) + (rank.get(j) ?? 0) / 1000, () => (addDoor(i, d, 'inner'), reached.add(r)));
          }
      }
      for (const [core, ws] of stairs)
        for (const w of ws) {
          const r = roomOf[w.to];
          if (r < 0 || unitOf[w.to] !== unit) continue;
          // Up the stair from a room reached, and from the stair into a room of another storey.
          if (!climbed.has(core) && reached.has(r)) offer(through(r) * 1000 + 5 + (w.flank ? 2 : 0) + (rank.get(w.to) ?? 0) / 1000, () => (addDoor(w.landing, w.d, 'stair', w.off), climbed.add(core)));
          else if (climbed.has(core) && !reached.has(r)) offer(20 + (w.flank ? 2 : 0) + (rank.get(w.to) ?? 0) / 1000, () => (addDoor(w.landing, w.d, 'stair', w.off), reached.add(r)));
        }
      if (!best) break;
      best.apply();
    }
    if (reached.size < mine.length) problems.push(`edificio ${units[unit].building} piano ${units[unit].storey}: ${mine.length - reached.size} stanze senza una porta`);
  };

  // ------------------------------------------------------------ building by building

  for (const b of buildings) {
    if (!b.columns.length) continue;
    const reads: StoreyRead[] = [];
    for (let z = 0; z < Z; z++) {
      const s = readStorey(g, b, z);
      // A storey with its stair alone too (a tower on its pilotis): the street door of the stair is there.
      if (s.rooms.length || s.landings.length) reads.push(s);
    }
    if (!reads.some((s) => s.rooms.length)) continue;
    const topStorey = Math.max(...reads.filter((s) => s.rooms.length).map((s) => s.z));
    const lay = (programs: boolean, strict = true): { drafts: Draft[]; mains: DoorDraft[]; byProgram: Set<number> } | string => {
      const settled: Settled[] = [];
      const byProgram = new Set<number>();
      const counts = { garages: 0, stores: 0 };
      for (const s of reads) {
        const level: PlanLevel = s.z === 0 ? 'ground' : s.z === topStorey ? 'top' : s.z === 1 ? 'first' : 'upper';
        const pool = programs ? poolOf(b.typology, level, s.rooms.length) : [];
        let done: Settled | undefined;
        if (pool.length) {
          const before = { ...counts };
          // Every program of the pool, with all the ways in from the stair and then with one and two less, each at a few seeds.
          const got = stepDown(pool.flatMap((plan) => (plan.split ? [0, 1, 2] : [0]).map((less) => ({ plan, less }))), SHEET_LIMITS.tries, (e, k) => {
            Object.assign(counts, before);
            const laid = runStorey(s, e.plan, e.less, k, counts);
            return typeof laid === 'string' ? laid : settle(s, laid);
          });
          made.runs += got.runs;
          if (got.got) {
            done = got.got;
            if (got.at === 0 && got.why.length === 0) made.first++;
            byProgram.add(s.z);
          } else {
            Object.assign(counts, before);
            noted(got.why[0] ?? 'nessun programma');
          }
        }
        if (!done) {
          const ruled = settle(s, ruleStorey(s, counts), strict);
          if (typeof ruled === 'string') return ruled;
          done = ruled;
        }
        settled.push(done);
      }
      const whole = building(reads, settled, strict);
      return typeof whole === 'string' ? whole : { ...whole, byProgram };
    };
    // The steps of the fallback for a building: the programs of the library, then the kernel's rule, then the rule as it comes (a massing
    // that leaves a room with no way in, not mended: whoever has a door keeps it, and the plan says who has none).
    let laid = lay(true);
    if (typeof laid === 'string') {
      noted(laid);
      laid = lay(false);
    }
    if (typeof laid === 'string') laid = lay(false, false);
    if (typeof laid === 'string') continue;
    const { drafts, mains, byProgram } = laid;
    for (const s of reads) {
      if (byProgram.has(s.z)) made.storeys.program++;
      else made.storeys.rule++;
      for (const i of s.landings) {
        const sides: PlanSide[] = [0, 1, 2, 3].map(() => ({ kind: 'wall' as const }));
        if (WINDING.has(g.letter(i))) fronts.set(i % g.plane, g.frontOf(i % g.plane));
        else {
          const flights = [0, 1, 2, 3].find((d) => g.step(i, d) >= 0 && g.building(g.step(i, d)) === b.index && g.letter(g.step(i, d)) === LANDING[g.letter(i)])!;
          sides[flights] = { kind: 'open' };
        }
        landingSides.set(i, sides);
      }
    }
    for (const o of mains) addDoor(o.i, o.d, o.type, o.off);
    const ways = reads.flatMap((s) => s.ways);
    headBays.clear();
    headSides.clear();
    for (const s of reads) for (const h of s.heads) (headBays.add(h.bay), headSides.add(`${h.bay}|${h.d}`));
    const commons = new Set(drafts.filter((u) => u.kind === 'common').flatMap((u) => u.bays));
    const landings = new Set(reads.flatMap((s) => s.landings));
    const first = units.length;
    for (const u of drafts) {
      const k = units.length;
      units.push({ building: b.index, storey: u.z, top: u.top, kind: u.kind, ...(u.plan ? { plan: u.plan } : {}), bays: [...u.bays].sort((a, c) => a - c), rooms: [], entrance: u.entrance });
      for (const i of u.bays) unitOf[i] = k;
    }
    drafts.forEach((u, at) => {
      const k = first + at;
      if (u.door) addDoor(u.door.i, u.door.d, u.door.type, u.door.off);
      for (const x of u.extra) addDoor(x.i, x.d, x.type, x.off);
      if (u.kind !== 'common' && !u.door) problems.push(`edificio ${b.index} piano ${u.z}: ${u.bays.length} vani che nessuno raggiunge (${u.bays.map((i) => g.pos(i).slice(0, 2).join(',')).join(' ')})`);
      const stairs = stairsOf(u, ways);
      const fits = u.types.filter((t) => leastBays(t) <= u.bays.length);
      let list: RoomDraft[] | undefined;
      if (fits.length && (u.door || u.kind === 'common')) {
        units[k].asked = fits.map((t) => t.id);
        let got = stepDown(fits, SHEET_LIMITS.tries, (type, n) => runUnit(u, type, n, commons, landings, stairs));
        made.runs += got.runs;
        // Only the room where an outdoor stair arrives kept every seed from holding: the same programs without that wish.
        if (!got.got && got.why.length && got.why.every((w) => w === HEAD_ROOM)) {
          got = stepDown(fits, SHEET_LIMITS.tries, (type, n) => runUnit(u, type, n, commons, landings, stairs, true));
          made.runs += got.runs;
        }
        if (got.got) {
          list = got.got;
          if (got.at === 0 && got.why.length === 0) made.first++;
          units[k].type = got.entry!.id;
          units[k].name = got.entry!.name;
        } else noted(`${fits[0].id}: ${got.why[0] ?? 'non regge'}`);
      }
      if (list) made.units.program++;
      else made.units.rule++;
      list ??= ruleRooms(u, b.typology.use, stairs);
      // The room of the door first: the tree of the doors starts there.
      const sorted = [...list].sort((p, q) => Number(q.bays.includes(u.entrance)) - Number(p.bays.includes(u.entrance)));
      const made0 = sorted.map((r) => addRoom(k, r.use, r.bays));
      const climbed = new Set<number>();
      if (u.from && 'core' in u.from && stairs.has(u.from.core)) climbed.add(u.from.core);
      linkRooms(k, made0[0], orderOf(u, stairs), stairs, climbed);
    });
    // The head of every outdoor stair has its door (T724: the massing put the stair against the house for it, and a stair that climbs to a
    // blind wall leads nowhere): where it is not the door of its unit already, it is the door of that landing, as a terrace's is (a way
    // out, never the unit's way in: rule 10's check counts it apart); onto a common part, a door of the building. Never through a
    // bathroom, a storeroom, the fitting rooms.
    for (const s of reads)
      for (const h of s.heads) {
        const k = unitOf[h.bay];
        if (k >= 0 && !doorAt.has(`${h.bay}|${h.d}`)) {
          // A unit of one room (a storeroom, a shed) has a back door there; a home never through its bathroom.
          if (units[k].kind === 'common') addDoor(h.bay, h.d, 'main');
          else if (roomOf[h.bay] >= 0 && (units[k].rooms.length === 1 || !DEAD.has(rooms[roomOf[h.bay]].use))) addDoor(h.bay, h.d, 'terrace');
        }
        headList.push({ bay: h.bay, d: h.d, door: doorAt.has(`${h.bay}|${h.d}`) });
      }
    // A building that encloses is one way all round (T837): every winding stair opens on the terraces one walks and on the court beside it. On a room,
    // which has a door of its own, only where the room is large, or where nobody would come to the stair along the walls: one more door is one
    // less wall to stand a bed against, and the foot of a tower at a corner is reached from above.
    if (b.typology.walk) {
      const wound = reads.flatMap((s) => s.landings).filter((i) => WINDING.has(g.letter(i)));
      const looksOf = (i: number) => { const f = g.frontOf(i % g.plane); return [f, (f + 3) % 4, (f + 1) % 4]; };
      const own = (i: number, d: number) => { const j = g.step(i, d); return j >= 0 && g.building(j) === b.index ? j : -1; };
      const open = (i: number, d: number, type: DoorType) => {
        const front = g.frontOf(i % g.plane);
        addDoor(i, d, type, d === front ? undefined : front >= 2 ? 'lo' : 'hi');
      };
      for (const i of wound)
        for (const d of looksOf(i)) {
          const j = own(i, d);
          if (j >= 0 && g.letter(j) === 'R') open(i, d, 'stair');
          else if (j < 0 && g.doorOn(i, d)) open(i, d, 'main');
        }
      const shut = (i: number) => !looksOf(i).some((d) => doorAt.has(`${i}|${d}`));
      const beside = (i: number) => looksOf(i).filter((d) => own(i, d) >= 0 && roomOf[own(i, d)] >= 0);
      for (const i of wound) {
        const d = shut(i) ? beside(i).find((e) => rooms[roomOf[own(i, e)]].bays.length >= WIDE_ROOM) : undefined;
        if (d !== undefined) open(i, d, 'stair');
      }
      // Who comes to a stair: from the court, from a room, along the terraces from another stair or from the head of the one up from the court.
      const come = (): ReadonlySet<number> => {
        const seen = new Set<number>(), stack: number[] = [];
        const enter = (i: number) => void (i >= 0 && !seen.has(i) && (seen.add(i), stack.push(i)));
        for (const i of wound) if (looksOf(i).some((d) => doorAt.has(`${i}|${d}`) && (own(i, d) < 0 || roomOf[own(i, d)] >= 0))) enter(i);
        for (const c of b.columns) {
          const t = g.idx(c.x, c.y, c.top);
          if (t < N && g.letter(t) === 'R' && [0, 1, 2, 3].some((d) => { const j = g.step(t, d); return j >= 0 && g.letter(j) === 'Z' && g.letter(j - g.plane) === 'u'; })) enter(t);
        }
        while (stack.length) {
          const i = stack.pop()!;
          if (WINDING.has(g.letter(i))) {
            for (const j of [i - g.plane, i + g.plane]) if (j >= 0 && j < N && WINDING.has(g.letter(j))) enter(j);
            for (const d of looksOf(i)) if (doorAt.has(`${i}|${d}`) && own(i, d) >= 0 && g.letter(own(i, d)) === 'R') enter(own(i, d));
            continue;
          }
          for (let d = 0; d < 4; d++) {
            const j = own(i, d);
            if (j >= 0 && (g.letter(j) === 'R' || (WINDING.has(g.letter(j)) && doorAt.has(`${j}|${(d + 2) % 4}`)))) enter(j);
          }
        }
        return seen;
      };
      for (let round = 0; round < wound.length; round++) {
        const seen = come();
        const i = wound.find((k) => !seen.has(k) && shut(k) && beside(k).length);
        if (i === undefined) break;
        open(i, beside(i)[0], 'stair');
      }
    }
  }

  // The terraces: whose they are. The turret of a stair core opens on the common one; a terrace beside a room of a home of the same building
  // at its level is that home's, through one door; any other is nobody's (the roofs' pass roofs it).
  const terraces: PlanTerrace[] = [];
  const seenRoof = new Set<number>();
  for (const b of buildings)
    for (const c of [...b.columns].sort((p, q) => p.y - q.y || p.x - q.x)) {
      const z = c.top;
      if (z >= Z || m.letter(c.x, c.y, z) !== 'R') continue;
      const start = g.idx(c.x, c.y, z);
      if (seenRoof.has(start)) continue;
      const mineRoof = new Set(b.columns.filter((k) => k.top === z && m.letter(k.x, k.y, z) === 'R').map((k) => g.idx(k.x, k.y, z)));
      const bays = flood(g, start, mineRoof);
      for (const i of bays) seenRoof.add(i);
      let owner: PlanTerrace['owner'] = 'none';
      let door: { i: number; d: number } | undefined;
      for (const i of bays)
        for (let d = 0; d < 4; d++) {
          const j = g.step(i, d);
          // The way on the walls (T837): from the stair of a tower, or up from the court by an outdoor stair.
          if (j >= 0 && b.typology.walk && ((g.building(j) === b.index && WINDING.has(g.letter(j))) || (g.letter(j) === 'Z' && g.letter(j - g.plane) === 'u'))) owner = 'common';
          if (j < 0 || g.building(j) !== b.index) continue;
          if (g.letter(j) === 'T') owner = 'common';
          // The first room of a home beside it that is no bathroom, storeroom nor fitting room (T728: an attic's terrace was left roofed
          // where its first neighbour was the bathroom and the bedroom beside it would have had the door).
          else if (owner === 'none' && unitOf[j] >= 0 && (units[unitOf[j]].kind === 'dwelling' || units[unitOf[j]].kind === 'lodging') && !door && roomOf[j] >= 0 && !DEAD.has(rooms[roomOf[j]].use)) door = { i: j, d: (d + 2) % 4 };
        }
      if (owner === 'none' && door && roomOf[door.i] >= 0 && !DEAD.has(rooms[roomOf[door.i]].use)) {
        owner = unitOf[door.i];
        addDoor(door.i, door.d, 'terrace');
      }
      terraces.push({ building: b.index, layer: z, bays: [...bays].sort((a, c2) => a - c2), owner });
    }

  const sides = (i: number): PlanSide[] | undefined => {
    const landing = landingSides.get(i);
    if (landing) return landing;
    if (i < 0 || i >= N || unitOf[i] < 0) return undefined;
    return [0, 1, 2, 3].map((d): PlanSide => {
      const door = doorAt.get(`${i}|${d}`);
      if (door) return { kind: 'door', ...(door.off ? { off: door.off } : {}) };
      const j = g.step(i, d);
      return j >= 0 && roomOf[j] >= 0 && roomOf[j] === roomOf[i] ? { kind: 'open' } : { kind: 'wall' };
    });
  };
  return { X, Y, Z, units, rooms, doors, terraces, unitOf, roomOf, sides, heads: headList, ...(fronts.size ? { fronts } : {}), ...(buildings.some((b) => b.typology.entry === 'court') ? { court: true as const } : {}), problems, made };
}

/** What rule 10 finds on a plan, before any voxel (`checkPlan`). */
export interface PlanCheck {
  /** Bays of units nobody reaches from the open ground through the plan's doors. */
  unreached: number;
  /** Units entered by more than one door from the common parts or from outside. */
  twoDoors: number;
  /** Units with no door of their own (the common parts aside). */
  noDoor: number;
  /** Homes that lack a room the kernel asks of what they are (a kitchen, a bathroom, a bedroom). */
  short: number;
}

/**
 * Rule 10 on the plan, before any voxel: from the open ground every bay of a unit is reached through the plan's doors, the open sides of
 * the rooms, the landings and the flights of the stair cores; and every unit has one door of its own, and the rooms of what it is.
 */
export function checkPlan(p: ComplexPlan, m: ComplexMassing): PlanCheck {
  const { X, Y, Z } = p;
  const plane = X * Y;
  const N = plane * Z;
  const seen = new Uint8Array(N);
  const stack: number[] = [];
  const letter = (i: number) => m.letter(i % X, Math.floor(i / X) % Y, Math.floor(i / plane));
  for (let i = 0; i < plane; i++) {
    if (OPEN_GROUND.has(letter(i))) (seen[i] = 1), stack.push(i);
    // Out of the grid the ground is the street: a door of the ground storey on the edge of the grid opens on it.
    else if (p.sides(i)?.some((s, d) => s.kind === 'door' && ((i % X) + DX[d] < 0 || (i % X) + DX[d] >= X || Math.floor(i / X) + DY[d] < 0 || Math.floor(i / X) + DY[d] >= Y))) (seen[i] = 1), stack.push(i);
  }
  // The head of an outdoor stair is reached from its foot: the air over it leads to the door beside.
  const stairAir = (i: number) => letter(i) === 'Z' && i >= plane && letter(i - plane) === 'u';
  for (let i = plane; i < N; i++) if (stairAir(i)) (seen[i] = 1), stack.push(i);
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % X, y = Math.floor(i / X) % Y, z = Math.floor(i / plane);
    const s = p.sides(i);
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= X || ny >= Y) continue;
      const j = nx + ny * X + z * plane;
      if (seen[j]) continue;
      const t = p.sides(j);
      const free = (k: number) => (OPEN_GROUND.has(letter(k)) || letter(k) === 'p') && k < plane;
      // The terrace goes on by itself too, from the head of an outdoor stair and from a bay of it to the next (T837: the way on the walls).
      const way = (k: number) => letter(k) === 'R' || stairAir(k);
      // The open ground goes on by itself, as the segments of a core do; a planned bay only through what the plan opens, on both sides.
      if (!s && !t && !(free(i) && free(j)) && !(CORE.has(letter(i)) && CORE.has(letter(j))) && !(way(i) && letter(j) === 'R')) continue;
      const mine = s ? s[d].kind !== 'wall' : true;
      const theirs = t ? t[(d + 2) % 4].kind !== 'wall' : free(j) || letter(j) === 'R' || CORE.has(letter(j));
      if (mine && theirs) (seen[j] = 1), stack.push(j);
    }
    // The stair core climbs: its landing and its flights, a storey to the next.
    if (CORE.has(letter(i)))
      for (const dz of [1, -1]) {
        const j = i + dz * plane;
        if (j >= 0 && j < N && !seen[j] && CORE.has(letter(j))) (seen[j] = 1), stack.push(j);
      }
  }
  let unreached = 0;
  for (let i = 0; i < N; i++) if (p.unitOf[i] >= 0 && !seen[i]) unreached++;
  // The doors of a unit: those on its edge (toward another unit, the stair, the open ground), but the doors of a stair that is its own or
  // inside it (a whole house's, a public hall's) and the door of its terrace.
  const ways = p.units.map(() => 0);
  for (const d of p.doors) {
    if (d.type === 'terrace' || d.type === 'stair') continue;
    const i = d.at[0] + d.at[1] * X + d.at[2] * plane;
    const nx = d.at[0] + DX[d.d], ny = d.at[1] + DY[d.d];
    const j = nx >= 0 && ny >= 0 && nx < X && ny < Y ? nx + ny * X + d.at[2] * plane : -1;
    const a = p.unitOf[i], b = j >= 0 ? p.unitOf[j] : -1;
    if (a === b) continue;
    for (const k of [a, b]) if (k >= 0 && p.units[k].kind !== 'common') ways[k]++;
  }
  let short = 0;
  p.units.forEach((u) => {
    const have: Record<string, number> = {};
    for (const r of u.rooms) have[p.rooms[r].use] = (have[p.rooms[r].use] ?? 0) + 1;
    if (shortOf(have, KIND_NEEDS[u.kind]).length) short++;
  });
  return {
    unreached,
    twoDoors: ways.filter((n) => n > 1).length,
    noDoor: p.units.filter((u, k) => u.kind !== 'common' && ways[k] === 0).length,
    short,
  };
}

/** A plan in a line (what a proof and the tools say): its units by what they are, its rooms, who made them. */
export function planText(p: ComplexPlan): string {
  const kinds: Record<string, number> = {};
  for (const u of p.units) kinds[u.kind] = (kinds[u.kind] ?? 0) + 1;
  const uses: Record<string, number> = {};
  for (const r of p.rooms) uses[r.use] = (uses[r.use] ?? 0) + 1;
  const list = (o: Record<string, number>) => Object.keys(o).sort().map((k) => `${k} ${o[k]}`).join(', ');
  return `unità ${p.units.length} (${list(kinds)}); stanze ${p.rooms.length} (${list(uses)}); porte ${p.doors.length}; piani dai programmi ${p.made.storeys.program}, dalla regola ${p.made.storeys.rule}; unità dai programmi ${p.made.units.program}, dalla regola ${p.made.units.rule}`;
}
