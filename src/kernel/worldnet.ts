// The networks of the world (T729, C7 of the chain of docs/design/catena-delle-scale.md §§ 6, 8.2; docs/design/reti-su-piu-blocchi.md
// §§ 5-6; ADR-0390): the layer 3 of the chain of the scales, between the map of the world and its places. Roads, rails, sewers, tubes:
// whatever crosses more than one place. Their principle is one: **the networks lie on the borders between the places, the lots inside the
// places**. A border is the one thing two places agree on by construction, in whatever order they load.
//
// - A **kind of net** is a module of the universe (`net.<name>`, its field `net`): data read without trusting them (`netErrors`, `readNet`,
//   within `NET_LIMITS`): its level (above, on the ground, under it), its rank, its section with its strips, its slope, its radius, the works
//   it builds, its route, what it runs on (`support`).
// - Its **route** is one of three the kernel traces (`wards`: between the nodes of the wards; `line`: along rows and columns of wards drawn
//   by the seed; `grid`: the borders of an inhabited district) or a **program** of the library on the sheet of the district (`districtsheet.ts`).
// - A **node** is where four places meet; a **span** runs from a ward's node to the next along the borders, whole or absent; a **line** is
//   the spans of one row or column. On every border it takes a net has its **seat**: its section, and tile by tile its level (the
//   **profile**, within the slope) and what the profile asks of the ground (the **works**: an embankment, a cutting, a bridge, a viaduct,
//   a tunnel). What cannot be built is not there, and is said (a **refusal**): never a road that ends against a cliff.
// - Rails never turn at an elbow: a net with a **radius** turns on an arc that cuts the corner of the place inside the turn (`NetCurve`).
//
// Pure and deterministic: the seed, the kinds of net and what the source says of the ground (`NetSource`: the level and the water of a
// tile) decide everything; never what is loaded, never the order of the questions (a layer of the chain receives from above and from the
// seed). Nothing here writes a place: who lays the seats in the places comes next (C8), and reads them through `netseat.ts`.
//
// How the levels of two things that meet agree, in whatever order they are asked:
// - a net of higher rank never depends on one of lower rank: the kinds are settled in their order (`netOrder`), each knowing only those before;
// - where a net meets one before it on the ground (a crossing, the end of a border they share) it takes its level there (a **pin**);
// - the spans of one kind agree because every corner where two of their routes meet or part is a pin, at the level the first of them (in
//   the order of the wards) has there when it is traced alone: the same whoever asks; and between two pins the profile is a function of the
//   stretch and of its pins alone (`stretch`): two spans that share a stretch share its profile. The routes that decide where the pins are
//   are those each span takes alone, so a span never waits for the final shape of another.

import { hash32, hashStr } from './rng';
import { STEP } from './network';
import { AERIAL_CLEAR, BORE_CLEAR } from './seatworks';
import { WARD_SPACING, wardPoint } from './distributions';
import { sheetProgramErrors } from './sheet';
import { DISTRICT_PLACES, districtOf, districtSheet, runDistrict, type MeshCell } from './districtsheet';
import { WAY_CELL, WAY_LAND, WAY_REACH, WAY_SHUT, WAY_WATER, curvePoint, curveReach, cutWay, geomOf, shutWideWater, traceWay, wayId, type WayCurve, type WayField, type WayPiece } from './fieldway';

// --- The closed axes and the ceilings ----------------------------------------------------------------------------------------------

/** The modules of a universe that are kinds of net: `net.<name>`, a data module with the field `net`. */
export const NET_PREFIX = 'net.';

/** Where a net lies: over the ground on its supports, on the ground, under the street, deep. One seat a border on each. */
export const NET_LEVELS = ['above', 'ground', 'under', 'deep'] as const;
export type NetLevel = (typeof NET_LEVELS)[number];

/**
 * What a net runs on (the study's § 6.5): the **borders** between the places (this graph), or the **field**, a course traced tile by tile
 * from the ground (the rivers of the hydrography, `hydro.ts`; the roads and the railways out of town, to come). A place reads the seat of
 * either the same way (`netseat.ts`): its fronts on its sides, its tiles inside.
 */
export const NET_SUPPORTS = ['border', 'field'] as const;
export type NetSupport = (typeof NET_SUPPORTS)[number];

/** The routes the kernel traces by itself; `program` is a program of the library on the sheet of the district. */
export const NET_ROUTES = ['wards', 'grid', 'line'] as const;
/**
 * The routes of a net of the field (T707, docs/design/idrografia.md § 6.1): `bank` runs along the rivers of the hydrography, on their two
 * banks (the riverside walk, the towpath): its tiles are the kernel's, beside the water (`bankPart`, netseat.ts).
 */
export const FIELD_ROUTES = ['bank'] as const;
/**
 * The routes of a kind of the field the graph traces (T744, ADR-0413; the author's `D/fuori-griglia`): between the nodes of the wards, as
 * a kind of the borders does, but **off the grid out of town**: on the borders in town and around its nodes, on a way of the field
 * (`fieldway.ts`) where the land is open.
 */
export const OFF_GRID_ROUTES = ['wards', 'line'] as const;
export type NetRoute = (typeof NET_ROUTES)[number] | 'program' | (typeof FIELD_ROUTES)[number];

/** Where a net along the rivers runs (`NetSpec.along`): in the places of a settlement only (the riverside walk of a town), or wherever a river runs (the towpath). */
export const NET_ALONG = ['settled', 'all'] as const;
export type NetAlong = (typeof NET_ALONG)[number];

/** How dense the grid of a district is: every border, one in two, none (the district says it; a kind of net the densest it lays). */
export const NET_DENSITIES = ['every', 'sparse', 'none'] as const;
export type NetDensity = (typeof NET_DENSITIES)[number];

/** The strips of a section (a closed axis): what the kernel knows of each is in `STRIP_TRAITS`; the terrain it writes is the universe's. */
export const STRIPS = ['roadway', 'sidewalk', 'track', 'platform', 'verge', 'parking', 'channel', 'path', 'conduit'] as const;
export type StripKind = (typeof STRIPS)[number];

/**
 * What the kernel knows of a strip: whether a body walks it, whether it is a rail, whether things are put on it (the spots), whether it
 * is water, and how much it is a way through (in a node the strip that is more of a way takes the tile: the rail before the roadway
 * before the sidewalk).
 */
export const STRIP_TRAITS: Readonly<Record<StripKind, { walk: boolean; rail?: true; furnish?: true; water?: true; through: number }>> = {
  roadway: { walk: true, through: 7 },
  sidewalk: { walk: true, furnish: true, through: 2 },
  track: { walk: true, rail: true, through: 9 },
  platform: { walk: true, furnish: true, through: 3 },
  verge: { walk: true, furnish: true, through: 1 },
  parking: { walk: true, through: 5 },
  channel: { walk: false, water: true, through: 8 },
  path: { walk: true, through: 4 },
  conduit: { walk: false, through: 6 },
};

/** A strip of a section: what it is, how many tiles wide, the terrain it writes (a code of the universe's palette; none: the ground stays). */
export interface Strip {
  strip: StripKind;
  width: number;
  tile?: string;
}

/**
 * The sections the kernel knows by name (the study's § 6.1, the streets twice as wide as the author asked): from one lot to the other, in
 * tiles. A kind of net says one by name or spells its own.
 */
export const SECTIONS: Readonly<Record<string, readonly Strip[]>> = {
  street: [{ strip: 'sidewalk', width: 2 }, { strip: 'roadway', width: 4 }, { strip: 'sidewalk', width: 2 }],
  tramway: [{ strip: 'sidewalk', width: 2 }, { strip: 'roadway', width: 1 }, { strip: 'track', width: 2 }, { strip: 'roadway', width: 1 }, { strip: 'sidewalk', width: 2 }],
  avenue: [{ strip: 'sidewalk', width: 2 }, { strip: 'parking', width: 1 }, { strip: 'roadway', width: 6 }, { strip: 'parking', width: 1 }, { strip: 'sidewalk', width: 2 }],
  highroad: [{ strip: 'verge', width: 1 }, { strip: 'roadway', width: 4 }, { strip: 'verge', width: 1 }],
  footpath: [{ strip: 'path', width: 2 }],
  railway: [{ strip: 'verge', width: 1 }, { strip: 'track', width: 2 }, { strip: 'verge', width: 1 }],
  station: [{ strip: 'platform', width: 2 }, { strip: 'track', width: 2 }, { strip: 'platform', width: 2 }],
  canal: [{ strip: 'platform', width: 2 }, { strip: 'channel', width: 4 }, { strip: 'platform', width: 2 }],
  // The narrow ones (a span that only finds room for less, § 7.2 of the chain): the street and the highroad of before the doubling.
  lane: [{ strip: 'sidewalk', width: 1 }, { strip: 'roadway', width: 2 }, { strip: 'sidewalk', width: 1 }],
  cartway: [{ strip: 'roadway', width: 2 }],
  // What is not on the ground: a tube on its supports, a pipe under the street.
  tube: [{ strip: 'conduit', width: 2 }],
  // Under the ground, walked (T735): the gallery of a sewer, the tunnel of an underground railway (its stations have `station`).
  sewer: [{ strip: 'path', width: 2 }],
  subway: [{ strip: 'track', width: 2 }],
};

/**
 * Where the furniture of a seat goes (the spots, the study's § 5.6 of T679): a closed axis. `parking` is the parking lane (T731); the last
 * three are the spots of the bank (T707, docs/design/idrografia.md § 6.1), on a net along the rivers: the mill where the river falls, the
 * washhouse on its slow water, the jetty where it is wide enough for a boat (`bankSpots`, netseat.ts). `bollard` (T741): the kerb of the quay of
 * a canal, by its water, where a boat makes fast. `manhole` (T735): the tile of the ground over a gallery of a net under it, where its cover
 * lies and its rungs go down (`netunder.ts`).
 */
export const SPOT_PLACES = ['kerb', 'sidewalk', 'corner', 'verge', 'platform', 'trackside', 'wall', 'pole', 'parking', 'mill', 'wash', 'jetty', 'bollard', 'manhole'] as const;
/** The spots of the bank: where a net along the rivers puts them. */
export const BANK_SPOTS = ['mill', 'wash', 'jetty'] as const;
export type BankSpotPlace = (typeof BANK_SPOTS)[number];
export type SpotPlace = (typeof SPOT_PLACES)[number];

/**
 * What the profile of a seat asks of the ground on a tile. `high` (T734, C12): a high bridge, the deck over a water a boat sails, the water
 * left under it (a low `bridge` lays its deck on the water and a boat stops there). `gallery` (T735, C13): a net under the ground deep
 * enough for a body, dug where its strips are walked (`netunder.ts`); `buried` is what lies too near the ground for one (a pipe).
 */
export const WORKS = ['level', 'embankment', 'cutting', 'bridge', 'viaduct', 'tunnel', 'aerial', 'buried', 'high', 'laid', 'gallery'] as const;
export type GroundWork = (typeof WORKS)[number];
const W_LEVEL = 0, W_BANK = 1, W_CUT = 2, W_BRIDGE = 3, W_VIADUCT = 4, W_TUNNEL = 5, W_AERIAL = 6, W_BURIED = 7, W_HIGH = 8, W_LAID = 9, W_GALLERY = 10;

/** Whether a work is a gallery under the ground (T735): a place digs it where the strip of the tile is walked. */
export const workGallery = (w: number): boolean => w === W_GALLERY;

/**
 * Whether a seat lies on the ground as it is on a tile (`laid`; T733, C11 of docs/design/catena-delle-scale.md § 7): on a border of the land
 * already seen no earth is moved and no level is the seat's own, so nothing built beside it moves. Its tiles are not pinned (`seatGround`).
 */
export const workLaid = (w: number): boolean => w === W_LAID;

/** Whether a work leaves the ground under it as it is (T734): a viaduct and a high bridge pass over it, a tunnel under it. Two seats one of which is such a work do not meet. */
export const workApart = (w: number): boolean => w === W_VIADUCT || w === W_TUNNEL || w === W_HIGH;
/** Whether a work is a deck over what stays (T734): a viaduct over the land, a high bridge over the water. */
export const workDeck = (w: number): boolean => w === W_VIADUCT || w === W_HIGH;
/** Whether a work is a tunnel (T734): the covered dig, the ground over it intact. */
export const workBore = (w: number): boolean => w === W_TUNNEL;

/**
 * The high bridges (T734, C12; docs/design/reti-su-piu-blocchi.md § 6.2): a run of water at least `HIGH_RUN` tiles long along a seat is
 * a water a boat sails (as wide as a jetty wants it, `JETTY_WIDTH` in netseat.ts), and a seat that can crosses it `HIGH_CLEAR` levels over
 * its surface at least (two tiles: a boat and who stands on it pass under the deck); where its slope does not leave it the room, a low bridge
 * as before.
 */
export const HIGH_RUN = 4;
export const HIGH_CLEAR = 8;
/**
 * The longest run of earth moved between two runs of one work off the ground that is of that work (T734): an embankment of a few tiles
 * between two viaducts is the viaduct going on, a cutting between two tunnels the tunnel; never a comb of decks and heaps of earth.
 */
export const WORK_MERGE = 3;

/**
 * The canals (T741, C19 of docs/design/catena-delle-scale.md § 8.2; docs/design/reti-su-piu-blocchi.md § 6.4; ADR-0401). A canal is level at
 * the surface of the water it starts from; where the land rises more than it digs (a cut deeper than `works.earth`, and no tunnel), it ends
 * at the corner before: its **basin** (`BASIN_HALF` tiles each way around the corner, the water `BASIN_WATER` each way, the quays around it).
 * A net of the ground that crosses a canal at a node passes over it on a **high bridge** (`HIGH_CLEAR` over its water, the whole seat of the
 * canal, or the whole basin, under its deck), if it builds viaducts; else on the ground at the canal's level, as before.
 */
export const BASIN_HALF = 6;
export const BASIN_WATER = 4;
/** Levels the quays of a canal stand over its water: a quarter of a tile, within a step (rule 10: who swims climbs out, who is aboard steps off). */
export const QUAY_RISE = 1;

/**
 * The kernel's ceilings on a kind of net (rule 7): how many kinds a universe has, the rank, tiles a side of the widest section (twelve in
 * all), strips, the slope (levels a tile), the radius of a curve and the least one of a rail, the levels of earth a seat moves before it
 * is a viaduct or a tunnel, the longest works (tiles), rows of wards between two lines, levels off the ground, sections shared, spots.
 */
export const NET_LIMITS = { types: 16, rank: 9, half: 6, strips: 9, slope: 1, radius: 8, rail: 6, earth: 4, bridge: 108, viaduct: 108, tunnel: 216, every: 8, offset: 24, shared: 4, spots: 12, text: 40, cars: 8, ride: 160 } as const;

/** The levels off the ground a net of each level may say, and the one it has if it says none. */
export const NET_OFFSETS: Readonly<Record<NetLevel, readonly [number, number, number]>> = { above: [4, NET_LIMITS.offset, 12], ground: [0, 0, 0], under: [-8, -2, -4], deep: [-NET_LIMITS.offset, -8, -12] };

/** The salts of the draws of the nets. */
export const NET_SALTS = { route: 7291, line: 7292, sparse: 7293, sheet: 7294 } as const;

/**
 * Which lines of the lattice of the places a sparse grid lays its streets on: those whose row (`axis` 0: the borders along x) or column
 * (`axis` 1) is as even as this, from the seed; the same for the whole world, so the blocks between them are the same for whoever asks
 * (`district.ts`).
 */
export const sparseOffset = (seed: number, axis: 0 | 1): number => hash32(seed | 0, axis, NET_SALTS.sparse) % 2;

/** The letters the kernel prepares on the sheet of a district for the route of a net (`routeLetter`), and the letter a program leaves on the borders it takes if its entry says none. */
export const ROUTE_SHEET = 'LHWbwsxonNt';
export const ROUTE_LETTER = 'R';

// --- The kind of net as a universe writes it --------------------------------------------------------------------------------------

/** A rule of the spots of a kind of net: where, every how many tiles, the name of the spot the library's things say they are made for. */
export interface SpotRule {
  spot: SpotPlace;
  name: string;
  every?: number;
}

/** A kind of net as its module says it (`manifest.net`). */
export interface NetSpec {
  /** What it runs on: `border` if it says none. */
  support?: NetSupport;
  /** Where it lies: `ground` if it says none. */
  level?: NetLevel;
  /** Who takes a border first: 0 before 9; at par, the order of the ids. */
  rank: number;
  /** One of the kernel's three, or a program of the module on the sheet of the district (`routes/<name>.xml`; `letter`: what it leaves on the borders it takes). */
  route?: (typeof NET_ROUTES)[number] | (typeof FIELD_ROUTES)[number] | { program: string; letter?: string };
  /** A net along the rivers (`route: 'bank'`): in the places of a settlement only (`settled`, if it says none) or wherever a river runs (`all`). */
  along?: NetAlong;
  /** Its section: one of `SECTIONS` by name, or its strips from one lot to the other. */
  section: string | Strip[];
  /** Where it only finds room for less (C11), and beside the node of a ward along a line (the platforms). */
  narrow?: string | Strip[];
  station?: string | Strip[];
  /** The terrain each of its strips writes (codes of the universe's palette), where a strip says none of its own. */
  tiles?: Partial<Record<StripKind, string>>;
  /** The steepest it goes, in levels a tile (a level is a quarter of a tile): a road a half, a railway an eighth. */
  slope: number;
  /** The radius of its curves, in tiles: 0 turns in the node; a rail, and whatever runs on lines, never under `NET_LIMITS.rail`. */
  radius?: number;
  /** The works it builds: the levels of earth it moves, the longest bridge, viaduct and tunnel (tiles; 0: it never builds one). */
  works?: { earth?: number; bridge?: number; viaduct?: number; tunnel?: number };
  /** The levels off the ground of a net that is not on it (`NET_OFFSETS`). */
  offset?: number;
  /** `line`: a line every so many rows and columns of wards. */
  every?: number;
  /** `grid`, a program: the densest it lays, whatever the district says. */
  density?: 'every' | 'sparse';
  /** The section of a border it shares with a net before it (by the id of that net's module): the tram in the street. */
  shared?: Record<string, string | Strip[]>;
  /**
   * The spots of its furniture, the supports of a net over the ground; the service of a line of rails, on the ground (T738, ADR-0411; `trains.ts`) or
   * in the galleries under it (T851, ADR-0464), where it says its platforms:
   * the module of its first car and of the others, how many, one every so many seconds, the seconds it stands at a stop; `ride` (T770, ADR-0420),
   * what runs on it as the people of the world call it and how it looks, in their language: what the Forge is asked where the library has none.
   */
  spots?: SpotRule[];
  supports?: { every: number; strip?: StripKind };
  service?: { vehicle?: string; coach?: string; ride?: string; cars?: number; every: number; stop?: number };
}

/** A kind of net as the kernel reads it: every field said, within the ceilings. */
export interface NetType {
  /** The id of its module. */
  id: string;
  name: string;
  support: NetSupport;
  level: NetLevel;
  rank: number;
  route: NetRoute;
  /** Of a net along the rivers: where it runs. */
  along: NetAlong;
  /** The program of its route (`route: 'program'`) and the letter it leaves. */
  program?: { path: string; letter: string; xml: string };
  section: readonly Strip[];
  /** Tiles a side of its section. */
  half: number;
  narrow?: readonly Strip[];
  station?: readonly Strip[];
  slope: number;
  radius: number;
  works: { earth: number; bridge: number; viaduct: number; tunnel: number };
  offset: number;
  every: number;
  density: 'every' | 'sparse';
  shared: ReadonlyMap<string, readonly Strip[]>;
  spots: readonly SpotRule[];
  supports?: { every: number; strip?: StripKind };
  service?: { vehicle?: string; coach?: string; ride?: string; cars?: number; every: number; stop?: number };
  /** A kind of the field the graph traces (T744, `OFF_GRID_ROUTES`): its spans leave the borders out of town. */
  offGrid?: true;
}

/** Whether the graph of the borders traces a kind: one of the borders, or one of the field that leaves them only out of town (T744). */
export const onBorders = (t: Pick<NetType, 'support' | 'offGrid'>): boolean => t.support === 'border' || t.offGrid === true;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const ID_RE = /^net\.[a-z0-9][a-z0-9-]{0,39}$/;
const PROGRAM_RE = /^routes\/[a-z0-9][a-z0-9-]{0,39}\.xml$/;
const SPOT_RE = /^[a-z][a-z0-9-]{0,19}(\.[a-z][a-z0-9-]{0,19}){0,2}$/;

/** The tiles a section is wide. */
export const sectionWidth = (s: readonly Strip[]): number => s.reduce((n, x) => n + x.width, 0);

/**
 * Whether a kind of net is of water (a canal: a strip of its section is water). T707 (docs/design/idrografia.md § 6.3): it is level, and
 * it takes the surface of the water it meets first along its route (a river, a lake, the sea: its intake), where every other net crosses
 * that water on a bridge; a span of it that meets no water is not there (`dry`). The rest of the canal (its basin where the land rises,
 * the locks between two surfaces, the high bridges over it) is the chain's C19.
 */
export const isWaterNet = (t: Pick<NetType, 'section'>): boolean => t.section.some((s) => STRIP_TRAITS[s.strip].water);

/** Whether a kind of net lays rails (T737): a strip of its own section is a track. What runs on them wants its junctions joined (`WorldNets.node`). */
export const hasRails = (t: Pick<NetType, 'section'>): boolean => t.section.some((s) => STRIP_TRAITS[s.strip].rail);

/** Whether a section is a railway's own (T739): its track and its verges, no street and no platform. */
const ballast = (s: readonly Strip[]): boolean => s.some((x) => x.strip === 'track') && s.every((x) => x.strip === 'track' || x.strip === 'verge') && symmetric(s) && s[s.length >> 1].strip === 'track';

/** Whether a section reads the same from either lot (what turns on a radius must: the inside of a curve is one lot, then the other). */
export const symmetric = (s: readonly Strip[]): boolean => s.every((x, i) => x.strip === s[s.length - 1 - i].strip && x.width === s[s.length - 1 - i].width);

/** The strip of every tile across a section, from the first lot to the other. */
export function stripsAcross(s: readonly Strip[]): StripKind[] {
  const out: StripKind[] = [];
  for (const x of s) for (let k = 0; k < x.width; k++) out.push(x.strip);
  return out;
}

/** A section read: one of `SECTIONS` by name, or its strips as written (unchecked: `sectionErrors` says what is wrong). */
export function sectionOf(raw: unknown): readonly Strip[] | undefined {
  if (typeof raw === 'string') return Object.prototype.hasOwnProperty.call(SECTIONS, raw) ? SECTIONS[raw] : undefined;
  return Array.isArray(raw) ? (raw as Strip[]) : undefined;
}

/** Why a section is written badly. */
export function sectionErrors(raw: unknown, at: string, palette?: ReadonlySet<string>): string[] {
  if (typeof raw === 'string') return Object.prototype.hasOwnProperty.call(SECTIONS, raw) ? [] : [`${at}: una sezione per nome (${Object.keys(SECTIONS).join(', ')}) o le sue fasce`];
  if (!Array.isArray(raw) || !raw.length || raw.length > NET_LIMITS.strips) return [`${at}: una sezione per nome o da 1 a ${NET_LIMITS.strips} fasce { strip, width }`];
  const out: string[] = [];
  raw.forEach((s, k) => {
    if (!isObj(s) || !(STRIPS as readonly unknown[]).includes(s.strip)) out.push(`${at}[${k}]: strip uno tra ${STRIPS.join(', ')}`);
    else if (!isInt(s.width) || s.width < 1 || s.width > 2 * NET_LIMITS.half) out.push(`${at}[${k}]: width, le caselle della fascia, un intero da 1 a ${2 * NET_LIMITS.half}`);
    else if (s.tile !== undefined && (typeof s.tile !== 'string' || [...s.tile].length !== 1 || (palette && !palette.has(s.tile)))) out.push(`${at}[${k}]: tile, il codice di un terreno della tavolozza`);
  });
  if (out.length) return out;
  const w = sectionWidth(raw as Strip[]);
  if (w % 2 || w < 2 || w > 2 * NET_LIMITS.half) out.push(`${at}: larga ${w} caselle: un numero pari da 2 a ${2 * NET_LIMITS.half}, metà per ognuno dei due luoghi del confine`);
  return out;
}

/** What the world has that a kind of net names, when the caller knows it: the codes of its palette, the ids of its other nets. */
export interface NetContext {
  palette?: ReadonlySet<string>;
  nets?: ReadonlySet<string>;
}

/**
 * Why the kind of net of a module is written badly (the validator's, rule 2): every reason, in the words the Council reads. What its
 * route does on the ground is the proof's (`proveNet`, netproof.ts).
 */
export function netErrors(raw: unknown, ctx: NetContext = {}): string[] {
  if (!isObj(raw)) return ['net: un oggetto con rank, section, slope e il tracciato (route)'];
  const out: string[] = [];
  const support = raw.support ?? 'border', level = raw.level ?? 'ground';
  if (!(NET_SUPPORTS as readonly unknown[]).includes(support)) out.push(`net.support: uno tra ${NET_SUPPORTS.join(', ')}`);
  if (!(NET_LEVELS as readonly unknown[]).includes(level)) out.push(`net.level: uno tra ${NET_LEVELS.join(', ')}`);
  if (!isInt(raw.rank) || raw.rank < 0 || raw.rank > NET_LIMITS.rank) out.push(`net.rank: un intero da 0 (prende i confini per prima) a ${NET_LIMITS.rank}`);
  const route = raw.route;
  const program = isObj(route);
  if (program) {
    if (typeof route.program !== 'string' || !PROGRAM_RE.test(route.program)) out.push('net.route.program: il file del programma nella cartella del modulo, routes/<nome>.xml');
    if (route.letter !== undefined && (typeof route.letter !== 'string' || !/^[A-Za-z]$/.test(route.letter) || ROUTE_SHEET.includes(route.letter))) out.push(`net.route.letter: una lettera sola, che non sia fra quelle che prepara il kernel (${ROUTE_SHEET})`);
  } else if (support === 'field') {
    if (route !== undefined && !(FIELD_ROUTES as readonly unknown[]).includes(route) && !(OFF_GRID_ROUTES as readonly unknown[]).includes(route)) out.push(`net.route: una rete del campo ne dice uno tra ${FIELD_ROUTES.join(', ')} (lungo i fiumi), ${OFF_GRID_ROUTES.join(', ')} (fuori griglia fuori città), o nessuno`);
  } else if (!(NET_ROUTES as readonly unknown[]).includes(route)) out.push(`net.route: uno tra ${NET_ROUTES.join(', ')}, o { program } (un programma sul foglio del distretto)`);
  if (raw.along !== undefined && (route !== 'bank' || !(NET_ALONG as readonly unknown[]).includes(raw.along))) out.push(`net.along: solo per una rete lungo i fiumi (route: bank), uno tra ${NET_ALONG.join(', ')}`);
  if (program && support === 'field') out.push('net.route: una rete del campo non ha un programma sul foglio del distretto');
  out.push(...sectionErrors(raw.section, 'net.section', ctx.palette));
  for (const k of ['narrow', 'station'] as const) if (raw[k] !== undefined) out.push(...sectionErrors(raw[k], `net.${k}`, ctx.palette));
  if (raw.tiles !== undefined) {
    if (!isObj(raw.tiles)) out.push('net.tiles: un oggetto fascia → codice del terreno');
    else
      for (const [k, v] of Object.entries(raw.tiles)) {
        if (!(STRIPS as readonly string[]).includes(k)) out.push(`net.tiles.${k}: non è una fascia (${STRIPS.join(', ')})`);
        else if (typeof v !== 'string' || [...v].length !== 1 || (ctx.palette && !ctx.palette.has(v))) out.push(`net.tiles.${k}: il codice di un terreno della tavolozza`);
      }
  }
  if (typeof raw.slope !== 'number' || !Number.isFinite(raw.slope) || raw.slope < 0 || raw.slope > NET_LIMITS.slope) out.push(`net.slope: la pendenza massima in livelli a casella, da 0 a ${NET_LIMITS.slope} (una strada 0.5, una ferrovia 0.125)`);
  const section = sectionOf(raw.section);
  const rails = !!section && Array.isArray(section) && section.some((s) => isObj(s) && s.strip === 'track');
  if (route === 'bank' && Array.isArray(section) && section.some((s) => isObj(s) && (s.strip === 'channel' || s.strip === 'conduit' || s.strip === 'track'))) out.push('net.section: una rete lungo i fiumi è una via a terra accanto all’acqua: niente acqua, condotte né binari');
  if (route === 'bank' && level !== 'ground') out.push('net.level: una rete lungo i fiumi sta a terra');
  // Off the grid (T744): a road or a railway of the ground, its section the same from either side (a way of the field turns both ways).
  const off = support === 'field' && (OFF_GRID_ROUTES as readonly unknown[]).includes(route);
  if (off && level !== 'ground') out.push('net.level: una rete fuori griglia sta a terra');
  if (off && Array.isArray(section) && section.some((s) => isObj(s) && (s.strip === 'channel' || s.strip === 'conduit'))) out.push('net.section: una rete fuori griglia è una via o un binario a terra: niente acqua né condotte');
  if (off && section && !sectionErrors(raw.section, '').length && !symmetric(section)) out.push('net.section: una rete fuori griglia ha la sezione uguale dai due lati (una via del campo gira da una parte e dall’altra)');
  const fast = rails || route === 'line';
  if (raw.radius !== undefined && (!isInt(raw.radius) || raw.radius < 0 || raw.radius > NET_LIMITS.radius)) out.push(`net.radius: il raggio delle curve in caselle, un intero da 0 a ${NET_LIMITS.radius}`);
  else if (fast && raw.radius !== undefined && (raw.radius as number) < NET_LIMITS.rail) out.push(`net.radius: un binario e ciò che corre su linee non girano a gomito: almeno ${NET_LIMITS.rail} caselle`);
  const radius = isInt(raw.radius) ? raw.radius : fast ? NET_LIMITS.rail : 0;
  if (radius > 0) {
    const turning: Array<[string, unknown]> = [['section', raw.section], ['station', raw.station], ...(isObj(raw.shared) ? Object.entries(raw.shared).map(([k, v]): [string, unknown] => [`shared.${k}`, v]) : [])];
    for (const [k, v] of turning) {
      const s = v === undefined ? undefined : sectionOf(v);
      if (s && !sectionErrors(v, '').length && !symmetric(s)) out.push(`net.${k}: una sezione che gira con un raggio è uguale dai due lati (l'interno della curva è prima un luogo, poi l'altro)`);
    }
  }
  if (raw.works !== undefined) {
    if (!isObj(raw.works)) out.push('net.works: un oggetto { earth, bridge, viaduct, tunnel }');
    else
      for (const k of ['earth', 'bridge', 'viaduct', 'tunnel'] as const) {
        const v = raw.works[k];
        if (v !== undefined && (!isInt(v) || v < 0 || v > NET_LIMITS[k])) out.push(`net.works.${k}: un intero da 0 a ${NET_LIMITS[k]} (${k === 'earth' ? 'i livelli di terra che muove' : 'la più lunga che costruisce, in caselle; 0 mai'})`);
      }
  }
  if (raw.offset !== undefined && (NET_LEVELS as readonly unknown[]).includes(level)) {
    const [lo, hi] = NET_OFFSETS[level as NetLevel];
    if (!isInt(raw.offset) || raw.offset < lo || raw.offset > hi) out.push(level === 'ground' ? 'net.offset: una rete a terra non ne ha' : `net.offset: i livelli dal suolo di una rete ${level}, un intero da ${lo} a ${hi}`);
  }
  if (raw.every !== undefined && (!isInt(raw.every) || raw.every < 1 || raw.every > NET_LIMITS.every)) out.push(`net.every: una linea ogni quante file di contrade, un intero da 1 a ${NET_LIMITS.every}`);
  if (raw.density !== undefined && raw.density !== 'every' && raw.density !== 'sparse') out.push('net.density: every (ogni confine) o sparse (uno su due)');
  if (raw.shared !== undefined) {
    if (!isObj(raw.shared) || Object.keys(raw.shared).length > NET_LIMITS.shared) out.push(`net.shared: un oggetto rete → sezione, al più ${NET_LIMITS.shared}`);
    else
      for (const [k, v] of Object.entries(raw.shared)) {
        if (!ID_RE.test(k) || (ctx.nets && !ctx.nets.has(k))) out.push(`net.shared.${k}: l'id del modulo di un'altra rete del mondo (net.<nome>)`);
        out.push(...sectionErrors(v, `net.shared.${k}`, ctx.palette));
      }
  }
  if (raw.spots !== undefined) {
    if (!Array.isArray(raw.spots) || raw.spots.length > NET_LIMITS.spots) out.push(`net.spots: una lista di al più ${NET_LIMITS.spots} regole { spot, name, every }`);
    else
      raw.spots.forEach((s, k) => {
        if (!isObj(s) || !(SPOT_PLACES as readonly unknown[]).includes(s.spot)) out.push(`net.spots[${k}]: spot uno tra ${SPOT_PLACES.join(', ')}`);
        else if (typeof s.name !== 'string' || !SPOT_RE.test(s.name)) out.push(`net.spots[${k}]: name, il nome del posto (road.hydrant)`);
        else if (s.every !== undefined && (!isInt(s.every) || s.every < 2 || s.every > 36)) out.push(`net.spots[${k}]: every, ogni quante caselle, un intero da 2 a 36`);
        else if ((BANK_SPOTS as readonly unknown[]).includes(s.spot) !== (route === 'bank')) out.push(`net.spots[${k}]: ${BANK_SPOTS.join(', ')} sono i posti della riva, solo e soli per una rete lungo i fiumi (route: bank)`);
        else if (s.spot === 'manhole' && level !== 'under' && level !== 'deep') out.push(`net.spots[${k}]: manhole è il tombino di una rete sotto il suolo (level under o deep)`);
      });
  }
  if (raw.supports !== undefined && (!isObj(raw.supports) || !isInt(raw.supports.every) || raw.supports.every < 2 || raw.supports.every > 18 || (raw.supports.strip !== undefined && !(STRIPS as readonly unknown[]).includes(raw.supports.strip)))) out.push('net.supports: { every, strip }: un sostegno ogni quante caselle (da 2 a 18) e su quale fascia');
  if (raw.service !== undefined) {
    const s = raw.service;
    const module = (v: unknown): boolean => v === undefined || (typeof v === 'string' && !!v && v.length <= NET_LIMITS.text);
    if (!isObj(s) || !isInt(s.every) || s.every < 30 || s.every > 86_400 || (s.stop !== undefined && (!isInt(s.stop) || s.stop < 0 || s.stop > 600)) || (s.cars !== undefined && (!isInt(s.cars) || s.cars < 1 || s.cars > NET_LIMITS.cars)) || !module(s.vehicle) || !module(s.coach) || (s.ride !== undefined && (typeof s.ride !== 'string' || !s.ride.trim() || s.ride.length > NET_LIMITS.ride)))
      out.push(`net.service: { vehicle, coach, ride, cars, every, stop }: il modulo della prima carrozza e quello delle altre, che cosa vi corre in parole (al più ${NET_LIMITS.ride} caratteri), quante (da 1 a ${NET_LIMITS.cars}), una corsa ogni quanti secondi (da 30 a 86400), quanti ne ferma (da 0 a 600)`);
    // What runs at its hours runs on rails from node to node (T738), on the ground or in a gallery (T851) one gets on it in, on the platforms of its
    // stations: elsewhere a service would say a thing that is not there.
    const under = (level === 'under' || level === 'deep') && (isInt(raw.offset) ? raw.offset : NET_OFFSETS[level][2]) <= -BURIED_COVER;
    if (!rails || (level !== 'ground' && !under) || program || (route !== 'line' && route !== 'wards')) out.push(`net.service: un servizio corre su binari fra le contrade, a terra o in galleria: una sezione con un binario, route line o wards, level ground, oppure under o deep con offset al più -${BURIED_COVER}`);
    else if (under && !(raw.station !== undefined ? sectionOf(raw.station) : undefined)?.some((x) => x.strip === 'platform')) out.push('net.service: una linea servita sotto il suolo dice le banchine delle sue stazioni (station: station)');
  }
  return out;
}

/**
 * A kind of net read from the `net` of its module (the header): undefined where it is written badly. `xml`, the program of its route, for
 * one that has it (its text is checked here: a program that does not compile leaves the kind out).
 */
export function readNet(id: string, name: string, raw: unknown, xml?: string): NetType | undefined {
  if (!ID_RE.test(id) || netErrors(raw).length) return undefined;
  const r = raw as unknown as NetSpec;
  const level = r.level ?? 'ground';
  const section = sectionOf(r.section)!;
  const route: NetRoute = isObj(r.route) ? 'program' : (r.route ?? 'wards');
  // A net of water (a canal) is level: one surface along a stretch (ADR-0358), whatever slope it says (T707).
  const water = section.some((s) => STRIP_TRAITS[s.strip].water);
  const fast = section.some((s) => s.strip === 'track') || route === 'line';
  const withTiles = (s: readonly Strip[]): Strip[] => s.map((x) => ({ strip: x.strip, width: x.width, ...((x.tile ?? r.tiles?.[x.strip]) !== undefined ? { tile: x.tile ?? r.tiles![x.strip]! } : {}) }));
  let program: NetType['program'];
  if (isObj(r.route)) {
    const letter = r.route.letter ?? ROUTE_LETTER;
    if (typeof xml !== 'string' || sheetProgramErrors(xml, [letter], ROUTE_SHEET).length) return undefined;
    program = { path: r.route.program, letter, xml };
  }
  const shared = new Map<string, readonly Strip[]>();
  for (const [k, v] of Object.entries(r.shared ?? {})) shared.set(k, withTiles(sectionOf(v)!));
  return {
    id,
    name: typeof name === 'string' && name.trim() ? name.trim().slice(0, NET_LIMITS.text) : id,
    support: r.support ?? 'border',
    level,
    rank: r.rank,
    route,
    along: r.along ?? 'settled',
    ...(program ? { program } : {}),
    section: withTiles(section),
    half: sectionWidth(section) / 2,
    ...(r.narrow !== undefined ? { narrow: withTiles(sectionOf(r.narrow)!) } : {}),
    // A line on rails of its own that says no platforms has them (T739): where it stops one waits on a platform, never in the ballast. One in a
    // street (a tram's) has its sidewalks.
    ...(r.station !== undefined ? { station: withTiles(sectionOf(r.station)!) } : level === 'ground' && (route === 'line' || route === 'wards') && ballast(section) ? { station: withTiles(SECTIONS.station) } : {}),
    slope: water ? 0 : r.slope,
    radius: r.radius ?? (fast ? NET_LIMITS.rail : 0),
    works: { earth: r.works?.earth ?? NET_LIMITS.earth, bridge: r.works?.bridge ?? 18, viaduct: r.works?.viaduct ?? 0, tunnel: r.works?.tunnel ?? 0 },
    offset: r.offset ?? NET_OFFSETS[level][2],
    every: r.every ?? 2,
    density: r.density ?? 'every',
    shared,
    spots: r.spots ?? [],
    ...(r.supports ? { supports: r.supports } : {}),
    ...(r.service ? { service: r.service } : {}),
    ...(r.support === 'field' && (r.route === 'wards' || r.route === 'line') ? { offGrid: true as const } : {}),
  };
}

/** Who takes a border first: the lower rank, at par the order of the ids. */
export const netOrder = (a: Pick<NetType, 'rank' | 'id'>, b: Pick<NetType, 'rank' | 'id'>): number => a.rank - b.rank || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/**
 * The kinds of net of a universe from its files (the data modules `net.<name>` with a `net`, read without trusting them), in the order
 * they take the borders: one written badly, or whose program is missing or does not compile, is left out; at most `NET_LIMITS.types`.
 */
export function netTypes(files: Readonly<Record<string, string>>): NetType[] {
  const out: NetType[] = [];
  for (const path of Object.keys(files).sort()) {
    const m = /^modules\/(net\.[^/]+)\/manifest\.json$/.exec(path);
    if (!m) continue;
    let raw: unknown;
    try {
      raw = JSON.parse(files[path]);
    } catch {
      continue;
    }
    if (!isObj(raw) || raw.id !== m[1] || raw.kind !== 'data' || raw.net === undefined) continue;
    const route = isObj(raw.net) ? raw.net.route : undefined;
    const xml = isObj(route) && typeof route.program === 'string' ? files[`modules/${m[1]}/${route.program}`] : undefined;
    const type = readNet(m[1], typeof raw.name === 'string' ? raw.name : m[1], raw.net, xml);
    if (type) out.push(type);
  }
  return out.sort(netOrder).slice(0, NET_LIMITS.types);
}

// --- The borders, the corners, the source ----------------------------------------------------------------------------------------

/**
 * A border between two places, from a corner to the next. `axis` 0: it runs along x, between the place above it and the place (x, y)
 * below it, from the corner (x, y) to (x + 1, y). `axis` 1: along y, between the place at its left and the place (x, y) at its right, from
 * (x, y) to (x, y + 1). A corner (x, y) is the north-west corner of the place (x, y). As the gates name their sides (`gates`, layout.ts).
 */
export interface Border {
  x: number;
  y: number;
  axis: 0 | 1;
}
export type Corner = readonly [number, number];
export const borderKey = (b: Border): string => `${b.axis}:${b.x},${b.y}`;
export const cornerKey = (x: number, y: number): string => `${x},${y}`;

/** The sides of a place, in the order of the gates and of the water fronts (hydro.ts): west, east, north, south. */
export type NetSide = 0 | 1 | 2 | 3;
/** The border of a side of a place. */
export const sideBorder = (cx: number, cy: number, side: NetSide): Border => (side === 0 ? { x: cx, y: cy, axis: 1 } : side === 1 ? { x: cx + 1, y: cy, axis: 1 } : side === 2 ? { x: cx, y: cy, axis: 0 } : { x: cx, y: cy + 1, axis: 0 });
/** The two places a border parts: the one before it (north, west) and the one that names it. */
export const borderPlaces = (b: Border): [Corner, Corner] => (b.axis === 0 ? [[b.x, b.y - 1], [b.x, b.y]] : [[b.x - 1, b.y], [b.x, b.y]]);
/** The two corners of a border, the first and the last. */
export const borderCorners = (b: Border): [Corner, Corner] => [[b.x, b.y], b.axis === 0 ? [b.x + 1, b.y] : [b.x, b.y + 1]];
/** The border between two corners a border apart. */
function borderBetween(a: Corner, b: Corner): Border {
  return a[1] === b[1] ? { x: Math.min(a[0], b[0]), y: a[1], axis: 0 } : { x: a[0], y: Math.min(a[1], b[1]), axis: 1 };
}

/** What a tile is to a net: land, water (a bridge crosses it), or where nothing is built (the void, the lava). */
export const TILE_LAND = 0, TILE_WATER = 1, TILE_NONE = 2;

/**
 * What the nets read the world through (the kernel's: `Kernel.netSource`; a proof's: `proofSource`): pure functions of the world, never
 * of what is loaded. A tile is the world's (x east, y south).
 */
export interface NetSource {
  /** Tiles a side of a place. */
  place: number;
  seaLevel: number;
  /** The level of a tile's ground; of its water's surface where it is water. */
  level(x: number, y: number): number;
  /** `TILE_LAND`, `TILE_WATER`, `TILE_NONE`. */
  kind(x: number, y: number): number;
  /** How dense the grid of the district a place is in is, if it is in one (an inhabited ward: the layer of the district says it). */
  district?(cx: number, cy: number): NetDensity | undefined;
  /** A border the world already holds (the seen land, the lot of a block): no seat is laid on it. */
  held?(b: Border): boolean;
  /**
   * The room a border of the land already seen leaves a seat (T733, C11; the ladder of docs/design/catena-delle-scale.md § 7.2): the free
   * tiles across it on its tighter side, the fewest over its tiles, up to `NET_LIMITS.half`. A seat lies there only if its half fits (whole,
   * or narrowed), on the ground as it is (`laid`). Undefined where neither of its places was seen: the seat is written before the place.
   */
  room?(b: Border): number | undefined;
  /**
   * The free square each of the four places around a corner leaves at it (north-west, north-east, south-west, south-east), in tiles a side
   * (T733): the square of a node, the corner a curve cuts. Undefined where none of them was seen.
   */
  corner?(x: number, y: number): readonly [number, number, number, number] | undefined;
  /**
   * The level of the bed of a tile of water (T735): what a net under the ground measures its depth from where a water is deep, so its
   * galleries pass under the bed and never through the water. Absent, the surface of the water.
   */
  bed?(x: number, y: number): number;
  /**
   * Whether a way of the field may cross a place (T744): false for one the world already holds as it is (a place planned before the nets,
   * whose seats come with the ladder and its works sites). A place of a district is never crossed, whatever this says. Absent: every place is open.
   */
  open?(cx: number, cy: number): boolean;
}

/** Whether a kind of net lies under the ground (T735): under the street, or deep. Its galleries are dug where its strips are walked (`netunder.ts`). */
export const isBuried = (t: Pick<NetType, 'level'>): boolean => t.level === 'under' || t.level === 'deep';

/** Whether what a kind of net lays under the ground is a gallery a body walks (T735): deep enough for one (`BURIED_COVER`). */
export const inGallery = (t: Pick<NetType, 'level' | 'offset'>): boolean => isBuried(t) && t.offset <= -BURIED_COVER;

/** Whether the route of a kind is searched between the nodes of two wards (`wards`, `line`): where it lies is known only by tracing its spans around. */
const isSearched = (t: Pick<NetType, 'route'>): boolean => t.route === 'wards' || t.route === 'line';

/**
 * The earth a gallery under the ground keeps over its vault, in levels, with the vault (T735): a kind as deep as this at least (`offset`)
 * is dug as a gallery a body walks; its profile never comes nearer the ground than this.
 */
export const BURIED_COVER = BORE_CLEAR + 1;

/** Levels the platform of a station stands over its track, under the ground (T735) and on it (T739): the floor of a car; a body steps up and down, and a vault is as much higher. */
export const PLATFORM_RISE = 1;

/** The places a span of the land already seen may go round by, beyond the rectangle of its two nodes each way (T733; the study's § 7.1: a turn within three places). */
export const DETOUR_PLACES = 3;

/**
 * The narrow section of a kind of net (T733, the second way of the ladder): the one it says (`NetSpec.narrow`); else, for a way of roadway,
 * sidewalks, verges and parking alone, its strips halved without the verges and the parking (a street 2 · 4 · 2 the lane 1 · 2 · 1, a highroad
 * 1 · 4 · 1 the cartway 2), an even number of tiles; none for what cannot be narrower (rails, water, a conduit, a section of two tiles).
 */
export function narrowOf(t: Pick<NetType, 'section' | 'narrow'>): readonly Strip[] | undefined {
  const full = sectionWidth(t.section);
  if (t.narrow) return sectionWidth(t.narrow) < full ? t.narrow : undefined;
  if (full <= 2 || t.section.some((s) => !['roadway', 'sidewalk', 'verge', 'parking'].includes(s.strip))) return undefined;
  const out: Strip[] = t.section.filter((s) => s.strip === 'roadway' || s.strip === 'sidewalk').map((s) => ({ ...s, width: Math.max(1, s.width >> 1) }));
  if (!out.length) return undefined;
  // An even width: the widest strip gives a tile (or takes one, where it is the only one).
  if (sectionWidth(out) % 2) {
    const widest = out.reduce((b, s) => (s.width > b.width ? s : b), out[0]);
    widest.width += widest.width > 1 ? -1 : 1;
  }
  return sectionWidth(out) < full && symmetric(out) ? out : undefined;
}

/** Where a course of the field crosses a border (the water fronts of the hydrography, `hydro.ts`): tiles along it from its first, its level. */
export interface BorderCrossing {
  at: number;
  width: number;
  level: number;
  /** Water: a seat on the border crosses it on a bridge. */
  water: boolean;
}

/** The ground along a border: for each of its tiles the level (the mean of its two sides; the surface of the water), and what it is. */
interface BorderGround {
  level: Int16Array;
  kind: Uint8Array;
}

// --- What the graph answers ------------------------------------------------------------------------------------------------------

/** Why a span, or a border, a net wanted is not there. */
export const NET_WHY = {
  node: "una contrada senza un nodo all'asciutto",
  slope: 'i due nodi troppo distanti in quota per la pendenza',
  bridge: 'un ponte più lungo di quanto la rete costruisce',
  viaduct: 'un viadotto più lungo di quanto la rete costruisce',
  tunnel: 'una galleria più lunga di quanto la rete costruisce',
  void: 'dove non si costruisce niente',
  taken: "il confine è di un'altra rete",
  held: 'il confine è già del mondo',
  water: "l'acqua più alta della sede accanto a un nodo",
  dry: "un canale che non incontra un'acqua da cui prendere il pelo",
  basin: 'un canale che il terreno alza oltre lo scavo prima di un confine intero',
  wet: "una curva o un nodo nell'acqua",
  junction: 'un incrocio con una tratta vicina che non regge',
  isolated: 'un pezzo di pochi confini che non tocca nient’altro',
  program: 'il programma del tracciato non regge',
} as const;
export type NetWhy = keyof typeof NET_WHY;

/** The seat of a net on a border. */
export interface BorderSeat {
  /** The net whose seat it is, and the one that shares it (their section is the one the second wrote for the two) with the line of its own. */
  net: string;
  also?: string;
  alsoLine?: string;
  level: NetLevel;
  /** The line it is of. */
  line: string;
  border: Border;
  section: readonly Strip[];
  half: number;
  /** Tile by tile from the border's first corner: the level of the seat, and what it asks of the ground (an index of `WORKS`). */
  levels: Int16Array;
  works: Uint8Array;
  /** Whether its first and its last corner are pins: the node there is level. */
  pinned: readonly [boolean, boolean];
  /** Beside the node of a ward along a line: the section is the station's. */
  station?: true;
  /** On the land already seen, where the whole section found no room (T733): the section is the narrow one of its kind (`narrowOf`). */
  narrowed?: true;
}

/** A span: from the node of a ward to the next, along the borders; whole or absent. */
export interface NetSpan {
  id: string;
  net: string;
  /** The ward it leaves (its cell of the lattice) and which way: 0 to the ward east of it, 1 to the one south. */
  i: number;
  j: number;
  d: 0 | 1;
  line: string;
  from?: Corner;
  to?: Corner;
  made: boolean;
  why?: NetWhy;
  /** Its route corner by corner (made, or the one it would have taken), and the corners where it turns. */
  corners?: Corner[];
  turns?: number[];
  cost?: number;
  /** On the land already seen (T733, the ladder): laid with the narrow section of its kind all along, and by a way round beyond the rectangle of its two nodes. */
  narrowed?: true;
  detour?: true;
  /**
   * Off the grid (T744): between the corner `gap` of its route and the next it runs on its way of the field: how long that is (tiles), the
   * places it comes near, and points of it one after the other with the heading of who goes along it (the middle of every piece).
   */
  field?: { gap: number; len: number; places: Corner[]; points: Array<{ x: number; y: number; heading: number }>; levels: number[] };
}

/** A curve of a net with a radius: the arc that joins two borders of a node, cutting the corner of the place inside the turn. */
export interface NetCurve {
  net: string;
  radius: number;
  /** The place whose corner it cuts. */
  cx: number;
  cy: number;
  /** The centre of the arc, in tiles of the world (a corner of tiles). */
  ox: number;
  oy: number;
  /** The two sides of the node it joins: one of west (0) and east (1), one of north (2) and south (3). */
  arms: readonly [NetSide, NetSide];
  /** The section of the net that turns, its own: what the arc is drawn with where the net leaves a seat it shares (the rails off a street). */
  section?: readonly Strip[];
}

/** What reaches a node from one of its four sides. */
export interface NodeArm {
  /** The side of the node the border lies on: 0 west, 1 east, 2 north, 3 south. */
  side: NetSide;
  seat: BorderSeat;
}

/** A node: a corner of four places something reaches. */
export interface NetNode {
  x: number;
  y: number;
  /** The node of a ward. */
  master?: true;
  arms: NodeArm[];
  /** The level of the node on the ground, where a seat of the ground reaches it: the level of the seat of the highest rank there. */
  level?: number;
  /** Tiles a side of its square on the ground: the widest seat that reaches it. */
  half: number;
  /** Whether the node is level (a pin): a crossing, a turn, an end. */
  pinned: boolean;
  curves: NetCurve[];
  /** The lines that end here: a span of theirs arrives and the next is not there. */
  ends: string[];
}

/**
 * What a place reads the nets through (`placeSeat`, netseat.ts): the seats of a border and the node of a corner. The graph answers it
 * from the world (`WorldNets`); a plan that was written answers it from its own signature (`SignedNets`, netsign.ts), whatever the
 * graph says now: what is written wins over what is computed.
 */
export interface NetsView {
  /** Tiles a side of a place. */
  readonly S: number;
  seatsOn(b: Border): BorderSeat[];
  node(x: number, y: number): NetNode | undefined;
  /** Whether the platforms beside its rails lie flat at their level (T739): a plan signed before `PLATFORM_MARK`, the land already seen. */
  readonly flat?: boolean;
  /** The pieces of the ways of the field near a place (T744, `fieldway.ts`): those that come within `WAY_REACH` tiles of its square. */
  waysNear?(cx: number, cy: number): WayPiece[];
}

// --- The graph -------------------------------------------------------------------------------------------------------------------

/** How much a turn costs a route, in tiles of flat ground: twice as much where it has a radius. */
const TURN_COST = 2;
/** What a line pays to reach the node of a ward across its own way (a station on a curve), in tiles of flat ground. */
const NODE_TURN_COST = 6;
/** The tiles around a ward's node that stand dry, each way. */
const NODE_DRY = 2;
/** The borders of a grid, or of a program, that joined make a piece worth laying where it touches neither the node of a ward nor a net before it. */
export const NET_PIECE = 6;

interface Pin {
  level: number;
  pad: number;
  /** Tiles from the pin that pass over a canal on a high bridge (T741): its seat, or its basin, under the deck. */
  high?: number;
}

/** A stretch of a line between two pins: its tiles from the first corner to the last. */
interface Stretch {
  levels?: Int16Array;
  works?: Uint8Array;
  cost: number;
  why?: NetWhy;
}

/** What a net laid on a border. */
interface Laid {
  levels: Int16Array;
  works: Uint8Array;
  pinned: [boolean, boolean];
  /** The net before it whose seat it shares. */
  adopted?: string;
  line: string;
  /** Laid with the narrow section of its kind (T733): the land already seen left no room for the whole one. */
  narrow?: true;
}

/** What a border a way of the field lies across reads as laid (T744): nothing of a seat, and never read: such a border is not shared. */
const NO_LAID: Laid = { levels: new Int16Array(0), works: new Uint8Array(0), pinned: [false, false], line: '' };

/** Tiles a way of the field goes straight for from the corner it leaves the borders at, at least: out of the square of the node there. */
const WAY_LEAD = 6;

/** What a tile of its way costs a span beyond what its profile asks of the ground (T744): of two ways, the shorter. */
const WAY_LENGTH_COST = 0.1;

/**
 * The end of a route a span off the grid leaves the borders by, or joins them at (T744): what `evaluate` is asked, and what it answers.
 * That end takes no pin of its own: the corner `from` is the pin nearest it (itself, where it has one after all: another meets it there), and
 * the borders between the two are not laid: their profile is one with the way's.
 */
interface OpenEnd {
  end: 'first' | 'last';
  from: number;
  pin?: Pin;
}

/** A route as it was evaluated. */
interface Evaluated {
  ok: true;
  corners: Corner[];
  /** The indices of the corners where it turns. */
  turns: number[];
  /** What it is at each corner: `x` an end or a turn, `h` and `v` a straight passage along x or along y. */
  shapes: string;
  laid: Map<string, Laid>;
  /** The corners where it is level, and those of them whose level others agree on (the ends, where it meets another): the rest are turns of its own. */
  pins: Set<string>;
  agreed: Set<string>;
  cost: number;
  /** How it was laid on the land already seen (T733): narrowed all along, by a way round. */
  narrow?: true;
  detour?: true;
  /**
   * Off the grid (T744): between the corner `gap` of its route and the next the span leaves the borders and runs on its way of the field.
   * Its corners are then those of the borders it leaves its first node by and of those it reaches its last by.
   */
  way?: LaidWay;
  gap?: number;
}
type Evaluation = Evaluated | { ok: false; why: NetWhy; corners: Corner[]; turns: number[] };

interface TypeState {
  type: NetType;
  index: number;
  salt: number;
  /** Tiles a pin is level each way along a seat: its half, its radius. */
  pad: number;
  /** Tiles a side of its widest section (its station's): as far as the square of a node of it reaches along the borders that cross it. */
  wide: number;
  /** What a gallery of it keeps under what lies over it (T735): its cover, and the rise of its platforms where it has them. */
  cover: number;
  /**
   * A kind under the ground whose route is searched between the nodes of two wards (T735): it measures its depth from the ground, from
   * the beds of the waters and from the kinds of a district (`grid`, a program) alone, never from a kind whose route is searched too.
   * Asking where such a kind lies reads the ground of its spans around, and a line would ask it at every border of every route it
   * tries: twice the ground read to compose a place. Where one of them digs across it (a deep cutting, a tunnel) its bore gives way on
   * the place (`placeUnder`).
   */
  alone: boolean;
  /** The kinds before it on its level. */
  before: TypeState[];
  chosen: Map<string, Evaluation | { ok: false; why: NetWhy; corners?: undefined }>;
  final: Map<string, Evaluation | { ok: false; why: NetWhy; corners?: Corner[]; turns?: number[] }>;
  seats: Map<string, Laid | null>;
  probes: Map<string, Laid | NetWhy>;
  sheets: Map<string, ReadonlySet<string> | NetWhy>;
  touches: Map<string, Touch | null>;
  /** Of a kind off the grid (T744): the lines of its ways found so far, by their two ends and their span. */
  lines: Map<string, WayCurve[] | null>;
}

/**
 * A way of the field as a span laid it (T744, `fieldway.ts`): the corner it leaves the borders at and the one it joins them at, its pieces
 * (cut on the sides of the places, each with its levels and its works), how long it is, and what it was traced from (to trace its profile
 * again where the pins of its two ends change).
 */
interface LaidWay {
  from: Corner;
  to: Corner;
  d: 0 | 1;
  curves: WayCurve[];
  pieces: WayPiece[];
  len: number;
  cost: number;
  launch: Corner[];
  landing: Corner[];
}

/** What a kind is at a corner, for a kind after it (`touch`): its level, whether it passes over or under, how many of its borders reach it. */
interface Touch {
  level: number;
  separated: boolean;
  arms: number;
}

/**
 * The nets of a world: the graph of its borders, asked border by border, node by node, span by span. Everything it answers is a function
 * of the seed, of the kinds and of the source; what it keeps between two questions is only what it already computed.
 */
export class WorldNets implements NetsView {
  readonly seed: number;
  readonly S: number;
  readonly types: readonly NetType[];
  private source: NetSource;
  private states: TypeState[] = [];
  private grounds = new Map<string, BorderGround>();
  private cornerGrounds = new Map<string, { level: number; wet: boolean; none: boolean; water: number }>();
  private masters = new Map<string, Corner | null>();
  private stretches = new Map<string, Stretch>();
  private surfaces = new Map<string, Int16Array>();
  private crossings?: (b: Border) => readonly BorderCrossing[];
  /**
   * The fourth way of the ladder (T734, C12; docs/design/catena-delle-scale.md § 7.2): a border the world holds (`NetSource.held`) is crossed
   * by a kind of the ground that builds viaducts or tunnels, under it (a tunnel: nothing on the ground) or over it (a viaduct, a high bridge:
   * only its pillars on the ground), never on it. Off, as the world of today lays it: who lays a net on the land already seen (C11) asks it.
   */
  private over: boolean;
  /**
   * How far beyond the rectangle of its two nodes a span of the land already seen may go round, in places (T733, the third way of the
   * ladder): `DETOUR_PLACES` where the world asks it (`detour`) and its source knows the room of its seen land, else none.
   */
  private reach: number;
  /** Spans and borders evaluated so far: what a measure asks. */
  readonly counted = { candidates: 0, stretches: 0, sheets: 0 };
  /**
   * Why the spans of the kinds off the grid evaluated so far left the borders, or did not (T744): no room between their two nodes, no corner with
   * open land ahead, a border of theirs that cannot be built, no line for their way, a profile the ground does not leave it; and those that did.
   */
  readonly ways = { room: 0, launch: 0, borders: 0, line: 0, profile: 0, made: 0 };

  /**
   * `types` the kinds of the world (`netTypes`), in any order; `crossings`, where the courses of the field cross a border (the water
   * fronts of the hydrography): a seat crosses a water there on a bridge, whatever the source says of those tiles; `over`, the fourth
   * way of the ladder over and under the held borders (T734).
   */
  constructor(o: { seed: number; types: readonly NetType[]; source: NetSource; crossings?: (b: Border) => readonly BorderCrossing[]; over?: boolean; detour?: boolean }) {
    this.seed = o.seed | 0;
    this.source = o.source;
    this.S = o.source.place;
    this.crossings = o.crossings;
    this.over = o.over === true;
    this.reach = o.detour === true && !!o.source.room ? DETOUR_PLACES : 0;
    this.types = [...o.types].sort(netOrder).slice(0, NET_LIMITS.types);
    this.types.forEach((type, index) => {
      if (!onBorders(type)) return;
      const before = this.states.filter((s) => s.type.level === type.level);
      this.states.push({ type, index, salt: hashStr(type.id), pad: Math.max(type.half, type.radius, 1), wide: Math.max(type.half, type.station ? sectionWidth(type.station) / 2 : 0, 1), cover: BURIED_COVER + ([...type.section, ...(type.station ?? [])].some((x) => x.strip === 'platform') ? PLATFORM_RISE : 0), alone: isBuried(type) && isSearched(type), before, chosen: new Map(), final: new Map(), seats: new Map(), probes: new Map(), sheets: new Map(), touches: new Map(), lines: new Map() });
    });
  }

  private state(net: string): TypeState | undefined {
    return this.states.find((s) => s.type.id === net);
  }

  // --- The land already seen (T733, C11: the ladder of docs/design/catena-delle-scale.md § 7.2) ---------------------------------------

  /** Whether a border is of the land already seen: its source knows the room it leaves. */
  private seen(b: Border): boolean {
    return this.source.room?.(b) !== undefined;
  }

  /** Whether a seat of `half` tiles a side finds its room on a border: always on the land nobody saw. */
  private fits(b: Border, half: number): boolean {
    const r = this.source.room?.(b);
    return r === undefined || r >= half;
  }

  /** Whether the four places around a corner leave the square of a node (`half` tiles a side each), and the place a curve cuts (`q`) its radius. */
  private cornerFits(x: number, y: number, half: number, q?: number, radius = 0): boolean {
    const c = this.source.corner?.(x, y);
    if (!c) return true;
    return Math.min(c[0], c[1], c[2], c[3]) >= half && (q === undefined || c[q] >= radius);
  }

  /** A border of the land already seen as a seat lies on it: on the ground as it is (`laid`), at no level of its own. */
  private laidAsIs(b: Border, line: string, narrow: boolean): Laid | 'void' {
    const g = this.ground(b);
    if (g.kind.includes(TILE_NONE)) return 'void';
    return { levels: g.level, works: new Uint8Array(this.S).fill(W_LAID), pinned: [true, true], line, ...(narrow ? { narrow: true as const } : {}) };
  }

  // --- The ground --------------------------------------------------------------------------------------------------------------

  /** The ground along a border (the header): the two tiles on its sides at each of its tiles. */
  private ground(b: Border): BorderGround {
    const key = borderKey(b);
    let g = this.grounds.get(key);
    if (g) return g;
    const S = this.S, src = this.source;
    const level = new Int16Array(S), kind = new Uint8Array(S);
    for (let t = 0; t < S; t++) {
      const [ax, ay, bx, by] = b.axis === 0 ? [b.x * S + t, b.y * S - 1, b.x * S + t, b.y * S] : [b.x * S - 1, b.y * S + t, b.x * S, b.y * S + t];
      const ka = src.kind(ax, ay), kb = src.kind(bx, by);
      const la = Math.max(src.seaLevel, src.level(ax, ay)), lb = Math.max(src.seaLevel, src.level(bx, by));
      const known = (k: number) => k === TILE_LAND || k === TILE_WATER;
      // A water on both sides is crossed (a bridge), and the level is its surface's; a water on one side only is a shore the seat runs
      // along: the land's level, a level over the water at least (a quay).
      if (!known(ka) || !known(kb)) kind[t] = TILE_NONE;
      else if (ka === TILE_WATER && kb === TILE_WATER) (kind[t] = TILE_WATER), (level[t] = Math.max(la, lb));
      else if (ka === TILE_WATER || kb === TILE_WATER) level[t] = Math.max(ka === TILE_WATER ? lb : la, (ka === TILE_WATER ? la : lb) + 1);
      else level[t] = Math.round((la + lb) / 2);
    }
    for (const c of this.crossings?.(b) ?? []) {
      if (!c.water || !Number.isFinite(c.level)) continue;
      for (let t = Math.max(0, c.at | 0); t < Math.min(S, (c.at | 0) + (c.width | 0)); t++) {
        if (kind[t] === TILE_NONE) continue;
        level[t] = kind[t] === TILE_WATER ? Math.max(level[t], Math.round(c.level)) : Math.round(c.level);
        kind[t] = TILE_WATER;
      }
    }
    if (this.grounds.size >= 16384) this.grounds.clear();
    this.grounds.set(key, (g = { level, kind }));
    return g;
  }

  /** The ground at a corner: the four tiles around it. `level` the mean of theirs, a level over the water where one is water. */
  private cornerGround(x: number, y: number): { level: number; wet: boolean; none: boolean; water: number } {
    const key = cornerKey(x, y);
    let g = this.cornerGrounds.get(key);
    if (g) return g;
    const S = this.S, src = this.source;
    let sum = 0, wet = false, none = false, water = -Infinity;
    for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]] as const) {
      const tx = x * S + dx, ty = y * S + dy;
      const k = src.kind(tx, ty), l = Math.max(src.seaLevel, src.level(tx, ty));
      if (k === TILE_WATER) (wet = true), (water = Math.max(water, l));
      else if (k !== TILE_LAND) none = true;
      sum += l;
    }
    let level = Math.round(sum / 4);
    if (wet) level = Math.max(level, water + 1);
    if (this.cornerGrounds.size >= 16384) this.cornerGrounds.clear();
    this.cornerGrounds.set(key, (g = { level, wet, none, water }));
    return g;
  }

  // --- The nodes of the wards ------------------------------------------------------------------------------------------------------

  /**
   * The node of a ward (its cell of the lattice): the corner of four places of its cell nearest its point that stands dry (the tiles
   * around it, `NODE_DRY` each way); none where the cell is all water. A function of the seed and of the ground alone.
   */
  masterNode(i: number, j: number): Corner | undefined {
    const key = cornerKey(i, j);
    const hit = this.masters.get(key);
    if (hit !== undefined) return hit ?? undefined;
    const w = wardPoint(this.seed, i, j);
    const S = this.S, src = this.source;
    const corners: Array<[number, number]> = [];
    for (let y = j * WARD_SPACING; y < (j + 1) * WARD_SPACING; y++) for (let x = i * WARD_SPACING; x < (i + 1) * WARD_SPACING; x++) corners.push([x, y]);
    const d = (p: [number, number]) => (p[0] - w.cx - 0.5) ** 2 + (p[1] - w.cy - 0.5) ** 2;
    corners.sort((p, q) => d(p) - d(q) || p[1] - q[1] || p[0] - q[0]);
    const dry = ([x, y]: [number, number]) => {
      for (let dy = -NODE_DRY; dy < NODE_DRY; dy++) for (let dx = -NODE_DRY; dx < NODE_DRY; dx++) if (src.kind(x * S + dx, y * S + dy) !== TILE_LAND) return false;
      return true;
    };
    const at = corners.find(dry) ?? null;
    this.masters.set(key, at);
    return at ?? undefined;
  }

  /** Whether a corner is the node of its ward. */
  private isMaster(x: number, y: number): boolean {
    const m = this.masterNode(Math.floor(x / WARD_SPACING), Math.floor(y / WARD_SPACING));
    return !!m && m[0] === x && m[1] === y;
  }

  // --- The profile of a stretch ----------------------------------------------------------------------------------------------------

  /**
   * The profile of a stretch (the study's § 6.1 of T679): the borders of one line of the lattice (`axis`, `line`) from the corner `from`
   * to the corner `to`, level for `pad` tiles at each end at the level of its pin, and between them the smoothest profile within the slope
   * (the middle of the two envelopes of the ground at that slope), brought to the two pins. Each tile then says what it asks of the
   * ground; a work longer than the kind builds, two pins too far apart in height, a water higher than the seat: the stretch is not built.
   * A function of the kind, of the stretch and of its two pins alone: whoever shares it has the same.
   */
  private stretch(st: TypeState, axis: 0 | 1, line: number, from: number, to: number, a: Pin, b: Pin): Stretch {
    const key = `${st.index}|${axis}|${line}|${from}|${to}|${a.level}|${a.pad}|${a.high ?? 0}|${b.level}|${b.pad}|${b.high ?? 0}`;
    const hit = this.stretches.get(key);
    if (hit) return hit;
    this.counted.stretches++;
    const out = this.makeStretch(st, axis, line, from, to, a, b);
    if (this.stretches.size >= 32768) this.stretches.clear();
    this.stretches.set(key, out);
    return out;
  }

  private makeStretch(st: TypeState, axis: 0 | 1, line: number, from: number, to: number, a: Pin, b: Pin): Stretch {
    const T = st.type;
    const S = this.S, n = to - from, N = n * S;
    const g = new Int16Array(N), kind = new Uint8Array(N), held = new Uint8Array(N);
    // What a gallery under the ground keeps its vault under (T735): the street it follows, and a gallery of the layer over it.
    const deep = inGallery(T);
    const cap = deep ? new Float64Array(N).fill(Infinity) : undefined;
    const over = this.overHeld(T);
    for (let c = 0; c < n; c++) {
      const border: Border = axis === 0 ? { x: from + c, y: line, axis: 0 } : { x: line, y: from + c, axis: 1 };
      const bg = this.ground(border);
      // A net under the ground measures its depth from what lies over it (T735): the street it runs under, else the ground.
      g.set(isBuried(T) ? this.surfaceOn(border, st.alone) : bg.level, c * S);
      kind.set(bg.kind, c * S);
      if (cap) {
        const above = T.level === 'deep' ? this.galleryOn(border, st.alone) : undefined;
        for (let t = 0; t < S; t++) cap[c * S + t] = Math.min(g[c * S + t], above ? above[t] : Infinity) - st.cover;
        // The square of its nodes reaches along the borders that cross it: under their galleries too, at both its corners.
        if (T.level === 'deep') {
          const [c0, c1] = borderCorners(border);
          const near = [this.crossingGallery(st, c0[0], c0[1], axis), this.crossingGallery(st, c1[0], c1[1], axis)];
          for (let k = 0; k < Math.min(st.wide, S); k++) {
            cap[c * S + k] = Math.min(cap[c * S + k], near[0] - st.cover);
            cap[c * S + S - 1 - k] = Math.min(cap[c * S + S - 1 - k], near[1] - st.cover);
          }
        }
      }
      // The fourth way of the ladder (T734): a border the world holds is crossed only over it or under it.
      if (over && this.source.held?.(border)) held.fill(1, c * S, (c + 1) * S);
    }
    const surface = T.level === 'ground';
    // A net of water lies on a water at the water's own surface (its intake, T707): what it takes the level of, not what it bridges.
    const wet = surface && isWaterNet(T) ? 0 : 1;
    for (let i = 0; i < N; i++) if (kind[i] === TILE_NONE) return { cost: 0, why: 'void' };
    const s = T.slope, pa = Math.min(a.pad, N), pb = Math.min(b.pad, N - pa), M = N - pa - pb;
    if (Math.abs(a.level - b.level) > s * (M + 1) + 1e-9) return { cost: 0, why: 'slope' };
    // The waters a boat sails (T734): a run of water `HIGH_RUN` tiles long at least, for a seat of the ground that is not of water.
    const sail = new Uint8Array(N);
    if (surface && wet)
      for (let i = 0; i < N; ) {
        if (kind[i] !== TILE_WATER) {
          i++;
          continue;
        }
        let j = i;
        while (j < N && kind[j] === TILE_WATER) j++;
        if (j - i >= HIGH_RUN && i >= pa && j <= N - pb) sail.fill(1, i, j);
        i = j;
      }
    const anyHeld = held.includes(1), anySail = sail.includes(1);
    // The tries, from the most bound to the least: on held land under it (nothing on the ground) and then over it; over a water a boat sails
    // high and then low. What the last says is why the stretch is not built.
    let why: NetWhy = 'slope';
    for (const mode of anyHeld ? (['under', 'over'] as const) : ([undefined] as const))
      for (const high of anySail ? [true, false] : [false]) {
        const got = this.profileOf(T, g, kind, held, sail, mode, high, a, b, pa, pb, wet, cap);
        if (got.levels) return got;
        why = got.why ?? 'slope';
      }
    return { cost: 0, why };
  }

  /** Whether a kind takes the fourth way of the ladder (T734): over or under a border the world holds, on the ground, where it builds viaducts or tunnels. */
  private overHeld(T: NetType): boolean {
    return this.over && T.level === 'ground' && !isWaterNet(T) && (T.works.viaduct > 0 || T.works.tunnel > 0);
  }

  /**
   * A profile of a stretch (`makeStretch`), as one of its tries says: `mode` how it crosses the held land (`under` more than the earth it
   * moves under the ground: a tunnel; `over` more than that over it: a viaduct), `high` whether it clears the waters a boat sails by
   * `HIGH_CLEAR` levels. The tiles a try binds keep their bound (no rounding takes it away); a try whose bounds the pins or the slope do not
   * leave, or whose works are longer than the kind builds, is not built.
   */
  private profileOf(T: NetType, g: Int16Array, kind: Uint8Array, held: Uint8Array, sail: Uint8Array, mode: 'under' | 'over' | undefined, high: boolean, a: Pin, b: Pin, pa: number, pb: number, wet: number, cap?: Float64Array): Stretch {
    const N = g.length, M = N - pa - pb, s = T.slope;
    const surface = T.level === 'ground';
    // A kind under the ground deep enough for a gallery (T735): its profile never comes nearer what lies over it than its cover (`cap`).
    const deep = !!cap;
    const earth = T.works.earth;
    const z = new Float64Array(N);
    z.fill(a.level, 0, pa);
    z.fill(b.level, N - pb);
    // The tiles over a canal at either end (T741): its high bridge, at the level of the pin there.
    const overA = Math.min(a.high ?? 0, N), overB = Math.min(b.high ?? 0, N);
    const canal = (t: number) => t < overA || t >= N - overB;
    const bound = (t: number) => (mode && held[t]) || (high && sail[t]) || canal(t);
    if (M > 0) {
      // What the seat would lie on: the ground, a level over a water, as far off it as a net that is not on the ground lies.
      const h = new Float64Array(M), lower = new Float64Array(M), upper = new Float64Array(M), hard = new Float64Array(M).fill(-Infinity), roof = new Float64Array(M).fill(Infinity);
      for (let i = 0; i < M; i++) {
        const t = pa + i;
        lower[i] = upper[i] = h[i] = (surface && kind[t] === TILE_WATER ? g[t] + wet : g[t]) + T.offset;
        if (surface && kind[t] === TILE_WATER) hard[i] = g[t];
        // A net over the ground (T740): never lower than a body under it, its slab and a little air (`AERIAL_CLEAR`).
        if (T.level === 'above') hard[i] = g[t] + AERIAL_CLEAR;
        // A boat's water: the deck two tiles over it (T734).
        if (high && sail[t]) hard[i] = g[t] + HIGH_CLEAR;
        // The held land (T734): never on it; under it (a tunnel), or over it (a viaduct; a high bridge over its water).
        if (mode === 'under' && held[t]) roof[i] = g[t] - earth - 1;
        if (mode === 'over' && held[t]) hard[i] = Math.max(hard[i], kind[t] === TILE_WATER ? g[t] + HIGH_CLEAR : g[t] + earth + 1);
        if (t < overA) hard[i] = Math.max(hard[i], a.level);
        if (t >= N - overB) hard[i] = Math.max(hard[i], b.level);
        // A gallery under the ground (T735) keeps its vault and a level of earth under what lies over it.
        if (cap) roof[i] = cap[t];
      }
      for (let i = 1; i < M; i++) (lower[i] = Math.min(lower[i], lower[i - 1] + s)), (upper[i] = Math.max(upper[i], upper[i - 1] - s)), (hard[i] = Math.max(hard[i], hard[i - 1] - s)), (roof[i] = Math.min(roof[i], roof[i - 1] + s));
      for (let i = M - 2; i >= 0; i--) (lower[i] = Math.min(lower[i], lower[i + 1] + s)), (upper[i] = Math.max(upper[i], upper[i + 1] - s)), (hard[i] = Math.max(hard[i], hard[i + 1] - s)), (roof[i] = Math.min(roof[i], roof[i + 1] + s));
      for (let i = 0; i < M; i++) {
        const top = Math.min(a.level + s * (i + 1), b.level + s * (M - i)), bottom = Math.max(a.level - s * (i + 1), b.level - s * (M - i));
        // Never under a water it crosses, as far as the pins leave it.
        z[pa + i] = Math.min(top, roof[i], Math.max(bottom, (lower[i] + upper[i]) / 2, hard[i]));
      }
    }
    const levels = new Int16Array(N);
    for (let i = 0; i < N; i++) levels[i] = Math.round(z[i]);
    // A tile alone a level off its two neighbours is the rounding's, not the ground's: it takes theirs (not where a try binds it).
    for (let i = pa + 1; i < N - pb - 1; i++) if (!bound(i) && levels[i - 1] === levels[i + 1] && levels[i] !== levels[i - 1] && Math.abs(z[i] - levels[i - 1]) <= 0.75 && !(surface && kind[i] === TILE_WATER && levels[i - 1] < g[i])) levels[i] = levels[i - 1];
    const works = new Uint8Array(N);
    let cost = 0;
    // Where its cover and its pins leave a gallery no profile a body walks (a cliff over a node), the stretch is not dug.
    if (deep) for (let i = 1; i < N; i++) if (Math.abs(levels[i] - levels[i - 1]) > STEP) return { cost: 0, why: 'slope' };
    for (let i = 0; i < N; i++) {
      if (!surface) {
        // A span the pins hold lower than a body under it is not built (T740, rule 10: what looks walked under is).
        if (T.level === 'above' && levels[i] < g[i] + AERIAL_CLEAR) return { cost: 0, why: 'slope' };
        works[i] = T.level === 'above' ? W_AERIAL : deep ? W_GALLERY : W_BURIED;
        continue;
      }
      // Over a canal (T741): its high bridge, whatever lies under it.
      if (canal(i)) {
        works[i] = W_HIGH;
        continue;
      }
      if (kind[i] === TILE_WATER) {
        if (levels[i] < g[i]) return { cost: 0, why: 'water' };
        // A canal at the surface of the water it meets joins it (its intake); over a lower water it crosses on a bridge of its own; over a
        // water a boat sails, two tiles over it, on a high bridge (T734).
        works[i] = !wet && levels[i] === g[i] ? W_LEVEL : wet && levels[i] >= g[i] + HIGH_CLEAR ? W_HIGH : W_BRIDGE;
        if (high && sail[i] && works[i] !== W_HIGH) return { cost: 0, why: 'bridge' };
      } else {
        const e = levels[i] - g[i];
        works[i] = e === 0 ? W_LEVEL : e > T.works.earth ? W_VIADUCT : e < -T.works.earth ? W_TUNNEL : e > 0 ? W_BANK : W_CUT;
      }
      // On the held land only what leaves it as it is (T734): a tunnel under it, a viaduct or a high bridge over it.
      if (mode && held[i] && !(mode === 'under' ? works[i] === W_TUNNEL : works[i] === W_VIADUCT || works[i] === W_HIGH)) return { cost: 0, why: 'held' };
    }
    // A short run of earth between two runs of a work off the ground is of that work (T734): the embankment between two viaducts, the
    // cutting between two tunnels.
    if (surface)
      for (let i = 0; i < N; ) {
        let j = i;
        while (j < N && works[j] === works[i]) j++;
        if (i > 0 && j < N && j - i <= WORK_MERGE && works[i - 1] === works[j] && ((works[i] === W_BANK && works[j] === W_VIADUCT) || (works[i] === W_CUT && works[j] === W_TUNNEL))) works.fill(works[j], i, j);
        i = j;
      }
    for (let i = 0; i < N; i++) cost += works[i] === W_LEVEL ? 0 : works[i] === W_BANK || works[i] === W_CUT ? 1 : 4;
    // The runs of each work against the longest the kind builds: a high bridge is a bridge as long.
    for (let i = 0; i < N; ) {
      let j = i;
      while (j < N && works[j] === works[i]) j++;
      const w = works[i], run = j - i;
      if ((w === W_BRIDGE || w === W_HIGH) && run > T.works.bridge) return { cost: 0, why: 'bridge' };
      if (w === W_VIADUCT && run > T.works.viaduct) return { cost: 0, why: 'viaduct' };
      if (w === W_TUNNEL && run > T.works.tunnel) return { cost: 0, why: 'tunnel' };
      i = j;
    }
    return { levels, works, cost };
  }

  // --- What a kind laid on a border, and what it is at a corner --------------------------------------------------------------------

  /** What a kind laid on a border, if anything: a span of its that passes there, or the border itself (a grid, a program). */
  private laidOn(st: TypeState, b: Border): Laid | undefined {
    const key = borderKey(b);
    const hit = st.seats.get(key);
    if (hit !== undefined) return hit ?? undefined;
    let laid: Laid | undefined;
    if (st.type.route === 'grid' || st.type.route === 'program') {
      const got = this.borderFinal(st, b);
      laid = typeof got === 'object' ? got : undefined;
    } else {
      // The spans that may pass on it: those of the cells of its two corners and of the ones before them.
      const ci = Math.floor(b.x / WARD_SPACING), cj = Math.floor(b.y / WARD_SPACING);
      const [back, fore] = this.cellsAround();
      search: for (let j = cj - back; j <= cj + fore; j++)
        for (let i = ci - back; i <= ci + fore; i++)
          for (const d of [0, 1] as const) {
            if (!this.wantsSpan(st, i, j, d) || !this.between(i, j, d, b.x, b.y, b.axis === 0 ? b.x + 1 : b.x, b.axis === 0 ? b.y : b.y + 1, st.type.offGrid ? 1 : 0)) continue;
            const f = this.finalOf(st, i, j, d);
            const got = f.ok ? f.laid.get(key) : undefined;
            if (got) {
              laid = got;
              break search;
            }
          }
    }
    if (st.seats.size >= 65536) st.seats.clear();
    st.seats.set(key, laid ?? null);
    return laid;
  }

  /** The four borders of a corner by the side of the node they lie on (west, east, north, south), and the tile of each beside the corner. */
  private armsOf(x: number, y: number): Array<{ side: NetSide; border: Border; t: number }> {
    const last = this.S - 1;
    return [
      { side: 1, border: { x, y, axis: 0 }, t: 0 },
      { side: 3, border: { x, y, axis: 1 }, t: 0 },
      { side: 0, border: { x: x - 1, y, axis: 0 }, t: last },
      { side: 2, border: { x, y: y - 1, axis: 1 }, t: last },
    ];
  }

  /**
   * What a kind is at a corner, for a kind after it that meets it there: its level (of its pin; where it passes without one, of its
   * first tile after the corner), and whether it passes over or under (on a viaduct, in a tunnel): then whoever crosses it does not take
   * its level.
   */
  private touch(st: TypeState, x: number, y: number): Touch | undefined {
    const key = cornerKey(x, y);
    const hit = st.touches.get(key);
    if (hit !== undefined) return hit ?? undefined;
    let out: Touch | undefined;
    for (const arm of this.armsOf(x, y)) {
      const laid = this.laidOn(st, arm.border);
      if (!laid) continue;
      const apart = workApart(laid.works[arm.t]);
      if (!out) out = { level: laid.levels[arm.t], separated: apart, arms: 1 };
      else {
        out.arms++;
        if (!apart) out.separated = false;
      }
    }
    if (st.touches.size >= 65536) st.touches.clear();
    st.touches.set(key, out ?? null);
    return out;
  }

  /** The pin a kind has at a corner from the kinds before it: the level of the first of them that meets it there on the ground. */
  private crossPin(st: TypeState, x: number, y: number): Pin | undefined {
    for (const h of st.before) {
      const t = this.touch(h, x, y);
      if (!t || t.separated) continue;
      // Over a canal on a high bridge (T741): its seat under the deck, or its basin where it ends there. A kind that builds no viaduct (the
      // ramps of a high bridge are viaducts) meets it on the ground, at its level.
      if (this.overCanal(st, h)) return { level: t.level + HIGH_CLEAR, pad: Math.max(st.pad, h.pad), high: t.arms === 1 ? BASIN_HALF : Math.ceil(h.type.half) };
      return { level: t.level, pad: Math.max(st.pad, h.pad) };
    }
    return undefined;
  }

  /** Whether a kind passes over a canal before it on a high bridge (T741): a kind of the ground, not of water, that builds viaducts. */
  private overCanal(st: TypeState, h: TypeState): boolean {
    const T = st.type;
    return h.type.level === 'ground' && isWaterNet(h.type) && T.level === 'ground' && !isWaterNet(T) && T.works.viaduct > 0;
  }

  /** The seat a kind before this one has on a border, and whether another already shares it: one seat a level, two nets on it at most. */
  private takenBy(st: TypeState, b: Border): { by: TypeState; laid: Laid; shared: boolean } | undefined {
    let out: { by: TypeState; laid: Laid; shared: boolean } | undefined;
    for (const h of st.before) {
      const laid = this.laidOn(h, b);
      if (!laid) {
        // A way of the field of a kind before it lies across the border, or along it (T744): the border is that kind's, and is not shared.
        if (h.type.offGrid && this.waysOver(this.waysBy(h, b), b, st.type.half)) out = { by: out?.by ?? h, laid: out?.laid ?? NO_LAID, shared: true };
        continue;
      }
      if (!out) out = { by: h, laid, shared: false };
      else out.shared = true;
    }
    return out;
  }

  /**
   * Whether a kind may share the seat a kind before it has on a border: it wrote a section for the two, nobody shares it yet, it can run
   * on its profile, and the seat lies on the ground all along (not on a viaduct nor in a tunnel: so at both its ends the two meet on the
   * ground, and whoever of the kind passes there takes the same level, `crossPin`).
   */
  private shares(st: TypeState, taken: { by: TypeState; laid: Laid; shared: boolean }): boolean {
    // On the land already seen a seat is not shared (T733): the section written for the two may be wider than the room it found.
    return st.type.shared.has(taken.by.type.id) && !taken.shared && !taken.laid.narrow && !taken.laid.works.some((w) => workApart(w) || workLaid(w)) && this.within(taken.laid.levels, st.type.slope);
  }

  /** The pin of a corner on the ground: the ground's level there (a level over a water), as far off it as the kind lies. */
  private groundPin(st: TypeState, x: number, y: number): Pin {
    const T = st.type;
    if (!isBuried(T)) return { level: this.cornerGround(x, y).level + T.offset, pad: st.pad };
    let level = this.surfaceAt(x, y, st.alone) + T.offset;
    // A gallery (T735) is level at its pin as far as its pad and the square of its node reach: under what lies over it on its four arms
    // there (the street, the bed of a water, the gallery of the layer over it), by its cover.
    if (T.offset <= -BURIED_COVER) {
      const reach = Math.min(this.S, Math.max(st.pad, st.wide));
      for (const arm of this.armsOf(x, y)) {
        const over = this.surfaceOn(arm.border, st.alone);
        const gallery = T.level === 'deep' ? this.galleryOn(arm.border, st.alone) : undefined;
        for (let k = 0; k < reach; k++) {
          const t = arm.t === 0 ? k : this.S - 1 - k;
          level = Math.min(level, Math.min(over[t], gallery ? gallery[t] : Infinity) - st.cover);
        }
      }
    }
    return { level, pad: st.pad };
  }

  /**
   * The lowest floor of the galleries of the layer under the street on the borders that cross a line of a deep kind at a corner (T735),
   * within the reach of the square of its node; +∞ where none is. `axis`, the way the line runs: the two other arms of the corner.
   */
  private crossingGallery(st: TypeState, x: number, y: number, axis: 0 | 1): number {
    let low = Infinity;
    for (const arm of this.armsOf(x, y)) {
      if (arm.border.axis === axis) continue;
      const gallery = this.galleryOn(arm.border, st.alone);
      if (!gallery) continue;
      for (let k = 0; k < Math.min(st.wide, this.S); k++) low = Math.min(low, gallery[arm.t === 0 ? k : this.S - 1 - k]);
    }
    return low;
  }

  /**
   * What a net under the ground measures its depth from along a border (T735): tile by tile the level of the seat that lies there on the
   * ground (a street: its sewer runs under it at one depth; a tunnel: under its floor), else the ground's; under a water never over its
   * bed. A function of the kinds of the ground and of the source alone: no kind under the ground enters it, so the kinds of the ground
   * never wait for one. `alone`, for a kind whose route is searched (`TypeState.alone`): the kinds of the ground whose routes are searched
   * too are not asked.
   */
  private surfaceOn(b: Border, alone: boolean): Int16Array {
    const key = alone ? `~${borderKey(b)}` : borderKey(b);
    let s = this.surfaces.get(key);
    if (s) return s;
    const S = this.S, g = this.ground(b);
    s = Int16Array.from(g.level);
    for (const st of this.states) {
      if (st.type.level !== 'ground' || (alone && isSearched(st.type))) continue;
      const laid = this.laidOn(st, b);
      if (!laid) continue;
      // Over a deck the ground is what lies over a gallery; under a bore, the bore's floor.
      for (let t = 0; t < S; t++) if (!workDeck(laid.works[t])) s[t] = workBore(laid.works[t]) ? Math.min(s[t], laid.levels[t]) : laid.levels[t];
      break;
    }
    const bed = this.source.bed;
    if (bed)
      for (let t = 0; t < S; t++) {
        if (g.kind[t] !== TILE_WATER) continue;
        const [ax, ay, bx, by] = b.axis === 0 ? [b.x * S + t, b.y * S - 1, b.x * S + t, b.y * S] : [b.x * S - 1, b.y * S + t, b.x * S, b.y * S + t];
        const low = Math.min(bed(ax, ay), bed(bx, by));
        if (Number.isFinite(low)) s[t] = Math.min(s[t], Math.round(low));
      }
    if (this.surfaces.size >= 16384) this.surfaces.clear();
    this.surfaces.set(key, s);
    return s;
  }

  /**
   * The floor of the gallery of the layer right under the street along a border (T735), tile by tile, where a kind of that layer digs one
   * (`gallery`); +∞ where none does. What a deep gallery keeps its vault under: the sewer passes over the underground railway. The kinds of
   * the layer under the street never read a deep one, so neither waits for the other.
   */
  private galleryOn(b: Border, alone: boolean): Float64Array | undefined {
    let out: Float64Array | undefined;
    for (const st of this.states) {
      if (st.type.level !== 'under' || (alone && isSearched(st.type))) continue;
      const laid = this.laidOn(st, b);
      if (!laid) continue;
      for (let t = 0; t < this.S; t++) {
        if (laid.works[t] !== W_GALLERY) continue;
        out ??= new Float64Array(this.S).fill(Infinity);
        out[t] = Math.min(out[t], laid.levels[t]);
      }
    }
    return out;
  }

  /** What a net under the ground measures its depth from at a corner (T735): the level of the net of the ground that passes there on it (the first by rank), else the ground's. */
  private surfaceAt(x: number, y: number, alone: boolean): number {
    for (const st of this.states) {
      if (st.type.level !== 'ground' || (alone && isSearched(st.type))) continue;
      const t = this.touch(st, x, y);
      if (t && !t.separated) return t.level;
    }
    return this.cornerGround(x, y).level;
  }

  /** Whether the profile of a seat stays within a slope: what shares a border takes the seat that is there, if it can run on it. */
  private within(levels: Int16Array, slope: number): boolean {
    for (let i = 0; i < levels.length; i++) for (let j = i + 1; j < levels.length; j++) if (Math.abs(levels[j] - levels[i]) > slope * (j - i) + 1) return false;
    return true;
  }

  // --- The routes of the spans (`wards`, `line`) --------------------------------------------------------------------------------------

  /**
   * Whether a rectangle of corners (inclusive) touches the one between the two nodes of a span: a route never leaves it, so a span is
   * asked only of what lies there. False where one of its wards has no node.
   */
  private between(i: number, j: number, d: 0 | 1, x0: number, y0: number, x1: number, y1: number, more = 0): boolean {
    const a = this.masterNode(i, j), b = this.masterNode(i + (d === 0 ? 1 : 0), j + (d === 1 ? 1 : 0));
    // Where a span may go round on the land already seen (T733), as far beyond its rectangle as it may go; a kind off the grid (T744) may
    // leave a node by the border beside its own (`more`).
    const R = Math.max(this.reach, more);
    return !!a && !!b && x1 >= Math.min(a[0], b[0]) - R && x0 <= Math.max(a[0], b[0]) + R && y1 >= Math.min(a[1], b[1]) - R && y0 <= Math.max(a[1], b[1]) + R;
  }

  /** The cells of the wards' lattice before and after a corner's own whose spans may pass by it: one before, and with the ways round (T733) one more each way. */
  private cellsAround(): readonly [number, number] {
    return this.reach ? [2, 1] : [1, 0];
  }

  /** Whether a kind has a span from the ward (i, j) to the one east (d 0) or south (d 1) of it. */
  private wantsSpan(st: TypeState, i: number, j: number, d: 0 | 1): boolean {
    const T = st.type;
    if (T.route === 'wards') return true;
    if (T.route !== 'line') return false;
    return this.onLine(st, d, d === 0 ? j : i);
  }

  /** Whether the row (axis 0) or the column (axis 1) `k` of wards carries a line of the kind: one every `every`, the first from the seed. */
  private onLine(st: TypeState, axis: 0 | 1, k: number): boolean {
    const e = st.type.every;
    const off = hash32(this.seed, axis, st.salt, NET_SALTS.line) % e;
    return (((k - off) % e) + e) % e === 0;
  }

  /** The line a span is of: its kind, the way it runs, its row or column of wards. */
  private lineOf(st: TypeState, i: number, j: number, d: 0 | 1): string {
    return `${st.type.id}:${d}:${d === 0 ? j : i}`;
  }

  /**
   * The routes a span may take between its two nodes, each by its vertices (its ends and its turns): along a row of borders, across on a
   * column, along a row again, for every column between the two; and the same the other way round. Never wider than the two nodes.
   */
  private routesBetween(a: Corner, b: Corner, margin = 0): Corner[][] {
    const out: Corner[][] = [];
    const seen = new Set<string>();
    const add = (pts: Corner[]) => {
      const v: Corner[] = [];
      for (const p of pts) {
        if (v.length && v[v.length - 1][0] === p[0] && v[v.length - 1][1] === p[1]) continue;
        // A point between two others on one line is no turn.
        if (v.length >= 2 && ((v[v.length - 2][0] === v[v.length - 1][0] && v[v.length - 1][0] === p[0]) || (v[v.length - 2][1] === v[v.length - 1][1] && v[v.length - 1][1] === p[1]))) v.pop();
        v.push(p);
      }
      const key = v.map((p) => p.join(',')).join(';');
      if (!seen.has(key)) (seen.add(key), out.push(v));
    };
    const [ax, ay] = a, [bx, by] = b;
    for (let m = Math.min(ax, bx) - margin; m <= Math.max(ax, bx) + margin; m++) add([a, [m, ay], [m, by], b]);
    for (let n = Math.min(ay, by) - margin; n <= Math.max(ay, by) + margin; n++) add([a, [ax, n], [bx, n], b]);
    return out;
  }

  /** Every corner of a route, from its vertices. */
  private cornersOf(vertices: readonly Corner[]): { corners: Corner[]; turns: number[] } {
    const corners: Corner[] = [vertices[0]];
    const turns: number[] = [];
    for (let k = 1; k < vertices.length; k++) {
      const [x0, y0] = vertices[k - 1], [x1, y1] = vertices[k];
      const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
      for (let x = x0 + dx, y = y0 + dy; ; x += dx, y += dy) {
        corners.push([x, y]);
        if (x === x1 && y === y1) break;
      }
      if (k < vertices.length - 1) turns.push(corners.length - 1);
    }
    return { corners, turns };
  }

  /**
   * A route evaluated: its pins (its ends and its turns, the corners where it meets a kind before it, and `extra`: the level where it meets a span
   * of its own kind), the borders it shares with a kind before it, the profile of every stretch between two pins. Not built where a
   * stretch is not, where a border is another's or the world's, where a turn lies in the water.
   */
  private evaluate(st: TypeState, vertices: readonly Corner[], line: string, d: 0 | 1, extra?: (x: number, y: number) => number | undefined, narrow = false, kin?: (b: Border) => boolean, open?: OpenEnd): Evaluation {
    const T = st.type;
    const whole = this.cornersOf(vertices);
    let { corners, turns } = whole;
    const surface = T.level === 'ground';
    const S = this.S;
    this.counted.candidates++;
    // The section it lies with (T733): its own, or its narrow one all along where the land already seen leaves no room for the whole.
    const lean = narrow ? narrowOf(T) : undefined;
    if (narrow && !lean) return { ok: false, why: 'held', corners, turns };
    const half = lean ? sectionWidth(lean) / 2 : T.half;
    // A canal (T741) reaches from its intake as far as the land lets it dig, each way: its route ends there, in a basin.
    let waterLevel: number | undefined, dropped = 0;
    if (surface && isWaterNet(T)) {
      const reach = this.canalReach(T, corners);
      if (typeof reach === 'string') return { ok: false, why: reach, corners, turns };
      waterLevel = reach.level;
      dropped = corners.length - 1 - (reach.hi - reach.lo);
      if (dropped) {
        turns = turns.filter((k) => k > reach.lo && k < reach.hi).map((k) => k - reach.lo);
        corners = corners.slice(reach.lo, reach.hi + 1);
      }
    }
    const n = corners.length - 1;
    const fail = (why: NetWhy): Evaluation => ({ ok: false, why, corners, turns });
    const vertex = new Set<number>([0, n, ...turns]);
    // The borders: each its own, or a kind's before it that it shares.
    const adopted: Array<{ by: TypeState; laid: Laid } | undefined> = [];
    // Those of the land already seen (T733): a seat of the ground lies there only where its half finds room, on the ground as it is.
    const seenAt: boolean[] = [];
    for (let k = 0; k < n; k++) {
      const b = borderBetween(corners[k], corners[k + 1]);
      // A border the world holds: never, but by the fourth way of the ladder (T734), over it or under it (the profile of its stretch).
      if (this.source.held?.(b) && !this.overHeld(T)) return fail('held');
      // A way of the field of a span of its own kind that comes first lies across it (T744).
      if (kin?.(b)) return fail('taken');
      // Nothing is dug under the land already seen (T735): a line under the ground ends before it.
      if (isBuried(T) && this.seen(b)) return fail('held');
      const seen = surface && this.seen(b);
      seenAt.push(seen);
      // No canal is dug through the land already seen; a seat finds its room there, or the route is not this one.
      if (seen && (isWaterNet(T) || !this.fits(b, half))) return fail('held');
      const taken = this.takenBy(st, b);
      if (taken && (seen || narrow || !this.shares(st, taken))) return fail('taken');
      adopted.push(taken);
    }
    // A narrow section is for the land already seen alone: a route that touches none of it is laid whole or not at all.
    if (narrow && !seenAt.includes(true)) return fail('held');
    // The squares of its nodes and the corners its curves cut, where the places around were seen.
    if (surface && this.source.corner)
      for (let k = 0; k <= n; k++) {
        const [x, y] = corners[k];
        const turn = turns.includes(k);
        let q: number | undefined;
        if (turn && T.radius > 0) {
          const sides = [corners[k - 1], corners[k + 1]].map(([px, py]) => (py === y ? (px < x ? 0 : 1) : py < y ? 2 : 3));
          const h = sides.find((s) => s < 2)!, v = sides.find((s) => s >= 2)!;
          q = (h === 0 ? 0 : 1) + (v === 2 ? 0 : 2);
        }
        // The ends of what turns on a radius may meet another of its spans at a right angle: their arc wants its radius too.
        const need = T.radius > 0 && (k === 0 || k === n) ? Math.max(half, T.radius) : half;
        if (!this.cornerFits(x, y, need, q, T.radius)) return fail('held');
      }
    const forwardAt = (k: number) => corners[k + 1][0] > corners[k][0] || corners[k + 1][1] > corners[k][1];
    // A net of water (T707) lies at the surface of the first water it meets along its route, from its first node: its intake (`canalReach`).
    // It shares no seat: a border of a net before it is that net's.
    if (waterLevel !== undefined && adopted.some(Boolean)) return fail('taken');
    const pins: Array<Pin | undefined> = [];
    for (let k = 0; k <= n; k++) {
      const [x, y] = corners[k];
      const cg = this.cornerGround(x, y);
      if (cg.none) return fail('void');
      if (waterLevel !== undefined) {
        // Its nodes and its turns at its intake's surface; where it meets a span of its own at another surface, the two do not join (a lock is C19's).
        const met = extra?.(x, y);
        if (met !== undefined && met !== waterLevel) return fail('junction');
        pins.push(vertex.has(k) || met !== undefined ? { level: waterLevel, pad: st.pad } : undefined);
        continue;
      }
      // (The end a span off the grid leaves the borders by is no node, T744: its way goes on, on a bridge where there is water.)
      if (surface && cg.wet && vertex.has(k) && !(open && k === (open.end === 'last' ? n : 0))) return fail('wet');
      // Where it meets a kind before it on the ground, that kind's level (the same for whoever of this kind passes there): the ends of a
      // border shared are such corners. Else its ends at the ground's level, and where it meets a span of its kind the level agreed.
      const after = k < n ? adopted[k] : undefined, before = k > 0 ? adopted[k - 1] : undefined;
      const cross = this.crossPin(st, x, y);
      const met = extra?.(x, y);
      if (cross) pins.push(cross);
      else if (after) pins.push({ level: after.laid.levels[forwardAt(k) ? 0 : S - 1], pad: Math.max(st.pad, after.by.pad) });
      else if (before) pins.push({ level: before.laid.levels[forwardAt(k - 1) ? S - 1 : 0], pad: Math.max(st.pad, before.by.pad) });
      // Where the land already seen begins or ends along the route (T733) the seat is level at the ground's: a stretch is all seen, or all new.
      // The end a span off the grid leaves the borders by (T744) is no pin of its own: its profile goes on along its way.
      else pins.push(((k === 0 || k === n) && !(open && k === (open.end === 'last' ? n : 0) && !seenAt[open.end === 'last' ? n - 1 : 0])) || (k > 0 && k < n && seenAt[k - 1] !== seenAt[k]) ? this.groundPin(st, x, y) : met !== undefined ? { level: met, pad: st.pad } : undefined);
    }
    // Those are the pins others agree on (the ends, where it meets a net before it or a span of its kind): at a level that is the corner's.
    const agreed = new Set<string>();
    pins.forEach((p, k) => p && agreed.add(cornerKey(corners[k][0], corners[k][1])));
    // A turn nobody else passes is level too (its node, its curve), at a level of its own: the ground's there, brought within what the slope
    // leaves it from the pin before it and from the next one agreed.
    for (const k of turns) {
      if (pins[k]) continue;
      // A turn inside the land already seen (T733) lies on the ground as it is, whatever the slope leaves it: nothing of a profile there.
      if (seenAt[k - 1] && seenAt[k]) {
        pins[k] = this.groundPin(st, corners[k][0], corners[k][1]);
        continue;
      }
      let p = k - 1, q = k + 1;
      while (p >= 0 && !pins[p]) p--;
      while (q <= n && !pins[q]) q++;
      const own = this.groundPin(st, corners[k][0], corners[k][1]);
      const reach = (o: number) => T.slope * (Math.abs(k - o) * S - pins[o]!.pad - own.pad + 1);
      // The pins on either side of it: one alone, toward the end a span off the grid leaves the borders by.
      const sides = [p, q].filter((o) => o >= 0 && o <= n);
      const lo = Math.ceil(Math.max(...sides.map((o) => pins[o]!.level - reach(o))) - 1e-9), hi = Math.floor(Math.min(...sides.map((o) => pins[o]!.level + reach(o))) + 1e-9);
      if (lo > hi) return fail('slope');
      pins[k] = { level: Math.min(hi, Math.max(lo, own.level)), pad: own.pad };
    }
    const laid = new Map<string, Laid>();
    const pinned = new Set<string>();
    pins.forEach((p, k) => p && pinned.add(cornerKey(corners[k][0], corners[k][1])));
    // A border a canal does not reach costs as much as one it digs all along (T741): of two routes, the one that goes further.
    let cost = dropped * S;
    // Toward an end with no pin of its own (T744) the last stretch is not laid here: it is one with the way of the field beyond it.
    let begin = 0;
    while (begin < n && !pins[begin]) begin++;
    let end = n;
    while (end > 0 && !pins[end]) end--;
    if (open) (open.from = open.end === 'last' ? end : begin), (open.pin = pins[open.from]);
    for (let p = begin; p < end; ) {
      let q = p + 1;
      while (!pins[q]) q++;
      const first = borderBetween(corners[p], corners[p + 1]);
      const taken = adopted[p];
      if (taken) {
        laid.set(borderKey(first), { levels: taken.laid.levels, works: taken.laid.works, pinned: [true, true], adopted: taken.by.type.id, line });
        p = q;
        continue;
      }
      // A stretch of the land already seen (T733): on the ground as it is, no earth moved, nothing of a profile.
      if (seenAt[p]) {
        for (let c = p; c < q; c++) {
          const b = borderBetween(corners[c], corners[c + 1]);
          const got = this.laidAsIs(b, line, !!lean);
          if (got === 'void') return fail('void');
          laid.set(borderKey(b), got);
        }
        p = q;
        continue;
      }
      // A stretch is of one line of the lattice, and runs the way its coordinate grows.
      const axis = first.axis;
      const lineAt = axis === 0 ? corners[p][1] : corners[p][0];
      const c0 = axis === 0 ? corners[p][0] : corners[p][1], c1 = axis === 0 ? corners[q][0] : corners[q][1];
      const forward = c1 > c0;
      const got = forward ? this.stretch(st, axis, lineAt, c0, c1, pins[p]!, pins[q]!) : this.stretch(st, axis, lineAt, c1, c0, pins[q]!, pins[p]!);
      if (got.why || !got.levels || !got.works) return fail(got.why ?? 'slope');
      cost += got.cost;
      const lo = Math.min(c0, c1);
      for (let c = lo; c < Math.max(c0, c1); c++) {
        const b: Border = axis === 0 ? { x: c, y: lineAt, axis: 0 } : { x: lineAt, y: c, axis: 1 };
        const at = (c - lo) * S;
        laid.set(borderKey(b), { levels: got.levels.subarray(at, at + S), works: got.works.subarray(at, at + S), pinned: [c === lo, c + 1 === Math.max(c0, c1)], line, ...(lean ? { narrow: true as const } : {}) });
      }
      p = q;
    }
    let shapes = '';
    for (let k = 0; k <= n; k++) shapes += vertex.has(k) ? 'x' : corners[k][1] === corners[k + 1][1] ? 'h' : 'v';
    cost += turns.length * TURN_COST * (T.radius > 0 ? 2 : 1);
    // A line reaches the node of a ward along its own way: the platforms lie on a straight.
    if (T.route === 'line' && n > 0) {
      const along = (p: Corner, q: Corner) => (d === 0 ? p[1] === q[1] : p[0] === q[0]);
      if (!along(corners[0], corners[1])) cost += NODE_TURN_COST;
      if (!along(corners[n - 1], corners[n])) cost += NODE_TURN_COST;
    }
    return { ok: true, corners, turns, shapes, laid, pins: pinned, agreed, cost, ...(lean ? { narrow: true as const } : {}) };
  }

  /**
   * How far a canal reaches along a route (T741; its intake, T707): the surface of the first water it meets from its first corner, and the
   * corners it lies between: from the intake each way as far as the land lets it dig (a border where it would cut deeper than its kind digs,
   * or lie higher over the land than it builds, or meet a higher water, ends it at the corner before: its basin), never ending in the water
   * but at its intake. `dry` where it meets no water, `basin` where nothing of it is left but the intake.
   */
  private canalReach(T: NetType, corners: readonly Corner[]): { level: number; lo: number; hi: number } | NetWhy {
    const S = this.S, n = corners.length - 1;
    const forwardAt = (k: number) => corners[k + 1][0] > corners[k][0] || corners[k + 1][1] > corners[k][1];
    // The intake: a wet corner (`at`), or a border with water on it (`inside`).
    let level: number | undefined, at = -1, inside = -1;
    for (let k = 0; k <= n && level === undefined; k++) {
      const cg = this.cornerGround(corners[k][0], corners[k][1]);
      if (cg.none) return 'void';
      if (cg.wet) (level = cg.water), (at = k);
      else if (k < n) {
        const g = this.ground(borderBetween(corners[k], corners[k + 1]));
        const fw = forwardAt(k);
        for (let u = 0; u < S && level === undefined; u++) {
          const t = fw ? u : S - 1 - u;
          if (g.kind[t] === TILE_WATER) (level = g.level[t]), (inside = k);
        }
      }
    }
    if (level === undefined) return 'dry';
    const water = level;
    // A border the canal cannot lie on: the land over it deeper than it digs, or under it lower than it builds, a higher water.
    const stops = (k: number): boolean => {
      const g = this.ground(borderBetween(corners[k], corners[k + 1]));
      for (let t = 0; t < S; t++) {
        if (g.kind[t] === TILE_WATER) {
          if (g.level[t] > water) return true;
          continue;
        }
        const e = water - g.level[t];
        if ((e < -T.works.earth && T.works.tunnel <= 0) || (e > T.works.earth && T.works.viaduct <= 0)) return true;
      }
      return false;
    };
    // The intake's own border, or corner, is always of the canal; from there each way.
    const first = inside >= 0 ? inside : at, last = inside >= 0 ? inside + 1 : at;
    if (inside >= 0 && stops(inside)) return 'basin';
    let lo = 0, hi = n;
    for (let k = last; k < n; k++)
      if (stops(k)) {
        hi = k;
        break;
      }
    for (let k = first - 1; k >= 0; k--)
      if (stops(k)) {
        lo = k + 1;
        break;
      }
    // Never an end in the water (but at the intake): a basin is on the land.
    const wet = (k: number) => this.cornerGround(corners[k][0], corners[k][1]).wet;
    while (hi > last && wet(hi)) hi--;
    while (lo < first && wet(lo)) lo++;
    if (hi <= lo) return 'basin';
    return { level: water, lo, hi };
  }

  /**
   * The route a span takes, alone: the cheapest of those that can be built, a hash of the span on a tie. Not built where its wards have
   * no node, or where no route of its can be (the reason the most of them say).
   */
  private chosenOf(st: TypeState, i: number, j: number, d: 0 | 1): Evaluation | { ok: false; why: NetWhy; corners?: undefined } {
    const key = `${i},${j},${d}`;
    const hit = st.chosen.get(key);
    if (hit) return hit;
    const a = this.masterNode(i, j), b = this.masterNode(i + (d === 0 ? 1 : 0), j + (d === 1 ? 1 : 0));
    let out: Evaluation | { ok: false; why: NetWhy; corners?: undefined };
    // Off the grid (T744): out of town the span leaves the borders, where a way of the field can be traced; else the borders, as ever.
    const off = a && b && st.type.offGrid ? this.offChosen(st, i, j, d, a, b) : undefined;
    if (!a || !b) out = { ok: false, why: 'node' };
    else if (off) out = off;
    else {
      const line = this.lineOf(st, i, j, d);
      const direct = this.routesBetween(a, b);
      const kin = this.kinOf(st, i, j, d)?.blocks;
      const tried = (routes: Corner[][], narrow: boolean, salt: number) => routes.map((v, k) => ({ e: this.evaluate(st, v, line, d, undefined, narrow, kin), tie: hash32(this.seed, i, j, d * 31 + k + salt, st.salt ^ NET_SALTS.route) }));
      const best = (list: Array<{ e: Evaluation; tie: number }>) => list.filter((t): t is { e: Evaluated; tie: number } => t.e.ok).sort((p, q) => p.e.cost - q.e.cost || p.tie - q.tie)[0];
      const tries = tried(direct, false, 0);
      let built = best(tries);
      // The ladder of the land already seen (T733; docs/design/catena-delle-scale.md § 7.2), where the world's room stopped every route: the
      // narrow section of the kind on the same routes, then a way round within a few places, whole and then narrow; else the line ends at the
      // node before (its terminus). A span is whole or absent: what narrows or goes round does it from node to node.
      if (!built && this.source.room && tries.some((t) => !t.e.ok && t.e.why === 'held')) {
        const lean = !!narrowOf(st.type);
        if (lean) built = best(tried(direct, true, 4096));
        // A kind off the grid keeps to the rows of its own wards (T744): no way round beyond them.
        if (!built && this.reach && !st.type.offGrid) {
          const known = new Set(direct.map((v) => v.map((c) => c.join(',')).join(';')));
          const round = this.routesBetween(a, b, this.reach).filter((v) => !known.has(v.map((c) => c.join(',')).join(';')));
          built = best(tried(round, false, 8192)) ?? (lean ? best(tried(round, true, 12288)) : undefined);
          if (built) built = { e: { ...built.e, detour: true }, tie: built.tie };
        }
      }
      if (built) out = built.e;
      else {
        const whys = new Map<NetWhy, number>();
        for (const t of tries) if (!t.e.ok) whys.set(t.e.why, (whys.get(t.e.why) ?? 0) + 1);
        const why = (Object.keys(NET_WHY) as NetWhy[]).filter((w) => whys.has(w)).sort((p, q) => whys.get(q)! - whys.get(p)!)[0] ?? 'slope';
        const first = tries[0]?.e;
        out = first && !first.ok ? { ...first, why } : { ok: false, why };
      }
    }
    if (st.chosen.size >= 4096) st.chosen.clear();
    st.chosen.set(key, out);
    return out;
  }

  /** The level a route evaluated has at one of its corners: of its pin there, or where it passes without one of its first tile after the corner (the east or the south one before the others, as `touch`). */
  private levelAt(e: Evaluated, k: number): number {
    const [x, y] = e.corners[k];
    let best = Infinity, level = 0;
    for (const o of [k - 1, k + 1]) {
      // Between the two corners of its gap a span off the grid has no border (T744).
      if (o < 0 || o >= e.corners.length || (e.gap !== undefined && Math.min(k, o) === e.gap)) continue;
      const b = borderBetween(e.corners[k], e.corners[o]);
      const laid = e.laid.get(borderKey(b));
      if (!laid) continue;
      const first = b.x === x && b.y === y;
      const rank = first ? (b.axis === 0 ? 0 : 1) : b.axis === 0 ? 2 : 3;
      if (rank < best) (best = rank), (level = laid.levels[first ? 0 : this.S - 1]);
    }
    // No border of it beside the corner: its way of the field begins there, or ends (T744).
    if (best === Infinity && e.way && e.gap !== undefined) {
      const piece = e.way.pieces[k <= e.gap ? 0 : e.way.pieces.length - 1];
      return piece.levels[k <= e.gap ? 0 : piece.levels.length - 1];
    }
    return level;
  }

  /**
   * A span as it is laid: its route, with a pin at every corner where it meets or parts from the route of a span of its kind beside it
   * (the routes they took alone, built or not after). The level of that pin is the one the first of the spans that pass there (in the
   * order of the wards) has there alone: the same for all of them, whoever asks. So two spans that share a stretch share its pins, and
   * its profile. Where the pins leave a stretch that cannot be built, the span is not there.
   */
  private finalOf(st: TypeState, i: number, j: number, d: 0 | 1): Evaluation | { ok: false; why: NetWhy; corners?: Corner[]; turns?: number[] } {
    const key = `${i},${j},${d}`;
    const hit = st.final.get(key);
    if (hit) return hit;
    const own = this.chosenOf(st, i, j, d);
    let out: Evaluation | { ok: false; why: NetWhy; corners?: Corner[]; turns?: number[] } = own;
    if (own.ok) {
      // Every corner of the route whose level is not agreed already: its shape there, the first span that passes, its level, whether two part.
      const meet = new Map<string, { shape: string; first: readonly [number, number, number]; level: number; pin: boolean }>();
      own.corners.forEach((c, k) => {
        const ck = cornerKey(c[0], c[1]);
        if (!own.agreed.has(ck)) meet.set(ck, { shape: own.shapes[k], first: [j, i, d], level: this.levelAt(own, k), pin: false });
      });
      const free = [...own.corners.filter(([x, y]) => meet.has(cornerKey(x, y)))];
      const near = this.reach ? 2 : 1;
      for (let nj = j - near; nj <= j + near; nj++)
        for (let ni = i - near; ni <= i + near; ni++)
          for (const nd of [0, 1] as const) {
            // Only a span whose rectangle holds one of those corners may meet the route there: the others are not even traced.
            if ((ni === i && nj === j && nd === d) || !this.wantsSpan(st, ni, nj, nd) || !free.some(([x, y]) => this.between(ni, nj, nd, x, y, x, y, st.type.offGrid ? 1 : 0))) continue;
            const other = this.chosenOf(st, ni, nj, nd);
            if (!other.ok) continue;
            other.corners.forEach((c, k) => {
              const m = meet.get(cornerKey(c[0], c[1]));
              if (!m) return;
              // Two straight passages along the same line part nowhere: no pin of theirs.
              if (!(m.shape === other.shapes[k] && m.shape !== 'x')) m.pin = true;
              if (nj < m.first[0] || (nj === m.first[0] && (ni < m.first[1] || (ni === m.first[1] && nd < m.first[2])))) (m.first = [nj, ni, nd]), (m.level = this.levelAt(other, k));
            });
          }
      if ([...meet.values()].some((m) => m.pin)) {
        const vertices = [own.corners[0], ...own.turns.map((k) => own.corners[k]), own.corners[own.corners.length - 1]];
        const met = (x: number, y: number) => {
          const m = meet.get(cornerKey(x, y));
          return m?.pin ? m.level : undefined;
        };
        // A span off the grid (T744): its borders with their pins, and the profile of its way again between the levels they leave its two ends.
        const again = own.way ? (this.offJoin(st, i, j, d, own.way.launch, own.way.landing, met) ?? { ok: false as const, why: 'junction' as const, corners: own.corners, turns: own.turns }) : this.evaluate(st, vertices, this.lineOf(st, i, j, d), d, met, !!own.narrow, this.kinOf(st, i, j, d)?.blocks);
        out = again.ok ? { ...again, ...(own.detour ? { detour: true as const } : {}) } : { ok: false, why: 'junction', corners: own.corners, turns: own.turns };
      }
    }
    if (st.final.size >= 4096) st.final.clear();
    st.final.set(key, out);
    return out;
  }

  // --- The ways of the field (T744, ADR-0413; `fieldway.ts`) -----------------------------------------------------------------------
  //
  // A span of a kind off the grid leaves its first node by a border, as ever, and goes on along the borders while they are of a town (or
  // of what the world holds); from the first corner with open land ahead it runs on a **way of the field** to the corner where the borders
  // of its last node begin. How two ways never meet where no node is:
  // - a span east keeps to the rows of its own wards, one south to its columns: two that run the same way never share a tile;
  // - a kind sees what the kinds before it laid, their seats and their ways, and keeps off them; a span south sees what the spans east of
  //   its own kind take at its two nodes, alone (`kinOf`), and keeps off that: the spans east come first, and wait for nobody;
  // - what comes after finds the borders a way lies across taken (`takenBy`).

  /** Tiles a side of the cell a way is looked for on: a divisor of the side of a place (a sixth of a place of 18); 0 where there is none. */
  private wayCell(): number {
    for (const c of [WAY_CELL, 4, 5, 6]) if (this.S % c === 0) return c;
    return 0;
  }

  /** Whether a place is open to a way of the field: of no district, and not held by the world as it is. */
  private placeOpen(cx: number, cy: number): boolean {
    return this.source.district?.(cx, cy) === undefined && this.source.open?.(cx, cy) !== false;
  }

  /** Whether a border lies in the open: both its places do. */
  private borderOpen(b: Border): boolean {
    const [p, q] = borderPlaces(b);
    return this.placeOpen(p[0], p[1]) && this.placeOpen(q[0], q[1]);
  }

  /**
   * Where a span off the grid may leave the borders from a node (`sign` 1: the way it runs) or join them toward it (-1), each as the
   * corners of the borders between the node and that corner: straight along its way (the first), or by one border aside and then along
   * it (where its own arm is another kind's). Along its way it goes on while the border ahead is not in the open, `limit` borders at most.
   * A route keeps to the rows (the columns) of its own wards. What turns in the node and has no platforms (a road) leaves the borders at the
   * node itself where the land ahead is open: its way begins there (a route of one corner).
   */
  private launches(st: TypeState, i: number, j: number, d: 0 | 1, node: Corner, sign: 1 | -1, limit: number): Corner[][] {
    const out: Corner[][] = [];
    const e: Corner = d === 0 ? [sign, 0] : [0, sign], s: Corner = d === 0 ? [0, 1] : [1, 0];
    const band = (d === 0 ? j : i) * WARD_SPACING;
    // Aside only what turns in the node (a road): an arc a border from the node wants the two at one level, and a rail finds them so too seldom.
    for (const side of st.type.radius > 0 ? [0] : [0, 1, -1]) {
      const start: Corner = [node[0] + s[0] * side, node[1] + s[1] * side];
      const across = d === 0 ? start[1] : start[0];
      if (side && (across < band || across >= band + WARD_SPACING)) continue;
      const at = (n: number): Corner => [start[0] + e[0] * n, start[1] + e[1] * n];
      let k = !side && this.fromNode(st) ? 0 : 1;
      while (k <= limit && !this.borderOpen(borderBetween(at(k), at(k + 1)))) k++;
      if (k > limit) continue;
      out.push(side ? [node, start, at(k)] : k ? [node, at(k)] : [node]);
    }
    return out;
  }

  /** Whether the ways of a kind may begin at the node of a ward itself: what turns in the node and stops at no platform (a road, not a rail). */
  private fromNode(st: TypeState): boolean {
    return st.type.radius === 0 && !st.type.station && !hasRails(st.type);
  }

  /**
   * What the spans east of its own kind take at the two nodes of a span south, each alone (their claim: a way of the field with its
   * borders, or a route along the borders): what comes first. `blocks`: whether a way of theirs lies across a border.
   */
  private kinOf(st: TypeState, i: number, j: number, d: 0 | 1): { claims: Evaluated[]; blocks: (b: Border) => boolean } | undefined {
    if (d === 0 || !st.type.offGrid) return undefined;
    const claims: Evaluated[] = [];
    for (const [ni, nj] of [[i - 1, j], [i, j], [i - 1, j + 1], [i, j + 1]] as const) {
      if (!this.wantsSpan(st, ni, nj, 0)) continue;
      const c = this.chosenOf(st, ni, nj, 0);
      if (c.ok) claims.push(c);
    }
    const ways = claims.map((c) => c.way).filter((w): w is LaidWay => !!w);
    // What turns on a radius does not share the borders a span east leaves its node by, or reaches it by, either: a pin where the two part
    // would want that one border level from end to end.
    const own = st.type.radius > 0 ? claims.filter((c) => c.way) : [];
    return { claims, blocks: (b) => this.waysOver(ways, b, st.type.half) || own.some((c) => c.laid.has(borderKey(b))) };
  }

  /**
   * Whether a way lies across the strip a seat `half` tiles a side would hold on a border, or along it: a point of its line nearer the
   * strip than half its own section. At the corner a way leaves the borders by, or joins them at, the square of the node is the node's:
   * a seat may reach it there from the side.
   */
  private waysOver(ways: readonly LaidWay[], b: Border, half: number): boolean {
    const S = this.S;
    const [c0, c1] = borderCorners(b);
    for (const w of ways) {
      const hw = w.pieces[0]?.half ?? 0;
      const own = (c: Corner) => (c[0] === w.from[0] && c[1] === w.from[1]) || (c[0] === w.to[0] && c[1] === w.to[1]);
      const m = Math.max(half, hw);
      const lo = own(c0) ? m : 0, hi = S - (own(c1) ? m : 0);
      const reach = half + hw + 1;
      for (const p of w.pieces) {
        const g = geomOf(p);
        const pad = reach + (p.arc ? g.r * 0.08 + 1 : 0);
        const bx0 = b.x * S, by0 = b.y * S, bx1 = bx0 + (b.axis === 0 ? S : 0), by1 = by0 + (b.axis === 1 ? S : 0);
        if (Math.max(p.x0, p.x1) < bx0 - pad || Math.min(p.x0, p.x1) > bx1 + pad || Math.max(p.y0, p.y1) < by0 - pad || Math.min(p.y0, p.y1) > by1 + pad) continue;
        const n = Math.max(1, Math.ceil(g.len * 2));
        for (let k = 0; k <= n; k++) {
          const at = curvePoint(p, g, (k * g.len) / n);
          const along = b.axis === 0 ? at.x - bx0 : at.y - by0, across = b.axis === 0 ? at.y - by0 : at.x - bx0;
          if (Math.hypot(Math.max(lo - along, 0, along - hi), Math.max(Math.abs(across) - half, 0)) < hw) return true;
        }
      }
    }
    return false;
  }

  /** The spans of a kind off the grid whose way may come near a rectangle of places (inclusive): those of the wards around it. */
  private spansAround(st: TypeState, x0: number, y0: number, x1: number, y1: number): Array<[number, number, 0 | 1]> {
    const out: Array<[number, number, 0 | 1]> = [];
    const i0 = Math.floor((x0 - 1) / WARD_SPACING) - 1, i1 = Math.floor((x1 + 1) / WARD_SPACING), j0 = Math.floor((y0 - 1) / WARD_SPACING) - 1, j1 = Math.floor((y1 + 1) / WARD_SPACING);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++)
        for (const d of [0, 1] as const) {
          if (!this.wantsSpan(st, i, j, d)) continue;
          const a = this.masterNode(i, j), b = this.masterNode(i + (d === 0 ? 1 : 0), j + (d === 1 ? 1 : 0));
          if (!a || !b) continue;
          // A way lies between its two nodes along its way, and among the rows (the columns) of its wards across it, half a place beyond.
          const lo = (d === 0 ? j : i) * WARD_SPACING - 1, hi = lo + WARD_SPACING + 1;
          const [al0, al1, ac0, ac1] = d === 0 ? [x0, x1, y0, y1] : [y0, y1, x0, x1];
          const from = d === 0 ? a[0] : a[1], to = d === 0 ? b[0] : b[1];
          if (al1 + 1 < from || al0 - 1 > to || ac1 < lo || ac0 > hi) continue;
          out.push([i, j, d]);
        }
    return out;
  }

  /** The ways of a kind off the grid, as its spans lay them, that may come near a border. */
  private waysBy(st: TypeState, b: Border): LaidWay[] {
    const key = `${st.index}|${borderKey(b)}`;
    const hit = this.waysNearBorder.get(key);
    if (hit) return hit;
    const [p, q] = borderPlaces(b);
    const out: LaidWay[] = [];
    for (const [i, j, d] of this.spansAround(st, p[0], p[1], q[0], q[1])) {
      const f = this.finalOf(st, i, j, d);
      if (f.ok && f.way) out.push(f.way);
    }
    if (this.waysNearBorder.size >= 65536) this.waysNearBorder.clear();
    this.waysNearBorder.set(key, out);
    return out;
  }
  private waysNearBorder = new Map<string, LaidWay[]>();
  private waysNearPlace = new Map<string, WayPiece[]>();

  /**
   * The pieces of the ways of the field near a place (`NetsView`): of every kind off the grid, in the order of the kinds, those of its
   * spans that come within `WAY_REACH` tiles of the square of the place. What the place carves into its tiles, and signs.
   */
  waysNear(cx: number, cy: number): WayPiece[] {
    const key = cornerKey(cx, cy);
    const hit = this.waysNearPlace.get(key);
    if (hit) return hit;
    const S = this.S;
    const out: WayPiece[] = [];
    for (const st of this.states) {
      if (!st.type.offGrid) continue;
      for (const [i, j, d] of this.spansAround(st, cx, cy, cx, cy)) {
        const f = this.finalOf(st, i, j, d);
        if (!f.ok || !f.way) continue;
        for (const p of f.way.pieces) if (curveReach(p, cx * S, cy * S, S) < WAY_REACH) out.push(p);
      }
    }
    if (this.waysNearPlace.size >= 16384) this.waysNearPlace.clear();
    this.waysNearPlace.set(key, out);
    return out;
  }

  /**
   * The span of a kind off the grid as it leaves the borders (the header): of the corners it may leave them at from its first node and
   * of those it may join them at toward its last, the two with the cheapest whole (its borders, its way and what the profile of the way
   * asks of the ground); undefined where none can be built, or the two nodes leave no room for a way (a town from node to node).
   */
  private offChosen(st: TypeState, i: number, j: number, d: 0 | 1, a: Corner, b: Corner): Evaluated | undefined {
    if (!this.wayCell()) return undefined;
    const along = (c: Corner) => (d === 0 ? c[0] : c[1]);
    const room = along(b) - along(a);
    if (room < (this.fromNode(st) ? 1 : 3)) return void this.ways.room++, undefined;
    const outs = this.launches(st, i, j, d, a, 1, room - 1), ins = this.launches(st, i, j, d, b, -1, room - 1).map((v) => [...v].reverse());
    let best: Evaluated | undefined;
    const why = { borders: 0, line: 0, profile: 0 };
    for (const launch of outs)
      for (const landing of ins) {
        if (along(landing[0]) - along(launch[launch.length - 1]) < 1) continue;
        const got = this.offJoin(st, i, j, d, launch, landing, undefined, why);
        if (got && (!best || got.cost < best.cost - 1e-9)) best = got;
      }
    if (best) this.ways.made++;
    else if (why.profile) this.ways.profile++;
    else if (why.line) this.ways.line++;
    else if (why.borders) this.ways.borders++;
    else this.ways.launch++;
    return best;
  }

  /**
   * A span off the grid by the borders it leaves its first node by (`launch`) and those it reaches its last by (`landing`): each evaluated as
   * a route of the borders, the way of the field between the two (`wayLine`), its profile between the pins of its two corners.
   * `extra`, the levels agreed where its borders meet a span of its own kind (`finalOf`). Undefined where a part of it cannot be built.
   */
  private offJoin(st: TypeState, i: number, j: number, d: 0 | 1, launch: Corner[], landing: Corner[], extra?: (x: number, y: number) => number | undefined, why?: { borders: number; line: number; profile: number }): Evaluated | undefined {
    const line = this.lineOf(st, i, j, d);
    const kin = this.kinOf(st, i, j, d);
    const C = launch[launch.length - 1], D = landing[0];
    const e: Corner = d === 0 ? [1, 0] : [0, 1];
    // The borders its way leaves and reaches along are its own: no seat of a kind before it, none of a span of its kind that comes first.
    for (const ahead of [borderBetween(C, [C[0] + e[0], C[1] + e[1]]), borderBetween([D[0] - e[0], D[1] - e[1]], D)]) {
      if (this.takenBy(st, ahead) || this.source.held?.(ahead) || kin?.claims.some((c) => c.laid.has(borderKey(ahead)))) return void (why && why.borders++), undefined;
    }
    const openA: OpenEnd = { end: 'last', from: 0 }, openB: OpenEnd = { end: 'first', from: 0 };
    const pre = launch.length > 1 ? this.evaluate(st, launch, line, d, extra, false, kin?.blocks, openA) : this.atNode(st, C, openA);
    if (!pre.ok) return void (why && why.borders++), undefined;
    const suf = landing.length > 1 ? this.evaluate(st, landing, line, d, extra, false, kin?.blocks, openB) : this.atNode(st, D, openB);
    if (!suf.ok) return void (why && why.borders++), undefined;
    if (!openA.pin || !openB.pin) return void (why && why.borders++), undefined;
    const curves = this.wayLine(st, i, j, d, C, D, kin?.claims ?? []);
    if (!curves) return void (why && why.line++), undefined;
    const S = this.S, T = st.type;
    const tail = pre.corners.slice(openA.from), head = suf.corners.slice(0, openB.from + 1);
    const L = curves.reduce((n, c) => n + geomOf(c).len, 0);
    // The two corners of its way are pins of its own, as a turn is: level for its pad (the square of the node there is level, and what
    // crosses it takes one level), at the ground's there brought within what the slope leaves it from the pin beside it along the borders,
    // and from each other along the way. Where another meets it at the corner, the level is that one's already.
    const own = (corner: Corner, pin: Pin, borders: number): [number, number, number] | undefined => {
      if (!borders) return [pin.level, pin.level, pin.level];
      const g = this.groundPin(st, corner[0], corner[1]);
      const reach = T.slope * (borders * S - pin.pad - g.pad + 1);
      const lo = Math.ceil(pin.level - reach - 1e-9), hi = Math.floor(pin.level + reach + 1e-9);
      return lo > hi ? undefined : [lo, hi, Math.min(hi, Math.max(lo, g.level))];
    };
    const ca = own(C, openA.pin, tail.length - 1), cb = own(D, openB.pin, head.length - 1);
    if (!ca || !cb) return void (why && why.profile++), undefined;
    let a = ca[2], b = cb[2];
    const across = Math.floor(T.slope * (Math.max(2, Math.round(L)) - 2 * st.pad + 1) + 1e-9);
    if (a - b > across) {
      a = Math.max(ca[0], b + across);
      if (a - b > across) b = Math.min(cb[1], a - across);
    } else if (b - a > across) {
      b = Math.max(cb[0], a + across);
      if (b - a > across) a = Math.min(ca[1], b - across);
    }
    if (Math.abs(a - b) > across) return void (why && why.profile++), undefined;
    const pinC: Pin = tail.length > 1 ? { level: a, pad: st.pad } : openA.pin, pinD: Pin = head.length > 1 ? { level: b, pad: st.pad } : openB.pin;
    const laid = new Map([...pre.laid, ...suf.laid]);
    let cost = pre.cost + suf.cost;
    // The borders between the pin before its way and the corner it leaves them at, and from the corner it joins them at to the pin after:
    // each a stretch of a line of the lattice, as every other (whoever shares it has the same).
    for (const [list, from, to] of [[tail, openA.pin, pinC], [head, pinD, openB.pin]] as const) {
      if (list.length < 2) continue;
      const lineAt = d === 0 ? list[0][1] : list[0][0];
      const c0 = d === 0 ? list[0][0] : list[0][1], c1 = d === 0 ? list[list.length - 1][0] : list[list.length - 1][1];
      if (c1 <= c0) return void (why && why.borders++), undefined;
      const run = this.stretch(st, d, lineAt, c0, c1, from, to);
      if (!run.levels || !run.works) return void (why && why.profile++), undefined;
      cost += run.cost;
      for (let c = c0; c < c1; c++) {
        const border: Border = d === 0 ? { x: c, y: lineAt, axis: 0 } : { x: lineAt, y: c, axis: 1 };
        laid.set(borderKey(border), { levels: run.levels.subarray((c - c0) * S, (c - c0 + 1) * S), works: run.works.subarray((c - c0) * S, (c - c0 + 1) * S), pinned: [c === c0, c + 1 === c1], line });
      }
    }
    const got = this.wayProfile(st, curves, pinC, pinD);
    if (!got.levels || !got.works) return void (why && why.profile++), undefined;
    const pieces = this.wayPieces(st, `${i},${j},${d}`, line, d, curves, got.levels, got.works);
    const len = pieces.reduce((n, p) => n + p.len, 0);
    const base = pre.corners.length;
    return {
      ok: true,
      corners: [...pre.corners, ...suf.corners],
      turns: [...pre.turns, ...suf.turns.map((k) => k + base)],
      shapes: pre.shapes + suf.shapes,
      laid,
      pins: new Set([...pre.pins, ...suf.pins, cornerKey(C[0], C[1]), cornerKey(D[0], D[1])]),
      agreed: new Set([...pre.agreed, ...suf.agreed]),
      cost: cost + got.cost + WAY_LENGTH_COST * len,
      way: { from: C, to: D, d, curves, pieces, len, cost: got.cost, launch, landing },
      gap: base - 1,
    };
  }

  /**
   * A route of one corner: the node of a ward a way of the field begins at, or ends at, with no border between them. Its pin is the
   * node's (the level of a kind before it that passes there on the ground, else the ground's): what every span of the kind agrees on.
   */
  private atNode(st: TypeState, node: Corner, open: OpenEnd): Evaluation {
    const cg = this.cornerGround(node[0], node[1]);
    if (cg.none || cg.wet) return { ok: false, why: cg.none ? 'void' : 'wet', corners: [node], turns: [] };
    open.from = 0;
    open.pin = this.crossPin(st, node[0], node[1]) ?? this.groundPin(st, node[0], node[1]);
    const key = cornerKey(node[0], node[1]);
    return { ok: true, corners: [node], turns: [], shapes: 'x', laid: new Map(), pins: new Set([key]), agreed: new Set([key]), cost: 0 };
  }

  /**
   * The line of the way of a span between the corner it leaves the borders at and the one it joins them at (`traceWay`): looked for among the
   * rows (the columns) of its wards, half a place beyond them and a little short of that, and between its two corners along its way; never through a place that
   * is not open, nor nearer than its own half and a tile the seats and the ways of the kinds before it, and of the spans of its own kind
   * that come first (`kin`). Cut on the sides of the places. Undefined where there is none.
   */
  private wayLine(st: TypeState, i: number, j: number, d: 0 | 1, C: Corner, D: Corner, kin: readonly Evaluated[]): WayCurve[] | undefined {
    const key = `${i},${j},${d}|${C[0]},${C[1]}|${D[0]},${D[1]}`;
    const hit = st.lines.get(key);
    if (hit !== undefined) return hit ?? undefined;
    const S = this.S, T = st.type, g = this.wayCell(), src = this.source;
    const half = T.half, clear = Math.ceil(half) + 2;
    const band = (d === 0 ? j : i) * WARD_SPACING * S - (S >> 1);
    // The field in tiles of the world: along its way from one corner to the other, across it the rows of its wards.
    const a0 = (d === 0 ? C[0] : C[1]) * S, a1 = (d === 0 ? D[0] : D[1]) * S;
    const c0 = band + clear, c1 = band + WARD_SPACING * S - clear;
    const [x0, y0, w, h] = d === 0 ? [a0, c0, a1 - a0, c1 - c0] : [c0, a0, c1 - c0, a1 - a0];
    let out: WayCurve[] | undefined;
    if (w > 0 && h > 0) {
      const f: WayField = { x0, y0, w, h, level: new Int16Array(w * h), kind: new Uint8Array(w * h), cost: new Uint8Array(w * h) };
      for (let r = 0; r < h; r++)
        for (let c = 0; c < w; c++) {
          const k = src.kind(x0 + c, y0 + r);
          f.kind[r * w + c] = k === TILE_LAND ? WAY_LAND : k === TILE_WATER ? WAY_WATER : WAY_SHUT;
          f.level[r * w + c] = Math.max(src.seaLevel, src.level(x0 + c, y0 + r));
        }
      const base = Uint8Array.from(f.kind);
      /** Shuts the tiles within `r` of a rectangle of the world (tiles, its far sides not of it); within `soft` more, they cost. */
      const shut = (rx0: number, ry0: number, rx1: number, ry1: number, r: number, soft = 0) => {
        const far = r + soft;
        for (let y = Math.max(y0, Math.floor(ry0 - far)); y < Math.min(y0 + h, Math.ceil(ry1 + far)); y++)
          for (let x = Math.max(x0, Math.floor(rx0 - far)); x < Math.min(x0 + w, Math.ceil(rx1 + far)); x++) {
            const dist = Math.hypot(Math.max(rx0 - (x + 0.5), 0, x + 0.5 - rx1), Math.max(ry0 - (y + 0.5), 0, y + 0.5 - ry1));
            const at = (y - y0) * w + (x - x0);
            if (dist < r) f.kind[at] = WAY_SHUT;
            else if (dist < far) f.cost[at] = Math.max(f.cost[at], 12);
          }
      };
      /** Shuts the tiles nearer than `r` the line of a way. */
      const shutWay = (way: LaidWay, r: number) => {
        for (const p of way.pieces) {
          const geom = geomOf(p), n = Math.max(1, Math.ceil(geom.len));
          for (let k = 0; k <= n; k++) {
            const at = curvePoint(p, geom, (k * geom.len) / n);
            shut(at.x, at.y, at.x, at.y, r);
          }
        }
      };
      const px0 = Math.floor(x0 / S) - 1, py0 = Math.floor(y0 / S) - 1, px1 = Math.floor((x0 + w - 1) / S) + 1, py1 = Math.floor((y0 + h - 1) / S) + 1;
      // The places that are not open: a town, what the world holds. A way keeps its half and a tile off them, and pays to pass near.
      for (let py = py0; py <= py1; py++) for (let px = px0; px <= px1; px++) if (!this.placeOpen(px, py)) shut(px * S, py * S, (px + 1) * S, (py + 1) * S, half + 1, 4);
      // The seats and the ways of the kinds before it; the widest of them says how far its way goes straight from its corners.
      let wide = 0;
      for (const hb of st.before) {
        if (hb.type.level !== 'ground') continue;
        let any = false;
        for (let py = py0; py <= py1 + 1; py++)
          for (let px = px0; px <= px1 + 1; px++)
            for (const axis of [0, 1] as const) {
              const b: Border = { x: px, y: py, axis };
              if (!this.laidOn(hb, b)) continue;
              any = true;
              shut(px * S, py * S, px * S + (axis === 0 ? S : 0), py * S + (axis === 1 ? S : 0), hb.wide + half + 1);
            }
        if (hb.type.offGrid)
          for (const [wi, wj, wd] of this.spansAround(hb, px0, py0, px1, py1)) {
            const fin = this.finalOf(hb, wi, wj, wd);
            if (!fin.ok || !fin.way) continue;
            any = true;
            shutWay(fin.way, hb.type.half + half + 1);
          }
        if (any) wide = Math.max(wide, hb.wide);
      }
      // What the spans east of its own kind take at its nodes (a span south): their borders and their ways.
      for (const claim of kin) {
        wide = Math.max(wide, st.wide);
        for (const bk of claim.laid.keys()) {
          const m = /^([01]):(-?\d+),(-?\d+)$/.exec(bk);
          if (!m) continue;
          const axis = Number(m[1]), bx = Number(m[2]), by = Number(m[3]);
          shut(bx * S, by * S, bx * S + (axis === 0 ? S : 0), by * S + (axis === 1 ? S : 0), st.wide + half + 1);
        }
        if (claim.way) shutWay(claim.way, 2 * half + 1);
      }
      // The first and the last cells of its way run straight along the borders it leaves and joins, as far as what reaches its corners
      // from the side is wide: those tiles are its own, whatever stands beside them (but what is no ground at all).
      const lead = Math.max(Math.ceil(WAY_LEAD / g), Math.ceil((wide + half + 1) / g));
      const along = lead * g;
      for (const [corner, from] of [[C, 0], [D, -along]] as const)
        for (let t = 0; t < along; t++)
          for (const side of [-1, 0]) {
            const x = d === 0 ? corner[0] * S + from + t : corner[0] * S + side, y = d === 0 ? corner[1] * S + side : corner[1] * S + from + t;
            if (x < x0 || y < y0 || x >= x0 + w || y >= y0 + h) continue;
            const at = (y - y0) * w + (x - x0);
            f.kind[at] = base[at];
            f.cost[at] = 0;
          }
      shutWideWater(f, T.works.bridge / 2);
      const curves = traceWay({ from: { x: C[0] * S, y: C[1] * S, h: d === 0 ? 0 : 2 }, to: { x: D[0] * S, y: D[1] * S, h: d === 0 ? 0 : 2 }, cell: g, lead, headings: d === 0 ? 0b11000111 : 0b00011111, slope: T.slope, radius: T.radius }, f);
      if (curves) out = cutWay(curves, S);
    }
    if (st.lines.size >= 4096) st.lines.clear();
    st.lines.set(key, out ?? null);
    return out;
  }

  /**
   * The profile of a way (as `stretch`, along a line that is not a border): the ground under its line tile by tile (across its section:
   * a water under its middle is crossed on a bridge, one beside it is a bank the seat stands a level over; where a tile of its section is
   * no ground, the way is not built), level for its pad at either end at the level of its pin there, and between them the smoothest
   * profile within the slope of its kind, with the works it asks for.
   */
  private wayProfile(st: TypeState, curves: readonly WayCurve[], a: Pin, b: Pin): Stretch {
    const T = st.type, src = this.source;
    const geoms = curves.map(geomOf);
    const L = geoms.reduce((n, g) => n + g.len, 0);
    const N = Math.max(2, Math.round(L));
    const key = `w|${st.index}|${wayId(curves[0])}|${wayId(curves[curves.length - 1])}|${curves.length}|${N}|${a.level}|${a.pad}|${a.high ?? 0}|${b.level}|${b.pad}|${b.high ?? 0}`;
    const hit = this.stretches.get(key);
    if (hit) return hit;
    this.counted.stretches++;
    const g = new Int16Array(N), kind = new Uint8Array(N), held = new Uint8Array(N), sail = new Uint8Array(N);
    let k = 0, before = 0;
    const offsets: number[] = [0];
    for (let o = 1; o < T.half; o++) offsets.push(o, -o);
    if (T.half >= 1) offsets.push(T.half - 0.5, 0.5 - T.half);
    let out: Stretch | undefined;
    for (let n = 0; n < N && !out; n++) {
      const s = ((n + 0.5) * L) / N;
      while (k + 1 < curves.length && s > before + geoms[k].len) before += geoms[k++].len;
      const p = curvePoint(curves[k], geoms[k], s - before);
      let land = 0, water = -Infinity, wet = false;
      for (let at = 0; at < offsets.length; at++) {
        const o = offsets[at];
        const x = Math.floor(p.x - p.ty * o), y = Math.floor(p.y + p.tx * o);
        const what = src.kind(x, y), lv = Math.max(src.seaLevel, src.level(x, y));
        if (what !== TILE_LAND && what !== TILE_WATER) out = { cost: 0, why: 'void' };
        if (what === TILE_WATER) water = Math.max(water, lv);
        if (at === 0) (land = lv), (wet = what === TILE_WATER);
      }
      kind[n] = wet ? TILE_WATER : TILE_LAND;
      g[n] = wet ? water : Number.isFinite(water) ? Math.max(land, water + 1) : land;
    }
    if (!out) {
      const pa = Math.min(a.pad, N), pb = Math.min(b.pad, N - pa);
      if (Math.abs(a.level - b.level) > T.slope * (N - pa - pb + 1) + 1e-9) out = { cost: 0, why: 'slope' };
      else {
        // The waters a boat sails (T734): over them high, where the slope leaves the room, then low.
        for (let i = 0; i < N; ) {
          if (kind[i] !== TILE_WATER) {
            i++;
            continue;
          }
          let e = i;
          while (e < N && kind[e] === TILE_WATER) e++;
          if (e - i >= HIGH_RUN && i >= pa && e <= N - pb) sail.fill(1, i, e);
          i = e;
        }
        let why: NetWhy = 'slope';
        for (const high of sail.includes(1) ? [true, false] : [false]) {
          const got = this.profileOf(T, g, kind, held, sail, undefined, high, a, b, pa, pb, 1);
          if (got.levels) {
            out = got;
            break;
          }
          why = got.why ?? 'slope';
        }
        out ??= { cost: 0, why };
      }
    }
    if (this.stretches.size >= 32768) this.stretches.clear();
    this.stretches.set(key, out);
    return out;
  }

  /** The pieces of a way with the levels and the works of its profile: each its own tiles, from its first point. */
  private wayPieces(st: TypeState, span: string, line: string, d: 0 | 1, curves: readonly WayCurve[], levels: Int16Array, works: Uint8Array): WayPiece[] {
    const T = st.type;
    const geoms = curves.map(geomOf);
    const L = geoms.reduce((n, g) => n + g.len, 0), N = levels.length;
    const joint = d === 0 ? 1 : 2;
    let at = 0;
    return curves.map((c, k) => {
      const len = geoms[k].len;
      const n = Math.max(1, Math.ceil(len - 1e-9));
      const lv: number[] = [], wk: number[] = [];
      for (let t = 0; t < n; t++) {
        const o = Math.min(N - 1, Math.max(0, Math.floor(((at + Math.min(len - 1e-6, t + 0.5)) * N) / L)));
        lv.push(levels[o]);
        wk.push(works[o]);
      }
      const piece: WayPiece = { ...c, ...(c.arc ? { arc: { ...c.arc } } : {}), id: wayId(c), net: T.id, line, span, section: T.section, half: T.half, at, len, levels: lv, works: wk, ends: [k === 0 ? joint : 0, k === curves.length - 1 ? joint : 0] };
      at += len;
      return piece;
    });
  }

  // --- The borders of a district (`grid`, a program) -------------------------------------------------------------------------------

  /** Whether the grid of a kind wants a border: the densest of what its two places say, no denser than the kind lays. */
  private gridWants(st: TypeState, b: Border): boolean {
    const [p, q] = borderPlaces(b);
    const said = [this.source.district?.(p[0], p[1]), this.source.district?.(q[0], q[1])];
    if (!said.includes('every') && !said.includes('sparse')) return false;
    if (said.includes('every') && st.type.density === 'every') return true;
    // One border in two: the lines of the lattice of an even place from the seed's, the same for the whole world.
    const k = b.axis === 0 ? b.y : b.x;
    return ((k - sparseOffset(this.seed, b.axis)) & 1) === 0;
  }

  /**
   * What a kind would lay on a border of its own (a grid's, a program's), whether it wants it or not: the border between its two corners,
   * each a pin (at the level of a kind before it that it meets there, else the ground's). A kind's before it: it shares it or leaves it.
   */
  private probe(st: TypeState, b: Border): Laid | NetWhy {
    const key = borderKey(b);
    const hit = st.probes.get(key);
    if (hit !== undefined) return hit;
    const T = st.type;
    const line = `${T.id}:${b.axis}:${b.axis === 0 ? b.y : b.x}`;
    const [c0, c1] = borderCorners(b);
    let out: Laid | NetWhy;
    const taken = this.takenBy(st, b);
    const seen = T.level === 'ground' && this.seen(b);
    if ((this.source.held?.(b) && !this.overHeld(T)) || (isBuried(T) && this.seen(b))) out = 'held';
    else if (taken) out = !seen && this.shares(st, taken) ? { levels: taken.laid.levels, works: taken.laid.works, pinned: [true, true], adopted: taken.by.type.id, line } : 'taken';
    else if (this.cornerGround(c0[0], c0[1]).none || this.cornerGround(c1[0], c1[1]).none) out = 'void';
    else if (seen) {
      // On the land already seen (T733): the whole section where it finds its room on the border and at its two corners, else the narrow
      // one of the kind, on the ground as it is; else the border is the world's. A border is a span of its own: nothing goes round.
      const lean = narrowOf(T);
      const room = (half: number) => this.fits(b, half) && this.cornerFits(c0[0], c0[1], half) && this.cornerFits(c1[0], c1[1], half);
      out = isWaterNet(T) || T.radius > 0 ? 'held' : room(T.half) ? this.laidAsIs(b, line, false) : lean && room(sectionWidth(lean) / 2) ? this.laidAsIs(b, line, true) : 'held';
    } else {
      const pa = this.crossPin(st, c0[0], c0[1]) ?? this.groundPin(st, c0[0], c0[1]), pb = this.crossPin(st, c1[0], c1[1]) ?? this.groundPin(st, c1[0], c1[1]);
      const got = b.axis === 0 ? this.stretch(st, 0, b.y, b.x, b.x + 1, pa, pb) : this.stretch(st, 1, b.x, b.y, b.y + 1, pa, pb);
      out = got.levels && got.works ? { levels: got.levels, works: got.works, pinned: [true, true], line } : (got.why ?? 'slope');
    }
    if (st.probes.size >= 65536) st.probes.clear();
    st.probes.set(key, out);
    return out;
  }

  /** The letter of a cell of the sheet of a district, for the route of a kind (`ROUTE_SHEET`). */
  private routeLetter(st: TypeState, c: MeshCell, i: number, j: number): string {
    const S = this.S, src = this.source;
    if (c.kind === 'place') {
      const k = src.kind(c.x * S + (S >> 1), c.y * S + (S >> 1));
      const d = src.district?.(c.x, c.y);
      return k !== TILE_LAND ? 'W' : d === 'every' || d === 'sparse' ? 'H' : 'L';
    }
    if (c.kind === 'corner') {
      if (this.isMaster(c.x, c.y)) return 'N';
      // Where a net before it passes: told at the corners of the sheet's own borders, where a program may start from it.
      const near = c.x >= i * DISTRICT_PLACES && c.x <= (i + 1) * DISTRICT_PLACES && c.y >= j * DISTRICT_PLACES && c.y <= (j + 1) * DISTRICT_PLACES;
      return near && st.before.some((h) => this.touch(h, c.x, c.y)) ? 't' : 'n';
    }
    if (!c.owned) return 'o';
    const b: Border = { x: c.x, y: c.y, axis: c.kind === 'across' ? 1 : 0 };
    if (this.takenBy(st, b)) return 'x';
    const p = this.probe(st, b);
    return typeof p !== 'object' ? 's' : p.works.includes(W_BRIDGE) ? 'w' : 'b';
  }

  /**
   * The borders the program of a kind takes in a district (a cell of the wards' lattice): its sheet prepared with what the kernel knows
   * (`ROUTE_SHEET`: the land, the inhabited places, the water; the borders free, on water, that cannot be built, of a net before it,
   * of another district; the corners, the nodes of the wards, where a net before it passes), run by steps, read on the borders it owns.
   */
  private sheetOf(st: TypeState, i: number, j: number): ReadonlySet<string> | NetWhy {
    const key = cornerKey(i, j);
    const hit = st.sheets.get(key);
    if (hit !== undefined) return hit;
    const program = st.type.program!;
    this.counted.sheets++;
    const letters = new Map<string, string>();
    const got = runDistrict(i, j, () => districtSheet(i, j, ROUTE_SHEET, (c) => {
      const k = `${c.mx},${c.my}`;
      let l = letters.get(k);
      if (l === undefined) letters.set(k, (l = this.routeLetter(st, c, i, j)));
      return l;
    }), program.xml, this.seed, st.salt ^ NET_SALTS.sheet);
    let out: ReadonlySet<string> | NetWhy;
    if ('why' in got) out = 'program';
    else {
      const taken = new Set<string>();
      for (const c of got.cells) if (c.kind !== 'place' && c.letter === program.letter) taken.add(borderKey({ x: c.x, y: c.y, axis: c.kind === 'across' ? 1 : 0 }));
      out = taken;
    }
    if (st.sheets.size >= 4096) st.sheets.clear();
    st.sheets.set(key, out);
    return out;
  }

  /** Whether a kind of a district wants a border: its grid, or its program on the sheet of the district that owns the border. */
  private wantsBorder(st: TypeState, b: Border): boolean {
    if (st.type.route === 'grid') return this.gridWants(st, b);
    if (st.type.route !== 'program') return false;
    const [i, j] = districtOf(b.x, b.y);
    const sheet = this.sheetOf(st, i, j);
    return typeof sheet === 'object' && sheet.has(borderKey(b));
  }

  /**
   * A border of a district as it is laid: wanted, built, and not a stub: the borders the kind would build that join it, corner by corner,
   * reach the node of a ward or a net before it, or are `NET_PIECE` at least. A piece smaller than that which touches nothing is not
   * there, none of its borders: never a tract of street at random. Why not, or `undefined` where the kind does not want it.
   */
  private borderFinal(st: TypeState, b: Border): Laid | NetWhy | undefined {
    if (!this.wantsBorder(st, b)) return undefined;
    const p = this.probe(st, b);
    if (typeof p !== 'object') return p;
    const piece = new Set<string>([borderKey(b)]);
    const queue: Border[] = [b];
    for (let q = 0; q < queue.length; q++)
      for (const [x, y] of borderCorners(queue[q])) {
        if (this.isMaster(x, y) || st.before.some((h) => this.touch(h, x, y))) return p;
        for (const arm of this.armsOf(x, y)) {
          const key = borderKey(arm.border);
          if (piece.has(key) || !this.wantsBorder(st, arm.border) || typeof this.probe(st, arm.border) !== 'object') continue;
          piece.add(key);
          if (piece.size >= NET_PIECE) return p;
          queue.push(arm.border);
        }
      }
    return 'isolated';
  }

  // --- What is asked of the graph --------------------------------------------------------------------------------------------------

  /** The seats on a border: one a level at most, in the order of the kinds; a net that shares the seat of one before it is its `also`. */
  seatsOn(b: Border): BorderSeat[] {
    const out: BorderSeat[] = [];
    for (const st of this.states) {
      const laid = this.laidOn(st, b);
      if (!laid) continue;
      const T = st.type;
      if (laid.adopted) {
        const host = out.find((s) => s.net === laid.adopted);
        const section = T.shared.get(laid.adopted);
        if (host && section) (host.also = T.id), (host.alsoLine = laid.line), (host.section = section), (host.half = sectionWidth(section) / 2);
        continue;
      }
      // Beside the node of a ward the section of a span is the station's, where the kind has one: the platforms.
      const station = !!T.station && (T.route === 'wards' || T.route === 'line') && borderCorners(b).some(([x, y]) => this.isMaster(x, y));
      // Narrowed all along where the land already seen left no room for the whole section (T733): never a station there.
      const lean = laid.narrow ? narrowOf(T) : undefined;
      const section = lean ?? (station ? T.station! : T.section);
      out.push({ net: T.id, level: T.level, line: laid.line, border: { x: b.x, y: b.y, axis: b.axis }, section, half: sectionWidth(section) / 2, levels: laid.levels, works: laid.works, pinned: [laid.pinned[0], laid.pinned[1]], ...(station && !lean ? { station: true as const } : {}), ...(lean ? { narrowed: true as const } : {}) });
    }
    return out;
  }

  /** A span of a kind (`wards`, `line`) from the ward (i, j): made or not, and why; undefined where the kind has none there. */
  span(net: string, i: number, j: number, d: 0 | 1): NetSpan | undefined {
    const st = this.state(net);
    if (!st || !this.wantsSpan(st, i, j, d)) return undefined;
    const f = this.finalOf(st, i, j, d);
    const a = this.masterNode(i, j), b = this.masterNode(i + (d === 0 ? 1 : 0), j + (d === 1 ? 1 : 0));
    return {
      id: `${net}:${i},${j},${d}`,
      net,
      i,
      j,
      d,
      line: this.lineOf(st, i, j, d),
      ...(a ? { from: a } : {}),
      ...(b ? { to: b } : {}),
      made: f.ok,
      ...(f.ok ? { cost: f.cost } : { why: f.why }),
      ...(f.corners ? { corners: f.corners, turns: f.turns ?? [] } : {}),
      ...(f.ok && f.narrow ? { narrowed: true as const } : {}),
      ...(f.ok && f.detour ? { detour: true as const } : {}),
      ...(f.ok && f.way && f.gap !== undefined ? { field: this.fieldOf(f.way, f.gap) } : {}),
    };
  }

  /** What a span says of its way of the field (`NetSpan.field`). */
  private fieldOf(way: LaidWay, gap: number): NonNullable<NetSpan['field']> {
    const S = this.S;
    const places = new Map<string, Corner>();
    const points: Array<{ x: number; y: number; heading: number }> = [];
    const levels: number[] = [];
    for (const p of way.pieces) {
      const g = geomOf(p);
      const m = curvePoint(p, g, g.len / 2);
      points.push({ x: m.x, y: m.y, heading: Math.atan2(m.tx, m.ty) });
      // The place its middle lies in, and the one across a side it runs along.
      for (const o of [-0.25, 0.25]) {
        const c: Corner = [Math.floor((m.x - m.ty * o) / S), Math.floor((m.y + m.tx * o) / S)];
        places.set(cornerKey(c[0], c[1]), c);
      }
      levels.push(...p.levels);
    }
    return { gap, len: way.len, places: [...places.values()], points, levels };
  }

  /**
   * The span of a kind (`wards`, `line`) that lays a border (T733): what a works site of the land already seen is the site of, whole. Undefined
   * where the border is not of a span (a grid's, a program's: there a border is a span of its own), or carries nothing of the kind.
   */
  spanOn(net: string, b: Border): NetSpan | undefined {
    const st = this.state(net);
    if (!st || (st.type.route !== 'wards' && st.type.route !== 'line')) return undefined;
    const key = borderKey(b);
    const ci = Math.floor(b.x / WARD_SPACING), cj = Math.floor(b.y / WARD_SPACING);
    const [back, fore] = this.cellsAround();
    for (let j = cj - back; j <= cj + fore; j++)
      for (let i = ci - back; i <= ci + fore; i++)
        for (const d of [0, 1] as const) {
          if (!this.wantsSpan(st, i, j, d) || !this.between(i, j, d, b.x, b.y, b.axis === 0 ? b.x + 1 : b.x, b.axis === 0 ? b.y : b.y + 1, st.type.offGrid ? 1 : 0)) continue;
          const f = this.finalOf(st, i, j, d);
          if (f.ok && f.laid.has(key)) return this.span(net, i, j, d);
        }
    return undefined;
  }

  /**
   * A line of a kind (`wards`, `line`): its spans one after the other along a row of wards (`d` 0: the row `k`, from the ward of the
   * column `from` to that of the column `to`) or a column (`d` 1), made or not. Where one is not there the line ends at the node before
   * (`NetNode.ends`), and goes on after it. Empty where the kind has no line there.
   */
  line(net: string, d: 0 | 1, k: number, from: number, to: number): NetSpan[] {
    const out: NetSpan[] = [];
    for (let o = from; o <= to; o++) {
      const s = d === 0 ? this.span(net, o, k, 0) : this.span(net, k, o, 1);
      if (s) out.push(s);
    }
    return out;
  }

  /** The spans of every kind that leave the wards of a rectangle of the lattice (inclusive), in the order of the kinds, of the rows, of the columns. */
  spansIn(i0: number, j0: number, i1: number, j1: number): NetSpan[] {
    const out: NetSpan[] = [];
    for (const st of this.states)
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++)
          for (const d of [0, 1] as const) {
            const s = this.span(st.type.id, i, j, d);
            if (s) out.push(s);
          }
    return out;
  }

  /**
   * For who proves the graph: the borders two spans of one kind both lay, among the spans of the wards of a rectangle of the lattice
   * (inclusive), where the two do not lay the same levels. None: two spans that share a border share its pins and its profile.
   */
  disagreements(i0: number, j0: number, i1: number, j1: number): string[] {
    const out: string[] = [];
    for (const st of this.states) {
      if (st.type.route !== 'wards' && st.type.route !== 'line') continue;
      const seen = new Map<string, { span: string; laid: Laid }>();
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++)
          for (const d of [0, 1] as const) {
            if (!this.wantsSpan(st, i, j, d)) continue;
            const f = this.finalOf(st, i, j, d);
            if (!f.ok) continue;
            for (const [key, laid] of f.laid) {
              const other = seen.get(key);
              if (!other) seen.set(key, { span: `${i},${j},${d}`, laid });
              else if (other.laid.levels.some((v, t) => v !== laid.levels[t]) || other.laid.works.some((v, t) => v !== laid.works[t])) out.push(`${st.type.id}: le tratte ${other.span} e ${i},${j},${d} sul confine ${key}`);
            }
          }
    }
    return out;
  }

  /**
   * What the kinds of the districts (a grid, a program) wanted on the borders of a rectangle of places (inclusive) and did not lay: the
   * border, the net, why. A border of a net before it is no refusal: it is that net's.
   */
  refusedIn(x0: number, y0: number, x1: number, y1: number): Array<{ net: string; border: Border; why: NetWhy }> {
    const out: Array<{ net: string; border: Border; why: NetWhy }> = [];
    for (const st of this.states) {
      if (st.type.route !== 'grid' && st.type.route !== 'program') continue;
      if (st.type.route === 'program')
        for (let j = Math.floor(y0 / DISTRICT_PLACES); j <= Math.floor(y1 / DISTRICT_PLACES); j++)
          for (let i = Math.floor(x0 / DISTRICT_PLACES); i <= Math.floor(x1 / DISTRICT_PLACES); i++) if (this.sheetOf(st, i, j) === 'program') out.push({ net: st.type.id, border: { x: i * DISTRICT_PLACES, y: j * DISTRICT_PLACES, axis: 0 }, why: 'program' });
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++)
          for (const axis of [0, 1] as const) {
            const got = this.borderFinal(st, { x, y, axis });
            if (typeof got === 'string' && got !== 'taken') out.push({ net: st.type.id, border: { x, y, axis }, why: got });
          }
    }
    return out;
  }

  /**
   * The node at a corner: what reaches it from its four sides, its level, the curves of the nets with a radius, the lines that end there.
   * Undefined where nothing reaches it.
   */
  node(x: number, y: number): NetNode | undefined {
    const arms: NodeArm[] = [];
    for (const arm of this.armsOf(x, y).sort((p, q) => p.side - q.side)) for (const seat of this.seatsOn(arm.border)) arms.push({ side: arm.side, seat });
    if (!arms.length) return undefined;
    const ground = arms.filter((a) => a.seat.level === 'ground');
    const tileOf = (a: NodeArm) => (a.side === 1 || a.side === 3 ? 0 : this.S - 1);
    // Its level is of the seat of the highest rank that reaches it on the ground itself: one that passes over it or under it (a viaduct, a
    // tunnel, a high bridge) is not at the node.
    const apart = (a: NodeArm) => workApart(a.seat.works[tileOf(a)]);
    const order = (a: NodeArm) => (apart(a) ? this.types.length : 0) + this.types.findIndex((t) => t.id === a.seat.net);
    const first = ground.slice().sort((p, q) => order(p) - order(q))[0];
    const curves: NetCurve[] = [];
    const ends: string[] = [];
    for (const st of this.states) {
      const T = st.type;
      const mine = arms.filter((a) => a.seat.net === T.id || a.seat.also === T.id);
      if (!mine.length) continue;
      const curve = (h: NetSide, v: NetSide) => {
        if (curves.some((c) => c.net === T.id && c.arms[0] === h && c.arms[1] === v)) return;
        const S = this.S, sx = h === 0 ? -1 : 1, sy = v === 2 ? -1 : 1;
        curves.push({ net: T.id, radius: T.radius, cx: h === 0 ? x - 1 : x, cy: v === 2 ? y - 1 : y, ox: x * S + sx * T.radius, oy: y * S + sy * T.radius, arms: [h, v], section: T.section });
      };
      if (T.route === 'wards' || T.route === 'line') {
        const ci = Math.floor(x / WARD_SPACING), cj = Math.floor(y / WARD_SPACING);
        const [back, fore] = this.cellsAround();
        for (let j = cj - back; j <= cj + fore; j++)
          for (let i = ci - back; i <= ci + fore; i++)
            for (const d of [0, 1] as const) {
              if (!this.wantsSpan(st, i, j, d) || !this.between(i, j, d, x, y, x, y, T.offGrid ? 1 : 0)) continue;
              const f = this.finalOf(st, i, j, d);
              if (!f.ok) continue;
              // The turns of its spans here: an arc from the side it comes by to the side it leaves by.
              if (T.radius > 0)
                for (const k of f.turns) {
                  if (f.corners[k][0] !== x || f.corners[k][1] !== y) continue;
                  const sides = [f.corners[k - 1], f.corners[k + 1]].map(([px, py]): NetSide => (py === y ? (px < x ? 0 : 1) : py < y ? 2 : 3));
                  curve(sides.find((s) => s < 2)!, sides.find((s) => s >= 2)!);
                }
            }
        // A line ends where a span of its arrives and the next along it is not there.
        if (this.isMaster(x, y))
          for (const d of [0, 1] as const) {
            const wi = Math.floor(x / WARD_SPACING), wj = Math.floor(y / WARD_SPACING);
            if (!this.wantsSpan(st, wi, wj, d)) continue;
            const after = this.finalOf(st, wi, wj, d).ok, before = this.finalOf(st, wi - (d === 0 ? 1 : 0), wj - (d === 1 ? 1 : 0), d).ok;
            if (after !== before) ends.push(this.lineOf(st, wi, wj, d));
          }
      }
      // Never an elbow: two borders of a net with a radius at a right angle and nothing else of it (a grid's corner, two spans that meet
      // at the node of a ward) are joined by their arc.
      if (T.radius > 0 && mine.length === 2 && mine[0].side < 2 !== mine[1].side < 2) curve(mine.find((a) => a.side < 2)!.side, mine.find((a) => a.side >= 2)!.side);
      // The junctions of the rails (T737, ADR-0410): where three or four borders of a net of rails on the ground meet, every two of them at
      // a right angle are joined by their arc too, so what runs on the track turns from one line onto the other; where an arc leaves the
      // track that goes on there is a switch (`track.ts`). On the land already seen only where the place the arc cuts leaves it its radius.
      if (T.radius > 0 && T.level === 'ground' && mine.length > 2 && hasRails(T))
        for (const h of mine)
          for (const v of mine) {
            if (h.side >= 2 || v.side < 2) continue;
            if (this.cornerFits(x, y, 0, (h.side === 0 ? 0 : 1) + (v.side === 2 ? 0 : 2), T.radius)) curve(h.side, v.side);
          }
    }
    return {
      x,
      y,
      ...(this.isMaster(x, y) ? { master: true as const } : {}),
      arms,
      ...(first ? { level: first.seat.levels[tileOf(first)] } : {}),
      half: ground.reduce((n, a) => Math.max(n, a.seat.half), 0),
      pinned: ground.some((a) => a.seat.pinned[a.side === 1 || a.side === 3 ? 0 : 1]),
      curves,
      ends,
    };
  }

  /**
   * Walks a span on the ground from its first node to its last, tile by tile along the middle of its seat: where two tiles one after the
   * other lie more than a step apart, or the seat is missing, the place where the walk stops; undefined where it arrives (rule 10: a seat
   * one walks is within the step by construction, and this says so).
   */
  walk(span: NetSpan): string | undefined {
    if (!span.made || !span.corners) return 'la tratta non c’è';
    let last: number | undefined;
    for (let k = 0; k + 1 < span.corners.length; k++) {
      // Off the grid (T744): between the two corners of its gap, along its way.
      if (span.field && k === span.field.gap) {
        for (const lv of span.field.levels) {
          if (last !== undefined && Math.abs(lv - last) > STEP) return `un gradino di ${Math.abs(lv - last)} livelli lungo la via del campo`;
          last = lv;
        }
        continue;
      }
      const b = borderBetween(span.corners[k], span.corners[k + 1]);
      const seat = this.seatsOn(b).find((s) => s.net === span.net || s.also === span.net);
      if (!seat) return `nessuna sede sul confine ${borderKey(b)}`;
      const forward = span.corners[k + 1][0] > span.corners[k][0] || span.corners[k + 1][1] > span.corners[k][1];
      for (let t = 0; t < this.S; t++) {
        const lv = seat.levels[forward ? t : this.S - 1 - t];
        if (last !== undefined && Math.abs(lv - last) > STEP) return `un gradino di ${Math.abs(lv - last)} livelli sul confine ${borderKey(b)}, casella ${t}`;
        last = lv;
      }
    }
    return undefined;
  }
}

/** The names of the works, for who prints them. */
export const workName = (w: number): GroundWork => WORKS[w] ?? 'level';

/** Why a program of a route is written badly as text (rule 2), before any run: `sheetProgramErrors` on the letters of the district. */
export function routeProgramErrors(xml: unknown, letter = ROUTE_LETTER): string[] {
  return sheetProgramErrors(xml, [letter], ROUTE_SHEET, 'il programma del tracciato');
}
