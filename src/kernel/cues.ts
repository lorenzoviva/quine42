// The sounds and the effects the modules make one hear and see (T784, ADR-0439; primitive `X` of T183, docs/design/confine-kernel-universo.md
// § 5.5): `world.sound`, a program of the library once around a point; `world.flash`, an effect of a closed list for a moment. The world says
// *which* one, with which seed and where, and only to who is near: the client makes the sound in its worker (ADR-0126) and draws the effect
// (src/render/flashes.ts). Nothing of a cue is in the simulation, in the state nor in a file.
//
// Pure: what a module may ask (the lists and the ceilings are in contract.ts), what goes to a client (`WorldCue`) and how it reads it without
// trusting it, how loud a sound is from where one stands, and how many strong lights one is shown in a second. The kernel asks and says
// (`Kernel.soundAsked`, `flashAsked`, `cueSeen`); alone and in a mirror a cue is the event `world:cue` of the kernel's own bus.

import { LUA_FLASHES, LUA_LIMITS, type CueReason, type FlashKind, type FlashName } from './contract';
import { soundPrograms, type SoundProgram } from '../mj/sound';

const LIMITS = LUA_LIMITS.cues;

/** A sound around a point: the program of the library and the instance of it (rule 11). */
export interface WorldSound {
  sound: string;
  seed: number;
  x: number;
  y: number;
}

/** An effect at a point; `z` the height of the feet there, when it is not the ground's. */
export interface WorldFlash {
  flash: FlashName;
  x: number;
  y: number;
  z?: number;
  color?: string;
  size: number;
  seconds: number;
}

export type WorldCue = WorldSound | WorldFlash;

/** A cue as one hears or sees it from where one is: how far, and toward where. */
export interface SeenCue {
  d: number;
  dx: number;
  dy: number;
}

/** How many instances of a sound there are: so few that the client keeps them ready. */
export const CUE_SEEDS = 4;
/** The least size (tiles) and the least seconds of an effect. */
export const FLASH_LEAST = { size: 0.25, seconds: 0.2 } as const;
/** The longest name of a program on the wire. */
const NAME_MAX = 120;
/**
 * The sounds of the game itself, which a module neither plays nor is told of: a fault, a return, and the edge of the circle, which the world
 * must not tell (rule 8).
 */
const GAMES_OWN: ReadonlySet<string> = new Set(['fault', 'rollback', 'threshold']);
const PREFIX = 'sound-effect-';

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const absent = (v: unknown): v is undefined | null => v === undefined || v === null;
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const round = (v: number): number => Math.round(v * 100) / 100;
const COLOUR = /^#[0-9a-f]{6}$/i;

export const isFlash = (k: unknown): k is FlashName => typeof k === 'string' && Object.prototype.hasOwnProperty.call(LUA_FLASHES, k);
/** A point of the world: finite, and where a tile still is one. */
export const isPoint = (x: unknown, y: unknown): boolean => finite(x) && finite(y) && Math.abs(x) < 1e12 && Math.abs(y) < 1e12;

/** The sounds of a library a module may play, by the name it says them with: the id without `sound-effect-`. Music, and what only the SoundLab has, are none. */
export function worldSounds(files: Record<string, string>): Map<string, SoundProgram> {
  const out = new Map<string, SoundProgram>();
  for (const p of soundPrograms(files)) {
    if (p.sound?.use !== 'effect' || p.sound.effects?.some((e) => GAMES_OWN.has(e))) continue;
    out.set(p.id.startsWith(PREFIX) ? p.id.slice(PREFIX.length) : p.id, p);
  }
  return out;
}

/** The program a module names: as `worldSounds` calls it, or by its whole id. */
export const soundNamed = (sounds: ReadonlyMap<string, SoundProgram>, name: unknown): SoundProgram | undefined =>
  typeof name === 'string' && name.length <= NAME_MAX ? (sounds.get(name) ?? (name.startsWith(PREFIX) ? sounds.get(name.slice(PREFIX.length)) : undefined)) : undefined;

/**
 * An effect as it was asked, read without trusting it: what a module writes, what the wire brings. Past its most a size or a length is its most;
 * what is no effect, no point or no value is refused with the reason.
 */
export function flashOf(kind: unknown, x: unknown, y: unknown, color?: unknown, size?: unknown, seconds?: unknown, z?: unknown): { ok: WorldFlash } | { why: CueReason } {
  if (!isFlash(kind)) return { why: 'name' };
  if (!isPoint(x, y)) return { why: 'where' };
  const k: FlashKind = LUA_FLASHES[kind];
  for (const v of [size, seconds, z]) if (!absent(v) && !finite(v)) return { why: 'value' };
  if (!absent(color) && (typeof color !== 'string' || !COLOUR.test(color))) return { why: 'value' };
  const colour = k.color && ((color as string | undefined) ?? k.color).toLowerCase();
  return {
    ok: {
      flash: kind,
      x: round(x as number),
      y: round(y as number),
      ...(absent(z) ? {} : { z: round(clamp(z as number, -1e3, 1e3)) }),
      ...(colour ? { color: colour } : {}),
      size: round(clamp((size as number | undefined) ?? k.size.unsaid, FLASH_LEAST.size, k.size.most)),
      seconds: round(clamp((seconds as number | undefined) ?? k.seconds.unsaid, FLASH_LEAST.seconds, k.seconds.most)),
    },
  };
}

/** The cues of an update read from the wire: only what is one, at most as many as an update brings. */
export function readCues(raw: unknown): WorldCue[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, LIMITS.update.value).flatMap((c): WorldCue[] => {
    if (!c || typeof c !== 'object') return [];
    const { sound, seed, flash, x, y, z, color, size, seconds } = c as Record<string, unknown>;
    if (flash !== undefined) {
      const f = flashOf(flash, x, y, color, size, seconds, z);
      return 'ok' in f ? [f.ok] : [];
    }
    if (typeof sound !== 'string' || !sound || sound.length > NAME_MAX || !isPoint(x, y)) return [];
    // The instances are few, and they stay so: a seed of any size would be a render each.
    if (!Number.isInteger(seed) || (seed as number) < 1 || (seed as number) > CUE_SEEDS) return [];
    return [{ sound, seed: seed as number, x: x as number, y: y as number }];
  });
}

/** Within this many tiles a sound is as loud as it is. */
const CLOSE = 3;

/** How loud a sound is so many tiles away: whole nearby, nothing at the reach. */
export const loudness = (d: number): number => clamp(1 - (d - CLOSE) / (LIMITS.reach.value - CLOSE), 0, 1) ** 2;

/** How far to one side a sound comes from (−1 left, 1 right), with the camera turned by `yaw` (0: from the south); in the middle what is under one's feet. */
export const sideOf = (seen: SeenCue, yaw: number): number => clamp((seen.dx * Math.cos(yaw) - seen.dy * Math.sin(yaw)) / Math.max(seen.d, 6), -1, 1) * 0.8;

/** How strong a light an effect is for `StrongLights`: a glow by its size, up to one; a shake one; the others none. */
export const strengthOf = (f: WorldFlash): number => (f.flash === 'shake' ? 1 : f.flash === 'glow' ? Math.min(1, f.size) : 0);

/**
 * The strong glows and the shakes one is shown: at most `strong` in any second, whoever asked for them and however many they are, because a
 * screen that flashes hurts somebody. Kept where it is drawn, by the seconds of who looks: neither a module, nor many of them, nor a server
 * gets past it.
 */
export class StrongLights {
  private shown: Array<{ at: number; strength: number }> = [];

  /** Whether an effect may be shown now (seconds, of a clock that only goes on); one that may is counted. */
  take(f: WorldFlash, now: number): boolean {
    return this.takeStrength(strengthOf(f), now);
  }

  /** The same for a strong light that is no effect of a module: that of a spell (T817). */
  takeStrength(strength: number, now: number): boolean {
    if (!strength) return true;
    this.shown = this.shown.filter((s) => now - s.at < 1);
    if (this.shown.reduce((n, s) => n + s.strength, 0) + strength > LIMITS.strong.value + 1e-9) return false;
    this.shown.push({ at: now, strength });
    return true;
  }
}
