// What rolls along the roads by itself (T839, ADR-0459): the land vehicles a module sends along a way of the nets (`world.net_drive`). The module says where, the kernel drives as whoever sits
// there would: the course of each stretch is made once (wheelway.ts), a slice a tick; then the vehicle goes along it, slows down for its curves, stops behind who stands and before who
// crosses, goes round what stays there, waits before a narrow place somebody is coming through and before the rails of a line whose train is near. Never onto anybody, whatever the module says.
//
// Everything a rider does between two words of its module is here, so Lua hears of it a few times in a street and not at every tick: near the end of its way, at the end, held for long, no way.
//
// What it asks of the world is `RoadWorld`; nothing here reads the clock of the machine: the same world goes the same way.

import { LUA_LIMITS, type DriveReason } from './contract';
import { toLocal, toWorld } from './frame';
import { turnBetween, type VehiclePose, type VehicleSpec } from './vehicle';
import { COURSE, courseAbout, courseAlong, courseEnd, courseMost, coursePose, cutLine, lineLength, lineStart, plainLine, type Clear, type Course, type Plan, type Point, type Roller } from './wheelway';
import { WHEELS } from './wheels';

type Id = number;

/** What one reads and hears of a vehicle somebody of the world drives along the roads, in the language of today's worlds: whoever is on it, whoever would get on it, drive it, strike it. */
export const ROAD_WORDS = {
  stop: 'È la fermata: si sale e si scende.',
  leaves: 'Si riparte.',
  helm: 'Alla guida c’è già qualcuno: va per la sua strada.',
  board: 'È in marcia: si sale quando è fermo alla fermata.',
  taken: 'Alla guida c’è qualcuno che va per i fatti suoi: non prende a bordo nessuno.',
  off: 'È in marcia: si scende quando è fermo.',
  spared: 'Alla guida c’è qualcuno: non si tocca.',
} as const;

/** The box of a hull in its own frame: across from, to; along its bow from, to (`hullBox`). */
export type HullBox = readonly [number, number, number, number];

/**
 * The numbers of who drives by itself: how often it looks (`look`, seconds) and how finely (`step`, tiles); how much it leaves before what it stops for (`room`) and beside what it goes by
 * (`beside`, `apart` for another hull); how long it carries on in its mind the steps of who walks (`foresee`) and how much later it thinks they may be there (`late`), under what pace they
 * stand (`stands`, tiles a second); how long it stands behind something before it goes round it (`patience`), and how long one must mean to stay there to be gone round, not waited for (`stays`); how finely the places where two ways meet are looked for (`meet`), and up to what
 * angle two ways are one (`along`, radians), how near such a place one is in it (`near`) and how
 * long one is that nobody stops in the middle of (`across`, tiles: a crossing); how long who should go first may stay there without going (`yield`); how far before the rails of a line it looks for its train (`rails`, seconds)
 * and how slowly it thinks it crosses them (`crossing`); how fast it goes back to let another by (`astern`); how many rests of a plan a tick makes (`slices`), how many ways one may have ahead (`ways`).
 */
export const RIDE = {
  look: 0.1,
  step: 0.5,
  room: 0.8,
  beside: 0.04,
  apart: 0.08,
  foresee: 2,
  late: 0.6,
  stands: 0.15,
  patience: 5,
  stays: 25,
  meet: 0.75,
  near: 0.3,
  across: 14,
  along: 1,
  yield: 2,
  rails: 1.5,
  crossing: 2.5,
  astern: 1,
  slices: 4,
  ways: LUA_LIMITS.roads.ahead.value,
} as const;

// --- Hulls and bodies ----------------------------------------------------------------------------------------------------------------

/** How far a point is from a hull that stands at a pose (tiles); 0 over it. */
export function awayFrom(box: HullBox, at: VehiclePose, x: number, y: number): number {
  const [lx, ly] = toLocal(x - at.x, y - at.y, at.heading);
  return Math.hypot(Math.max(box[0] - lx, 0, lx - box[1]), Math.max(box[2] - ly, 0, ly - box[3]));
}

/** Whether two hulls at two poses are nearer than `gap` (tiles) on every side. */
export function hullsMeet(a: HullBox, p: VehiclePose, b: HullBox, q: VehiclePose, gap: number): boolean {
  const ax = (a[1] - a[0]) / 2, ay = (a[3] - a[2]) / 2, bx = (b[1] - b[0]) / 2, by = (b[3] - b[2]) / 2, reach = ax + ay + bx + by + gap;
  const [ux, uy] = toWorld((a[0] + a[1]) / 2, (a[2] + a[3]) / 2, p.heading), [vx, vy] = toWorld((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, q.heading);
  const dx = q.x + vx - p.x - ux, dy = q.y + vy - p.y - uy;
  if (dx > reach || dx < -reach || dy > reach || dy < -reach) return false;
  const c = Math.cos(p.heading), s = Math.sin(p.heading), cq = Math.cos(q.heading), sq = Math.sin(q.heading);
  const cos = Math.abs(c * cq + s * sq), sin = Math.abs(s * cq - c * sq);
  return (
    Math.abs(dx * c - dy * s) <= ax + bx * cos + by * sin + gap &&
    Math.abs(dx * s + dy * c) <= ay + bx * sin + by * cos + gap &&
    Math.abs(dx * cq - dy * sq) <= bx + ax * cos + ay * sin + gap &&
    Math.abs(dx * sq + dy * cq) <= by + ax * sin + ay * cos + gap
  );
}

/** Somebody on their feet, a beast: where they are, how wide. */
export interface OnFoot {
  id: Id;
  x: number;
  y: number;
  r: number;
}

/** A hull of the world that is no rider's: one somebody drives, with the way it goes (tiles a second). */
export interface Driven {
  id: Id;
  box: HullBox;
  pose: VehiclePose;
  vx: number;
  vy: number;
}

/** A vehicle as it is now. */
export interface Rolling {
  spec: VehicleSpec;
  roller: Roller;
  box: HullBox;
  pose: VehiclePose;
}

// --- Two on the same roads -----------------------------------------------------------------------------------------------------------

/** The way of a rider over all the courses it has, a pose every `RIDE.meet` tiles: x, y, heading and the way it goes there (astern too). */
export interface Itinerary {
  of: readonly Course[];
  n: number;
  at: Float64Array;
}

export function itinerary(of: readonly Course[]): Itinerary {
  const long = of.reduce((n, c) => n + c.len, 0), n = Math.floor(long / RIDE.meet + 1e-6) + 1, at = new Float64Array(n * 4);
  for (let i = 0, k = 0, before = 0; i < n; i++) {
    const s = i * RIDE.meet;
    while (k + 1 < of.length && s - before > of[k].len) before += of[k++].len;
    const p = of.length ? coursePose(of[k], s - before) : { x: 0, y: 0, heading: 0, back: false };
    at.set([p.x, p.y, p.heading, p.heading + (p.back ? Math.PI : 0)], 4 * i);
  }
  return { of, n, at };
}

/**
 * How two riders go by each other, each a step at a time along its way: for a step of the one and a step of the other, whether they are not to be there together (`shut`): they would touch, or
 * neither could go on from there without touching the other, whoever waited. While they are only where it is open, one of them can always go on. `lastA`, `lastB`: for a step of the one, the
 * last of the other it would touch; −1, none.
 */
export interface Passing {
  n: number;
  m: number;
  shut: Uint8Array;
  lastA: Int32Array;
  lastB: Int32Array;
}

/**
 * The passing of two riders; undefined where they never touch. One behind the other on the same way (less than `RIDE.along` apart) is no matter of it: who follows sees who is before it. A crossing,
 * a car parked that one goes round over the middle, a bend too tight for two, are all the same here.
 */
export function passing(a: Itinerary, boxA: HullBox, b: Itinerary, boxB: HullBox): Passing | undefined {
  const { n } = a, m = b.n, shut = new Uint8Array(n * m), lastB = new Int32Array(n).fill(-1), lastA = new Int32Array(m).fill(-1);
  const pose = (w: Itinerary, i: number): VehiclePose => ({ x: w.at[4 * i], y: w.at[4 * i + 1], heading: w.at[4 * i + 2] });
  const reach = Math.hypot(Math.max(-boxA[0], boxA[1]), Math.max(-boxA[2], boxA[3])) + Math.hypot(Math.max(-boxB[0], boxB[1]), Math.max(-boxB[2], boxB[3])) + RIDE.apart;
  let touch = false;
  for (let i = 0; i < n; i++) {
    const x = a.at[4 * i], y = a.at[4 * i + 1], p = pose(a, i);
    for (let j = 0; j < m; j++) {
      const dx = b.at[4 * j] - x, dy = b.at[4 * j + 1] - y;
      if (dx > reach || dx < -reach || dy > reach || dy < -reach) continue;
      if (Math.abs(turnBetween(a.at[4 * i + 3], b.at[4 * j + 3])) <= RIDE.along || !hullsMeet(boxA, p, boxB, pose(b, j), RIDE.apart)) continue;
      (touch = true), (shut[i * m + j] = 1), (lastB[i] = j), (lastA[j] = i);
    }
  }
  if (!touch) return undefined;
  for (let i = n - 2; i >= 0; i--) for (let j = m - 2; j >= 0; j--) if (shut[(i + 1) * m + j] && shut[i * m + j + 1]) shut[i * m + j] = 1;
  return { n, m, shut, lastA, lastB };
}

/** The step of its way a rider is at: who stopped a hair before one is there. */
const stepAt = (s: number): number => Math.floor(s / RIDE.meet + 0.1);

/** What is left of a line from the point of it nearest to a point. */
export function restOfLine(line: readonly Point[], x: number, y: number): Point[] {
  const p = plainLine(line);
  let best = Infinity, at = 0, along = 0;
  for (let i = 0; i + 1 < p.length; i++) {
    const dx = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1], l = Math.hypot(dx, dy) || 1, t = Math.max(0, Math.min(l, ((x - p[i][0]) * dx + (y - p[i][1]) * dy) / l));
    const d = Math.hypot(p[i][0] + (dx * t) / l - x, p[i][1] + (dy * t) / l - y);
    if (d < best - 1e-6) (best = d), (at = along + t);
    along += l;
  }
  return at < 1e-6 ? p : cutLine(p, at)[1];
}

// --- The rides -----------------------------------------------------------------------------------------------------------------------

/** What a module asks of a ride (`world.net_drive`), read and within the limits. */
export interface RideAsk {
  /** The middle of the road, point by point, from about where the vehicle is to where its middle is to be. */
  line: readonly Point[];
  /** How far to the right of it one keeps (tiles). */
  lane: number;
  speed: number;
  /** This way after those it has already. */
  after: boolean;
  /** Along the way and back in the other lane, from as near its end as there is room. */
  turn: boolean;
  /** It is put at the beginning of the way, its bow along it (a vehicle just made). */
  start: boolean;
  /** So many tiles before the end the module hears of it; 0, it does not. */
  near: number;
  /** So many seconds from when it is asked, before which it does not take this way. */
  wait: number;
  /** How long it stands behind something before it goes round it, and before the module hears of it (seconds). */
  patience: number;
  /** Where it stands at the end its doors are open: people get on and off. */
  service: boolean;
  /** Who sits at its controls, from where it begins. */
  driver?: Id;
}

/** One of the ways of a rider: what was asked, its course once it is made, where that is on the rails of a line that runs (tiles along it), whether the module has heard it is near its end. */
interface Way {
  ask: RideAsk;
  /** The hour before which it is not taken. */
  from: number;
  course?: Course;
  rails: ReadonlyArray<readonly [number, number]>;
  told?: true;
}

/** Why a rider stops: somebody or something is there, or another goes first where their ways meet, or a train is near. */
type Why = 'there' | 'meets' | 'rails';

/** A vehicle that goes by itself: whose it is, the ways it has (the one it is on first), how far along it (`s`), how fast (`v`). */
interface Ride {
  id: Id;
  module: string;
  ways: Way[];
  /** The way it has done, along which it may go back. */
  last?: Way;
  s: number;
  v: number;
  /** How far it may still go before what it stops for (tiles), what that is and why, when it looks again. */
  gap: number;
  by?: Id;
  why?: Why;
  look: number;
  /** Who is near enough to matter before it looks again. */
  near: Id[];
  /** How long it has stood on its way (seconds), and how much of it since its module last heard, or it last tried to go round. */
  still: number;
  held: number;
  /** The way round what holds it, while it is made. */
  round?: Way;
  /** It stands at the end of a way with its doors open. */
  open?: boolean;
  /** It is still to be put where its way begins, once its form is there; it has been, and has not moved since. */
  start?: boolean;
  fresh?: boolean;
  /** How far along its way it goes back to, to let by whom it stands face to face with (tiles); until when it does not try again, somebody being behind it. */
  back?: number;
  shutBehind?: number;
}

/** What the rides ask of the world. */
export interface RoadWorld {
  /** The hour of the world (seconds). */
  now(): number;
  /** Whether it is still in the world. */
  alive(id: Id): boolean;
  /** The vehicle as it is now, once its form is there; undefined when it is not. */
  vehicle(id: Id): Rolling | undefined;
  /**
   * Whether the hull of a vehicle stands at a pose, for who asks it many times in a row: on ground wheels go on, in nothing solid but the other riders (`round`: not that one), in none of the
   * bodies given; `road`, all on the road; `about`, where it may come about.
   */
  clear(id: Id, bodies: ReadonlyArray<Pick<OnFoot, 'x' | 'y' | 'r'>>, round?: Id): { clear: Clear; road: Clear; about: Clear };
  /** Everybody on their feet near some points, and one of them now. */
  walkers(near: ReadonlyArray<{ x: number; y: number }>): OnFoot[];
  walker(id: Id): OnFoot | undefined;
  /** The vehicles others drive. */
  driven(): Driven[];
  /** Where along a course its hull is on the rails of a line that runs. */
  rails(id: Id, course: Course): Array<[number, number]>;
  /** The cars of the trains, where they will be so many seconds from now. */
  trains(after: number): Array<{ box: HullBox; pose: VehiclePose }>;
  /** Something the module hears. */
  say(event: RideEvent, data: Record<string, unknown> & { who: Id }): void;
  /** Its doors, where it carries people: open where it stands, shut as it goes. */
  doors(id: Id, open: boolean): void;
  /** Somebody sits down at its controls. */
  seat(id: Id, driver: Id): void;
  /** It is there now, so fast (astern negative), its bow turning so (radians a second); `leapt`: from somewhere else, all at once. */
  put(id: Id, pose: VehiclePose, speed: number, turn: number, leapt?: boolean): void;
}

/** What a module hears of its riders: near the end of a way, at its end, held for long (and no way round), without a way (`why`). */
export type RideEvent = 'net:near' | 'net:arrived' | 'net:held' | 'net:left';

/** A vehicle that moved in a tick. */
export interface RideMove {
  id: Id;
  from: VehiclePose;
  to: VehiclePose;
}

/** A course being made: whose, for which of its ways, from where (the end of the way before it). */
interface Making {
  ride: Ride;
  way: Way;
  after?: Course;
  from: VehiclePose;
  plan: Plan<Course | undefined>;
}

export class WheelRides {
  private rides = new Map<Id, Ride>();
  private making?: Making;
  /** Who walked where when the riders last looked, and how fast they go. */
  private walkers: Array<OnFoot & { vx: number; vy: number }> = [];
  private walked = new Map<Id, { x: number; y: number; vx: number; vy: number }>();
  private drivers: Driven[] = [];
  private sensed = -Infinity;
  /** The riders as they are in this tick. */
  private here = new Map<Id, Rolling>();
  /** The way of each rider as a whole, and how each two of them go by each other: made again when one has another. */
  private paths = new Map<Id, Itinerary>();
  private pairs = new Map<string, { a: Itinerary; b: Itinerary; how?: Passing }>();

  constructor(private world: RoadWorld) {}

  get size(): number {
    return this.rides.size;
  }

  has(id: Id): boolean {
    return this.rides.has(id);
  }

  ids(): Id[] {
    return [...this.rides.keys()];
  }

  /** Whose vehicle it is while it goes by itself. */
  moduleOf(id: Id): string | undefined {
    return this.rides.get(id)?.module;
  }

  /** What a rider is doing, for who looks at it (the tests, the benches). */
  seen(id: Id): { s: number; v: number; gap: number; by?: Id; why?: Why; still: number; ways: number; left: number; made: boolean; open: boolean } | undefined {
    const r = this.rides.get(id), c = r?.ways[0]?.course;
    return r && { s: r.s, v: r.v, gap: r.gap, ...(r.by !== undefined ? { by: r.by } : {}), ...(r.why ? { why: r.why } : {}), still: r.still, ways: r.ways.length, left: c ? c.len - r.s : 0, made: !!c, open: !!r.open };
  }

  /** The courses a rider has ahead, for who draws them. */
  courses(id: Id): Course[] {
    return (this.rides.get(id)?.ways ?? []).flatMap((w) => (w.course ? [w.course] : []));
  }

  /** A vehicle is given a way: the only one, or after those it has. True, or why not: it still goes, it has enough. */
  go(id: Id, module: string, ask: RideAsk): true | DriveReason {
    const had = this.rides.get(id);
    if (had && !ask.after && had.v > 0.01) return 'moving';
    if (had && ask.after && had.ways.length >= RIDE.ways) return 'many';
    const ride: Ride = had ?? { id, module, ways: [], s: 0, v: 0, gap: 0, look: -Infinity, near: [], still: 0, held: 0 };
    // One given another way from where it stands may still go back along what it had done of the one before.
    if (!ask.after) Object.assign(ride, { ways: [], ...(ride.s > 0 ? { last: undefined } : {}), s: 0, held: 0, still: 0, round: undefined, start: ask.start });
    ride.ways.push({ ask, from: this.world.now() + ask.wait, rails: [] });
    this.rides.set(id, ride);
    return true;
  }

  /** A vehicle just made is put where its way begins, once its form is there: undefined where something or somebody is there. */
  private begins(r: Ride, got: Rolling): Rolling | undefined {
    const { line, lane, driver } = r.ways[0].ask, at = lineStart(line, lane);
    r.start = false;
    if (!at || !this.free(r.id, got, at)) {
      r.ways = [];
      return void this.say(r, 'net:left', { why: 'taken' });
    }
    r.fresh = true;
    this.world.put(r.id, at, 0, 0, true);
    if (driver !== undefined) this.world.seat(r.id, driver);
    return { ...got, pose: at };
  }

  /** It is let go: it stays where it is, a vehicle as the others. */
  release(id: Id): boolean {
    if (!this.rides.delete(id)) return false;
    const got = this.world.vehicle(id);
    if (got) this.world.put(id, got.pose, 0, 0);
    return true;
  }

  clear(): void {
    this.rides.clear();
    this.paths.clear();
    this.pairs.clear();
    this.making = undefined;
  }

  /** Whether nothing and nobody is where a vehicle would be put. */
  private free(id: Id, got: Rolling, at: VehiclePose): boolean {
    if (!this.world.clear(id, []).clear(at.x, at.y, at.heading, COURSE.hair)) return false;
    if (this.world.walkers([at]).some((w) => awayFrom(got.box, at, w.x, w.y) < w.r + RIDE.room)) return false;
    if (this.world.driven().some((v) => hullsMeet(got.box, at, v.box, v.pose, RIDE.room))) return false;
    return [...this.rides.values()].every((o) => ((v) => !v || !hullsMeet(got.box, at, v.box, v.pose, RIDE.room))(o.id === id || o.start ? undefined : this.world.vehicle(o.id)));
  }

  /** A tick of all of them: who moved, and from where. `whole`: the courses are made at once. */
  tick(dt: number, whole = false): RideMove[] {
    if (!this.rides.size || !(dt > 0)) return [];
    const now = this.world.now();
    this.here.clear();
    for (const id of [...this.rides.keys()]) {
      const r = this.rides.get(id)!, was = this.world.vehicle(id), got = was && r.start && r.ways.length ? this.begins(r, was) : was;
      if (got) this.here.set(id, got);
      else if (!this.world.alive(id)) this.rides.delete(id);
    }
    if (this.paths.size > 2 * this.rides.size + 8) this.paths.clear(), this.pairs.clear();
    if (now - this.sensed >= RIDE.look - 1e-9 || now < this.sensed) this.sense(now);
    this.plan(whole ? Infinity : RIDE.slices);
    const out: RideMove[] = [];
    for (const r of [...this.rides.values()]) {
      const got = this.here.get(r.id), m = got && this.step(r, got, dt, now);
      if (m) out.push(m);
    }
    return out;
  }

  private say(r: Ride, event: RideEvent, more: Record<string, unknown> = {}): void {
    this.world.say(event, { who: r.id, ...more });
  }

  // --- The courses ---------------------------------------------------------------------------------------------------------------------

  /** Goes on making the courses the riders wait for, so many rests of a plan at the most. */
  private plan(slices: number): void {
    for (let n = 0; n < slices; n++) {
      if (!this.making && !(this.making = this.nextPlan())) return;
      const { ride, way, after, from, plan } = this.making, step = plan.next();
      if (!step.done) continue;
      this.making = undefined;
      // It is of no use any more: the ride is over, the way before it is another, or it has gone on from where it stood.
      const k = way === ride.round ? 0 : ride.ways.indexOf(way), at = this.here.get(ride.id)?.pose;
      const same = after ? k > 0 && ride.ways[k - 1].course === after : k === 0 && !!at && Math.hypot(at.x - from.x, at.y - from.y) < 1e-3;
      if (this.rides.get(ride.id) !== ride || !same) {
        if (way === ride.round) ride.round = undefined;
        continue;
      }
      this.planned(ride, way, k, step.value);
    }
  }

  /** The course most waited for: of who is held, then of who comes first to the end of what it has. */
  private nextPlan(): Making | undefined {
    let best: { ride: Ride; way: Way; after?: Course; left: number } | undefined;
    for (const ride of this.rides.values()) {
      if (ride.round) return this.begun(ride, ride.round);
      const k = ride.ways.findIndex((w) => !w.course);
      if (k < 0) continue;
      const left = ride.ways.slice(0, k).reduce((s, w) => s + w.course!.len, -ride.s);
      if (!best || left < best.left) best = { ride, way: ride.ways[k], left, ...(k ? { after: ride.ways[k - 1].course } : {}) };
    }
    return best && this.begun(best.ride, best.way, best.after);
  }

  private begun(ride: Ride, way: Way, after?: Course): Making | undefined {
    const got = this.here.get(ride.id) ?? this.world.vehicle(ride.id);
    if (!got) return undefined;
    const { ask } = way, standing = this.walkers.filter((w) => Math.hypot(w.vx, w.vy) < RIDE.stands);
    const from = after ? courseEnd(after) : { ...got.pose };
    const o = { from, line: ask.line, lane: ask.lane, roller: got.roller, spec: got.spec, ...this.world.clear(ride.id, standing, way === ride.round ? ride.by : undefined) };
    return { ride, way, ...(after ? { after } : {}), from, plan: ask.turn ? courseAbout(o) : courseAlong(o) };
  }

  private planned(r: Ride, way: Way, k: number, course: Course | undefined): void {
    if (way === r.round) {
      r.round = undefined;
      if (!course) return this.hold(r);
      Object.assign(r, { s: 0, last: undefined, held: 0, look: -Infinity });
      r.ways[0] = { ...way, course, rails: this.world.rails(r.id, course) };
      // Those after it begin where this one ends.
      for (const w of r.ways.slice(1)) (w.course = undefined), (w.rails = []);
      return;
    }
    if (course) {
      way.course = course;
      way.rails = this.world.rails(r.id, course);
      if (!k) Object.assign(r, { s: 0, look: -Infinity });
      // One that has just come in, where who is there already could not go by it any more, was put in a bad place.
      if (r.fresh && [...this.rides.values()].some((o) => o !== r && this.faces(r, o))) (r.ways = []), this.say(r, 'net:left', { why: 'taken' });
      return;
    }
    r.ways.length = k;
    this.say(r, 'net:left', { why: 'way' });
  }

  /** It has waited for long, and there is no way round: its module hears of it, and it goes on waiting. */
  private hold(r: Ride): void {
    r.held = 0;
    this.say(r, 'net:held', { ...(r.by !== undefined ? { by: r.by } : {}), still: Math.round(r.still) });
  }

  // --- Along them ------------------------------------------------------------------------------------------------------------------------

  /** Where a rider is so far on from where it is now, over the ways it has a course for; undefined past them. */
  private ahead(r: Ride, d: number): (VehiclePose & { back: boolean }) | undefined {
    let s = r.s + d;
    for (const { course } of r.ways) {
      if (!course) return undefined;
      if (s <= course.len + 1e-6) return coursePose(course, s);
      s -= course.len;
    }
    return undefined;
  }

  private step(r: Ride, got: Rolling, dt: number, now: number): RideMove | undefined {
    const way = r.ways[0], c = way?.course;
    // Not before its hour (a red light, a stop).
    if (!c || (r.s === 0 && now < way.from)) return this.stand(r, got);
    if (now >= r.look || r.look - now > 2 * RIDE.look) this.lookAhead(r, got, now);
    if (r.back !== undefined) return this.backs(r, got, c, dt);
    const next = way.ask.service || now < (r.ways[1]?.from ?? 0) ? undefined : r.ways[1], left = c.len - r.s, then = next?.course ? Math.min(next.course.most[0], next.ask.speed) : 0;
    const stopIn = (d: number, at = 0) => Math.sqrt(at * at + 2 * COURSE.brake * Math.max(0, d));
    const want = Math.min(way.ask.speed, got.spec.speed, courseMost(c, r.s), stopIn(left, then), stopIn(r.gap));
    r.v = r.v < want ? Math.min(want, r.v + Math.max(0.4, got.spec.accel) * dt) : Math.max(want, r.v - WHEELS.brake * dt);
    // The last hair of a way is no way: it is there.
    const last = left - r.v * dt < 0.02 && then < 0.2;
    let ds = Math.min(last ? left : r.v * dt, r.gap);
    const to = this.ahead(r, ds) ?? { ...courseEnd(c), back: false };
    if (ds > 1e-6 && this.wouldHit(r, got, to)) (ds = 0), (r.gap = 0);
    if (way.ask.near > 0 && !way.told && left <= way.ask.near) (way.told = true), this.say(r, 'net:near', { left: Math.round(left * 100) / 100 });
    if (left < 1e-6) this.arrive(r);
    if (ds <= 1e-6) {
      if (left >= 1e-6) this.waits(r, dt, got);
      return this.stand(r, got);
    }
    (r.held = 0), (r.still = 0), (r.gap -= ds), (r.s += ds), (r.fresh = false);
    if (r.open) (r.open = false), this.world.doors(r.id, false);
    const from = got.pose;
    got.pose = { x: to.x, y: to.y, heading: to.heading };
    this.world.put(r.id, got.pose, to.back ? -r.v : r.v, turnBetween(from.heading, to.heading) / dt);
    if (r.s >= c.len - 1e-6) this.arrive(r);
    return { id: r.id, from, to: got.pose };
  }

  /** Back along the way it came, slowly, as far as it takes to let another by; never onto who is behind it, for whom it stops there. */
  private backs(r: Ride, got: Rolling, c: Course, dt: number): RideMove | undefined {
    const ds = Math.min(r.s - r.back!, RIDE.astern * dt), to = coursePose(c, r.s - ds), behind = coursePose(c, Math.max(0, r.s - ds - RIDE.room));
    const free =
      ds > 1e-6 &&
      !this.walkers.some((w) => awayFrom(got.box, behind, w.x, w.y) < w.r + RIDE.beside) &&
      ![...this.here].some(([id, v]) => id !== r.id && hullsMeet(got.box, behind, v.box, v.pose, RIDE.apart) && !hullsMeet(got.box, got.pose, v.box, v.pose, RIDE.apart)) &&
      !this.wouldHit(r, got, to);
    if (!free) {
      if (ds > 1e-6) r.shutBehind = this.world.now() + RIDE.patience;
      (r.back = undefined), (r.look = -Infinity);
      return this.stand(r, got);
    }
    r.s -= ds;
    const from = got.pose;
    got.pose = { x: to.x, y: to.y, heading: to.heading };
    this.world.put(r.id, got.pose, to.back ? RIDE.astern : -RIDE.astern, turnBetween(from.heading, to.heading) / dt);
    return { id: r.id, from, to: got.pose };
  }

  /** At the end of a way: on along the next, or it stands there. */
  private arrive(r: Ride): void {
    const way = r.ways.shift()!, stops = way.ask.service || !r.ways.length;
    r.last = way;
    r.s = stops ? 0 : Math.max(0, r.s - way.course!.len);
    if (stops) Object.assign(r, { v: 0, held: 0, still: 0 });
    if (way.ask.service) (r.open = true), this.world.doors(r.id, true);
    this.say(r, 'net:arrived', r.ways.length ? { on: true } : {});
  }

  private stand(r: Ride, got: Rolling): undefined {
    r.v = 0;
    this.world.put(r.id, got.pose, 0, 0);
  }

  /** It stands before something: once it has for long it goes round what is there, if there is a way round it. */
  private waits(r: Ride, dt: number, got: Rolling): void {
    (r.held += dt), (r.still += dt);
    const { patience, turn, line } = r.ways[0].ask, o = r.by !== undefined ? this.rides.get(r.by) : undefined;
    if (o && r.why === 'there' && r.still > RIDE.yield && this.givesBack(r, o)) return;
    if (r.round || r.held < patience) return;
    // Behind who waits for its turn one waits too, and for who goes first; and a turn half done is not begun again.
    const rest = turn ? [] : restOfLine(line, got.pose.x, got.pose.y);
    const queue = !!o && !this.stays(o) && Math.abs(turnBetween(got.pose.heading, this.here.get(o.id)?.pose.heading ?? 0)) < RIDE.along;
    if (r.why !== 'there' || queue || lineLength(rest) < 1) return this.hold(r);
    r.round = { ask: { ...r.ways[0].ask, line: rest, start: false }, from: 0, rails: [], ...(r.ways[0].told ? { told: true as const } : {}) };
  }

  /** Whether two riders are where neither can go on past the other, whoever waits. */
  private faces(r: Ride, o: Ride): boolean {
    const a = this.here.get(r.id), b = this.here.get(o.id), how = a && b && this.passingOf(r, a.box, o, b.box);
    if (!how) return false;
    const [i, j] = (r.id < o.id ? [r, o] : [o, r]).map((x) => stepAt(x.s));
    return !!how.shut[Math.min(i, how.n - 1) * how.m + Math.min(j, how.m - 1)];
  }

  /**
   * How far back a rider would have to go so that another it stands face to face with goes by (`tiles`), along the way it is on, else along the one it had before (`past`); undefined where that is
   * not enough either.
   */
  private roomBack(r: Ride, o: Ride): { tiles: number; past: boolean } | undefined {
    const a = this.here.get(r.id), b = this.here.get(o.id), its = b && this.pathOf(o);
    if (!a || !b || !its?.of.length) return undefined;
    for (const past of [false, true]) {
      const before = past ? r.last?.course : undefined, mine = before ? itinerary([before, ...this.pathOf(r).of]) : this.pathOf(r);
      if (past && !before) return undefined;
      const s = r.s + (before?.len ?? 0), how = passing(mine, a.box, its, b.box), j = how ? Math.min(stepAt(o.s), how.m - 1) : 0;
      if (!how) return undefined;
      for (let i = Math.min(stepAt(s), how.n - 1); i >= 0; i--) if (!how.shut[i * how.m + j]) return { tiles: Math.max(0, s - i * RIDE.meet), past };
    }
    return undefined;
  }

  /** Two that stand face to face: the one that has less far to go back does. Whether that is this one. */
  private givesBack(r: Ride, o: Ride): boolean {
    if (o.v > 0.05 || o.back !== undefined || !this.faces(r, o)) return false;
    const now = this.world.now(), of = (x: Ride, y: Ride) => ((x.shutBehind ?? 0) > now ? undefined : this.roomBack(x, y)), mine = of(r, o);
    if (!mine || mine.tiles < 0.05) return false;
    const its = of(o, r), more = its && its.tiles >= 0.05 ? mine.tiles - its.tiles : -1;
    if (more > 1e-6 || (Math.abs(more) <= 1e-6 && r.id < o.id)) return false;
    if (mine.past) {
      const { last } = r;
      r.ways.unshift({ ...last!, ask: { ...last!.ask, near: 0, service: false }, from: 0 });
      (r.s += last!.course!.len), (r.last = undefined);
    }
    (r.back = Math.max(0, r.s - mine.tiles)), (r.round = undefined);
    return true;
  }

  /** Whether a rider stands where it is because it means to, for longer than one waits behind it: at a stop with its doors open, long before its hour, with no way ahead. */
  private stays(o: Ride): boolean {
    return !!o.open || (o.s === 0 && (o.ways[0]?.from ?? Infinity) - this.world.now() > RIDE.stays);
  }

  /** Whether the next step would bring it onto somebody, or onto another hull. */
  private wouldHit(r: Ride, got: Rolling, to: VehiclePose): boolean {
    for (const id of r.near) {
      const o = this.here.get(id) ?? this.drivers.find((v) => v.id === id);
      if (o) {
        if (hullsMeet(got.box, to, o.box, o.pose, 0.01) && !hullsMeet(got.box, got.pose, o.box, o.pose, 0.01)) return this.stopped(r, id);
        continue;
      }
      const w = this.world.walker(id), d = w ? awayFrom(got.box, to, w.x, w.y) : Infinity;
      if (w && d < w.r + 0.01 && d < awayFrom(got.box, got.pose, w.x, w.y) - 1e-6) return this.stopped(r, id);
    }
    return false;
  }

  private stopped(r: Ride, by: Id): true {
    (r.by = by), (r.why = 'there');
    return true;
  }

  // --- What is before it -----------------------------------------------------------------------------------------------------------------

  /** Who is on foot near the riders, and who drives, as they are now; how fast they go by where they were. */
  private sense(now: number): void {
    const dt = now - this.sensed, t = dt > 1e-3 && dt < 1 ? dt : 0, was = this.walked;
    this.sensed = now;
    this.walked = new Map();
    this.walkers = this.world.walkers([...this.here.values()].map((v) => v.pose)).map((w) => {
      const o = was.get(w.id);
      // Somebody who comes back from a place far off does not walk that fast.
      let vx = o && t ? (w.x - o.x) / t : 0, vy = o && t ? (w.y - o.y) / t : 0;
      if (Math.hypot(vx, vy) > 12) vx = vy = 0;
      const v = { x: w.x, y: w.y, vx: (vx + (o?.vx ?? vx)) / 2, vy: (vy + (o?.vy ?? vy)) / 2 };
      this.walked.set(w.id, v);
      return { ...w, vx: v.vx, vy: v.vy };
    });
    this.drivers = this.world.driven();
  }

  /** Looks as far ahead as it takes to stop (over the rails of a line, as far as the other side of them), and says how far it may go. */
  private lookAhead(r: Ride, got: Rolling, now: number): void {
    // Not all of them in one tick.
    r.look = now + (r.look === -Infinity ? 0.02 + (r.id % 6) * 0.017 : RIDE.look);
    const long = got.box[3] - got.box[2], rail = this.railAhead(r);
    let need = (r.v * r.v) / (2 * COURSE.brake) + r.v * RIDE.look * 2 + RIDE.room + 0.3;
    const crosses = !!rail && rail[0] > 0 && rail[0] <= need + 0.5;
    if (crosses) need = Math.max(need, rail[1] + RIDE.room + 0.5);
    // Whose way it meets near enough to matter: over a crossing it looks as far as the other side.
    const meets = [...this.rides.values()].flatMap((o) => ((v) => (v && o !== r ? (this.meets(r, got, o, v.box, need) ?? []) : []))(this.here.get(o.id)));
    for (const m of meets) if (m.from > RIDE.near && m.from <= need + 0.5 && m.to - m.from < RIDE.across) need = Math.max(need, m.to + RIDE.room);
    const reach = need + long + 2, near = (p: { x: number; y: number }, more: number) => Math.abs(p.x - got.pose.x) < reach + more && Math.abs(p.y - got.pose.y) < reach + more;
    const walkers = this.walkers.filter((w) => near(w, 6)), drivers = this.drivers.filter((v) => near(v.pose, 12));
    const riders = [...this.rides.values()].flatMap((ride) => ((v) => (v && ride !== r && near(v.pose, 24) ? [{ ride, ...v }] : []))(this.here.get(ride.id)));
    r.near = [...walkers.map((w) => w.id), ...drivers.map((v) => v.id), ...riders.filter((o) => near(o.pose, 8)).map((o) => o.ride.id)];
    let gap = Infinity, who: Id | undefined, why: Why | undefined;
    const stops = (d: number, because: Why, id?: Id) => {
      const g = Math.max(0, d);
      if (g < gap) (gap = g), (who = id), (why = because);
    };
    const pace = Math.max(r.v, 1.5);
    scan: for (let d = RIDE.step; d <= need + RIDE.step; d += RIDE.step) {
      const p = this.ahead(r, d), t = d / pace, before = d - RIDE.step - RIDE.room;
      if (!p) break;
      for (const w of walkers)
        for (const at of [0, t, t + RIDE.late]) {
          const u = Math.min(at, RIDE.foresee);
          if (awayFrom(got.box, p, w.x + w.vx * u, w.y + w.vy * u) >= w.r + RIDE.beside) continue;
          stops(before, 'there', w.id);
          break scan;
        }
      for (const v of drivers)
        for (const at of [0, Math.min(t, RIDE.foresee)]) {
          if (!hullsMeet(got.box, p, v.box, { x: v.pose.x + v.vx * at, y: v.pose.y + v.vy * at, heading: v.pose.heading }, RIDE.apart)) continue;
          stops(before, 'there', v.id);
          break scan;
        }
      for (const o of riders) {
        if (!hullsMeet(got.box, p, o.box, o.pose, RIDE.apart)) continue;
        stops(before, 'there', o.ride.id);
        break scan;
      }
    }
    // What was not there when its course was made: a thing put down, a car somebody left.
    const far = Math.min(need, gap + RIDE.room), clear = this.world.clear(r.id, []).clear, end = this.ahead(r, far);
    if (end && !clear(end.x, end.y, end.heading, 0))
      for (let d = RIDE.step; ; d += RIDE.step) {
        const p = d < far ? this.ahead(r, d) : undefined;
        if (p && clear(p.x, p.y, p.heading, 0)) continue;
        stops(d - RIDE.step - RIDE.room / 2, 'there');
        break;
      }
    // Where its way meets another's one of the two waits; and nobody goes where they could not go out again, across everybody's way.
    const free = gap, before = who;
    for (const m of meets) {
      if (m.stop !== undefined) stops(m.stop, 'meets', m.o.id);
      if (free < m.to && before !== m.o.id && m.from > RIDE.near && m.to - m.from < RIDE.across) stops(m.from - RIDE.room / 2, 'there', before);
    }
    // Before the rails, unless it gets off them on the other side before anybody comes.
    const on = r.ways.reduce((n, w) => n + (w.course?.len ?? 0), -r.s);
    if (crosses && (Math.min(gap, on) < rail[1] || this.trainComes(r, got, rail))) stops(rail[0] - RIDE.room / 2, 'rails', gap < rail[1] ? who : undefined);
    (r.gap = gap), (r.by = who), (r.why = why);
  }

  /** The next rails of a line on its way (from, to, tiles from where it is; from is negative once it is on them). */
  private railAhead(r: Ride): readonly [number, number] | undefined {
    let from = -r.s;
    for (const w of r.ways) {
      if (!w.course) return undefined;
      for (const [a, b] of w.rails) if (from + b > 0) return [from + a, from + b];
      from += w.course.len;
    }
    return undefined;
  }

  /** Whether a train is on the rails before a rider while it would be. */
  private trainComes(r: Ride, got: Rolling, [a, b]: readonly [number, number]): boolean {
    const mine: VehiclePose[] = [];
    for (let d = Math.max(0, a); d <= b; d += 1) ((p) => p && mine.push(p))(this.ahead(r, d));
    for (let t = Math.max(0, a / Math.max(r.v, RIDE.crossing) - 1); t <= b / RIDE.crossing + RIDE.rails; t += 0.4)
      for (const c of this.world.trains(t)) if (mine.some((p) => hullsMeet(got.box, p, c.box, c.pose, 0.3))) return true;
    return false;
  }

  /** The way of a rider as a whole, over the courses it has. */
  private pathOf(r: Ride): Itinerary {
    const of = r.ways.flatMap((w) => (w.course ? [w.course] : [])).slice(0, Math.max(0, r.ways.findIndex((w) => !w.course) >= 0 ? r.ways.findIndex((w) => !w.course) : r.ways.length));
    const had = this.paths.get(r.id);
    if (had && had.of.length === of.length && had.of.every((c, k) => c === of[k])) return had;
    const path = itinerary(of);
    this.paths.set(r.id, path);
    return path;
  }

  private passingOf(r: Ride, box: HullBox, o: Ride, its: HullBox): Passing | undefined {
    const low = r.id < o.id, key = low ? `${r.id}|${o.id}` : `${o.id}|${r.id}`, a = this.pathOf(low ? r : o), b = this.pathOf(low ? o : r), had = this.pairs.get(key);
    // Who has no way ahead stands there: that is for the eyes.
    if (!a.of.length || !b.of.length) return undefined;
    if (had && had.a === a && had.b === b) return had.how;
    const how = passing(a, low ? box : its, b, low ? its : box);
    this.pairs.set(key, { a, b, ...(how ? { how } : {}) });
    return how;
  }

  /**
   * Where the way of a rider meets another's ahead (from, to: tiles from where it is), and how far it goes before it waits for the other (`stop`): never to where the two could not both go on. Who comes
   * there first goes on by where the other is; the other by where that one may be before it could stop. Undefined where their ways do not meet any more.
   */
  private meets(r: Ride, got: Rolling, o: Ride, its: HullBox, need: number): { o: Ride; from: number; to: number; stop?: number } | undefined {
    const how = this.passingOf(r, got.box, o, its);
    if (!how) return undefined;
    const low = r.id < o.id, M = RIDE.meet, i = stepAt(r.s), j = stepAt(o.s), [n, m] = low ? [how.n, how.m] : [how.m, how.n];
    const shut = (p: number, q: number): boolean => !!how.shut[low ? p * how.m + q : q * how.m + p], mine = low ? how.lastB : how.lastA, other = low ? how.lastA : how.lastB;
    let from = i + 1;
    while (from < n && mine[from] < j) from++;
    if (from >= n) return undefined;
    let to = from;
    while (to + 1 < n && mine[to + 1] >= j) to++;
    const at = { o, from: from * M - r.s, to: (to + 1) * M - r.s };
    // They are where they should not be together already: what each has before it says who goes.
    if (at.from > need + 1 || shut(Math.min(i, n - 1), Math.min(j, m - 1))) return at.from > need + 1 ? undefined : at;
    let there = j + 1;
    while (there < m && other[there] < i) there++;
    // Where only one of the two may go on now, that one; then who does not only wait for the other; then who is there first.
    const [on, goes] = [!shut(Math.min(i + 1, n - 1), Math.min(j, m - 1)), !shut(Math.min(i, n - 1), Math.min(j + 1, m - 1))];
    const [a, b] = [this.stuck(r, o), this.stuck(o, r)], late = this.soon(at.from, r) - this.soon(there * M - o.s, o);
    const first = on !== goes ? on : a !== b ? b : Math.abs(late) < 1e-6 ? r.id < o.id : late < 0;
    const far = Math.min(m - 1, first ? j + (o.v > 0.05 ? 1 : 0) : j + 1 + Math.ceil(((o.v * o.v) / (2 * COURSE.brake) + 0.5) / M));
    for (let p = i + 1; p < n && (p - 1) * M - r.s <= need + 1; p++) for (let q = Math.min(j, m - 1); q <= far; q++) if (shut(p, q)) return { ...at, stop: (p - 1) * M - r.s - 0.05 };
    return at;
  }

  /** In how many seconds a rider is so far on: from its hour, if it waits for it. */
  private soon(d: number, x: Ride): number {
    return Math.max(0, d) / Math.max(x.v, 1.5) + (x.s === 0 && x.ways[0] ? Math.max(0, x.ways[0].from - this.world.now()) : 0);
  }

  /** Whether a rider that should go first does not: it has stood for a while, not for the other's turn; or it means to stay where it is. */
  private stuck(x: Ride, other: Ride): boolean {
    return (x.still > RIDE.yield && !(x.by === other.id && x.why === 'meets')) || this.stays(x);
  }
}
