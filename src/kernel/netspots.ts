// The spots of the nets on the sidewalks (T731, C9 of the chain of docs/design/catena-delle-scale.md §§ 6.2, 8.2; docs/design/reti-su-piu-blocchi.md
// § 5.6; ADR-0399): where the kernel puts the furniture of a street, the signs with the names of its streets and lines, the vehicles of its
// parking lane. A spot is a point of a seat: it is born of the geometry, along a strip at a fixed step with an offset from the seed, at the
// corners of a node; what stands on it is a thing of the library made for it, drawn by the seed, nothing always among the choices.
//
// With two tiles of sidewalk the rule is simple: **the tile towards the carriageway is the furniture's, the one towards the wall is of who
// walks**. The three guarantees are the kernel's, never of who writes the universe:
//
// - a spot is never on the carriageway, the rail, a bridge, nor before a door, a gate, the mouth of a lane or a driveway (`fronting`);
// - on the sidewalk a way a body and a half wide stays free (`SPOT_FREE`): only the kerb tile of a sidewalk of two takes a thing, and only a
//   thing that leaves that much (`SPOT_RADIUS`), leaning on the kerb; a sidewalk of one tile takes nothing;
// - every thing put has its origin, as the things of a plan (the kernel's `#k` origins): taken or broken, it stays taken or broken.
//
// Pure: a function of the seat of the place, its doors, the rules of its kinds of net and the seed. The rhythm along a strip is counted on
// the coordinate of the world, so a row of lamps goes on beyond the border of a place, and the two sidewalks of a street are offset by half.

import { hash32, hashStr } from './rng';
import { FRONT_REACH, WAY_NODE, type BankSpot, type SeatGround } from './netseat';
import { NO_WORK } from './seatworks';
import { NET_LIMITS, STRIPS, type SpotPlace, type SpotRule, type StripKind } from './worldnet';

/** How wide the way a spot leaves free on a sidewalk is, in tiles: a body and a half of a person of the world (`PERSON_R` 0.35 of forms.ts). */
export const SPOT_FREE = 1.05;

/** The widest a thing on the kerb tile of a sidewalk of two may be (its radius, in tiles): what leaves `SPOT_FREE` beside it. */
export const SPOT_RADIUS = (2 - SPOT_FREE) / 2;

/** The radius of the body of a model of the library put on a spot without a module (a lamp of the setting): a post. */
export const SPOT_PROP_R = 0.25;

/** What the kernel writes on a thing of the streets (T731, T835): its name and what one reads of it, as the list of the universe says, for who looks at it. */
export interface SpotComp {
  name: string;
  about?: string;
}

/**
 * The words a client reads of a thing of the streets (T835; rule 8f), and it reads them so from the wire: of a `spot` its name and what it is, of a `sign` and
 * a `status` their text; anything else stays home.
 */
export function shownWords(raw: unknown): { name?: string; about?: string; text?: string } {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: { name?: string; about?: string; text?: string } = {};
  for (const [k, most] of [['name', 80], ['about', 300], ['text', 800]] as const) if (typeof o[k] === 'string') out[k] = (o[k] as string).slice(0, most);
  return out;
}

/** Every how many tiles a rule that says none puts a spot along its strip. */
export const SPOT_EVERY = 6;

/** The share of the spots where nothing stands (ADR-0327: «niente» is always among the choices). */
export const SPOT_NOTHING = 0.2;

/** The salts of the draws of the spots. */
export const SPOT_SALTS = { rhythm: 7311, pick: 7312, nothing: 7313, name: 7314, corner: 7315, signal: 7316, post: 7317 } as const;

/**
 * The rules of the spots of a kind of net that says none (the kernel helps without limiting, § 3.7): the signs with the names of the streets
 * at the corners of the nodes, a lamp and something of the library along the kerb, the vehicles in the parking lane, the sign of the line
 * beside a rail, the bollards on the quays of a canal (T741). A rule finds a spot only where the section has its strip: a highroad has no corners of sidewalk, a street no parking lane.
 */
export const DEFAULT_SPOTS: readonly SpotRule[] = [
  { spot: 'corner', name: 'road.sign' },
  { spot: 'kerb', name: 'road.lamp', every: 8 },
  { spot: 'kerb', name: 'road.furniture', every: 11 },
  // What the list of the universe puts along its streets (T835, streetthings.ts): on the verge of a road, only where people live.
  { spot: 'kerb', name: 'road.prop', every: 6 },
  { spot: 'verge', name: 'road.prop', every: 13 },
  { spot: 'parking', name: 'road.parking', every: 4 },
  { spot: 'trackside', name: 'line.sign', every: 18 },
  // The platforms of a stop (T739, `stationSpots` of stations.ts): one of each on every platform, on the row away from the rails.
  { spot: 'platform', name: 'station.shelter' },
  { spot: 'platform', name: 'station.board' },
  { spot: 'platform', name: 'line.sign' },
  { spot: 'platform', name: 'road.lamp' },
  { spot: 'bollard', name: 'canal.bollard', every: 6 },
  // The manholes of a gallery under the ground (T735, netunder.ts): a cover in the street over it, its rungs down to it.
  { spot: 'manhole', name: 'sewer.manhole', every: 9 },
];

/**
 * What a spot asks for, from its place and its name: a sign with the name of a street, one with the name of a line, the board of its runs (T739), a
 * vehicle, a thing; at a crossing the post that says where things are and the signal that says who goes (T835).
 */
export type SpotWhat = 'road' | 'line' | 'board' | 'vehicle' | 'thing' | 'post' | 'signal';

export function spotWhat(place: SpotPlace, name: string): SpotWhat {
  if (place === 'parking' || /\.parking$/.test(name)) return 'vehicle';
  if (/\.board$/.test(name)) return 'board';
  if (/\.sign$/.test(name)) return /^line\./.test(name) ? 'line' : 'road';
  if (/\.signpost$/.test(name)) return 'post';
  if (/\.signal$/.test(name)) return 'signal';
  return 'thing';
}

/** What reaches a crossing, for who furnishes its corners (T835): of its four sides (west, east, north, south) which one walks along, and on which wheels go. */
export interface CrossingArms {
  walk: readonly boolean[];
  drive: readonly boolean[];
}

/**
 * What stands at each corner of a crossing (T835), by its quadrant around the node (0 north-west, 1 north-east, 2 south-west, 3 south-east): the four
 * places around it give the same answer, each for its own. Three ways or more are a crossing: one corner has the **signpost**; where the world has
 * signals (`signal`, the share of its crossings that have them) and wheels cross, two corners have one, across from each other; what is left has the
 * names of the streets, as every corner of a mere turn. Undefined for a quadrant no two ways meet at.
 */
export function cornerWork(seed: number, x: number, y: number, q: number, arms: CrossingArms, signal = 0): 'road.sign' | 'road.signpost' | 'road.signal' | undefined {
  const usable = [0, 1, 2, 3].filter((k) => arms.walk[k & 1 ? 1 : 0] && arms.walk[k & 2 ? 3 : 2]);
  if (!usable.includes(q)) return undefined;
  if (arms.walk.filter(Boolean).length < 3) return 'road.sign';
  const post = usable[hash32(seed | 0, x, y, SPOT_SALTS.corner) % usable.length];
  if (q === post) return 'road.signpost';
  const crossed = (arms.drive[0] || arms.drive[1]) && (arms.drive[2] || arms.drive[3]);
  // Across from the post the names of the streets; beside it, on either hand, a signal: one is seen from every street.
  return crossed && signal > 0 && q !== (post ^ 3) && hash32(seed | 0, x, y, SPOT_SALTS.signal) / 4294967296 < signal ? 'road.signal' : 'road.sign';
}

/** A spot of a seat on a place. */
export interface SeatSpot {
  /** Its tile (row × size + column). */
  tile: number;
  /** The net whose seat it is on, the rule (its name) and the place of the rule. */
  net: string;
  name: string;
  place: SpotPlace;
  /** Towards the carriageway, the rail or the roadway beside it: where a thing on it leans (both at a corner). */
  dx: number;
  dy: number;
  /** The sides of the place whose borders carry the streets it stands by (west, east, north, south: 0-3): one, two at a corner. */
  sides: number[];
}

/** What the spots of a place are read from. */
export interface SpotsInput {
  size: number;
  cx: number;
  cy: number;
  seed: number;
  ground: Pick<SeatGround, 'held' | 'closed' | 'strips' | 'nodes' | 'net' | 'nets' | 'bridges' | 'works' | 'aerial'>;
  /** The rules of the spots of a net (its kind's, or `DEFAULT_SPOTS` where it says none or is not known any more). */
  rules: (net: string) => readonly SpotRule[];
  /** The tiles nothing stands before: the doors of its lots, its gates, its fords, the mouths of its lanes on the seat, the driveways. */
  doors: Iterable<number>;
  /** Whether a tile off the seats is open ground a thing may stand on (T740: the foot of a mast on the land of the place); none: never. */
  open?: (i: number) => boolean;
  /** What the corner of a node has, by the node and the quadrant of the place around it (T835, `cornerWork`), in place of the names of its streets. */
  corner?: (x: number, y: number, q: number) => string | undefined;
}

/** The strips over which a thing leans from a sidewalk: what is not walked along by who goes on foot. */
const CARRIAGE: ReadonlySet<StripKind> = new Set(['roadway', 'track', 'parking', 'channel']);

const DIRS: ReadonlyArray<readonly [number, number]> = [[-1, 0], [1, 0], [0, -1], [0, 1]];

/** The side of a place a direction points to (west, east, north, south). */
const sideOf = (dx: number, dy: number): number => (dx < 0 ? 0 : dx > 0 ? 1 : dy < 0 ? 2 : 3);

/**
 * The tiles of a seat before the doors given (the first guarantee): from each door straight out on the four sides, past at most
 * `FRONT_REACH` tiles of the place, the whole seat it meets and the tiles beside it, up to where the seat ends. A door on the seat (a gate)
 * clears itself too.
 */
export function fronting(size: number, held: ReadonlySet<number>, doors: Iterable<number>): Set<number> {
  const S = size;
  const out = new Set<number>();
  const add = (c: number, r: number) => {
    if (c >= 0 && r >= 0 && c < S && r < S && held.has(r * S + c)) out.add(r * S + c);
  };
  for (const d of doors) {
    if (!Number.isInteger(d) || d < 0 || d >= S * S) continue;
    const c0 = d % S, r0 = Math.floor(d / S);
    add(c0, r0);
    for (const [dx, dy] of DIRS) {
      let before = 0, entered = false;
      for (let k = 1; k <= FRONT_REACH + 2 * NET_LIMITS.half + 1; k++) {
        const c = c0 + dx * k, r = r0 + dy * k;
        if (c < 0 || r < 0 || c >= S || r >= S) break;
        if (held.has(r * S + c)) {
          entered = true;
          add(c, r);
          add(c + dy, r + dx);
          add(c - dy, r - dx);
        } else if (entered || ++before > FRONT_REACH) break;
      }
    }
  }
  return out;
}

/** A tile of a seat a thing may stand on (`standTiles`): the place it is, towards what it leans, the sides whose streets it stands by. */
export interface SpotTile {
  place: SpotPlace;
  dx: number;
  dy: number;
  sides: number[];
}

/**
 * The tiles of the seats of a place things may stand on (T731; whole since T835: a thing two or three tiles long takes some in a row), each with the
 * place it is: what `seatSpots` draws its spots among. The guarantees are here: never on a bridge, before a door, on what is not walked, and on a
 * sidewalk only the kerb tile of two, or the inner corner of a node.
 */
export function standTiles(input: Pick<SpotsInput, 'size' | 'ground' | 'doors'>, clear: ReadonlySet<number> = fronting(input.size, input.ground.held, input.doors)): Map<number, SpotTile> {
  const { size: S, ground } = input;
  const stripAt = (c: number, r: number): StripKind | undefined => {
    if (c < 0 || r < 0 || c >= S || r >= S) return undefined;
    const i = r * S + c;
    return ground.held.has(i) && ground.strips[i] ? STRIPS[ground.strips[i] - 1] : undefined;
  };
  const bridges = new Set(ground.bridges);
  const out = new Map<number, SpotTile>();
  for (let i = 0; i < S * S; i++) {
    if (!ground.held.has(i) || ground.closed.has(i) || clear.has(i) || bridges.has(i) || !ground.net[i]) continue;
    // Nothing stands on a way of the field (T744): its strips run askew of the tiles, and a kerb there is no row of them.
    if (ground.nodes[i] === WAY_NODE) continue;
    const strip = stripAt(i % S, Math.floor(i / S));
    if (!strip) continue;
    const c = i % S, r = Math.floor(i / S);
    const toward = DIRS.filter(([dx, dy]) => {
      const k = stripAt(c + dx, r + dy);
      return k !== undefined && CARRIAGE.has(k);
    });
    const node = ground.nodes[i] !== 0;
    if (strip === 'sidewalk' || strip === 'platform' || (strip === 'verge' && node)) {
      if (node) {
        // The inner corner of the sidewalk of a node, or of the verges of two roads (T835): the carriageway on two sides at a right angle.
        const h = toward.find(([x]) => x !== 0), v = toward.find(([, y]) => y !== 0);
        if (h && v && strip !== 'platform') out.set(i, { place: 'corner', dx: h[0], dy: v[1], sides: [sideOf(h[0], 0), sideOf(0, v[1])] });
      } else if (toward.length === 1) {
        // The kerb tile of a sidewalk of two: the tile behind it is of the same strip, free for who walks.
        const [x, y] = toward[0];
        const behind = stripAt(c - x, r - y);
        if (behind === strip && !ground.closed.has((r - y) * S + c - x)) {
          // The quay of a canal (T741): its bollard, where a boat makes fast by the water. The row of a platform beside the rails takes
          // nothing (T739): one waits there, and gets on; its spots are on the row behind (`stationSpots`).
          if (strip === 'platform' && stripAt(c + x, r + y) !== 'channel') continue;
          out.set(i, { place: strip === 'platform' ? 'bollard' : 'kerb', dx: x, dy: y, sides: [sideOf(x, y)] });
        }
      }
    } else if (strip === 'verge' && toward.length === 1) {
      const [x, y] = toward[0];
      out.set(i, { place: stripAt(c + x, r + y) === 'track' ? 'trackside' : 'verge', dx: x, dy: y, sides: [sideOf(x, y)] });
    } else if (strip === 'parking' && !node) {
      // The parking lane: along the roadway beside it.
      const road = DIRS.find(([x, y]) => stripAt(c + x, r + y) === 'roadway');
      if (road) out.set(i, { place: 'parking', dx: road[0], dy: road[1], sides: [sideOf(road[0], road[1])] });
    }
  }
  return out;
}

/**
 * The spots of the seats on a place (`SeatSpot`), in the order of their tiles: on the kerb tile of a sidewalk (or a quay) of two, at the
 * inner corner of the sidewalk of a node, on a verge, on the parking lane; each the first rule of its net that takes it, at the rule's step on
 * the coordinate of the world (the opposite sidewalk half a step on). Never on a bridge, never before a door, never where a body could not
 * pass beside: a sidewalk of one tile takes none.
 */
export function seatSpots(input: SpotsInput): SeatSpot[] {
  const { size: S, cx, cy, seed, ground } = input;
  const clear = fronting(S, ground.held, input.doors);
  const bridges = new Set(ground.bridges);
  const out: SeatSpot[] = [];
  const ruled = new Map<string, readonly SpotRule[]>();
  const stand = standTiles(input, clear);
  // The way of a turn is a stair of tiles, and each step an inner corner (T835): a node has one corner a quadrant, the nearest to it, not a sign a step.
  const corners = new Map<string, { i: number; d: number }>();
  for (const [i, { place, dx, dy }] of stand)
    if (place === 'corner') {
      const d = Math.abs((dx > 0 ? S - 1 : 0) - (i % S)) + Math.abs((dy > 0 ? S - 1 : 0) - Math.floor(i / S));
      if (d < (corners.get(`${dx},${dy}`)?.d ?? Infinity)) corners.set(`${dx},${dy}`, { i, d });
    }
  for (const [i, { place, dx, dy, sides }] of stand) {
    if (place === 'corner' && corners.get(`${dx},${dy}`)!.i !== i) continue;
    const c = i % S, r = Math.floor(i / S);
    const net = ground.nets[ground.net[i] - 1];
    if (net === undefined) continue;
    let rules = ruled.get(net);
    if (!rules) ruled.set(net, (rules = input.rules(net)));
    // The coordinate of the world along the strip, and which of the two sides of the street it is (half a step between them).
    const along = dy !== 0 && dx === 0 ? cx * S + c : dx !== 0 && dy === 0 ? cy * S + r : 0;
    const far = dx + dy > 0 ? 1 : 0;
    for (const rule of rules) {
      if (!placeTakes(rule.spot, place)) continue;
      let name = rule.name;
      if (place !== 'corner') {
        const every = rule.every ?? SPOT_EVERY;
        const off = hash32(seed | 0, hashStr(net), hashStr(rule.name), SPOT_SALTS.rhythm) % every;
        if ((((along + off + far * (every >> 1)) % every) + every) % every !== 0) continue;
        // The corner of a node the place is a quarter of: which it is, by where the carriageway lies.
      } else if (rule.name === 'road.sign' && input.corner) name = input.corner(cx + (dx > 0 ? 1 : 0), cy + (dy > 0 ? 1 : 0), (dx > 0 ? 0 : 1) + (dy > 0 ? 0 : 2)) ?? name;
      out.push({ tile: i, net, name, place, dx, dy, sides });
      break;
    }
  }
  return [...out, ...poleSpots(input, clear, bridges)];
}

/**
 * The spots at the foot of the masts of the nets over the ground (T740, `pole`): the mouth of a tube, the box of a line. Beside a mast along
 * the border it stands by (the tile before it, then the one after), on the side of the place the border names (its west or north side), on the kerb where a seat on the ground holds it (a strip one furnishes,
 * never before a door) or on open ground of the place (`open`), leaning on the mast. Of the masts of a net, the first of every `every` tiles
 * of the world (the rule's, `SPOT_EVERY` where it says none), from an offset of the seed.
 */
function poleSpots(input: SpotsInput, clear: ReadonlySet<number>, bridges: ReadonlySet<number>): SeatSpot[] {
  const { size: S, cx, cy, seed, ground } = input;
  const w = ground.works, aerial = ground.aerial;
  if (!w?.masts || !aerial) return [];
  const out: SeatSpot[] = [];
  const taken = new Set<number>();
  const free = (c: number, r: number): boolean => {
    if (c < 0 || r < 0 || c >= S || r >= S) return false;
    const i = r * S + c;
    if (taken.has(i) || clear.has(i) || bridges.has(i) || ground.closed.has(i)) return false;
    if (ground.held.has(i)) return !!ground.strips[i] && !ground.nodes[i] && STRIPS[ground.strips[i] - 1] !== undefined && ['sidewalk', 'platform', 'verge'].includes(STRIPS[ground.strips[i] - 1]);
    return !!input.open?.(i);
  };
  for (let i = 0; i < S * S; i++) {
    if (w.mast[i] === NO_WORK || !aerial.net[i]) continue;
    const net = ground.nets[aerial.net[i] - 1];
    if (net === undefined) continue;
    const rule = input.rules(net).find((r) => r.spot === 'pole');
    if (!rule) continue;
    const c = i % S, r = Math.floor(i / S);
    // The border it stands by: the nearest; along it the coordinate of the world. A spot on one side of it only, that of the place the
    // border names (its west or its north side): a gantry has one foot that takes a thing, not two facing each other across the way.
    const ew = Math.min(c, S - 1 - c) <= Math.min(r, S - 1 - r);
    if (ew ? c > S - 1 - c : r > S - 1 - r) continue;
    const along = ew ? cy * S + r : cx * S + c;
    const every = Math.max(1, rule.every ?? SPOT_EVERY), step = Math.max(1, aerial.every[net] ?? 1);
    const off = hash32(seed | 0, hashStr(net), hashStr(rule.name), SPOT_SALTS.rhythm) % every;
    if (Math.floor((along + off) / every) === Math.floor((along - step + off) / every)) continue;
    for (const d of [-1, 1]) {
      const [tc, tr] = ew ? [c, r + d] : [c + d, r];
      if (!free(tc, tr)) continue;
      const tile = tr * S + tc;
      taken.add(tile);
      out.push({ tile, net, name: rule.name, place: 'pole', dx: ew ? 0 : -d, dy: ew ? -d : 0, sides: [] });
      break;
    }
  }
  return out;
}

/**
 * The spots of the bank of a place as spots of its seats (T761, unifying T707 and T731): of each `BankSpot` the seat kept (`SeatGround.spots`,
 * `bankSpots`), a spot leaning towards the water it faces, with the guarantees of the sidewalks: never on a bridge nor before a door, and only
 * where the tile behind it (away from the water) is of the seat and walked, so a thing of `SPOT_RADIUS` leaves `SPOT_FREE` to who walks the
 * bank. No street gives it a name (`sides` empty).
 */
export function bankSeatSpots(input: { size: number; ground: Pick<SeatGround, 'held' | 'closed' | 'bridges' | 'spots'>; doors: Iterable<number> }): SeatSpot[] {
  const { size: S, ground } = input;
  if (!ground.spots?.length) return [];
  const clear = fronting(S, ground.held, input.doors);
  const bridges = new Set(ground.bridges);
  const out: SeatSpot[] = [];
  for (const b of ground.spots as readonly BankSpot[]) {
    const dir = DIRS[b.facing];
    if (!dir || !Number.isInteger(b.i) || b.i < 0 || b.i >= S * S) continue;
    const [dx, dy] = dir;
    const c = b.i % S, r = Math.floor(b.i / S), bc = c - dx, br = r - dy;
    if (!ground.held.has(b.i) || ground.closed.has(b.i) || clear.has(b.i) || bridges.has(b.i)) continue;
    if (bc < 0 || br < 0 || bc >= S || br >= S || !ground.held.has(br * S + bc) || ground.closed.has(br * S + bc)) continue;
    out.push({ tile: b.i, net: b.net, name: b.name, place: b.spot, dx, dy, sides: [] });
  }
  return out;
}

/** Whether a rule of a place takes a spot of another: the sidewalk is the kerb of a sidewalk of two (its other tile is never furnished). */
function placeTakes(rule: SpotPlace, spot: SpotPlace): boolean {
  return rule === spot || (rule === 'sidewalk' && spot === 'kerb');
}

/**
 * Where a thing of radius `r` stands on its spot, in tiles of the place: the middle of the tile, leaning towards the carriageway as far as the
 * kerb lets it (never beyond its tile), so the way behind it is as wide as it can be. And its turn: along the street (a quarter at a corner).
 */
export function spotPoint(s: Pick<SeatSpot, 'tile' | 'dx' | 'dy'>, size: number, r: number): { x: number; y: number; yaw: number } {
  const lean = Math.max(0, Math.min(0.5, 0.5 - Math.max(0, r) - 0.02));
  const x = (s.tile % size) + 0.5 + s.dx * lean, y = Math.floor(s.tile / size) + 0.5 + s.dy * lean;
  const yaw = s.dx !== 0 && s.dy !== 0 ? -Math.PI / 4 : s.dx !== 0 ? -Math.PI / 2 : 0;
  return { x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000, yaw };
}

/**
 * The free way a thing of radius `r` on its spot leaves on a sidewalk of two, in tiles: what the second guarantee holds above `SPOT_FREE`.
 * At a corner the way goes round it on the two tiles behind.
 */
export const spotFree = (r: number): number => 2 - 2 * Math.max(0, r);

/** A thing a plan put on a spot (`ChunkPlan.spots`): of a module of the library, or of a model of it (a lamp of the setting), where it stands. */
export interface PlanSpot {
  /** The tile of its spot, and its point in tiles of the place (leaning on the kerb). */
  tile: number;
  x: number;
  y: number;
  yaw: number;
  /** The name of its spot (`road.lamp`). */
  name: string;
  module?: string;
  model?: string;
  /** What is written on it: the name of a street or of a line, from the reserve. */
  sign?: string;
}

/** The most spots a plan keeps. */
export const MAX_PLAN_SPOTS = 96;

const SPOT_NAME_RE = /^[a-z][a-z0-9-]{0,19}(\.[a-z][a-z0-9-]{0,19}){0,2}$/;
const ID_RE = /^[\w.-]{1,80}$/u;

/** The spots of a plan read without trusting them (a plan is a file of the universe): what does not hold is left out. */
export function readPlanSpots(raw: unknown, size: number): PlanSpot[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: PlanSpot[] = [];
  for (const s of raw.slice(0, MAX_PLAN_SPOTS)) {
    if (!s || typeof s !== 'object') continue;
    const o = s as Record<string, unknown>;
    const tile = o.tile, x = o.x, y = o.y;
    if (typeof tile !== 'number' || !Number.isInteger(tile) || tile < 0 || tile >= size * size) continue;
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x - ((tile % size) + 0.5)) > 0.5 || Math.abs(y - (Math.floor(tile / size) + 0.5)) > 0.5) continue;
    if (typeof o.name !== 'string' || !SPOT_NAME_RE.test(o.name)) continue;
    const module = typeof o.module === 'string' && ID_RE.test(o.module) ? o.module : undefined;
    const model = typeof o.model === 'string' && ID_RE.test(o.model) ? o.model : undefined;
    if (!module && !model) continue;
    const yaw = typeof o.yaw === 'number' && Number.isFinite(o.yaw) ? Math.max(-Math.PI, Math.min(Math.PI, o.yaw)) : 0;
    const sign = typeof o.sign === 'string' ? o.sign.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 100) : undefined;
    out.push({ tile, x, y, yaw, name: o.name, ...(module ? { module } : { model: model! }), ...(sign ? { sign } : {}) });
  }
  return out;
}

/** Why the spots a thing of the library says it is made for are written badly (the validator's, rule 2). */
export function spotNamesErrors(raw: unknown, kind?: string): string[] {
  if (!Array.isArray(raw) || !raw.length || raw.length > 4 || raw.some((s) => typeof s !== 'string' || !SPOT_NAME_RE.test(s))) return ['spot: da 1 a 4 nomi di posti delle reti (road.lamp, road.hydrant, line.sign)'];
  if (kind !== undefined && kind !== 'entity') return ['spot vale solo per le cose che stanno nel mondo (kind entity)'];
  return [];
}
