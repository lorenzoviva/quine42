// Where the people go and how they get there (T327, ADR-0166; T245b, T281, T299): the spot of a routine step in their place (a bed,
// a field, the square), the nearest tile of a terrain, and the next point of the way for `world.path`, with the ways kept for a while.
// Part of `npc/`: the facade (`index.ts`) owns it; it reads the world only through the port (`host.ts`).

import type { Id } from '../ecs';
import type { Identity } from '../agents/content';
import { clash, type WorldSeat } from '../posture';
import { hashStr } from '../rng';
import { hasStem, SEED_SOCIETY } from '../societydata';
import type { TerrainDef } from '../types';
import { Bedding, DOOR_CLEAR, pickSpot, type Spot } from './bedding';
import type { NpcHost, NpcPlace } from './host';
import { SEATED } from './rests';
import { HouseWays, type HouseBox, type Point } from './houses';
import { findRouteSteps, RouteCache, ROUTE_AHEAD, ROUTE_BODY, ROUTE_NEAR, ROUTE_NODES, ROUTE_PROBES, ROUTE_WAIT, type Cell, type Doorway, type RouteOutcome, type RouteStats, type StepTest, type ThroughTest } from './route';
import type { Activity } from './society';

/** How far a bed may be from a point one stands on in a home to be of that home (T819, tiles): the body beside it, never the room beyond the wall. */
const HOME_REACH = 0.9;
/**
 * How far aside of the middle of its tiles a way looks for a doorway (T807, tiles), and how many tiles on: a way goes from the middle of a tile to the
 * next, and the doors of the houses stand where their walls do, on the edge between two tiles or a quarter off, in a wall up to a tile thick.
 */
const ASIDE = [0.5, -0.5, 0.25, -0.25] as const;
const ASIDE_FAR = 2;
/** How long the ground of a house is kept (ticks): a chest put in it, one taken away, is seen after a while. */
const HOUSE_TTL = 1200;
/** How near the points of a way into a house one looks for them in sight (tiles). */
const HOUSE_NEAR = 8;
/** Out of line with a doorway by less than this one goes toward it already, coming into line on the way (tiles). */
const ASIDE_LINE = 0.2;
/** Direct A* horizon (tiles) and farthest distance for chunk-quantized intermediate waypoints (T810). */
const ROUTE_MAX = 60;
const ROUTE_FAR = 180;
/** Crossing-waypoint fallback when direct A* exhausts its node cap around a river bend (T821). */
const CROSSING_REACH = 80;
const CROSSING_MAX = 8;
const CROSSING_NODES = 2500;
const CROSSING_DEDUP = 4;
const WAYPOINT_LEGS = [36, 26, 44, 18] as const;
const WAYPOINT_LATS = [0, 6, -6, 12, -12, 18, -18] as const;
const WAYPOINT_SPIRAL: ReadonlyArray<readonly [number, number]> = Array.from({ length: 49 }, (_, i): [number, number] => [(i % 7) - 3, Math.floor(i / 7) - 3]).sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** The tiles around one, the nearest first, two away at most. */
const around = ([c, r]: Cell): Cell[] => AROUND.map(([dc, dr]): Cell => [c + dc, r + dr]);
const AROUND = Array.from({ length: 25 }, (_, i): Cell => [(i % 5) - 2, Math.floor(i / 5) - 2]).filter(([c, r]) => c || r).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
/** The direction of a point as one at least `ROUTE_AHEAD` away: the walker asks again at every tick, from wherever it got to. */
const ahead = (x: number, y: number, to: { x: number; y: number }): { x: number; y: number } => {
  const k = Math.max(1, ROUTE_AHEAD / Math.max(1e-6, Math.hypot(to.x - x, to.y - y)));
  return { x: x + (to.x - x) * k, y: y + (to.y - y) * k };
};

/** A search that goes to its end at once. */
const always = () => true;

/** What a place to sleep asks of who somebody is (T830): an animal lies beside its people, two who live together share a bed. */
export interface Household {
  animal(id: Id): boolean;
  /** Whose animal it is, or who it is bound to, those in the world now, the first first. */
  peopleOf(identity: Identity): Id[];
  /** Whether two share their home and their bed (a couple). */
  couple(a: Identity | undefined, b: Identity | undefined): boolean;
}

/** Whether a name says a bed, by its words, one or many («bed», «beds»): not a motorbike on its stand («cavalletto», T830). */
const namesBed = (text: string, beds: readonly string[]): boolean => text.toLowerCase().split(/[^\p{L}]+/u).some((w) => beds.some((b) => w.startsWith(b) && w.length <= b.length + 1));

/** Where one stands beside a bed (tiles from its middle), the first side first. */
const BEDSIDES = [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9], [0.75, 0], [-0.75, 0], [0, 0.75], [0, -0.75]] as const;
/** How far the side of a bed, or of a chair, may be from a point of the floor of the home (tiles). */
const BEDSIDE_FLOOR = 0.5;
/** How far a seat is from the point of the floor one goes to it from (T832, tiles), and how far apart two mattresses are, one over the other. */
const BY_SEAT = 1.1;
const BUNK = 0.3;

export class Places {
  constructor(
    private readonly host: NpcHost,
    private readonly household?: Household,
  ) {}

  /** Who sleeps where (T830). */
  private readonly bedding = new Bedding();

  /** Whose place at home was chosen before their house could be seen (T830: the form of a complex takes minutes): it is to be chosen again. */
  private readonly unhoused = new Set<Id>();
  waitsForHome(id: Id): boolean {
    return this.unhoused.has(id);
  }

  /** Whether a point is in a doorway or before one (T830): nobody settles there. A little nearer than where one lies down: one stops a step short of it. */
  atDoor(x: number, y: number): boolean {
    return (this.host.doorDistance?.(x, y) ?? Infinity) < DOOR_CLEAR - 0.3;
  }

  /** Where one lies who got no farther than a doorway (T830: an animal whose door is shut, a bed nobody reaches): beside, where they walk to as the doors are now. */
  aside(id: Id): Spot | undefined {
    const { host } = this;
    const p = host.ecs.get(id, 'pos'), r = Math.min(0.5, Math.max(0.1, host.ecs.get(id, 'body')?.r ?? ROUTE_BODY));
    const goes = (x: number, y: number) => {
      const n = Math.ceil(Math.hypot(x - p.x, y - p.y) / 0.2);
      for (let i = 1; i <= n; i++) if (!host.free(p.x + ((x - p.x) * i) / n, p.y + ((y - p.y) * i) / n, r, p.z)) return false;
      return true;
    };
    const points: Spot[] = [];
    for (let dy = -3; dy <= 3; dy += 0.5) for (let dx = -3; dx <= 3; dx += 0.5) if (Math.hypot(dx, dy) >= 0.5 && goes(p.x + dx, p.y + dy)) points.push({ x: p.x + dx, y: p.y + dy });
    const ground = { free: (x: number, y: number) => host.free(x, y, r, p.z), door: (x: number, y: number) => host.doorDistance?.(x, y) ?? Infinity };
    const spot = pickSpot(points, ground, this.bedding.others(id, (e) => host.ecs.alive.has(e)), 0, { x: p.x, y: p.y });
    return spot && this.bedding.take(id, { ...spot, astray: true });
  }

  /** The bed one has at home, if any (T832). */
  bedOf(id: Id): Id | undefined {
    return this.bedding.of(id)?.bed;
  }

  /** Whose seat at home each goes to (T832): two do not go to one chair, nor one to the chair under the knees of another. */
  private readonly claims = new Map<Id, { key: string; seat: WorldSeat }>();

  /** Whether the place somebody was last given is beside a seat that is theirs (T832): they go up to it, as to a bed. */
  hasSeat(id: Id): boolean {
    return this.claims.has(id);
  }

  /**
   * Where one goes at home to eat, to read, to chat (T832): a point of its floor beside a free seat nobody else of them goes to, the seats of a table together; never a
   * bed, never before a door. Undefined in a home without one.
   */
  private bySeat(id: Id, points: readonly Spot[]): Spot | undefined {
    const { host } = this;
    if (!host.seatsNear || !points.length) return undefined;
    const [x0, x1, y0, y1] = points.reduce(([a, b, c, d], p) => [Math.min(a, p.x), Math.max(b, p.x), Math.min(c, p.y), Math.max(d, p.y)], [Infinity, -Infinity, Infinity, -Infinity]);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const seats = [...host.seatsNear(cx, cy, host.floorAt(points[0].x, points[0].y), Math.hypot(x1 - x0, y1 - y0) / 2 + BY_SEAT, 'sit', id)].filter((s) => !s.bed).sort((a, b) => a.id - b.id || a.seat.n - b.seat.n);
    const first = seats[0];
    if (!first) return undefined;
    // From the first of them on, whoever asks: a household sits at one table.
    seats.sort((a, b) => Math.hypot(a.seat.x - first.seat.x, a.seat.y - first.seat.y) - Math.hypot(b.seat.x - first.seat.x, b.seat.y - first.seat.y));
    for (const e of this.claims.keys()) if (!host.ecs.alive.has(e)) this.claims.delete(e);
    const theirs = [...this.claims].filter(([e]) => e !== id).map(([, c]) => c);
    // Where one gets on it from: a step from the floor one walks at home, with nothing between; as far as the points say, where nobody else can.
    const z = host.floorAt(points[0].x, points[0].y);
    const goes = (p: Spot) =>
      points.some((q) => {
        const d = Math.hypot(p.x - q.x, p.y - q.y), n = Math.ceil(d / 0.12);
        if (d >= BEDSIDE_FLOOR) return false;
        for (let i = 1; i < n; i++) if (!host.freeAsWay(q.x + ((p.x - q.x) * i) / n, q.y + ((p.y - q.y) * i) / n, ROUTE_BODY, z)) return false;
        return true;
      });
    const nearest = (s: WorldSeat, ok: (p: Spot) => boolean) =>
      points.filter((p) => Math.hypot(p.x - s.x, p.y - s.y) <= BY_SEAT && ok(p)).sort((p, q) => Math.hypot(p.x - s.x, p.y - s.y) - Math.hypot(q.x - s.x, q.y - s.y))[0];
    // By a doorway only for want of another: one steps there to sit down, and does not stay.
    for (const ok of [(p: Spot) => !this.atDoor(p.x, p.y), () => true])
      for (const s of seats) {
        const key = `${s.id}#${s.seat.n}`;
        if (theirs.some((c) => c.key === key || clash(c.seat, s.seat))) continue;
        const at = host.standBy ? host.standBy(id, s.id, s.seat.n, (p) => ok(p) && goes(p)) : nearest(s.seat, ok);
        if (!at) continue;
        this.claims.set(id, { key, seat: s.seat });
        return { x: at.x, y: at.y };
      }
    return undefined;
  }

  /** Whether one sleeps where their way ended, not at home (T830). */
  sleepsAstray(id: Id): boolean {
    return this.bedding.of(id)?.astray === true;
  }

  /**
   * The place of one who sleeps on a floor (T830, `bedding.ts`): the one they had, else along a wall, away from the doors, the passages and the others; an
   * animal beside its people. `doors`: the tiles of the doors, for a house that cannot be seen yet (`soft`).
   */
  private lieDown(id: Id, identity: Identity, points: readonly Spot[], seed: number, doors: readonly Spot[] = [], soft = false): Spot {
    const { host } = this;
    const kept = this.bedding.kept(id, points);
    if (kept && !this.household?.animal(id)) return kept;
    let beside: Spot | undefined;
    if (this.household?.animal(id)) {
      const near = (s: Spot | undefined) => (s && points.some((p) => Math.hypot(p.x - s.x, p.y - s.y) < 2) ? s : undefined);
      for (const who of this.household.peopleOf(identity)) {
        // Where they lie, chosen first: the animal may be asked before them.
        const theirs = host.ecs.get(who, 'identity') as Identity | undefined;
        beside = theirs && !this.household.animal(who) ? near(this.bedding.of(who) ?? this.placeFor(who, theirs, 'home', 'sleep')) : undefined;
        if (beside) break;
      }
      // Its people lie elsewhere than when it chose: beside them again.
      if (kept && (!beside || Math.hypot(kept.x - beside.x, kept.y - beside.y) < 1.5)) return kept;
    }
    const r = Math.min(0.5, Math.max(0.1, host.ecs.get(id, 'body')?.r ?? ROUTE_BODY));
    const ground = {
      free: (x: number, y: number) => host.freeAsWay(x, y, r),
      door: (x: number, y: number) => doors.reduce((d, q) => Math.min(d, Math.hypot(q.x - x, q.y - y)), host.doorDistance?.(x, y) ?? Infinity),
      // Within the tests of the tick: a house nobody has walked yet is walked for one alone, the others take the point as it is.
      reached: (x: number, y: number) => {
        const box = host.houseAt(x, y);
        return !box || this.wayOut(box, x, y, r, true, host.floorAt(x, y)) !== undefined;
      },
    };
    const spot = pickSpot(points, ground, this.bedding.others(id, (e) => host.ecs.alive.has(e)), seed, beside)!;
    return this.bedding.take(id, { x: spot.x, y: spot.y, ...(soft ? { soft } : {}) });
  }

  /** The point of a floor one stands at in a house (T807), or the next that is not before a door (T830). */
  private offDoors(points: readonly Spot[], k: number): Spot {
    const at = (i: number) => points[(k + i) % points.length];
    for (let i = 0; i < Math.min(24, points.length); i++) if (!this.atDoor(at(i).x, at(i).y)) return at(i);
    return at(0);
  }

  /** The bed of one, among those of their home (T830): the one they had, else the first nobody has from theirs on; a couple has one, a side each. */
  private bedFor(id: Id, identity: Identity, beds: readonly Id[], seed: number, floor?: readonly Spot[]): Spot | undefined {
    const { ecs } = this.host;
    const others = this.bedding.others(id, (e) => ecs.alive.has(e));
    const had = this.bedding.of(id)?.bed;
    const order = [...beds.slice(seed % beds.length), ...beds.slice(0, seed % beds.length)];
    const holder = (bed: Id) => others.filter((o) => o.bed === bed);
    // How many lie in it (T832), as its mattresses say: one over the other they are as many beds, whoever they are of; side by side, one for a couple. A bed whose form
    // is not there yet is one, and room for two.
    const lying = (bed: Id) => this.host.seatsAt?.(bed).filter((s) => s.posture === 'lie') ?? [];
    const bunks = (bed: Id) => lying(bed).reduce((zs: number[], s) => (zs.some((z) => Math.abs(z - s.z) < BUNK) ? zs : [...zs, s.z]), []).length;
    // The side one stands at: free, on the floor of the home where that is known, not in a doorway if there is another. A bed with none is nobody's: it stands behind a wall.
    const side = (bed: Id): Spot | undefined => {
      const p = ecs.get(bed, 'pos'), z = this.host.floorAt(p.x, p.y, ecs.get(id, 'pos').z);
      const sides = BEDSIDES.map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy })).filter(
        (s) => (!floor || floor.some((q) => Math.hypot(q.x - s.x, q.y - s.y) < BEDSIDE_FLOOR)) && this.host.freeAsWay(s.x, s.y, ROUTE_BODY, z),
      );
      const own = holder(bed), clear = (s: Spot) => !this.atDoor(s.x, s.y);
      const best = sides.find((s) => clear(s) && !own.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < 0.3));
      // Who has a mattress of it (T832) only goes by its side, before a doorway or where the other of the two goes; who would lie beside it would be in the way.
      return best ?? (lying(bed).length > own.length ? (sides.find(clear) ?? sides[0]) : undefined);
    };
    const shared = order.filter((b) => holder(b).length === 1 && lying(b).length !== 1 && this.household?.couple(ecs.get(holder(b)[0].id, 'identity'), identity));
    const free = order.filter((b) => holder(b).length < Math.max(1, bunks(b))).sort((a, b) => Number(b === had) - Number(a === had));
    for (const bed of [...shared, ...free]) {
      const at = side(bed);
      if (at) return this.bedding.take(id, { ...at, bed });
    }
    return undefined;
  }

  /** The ways found go: the ground under them changed (a place laid, left, a tile changed). */
  forgetWays(): void {
    this.routes.clear();
  }

  /** Pathfinding counters since boot (T821, for benches and tests). */
  routeStats(): RouteStats {
    return { ...this.routes.stats };
  }

  private routes = new RouteCache();
  /** The ground of the small houses, for the ways in and out of them (T807, `houses.ts`), by house and body; and the ways, by the point they are of. */
  private houses = new Map<string, { at: number; ways: HouseWays; out: Map<string, Point[] | undefined> }>();
  /** The tests of tiles and steps the searches of this tick may still make (T658, `ROUTE_PROBES`), and the tick they are of. */
  private probes = 0;
  private probesTick = -1;
  /** Whether a search may go on in this tick. */
  private readonly go = (): boolean => {
    if (this.probesTick !== this.host.ticks) {
      this.probesTick = this.host.ticks;
      this.probes = ROUTE_PROBES;
    }
    return this.probes > 0;
  };
  /** `free` for a way (every door open, T726: who walks there opens it), counted against the tests of the tick. */
  private probe(x: number, y: number, r: number, z?: number): boolean {
    this.probes--;
    return this.host.freeAsWay(x, y, r, z);
  }

  /**
   * Where a routine step happens: home (a lot of their place), work, the square — and for what
   * they do, the right spot: a bed to sleep, a field to hoe, a bank to fish, a wood to cut.
   */
  placeFor(id: Id, identity: Identity, where: string, activity?: Activity): { x: number; y: number } | undefined {
    if (where === 'about' && !activity) return undefined;
    this.claims.delete(id);
    const homing = where === 'home' || activity === 'sleep';
    if (homing) this.unhoused.delete(id);
    if (this.unhoused.size > 200) for (const e of this.unhoused) if (!this.host.ecs.alive.has(e)) this.unhoused.delete(e);
    const S = this.host.config.chunkSize;
    const key: string | undefined = this.host.ecs.get(id, 'chunk')?.key;
    const p = this.host.ecs.get(id, 'pos');
    const ch = (key ? this.host.chunks.get(key) : undefined) ?? this.host.chunkAt(p.x, p.y);
    if (!ch || ch.stage !== 'planned') return undefined;
    const h = hashStr(identity.name);
    // Home and bed are those of whom they live with (T245i: a spouse who moved in).
    const hh = identity.livesWith ? hashStr(identity.livesWith) : h;
    // The home of their household (T819), where the plan of their place says it: a lot, or one of the dwellings of a complex; a spouse who moved in has
    // the other's.
    const own = this.host.homeOf?.((identity.livesWith ? this.host.originOf?.(identity.livesWith) : undefined) ?? this.host.ecs.get(id, 'origin')?.key);
    const tile = (i: number) => ({ x: ch.cx * S + (i % S) + 0.5, y: ch.cy * S + Math.floor(i / S) + 0.5 });
    const free = (i: number) => !this.host.palette[ch.tiles[i]]?.solid;
    const onFootTile = (i: number) => this.host.tileOnFoot?.(ch, i) !== false;
    // Nobody settles where wheels go (T839), to read or to talk in the middle of a road, as long as there is anywhere else.
    const offRoad = (i: number) => onFootTile(i) && this.host.wheelsGo?.(ch, i) !== true;
    const onFootLot = (lotIndex: number) => this.host.lotOnFoot?.(ch, lotIndex) !== false;
    const around = (i: number, pred: (t: TerrainDef | undefined) => boolean) => [i - 1, i + 1, i - S, i + S].some((n) => n >= 0 && n < S * S && pred(this.host.palette[ch.tiles[n]]));
    const pickTile = (pred: (i: number) => boolean) => {
      const list: number[] = [];
      for (let i = 0; i < S * S; i++) if (free(i) && offRoad(i) && pred(i)) list.push(i);
      if (!list.length) for (let i = 0; i < S * S; i++) if (free(i) && onFootTile(i) && pred(i)) list.push(i);
      if (!list.length) for (let i = 0; i < S * S; i++) if (free(i) && pred(i)) list.push(i);
      return list.length ? tile(list[h % list.length]) : undefined;
    };
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const placeWords = soc.words.places;
    const asleep = activity === 'sleep';
    /** To sit at supper, with a book, to talk (T832): beside a seat of their home, where it has one. */
    const seated = (points: readonly Spot[]) => (activity && SEATED.has(activity) && where === 'home' ? this.bySeat(id, points) : undefined);
    /** Their house, or any of the place, is not there to be walked yet. */
    const coming = () => {
      const soft = this.host.houseComing?.(ch) === true;
      if (soft) this.unhoused.add(id);
      return soft;
    };
    // An animal has no bed of its own (T830): it lies beside its people.
    if (asleep && !this.household?.animal(id)) {
      const flat = this.host.homePoints(ch, own);
      // Of a household with a home of its own only the beds that are in it (T819): on the floor they walk, in its lot, beside a point of its dwelling.
      const theirs = (e: Id, at: { x: number; y: number; z?: number }, idx: number): boolean => {
        // Not one upstairs, whoever they are (T830): nobody climbs to it, they slept on the floor under it.
        if (typeof at.z === 'number' && this.host.ecs.has(e, 'fitted') && at.z - this.host.floorAt(at.x, at.y, p.z) > 1) return false;
        if (own === undefined) return true;
        return flat ? flat.some((q) => Math.hypot(q.x - at.x, q.y - at.y) <= HOME_REACH) : !!ch.lots[own]?.floor.includes(idx);
      };
      // A bed of their place, always the same one (T810: never inside a house unreachable on foot).
      // The furniture of an interior no module wears (T514) is there too, by its name in the library (T832): the bed of the seed in a world of the Council's.
      const bed = (e: Id): string => {
        const m = this.host.modules.get(this.host.ecs.get(e, 'module')?.id)?.manifest;
        return m ? `${m.name} ${(m.tags ?? []).join(' ')}` : (this.host.ecs.get(e, 'fitted')?.name ?? '');
      };
      const beds = [...this.host.ecs.query('module', 'pos'), ...this.host.ecs.query('fitted', 'pos').filter((e) => !this.host.ecs.has(e, 'module'))].filter((e) => {
        const ep = this.host.ecs.get(e, 'pos');
        if (!namesBed(bed(e), placeWords.beds) || this.host.chunkAt(ep.x, ep.y) !== ch) return false;
        const col = Math.floor(ep.x) - ch.cx * S, row = Math.floor(ep.y) - ch.cy * S;
        const idx = row * S + col;
        return col >= 0 && row >= 0 && col < S && row < S && onFootTile(idx) && theirs(e, ep, idx);
      });
      const side = beds.length ? this.bedFor(id, identity, beds, hh, flat) : undefined;
      if (side) return side;
    }
    if (activity === 'hoe') {
      const field = pickTile((i) => hasStem(this.host.palette[ch.tiles[i]]?.name ?? '', placeWords.fields));
      if (field) return field;
    }
    if (activity === 'fish') {
      const bank = pickTile((i) => around(i, (t) => t?.layer === 'liquid'));
      if (bank) return bank;
    }
    if (activity === 'chop_wood') {
      const edge = pickTile((i) => around(i, (t) => t?.layer === 'vegetation'));
      if (edge) return edge;
    }
    if (where === 'about') return undefined;
    if (where === 'home' || activity === 'sleep' || activity === 'pray' || (where === 'work' && hasStem(identity.job ?? '', placeWords.indoorJobs))) {
      // In a complex (T727): each household of the place lives in its dwelling of the plan, entered from its own door.
      if (where !== 'work') {
        const home = this.host.homePoints(ch, own);
        if (home?.length) return asleep ? this.lieDown(id, identity, home, h) : (seated(home) ?? this.offDoors(home, identity.livesWith ? hh + 1 : h));
      }
      // T810: never assign a resident to live, sleep or work inside a house unreachable on foot.
      const bs = ch.lots.filter((b, idx) => onFootLot(idx) && b.floor.some(free));
      if (bs.length) {
        // The lot of the work is the next one; home is the lot of whom they live with (the same as before when they live alone).
        const k = where !== 'work' && identity.livesWith ? hh + 1 : h;
        // A household's is the one its plan says (T819), the whole family in it.
        const theirs = where !== 'work' && own !== undefined ? bs.find((x) => x === ch.lots[own]) : undefined;
        const b = theirs ?? bs[(where === 'work' ? h + 1 : hh) % bs.length];
        // Home is the floor of the house's model, inside its walls (its lot, until the model is ready).
        const sid = this.host.ecs.query('structure', 'origin').find((e) => this.host.ecs.get(e, 'origin').key === `${ch.key}#s${ch.lots.indexOf(b)}`);
        const inside = sid !== undefined ? this.host.interiorPoints(sid) : [];
        if (inside.length) return asleep ? this.lieDown(id, identity, inside, h) : (seated(inside) ?? this.offDoors(inside, k));
        const floor = b.floor.filter(free);
        const soft = where !== 'work' && sid !== undefined && coming();
        if (asleep) return this.lieDown(id, identity, floor.map(tile), h, b.doors.map(tile), soft);
        return tile(floor[k % floor.length]);
      }
    }
    if (where === 'square') {
      const path = this.host.pathCode();
      const hasPath = !!this.host.palette[path] && ch.tiles.includes(path);
      const centre = (S * S) / 2 + S / 2;
      let best = -1;
      if (hasPath) for (let i = 0; i < S * S; i++) if (offRoad(i) && ch.tiles[i] === path && (best < 0 || Math.abs(i - centre) < Math.abs(best - centre))) best = i;
      if (best < 0) for (let i = 0; i < S * S; i++) if (offRoad(i) && free(i) && (best < 0 || Math.abs(i - centre) < Math.abs(best - centre))) best = i;
      if (best < 0 && hasPath) for (let i = 0; i < S * S; i++) if (onFootTile(i) && ch.tiles[i] === path && (best < 0 || Math.abs(i - centre) < Math.abs(best - centre))) best = i;
      if (best < 0) for (let i = 0; i < S * S; i++) if (onFootTile(i) && free(i) && (best < 0 || Math.abs(i - centre) < Math.abs(best - centre))) best = i;
      if (best < 0) for (let i = 0; i < S * S; i++) if ((hasPath ? ch.tiles[i] === path : free(i)) && (best < 0 || Math.abs(i - centre) < Math.abs(best - centre))) best = i;
      if (best >= 0) return tile(best);
    }
    const soft = homing && coming();
    // Who has no house sleeps outdoors (T830), along a wall if there is one, off the way.
    if (asleep) {
      const path = this.host.pathCode();
      const ground: Spot[] = [];
      for (let i = 0; i < S * S; i++) if (free(i) && offRoad(i) && ch.tiles[i] !== path) ground.push(tile(i));
      if (ground.length) return this.lieDown(id, identity, ground, h, [], soft);
    }
    // Work outdoors (fields, woods, flock): a free spot of their place on the foot network, always the same.
    for (let k = 0; k < 40; k++) {
      const i = (h + k * 7919) % (S * S);
      if (free(i) && offRoad(i)) return tile(i);
    }
    for (let k = 0; k < 40; k++) {
      const i = (h + k * 7919) % (S * S);
      if (free(i) && onFootTile(i)) return tile(i);
    }
    for (let k = 0; k < 40; k++) {
      const i = (h + k * 7919) % (S * S);
      if (free(i)) return tile(i);
    }
    return undefined;
  }

  /**
   * The code of a terrain of the palette by its code, its internal id (T307a: «meadow») or its name in the language of the world
   * («prato»), in this order; undefined when none is.
   */
  tileCodeOf(word: unknown): string | undefined {
    if (typeof word !== 'string' || !word || word === '?') return undefined;
    if (this.host.palette[word]) return word;
    const codes = Object.keys(this.host.palette).filter((c) => c !== '?');
    const low = word.trim().toLowerCase();
    return codes.find((c) => this.host.palette[c].id === word) ?? codes.find((c) => this.host.palette[c].name.toLowerCase() === low);
  }

  /**
   * The centre of the nearest tile of a terrain (code, id or name) within r (at most 24) of a point: the nearest, then the first row, then
   * the first column. Not a tile of a lot (T281): a structure stands there, or will, and the grass under a house is not a pasture.
   */
  findTile(word: string, x: number, y: number, r: number): { x: number; y: number } | undefined {
    const code = this.tileCodeOf(word);
    if (!code || ![x, y].every(Number.isFinite)) return undefined;
    const R = Math.max(0, Math.min(24, Math.floor(Number.isFinite(r) ? r : 8)));
    const c0 = Math.floor(x);
    const r0 = Math.floor(y);
    const S = this.host.config.chunkSize;
    const lotTiles = new Map<NpcPlace, Set<number>>();
    const inLot = (col: number, row: number) => {
      const ch = this.host.chunkAt(col, row);
      if (!ch?.lots.length) return false;
      let tiles = lotTiles.get(ch);
      if (!tiles) lotTiles.set(ch, (tiles = new Set(ch.lots.flatMap((b) => [...b.floor, ...b.walls, ...b.doors]))));
      return tiles.has((row - ch.cy * S) * S + (col - ch.cx * S));
    };
    let best: { x: number; y: number; d: number } | undefined;
    for (let dr = -R; dr <= R; dr++)
      for (let dc = -R; dc <= R; dc++) {
        if (this.host.tileAt(c0 + dc, r0 + dr) !== code || inLot(c0 + dc, r0 + dr)) continue;
        const cx = c0 + dc + 0.5;
        const cy = r0 + dr + 0.5;
        const d = Math.hypot(cx - x, cy - y);
        if (!best || d < best.d - 1e-9) best = { x: cx, y: cy, d };
      }
    return best ? { x: best.x, y: best.y } : undefined;
  }

  /**
   * The next point of the way between two places of the world (carpet space), for a body of half-size `r` (none: a villager's):
   * on a way the cache keeps, the farthest of the next two tiles the body reaches in a straight line from where it is (T299: the
   * step goes where the way goes, it does not cut the corner the way went round), never nearer than `ROUTE_AHEAD` (who walks to it
   * takes it for arrived within a tile and more). `budgeted` (Lua's `world.path`, T658): a way still being looked for when the tests of the tick
   * are spent (`ROUTE_PROBES`) is where the body is: it stands, and the search goes on at the next tick where it got to. Not budgeted (the
   * kernel's own callers), the search goes to its end at once, as ever.
   */
  routeStep(x: number, y: number, tx: number, ty: number, r?: number, budgeted = false, again = true, fromZ?: number): { x: number; y: number } | undefined {
    if (![x, y, tx, ty].every(Number.isFinite)) return undefined;
    const dist = Math.hypot(tx - x, ty - y);
    if (dist > ROUTE_FAR) return undefined;
    const body = Math.min(0.5, Math.max(0.1, typeof r === 'number' && Number.isFinite(r) ? r : ROUTE_BODY));
    const h = this.host;
    // Beyond the single A* horizon (T810: e.g. an animal that strolled > 60 tiles from its home), route via a chunk-quantized intermediate
    // waypoint inside the loaded world unless a cached stitched path (e.g. around a river bend, T821) already covers this tile.
    if (dist > ROUTE_MAX && !this.routes.hasPath([Math.floor(x), Math.floor(y)], [Math.floor(tx), Math.floor(ty)], h.ticks, String(body))) {
      if (h.chunkAt(tx, ty)?.stage !== 'planned') return undefined;
      const S = h.config.chunkSize;
      const ax = (Math.floor(x / S) + 0.5) * S, ay = (Math.floor(y / S) + 0.5) * S;
      const da = Math.hypot(tx - ax, ty - ay);
      const ux = da > 1 ? (tx - ax) / da : (tx - x) / dist;
      const uy = da > 1 ? (ty - ay) / da : (ty - y) / dist;
      const px = -uy, py = ux;
      const now = h.ticks;
      const kind = String(body);
      const stands = (c: number, rr: number) => this.routes.tile(c, rr, kind, now, () => this.probe(c + 0.5, rr + 0.5, body));
      const cands: Array<{ x: number; y: number }> = [];
      const seenCell = new Set<string>();
      for (const leg of WAYPOINT_LEGS) {
        for (const lat of WAYPOINT_LATS) {
          if (cands.length >= 4) break;
          const bx = Math.floor(ax + ux * leg + px * lat);
          const by = Math.floor(ay + uy * leg + py * lat);
          const dFrom = Math.hypot(bx + 0.5 - x, by + 0.5 - y);
          const dTo = Math.hypot(tx - (bx + 0.5), ty - (by + 0.5));
          if (dFrom < 8 || dFrom > ROUTE_MAX - 5 || dTo >= dist - 6) continue;
          if (h.chunkAt(bx, by)?.stage !== 'planned') continue;
          const bucket = `${Math.floor(bx / 6)},${Math.floor(by / 6)}`;
          if (seenCell.has(bucket)) continue;
          for (const [dc, dr] of WAYPOINT_SPIRAL) {
            const c = bx + dc, rr = by + dr;
            if (Math.hypot(c + 0.5 - x, rr + 0.5 - y) > ROUTE_MAX - 2 || Math.hypot(tx - (c + 0.5), ty - (rr + 0.5)) >= dist - 4) continue;
            if (h.chunkAt(c, rr)?.stage !== 'planned') continue;
            if (budgeted && !this.go()) return { x, y };
            if (!stands(c, rr)) continue;
            seenCell.add(bucket);
            cands.push({ x: c + 0.5, y: rr + 0.5 });
            break;
          }
        }
        if (cands.length >= 4) break;
      }
      for (const w of cands) {
        const step = this.routeStep(x, y, w.x, w.y, r, budgeted, again, fromZ);
        if (step) return step;
      }
      // If geometric waypoints all failed (e.g. a river bends across the straight line), try known crossings within reach (T821).
      const crossCands = (h.crossings?.() ?? [])
        .map((c) => ({ x: c.x, y: c.y, dFrom: Math.hypot(c.x - x, c.y - y), dTo: Math.hypot(tx - c.x, ty - c.y) }))
        .filter((c) => c.dFrom >= 6 && c.dFrom <= ROUTE_MAX - 2 && c.dTo < dist - 2)
        .sort((a, b) => a.dFrom + a.dTo - (b.dFrom + b.dTo));
      const triedCross: Array<{ x: number; y: number }> = [];
      for (const c of crossCands) {
        if (triedCross.length >= 4) break;
        if (triedCross.some((p) => Math.hypot(p.x - c.x, p.y - c.y) < CROSSING_DEDUP)) continue;
        const cc = Math.floor(c.x), cr = Math.floor(c.y);
        if (h.chunkAt(cc, cr)?.stage !== 'planned') continue;
        if (budgeted && !this.go()) return { x, y };
        if (!stands(cc, cr)) continue;
        triedCross.push(c);
        const step = this.routeStep(x, y, c.x, c.y, r, budgeted, again, fromZ);
        if (step) return step;
      }
      return undefined;
    }
    let from: Cell = [Math.floor(x), Math.floor(y)];
    // Passable as walking is (T299): the tile and the models standing on it (a wall of a house is a model, not a tile), and a step
    // only where the body passes between the two middles, as `free` sees a walk: what stands on the edge, a rise of more than a step.
    // Who stands where the middle of their tile is not free (by a wall, against a bench, in a doorway) leaves it toward the tiles beside it one gets
    // to from where one is (T807: never the one beyond the wall); with none, from the nearest tile one walks to the middle of; or as the tiles allow.
    // Into a small house, and out of one (T807): on its own points as far as the open, from there by the tiles.
    const inside = again ? h.houseAt(tx, ty) : undefined;
    const home = inside && this.wayOut(inside, tx, ty, body, budgeted, h.floorAt(tx, ty));
    if (home === ROUTE_WAIT) return { x, y };
    if (home) {
      const way = [...home].reverse().concat({ x: tx, y: ty });
      const on = Math.hypot(way[0].x - x, way[0].y - y) < HOUSE_NEAR ? this.onward(x, y, way, body) : undefined;
      if (on) return on;
      ({ x: tx, y: ty } = way[0]);
    }
    // Not for a place of this house no way goes to (a bed behind a chest): as near to it as the tiles allow.
    const here = h.houseAt(x, y);
    const leave = here && (home || inside?.key !== here.key) ? this.wayOut(here, x, y, body, budgeted, Number.isFinite(fromZ) ? fromZ : h.floorAt(x, y)) : undefined;
    if (leave === ROUTE_WAIT) return { x, y };
    // Out as far as one sees the open; then by the tiles.
    if (leave && !this.walkable(x, y, leave.at(-1)!.x, leave.at(-1)!.y, body, leave[0].z)) {
      const on = this.onward(x, y, leave, body);
      if (on) return on;
    }
    let startFree = h.freeAsWay(from[0] + 0.5, from[1] + 0.5, body);
    const now = h.ticks;
    const kind = String(body);
    const stands = (c: number, rr: number) => this.routes.tile(c, rr, kind, now, () => this.probe(c + 0.5, rr + 0.5, body));
    const to = this.routes.end(tx, ty, kind, now, () => this.endOf(tx, ty, body, stands));
    const doorway = (c: number, rr: number, dc: number, dr: number) => this.routes.doorway(c, rr, dc, dr, kind, now, () => this.doorway(c, rr, dc, dr, body, stands));
    const mid = ([c, rr]: Cell) => ({ x: c + 0.5, y: rr + 0.5 });
    const clear = (q: { x: number; y: number }) => this.walkable(x, y, q.x, q.y, body);
    const exits = startFree ? [] : SIDES.filter(([dc, dr]) => stands(from[0] + dc, from[1] + dr) && (clear(mid([from[0] + dc, from[1] + dr])) || clear(dc ? { x: from[0] + dc + 0.5, y } : { x, y: from[1] + dr + 0.5 })));
    // The way begins there, when not on one's own tile.
    const aside = startFree || exits.length ? undefined : around(from).find((c) => stands(c[0], c[1]) && clear(mid(c)));
    if (aside) (from = aside), (startFree = true);
    const leaves = (nc: number, nr: number) => !exits.length || exits.some(([dc, dr]) => nc === from[0] + dc && nr === from[1] + dr);
    const stepFn: StepTest = (c, rr, nc, nr) => (!startFree && c === from[0] && rr === from[1] ? leaves(nc, nr) : this.routes.step(c, rr, nc, nr, kind, now, () => this.stepFree(c, rr, nc, nr, body)));
    const throughFn: ThroughTest = (c, rr, dc, dr) => (c === from[0] && rr === from[1] && !startFree ? false : (doorway(c, rr, dc, dr) || undefined)?.far ?? false);
    const fail: { outcome?: RouteOutcome } = {};
    const found = this.routes.seek(
      from,
      to,
      now,
      () => this.searchWay(from, to, stands, stepFn, throughFn, fail),
      budgeted ? this.go : always,
      exits.length ? `${kind}/${exits.join('/')}` : kind,
      fail,
    );
    if (found === ROUTE_WAIT) return { x, y };
    const way: Cell[] | undefined = found;
    // A way kept that something now stops at its first step (a building gone up a stage, a thing put down): the ways are found again.
    if (again && startFree && way && way.length > 1 && !this.goesOn(way[0], way[1], body, stands)) {
      this.routes.clear();
      return this.routeStep(x, y, tx, ty, r, budgeted, false, fromZ);
    }
    if (!way) return undefined;
    if (way.length < 2) return aside && !clear({ x: tx, y: ty }) ? ahead(x, y, mid(way[0])) : { x: tx, y: ty };
    const [a, b] = way;
    let next = mid(b);
    if (way.length > 2 && clear(mid(way[2]))) next = mid(way[2]);
    else if (way.length === 2 && ((!h.formOn(a[0], a[1]) && !h.formOn(b[0], b[1])) || clear({ x: tx, y: ty }))) return { x: tx, y: ty };
    else if (!clear(next)) next = (aside ? undefined : this.intoLine(x, y, a, b, body, startFree, doorway)) ?? mid(a);
    return ahead(x, y, Math.hypot(next.x - x, next.y - y) < 1e-3 ? mid(b) : next);
  }

  /**
   * Direct A* first; when it exhausts `ROUTE_NODES` with open frontier left (e.g. around a river bend, T821), tries crossings known by the world
   * (fords, footbridges, net bridges) ordered by total detour distance for walker and goal, reusing the explored bank from the direct search and
   * stitching both legs into one cached path.
   */
  private *searchWay(
    from: Cell,
    to: Cell,
    stands: (c: number, r: number) => boolean,
    step: StepTest,
    through: ThroughTest,
    fail: { outcome?: RouteOutcome },
  ): Generator<void, Cell[] | undefined, void> {
    const directOut: RouteOutcome = { status: 'disconnected' };
    const direct = yield* findRouteSteps(from, to, stands, step, ROUTE_NEAR, ROUTE_NODES, through, this.routes.stats, directOut);
    if (direct) return direct;
    if (directOut.status !== 'exhausted') {
      fail.outcome = directOut;
      return undefined;
    }
    const crossings = this.host.crossings?.() ?? [];
    if (crossings.length) {
      const scored: Array<{ c: number; r: number; score: number }> = [];
      for (const pt of crossings) {
        const cc = Math.floor(pt.x), cr = Math.floor(pt.y);
        const dFrom = Math.hypot(cc - from[0], cr - from[1]);
        const dTo = Math.hypot(to[0] - cc, to[1] - cr);
        if (dFrom <= 2 || dTo <= 2 || dFrom > CROSSING_REACH || dTo > CROSSING_REACH) continue;
        scored.push({ c: cc, r: cr, score: dFrom + dTo });
      }
      scored.sort((a, b) => a.score - b.score);
      const picked: Cell[] = [];
      for (const s of scored) {
        if (picked.length >= CROSSING_MAX) break;
        if (picked.some(([pc, pr]) => Math.hypot(pc - s.c, pr - s.r) < CROSSING_DEDUP)) continue;
        picked.push([s.c, s.r]);
      }
      for (const [cc, cr] of picked) {
        const mid: Cell | undefined = stands(cc, cr) ? [cc, cr] : SIDES.map(([dc, dr]): Cell => [cc + dc, cr + dr]).find(([nc, nr]) => stands(nc, nr));
        if (!mid) continue;
        this.routes.stats.crossingTries++;
        const leg1 = directOut.explored?.wayTo(mid[0], mid[1]) ?? (yield* findRouteSteps(from, mid, stands, step, 0, CROSSING_NODES, through, this.routes.stats));
        if (!leg1) continue;
        const leg2Out: RouteOutcome = { status: 'disconnected' };
        const leg2 = yield* findRouteSteps(mid, to, stands, step, ROUTE_NEAR, CROSSING_NODES, through, this.routes.stats, leg2Out);
        if (leg2Out.status === 'sealed') {
          fail.outcome = leg2Out;
          return directOut.nearWay;
        }
        if (leg2) {
          this.routes.stats.crossingWins++;
          return leg1.concat(leg2.slice(1));
        }
      }
    }
    fail.outcome = directOut;
    return directOut.nearWay;
  }

  /**
   * The way out of a small house from a point of it (T807, `HouseWays.out`), kept for a while; undefined where none goes out. `budgeted`: the ground of a
   * house not walked yet waits for a tick with tests left (`ROUTE_WAIT`).
   */
  private wayOut(box: HouseBox, x: number, y: number, body: number, budgeted: boolean, targetZ?: number): Point[] | undefined | typeof ROUTE_WAIT {
    const now = this.host.ticks, k = `${box.key}@${body}`;
    let of = this.houses.get(k);
    if (!of || now - of.at > HOUSE_TTL) {
      if (budgeted && !this.go()) return ROUTE_WAIT;
      for (const [old, o] of this.houses) if (this.houses.size >= 32 || now - o.at > HOUSE_TTL) this.houses.delete(old);
      const ways = new HouseWays(box, { free: (px, py, z) => this.probe(px, py, body, z), floor: (px, py, z) => this.host.floorAt(px, py, z) });
      this.houses.set(k, (of = { at: now, ways, out: new Map() }));
    }
    const at = `${x.toFixed(1)},${y.toFixed(1)}${targetZ !== undefined ? `@${targetZ.toFixed(1)}` : ''}`;
    if (of.out.has(at)) return of.out.get(at);
    const out = of.ways.out(x, y, (a, b) => this.walkable(a.x, a.y, b.x, b.y, body, a.z), targetZ);
    of.out.set(at, out);
    return out;
  }

  /**
   * Where one goes on a way of points a quarter of a tile apart (T807): the farthest one in sight from the nearest one on, the end itself when it is in
   * sight. Beside a point already, into the line of the next, which is not in sight yet: a doorway is little wider than a body. Undefined where
   * one sees none of them.
   */
  private onward(x: number, y: number, way: readonly Point[], body: number): Point | undefined {
    let near = 0;
    for (let i = 1; i < way.length; i++) if (Math.hypot(way[i].x - x, way[i].y - y) < Math.hypot(way[near].x - x, way[near].y - y)) near = i;
    const sees = (q: Point) => this.walkable(x, y, q.x, q.y, body, way[near].z);
    let i = [near, near + 1, near - 1].find((k) => way[k] && sees(way[k]));
    if (i === undefined) return undefined;
    while (i + 1 < way.length && sees(way[i + 1])) i++;
    if (i === way.length - 1) return { ...way[i] };
    const to = way[i], then = way[i + 1];
    if (Math.hypot(to.x - x, to.y - y) >= 0.25) return ahead(x, y, to);
    const d = Math.max(1e-6, Math.hypot(then.x - to.x, then.y - to.y));
    const ux = (then.x - to.x) / d, uy = (then.y - to.y) / d;
    const on = (x - to.x) * ux + (y - to.y) * uy + 0.5;
    return ahead(x, y, { x: to.x + ux * on, y: to.y + uy * on });
  }

  /**
   * Whether a body (half-size r, under half a tile) steps from the middle of a free tile to the middle of the next: with no model on
   * the tiles the step touches, the tiles say it all (the box stays inside them) with the ground between them, a rise no body walks
   * (T474: the people go only on the network, they do not jump nor climb); else, walked.
   */
  private stepFree(c: number, r: number, nc: number, nr: number, body: number): boolean {
    const h = this.host;
    this.probes--;
    if (!h.formOn(c, r) && !h.formOn(nc, nr) && !h.formOn(nc, r) && !h.formOn(c, nr)) return !h.riseOnStep(c, r, nc, nr);
    return this.walkable(c + 0.5, r + 0.5, nc + 0.5, nr + 0.5, body);
  }

  /**
   * The tile a way to a point ends on (T807): its own, or, where a body stands at the point but not in the middle of its tile (a bed by a wall, whose
   * tile is half in the wall), the nearest tile one walks to the point from, straight or round a corner of what stands there: any tile beside
   * would do, and it was often outside.
   */
  private endOf(tx: number, ty: number, body: number, stands: (c: number, r: number) => boolean): Cell {
    const c = Math.floor(tx), r = Math.floor(ty);
    if (stands(c, r) || !this.probe(tx, ty, body, this.host.floorAt(tx, ty))) return [c, r];
    const walks = (x: number, y: number) =>
      this.walkable(x, y, tx, ty, body) || (this.walkable(x, y, x, ty, body) && this.walkable(x, ty, tx, ty, body)) || (this.walkable(x, y, tx, y, body) && this.walkable(tx, y, tx, ty, body));
    return around([c, r]).find(([bc, br]) => stands(bc, br) && walks(bc + 0.5, br + 0.5)) ?? [c, r];
  }

  /**
   * Where one goes on a way whose next tile is not in sight of one's own (T807): in line with a doorway, straight on through it; else into its line,
   * aside, going toward it as soon as it is little out of it. Undefined where no doorway is the reason. `stands`: whether a body stands in the
   * middle of the tile one is on; if not it is the wall's own, and the doorway the one of the tile behind.
   */
  private intoLine(x: number, y: number, a: Cell, b: Cell, body: number, stands: boolean, doorway: (c: number, r: number, dc: number, dr: number) => Doorway | false): { x: number; y: number } | undefined {
    const dc = Math.sign(b[0] - a[0]), dr = Math.sign(b[1] - a[1]);
    if (dc && dr) return undefined;
    const on = dc ? { x: b[0] + 0.5, y } : { x, y: b[1] + 0.5 };
    if (this.walkable(x, y, on.x, on.y, body)) return on;
    const o = stands ? doorway(a[0], a[1], dc, dr) : doorway(a[0] - dc, a[1] - dr, dc, dr);
    if (!o) return undefined;
    const line = (dc ? a[1] : a[0]) + 0.5 + o.aside;
    if (Math.abs(line - (dc ? y : x)) < ASIDE_LINE) return dc ? { x: x + dc / 2, y: line } : { x: line, y: y + dr / 2 };
    const beside = dc ? { x, y: line } : { x: line, y };
    if (this.walkable(x, y, beside.x, beside.y, body)) return beside;
    return dc ? { x: a[0] + 0.5, y: line } : { x: line, y: a[1] + 0.5 };
  }

  /** Whether a way still goes on from a tile to the next one of its own: a step, or a doorway (T807). */
  private goesOn(a: Cell, b: Cell, body: number, stands: (c: number, r: number) => boolean): boolean {
    const far = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    if (far === 1 && this.stepFree(a[0], a[1], b[0], b[1], body)) return true;
    const o = a[0] === b[0] || a[1] === b[1] ? this.doorway(a[0], a[1], Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1]), body, stands) : false;
    return !!o && o.far === far;
  }

  /**
   * The doorway a body goes through from the middle of a tile in a direction, where a step does not go (T807, `ASIDE`): aside, straight on, back to the
   * middle of the tile beyond. Asked at every wall a search meets: the line across it is tried first, every half tile, and no wall is thinner
   * than a body.
   */
  private doorway(c: number, r: number, dc: number, dr: number, body: number, stands: (c: number, r: number) => boolean): Doorway | false {
    const h = this.host;
    if (!h.formOn(c, r) && !h.formOn(c + dc, r + dr)) return false;
    const x = c + 0.5, y = r + 0.5;
    const z = h.floorAt(x, y);
    for (const aside of ASIDE) {
      const ax = x + (dr ? aside : 0), ay = y + (dc ? aside : 0);
      for (let far = 1; far <= ASIDE_FAR; far++) {
        if (!this.probe(ax + dc * (far - 0.5), ay + dr * (far - 0.5), body, z) || !this.probe(ax + dc * far, ay + dr * far, body, z)) break;
        const bx = ax + dc * far, by = ay + dr * far;
        if (stands(c + dc * far, r + dr * far) && this.walkable(x, y, ax, ay, body) && this.walkable(ax, ay, bx, by, body) && this.walkable(bx, by, x + dc * far, y + dr * far, body)) return { aside, far };
      }
    }
    return false;
  }

  /**
   * Whether a body of half-size r walks in a straight line between two points (carpet space), from the floor under the first: `free`
   * every tenth of a tile (the steps of `stepWanderer`) at the height of its feet, which follow the floor as in a walk (up a stair, on the platform);
   * `feet`, their height where it is known.
   */
  private walkable(x0: number, y0: number, x1: number, y1: number, r: number, feet?: number): boolean {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.1));
    let z = this.host.floorAt(x0, y0, feet);
    for (let i = 1; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
      if (!this.probe(x, y, r, z)) return false;
      z = this.host.floorAt(x, y, z);
    }
    return true;
  }
}
