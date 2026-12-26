// What the wind carries, the particles (T551, ADR-0294): the leaves of the woods, the petals of an orchard, the pollen and the fluff of the
// meadows, the chaff of the wheat, the dust of a beaten track, the sand of a dune, the snow of a frosted height, the spray where a wave breaks
// on a shore. Only drawing: born on the tiles around the wanderer whose terrain (or cover) sheds them (`Kernel.shedding`), carried by the coarse
// view of the world's wind the client already has (`Kernel.windView`, the same in a mirror), as instances of one small box, coloured each:
// one InstancedMesh for the solid ones and one for the soft (dust and spray), at most `cap` together. Nothing of it is in the kernel nor on
// the wire, every client its own; in a world without wind there is none, as before.

import * as THREE from 'three';
import type { Kernel } from '../kernel/kernel';
import { viewBytes, windInView, type WindView } from '../kernel/wind';
import type { ParticleKind, ShedParticle } from '../kernel/windborne';
import { clipped } from './materials';
import { foamPhase } from './seawave';
import { WATER_Y } from './terrainmesh';
import { breaking, FALL_LOOK, FALLING, fallSeconds, lighter, moteScale, moteStep, PARTICLE_LOOK, WINDBORNE, type FallKind, type Mote, type ParticleLook } from './windbornestep';

/** A particle: the step's mote, its kind and look, its colour, its box, how it is turned, the tile it is over. */
interface Particle extends Mote {
  look: ParticleLook;
  kind: ParticleKind | FallKind;
  /** It fell from the sky (T774): it has a share of its own. */
  fell: boolean;
  /** A streak along its way. */
  slant: boolean;
  flat: boolean;
  r: number;
  g: number;
  b: number;
  sx: number;
  sy: number;
  sz: number;
  yaw: number;
  col: number;
  row: number;
}

/** The kinds that are flat and tumble as they go (a leaf, a petal, the chaff); the others are specks. */
const FLAT: ReadonlySet<ParticleKind | FallKind> = new Set(['leaf', 'petal', 'chaff', 'ash']);

/** One InstancedMesh and its particles. */
class Pool {
  readonly mesh: THREE.InstancedMesh;
  readonly list: Particle[] = [];
  constructor(scene: THREE.Object3D, soft: boolean, max: number) {
    const material = clipped(
      new THREE.MeshLambertMaterial({ color: 0xffffff, ...(soft ? { transparent: true, opacity: 0.6, depthWrite: false } : {}) }),
      soft ? 'windborne-soft' : 'windborne',
    );
    // Tiny and many: no ink (a black rim would be all one sees of a speck), no shadows.
    material.userData.noInk = true;
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, max);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = false;
    this.mesh.renderOrder = soft ? 2 : 0;
    this.mesh.name = soft ? 'portato-dal-vento-morbido' : 'portato-dal-vento';
    scene.add(this.mesh);
  }
}

/**
 * The building the wanderer is in, cut away above them so that one sees in (T817): which, how high their feet are and where it is cut (heights),
 * the eye (three's space, as the particles are drawn).
 */
export interface Room {
  id: number;
  feet: number;
  cut: number;
  eye: { x: number; y: number; z: number };
}

/** What falls on a place, by its key, and how much (0-1): `AmbienceLayer.fallsOn`; undefined where nothing does. */
export type FallsOn = (key: string) => readonly [FallKind, number] | undefined;

export class WindborneLayer {
  private solid: Pool;
  private soft: Pool;
  private spare: Particle[] = [];
  private tiles = new Map<number, TileSeen>();
  private tilesAt = -1;
  private tilesOf?: object;
  private budget = 0;
  private bytes?: { view: WindView; bytes: Uint8Array };
  /** The most particles together (the measuring tools may move it, within the meshes' room). */
  cap: number = WINDBORNE.max;
  /** Hidden by the measuring tools (`misura-frame.mjs --vento`): the frame without it, the rest the same. */
  hidden = false;
  /** How many times the births (the measuring tools fill the cap with it): 1 in the game. */
  boost = 1;
  /** What falls from the sky now (T774): beside what the wind carries, with a cap of its own (`FALLING.max`). */
  falling = 0;
  private fallBudget = 0;
  /** The building the wanderer is in, whose roof is cut away: nothing falls on its floors, is taken there by the wind, nor is seen in front of them. */
  private inside?: Room;
  /** The tiles that building covers, as they are asked (kept for three seconds, and as long as the building is the same). */
  private covers = new Map<number, boolean>();
  private coversOf = '';
  private coversAt = 0;
  /** Particles drawn now, born in the last frame, how long the last frame's step took (ms). */
  drawn = 0;
  born = 0;
  ms = 0;
  /** The room of the meshes: `cap` never goes over it. */
  readonly room: number;

  constructor(scene: THREE.Object3D, room = WINDBORNE.max * 4) {
    this.room = room;
    this.solid = new Pool(scene, false, room);
    this.soft = new Pool(scene, true, room);
  }

  /**
   * One frame: new particles where the wind takes them, every one carried on, drawn at the scroll `ox, oy` (world → three). `falls` (T774): what
   * falls on each place, when a module asked it, also in a world without wind; `room` the building the wanderer is in, whose roof is cut
   * away: outside is seen only outside of it.
   */
  update(k: Kernel, dt: number, t: number, offset: { ox: number; oy: number }, center: { x: number; y: number }, shown: boolean, falls?: FallsOn, room?: Room): void {
    const t0 = performance.now();
    const view = shown && !this.hidden ? k.windView() : undefined;
    // Nothing of it where the world is not shown (the corona, an interior), nor where neither a wind nor a module asks any.
    if (!shown || this.hidden || (!view && !falls && !this.falling)) {
      this.clear();
      return;
    }
    if (this.bytes?.view !== view) {
      const bytes = view && viewBytes(view);
      this.bytes = view && bytes ? { view, bytes } : undefined;
    }
    const b = this.bytes;
    const [px, py] = view?.p ?? FALLING.drift;
    // One pair for every particle of the frame: read before the next is asked.
    const here: [number, number] = [0, 0];
    const windAt = (x: number, y: number): [number, number] => (b ? windInView(b.view, b.bytes, x, y, here) : ((here[0] = px), (here[1] = py), here));
    const step = Math.min(0.1, Math.max(0, dt));
    const cap = Math.max(0, Math.min(this.room, Math.floor(this.cap)));
    // Births: candidates on the tiles around, each born as its terrain says and the wind there lets it.
    const side = 2 * WINDBORNE.reach;
    const boost = Number.isFinite(this.boost) ? Math.max(0, Math.min(100, this.boost)) : 1;
    this.budget = view ? Math.min(400 * Math.max(1, boost), this.budget + WINDBORNE.tries * side * side * step * boost) : 0;
    this.born = 0;
    while (this.budget >= 1) {
      this.budget -= 1;
      if (this.solid.list.length + this.soft.list.length - this.falling >= cap) {
        this.budget = 0;
        break;
      }
      if (this.birth(k, center, t, windAt)) this.born++;
    }
    this.inside = room;
    const of = room ? `${room.id}|${Math.round(room.feet * 2)}` : '';
    if (of !== this.coversOf || t - this.coversAt > 3 || t < this.coversAt) {
      this.coversOf = of;
      this.coversAt = t;
      this.covers.clear();
    }
    if (falls) this.rainDown(k, center, t, step, falls, windAt);
    else this.fallBudget = 0;
    this.falling = 0;
    let n = 0;
    for (const pool of [this.solid, this.soft]) n += this.stepPool(k, pool, step, t, offset, center, windAt);
    this.drawn = n;
    this.ms = performance.now() - t0;
  }

  /** Every particle gone (a world without wind, the corona, an interior). */
  clear(): void {
    for (const pool of [this.solid, this.soft]) {
      for (const p of pool.list) this.spare.push(p);
      pool.list.length = 0;
      pool.mesh.count = 0;
    }
    this.budget = this.fallBudget = 0;
    this.drawn = this.born = this.falling = 0;
  }

  /**
   * What falls this frame (T774): candidate tiles within `FALLING.reach` of the wanderer, each with what its own place asks (the storm stops at
   * the border of its region), as many as keep the window as full as the amount says.
   */
  private rainDown(k: Kernel, center: { x: number; y: number }, t: number, step: number, fall: FallsOn, windAt: (x: number, y: number) => [number, number]): void {
    const S = k.config.chunkSize, R = FALLING.reach;
    const seen = new Map<string, readonly [FallKind, number] | undefined>();
    // Candidates for the shortest lived kind: the others take fewer of them.
    this.fallBudget = Math.min(FALLING.max, this.fallBudget + (FALLING.max / FALL_TURN) * step);
    let room = Math.min(FALLING.max - this.falling, this.room - Math.max(this.solid.list.length, this.soft.list.length));
    while (this.fallBudget >= 1) {
      this.fallBudget -= 1;
      if (room <= 0) continue;
      const x = center.x + (Math.random() * 2 - 1) * R, y = center.y + (Math.random() * 2 - 1) * R;
      const key = `${Math.floor(x / S)},${Math.floor(y / S)}`;
      if (!seen.has(key)) seen.set(key, fall(key));
      const f = seen.get(key);
      if (!f) continue;
      const look = FALL_LOOK[f[0]];
      if (Math.random() >= f[1] * (FALL_TURN / fallSeconds(look))) continue;
      const col = Math.floor(x), row = Math.floor(y);
      const here = this.tile(k, col, row, t);
      if (here.code === undefined) continue;
      if (this.covered(k, col, row)) continue;
      const w = windAt(x, y), follow = WINDBORNE.speed * look.follow;
      const rgb = lighter(look.colors[Math.floor(Math.random() * look.colors.length)]!, Math.random() * 0.1);
      const size = 0.75 + Math.random() * 0.5;
      const p = this.spare.pop() ?? ({} as Particle);
      Object.assign(p, {
        look,
        kind: f[0],
        fell: true,
        slant: look.slant === true,
        flat: FLAT.has(f[0]),
        x,
        y,
        h: here.ground + look.birth[0] + Math.random() * (look.birth[1] - look.birth[0]),
        vx: w[0] * follow,
        vy: w[1] * follow,
        vh: look.lift,
        age: 0,
        life: look.life[0] + Math.random() * (look.life[1] - look.life[0]),
        ground: here.ground,
        lying: -1,
        phase: Math.random() * Math.PI * 2,
        r: rgb[0],
        g: rgb[1],
        b: rgb[2],
        sx: look.size[0] * size,
        sy: look.size[1] * size,
        sz: look.size[2] * size,
        yaw: Math.random() * Math.PI * 2,
        col,
        row,
      } satisfies Particle);
      (look.translucent ? this.soft : this.solid).list.push(p);
      room--;
      this.born++;
    }
  }

  /**
   * A tile as the particles read it: its code (undefined where no place is loaded) and the height a particle lies down on (the ground,
   * lowered by the inset of a road, or the water's top). Kept for half a second: thousands of particles cross a tile a second, and the
   * kernel's ground asks every loaded place whether its levels are fresh.
   */
  private tile(k: Kernel, col: number, row: number, t: number): TileSeen {
    if (t - this.tilesAt > 0.5 || t < this.tilesAt || this.tilesOf !== k.palette) {
      this.tiles.clear();
      this.tilesAt = t;
      this.tilesOf = k.palette;
    }
    // Within a frame's reach two tiles are never 2^22 rows apart: the key is the pair.
    const key = col * 4194304 + row;
    let e = this.tiles.get(key);
    if (!e) {
      const code = k.tileAt(col, row);
      const def = code === undefined ? undefined : k.palette[code];
      const inset = typeof def?.inset === 'number' && Number.isFinite(def.inset) ? def.inset : 0;
      e = { code, ground: code === undefined ? 0 : k.groundAt(col + 0.5, row + 0.5) + (def?.layer === 'liquid' ? WATER_Y : inset), liquid: def?.layer === 'liquid' };
      this.tiles.set(key, e);
    }
    return e;
  }

  /** Whether the building the wanderer is in covers a tile, or a part of it (its middle, its quarters): its walls do not lie on the tiles' edges. */
  private covered(k: Kernel, col: number, row: number): boolean {
    const room = this.inside;
    if (!room) return false;
    const key = col * 4194304 + row;
    let e = this.covers.get(key);
    if (e === undefined) this.covers.set(key, (e = PARTS.some(([dx, dy]) => k.structureAt(col + dx, row + dy, room.feet) === room.id)));
    return e;
  }

  /**
   * Whether a point (three's space) is between the eye and the inside of the building one is in (T817): its walls stand up to the cut, so one sees
   * in only where the line of sight crosses the height of the cut over it.
   */
  private before(k: Kernel, offset: { ox: number; oy: number }, x: number, h: number, z: number): boolean {
    const { eye, cut } = this.inside!;
    if (h <= cut || h >= eye.y) return false;
    const u = (eye.y - cut) / (eye.y - h);
    return this.covered(k, Math.floor(eye.x + (x - eye.x) * u + offset.ox), Math.floor(eye.z + (z - eye.z) * u + offset.oy));
  }

  /** A candidate tile within reach: maybe a particle of what its terrain sheds, if the wind there takes it. Whether one was born. */
  private birth(k: Kernel, center: { x: number; y: number }, t: number, windAt: (x: number, y: number) => [number, number]): boolean {
    const R = WINDBORNE.reach;
    const col = Math.floor(center.x + (Math.random() * 2 - 1) * R), row = Math.floor(center.y + (Math.random() * 2 - 1) * R);
    const here = this.tile(k, col, row, t);
    const code = here.code;
    if (code === undefined) return false;
    const shed = k.shedding(code).particles;
    if (!shed.length) return false;
    let total = 0;
    for (const s of shed) total += s.rate;
    const w = windAt(col + 0.5, row + 0.5);
    const strength = Math.min(1.2, Math.hypot(w[0], w[1]));
    if (Math.random() >= Math.min(1, total) * strength) return false;
    let u = Math.random() * total;
    let s: ShedParticle = shed[0]!;
    for (const e of shed) if ((u -= e.rate) <= 0) {
      s = e;
      break;
    }
    const look = PARTICLE_LOOK[s.kind];
    let x = col + Math.random(), y = row + Math.random(), push: [number, number] = [0, 0];
    if (s.shore) {
      // The spray: where this water meets a land, on the edge, when the wave there breaks (the foam's breath of sea.ts).
      const edge = this.shoreOf(k, col, row, t);
      if (!edge) return false;
      const along = Math.random();
      x = col + 0.5 + edge[0] * (0.5 - 0.05 - Math.random() * 0.3) + (edge[0] === 0 ? along - 0.5 : 0);
      y = row + 0.5 + edge[1] * (0.5 - 0.05 - Math.random() * 0.3) + (edge[1] === 0 ? along - 0.5 : 0);
      if (Math.random() > 0.1 + 0.9 * breaking(t, foamPhase(x, y))) return false;
      push = [edge[0] * 0.9, edge[1] * 0.9];
    }
    const pool = look.translucent ? this.soft : this.solid;
    const p = this.spare.pop() ?? ({} as Particle);
    // Born inside its tile (the spray too: within half a tile of its middle, on the water side of the edge).
    const ground = here.ground;
    const range = k.palette[code]?.layer === 'vegetation' && look.crown ? look.crown : look.birth;
    const tint = s.color ?? (look.tinted ? k.palette[code]?.color : undefined);
    const rgb = tint ? lighter(tint, (look.tinted ? 0.2 : 0) + Math.random() * 0.15) : lighter(look.colors[Math.floor(Math.random() * look.colors.length)]!, Math.random() * 0.1);
    const size = 0.7 + Math.random() * 0.6;
    const follow = WINDBORNE.speed * look.follow * 0.5;
    Object.assign(p, {
      look,
      kind: s.kind,
      fell: false,
      slant: false,
      flat: FLAT.has(s.kind),
      x,
      y,
      h: ground + range[0] + Math.random() * (range[1] - range[0]),
      vx: w[0] * follow + push[0],
      vy: w[1] * follow + push[1],
      vh: look.lift * (0.7 + Math.random() * 0.6) * (s.shore ? 0.6 + 0.6 * strength : 1),
      age: 0,
      life: look.life[0] + Math.random() * (look.life[1] - look.life[0]),
      ground,
      lying: -1,
      phase: Math.random() * Math.PI * 2,
      r: rgb[0],
      g: rgb[1],
      b: rgb[2],
      sx: look.size[0] * size,
      sy: look.size[1] * size,
      sz: look.size[2] * size,
      yaw: Math.random() * Math.PI * 2,
      col: Math.floor(x),
      row: Math.floor(y),
    } satisfies Particle);
    pool.list.push(p);
    return true;
  }

  /** The way from a water tile to a land beside it (one of the four), if it is a shore: the land not water, loaded. */
  private shoreOf(k: Kernel, col: number, row: number, t: number): [number, number] | undefined {
    const start = Math.floor(Math.random() * 4);
    for (let i = 0; i < 4; i++) {
      const [dx, dy] = SIDES[(start + i) % 4]!;
      const n = this.tile(k, col + dx, row + dy, t);
      if (n.code !== undefined && !n.liquid) return [dx, dy];
    }
    return undefined;
  }

  /** The particles of a pool one step on, the dead let go, the living drawn. How many are drawn. */
  private stepPool(k: Kernel, pool: Pool, dt: number, t: number, offset: { ox: number; oy: number }, center: { x: number; y: number }, windAt: (x: number, y: number) => [number, number]): number {
    const far = WINDBORNE.reach * WINDBORNE.far;
    const list = pool.list;
    const m = pool.mesh.instanceMatrix.array as Float32Array;
    const c = pool.mesh.instanceColor!.array as Float32Array;
    // How many live, how many are drawn: what is in front of the room one is in lives on unseen.
    let kept = 0, n = 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i]!;
      // What lies on the ground the wind no longer takes: its wind is not asked.
      let alive = moteStep(p, p.look, dt, p.lying >= 0 ? LYING : windAt(p.x, p.y), t) && Math.abs(p.x - center.x) < far && Math.abs(p.y - center.y) < far;
      if (alive && (Math.floor(p.x) !== p.col || Math.floor(p.y) !== p.row)) {
        // Over another tile: the ground under it again (a place not loaded: it is gone).
        p.col = Math.floor(p.x);
        p.row = Math.floor(p.y);
        const under = this.tile(k, p.col, p.row, t);
        if (under.code === undefined || (p.fell && this.covered(k, p.col, p.row))) alive = false;
        else {
          p.ground = under.ground;
          if (p.h < p.ground) p.h = p.ground;
        }
      }
      if (!alive) {
        this.spare.push(p);
        continue;
      }
      list[kept++] = p;
      if (p.fell) this.falling++;
      // Its matrix: turned about the vertical by its yaw, tumbling about its own across while it flies (flat on the ground once it lies),
      // scaled to its box; column by column as three.js keeps it.
      const s = moteScale(p, p.look);
      // (A streak of rain lies along its way: turned where it goes, leaning as fast as it goes against how fast it falls.)
      const tumble = p.slant ? Math.atan2(Math.hypot(p.vx, p.vy), Math.max(0.1, -p.vh)) * -1 : p.lying >= 0 ? 0 : p.flat ? p.phase + t * p.look.spin * Math.PI * 2 : 0;
      const yaw = p.slant ? Math.atan2(p.vx, p.vy) : p.yaw + (p.flat ? 0 : t * p.look.spin);
      const ca = Math.cos(yaw), sa = Math.sin(yaw), cb = Math.cos(tumble), sb = Math.sin(tumble);
      const sx = p.sx * s, sy = p.sy * s, sz = p.sz * s;
      const o = n * 16;
      m[o] = ca * sx;
      m[o + 1] = 0;
      m[o + 2] = -sa * sx;
      m[o + 3] = 0;
      m[o + 4] = sa * sb * sy;
      m[o + 5] = cb * sy;
      m[o + 6] = ca * sb * sy;
      m[o + 7] = 0;
      m[o + 8] = sa * cb * sz;
      m[o + 9] = -sb * sz;
      m[o + 10] = ca * cb * sz;
      m[o + 11] = 0;
      m[o + 12] = p.x - offset.ox;
      m[o + 13] = p.h + sy * 0.5;
      m[o + 14] = p.y - offset.oy;
      m[o + 15] = 1;
      // Seen from a room, it is outside only (T817): not what is over its floor, nor in front of it, by the middle of its box and by its two ends.
      if (this.inside) {
        const x = m[o + 12]!, h = m[o + 13]!, z = m[o + 14]!, ex = m[o + 4]! / 2, eh = m[o + 5]! / 2, ez = m[o + 6]! / 2;
        if (this.covered(k, Math.floor(p.x), Math.floor(p.y)) || this.before(k, offset, x, h, z) || this.before(k, offset, x + ex, h + eh, z + ez) || this.before(k, offset, x - ex, h - eh, z - ez)) continue;
      }
      c[n * 3] = p.r;
      c[n * 3 + 1] = p.g;
      c[n * 3 + 2] = p.b;
      n++;
    }
    list.length = kept;
    pool.mesh.count = n;
    // Only what is drawn goes to the GPU, not the whole room of the mesh.
    if (n) for (const [attr, size] of [[pool.mesh.instanceMatrix, 16], [pool.mesh.instanceColor!, 3]] as const) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, n * size);
      attr.needsUpdate = true;
    }
    return n;
  }
}

/** The wind a particle lying on the ground is given: none (the step does not read it). */
const LYING: readonly [number, number] = [0, 0];

/** A tile as the particles read it (`WindborneLayer.tile`). */
interface TileSeen {
  code: string | undefined;
  ground: number;
  liquid: boolean;
}

/** Where a tile is asked whether a building covers it. */
const PARTS: ReadonlyArray<readonly [number, number]> = [
  [0.5, 0.5],
  [0.1, 0.1],
  [0.9, 0.1],
  [0.1, 0.9],
  [0.9, 0.9],
];

/** The seconds the shortest lived of what falls is in the air: the pace of the births (`rainDown`). */
const FALL_TURN = Math.min(...Object.values(FALL_LOOK).map(fallSeconds));

const SIDES: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
