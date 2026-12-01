// The water on screen on the GPU (T485, A3 of T459 § 5.4, ADR-0329): a field of ripples at four cells a tile side over a window that follows
// the camera and wraps around its textures. Here its numbers and its step on the CPU, the same as the shader's: rings spread at the waves'
// speed and fade, the shores send them back and nothing reaches the land or water of another level, a current carries them and makes foam
// along a shore, the cells that come into a moving window start at rest and the others stay; the mask from a place of the kernel, the
// currents from the world's water as bytes, what the hulls and the swimmers stir, the water's shaders that read it. Rendering only: the
// kernel and the wire know nothing of it.

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  byteCurrent, composeMask, CURRENT_CELLS, CURRENT_N, currentByte, currentsInto, placeMask, RIPPLE, RIPPLE_FRAGMENT, RIPPLE_N, RIPPLE_PARS,
  rippleState, ripplefieldStep, RippleSources, STEP_FOAM, STEP_GLSL, STEP_KEEP, STEP_PULL, STEP_SETTLE, STIR, windowCorner, wrapIndex,
  type PlaceMask, type RippleState, type StepInputs,
} from '../src/render/ripplefield';
import { FlowField } from '../src/kernel/automata';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { LEVEL } from '../src/kernel/relief';
import { Sea, SEA_MAT } from '../src/render/sea';
import { RIPPLE_U } from '../src/render/ripples';
import { WATER_Y } from '../src/render/terrain';

const N = RIPPLE_N, C = RIPPLE.cells, T = RIPPLE.tiles;

/** A window at `corner` (tiles) whose tiles are water where `wet(c, r)` says (window tiles), at `level`. */
function maskOf(corner: readonly [number, number], wet: (c: number, r: number) => boolean, level: (c: number, r: number) => number = () => 0): Uint8Array {
  const bytes = new Uint8Array(T * T * 2);
  for (let r = 0; r < T; r++)
    for (let c = 0; c < T; c++)
      if (wet(c, r)) {
        bytes[(r * T + c) * 2] = 255;
        bytes[(r * T + c) * 2 + 1] = wrapIndex(level(c, r), 256);
      }
  const out = new Uint8Array(T * T * 4);
  composeMask(out, corner, [{ x0: corner[0], y0: corner[1], S: T, bytes }]);
  return out;
}

const still = () => {
  const b = new Uint8Array(CURRENT_N * CURRENT_N * 4).fill(128);
  return b;
};

/** The step's inputs for a window at `corner` that did not move. */
function inputs(corner: readonly [number, number], mask: Uint8Array, currents = still(), stirs: RippleSources = new RippleSources()): StepInputs {
  const sources = new Float32Array(RIPPLE.sources * 4);
  const count = stirs.pack(corner, sources);
  return { mod: [wrapIndex(corner[0] * C, N), wrapIndex(corner[1] * C, N)], shift: [0, 0], mask, currents, sources, count };
}

/** The cell (window cells) of a point of the carpet, and its index in the window's texture. */
const at = (inp: StepInputs, x: number, y: number) => wrapIndex(y + inp.mod[1], N) * N + wrapIndex(x + inp.mod[0], N);

/** The highest ripple over the cells of the window where `where(x, y)` (window cells). */
function highest(s: RippleState, inp: StepInputs, where: (x: number, y: number) => boolean = () => true): number {
  let m = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (where(x, y)) m = Math.max(m, Math.abs(s.h[at(inp, x, y)]!));
  return m;
}

const run = (s: RippleState, inp: StepInputs, n: number) => {
  for (let i = 0; i < n; i++) s = ripplefieldStep(s, inp);
  return s;
};

describe('the window of the ripples (T485)', () => {
  it('follows the camera only past its slack, and wraps around its textures in small numbers far from the origin', () => {
    const c = windowCorner(10.4, -3.2);
    expect(c).toEqual([10 - T / 2, -4 - T / 2]);
    // Within the slack it stays; past it, it moves around the point.
    expect(windowCorner(10 + RIPPLE.slack - 0.5, -4, c)).toEqual(c);
    expect(windowCorner(10 + RIPPLE.slack + 1.5, -4, c)).toEqual([10 + RIPPLE.slack + 1 - T / 2, -4 - T / 2]);
    // The textures: every cell of a window lies once in them, a planet a million tiles out too.
    for (const corner of [[-7, 3], [1_048_576 * 3 + 5, -11]] as const) {
      const seen = new Set<number>();
      for (let i = 0; i < N; i++) seen.add(wrapIndex(corner[0] * C + i, N));
      expect(seen.size).toBe(N);
      expect(wrapIndex(corner[0] * C, N)).toBeGreaterThanOrEqual(0);
      expect(wrapIndex(corner[0] * C, N)).toBeLessThan(N);
      // The corner lies on a whole tile of the mask's texture: the mask's and the field's wraps agree.
      expect(wrapIndex(corner[0] * C, N) % C).toBe(0);
    }
    expect(N).toBeGreaterThanOrEqual(4 * T);
  });
});

describe('the mask of the water (T485)', () => {
  it('is the water of each place with its level, where it lies in the window', () => {
    const S = 4;
    const tiles = 'ggwwgwwwwwwwgggw';
    const bytes = placeMask(S, tiles, (code) => code === 'w', (c, r) => c + r * 10 - 30);
    expect([...bytes.subarray(0, 4)]).toEqual([0, 0, 0, 0]);
    expect([bytes[4], bytes[5]]).toEqual([255, 2 - 30 + 256]);
    // Two places, one beside the window's corner and one out of it.
    const corner: [number, number] = [-2, -2];
    const places: PlaceMask[] = [
      { x0: -4, y0: -4, S, bytes },
      { x0: 500, y0: 0, S, bytes },
    ];
    const out = new Uint8Array(T * T * 4);
    const wet = composeMask(out, corner, places);
    // Of the first place the window holds its tiles from (−2, −2): 2 × 2 of them, the last two of its rows 2 and 3.
    expect(wet).toBe([10, 11, 14, 15].filter((i) => tiles[i] === 'w').length);
    const tex = (x: number, y: number) => (wrapIndex(y, T) * T + wrapIndex(x, T)) * 4;
    expect(out[tex(-2, -2)]).toBe(255);
    expect(out[tex(-2, -2) + 1]).toBe(wrapIndex(2 + 20 - 30, 256));
    expect(out[tex(-1, -1)]).toBe(255);
    expect(out[tex(-2, -1)]).toBe(0);
  });

  it('is made from a place of the kernel: its water at its level, its land dry', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    k.tick(1 / 60);
    const ch = [...k.chunks.values()][0]!;
    const S = k.config.chunkSize;
    const sea = Object.keys(k.palette).find((c) => k.palette[c]!.layer === 'liquid')!;
    const land = Object.keys(k.palette).find((c) => k.palette[c]!.layer === 'ground' && !k.palette[c]!.solid)!;
    ch.tiles = Array.from({ length: S * S }, (_, i) => (i % S < S / 2 ? sea : land)).join('');
    const x0 = ch.cx * S, y0 = ch.cy * S;
    const bytes = placeMask(S, ch.tiles, (code) => k.palette[code]?.layer === 'liquid', (c, r) => k.groundAt(x0 + c + 0.5, y0 + r + 0.5) / LEVEL);
    for (let i = 0; i < S * S; i++) {
      const water = i % S < S / 2;
      expect(bytes[i * 2], `${i}`).toBe(water ? 255 : 0);
      if (water) expect(bytes[i * 2 + 1]).toBe(wrapIndex(Math.round(k.groundAt(x0 + (i % S) + 0.5, y0 + Math.floor(i / S) + 0.5) / LEVEL), 256));
    }
    // The water the chunk draws is where the mask says (`WATER_Y` under the ground of a water tile).
    expect(WATER_Y).toBeLessThan(0);
  }, 60_000);
});

describe('the step of the ripples (T485)', () => {
  it('is the same numbers on the GPU and here', () => {
    for (const n of [STEP_PULL, STEP_KEEP, STEP_SETTLE, STEP_FOAM]) expect(STEP_GLSL).toContain(n.toFixed(8));
    expect(STEP_GLSL).toContain(`uniform vec4 uSrc[${RIPPLE.sources}]`);
    expect(STEP_GLSL).toContain(`const float N = ${N}.0;`);
    // Stable: a wave crosses less than half a cell a step (the explicit scheme's bound in two dimensions is 1/√2).
    expect(RIPPLE.speed * C * RIPPLE.dt).toBeLessThan(0.5);
    expect(C).toBeGreaterThanOrEqual(4);
    expect(CURRENT_CELLS).toBe(2);
  });

  it('spreads a ring at the waves’ speed, sends it back from the shore, and comes to rest', () => {
    const corner: [number, number] = [100, -40];
    // A pool of 20 × 20 tiles in the middle of the window, land around.
    const M = T / 2;
    const pool = (c: number, r: number) => c >= M - 10 && c < M + 10 && r >= M - 10 && r < M + 10;
    const mask = maskOf(corner, pool);
    const stirs = new RippleSources();
    // Someone treading the water in the middle of the pool, for half a second.
    let s = rippleState();
    const inp = inputs(corner, mask);
    for (let i = 0; i < 30; i++) {
      stirs.begin();
      stirs.list.push({ x: corner[0] + M, y: corner[1] + M, r: 0.3, push: STIR.tread * Math.sin(i * 0.35) });
      s = ripplefieldStep(s, inputs(corner, mask, still(), stirs));
    }
    // A second later the ring is about as far as the waves go in that time.
    s = run(s, inp, 60);
    const ring = (d: number) => {
      let m = 0;
      for (let a = 0; a < 64; a++) {
        const x = Math.floor(M * C + d * C * Math.cos((a / 64) * 2 * Math.PI)), y = Math.floor(M * C + d * C * Math.sin((a / 64) * 2 * Math.PI));
        m = Math.max(m, Math.abs(s.h[at(inp, x, y)]!));
      }
      return m;
    };
    const reach = RIPPLE.speed * 1.25;
    expect(ring(reach)).toBeGreaterThan(ring(reach * 3));
    expect(ring(reach)).toBeGreaterThan(1e-3);
    // Nothing on the land, ever.
    expect(highest(s, inp, (x, y) => !pool(Math.floor(x / C), Math.floor(y / C)))).toBe(0);
    // Bounded, and at rest after a while.
    const peak = highest(s, inp);
    expect(peak).toBeLessThan(5);
    s = run(s, inp, 60 * 8);
    expect(highest(s, inp)).toBeLessThan(peak / 20);
  });

  it('passes nothing to water beyond a strip of land, nor to water of another level beside it', () => {
    const corner: [number, number] = [0, 0];
    // Three pools side by side: 16-23 and 25-32 split by a strip of land at 24; 33-40 is water of another level touching the second.
    const wet = (c: number, r: number) => r >= 24 && r < 40 && c >= 16 && c < 41 && c !== 24;
    const mask = maskOf(corner, wet, (c) => (c >= 33 ? 4 : 0));
    const stirs = new RippleSources();
    let s = rippleState();
    for (let i = 0; i < 90; i++) {
      stirs.begin();
      stirs.list.push({ x: 28.5, y: 32, r: 1, push: 20 * Math.sin(i * 0.3) });
      s = ripplefieldStep(s, inputs(corner, mask, still(), stirs));
    }
    const inp = inputs(corner, mask);
    const pool = (a: number, b: number) => (x: number, y: number) => x >= a * C && x < b * C && y >= 24 * C && y < 40 * C;
    expect(highest(s, inp, pool(25, 33))).toBeGreaterThan(0.01);
    expect(highest(s, inp, pool(16, 24))).toBe(0);
    expect(highest(s, inp, pool(33, 41))).toBe(0);
  });

  it('keeps a closed pond at its level while a hull crosses it: what its bow pushes down its stern lets up', () => {
    const corner: [number, number] = [0, 0];
    const wet = (c: number, r: number) => c >= 16 && c < 48 && r >= 28 && r < 36;
    const mask = maskOf(corner, wet);
    const stirs = new RippleSources();
    let s = rippleState();
    for (let i = 0; i < 180; i++) {
      stirs.begin();
      // Across the pond eastward at full way: forward (sin yaw, cos yaw) is +x at yaw π/2.
      stirs.hull(18 + (i / 60) * 3, 32, Math.PI / 2, STIR.fullWay, 0.5, 1, i / 60, 0);
      s = ripplefieldStep(s, inputs(corner, mask, still(), stirs));
    }
    const inp = inputs(corner, mask);
    let sum = 0, n = 0;
    for (let y = 28 * C; y < 36 * C; y++) for (let x = 16 * C; x < 48 * C; x++) (sum += s.h[at(inp, x, y)]!), n++;
    const peak = highest(s, inp);
    expect(peak).toBeGreaterThan(0.05);
    expect(Math.abs(sum / n)).toBeLessThan(peak / 20);
  });

  it('is carried by the current, and foams where the current runs along a shore', () => {
    const corner: [number, number] = [0, 0];
    // A channel of 36 × 6 tiles (rows 29-34) with land on both sides, and a current of 1.5 tiles a second east.
    const wet = (c: number, r: number) => c >= 10 && c < 46 && r >= 29 && r < 35;
    const mask = maskOf(corner, wet);
    const currents = still();
    for (let j = 0; j < CURRENT_N; j++)
      for (let i = 0; i < CURRENT_N; i++) {
        const c = Math.floor(i / CURRENT_CELLS), r = Math.floor(j / CURRENT_CELLS);
        if (wet(c, r)) currents[(j * CURRENT_N + i) * 4] = currentByte(1.5);
      }
    expect(byteCurrent(currentByte(1.5))).toBeCloseTo(1.5, 1);
    // A bump of foam in the middle of the channel: where is it a second later?
    let s = rippleState();
    const inp = inputs(corner, mask, currents);
    for (let y = 31 * C; y < 33 * C; y++) for (let x = 18 * C; x < 20 * C; x++) s.f[at(inp, x, y)] = 1;
    // The middle of the foam between the channel's ends (each end makes its own where the current meets the land).
    const middle = (st: RippleState) => {
      let w = 0, sx = 0;
      for (let y = 31 * C; y < 33 * C; y++)
        for (let x = 14 * C; x < 30 * C; x++) {
          const f = st.f[at(inp, x, y)]!;
          w += f;
          sx += f * (x + 0.5);
        }
      return sx / w / C;
    };
    const from = middle(s);
    s = run(s, inp, 60);
    expect(middle(s) - from).toBeGreaterThan(1.5 * 0.85);
    expect(middle(s) - from).toBeLessThan(1.5 * 1.15);
    // Foam along the shores, not in the middle of the channel away from the bump.
    s = run(rippleState(), inp, 120);
    const shoreFoam = s.f[at(inp, 35 * C, 29 * C)]!, midFoam = s.f[at(inp, 35 * C, 32 * C)]!;
    expect(shoreFoam).toBeGreaterThan(0.05);
    expect(midFoam).toBeLessThan(shoreFoam / 4);
    // No current, no foam.
    const calm = run(rippleState(), inputs(corner, mask), 120);
    expect(calm.f.every((f) => f === 0)).toBe(true);
  });

  it('starts the cells that come into a moving window at rest, and keeps those that stay where they were', () => {
    const corner: [number, number] = [10, 10];
    const all = () => true;
    let s = rippleState();
    const inp = inputs(corner, maskOf(corner, all));
    // Everything at 0.5 (a field at rest except this), then the window moves 3 tiles east and 1 north.
    s.h.fill(0.5);
    const moved: [number, number] = [13, 9];
    const next = { ...inputs(moved, maskOf(moved, all)), shift: [3 * C, -1 * C] as const };
    s = ripplefieldStep(s, next);
    const cellOf = (wx: number, wy: number) => at(next, wx - moved[0] * C, wy - moved[1] * C);
    // A world cell in both windows (in the middle) keeps about its height; one that came in (the east edge, the north edge) is at rest.
    expect(s.h[cellOf(40 * C, 40 * C)]!).toBeGreaterThan(0.45);
    expect(s.h[cellOf((moved[0] + T - 1) * C, 40 * C)]!).toBe(0);
    expect(s.h[cellOf(40 * C, moved[1] * C)]!).toBe(0);
    expect(inp.mod).not.toEqual(next.mod);
  });
});

describe('the currents of the world’s water as bytes (T485)', () => {
  it('reads the velocity of the field where the water is, at two cells a tile side, still where it sleeps', () => {
    // A field of 64 × 48 cells at two cells a tile side from the tile (−8, 4): a lake on the west half, a dug hollow to the east.
    const f = new FlowField(-16, 8, 64, 48, 0.5, { level: -10 });
    for (let y = 0; y < 48; y++)
      for (let x = 0; x < 64; x++) {
        const i = y * 64 + x;
        f.bed[i] = x < 32 ? 1 : 0.2;
        f.depth[i] = x < 32 ? 1 : 0;
      }
    for (let i = 0; i < 30; i++) f.step(1 / 60);
    const corner = windowCorner(0, 0);
    const out = new Uint8Array(CURRENT_N * CURRENT_N * 4);
    const moving = currentsInto(out, corner, [f]);
    expect(moving).toBeGreaterThan(20);
    let checked = 0;
    for (let ly = 0; ly < 48; ly += 5)
      for (let lx = 0; lx < 64; lx += 3) {
        const wx = f.ox + lx, wy = f.oy + ly;
        const o = (wrapIndex(wy, CURRENT_N) * CURRENT_N + wrapIndex(wx, CURRENT_N)) * 4;
        const [vx, vy] = f.velocity(lx, ly);
        const deep = f.depth[ly * 64 + lx]! >= 0.05;
        const quant = RIPPLE.currentMax / 127;
        const cap = (v: number) => (deep ? Math.max(-RIPPLE.currentMax, Math.min(RIPPLE.currentMax, v)) : 0);
        expect(Math.abs(byteCurrent(out[o]!) - cap(vx)), `${lx},${ly}`).toBeLessThanOrEqual(quant);
        expect(Math.abs(byteCurrent(out[o + 1]!) - cap(vy)), `${lx},${ly}`).toBeLessThanOrEqual(quant);
        checked++;
      }
    expect(checked).toBeGreaterThan(100);
    // Once still, every block asleep: nothing moves.
    for (let i = 0; i < 20_000 && f.moving; i++) f.step(1 / 60);
    expect(f.moving).toBe(false);
    expect(currentsInto(out, corner, [f])).toBe(0);
    expect(out.every((b, i) => (i % 4 === 3 ? b === 255 : b === 128))).toBe(true);
  });
});

describe('what stirs the ripples (T485)', () => {
  it('a hull at way pushes the water down at its bow and lets it up at its stern as much, at rest only rocks it; who swims strokes or treads', () => {
    const s = new RippleSources();
    s.begin();
    // Heading east (yaw π/2: forward is +x), at full way: the bow at 0.8 of its half length ahead, the stern as far behind.
    s.hull(10, 20, Math.PI / 2, STIR.fullWay, 0.5, 1.2, 0, 0);
    expect(s.list).toHaveLength(2);
    expect(s.list[0]!.x).toBeCloseTo(10.96, 6);
    expect(s.list[0]!.y).toBeCloseTo(20, 6);
    expect(s.list[0]!.push).toBeCloseTo(-STIR.hull, 6);
    expect(s.list[1]!.x).toBeCloseTo(9.04, 6);
    expect(s.list[0]!.push + s.list[1]!.push).toBe(0);
    expect(s.list[0]!.r).toBe(s.list[1]!.r);
    s.begin();
    s.hull(10, 20, 0, 0, 0.5, 1.2, 1, 0);
    expect(s.list).toHaveLength(1);
    expect(Math.abs(s.list[0]!.push)).toBeLessThanOrEqual(STIR.bob);
    // A swimmer: treading at first (no way yet), then stroking once they have gone two tiles a second for a while.
    s.begin();
    s.swimmer(7, 0, 0, 0, 1 / 60);
    expect(Math.abs(s.list[0]!.push)).toBeLessThanOrEqual(STIR.tread);
    let stroke = 0;
    for (let i = 1; i <= 60; i++) {
      s.begin();
      s.swimmer(7, (i * 2) / 60, 0, i / 60, 1 / 60);
      if (i > 30) stroke = Math.max(stroke, s.list[0]!.push);
    }
    expect(stroke).toBeGreaterThan(STIR.tread);
    // A swimmer not seen in a frame is forgotten: back, they start again from rest.
    s.begin();
    s.begin();
    s.swimmer(7, 50, 0, 2, 1 / 60);
    expect(Math.abs(s.list[0]!.push)).toBeLessThanOrEqual(STIR.tread);
  });

  it('gives the step the nearest ones to the window’s middle, in cells, at most as many as it reads', () => {
    const s = new RippleSources();
    const corner = windowCorner(0, 0);
    for (let i = 0; i < RIPPLE.sources + 10; i++) s.list.push({ x: i, y: 0, r: 0.5, push: i });
    s.list.push({ x: 1e6, y: 0, r: 0.5, push: -1 }, { x: NaN, y: 0, r: 0.5, push: 1 });
    const out = new Float32Array(RIPPLE.sources * 4);
    const n = s.pack(corner, out);
    expect(n).toBe(RIPPLE.sources);
    expect([out[0], out[1], out[2], out[3]]).toEqual([(0 - corner[0]) * C, (0 - corner[1]) * C, 0.5 * C, 0]);
    const pushes = Array.from({ length: n }, (_, i) => out[i * 4 + 3]!);
    expect(Math.max(...pushes)).toBe(RIPPLE.sources - 1);
    expect(pushes).not.toContain(-1);
  });

  it('a hull afloat stirs the ripples by its way, one on land does not', () => {
    const world = new THREE.Group();
    const sea = new Sea(world);
    const s = (sea.ripples = new RippleSources());
    const top = (x: number) => (x < 20 ? WATER_Y : undefined);
    const hull = () => {
      const root = new THREE.Group(), body = new THREE.Group();
      body.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 3)));
      root.add(body);
      return { root, body };
    };
    const boat = hull(), cart = hull();
    let t = 0;
    for (let i = 0; i < 60; i++, t += 1 / 60) {
      s.begin();
      sea.hull(1, 5.5, 5 + t * 3, 0, boat.root, boat.body, 1 / 60, t, top);
      sea.hull(2, 25.5, 5 + t * 3, 0, cart.root, cart.body, 1 / 60, t, top);
    }
    expect(s.list.length).toBe(2);
    expect(s.list.every((q) => q.x < 20)).toBe(true);
    expect(s.list[0]!.push).toBeLessThan(-STIR.hull / 2);
    sea.dispose();
  });
});

describe('the water’s shaders read the ripples (T485)', () => {
  const compiled = (m: THREE.Material) => {
    const lib = (m as THREE.Material & { isMeshToonMaterial?: boolean }).isMeshToonMaterial ? THREE.ShaderLib.toon : THREE.ShaderLib.lambert;
    const sh = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: {} as Record<string, unknown> } as unknown as THREE.WebGLProgramParametersWithUniforms;
    m.onBeforeCompile(sh, undefined as unknown as THREE.WebGLRenderer);
    return sh;
  };

  it('the water and the clear water, after the swell’s crests, with their uniforms; the foam and the wake not', () => {
    for (const m of [SEA_MAT.water, SEA_MAT.clear]) {
      const sh = compiled(m);
      expect(sh.fragmentShader).toContain(RIPPLE_PARS);
      expect(sh.fragmentShader).toContain(RIPPLE_FRAGMENT);
      expect(sh.fragmentShader.indexOf('smoothstep(0.3, 0.85, vSeaH)')).toBeLessThan(sh.fragmentShader.indexOf('uRipOn > 0.5'));
      // What the fragment uses is declared and bound to the field's uniforms.
      for (const id of ['uRipState', 'uRipCur', 'uRipWo', 'uRipMod', 'uRipOff', 'uRipOn', 'uTime', 'vClipXZ'])
        expect(new RegExp(`(uniform|varying)\\s+\\w+\\s+${id}\\b`).test(sh.fragmentShader), id).toBe(true);
      expect(sh.uniforms.uRipState).toBe(RIPPLE_U.state);
      expect(sh.uniforms.uRipCur).toBe(RIPPLE_U.current);
      expect(sh.uniforms.uRipOn).toBe(RIPPLE_U.on);
      expect(sh.uniforms.uRipWo).toBe(RIPPLE_U.wo);
    }
    for (const m of [SEA_MAT.foam, SEA_MAT.wake]) {
      const sh = compiled(m);
      expect(sh.fragmentShader).not.toContain('uRipOn');
    }
    // Off until the field runs: the water draws as before.
    expect(RIPPLE_U.on.value).toBe(0);
  });
});

describe('only on screen (T485)', () => {
  it('nothing of the kernel, the session or the server reads the field', () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : []));
    for (const f of [...files('src/kernel'), ...files('src/session'), ...files('server')]) {
      const src = readFileSync(f, 'utf8');
      expect(/ripple/i.test(src), f).toBe(false);
    }
  });
});
