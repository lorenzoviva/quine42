// The streets a land vehicle is tried in (T833, ADR-0453), without a world: blocks of a town drawn tile by tile (a street of 2 · 4 · 2 tiles, a lane of 1 · 2 · 1, an avenue of 3 · 6 · 3),
// their walls, the lamps on the kerbs, cars parked now and then; and somebody who drives round a block of it as a person does, the key of the street they are in held, the one of the
// next a little early or a little late. Used by `mezzi-di-terra.test.ts` and by the bench `lab/banco/mezzi/guida.ts`.

import { LANDCRAFT, type LandKind } from '../src/mj/classes';
import { HELM_WAYS, helmCourse, helmOrders, hullPoints, newVehicle, ordersToward, toWorld, vehicleSpecOf, vehicleStep, type VehicleSpec, type VehicleState } from '../src/kernel/vehicle';
import { drive, GRAZE, grazed, hullBox, hullRim, landStep, newDriver, type Fits } from '../src/kernel/wheels';

/** The numbers the Physicist gave the vehicles of the three worlds of T743. */
export const SAID: Readonly<Record<LandKind, { speed: number; accel: number; turn: number }>> = {
  bicycle: { speed: 7.5, accel: 2.2, turn: 1.6 },
  motorbike: { speed: 7.5, accel: 3, turn: 1.4 },
  handcart: { speed: 2.5, accel: 1, turn: 0.8 },
  cart: { speed: 1.5, accel: 0.4, turn: 0.4 },
  carriage: { speed: 4, accel: 1.2, turn: 0.55 },
  car: { speed: 7, accel: 1.8, turn: 0.9 },
  van: { speed: 6, accel: 1.4, turn: 0.8 },
  bus: { speed: 5, accel: 1, turn: 0.7 },
};

/** The side of a block of houses, and how many blocks a side the town has. */
export const BLOCK = 14, BLOCKS = 3;

export interface Town {
  /** The tiles of a sidewalk, of the road, of a whole street; how wide the town is. */
  walk: number;
  road: number;
  street: number;
  side: number;
  walls: ReadonlySet<string>;
  /** The lamps, on the kerb tile of the sidewalks, leaning on the kerb: posts of half a tile. */
  posts: ReadonlyArray<readonly [number, number]>;
  /** The cars parked with two wheels on the sidewalk, one a block and a side. */
  cars: ReadonlyArray<{ x: number; y: number; h: number }>;
  /** Whether a point is in something. */
  hit(x: number, y: number): boolean;
}

/** A town of streets so wide, with its lamps (a lane has none) and, asked, its parked cars. */
export function town(walk: number, road: number, parked = false): Town {
  const street = 2 * walk + road, step = BLOCK + street, side = BLOCKS * BLOCK + (BLOCKS + 1) * street;
  const isStreet = (v: number) => v % step < street, key = (x: number, y: number) => `${x},${y}`;
  const walls = new Set<string>();
  for (let y = -3; y < side + 3; y++) for (let x = -3; x < side + 3; x++) if (x < 0 || y < 0 || x >= side || y >= side || (!isStreet(x) && !isStreet(y))) walls.add(key(x, y));
  const posts: Array<[number, number]> = [], cars: Array<{ x: number; y: number; h: number }> = [];
  for (let s = 0; s <= BLOCKS; s++) {
    const at = s * step;
    for (let v = 3; walk > 1 && v < side; v += 8) {
      if (!isStreet(v)) posts.push([at + walk - 0.25, v + 0.5], [v + 0.5, at + walk + road + 0.25]);
      if (!isStreet(v + 4)) posts.push([at + walk + road + 0.25, v + 4.5], [v + 4.5, at + walk - 0.25]);
    }
    if (parked) for (let b = 0; b < BLOCKS; b++) cars.push({ x: at + walk + 0.5, y: b * step + street + 9.5, h: 0 }, { x: b * step + street + 9.5, y: at + walk + road - 0.5, h: Math.PI / 2 });
  }
  const hit = (px: number, py: number): boolean => {
    if (walls.has(key(Math.floor(px), Math.floor(py)))) return true;
    for (const [a, b] of posts) if (Math.abs(px - a) < 0.25 && Math.abs(py - b) < 0.25) return true;
    for (const c of cars) {
      const u = (px - c.x) * Math.cos(c.h) - (py - c.y) * Math.sin(c.h), v = (px - c.x) * Math.sin(c.h) + (py - c.y) * Math.cos(c.h);
      if (Math.abs(u) < 0.95 && Math.abs(v) < 1.95) return true;
    }
    return false;
  };
  return { walk, road, street, side, walls, posts, cars, hit };
}

/** The hull of a kind, a full box a little smaller than its own as its generics are, and its numbers. */
export function hullOf(kind: LandKind): { spec: VehicleSpec; points: Float64Array; rim: Float64Array; length: number } {
  const [w, l] = LANDCRAFT[kind].tiles, X = Math.round(w * 20 * 0.92), Y = Math.round(l * 20 * 0.97);
  const points = hullPoints(new Uint8Array(X * Y).fill(1), X, Y, 20), box = hullBox(points);
  return { spec: vehicleSpecOf({ medium: 'land', kind, ...SAID[kind] })!, points, rim: hullRim(points), length: box[3] - box[2] };
}

/** Whether a hull stands at a pose among what `hit` says. */
export const fitsAmong = (points: Float64Array, hit: (x: number, y: number) => boolean): Fits => (x, y, h) => {
  for (let i = 0; i < points.length; i += 2) {
    const [dx, dy] = toWorld(points[i], points[i + 1], h);
    if (hit(x + dx, y + dy)) return false;
  }
  return true;
};

/** What a step of the kernel does with a land vehicle (`Kernel.driveVehicle`, without the rest of the world): where it goes, whether something stopped it. */
export function rolls(v: VehicleState, spec: VehicleSpec, length: number, at: { x: number; y: number }, dt: number, fits: Fits): { moved: boolean; bumped: boolean; grazes: boolean } {
  const st = landStep(v, spec, length, dt);
  Object.assign(v, { speed: st.speed, turn: st.turn });
  const moving = Math.abs(st.speed) > 1e-6;
  const tries = [{ x: at.x + st.dx, y: at.y + st.dy, h: v.heading + st.dyaw }, { x: at.x + st.pivot[0], y: at.y + st.pivot[1], h: v.heading + st.dyaw }, { x: at.x + st.ahead[0], y: at.y + st.ahead[1], h: v.heading }];
  let k = tries.findIndex((p) => (p.x !== at.x || p.y !== at.y || p.h !== v.heading) && fits(p.x, p.y, p.h));
  const aside = moving && k < 0 ? grazed({ ...at, heading: v.heading }, Math.sign(v.speed) || 1, dt, fits) : undefined;
  if (aside) {
    (tries[3] = { x: aside.x, y: aside.y, h: aside.heading }), (k = 3);
    v.speed = Math.sign(v.speed) * Math.min(Math.abs(v.speed), GRAZE.way);
  }
  const bumped = moving && (k < 0 || k === 1);
  if (bumped) Object.assign(v, { speed: 0, bumped: true });
  else if (moving) delete v.bumped;
  if (k >= 0) Object.assign(at, { x: tries[k].x, y: tries[k].y }), (v.heading = tries[k].h);
  return { moved: k >= 0, bumped, grazes: !!aside };
}

/** How early (tiles before the middle of the crossing) the new key is pressed at each corner: a person is never just on time. */
const EARLY = [1.5, 0, 3, -1];

/** What came of a turn of a block: whether it was finished, in how long (seconds), how many times it hit something, how long it stood, grazed, went astern; where it ended and its track. */
export interface Round {
  done: boolean;
  corner: number;
  seconds: number;
  bumps: number;
  still: number;
  grazing: number;
  astern: number;
  x: number;
  y: number;
  heading: number;
  track: Array<[number, number]>;
}

/**
 * Somebody drives a kind round the block in the middle of a town, right or left, from where it was parked: two wheels on the sidewalk, or in the middle of the street. `how`: as one drives
 * (T833), straight where the key says (`straight`), as before T833 (`before`: a boat on the land). `each`: what is looked at as they go.
 */
export function goRound(t: Town, kind: LandKind, right: boolean, how: 'drives' | 'straight' | 'before' = 'drives', each?: (seconds: number, corner: number, at: { x: number; y: number }, v: VehicleState, doing: unknown) => void): Round {
  const { spec, points, rim, length } = hullOf(kind), fits = fitsAmong(points, t.hit), sees = fitsAmong(rim, t.hit), step = BLOCK + t.street;
  const middle = (i: number) => i * step + t.street / 2, along = right ? Math.PI / 2 : 0;
  const route = right ? [[2, 1], [2, 2], [1, 2], [1, 1]] : [[1, 2], [2, 2], [2, 1], [1, 1]];
  const kerb = right ? { x: step + t.street + 3.5, y: step + t.walk + t.road - 0.5 } : { x: step + t.walk + 0.5, y: step + t.street + 3.5 };
  const at = [kerb, ...[4, 5, 6, 2, 1, 0].map((k) => (right ? { x: step + t.street + k, y: middle(1) } : { x: middle(1), y: step + t.street + k }))].find((p) => fits(p.x, p.y, along)) ?? kerb;
  const v: VehicleState = { ...newVehicle(along), anchored: false, helm: 'me' }, who = newDriver();
  const out: Round = { done: false, corner: 0, seconds: 0, bumps: 0, still: 0, grazing: 0, astern: 0, x: at.x, y: at.y, heading: along, track: [] };
  let was = false, from = [1, 1];
  const dt = 1 / 60;
  for (; out.seconds < 180 && out.corner < route.length; out.seconds += dt) {
    const to = route[out.corner], sx = Math.sign(to[0] - from[0]), sy = Math.sign(to[1] - from[1]);
    if ((sx ? (middle(to[0]) - at.x) * sx : (middle(to[1]) - at.y) * sy) < EARLY[out.corner]) {
      (from = to), out.corner++;
      continue;
    }
    const key = sx ? (sx > 0 ? 'right' : 'left') : sy > 0 ? 'down' : 'up', held = (q: string) => q === key;
    Object.assign(v, how === 'before' ? helmOrders(held, v) : how === 'straight' ? ordersToward(helmCourse(held)!, v, HELM_WAYS.wheels) : drive(who, held, v, spec, length, at, out.seconds, sees));
    each?.(out.seconds, out.corner, at, v, who.doing);
    let moved = true, bumped = false;
    if (how === 'before') {
      const st = vehicleStep(v, spec, dt), tries = [{ x: at.x + st.dx, y: at.y + st.dy, h: v.heading + st.dyaw }, { x: at.x, y: at.y, h: v.heading + st.dyaw }, { x: at.x + st.dx, y: at.y + st.dy, h: v.heading }];
      Object.assign(v, { speed: st.speed, turn: st.turn });
      const k = tries.findIndex((p) => fits(p.x, p.y, p.h));
      bumped = k < 0 || k === 1;
      if (bumped) Object.assign(v, { speed: 0, bumped: true });
      else delete v.bumped;
      if ((moved = k >= 0)) Object.assign(at, { x: tries[k].x, y: tries[k].y }), (v.heading = tries[k].h);
    } else {
      const r = rolls(v, spec, length, at, dt, fits);
      ({ moved, bumped } = r);
      if (r.grazes) out.grazing += dt;
    }
    if (v.speed < -0.01) out.astern += dt;
    if (bumped && !was) out.bumps++;
    was = bumped;
    if (!moved) out.still += dt;
    else if (Math.round(out.seconds * 60) % 6 === 0) out.track.push([at.x, at.y]);
  }
  return Object.assign(out, { done: out.corner === route.length, x: at.x, y: at.y, heading: v.heading });
}
