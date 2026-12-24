// Deterministic hashing / RNG. Every generated thing in the universe derives from (seed, coordinates),
// so the same universe always regenerates the same way.

export function hash32(...values: number[]): number {
  let h = 2166136261 >>> 0;
  for (const v of values) {
    h ^= v | 0;
    h = Math.imul(h, 16777619);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
  }
  return h >>> 0;
}

export function hashStr(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * A draw of a universe for a text and two whole numbers (T785, ADR-0422: `world.draw` of the modules), 0..1 with 1 never: the same whenever and
 * wherever it is asked. The numbers go in apart, and the whole is mixed again: two texts that differ in their last sign only («rain|1»,
 * «rain|2») have `hashStr` a few thousandths apart, and a draw made of it alone would rain ten days in a row.
 */
export function steadyDraw(seed: number, key: string, a?: unknown, b?: unknown): number {
  const whole = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : 0);
  return hash32(seed, hashStr(key), whole(a), whole(b)) / 0x100000000;
}

export function hex(n: number): string {
  return (n >>> 0).toString(16).padStart(8, '0');
}

/** mulberry32 */
export class Rng {
  private s: number;
  constructor(seed: number) {
    this.s = seed >>> 0;
  }
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n: number): number {
    return Math.floor(this.next() * n);
  }
  pick<T>(arr: readonly T[]): T {
    return arr[this.int(arr.length)];
  }
  chance(p: number): boolean {
    return this.next() < p;
  }
  /** A draw that seeds a generator of its own, as the MarkovJunior engine forks one (src/mj/random.ts, `RunRandom`). */
  seed(): number {
    return this.int(0x7fffffff);
  }
  /** A generator of the same kind from a seed. */
  spawn(seed: number): Rng {
    return new Rng(seed);
  }
}

/**
 * The seed the engine runs an instance's program with (T570, contract 0.12, ADR-0286). The game gives a model's instances the seeds 1…N
 * (`Forms.seedFor`), consecutive, and consecutive seeds of `SystemRandom` draw correlated numbers (T539: the runic altar was the block with the
 * book at every seed 1-6); mixed by a hash, each seed of an instance is a draw of its own. The game's seed stays what is saved, compared and
 * shown (plans, state, keys of the cards); only the run takes this one. Pure; a positive int32, never 0.
 */
export function instanceSeed(seed: number): number {
  return 1 + (hash32(Number.isFinite(seed) ? seed | 0 : 0, 0x2545f491, 0x5eed) % 0x7ffffffe);
}
