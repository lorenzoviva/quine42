// The Scenografo's way of data in the kernel (T410, ADR-0214; `docs/design/scenografo.md` § 3 and § 10.2). A building that grows by rules
// changes with every seed, so the Scenografo does not draw its interior: it chooses, once for the type, which furniture of the library goes
// in which kind of room and how many (`InteriorRule`), and the kernel places them on every seed of the building:
//
//   - the rooms (`interiorRooms`): on every storey above the ground the covered floor of the interior's plan (`interiorPlan`), cut at the
//     narrow passages (`roomsOf`): the largest of a storey is its hall, a room of `ROOM_LEAST` tiles² or more a room, the others small;
//     under the ground the cellar, reached by its stair (T419): a room of its own kind, which only a rule that names it furnishes;
//   - the furniture (`pieceOf`): the programs of the library's furniture run with their first seed, cropped to what they draw and resampled
//     to the building's density, so a piece of one tile stays one tile in a building at 16;
//   - the placing (`furnishWithRules`): the first rule that matches a room decides; every piece tried against a wall, turned, on the free
//     floor, never on the animals' place, never past the building over it, and kept only if the guard of T409 (`InteriorGuard`) lets it:
//     the building is never touched, the door, the stairs and every storey stay reached, the Sculptor's room stays, the cellar still holds.
//     In the cellar a piece as tall as the cellar or taller is brought to its ceiling (T419): a top a step under it would be a floor no body
//     reaches. A piece with no place is left out.
//
// Everything is a function of (building, rules, furniture, seed): no draw from the clock, the same voxels on every machine (the server's
// physics and the client's drawing agree). A form with an interior (`FormRequest.interior`) is made here by `runForm`; its key is the
// interior's (`interiorKey`), so the bare building keeps its own.

import { areasOf, type AreaMap } from '../mj/areas';
import type { PaletteEntry } from '../mj/engine';
import { colorTable, type VoxelGrid } from '../mj/mesh';
import type { MjxClip } from '../mj/model';
import { BODY_R, formKey, runForm, stepOf, storeysOf, walkIn, type FormRequest, type FormResult } from './forms';
import { boxOf, InteriorGuard, interiorPlan, NARROW, roomsOf, type Furnished, type InteriorPlan, type Refusal, type StoreyPlan } from './interior';
import { hashStr, Rng } from './rng';
import { sameStratum } from './strata';
import { drain, type Steps } from './steps';
import { ROOM_USES, type RoomUse } from './brickfabric';
import { UNIT_KINDS, ZONE_KINDS, type UnitKind, type ZoneKind } from './complexplan';

/**
 * The kinds of room a rule may name (T303): the largest of its storey, another of `ROOM_LEAST` tiles² or more, the others; and the cellar,
 * the covered floor under the ground its stair reaches (T419), furnished only by a rule that names it.
 */
export const ROOM_KINDS = ['hall', 'room', 'small', 'cellar'] as const;
export type RoomKind = (typeof ROOM_KINDS)[number];
/** A room that is not its storey's largest is a `room` from this many tiles² of body centres, `small` under it (T303). */
export const ROOM_LEAST = 1.5;

/**
 * The most a choice of the Scenografo says, whatever it says (rule 7: a hand-edited index, an answer out of its schema): rules, ids in a
 * rule, pieces a room asks for, storeys, the length of an area's name; and the furniture the catalogue offers.
 */
export const INTERIOR_LIMITS = { rules: 24, furniture: 8, count: 6, storey: 8, area: 40, catalogue: 32 } as const;

/**
 * A rule of the Scenografo (T303, `lab/banco/scenografo/prompt-dati.md`): which rooms (a field left out matches all, the cellar only when
 * `room` names it, T419), which pieces, how many.
 */
export interface InteriorRule {
  /** 0 the ground storey, 1 the one above…: the storeys above the ground. */
  storey?: number;
  /** The area of the ground under the room, as the building's program names it (`areasOf`). */
  area?: string;
  room?: RoomKind;
  /**
   * The stratum the cellar is dug into (T479, ADR-0253): its canonical key (`clay`, `bedrock`, `aquifer`…); left out, any stratum.
   * Only for the cellar (`room: 'cellar'`): ignored on a rule for another room.
   */
  stratum?: string;
  /**
   * The function of the room (T591, ADR-0295: the entrance, the kitchen, a bedroom, the tavern…), where the building's record says it (the
   * rooms of a complex, `fabricRecord`); left out, any. A room whose function is not known matches only the rules that do not name one.
   */
  use?: RoomUse;
  /**
   * What the unit the room is of is (T727, C5: a dwelling, rooms to let, a shop…), where the complex's plan says it; left out, any. The bathroom
   * of a home and the one of a hostel's room are two rules. The cellar of a home is a room of its unit.
   */
  unit?: UnitKind;
  /**
   * A zone of the room (T727, catena § 4.6: the fitting rooms, the till, a vending machine, the corner where one cooks, the closet): a rule that
   * names one furnishes only that strip of its room, and a zone is furnished only by a rule that names it (else it is its room's floor).
   */
  zone?: ZoneKind;
  /** Ids of furniture of the library; for each piece one of them at random (an id said twice is chosen twice as often). */
  furniture: string[];
  /** Of them, those a room takes one of, however large it is (T837, `FurnitureSpec.once`: the altar of a chapel). The kernel says it (`onceOnly`), never an answer. */
  once?: string[];
  count: number;
}

/** The interior of a type of building (T410): the Scenografo's rules, kept on the building's entry of `models/index.json` (`interior`). */
export interface InteriorSpec {
  rules: InteriorRule[];
  /** Who chose them: the model of the call, `offline` the local models (online the Scenografo is asked again). */
  author?: string;
}

/** What a form of a building with an interior carries to whoever runs it (`FormRequest.interior`): the rules, the furniture they name, the seed. */
export interface InteriorData {
  rules: InteriorRule[];
  /** Each piece of furniture the rules name, as its program runs (the first seed of the game, mixed: `instanceSeed(1)`, T570; no tint). */
  furniture: Record<string, FormRequest>;
  /** The seed of the furnishing: the building's own, so every instance of a seed is furnished the same. */
  seed: number;
  /** Voxels of the building under the ground (`Form.base`). */
  base: number;
  /** The stratum this building's cellar is dug into (T479, ADR-0253), when its rules depend on it. */
  stratum?: string;
}

const AREA_RE = /^[\p{L}\p{N}][\p{L}\p{N} _-]{0,39}$/u;

/** Whether any rule depends on the stratum under the cellar (T479): buildings without such rules share one form across all strata. */
export const hasStratumRules = (rules: readonly InteriorRule[]): boolean => rules.some((r) => !!r.stratum);

/**
 * The rules of an answer or of an index entry, read without trusting them: a rule without a piece the catalogue has (`known`) or with no
 * count is dropped; what is out of range is brought back into it; the ids not in the catalogue are said apart, for the feedback.
 */
export function readRules(raw: unknown, known: (id: string) => boolean, knownStratum?: (stratum: string) => boolean): { rules: InteriorRule[]; unknown: string[] } {
  const list = raw && typeof raw === 'object' ? (raw as { rules?: unknown }).rules : undefined;
  const unknown = new Set<string>();
  const rules: InteriorRule[] = [];
  if (!Array.isArray(list)) return { rules, unknown: [] };
  for (const r of list) {
    if (rules.length >= INTERIOR_LIMITS.rules) break;
    if (!r || typeof r !== 'object') continue;
    const o = r as Record<string, unknown>;
    const ids = (Array.isArray(o.furniture) ? o.furniture : []).filter((x): x is string => typeof x === 'string').slice(0, INTERIOR_LIMITS.furniture * 2);
    for (const id of ids) if (!known(id)) unknown.add(id);
    const furniture = ids.filter((id) => known(id)).slice(0, INTERIOR_LIMITS.furniture);
    const n = typeof o.count === 'number' && Number.isFinite(o.count) ? Math.round(o.count) : 0;
    const count = Math.max(0, Math.min(INTERIOR_LIMITS.count, n));
    if (!furniture.length || !count) continue;
    const storey = typeof o.storey === 'number' && Number.isInteger(o.storey) && o.storey >= 0 && o.storey <= INTERIOR_LIMITS.storey ? o.storey : undefined;
    const area = typeof o.area === 'string' && o.area.trim() !== '*' && AREA_RE.test(o.area.trim()) ? o.area.trim() : undefined;
    const rawStratum = typeof o.stratum === 'string' ? o.stratum.trim() : '';
    const candidateStratum = rawStratum && rawStratum !== '*' && AREA_RE.test(rawStratum) ? rawStratum.toLowerCase() : undefined;
    const validStratum = candidateStratum && (!knownStratum || knownStratum(candidateStratum)) ? candidateStratum : undefined;
    let room = typeof o.room === 'string' && (ROOM_KINDS as readonly string[]).includes(o.room) ? (o.room as RoomKind) : undefined;
    // A rule that names a stratum without a room or storey above ground is a cellar rule; on an above-ground room `stratum` is ignored.
    if (!room && storey === undefined && validStratum) room = 'cellar';
    const stratum = room === 'cellar' ? validStratum : undefined;
    const use = typeof o.use === 'string' && (ROOM_USES as readonly string[]).includes(o.use) ? (o.use as RoomUse) : undefined;
    const unit = typeof o.unit === 'string' && (UNIT_KINDS as readonly string[]).includes(o.unit) ? (o.unit as UnitKind) : undefined;
    // A zone is a strip of a room over the ground: never of the cellar.
    const zone = room !== 'cellar' && typeof o.zone === 'string' && (ZONE_KINDS as readonly string[]).includes(o.zone) ? (o.zone as ZoneKind) : undefined;
    rules.push({ ...(storey !== undefined ? { storey } : {}), ...(area ? { area } : {}), ...(room ? { room } : {}), ...(stratum ? { stratum } : {}), ...(use ? { use } : {}), ...(unit ? { unit } : {}), ...(zone ? { zone } : {}), furniture, count });
  }
  return { rules, unknown: [...unknown] };
}

/** An interior as an index entry says it, or undefined: rules the kernel can use, the author a short line. */
export function readInterior(raw: unknown, known: (id: string) => boolean): InteriorSpec | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const { rules } = readRules(raw, known);
  if (!rules.length) return undefined;
  const author = (raw as { author?: unknown }).author;
  return { rules, ...(typeof author === 'string' && author.length <= 80 ? { author } : {}) };
}

/** The ids of furniture the rules name, once each, in the order they are named. */
export const furnitureOf = (rules: readonly InteriorRule[]): string[] => [...new Set(rules.flatMap((r) => r.furniture))];

/**
 * What a furnishing gives, as a number: raised when it changes, so a furnished form kept before (the page's cache on disk) is made again.
 * 2 (T431): the box of every piece (`FormResult.furniture`); 3 (T514): its voxels too, which leave the building when it is taken away;
 * 4 (T681): every door kept with the tile in front of it (`keepDoors`), the pieces stand elsewhere; 5 (T682): a complex's corridors on the
 * storeys without rooms are furnished by function, a floor of more functions is as many rooms, a room's count grows with it (`USE_ROUND`);
 * 6 (T683): the cellar as large as the house (`widenCellar`), its count grows with it (`CELLAR_ROUND`), one of each piece first, and the
 * kernel's cellar rule after the Scenografo's (`cellarSeedRule`); a complex's cellars are furnished too; 7 (T725): the columns of the leaves
 * of a complex's doors kept (`RoomsOf.leaf`); 8 (T727): a complex's rules by unit and by zone, its doors kept from its plan (`doorsAt`), its
 * hall, garages, fitting rooms and vending machines rooms with their function, no corridor taken for a room.
 */
export const FURNISHING = 8;

/** What an interior is for the key of its form (`interiorKey`): the rules, the base, each piece by the key of its program, the furnishing's number. */
export function interiorText(i: InteriorData): string {
  const pieces = Object.keys(i.furniture)
    .sort()
    .map((id) => {
      const k = formKey(i.furniture[id]);
      return [id, i.furniture[id].vpt, hashStr(k), k.length];
    });
  return JSON.stringify(i.stratum ? [i.rules, i.base, pieces, FURNISHING, i.stratum] : [i.rules, i.base, pieces, FURNISHING]);
}

// ---------------------------------------------------------------- the rooms

/** A room as the rules see it: its storey above the ground (-1 under it: the cellar), its kind, its size, the area under it, its centres. */
export interface InteriorRoom {
  storey: number;
  kind: RoomKind;
  /** Tiles² of body centres. */
  tiles: number;
  area?: string;
  /** The stratum the cellar is dug into (T479, ADR-0253), only on rooms of kind `cellar`. */
  stratum?: string;
  /** Its function, where the building's record says it (T591). */
  use?: RoomUse;
  /** What its unit is (T727), where the complex's plan says it: the cellar too, a room of the unit whose stair goes down to it. */
  unit?: UnitKind;
  /** The zone it is (T727): a strip of a room the plan gives a zone, furnished apart. */
  zone?: ZoneKind;
  /** Its body centres, `x + y·X`, on `plan.storeys[at]`. */
  cells: number[];
  at: number;
}

/**
 * What a building says of its rooms besides their floor (T592): the function of the room a voxel stands in (a complex's record,
 * `roomUseAt`), and which columns are of the building being furnished (a complex is furnished building by building, on a crop).
 */
export interface RoomsOf {
  useOf?: (x: number, y: number, z: number) => RoomUse | undefined;
  keep?: (x: number, y: number) => boolean;
  /**
   * The storey of a floor at a height, as the building counts them (T682: a complex's record, the ground 0): a plan counts every level a body
   * stands on, the landings of the stairs between two storeys too, and the rules the Scenografo wrote by storey matched other rooms.
   */
  storeyOf?: (z: number) => number;
  /**
   * The bay a column stands in (T724: a complex's, two tiles by two), a number a bay. Given, of every bay of a room with a function a part
   * of the places where one stands is kept (`BAY_KEEP`).
   */
  bayOf?: (x: number, y: number) => number;
  /**
   * Whether a column at a storey's floor (`z`) is where a leaf of a door stands open (T725, openings.ts; the complex's furnishing plans with
   * the leaves lifted): kept, so no piece stands on it.
   */
  leaf?: (x: number, y: number, z: number) => boolean;
  /** What the unit a voxel stands in is (T727, the complex's plan); on the cellar's floor, its unit's. */
  unitOf?: (x: number, y: number, z: number) => UnitKind | undefined;
  /**
   * The zone a voxel stands in (T727, `PlanInfo.zones`), only of the kinds some rule names: a room's centres in it are a room of their own,
   * of the room's function, unit and storey, `small`.
   */
  zoneOf?: (x: number, y: number, z: number) => ZoneKind | undefined;
}

/**
 * The part of the places of every bay of a room with a function that stays where one stands (T724). A room laid out by the plan of a
 * complex is often of many bays, and its pieces gathered in its far bay, against its three walls and against one another, until no body
 * stood there: four pieces in two tiles by two, the bedroom's end a store of beds nobody reached (half of the room was still free, and a
 * bay with no place left is cut off for nothing). With a quarter of each bay kept, a bay holds a piece or two and the walk enters it: the
 * places that stay are in one piece with the rest of the storey (`piecesOf`).
 */
export const BAY_KEEP = 0.25;

/**
 * The rooms of a building's plan, storey by storey above the ground, the largest first (the bench's `arredaDati`, T303); then the cellar's
 * (T419), its storey -1: after the others, so what a building's rules place above the ground is the same with or without a cellar rule.
 * With `of` (T592) a room is as many rooms as the functions its centres stand in, each with only the centres of its function (T682: the
 * kitchen and the bedroom beside it through a wide doorway are two rooms, a stair beside the kitchen is not furnished as the kitchen); a floor
 * with no function (a stair, a core) and one whose centres are mostly out of `keep` are left out.
 */
export function interiorRooms(plan: InteriorPlan, areas: AreaMap = areasOf(plan.built, plan.palette, plan.vpt, plan.base), stratum?: string, of: RoomsOf = {}): InteriorRoom[] {
  const { X, vpt } = plan;
  const tileArea = new Map<string, string>();
  for (const [a, ts] of Object.entries(areas)) for (const [x, y] of ts) tileArea.set(`${x},${y}`, a);
  const out: InteriorRoom[] = [];
  let storey = 0;
  const order = plan.storeys.map((p, at) => ({ p, at }));
  for (const { p, at } of [...order.filter((s) => !s.p.cellar), ...order.filter((s) => s.p.cellar)]) {
    // The rooms of the building furnished (`keep`): the hall is the largest of them, not a room of the building beside it on the crop (T682).
    const rooms = roomsOf(p.centres, X, plan.Y, Math.round(NARROW * vpt))
      .filter((cells) => !of.keep || cells.filter((i) => of.keep!(i % X, Math.floor(i / X))).length * 2 > cells.length)
      .sort((a, b) => b.length - a.length);
    rooms.forEach((cells, n) => {
      const tiles = cells.length / (vpt * vpt);
      const count = new Map<string, number>();
      for (const i of cells) {
        const a = tileArea.get(`${Math.floor((i % X) / vpt)},${Math.floor(Math.floor(i / X) / vpt)}`);
        if (a) count.set(a, (count.get(a) ?? 0) + 1);
      }
      const area = [...count.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];
      const kind: RoomKind = p.cellar ? 'cellar' : n === 0 ? 'hall' : tiles >= ROOM_LEAST ? 'room' : 'small';
      const base = { storey: p.cellar ? -1 : of.storeyOf ? of.storeyOf(p.z) : storey, ...(area ? { area } : {}), ...(p.cellar && stratum ? { stratum } : {}), at };
      // What its unit is (T727): of most of its centres.
      const unit = of.unitOf ? most(cells.map((i) => of.unitOf!(i % X, Math.floor(i / X), p.z))) : undefined;
      // The cellar (T683, a complex's under its building) has no function: it is one room, of its own kind (of its unit, T727).
      if (!of.useOf || p.cellar) {
        out.push({ ...base, kind, tiles, cells, ...(unit ? { unit } : {}) });
        return;
      }
      // A floor that runs through rooms of more functions (a doorway wide enough not to cut it, T682) is as many rooms, one a function,
      // the most of its centres first: the largest keeps the floor's kind, the others are a room or small by their size. Before, only the
      // function of most of its centres was furnished and the others' rooms stayed bare.
      const byUse = new Map<RoomUse, number[]>();
      for (const i of cells) {
        const u = of.useOf(i % X, Math.floor(i / X), p.z);
        if (u) (byUse.get(u) ?? byUse.set(u, []).get(u)!).push(i);
      }
      [...byUse.entries()]
        .sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1))
        .forEach(([use, all], k) => {
          // The zones of the room (T727): their centres a room of their own, small, after it; the room keeps the rest.
          const zones = new Map<ZoneKind, number[]>();
          const own = of.zoneOf ? all.filter((i) => {
            const z = of.zoneOf!(i % X, Math.floor(i / X), p.z);
            if (z) (zones.get(z) ?? zones.set(z, []).get(z)!).push(i);
            return !z;
          }) : all;
          const u = of.unitOf ? most(all.map((i) => of.unitOf!(i % X, Math.floor(i / X), p.z))) ?? unit : unit;
          const t = own.length / (vpt * vpt);
          if (own.length) out.push({ ...base, kind: k === 0 ? kind : p.cellar ? 'cellar' : t >= ROOM_LEAST ? 'room' : 'small', tiles: t, use, cells: own, ...(u ? { unit: u } : {}) });
          for (const [zone, cs] of [...zones].sort((a, b) => (a[0] < b[0] ? -1 : 1))) out.push({ ...base, kind: 'small', tiles: cs.length / (vpt * vpt), use, zone, cells: cs, ...(u ? { unit: u } : {}) });
        });
    });
    if (!p.cellar) storey++;
  }
  return out;
}

/**
 * The functions a rule that names none never takes (T727): the common hall (a passage), the garage (the vehicle's place), the fitting rooms
 * and the vending machines, which the plan gives since C5 and a rule of «every room» written before would fill with beds.
 */
export const NAMED_ONLY: ReadonlySet<RoomUse> = new Set<RoomUse>(['hall', 'garage', 'fitting', 'vending', 'worship', 'armoury', 'dormitory', 'great-hall']);

/** The value most of a list says (the first of two as many), undefined for none. */
function most<T extends string>(list: ReadonlyArray<T | undefined>): T | undefined {
  const n = new Map<T, number>();
  for (const v of list) if (v) n.set(v, (n.get(v) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];
}

/**
 * The first rule that matches a room, or undefined (the room stays empty). The cellar only by a rule that names it (T419): the rules of
 * before, written when the cellar stayed empty, do not spill into it. A rule that names a `stratum` (T479) matches only a cellar dug into
 * that stratum; a cellar rule without `stratum` matches any cellar stratum as a fallback.
 */
export const ruleFor = (rules: readonly InteriorRule[], r: Pick<InteriorRoom, 'storey' | 'kind' | 'area' | 'stratum' | 'use' | 'unit' | 'zone'>): InteriorRule | undefined =>
  rules.find(
    (x) =>
      (x.storey === undefined || x.storey === r.storey) &&
      (!x.area || x.area === r.area) &&
      (x.use ? x.use === r.use : !r.use || !NAMED_ONLY.has(r.use)) &&
      (!x.unit || x.unit === r.unit) &&
      (x.zone ? x.zone === r.zone : !r.zone) &&
      (x.room ? x.room === r.kind : r.kind !== 'cellar') &&
      (!x.stratum || (r.kind === 'cellar' && sameStratum(x.stratum, r.stratum))),
  );

/** Whether a storey's free floor, the cellar's too (T419), has room for anything: what the Scenografo would be asked for. */
export const furnishable = (plan: InteriorPlan): boolean => plan.storeys.some((p) => p.free.some((v) => v === 1));

// ---------------------------------------------------------------- the furniture

/** A piece of furniture at a building's density: its voxels cropped to what is drawn, letters of `alphabet` with `palette`'s colours. */
export interface FurniturePiece {
  id: string;
  X: number;
  Y: number;
  Z: number;
  cells: Uint8Array;
  alphabet: string[];
  palette: Record<string, PaletteEntry>;
}

/**
 * A piece of furniture from its program's result (`lab/banco/scenografo/scenografo.ts → catalogo`): cropped to the voxels with a colour
 * that are not hidden, resampled from its density to `toVpt`; undefined if it draws nothing.
 */
export function pieceOf(id: string, r: Pick<FormResult, 'grid' | 'palette'>, fromVpt: number, toVpt: number): FurniturePiece | undefined {
  const g = r.grid;
  const k = toVpt / fromVpt;
  const colored = (c: number) => c !== 0 && !!r.palette[g.alphabet[c]]?.color && !r.palette[g.alphabet[c]]?.hidden;
  let x0 = g.X, y0 = g.Y, x1 = -1, y1 = -1, z1 = -1;
  const XY = g.X * g.Y;
  for (let i = 0; i < g.cells.length; i++) {
    if (!colored(g.cells[i])) continue;
    const x = i % g.X, y = Math.floor(i / g.X) % g.Y, z = Math.floor(i / XY);
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
    if (z > z1) z1 = z;
  }
  if (x1 < 0 || !(k > 0)) return undefined;
  const X = Math.max(1, Math.round((x1 - x0 + 1) * k)), Y = Math.max(1, Math.round((y1 - y0 + 1) * k)), Z = Math.max(1, Math.round((z1 + 1) * k));
  const cells = new Uint8Array(X * Y * Z);
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const c = g.cells[Math.min(x1, x0 + Math.floor(x / k)) + Math.min(y1, y0 + Math.floor(y / k)) * g.X + Math.min(z1, Math.floor(z / k)) * XY];
        cells[x + y * X + z * X * Y] = colored(c) ? c : 0;
      }
  return { id, X, Y, Z, cells, alphabet: [...g.alphabet], palette: r.palette };
}

/**
 * A piece brought to a height `Z` (voxels), its bottom on the floor and its top under the ceiling (T419): a taller one is cut there, so its
 * shelves stay as far apart as they were and it goes on into the ceiling; a shorter one is stretched, its layers resampled.
 */
export function toHeight(p: FurniturePiece, Z: number): FurniturePiece {
  if (Z === p.Z || Z < 1) return p;
  const XY = p.X * p.Y;
  if (Z < p.Z) return { ...p, Z, cells: p.cells.slice(0, XY * Z) };
  const cells = new Uint8Array(XY * Z);
  for (let z = 0; z < Z; z++) {
    const from = Math.min(p.Z - 1, Math.floor((z * p.Z) / Z));
    cells.set(p.cells.subarray(from * XY, (from + 1) * XY), z * XY);
  }
  return { ...p, Z, cells };
}

/** How much a piece may grow, its slots closed apart, to stand in a cellar (`cellarSafe`): a shelf cut at the ceiling grows by about 0.3. */
export const CELLAR_GROWTH = 0.35;

/**
 * A piece as a cellar holds it (T419), or undefined. Under the ground every top of it a body could stand on must be one the kernel's ground
 * does not count (`groundOfForm`: something solid between `from` and `head` voxels over it, the piece or the ceiling, `ceilingAt` in local
 * voxels), or it would be a floor nobody reaches and the cellar would not hold (T52b). Column by column, such a top is filled up to the next
 * voxel over it with the voxel under it (a jar then touches the shelf over it; the shelves of a shelf a hand apart stay; a top a step over the
 * floor a body steps on from the floor beside it stays), and so is the
 * cellar's floor under it where nothing of it is at its foot and no such floor leads to the room's floor beside it (`opensTo`). A
 * piece that would grow by more than `CELLAR_GROWTH`, its slots closed apart (a table in a deep cellar: a pillar up to the ceiling), has no place there.
 */
export function cellarSafe(p: FurniturePiece, ceilingAt: (x: number, y: number) => number, from: number, head: number, opensTo: (x: number, y: number) => boolean = () => true): FurniturePiece | undefined {
  const XY = p.X * p.Y;
  let Z = p.Z;
  for (let y = 0; y < p.Y; y++) for (let x = 0; x < p.X; x++) Z = Math.max(Z, Math.min(ceilingAt(x, y), p.Z + head));
  const cells = new Uint8Array(XY * Z);
  cells.set(p.cells);
  let had = 0, added = 0;
  const count = new Map<number, number>();
  for (const c of p.cells)
    if (c) {
      had++;
      count.set(c, (count.get(c) ?? 0) + 1);
    }
  const most = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0;
  const tops = new Int32Array(XY);
  for (let i = 0; i < XY; i++) tops[i] = ceilingAt(i % p.X, Math.floor(i / p.X));
  /** Whether a body on a floor at `z` of a column is stopped by what is over it, as the kernel's ground says (`surfaces`). */
  const covered = (i: number, z: number) => {
    const top = tops[i];
    if (top >= z + from && top < z + head) return true;
    for (let k = z + from; k < Math.min(z + head, top, Z); k++) if (cells[i + k * XY]) return true;
    return false;
  };
  const fill = (i: number, z: number, c: number) => {
    let n = z;
    while (n < tops[i] && n < Z && !cells[i + n * XY]) n++;
    for (let k = z; k < n; k++) cells[i + k * XY] = c;
    // A slot closed (less air than a step) changes little: what is filled higher counts.
    if (n - z >= from) added += n - z;
  };
  // The cellar's floor under it, reached from its front through floor a body stands on.
  const open = new Uint8Array(XY);
  for (let i = 0; i < XY; i++) if (!cells[i] && !covered(i, 0)) open[i] = 1;
  const seen = new Uint8Array(XY);
  const queue: number[] = [];
  /** A column on its edge with the room's floor beside it (`opensTo`, local, the voxel just outside): a body comes from there. */
  const side = (i: number) => {
    const x = i % p.X, y = Math.floor(i / p.X);
    return (x === 0 && opensTo(-1, y)) || (x === p.X - 1 && opensTo(p.X, y)) || (y === 0 && opensTo(x, -1)) || (y === p.Y - 1 && opensTo(x, p.Y));
  };
  for (let i = 0; i < XY; i++) if (open[i] && side(i)) (seen[i] = 1), queue.push(i);
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], x = i % p.X;
    for (const j of [x > 0 ? i - 1 : -1, x < p.X - 1 ? i + 1 : -1, i - p.X, i + p.X]) if (j >= 0 && j < XY && open[j] && !seen[j]) (seen[j] = 1), queue.push(j);
  }
  for (let i = 0; i < XY; i++) {
    if (!open[i] || seen[i]) continue;
    let n = 0;
    while (n < tops[i] && n < Z && !cells[i + n * XY]) n++;
    fill(i, 0, n < Z && n < tops[i] ? cells[i + n * XY] : most);
  }
  // A top a step over the floor, on a side or beside its floor reached: a body steps on it from the floor.
  const low = (i: number, z: number) => {
    if (z >= from) return false;
    const x = i % p.X;
    return side(i) || [x > 0 ? i - 1 : -1, x < p.X - 1 ? i + 1 : -1, i - p.X, i + p.X].some((j) => j >= 0 && j < XY && seen[j] === 1);
  };
  // Every top of it: covered, low, or filled up to what is over it (and that one looked at again).
  for (let i = 0; i < XY; i++)
    for (let z = 1; z < Math.min(Z, tops[i]); z++)
      if (cells[i + (z - 1) * XY] && !cells[i + z * XY] && !covered(i, z) && !low(i, z)) fill(i, z, cells[i + (z - 1) * XY]);
  if (added > CELLAR_GROWTH * had) return undefined;
  let used = 0;
  for (let z = 0; z < Z; z++) for (let i = 0; i < XY; i++) if (cells[i + z * XY]) used = z + 1;
  return { ...p, Z: used, cells: cells.slice(0, XY * used) };
}

/** A piece turned a quarter `q` times around z. */
export function turned(p: FurniturePiece, q: number): FurniturePiece {
  let cur = p;
  for (let n = 0; n < q % 4; n++) {
    const { X, Y, Z } = cur;
    const cells = new Uint8Array(X * Y * Z);
    for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) cells[Y - 1 - y + x * Y + z * X * Y] = cur.cells[x + y * X + z * X * Y];
    cur = { ...cur, X: Y, Y: X, cells };
  }
  return cur;
}

/**
 * A piece as it stands in its building (T832), from its own model and its voxels there: the turn of the two that agrees best. The building keeps the
 * colours of its furniture and not the areas of its letters, and where a model says one sits is one of them. Undefined where neither turn is it.
 */
export function pieceThere(own: FurniturePiece, there: { X: number; Y: number; Z: number; cells: Uint8Array }): FurniturePiece | undefined {
  let best: FurniturePiece | undefined, most = 0.7;
  for (let q = 0; q < 4; q++) {
    const p = turned(own, q);
    if (p.X !== there.X || p.Y !== there.Y) continue;
    let same = 0, n = 0;
    for (let i = 0; i < Math.max(p.cells.length, there.cells.length); i++) {
      const a = !!p.cells[i], b = !!there.cells[i];
      if (a || b) n++;
      if (a && b) same++;
    }
    if (n && same / n > most) (best = p), (most = same / n);
  }
  return best;
}

/** The pieces this process has made (a worker, a server): one run per program and density, whatever building asks. */
const PIECES = new Map<string, FurniturePiece | null>();
const PIECES_KEPT = 128;

/** A piece of furniture of a request at a density: its program run once (at the seed its request says, the first of the game mixed), or undefined if it fails, does not finish or draws nothing. */
export function furniturePiece(id: string, q: FormRequest, toVpt: number): FurniturePiece | undefined {
  const key = `${toVpt}|${id}|${formKey(q)}`;
  const hit = PIECES.get(key);
  if (hit !== undefined) return hit ?? undefined;
  let piece: FurniturePiece | undefined;
  let finished = true;
  try {
    const r = runForm(q);
    finished = r.finished;
    // Half a program depends on the machine: never placed, so the server's physics and the client's drawing agree.
    piece = finished ? pieceOf(id, r, q.vpt, toVpt) : undefined;
  } catch {
    piece = undefined;
  }
  if (!finished) return undefined;
  if (PIECES.size >= PIECES_KEPT) PIECES.delete(PIECES.keys().next().value!);
  PIECES.set(key, piece ?? null);
  return piece;
}

// ---------------------------------------------------------------- the placing

/** In how many 4-connected pieces the cells of a storey are, `without` some of them. */
function piecesOf(cells: ReadonlySet<number>, X: number, without: readonly number[] = []): number {
  const out = new Set(without);
  const seen = new Set<number>();
  let n = 0;
  for (const s of cells) {
    if (seen.has(s) || out.has(s)) continue;
    n++;
    const stack = [s];
    seen.add(s);
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % X;
      for (const j of [x > 0 ? i - 1 : -1, x < X - 1 ? i + 1 : -1, i - X, i + X])
        if (j >= 0 && cells.has(j) && !seen.has(j) && !out.has(j)) {
          seen.add(j);
          stack.push(j);
        }
    }
  }
  return n;
}

/**
 * How many places a piece is tried at before it is left out, how many of them the guard may refuse (each refusal is a walk of the whole
 * building: the cost stays bounded), and how far apart its places are (voxels).
 */
const TRIES = 400;
const GUARD_TRIES = 4;
const STRIDE = 2;
/**
 * The most a building's furnishing does, whatever its rules say (a hand-written index, many rooms): pieces tried and walks of the guard, in
 * all, and walks of the kernel at the end (`walks`, T419: the storeys a body reaches jumping). Counted, not timed: the same furniture on every machine, and a multiplayer world never waits more than a few seconds for one building.
 */
export const FURNISH_CAPS = { pieces: 64, guard: 96, walks: 12 } as const;

/**
 * How the count of a rule grows with a room that has a function (a complex's, T682): once for every `tiles` tiles² of its body centres (a bay
 * alone has about 1.6, two bays about 4, three about 6.6, two by two about 10.6), at least once, at most `most` times.
 */
export const USE_ROUND = { tiles: 3.5, most: 3 } as const;

/**
 * How the count of a rule grows with a cellar (T683): once for every `tiles` tiles² of its body centres, at least once, at most `most` times.
 * The cellar as large as the house (`widenCellar`) has 8-15 tiles² of centres: twice or three times what the rule says, a few shelves and
 * barrels along its walls and its middle free; a cellar of a bay of a complex once.
 */
export const CELLAR_ROUND = { tiles: 4, most: 3 } as const;

/**
 * The letter of a grid whose colour is nearest to a piece's (T646, T654), for a grid whose 255 letters are taken: never the air, never a letter
 * one does not see as a plain colour (hidden, glass, a part of a rig, an area of the ground), a light only for a light where the grid has one.
 * Undefined when the grid has no such letter. The first of the nearest: the same on every machine.
 */
export function nearestLetter(e: PaletteEntry | undefined, alphabet: readonly string[], palette: Record<string, PaletteEntry>): number | undefined {
  const rgb = (c: string | undefined) => {
    const n = /^#?[0-9a-f]{6}$/i.test(c ?? '') ? parseInt(c!.replace('#', ''), 16) : 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [r, g, b] = rgb(e?.color);
  // A glow apart from a plain colour weighs more than any distance of colour (3 × 255²): a lamp stays a lamp, a cupboard never glows.
  const APART = 3 * 255 * 255 + 1;
  let best: number | undefined, far = Infinity;
  for (let code = 1; code < alphabet.length; code++) {
    const o = palette[alphabet[code]];
    if (!o?.color || o.hidden || typeof o.alpha === 'number' || o.part || o.area) continue;
    const [r2, g2, b2] = rgb(o.color);
    const d = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2 + (!!o.glow !== !!e?.glow ? APART : 0);
    if (d < far) [best, far] = [code, d];
  }
  return best;
}

/**
 * The rules placed on a building (T410): room by room, the first rule that matches decides; each piece picked at random among its ids,
 * turned, tried on free floor against a wall (or another piece), never on the animals' place, never taking more than half the room's centres,
 * and kept only if the guard lets it (`InteriorGuard`, T409). The building's letters stay; the furniture's colours join its alphabet, one
 * letter per colour, never past the 255 a grid holds. A building whose letters are full (a block of a complex, T654) gives a piece's colour
 * the nearest of its own (`nearestLetter`) when it has no actions to play on its letters (a door that opens would take the piece with it);
 * one with actions leaves out a piece whose colours do not fit, before the guard takes its places.
 */
export function furnishWithRules(plan: InteriorPlan, rules: readonly InteriorRule[], pieces: ReadonlyMap<string, FurniturePiece>, seed: number, guard = new InteriorGuard(plan), stratum?: string, of: RoomsOf = {}): Furnished {
  return drain(furnishWithRulesSteps(plan, rules, pieces, seed, guard, stratum, of));
}

/**
 * `furnishWithRules` in steps (T654): it yields after every walk of the guard and every walk of the kernel at the end, each a second or more on
 * a block of a complex (the guard walks the whole crop): in the world's process each is a turn of its own, as the complex's other steps (T650).
 */
export function* furnishWithRulesSteps(plan: InteriorPlan, rules: readonly InteriorRule[], pieces: ReadonlyMap<string, FurniturePiece>, seed: number, guard = new InteriorGuard(plan), stratum?: string, of: RoomsOf = {}): Steps<Furnished> {
  const built = plan.built;
  const { X, Y, Z, vpt } = plan;
  const XY = X * Y;
  const alphabet = [...built.alphabet];
  const cells = new Uint8Array(built.cells);
  const open = plan.walked.g.cells;
  const colours: Record<string, PaletteEntry> = {};
  const letterOf = new Map<string, number>();
  const taken = new Set<string>([...alphabet, ...Object.keys(plan.palette)]);
  let next = 0xe000;
  /** Past the 255 letters a colour of the furniture is the nearest of the building's (T654): only on a building with no actions on its letters and a plain colour to give. */
  const nearOnFull = !plan.actions.length && nearestLetter(undefined, built.alphabet, plan.palette) !== undefined;
  /** How a colour of the furniture looks in the building: its colour, its light, its glass; nothing of its rig nor of its areas. */
  const lookOf = (e: PaletteEntry): PaletteEntry => ({ color: e.color, ...(e.glow ? { glow: e.glow } : {}), ...(typeof e.alpha === 'number' ? { alpha: e.alpha } : {}) });
  /** The building's code of a colour of the furniture: one letter per look, from the private area. */
  const codeOf = (e: PaletteEntry): number => {
    const look = lookOf(e);
    const key = JSON.stringify(look);
    const known = letterOf.get(key);
    if (known !== undefined) return known;
    const near = nearOnFull && alphabet.length >= 255 ? nearestLetter(look, built.alphabet, plan.palette) : undefined;
    if (near !== undefined) {
      letterOf.set(key, near);
      return near;
    }
    let sym = String.fromCharCode(next++);
    while (taken.has(sym)) sym = String.fromCharCode(next++);
    taken.add(sym);
    colours[sym] = look;
    const code = alphabet.push(sym) - 1;
    letterOf.set(key, code);
    return code;
  };
  const refused: Record<Refusal, number> = { wall: 0, animals: 0, cellar: 0, room: 0, cut: 0 };
  const voxels = new Set<number>();
  let placed = 0;
  const r = Math.ceil(BODY_R * vpt);
  // The columns of the leaves of a complex's doors (T725): kept, no piece stands on one.
  if (of.leaf)
    for (const p of plan.storeys) {
      if (p.cellar) continue;
      for (let i = 0; i < XY; i++)
        if (of.leaf(i % X, Math.floor(i / X), p.z)) {
          p.kept[i] = 1;
          p.free[i] = 0;
        }
    }
  const rng = new Rng(hashStr(`interior|${seed}`));
  const solidAt = (i: number) => cells[i] !== 0 || open[i] !== 0;
  const step = stepOf(vpt);
  /** How much air over a floor the kernel's ground counts as a ceiling too low (`groundOfForm`, `surfaces`). */
  const head = Math.ceil(0.7 * vpt);
  /** Per storey, over every column the height of the building's first voxel at or above its floor (`Z` if none): no piece goes past it. */
  const ceilings = new Map<StoreyPlan, Int16Array>();
  const ceilingOf = (p: StoreyPlan): Int16Array => {
    let c = ceilings.get(p);
    if (c) return c;
    c = new Int16Array(XY).fill(Z);
    for (let i = 0; i < XY; i++)
      for (let z = p.z; z < Z; z++)
        if (built.cells[i + z * XY] !== 0 || open[i + z * XY] !== 0) {
          c[i] = z;
          break;
        }
    ceilings.set(p, c);
    return c;
  };
  /**
   * Whether the ceiling over a column is one the building as walked has (T429): a voxel with a colour of `plan.walked`, the building with
   * its doors open, which the guard and the kernel's ground measure. Under a door's threshold or a hatch the walked building has air: a top
   * of a piece in a cellar there would be a floor nobody reaches (`cellarSafe` takes the closed door for its ceiling), and the guard would
   * take the piece away after its walk.
   */
  const walkedColours = colorTable(plan.walked.g.alphabet, plan.palette);
  const shut = (p: StoreyPlan, i: number): boolean => {
    const c = ceilingOf(p)[i];
    return c >= Z || !!walkedColours[open[i + c * XY]];
  };
  /** Per storey, its centres no piece kept so far has taken, and in how many pieces they are. */
  const alive = new Map<StoreyPlan, Set<number>>();
  const parts = new Map<StoreyPlan, number>();
  const aliveOf = (p: StoreyPlan): Set<number> => {
    let s = alive.get(p);
    if (!s) alive.set(p, (s = new Set(p.centres)));
    return s;
  };
  let tried = 0, walks = 0;
  /** The pieces kept, in the order they were placed, and what each is. */
  const kept: number[][] = [];
  const items: NonNullable<Furnished['items']> = [];
  // The rooms a rule furnishes, with what each asks; then their pieces round by round (T682): first the rule's count in every room, then
  // the rounds a room with a function adds as it grows (`USE_ROUND`), so the rooms of the upper storeys have theirs before the caps of a
  // building are reached by the large rooms below. A room without a function has one round: its pieces in the order of before.
  // A room with a function, and a cellar, take a piece a round (T724): on its plan a building of a complex has a room for every bay or
  // two, and with the rule's count a round the caps of a building were reached by the rooms of its first storeys before those above had
  // their first piece (a tower's top storeys stayed bare). One a round, every room has its bed before any has its wardrobe. A cellar's
  // pieces come in the order of before (it is the last room of its building); a room without a function has its count in one round.
  const jobs: Array<{ room: InteriorRoom; rule: InteriorRule; list: string[]; more: string[]; distinct: string[]; count: number; stride: number; inRoom: Set<number>; box: [number, number, number, number]; bays?: Map<number, { all: number; left: number }> }> = [];
  /** The bay of a centre, where the building says its bays (a complex's). */
  const bayAt = of.bayOf ? (i: number) => of.bayOf!(i % X, Math.floor(i / X)) : undefined;
  for (const room of interiorRooms(plan, undefined, stratum, of)) {
    const rule = ruleFor(rules, room);
    if (!rule) continue;
    const list = rule.furniture.filter((id) => pieces.has(id));
    if (!list.length) continue;
    let bx0 = X, by0 = Y, bx1 = 0, by1 = 0;
    for (const i of room.cells) {
      const x = i % X, y = Math.floor(i / X);
      if (x < bx0) bx0 = x;
      if (x > bx1) bx1 = x;
      if (y < by0) by0 = y;
      if (y > by1) by1 = y;
    }
    // A room with a function (a complex's, T682): the rule's count for every `USE_ROUND.tiles` of it, and first one of each piece the rule
    // names, in its order (the bed, then the wardrobe), the rest at random. Before, a bedroom of three bays had two pieces, maybe two beds.
    // The cellar (T683) the same with `CELLAR_ROUND`: the shelf, the rack, the barrel, then at random.
    const round = room.kind === 'cellar' ? CELLAR_ROUND : room.use ? USE_ROUND : undefined;
    const distinct = round ? [...new Set(list)] : [];
    const count = round ? rule.count * Math.max(1, Math.min(round.most, Math.round(room.tiles / round.tiles))) : rule.count;
    // The places of every bay of a room with a function (T724, `BAY_KEEP`): how many it has, how many no piece has taken.
    let bays: Map<number, { all: number; left: number }> | undefined;
    if (bayAt && room.use && room.kind !== 'cellar' && !room.zone) {
      bays = new Map();
      for (const i of room.cells) {
        const b = bays.get(bayAt(i)) ?? bays.set(bayAt(i), { all: 0, left: 0 }).get(bayAt(i))!;
        b.all++;
        b.left++;
      }
    }
    // What a room takes one of (T837) goes in once, among the first; the rest is drawn from the others.
    const more = round && rule.once?.length ? list.filter((id) => !rule.once!.includes(id)) : list;
    jobs.push({ room, rule, list, more, distinct, count: more.length ? count : Math.min(count, distinct.length),  stride: round ? 1 : rule.count, inRoom: new Set(room.cells), box: [bx0, by0, bx1, by1], ...(bays ? { bays } : {}) });
  }
  const rounds = Math.max(0, ...jobs.map((j) => Math.ceil(j.count / j.stride)));
  rounds: for (let round = 0; round < rounds; round++)
  for (const { room, more, distinct, count, stride, inRoom, box, bays } of jobs) {
    if (tried >= FURNISH_CAPS.pieces || walks >= FURNISH_CAPS.guard) break rounds;
    const p: StoreyPlan = plan.storeys[room.at];
    const animals = p === plan.ground ? plan.animals : undefined;
    const all = room.cells.length;
    const [bx0, by0, bx1, by1] = box;
    const ceiling = ceilingOf(p);
    for (let k = round * stride; k < Math.min(count, (round + 1) * stride) && tried < FURNISH_CAPS.pieces && walks < FURNISH_CAPS.guard; k++) {
      tried++;
      // The draws in the order of before (T410): the piece, then its turn.
      const drawn = more.length ? more[rng.int(more.length)] : undefined;
      const pick = k < distinct.length ? distinct[k] : drawn!;
      const quarter = rng.int(4);
      const chosen = turned(pieces.get(pick)!, quarter);
      // Its back (the side away from its front, y = 0 before it turns): in the cellar it goes against the wall (T419), a shelf or a rack
      // along it and not across the cellar. A quarter turn takes the back to +x, two to +y, three to -x.
      const back = [[0, -1], [1, 0], [0, 1], [-1, 0]][quarter];
      // In the cellar a piece may be brought to the ceiling: there it is measured place by place.
      if (!p.cellar && p.z + chosen.Z > Z) continue;
      // Every place two voxels apart around the room's centres: the piece goes against a wall, not on a centre. In the cellar only the places
      // where its back touches the wall, every voxel (T419): a slit of floor between them would be a floor nobody reaches.
      const stride = p.cellar ? 1 : STRIDE;
      /** In the cellar, whether half of its back row is against the wall (what is not free floor nor kept), with no floor between, on free floor. */
      const againstWall = (x0: number, y0: number): boolean => {
        for (let y = 0; y < chosen.Y; y++)
          for (let x = 0; x < chosen.X; x++) {
            const i = x0 + x + (y0 + y) * X;
            if (!p.free[i] || solidAt(i + p.z * XY)) return false;
          }
        const [bx, by] = back;
        const n = bx ? chosen.Y : chosen.X;
        let along = 0;
        for (let k = 0; k < n; k++) {
          const x = bx ? (bx > 0 ? chosen.X - 1 : 0) : k, y = bx ? k : by > 0 ? chosen.Y - 1 : 0;
          const j = x0 + x + bx + (y0 + y + by) * X;
          if (j >= 0 && j < XY && solidAt(j + p.z * XY) && !p.free[j] && !p.kept[j]) along++;
        }
        return along * 2 >= n;
      };
      const cands: number[] = [];
      for (let y0 = Math.max(1, by0 - r - chosen.Y); y0 <= Math.min(Y - chosen.Y - 1, by1 + r); y0 += stride)
        for (let x0 = Math.max(1, bx0 - r - chosen.X); x0 <= Math.min(X - chosen.X - 1, bx1 + r); x0 += stride) if (!p.cellar || againstWall(x0, y0)) cands.push(x0 + y0 * X);
      let refusals = 0;
      for (let tries = 0; tries < TRIES && cands.length && refusals < GUARD_TRIES && walks < FURNISH_CAPS.guard; tries++) {
        const o = cands.splice(rng.int(cands.length), 1)[0];
        const x0 = o % X, y0 = Math.floor(o / X);
        let piece = chosen;
        if (p.cellar) {
          // The cellar's ceiling over the piece, the lowest: a piece as tall or a step short of it goes up to it, a taller one is brought
          // down to it; its top would otherwise be a floor a body stands on and no body reaches, and the cellar would not hold (T419).
          let clear = Z;
          let under = false;
          for (let y = 0; y < chosen.Y; y++)
            for (let x = 0; x < chosen.X; x++) {
              clear = Math.min(clear, ceiling[x0 + x + (y0 + y) * X] - p.z);
              if (!shut(p, x0 + x + (y0 + y) * X)) under = true;
            }
          if (clear < 1 || under) continue;
          const beside = (x: number, y: number) => {
            const j = x0 + x + (y0 + y) * X;
            return x0 + x >= 0 && y0 + y >= 0 && x0 + x < X && y0 + y < Y && p.free[j] === 1 && !solidAt(j + p.z * XY);
          };
          const safe = cellarSafe(chosen.Z >= clear - step ? toHeight(chosen, clear) : chosen, (x, y) => ceiling[x0 + x + (y0 + y) * X] - p.z, step + 1, head, beside);
          if (!safe) continue;
          piece = safe;
        }
        let ok = true, wall = false;
        for (let y = 0; y < piece.Y && ok; y++)
          for (let x = 0; x < piece.X && ok; x++) {
            const i = x0 + x + (y0 + y) * X;
            // A room with a function (T592): the piece stands all in the bays of that function, never across into the corridor beside it.
            if (!p.free[i] || solidAt(i + p.z * XY) || animals?.[i] || (room.use && of.useOf && of.useOf(i % X, Math.floor(i / X), p.z) !== room.use)) ok = false;
            // A zone (T727): its pieces all in its strip, and the room's never in it.
            else if (of.zoneOf && of.zoneOf(i % X, Math.floor(i / X), p.z) !== room.zone) ok = false;
            for (const j of [i - STRIDE, i + STRIDE, i - STRIDE * X, i + STRIDE * X]) if (j >= 0 && j < XY && solidAt(j + p.z * XY) && !p.free[j] && !p.kept[j]) wall = true;
          }
        if (!ok || !wall) continue;
        // The centres a body touching it would lose: at least half of the room stays where one stands.
        const lost: number[] = [];
        const live = aliveOf(p);
        const gone: number[] = [];
        for (let y = Math.max(0, y0 - r); y < Math.min(Y, y0 + piece.Y + r); y++)
          for (let x = Math.max(0, x0 - r); x < Math.min(X, x0 + piece.X + r); x++) {
            const i = x + y * X;
            if (inRoom.has(i)) lost.push(i);
            if (live.has(i)) gone.push(i);
          }
        // A zone is furniture against a wall (T727): its room around it is where one stands.
        if (!room.zone && inRoom.size - lost.length < 0.5 * all) continue;
        // And of every bay of a room with a function a quarter (T724, `BAY_KEEP`): no bay is filled until nobody stands in it.
        if (bays && bayAt) {
          const taken = new Map<number, number>();
          for (const i of lost) taken.set(bayAt(i), (taken.get(bayAt(i)) ?? 0) + 1);
          let full = false;
          for (const [b, n] of taken) {
            const s = bays.get(b);
            if (s && s.left - n < BAY_KEEP * s.all) full = true;
          }
          if (full) continue;
        }
        // Before the guard, which walks the whole building (T409, tens of milliseconds): the storey's centres without these must stay in as
        // many pieces as before. It only takes away what the guard would weigh; what it lets through the guard still decides.
        if (piecesOf(live, X, gone) > (parts.get(p) ?? piecesOf(live, X))) {
          refused.cut++;
          continue;
        }
        const vox: number[] = [];
        const code: number[] = [];
        const looks = new Set<string>();
        let meets = false;
        for (let z = 0; z < piece.Z && !meets; z++)
          for (let y = 0; y < piece.Y; y++)
            for (let x = 0; x < piece.X; x++) {
              const c = piece.cells[x + y * piece.X + z * piece.X * piece.Y];
              if (!c) continue;
              // Never past the building over it: a piece stops under its ceiling, never through it into the storey above.
              if (p.z + z >= ceiling[x0 + x + (y0 + y) * X]) continue;
              const at = x0 + x + (y0 + y) * X + (p.z + z) * XY;
              // In the cellar a piece does not go into another (T419): a barrel cut by a shelf has no place there.
              if (p.cellar && cells[at] !== 0 && built.cells[at] === 0 && open[at] === 0) meets = true;
              if (solidAt(at)) continue;
              const entry = piece.palette[piece.alphabet[c]];
              if (!entry?.color) continue;
              vox.push(at);
              code.push(c);
              looks.add(JSON.stringify(lookOf(entry)));
            }
        if (!vox.length || meets) continue;
        // A grid holds 255 letters: a piece whose colours would not fit is left out, before the guard takes its places; where the colours
        // take the nearest of the grid once it is full (`nearOnFull`, T654), every piece fits: before, a block of 255 letters left out all.
        if (!nearOnFull && alphabet.length + [...looks].filter((l) => !letterOf.has(l)).length > 255) continue;
        walks++;
        const why = guard.refusal(vox);
        yield;
        if (why) {
          refused[why]++;
          refusals++;
          continue;
        }
        vox.forEach((at, n) => {
          cells[at] = codeOf(piece.palette[piece.alphabet[code[n]]]);
          voxels.add(at);
        });
        kept.push(vox);
        items.push({ id: piece.id, room: room.kind, storey: room.storey, voxels: vox.length, box: boxOf(vox, X, Y), cells: vox });
        for (const i of lost) {
          inRoom.delete(i);
          const s = bays && bayAt ? bays.get(bayAt(i)) : undefined;
          if (s) s.left--;
        }
        for (const i of gone) live.delete(i);
        parts.set(p, piecesOf(live, X));
        placed++;
        break;
      }
    }
  }
  const grid: VoxelGrid = { X, Y, Z, cells, alphabet };
  const palette = { ...plan.palette, ...colours };
  // The guard does not walk the jumps (ADR-0212): a storey a body reaches only jumping (the offline country house's upper floor, T419) can be
  // lost to a piece at the foot of the jump. The kernel's walk on the furnished building says it: the first piece placed with which a
  // storey goes (pieces only take away, so the first prefix of the pieces that loses one ends with it) is taken away, found halving, and
  // again until the storeys are those of the bare building; past `FURNISH_CAPS.walks` walks nothing is placed (the building stays bare).
  const gone = new Set<number>();
  if (kept.length) {
    const want = storeysOf(plan.walked, vpt).join();
    const live = kept.map(() => true);
    let checks = 0;
    const piecesCells = new Map<number, number>();
    for (const vox of kept) for (const at of vox) piecesCells.set(at, cells[at]);
    /** Whether the storeys stay with the pieces kept up to `n` (those still live), the grid left so. */
    const holdsWith = (n: number): boolean => {
      checks++;
      kept.forEach((vox, k) => {
        const on = live[k] && k < n;
        for (const at of vox) cells[at] = on ? piecesCells.get(at)! : built.cells[at];
      });
      return storeysOf(walkIn(grid, palette, vpt, plan.base, plan.actions, plan.seed), vpt).join() === want;
    };
    for (;;) {
      const holds = holdsWith(kept.length);
      yield;
      if (holds) break;
      if (checks >= FURNISH_CAPS.walks) {
        live.fill(false);
        break;
      }
      let lo = 1, hi = kept.length;
      while (lo < hi && checks < FURNISH_CAPS.walks) {
        const mid = (lo + hi) >> 1;
        const held = holdsWith(mid);
        yield;
        if (held) lo = mid + 1;
        else hi = mid;
      }
      if (lo < hi) {
        live.fill(false);
        break;
      }
      live[lo - 1] = false;
    }
    kept.forEach((vox, k) => {
      for (const at of vox) cells[at] = live[k] ? piecesCells.get(at)! : built.cells[at];
      if (live[k]) return;
      gone.add(k);
      for (const at of vox) voxels.delete(at);
      refused.cut++;
      placed--;
    });
  }
  return { grid, palette, voxels, pieces: placed, refused, items: items.filter((_, k) => !gone.has(k)) };
}

/**
 * A building's form furnished as its request says (`FormRequest.interior`), by `runForm`: the plan of its interior on the grid as built (the
 * door walked open, `actions`), the furniture run and resampled, the rules placed. Undefined when nothing could be placed or something
 * threw: the building stays as it was built (rule 7: an interior never breaks a building).
 */
/** The pieces an interior's rules name, run and resampled to a building's density (the ones that cannot be made are left out). */
export function interiorPieces(i: InteriorData, vpt: number): Map<string, FurniturePiece> {
  const pieces = new Map<string, FurniturePiece>();
  for (const id of furnitureOf(i.rules)) {
    const q = i.furniture[id];
    const piece = q ? furniturePiece(id, q, vpt) : undefined;
    if (piece) pieces.set(id, piece);
  }
  return pieces;
}

export function furnishForm(i: InteriorData, built: Pick<FormResult, 'grid' | 'palette'>, vpt: number, actions: readonly MjxClip[]): Furnished | undefined {
  try {
    const pieces = interiorPieces(i, vpt);
    if (!pieces.size) return undefined;
    const base = i.base > 0 && i.base < built.grid.Z ? i.base : 0;
    const plan = interiorPlan({ grid: built.grid, palette: built.palette, vpt, base, actions, seed: i.seed });
    if (!furnishable(plan)) return undefined;
    const f = furnishWithRules(plan, i.rules, pieces, i.seed, undefined, i.stratum);
    return f.pieces ? f : undefined;
  } catch {
    return undefined;
  }
}
