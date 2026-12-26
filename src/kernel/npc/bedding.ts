// Where one lies down (T830). Who had no bed they could reach slept on any point of the floor of their house, the one before the door too: at `orichalcum`
// three of eight were in a doorway. Now a bed is one body's, and who has none lies along a wall, never within a tile of a door nor in a passage, never
// where somebody else is; an animal beside its people. Whoever has a place keeps it, night after night, while the house is as it was. The points of the
// floor come from whoever calls; the ground is asked a point at a time, as few as it takes. Part of `npc/` (`places.ts`).

import type { Id } from '../ecs';

export interface Spot {
  x: number;
  y: number;
}

/** What the choice asks of the world: whether a body stands at a point (every door open), how far the nearest door is (Infinity: none near), whether one gets there. */
export interface Bedground {
  free(x: number, y: number): boolean;
  door(x: number, y: number): number;
  reached?(x: number, y: number): boolean;
}

/** How far one lies from a door and from a passage (tiles), and from anybody else; what is asked in a house too small for that. */
export const DOOR_CLEAR = 1;
const APART_WIDE = 1.6;
const APART = 0.9;
const APART_SMALL = 0.6;
const APART_LEAST = 0.45;
/** The step of what is looked at around a point, how far a wall is still beside, how wide a gap between two walls is a passage (steps a body's middle has). */
const STEP = 0.25;
const WALL = 2;
const GAP = 3;
/** How many points of a floor are looked at, and how close to a place kept a point must be for it to be there still. */
const POINTS = 160;
const SAME = 0.3;

const AXES = [[1, 0], [0, 1]] as const;
const AROUND: ReadonlyArray<readonly [number, number]> = Array.from({ length: 81 }, (_, i) => [((i % 9) - 4) * STEP, (Math.floor(i / 9) - 4) * STEP] as const).filter(([x, y]) => Math.hypot(x, y) < DOOR_CLEAR);

/** A floor looked at: whether a point has a wall beside, whether a passage is near. */
class Floor {
  constructor(private readonly ground: Bedground) {}
  private readonly seen = new Map<string, boolean>();
  private readonly gaps = new Map<string, boolean>();

  free(x: number, y: number): boolean {
    const k = `${Math.round(x / STEP)},${Math.round(y / STEP)}`;
    let v = this.seen.get(k);
    if (v === undefined) this.seen.set(k, (v = this.ground.free(Math.round(x / STEP) * STEP, Math.round(y / STEP) * STEP)));
    return v;
  }

  /** How many steps a body goes from a point along a direction, at most `max`. */
  private run(x: number, y: number, dx: number, dy: number, max: number): number {
    let n = 0;
    while (n < max && this.free(x + dx * STEP * (n + 1), y + dy * STEP * (n + 1))) n++;
    return n;
  }

  byWall(p: Spot): boolean {
    return AXES.some(([dx, dy]) => this.run(p.x, p.y, dx, dy, WALL) < WALL || this.run(p.x, p.y, -dx, -dy, WALL) < WALL);
  }

  /** A gap a body goes through between two walls: narrow across, open both ways along. */
  private gap(x: number, y: number): boolean {
    const k = `${Math.round(x / STEP)},${Math.round(y / STEP)}`;
    let v = this.gaps.get(k);
    if (v === undefined) {
      v = this.free(x, y) && AXES.some(([dx, dy]) => this.run(x, y, dx, dy, GAP) + this.run(x, y, -dx, -dy, GAP) + 1 <= GAP && this.run(x, y, dy, dx, GAP) >= GAP && this.run(x, y, -dy, -dx, GAP) >= GAP);
      this.gaps.set(k, v);
    }
    return v;
  }

  byGap(p: Spot): boolean {
    return AROUND.some(([dx, dy]) => this.gap(p.x + dx, p.y + dy));
  }

  door(p: Spot): number {
    return this.ground.door(p.x, p.y);
  }
}

/**
 * The best of the points of a floor to lie on, among `taken`: along a wall, a tile from any door and passage, apart from the others; what a small house does
 * not allow is let go one thing at a time, the door last. `seed` says where one begins to look; `beside` (an animal's people) puts the nearest first, and asks
 * no wall. Undefined for no points.
 */
export function pickSpot(points: readonly Spot[], ground: Bedground, taken: readonly Spot[], seed: number, beside?: Spot): Spot | undefined {
  if (!points.length) return undefined;
  const every = Math.max(1, Math.ceil(points.length / POINTS));
  const some = points.filter((_, i) => i % every === 0);
  const from = seed % some.length;
  const list = beside ? [...some].sort((a, b) => Math.hypot(a.x - beside.x, a.y - beside.y) - Math.hypot(b.x - beside.x, b.y - beside.y)) : [...some.slice(from), ...some.slice(0, from)];
  const floor = new Floor(ground);
  const room = (p: Spot) => taken.reduce((d, t) => Math.min(d, Math.hypot(t.x - p.x, t.y - p.y)), Infinity);
  const far = list.map((p) => ({ p, room: room(p), door: floor.door(p) }));
  const clear = far.filter((q) => q.door >= DOOR_CLEAR);
  // The dear questions last: they are asked of few.
  const stands = (p: Spot) => ground.free(p.x, p.y) && ground.reached?.(p.x, p.y) !== false;
  const found =
    (beside ? undefined : clear.find((q) => q.room >= APART_WIDE && floor.byWall(q.p) && !floor.byGap(q.p) && stands(q.p))) ??
    clear.find((q) => q.room >= (beside ? APART_SMALL : APART) && (beside || floor.byWall(q.p)) && !floor.byGap(q.p) && stands(q.p)) ??
    clear.find((q) => q.room >= APART_SMALL && !floor.byGap(q.p) && stands(q.p)) ??
    clear.find((q) => q.room >= APART_LEAST && !floor.byGap(q.p) && stands(q.p)) ??
    clear.find((q) => q.room >= APART_LEAST && stands(q.p));
  if (found) return found.p;
  // A house all door: the farthest from it that is nobody's, else the farthest from everyone.
  const own = far.filter((q) => q.room >= APART_LEAST);
  return (own.length ? own.reduce((a, b) => (b.door > a.door ? b : a)) : far.reduce((a, b) => (b.room > a.room ? b : a))).p;
}

/** Where one lies: in which bed, or on a floor chosen before the house was there to be seen (`soft`: it is chosen again). */
export interface Lying extends Spot {
  bed?: Id;
  soft?: boolean;
  /** Not at home: beside the doorway the way ended in. */
  astray?: boolean;
}

/** Who lies where, in the world loaded. */
export class Bedding {
  private readonly by = new Map<Id, Lying>();

  /** The places of the others (of who is still there: `alive`). */
  others(id: Id, alive: (id: Id) => boolean): Array<Lying & { id: Id }> {
    const out: Array<Lying & { id: Id }> = [];
    for (const [who, s] of this.by) {
      if (!alive(who)) this.by.delete(who);
      else if (who !== id) out.push({ id: who, ...s });
    }
    return out;
  }

  of(id: Id): Lying | undefined {
    return this.by.get(id);
  }

  take(id: Id, s: Lying): Spot {
    this.by.set(id, { ...s });
    return { x: s.x, y: s.y };
  }

  /** The place one had, while it is on this floor. */
  kept(id: Id, points: readonly Spot[]): Spot | undefined {
    const s = this.by.get(id);
    return s && s.bed === undefined && !s.soft && !s.astray && points.some((p) => Math.hypot(p.x - s.x, p.y - s.y) < SAME) ? { x: s.x, y: s.y } : undefined;
  }
}
