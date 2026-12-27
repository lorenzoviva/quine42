// The things the modules put in the world to stay (T775, ADR-0428; primitives `L` and `F` of T183, docs/design/confine-kernel-universo.md
// § 5.2 and § 5.3). What `world.spawn` makes is gone when the world opens again; what `world.place` puts down is written in the plan of its
// place (`ChunkPlan.placed`): its module, where, how it is turned, the module that put it there, the wanderer who was acting. From there it is
// a thing of its place as the ones the place was made with: it goes and comes back with it, and its origin (`placedOrigin`) is what its
// container, the actions done on its form and the stores of the modules know it by.
//
// Here are the pure parts: the entry of a plan read without trusting it, its origin, and the counts of what the modules ask (how many in a
// tick, in an hour, what they made and is still there). The kernel decides where a thing may stand and does it (`Kernel.placeThing`).

/** A thing a module put in a place, as its plan keeps it. */
export interface PlacedThing {
  /** Its number in its place, never given again: its origin is made of it. */
  n: number;
  module: string;
  /** Where it stands (tiles of the world) and its turn. */
  x: number;
  y: number;
  yaw: number;
  /** The module that put it there: only that one takes it away (`world.unplace`). */
  by: string;
  /** The wanderer whose doing it was, when it was one's (rule 8b: who changes the world by playing is written). */
  who?: string;
}

const MODULE_RE = /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,79}$/;
/** What follows the key of the place in the origin of a placed thing. */
const MARK = '#p';
const ORIGIN_RE = /^(-?\d+,-?\d+)#p(\d{1,9})$/;

/** Who a placed thing is, at every opening of the world: `"3,-2#p7"`. */
export const placedOrigin = (place: string, n: number): string => `${place}${MARK}${n}`;

/** The place and the number an origin says, or undefined when it is not the origin of a placed thing. */
export function placedAt(origin: unknown): { place: string; n: number } | undefined {
  const m = typeof origin === 'string' ? ORIGIN_RE.exec(origin) : null;
  return m ? { place: m[1], n: Number(m[2]) } : undefined;
}

/** How many decimals a plan keeps of where a thing stands: a ten-thousandth of a tile. */
const r4 = (v: number): number => Math.round(v * 10_000) / 10_000;

/** A turn between 0 and a whole one, as a plan keeps it. */
export const turned = (yaw: number): number => r4(((yaw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI));

export const placedPoint = (x: number, y: number): { x: number; y: number } => ({ x: r4(x), y: r4(y) });

/**
 * The placed things of a place as its plan says them, without trusting it (a plan is a file of the universe): each with a number of its own,
 * a module, a point of that place (`box`: its corner and its side, in tiles of the world), a turn; at most `max`, the first ones.
 */
export function readPlacedThings(raw: unknown, box: { x: number; y: number; side: number }, max: number): PlacedThing[] {
  if (!Array.isArray(raw)) return [];
  const out: PlacedThing[] = [];
  const seen = new Set<number>();
  for (const v of raw) {
    if (out.length >= max) break;
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const { n, module, x, y, yaw, by, who } = v as Record<string, unknown>;
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n >= 1e9 || seen.has(n)) continue;
    if (typeof module !== 'string' || !MODULE_RE.test(module) || typeof by !== 'string' || !MODULE_RE.test(by)) continue;
    if (typeof x !== 'number' || typeof y !== 'number' || !(x >= box.x && x < box.x + box.side) || !(y >= box.y && y < box.y + box.side)) continue;
    seen.add(n);
    out.push({ n, module, x, y, yaw: typeof yaw === 'number' && Number.isFinite(yaw) ? yaw : 0, by, ...(typeof who === 'string' && who.length > 0 && who.length <= 200 ? { who } : {}) });
  }
  return out;
}

/** How many things a plan says it has, for the count of the whole universe: what the reading of its place would keep, at most. */
export const countPlaced = (raw: unknown, max: number): number => (Array.isArray(raw) ? Math.min(raw.length, max) : 0);

/** The number the next thing of a place takes: past every one it has or had (`next`, what the plan remembers), so that no origin comes twice. */
export const nextPlaced = (things: readonly PlacedThing[], next: unknown): number =>
  things.reduce((n, t) => Math.max(n, t.n + 1), typeof next === 'number' && Number.isInteger(next) && next > 0 && next < 1e9 ? next : 0);

/**
 * What each module asks of something in one tick (rule 8e): the lines written on the carpet count as one, `''`. A new tick starts from nothing.
 */
export class TickShare {
  private at = -1;
  private by = new Map<string, number>();

  /** `cost` more of what `by` asks in the tick `tick`: whether it is within `most`. The first of a tick always is, whatever it costs. */
  take(by: string, tick: number, most: number, cost = 1): boolean {
    if (this.at !== tick) {
      this.at = tick;
      this.by.clear();
    }
    const had = this.by.get(by) ?? 0;
    this.by.set(by, had + cost);
    return had === 0 || had + cost <= most;
  }
}

/** What was done in the last while of the world (`span` seconds), by whom: the hour of a module, the minute of the universe. */
export class Lately {
  private done = new Map<string, Array<{ at: number; cost: number }>>();

  constructor(private readonly span: number) {}

  /** What `by` did in the last `span` seconds before `now`. */
  spent(by: string, now: number): number {
    const kept = (this.done.get(by) ?? []).filter((d) => now - d.at < this.span && d.at <= now);
    if (kept.length) this.done.set(by, kept);
    else this.done.delete(by);
    return kept.reduce((n, d) => n + d.cost, 0);
  }

  note(by: string, now: number, cost = 1): void {
    const list = this.done.get(by);
    if (list) list.push({ at: now, cost });
    else this.done.set(by, [{ at: now, cost }]);
  }
}

/** The entities each module made and that are still in the world (`world.spawn`, `ecs.spawn`): what is gone is forgotten when room is asked. */
export class Made {
  private by = new Map<string, Set<number>>();

  /** Whether `by` may make one more, with at most `most` alive. */
  room(by: string, most: number, alive: (id: number) => boolean): boolean {
    const made = this.by.get(by);
    if (!made || made.size < most) return true;
    for (const id of made) if (!alive(id)) made.delete(id);
    return made.size < most;
  }

  /** Whether `by` made it. */
  of(by: string, id: number): boolean {
    return !!this.by.get(by)?.has(id);
  }

  add(by: string, id: number): void {
    const made = this.by.get(by);
    if (made) made.add(id);
    else this.by.set(by, new Set([id]));
  }
}
