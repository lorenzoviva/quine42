// «Portato da» (T511, ADR-0298): an entity anchors its motion to another's. A primitive of the kernel, not a horse nor a train wired in: the
// component `carrier`, written only by the kernel on what is carried, says who carries it (`by`), the point of its frame it holds to (`lx`,
// `ly`: tiles from its middle, +y where it faces), how high over its feet (`lz`) and how it is turned (`yaw`). At every tick the kernel puts
// it there, where a body may be (rule 10), and lets it go on a word, on what stops it, when who carries it is gone. The Council makes of it a
// drone to hang from, a beast to ride, a pocket, the wagons of a train: who carries may be carried in turn, never in a circle, never too long.
// A car of a train on rails (T738, ADR-0411) is held not at a point of a stiff frame but at a distance along the track (`trail`, `trains.ts`):
// the kernel moves it with the one it follows (`driveRail`), each on the rails under it.
// Who is on a place of a thing (T832, ADR-0451: a chair, a bed, a bench of a carriage, the saddle of a bicycle) is held by it in the same way
// (`seat`): the point is of the thing itself, as wide as it is, and the height is of the floor the feet are on, over the ground its model is
// laid on; what the body rests on is said by its posture (posture.ts).
// Pure functions here: the limits, the component read without trusting it, the point in the world, the chains, the wire, the words.

import { toLocal } from './forms';
import { saneTrail, toWorld } from './vehicle';

// --- The kernel's limits ------------------------------------------------------------------------------------------------------------

/** How far from the middle of who carries its point may be (tiles): a long arm, a rope, the next wagon. */
export const CARRY_REACH = 4;
/** How high over the feet of who carries (tiles): a saddle, a shoulder, the rope of a drone. */
export const CARRY_LIFT = 4;
/** The longest chain of carriers (who carries who carries …): a train of eight wagons. */
export const MAX_CHAIN = 8;
/** The entities carried in a world at once: beyond, nothing more is carried. */
export const MAX_CARRIED = 64;
/** Farther than this in a tick (tiles), who carries went elsewhere (a door, a voyage, a jump of Lua): what it carried stays. */
export const MAX_LEAP = 2;
/** The steps a carried thing checks its way with (tiles): what stops a body between two ticks stops it too. */
export const CARRY_STEP = 0.25;
/** How far from who would carry it an entity may be to be taken (tiles from its middle): a step beyond its point. */
export const HOLD_REACH = CARRY_REACH + 1.5;
/** How far from the middle of a thing a place of it may be (T832, tiles): as far as the deck of the longest vehicle goes; and the floor before it over or under its ground. */
export const SEAT_REACH = 24;
export const SEAT_LIFT = 8;
/** The longest words for getting off a wanderer is given (characters). */
export const MAX_LEAVE = 40;

// --- The component ------------------------------------------------------------------------------------------------------------------

/**
 * What carries an entity now (the component `carrier`, written only by the kernel): who (`by`, an entity: a thing, someone of the world, a
 * vehicle, a wanderer's body), the point of its frame (tiles from its middle, +y where it faces), the height over its feet, the turn from its
 * heading, and for a wanderer the words of the world to get off (the menu says them; «Scendi» if none).
 */
export interface Carrier {
  by: number;
  lx: number;
  ly: number;
  lz: number;
  yaw: number;
  leave?: string;
  /**
   * A car of a train (T738): the tiles along the track from the middle of the one it follows, behind it (negative: ahead of it); its place is
   * on the rails there, not in the frame, whose point is nothing; `yaw`, half a turn where its bow looks the other way.
   */
  trail?: number;
  /** It is on a place of it (T832): nothing stops it there, it is let go beside it, where a body stands. */
  seat?: true;
}

/** Where an entity is for what it carries: its middle (carpet space), the height of its feet (tiles) and where it faces (as a vehicle's heading). */
export interface CarrierPose {
  x: number;
  y: number;
  z: number;
  heading: number;
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const turn = (a: number) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

/** Words of the world for getting off, as a menu shows them: a short text, trimmed; undefined if it is not one. */
export function leaveWords(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const t = v.replace(/\s+/g, ' ').trim().slice(0, MAX_LEAVE);
  return t || undefined;
}

/** The point of a frame within reach: what is farther goes back to the edge, along the same line. */
function withinReach(lx: number, ly: number, reach: number): [number, number] {
  const d = Math.hypot(lx, ly);
  return d <= reach ? [lx, ly] : [(lx / d) * reach, (ly / d) * reach];
}

/** The component read without trusting it (rule 7): who carries an id that may be one, the point within the kernel's limits; undefined if it says no carrier. */
export function saneCarrier(raw: unknown): Carrier | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  if (!Number.isSafeInteger(r.by) || (r.by as number) <= 0) return undefined;
  // A car of a train (T738): its distance along the track, its bow one way or the other; a distance that is none makes it no carrier.
  if (r.trail !== undefined) {
    const trail = saneTrail(r.trail);
    return trail === undefined ? undefined : { by: r.by as number, lx: 0, ly: 0, lz: 0, yaw: finite(r.yaw) && Math.cos(r.yaw) < 0 ? Math.PI : 0, trail };
  }
  const seat = r.seat === true;
  const [lx, ly] = withinReach(finite(r.lx) ? r.lx : 0, finite(r.ly) ? r.ly : 0, seat ? SEAT_REACH : CARRY_REACH);
  const leave = leaveWords(r.leave);
  const [low, high] = seat ? [-SEAT_LIFT, SEAT_LIFT] : [0, CARRY_LIFT];
  return {
    by: r.by as number,
    lx,
    ly,
    lz: finite(r.lz) ? Math.min(high, Math.max(low, r.lz)) : 0,
    yaw: finite(r.yaw) ? turn(r.yaw) : 0,
    ...(leave ? { leave } : {}),
    ...(seat ? { seat: true as const } : {}),
  };
}

/** The point an entity carried is at: the carrier's middle and the point of its frame turned by its heading, its feet and the height, its heading and the turn. */
export function carriedAt(pose: CarrierPose, c: Pick<Carrier, 'lx' | 'ly' | 'lz' | 'yaw'>): CarrierPose {
  const [wx, wy] = toWorld(c.lx, c.ly, pose.heading);
  return { x: pose.x + wx, y: pose.y + wy, z: pose.z + c.lz, heading: turn(pose.heading + c.yaw) };
}

/** Where an entity at `at` is in the frame of who would carry it (the inverse of `carriedAt`): its point, its height over the feet (within the lift), its turn. */
export function offsetOf(pose: CarrierPose, at: { x: number; y: number; z?: number; heading?: number }): Pick<Carrier, 'lx' | 'ly' | 'lz' | 'yaw'> {
  const [lx, ly] = toLocal(at.x - pose.x, at.y - pose.y, pose.heading);
  const lz = finite(at.z) ? Math.min(CARRY_LIFT, Math.max(0, at.z - pose.z)) : 0;
  return { lx, ly, lz, yaw: finite(at.heading) ? turn(at.heading - pose.heading) : 0 };
}

/**
 * What Lua (or an effect) asks of the point (T511): each value a number within the kernel's limits, or nothing (then where the entity is);
 * `false` when one is said and is not (a number out of reach, a text where a number goes): the carry is not made.
 */
export function askedOffset(lx: unknown, ly: unknown, lz: unknown, yaw: unknown): Partial<Pick<Carrier, 'lx' | 'ly' | 'lz' | 'yaw'>> | false {
  const out: Partial<Pick<Carrier, 'lx' | 'ly' | 'lz' | 'yaw'>> = {};
  for (const [k, v] of [['lx', lx], ['ly', ly], ['lz', lz], ['yaw', yaw]] as const) {
    if (v === undefined || v === null) continue;
    if (!finite(v)) return false;
    out[k] = v;
  }
  if ((out.lx !== undefined || out.ly !== undefined) && Math.hypot(out.lx ?? 0, out.ly ?? 0) > CARRY_REACH + 1e-9) return false;
  if (out.lz !== undefined && (out.lz < 0 || out.lz > CARRY_LIFT)) return false;
  if (out.yaw !== undefined) out.yaw = turn(out.yaw);
  return out;
}

/** The heading of a body that faces a quarter (the inverse of `facingOf`): down is the bow toward +y. */
export function headingOfFacing(facing: unknown): number {
  switch (facing) {
    case 'right':
      return Math.PI / 2;
    case 'up':
      return Math.PI;
    case 'left':
      return (3 * Math.PI) / 2;
    default:
      return 0;
  }
}

// --- The chains ---------------------------------------------------------------------------------------------------------------------

/**
 * Who carries an entity, and who carries that one, up to who is carried by nobody (T511): the carriers in order; undefined when the chain
 * closes on itself or is longer than `max` (rule 7: the tick lets go of what does not hold).
 */
export function carrierChain(id: number, carrierOf: (id: number) => number | undefined, max = MAX_CHAIN): number[] | undefined {
  const out: number[] = [];
  const seen = new Set<number>([id]);
  for (let at = carrierOf(id); at !== undefined; at = carrierOf(at)) {
    if (seen.has(at) || out.length >= max) return undefined;
    seen.add(at);
    out.push(at);
  }
  return out;
}

/** How long the longest chain under an entity is (0: it carries nothing), from who carries whom (`carried`, by carrier). */
export function heightUnder(id: number, carried: ReadonlyMap<number, readonly number[]>, max = MAX_CHAIN + 1): number {
  let h = 0;
  let level = [id];
  const seen = new Set<number>(level);
  while (h <= max) {
    const next = level.flatMap((e) => carried.get(e) ?? []).filter((e) => !seen.has(e));
    if (!next.length) return h;
    for (const e of next) seen.add(e);
    level = next;
    h++;
  }
  return h;
}

// --- The wire (T511): what a client sees of a carrier ------------------------------------------------------------------------------

/**
 * Where something carried is on who carries it, as a client sees it (`EntityView.carrier`, `OtherView.carrier`, `Me.carrier`): who carries
 * it (an entity's id on the server, or a wanderer's id as `OtherView.id`), its point, its height and its turn. Nothing else of the component
 * leaves the server: the words to get off go only to the wanderer carried (`leave`).
 */
export interface CarrierView {
  by: number | string;
  lx: number;
  ly: number;
  lz: number;
  yaw: number;
  leave?: string;
  /** A car of a train (T738): its distance along the track behind the one it follows; its mirror puts it on the rails there. */
  trail?: number;
  /** On a place of it (T832). */
  seat?: true;
}

/** The longest id of a wanderer a client takes from the wire. */
const MAX_WHO = 64;

/** What the wire says of a carrier, read without trusting it (rule 7): an id that may be one, numbers within the kernel's limits. */
export function readCarrierView(raw: unknown): CarrierView | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const by = Number.isSafeInteger(r.by) && (r.by as number) > 0 ? (r.by as number) : typeof r.by === 'string' && r.by && r.by.length <= MAX_WHO ? r.by : undefined;
  if (by === undefined) return undefined;
  const c = saneCarrier({ ...r, by: 1 });
  if (!c) return undefined;
  return { by, lx: c.lx, ly: c.ly, lz: c.lz, yaw: c.yaw, ...(c.leave ? { leave: c.leave } : {}), ...(c.trail !== undefined ? { trail: c.trail } : {}), ...(c.seat ? { seat: true as const } : {}) };
}

// --- Words of the world -------------------------------------------------------------------------------------------------------------

/** What the menu and the world say of being carried: getting off, slipping off on what stops the body, left when who carried is gone. */
export const CARRY_WORDS = {
  leave: 'Scendi',
  slipped: 'Non riesci a tenerti: resti qui.',
  dropped: 'Ciò che ti portava non c’è più: resti qui.',
  far: 'È troppo lontano.',
  blocked: 'Non c’è posto lì.',
  busy: 'Non adesso.',
} as const;
