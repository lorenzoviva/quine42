// What goes by land rolls (T833, ADR-0453): on wheels, on runners, pushed by hand, never as a boat on the ground. Here its step (`landStep`), what its wing only just touches (`grazed`)
// and what whoever drives it does for the way their keys say (`drive`): the keys say one of eight ways, the street has lamps, corners and parked cars. Pure functions: whether the hull
// stands at a pose is asked of the kernel (`Fits`), which alone moves it.

import { LANDCRAFT } from '../mj/classes';
import { finite, HELM_BEHIND, HELM_EASE, HELM_POWER, HELM_TURN_WAY, HELM_WAYS, helmCourse, ordersToward, REVERSE, TURN_AT_REST, turnBetween, VEHICLE_LIMITS, within, type HelmWay, type VehiclePose, type VehicleSpec, type VehicleState } from './vehicle';

/** Whether a hull stands at a pose: on what carries it, in nothing solid. */
export type Fits = (x: number, y: number, heading: number) => boolean;

// --- The step ------------------------------------------------------------------------------------------------------------------------

/**
 * How what goes by land rolls: `axle`, how far behind its middle the axle that follows is, and `curve`, how tight it turns, as shares of its length (a car of four tiles comes round in a
 * street of eight), never tighter than `least` (tiles), the curve of what is pushed by hand, which turns about its middle; `grip`, how hard its wheels hold in a curve for each radian a second its manifest
 * lets it turn, and `brake`, how hard they stop it (tiles a second squared).
 */
export const WHEELS = { axle: 0.28, curve: 0.6, least: 1, grip: 8, brake: 10 } as const;

/** What a land vehicle's wheels do, by its length: how far behind its middle its axle is, the radius of its tightest curve (tiles), how fast it goes round it. */
export function wheelsOf(spec: Pick<VehicleSpec, 'kind' | 'turn'>, length: number): { axle: number; tight: number; round: number } {
  const long = Math.max(0.5, finite(length) ? length : 1);
  const afoot = spec.kind !== undefined && LANDCRAFT[spec.kind].ride === 'afoot';
  const tight = afoot ? WHEELS.least : Math.max(WHEELS.least, WHEELS.curve * long);
  return { axle: afoot ? 0 : WHEELS.axle * long, tight, round: Math.min(Math.sqrt(WHEELS.grip * spec.turn * tight), VEHICLE_LIMITS.turn[1] * tight) };
}

/** One step of a land vehicle: its new way and turn, how it moves if nothing stops it, and how if it may only turn (`pivot`) or only go straight (`ahead`). */
export interface LandStep {
  speed: number;
  turn: number;
  dyaw: number;
  dx: number;
  dy: number;
  pivot: readonly [number, number];
  ahead: readonly [number, number];
}

/**
 * One step of what goes by land. Its bow swings round the axle behind, which goes where the bow points, so it comes away from a wall it stands along and its tail follows; it takes a
 * curve no tighter than its wheels let it and no faster than they hold, slowing down for it as who drives does; it stops on its brakes, never adrift. Still, held by something, it comes
 * round where it is. `push`: the share of its way it makes (`hullPace`).
 */
export function landStep(v: VehicleState, spec: VehicleSpec, length: number, dt: number, push = 1): LandStep {
  const { axle, tight, round } = wheelsOf(spec, length);
  const p = Number.isFinite(push) ? Math.max(0, push) : 1;
  const power = v.helm !== undefined ? Math.max(v.power, HELM_POWER) : v.power;
  const steer = v.anchored ? 0 : within(v.steer, [-1, 1]);
  const asked = v.anchored ? 0 : (v.thrust >= 0 ? v.thrust : v.thrust * REVERSE) * power * p * spec.speed;
  const most = Math.abs(steer) > 1e-6 ? round / Math.sqrt(Math.abs(steer)) : Infinity;
  const target = within(asked, [-most, most]);
  // Gathering way with its engine, its horse, its legs; losing it on the brakes.
  const slows = Math.abs(target) < Math.abs(v.speed) || target * v.speed < 0;
  const a = (slows ? Math.max(WHEELS.brake, spec.accel) : spec.accel) * dt;
  const speed = v.speed + within(target - v.speed, [-a, a]);
  const way = Math.abs(speed), held = way > 1e-6 ? (WHEELS.grip * spec.turn) / way : Infinity;
  const turn = steer * Math.min(VEHICLE_LIMITS.turn[1], held, Math.max(way / tight, TURN_AT_REST * spec.turn));
  const dyaw = turn * dt, h = v.heading + dyaw;
  const pivot: readonly [number, number] = [axle * (Math.sin(h) - Math.sin(v.heading)), axle * (Math.cos(h) - Math.cos(v.heading))];
  return { speed, turn, dyaw, dx: Math.sin(h) * speed * dt + pivot[0], dy: Math.cos(h) * speed * dt + pivot[1], pivot, ahead: [Math.sin(v.heading) * speed * dt, Math.cos(v.heading) * speed * dt] };
}

/**
 * How what goes by land passes what it only just meets: pushed aside by it, by `step` tiles up to `most`, so fast (`pace`, tiles a second), if then it goes on so far (`on`, tiles); past
 * it no faster than `way` (tiles a second). A wall stops it; a lamp its wing touches does not.
 */
export const GRAZE = { step: 0.1, most: 0.6, pace: 2, on: 0.3, way: 1.5 } as const;

/** Where what goes by land is now, pushed aside by what it only just meets as it goes `sense` (1 ahead, −1 astern); undefined where that does not let it by. */
export function grazed(at: VehiclePose, sense: number, dt: number, fits: Fits): VehiclePose | undefined {
  const fx = Math.sin(at.heading) * sense, fy = Math.cos(at.heading) * sense, cx = Math.cos(at.heading), cy = -Math.sin(at.heading);
  for (let k = 1; k * GRAZE.step <= GRAZE.most + 1e-9; k++)
    for (const side of [k * GRAZE.step, -k * GRAZE.step]) {
      if (!fits(at.x + cx * side + fx * GRAZE.on, at.y + cy * side + fy * GRAZE.on, at.heading)) continue;
      const now = within(side, [-GRAZE.pace * dt, GRAZE.pace * dt]);
      // Aside, giving back a little of its way where what it meets does not lie square to it.
      for (const back of [0, Math.abs(now)]) {
        const x = at.x + cx * now - fx * back, y = at.y + cy * now - fy * back;
        if (fits(x, y, at.heading)) return { x, y, heading: at.heading };
      }
    }
  return undefined;
}

// --- Who drives ----------------------------------------------------------------------------------------------------------------------

/**
 * How who drives by land keeps clear of what is before them: how far ahead they look (`reach`, tiles, over the way it takes to stop) and how finely (`step`: less than a post is wide); how
 * far aside they go round something and by how much a time (`aside`, `lane`); past `turning` off the bow (radians) the way asked is a corner, which they wait for so many tiles
 * (`corner`); how far back they go to come away from what is right before them (`back`); how often they look, and how often for a way back (`every`, `again`, seconds); how many poses
 * they weigh for one (`poses`).
 */
export const LOOK_AHEAD = { reach: 2.5, step: 0.4, aside: 3.2, lane: 0.4, turning: 0.5, corner: 4.8, back: 4.8, every: 0.1, again: 1, poses: 600 } as const;

/**
 * What who drives a land vehicle is doing: the way their keys say (`course`), the line along it they keep (`lane`, its distance from the origin across the way; none, any), straight on
 * until a corner (`waits`), or astern until they are where they mean to go on from (`back`), the helm so (`steer`).
 */
export interface Driving {
  course: number;
  lane?: number;
  waits?: true;
  back?: VehiclePose & { steer: number };
}

/**
 * Who drives a land vehicle: what they are doing, when they last looked and last sought a way back (the world's seconds), whether they back from something they touched (`hit`). Only
 * while they drive; never saved.
 */
export interface Driver {
  doing?: Driving;
  looked: number;
  sought: number;
  hit?: boolean;
}

/** Who sits down to drive: they look at once. */
export const newDriver = (): Driver => ({ looked: -Infinity, sought: -Infinity });

/** How what goes by land takes a way at its back (`HELM_WAYS`): who is astride of it or behind it turns round with it. */
const wayOf = (spec: Pick<VehicleSpec, 'kind'>): HelmWay => ((ride) => (ride === 'astride' || ride === 'afoot' ? HELM_WAYS.body : HELM_WAYS.wheels))(spec.kind && LANDCRAFT[spec.kind].ride);

/** The distance of a point from the origin across a heading: the line along it the point is on. */
const laneOf = (x: number, y: number, course: number): number => x * Math.cos(course) - y * Math.sin(course);

/** The heading that brings who is at a point onto the line they keep, from as far as `near` before it (tiles). */
const ontoLane = (d: Driving, x: number, y: number, near: number): number => (d.lane === undefined ? d.course : d.course + within(Math.atan2(d.lane - laneOf(x, y, d.course), near), [-0.9, 0.9]));

/** The helm and the way of who drives, for what they are doing; undefined once they have backed as far as they meant (they look again). */
export function driveOrders(d: Driving, v: VehicleState, spec: VehicleSpec, length: number, at: { x: number; y: number }): { thrust: number; steer: number } | undefined {
  if (d.back) {
    const left = (at.x - d.back.x) * Math.sin(v.heading) + (at.y - d.back.y) * Math.cos(v.heading);
    return left > 0.05 && !(v.bumped && v.thrust < 0) ? { thrust: -1, steer: d.back.steer } : undefined;
  }
  // As slowly as the corner they are waiting for is taken.
  if (d.waits) return { thrust: Math.min(HELM_TURN_WAY, wheelsOf(spec, length).round / spec.speed), steer: 0 };
  const plain = Math.max(Math.cos(turnBetween(v.heading, d.course)), HELM_TURN_WAY);
  const o = ordersToward(ontoLane(d, at.x, at.y, Math.max(1, 0.7 * length)), v, wayOf(spec));
  return { thrust: Math.min(plain, Math.max(o.thrust, HELM_TURN_WAY)), steer: o.steer };
}

/**
 * What who drives a land vehicle does for the way their keys say: on along the line they are on where it is free; round what is in the way, on the nearest line that is; at a corner that is
 * not there yet, straight on until it is; right against something with room round it (`stuck`), back a little first. Whoever drives a car of two tiles down a street of four goes where
 * they ask, and not into the lamp. `was`: what they were doing. Where nothing is better than what was asked, that: a wall stops them where they went.
 */
export function driveBy(v: VehicleState, spec: VehicleSpec, length: number, at: { x: number; y: number }, course: number, fits: Fits, was?: Driving, stuck = v.bumped === true): Driving {
  const ds = LOOK_AHEAD.step, reach = LOOK_AHEAD.reach + (v.speed * v.speed) / (2 * WHEELS.brake);
  /**
   * How far one goes doing it before something is in the way, as they would go, slowing down and turning as the wheels let them; and how much of that is the way asked (`on`). Up to
   * `most` the way asked, or of the arc of a corner, `straight` on before it.
   */
  const free = (d: Driving, most = reach, from?: VehiclePose, straight?: number): { far: number; on: number } => {
    const u: VehicleState = { ...v, bumped: false, ...(from ? { speed: 0, heading: from.heading } : {}) }, p = from ? { x: from.x, y: from.y } : { ...at };
    const sx = Math.sin(course), sy = Math.cos(course), start = p.x * sx + p.y * sy;
    for (let far = 0, i = 0, on = 0; ; i++) {
      if ((straight === undefined ? on : far) >= most || i > 60) return { far, on };
      Object.assign(u, driveOrders(straight !== undefined && far < straight ? { course, waits: true } : d, u, spec, length, p));
      u.speed = Math.max(u.speed, Math.min(1, spec.speed));
      // One step of the way at most, gathering speed in it: nothing is stepped over.
      const dt = (Math.sqrt(u.speed * u.speed + 4 * spec.accel * ds) - u.speed) / (2 * spec.accel), st = landStep(u, spec, length, dt);
      (p.x += st.dx), (p.y += st.dy), (u.heading += st.dyaw), (u.speed = st.speed);
      if (!fits(p.x, p.y, u.heading)) return { far, on };
      far += Math.max(0.1, st.speed * dt);
      on = p.x * sx + p.y * sy - start;
    }
  };
  const same = was && Math.abs(turnBetween(was.course, course)) < 1e-6 ? was : undefined;
  const off = Math.abs(turnBetween(v.heading, course));
  if (off > LOOK_AHEAD.turning) {
    // Round a corner, slowing down for it: now, if there is room; else as soon as there is, if that is soon; else now all the same, and what is there stops it. Never on from the way back.
    const d: Driving = { course }, round = wheelsOf(spec, length).tight * off + length / 2;
    for (let on = 0; on <= (off > HELM_BEHIND ? 0 : LOOK_AHEAD.corner); on += 2 * ds) {
      const { far } = free(d, on + round, undefined, on);
      if (far >= on + round) return on ? { course, waits: true } : d;
      if (far < on) break;
    }
    return d;
  }
  const mine = same?.lane ?? laneOf(at.x, at.y, course), here: Driving = { course, lane: mine };
  let best = here, most = free(here);
  for (let k = 1; most.on < reach && k * LOOK_AHEAD.lane <= LOOK_AHEAD.aside; k++)
    for (const side of [1, -1]) {
      const d: Driving = { course, lane: mine + side * k * LOOK_AHEAD.lane }, got = free(d);
      // Farther the way asked, not farther round: before a wall every line is as short.
      if (got.on >= reach) return d;
      if (got.on > most.on + ds) (best = d), (most = got);
    }
  if (most.far >= 2 * ds || !stuck) return best;
  return wayBack(v, spec, length, at, course, mine, fits, free) ?? best;
}

/**
 * Right against something: the nearest line that is open from here on, and back as far as it takes to come onto it, straight or with the helm round. Undefined where there is none: against
 * a wall one stays.
 */
function wayBack(v: VehicleState, spec: VehicleSpec, length: number, at: { x: number; y: number }, course: number, mine: number, fits: Fits, free: (d: Driving, most: number, from: VehiclePose) => { on: number }): Driving | undefined {
  const ds = LOOK_AHEAD.step, on = at.x * Math.sin(course) + at.y * Math.cos(course);
  let poses = LOOK_AHEAD.poses;
  const open = (lane: number): boolean => {
    for (let k = 0; k <= length + LOOK_AHEAD.reach; k += ds) if (poses-- <= 0 || !fits(lane * Math.cos(course) + (on + k) * Math.sin(course), (on + k) * Math.cos(course) - lane * Math.sin(course), course)) return false;
    return true;
  };
  for (let k = 0; k * LOOK_AHEAD.lane <= LOOK_AHEAD.aside; k++)
    for (const lane of k ? [mine + k * LOOK_AHEAD.lane, mine - k * LOOK_AHEAD.lane] : [mine]) {
      if (!open(lane)) continue;
      const d: Driving = { course, lane }, toward = Math.sign(lane - laneOf(at.x, at.y, course)) || 1;
      for (const steer of [0, toward, -toward]) {
        const u: VehicleState = { ...v, bumped: false, speed: -Math.min(1, spec.speed * REVERSE), thrust: -1, steer }, p = { ...at };
        for (let i = 1; i * ds <= LOOK_AHEAD.back; i++) {
          const st = landStep(u, spec, length, ds / Math.abs(u.speed));
          (p.x += st.dx), (p.y += st.dy), (u.heading += st.dyaw);
          if (poses-- <= 0) return undefined;
          if (!fits(p.x, p.y, u.heading)) break;
          if (i % 2) continue;
          const from: VehiclePose = { x: p.x, y: p.y, heading: u.heading }, far = i * ds + LOOK_AHEAD.reach + length / 2;
          poses -= Math.ceil(far / ds);
          if (free(d, far, from).on >= far) return { ...d, back: { ...from, steer } };
        }
      }
    }
  return undefined;
}

/**
 * What who holds the helm of a land vehicle asks of it now (the counterpart of `helmOrders`, ADR-0357): the way their keys say, as they would drive it. They look every so often
 * (`LOOK_AHEAD`), less while something stops them, and go on doing what they were doing in between. Astern as every hull, where the way asked is behind it.
 */
export function drive(who: Driver, held: (action: string) => boolean, v: VehicleState, spec: VehicleSpec, length: number, at: { x: number; y: number }, now: number, fits: Fits): { thrust: number; steer: number } {
  const course = helmCourse(held);
  if (course === undefined) return delete who.doing, { thrust: 0, steer: 0 };
  // From what one touched one backs until one points away from it.
  if (v.bumped) who.hit = true;
  else if (v.speed > 0) who.hit = false;
  const way = wayOf(spec), plain = ordersToward(course, v, who.hit ? { ...way, keep: HELM_EASE } : way);
  if (plain.thrust < 0 && !who.doing?.back) return delete who.doing, plain;
  const same = who.doing?.course === course ? who.doing : undefined;
  const goes = same && (same.back || now - who.looked < LOOK_AHEAD.every * (v.bumped ? 3 : 1)) ? driveOrders(same, v, spec, length, at) : undefined;
  if (goes) return goes;
  const seeks = v.bumped === true && now - who.sought >= LOOK_AHEAD.again;
  who.looked = now;
  if (seeks) who.sought = now;
  who.doing = driveBy(v, spec, length, at, course, fits, same, seeks);
  return driveOrders(who.doing, v, spec, length, at) ?? plain;
}

// --- The hull that looks -------------------------------------------------------------------------------------------------------------

/** The box of a hull (tiles, in its own frame) by its points (`hullPoints`): across from, to; along its bow from, to. */
export function hullBox(points: Float64Array): readonly [number, number, number, number] {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < points.length; i += 2) (x0 = Math.min(x0, points[i])), (x1 = Math.max(x1, points[i])), (y0 = Math.min(y0, points[i + 1])), (y1 = Math.max(y1, points[i + 1]));
  return points.length ? [x0, x1, y0, y1] : [0, 0, 0, 0];
}

/**
 * The rim of a hull: of its points the outermost of every row and of every line across, what meets something first as it goes. Who looks where there is room for it looks with these, a
 * third of them.
 */
export function hullRim(points: Float64Array): Float64Array {
  const rows = new Map<number, [number, number]>(), lines = new Map<number, [number, number]>();
  const key = (n: number) => Math.round(n * 1000);
  const widen = (m: Map<number, [number, number]>, k: number, i: number, at: number) => {
    const e = m.get(k);
    if (!e) return void m.set(k, [i, i]);
    if (points[i + at] < points[e[0] + at]) e[0] = i;
    if (points[i + at] > points[e[1] + at]) e[1] = i;
  };
  for (let i = 0; i < points.length; i += 2) widen(rows, key(points[i + 1]), i, 0), widen(lines, key(points[i]), i, 1);
  const kept = new Set([...rows.values(), ...lines.values()].flat());
  return Float64Array.from([...kept].flatMap((i) => [points[i], points[i + 1]]));
}
