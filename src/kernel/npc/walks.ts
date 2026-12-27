// The walk of who lives the day their card says, with no program for their trade (T807, ADR-0434): to the place of the hour (home, the square, the
// field) along the way `world.path` gives, as who has a program goes (`sys.work`). Their goal was the place itself and `sys.wander` goes to a goal
// in a straight line: with the bodies of the generated worlds solid nobody took a step, and once they could they pushed at the first wall. Here the
// goal is the next point of the way, asked again as they go (`sys.wander` walks to it, the doors open to it); where no way goes they walk about
// where they are, and it is looked for again after a while. Part of `npc/`: the facade gives it the beat; nothing of it is seen by Lua.

import type { Id } from '../ecs';
import type { NpcHost } from './host';
import type { Places } from './places';
import { ROUTE_AHEAD } from './route';

/** How often the next point of a way is asked (seconds of the world): it is over a tile and a half ahead (`ROUTE_AHEAD`), the fastest do not reach it. */
const WALK_EVERY = 0.05;
/**
 * One is there within this of the place (tiles) with nothing in between, as `sys.work` has it (beside the bed, not beyond the wall it stands
 * against: that is out in the street); or stopped for a while as near as this.
 */
const WALK_THERE = 1.3;
/** In a small house one goes up to the place itself: a tile and more from it is still on the threshold, or outside, seen through the door. */
const WALK_HOME = 0.4;
/** Who goes to sleep (T830) goes nearer still: two beside each other have little between them. */
const WALK_BED = 0.2;
const WALK_BESIDE = 3;
const WALK_BESIDE_WAIT = 2;
/** Who has not moved for so long is stuck, and how long before the way is looked for again (seconds). */
const WALK_STUCK = 8;
const WALK_AGAIN = 20;
/** Who moves less than this has not moved (tiles): who pushes at a bank slides by a tenth. */
const WALK_MOVED = 0.25;

interface Walk {
  /** The place they go to. */
  x: number;
  y: number;
  /** Up to the place itself, and never settled in a doorway: who goes to sleep (T830), or to their chair (T832). */
  close?: boolean;
  /** On the way; there (or as near as one gets); no way goes there. */
  state: 'going' | 'there' | 'lost';
  /** Whether `'lost'` followed physical stalling (`WALK_STUCK`) rather than immediate lack of a route (T821). */
  stuck?: boolean;
  /** Unit direction of the last step attempted before stalling, so routine fallback does not push into the same wall (T821). */
  dirX?: number;
  dirY?: number;
  /** When the next point was last asked, where they were when they last moved and when (or when the state began). */
  asked: number;
  px: number;
  py: number;
  since: number;
}

export class Walks {
  constructor(
    private readonly host: NpcHost,
    private readonly places: Places,
  ) {}

  private readonly walks = new Map<Id, Walk>();

  /** Someone goes to a place; who has a trade with a program is walked by it (`sys.work`): only the goal, which it takes over. */
  to(id: Id, place: { x: number; y: number }, close = false): void {
    this.host.ecs.set(id, 'goal', { x: place.x, y: place.y });
    if (this.host.ecs.has(id, 'job')) this.walks.delete(id);
    else this.walks.set(id, { x: place.x, y: place.y, ...(close ? { close } : {}), state: 'going', asked: -Infinity, px: NaN, py: NaN, since: this.host.time });
  }

  /** Someone goes nowhere: they walk about where they are. */
  nowhere(id: Id): void {
    this.walks.delete(id);
    this.host.ecs.set(id, 'goal', { none: true });
  }

  /** How the walk of someone is going, or undefined if they are on none of these. */
  stateOf(id: Id): Walk['state'] | undefined {
    return this.walks.get(id)?.state;
  }

  /** Where someone's current walk is headed, or undefined if none (T821). */
  goalOf(id: Id): { x: number; y: number } | undefined {
    const w = this.walks.get(id);
    return w ? { x: w.x, y: w.y } : undefined;
  }

  /** Unit direction of the last blocked step when `'lost'` followed `WALK_STUCK`, or undefined otherwise (T821). */
  blockedDir(id: Id): { x: number; y: number } | undefined {
    const w = this.walks.get(id);
    return w?.state === 'lost' && w.stuck && w.dirX !== undefined && w.dirY !== undefined ? { x: w.dirX, y: w.dirY } : undefined;
  }

  /** The beat, at every tick: the next point of each one's way. */
  tick(): void {
    const ecs = this.host.ecs, now = this.host.time;
    for (const [id, w] of this.walks) {
      if (now - w.asked < WALK_EVERY && now >= w.asked) continue;
      w.asked = now;
      if (!ecs.alive.has(id) || ecs.has(id, 'job')) {
        this.walks.delete(id);
        continue;
      }
      const p = ecs.get(id, 'pos');
      // Who follows a wanderer or was told to stay, who is carried: their way waits.
      if (ecs.get(id, 'mind')?.mode !== 'wander' || ecs.has(id, 'carrier') || !Number.isFinite(p?.x) || !Number.isFinite(p?.y)) {
        w.px = NaN;
        continue;
      }
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      // There, unless somebody took them elsewhere since; lost, until it is time to look again.
      if (w.state === 'there' ? d < WALK_BESIDE + WALK_THERE : w.state === 'lost' && now - w.since < WALK_AGAIN && now >= w.since) continue;
      if (w.state !== 'going') (w.state = 'going'), (w.stuck = false), (w.dirX = undefined), (w.dirY = undefined), (w.px = NaN);
      if (!(Math.abs(p.x - w.px) + Math.abs(p.y - w.py) < WALK_MOVED)) (w.px = p.x), (w.py = p.y), (w.since = now);
      const stood = now - w.since;
      const next = stood < WALK_STUCK ? this.places.routeStep(p.x, p.y, w.x, w.y, ecs.get(id, 'body')?.r, true, true, p.z) : undefined;
      // The place itself is the next point only for who has nothing between it and them.
      const near = w.close || (d < WALK_THERE && this.places.atDoor(p.x, p.y)) ? WALK_BED : d < WALK_THERE && this.host.houseAt(w.x, w.y) ? WALK_HOME : WALK_THERE;
      if ((d < near && (!next || (next.x === w.x && next.y === w.y))) || (d < WALK_BESIDE && stood >= WALK_BESIDE_WAIT && !(w.close && this.places.atDoor(p.x, p.y)))) {
        w.state = 'there';
        // In bed at once (T830): until the society's next second `sys.wander` would walk them about.
        const act = w.close ? ecs.get(id, 'activity') : undefined;
        if (act?.kind === 'sleep') act.still = true;
        ecs.set(id, 'goal', d < WALK_THERE ? { x: w.x, y: w.y } : { x: p.x, y: p.y });
        continue;
      }
      // Where one is: the way is still being looked for (`ROUTE_WAIT`). They go on as they were going.
      if (next && next.x === p.x && next.y === p.y) continue;
      if (!next) (w.state = 'lost'), (w.stuck = stood >= WALK_STUCK), (w.since = now);
      else {
        const nd = Math.hypot(next.x - p.x, next.y - p.y);
        if (nd > 1e-3) (w.dirX = (next.x - p.x) / nd), (w.dirY = (next.y - p.y) / nd);
      }
      // `sys.wander` takes a goal within a tile and more for reached: the place itself, close by, is told as one farther on.
      const on = next && d < ROUTE_AHEAD && next.x === w.x && next.y === w.y ? ROUTE_AHEAD / Math.max(1e-6, d) : 1;
      ecs.set(id, 'goal', next ? { x: p.x + (next.x - p.x) * on, y: p.y + (next.y - p.y) * on } : { x: p.x, y: p.y });
    }
  }
}
