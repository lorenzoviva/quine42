// The vehicle (T439, ADR-0227): a primitive of the kernel, not a boat wired in. An entity whose manifest says `vehicle` moves on what its
// medium floats or rolls on (`water`: the water one swims, `land`: the ground one walks), within the kernel's limits: who stands on its
// deck (a floor of its form, or the disc of its body while it has none) goes and turns with it; who holds its helm steers it with the keys
// that walk (up and down push, left and right turn the bow), and does not walk; the anchor (the brake, on land) holds it; the shore and
// what is solid stop it, never break it. The Council makes boats, carts and capsules of it (the void, T448, ADR-0234: a capsule at the
// landing of every land of the void, which the kernel puts there, `islands.ts → dockOf`): Lua reads it (`world.vehicle`), gives it power and a course (`world.vehicle_set`), never a place.
// Pure functions here: the limits, the manifest read without trusting it, the state kept sane, the step, the hull's points, the save.

import { toLocal, toWorld } from './frame';
export { toWorld };
import { isLandKind, LAND_KINDS, LANDCRAFT, type LandKind } from '../mj/classes';
import { crossingOf, isVoid, terrainPhysics } from './nature';
import type { TerrainDef } from './types';
import { saneTransit, type Transit } from './planets';
import { MAX_PLANETS } from './nature';

// --- What a manifest says ----------------------------------------------------------------------------------------------------------

/**
 * What a hull moves on: the water one swims, the ground one walks, the void between the lands of a world of the void (T448), the rails of
 * the nets of the world (T737, ADR-0410: `rail`, along their track and nowhere else, `track.ts`).
 */
export const VEHICLE_MEDIA = ['water', 'land', 'void', 'rail'] as const;
export type VehicleMedium = (typeof VEHICLE_MEDIA)[number];

/** How deep a hull goes: a shallow one floats on every water, a deep one only on the deep water (the sea). */
export const DRAUGHTS = ['shallow', 'deep'] as const;
export type Draught = (typeof DRAUGHTS)[number];

/**
 * The kernel's limits of a vehicle: whatever a manifest says, it stays inside them (rule 7). The speed in tiles a second (a body walks
 * 6, swims 2.4), the acceleration in tiles a second squared, the turn in radians a second at full way.
 */
export const VEHICLE_LIMITS = {
  speed: [0.5, 8],
  accel: [0.2, 4],
  turn: [0.2, 2],
  /** How sturdy its hull is (T444, ADR-0333): a blow takes off its damage divided by this; 1 a boat of planks, 4 one of iron. */
  toughness: [0.25, 4],
  /** How long it takes to go down once its hull gives way (T444), seconds: a raft at once, a galleon slowly. */
  sink: [2, 30],
} as const;

/** The vehicles of a world (a save keeps no more): beyond, a place's vehicle stays a thing of its place, Lua's is not made. */
export const MAX_VEHICLES = 32;

/**
 * The vehicles parked at once in the places of the world (T678): of their place, at the berth it gave them, not saved, gone with it; beyond,
 * a place's does not come in. Apart from `MAX_VEHICLES`, so the places of a town do not take the room of the vehicles of no place (a boat
 * someone sailed away, Lua's, a capsule).
 */
export const MAX_PARKED = 64;

/** A vehicle as the kernel reads its manifest. */
export interface VehicleSpec {
  medium: VehicleMedium;
  /** Its top speed (tiles a second). */
  speed: number;
  accel: number;
  /** How fast its bow turns at full way (radians a second). */
  turn: number;
  /** On the water: whether it floats on the shallow water too. */
  draught: Draught;
  /**
   * Whether its deck holds air (T446, ADR-0238): who stands on it breathes, whatever is under it. A vehicle of the void holds it if it says
   * nothing (a capsule is closed); another only if it says so (an open deck has the air of the tile under it).
   */
  air: boolean;
  /**
   * How much of its way the wind gives (T484, ADR-0255), 0…1: a sail. 0 (the most, a boat with oars, a cart, a capsule) the wind does not
   * move; a vessel with `sail` draws that share from the world's wind as its polar says (`wind.ts → sailPush`), the rest from its oars.
   * Only on the water; in a world without wind nothing changes.
   */
  sail: number;
  /** How sturdy its hull is (T444, ADR-0333): what a blow takes off its `hull` is divided by this, within `VEHICLE_LIMITS.toughness`. */
  toughness: number;
  /** How many seconds it takes to go down once its hull is at zero (T444), on the water; within `VEHICLE_LIMITS.sink`. */
  sink: number;
  /** On land, which kind of vehicle it is (T833, `LANDCRAFT`): how large it is and how who drives it is on it. Undefined for one written before, or by hand. */
  kind?: LandKind;
}

/** What a manifest writes of a vehicle (`vehicle`), as read: nothing of it is trusted. */
export interface VehicleSaid {
  medium?: unknown;
  speed?: unknown;
  accel?: unknown;
  turn?: unknown;
  draught?: unknown;
  air?: unknown;
  sail?: unknown;
  toughness?: unknown;
  sink?: unknown;
  kind?: unknown;
}

export const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
export const within = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const isMedium = (v: unknown): v is VehicleMedium => typeof v === 'string' && (VEHICLE_MEDIA as readonly string[]).includes(v);
const isDraught = (v: unknown): v is Draught => typeof v === 'string' && (DRAUGHTS as readonly string[]).includes(v);

/** The vehicle a manifest says, within the kernel's limits; undefined if it says none or a medium the kernel does not know. */
export function vehicleSpecOf(said: unknown): VehicleSpec | undefined {
  if (!said || typeof said !== 'object') return undefined;
  const v = said as VehicleSaid;
  if (!isMedium(v.medium)) return undefined;
  return {
    medium: v.medium,
    speed: within(finite(v.speed) ? v.speed : 3, VEHICLE_LIMITS.speed),
    accel: within(finite(v.accel) ? v.accel : 1.5, VEHICLE_LIMITS.accel),
    // On rails the track turns it (T737): as fast as the kernel lets a bow turn, so what its mirror is told of its turn is whole.
    turn: v.medium === 'rail' ? VEHICLE_LIMITS.turn[1] : within(finite(v.turn) ? v.turn : 0.8, VEHICLE_LIMITS.turn),
    draught: isDraught(v.draught) ? v.draught : 'shallow',
    air: v.air === true || (v.air !== false && v.medium === 'void'),
    sail: v.medium === 'water' && finite(v.sail) ? within(v.sail, [0, 1]) : 0,
    toughness: within(finite(v.toughness) ? v.toughness : 1, VEHICLE_LIMITS.toughness),
    sink: within(finite(v.sink) ? v.sink : SINK_SECONDS, VEHICLE_LIMITS.sink),
    ...(v.medium === 'land' && isLandKind(v.kind) ? { kind: v.kind } : {}),
  };
}

/** What the validator refuses of a manifest's `vehicle`: not an object, a medium not known, numbers outside the limits, a draught or a kind not known. */
export function vehicleSpecErrors(said: unknown): string[] {
  if (!said || typeof said !== 'object' || Array.isArray(said)) return ['vehicle deve essere un oggetto { medium, speed, accel, turn, draught }'];
  const v = said as VehicleSaid;
  const out: string[] = [];
  if (!isMedium(v.medium)) out.push(`vehicle.medium deve essere uno tra ${VEHICLE_MEDIA.join(', ')}`);
  for (const k of ['speed', 'accel', 'turn', 'toughness', 'sink'] as const) {
    const n = v[k];
    const [lo, hi] = VEHICLE_LIMITS[k];
    if (n !== undefined && (!finite(n) || n < lo || n > hi)) out.push(`vehicle.${k} sta tra ${lo} e ${hi}`);
  }
  if (v.air !== undefined && typeof v.air !== 'boolean') out.push('vehicle.air deve essere true o false');
  if (v.sail !== undefined && (!finite(v.sail) || v.sail < 0 || v.sail > 1 || v.medium !== 'water')) out.push('vehicle.sail (0-1, quanto della spinta dà il vento) solo sull’acqua');
  if (v.draught !== undefined && (!isDraught(v.draught) || v.medium !== 'water')) out.push(`vehicle.draught (${DRAUGHTS.join(', ')}) solo sull'acqua`);
  if (v.kind !== undefined && (!isLandKind(v.kind) || v.medium !== 'land')) out.push(`vehicle.kind (${LAND_KINDS.join(', ')}) solo su terra`);
  return out;
}

/**
 * Whether a tile carries a hull: on the water what one swims (the deep only, for a deep hull; never a reef, where a hull runs aground,
 * T443), on land what one walks, in the void the void alone (T448: a capsule never flies over a land, it docks at its edge). On rails no
 * tile does (T737): its track carries it, whatever lies under the track (`Kernel.driveRail`).
 */
export function carries(spec: Pick<VehicleSpec, 'medium' | 'draught'>, t: TerrainDef | undefined): boolean {
  if (!t || spec.medium === 'rail') return false;
  if (spec.medium === 'void') return isVoid(t);
  const cross = crossingOf(t);
  if (spec.medium === 'land') return cross === 'walk';
  if (cross !== 'swim') return false;
  const depth = terrainPhysics(t).depth;
  return depth === 'deep' || (spec.draught === 'shallow' && depth !== 'reef');
}

/** How far a hull reaches under the surface it goes on (tiles, T540): a shallow keel, a deep one; a cart and a capsule nothing. */
export const KEEL: Readonly<Record<Draught, number>> = { shallow: 0.5, deep: 1 };

/**
 * Whether a thing that stands under the surface (T540: a chest sunk on the seabed, T480; a barrel in a cellar, T417) passes under a hull: its
 * top (`top`, tiles) no higher than the hull's keel under the surface there (`surface`). The hull goes over it, as a swimmer does.
 */
export function underKeel(spec: Pick<VehicleSpec, 'medium' | 'draught'>, top: number, surface: number): boolean {
  if (!Number.isFinite(top) || !Number.isFinite(surface)) return false;
  return top <= surface - (spec.medium === 'water' ? KEEL[spec.draught] : 0);
}

// --- Its state: the component `vehicle` --------------------------------------------------------------------------------------------

/**
 * A vehicle now (the component `vehicle`, written only by the kernel): where its bow points (`heading`, the yaw of its form: the bow looks
 * toward (sin, cos)), its way and its turn, what it is asked (`thrust` −1…1 from the helm or Lua, `steer` −1…1, `power` 0…1 from Lua: the
 * wind in the sail, the oars, the horse), the anchor, who holds the helm (a wanderer's id), whether the last move was stopped.
 */
export interface VehicleState {
  heading: number;
  speed: number;
  turn: number;
  thrust: number;
  steer: number;
  power: number;
  anchored: boolean;
  helm?: string;
  bumped?: boolean;
  /** A voyage under way (T449, ADR-0236): only a vehicle of the void, only the kernel writes it (`travelTo`). */
  transit?: Transit;
  /**
   * What is left of its hull (T444, ADR-0333), 0…100: blows take it off (`world.vehicle_damage`, the effect `destroy`), never a bump; at 0
   * it goes down (on the water) or falls apart, and leaves a wreck. A damaged hull takes in water and makes less way (`hullPace`).
   */
  hull: number;
  /**
   * A car of a run of a line (T738, ADR-0411), which the kernel moves by its timetable: whether its doors are open (it stands at a stop) or
   * shut. Only the kernel writes it; nobody drives, holds or breaks it.
   */
  run?: RunDoors;
  /** On rails in a gallery (T851, ADR-0464): the level its track lies at; on the ground's it says none. Only the kernel writes it. */
  layer?: UnderLayer;
}

/** The levels under the ground the tracks of a line may lie at (T851), as the nets call them. */
export type UnderLayer = 'under' | 'deep';
export const isUnderLayer = (v: unknown): v is UnderLayer => v === 'under' || v === 'deep';

/** The doors of a run of a line (T738): open while it stands at a stop, shut on its way. */
export type RunDoors = 'open' | 'shut';
const isRun = (v: unknown): v is RunDoors => v === 'open' || v === 'shut';

/** A vehicle that comes into the world: still, at anchor, heading as its form faces. */
export function newVehicle(heading: number): VehicleState {
  return { heading: finite(heading) ? heading : 0, speed: 0, turn: 0, thrust: 0, steer: 0, power: 1, anchored: true, hull: HULL };
}

/** The state made sane in place (rule 7): what is not a number is nothing, what is out of range the nearest it may be. `rides`: the kernel drives it along the roads (T839); one of land that says so by itself is a cart one drives. */
export function saneVehicle(v: Partial<VehicleState> & Record<string, unknown>, spec: VehicleSpec, bands = 0, rides = false): VehicleState {
  v.heading = finite(v.heading) ? v.heading % (2 * Math.PI) : 0;
  v.speed = finite(v.speed) ? within(v.speed, [-spec.speed * REVERSE, spec.speed]) : 0;
  // By land it turns as tight as its wheels let it (T833), within the kernel's limits.
  const turn = spec.medium === 'land' ? VEHICLE_LIMITS.turn[1] : spec.turn;
  v.turn = finite(v.turn) ? within(v.turn, [-turn, turn]) : 0;
  v.thrust = finite(v.thrust) ? within(v.thrust, [-1, 1]) : 0;
  v.steer = finite(v.steer) ? within(v.steer, [-1, 1]) : 0;
  v.power = finite(v.power) ? within(v.power, [0, 1]) : 1;
  v.anchored = v.anchored !== false;
  v.hull = finite(v.hull) ? within(v.hull, [0, HULL]) : HULL;
  if (typeof v.helm !== 'string' || !v.helm) delete v.helm;
  if (v.bumped !== true) delete v.bumped;
  if (v.run !== undefined && (!isRun(v.run) || !(spec.medium === 'rail' || (rides && spec.medium === 'land')))) delete v.run;
  if (v.layer !== undefined && !(isUnderLayer(v.layer) && spec.medium === 'rail' && v.run !== undefined)) delete v.layer;
  const tr = spec.medium === 'void' ? saneTransit(v.transit, bands) : undefined;
  if (tr) v.transit = Object.assign(v.transit as Transit, tr);
  else delete v.transit;
  return v as VehicleState;
}

/** A whole hull (T444): what a new vehicle has, what blows take off. */
export const HULL = 100;
/** How long a vehicle takes to go down if its manifest says nothing (T444), seconds. */
export const SINK_SECONDS = 6;
/** The most a single blow takes off (T444): a hull is never gone at the first touch of a module that asks too much. */
export const MAX_BLOW = HULL;
/** The share of its way a hull with nothing left would still make (T444): a damaged hull takes in water, a whole one makes all of it. */
export const LEAKING_PACE = 0.4;

/** The share of its way a hull makes (T444, the `push` of `vehicleStep`): all of it whole, `LEAKING_PACE` at the last of it. */
export function hullPace(hull: number): number {
  const h = finite(hull) ? within(hull, [0, HULL]) : HULL;
  return LEAKING_PACE + ((1 - LEAKING_PACE) * h) / HULL;
}

/**
 * What a blow leaves of a hull (T444): `amount` (what a module asks, at most `MAX_BLOW` either way) divided by the hull's toughness when it
 * takes off, whole when it mends; never under 0 nor over a whole hull. What is not a number leaves it as it is.
 */
export function hullAfter(hull: number, amount: unknown, toughness: number): number {
  const h = finite(hull) ? within(hull, [0, HULL]) : HULL;
  if (!finite(amount) || amount === 0) return h;
  const a = within(amount, [-MAX_BLOW, MAX_BLOW]);
  const t = finite(toughness) && toughness > 0 ? toughness : 1;
  return within(a > 0 ? h - a / t : h - a, [0, HULL]);
}

/** Astern a vehicle makes half its way. */
export const REVERSE = 0.5;
/** At rest a hull still turns this share of its turn (a cart, a boat with oars); at full way all of it. */
export const TURN_AT_REST = 0.35;
/** The anchor (the brake) stops it this many times faster than it gathers way. */
export const ANCHOR_BRAKE = 3;

/**
 * One step of a vehicle (`dt` seconds): its new way and turn, and how it moves (tiles, radians) if nothing stops it. `push` is the share of its
 * way the world gives it now (T484: the wind in a sail, `sailPush`; 1 for what has none), over what the helm and Lua ask.
 */
export function vehicleStep(v: VehicleState, spec: VehicleSpec, dt: number, push = 1): { speed: number; turn: number; dx: number; dy: number; dyaw: number } {
  const p = Number.isFinite(push) ? Math.max(0, push) : 1;
  // Who holds the helm always has the way of their own hands (T677): Lua's power never leaves a helmsman a hull that only turns.
  const power = v.helm !== undefined ? Math.max(v.power, HELM_POWER) : v.power;
  const target = v.anchored ? 0 : (v.thrust >= 0 ? v.thrust : v.thrust * REVERSE) * power * p * spec.speed;
  const a = spec.accel * (v.anchored ? ANCHOR_BRAKE : 1) * dt;
  const speed = v.speed + within(target - v.speed, [-a, a]);
  const grip = TURN_AT_REST + (1 - TURN_AT_REST) * Math.min(1, Math.abs(speed) / spec.speed);
  const turn = v.anchored ? 0 : v.steer * spec.turn * grip;
  const dyaw = turn * dt;
  const h = v.heading + dyaw;
  return { speed, turn, dyaw, dx: Math.sin(h) * speed * dt, dy: Math.cos(h) * speed * dt };
}

/**
 * The least power a helmsman has (T677): the oars, the feet, the rope of whoever steers, when Lua says less (`power` 0 on a boat still moored
 * by its module, a sled off the snow). A hull at the helm goes where it is steered, slowly if the world says so, never only round on itself.
 */
export const HELM_POWER = 0.4;
/** Within this angle of the course (radians) the bow eases onto it (T677): the helm turns it less and less, it never swings past. */
export const HELM_EASE = 0.35;
/** The way a hull makes while it turns toward a course to one side (T677): a cart, a boat, turn while they go, faster than standing. */
export const HELM_TURN_WAY = 0.5;
/** Beyond this angle the course is behind (T677): from rest the hull goes astern while its bow comes round toward it, as a cart turns in three. */
export const HELM_BEHIND = (2 * Math.PI) / 3;

/** Under way, a hull keeps going the way it goes while the course is more than this off its bow (T677): a manoeuvre goes on until it is done. */
export const HELM_KEEP = Math.PI / 4;

/**
 * What the helmsman's keys ask (T677, ADR-0357): where to go, as walking does. The keys say a direction of the world (`up` north, the screen
 * turned by the camera, `Input.isHeld`); the bow turns toward it (`steer`, positive turns the heading up, toward the bow's left as it looks)
 * and the hull goes ahead, at least at half way while the course is to one side. Astern, the bow still coming round, when the course is behind
 * and it is at rest, or when its bow has hit something while it must still turn (a boat with its bow on the shore, a cart against a wall); once
 * going astern it goes on so until the course is within `HELM_KEEP` of its bow, as a cart turns in three; a stern that hits something goes
 * ahead again. Under way ahead it turns round going ahead. No key, no order. `v` is the vehicle now (its last orders and whether it was stopped).
 * Before T677 up pushed ahead and left turned the bow to its left whatever it faced: with the bow toward the camera, or the camera turned,
 * every key looked inverted.
 */
export function helmOrders(held: (action: string) => boolean, v: Pick<VehicleState, 'heading' | 'speed' | 'thrust' | 'bumped'>): { thrust: number; steer: number } {
  const course = helmCourse(held);
  return course === undefined ? { thrust: 0, steer: 0 } : ordersToward(course, v);
}

/** The heading the helmsman's keys say (T677): one of the eight ways of the world, turned by the camera (`Input.isHeld`); undefined with no key. */
export function helmCourse(held: (action: string) => boolean): number | undefined {
  const wx = (held('right') ? 1 : 0) - (held('left') ? 1 : 0);
  const wy = (held('down') ? 1 : 0) - (held('up') ? 1 : 0);
  return !wx && !wy ? undefined : Math.atan2(wx, wy);
}

/**
 * How a vehicle takes a way at its back (T833): past so much off its bow (`behind`, radians) it goes astern, from rest, or under way too (`brakes`); once astern it goes ahead again
 * with its bow so near the way asked (`keep`). A hull comes about where it is under way; on wheels one brakes and backs a quarter round, then goes on ahead, for a street is no lake; who
 * rides astride or pushes by hand turns round, and backs only from what stops them, until they point away from it (`HELM_EASE`), or they would touch it again at once.
 */
export interface HelmWay {
  behind: number;
  keep: number;
  brakes: boolean;
}
export const HELM_WAYS: Readonly<Record<'hull' | 'wheels' | 'body', HelmWay>> = {
  hull: { behind: HELM_BEHIND, keep: HELM_KEEP, brakes: false },
  wheels: { behind: HELM_BEHIND, keep: Math.PI / 2, brakes: true },
  body: { behind: Infinity, keep: HELM_EASE, brakes: false },
};

/** What brings a vehicle onto a heading (`helmOrders`): ahead with its bow coming round, astern where that is behind it, as it takes such a way (`HELM_WAYS`). */
export function ordersToward(course: number, v: Pick<VehicleState, 'heading' | 'speed' | 'thrust' | 'bumped'>, how: HelmWay = HELM_WAYS.hull): { thrust: number; steer: number } {
  const off = turnBetween(finite(v.heading) ? v.heading : 0, course);
  const side = Math.abs(off);
  const was = finite(v.thrust) ? Math.sign(v.thrust) : 0;
  const going = finite(v.speed) && Math.abs(v.speed) > 1e-6 ? Math.sign(v.speed) : 0;
  // Stopped against something: the other way, if the bow must still turn (never astern into what stopped the stern).
  const goes = going && side > (going < 0 ? how.keep : HELM_KEEP) && !(how.brakes && going > 0 && side > how.behind);
  const back = v.bumped && was ? was > 0 && side > HELM_EASE : goes ? going < 0 : side > how.behind;
  const along = Math.cos(off);
  return { thrust: back ? Math.min(along, -HELM_TURN_WAY) : Math.max(along, HELM_TURN_WAY), steer: within(off / HELM_EASE, [-1, 1]) };
}

/** Under this share of a course along the track (its cosine) the course lies across it (T737): the track does not go that way where the vehicle stands. */
export const RAIL_ACROSS = 0.3;
/** How far along its track a helmsman's course looks for a way the track leads (T737), in tiles: the arc of a curve, the branch of a switch. */
export const RAIL_LOOK = 14;
/** How much of a course a way the track leads must be (its cosine) to be the way the helmsman means (T737). */
export const RAIL_LEADS = 0.7;

/**
 * What the helmsman's keys ask of a vehicle on rails (T737, ADR-0410): where to go, as on every vehicle (ADR-0357), but a track goes two
 * ways only. The keys say a direction of the world; along the track (`bow`: where its bow points on it) it goes ahead or astern, whichever is
 * that way. Where the course lies across the track, the way the track leads a little on (`leads`: ahead and astern, by every branch of the
 * switches there: a curve that begins, a branch that turns off), else the way it goes already: a curve is ridden through without changing
 * keys. `course`: the direction asked (a unit), which chooses the branch at a switch met from its other side. No key, no order.
 */
export function railOrders(held: (action: string) => boolean, bow: number, v: Pick<VehicleState, 'speed'>, leads?: (ahead: boolean) => ReadonlyArray<readonly [number, number]>): { thrust: number; course?: readonly [number, number] } {
  const wx = (held('right') ? 1 : 0) - (held('left') ? 1 : 0);
  const wy = (held('down') ? 1 : 0) - (held('up') ? 1 : 0);
  if (!wx && !wy) return { thrust: 0 };
  const n = Math.hypot(wx, wy);
  const course: readonly [number, number] = [wx / n, wy / n];
  const h = finite(bow) ? bow : 0;
  const along = course[0] * Math.sin(h) + course[1] * Math.cos(h);
  if (Math.abs(along) >= RAIL_ACROSS) return { thrust: Math.sign(along), course };
  let best = RAIL_LEADS, sense = 0;
  for (const ahead of [true, false])
    for (const [lx, ly] of leads?.(ahead) ?? []) {
      const d = course[0] * lx + course[1] * ly;
      if (d > best) (best = d), (sense = ahead ? 1 : -1);
    }
  if (sense) return { thrust: sense, course };
  return { thrust: finite(v.speed) && Math.abs(v.speed) > 1e-6 ? Math.sign(v.speed) : 0, course };
}

/** The facing of a body that looks where the bow points (the quarter nearest to the heading). */
export function facingOf(heading: number): 'up' | 'down' | 'left' | 'right' {
  const sx = Math.sin(heading), sy = Math.cos(heading);
  return Math.abs(sx) >= Math.abs(sy) ? (sx > 0 ? 'right' : 'left') : sy > 0 ? 'down' : 'up';
}

// --- The frame of a vehicle: where a point of its deck goes when it moves ----------------------------------------------------------

/** Where a vehicle is: its middle (carpet space) and where its bow points. */
export interface VehiclePose {
  x: number;
  y: number;
  heading: number;
}

/** Where a point carried by a vehicle goes: the same place on its deck, the deck moved from `from` to `to` (middle and heading). */
export function carried(x: number, y: number, from: VehiclePose, to: VehiclePose): [number, number] {
  const [lx, lz] = toLocal(x - from.x, y - from.y, from.heading);
  const [wx, wy] = toWorld(lx, lz, to.heading);
  return [to.x + wx, to.y + wy];
}

/** A point of the world in the frame of a vehicle's deck (T442): tiles from its middle, its bow toward +y. */
export function onDeck(pose: VehiclePose, x: number, y: number): [number, number] {
  return toLocal(x - pose.x, y - pose.y, pose.heading);
}

/** A point of a vehicle's deck (its frame) in the world (T442): the inverse of `onDeck`. */
export function offDeck(pose: VehiclePose, lx: number, ly: number): [number, number] {
  const [wx, wy] = toWorld(lx, ly, pose.heading);
  return [pose.x + wx, pose.y + wy];
}

// --- In a multiplayer game (T442): what a client sees of a vehicle, and how its mirror carries it on between two words of the server -------

/**
 * A vehicle as a client sees it (T442, `EntityView.vehicle`): where its bow points, its way and its turn, the anchor, who holds the helm (a
 * wanderer's id, as `OtherView.id`). Nothing else of its state leaves the server: what is asked of it (`thrust`, `steer`, `power`) is the
 * helmsman's keys and Lua's.
 */
export interface VehicleView {
  heading: number;
  speed: number;
  turn: number;
  anchored: boolean;
  helm?: string;
  /** A voyage under way (T449): the client shows it, never moves it. */
  transit?: Transit;
  /** A car of a run of a line (T738): its doors, which make its menu there (one gets on and off where it stands). */
  run?: RunDoors;
  /** In a gallery (T851): the level of its track, which its mirror looks for it on. */
  layer?: UnderLayer;
}

/** The longest helm a client takes from the wire: a wanderer's id is shorter. */
const MAX_HELM = 64;

/** What the wire says of a vehicle, read without trusting it (rule 7): numbers within the kernel's widest limits, a helm that is a short text. */
export function readVehicleView(raw: unknown): VehicleView | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  if (!finite(r.heading)) return undefined;
  const top = VEHICLE_LIMITS.speed[1], turn = VEHICLE_LIMITS.turn[1];
  return {
    heading: r.heading % (2 * Math.PI),
    speed: finite(r.speed) ? within(r.speed, [-top, top]) : 0,
    turn: finite(r.turn) ? within(r.turn, [-turn, turn]) : 0,
    anchored: r.anchored !== false,
    ...(typeof r.helm === 'string' && r.helm && r.helm.length <= MAX_HELM ? { helm: r.helm } : {}),
    // A voyage (T449): bands within the most a world has, a time within its length.
    ...((t) => (t ? { transit: t } : {}))(saneTransit(r.transit, MAX_PLANETS)),
    ...(isRun(r.run) ? { run: r.run } : {}),
    ...(isUnderLayer(r.layer) ? { layer: r.layer } : {}),
  };
}

/**
 * Where a vehicle seen at `pose`, with its way and its turn, is `t` seconds later if nothing changes (T442): on the arc its bow draws. The
 * mirror carries a vehicle on with it between two updates, instead of chasing the last one: its deck does not tremble. `axle`: how far behind
 * its middle the axle that goes where the bow points is, for what rolls (T833, `wheelsOf`): its middle swings round it.
 */
export function coast(pose: VehiclePose, speed: number, turn: number, t: number, axle = 0): VehiclePose {
  const h = pose.heading + turn * t;
  if (Math.abs(turn) < 1e-6) return { x: pose.x + Math.sin(pose.heading) * speed * t, y: pose.y + Math.cos(pose.heading) * speed * t, heading: h };
  const sx = Math.sin(h) - Math.sin(pose.heading), sy = Math.cos(h) - Math.cos(pose.heading);
  return { x: pose.x - (speed * sy) / turn + axle * sx, y: pose.y + (speed * sx) / turn + axle * sy, heading: h };
}

/** The smallest turn from one heading to another (radians, −π…π). */
export function turnBetween(from: number, to: number): number {
  const d = (((to - from) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI);
  return d - Math.PI;
}

/**
 * The points of a hull (tiles from its middle, in its own frame) that must stand on what carries it: its columns with anything in them,
 * one every quarter of a tile and the outermost of every row, from the first row with one to the last (T833: a bumper between two rows was not
 * there, and a car went a fifth of a tile into what it met); a hull with no form yet is the disc of its body.
 */
export function hullPoints(columns: Uint8Array, X: number, Y: number, vpt: number): Float64Array {
  const stride = Math.max(1, Math.round(vpt / 4));
  const out: number[] = [];
  const add = (vx: number, vy: number) => out.push((vx + 0.5) / vpt - X / (2 * vpt), (vy + 0.5) / vpt - Y / (2 * vpt));
  const filled = (vy: number): boolean => {
    for (let vx = 0; vx < X; vx++) if (columns[vx + vy * X]) return true;
    return false;
  };
  let y0 = 0, y1 = Y - 1;
  while (y0 <= y1 && !filled(y0)) y0++;
  while (y1 > y0 && !filled(y1)) y1--;
  const rows: number[] = [];
  for (let vy = y0; vy < y1; vy += stride) rows.push(vy);
  if (y1 >= y0) rows.push(y1);
  for (const vy of rows) {
    let first = -1, last = -1;
    for (let vx = 0; vx < X; vx++) {
      if (!columns[vx + vy * X]) continue;
      if (first < 0) first = vx;
      last = vx;
      if ((vx - first) % stride === 0) add(vx, vy);
    }
    if (last >= 0 && (last - first) % stride !== 0) add(last, vy);
  }
  return Float64Array.from(out);
}

/** The disc of a body (radius r) as points of a hull: its middle and eight around it. */
export function discPoints(r: number): Float64Array {
  const out = [0, 0];
  for (let i = 0; i < 8; i++) out.push(Math.cos((i * Math.PI) / 4) * r, Math.sin((i * Math.PI) / 4) * r);
  return Float64Array.from(out);
}

// --- The cars of a train (T738, ADR-0411; `trains.ts`) ------------------------------------------------------------------------------

/** How far along the track a car may trail the one it follows (tiles between their middles): one of a tile, a long carriage. */
export const TRAIL_LIMITS = [0.5, 12] as const;

/** The distance a car trails another at, read without trusting it (rule 7): behind it (positive) or ahead of it, within the limits; undefined if it is none. */
export function saneTrail(v: unknown): number | undefined {
  if (!finite(v)) return undefined;
  const d = Math.abs(v);
  return d >= TRAIL_LIMITS[0] - 1e-9 && d <= TRAIL_LIMITS[1] + 1e-9 ? v : undefined;
}

// --- The save: `world/state.json → vehicles` ---------------------------------------------------------------------------------------

/** A vehicle as the save keeps it: of no place, where it is, how it heads, at anchor or not, the seed of its look. */
export interface VehicleRecord {
  module: string;
  origin: string;
  x: number;
  y: number;
  heading: number;
  anchored: boolean;
  seed?: number;
  /** What is left of its hull (T444), when it is not whole. */
  hull?: number;
  /** A car of a train (T738): the origin of the one it follows, how far along the track behind it, whether its bow looks the other way. */
  trail?: { of: string; d: number; turned?: true };
}

const MAX_ORIGIN = 160;
const MAX_MODULE = 80;

/** The car a car of a save follows (T738): an origin that may be one, a distance within the limits. */
function readTrail(raw: unknown): { trail?: VehicleRecord['trail'] } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const { of, d, turned } = raw as Record<string, unknown>;
  const dist = saneTrail(d);
  if (typeof of !== 'string' || !of || of.length > MAX_ORIGIN || dist === undefined) return {};
  return { trail: { of, d: dist, ...(turned === true ? { turned: true as const } : {}) } };
}

/** The vehicles of a save, read without trusting it (rule 7): at most `MAX_VEHICLES`, each with a module, an origin and a place that are ones. */
export function readVehicles(list: unknown): VehicleRecord[] {
  if (!Array.isArray(list)) return [];
  const out: VehicleRecord[] = [];
  const seen = new Set<string>();
  for (const r of list.slice(0, MAX_VEHICLES * 2)) {
    if (!r || typeof r !== 'object') continue;
    const { module, origin, x, y, heading, anchored, seed, hull, trail } = r as Record<string, unknown>;
    if (typeof module !== 'string' || !module || module.length > MAX_MODULE) continue;
    if (typeof origin !== 'string' || !origin || origin.length > MAX_ORIGIN || seen.has(origin)) continue;
    if (!finite(x) || !finite(y) || Math.abs(x) > 1e7 || Math.abs(y) > 1e7) continue;
    seen.add(origin);
    out.push({ module, origin, x, y, heading: finite(heading) ? heading % (2 * Math.PI) : 0, anchored: anchored !== false, ...(Number.isInteger(seed) ? { seed: seed as number } : {}), ...(finite(hull) && hull < HULL ? { hull: Math.max(0, hull) } : {}), ...readTrail(trail) });
    if (out.length >= MAX_VEHICLES) break;
  }
  return out;
}

// --- Words of the world ------------------------------------------------------------------------------------------------------------

/**
 * How near the helm of a vessel one takes it (T440), tiles from the middle of a tile of its `helm` area (`columnAreasOf`) to the body: a step
 * or two. A form without a helm area is steered from anywhere on its deck, as before (T439).
 */
export const HELM_REACH = 1.5;

/** How far a hull pushes who is where it came (T442), at most, in tiles; and how finely the room is looked for. */
export const PUSH_REACH = 2;
export const PUSH_STEP = 0.05;
/** How far from where one stands on a deck one goes over the side (T442), at most, in tiles. */
export const LEAVE_REACH = 3;
/** How far from a deck one climbs aboard from the menu (T448, «Sali a bordo»), at most, in tiles: from the head of a pier, the edge of a land. */
export const BOARD_REACH = 2.5;

/** What the menu and the world say of a vehicle, by what it moves on: a helm and an anchor on the water, the reins and a brake on land. */
export const VEHICLE_WORDS: Record<VehicleMedium, { hit: string; end?: string; sank: string; spared: string; take: string; leave: string; anchor: string; weigh: string; over: string; board: string; took: string; left: string; seized: string; anchored: string; weighed: string; bumped: string; aground: string; taken: string; aboard: string; far: string; went: string; noRoom: string; pushed: string; boarded: string; noDeck: string }> = {
  water: {
    hit: 'Lo scafo è colpito e scricchiola.',
    sank: 'Lo scafo cede: la barca affonda.',
    spared: 'Qualcuno è a bordo: lo scafo non si tocca.',
    take: 'Prendi il timone',
    leave: 'Lascia il timone',
    anchor: "Getta l'ancora",
    weigh: "Leva l'ancora",
    over: 'Tuffati',
    took: 'Prendi il timone.',
    left: 'Lasci il timone.',
    seized: 'Qualcuno ti prende il timone.',
    anchored: "Getti l'ancora.",
    weighed: "Levi l'ancora.",
    bumped: 'Lo scafo urta e si ferma.',
    aground: 'Lo scafo tocca la secca e si ferma.',
    taken: 'Al timone c’è già qualcuno.',
    aboard: 'Devi essere a bordo.',
    far: 'Il timone è più in là.',
    went: 'Ti tuffi in acqua.',
    noRoom: 'Non c’è spazio per tuffarsi qui.',
    pushed: 'Lo scafo ti spinge da parte.',
    board: 'Sali a bordo',
    boarded: 'Sali a bordo.',
    noDeck: 'Non c’è posto sul ponte.',
  },
  land: {
    hit: 'Il mezzo è colpito e scricchiola.',
    sank: 'Il mezzo si sfascia.',
    spared: 'Qualcuno è sopra: il mezzo non si tocca.',
    take: 'Mettiti alla guida',
    leave: 'Lascia la guida',
    anchor: 'Tira il freno',
    weigh: 'Togli il freno',
    over: 'Scendi',
    took: 'Ti metti alla guida.',
    left: 'Lasci la guida.',
    seized: 'Qualcuno prende la guida al posto tuo.',
    anchored: 'Tiri il freno.',
    weighed: 'Togli il freno.',
    bumped: 'Le ruote urtano e si fermano.',
    aground: 'Le ruote urtano e si fermano.',
    taken: 'Alla guida c’è già qualcuno.',
    aboard: 'Devi esserci sopra.',
    far: 'Il posto di guida è più in là.',
    went: 'Scendi.',
    noRoom: 'Non c’è spazio per scendere qui.',
    pushed: 'Il mezzo ti spinge da parte.',
    board: 'Sali',
    boarded: 'Sali.',
    noDeck: 'Non c’è posto per salire.',
  },
  // The void (T448): a capsule's controls, its engines for an anchor; out of the hatch only onto a land.
  void: {
    hit: 'La capsula è colpita e vibra.',
    sank: 'La capsula si spezza.',
    spared: 'Qualcuno è a bordo: la capsula non si tocca.',
    take: 'Prendi i comandi',
    leave: 'Lascia i comandi',
    anchor: 'Spegni i motori',
    weigh: 'Accendi i motori',
    over: 'Esci',
    took: 'Prendi i comandi.',
    left: 'Lasci i comandi.',
    seized: 'Qualcuno prende i comandi al posto tuo.',
    anchored: 'Spegni i motori.',
    weighed: 'Accendi i motori.',
    bumped: 'La capsula urta e si ferma.',
    aground: 'La capsula urta e si ferma.',
    taken: 'Ai comandi c’è già qualcuno.',
    aboard: 'Devi essere a bordo.',
    far: 'I comandi sono più in là.',
    went: 'Esci dalla capsula.',
    noRoom: 'Fuori c’è solo il vuoto: niente su cui posare i piedi.',
    pushed: 'La capsula ti spinge da parte.',
    board: 'Entra',
    boarded: 'Entri nella capsula.',
    noDeck: 'Non c’è posto nella capsula.',
  },
  // The rails (T737): the controls of a tram, its brake; where its track ends it stops.
  rail: {
    hit: 'La carrozza è colpita e geme.',
    sank: 'La carrozza si sfascia sui binari.',
    spared: 'Qualcuno è a bordo: la carrozza non si tocca.',
    take: 'Mettiti ai comandi',
    leave: 'Lascia i comandi',
    anchor: 'Tira il freno',
    weigh: 'Togli il freno',
    over: 'Scendi',
    took: 'Ti metti ai comandi.',
    left: 'Lasci i comandi.',
    seized: 'Qualcuno prende i comandi al posto tuo.',
    anchored: 'Tiri il freno.',
    weighed: 'Togli il freno.',
    bumped: 'Le ruote urtano qualcosa e si fermano.',
    aground: 'Le ruote urtano qualcosa e si fermano.',
    end: 'Il binario finisce qui.',
    taken: 'Ai comandi c’è già qualcuno.',
    aboard: 'Devi essere a bordo.',
    far: 'I comandi sono più in là.',
    went: 'Scendi.',
    noRoom: 'Non c’è spazio per scendere qui.',
    pushed: 'La carrozza ti spinge da parte.',
    board: 'Sali',
    boarded: 'Sali a bordo.',
    noDeck: 'Non c’è posto per salire.',
  },
};

/** What one says of what is pushed by hand (T833: a handcart): nobody gets on it, they take its handles and let them go. */
const PUSHED_WORDS = {
  ...VEHICLE_WORDS.land,
  take: 'Prendi le stanghe',
  leave: 'Lascia le stanghe',
  over: 'Lascialo qui',
  took: 'Lo spingi.',
  left: 'Lasci le stanghe.',
  seized: 'Qualcuno prende le stanghe al posto tuo.',
  taken: 'Lo spinge già qualcuno.',
  aboard: 'Devi averne in mano le stanghe.',
  far: 'Le stanghe sono più in là.',
  went: 'Lo lasci lì.',
  noRoom: 'Non c’è spazio per lasciarlo qui.',
  board: 'Prendi le stanghe',
  boarded: 'Prendi le stanghe.',
  noDeck: 'Non c’è posto fra le stanghe.',
};

/** The words of a vehicle (`VEHICLE_WORDS`): by what it moves on, and of what goes by land by how one is on it; the water's where there is none. */
export const vehicleWords = (spec: Pick<VehicleSpec, 'medium' | 'kind'> | undefined): (typeof VEHICLE_WORDS)[VehicleMedium] =>
  spec?.kind && LANDCRAFT[spec.kind].ride === 'afoot' ? PUSHED_WORDS : VEHICLE_WORDS[spec?.medium ?? 'water'];

/**
 * What the world says of a switch of the rails (T737): its menu, by the way each branch leads (`SWITCH_WAYS`: straight on, or toward a side
 * of the world), what is said when it turns and when it does not.
 */
export const SWITCH_WORDS = {
  turn: (way: string) => `Gira lo scambio ${way}`,
  turned: (way: string) => `Giri lo scambio: ora porta ${way}.`,
  busy: 'Lo scambio è occupato: qualcosa ci sta sopra.',
  far: 'Lo scambio è più in là.',
  straight: 'dritto',
  ways: { north: 'verso nord', south: 'verso sud', west: 'verso ovest', east: 'verso est' },
} as const;
