// The homes and the garages of a complex (T727, C5; docs/design/catena-delle-scale.md §§ 4.8, 8.2): who lives in a complex lives in a
// dwelling of its plan, entered from its own door, and a garage on the ground holds a vehicle of the library that the place can move.
// Pure: what the plan of a complex says (`PlanInfo`), the same on every machine; the kernel reads it where the people go home
// (`Places.placeFor`) and where the furnished buildings get their things (`syncFitted`).

import { BAY } from './bricks';
import type { BayAt, PlanInfo } from './complex';
import type { UnitKind } from './complexplan';
import type { Role } from './distributions';

/**
 * How many households a place has (T819, ADR-0444): one every `homes` homes, from one to `most`; and how many individuals the places within
 * `radius` places of it may have in all (the square one wanderer has loaded around: what a server's tick, the wire and a phone hold). Measured in
 * docs/catture/T819/README.md.
 */
export const HOUSEHOLDS = { homes: 4, most: 4, radius: 3, near: 60 } as const;

/** The households a place of this many homes wants (T819); none where nobody can live. */
export const householdsWanted = (homes: number): number => (homes > 0 ? Math.min(HOUSEHOLDS.most, Math.ceil(homes / HOUSEHOLDS.homes)) : 0);

/** The roles of a building people live or work in (T664): who lives in a place lives in one of them, or in a common house. */
export const PEOPLED_ROLES: ReadonlySet<string> = new Set(['dwelling', 'shop', 'craft', 'inn', 'farm', 'harbour']);

/**
 * A home of a place as a household takes it (T819): `home` is a lot of the place (its index) or, in a complex, one of its dwellings (its place in
 * `homeUnits`); its role is the structure's, none a common house. `post`: a building nobody lives in but who is written for it (a priest's church).
 */
export interface PlaceHome {
  home: number;
  role?: string;
  post?: true;
}

/**
 * The home of a household among those of its place (T819): one nobody has, of the role it is written for first (the farmers in the farm), then a
 * house (a common one, a dwelling), then any; where every home is taken, again from the first. Undefined in a place without homes.
 */
export function homeFor(homes: readonly PlaceHome[], taken: ReadonlySet<number>, fits?: string): number | undefined {
  const free = homes.filter((h) => !taken.has(h.home));
  const pool = free.length ? free : homes;
  const own = fits === undefined ? undefined : pool.find((h) => h.role === fits);
  const lived = pool.filter((h) => !h.post);
  return (own ?? lived.find((h) => h.role === undefined || h.role === 'dwelling') ?? lived[0] ?? pool[0])?.home;
}

/** What a unit of a complex is lived or worked in for (T743), as the roles of a building say it: how a nucleus of the reserve finds a place in a complex. */
export const UNIT_ROLES: Partial<Record<UnitKind, readonly Role[]>> = { dwelling: ['dwelling'], lodging: ['inn'], shop: ['shop', 'craft'], hall: ['inn'] };

/** What the homes of a plan are read from: its units and its doors, and the rooms of a unit one sleeps in with others. */
export type PlanHomes = Pick<PlanInfo, 'units' | 'doors'> & Partial<Pick<PlanInfo, 'rooms'>>;

/**
 * The homes of a plan a household may live in, in the order they are given: those with their own door (an entrance and a door of the plan
 * on it), the dwellings first, then the rooms to let (an inn's, a hostel's: who has no house rents a room), then the dormitories (T837: a garrison
 * sleeps in its barracks); the ground storey first (who comes home walks there; a home upstairs is reached by its stair), then by storey and by place.
 */
export function homeUnits(plan: PlanHomes): number[] {
  const out: number[] = [];
  const rank = (k: number) => {
    const u = plan.units[k];
    return u.kind === 'dwelling' ? 0 : u.kind === 'lodging' ? 1 : u.rooms?.some((r) => plan.rooms?.[r]?.use === 'dormitory') ? 2 : undefined;
  };
  plan.units.forEach((_, k) => {
    if (rank(k) !== undefined && frontDoorOf(plan, k) !== undefined) out.push(k);
  });
  return out.sort((a, b) => rank(a)! - rank(b)! || plan.units[a].storey - plan.units[b].storey || a - b);
}

/**
 * Where on the ground a household of a home upstairs waits for its stair (T727): the common parts of its building on the ground (the hall),
 * else a public hall's (the inn's room the stair goes up from), else what of its ground storey is no home.
 */
export function wayHome(plan: Pick<PlanInfo, 'units'>, unit: number): number[] {
  const u = plan.units[unit];
  if (!u) return [];
  const ground = plan.units.flatMap((c, k) => (c.building === u.building && c.storey === 0 ? [k] : []));
  for (const kinds of [['common'], ['hall'], ['shop', 'storage', 'garage']]) {
    const got = ground.filter((k) => kinds.includes(plan.units[k].kind));
    if (got.length) return got;
  }
  return [];
}

/**
 * The dwelling of the household at `slot` of a complex (T727): the households of its places, counted in their order, each in a dwelling of
 * its own while there are as many (`homeUnits`), then again from the first. Undefined in a plan without a dwelling with its door.
 */
export function homeUnitOf(plan: PlanHomes, slot: number): number | undefined {
  const list = homeUnits(plan);
  if (!list.length || !Number.isInteger(slot) || slot < 0) return undefined;
  return list[slot % list.length];
}

const same = (a: Readonly<BayAt>, b: Readonly<BayAt>) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
const DIR: ReadonlyArray<readonly [number, number]> = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/**
 * The door of a unit's home (T727): the door of the plan on the bay behind its door (`entrance`), on either of the two bays it joins; a home's
 * door (`front`) or a building's (`main`, a whole house's) first, then any. Undefined for a unit without an entrance.
 */
export function frontDoorOf(plan: Pick<PlanInfo, 'units' | 'doors'>, unit: number): number | undefined {
  const e = plan.units[unit]?.entrance;
  if (!e) return undefined;
  let any: number | undefined;
  for (let k = 0; k < plan.doors.length; k++) {
    const d = plan.doors[k];
    const [dx, dy] = DIR[d.d] ?? [0, 0];
    if (!same(d.at, e) && !same([d.at[0] + dx, d.at[1] + dy, d.at[2]], e)) continue;
    if (d.type === 'front' || d.type === 'main') return k;
    any ??= k;
  }
  return any;
}

/** Whether a voxel column of a complex's grid stands in a bay of a unit on its storey `storey`. */
export function inUnit(plan: Pick<PlanInfo, 'units'>, unit: number, x: number, y: number, storey: number): boolean {
  const bx = Math.floor(x / BAY), by = Math.floor(y / BAY);
  return !!plan.units[unit]?.bays.some((b) => b[0] === bx && b[1] === by && b[2] === storey);
}

/** A garage of a plan as the kernel parks in it: its unit, the middle of its bays (voxels of the complex's grid), the heading out of its door. */
export interface GarageSpot {
  unit: number;
  x: number;
  y: number;
  /** Radians, 0 toward +x and π/2 toward +y of the complex's grid: from the garage's middle through its door. */
  heading: number;
  /** Its bays. */
  bays: number;
}

/** How many vehicles a complex parks at most (T727): the first garages of its plan. */
export const GARAGES_PARKED = 2;

/**
 * The garages of a plan where a vehicle stands (T727, § 4.8): the units of kind `garage` on the ground storey, in order, at most
 * `GARAGES_PARKED`; the middle of their bays and the way out through their door (a door of the plan on one of their bays, the garage's first).
 */
export function garageSpots(plan: Pick<PlanInfo, 'units' | 'doors'>): GarageSpot[] {
  const out: GarageSpot[] = [];
  plan.units.forEach((u, k) => {
    if (u.kind !== 'garage' || u.storey !== 0 || !u.bays.length || out.length >= GARAGES_PARKED) return;
    const x = (u.bays.reduce((n, b) => n + b[0], 0) / u.bays.length + 0.5) * BAY;
    const y = (u.bays.reduce((n, b) => n + b[1], 0) / u.bays.length + 0.5) * BAY;
    // Its door: one on a bay of it (or on the bay beyond, its side turned), the garage's own first.
    let side: number | undefined;
    for (const d of plan.doors) {
      const [dx, dy] = DIR[d.d] ?? [0, 0];
      const mine = u.bays.some((b) => same(b, d.at)) ? d.d : u.bays.some((b) => same(b, [d.at[0] + dx, d.at[1] + dy, d.at[2]])) ? (d.d + 2) % 4 : undefined;
      if (mine === undefined) continue;
      if (d.type === 'garage') {
        side = mine;
        break;
      }
      side ??= mine;
    }
    out.push({ unit: k, x, y, heading: ((side ?? 0) * Math.PI) / 2, bays: u.bays.length });
  });
  return out;
}
