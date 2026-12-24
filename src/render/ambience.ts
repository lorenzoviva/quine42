// The ambience the modules ask for, on screen (T774, ADR-0427; src/kernel/ambient.ts says what stands and where): the light, the sky and the air
// of the place the wanderer is in, and the colour that settles on the ground of every place in sight. Only drawing, from the view the kernel
// gives (`Kernel.ambientSeen`, the same in a mirror), which is nothing once the corona shows (rule 8): then here nothing is left either, at
// once. What changes in the world comes and goes slowly (`Fade`): no module, however it asks, makes a screen flash. What falls is with what
// the wind carries (windborne.ts).

import * as THREE from 'three';
import type { Kernel } from '../kernel/kernel';
import { groundOf, lookIn, type AmbientLook, type AmbientView } from '../kernel/ambient';
import { LUA_LIMITS } from '../kernel/contract';
import { tintTexture, U } from './materials';

/** The seconds a change takes (V-069): of the light, of the air, of the ground. */
export const FADE_SECONDS = LUA_LIMITS.ambient.fade.value;

/**
 * Some numbers that go from what they are to what they are asked, in `FADE_SECONDS`, slowly at both ends. Asked something else on the way, they
 * start again from where they are: whatever is asked, and however often, no change is over in less.
 */
export class Fade {
  readonly now: number[];
  private from: number[];
  private to: number[];
  private left = 0;

  constructor(start: readonly number[]) {
    this.now = [...start];
    this.from = [...start];
    this.to = [...start];
  }

  /** Whether it is still on its way. */
  get moving(): boolean {
    return this.left > 0;
  }

  /** Toward these numbers; the same as before, nothing changes. */
  go(to: readonly number[]): void {
    if (to.every((v, i) => v === this.to[i])) return;
    this.from = [...this.now];
    this.to = [...to];
    this.left = FADE_SECONDS;
  }

  /** There at once: what one had not been looking at. */
  snap(to: readonly number[]): void {
    this.from = [...to];
    this.to = [...to];
    this.left = 0;
    to.forEach((v, i) => (this.now[i] = v));
  }

  /** `dt` seconds on. */
  step(dt: number): void {
    if (this.left <= 0) return;
    this.left = Math.max(0, this.left - Math.max(0, dt));
    const u = 1 - this.left / FADE_SECONDS;
    const s = u * u * (3 - 2 * u);
    for (let i = 0; i < this.now.length; i++) this.now[i] = this.from[i]! + (this.to[i]! - this.from[i]!) * s;
  }
}

/** The light and the air of a place as they are now: a colour and how strong, the mist, how much of each sky. */
export interface AirNow {
  tint: readonly [number, number, number];
  tinted: number;
  fog: number;
  overcast: number;
  storm: number;
  dusk: number;
}

const rgb = (hex: string): [number, number, number] => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};

/** The numbers of a look, in the order of `airOf`; the colour of one without a tint is the one before, so that it goes away as it is. */
export function airGoal(look: AmbientLook | undefined, before: readonly number[]): number[] {
  const colour = look?.tint ? rgb(look.tint[0]) : before.slice(0, 3);
  const sky = look?.sky;
  return [...colour, look?.tint?.[1] ?? 0, look?.fog ?? 0, sky === 'overcast' ? 1 : 0, sky === 'storm' ? 1 : 0, sky === 'dusk' ? 1 : 0];
}
export const airOf = (n: readonly number[]): AirNow => ({ tint: [n[0]!, n[1]!, n[2]!], tinted: n[3]!, fog: n[4]!, overcast: n[5]!, storm: n[6]!, dusk: n[7]! });
const STILL_AIR = [1, 1, 1, 0, 0, 0, 0, 0];

/** The light of a frame as the renderer made it for the hour, which the ambience changes. */
export interface FrameLight {
  sun: THREE.Color;
  sunIntensity: number;
  sky: THREE.Color;
  ground: THREE.Color;
  hemiIntensity: number;
  background: THREE.Color;
  near: number;
  far: number;
  /** How dark the shadows are, over what they are under a clear sky. */
  shadow: number;
}

/** The hour as a sky of dusk makes it look: never lighter than the light at its lowest before the night. */
export const hourSeen = (day: number, air: AirNow): number => day + (Math.min(day, 0.3) - day) * air.dusk;

const CLOUD = new THREE.Color('#aab6c2');
const STORM = new THREE.Color('#4d5966');
const STORM_SUN = new THREE.Color('#93a4bd');
const MIST = new THREE.Color('#c3ccd3');

/**
 * The light of the hour under an ambience: under clouds the sun is low and the shadows soft, in a storm both are nearly gone and the sky is
 * slate; the mist closes the air in (the wanderer, at `distance` from the eye, stays out of the most of it); the colour goes over the light, the
 * sky and the air. `airless`: under the stars there is no sky to cloud, only the colour of the light is taken.
 */
export function weather(l: FrameLight, air: AirNow, day: number, distance: number, airless = false): void {
  const { overcast, storm, fog, tinted } = air;
  // At night the clouds are dark too.
  const bright = 0.12 + 0.88 * Math.max(0, Math.min(1, day));
  l.sunIntensity *= 1 - 0.45 * overcast - 0.68 * storm;
  l.hemiIntensity *= 1 - 0.18 * storm;
  l.shadow *= 1 - 0.55 * overcast - 0.75 * storm;
  l.sun.lerp(CLOUD, 0.5 * overcast).lerp(STORM_SUN, 0.7 * storm);
  l.sky.lerp(CLOUD, 0.35 * overcast).lerp(STORM_SUN, 0.5 * storm);
  if (!airless) {
    l.background.lerp(CLOUD.clone().multiplyScalar(bright), 0.85 * overcast).lerp(STORM.clone().multiplyScalar(bright), 0.9 * storm);
    // The mist takes the sky's own grey and closes in: at its thickest the ground at the top of the screen is gone.
    const span = Math.max(distance, Math.min(15, distance + 7));
    l.background.lerp(MIST.clone().multiplyScalar(bright), 0.6 * fog);
    l.near += (distance - 0.08 * span - l.near) * fog;
    l.far += (distance + 0.35 * span - l.far) * fog;
    l.far -= (l.far - l.near) * 0.2 * storm * (1 - fog);
  }
  if (tinted > 0) {
    const tint = new THREE.Color(...air.tint);
    l.sun.lerp(tint, tinted);
    l.sky.lerp(tint, tinted);
    l.ground.lerp(tint, tinted);
    if (!airless) l.background.lerp(tint.multiplyScalar(bright), tinted);
  }
}

/** Seconds a place just come into sight takes the colour it is found with, instead of going to it. */
const JUST_SEEN = 1;
/** How often the texture of the ground is written again while its colours change. */
const GROUND_HZ = 15;
/** Places each side of the wanderer's with their ground in the texture. */
const GROUND_REACH = 6;

/** A place whose ground has, or had, a colour: when it came into sight, its terrains and the colour of each on its way. */
interface GroundPlace {
  seen: number;
  version: number;
  codes: string[];
  fades: Map<string, Fade>;
}

/**
 * The colour of the ground of the places in sight (T774): a texture of a texel a tile that the ground's material reads (`U.tintTex`, materials.ts),
 * so that no place's mesh is made again when the snow comes and no tile of the world is written. Written again only while something changes.
 */
export class GroundTint {
  private places = new Map<string, GroundPlace>();
  private tex?: THREE.DataTexture;
  private corner?: [number, number];
  private writtenAt = -1;
  private syncedAt = -1;
  private pal?: object;
  /** A colour moved since the texture was written. */
  private stale = false;
  /** The tiles with a colour in the texture now (0: nothing is drawn). */
  tiles = 0;

  update(k: Kernel, view: AmbientView | undefined, dt: number, t: number, center: { x: number; y: number }): void {
    let changed = false;
    if (t - this.syncedAt >= 0.25 || t < this.syncedAt) {
      this.syncedAt = t;
      changed = this.sync(k, view, t);
    }
    for (const p of this.places.values())
      for (const f of p.fades.values())
        if (f.moving) {
          f.step(dt);
          this.stale = true;
        }
    const S = k.config.chunkSize;
    const cx = Math.floor(center.x / S) - GROUND_REACH, cy = Math.floor(center.y / S) - GROUND_REACH;
    const moved = this.corner?.[0] !== cx || this.corner[1] !== cy;
    if (!changed && !moved && !(this.stale && (t - this.writtenAt >= 1 / GROUND_HZ || t < this.writtenAt))) return;
    this.write(k, cx, cy, t);
  }

  /** The places loaded and what each terrain of theirs is asked to look like. Whether a colour was found or a place's tiles changed. */
  private sync(k: Kernel, view: AmbientView | undefined, t: number): boolean {
    let changed = this.pal !== k.palette;
    this.pal = k.palette;
    for (const key of this.places.keys()) if (!k.chunks.has(key)) this.places.delete(key);
    for (const ch of k.chunks.values()) {
      let p = this.places.get(ch.key);
      if (!p) this.places.set(ch.key, (p = { seen: t, version: NaN, codes: [], fades: new Map() }));
      const look = lookIn(view, ch.key);
      if (!look?.ground && !p.fades.size) continue;
      if (p.version !== ch.version) {
        p.version = ch.version;
        p.codes = [...new Set(ch.tiles)];
        changed = true;
      }
      for (const code of new Set([...p.codes, ...p.fades.keys()])) {
        const g = groundOf(look, code, k.palette[code]);
        let f = p.fades.get(code);
        if (!g && !f) continue;
        // A colour that comes is itself from its first speck, one that goes stays itself to the last.
        const goal = g ? [...rgb(g[0]), g[1]] : [...f!.now.slice(0, 3), 0];
        if (!f) p.fades.set(code, (f = new Fade([...goal.slice(0, 3), 0])));
        if (f.now[3] === 0 && g) f.snap([...goal.slice(0, 3), 0]);
        if (t - p.seen < JUST_SEEN) {
          f.snap(goal);
          changed = true;
        } else f.go(goal);
        if (!g && !f.moving && f.now[3] === 0) p.fades.delete(code);
      }
    }
    return changed;
  }

  private write(k: Kernel, cx: number, cy: number, t: number): void {
    this.corner = [cx, cy];
    this.writtenAt = t;
    this.stale = false;
    const S = k.config.chunkSize;
    const W = (GROUND_REACH * 2 + 1) * S;
    this.tiles = 0;
    const lit: Array<[GroundPlace, string, number, number]> = [];
    for (let j = 0; j <= GROUND_REACH * 2; j++)
      for (let i = 0; i <= GROUND_REACH * 2; i++) {
        const key = `${cx + i},${cy + j}`;
        const p = this.places.get(key);
        const ch = p?.fades.size ? k.chunks.get(key) : undefined;
        if (p && ch) lit.push([p, ch.tiles, i, j]);
      }
    if (!lit.length) {
      U.tintOn.value = 0;
      return;
    }
    if (!this.tex || this.tex.image.width !== W) {
      this.tex?.dispose();
      this.tex = tintTexture(W);
      U.tintTex.value = this.tex;
    }
    const data = this.tex.image.data as Uint8Array;
    data.fill(0);
    for (const [p, tiles, i, j] of lit) {
      // The colours of the place's terrains as bytes, once each.
      const bytes = new Map<string, [number, number, number, number]>();
      for (const [code, f] of p.fades) {
        const [r, g, b, a] = f.now as [number, number, number, number];
        if (a > 0) bytes.set(code, [srgb(r), srgb(g), srgb(b), Math.round(a * 255)]);
      }
      if (!bytes.size) continue;
      for (let row = 0; row < S; row++)
        for (let col = 0; col < S; col++) {
          const c = bytes.get(tiles[row * S + col]!);
          if (!c) continue;
          data.set(c, ((j * S + row) * W + i * S + col) * 4);
          this.tiles++;
        }
    }
    this.tex.needsUpdate = true;
    U.tintOn.value = this.tiles ? 1 : 0;
    U.tintSize.value = 1 / W;
  }

  /** Where the texture lies from the whole part of the scroll, every frame (as the wind's: small numbers, a million tiles out too). */
  place(k: Kernel, ix: number, iy: number): void {
    if (!this.corner) return;
    const S = k.config.chunkSize;
    U.tintAt.value.set(this.corner[0] * S - ix, this.corner[1] * S - iy);
  }

  /** Nothing of it: the corona, an interior. */
  clear(): void {
    this.places.clear();
    this.corner = undefined;
    this.syncedAt = this.writtenAt = -1;
    this.tiles = 0;
    U.tintOn.value = 0;
  }
}

/** A linear channel as an sRGB byte, as the texture keeps it. */
const srgb = (v: number): number => Math.round(255 * Math.max(0, Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)));

/** The ambience as the renderer draws it: the air of the place one is in, the ground of those in sight. */
export class AmbienceLayer {
  readonly ground = new GroundTint();
  private air = new Fade(STILL_AIR);
  /** Nothing was on screen of it: what comes now is found, not awaited. */
  private fresh = true;
  /** How much of it reaches one: less under the ground, eased as its light. */
  private out = 1;
  /** The view drawn now, for what falls. */
  view?: AmbientView;

  /**
   * One frame. `shown`: the world is on screen (not the corona, the studio nor an interior: there nothing is left of it, at once); `sheltered`: one
   * is under the ground, where the light is another's; `away`: on a voyage among the stars, where no place's air is.
   */
  update(k: Kernel, dt: number, t: number, center: { x: number; y: number }, scroll: { ix: number; iy: number }, on: { shown: boolean; sheltered: boolean; away: boolean }): AirNow {
    if (!on.shown) {
      this.clear();
      return airOf(STILL_AIR);
    }
    const view = k.ambientSeen();
    this.view = on.away ? undefined : view;
    const S = k.config.chunkSize;
    const look = lookIn(this.view, `${Math.floor(center.x / S)},${Math.floor(center.y / S)}`);
    const goal = airGoal(look, this.air.now);
    // A colour that comes on a light without one is itself at once: only its strength grows.
    if (this.fresh) this.air.snap(goal);
    else {
      if (look?.tint && this.air.now[3] === 0) this.air.snap([...goal.slice(0, 3), ...this.air.now.slice(3)]);
      this.air.go(goal);
    }
    this.fresh = false;
    this.air.step(dt);
    this.out += ((on.sheltered ? 0 : 1) - this.out) * Math.min(1, dt * 3);
    this.ground.update(k, view, dt, t, center);
    this.ground.place(k, scroll.ix, scroll.iy);
    const a = airOf(this.air.now), o = this.out;
    return { tint: a.tint, tinted: a.tinted, fog: a.fog * o, overcast: a.overcast, storm: a.storm, dusk: a.dusk };
  }

  /** What falls on a place now, from its key (the births of windborne.ts). */
  fallsOn(key: string): AmbientLook['precip'] {
    return lookIn(this.view, key)?.precip;
  }

  clear(): void {
    if (this.fresh) return;
    this.air.snap(STILL_AIR);
    this.ground.clear();
    this.view = undefined;
    this.fresh = true;
    this.out = 1;
  }
}
