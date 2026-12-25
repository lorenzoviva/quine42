// The effects the modules show for a moment (T784, ADR-0438; `world.flash`): sparks, smoke, dust, a splash, a glow, a shake of the view. Only
// drawing: the kernel said which one, where and whether it reaches whoever looks (`Kernel.cueSeen`: never with the corona, never more strong
// lights in a second than an eye should be shown); here it lasts its seconds and is gone. Voxels as the rest of the world: small cubes that
// fly, rise or spread; a glow is a halo and the one light the spells already have, so no material is made again. Every client its own.

import * as THREE from 'three';
import { LUA_FLASHES, LUA_LIMITS } from '../kernel/contract';
import type { WorldFlash } from '../kernel/cues';
import type { Kernel } from '../kernel/kernel';
import { clipped } from './materials';

const LIMITS = LUA_LIMITS.cues;

/** How the pieces of an effect are born and move, for a size of one tile: tiles, tiles a second, seconds. */
interface PieceLook {
  /** How many for one tile of size, and how big. */
  count: number;
  box: number;
  /** How high over the feet they are born, how far around, how fast they go away and up. */
  from: number;
  around: number;
  out: number;
  up: number;
  /** What pulls them down, how much the air stops them in a second, how much of the wind they take, how much they grow. */
  gravity: number;
  drag: number;
  wind: number;
  grow: number;
  /** Drawn among the soft things, or by their own light. */
  soft?: true;
  lit?: true;
}

const LOOKS: Record<Exclude<WorldFlash['flash'], 'glow' | 'shake'>, PieceLook> = {
  spark: { count: 22, box: 0.06, from: 0.7, around: 0.08, out: 2.4, up: 2.2, gravity: 7, drag: 0.6, wind: 0, grow: 0, lit: true },
  smoke: { count: 9, box: 0.22, from: 0.5, around: 0.25, out: 0.12, up: 0.55, gravity: 0, drag: 0, wind: 0.8, grow: 1.4, soft: true },
  dust: { count: 14, box: 0.16, from: 0.08, around: 0.2, out: 1.1, up: 0.25, gravity: 0, drag: 2.2, wind: 0.25, grow: 1.2, soft: true },
  splash: { count: 20, box: 0.08, from: 0.05, around: 0.15, out: 0.9, up: 2.6, gravity: 7, drag: 0.3, wind: 0, grow: 0 },
};

/** One cube of an effect: where it is (the world's tiles, `h` the height), where it goes, how old it is. */
export interface Piece {
  x: number;
  y: number;
  h: number;
  vx: number;
  vy: number;
  vh: number;
  age: number;
  life: number;
  box: number;
  floor: number;
  look: PieceLook;
  color: THREE.Color;
}

/** The pieces of an effect as they are born on a floor `h` high; `draw` a number from 0 to 1 at each call (only looks: any will do). */
export function piecesOf(f: WorldFlash, h: number, draw: () => number): Piece[] {
  if (f.flash === 'glow' || f.flash === 'shake') return [];
  const look = LOOKS[f.flash];
  const color = new THREE.Color(f.color ?? LUA_FLASHES[f.flash].color);
  // The effect grows in its space; its pieces are more and a little bigger.
  const wide = Math.sqrt(f.size);
  return Array.from({ length: Math.max(4, Math.round(look.count * f.size)) }, () => {
    const turn = draw() * Math.PI * 2, r = Math.sqrt(draw()) * look.around * f.size, go = look.out * wide * (0.4 + 0.6 * draw());
    return {
      x: f.x + Math.cos(turn) * r,
      y: f.y + Math.sin(turn) * r,
      h: h + look.from * (0.8 + 0.4 * draw()),
      vx: Math.cos(turn) * go,
      vy: Math.sin(turn) * go,
      vh: look.up * (look.gravity ? wide : 1) * (0.5 + 0.5 * draw()),
      age: 0,
      life: f.seconds * (0.6 + 0.4 * draw()),
      box: look.box * wide * (0.7 + 0.6 * draw()),
      floor: h,
      look,
      color: color.clone().multiplyScalar(0.85 + 0.15 * draw()),
    };
  });
}

/** A piece `dt` seconds later, in a wind (the world's units); false once it is over. */
export function pieceStep(p: Piece, dt: number, wind: readonly [number, number]): boolean {
  p.age += dt;
  if (p.age >= p.life) return false;
  const slow = Math.max(0, 1 - p.look.drag * dt);
  p.vx *= slow;
  p.vy *= slow;
  p.vh -= p.look.gravity * dt;
  p.x += (p.vx + wind[0] * p.look.wind) * dt;
  p.y += (p.vy + wind[1] * p.look.wind) * dt;
  p.h += p.vh * dt;
  // What falls stops on the floor it was born on.
  if (p.h < p.floor + p.box / 2) {
    p.h = p.floor + p.box / 2;
    p.vh = 0;
    p.vx = p.vy = 0;
  }
  return true;
}

/** How big a piece is at its age: what grows grows, all of them thin away at the end. */
export function pieceSize(p: Piece): number {
  const u = p.age / p.life;
  return p.box * (1 + p.look.grow * u) * (u > 0.6 ? (1 - u) / 0.4 : 1);
}

/** How bright a glow is at its age (0-1 of its length): it flares, then dies slowly. */
export const glowAt = (u: number): number => (u <= 0 || u >= 1 ? 0 : u < 0.12 ? u / 0.12 : ((1 - u) / 0.88) ** 2);

/** How far the view goes from its place at most, whatever shakes it (tiles). */
export const SHAKE_MOST = 0.25;

/** How much an effect shakes the view so many tiles away, `u` of its length gone (0-1). */
export const shakeAt = (size: number, d: number, u: number): number => (u >= 1 ? 0 : 0.06 * size * Math.max(0, 1 - d / LIMITS.reach.value) * (1 - u) ** 2);

/** The halo of a glow: a soft disc, white, that its instance colours. */
function haloTexture(): THREE.DataTexture {
  const N = 32, data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    const r = Math.hypot((i % N) - (N - 1) / 2, Math.floor(i / N) - (N - 1) / 2) / (N / 2);
    data.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - r) ** 2)], i * 4);
  }
  const tex = new THREE.DataTexture(data, N, N);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function pool(scene: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, max: number, order: number, name: string): THREE.InstancedMesh {
  // Small and brief: no ink around them, no shadows.
  material.userData.noInk = true;
  const mesh = new THREE.InstancedMesh(geometry, material, max);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  mesh.name = name;
  scene.add(mesh);
  return mesh;
}

/** The first frames draw one nothing with each material, so that the first effect does not wait for its programs (as the ring, T226). */
const WARM_FRAMES = 3;

/** A light an effect asks for: the brightest glow in sight. */
export interface GlowLight {
  x: number;
  h: number;
  y: number;
  color: string;
  reach: number;
  power: number;
}

export class Flashes {
  private pieces: Piece[] = [];
  private lasting: Array<{ f: WorldFlash; h: number; age: number }> = [];
  private waiting: WorldFlash[] = [];
  private readonly solid: THREE.InstancedMesh;
  private readonly bright: THREE.InstancedMesh;
  private readonly soft: THREE.InstancedMesh;
  private readonly halo: THREE.InstancedMesh;
  private warm = 0;
  private readonly m = new THREE.Matrix4();
  private readonly c = new THREE.Color();
  /** How far the view is from its place now (tiles, in the plane of the ground and up): the renderer adds it to the camera. */
  readonly shaken = new THREE.Vector3();

  constructor(scene: THREE.Object3D) {
    const box = () => new THREE.BoxGeometry(1, 1, 1);
    const max = LIMITS.pieces.value;
    this.solid = pool(scene, box(), clipped(new THREE.MeshLambertMaterial({ color: 0xffffff }), 'flash-solid'), max, 0, 'effetti');
    this.bright = pool(scene, box(), clipped(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 'flash-bright'), max, 0, 'effetti-scintille');
    this.soft = pool(scene, box(), clipped(new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }), 'flash-soft'), max, 2, 'effetti-morbidi');
    // The light is added to what is there, and the alpha left as it is: it is the mask of the bloom.
    const halo = new THREE.MeshBasicMaterial({ map: haloTexture(), transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    this.halo = pool(scene, new THREE.PlaneGeometry(2, 2), halo, LIMITS.glows.value, 3, 'effetti-bagliori');
  }

  /** How much is drawn now, for whoever measures. */
  get stats(): { pieces: number; glows: number; shakes: number } {
    const of = (kind: string) => this.lasting.filter((l) => l.f.flash === kind).length;
    return { pieces: this.pieces.length, glows: of('glow'), shakes: of('shake') };
  }

  /** An effect that reaches whoever looks: it begins with the next frame. */
  add(f: WorldFlash): void {
    if (this.waiting.length < LIMITS.update.value) this.waiting.push(f);
  }

  /**
   * One frame at the scroll `ox, oy` (world → three): what waits begins, all of it goes on by `dt`. `still`: whoever looks asked for less motion,
   * and the view does not shake. Not `shown` (the corona, the studio, a voyage): nothing is left of any. The light of the brightest glow, if any.
   */
  update(k: Kernel, dt: number, offset: { ox: number; oy: number }, camera: THREE.Camera, shown: boolean, still: boolean): GlowLight | undefined {
    this.shaken.set(0, 0, 0);
    if (!shown) {
      this.waiting.length = this.pieces.length = this.lasting.length = 0;
      this.draw(offset, camera);
      return undefined;
    }
    const step = Math.min(0.1, Math.max(0, dt));
    for (const f of this.waiting.splice(0)) {
      const h = k.floorAt(f.x, f.y, f.z);
      if (f.flash === 'glow' || f.flash === 'shake') {
        if (f.flash === 'shake' || this.stats.glows < LIMITS.glows.value) this.lasting.push({ f, h: Number.isFinite(h) ? h : 0, age: 0 });
      } else this.pieces.push(...piecesOf(f, Number.isFinite(h) ? h : 0, Math.random).slice(0, Math.max(0, LIMITS.pieces.value - this.pieces.length)));
    }
    const wind = k.windView()?.p ?? [0, 0];
    this.pieces = this.pieces.filter((p) => pieceStep(p, step, wind));
    for (const l of this.lasting) l.age += step;
    this.lasting = this.lasting.filter((l) => l.age < l.f.seconds);
    let light: GlowLight | undefined;
    let shake = 0;
    const c = k.watched() ?? k.wandererCarpet();
    for (const { f, h, age } of this.lasting) {
      const u = age / f.seconds;
      if (f.flash === 'shake') shake += shakeAt(f.size, Math.hypot(f.x - c.x, f.y - c.y), u);
      else {
        const power = glowAt(u) * Math.min(1.5, 0.5 + f.size * 0.4);
        if (power > (light?.power ?? 0)) light = { x: f.x - offset.ox, h: h + 0.7, y: f.y - offset.oy, color: f.color ?? LUA_FLASHES.glow.color, reach: 3 + 2 * f.size, power };
      }
    }
    if (shake > 0 && !still) {
      const a = Math.min(SHAKE_MOST, shake), t = performance.now() / 1000;
      this.shaken.set(Math.sin(t * 71), 0.6 * Math.sin(t * 83 + 1), Math.sin(t * 59 + 2)).multiplyScalar(a / Math.sqrt(2.36));
    }
    this.draw(offset, camera);
    return light;
  }

  private draw({ ox, oy }: { ox: number; oy: number }, camera: THREE.Camera): void {
    const n = new Map<THREE.InstancedMesh, number>([[this.solid, 0], [this.bright, 0], [this.soft, 0], [this.halo, 0]]);
    const put = (mesh: THREE.InstancedMesh, color: THREE.Color) => {
      const i = n.get(mesh)!;
      mesh.setMatrixAt(i, this.m);
      mesh.setColorAt(i, color);
      n.set(mesh, i + 1);
    };
    for (const p of this.pieces) {
      const s = pieceSize(p);
      this.m.makeScale(s, s, s).setPosition(p.x - ox, p.h, p.y - oy);
      put(p.look.lit ? this.bright : p.look.soft ? this.soft : this.solid, p.color);
    }
    for (const { f, h, age } of this.lasting) {
      if (f.flash !== 'glow') continue;
      this.m.makeRotationFromQuaternion(camera.quaternion).scale(new THREE.Vector3(f.size, f.size, f.size)).setPosition(f.x - ox, h + 0.7, f.y - oy);
      put(this.halo, this.c.set(f.color ?? LUA_FLASHES.glow.color).multiplyScalar(0.8 * glowAt(age / f.seconds)));
    }
    if (this.warm < WARM_FRAMES) {
      this.warm++;
      this.m.makeScale(0, 0, 0);
      for (const [mesh, i] of n) if (!i) put(mesh, this.c.set(0));
    }
    for (const [mesh, i] of n) {
      mesh.count = i;
      if (!i) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }
}
