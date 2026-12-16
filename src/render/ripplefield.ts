// The water's ripples on screen (T485, A3 of T459 § 5.4, ADR-0329): a field of waves at eight cells a tile side over a window around what
// the camera follows, stepped on the GPU in two textures that take turns (`ripples.ts`). The currents of the world's water (its automaton
// at two cells a tile side, T483) carry it, the hulls and who swims stir it, the shores send it back, and the water's material reads it:
// the ripples' crests lighter, foam where a current runs along what stops it or a wave breaks, flecks that run with the current. Rendering
// only and not deterministic (each client its own): nothing in the kernel, nothing on the wire. Here, apart from three.js: the numbers, the
// window and where it lies in the textures, the mask of the water, the currents as bytes, what stirs the field, the step's shader and the
// same step on the CPU (what the tests run).

import type { FlowField } from '../kernel/automata';
import { CURRENT } from '../kernel/currents';
import { SUN_FROM } from '../mj/toonlight';

/**
 * The field's numbers. `cells` a tile side (§ 5.4: four or more); the window `tiles` a side around the point the camera follows, moved
 * only when that point goes `slack` tiles from its middle; one step every `dt`, at most `maxSteps` a frame; the waves go `speed` tiles a
 * second; a second keeps `keep` of the waves' motion and `settle` of their height; the last `sponge` tiles of the window swallow what
 * reaches them; foam lasts `foamLife` seconds (to a third), is made by a current over `foamFrom` tiles a second beside a shore (`foamShore`
 * a second for each tile a second more) and where a wave moves faster than `breakAt` (`foamBreak`); the currents are bytes up to
 * `currentMax` tiles a second, read again `currentHz` times a second; at most `sources` things stir it a frame; with nothing stirring it
 * and no current it stops after `idle` seconds; the masks of at most `chunksPerFrame` places are made in a frame (a world that loads has
 * dozens at once: 27 ms in a frame, measured, before this cap).
 */
export const RIPPLE = {
  cells: 8,
  tiles: 64,
  slack: 12,
  dt: 1 / 60,
  maxSteps: 4,
  speed: 1.2,
  keep: 0.55,
  settle: 0.8,
  sponge: 5,
  spongeKeep: 0.9,
  foamLife: 1.4,
  foamFrom: 0.25,
  foamShore: 1.6,
  breakAt: 2.2,
  foamBreak: 0.5,
  currentMax: 3,
  currentHz: 6,
  sources: 24,
  idle: 6,
  chunksPerFrame: 4,
} as const;

/** The field's side in cells, and the currents' (two cells a tile side, as the world's water). */
export const RIPPLE_N = RIPPLE.cells * RIPPLE.tiles;
export const CURRENT_CELLS = 2;
export const CURRENT_N = CURRENT_CELLS * RIPPLE.tiles;

/** What a step keeps of the waves' motion and of their height (from `keep` and `settle`, a second). */
export const STEP_KEEP = Math.pow(RIPPLE.keep, RIPPLE.dt);
export const STEP_SETTLE = Math.pow(RIPPLE.settle, RIPPLE.dt);
export const STEP_FOAM = Math.exp(-RIPPLE.dt / (RIPPLE.foamLife / Math.log(3)));
/** The wave's speed squared in cells a step: what the neighbours' pull is worth. */
export const STEP_PULL = Math.pow(RIPPLE.speed * RIPPLE.cells, 2) * RIPPLE.dt;

// --- The window ------------------------------------------------------------------------------------------------------------------------

/**
 * The window's corner (tiles, carpet x and y) for the point the camera follows: the one before while the point stays within `slack` tiles
 * of its middle, else one around the point.
 */
export function windowCorner(x: number, y: number, prev?: readonly [number, number]): [number, number] {
  const half = RIPPLE.tiles / 2;
  if (prev && Math.abs(x - (prev[0] + half)) <= RIPPLE.slack && Math.abs(y - (prev[1] + half)) <= RIPPLE.slack) return [prev[0], prev[1]];
  return [Math.floor(x) - half, Math.floor(y) - half];
}

/**
 * Where a cell (or tile) of the world lies in a texture of `n` a side that the window wraps around (a torus): its index modulo `n`, in
 * double precision, so a window a million tiles from the origin (a planet, T449) gives the shaders small numbers.
 */
export const wrapIndex = (i: number, n: number): number => ((i % n) + n) % n;

// --- The mask of the water -------------------------------------------------------------------------------------------------------------

/**
 * The mask of a place (T485): two bytes a tile, 255 and its water's level (in quarters of a tile, modulo 256) where it is water, 0 and 0
 * elsewhere. Two cells of water whose tiles' levels differ (a cascade between two places of the true relief) do not pass waves.
 */
export function chunkMask(S: number, tiles: ArrayLike<string>, liquid: (code: string) => boolean, level: (col: number, row: number) => number): Uint8Array {
  const out = new Uint8Array(S * S * 2);
  for (let i = 0; i < S * S; i++) {
    const code = tiles[i];
    if (code === undefined || !liquid(code)) continue;
    out[i * 2] = 255;
    out[i * 2 + 1] = wrapIndex(Math.round(level(i % S, Math.floor(i / S))), 256);
  }
  return out;
}

/** A place's mask where it lies: its corner (tiles, carpet) and its side. */
export interface ChunkMask {
  x0: number;
  y0: number;
  S: number;
  bytes: Uint8Array;
}

/**
 * The window's mask in its texture (RGBA, `RIPPLE.tiles` a side, wrapped around the window's corner `at`): water and its level in red
 * and green, from the places that lie in the window; what no place covers is dry. How many tiles are water.
 */
export function composeMask(out: Uint8Array, at: readonly [number, number], chunks: Iterable<ChunkMask>): number {
  const T = RIPPLE.tiles;
  out.fill(0);
  let wet = 0;
  for (const p of chunks) {
    const c0 = Math.max(p.x0, at[0]), c1 = Math.min(p.x0 + p.S, at[0] + T);
    const r0 = Math.max(p.y0, at[1]), r1 = Math.min(p.y0 + p.S, at[1] + T);
    for (let r = r0; r < r1; r++)
      for (let c = c0; c < c1; c++) {
        const i = ((r - p.y0) * p.S + (c - p.x0)) * 2;
        if (!p.bytes[i]) continue;
        const o = (wrapIndex(r, T) * T + wrapIndex(c, T)) * 4;
        out[o] = 255;
        out[o + 1] = p.bytes[i + 1]!;
        out[o + 3] = 255;
        wet++;
      }
  }
  return wet;
}

// --- The currents ----------------------------------------------------------------------------------------------------------------------

/** A current (tiles a second) as the byte of the currents' texture, 128 still; and back. */
export const currentByte = (v: number): number => Math.max(1, Math.min(255, Math.round((Number.isFinite(v) ? v : 0) / RIPPLE.currentMax * 127) + 128));
export const byteCurrent = (b: number): number => ((b - 128) / 127) * RIPPLE.currentMax;

/**
 * The currents of the world's water over the window, in their texture (RGBA, two cells a tile side, wrapped around the window's corner
 * `at` in tiles): east in red, south in green, 128 still; nothing where the water is shallower than `CURRENT.depth` (as the kernel's
 * current, `currentAt`). Read from the fields of the automaton as they are (`FlowField.velocity`); a block asleep with its neighbours has its
 * pipes at zero, so it is skipped. How many cells move.
 */
export function currentsInto(out: Uint8Array, at: readonly [number, number], fields: readonly FlowField[]): number {
  const n = CURRENT_N, per = CURRENT_CELLS;
  out.fill(128);
  for (let i = 3; i < out.length; i += 4) out[i] = 255;
  let moving = 0;
  const x0 = at[0] * per, y0 = at[1] * per;
  for (const f of fields) {
    // The field's cells a tile side (two at D3, one at a cell a tile): our cell j is the field's floor(j × its / ours).
    const fper = Math.max(1, Math.round(1 / f.cell));
    const quiet = quietBlocks(f);
    for (let j = 0; j < n; j++) {
      const fy = Math.floor(((y0 + j) * fper) / per) - f.oy;
      if (fy < 0 || fy >= f.H) continue;
      for (let i = 0; i < n; i++) {
        const fx = Math.floor(((x0 + i) * fper) / per) - f.ox;
        if (fx < 0 || fx >= f.W || quiet[f.blockOf(fx, fy)]) continue;
        const c = fy * f.W + fx;
        if (f.wall[c] || !(f.depth[c]! >= CURRENT.depth)) continue;
        const [vx, vy] = f.velocity(fx, fy);
        if (!(Math.abs(vx) + Math.abs(vy) > 1e-3)) continue;
        const o = (wrapIndex(y0 + j, n) * n + wrapIndex(x0 + i, n)) * 4;
        out[o] = currentByte(vx);
        out[o + 1] = currentByte(vy);
        moving++;
      }
    }
  }
  return moving;
}

/**
 * The currents of the rivers of the hydrography over the window (T705, ADR-0382), where the world's water is no automaton: of every tile
 * what `current(x, y)` says at its middle (the kernel's `currentAt`: a datum of the course), on all its cells, in the same texture. How
 * many cells move.
 */
export function riverCurrentsInto(out: Uint8Array, at: readonly [number, number], current: (x: number, y: number) => { vx: number; vy: number } | undefined): number {
  const n = CURRENT_N, per = CURRENT_CELLS;
  out.fill(128);
  for (let i = 3; i < out.length; i += 4) out[i] = 255;
  let moving = 0;
  for (let ty = 0; ty < RIPPLE.tiles; ty++)
    for (let tx = 0; tx < RIPPLE.tiles; tx++) {
      const col = at[0] + tx, row = at[1] + ty;
      const c = current(col + 0.5, row + 0.5);
      if (!c || !(Math.abs(c.vx) + Math.abs(c.vy) > 1e-3)) continue;
      const bx = currentByte(c.vx), by = currentByte(c.vy);
      for (let j = 0; j < per; j++)
        for (let i = 0; i < per; i++) {
          const o = (wrapIndex(row * per + j, n) * n + wrapIndex(col * per + i, n)) * 4;
          out[o] = bx;
          out[o + 1] = by;
          moving++;
        }
    }
  return moving;
}

/** The blocks of a field asleep with their eight neighbours: no pipe in or out of their cells moves. */
function quietBlocks(f: FlowField): Uint8Array {
  const { bw, bh, awake } = f;
  const out = new Uint8Array(bw * bh);
  for (let by = 0; by < bh; by++)
    for (let bx = 0; bx < bw; bx++) {
      let still = 1;
      for (let y = Math.max(0, by - 1); y <= Math.min(bh - 1, by + 1) && still; y++)
        for (let x = Math.max(0, bx - 1); x <= Math.min(bw - 1, bx + 1); x++)
          if (awake[y * bw + x]) {
            still = 0;
            break;
          }
      out[by * bw + bx] = still;
    }
  return out;
}


// --- What stirs the field --------------------------------------------------------------------------------------------------------------

/**
 * How hard a hull at full way pushes the water at its bow and lets it go at its stern, how much one at rest rocks it, how hard who swims
 * strokes and treads (amplitude a second²), and at what way and stroke (tiles a second) they are full. Every stir goes up as much as down,
 * in space or in time: a pond is closed, and what only pushed down would lower it all.
 */
export const STIR = { hull: 18, bob: 8, swim: 26, tread: 16, fullWay: 3, fullStroke: 2 } as const;

/** Something that stirs the field this frame: where (carpet x and y, tiles), how far (tiles), how hard (+ lifts, − pushes down). */
export interface Stir {
  x: number;
  y: number;
  r: number;
  push: number;
}

/**
 * What stirs the field in a frame (T485): the hulls on the water (`Sea.hull`) and who swims at the surface, each its own way; the renderer
 * clears it before the entities and the wanderer are drawn and gives it to the field after.
 */
export class RippleSources {
  readonly list: Stir[] = [];
  /** Who swam the frame before: where, to know how fast. */
  private swimmers = new Map<number, { x: number; y: number; speed: number; seen: boolean }>();

  /** A new frame: nothing stirs yet; who did not swim in the last one is forgotten. */
  begin(): void {
    this.list.length = 0;
    for (const [id, s] of this.swimmers) {
      if (!s.seen) this.swimmers.delete(id);
      else s.seen = false;
    }
  }

  /**
   * A hull afloat: at way it pushes the water down where its bow comes and lets it up where its stern leaves, as much (the waves of a
   * moving hull: its V, its wake); at rest it only rocks it a little. `half` its half width, `stern` how far its ends are from its middle
   * (tiles).
   */
  hull(x: number, y: number, yaw: number, speed: number, half: number, stern: number, t: number, phase: number): void {
    const way = Math.min(1, Math.abs(speed) / STIR.fullWay);
    const r = Math.max(0.3, half) + 0.2;
    if (way < 0.05) {
      this.list.push({ x, y, r, push: STIR.bob * Math.sin(t * 4 + phase) });
      return;
    }
    // Forward is (sin, cos) in carpet x and y; going astern the bow is behind.
    const ahead = (speed >= 0 ? 1 : -1) * Math.max(0.3, stern * 0.8);
    const fx = Math.sin(yaw) * ahead, fy = Math.cos(yaw) * ahead;
    this.list.push({ x: x + fx, y: y + fy, r, push: -STIR.hull * way }, { x: x - fx, y: y - fy, r, push: STIR.hull * way });
  }

  /** Who swims at the surface (`id` to know how fast they go): strokes when they swim, rings when they tread the water. */
  swimmer(id: number, x: number, y: number, t: number, dt: number): void {
    let s = this.swimmers.get(id);
    if (!s) this.swimmers.set(id, (s = { x, y, speed: 0, seen: true }));
    const moved = Math.hypot(x - s.x, y - s.y);
    // A jump (a load, the carpet's scroll) is not a stroke.
    if (dt > 0 && moved < 2) s.speed += (moved / dt - s.speed) * Math.min(1, dt * 6);
    s.x = x;
    s.y = y;
    s.seen = true;
    const phase = (id * 0.731) % (2 * Math.PI);
    const stroke = Math.min(1, s.speed / STIR.fullStroke);
    // Both go up and down as much (a push that only lifts would leave a swell behind them, not rings).
    const push = stroke > 0.1 ? STIR.swim * Math.max(0.4, stroke) * Math.sin(t * 6 + phase) : STIR.tread * Math.sin(t * 3.5 + phase);
    this.list.push({ x, y, r: 0.3, push });
  }

  /**
   * The stirs as the step's uniforms (`RIPPLE.sources` × [x, y, r, push], cells from the window's corner `at` in tiles): those nearest to
   * the window's middle first, those out of it left out. How many.
   */
  pack(at: readonly [number, number], out: Float32Array): number {
    const C = RIPPLE.cells, T = RIPPLE.tiles, mid = T / 2;
    const near = this.list
      .filter((s) => Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.push) && s.x + s.r > at[0] && s.y + s.r > at[1] && s.x - s.r < at[0] + T && s.y - s.r < at[1] + T)
      .sort((a, b) => Math.hypot(a.x - at[0] - mid, a.y - at[1] - mid) - Math.hypot(b.x - at[0] - mid, b.y - at[1] - mid))
      .slice(0, RIPPLE.sources);
    out.fill(0);
    near.forEach((s, i) => out.set([(s.x - at[0]) * C, (s.y - at[1]) * C, s.r * C, s.push], i * 4));
    return near.length;
  }
}

// --- The step ---------------------------------------------------------------------------------------------------------------------------

const g = (n: number) => (Number.isInteger(n) ? `${n}.0` : String(n));

/**
 * The step on the GPU (GLSL 3, a triangle over the whole target): for each texel its cell of the window (`uMod` the window's corner in the
 * texture, `uShift` how far it moved since the step before: a cell that came into it starts at rest), the cell's water (the mask), its
 * current (bytes), the height and the motion carried from upstream, the pull of the neighbours of the same water (a shore or another level
 * sends the waves back), what stirs it, what the sponge and the time take away, the foam made and carried. `ripplefieldStep` is the same
 * on the CPU.
 */
export const STEP_GLSL = `precision highp float;
precision highp sampler2D;
uniform sampler2D uState;
uniform sampler2D uMask;
uniform sampler2D uCur;
uniform vec2 uMod;
uniform vec2 uShift;
uniform vec4 uSrc[${RIPPLE.sources}];
uniform int uSrcN;
out vec4 outState;
const float N = ${g(RIPPLE_N)};
const float C = ${g(RIPPLE.cells)};
const float T = ${g(RIPPLE.tiles)};
const float CN = ${g(CURRENT_N)};
const float DT = ${RIPPLE.dt.toFixed(8)};
bool inWindow(vec2 r) { return r.x >= 0.0 && r.y >= 0.0 && r.x < N && r.y < N; }
vec4 maskAt(vec2 r) { return texelFetch(uMask, ivec2(mod(floor(r / C) + uMod / C, T)), 0); }
float hAt(vec2 r) { return texelFetch(uState, ivec2(mod(r + uMod, N)), 0).r; }
void main() {
  vec2 r = mod(floor(gl_FragCoord.xy) - uMod, N);
  vec4 m = maskAt(r);
  if (m.r < 0.5 || !inWindow(r + uShift)) { outState = vec4(0.0); return; }
  vec4 here = texelFetch(uState, ivec2(mod(r + uMod, N)), 0);
  float h0 = here.r;
  float lap = 0.0;
  float shore = 0.0;
  for (int k = 0; k < 4; k++) {
    vec2 d = k == 0 ? vec2(1.0, 0.0) : k == 1 ? vec2(-1.0, 0.0) : k == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
    vec2 rn = r + d;
    float hn = h0;
    if (inWindow(rn) && inWindow(rn + uShift)) {
      vec4 mn = maskAt(rn);
      if (mn.r > 0.5 && abs(mn.g - m.g) < 0.5 / 255.0) hn = hAt(rn);
      else shore = 1.0;
    }
    lap += hn - h0;
  }
  vec2 cur = (texelFetch(uCur, ivec2(mod(floor(r / ${g(RIPPLE.cells / CURRENT_CELLS)}) + uMod / ${g(RIPPLE.cells / CURRENT_CELLS)}, CN)), 0).rg * 255.0 - 128.0) / 127.0 * ${g(RIPPLE.currentMax)};
  vec4 s = here;
  if (dot(cur, cur) > 1e-6) s = texture(uState, (r + 0.5 - cur * (C * DT) + uMod) / N);
  float v = s.g + ${STEP_PULL.toFixed(8)} * lap;
  float push = 0.0;
  for (int i = 0; i < ${RIPPLE.sources}; i++) {
    if (i >= uSrcN) break;
    vec4 q = uSrc[i];
    float dq = length(r + 0.5 - q.xy);
    if (dq < q.z) {
      float a = 1.0 - dq / q.z;
      push += q.w * a * a * (3.0 - 2.0 * a);
    }
  }
  v = (v + push * DT) * ${STEP_KEEP.toFixed(8)};
  float h = (s.r + v * DT) * ${STEP_SETTLE.toFixed(8)};
  float edge = min(min(r.x, r.y), min(N - 1.0 - r.x, N - 1.0 - r.y)) / C;
  float sponge = mix(${RIPPLE.spongeKeep.toFixed(4)}, 1.0, clamp(edge / ${g(RIPPLE.sponge)}, 0.0, 1.0));
  v *= sponge;
  h *= sponge;
  float speed = length(cur);
  float foam = s.b * ${STEP_FOAM.toFixed(8)}
    + (${RIPPLE.foamShore.toFixed(4)} * shore * max(0.0, speed - ${RIPPLE.foamFrom.toFixed(4)}) + ${RIPPLE.foamBreak.toFixed(4)} * max(0.0, abs(v) - ${RIPPLE.breakAt.toFixed(4)})) * DT;
  if (!(abs(h) < 1e4) || !(abs(v) < 1e4)) { h = 0.0; v = 0.0; }
  outState = vec4(h, v, clamp(foam, 0.0, 1.0), 1.0);
}`;

/** The field on the CPU (the tests'): the window's texture, a cell's height, motion and foam, `RIPPLE_N` a side. */
export interface RippleState {
  h: Float32Array;
  v: Float32Array;
  f: Float32Array;
}

export const rippleState = (): RippleState => ({ h: new Float32Array(RIPPLE_N * RIPPLE_N), v: new Float32Array(RIPPLE_N * RIPPLE_N), f: new Float32Array(RIPPLE_N * RIPPLE_N) });

/** What a step reads besides the field: the window's corner in the texture, how far it moved, the mask, the currents, the stirs. */
export interface StepInputs {
  mod: readonly [number, number];
  shift: readonly [number, number];
  mask: Uint8Array;
  currents: Uint8Array;
  sources: Float32Array;
  count: number;
}

/**
 * One step on the CPU, as `STEP_GLSL` does it on the GPU (in double precision, not half: the tests read the same shapes, not the same
 * bits): a new field from the old one.
 */
export function ripplefieldStep(prev: RippleState, inp: StepInputs): RippleState {
  const N = RIPPLE_N, C = RIPPLE.cells, T = RIPPLE.tiles, CN = CURRENT_N, per = RIPPLE.cells / CURRENT_CELLS;
  const next = rippleState();
  const inWindow = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N;
  const maskAt = (x: number, y: number) => (wrapIndex(Math.floor(y / C) + inp.mod[1] / C, T) * T + wrapIndex(Math.floor(x / C) + inp.mod[0] / C, T)) * 4;
  const at = (x: number, y: number) => wrapIndex(y + inp.mod[1], N) * N + wrapIndex(x + inp.mod[0], N);
  // Bilinear on the wrapped texture, as `texture` with a linear filter: (u, v) in texels from the texture's corner.
  const sample = (a: Float32Array, u: number, v: number) => {
    const x = u - 0.5, y = v - 0.5;
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const p = (i: number, j: number) => a[wrapIndex(j, N) * N + wrapIndex(i, N)]!;
    return (p(x0, y0) * (1 - fx) + p(x0 + 1, y0) * fx) * (1 - fy) + (p(x0, y0 + 1) * (1 - fx) + p(x0 + 1, y0 + 1) * fx) * fy;
  };
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const o = at(x, y);
      const m = maskAt(x, y);
      if (inp.mask[m]! < 128 || !inWindow(x + inp.shift[0], y + inp.shift[1])) continue;
      const h0 = prev.h[o]!;
      let lap = 0, shore = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = x + dx, ny = y + dy;
        let hn = h0;
        if (inWindow(nx, ny) && inWindow(nx + inp.shift[0], ny + inp.shift[1])) {
          const mn = maskAt(nx, ny);
          if (inp.mask[mn]! >= 128 && inp.mask[mn + 1] === inp.mask[m + 1]) hn = prev.h[at(nx, ny)]!;
          else shore = 1;
        }
        lap += hn - h0;
      }
      const co = (wrapIndex(Math.floor(y / per) + inp.mod[1] / per, CN) * CN + wrapIndex(Math.floor(x / per) + inp.mod[0] / per, CN)) * 4;
      const cx = byteCurrent(inp.currents[co]!), cy = byteCurrent(inp.currents[co + 1]!);
      let sh = h0, sv = prev.v[o]!, sf = prev.f[o]!;
      if (cx * cx + cy * cy > 1e-6) {
        const u = x + 0.5 - cx * C * RIPPLE.dt + inp.mod[0], w = y + 0.5 - cy * C * RIPPLE.dt + inp.mod[1];
        sh = sample(prev.h, u, w);
        sv = sample(prev.v, u, w);
        sf = sample(prev.f, u, w);
      }
      let v = sv + STEP_PULL * lap;
      let push = 0;
      for (let i = 0; i < Math.min(inp.count, RIPPLE.sources); i++) {
        const q = inp.sources.subarray(i * 4, i * 4 + 4);
        const d = Math.hypot(x + 0.5 - q[0]!, y + 0.5 - q[1]!);
        if (d < q[2]!) {
          const a = 1 - d / q[2]!;
          push += q[3]! * a * a * (3 - 2 * a);
        }
      }
      v = (v + push * RIPPLE.dt) * STEP_KEEP;
      let h = (sh + v * RIPPLE.dt) * STEP_SETTLE;
      const edge = Math.min(x, y, N - 1 - x, N - 1 - y) / C;
      const sponge = RIPPLE.spongeKeep + (1 - RIPPLE.spongeKeep) * Math.min(1, Math.max(0, edge / RIPPLE.sponge));
      v *= sponge;
      h *= sponge;
      const speed = Math.hypot(cx, cy);
      const foam = sf * STEP_FOAM + (RIPPLE.foamShore * shore * Math.max(0, speed - RIPPLE.foamFrom) + RIPPLE.foamBreak * Math.max(0, Math.abs(v) - RIPPLE.breakAt)) * RIPPLE.dt;
      if (!(Math.abs(h) < 1e4) || !(Math.abs(v) < 1e4)) (h = 0), (v = 0);
      next.h[o] = h;
      next.v[o] = v;
      next.f[o] = Math.min(1, Math.max(0, foam));
    }
  return next;
}

// --- What the water's material reads ---------------------------------------------------------------------------------------------------

/**
 * What the water's fragments add (after the swell's crests): where the fragment is in the window (`vClipXZ` the world's x and z, `uRipOff`
 * the scroll's fraction: the carpet from the whole part of the scroll, `uRipWo` the window's corner from there, in cells), faded at the
 * window's edges; the ripples' crests lighter and their troughs darker, in bands as the cartoon wants; flecks that run with the current
 * (a pattern carried by it in two phases that take turns, periodic on the window's texture so its wrap leaves no seam); the foam white.
 */
export const RIPPLE_PARS = `uniform sampler2D uRipState;
uniform sampler2D uRipCur;
uniform vec2 uRipWo;
uniform vec2 uRipMod;
uniform vec2 uRipOff;
uniform float uRipOn;
uniform float uTime;
float ripHash(vec2 p) {
  p = mod(p, ${g(RIPPLE.tiles * 2)});
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float ripNoise(vec2 q) {
  vec2 p = q * 2.0;
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(ripHash(i), ripHash(i + vec2(1.0, 0.0)), u.x), mix(ripHash(i + vec2(0.0, 1.0)), ripHash(i + vec2(1.0, 1.0)), u.x), u.y);
}`;

/** Where the sun is, on the carpet (x and y): the slopes of the ripples that face it are lighter, as the cartoon lights the world. */
export const SUN_XY: readonly [number, number] = (() => {
  const l = Math.hypot(SUN_FROM[0], SUN_FROM[2]);
  return [SUN_FROM[0] / l, SUN_FROM[2] / l];
})();

/**
 * How steep a ripple's slope towards the sun (amplitude a tile) starts to be lit, and is lit fully; how bent a crest (amplitude over a cell
 * square) starts to be a line, and is one: bands, as the cartoon wants.
 */
export const RIPPLE_SLOPE = { from: 0.12, full: 0.3, bend: [0.025, 0.05] as const } as const;

/** The colour of the foam the field makes (the shores' foam's, `FOAM`). */
const FOAM_RGB = 'vec3(0.933, 0.969, 0.980)';

export const RIPPLE_FRAGMENT = `
  if (uRipOn > 0.5) {
    vec2 ripP = (vClipXZ + uRipOff) * ${g(RIPPLE.cells)} - uRipWo;
    vec2 ripE = min(ripP, vec2(${g(RIPPLE_N)}) - ripP) / ${g(RIPPLE.cells)};
    float ripFade = smoothstep(0.0, ${g(RIPPLE.sponge)}, min(ripE.x, ripE.y));
    if (ripFade > 0.0) {
      vec2 ripUv = (ripP + uRipMod) / ${g(RIPPLE_N)};
      vec4 ripS = texture(uRipState, ripUv);
      // The slope (amplitude a tile) from the four neighbours, lit by where the sun is: the ripples' sides facing it lighter, the others
      // darker; the height itself does not show (a pond a little lower all over looks the same).
      const float ripD = ${(1 / RIPPLE_N).toFixed(8)};
      float ripE1 = texture(uRipState, ripUv + vec2(ripD, 0.0)).r, ripW1 = texture(uRipState, ripUv - vec2(ripD, 0.0)).r;
      float ripS1 = texture(uRipState, ripUv + vec2(0.0, ripD)).r, ripN1 = texture(uRipState, ripUv - vec2(0.0, ripD)).r;
      vec2 ripG = vec2(ripE1 - ripW1, ripS1 - ripN1) * ${g(RIPPLE.cells / 2)};
      float ripLit = -dot(ripG, vec2(${SUN_XY[0].toFixed(4)}, ${SUN_XY[1].toFixed(4)}));
      float ripCrest = smoothstep(${RIPPLE_SLOPE.from.toFixed(4)}, ${RIPPLE_SLOPE.full.toFixed(4)}, ripLit) * ripFade;
      float ripTrough = smoothstep(${RIPPLE_SLOPE.from.toFixed(4)}, ${RIPPLE_SLOPE.full.toFixed(4)}, -ripLit) * ripFade;
      // The crest itself, all around a ring: where the surface bends down most (its curvature, a cell's), a thin light line.
      float ripBend = 4.0 * ripS.r - ripE1 - ripW1 - ripS1 - ripN1;
      ripCrest = max(ripCrest, smoothstep(${RIPPLE_SLOPE.bend[0].toFixed(4)}, ${RIPPLE_SLOPE.bend[1].toFixed(4)}, ripBend) * ripFade);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3 + 0.07, ripCrest * 0.85);
      diffuseColor.rgb *= 1.0 - 0.16 * ripTrough;
      vec2 ripCur = (texture(uRipCur, ripUv).rg * 255.0 - 128.0) / 127.0 * ${g(RIPPLE.currentMax)};
      float ripRun = smoothstep(0.06, 0.5, length(ripCur)) * ripFade;
      if (ripRun > 0.0) {
        vec2 ripQ = (ripP + uRipMod) / ${g(RIPPLE.cells)};
        float ripPh = fract(uTime * 0.4);
        float ripN0 = ripNoise(ripQ - ripCur * ripPh * 2.5);
        float ripN1 = ripNoise(ripQ - ripCur * fract(ripPh + 0.5) * 2.5);
        float ripN = mix(ripN0, ripN1, abs(2.0 * ripPh - 1.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.22 + 0.09, smoothstep(0.64, 0.7, ripN) * ripRun * 0.75);
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, ${FOAM_RGB}, smoothstep(0.2, 0.55, ripS.b) * ripFade * 0.9);
    }
  }`;
