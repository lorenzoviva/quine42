// The lamps and the fires as they light the world (T817, V-077): a light never snaps. A module may turn one on and off at every tick, change its
// colour, its reach or its place, take it away and put another there: a screen that flashes hurts somebody, so what is drawn follows what the
// world says at a pace an eye can bear, whoever asks and whatever a server sends. Each of the few point lights is a slot that goes from nothing
// to full in `EASE` seconds and back in as many, and takes another lamp only once it is out: turned on and off three times a second it moves by
// a sixth, faster than that by less. Pure: the renderer (`Lights` in entities.ts) gives the lamps nearest to who looks and draws the slots.

/** A lamp of the world as it is asked now: where (the world's tiles), how far it reaches, its colour (three numbers 0-1, linear). */
export interface Lamp {
  id: number;
  x: number;
  y: number;
  /** Where it hangs (tiles), where who asks says it, and how high over the floor of its thing (T834: the lantern of a post, a lamp on a roof). */
  z?: number;
  high?: number;
  reach: number;
  color: readonly [number, number, number];
}

/** One of the lights drawn: the lamp it is, as it is seen now; `level` 0-1 how much of it. */
export interface LampShown {
  id: number;
  x: number;
  y: number;
  z?: number;
  high?: number;
  reach: number;
  color: [number, number, number];
  level: number;
}

/** Seconds from nothing to full, and from one colour or one reach to another. */
export const EASE = 1;
/** How fast a light follows its lamp (tiles a second: past any vehicle), and how far one may be to be the same still. */
export const FOLLOW = 14;
const SAME = 2;
/** So near, a lamp is the one that was there, whatever its id: a thing taken away and put back. */
const THERE = 0.5;
/** The farthest a light reaches (tiles). */
const REACH = 40;

const toward = (from: number, to: number, most: number): number => from + Math.max(-most, Math.min(most, to - from));

export class SteadyLights {
  readonly slots: Array<LampShown | undefined>;

  constructor(n: number) {
    this.slots = Array.from({ length: n }, () => undefined);
  }

  /** One frame of `dt` seconds: the lamps wanted, the nearest first (as many as the slots are looked at). */
  update(wanted: readonly Lamp[], dt: number): ReadonlyArray<LampShown | undefined> {
    const step = Math.min(0.1, Math.max(0, dt)) / EASE;
    const left = new Set(this.slots.flatMap((s, i) => (s ? [i] : [])));
    const mine = new Map<number, Lamp>();
    const fresh: Lamp[] = [];
    for (const l of wanted.slice(0, this.slots.length)) {
      let best = -1, near = Infinity;
      for (const i of left) {
        const s = this.slots[i]!, d = Math.hypot(s.x - l.x, s.y - l.y);
        if (d <= (s.id === l.id ? SAME : THERE) && d < near) (best = i), (near = d);
      }
      if (best < 0) fresh.push(l);
      else {
        left.delete(best);
        mine.set(best, l);
      }
    }
    this.slots.forEach((s, i) => {
      if (!s) return;
      const l = mine.get(i);
      s.level = toward(s.level, l ? 1 : 0, step);
      if (!l) return void (s.level <= 0 && (this.slots[i] = undefined));
      s.id = l.id;
      const d = Math.hypot(l.x - s.x, l.y - s.y), go = d > 0 ? Math.min(1, (FOLLOW * step * EASE) / d) : 0;
      s.x += (l.x - s.x) * go;
      s.y += (l.y - s.y) * go;
      if (l.z !== undefined) s.z = (s.z ?? l.z) + (l.z - (s.z ?? l.z)) * go;
      if (l.high !== undefined) s.high = l.high;
      const reach = reachOf(l);
      s.reach = toward(s.reach, reach, Math.max(s.reach, reach) * step);
      for (const c of [0, 1, 2] as const) s.color[c] = toward(s.color[c], l.color[c], step);
    });
    for (const l of fresh) {
      const free = this.slots.indexOf(undefined);
      if (free < 0) break;
      this.slots[free] = { id: l.id, x: l.x, y: l.y, ...(l.z !== undefined ? { z: l.z } : {}), ...(l.high !== undefined ? { high: l.high } : {}), reach: reachOf(l), color: [...l.color], level: step };
    }
    return this.slots;
  }
}

/** How much stronger a light is for hanging high (T834): what the lantern of a post gives the ground is what a torch in a hand does, within three times. */
export const liftOf = (high: number | undefined): number => (high === undefined ? 1 : Math.max(1, Math.min(3, 0.6 * (high / HAND) ** 1.6)));
/** How high a light with nothing said hangs (tiles): a torch in a hand. */
export const HAND = 0.9;

const reachOf = (l: Lamp): number => (Number.isFinite(l.reach) ? Math.max(0, Math.min(REACH, l.reach)) : 4);
