// The water's ripples on the GPU (T485, A3 of T459 § 5.4, ADR-0329): the field of ripplefield.ts in two targets of half floats that take
// turns, one shader a step, over a window that follows the camera's point and wraps around its textures (a cell that comes into it starts
// at rest, the others stay where they are). Its inputs are made on the page: the mask of the water from the places drawn (again only when
// one of them changes or the window moves), the currents of the world's water from its automaton a few times a second (only where the
// kernel runs it: alone, never in a mirror), and what stirs it this frame (`RippleSources`: the hulls, who swims). The water's materials
// (sea.ts) read it through `RIPPLE_U`. Rendering only: the kernel never reads it, nothing goes on the wire, each client has its own.

import * as THREE from 'three';
import type { Kernel } from '../kernel/kernel';
import { FlowField } from '../kernel/automata';
import { LEVEL } from '../kernel/relief';
import {
  composeMask, CURRENT_N, currentsInto, riverCurrentsInto, chunkMask, RIPPLE, RIPPLE_N, RippleSources, STEP_GLSL, windowCorner, wrapIndex, type ChunkMask,
} from './ripplefield';

/** A texture of bytes for the mask or the currents: `fill` everywhere, filtered as asked, wrapped around the window. */
function byteTexture(side: number, fill: number, filter: THREE.MagnificationTextureFilter): THREE.DataTexture {
  const data = new Uint8Array(side * side * 4).fill(fill);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  const t = new THREE.DataTexture(data, side, side, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.magFilter = filter;
  t.minFilter = filter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

/**
 * What the water's materials read of the field (sea.ts): its texture now, the currents', where the window lies (`wo`: its corner in cells
 * from four times the whole part of the scroll; `mod`: its corner in the textures), the scroll's fraction (the cut's), and 1 while it runs.
 */
export const RIPPLE_U = {
  state: { value: byteTexture(1, 0, THREE.LinearFilter) as THREE.Texture },
  current: { value: byteTexture(1, 128, THREE.LinearFilter) as THREE.Texture },
  wo: { value: new THREE.Vector2() },
  mod: { value: new THREE.Vector2() },
  on: { value: 0 },
};

/** The uniforms of a water material's fragment shader (sea.ts), the scroll's fraction `off` (the cut's, materials.ts `U.cutOff`). */
export const rippleUniforms = (off: { value: THREE.Vector2 }) => ({
  uRipState: RIPPLE_U.state,
  uRipCur: RIPPLE_U.current,
  uRipWo: RIPPLE_U.wo,
  uRipMod: RIPPLE_U.mod,
  uRipOff: off,
  uRipOn: RIPPLE_U.on,
});

/** A place as the field knows it: the signature of its view when its mask was made. */
interface KnownChunk extends ChunkMask {
  sig: string;
}

/**
 * The field on the GPU. `enabled` false: nothing runs and the water draws as before; `drawn` false: it runs and the water does not read it
 * (the measures' switches).
 */
export class Ripples {
  enabled = true;
  drawn = true;
  /** What stirs it this frame: the renderer clears it before the entities and the wanderer, who fill it. */
  readonly sources = new RippleSources();
  private targets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  /** The target that holds the field now. */
  private now = 0;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private material: THREE.RawShaderMaterial;
  private mask = byteTexture(RIPPLE.tiles, 0, THREE.NearestFilter);
  private current = byteTexture(CURRENT_N, 128, THREE.LinearFilter);
  private srcs = new Float32Array(RIPPLE.sources * 4);
  /** The window's corner (tiles, carpet), and the one the field's cells were last stepped at (cells): undefined before the first step. */
  private corner?: [number, number];
  private stepped?: [number, number];
  private chunks = new Map<string, KnownChunk>();
  private maskSig = '';
  /** How many tiles of the window are water, how many cells of the currents move. */
  private wet = 0;
  private moving = 0;
  private currentAt = -Infinity;
  private acc = 0;
  /** Seconds since something last stirred it or a current ran: past `RIPPLE.idle` it rests (at rest it is flat). */
  private still = Infinity;
  /** Steps made (for the console and the measures). */
  steps = 0;
  /** The step's program is compiled (off the frame where the browser can, `compileAsync`): until then the field waits. */
  private ready = false;

  constructor(private gl: THREE.WebGLRenderer) {
    const opts: THREE.RenderTargetOptions = {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
    };
    this.targets = [new THREE.WebGLRenderTarget(RIPPLE_N, RIPPLE_N, opts), new THREE.WebGLRenderTarget(RIPPLE_N, RIPPLE_N, opts)];
    this.material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: {
        uState: { value: this.targets[0].texture },
        uMask: { value: this.mask },
        uCur: { value: this.current },
        uMod: { value: new THREE.Vector2() },
        uShift: { value: new THREE.Vector2() },
        uSrc: { value: Array.from({ length: RIPPLE.sources }, () => new THREE.Vector4()) },
        uSrcN: { value: 0 },
      },
      vertexShader: 'in vec3 position;\nvoid main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: STEP_GLSL,
      depthTest: false,
      depthWrite: false,
    });
    // One triangle over the whole target.
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const quad = new THREE.Mesh(g, this.material);
    quad.frustumCulled = false;
    this.scene.add(quad);
    RIPPLE_U.current.value = this.current;
    // Compiled on the first step it would wait a frame for it (114 ms measured while a world loads): ahead, in parallel where it can.
    gl.compileAsync(this.scene, this.camera).then(
      () => (this.ready = true),
      () => (this.ready = true),
    );
  }

  /**
   * A frame: the window around `at` (carpet), its mask from the places drawn (`views`: their keys and signatures), the currents, the steps
   * the time asks for, and where the materials read it (`ix`, `iy`: the whole part of the scroll). `shown` false (an interior, a voyage
   * alone among the stars): nothing runs, the water reads nothing.
   */
  update(k: Kernel, dt: number, t: number, at: { x: number; y: number }, ix: number, iy: number, views: ReadonlyMap<string, { sig: string }>, shown: boolean): void {
    if (!this.enabled || !this.ready || !shown || !Number.isFinite(at.x) || !Number.isFinite(at.y)) {
      RIPPLE_U.on.value = 0;
      this.acc = 0;
      return;
    }
    const corner = windowCorner(at.x, at.y, this.corner);
    const moved = !this.corner || corner[0] !== this.corner[0] || corner[1] !== this.corner[1];
    this.corner = corner;
    this.syncMask(k, views, moved);
    if (!this.wet) {
      RIPPLE_U.on.value = 0;
      this.acc = 0;
      return;
    }
    this.syncCurrents(k, t, moved);
    const stirred = this.sources.pack(corner, this.srcs);
    this.still = stirred || this.moving ? 0 : this.still + dt;
    const C = RIPPLE.cells;
    const cells: [number, number] = [corner[0] * C, corner[1] * C];
    const resting = this.still > RIPPLE.idle;
    this.acc = Math.min(this.acc + (Number.isFinite(dt) && dt > 0 ? dt : 0), RIPPLE.dt * RIPPLE.maxSteps);
    let n = resting ? 0 : Math.floor(this.acc / RIPPLE.dt);
    this.acc -= n * RIPPLE.dt;
    // A window that moved steps once at least: the cells that came into it start at rest.
    const fresh = !this.stepped || this.stepped[0] !== cells[0] || this.stepped[1] !== cells[1];
    if (fresh) n = Math.max(n, 1);
    const u = this.material.uniforms;
    u.uMod.value.set(wrapIndex(cells[0], RIPPLE_N), wrapIndex(cells[1], RIPPLE_N));
    u.uSrcN.value = stirred;
    (u.uSrc.value as THREE.Vector4[]).forEach((v, i) => v.fromArray(this.srcs, i * 4));
    for (let i = 0; i < n; i++) {
      const shift = i === 0 && this.stepped ? [cells[0] - this.stepped[0], cells[1] - this.stepped[1]] : i === 0 ? [RIPPLE_N * 4, RIPPLE_N * 4] : [0, 0];
      u.uShift.value.set(shift[0]!, shift[1]!);
      this.step();
    }
    if (n) this.stepped = cells;
    RIPPLE_U.state.value = this.targets[this.now].texture;
    RIPPLE_U.mod.value.set(wrapIndex(cells[0], RIPPLE_N), wrapIndex(cells[1], RIPPLE_N));
    RIPPLE_U.wo.value.set(cells[0] - ix * C, cells[1] - iy * C);
    RIPPLE_U.on.value = this.drawn ? 1 : 0;
  }

  /** One step: from the target that holds the field into the other. */
  private step(): void {
    const from = this.targets[this.now], to = this.targets[1 - this.now];
    this.material.uniforms.uState.value = from.texture;
    const before = this.gl.getRenderTarget();
    this.gl.setRenderTarget(to);
    this.gl.render(this.scene, this.camera);
    this.gl.setRenderTarget(before);
    this.now = 1 - this.now;
    this.steps++;
  }

  /**
   * The mask of the water in the window: each place's made again when its view's signature changes (what it draws changed: a tile became
   * water, the water moved), the window's when a place or the window changed.
   */
  private syncMask(k: Kernel, views: ReadonlyMap<string, { sig: string }>, moved: boolean): void {
    const S = k.config.chunkSize;
    const liquid = (code: string) => k.palette[code]?.layer === 'liquid';
    let changed = moved, made = 0;
    for (const [key, view] of views) {
      const known = this.chunks.get(key);
      if (known?.sig === view.sig) continue;
      const ch = k.chunks.get(key);
      // A few places a frame: the others in the next ones (dry, or as they were, until then).
      if (!ch || made++ >= RIPPLE.chunksPerFrame) continue;
      const x0 = ch.cx * S, y0 = ch.cy * S;
      this.chunks.set(key, { sig: view.sig, x0, y0, S, bytes: chunkMask(S, ch.tiles, liquid, (c, r) => k.groundAt(x0 + c + 0.5, y0 + r + 0.5) / LEVEL) });
      changed = true;
    }
    for (const key of [...this.chunks.keys()])
      if (!views.has(key)) {
        this.chunks.delete(key);
        changed = true;
      }
    if (!changed) return;
    const sig = `${this.corner}|${[...this.chunks.values()].map((p) => `${p.x0},${p.y0}:${p.sig}`).join(';')}`;
    if (sig === this.maskSig) return;
    this.maskSig = sig;
    this.wet = composeMask(this.mask.image.data as Uint8Array, this.corner!, this.chunks.values());
    this.mask.needsUpdate = true;
  }

  /** The places the currents of the rivers were read for (T705): the window and its places, as the mask has them. */
  private riverSig = '';

  /**
   * The currents of the world's water in the window, `RIPPLE.currentHz` times a second, and when the window moves; still in a mirror. Where
   * the world's water is no automaton, the rivers of the hydrography (T705): a datum of their course, read when the window or its places change.
   */
  private syncCurrents(k: Kernel, t: number, moved: boolean): void {
    const id = k.flowing() ? k.waterId() : undefined;
    if (!id && k.hydroWorld() && !k.mirror) {
      if (!moved && this.riverSig === this.maskSig) return;
      this.riverSig = this.maskSig;
      const was = this.moving;
      this.moving = riverCurrentsInto(this.current.image.data as Uint8Array, this.corner!, (x, y) => k.currentAt(x, y));
      if (this.moving || was) this.current.needsUpdate = true;
      return;
    }
    this.riverSig = '';
    if (!id) {
      if (this.moving) {
        (this.current.image.data as Uint8Array).fill(128);
        this.current.needsUpdate = true;
        this.moving = 0;
      }
      return;
    }
    if (!moved && t - this.currentAt < 1 / RIPPLE.currentHz) return;
    this.currentAt = t;
    const fields = k.automata.gridsOf(id).filter((f): f is FlowField => f instanceof FlowField);
    const was = this.moving;
    this.moving = currentsInto(this.current.image.data as Uint8Array, this.corner!, fields);
    if (this.moving || was) this.current.needsUpdate = true;
  }

  /**
   * The field around a point of the carpet (for the console and the browser's checks): its cells `r` tiles around, read back from the GPU
   * (half floats): the highest ripple, the foam, how many cells move. Slow: not for a frame.
   */
  peek(x: number, y: number, r = 4): { cells: number; ripple: number; foam: number; stirred: number } | undefined {
    if (!this.corner || !this.stepped) return undefined;
    const C = RIPPLE.cells, side = Math.max(1, Math.round(2 * r * C));
    const cx = Math.floor((x - this.corner[0]) * C - side / 2), cy = Math.floor((y - this.corner[1]) * C - side / 2);
    if (cx < 0 || cy < 0 || cx + side > RIPPLE_N || cy + side > RIPPLE_N) return undefined;
    const tx = wrapIndex(this.stepped[0] + cx, RIPPLE_N), ty = wrapIndex(this.stepped[1] + cy, RIPPLE_N);
    const out = new Uint16Array(side * side * 4);
    // Within the texture: a square that crosses its wrap is read from where it starts, short.
    const w = Math.min(side, RIPPLE_N - tx), h = Math.min(side, RIPPLE_N - ty);
    this.gl.readRenderTargetPixels(this.targets[this.now], tx, ty, w, h, out);
    let ripple = 0, foam = 0, cells = 0;
    for (let i = 0; i < w * h; i++) {
      const hv = Math.abs(THREE.DataUtils.fromHalfFloat(out[i * 4]!));
      const fv = THREE.DataUtils.fromHalfFloat(out[i * 4 + 2]!);
      ripple = Math.max(ripple, hv);
      foam = Math.max(foam, fv);
      if (hv > 0.02) cells++;
    }
    return { cells, ripple, foam, stirred: this.material.uniforms.uSrcN.value as number };
  }

  /** What the field holds now (for the console): the window's corner, water tiles, moving currents, steps made, whether it rests. */
  get state(): { corner?: [number, number]; wet: number; moving: number; steps: number; resting: boolean } {
    return { corner: this.corner, wet: this.wet, moving: this.moving, steps: this.steps, resting: this.still > RIPPLE.idle };
  }

  dispose(): void {
    for (const t of this.targets) t.dispose();
    this.mask.dispose();
    this.current.dispose();
    this.material.dispose();
    RIPPLE_U.on.value = 0;
  }
}
