// The mesh of a place's ground as arrays (T486, the point 3 of T331, row 13 of docs/design/terreno-3d.md § 7): what `buildChunk` made on
// the page's thread, made from what a place's mesh reads of the kernel (`ChunkSource`: its tiles, the tiles and the ground around it, the
// holes over the cellars, the palette, the colours, which terrains' models are ready) and from nothing else. So a worker makes it from a
// copy of those reads (`ChunkInput`, `chunkInput` in terrain.ts) byte for byte as the page makes it from the kernel; terrain.ts turns the
// arrays into meshes. No three.js here, nor anything that makes a material: a worker imports this.

import type { TileHole } from '../kernel/forms';
import { hash32 } from '../kernel/rng';
import { grainByte, grainOf } from '../kernel/grain';
import { coverOnTile, uncoveredKey, type CoverInstance, type CoverKind } from '../kernel/cover';
import { insetOf } from '../kernel/inset';
import { ARM_LENGTH, armYaw, isLine, lineArms, lineLook, SIDES, type LineKind } from '../kernel/align';
import { FoamStrips, phaseAttribute, waveAttribute, type FoamArrays } from './seawave';
import { WATERLINE } from '../kernel/swim';
import { LEVEL, STEP } from '../kernel/network';
import { BORE_CLEAR, DECK_THICK, PARAPET_LEVELS, UNDER_KINDS, type UnderAt, type UnderKind } from '../kernel/seatworks';

export const WALL_H = 1.6;
/** The water drawn under the level of its tiles (the swimmer sinks under it, T438): the kernel's `WATERLINE` (T481). */
export const WATER_Y = -WATERLINE;
/** One relief level in tiles (mirrors `LEVEL` in relief.ts, kept here so the terrain worker stays lean). */
const BED_STEP = 0.25;
/** How thick the edge of a land over the void is drawn (tiles, T445): a slab, not a cliff down to nothing. */
export const VOID_SLAB = 0.9;
/** Default number of seeds of a terrain's model on its tiles when a source does not say per class (`tileSeeds`, T552). */
export const TILE_SEEDS = 4;

/**
 * Opacity of translucent swimmable water over a visible seabed as a function of depth in tiles (T480, ADR-0259):
 * reefs and coastal shallows stay clear so the bed and sunken objects read cleanly; deep sea stays richly tinted.
 */
export function waterAlpha(depth: number): number {
  if (!Number.isFinite(depth) || depth <= 0) return 0.34;
  return Math.min(0.88, 0.34 + 0.54 * (1 - Math.exp(-depth * 0.55)));
}

/** What the sides of a part add to it: a step of the relief has its line at the top and at the foot, though the depth does not jump seen from the front. */
const SIDE_PART = 128;

/** A mesh as the arrays of its attributes, in their order: what `meshGeometry` (terrain.ts) makes a geometry of, and what a worker sends. */
export interface MeshArrays {
  position: Float32Array;
  normal: Float32Array;
  color: Float32Array;
  part: Uint8Array;
  /**
   * The grain of the tops (T547, ADR-0267), four bytes a vertex: the specks' colour lit (0-255 of linear) and `grainByte` (the density and
   * the tile's salt; 0 no grain). Only where a top has one: a mesh without grain has none, as before.
   */
  grain?: Uint8Array;
}

/** Accumulates coloured boxes and quads into the arrays of one mesh (terrain.ts: `Builder`, the same with its geometry). */
export class MeshBuilder {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  /** The part of each vertex, what the cartoon's ink follows (ADR-0093). */
  prt: number[] = [];
  /** The part of what comes next (at most 127; the sides of a box are this + 128). Unsaid, a colour is a part: every change of colour gets its line. */
  fixedPart?: number;
  /** The grain of each vertex (T547), four bytes, from the first grained one on (the ones before get zeros then). */
  grn?: number[];
  /** The grain of what comes next (`MeshArrays.grain`), or none. */
  fixedGrain?: readonly number[];

  /** The grain of the vertices just pushed (`n` of them): only once something has one. */
  private grained(n: number): void {
    const g = this.fixedGrain;
    if (!g && !this.grn) return;
    this.grn ??= new Array<number>(((this.pos.length / 3) - n) * 4).fill(0);
    for (let i = 0; i < n; i++) this.grn.push(g?.[0] ?? 0, g?.[1] ?? 0, g?.[2] ?? 0, g?.[3] ?? 0);
  }

  private partOf(rgb: number[], side = false): number {
    if (this.fixedPart !== undefined) return this.fixedPart + (side ? SIDE_PART : 0);
    const [r, g, b] = rgb.map((v) => Math.round(v * 64));
    return 1 + ((r * 961 + g * 31 + b) % 255);
  }

  quad(a: number[], b: number[], c: number[], d: number[], n: number[], rgb: number[], side = false): void {
    const part = this.partOf(rgb, side);
    for (const v of [a, b, c, a, c, d]) {
      this.pos.push(v[0], v[1], v[2]);
      this.nor.push(n[0], n[1], n[2]);
      this.col.push(rgb[0], rgb[1], rgb[2]);
      this.prt.push(part);
    }
    this.grained(6);
  }

  /** An axis-aligned box from (x0, y0, z0) to (x1, y1, z1), the top lit a little more, the bottom omitted. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, rgb: number[], bottom = false): void {
    const top = rgb.map((v) => v * 1.08);
    const side = rgb.map((v) => v * 0.9);
    this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], top);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], rgb, true);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], side, true);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], side, true);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], side, true);
    if (bottom) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], side, true);
  }

  /** An n-sided vertical cylinder from y0 to y1 with radius r, centered at (cx, cz). */
  cylinder(cx: number, y0: number, cz: number, r: number, y1: number, rgb: number[], n = 28, top = true, bottom = false): void {
    const topCol = rgb.map((v) => v * 1.08);
    const sideCol = rgb.map((v) => v * 0.9);
    for (let i = 0; i < n; i++) {
      const a0 = (i * Math.PI * 2) / n;
      const a1 = ((i + 1) * Math.PI * 2) / n;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const x0 = cx + c0 * r, z0 = cz + s0 * r;
      const x1 = cx + c1 * r, z1 = cz + s1 * r;
      const nx = (c0 + c1) / 2, nz = (s0 + s1) / 2;
      this.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], [nx, 0, nz], sideCol, true);
      if (top) {
        for (const v of [[cx, y1, cz], [x0, y1, z0], [x1, y1, z1]]) {
          this.pos.push(v[0], v[1], v[2]);
          this.nor.push(0, 1, 0);
          this.col.push(topCol[0], topCol[1], topCol[2]);
          this.prt.push(this.partOf(topCol));
        }
        this.grained(3);
      }
      if (bottom) {
        for (const v of [[cx, y0, cz], [x1, y0, z1], [x0, y0, z0]]) {
          this.pos.push(v[0], v[1], v[2]);
          this.nor.push(0, -1, 0);
          this.col.push(sideCol[0], sideCol[1], sideCol[2]);
          this.prt.push(this.partOf(sideCol, true));
        }
        this.grained(3);
      }
    }
  }

  /** A horizontal ring at height y from r0 to r1, centered at (cx, cz). */
  ring(cx: number, y: number, cz: number, r0: number, r1: number, rgb: number[], n = 28): void {
    for (let i = 0; i < n; i++) {
      const a0 = (i * Math.PI * 2) / n;
      const a1 = ((i + 1) * Math.PI * 2) / n;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const x0 = cx + c0 * r0, z0 = cz + s0 * r0;
      const x1 = cx + c1 * r0, z1 = cz + s1 * r0;
      const x2 = cx + c1 * r1, z2 = cz + s1 * r1;
      const x3 = cx + c0 * r1, z3 = cz + s0 * r1;
      this.quad([x0, y, z0], [x1, y, z1], [x2, y, z2], [x3, y, z3], [0, 1, 0], rgb);
    }
  }

  /** A flat convex polygon facing up at height y, its corners [x, z] in the order of `quad`. */
  flat(corners: number[][], y: number, rgb: number[]): void {
    for (let i = 1; i < corners.length - 1; i++) {
      for (const [x, z] of [corners[0], corners[i], corners[i + 1]]) {
        this.pos.push(x, y, z);
        this.nor.push(0, 1, 0);
        this.col.push(rgb[0], rgb[1], rgb[2]);
        this.prt.push(this.partOf(rgb));
      }
      this.grained(3);
    }
  }

  /**
   * The arrays, the vertices relative to `origin` (carpet x and z): a place's own corner (T449, the origin that moves), so that a place a million
   * tiles from the origin keeps its sixty-fourths of a tile in a float; the mesh is put there in double precision.
   */
  arrays(origin: readonly [number, number] = [0, 0]): MeshArrays {
    const [ox, oz] = origin;
    return {
      position: new Float32Array(ox || oz ? this.pos.map((v, i) => (i % 3 === 0 ? v - ox : i % 3 === 2 ? v - oz : v)) : this.pos),
      normal: new Float32Array(this.nor),
      color: new Float32Array(this.col),
      part: new Uint8Array(this.prt),
      ...(this.grn ? { grain: new Uint8Array(this.grn) } : {}),
    };
  }

  get empty(): boolean {
    return this.pos.length === 0;
  }
}

/** What a palette's terrain says to the mesh of the ground. */
export interface TerrainLook {
  layer?: string;
  color?: string;
  /** How much lower or higher its top is drawn (T548, ADR-0271): `insetOf`, read once (`terrainLook`); only of the ground one walks. */
  inset?: number;
  /** A line (T549, ADR-0280): its tiles drawn as arms toward the neighbours of the same code, and what the stand-in arms look like. */
  line?: LineKind;
}

/** What a palette's terrain (with its code) says to the mesh: where it is drawn, its colour, its inset as `insetOf` reads it (T548). */
export function terrainLook(t: { layer?: string; color?: string; name?: unknown; id?: unknown; solid?: unknown; inset?: unknown; align?: unknown; model?: unknown }, code: string): TerrainLook {
  const inset = insetOf(t, code);
  return { layer: t.layer, color: t.color, ...(inset ? { inset } : {}), ...(isLine(t, code) ? { line: lineLook(t, code) } : {}) };
}

/** A terrain's grain as the tops carry it (T547): the specks' colour lit, 0-255 of linear, and the density in steps (1-15). */
export type GrainLook = readonly [r: number, g: number, b: number, level: number];

/** The grain of a terrain for its tops: its colour lit by `rgb` (`rgbOf`), or none. */
export function grainLook(t: Parameters<typeof grainOf>[0], rgb: (color: string) => readonly number[]): GrainLook | undefined {
  const g = grainOf(t);
  if (!g) return undefined;
  const [r, gr, b] = rgb(g.color).map((v) => Math.min(255, Math.max(0, Math.round(v * 255))));
  return [r!, gr!, b!, grainByte(g, 0) >> 4];
}

/** What the tops of the terrain read: a tile's terrain (`palette[tileAt]`) and its ground (`groundAt`). */
export interface GroundReads {
  terrain(code: string): TerrainLook | undefined;
  /** The code of the tile at a cell of the carpet, undefined where no place is loaded (`Kernel.tileAt`). */
  tileAt(x: number, z: number): string | undefined;
  /** The height (tiles) of the ground there (`Kernel.groundAt`). */
  groundAt(x: number, z: number): number;
}

/** Everything a place's mesh reads: of the kernel on the page (`kernelSource`), of a copy of those reads in a worker (`inputSource`). */
export interface ChunkSource extends GroundReads {
  /** The side of a place (tiles), which place, its tiles row by row, the sub-cells of a hole a side (`HOLE_CELLS`). */
  S: number;
  cx: number;
  cy: number;
  tiles: string;
  cells: number;
  /** The palette's codes in its order: a terrain is a part of the ink by where it is there. */
  codes: readonly string[];
  /** The hole over a cellar at a tile of the place or of the four beside it (T52b, T415). */
  holeAt(x: number, z: number): TileHole | undefined;
  /** Whether the models of what stands on a terrain are ready (`tileForms`): asked once a code. */
  ready(code: string): boolean;
  /** How many seeds a terrain's model has once all of them are ready (`Forms.seedsOf`, T552); 0 while they are not. */
  tileSeeds?(code: string): number;
  /** A colour lit as the renderer lights it (`rgbOf`, at full). */
  rgb(color: string | undefined): readonly number[];
  /** Whether swimmable water renders translucent over a visible seabed column (T480, ADR-0259: true-relief worlds). */
  hasBed?: boolean;
  /** Height (tiles) of the solid bed at (x, z) (`Kernel.bedAt`). Required when `hasBed` is true. */
  bedAt?(x: number, z: number): number;
  /** Whether a terrain code is swimmable clear water (translucent over the seabed; lava stays opaque). */
  isClear?(code: string): boolean;
  /** Lit RGB of the top stratum of the seabed at (x, z) (`Kernel.bedStratumAt`). */
  bedTopRgb?(x: number, z: number): readonly number[];
  /** The grain of a terrain's tops (T547, ADR-0267), if it has one. */
  grain?(code: string): GrainLook | undefined;
  /** The cover of a terrain (T545, ADR-0269): its kinds as it says them (`coverOf`); none where it has none. */
  cover?(code: string): readonly CoverKind[] | undefined;
  /** How many seeds of a cover's program there are once all of them are ready (`Forms.seedsOf`); 0 while they are not. */
  coverSeeds?(model: string): number;
  /** Whether no cover grows on a tile of the place, by its index there (a lot, a path, a solid thing on it: `Kernel.coverMask`). */
  bare?(i: number): boolean;
  /** The instances of the place that became things of the world (`ChunkPlan.uncovered`), by `uncoveredKey`: not drawn as cover. */
  uncovered?: ReadonlySet<string>;
  /** Number of strata rows at (x, z) (`Kernel.strataRowsAt`). */
  strataRowsAt?(x: number, z: number): number;
  /** Lit RGB of stratum row `row` (0-based from ground down) at (x, z). */
  stratumRgbAt?(x: number, z: number, row: number): readonly number[];
  /** The works of the nets (T734), at a tile of the place or of the window around it; none where no seat is near. */
  works?: WorksReads;
  /** The rails of the place (T737): the pieces of its track, on the ground and in its galleries (T828), and its switches; none where it has no rails. */
  track?: TrackDraw;
}

/** The works of the nets as the mesh reads them (T734, ADR-0400, `Kernel.worksAt`), at a tile of the place or of the window around it. */
export interface WorksReads {
  /** The level of a deck's walkway, of a bore's floor (levels: a quarter of a tile). */
  deck(x: number, z: number): number | undefined;
  bore(x: number, z: number): number | undefined;
  pillar(x: number, z: number): boolean;
  /** The code the walkway of a deck or the floor of a bore is paved with. */
  top(x: number, z: number): string | undefined;
  /** Whether the tile is of a seat on the ground: where it lies more than a step off the land beside it, the side is a retaining wall. */
  seat(x: number, z: number): boolean;
  /** Whether a fence of a works site stands on the tile (T733, ADR-0403): a barrier drawn on its ground while the works last. */
  fence?(x: number, z: number): boolean;
  /** The nets under the ground at the tile (T735, ADR-0404, netunder.ts): the floors of its bores and what they are, its pit, its manhole. */
  under?(x: number, z: number): UnderAt | undefined;
  /** The level of the underside of a span of a net over the ground (T740): a tube, a line on its pylons. */
  span?(x: number, z: number): number | undefined;
  /** The level a mast carries its span at (T740): a post from the ground. */
  mast?(x: number, z: number): number | undefined;
}

/**
 * The colours of the nets under the ground (T735): the floor and the walls of a gallery of the sewers, its gutter; the bed and the walls of a
 * tunnel of the underground railway; the floor of a platform, the line along its edge, the walls of a station; the iron of a manhole's cover.
 * The kernel's own, as the stone of the works: a set of the universe will dress them.
 */
export const SEWER_FLOOR = '#6f665b';
export const SEWER_WALL = '#7b5646';
export const SEWER_WATER = '#4c6a4b';
export const TUNNEL_BED = '#4b4743';
export const TUNNEL_WALL = '#6a6661';
export const PLATFORM_FLOOR = '#b7b0a2';
export const PLATFORM_EDGE = '#d6b33c';
export const STATION_WALL = '#9d968a';
export const COVER_IRON = '#3a3937';
/** The stone of the steps of a stair under the ground: the masonry's (`MASONRY`). */
const STAIR_STONE = '#8e867b';
/**
 * The colours of the floors of a delve (T736, ADR-0406): the flagstones and the dressed stone of a dungeon's halls and corridors, the rough
 * rock of a mine's chambers and the packed earth of its galleries with their timber frames, the wood of a shaft's ladder.
 */
export const DUNGEON_FLOOR = '#857d72';
export const DUNGEON_WALL = '#6b6258';
export const MINE_FLOOR = '#5e554b';
export const MINE_WALL = '#6d5b49';
export const MINE_TIMBER = '#7a5534';
export const LADDER_WOOD = '#8f6c44';
/** The colours the mesh of a place uses for the nets under its ground: what a worker is given lit (`ChunkInput.rgb`). */
export const UNDER_COLOURS = [SEWER_FLOOR, SEWER_WALL, SEWER_WATER, TUNNEL_BED, TUNNEL_WALL, PLATFORM_FLOOR, PLATFORM_EDGE, STATION_WALL, COVER_IRON, DUNGEON_FLOOR, DUNGEON_WALL, MINE_FLOOR, MINE_WALL, MINE_TIMBER, LADDER_WOOD] as const;
/** The floor and the walls of each kind of bore. */
const UNDER_LOOK: Readonly<Record<UnderKind, { floor: string; wall: string }>> = {
  gallery: { floor: SEWER_FLOOR, wall: SEWER_WALL },
  link: { floor: SEWER_FLOOR, wall: SEWER_WALL },
  spur: { floor: SEWER_FLOOR, wall: SEWER_WALL },
  stair: { floor: STAIR_STONE, wall: STATION_WALL },
  track: { floor: TUNNEL_BED, wall: TUNNEL_WALL },
  platform: { floor: PLATFORM_FLOOR, wall: STATION_WALL },
  hall: { floor: DUNGEON_FLOOR, wall: DUNGEON_WALL },
  way: { floor: DUNGEON_FLOOR, wall: DUNGEON_WALL },
  stope: { floor: MINE_FLOOR, wall: MINE_WALL },
  adit: { floor: MINE_FLOOR, wall: MINE_WALL },
  shaft: { floor: MINE_FLOOR, wall: MINE_WALL },
};
/** The part of the nets under the ground for the ink: one thing, as the stone of the works. */
const UNDER_PART = 126;

/** The colours of a fence of a works site (T733): its boards in two colours, its posts. */
export const FENCE_RED = '#c8452f';
export const FENCE_WHITE = '#efe9da';
export const FENCE_POST = '#6d665c';
/** How high a fence stands over its ground, how thick its boards are, how wide its posts (tiles). */
const FENCE_H = 0.8;
const FENCE_T = 0.1;
const FENCE_POST_W = 0.12;

/** The colours of the works (T734): the stone of the retaining walls, of the pillars, of the parapets, of the portals; the walls and the vault of a bore. */
export const MASONRY = '#8e867b';
export const VAULT = '#5f574f';
/** The part of the stone of the works for the ink: one thing, whatever terrain it stands on. */
const MASONRY_PART = 127;
/** The colour of the spans and of the masts of a net over the ground that says no terrain of its own (T740): painted iron. */
export const IRON = '#59606b';
/** How tall and how wide a span is drawn, how wide a mast, how thick its arm (tiles; T740). */
const SPAN_H = 0.32;
const SPAN_W = 0.62;
const MAST_W = 0.28;
const ARM_T = 0.16;

/** How thick a parapet is, a pillar wide, a portal's frame deep (tiles). */
const PARAPET_T = 0.12;
const PILLAR_W = 0.6;
const FRAME_T = 0.16;

/** How far over the relief a tile's top is drawn: the water lower, a floor a little higher, the ground by its inset (T548, only how it looks). */
export const groundY = (t: TerrainLook | undefined) => (t?.layer === 'liquid' ? WATER_Y : t?.layer === 'floor' ? 0.02 : t?.layer === 'ground' ? (t.inset ?? 0) : 0);

/**
 * The tops of the terrain as the chunks draw them (T52b, T415): the relief, the water a little lower, a floor a little higher, and over a
 * cellar the hole, on the whole tile or on its sub-cells (`N` a side). `holeAt`: the hole of a tile, if any.
 */
export function terrainTops(src: GroundReads, holeAt: (x: number, z: number) => TileHole | undefined, N: number) {
  const tile = (col: number, row: number) => src.terrain(src.tileAt(col, row) ?? '');
  const ground0 = (x: number, z: number) => {
    const h = holeAt(x, z);
    return src.groundAt(x, z) - (h && !h.cover ? h.depth : 0);
  };
  const top = (x: number, z: number) => ground0(x, z) + groundY(tile(x, z));
  /** The top of a tile at one of its sub-cells (s along x, t along z). */
  const subTop = (x: number, z: number, s: number, t: number) => {
    const h = holeAt(x, z);
    return h?.cover?.[t * N + s] ? src.groundAt(x, z) - h.depth + groundY(tile(x, z)) : top(x, z);
  };
  return { tile, ground0, top, subTop };
}

/** A side facing (dx, dz) on the plane `p`, from `a` to `e` along it, from `y` down to `ny`; wound counter-clockwise seen from outside, like the boxes. */
export function sideQuad(b: MeshBuilder, dx: number, dz: number, p: number, a: number, e: number, y: number, ny: number, rgb: number[]): void {
  if (dx === 1) b.quad([p, y, e], [p, ny, e], [p, ny, a], [p, y, a], [1, 0, 0], rgb, true);
  if (dx === -1) b.quad([p, y, a], [p, ny, a], [p, ny, e], [p, y, e], [-1, 0, 0], rgb, true);
  if (dz === 1) b.quad([a, y, p], [a, ny, p], [e, ny, p], [e, y, p], [0, 0, 1], rgb, true);
  if (dz === -1) b.quad([e, y, p], [e, ny, p], [a, ny, p], [a, y, p], [0, 0, -1], rgb, true);
}

/** The colours the mesh of a place uses besides its terrains': the earth of the banks down to the water, the trunks of the stand-in trees. */
export const BANK = '#735638';
export const TRUNK = '#6b4a2e';
/** The colours of the stand-in rails (T549): the steel of the bars, the wood of the sleepers. */
export const STEEL = '#a7adb3';
export const SLEEPER = '#5b4330';

/**
 * A box along an arm (T549): from `t0` to `t1` tiles from the middle (cx, cz) of its tile toward (dx, dz), `w` wide across it with its
 * middle `o` across, from y0 to y1.
 */
function armBox(b: MeshBuilder, cx: number, cz: number, dx: number, dz: number, t0: number, t1: number, w: number, o: number, y0: number, y1: number, rgb: number[]): void {
  const a0 = Math.min(t0 * (dx + dz), t1 * (dx + dz)), a1 = Math.max(t0 * (dx + dz), t1 * (dx + dz));
  const c0 = o - w / 2, c1 = o + w / 2;
  if (dx) b.box(cx + a0, y0, cz + c0, cx + a1, y1, cz + c1, rgb);
  else b.box(cx + c0, y0, cz + a0, cx + c1, y1, cz + a1, rgb);
}

/**
 * An arm of a line as the mesh draws it until its model is ready, or where it has none (T549, ADR-0280): from the middle of the tile (cx, cz)
 * to its edge toward (dx, dz), on ground at `y`, by what the line is (`LineKind`). `rgb` the terrain's colour, `steel` and `wood` the rails'.
 */
export function standInArm(b: MeshBuilder, look: LineKind, cx: number, y: number, cz: number, dx: number, dz: number, rgb: number[], steel: number[], wood: number[]): void {
  const L = ARM_LENGTH;
  switch (look) {
    case 'rails':
      // A sleeper in the middle of the arm (one every half tile along the line), two bars across it the whole way.
      armBox(b, cx, cz, dx, dz, 0.2, 0.3, 0.72, 0, y, y + 0.05, wood);
      for (const o of [-0.225, 0.225]) armBox(b, cx, cz, dx, dz, 0, L, 0.05, o, y + 0.05, y + 0.1, steel);
      break;
    case 'fence':
      // A post in the middle of the tile, two rails to the edge.
      armBox(b, cx, cz, dx, dz, -0.06, 0.06, 0.12, 0, y, y + 0.7, rgb.map((v) => v * 0.85));
      for (const z0 of [0.28, 0.52]) armBox(b, cx, cz, dx, dz, 0, L, 0.06, 0, y + z0, y + z0 + 0.08, rgb);
      break;
    case 'railing':
      // A post, bars every sixth of a tile, a rail at the foot and one on top.
      armBox(b, cx, cz, dx, dz, -0.05, 0.05, 0.1, 0, y, y + 0.85, rgb.map((v) => v * 0.85));
      for (const t of [0.17, 0.33, 0.49]) armBox(b, cx, cz, dx, dz, t - 0.02, t + 0.01, 0.04, 0, y, y + 0.8, rgb);
      for (const [z0, z1] of [[0.08, 0.12], [0.75, 0.8]]) armBox(b, cx, cz, dx, dz, 0, L, 0.05, 0, y + z0!, y + z1!, rgb);
      break;
    case 'hedge':
      armBox(b, cx, cz, dx, dz, 0, L, 0.6, 0, y, y + 0.75, rgb);
      break;
    case 'pipe':
      // A pipe on a saddle, a flange where it meets the next tile's.
      armBox(b, cx, cz, dx, dz, 0.2, 0.3, 0.18, 0, y, y + 0.06, rgb.map((v) => v * 0.7));
      armBox(b, cx, cz, dx, dz, 0, L, 0.26, 0, y + 0.06, y + 0.32, rgb);
      armBox(b, cx, cz, dx, dz, L - 0.04, L, 0.32, 0, y + 0.03, y + 0.35, rgb.map((v) => v * 0.85));
      break;
    default:
      armBox(b, cx, cz, dx, dz, 0, L, 0.2, 0, y, y + 0.3, rgb);
  }
}

/** A tree in voxel style on ground at height y: trunk and three shrinking layers of foliage, size and colour varied per tile. */
function standInTree(b: MeshBuilder, x: number, y: number, z: number, h: number, rgb: number[], trunk: number[]): void {
  const s = 0.75 + (h % 7) / 20;
  const cx = x + 0.5 + ((h >> 3) % 5) / 25 - 0.08, cz = z + 0.5 + ((h >> 6) % 5) / 25 - 0.08;
  b.box(cx - 0.08, y, cz - 0.08, cx + 0.08, y + 0.6 * s, cz + 0.08, trunk);
  const leaf = rgb.map((v, i) => v * (0.9 + ((h >> (9 + i)) % 3) * 0.08));
  [[0.45, 0.4, 0.75], [0.35, 0.95, 0.6], [0.22, 1.4, 0.5]].forEach(([r, y0, hh]) => b.box(cx - r * s, y + y0 * s, cz - r * s, cx + r * s, y + (y0 + hh) * s, cz + r * s, leaf));
}

function standInRock(b: MeshBuilder, x: number, y: number, z: number, h: number, rgb: number[]): void {
  const hh = 0.35 + (h % 5) / 10;
  const w = 0.36 + ((h >> 4) % 3) / 20;
  b.box(x + 0.5 - w, y, z + 0.5 - w, x + 0.5 + w, y + hh, z + 0.5 + w * 0.9, rgb);
  b.box(x + 0.5 - w * 0.6, y + hh, z + 0.5 - w * 0.5, x + 0.5 + w * 0.5, y + hh + 0.15, z + 0.5 + w * 0.4, rgb.map((v) => v * 1.06));
}

/** A model standing on a tile (a tree on a wood, a boulder on rock): which terrain's, which of its seeds, where, how turned and how big. */
export interface TileInstance {
  code: string;
  seed: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
}

/**
 * The cover of a place as arrays (T545, ADR-0269): its forms (`model#seed`), which one each instance is, and five numbers an instance: x, the
 * height, z (relative to the place's corner, as its mesh), the turn and the scale. Not drawn by the place: the renderer gathers the cover of
 * every place loaded in one InstancedMesh a form (`src/render/cover.ts`).
 */
export interface CoverArrays {
  forms: string[];
  form: Uint16Array;
  data: Float32Array;
}

/** The numbers of an instance in `CoverArrays.data`. */
export const COVER_STRIDE = 5;

/** A place's ground as arrays: the terrain, the solid things (walls, stand-ins), the water with its swell, the foam, the models on its tiles. */
export interface ChunkArrays {
  ground: MeshArrays;
  solid?: MeshArrays;
  water?: MeshArrays & { wave: Float32Array; seaPhase: Float32Array };
  /** Translucent waving surface of swimmable water over a visible seabed in true-relief worlds (T480, ADR-0259). */
  clearWater?: MeshArrays & { wave: Float32Array; seaPhase: Float32Array; alpha: Float32Array };
  foam?: FoamArrays;
  /** In the order they were placed (terrain.ts groups them by form in that order). */
  instances: TileInstance[];
  /** Its cover (T545), if any of its tiles has one. */
  cover?: CoverArrays;
}

/**
 * The ground of a place, chunk by chunk, in carpet coordinates (x → three x, y → three z, one tile = one unit), relative to its corner.
 * The plan's tiles are still the ground: colour per terrain, each tile a column as high as the relief (ADR-0048) with its sides where a
 * neighbour is lower, water lower than the land with earthen banks, walls extruded, doors as an opening under a lintel. What stands on a
 * tile (trees on woods, boulders on rock) is the terrain's model (`TerrainDef.model`), a few seeds of it as instances, turned and shifted; a
 * stand-in until the model is ready.
 */
export function chunkArrays(src: ChunkSource): ChunkArrays {
  const S = src.S;
  const ground = new MeshBuilder();
  const solid = new MeshBuilder();
  // The water's tops in a mesh of their own, which the swell moves (T451), and the foam along its shores.
  const water = new MeshBuilder();
  // In true-relief worlds (T480, ADR-0259), swimmable water is drawn translucent in `clearWater` over the opaque seabed column in `ground`.
  const hasBed = !!src.hasBed;
  const clearWater = new MeshBuilder();
  const clearAlpha: number[] = [];
  const waterTop = (x: number, z: number) => (src.terrain(src.tileAt(x, z) ?? '')?.layer === 'liquid' ? src.groundAt(x, z) + WATER_Y : undefined);
  const foam = new FoamStrips(waterTop);
  const X0 = src.cx * S, Z0 = src.cy * S;
  const lit = (c: string | undefined, k = 1) => src.rgb(c).map((v) => v * k);
  // Instances of the terrains' models: where, how turned, how big.
  const instances: TileInstance[] = [];
  const ready = new Map<string, number>();
  // The cover (T545, ADR-0269): each terrain's kinds whose programs are ready, asked once a code; the instances by form, as they come.
  const coverKinds = new Map<string, readonly CoverKind[] | undefined>();
  const coverSeeds = new Map<string, number>();
  const seedsOf = (model: string) => {
    let n = coverSeeds.get(model);
    if (n === undefined) coverSeeds.set(model, (n = Math.max(0, Math.floor(src.coverSeeds?.(model) ?? 0))));
    return n;
  };
  const kindsOf = (code: string) => {
    if (!coverKinds.has(code)) {
      const said = src.cover?.(code)?.filter((k) => seedsOf(k.model) > 0);
      coverKinds.set(code, said?.length ? said : undefined);
    }
    return coverKinds.get(code);
  };
  const coverForms: string[] = [];
  const coverIndex = new Map<string, number>();
  const coverForm: number[] = [];
  const coverData: number[] = [];
  const onTile: CoverInstance[] = [];
  // The grain of each terrain's tops (T547), asked once a code.
  const grains = new Map<string, GrainLook | undefined>();
  const grainAt = (code: string, h: number): readonly number[] | undefined => {
    if (!src.grain) return undefined;
    if (!grains.has(code)) grains.set(code, src.grain(code));
    const g = grains.get(code);
    return g && [g[0], g[1], g[2], (g[3] << 4) | ((h >>> 20) & 15)];
  };
  // Where a model has its cellar the terrain goes down to the cellar's bottom (T52b, the hole): its banks are the hole's sides.
  // A tile only partly over the cellar (T415) goes down only on its sub-cells over the hole, with sides where they meet the rest.
  const holeAt = (x: number, z: number) => src.holeAt(x, z);
  const N = src.cells;
  const { tile, ground0, top, subTop } = terrainTops(src, holeAt, N);
  const isClear = (code: string | undefined) => hasBed && !!code && src.terrain(code)?.layer === 'liquid' && !!src.isClear?.(code);
  /** Top of the solid column at (x, z): seabed height (at least one level below surface) under clear water, else `top`. */
  const colTop = (x: number, z: number) => {
    const c = src.tileAt(x, z);
    if (isClear(c) && src.bedAt) return Math.min(src.bedAt(x, z), ground0(x, z) - BED_STEP);
    return top(x, z);
  };
  /** Smooth per-corner water opacity averaged across adjacent clear-water tiles so depth transitions have no tile seams. */
  const cornerAlpha = (vx: number, vz: number, fallback: number): number => {
    let sum = 0, cnt = 0;
    for (const [ox, oz] of [[0, 0], [-1, 0], [0, -1], [-1, -1]] as const) {
      const tx = vx + ox, tz = vz + oz;
      if (isClear(src.tileAt(tx, tz))) {
        sum += waterAlpha(Math.max(0, ground0(tx, tz) + WATER_Y - colTop(tx, tz)));
        cnt++;
      }
    }
    return cnt ? sum / cnt : fallback;
  };
  const side = (dx: number, dz: number, p: number, a: number, b: number, y: number, ny: number, rgb: number[]) => sideQuad(ground, dx, dz, p, a, b, y, ny, rgb);
  /** Vertical underwater bank or seabed drop drawn in bands of the column's strata (T480). */
  const strataSideIn = (x: number, z: number, dx: number, dz: number, p: number, a: number, b: number, yTop: number, yBot: number, g: number, shade: number) => {
    const rows = src.strataRowsAt?.(x, z) ?? 0;
    if (rows <= 0 || !src.stratumRgbAt) {
      side(dx, dz, p, a, b, yTop, yBot, lit(BANK, shade));
      return;
    }
    for (let cur = yTop; cur > yBot; ) {
      const row = Math.min(rows - 1, Math.max(0, Math.floor(g - cur + 1e-6)));
      const bottom = row >= rows - 1 ? yBot : Math.max(yBot, g - row - 1);
      side(dx, dz, p, a, b, cur, bottom, src.stratumRgbAt(x, z, row).map((v) => v * shade));
      cur = bottom;
    }
  };
  /**
   * The sides of a tile towards a neighbour when one of the two is only partly over a cellar (T415): sub-cell by sub-cell
   * along the edge, where this tile's is higher than the neighbour's next to it; a run of the same heights is one quad.
   */
  const subSides = (x: number, z: number, dx: number, dz: number, earth: number[]) => {
    const mine = (j: number) => (dx === 1 ? subTop(x, z, N - 1, j) : dx === -1 ? subTop(x, z, 0, j) : dz === 1 ? subTop(x, z, j, N - 1) : subTop(x, z, j, 0));
    const theirs = (j: number) =>
      dx === 1 ? subTop(x + 1, z, 0, j) : dx === -1 ? subTop(x - 1, z, N - 1, j) : dz === 1 ? subTop(x, z + 1, j, 0) : subTop(x, z - 1, j, N - 1);
    const p = dx === 1 ? x + 1 : dx === -1 ? x : dz === 1 ? z + 1 : z;
    const o = dx ? z : x;
    for (let j = 0; j < N; ) {
      const y = mine(j), ny = theirs(j);
      let e = j + 1;
      while (e < N && mine(e) === y && theirs(e) === ny) e++;
      if (ny < y) side(dx, dz, p, o + j / N, o + e / N, y, ny, earth);
      j = e;
    }
  };
  /** A tile partly over a cellar (T415): its top sub-cell by sub-cell (a run of a row is one quad), and the sides inside it. */
  const partTile = (x: number, z: number, base: number[]) => {
    const H = (s: number, t: number) => subTop(x, z, s, t);
    const earth = base.map((v) => v * 0.72);
    for (let t = 0; t < N; t++)
      for (let s = 0; s < N; ) {
        const y = H(s, t);
        let e = s + 1;
        while (e < N && H(e, t) === y) e++;
        const x0 = x + s / N, x1 = x + e / N, z0 = z + t / N, z1 = z + (t + 1) / N;
        ground.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], [0, 1, 0], base);
        s = e;
      }
    // Between two sub-cells of different heights the higher one has the side: no grain on a side.
    const grain = ground.fixedGrain;
    ground.fixedGrain = undefined;
    for (let t = 0; t < N; t++)
      for (let s = 0; s + 1 < N; s++) {
        const a = H(s, t), b = H(s + 1, t), p = x + (s + 1) / N, z0 = z + t / N, z1 = z + (t + 1) / N;
        if (b < a) side(1, 0, p, z0, z1, a, b, earth);
        else if (a < b) side(-1, 0, p, z0, z1, b, a, earth);
      }
    for (let s = 0; s < N; s++)
      for (let t = 0; t + 1 < N; t++) {
        const a = H(s, t), b = H(s, t + 1), p = z + (t + 1) / N, x0 = x + s / N, x1 = x + (s + 1) / N;
        if (b < a) side(0, 1, p, x0, x1, a, b, earth);
        else if (a < b) side(0, -1, p, x0, x1, b, a, earth);
      }
    ground.fixedGrain = grain;
  };
  // A terrain is a part (its code), so the ink follows where one meets another and never the tiles of one.
  const terrainPart = new Map(src.codes.map((code, i) => [code, 1 + (i % (SIDE_PART - 1))]));
  // The flanks and the portals (T734, ADR-0400): a side between a tile of a seat on the ground and one that is not, more than a step high,
  // is a retaining wall (rule 10: it looks like a wall, and no body walks it); a bore's side toward the seat it opens on is its portal, the
  // headwall over its vault and the opening under it.
  const works = src.works;
  const masonry = lit(MASONRY);
  const worksSide = (x: number, z: number, nx: number, nz: number, dx: number, dz: number, p: number, a: number, b: number, y: number, ny: number): boolean => {
    if (!works) return false;
    // A stair under the ground opens on the pit of its mouth (T735): the headwall over its vault, the opening under it.
    const pit = works.under?.(nx, nz)?.pit;
    const un = pit !== undefined ? works.under?.(x, z) : undefined;
    const open = un ? [un.upper, un.lower].find((f) => f !== undefined && Math.abs(f - pit!) <= STEP) : undefined;
    if (open !== undefined) {
      const vault = (open + BORE_CLEAR) * LEVEL;
      const part = ground.fixedPart;
      ground.fixedPart = MASONRY_PART;
      if (y > vault) side(dx, dz, p, a, b, y, Math.max(ny, vault), masonry);
      ground.fixedPart = part;
      return true;
    }
    const bore = works.bore(x, z);
    if (bore !== undefined && works.seat(nx, nz) && Math.abs(src.groundAt(nx, nz) - bore * LEVEL) <= STEP * LEVEL + 1e-6) {
      const vault = (bore + BORE_CLEAR) * LEVEL;
      const part = ground.fixedPart;
      ground.fixedPart = MASONRY_PART;
      if (y > vault) side(dx, dz, p, a, b, y, Math.max(ny, vault), masonry);
      ground.fixedPart = part;
      return true;
    }
    if (works.seat(x, z) === works.seat(nx, nz) || y - ny <= STEP * LEVEL + 1e-6) return false;
    const part = ground.fixedPart;
    ground.fixedPart = MASONRY_PART;
    side(dx, dz, p, a, b, y, ny, masonry);
    ground.fixedPart = part;
    return true;
  };
  /** How many seeds a terrain's model has, once all of them are ready (0 while they are not): asked once a code. */
  const seedsOfTile = (code: string): number => {
    let seeds = ready.get(code);
    if (seeds === undefined) ready.set(code, (seeds = src.tileSeeds ? src.tileSeeds(code) : src.ready(code) ? TILE_SEEDS : 0));
    return seeds;
  };
  const place = (code: string, x: number, y: number, z: number, h: number, every: number): boolean => {
    const seeds = seedsOfTile(code);
    if (!seeds) return false;
    // Trees are two tiles wide: one every other tile is a wood; rocks one a tile.
    if (every > 1 && (x + z) % every !== 0) return true;
    const jitter = every > 1 ? 0.35 : 0.12;
    instances.push({
      code,
      seed: h % seeds,
      x: x + 0.5 + (((h >> 4) % 100) / 100 - 0.5) * jitter,
      y,
      z: z + 0.5 + (((h >> 11) % 100) / 100 - 0.5) * jitter,
      yaw: ((h >> 7) % 628) / 100,
      scale: 0.85 + ((h >> 13) % 25) / 100,
    });
    return true;
  };
  // The lines (T549, ADR-0280): the stand-ins' steel and wood, and the ground a fence or a hedge stands on (the first side whose neighbour is
  // ground one walks and no line): its top is that ground's, so the line stands on the meadow and not on a strip of its own colour.
  const steel = lit(STEEL), wood = lit(SLEEPER);
  const groundBeside = (x: number, z: number): string | undefined => {
    for (const [dx, dz] of SIDES) {
      const n = src.tileAt(x + dx, z + dz);
      const nt = n !== undefined ? src.terrain(n) : undefined;
      if (nt?.layer === 'ground' && !nt.line) return n;
    }
    return undefined;
  };
  /**
   * The arms of a tile of a line (T549): one toward every neighbour of the same code (`lineArms`), each its model turned there, at the middle
   * of the arm (the model's box is half a tile deep, its origin in the middle), at its own seed; the stand-in arms until the model is ready.
   */
  const arms = (code: string, look: LineKind, x: number, y: number, z: number, h: number, rgb: number[]): void => {
    const same = SIDES.map(([dx, dz]) => src.tileAt(x + dx, z + dz) === code);
    const seeds = seedsOfTile(code);
    for (const side of lineArms(same, h >>> 3)) {
      const [dx, dz] = SIDES[side]!;
      if (seeds) instances.push({ code, seed: hash32(x, z, 91, side) % seeds, x: x + 0.5 + (dx * ARM_LENGTH) / 2, y, z: z + 0.5 + (dz * ARM_LENGTH) / 2, yaw: armYaw(side), scale: 1 });
      else standInArm(solid, look, x + 0.5, y, z + 0.5, dx, dz, rgb, steel, wood);
    }
  };
  for (let r = 0; r < S; r++)
    for (let c = 0; c < S; c++) {
      const code = src.tiles[r * S + c];
      const t = src.terrain(code) ?? src.terrain('?');
      // The void (T445): no ground at all; the stars show through, and the land beside it has its edge.
      if (t?.layer === 'void') continue;
      const x = X0 + c, z = Z0 + r;
      const h = hash32(x, z, 77);
      const g0 = ground0(x, z);
      const y = g0 + groundY(t);
      const k0 = 0.92 + (h % 13) / 100;
      // A fence or a hedge (T549) stands on the ground beside it: its top in that ground's colour, part and grain.
      const under = t?.line && t.layer !== 'ground' ? groundBeside(x, z) : undefined;
      const topCode = under ?? code;
      const base = lit((under !== undefined ? src.terrain(under) : t)?.color, k0);
      ground.fixedPart = terrainPart.get(topCode) ?? 0;
      solid.fixedPart = undefined;
      const holed = holeAt(x, z);
      const selfClear = isClear(code);
      // The tops of a grained terrain carry its specks (T547): the sides, the water, the walls none.
      ground.fixedGrain = t?.layer === 'ground' || under !== undefined ? grainAt(topCode, h) : undefined;
      if (holed?.cover) partTile(x, z, base);
      else if (selfClear) {
        const by = colTop(x, z);
        const bedRgb = (src.bedTopRgb?.(x, z) ?? src.rgb(BANK)).map((v) => v * k0);
        ground.quad([x, by, z], [x, by, z + 1], [x + 1, by, z + 1], [x + 1, by, z], [0, 1, 0], bedRgb);
        clearWater.fixedPart = ground.fixedPart;
        clearWater.quad([x, y, z], [x, y, z + 1], [x + 1, y, z + 1], [x + 1, y, z], [0, 1, 0], base);
        const fb = waterAlpha(Math.max(0, y - by));
        const aa = cornerAlpha(x, z, fb), ab = cornerAlpha(x, z + 1, fb), ac = cornerAlpha(x + 1, z + 1, fb), ad = cornerAlpha(x + 1, z, fb);
        clearAlpha.push(aa, ab, ac, aa, ac, ad);
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const n = tile(x + dx, z + dz);
          if (n && n.layer !== 'liquid' && top(x + dx, z + dz) >= y - 1e-6) foam.edge(x, z, dx, dz, y);
        }
      } else if (t?.layer === 'liquid') {
        water.fixedPart = ground.fixedPart;
        water.quad([x, y, z], [x, y, z + 1], [x + 1, y, z + 1], [x + 1, y, z], [0, 1, 0], base);
        // Foam where the water meets what stands at its level or higher and is not water: a shore, a quay, a rock.
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const n = tile(x + dx, z + dz);
          if (n && n.layer !== 'liquid' && top(x + dx, z + dz) >= y - 1e-6) foam.edge(x, z, dx, dz, y);
        }
      } else ground.quad([x, y, z], [x, y, z + 1], [x + 1, y, z + 1], [x + 1, y, z], [0, 1, 0], base);
      ground.fixedGrain = undefined;
      // Sides where this tile is higher than its neighbour: the slope of a hill in its own colour, darker,
      // banks of earth down to the water, and in true-relief worlds strata bands under the water surface (T480).
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        const n = tile(nx, nz);
        // Over the void the edge of the land is a slab with its thickness (T445), darker underneath than a bank.
        const edge = n?.layer === 'void';
        if (!hasBed) {
          const earth = edge ? base.map((v) => v * 0.5) : n?.layer === 'liquid' && t?.layer !== 'liquid' ? lit(BANK) : base.map((v) => v * 0.72);
          if (!edge && (holed?.cover || holeAt(nx, nz)?.cover)) {
            subSides(x, z, dx, dz, earth);
            continue;
          }
          const ny = edge ? y - VOID_SLAB : top(nx, nz);
          if (ny >= y) continue;
          if (!edge && worksSide(x, z, nx, nz, dx, dz, dx === 1 ? x + 1 : dx === -1 ? x : dz === 1 ? z + 1 : z, dx ? z : x, dx ? z + 1 : x + 1, y, ny)) continue;
          side(dx, dz, dx === 1 ? x + 1 : dx === -1 ? x : dz === 1 ? z + 1 : z, dx ? z : x, dx ? z + 1 : x + 1, y, ny, earth);
          continue;
        }
        const nClear = isClear(src.tileAt(nx, nz));
        const myTop = selfClear ? colTop(x, z) : y;
        const p = dx === 1 ? x + 1 : dx === -1 ? x : dz === 1 ? z + 1 : z;
        const a = dx ? z : x, b = dx ? z + 1 : x + 1;
        if (selfClear && !edge) {
          const nSurf = top(nx, nz);
          if (nSurf < y - 1e-6) {
            const bot = Math.max(nSurf, myTop);
            if (bot < y) {
              clearWater.fixedPart = ground.fixedPart;
              sideQuad(clearWater, dx, dz, p, a, b, y, bot, base);
              const fa = waterAlpha(Math.max(0, y - myTop));
              for (let k = 0; k < 6; k++) clearAlpha.push(fa);
            }
          }
        }
        const ny = edge ? myTop - VOID_SLAB : colTop(nx, nz);
        if (ny >= myTop) continue;
        if (selfClear) {
          strataSideIn(x, z, dx, dz, p, a, b, myTop, ny, g0, 0.78);
        } else if (nClear) {
          const wy = ground0(nx, nz) + WATER_Y;
          if (holed?.cover) subSides(x, z, dx, dz, lit(BANK));
          else if (myTop > wy) side(dx, dz, p, a, b, myTop, Math.max(ny, wy), lit(BANK));
          const subTopY = Math.min(myTop, wy);
          if (subTopY > ny) strataSideIn(x, z, dx, dz, p, a, b, subTopY, ny, g0, 0.78);
        } else {
          const earth = edge ? base.map((v) => v * 0.5) : n?.layer === 'liquid' && t?.layer !== 'liquid' ? lit(BANK) : base.map((v) => v * 0.72);
          if (!edge && (holed?.cover || holeAt(nx, nz)?.cover)) subSides(x, z, dx, dz, earth);
          else if (edge || !worksSide(x, z, nx, nz, dx, dz, p, a, b, myTop, ny)) side(dx, dz, p, a, b, myTop, ny, earth);
        }
      }
      // What grows on it (T545): never over a cellar, on a lot, a path or under a solid thing (`bare`), nor what became a thing of the world.
      // Nothing grows under a deck (T734): its slab stands over the head.
      const decked = works?.deck(x, z) !== undefined;
      const kinds = !holed && !decked ? kindsOf(code) : undefined;
      if (kinds && !src.bare?.(r * S + c)) {
        onTile.length = 0;
        for (const i of coverOnTile(kinds, x, z, seedsOf, onTile)) {
          if (src.uncovered?.has(uncoveredKey(r * S + c, i.model, i.n))) continue;
          const key = `${i.model}#${i.seed}`;
          let f = coverIndex.get(key);
          if (f === undefined) {
            coverIndex.set(key, (f = coverForms.length));
            coverForms.push(key);
          }
          coverForm.push(f);
          coverData.push(i.x - X0, y, i.y - Z0, i.yaw, i.scale);
        }
      }
      // A line (T549, ADR-0280): its arms instead of the wall's box or the wood's trees; nothing over a cellar.
      if (t?.line) {
        if (!holed) arms(code, t.line, x, y, z, h, lit(t.color, 0.95 + (h % 7) / 100));
        continue;
      }
      switch (t?.layer) {
        case 'wall':
          solid.fixedPart = ground.fixedPart;
          solid.box(x, g0, z, x + 1, g0 + WALL_H, z + 1, lit(t.color, 0.95 + (h % 7) / 100));
          break;
        case 'door': {
          // A gate in a fence (T549): no lintel where the walls beside it are lines and none is a wall drawn tall.
          const walls = SIDES.map(([dx, dz]) => tile(x + dx, z + dz)).filter((n) => n?.layer === 'wall');
          if (walls.length && walls.every((n) => n!.line)) break;
          // An opening: posts at the sides where walls continue, a lintel above.
          solid.fixedPart = ground.fixedPart;
          solid.box(x, g0 + WALL_H - 0.35, z, x + 1, g0 + WALL_H, z + 1, lit(t.color, 0.8));
          break;
        }
        case 'vegetation':
          // Nothing grows over a cellar (T415): the hole is the cellar's.
          if (!holed && !decked && !place(code, x, y, z, h, 2)) standInTree(solid, x, y, z, h, lit(t.color), lit(TRUNK));
          break;
        case 'rock':
          if (!holed && !decked && !place(code, x, y, z, h, 1)) standInRock(solid, x, y, z, h, lit(t.color));
          break;
      }
    }
  // The works of the nets (T734): the decks with their parapets and pillars, the bores with their floor, walls, vault and portals.
  if (works) drawWorks(works, solid, src, X0, Z0, S, (code) => terrainPart.get(code) ?? 0, lit);
  // The rails of its track (T737): sleepers, rails, the blades and the stands of its switches.
  if (src.track) drawTrack(src.track, solid, src, X0, Z0, S, (code) => terrainPart.get(code) ?? 0, lit);
  // Everything of the place relative to its corner (T449): the group stands there, in double precision.
  const origin = [X0, Z0] as const;
  const out: ChunkArrays = { ground: ground.arrays(origin), instances };
  if (coverForm.length) out.cover = { forms: coverForms, form: new Uint16Array(coverForm), data: new Float32Array(coverData) };
  if (!solid.empty) out.solid = solid.arrays(origin);
  if (!water.empty) {
    const w = water.arrays(origin);
    out.water = { ...w, wave: waveAttribute(w.position, waterTop, origin), seaPhase: phaseAttribute(w.position, origin) };
  }
  if (!clearWater.empty) {
    const cw = clearWater.arrays(origin);
    out.clearWater = { ...cw, wave: waveAttribute(cw.position, waterTop, origin), seaPhase: phaseAttribute(cw.position, origin), alpha: new Float32Array(clearAlpha) };
  }
  if (!foam.empty) out.foam = foam.arrays(origin);
  return out;
}

/** A piece of track as the mesh reads it: `TrackPiece` of kernel/track.ts, plain data. */
export interface RailPiece {
  id: string;
  /** Its level of the nets (`NetLevel`): 'ground', or of a gallery 'under' and 'deep'; unsaid, the ground. */
  layer?: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  len: number;
  levels: number[];
  arc?: { ox: number; oy: number; r: number; a0: number; da: number };
  free?: true;
  /** Its two vertices: the pieces that share one go on into each other (T828). */
  from?: string;
  to?: string;
}

/**
 * The rails of a place as its mesh draws them (T737, ADR-0410; `Kernel.trackIn`, `trackDraw` of terrain.ts): the pieces of its track (the
 * straights along its sides, the arcs at its corners), those of the galleries under it (T828), and its switches, each with its branches and
 * the one it is set to, the way that one leads and whether it is the straight. `beyond`: the pieces of the places around that come near its
 * edges, never drawn here: what the slope of its own rails goes on into.
 */
export interface TrackDraw {
  pieces: RailPiece[];
  switches: Array<{ x: number; y: number; set: string; branches: string[]; lead: [number, number]; straight: boolean }>;
  beyond?: RailPiece[];
}

/** Levels a platform stands over the rails beside it (T739; `PLATFORM_RISE` of kernel/worldnet.ts). */
const PLATFORM_RISE = 1;
/** Half the gauge of the rails drawn (tiles): a track is two tiles wide, its rails well inside it. */
const RAIL_GAUGE = 0.42;
/** Half the length of a sleeper, and of the bed under the rails where they slope (tiles). */
const SLEEPER_HALF = 0.62;
const BED_HALF = 0.72;
/** Tiles between two sleepers, and along which a rail is one straight box. */
const SLEEPER_EVERY = 0.5;
/** Tiles from a switch along a branch it is not set to where its rails are open: the gap of the blades. */
const BLADE_GAP = 1.1;
/** Tiles over which the rails climb a level (T828), all of them before the higher tile: never under the ground they lie on. */
export const RAIL_RAMP = 2;

/** Whether a piece of track is of a gallery under the ground (T828). */
const buried = (p: RailPiece): boolean => p.layer === 'under' || p.layer === 'deep';
/** How many stretches a piece is drawn in: a sleeper each. */
export const stretchesOf = (p: RailPiece): number => Math.max(1, Math.round(p.len / SLEEPER_EVERY));

/** A point of a piece, `s` tiles from its first: where it is, the way it runs (a unit), the level of its track (`pointAt` of kernel/track.ts). */
export function railPoint(p: RailPiece, s: number): { x: number; z: number; tx: number; tz: number; level: number } {
  const u = Math.min(p.len, Math.max(0, s));
  const level = p.levels.length === 1 ? p.levels[0]! : p.levels[Math.min(p.levels.length - 1, Math.floor(u))]!;
  if (!p.arc) {
    const tx = (p.x1 - p.x0) / p.len, tz = (p.y1 - p.y0) / p.len;
    return { x: p.x0 + tx * u, z: p.y0 + tz * u, tx, tz, level };
  }
  const a = p.arc.a0 + (p.arc.da * u) / p.len, turn = Math.sign(p.arc.da);
  return { x: p.arc.ox + p.arc.r * Math.cos(a), z: p.arc.oy + p.arc.r * Math.sin(a), tx: -turn * Math.sin(a), tz: turn * Math.cos(a), level };
}

/**
 * The heights of the rails (T828), pure: of each piece, the floor under the middle of each of its stretches (`floor`, undefined where nothing
 * is drawn) and the height of the rails at the ends of its stretches (`at`, one more). Level where the floors are; where a floor lies higher the
 * rails climb to it over `RAIL_RAMP` tiles a level before it, along the track and through its vertices into the next pieces, whatever place
 * they are of: two stretches side by side share the height between them, and so do two pieces at their vertex. Never under a floor.
 */
export function railHeights(pieces: readonly RailPiece[], lie: (p: RailPiece, x: number, z: number, level: number) => number | undefined): Map<string, { floor: Array<number | undefined>; at: number[] }> {
  const fall = LEVEL / RAIL_RAMP;
  const out = new Map<string, { floor: Array<number | undefined>; at: number[] }>();
  const vertices = new Map<string, number>();
  const raise = (key: string | undefined, y: number) => {
    if (key !== undefined && y > (vertices.get(key) ?? -Infinity)) vertices.set(key, y);
  };
  for (const p of pieces) {
    const n = stretchesOf(p), one = p.len / n;
    const floor: Array<number | undefined> = [];
    for (let i = 0; i < n; i++) {
      const m = railPoint(p, (i + 0.5) * one);
      floor.push(lie(p, m.x, m.z, m.level));
    }
    // The height at the end of a stretch: of the floors before it and after it, each less what the rails fall on the way.
    const at: number[] = [];
    for (let e = 0; e <= n; e++) {
      let y = -Infinity;
      for (let i = 0; i < n; i++) {
        const f = floor[i], d = (i < e ? e - 1 - i : i - e) * one;
        if (f !== undefined && d < RAIL_RAMP) y = Math.max(y, f - d * fall);
      }
      at.push(y);
    }
    out.set(p.id, { floor, at });
    raise(p.from, at[0]!);
    raise(p.to, at[n]!);
  }
  // Through the vertices: a piece shorter than a ramp hands on what comes from beyond it.
  for (let hop = 0; hop < 3; hop++)
    for (const p of pieces) {
      if (p.len >= RAIL_RAMP) continue;
      const a = p.from === undefined ? undefined : vertices.get(p.from), b = p.to === undefined ? undefined : vertices.get(p.to);
      if (a !== undefined) raise(p.to, a - p.len * fall);
      if (b !== undefined) raise(p.from, b - p.len * fall);
    }
  for (const p of pieces) {
    const { at } = out.get(p.id)!;
    const n = at.length - 1, one = p.len / n;
    const a = (p.from === undefined ? undefined : vertices.get(p.from)) ?? -Infinity, b = (p.to === undefined ? undefined : vertices.get(p.to)) ?? -Infinity;
    for (let e = 0; e <= n; e++) {
      if (e * one < RAIL_RAMP) at[e] = Math.max(at[e]!, a - e * one * fall);
      if ((n - e) * one < RAIL_RAMP) at[e] = Math.max(at[e]!, b - (n - e) * one * fall);
    }
  }
  return out;
}

/**
 * Whether a tile of a gallery has the rails of a piece of track over it (T828): the pieces under the ground draw them, along their straights
 * and round their arcs, and the tile draws none of its own (`drawUnder`).
 */
function railsOver(track: TrackDraw | undefined, x: number, z: number, level: number): boolean {
  return !!track?.pieces.some((p) => {
    if (!buried(p) || !p.levels.some((l) => Math.abs(l - level) <= STEP)) return false;
    const cx = x + 0.5, cz = z + 0.5;
    let s: number;
    if (!p.arc) s = ((cx - p.x0) * (p.x1 - p.x0) + (cz - p.y0) * (p.y1 - p.y0)) / p.len;
    else {
      let rel = Math.atan2(cz - p.arc.oy, cx - p.arc.ox) - p.arc.a0;
      while (rel > Math.PI) rel -= 2 * Math.PI;
      while (rel <= -Math.PI) rel += 2 * Math.PI;
      s = (rel / p.arc.da) * p.len;
    }
    if (s < -0.5 || s > p.len + 0.5) return false;
    const at = railPoint(p, s);
    return Math.hypot(cx - at.x, cz - at.z) <= 1;
  });
}

/**
 * The rails of a place (T737, ADR-0410), into the mesh of its solid things: along every piece of its track a sleeper every half tile and
 * the two rails over them, on the straights and round the arcs (a quarter of a circle: never an elbow); at a switch the rails of the
 * branches it is not set to are open on their first tile (its blades lie the other way), and beside it its stand: a post with a board
 * that points the way the switch leads, white for the straight and yellow for a branch that turns off. Every half tile of a piece is drawn
 * by the place its middle lies in (a track runs on the border of two places, an arc through four): once, whoever has the piece. Where the
 * track climbs a level its rails and sleepers slope to it (`railHeights`, T828), on a bed as wide as they are that fills what is under them.
 * On a deck the rails lie on its walkway, in the tunnel of a seat of the ground on the floor of its bore (T851). The track of a gallery of the
 * nets (T828: the underground railway) lies on the floor of its own, where there is one: the cut of who stands in either opens it.
 */
function drawTrack(track: TrackDraw, b: MeshBuilder, src: ChunkSource, X0: number, Z0: number, S: number, partOf: (code: string) => number, lit: (c: string | undefined, k?: number) => number[]): void {
  const steel = lit(STEEL), wood = lit(SLEEPER), iron = lit(IRON), white = lit(FENCE_WHITE), yellow = lit(PLATFORM_EDGE);
  const mine = (x: number, z: number) => x >= X0 && z >= Z0 && x < X0 + S && z < Z0 + S;
  const at = railPoint;
  /** The height the rails lie at over a point of a piece: on the ground of its tile, on the walkway of a deck, on the floor of a bore. */
  const lie = (x: number, z: number, level: number): number | undefined => {
    const cx = Math.floor(x), cz = Math.floor(z);
    const code = src.tileAt(cx, cz);
    if (code === undefined) return undefined;
    const g = src.groundAt(cx, cz) + groundY(src.terrain(code));
    if (level === NO_LEVEL || Math.abs(level * LEVEL - g) <= STEP * LEVEL) return g;
    // In the covered dig of a line of the ground (T851) on the floor of its bore: the cut of who stands in the tunnel shows it.
    const bore = src.works?.bore(cx, cz);
    return bore !== undefined && Math.abs(bore - level) <= STEP ? bore * LEVEL : level * LEVEL;
  };
  /** Whether a tile has a deck or a bore of a seat of the ground: what the rails lie on there is paved by the seat, not by the ground. */
  const offGround = (cx: number, cz: number): boolean => src.works?.deck(cx, cz) !== undefined || src.works?.bore(cx, cz) !== undefined;
  /** The floor of the gallery a piece under the ground runs in at a point (T828): undefined where none is dug (a seat of the ground took its place). */
  const boreFloor = (x: number, z: number, level: number): number | undefined => {
    const u = src.works?.under?.(Math.floor(x), Math.floor(z));
    for (const [f, kind] of [[u?.lower, u?.lowerKind], [u?.upper, u?.upperKind]] as const) if (f !== undefined && kind === 'track' && Math.abs(f - level) <= STEP) return f * LEVEL;
    return undefined;
  };
  const heights = railHeights(track.beyond?.length ? [...track.pieces, ...track.beyond] : track.pieces, (p, x, z, level) => (buried(p) ? boreFloor(x, z, level) : lie(x, z, level)));
  /**
   * A flat bar from a point to another, `w` wide, from y0 to y1: its top and its two long flanks. It may slope (T828): `rise`, how much higher
   * it is at its far end; `bank`, how much higher at its right flank than at its left one, both about the heights said.
   */
  const bar = (ax: number, az: number, bx: number, bz: number, w: number, y0: number, y1: number, rgb: number[], rise = 0, bank = 0) => {
    const dx = bx - ax, dz = bz - az, n = Math.hypot(dx, dz);
    if (n < 1e-9) return;
    const px = (-dz / n) * (w / 2), pz = (dx / n) * (w / 2);
    // The four corners: at the first point on the left and on the right, at the last.
    const al = -(rise + bank) / 2, ar = (bank - rise) / 2, bl = (rise - bank) / 2, br = (rise + bank) / 2;
    const up = rise || bank ? [(-dx / n) * (rise / n) - ((2 * px) / w) * (bank / w), 1, (-dz / n) * (rise / n) - ((2 * pz) / w) * (bank / w)] : [0, 1, 0];
    b.quad([ax - px, y1 + al, az - pz], [ax + px, y1 + ar, az + pz], [bx + px, y1 + br, bz + pz], [bx - px, y1 + bl, bz - pz], up, rgb.map((v) => v * 1.08));
    b.quad([ax + px, y0 + ar, az + pz], [bx + px, y0 + br, bz + pz], [bx + px, y1 + br, bz + pz], [ax + px, y1 + ar, az + pz], [px, 0, pz], rgb, true);
    b.quad([bx - px, y0 + bl, bz - pz], [ax - px, y0 + al, az - pz], [ax - px, y1 + al, az - pz], [bx - px, y1 + bl, bz - pz], [-px, 0, -pz], rgb.map((v) => v * 0.9), true);
  };
  /** The bed under a stretch that slopes (T828): from its floor up to the sleepers, in the colour of what it lies on. */
  const bed = (p: RailPiece, s0: number, s1: number, floor: number, y0: number, y1: number, code: string | undefined) => {
    const a = at(p, s0), e = at(p, s1);
    const rgb = lit(code === undefined ? TUNNEL_BED : src.terrain(code)?.color, 0.97);
    const [al, ar, el, er] = [[a, -BED_HALF], [a, BED_HALF], [e, -BED_HALF], [e, BED_HALF]].map(([q, hand]) => {
      const t = q as ReturnType<typeof railPoint>, h = hand as number;
      return [t.x - t.tz * h, t.z + t.tx * h] as const;
    }) as [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]];
    b.fixedPart = code === undefined ? UNDER_PART : partOf(code);
    b.quad([al[0], y0, al[1]], [ar[0], y0, ar[1]], [er[0], y1, er[1]], [el[0], y1, el[1]], [(-a.tx * (y1 - y0)) / (s1 - s0), 1, (-a.tz * (y1 - y0)) / (s1 - s0)], rgb);
    b.quad([ar[0], floor, ar[1]], [er[0], floor, er[1]], [er[0], y1, er[1]], [ar[0], y0, ar[1]], [-a.tz, 0, a.tx], rgb.map((v) => v * 0.85), true);
    b.quad([el[0], floor, el[1]], [al[0], floor, al[1]], [al[0], y0, al[1]], [el[0], y1, el[1]], [a.tz, 0, -a.tx], rgb.map((v) => v * 0.8), true);
    b.fixedPart = UNDER_PART;
  };
  // The branches a switch is not set to, each with where the switch is: their rails are open beside it.
  const open = new Map<string, Array<[number, number]>>();
  for (const sw of track.switches) for (const id of sw.branches) if (id !== sw.set) (open.get(id) ?? open.set(id, []).get(id)!).push([sw.x, sw.y]);
  b.fixedPart = UNDER_PART;
  for (const p of track.pieces) {
    const n = stretchesOf(p);
    const gaps = open.get(p.id);
    const high = heights.get(p.id)!;
    for (let i = 0; i < n; i++) {
      const s0 = (i * p.len) / n, s1 = ((i + 1) * p.len) / n;
      const m = at(p, (s0 + s1) / 2);
      if (!mine(m.x, m.z)) continue;
      const floor = high.floor[i];
      if (floor === undefined) continue;
      const y0 = high.at[i]!, y1 = high.at[i + 1]!, y = (y0 + y1) / 2, rise = y1 - y0;
      if (y0 > floor + 1e-6 || y1 > floor + 1e-6) bed(p, s0, s1, floor, y0, y1, buried(p) ? undefined : (offGround(Math.floor(m.x), Math.floor(m.z)) ? src.works!.top(Math.floor(m.x), Math.floor(m.z)) : undefined) ?? src.tileAt(Math.floor(m.x), Math.floor(m.z)));
      const nx = -m.tz, nz = m.tx;
      // The sleeper across the track, then the two rails over it, from one end of the stretch to the other.
      bar(m.x - nx * SLEEPER_HALF, m.z - nz * SLEEPER_HALF, m.x + nx * SLEEPER_HALF, m.z + nz * SLEEPER_HALF, 0.2, y, y + 0.035, wood, 0, (-rise * 0.2) / (s1 - s0) || 0);
      if (gaps?.some(([gx, gz]) => Math.hypot(m.x - gx, m.z - gz) < BLADE_GAP)) continue;
      const a0 = at(p, s0), a1 = at(p, s1);
      for (const hand of [-RAIL_GAUGE, RAIL_GAUGE]) bar(a0.x - a0.tz * hand, a0.z + a0.tx * hand, a1.x - a1.tz * hand, a1.z + a1.tx * hand, 0.09, y + 0.035, y + 0.09, steel, rise);
    }
  }
  // The edge of a platform (T739): along a straight whose tile beside the rails stands a level over them (`PLATFORM_RISE`), a line of yellow
  // on its rim. Drawn by the place the tile lies in.
  for (const p of track.pieces) {
    // No platform beside an arc, nor along a way of the field (T744): the stops of a line are on the borders beside the nodes.
    if (p.arc || p.free || buried(p)) continue;
    const n = Math.max(1, Math.round(p.len));
    for (let i = 0; i < n; i++) {
      const m = at(p, i + 0.5);
      const nx = -m.tz, nz = m.tx;
      const rail = lie(m.x + nx * 0.5, m.z + nz * 0.5, m.level);
      if (rail === undefined || src.works?.bore(Math.floor(m.x + nx * 0.5), Math.floor(m.z + nz * 0.5)) !== undefined) continue;
      for (const hand of [-1, 1]) {
        const x = m.x + nx * 1.5 * hand, z = m.z + nz * 1.5 * hand;
        if (!mine(x, z)) continue;
        const code = src.tileAt(Math.floor(x), Math.floor(z));
        if (code === undefined) continue;
        const g = src.groundAt(Math.floor(x), Math.floor(z)), under = src.groundAt(Math.floor(m.x + nx * 0.5 * hand), Math.floor(m.z + nz * 0.5 * hand));
        if (Math.abs(g - under - PLATFORM_RISE * LEVEL) > 0.02) continue;
        const y = g + groundY(src.terrain(code));
        const ex = m.x + nx * 1.1 * hand, ez = m.z + nz * 1.1 * hand;
        bar(ex - m.tx * 0.5, ez - m.tz * 0.5, ex + m.tx * 0.5, ez + m.tz * 0.5, 0.12, y, y + 0.012, yellow);
      }
    }
  }
  // The stand of every switch: on the side its first arc does not turn to, a post and its board along the way the switch leads.
  for (const sw of track.switches) {
    const stem = track.pieces.find((p) => !p.arc && !buried(p) && ((p.x0 === sw.x && p.y0 === sw.y) || (p.x1 === sw.x && p.y1 === sw.y)));
    const alongX = stem ? stem.y0 === stem.y1 : true;
    const arc = sw.branches.map((id) => track.pieces.find((p) => p.id === id)).find((p) => p?.arc);
    const toArc = arc?.arc ? (alongX ? Math.sign(arc.arc.oy - sw.y) : Math.sign(arc.arc.ox - sw.x)) : -1;
    const px = alongX ? sw.x : sw.x - toArc * 1.4, pz = alongX ? sw.y - toArc * 1.4 : sw.y;
    if (!mine(px, pz)) continue;
    const code = src.tileAt(Math.floor(px), Math.floor(pz));
    if (code === undefined) continue;
    const y = src.groundAt(Math.floor(px), Math.floor(pz)) + groundY(src.terrain(code));
    b.box(px - 0.07, y, pz - 0.07, px + 0.07, y + 0.75, pz + 0.07, iron);
    const [lx, lz] = sw.lead;
    const rgb = sw.straight ? white : yellow;
    if (Math.abs(lx) >= Math.abs(lz)) b.box(px + (lx > 0 ? 0 : -0.5), y + 0.55, pz - 0.04, px + (lx > 0 ? 0.5 : 0), y + 0.75, pz + 0.04, rgb);
    else b.box(px - 0.04, y + 0.55, pz + (lz > 0 ? 0 : -0.5), px + 0.04, y + 0.75, pz + (lz > 0 ? 0.5 : 0), rgb);
  }
  b.fixedPart = undefined;
}

/**
 * The works of the nets on a place (T734, ADR-0400, `seatworks.ts`), into the mesh of its solid things: a deck's walkway in the terrain it is
 * paved with, its slab, its parapets along the edges that are not of its seat, its pillars down to the ground; a bore's floor, its walls where
 * it meets the earth, its vault, and the frame of its portals where it opens on the seat on the ground. Under the ground a bore is in the
 * earth's column: only the cut of who stands in it opens it (render/terrain.ts, `buildCut`).
 */
function drawWorks(works: WorksReads, b: MeshBuilder, src: ChunkSource, X0: number, Z0: number, S: number, partOf: (code: string) => number, lit: (c: string | undefined, k?: number) => number[]): void {
  const stone = lit(MASONRY), dark = lit(MASONRY, 0.78), vault = lit(VAULT);
  const near = STEP * LEVEL + 1e-6;
  const edgeOf = (x: number, z: number, dx: number, dz: number) => ({ p: dx === 1 ? x + 1 : dx === -1 ? x : dz === 1 ? z + 1 : z, a: dx ? z : x, e: dx ? z + 1 : x + 1 });
  /** A thin box along an edge of a tile, inside it (`inward`) or outside it, from y0 to y1, `t` deep. */
  const edgeBox = (x: number, z: number, dx: number, dz: number, y0: number, y1: number, t: number, rgb: number[], inward = true, from = 0, to = 1) => {
    const d0 = inward ? -t : 0, d1 = inward ? 0 : t;
    if (dx === 1) b.box(x + 1 + d0, y0, z + from, x + 1 + d1, y1, z + to, rgb);
    else if (dx === -1) b.box(x - d1, y0, z + from, x - d0, y1, z + to, rgb);
    else if (dz === 1) b.box(x + from, y0, z + 1 + d0, x + to, y1, z + 1 + d1, rgb);
    else b.box(x + from, y0, z - d1, x + to, y1, z - d0, rgb);
  };
  const red = lit(FENCE_RED), white = lit(FENCE_WHITE), post = lit(FENCE_POST);
  for (let r = 0; r < S; r++)
    for (let c = 0; c < S; c++) {
      const x = X0 + c, z = Z0 + r;
      // A fence of a works site (T733): two posts and a striped board across the tile, along the line of the fences beside it.
      if (works.fence?.(x, z)) {
        const g = src.groundAt(x, z);
        b.fixedPart = MASONRY_PART;
        const alongZ = (works.fence(x, z - 1) || works.fence(x, z + 1)) && !(works.fence(x - 1, z) || works.fence(x + 1, z));
        const m = 0.5 - FENCE_T / 2, y0 = g + 0.3, y1 = g + FENCE_H - 0.08;
        for (let k = 0; k < 4; k++) {
          const rgb = (k + ((x + z) & 1)) % 2 ? white : red;
          if (alongZ) b.box(x + m, y0, z + k / 4, x + m + FENCE_T, y1, z + (k + 1) / 4, rgb);
          else b.box(x + k / 4, y0, z + m, x + (k + 1) / 4, y1, z + m + FENCE_T, rgb);
        }
        const p = (1 - FENCE_POST_W) / 2;
        for (const e of [0.04, 0.96 - FENCE_POST_W]) {
          if (alongZ) b.box(x + p, g, z + e, x + p + FENCE_POST_W, g + FENCE_H, z + e + FENCE_POST_W, post);
          else b.box(x + e, g, z + p, x + e + FENCE_POST_W, g + FENCE_H, z + p + FENCE_POST_W, post);
        }
      }
      const under = works.under?.(x, z);
      if (under) drawUnder(works, under, b, src, x, z, lit, stone, edgeBox);
      // A span of a net over the ground (T740): a tube along the tile, joined to the spans beside it; a mast: a post with its arm to the span.
      const span = works.span?.(x, z), mast = works.mast?.(x, z);
      if (span !== undefined || mast !== undefined) {
        const iron = lit(src.terrain(works.top(x, z) ?? '')?.color ?? IRON, 0.96 + (hash32(x, z, 83) % 5) / 100);
        b.fixedPart = MASONRY_PART;
        if (span !== undefined) {
          const y0 = span * LEVEL, y1 = y0 + SPAN_H, m = (1 - SPAN_W) / 2;
          b.box(x + m, y0, z + m, x + 1 - m, y1, z + 1 - m, iron);
          for (const [dx, dz] of SIDES) {
            const o = works.span?.(x + dx, z + dz);
            if (o === undefined || Math.abs(o - span) > STEP) continue;
            // Half the way to the span beside it, at the lower of the two: the joints meet at the edge.
            const lo = Math.min(o, span) * LEVEL;
            if (dx) b.box(dx > 0 ? x + 1 - m : x, lo, z + m, dx > 0 ? x + 1 : x + m, lo + SPAN_H, z + 1 - m, iron);
            else b.box(x + m, lo, dz > 0 ? z + 1 - m : z, x + 1 - m, lo + SPAN_H, dz > 0 ? z + 1 : z + m, iron);
          }
        }
        if (mast !== undefined) {
          const g = src.groundAt(x, z), top = mast * LEVEL + SPAN_H, m = (1 - MAST_W) / 2;
          if (top > g) b.box(x + m, g, z + m, x + 1 - m, top, z + 1 - m, iron);
          // Its arm, to the nearest span in a straight line (the kerb is a few tiles off the border the span runs on).
          if (span === undefined)
            for (const [dx, dz] of SIDES) {
              let d = 1;
              while (d <= 8 && works.span?.(x + dx * d, z + dz * d) === undefined) d++;
              if (d > 8) continue;
              const y0 = mast * LEVEL + SPAN_H - ARM_T, y1 = mast * LEVEL + SPAN_H;
              if (dx) b.box(dx > 0 ? x + 0.5 : x + 0.5 - d, y0, z + 0.5 - ARM_T / 2, dx > 0 ? x + 0.5 + d : x + 0.5, y1, z + 0.5 + ARM_T / 2, iron);
              else b.box(x + 0.5 - ARM_T / 2, y0, dz > 0 ? z + 0.5 : z + 0.5 - d, x + 0.5 + ARM_T / 2, y1, dz > 0 ? z + 0.5 + d : z + 0.5, iron);
              break;
            }
        }
      }
      const deck = works.deck(x, z), bore = works.bore(x, z);
      const code = works.top(x, z) ?? '';
      const pave = lit(src.terrain(code)?.color ?? MASONRY, 0.96 + (hash32(x, z, 79) % 7) / 100);
      if (deck !== undefined) {
        const yTop = deck * LEVEL, yBot = yTop - DECK_THICK * LEVEL;
        b.fixedPart = partOf(code);
        b.quad([x, yTop, z], [x, yTop, z + 1], [x + 1, yTop, z + 1], [x + 1, yTop, z], [0, 1, 0], pave);
        b.fixedPart = MASONRY_PART;
        b.quad([x, yBot, z], [x + 1, yBot, z], [x + 1, yBot, z + 1], [x, yBot, z + 1], [0, -1, 0], dark, true);
        for (const [dx, dz] of SIDES) {
          const nx = x + dx, nz = z + dz;
          const { p, a, e } = edgeOf(x, z, dx, dz);
          const nd = works.deck(nx, nz);
          if (nd !== undefined && Math.abs(nd - deck) <= STEP) {
            // Two decks side by side: the faces of this slab beyond the other's.
            const nTop = nd * LEVEL, nBot = nTop - DECK_THICK * LEVEL;
            if (nTop < yTop) sideQuad(b, dx, dz, p, a, e, yTop, Math.max(nTop, yBot), stone);
            if (nBot > yBot) sideQuad(b, dx, dz, p, a, e, Math.min(nBot, yTop), yBot, dark);
            continue;
          }
          const g = src.groundAt(nx, nz);
          if (works.seat(nx, nz) && Math.abs(g - yTop) <= near) {
            // Its end on the seat on the ground: the slab where the ground there lies lower.
            if (g < yTop) sideQuad(b, dx, dz, p, a, e, yTop, Math.max(g, yBot), stone);
            continue;
          }
          // Its edge: the slab, and the parapet over it.
          sideQuad(b, dx, dz, p, a, e, yTop, yBot, stone);
          edgeBox(x, z, dx, dz, yTop, yTop + PARAPET_LEVELS * LEVEL, PARAPET_T, stone);
        }
        if (works.pillar(x, z)) {
          const g = src.groundAt(x, z);
          const m = (1 - PILLAR_W) / 2;
          if (yBot > g) b.box(x + m, g, z + m, x + 1 - m, yBot, z + 1 - m, stone);
        }
      }
      if (bore !== undefined) {
        const yF = bore * LEVEL, yC = (bore + BORE_CLEAR) * LEVEL;
        b.fixedPart = partOf(code);
        b.quad([x, yF, z], [x, yF, z + 1], [x + 1, yF, z + 1], [x + 1, yF, z], [0, 1, 0], pave);
        b.fixedPart = MASONRY_PART;
        b.quad([x, yC, z], [x + 1, yC, z], [x + 1, yC, z + 1], [x, yC, z + 1], [0, -1, 0], vault, true);
        for (const [dx, dz] of SIDES) {
          const nx = x + dx, nz = z + dz;
          const { p, a, e } = edgeOf(x, z, dx, dz);
          const nb = works.bore(nx, nz);
          if (nb !== undefined && Math.abs(nb - bore) <= STEP) {
            // Two tiles of a bore: the step of the floor and of the vault, faced towards the one beyond.
            if (nb * LEVEL < yF) sideQuad(b, dx, dz, p, a, e, yF, nb * LEVEL, pave.map((v) => v * 0.8));
            if ((nb + BORE_CLEAR) * LEVEL > yC) sideQuad(b, dx, dz, p, a, e, (nb + BORE_CLEAR) * LEVEL, yC, vault);
            continue;
          }
          const g = src.groundAt(nx, nz);
          if (works.seat(nx, nz) && Math.abs(g - yF) <= near) {
            // A portal: the lintel over the opening, a post where the opening ends.
            edgeBox(x, z, dx, dz, yC, yC + 0.3, FRAME_T, stone, false);
            const along: Array<[number, number, number, number]> = dx ? [[0, -1, 0, FRAME_T], [0, 1, 1 - FRAME_T, 1]] : [[-1, 0, 0, FRAME_T], [1, 0, 1 - FRAME_T, 1]];
            for (const [ax, az, from, to] of along) if (works.bore(x + ax, z + az) === undefined) edgeBox(x, z, dx, dz, yF, yC, FRAME_T, stone, false, from, to);
            continue;
          }
          // The wall of the bore, faced inwards.
          sideQuad(b, -dx, -dz, p, a, e, yC, yF, vault);
        }
      }
    }
  b.fixedPart = undefined;
}

/**
 * The nets under the ground at a tile (T735, ADR-0404, `netunder.ts`), into the mesh of the solid things of its place: of each of its bores
 * the floor in the colour of what it is (the gutter of a sewer, the bed of a tunnel, whose rails are `drawTrack`'s, the line at the edge of a platform, the
 * two treads of a step of a stair), the walls where the tile beside it has no floor within a step, the vault; where it opens on the pit of a
 * mouth, the lintel over the opening. Of a pit, the parapet at the level of the street on the sides one does not step over. Of a manhole,
 * the cover in the street and the rungs down to the floor of its gallery. Under the ground all of it is in the earth's column: only the
 * cut of who stands in it opens it (render/terrain.ts, `buildCut`).
 */
function drawUnder(
  works: WorksReads,
  u: UnderAt,
  b: MeshBuilder,
  src: ChunkSource,
  x: number,
  z: number,
  lit: (c: string | undefined, k?: number) => number[],
  stone: number[],
  edgeBox: (x: number, z: number, dx: number, dz: number, y0: number, y1: number, t: number, rgb: number[], inward?: boolean, from?: number, to?: number) => void,
): void {
  const near = STEP * LEVEL + 1e-6;
  const at = (nx: number, nz: number) => works.under?.(nx, nz);
  /** The floors of a tile a body in a bore beside it may step on (tiles): its bores, its pit. */
  // The floors of a delve (T736) are bores as the nets' are: `deeper`, its floors under the tile.
  const floorsOf = (n: UnderAt | undefined): number[] => (n ? [n.upper, n.lower, n.pit, ...(n.deeper ?? []).map((d) => d[0])].filter((v): v is number => v !== undefined).map((v) => v * LEVEL) : []);
  const kindOf = (n: UnderAt | undefined, yF: number): UnderKind | 'pit' | undefined => {
    if (!n) return undefined;
    if (n.upper !== undefined && Math.abs(n.upper * LEVEL - yF) <= near) return n.upperKind;
    if (n.lower !== undefined && Math.abs(n.lower * LEVEL - yF) <= near) return n.lowerKind;
    const d = n.deeper?.find((x) => Math.abs(x[0] * LEVEL - yF) <= near);
    if (d) return d[1];
    return n.pit !== undefined && Math.abs(n.pit * LEVEL - yF) <= near ? 'pit' : undefined;
  };
  /** Whether a tile is the foot of a shaft whose rungs go up to a floor at `yF` (T736): its hole in that floor, a rim and no wall. */
  const shaftHole = (n: UnderAt | undefined, yF: number): boolean => n?.shaft !== undefined && Math.abs(n.shaft * LEVEL - yF) <= near;
  const shade = 0.96 + (hash32(x, z, 83) % 7) / 100;
  const steel = lit(STEEL), wood = lit(SLEEPER);
  b.fixedPart = UNDER_PART;
  const bore = (level: number, kind: UnderKind) => {
    const yF = level * LEVEL, yC = (level + BORE_CLEAR) * LEVEL;
    const look = UNDER_LOOK[kind];
    const floor = lit(look.floor, shade), wall = lit(look.wall), vault = lit(look.wall, 0.68);
    // What lies beside it on each side: a floor within a step (open), or the earth (a wall).
    const sides = SIDES.map(([dx, dz]) => {
      const n = at(x + dx, z + dz);
      const f = floorsOf(n).filter((v) => Math.abs(v - yF) <= near).sort((p, q) => Math.abs(p - yF) - Math.abs(q - yF))[0];
      return { dx, dz, n, f, kind: f === undefined ? undefined : kindOf(n, f) };
    });
    if (kind === 'stair') {
      // Two treads: the half toward the step above at its floor, the half toward the step below a level lower.
      // It goes on down away from the step above (T851): the last one stands beside a platform too, and turned to it left a hole behind its lower tread.
      const above = sides.find((s) => s.f !== undefined && s.f > yF + 1e-6), lower = sides.filter((s) => s.f !== undefined && s.f < yF - 1e-6);
      const down = lower.find((s) => above && s.dx === -above.dx && s.dz === -above.dz) ?? lower[0];
      if (!down) b.box(x, yF - 0.5, z, x + 1, yF, z + 1, floor);
      else {
        const [hx, hz] = [down.dx, down.dz];
        const hi: [number, number, number, number] = [hx > 0 ? x : hx < 0 ? x + 0.5 : x, hz > 0 ? z : hz < 0 ? z + 0.5 : z, hx > 0 ? x + 0.5 : hx < 0 ? x + 1 : x + 1, hz > 0 ? z + 0.5 : hz < 0 ? z + 1 : z + 1];
        const lo: [number, number, number, number] = [hx > 0 ? x + 0.5 : x, hz > 0 ? z + 0.5 : z, hx < 0 ? x + 0.5 : x + 1, hz < 0 ? z + 0.5 : z + 1];
        b.box(hi[0], yF - 0.5, hi[1], hi[2], yF, hi[3], floor);
        b.box(lo[0], yF - 0.5, lo[1], lo[2], yF - LEVEL, lo[3], floor);
      }
    } else b.quad([x, yF, z], [x, yF, z + 1], [x + 1, yF, z + 1], [x + 1, yF, z], [0, 1, 0], floor);
    // The foot of a shaft of a delve (T736): no vault, the shaft goes up to the floor over it.
    const top = kind === 'shaft' && u.shaft !== undefined && u.shaft * LEVEL > yC ? u.shaft * LEVEL : undefined;
    if (top === undefined) b.quad([x, yC, z], [x + 1, yC, z], [x + 1, yC, z + 1], [x, yC, z + 1], [0, -1, 0], vault, true);
    let over: number | undefined;
    for (const s of sides) {
      const { dx, dz } = s;
      const p = dx === 1 ? x + 1 : dx === -1 ? x : dz === 1 ? z + 1 : z, a = dx ? z : x, e = dx ? z + 1 : x + 1;
      // The rim of a shaft's hole in this floor (T736): a low parapet, the shaft open under it.
      if (s.f === undefined && shaftHole(s.n, yF)) {
        edgeBox(x, z, dx, dz, yF, yF + 0.4, 0.07, wood, false);
        continue;
      }
      if (s.f === undefined) {
        // Behind the lower tread of a step too, and beside a track up to the vault of its platforms, where the cut of who stands on one is (T828).
        sideQuad(b, -dx, -dz, p, a, e, kind === 'track' ? yC + PLATFORM_RISE * LEVEL : yC, kind === 'stair' ? yF - LEVEL : yF, wall);
        continue;
      }
      // Open: the riser where the floor beyond lies lower; the lintel where it opens on a pit.
      if (s.f < yF - 1e-6 && kind !== 'stair') sideQuad(b, dx, dz, p, a, e, yF, s.f, floor.map((v) => v * 0.8));
      if (s.kind === 'pit') {
        edgeBox(x, z, dx, dz, yC, yC + 0.25, FRAME_T, stone, false);
        // The riser up to a pit (T828): the ground of the pit is the place's own, and nobody else draws it from here.
        if (s.f > yF + 1e-6) sideQuad(b, -dx, -dz, p, a, e, s.f, yF, floor.map((v) => v * 0.8));
      }
      // A higher vault beside it (a platform's, a floor a level up) goes on over this one (T828) and lets no light in between the two. Never the
      // face between them: under the cut of who stands on the higher floor it would be a strip across the lower one, over the rails.
      else if (s.f + BORE_CLEAR * LEVEL > yC + 1e-6) over = Math.max(over ?? -Infinity, s.f + BORE_CLEAR * LEVEL);
    }
    if (over !== undefined) b.quad([x, over, z], [x + 1, over, z], [x + 1, over, z + 1], [x, over, z + 1], [0, -1, 0], vault, true);
    const lifted = yF + 0.012;
    if (kind === 'gallery' || kind === 'link' || kind === 'spur') {
      // The gutter: along the side where the gallery goes on across (its other half), not where it runs on.
      const water = lit(SEWER_WATER);
      const wet = (k: number) => sides[k].f !== undefined && sides[k].kind !== 'pit' && sides[k].kind !== 'stair' && sides[k].kind !== 'platform' && sides[k].kind !== 'track';
      SIDES.forEach(([dx, dz], k) => {
        const o = SIDES.findIndex(([ox, oz]) => ox === -dx && oz === -dz);
        if (!wet(k) || wet(o)) return;
        const w = 0.3;
        const [x0, x1] = dx > 0 ? [x + 1 - w, x + 1] : dx < 0 ? [x, x + w] : [x, x + 1], [z0, z1] = dz > 0 ? [z + 1 - w, z + 1] : dz < 0 ? [z, z + w] : [z, z + 1];
        b.quad([x0, lifted, z0], [x0, lifted, z1], [x1, lifted, z1], [x1, lifted, z0], [0, 1, 0], water);
      });
    }
    if (kind === 'track' && !railsOver(src.track, x, z, level)) {
      // No piece of track runs over it (a section whose rails are not astride its border): a rail through the middle of the tile and two sleepers across it, the way the track runs (both ways where two lines cross).
      const is = (k: number) => sides[k].kind === 'track';
      const [e0, s0, w0, n0] = [SIDES.findIndex(([dx]) => dx === 1), SIDES.findIndex(([, dz]) => dz === 1), SIDES.findIndex(([dx]) => dx === -1), SIDES.findIndex(([, dz]) => dz === -1)];
      const bothX = is(e0) && is(w0), bothZ = is(s0) && is(n0);
      const runX = bothX || ((is(e0) || is(w0)) && !bothZ), runZ = bothZ || ((is(s0) || is(n0)) && !bothX);
      if (runX) {
        for (const o of [0.15, 0.65]) b.box(x + o, yF, z, x + o + 0.18, yF + 0.04, z + 1, wood);
        b.box(x, yF + 0.04, z + 0.46, x + 1, yF + 0.1, z + 0.54, steel);
      }
      if (runZ) {
        for (const o of [0.15, 0.65]) b.box(x, yF, z + o, x + 1, yF + 0.04, z + o + 0.18, wood);
        b.box(x + 0.46, yF + 0.04, z, x + 0.54, yF + 0.1, z + 1, steel);
      }
    }
    if (kind === 'platform') {
      // The line along the edge, where the track lies beside it.
      const line = lit(PLATFORM_EDGE);
      SIDES.forEach(([dx, dz], k) => {
        if (sides[k].kind !== 'track') return;
        const w = 0.14;
        const [x0, x1] = dx > 0 ? [x + 1 - w, x + 1] : dx < 0 ? [x, x + w] : [x, x + 1], [z0, z1] = dz > 0 ? [z + 1 - w, z + 1] : dz < 0 ? [z, z + w] : [z, z + 1];
        b.quad([x0, lifted, z0], [x0, lifted, z1], [x1, lifted, z1], [x1, lifted, z0], [0, 1, 0], line);
      });
    }
    if (top !== undefined) {
      // The shaft of a delve (T736): its walls from its vault up to the floor over it, and over that where that floor is not dug; the ceiling
      // of the floor over it; the ladder in its middle, from its floor up past the floor over it.
      const yTC = top + BORE_CLEAR * LEVEL;
      for (const [dx, dz] of SIDES) {
        const p = dx === 1 ? x + 1 : dx === -1 ? x : dz === 1 ? z + 1 : z, a = dx ? z : x, e = dx ? z + 1 : x + 1;
        sideQuad(b, -dx, -dz, p, a, e, top, yC, wall);
        if (!floorsOf(at(x + dx, z + dz)).some((v) => Math.abs(v - top) <= near)) sideQuad(b, -dx, -dz, p, a, e, yTC, top, wall);
      }
      b.quad([x, yTC, z], [x + 1, yTC, z], [x + 1, yTC, z + 1], [x, yTC, z + 1], [0, -1, 0], vault, true);
      const rail = lit(LADDER_WOOD);
      for (const o of [0.3, 0.66]) b.box(x + o, yF, z + 0.47, x + o + 0.05, top + 0.5, z + 0.53, rail);
      for (let y = yF + 0.2; y < top + 0.45; y += 0.25) b.box(x + 0.3, y, z + 0.47, x + 0.71, y + 0.04, z + 0.53, rail);
    }
    if (kind === 'adit' && (((x + z) % 2) + 2) % 2 === 0) {
      // The timber frames of a mine's gallery (T736): two posts against its walls and the cap under its vault, across the way it runs.
      const shutAt = (dx: number, dz: number) => sides.find((t) => t.dx === dx && t.dz === dz)?.f === undefined;
      const timber = lit(MINE_TIMBER);
      if (shutAt(1, 0) && shutAt(-1, 0) && !shutAt(0, 1)) {
        b.box(x, yF, z + 0.44, x + 0.09, yC - 0.1, z + 0.56, timber);
        b.box(x + 0.91, yF, z + 0.44, x + 1, yC - 0.1, z + 0.56, timber);
        b.box(x, yC - 0.14, z + 0.42, x + 1, yC, z + 0.58, timber);
      } else if (shutAt(0, 1) && shutAt(0, -1) && !shutAt(1, 0)) {
        b.box(x + 0.44, yF, z, x + 0.56, yC - 0.1, z + 0.09, timber);
        b.box(x + 0.44, yF, z + 0.91, x + 0.56, yC - 0.1, z + 1, timber);
        b.box(x + 0.42, yC - 0.14, z, x + 0.58, yC, z + 1, timber);
      }
    }
  };
  if (u.upper !== undefined) bore(u.upper, u.upperKind ?? 'gallery');
  if (u.lower !== undefined) bore(u.lower, u.lowerKind ?? 'gallery');
  // The floors of a delve under the tile (T736).
  for (const [level, kind] of u.deeper ?? []) bore(level, kind);
  const top = src.groundAt(x, z);
  if (u.pit !== undefined) {
    // The parapet round the pit, at the level of the street: on the sides one does not step over, never where the stair goes on.
    const yP = u.pit * LEVEL;
    for (const [dx, dz] of SIDES) {
      const n = at(x + dx, z + dz);
      const g = src.groundAt(x + dx, z + dz);
      if (n?.pit !== undefined || !Number.isFinite(g) || g - yP <= near) continue;
      edgeBox(x, z, dx, dz, g, g + 0.55, 0.08, stone, false);
    }
  }
  if (u.manhole && u.upper !== undefined && Number.isFinite(top)) {
    // The cover in the street, and the rungs from the floor of the gallery up to it.
    const iron = lit(COVER_IRON), rung = lit(STEEL);
    b.box(x + 0.2, top, z + 0.2, x + 0.8, top + 0.03, z + 0.8, iron);
    b.box(x + 0.27, top + 0.03, z + 0.27, x + 0.73, top + 0.045, z + 0.73, lit(COVER_IRON, 1.35));
    const yF = u.upper * LEVEL;
    for (const o of [0.3, 0.66]) b.box(x + o, yF, z + 0.47, x + o + 0.04, top, z + 0.53, rung);
    for (let y = yF + 0.2; y < top - 0.05; y += 0.25) b.box(x + 0.3, y, z + 0.47, x + 0.7, y + 0.04, z + 0.53, rung);
  }
}

// --- In a worker ------------------------------------------------------------------------------------------------------------------------

/**
 * How far beyond a place's edges its mesh reads the tiles and the ground: its banks and walls the tile beside, its foam the corners of the
 * tiles around, its waves (`seaWeight`) the corners of the tiles of its far edge, two tiles out (weighed by nothing at a vertex on the edge,
 * but read: in the window every read is the kernel's, `tests/terreno-worker.test.ts`).
 */
export const CHUNK_MARGIN = 2;

/** What a place's mesh reads, as plain data: the copy a worker makes it from (`chunkInput` in terrain.ts makes it of the kernel). */
export interface ChunkInput {
  S: number;
  cx: number;
  cy: number;
  tiles: string;
  cells: number;
  /** The palette in its order: each code with what the mesh reads of its terrain (its grain, T547; its cover, T545; its inset, T548; its line, T549). */
  palette: Array<[code: string, layer: string | undefined, color: string | undefined, grain?: GrainLook, cover?: CoverKind[], inset?: number, line?: LineKind]>;
  /** The colours lit (`rgbOf`), by colour; '' for a terrain without one. */
  rgb: Record<string, number[]>;
  /** The window of tiles around the place (`CHUNK_MARGIN` beyond its edges): its corner, its side, the codes ('' where nothing is loaded) and the ground. */
  x0: number;
  z0: number;
  w: number;
  codes: string[];
  ground: Float64Array;
  /** The holes over cellars in the window, of the place and of the four beside it: the tile of the window, how deep, the sub-cells. */
  holes: Array<[at: number, depth: number, cover: Uint8Array | undefined]>;
  /** The terrains whose models are ready (`tileForms`), and how many seeds each has (`Forms.seedsOf`, T552). */
  ready: string[];
  tileSeeds?: Array<[code: string, seeds: number]>;
  /** The programs of the covers whose seeds are all ready, with how many (T545). */
  coverSeeds?: Array<[model: string, seeds: number]>;
  /** The tiles of the place where no cover grows (`Kernel.coverMask`), 1 a tile; and the instances that became things (`uncoveredKey`). */
  bare?: Uint8Array;
  uncovered?: string[];
  /** Seabed data for true-relief worlds (T480, ADR-0259); omitted when `!hasBed`. */
  hasBed?: boolean;
  clear?: string[];
  bed?: Float64Array;
  bedTop?: string[];
  strataRows?: Uint8Array;
  strataHex?: string[][];
  /**
   * The works of the nets in the window (T734): per tile the level of a deck's walkway and of a bore's floor (`NO_LEVEL`: none), a pillar,
   * whether it is of a seat on the ground, the code they are paved with ('' none). Omitted where no seat is in the window.
   */
  works?: { deck: Int16Array; bore: Int16Array; pillar: Uint8Array; seat: Uint8Array; top: string[]; fence?: Uint8Array; span?: Int16Array; mast?: Int16Array; under?: UnderInput };
  /** The rails of the place (T737, `TrackDraw`): copied as they are. Omitted where it has none. */
  track?: TrackDraw;
}

/**
 * The nets under the ground in the window of a place (T735), per tile: the floors of the upper and of the lower bore and of the pit
 * (`NO_LEVEL`: none), what each bore is (its index in `UNDER_KINDS` plus one), where a manhole is.
 */
export interface UnderInput {
  upper: Int16Array;
  lower: Int16Array;
  pit: Int16Array;
  upperKind: Uint8Array;
  lowerKind: Uint8Array;
  manhole: Uint8Array;
  /** The floors of a delve (T736): a layer each, per tile its floor (`NO_LEVEL`: none) and what it is; the floor a shaft's rungs go up to. */
  deeper?: Array<{ level: Int16Array; kind: Uint8Array }>;
  shaft?: Int16Array;
}

/** The level of a tile no deck or no bore is on, in `ChunkInput.works`. */
export const NO_LEVEL = -32768;

/**
 * The reads of a place's mesh from its copy. Off the window it says nothing it was not given: no tile and a ground of NaN, which a test
 * (`tests/terreno-worker.test.ts`) would see as a mesh that is not the page's.
 */
export function inputSource(input: ChunkInput): ChunkSource {
  const { x0, z0, w } = input;
  const at = (x: number, z: number) => (x >= x0 && z >= z0 && x < x0 + w && z < z0 + w ? (z - z0) * w + (x - x0) : -1);
  const terrains = new Map<string, TerrainLook>(input.palette.map(([code, layer, color, , , inset, line]) => [code, { layer, color, ...(inset ? { inset } : {}), ...(line ? { line } : {}) }]));
  const grains = new Map(input.palette.flatMap(([code, , , grain]) => (grain ? [[code, grain] as const] : [])));
  const covers = new Map(input.palette.flatMap(([code, , , , cover]) => (cover?.length ? [[code, cover] as const] : [])));
  const coverSeeds = new Map(input.coverSeeds ?? []);
  const bare = input.bare;
  const holes = new Map<number, TileHole>(input.holes.map(([i, depth, cover]) => [i, cover ? { depth, cover } : { depth }]));
  const ready = new Set(input.ready);
  const tileSeeds = new Map(input.tileSeeds ?? []);
  const clearSet = input.clear ? new Set(input.clear) : undefined;
  const none = [NaN, NaN, NaN];
  return {
    S: input.S,
    cx: input.cx,
    cy: input.cy,
    tiles: input.tiles,
    cells: input.cells,
    codes: input.palette.map(([code]) => code),
    terrain: (code) => terrains.get(code),
    tileAt: (x, z) => {
      const i = at(x, z);
      return i < 0 ? undefined : input.codes[i] || undefined;
    },
    groundAt: (x, z) => {
      const i = at(x, z);
      return i < 0 ? NaN : input.ground[i]!;
    },
    holeAt: (x, z) => {
      const i = at(x, z);
      return i < 0 ? undefined : holes.get(i);
    },
    ready: (code) => ready.has(code),
    ...(input.tileSeeds ? { tileSeeds: (code: string) => tileSeeds.get(code) ?? 0 } : {}),
    rgb: (color) => input.rgb[color || ''] ?? none,
    ...(grains.size ? { grain: (code: string) => grains.get(code) } : {}),
    ...(covers.size
      ? {
          cover: (code: string) => covers.get(code),
          coverSeeds: (model: string) => coverSeeds.get(model) ?? 0,
          ...(bare ? { bare: (i: number) => bare[i] === 1 } : {}),
          ...(input.uncovered?.length ? { uncovered: new Set(input.uncovered) } : {}),
        }
      : {}),
    ...(input.track ? { track: input.track } : {}),
    ...(input.works
      ? {
          works: ((w): WorksReads => ({
            deck: (x, z) => {
              const i = at(x, z);
              return i < 0 || w.deck[i] === NO_LEVEL ? undefined : w.deck[i];
            },
            bore: (x, z) => {
              const i = at(x, z);
              return i < 0 || w.bore[i] === NO_LEVEL ? undefined : w.bore[i];
            },
            pillar: (x, z) => {
              const i = at(x, z);
              return i >= 0 && w.pillar[i] === 1;
            },
            top: (x, z) => {
              const i = at(x, z);
              return i < 0 ? undefined : w.top[i] || undefined;
            },
            seat: (x, z) => {
              const i = at(x, z);
              return i >= 0 && w.seat[i] === 1;
            },
            fence: (x, z) => {
              const i = at(x, z);
              return i >= 0 && w.fence?.[i] === 1;
            },
            ...(w.under
              ? {
                  under: (x: number, z: number): UnderAt | undefined => {
                    const i = at(x, z), n = w.under!;
                    if (i < 0) return undefined;
                    const deeper = n.deeper?.filter((l) => l.level[i] !== NO_LEVEL).map((l): [number, UnderKind] => [l.level[i], UNDER_KINDS[l.kind[i] - 1] ?? 'way']);
                    if (i < 0 || (n.upper[i] === NO_LEVEL && n.lower[i] === NO_LEVEL && n.pit[i] === NO_LEVEL && !deeper?.length)) return undefined;
                    return {
                      ...(deeper?.length ? { deeper: deeper.sort((a, b) => b[0] - a[0]) } : {}),
                      ...(n.shaft && n.shaft[i] !== NO_LEVEL ? { shaft: n.shaft[i] } : {}),
                      ...(n.upper[i] !== NO_LEVEL ? { upper: n.upper[i], upperKind: UNDER_KINDS[n.upperKind[i] - 1] ?? 'gallery' } : {}),
                      ...(n.lower[i] !== NO_LEVEL ? { lower: n.lower[i], lowerKind: UNDER_KINDS[n.lowerKind[i] - 1] ?? 'gallery' } : {}),
                      ...(n.pit[i] !== NO_LEVEL ? { pit: n.pit[i] } : {}),
                      ...(n.manhole[i] ? { manhole: true as const } : {}),
                    };
                  },
                }
              : {}),
            span: (x, z) => {
              const i = at(x, z);
              return i < 0 || !w.span || w.span[i] === NO_LEVEL ? undefined : w.span[i];
            },
            mast: (x, z) => {
              const i = at(x, z);
              return i < 0 || !w.mast || w.mast[i] === NO_LEVEL ? undefined : w.mast[i];
            },
          }))(input.works),
        }
      : {}),
    ...(input.hasBed
      ? {
          hasBed: true,
          bedAt: (x: number, z: number) => {
            const i = at(x, z);
            return i < 0 || !input.bed ? NaN : input.bed[i]!;
          },
          isClear: (code: string) => !!clearSet?.has(code),
          bedTopRgb: (x: number, z: number) => {
            const i = at(x, z);
            return i < 0 || !input.bedTop ? none : (input.rgb[input.bedTop[i]!] ?? none);
          },
          strataRowsAt: (x: number, z: number) => {
            const i = at(x, z);
            return i < 0 || !input.strataRows ? 0 : input.strataRows[i]!;
          },
          stratumRgbAt: (x: number, z: number, row: number) => {
            const i = at(x, z);
            const hex = i >= 0 ? input.strataHex?.[i]?.[row] : undefined;
            return hex !== undefined ? (input.rgb[hex] ?? none) : none;
          },
        }
      : {}),
  };
}

/** A worker's answer: the arrays of a place's mesh, or why not. */
export type ChunkAnswer = { id: number; ok: true; arrays: ChunkArrays } | { id: number; ok: false; error: string };

/** The buffers of a place's arrays, to give them to the page without copying them. */
export function chunkBuffers(a: ChunkArrays): ArrayBuffer[] {
  const out: ArrayBuffer[] = [];
  const add = (...xs: Array<Float32Array | Uint8Array | Uint16Array>) => {
    for (const x of xs) out.push(x.buffer as ArrayBuffer);
  };
  for (const m of [a.ground, a.solid, a.water, a.clearWater]) if (m) add(m.position, m.normal, m.color, m.part, ...(m.grain ? [m.grain] : []));
  if (a.water) add(a.water.wave, a.water.seaPhase);
  if (a.clearWater) add(a.clearWater.wave, a.clearWater.seaPhase, a.clearWater.alpha);
  if (a.cover) add(a.cover.form, a.cover.data);
  if (a.foam) add(a.foam.position, a.foam.normal, a.foam.seaPhase, a.foam.foamPhase, a.foam.foam, a.foam.wave, a.foam.glow, a.foam.alpha);
  return out;
}

/** What the worker does with a place (terrainworker.ts): its arrays from its copy, and their buffers to give back. */
export function answerChunk(id: number, input: ChunkInput): { answer: ChunkAnswer; transfer: ArrayBuffer[] } {
  try {
    const arrays = chunkArrays(inputSource(input));
    return { answer: { id, ok: true, arrays }, transfer: chunkBuffers(arrays) };
  } catch (e) {
    return { answer: { id, ok: false, error: e instanceof Error ? e.message : String(e) }, transfer: [] };
  }
}
