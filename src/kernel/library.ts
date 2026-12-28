// The enrichment of the library (T666, ADR-0350; docs/design/mondo-dalla-libreria.md § 11.1, the L7 of its chain): what the library lacks for
// its proportions (its **deficits**), counted as a pure function of what the kernel tells (`LibraryState`), and the order the director of the
// library asks the Council in: the promises first, then what is nearest a wanderer, then the rest, by what lacks most. The library grows by what
// it lacks, never by how many places are crossed: the rhythms of before (a pack every 10 places, a kind of inhabitant every 7, the sessions of
// the Council every 12) are deficits here too, at the end of the queue. One ceiling in the lobby, «Contenuti nuovi all'ora»
// (`ai.newContentsPerHour`), times the knob of the new places (`chunks`), which becomes its rhythm (T659, the author's answer 5 A).
//
// Pure: no kernel, no files. The kernel measures (`Kernel.libraryState`), the director asks (`LibraryDirector`, librarydirector.ts).

import type { Role } from './distributions';

/**
 * What the library may lack, in the order the director breaks ties in: a promise (T667), a new region on the commons a wanderer is reaching, the
 * weights of a region (or of the commons) that has none, the quarter of a region of a world of complexes (T668: no place asks it any more), the
 * names of a land, its individuals, the interior of a role, a structure of a role a distribution weighs, the outdoor things of its towns (T834), a kind of inhabitant, a vehicle of the
 * world's setting (T678) or a car for a line of its rails (T770), a piece of furniture a room of a function needs (T711), a precinct or a delve (T795: one a land says by its name, one of the world's own), the great work of a land (T846: the role that leads it, of which the set of its complexes has none), a thing of the catalogue (T668: no place asks the Forge for
 * one any more), the items, a session of the Council.
 */
export const LIBRARY_GENRES = ['promise', 'region', 'distribution', 'quarter', 'names', 'people', 'interiors', 'structure', 'props', 'cast', 'rides', 'furniture', 'openings', 'nets', 'precincts', 'delves', 'works', 'things', 'items', 'session'] as const;
export type LibraryGenre = (typeof LIBRARY_GENRES)[number];

/**
 * The task of the census a genre is written by (rule 8b-bis: each has its knob): the five of the library at the knob of the new places, those
 * of before at theirs. A promise has none yet (L8).
 */
export const LIBRARY_TASKS: Readonly<Record<Exclude<LibraryGenre, 'promise'>, string>> = {
  region: 'library.region',
  distribution: 'library.region',
  quarter: 'region.quarter',
  names: 'library.names',
  people: 'library.people',
  interiors: 'library.interiors',
  structure: 'library.structure',
  props: 'library.props',
  cast: 'forge.concept',
  rides: 'forge.concept',
  furniture: 'forge.concept',
  openings: 'model.sculpt',
  nets: 'library.net',
  precincts: 'library.precinct',
  delves: 'library.delve',
  works: 'library.work',
  things: 'forge.concept',
  items: 'content.items',
  session: 'council.session',
};

/** The tasks of the census the enrichment adds (T666): the knob `chunks`, the ceiling `newContentsPerHour`. */
export const ENRICHMENT_TASKS = ['library.region', 'library.names', 'library.people', 'library.interiors', 'library.props', 'library.structure', 'library.net', 'library.precinct', 'library.delve', 'library.work'] as const;

/**
 * The new contents an hour of the world, for the whole world, when `ai.newContentsPerHour` says nothing (T666, the author's answer 5 A): twelve,
 * at the knob of the new places 1. The lobby raises or lowers it (`BUDGET_SCALE`); 0 is never one: the library stays as it is.
 */
export const NEW_CONTENTS_PER_HOUR = 12;

/** The window of the ceiling, in seconds of the world (the structures' hour, ADR-0247). */
export const CONTENT_HOUR = 3600;

/** How far a land may be from a wanderer, in places, for what it lacks to be asked now: past it, what lacks waits (the reach of what costs, ADR-0245). */
export const LIBRARY_NEAR = 8;

/** A wanderer on the commons with no region within this many places asks for a new region (§ 11.1: the commons a wanderer is reaching). */
export const REGION_SPAN = 6;

/** The grid a new region is asked by, in places: while the wanderer walks inside one cell the request is the same (a failure is not asked again). */
export const REGION_CELL = 8;

/** Past this many regions of the Council the atlas takes no new one by itself: the master and the studio still can. */
export const MAX_REGIONS = 48;

/** A land asks for names when its free place names are fewer than this share of what it wants (§ 5: the reserve about to end). */
export const NAMES_LOW = 0.25;

/**
 * The floors of the rhythms of before, at their knob's 1: a kind of inhabitant (a person) while the world has fewer than `CAST_FLOOR`, a pack of
 * items while it has fewer than `ITEMS_FLOOR` items. The knob scales them (0.5: half). The four universes of the study have 9-11 kinds and
 * 147-217 items (§ 3.1): a world that grew asks none, a young one some.
 */
export const CAST_FLOOR = 8;
export const ITEMS_FLOOR = 120;
/**
 * The floor of the things of the catalogue (T668, ADR-0352), at the knob of the entities: the things a place may have (a module with its rule
 * of appearance, no person, no vehicle). Until L9 a place asked the Forge for a new one now and then (`fresh`); now the library asks, while it has
 * fewer than this. The four universes of the study have 7-11 (§ 3.1).
 */
export const THINGS_FLOOR = 12;

/** A session of the Council: the first after `SESSION_FIRST` seconds of the world, then every `SESSION_EVERY` (a day of the world) stretched by the knob. */
export const SESSION_FIRST = 180;
export const SESSION_EVERY = 600;

/** A land of the world as the enrichment sees it: a region of the atlas, or the commons (`region` undefined). */
export interface LandState {
  /** The region's id; undefined: the commons. */
  region?: string;
  /** The region's centre and radius, in places; the commons have none. */
  center?: [number, number];
  radius?: number;
  /** Whether people live there (its environment a settlement; for the commons, one of their free environments). */
  settles: boolean;
  /** Whether it has its weights (a region its distribution, the commons the module's commons). */
  weighed: boolean;
  /** The free names of a place it has in the reserve, and how many it wants (`namesWanted`). */
  names: number;
  namesWanted: number;
  /** The free nuclei of this world it has in the reserve, and how many it wants (`nucleiWanted`). */
  nuclei: number;
  nucleiWanted: number;
  /** The roles of a structure its weights say above zero. */
  roles: readonly Role[];
  /** A region of a world of complexes whose settlement has no quarter yet (T668): the Cartographer chooses it, once (`region.quarter`). */
  quarterless?: boolean;
}

/** A promise as the enrichment sees it (L8 writes the register): an id, and the place it is bound to, if any. */
export interface PromiseState {
  id: string;
  at?: [number, number];
}

/** What the kernel tells the enrichment: everything it counts, nothing it reads by itself. */
export interface LibraryState {
  /** The places the wanderers stand on. */
  wanderers: ReadonlyArray<[number, number]>;
  lands: readonly LandState[];
  /** How many regions of the Council the atlas has (not the master's, not the islands). */
  regions: number;
  /** The roles a building of the world has (`usedRoles`, those of the interiors), and those an interior is written for. */
  rolesUsed: readonly Role[];
  roleInteriors: readonly Role[];
  /** Whether the library has furniture to put in an interior: none, no interior is asked. */
  furniture: boolean;
  /** The structures of the library complete for the composer, by role (`role` → how many). */
  structures: Partial<Record<Role, number>>;
  /** The kinds of inhabitant (people) the world has, and how many the knob wants (0: none asked). */
  kinds: number;
  kindsWanted: number;
  /** The items the world has, and how many the knob wants (0: none asked). */
  items: number;
  itemsWanted: number;
  /** The things of the catalogue the world has, and how many the knob wants (T668; absent or 0: none asked). */
  things?: number;
  thingsWanted?: number;
  /**
   * The vehicles of the Council the places can have (T678: on the media of the world), how many of its setting the knob wants
   * (`settingRides`, at most `RIDES_FLOOR`; absent or 0: none asked) and the keys of those the library lacks, in the setting's order.
   */
  rides?: number;
  ridesWanted?: number;
  ridesLacking?: readonly string[];
  /**
   * The cars the served lines of the world's rails lack (T770, `lineCarsLacking`): the id of the kind of net for its first car, with `:coach`
   * for the one that follows; absent, a world without rails, whose lines have theirs, or whose knob of the things is at 0.
   */
  linesLacking?: readonly string[];
  /**
   * The kinds of furniture the rooms of the world need (T711, `wantedFurniture`): how many of them the library has, how many the knob wants
   * (absent or 0: none asked) and the keys of those it lacks, the most needed first (`furnitureLacking`).
   */
  furnitureKinds?: number;
  furnitureKindsWanted?: number;
  furnitureLacking?: readonly string[];
  /**
   * The outdoor things the world's towns lack (T834, worldprops.ts): `world`, no list of its own (asked once, by the deferred generation alone: what
   * stands in the towns one knows does not change while one plays), or the places its list has nothing for. Absent, nothing lacking.
   */
  propsLacking?: readonly string[];
  /**
   * The openings the doors of the world's complexes want and the pool has no voice of (T725, `openingsLacking`): their keys
   * `<setting>:<type>`, in the order of the seed's types; absent, a world with no complexes or nothing lacking.
   */
  openingsLacking?: readonly string[];
  /**
   * The kinds of net the lands near a wanderer ask for and the world has none of (T732, ADR-0398): a route of the ground (`wards`, the high
   * road between the towns; `grid`, the streets of a town whose district has them) and how far the nearest land that asks for it is; absent, a
   * world with no premises for its nets, or nothing lacking.
   */
  netsLacking?: ReadonlyArray<{ route: string; distance: number }>;
  /**
   * The precincts and the delves the world lacks (T795, ADR-0454; `groundAsks`): the kind a land or a promise says by its name, and how far the
   * nearest that says it is; or `own`, one more of the world's own, that no land asks for (no distance). Absent, a setting that bears none, or nothing lacking.
   */
  precinctsLacking?: ReadonlyArray<{ target: string; distance: number }>;
  delvesLacking?: ReadonlyArray<{ target: string; distance: number }>;
  /** The great works its lands ask for by the role that leads them (T846, ADR-0462), and how far the land is. Absent, nothing lacking. */
  worksLacking?: ReadonlyArray<{ target: string; distance: number }>;
  /** The planets a wanderer stands on whose towns have no quarter yet (T668): their bands. */
  bands?: readonly number[];
  /** Free river and lake names in the reserve, and how many the world wants (T706; absent or 0: none asked). */
  riverNames?: number;
  riverNamesWanted?: number;
  lakeNames?: number;
  lakeNamesWanted?: number;
  /** Free names of streets and of lines in the commons of the reserve, and how many the world wants (T835; absent or 0: a world without streets, without lines). */
  roadNames?: number;
  roadNamesWanted?: number;
  lineNames?: number;
  lineNamesWanted?: number;
  /** Whether a session of the Council is due. */
  session: boolean;
  promises: readonly PromiseState[];
}

/** One thing the library lacks. */
export interface Deficit {
  genre: LibraryGenre;
  /** What it is for: a region's id, `commons`, a role, a cell of the commons (`new:i,j`), a planet (`band:n`), a promise's id, `world`. */
  target: string;
  /** `genre:target`: the same deficit is the same key until it is written. */
  key: string;
  /** Places from the nearest wanderer: 0 under their feet, Infinity what has no place (the items, a kind, a session, a role nobody weighs). */
  distance: number;
  /** How many are missing (names, nuclei); 1 for one thing. */
  want: number;
  /** How much of what is needed is missing, 0-1: the kernel orders the genres by what lacks most. */
  lack: number;
}

/** A role with this many structures or fewer is enriched (T676d, the author's C): one voice alone repeats in every place of its land. */
export const LONE_VOICE = 1;
/** What a role with one voice lacks, 0-1 (T676d): less than a role with none, more than names or nuclei half there. */
export const LONE_LACK = 0.75;

/** The commons' target. */
export const COMMONS_TARGET = 'commons';
/** The waters' target (T706: river and lake names in the reserve). */
export const WATERS_TARGET = 'waters';
/** The ways' target (T835: the names of streets and of lines in the reserve). */
export const WAYS_TARGET = 'ways';

const cheb = (a: readonly [number, number], b: readonly [number, number]) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/** Places from the nearest wanderer to a land: to the edge of a region (0 inside), to the commons 0 where a wanderer stands on them. */
export function landDistance(land: Pick<LandState, 'center' | 'radius'>, wanderers: LibraryState['wanderers'], inside: (p: readonly [number, number]) => boolean): number {
  if (!wanderers.length) return Infinity;
  if (!land.center) return wanderers.some((w) => !inside(w)) ? 0 : 1;
  return Math.min(...wanderers.map((w) => Math.max(0, cheb(w, land.center!) - (land.radius ?? 0))));
}

/**
 * What the library lacks (T666, § 11.1), each once, as a pure function of the state: `near` how far a land may be for what it lacks to count
 * (`LIBRARY_NEAR` while one plays; Infinity for the deferred generation, which writes the whole world's).
 */
export function libraryDeficits(s: LibraryState, near: number = LIBRARY_NEAR): Deficit[] {
  const out: Deficit[] = [];
  const add = (genre: LibraryGenre, target: string, distance: number, want: number, lack: number) =>
    out.push({ genre, target, key: `${genre}:${target}`, distance, want: Math.max(1, Math.round(want)), lack: Math.max(0, Math.min(1, lack)) });
  const regions = s.lands.filter((l) => l.center);
  const inside = (p: readonly [number, number]) => regions.some((r) => cheb(p, r.center!) <= (r.radius ?? 0));
  for (const p of s.promises) add('promise', p.id, p.at && s.wanderers.length ? Math.min(...s.wanderers.map((w) => cheb(w, p.at!))) : Infinity, 1, 1);
  // A new region where a wanderer walks the commons with no region in sight, one per cell of the commons.
  if (s.regions < MAX_REGIONS) {
    const cells = new Set<string>();
    for (const w of s.wanderers) {
      if (inside(w) || regions.some((r) => cheb(w, r.center!) - (r.radius ?? 0) <= REGION_SPAN)) continue;
      const cell = `new:${Math.floor(w[0] / REGION_CELL)},${Math.floor(w[1] / REGION_CELL)}`;
      if (!cells.has(cell)) add('region', cell, 0, 1, 1);
      cells.add(cell);
    }
  }
  const distances = new Map<LandState, number>();
  for (const land of s.lands) {
    const d = landDistance(land, s.wanderers, inside);
    distances.set(land, d);
    if (d > near) continue;
    const target = land.region ?? COMMONS_TARGET;
    if (!land.weighed) add('distribution', target, d, 1, 1);
    if (land.quarterless && land.region) add('quarter', target, d, 1, 1);
    if (land.namesWanted > 0 && land.names < Math.max(1, Math.ceil(land.namesWanted * NAMES_LOW))) add('names', target, d, land.namesWanted - land.names, 1 - land.names / land.namesWanted);
    if (land.settles && s.kinds > 0 && land.nucleiWanted > 0 && land.nuclei < Math.ceil(land.nucleiWanted / 2)) add('people', target, d, land.nucleiWanted - land.nuclei, 1 - land.nuclei / land.nucleiWanted);
  }
  // Rivers and lakes (T706): refilled when free river or lake names drop below the low share, after nearby land needs (`Infinity`).
  const rn = s.riverNames ?? 0, rnw = s.riverNamesWanted ?? 0;
  const ln = s.lakeNames ?? 0, lnw = s.lakeNamesWanted ?? 0;
  if ((rnw > 0 && rn < Math.max(1, Math.ceil(rnw * NAMES_LOW))) || (lnw > 0 && ln < Math.max(1, Math.ceil(lnw * NAMES_LOW)))) {
    const want = Math.max(0, rnw - rn) + Math.max(0, lnw - ln);
    const total = rnw + lnw;
    add('names', WATERS_TARGET, Infinity, want, total > 0 ? Math.min(1, want / total) : 1);
  }
  // Streets and lines (T835): the same, for the signs at the corners and the boards of the stops.
  const sn = s.roadNames ?? 0, snw = s.roadNamesWanted ?? 0, tn = s.lineNames ?? 0, tnw = s.lineNamesWanted ?? 0;
  if ((snw > 0 && sn < Math.max(1, Math.ceil(snw * NAMES_LOW))) || (tnw > 0 && tn < Math.max(1, Math.ceil(tnw * NAMES_LOW)))) {
    const want = Math.max(0, snw - sn) + Math.max(0, tnw - tn);
    add('names', WAYS_TARGET, Infinity, want, Math.min(1, want / (snw + tnw)));
  }
  // A role: as near as the nearest land that weighs it; none weighs it, it has no place.
  const roleDistance = (role: Role) => Math.min(Infinity, ...s.lands.filter((l) => l.roles.includes(role)).map((l) => distances.get(l) ?? Infinity));
  if (s.furniture) for (const role of s.rolesUsed) if (!s.roleInteriors.includes(role)) add('interiors', role, roleDistance(role), 1, 1);
  const weighed = [...new Set(s.lands.filter((l) => (distances.get(l) ?? Infinity) <= near).flatMap((l) => l.roles))];
  // A role with no structure lacks one whole; a role with one only (T676d, ADR-0387: the composer would wear it in every place, and the ceiling on
  // repetition leaves its lots to the common house) lacks half of one, after the first among the same distance and before the rest that lacks less.
  for (const role of weighed) {
    const n = s.structures[role] ?? 0;
    if (n <= LONE_VOICE) add('structure', role, roleDistance(role), 1, n ? LONE_LACK : 1);
  }
  if (s.kindsWanted > 0 && s.kinds < s.kindsWanted && s.lands.some((l) => l.settles && (distances.get(l) ?? Infinity) <= near)) add('cast', 'world', Infinity, 1, 1 - s.kinds / s.kindsWanted);
  for (const band of s.bands ?? []) add('quarter', `band:${band}`, 0, 1, 1);
  // The vehicles of the setting (T678): each one the library lacks while it has fewer than the setting wants, the most common first.
  // Before them what runs on the lines of its rails (T770), of no setting's count: an empty line is a thing the world says and has not.
  const lines = s.linesLacking ?? [];
  lines.forEach((key, i) => add('rides', key, Infinity, 1, 1 - i / 1000));
  const rides = s.rides ?? 0, ridesWanted = s.ridesWanted ?? 0;
  if (ridesWanted > 0 && rides < ridesWanted) (s.ridesLacking ?? []).forEach((key, i) => add('rides', key, Infinity, 1, 1 - rides / ridesWanted - (lines.length + i) / 1000));
  // The furniture of the rooms by function (T711): each kind the library lacks while it has fewer than the world wants, the most needed first.
  const pieces = s.furnitureKinds ?? 0, piecesWanted = s.furnitureKindsWanted ?? 0;
  if (piecesWanted > 0 && pieces < piecesWanted) (s.furnitureLacking ?? []).forEach((key, i) => add('furniture', key, Infinity, 1, 1 - pieces / piecesWanted - i / 1000));
  // The outdoor things of the world's towns (T834, ADR-0450): its own list, or more of them for a place it has and the list does not.
  (s.propsLacking ?? []).forEach((key, i) => add('props', key, Infinity, 1, 1 - i / 1000));
  // An opening without voices (T725, ADR-0392): a type of door of the world's complexes the pool has no model of, the Sculptor asked for it.
  (s.openingsLacking ?? []).forEach((key, i) => add('openings', key, Infinity, 1, 1 - i / 1000));
  // A kind of net a land near a wanderer asks for and the world lacks (T732, ADR-0398): the Cartographer writes it, for the places to come.
  for (const n of s.netsLacking ?? []) if (n.distance <= near) add('nets', n.route, n.distance, 1, 1);
  // A precinct, a delve a land asks for by its name (T795), wherever it is not past `near`; one of the world's own has no place.
  for (const [genre, list] of [['precincts', s.precinctsLacking], ['delves', s.delvesLacking], ['works', s.worksLacking]] as const) for (const x of list ?? []) if (x.distance <= near || !Number.isFinite(x.distance)) add(genre, x.target, x.distance, 1, 1);
  const things = s.things ?? 0, thingsWanted = s.thingsWanted ?? 0;
  if (thingsWanted > 0 && things < thingsWanted) add('things', 'world', Infinity, 1, 1 - things / thingsWanted);
  if (s.itemsWanted > 0 && s.items < s.itemsWanted) add('items', 'world', Infinity, 1, 1 - s.items / s.itemsWanted);
  if (s.session) add('session', 'world', Infinity, 1, 0);
  return out;
}

/**
 * The order the director asks in (§ 11.1): the promises first (the nearest first), then what has a place, the nearest first, then the rest; among
 * the same distance what lacks most, then the genres in their order, then the key (never the order things happened in, ADR-0055).
 */
export function orderDeficits(list: readonly Deficit[]): Deficit[] {
  const rank = (d: Deficit) => (d.genre === 'promise' ? 0 : Number.isFinite(d.distance) ? 1 : 2);
  const genre = (d: Deficit) => LIBRARY_GENRES.indexOf(d.genre);
  return [...list].sort((a, b) => rank(a) - rank(b) || (Number.isFinite(a.distance) && Number.isFinite(b.distance) ? a.distance - b.distance : 0) || b.lack - a.lack || genre(a) - genre(b) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

/**
 * The new contents the enrichment may ask in an hour of the world: the lobby's ceiling times the knob of the new places, at least one while
 * both are above zero; the deferred generation (`npm run genera`) none: the master's subscription pays, before anyone plays.
 */
export function contentsCeiling(perHour: number, knob: number, deferred = false): number {
  if (deferred) return Infinity;
  if (!(perHour > 0) || !(knob > 0)) return 0;
  return Math.max(1, Math.round(perHour * Math.min(1, knob)));
}

/** The floor of a rhythm of before at its knob (`CAST_FLOOR`, `ITEMS_FLOOR`): 0 at 0, nothing asked. */
export const floorAt = (floor: number, knob: number): number => (knob > 0 ? Math.max(1, Math.round(floor * Math.min(1, knob))) : 0);

/** Whether a session of the Council is due: the first after `SESSION_FIRST`, then every `SESSION_EVERY` stretched by the knob; never at 0. */
export function sessionDue(now: number, last: number | undefined, knob: number): boolean {
  if (knob <= 0) return false;
  return last === undefined ? now >= SESSION_FIRST : now - last >= SESSION_EVERY / Math.min(1, knob);
}
