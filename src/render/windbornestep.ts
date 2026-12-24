// What the wind carries on screen (T551, ADR-0294): the numbers of the particles apart from three.js, as seawave.ts for the sea: how each
// kind looks and moves, where one is born, one step. What a terrain sheds the kernel says (`Kernel.shedding`, src/kernel/windborne.ts); the
// coarse view of the wind a client already has (`WindView`) moves them. Nothing of it is data, nothing goes on the wire, every client its own.

import { LUA_LIMITS } from '../kernel/contract';
import type { ParticleKind } from '../kernel/windborne';

/**
 * How a kind of particle looks and moves. `size` its box in tiles (across, thick, along), every particle 0.7-1.3 of it; `colors` the ones
 * it takes when the terrain says none (`tinted`: the terrain's own colour, lighter); `life` seconds; `birth` how high over the ground it is
 * born (`crown` from the vegetation: a wood's leaves fall from its crowns); `follow` how much of the wind's way it takes; `fall` how fast it
 * sinks in still air (below 0 it rises: the pollen, the dust); `lift` the speed up it is born with and `gravity` what pulls it back (the
 * spray, the sand that hops); `flutter` how much it swings across its way; `spin` its turns a second; `rest` how long it lies on the ground
 * before it fades; `puff` how much it grows with its age; `translucent`: drawn among the soft things.
 */
export interface ParticleLook {
  size: readonly [number, number, number];
  colors: readonly string[];
  tinted?: boolean;
  life: readonly [number, number];
  birth: readonly [number, number];
  crown?: readonly [number, number];
  follow: number;
  fall: number;
  lift: number;
  gravity: number;
  flutter: number;
  spin: number;
  rest: number;
  puff: number;
  translucent: boolean;
}

export const PARTICLE_LOOK: Readonly<Record<ParticleKind, ParticleLook>> = {
  leaf: { size: [0.14, 0.02, 0.1], colors: ['#c98a2e', '#a8622a', '#d9b24a', '#8c9a3c', '#b5462a'], life: [5, 9], birth: [0.1, 0.45], crown: [1.0, 2.3], follow: 0.85, fall: 0.35, lift: 0, gravity: 0, flutter: 0.7, spin: 0.8, rest: 2.5, puff: 0, translucent: false },
  petal: { size: [0.07, 0.015, 0.06], colors: ['#f6c6d8', '#fbf3f6', '#f3a0bf', '#ffffff'], life: [4, 8], birth: [0.2, 0.8], crown: [0.9, 2.0], follow: 1, fall: 0.22, lift: 0, gravity: 0, flutter: 0.8, spin: 1.2, rest: 1.5, puff: 0, translucent: false },
  pollen: { size: [0.03, 0.03, 0.03], colors: ['#f2dc6b', '#fff1a8', '#f7e58d'], life: [3, 6], birth: [0.15, 0.9], follow: 1, fall: -0.05, lift: 0, gravity: 0, flutter: 0.25, spin: 0, rest: 0, puff: 0, translucent: false },
  fluff: { size: [0.05, 0.05, 0.05], colors: ['#f4f1e8', '#ffffff', '#ece6d4'], life: [5, 10], birth: [0.2, 0.7], follow: 1.1, fall: 0.05, lift: 0, gravity: 0, flutter: 0.35, spin: 0.2, rest: 0, puff: 0, translucent: false },
  chaff: { size: [0.08, 0.012, 0.03], colors: ['#e3c271', '#d1a84a', '#f0d78c'], life: [2.5, 5], birth: [0.3, 0.9], follow: 1, fall: 0.5, lift: 0, gravity: 0, flutter: 0.4, spin: 2, rest: 1, puff: 0, translucent: false },
  dust: { size: [0.14, 0.14, 0.14], colors: ['#c8b08a'], tinted: true, life: [1.2, 2.4], birth: [0.02, 0.25], follow: 1.15, fall: -0.1, lift: 0, gravity: 0, flutter: 0.15, spin: 0.3, rest: 0, puff: 1.6, translucent: true },
  sand: { size: [0.03, 0.03, 0.03], colors: ['#d9c08a'], tinted: true, life: [0.8, 1.6], birth: [0, 0.06], follow: 1.35, fall: 0, lift: 1, gravity: 4, flutter: 0.05, spin: 0, rest: 0, puff: 0, translucent: false },
  snow: { size: [0.045, 0.045, 0.045], colors: ['#ffffff', '#eef6ff'], life: [2, 4], birth: [0, 0.2], follow: 1.3, fall: 0.08, lift: 0.3, gravity: 0, flutter: 0.3, spin: 0, rest: 0, puff: 0, translucent: false },
  spray: { size: [0.07, 0.07, 0.07], colors: ['#ffffff', '#e6f4fa'], life: [0.6, 1.2], birth: [0, 0.05], follow: 0.6, fall: 0, lift: 2.2, gravity: 5.5, flutter: 0.1, spin: 0, rest: 0, puff: 0.6, translucent: true },
};

/** What falls from the sky, or what a storm drives, when a module asks it (T774, ADR-0427): `precip` of the ambience. */
export type FallKind = 'rain' | 'snow' | 'ash' | 'dust';

/**
 * How what falls looks and moves: as the kinds above, but born high (`birth` over the ground), going down by itself. `slant`: a streak along its
 * own way (the rain); `drift` the wind of a world that has none, so that a dust storm blows there too.
 */
export const FALL_LOOK: Readonly<Record<FallKind, ParticleLook & { slant?: true }>> = {
  rain: { size: [0.028, 0.65, 0.028], colors: ['#b9d3ee', '#d3e4f5'], life: [0.9, 0.9], birth: [7, 10], follow: 1.3, fall: 14, lift: -14, gravity: 0, flutter: 0, spin: 0, rest: 0, puff: 0, translucent: true, slant: true },
  snow: { size: [0.075, 0.075, 0.075], colors: ['#ffffff', '#eef6ff'], life: [7, 7], birth: [4, 9], follow: 0.9, fall: 1.7, lift: -1.7, gravity: 0, flutter: 0.45, spin: 0, rest: 0.25, puff: 0, translucent: false },
  ash: { size: [0.1, 0.02, 0.08], colors: ['#a5a19b', '#c4c0b8', '#6f6c68'], life: [9, 9], birth: [3, 8], follow: 0.8, fall: 1.1, lift: -1.1, gravity: 0, flutter: 0.6, spin: 0.6, rest: 0.4, puff: 0, translucent: false },
  dust: { size: [0.04, 0.6, 0.04], colors: ['#d8bc90', '#c8a878', '#e6d0aa'], life: [1.6, 3], birth: [0.1, 3.4], follow: 2.4, fall: 0.05, lift: 0, gravity: 0, flutter: 0.3, spin: 0, rest: 0, puff: 0, translucent: true, slant: true },
};

/**
 * What falls in the window (T774): `max` together at the full amount (`LUA_LIMITS.ambient.falling`), born on the tiles within `reach` of the
 * wanderer whose place asks it, as many a second as keep it full for how long each lives; `drift` the wind it takes where the world has none.
 */
export const FALLING = { max: LUA_LIMITS.ambient.falling.value, reach: 17, drift: [0.45, 0.16] as const } as const;

/** How long what falls is in the air, about: from the middle of its births to the ground, or its life when it goes away before. */
export const fallSeconds = (look: ParticleLook): number => {
  const mean = (look.life[0] + look.life[1]) / 2;
  return look.fall > 0.2 ? Math.min(mean, (look.birth[0] + look.birth[1]) / 2 / look.fall) + look.rest : mean;
};

/**
 * The particles of the window: at most `max` (measured on the frame, T551, `misura-frame.mjs --vento` on the RTX 2070 of T331: the step
 * costs about 0.8 µs a particle on the page's thread and the GPU 0.4 ms a thousand; at 2000 about 1.6 ms, less than the entities), born on the tiles within `reach` of the wanderer (a square, tiles each side of them), `tries` candidates a tile a second at a full
 * wind (each born as its terrain's rate says), `speed` the tiles a second of a full wind, dead beyond `reach × 1.5`.
 */
export const WINDBORNE = { max: 2000, reach: 24, tries: 0.35, speed: 3.5, far: 1.5 } as const;

/** The breath of the foam on a shore (sea.ts's shader: it comes in highest where the sine is 1): 0-1, a wave breaks as it nears 1. */
export function breaking(t: number, phase: number): number {
  const b = 0.5 + 0.5 * Math.sin(t * 1.1 + phase);
  return b * b * b;
}

/** One particle as the step reads it: where (tiles; `h` the height), its way, its age, its life, the ground under it, its kind's look. */
export interface Mote {
  x: number;
  y: number;
  h: number;
  vx: number;
  vy: number;
  vh: number;
  age: number;
  life: number;
  ground: number;
  /** Lying on the ground since (seconds), or −1 while it flies. */
  lying: number;
  /** Its own phase of the flutter and of the spin. */
  phase: number;
}

/**
 * A particle after `dt` seconds in a wind (the world's units, `wind` where it is): it eases toward the wind's way times its `follow`, swings
 * across it, sinks or rises as its kind does (or flies up and falls back, the spray and the sand), and lies down on the ground it meets
 * (`ground`), where the wind no longer takes it. Whether it is still alive.
 */
export function moteStep(m: Mote, look: ParticleLook, dt: number, wind: readonly [number, number], t: number): boolean {
  m.age += dt;
  if (m.age >= m.life) return false;
  if (m.lying >= 0) {
    m.lying += dt;
    return m.lying < look.rest;
  }
  const s = WINDBORNE.speed * look.follow;
  const tx = wind[0] * s, ty = wind[1] * s;
  const k = Math.min(1, dt * 2.5);
  m.vx += (tx - m.vx) * k;
  m.vy += (ty - m.vy) * k;
  // The swing across the way: a sine of its own, across the wind.
  const len = Math.sqrt(wind[0] * wind[0] + wind[1] * wind[1]);
  const sw = look.flutter * Math.sin(t * 3.1 + m.phase) * Math.min(1, len * 1.5 + 0.3);
  const nx = len > 1e-6 ? -wind[1] / len : 0, ny = len > 1e-6 ? wind[0] / len : 0;
  m.x += (m.vx + nx * sw) * dt;
  m.y += (m.vy + ny * sw) * dt;
  if (look.gravity > 0) m.vh -= look.gravity * dt;
  else m.vh += (-look.fall - m.vh) * Math.min(1, dt * 3);
  m.h += m.vh * dt;
  if (m.h <= m.ground) {
    m.h = m.ground;
    // The spray and the sand fall back where they came from; a leaf, a petal, the chaff lie down a while.
    if (look.rest <= 0) return false;
    m.lying = 0;
    m.vx = m.vy = m.vh = 0;
  }
  return true;
}

/** How big a particle is at its age, over its kind's size: it comes, it grows if it puffs (the dust, the spray), it thins away at the end. */
export function moteScale(m: Pick<Mote, 'age' | 'life' | 'lying'>, look: ParticleLook): number {
  const u = Math.max(0, Math.min(1, m.age / m.life));
  const grow = 1 + look.puff * u;
  const born = Math.min(1, m.age / 0.15);
  const end = m.lying >= 0 && look.rest > 0 ? Math.max(0, 1 - m.lying / look.rest) : u > 0.8 ? (1 - u) / 0.2 : 1;
  return grow * born * end;
}

/** A colour `#rrggbb` lighter toward white by `amount` 0-1, as three numbers 0-1. */
export function lighter(hex: string, amount: number): [number, number, number] {
  const n = /^#[0-9a-f]{6}$/i.test(hex) ? parseInt(hex.slice(1), 16) : 0xc8b08a;
  const a = Math.max(0, Math.min(1, amount));
  const c = (v: number) => (v / 255) * (1 - a) + a;
  return [c((n >> 16) & 255), c((n >> 8) & 255), c(n & 255)];
}
