// The ground of the simulation, chunk by chunk, in carpet coordinates (x → three x, y → three z, one
// tile = one unit). The plan's tiles are still the ground: colour per terrain, each tile a column as high
// as the relief (ADR-0048) with its sides where a neighbour is lower, water lower than the land with
// earthen banks, walls extruded, doors as an opening under a lintel. What stands on a tile
// (trees on woods, boulders on rock) is the terrain's model (`TerrainDef.model`), a few seeds of it as
// instances, turned and shifted; a stand-in until the model is ready. Buildings are no longer tiles: each
// is a structure, a model on its lot (ADR-0043), drawn with the entities.
// A place's mesh is made as arrays (terrainmesh.ts) from what it reads: of the kernel here (`buildChunk`), of a
// copy of those reads (`chunkInput`) in the worker of the ground (T486, ADR-0242); here the meshes of the arrays.

import * as THREE from 'three';
import type { Chunk, Kernel } from '../kernel/kernel';
import type { TerrainDef } from '../kernel/types';
import { TERRAIN_THING } from './cartoon';
import { casts, MAT, rgbOf } from './materials';
import { geoOf, modelMaterials, type ModelGeo } from './models';
import { HOLE_CELLS, type Form, type TileHole } from '../kernel/forms';
import { CUT_REACH, cutDisc, inCutDisc, type Cut, type Towards } from '../kernel/underground';
import { stratumRow } from '../kernel/strata';
import { coverOf } from '../kernel/cover';
import { isLine } from '../kernel/align';
import { foamGeometry, SEA_MAT } from './sea';
import {
  BANK,
  CHUNK_MARGIN,
  chunkArrays,
  grainLook,
  IRON,
  MASONRY,
  FENCE_POST,
  FENCE_RED,
  FENCE_WHITE,
  MeshBuilder,
  NO_LEVEL,
  sideQuad,
  SLEEPER,
  STEEL,
  terrainLook,
  terrainTops,
  TRUNK,
  UNDER_COLOURS,
  VAULT,
  type ChunkArrays,
  type ChunkInput,
  type CoverArrays,
  type ChunkSource,
  type GrainLook,
  type GroundReads,
  type MeshArrays,
  type TerrainLook,
  type TrackDraw,
  type WorksReads,
} from './terrainmesh';
import { LEVEL, STEP } from '../kernel/network';
import { BORE_CLEAR, UNDER_KINDS } from '../kernel/seatworks';

// The numbers of the ground's mesh live with its arrays (terrainmesh.ts, T486); here as they were.
export { VOID_SLAB, WALL_H, WATER_Y } from './terrainmesh';

/** Accumulates coloured boxes and quads into one geometry (the arrays: `MeshBuilder`). */
export class Builder extends MeshBuilder {
  /**
   * The mesh, its vertices relative to `origin` (carpet x and z): a place's own corner (T449, the origin that moves), so that a place a million
   * tiles from the origin keeps its sixty-fourths of a tile in a float; the mesh is put there in double precision.
   */
  geometry(origin: readonly [number, number] = [0, 0]): THREE.BufferGeometry {
    return meshGeometry(this.arrays(origin));
  }
}

/** The geometry of a mesh's arrays (made here or in a worker, T486): the arrays become its own. */
export function meshGeometry(a: MeshArrays): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(a.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(a.normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(a.color, 3));
  g.setAttribute('part', new THREE.BufferAttribute(a.part, 1));
  // The grain of the tops (T547): read by the ground's material only (`MAT.ground`), as whole numbers.
  if (a.grain) g.setAttribute('grain', new THREE.BufferAttribute(a.grain, 4));
  g.computeBoundingSphere();
  return g;
}

/** What the tops of the terrain read of the kernel: a tile's terrain and its ground. */
function kernelReads(k: Kernel): GroundReads {
  const pal = k.palette;
  // Each terrain as the mesh reads it, with its inset (T548), once a code.
  const looks = new Map<string, TerrainLook | undefined>();
  const terrain = (code: string) => {
    if (!looks.has(code)) looks.set(code, pal[code] && terrainLook(pal[code], code));
    return looks.get(code);
  };
  return { terrain, tileAt: (x, z) => k.tileAt(x, z), groundAt: (x, z) => k.groundAt(x, z) };
}

export interface TerrainView {
  key: string;
  sig: string;
  group: THREE.Group;
  /** Its cover (T545, ADR-0269): not in its group; the renderer draws the cover of every place in one InstancedMesh a form (`CoverLayer`). */
  cover?: CoverArrays;
}

/** The signature of a place's mesh made of files that are no more (T492): no place has it, so the place is made again. */
export const STALE_SIG = '';

/**
 * The places' meshes made of the files before a reload (T492): they stay on screen, each until its new one replaces it in the same frame,
 * and are made again (their signature matches no place's).
 */
export function staleChunks(views: Map<string, TerrainView>): void {
  for (const v of views.values()) v.sig = STALE_SIG;
}

/** The forms of what stands on a terrain, with their geometries (`tileForms`). */
type TileForms = Array<{ form: Form; geo: ModelGeo }>;

/**
 * The ready forms (with meshes) of what stands on a terrain, or undefined while they are not all ready. A card isolated here (T296) is not
 * drawn: the terrain keeps its own look, as without a model.
 */
export function tileForms(k: Kernel, code: string): TileForms | undefined {
  const t = k.palette[code];
  if (!t?.model || !k.forms.usable(t.model)) return undefined;
  const n = k.forms.seedsOf(t.model);
  const out: TileForms = [];
  let ready = true;
  for (let s = 1; s <= n; s++) {
    const f = k.forms.ready(t.model, s);
    const geo = f && geoOf(f);
    if (!f || !geo) ready = false;
    else out.push({ form: f, geo });
  }
  return ready ? out : undefined;
}

/**
 * The ready forms (with meshes) of a cover's program (T545), every seed it has (`Forms.seedsOf`), or undefined while they are not all ready.
 * A program the library does not have, or isolated, is not drawn.
 */
export function coverForms(k: Kernel, model: string): Form[] | undefined {
  if (!k.forms.usable(model)) return undefined;
  const n = k.forms.seedsOf(model);
  const out: Form[] = [];
  let ready = true;
  for (let s = 1; s <= n; s++) {
    const f = k.forms.ready(model, s);
    if (!f || !geoOf(f)) ready = false;
    else out.push(f);
  }
  return ready ? out : undefined;
}

/** The programs the palette's covers name (T545), once each. */
export function coverModels(k: Kernel): string[] {
  const out = new Set<string>();
  for (const t of Object.values(k.palette)) for (const c of coverOf(t) ?? []) out.add(c.model);
  return [...out];
}

/** Which of the covers' programs are ready, as a short string: the places are made again when theirs arrive (as the terrains' models). */
export function coverReadiness(k: Kernel): string {
  return coverModels(k).map((m) => `${m}${coverForms(k, m) ? 1 : 0}`).join(',');
}

/**
 * What the places' meshes depend on of the library (`chunkSig`'s `models`): which terrains' models are ready, and which programs of the
 * covers (T545). A place made before theirs arrived is made again with them.
 */
export function modelsSig(k: Kernel): string {
  return `${Object.entries(k.palette).filter(([, t]) => t.model).map(([code]) => `${code}${tileForms(k, code)?.length ?? 0}`).join('')}|${coverReadiness(k)}`;
}

/** A hole's sub-cells (T415) as a short string, for the key. */
const coverHash = (c: Uint8Array) => {
  let h = 2166136261;
  for (let i = 0; i < c.length; i++) h = Math.imul(h ^ c[i]!, 16777619);
  return (h >>> 0).toString(36);
};

/** The cellars' holes in a chunk (T52b), as a key: tile, depth and where in the tile (T415). */
const holesKey = (k: Kernel, ch: Chunk) =>
  [...k.holesIn(ch)].map(([i, h]) => `${i}:${h.depth.toFixed(2)}${h.cover ? `:${coverHash(h.cover)}` : ''}`).join(',');

/** What a chunk's meshes depend on: its tiles and levels, its neighbours' (banks and walls look across the edge), the terrains' models, the cellars' holes. */
export function chunkSig(k: Kernel, ch: Chunk, models = ''): string {
  const v = (dx: number, dy: number) => {
    const n = k.chunks.get(`${ch.cx + dx},${ch.cy + dy}`);
    return n ? `${n.version}.${n.levels ?? 0}${n.bed ? '.b' : ''}` : -1;
  };
  const n = (dx: number, dy: number) => {
    const o = k.chunks.get(`${ch.cx + dx},${ch.cy + dy}`);
    return o ? holesKey(k, o) : '';
  };
  // The rails of the places at its corners (T828): its own slope to theirs. Only where it has rails.
  const rails = ch.track ? `|${v(1, 1)}|${v(-1, 1)}|${v(1, -1)}|${v(-1, -1)}` : '';
  // The still solid things on it (T545): where the cover does not grow.
  return `${ch.version}.${ch.levels ?? 0}${ch.bed ? '.b' : ''}|${v(1, 0)}|${v(-1, 0)}|${v(0, 1)}|${v(0, -1)}|${models}|${holesKey(k, ch)}|${n(1, 0)}|${n(-1, 0)}|${n(0, 1)}|${n(0, -1)}|${k.coverStamp(ch)}${rails}`;
}

/** The holes over cellars of a place and of the four beside it, by tile of the carpet: what its mesh lowers (T52b, T415). */
function holesAround(k: Kernel, ch: Chunk): Map<string, TileHole> {
  const S = k.config.chunkSize;
  const holes = new Map<string, TileHole>();
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const o = k.chunks.get(`${ch.cx + dx},${ch.cy + dy}`);
    if (o) for (const [i, h] of k.holesIn(o)) holes.set(`${o.cx * S + (i % S)},${o.cy * S + Math.floor(i / S)}`, h);
  }
  return holes;
}

/** Whether a place or one of the four beside it has a seat of the nets (T734): then its mesh reads the works and the flanks. */
function worksNear(k: Kernel, ch: Chunk): boolean {
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const o = k.chunks.get(`${ch.cx + dx},${ch.cy + dy}`);
    if (o?.works || o?.pins || o?.site || o?.under) return true;
  }
  return false;
}

/** How far beyond the edges of a place its mesh reads the track of the places around (T828): the ramp of its rails and a little more. */
const TRACK_MARGIN = 3;

/**
 * The track of a place as its mesh draws it: its pieces on the ground with their switches (`Kernel.trackIn`), those of the galleries under it
 * (T828: the underground railway), and the pieces of the eight places around that come near its edges, for the slope of its rails.
 */
export function trackDraw(k: Kernel, ch: Chunk): TrackDraw | undefined {
  if (!ch.track?.pieces.length) return undefined;
  const ground = k.trackIn(ch);
  const pieces = [...(ground?.pieces ?? []), ...ch.track.pieces.filter((p) => p.layer === 'under' || p.layer === 'deep')];
  if (!pieces.length) return undefined;
  const S = k.config.chunkSize, M = TRACK_MARGIN;
  const x0 = ch.cx * S - M, z0 = ch.cy * S - M, x1 = x0 + S + 2 * M, z1 = z0 + S + 2 * M;
  const seen = new Set(pieces.map((p) => p.id));
  const beyond: typeof pieces = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++)
      for (const p of (dx || dy ? k.chunks.get(`${ch.cx + dx},${ch.cy + dy}`)?.track?.pieces : undefined) ?? []) {
        // The box of its two ends: an arc of a quarter of a circle at most lies in it.
        if (seen.has(p.id) || p.layer === 'above' || Math.max(p.x0, p.x1) < x0 || Math.min(p.x0, p.x1) > x1 || Math.max(p.y0, p.y1) < z0 || Math.min(p.y0, p.y1) > z1) continue;
        seen.add(p.id);
        beyond.push(p);
      }
  return { pieces, switches: ground?.switches ?? [], ...(beyond.length ? { beyond } : {}) };
}

/** The works of the nets as the mesh reads them of the kernel (T734, `Kernel.worksAt`). */
function kernelWorks(k: Kernel): WorksReads {
  return {
    deck: (x, z) => k.worksAt(x, z)?.deck,
    bore: (x, z) => k.worksAt(x, z)?.bore,
    pillar: (x, z) => !!k.worksAt(x, z)?.pillar,
    top: (x, z) => k.worksAt(x, z)?.top,
    seat: (x, z) => !!k.worksAt(x, z)?.seat,
    fence: (x, z) => !!k.worksAt(x, z)?.fence,
    under: (x, z) => k.worksAt(x, z)?.under,
    span: (x, z) => k.worksAt(x, z)?.span,
    mast: (x, z) => k.worksAt(x, z)?.mast,
  };
}

/** The reads of a place's mesh from the kernel, on the page; and the forms of the terrains it found ready, for its instances. */
function kernelSource(k: Kernel, ch: Chunk): ChunkSource & { forms: Map<string, TileForms | undefined> } {
  const holes = holesAround(k, ch);
  const forms = new Map<string, TileForms | undefined>();
  const S = k.config.chunkSize;
  const hasBed = k.hasBedAt(ch.cx * S);
  // The cover (T545): the seeds of a program once all of them are ready; no cover where the kernel says none.
  const seeds = new Map<string, number>();
  const bare = k.coverMask(ch);
  const uncovered = k.uncoveredIn(ch);
  return {
    ...kernelReads(k),
    cover: (code) => coverOf(k.palette[code]),
    coverSeeds: (model) => {
      if (!seeds.has(model)) seeds.set(model, coverForms(k, model) ? k.forms.seedsOf(model) : 0);
      return seeds.get(model)!;
    },
    bare: (i) => bare[i] === 1,
    ...(uncovered.size ? { uncovered } : {}),
    S,
    cx: ch.cx,
    cy: ch.cy,
    tiles: ch.tiles,
    cells: HOLE_CELLS,
    codes: Object.keys(k.palette),
    holeAt: (x, z) => holes.get(`${x},${z}`),
    ready: (code) => {
      if (!forms.has(code)) forms.set(code, tileForms(k, code));
      return !!forms.get(code);
    },
    tileSeeds: (code) => {
      if (!forms.has(code)) forms.set(code, tileForms(k, code));
      return forms.get(code)?.length ?? 0;
    },
    rgb: (color) => rgbOf(color),
    grain: (code) => grainLook(k.palette[code], (c) => rgbOf(c)),
    ...(worksNear(k, ch) ? { works: kernelWorks(k) } : {}),
    ...((track) => (track ? { track } : {}))(trackDraw(k, ch)),
    ...(hasBed
      ? {
          hasBed: true,
          bedAt: (x: number, z: number) => k.bedAt(x, z),
          isClear: (code: string) => k.isClearWater(code),
          bedTopRgb: (x: number, z: number) => rgbOf(k.bedStratumAt(x, z)?.color ?? BANK),
          strataRowsAt: (x: number, z: number) => k.strataRowsAt(x, z),
          stratumRgbAt: (x: number, z: number, row: number) => rgbOf(k.stratumAt(x, z, row)?.color ?? CUT_EARTH),
        }
      : {}),
    forms,
  };
}

/**
 * What a place's mesh reads of the kernel, copied for a worker (T486): its tiles, the tiles and the ground `CHUNK_MARGIN` beyond its edges,
 * the holes there, the palette and its colours lit, which terrains' models are ready. Nothing of it is the kernel's: the covers are copies.
 */
export function chunkInput(k: Kernel, ch: Chunk): ChunkInput {
  const S = k.config.chunkSize;
  const M = CHUNK_MARGIN, w = S + 2 * M;
  const x0 = ch.cx * S - M, z0 = ch.cy * S - M;
  const codes: string[] = new Array(w * w);
  const ground = new Float64Array(w * w);
  const hasBed = k.hasBedAt(ch.cx * S);
  const bed = hasBed ? new Float64Array(w * w) : undefined;
  const bedTop = hasBed ? new Array<string>(w * w) : undefined;
  const strataRows = hasBed ? new Uint8Array(w * w) : undefined;
  const strataHex = hasBed ? new Array<string[]>(w * w) : undefined;
  const palette: ChunkInput['palette'] = [];
  const rgb: ChunkInput['rgb'] = { '': rgbOf(undefined), [BANK]: rgbOf(BANK), [TRUNK]: rgbOf(TRUNK), [STEEL]: rgbOf(STEEL), [SLEEPER]: rgbOf(SLEEPER), [MASONRY]: rgbOf(MASONRY), [VAULT]: rgbOf(VAULT), [FENCE_RED]: rgbOf(FENCE_RED), [FENCE_WHITE]: rgbOf(FENCE_WHITE), [FENCE_POST]: rgbOf(FENCE_POST), [IRON]: rgbOf(IRON) };
  // The colours of the nets under the ground (T735), lit as the others.
  for (const c of UNDER_COLOURS) rgb[c] = rgbOf(c);
  if (hasBed) rgb[CUT_EARTH] = rgbOf(CUT_EARTH);
  const ready: string[] = [];
  const tileSeeds: Array<[string, number]> = [];
  const clear: string[] = [];
  const covered = new Set<string>();
  for (const [code, t] of Object.entries(k.palette) as Array<[string, TerrainDef]>) {
    const grain: GrainLook | undefined = grainLook(t, (c) => rgbOf(c));
    // Its cover (T545), the fifth, its inset (T548), the sixth, and its line (T549), the seventh: a palette without them is the one of before, byte for byte.
    const cover = coverOf(t);
    if (cover) for (const c of cover) covered.add(c.model);
    const { inset, line } = terrainLook(t, code);
    palette.push(
      line
        ? [code, t.layer, t.color, grain, cover, inset, line]
        : inset
          ? [code, t.layer, t.color, grain, cover, inset]
          : cover
            ? [code, t.layer, t.color, grain, cover]
            : grain
              ? [code, t.layer, t.color, grain]
              : [code, t.layer, t.color],
    );
    rgb[t.color || ''] ??= rgbOf(t.color);
    const tf = t.model ? tileForms(k, code) : undefined;
    if (tf) {
      ready.push(code);
      tileSeeds.push([code, tf.length]);
    }
    if (hasBed && k.isClearWater(code)) clear.push(code);
  }
  for (let r = 0; r < w; r++)
    for (let c = 0; c < w; c++) {
      const i = r * w + c, x = x0 + c, z = z0 + r;
      codes[i] = k.tileAt(x, z) ?? '';
      ground[i] = k.groundAt(x, z);
      if (hasBed) {
        bed![i] = k.bedAt(x, z);
        const bc = k.bedStratumAt(x, z)?.color ?? BANK;
        rgb[bc] ??= rgbOf(bc);
        bedTop![i] = bc;
        const rows = k.strataRowsAt(x, z);
        strataRows![i] = rows;
        const hexes = new Array<string>(rows);
        for (let d = 0; d < rows; d++) {
          const sc = k.stratumAt(x, z, d)?.color ?? CUT_EARTH;
          rgb[sc] ??= rgbOf(sc);
          hexes[d] = sc;
        }
        strataHex![i] = hexes;
      }
    }
  const holes: ChunkInput['holes'] = [];
  for (const [at, h] of holesAround(k, ch)) {
    const [x, z] = at.split(',').map(Number) as [number, number];
    if (x >= x0 && z >= z0 && x < x0 + w && z < z0 + w) holes.push([(z - z0) * w + (x - x0), h.depth, h.cover ? new Uint8Array(h.cover) : undefined]);
  }
  const coverSeeds = [...covered].flatMap((m): Array<[string, number]> => (coverForms(k, m) ? [[m, k.forms.seedsOf(m)]] : []));
  const uncovered = covered.size ? [...k.uncoveredIn(ch)] : [];
  // The works of the nets in the window (T734): the decks, the bores, the pillars, the seats on the ground.
  let works: ChunkInput['works'];
  if (worksNear(k, ch)) {
    works = { deck: new Int16Array(w * w).fill(NO_LEVEL), bore: new Int16Array(w * w).fill(NO_LEVEL), pillar: new Uint8Array(w * w), seat: new Uint8Array(w * w), top: new Array<string>(w * w).fill('') };
    for (let r = 0; r < w; r++)
      for (let c = 0; c < w; c++) {
        const at = k.worksAt(x0 + c, z0 + r);
        if (!at) continue;
        const i = r * w + c;
        if (at.deck !== undefined) works.deck[i] = at.deck;
        if (at.bore !== undefined) works.bore[i] = at.bore;
        if (at.pillar) works.pillar[i] = 1;
        if (at.seat) works.seat[i] = 1;
        if (at.top) works.top[i] = at.top;
        if (at.fence) (works.fence ??= new Uint8Array(w * w))[i] = 1;
        // The nets under the ground (T735): the bores, the pit, the manhole of the tile.
        if (at.under) {
          const u = (works.under ??= { upper: new Int16Array(w * w).fill(NO_LEVEL), lower: new Int16Array(w * w).fill(NO_LEVEL), pit: new Int16Array(w * w).fill(NO_LEVEL), upperKind: new Uint8Array(w * w), lowerKind: new Uint8Array(w * w), manhole: new Uint8Array(w * w) });
          if (at.under.upper !== undefined) ((u.upper[i] = at.under.upper), (u.upperKind[i] = UNDER_KINDS.indexOf(at.under.upperKind ?? 'gallery') + 1));
          if (at.under.lower !== undefined) ((u.lower[i] = at.under.lower), (u.lowerKind[i] = UNDER_KINDS.indexOf(at.under.lowerKind ?? 'gallery') + 1));
          if (at.under.pit !== undefined) u.pit[i] = at.under.pit;
          if (at.under.manhole) u.manhole[i] = 1;
          // The floors of a delve (T736): a layer for each floor the tile has, the highest first; the top of a shaft's rungs.
          (at.under.deeper ?? []).forEach(([level, kind], k) => {
            const layers = (u.deeper ??= []);
            while (layers.length <= k) layers.push({ level: new Int16Array(w * w).fill(NO_LEVEL), kind: new Uint8Array(w * w) });
            layers[k].level[i] = level;
            layers[k].kind[i] = UNDER_KINDS.indexOf(kind) + 1;
          });
          if (at.under.shaft !== undefined) (u.shaft ??= new Int16Array(w * w).fill(NO_LEVEL))[i] = at.under.shaft;
        }
        // The spans and the masts of a net over the ground (T740).
        if (at.span !== undefined) (works.span ??= new Int16Array(w * w).fill(NO_LEVEL))[i] = at.span;
        if (at.mast !== undefined) (works.mast ??= new Int16Array(w * w).fill(NO_LEVEL))[i] = at.mast;
      }
  }
  return {
    S, cx: ch.cx, cy: ch.cy, tiles: ch.tiles, cells: HOLE_CELLS, palette, rgb, x0, z0, w, codes, ground, holes, ready,
    ...(works ? { works } : {}),
    ...((track) => (track ? { track } : {}))(trackDraw(k, ch)),
    ...(tileSeeds.length ? { tileSeeds } : {}),
    ...(covered.size ? { coverSeeds, bare: k.coverMask(ch), ...(uncovered.length ? { uncovered } : {}) } : {}),
    ...(hasBed ? { hasBed: true, clear, bed, bedTop, strataRows, strataHex } : {}),
  };
}

/**
 * The meshes of a place's arrays (made here or in a worker): the ground, the solid things, the water and its foam, the models on its tiles
 * as instances by form, in the order they were placed. Undefined if a terrain whose models the arrays placed has none ready any more (the
 * arrays are of a moment before): the place is made again. `known`: the forms found ready when the arrays were made, here.
 */
export function chunkView(k: Kernel, ch: Chunk, a: ChunkArrays, sig: string, known?: Map<string, TileForms | undefined>): TerrainView | undefined {
  const S = k.config.chunkSize;
  const X0 = ch.cx * S, Z0 = ch.cy * S;
  // Instances of the terrains' models, by form: where, how turned, how big.
  const instances = new Map<string, { geo: ModelGeo; mats: THREE.Matrix4[]; line: boolean }>();
  const forms = known ?? new Map<string, TileForms | undefined>();
  for (const i of a.instances) {
    if (!forms.has(i.code)) forms.set(i.code, tileForms(k, i.code));
    const fs = forms.get(i.code);
    if (!fs || i.seed >= fs.length) return undefined;
    const { form, geo } = fs[i.seed]!;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(i.x, i.y, i.z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i.yaw),
      new THREE.Vector3().setScalar(i.scale),
    );
    const slot = instances.get(form.key) ?? instances.set(form.key, { geo, mats: [], line: isLine(k.palette[i.code], i.code) }).get(form.key)!;
    slot.mats.push(m);
  }
  const group = new THREE.Group();
  // A ground with grain (T547) is drawn by the material that reads it; both take the colour that settles on the ground (T774).
  const g = new THREE.Mesh(meshGeometry(a.ground), a.ground.grain ? MAT.ground : MAT.land);
  g.receiveShadow = true;
  // One thing across the chunks, or the ink would draw their edges.
  g.userData.inkThing = TERRAIN_THING;
  group.add(g);
  if (a.solid) {
    const s = casts(new THREE.Mesh(meshGeometry(a.solid), MAT.world), true);
    s.userData.inkThing = TERRAIN_THING;
    group.add(s);
  }
  if (a.water) {
    const geo = meshGeometry(a.water);
    geo.setAttribute('wave', new THREE.BufferAttribute(a.water.wave, 1));
    geo.setAttribute('seaPhase', new THREE.BufferAttribute(a.water.seaPhase, 3));
    const w = new THREE.Mesh(geo, SEA_MAT.water);
    w.receiveShadow = true;
    w.userData.inkThing = TERRAIN_THING;
    group.add(w);
  }
  if (a.clearWater) {
    const geo = meshGeometry(a.clearWater);
    geo.setAttribute('wave', new THREE.BufferAttribute(a.clearWater.wave, 1));
    geo.setAttribute('seaPhase', new THREE.BufferAttribute(a.clearWater.seaPhase, 3));
    geo.setAttribute('alpha', new THREE.BufferAttribute(a.clearWater.alpha, 1));
    const cw = new THREE.Mesh(geo, SEA_MAT.clear);
    cw.receiveShadow = true;
    cw.renderOrder = 0;
    cw.userData.inkThing = TERRAIN_THING;
    group.add(cw);
  }
  if (a.foam) {
    const fm = new THREE.Mesh(foamGeometry(a.foam), SEA_MAT.foam);
    fm.renderOrder = 1;
    group.add(fm);
  }
  for (const { geo, mats, line } of instances.values()) {
    const im = new THREE.InstancedMesh(geo.body, modelMaterials(geo.body, geo.sway ? MAT.sway : MAT.world), mats.length);
    mats.forEach((m, i) => im.setMatrixAt(i, m.setPosition(m.elements[12]! - X0, m.elements[13]!, m.elements[14]! - Z0)));
    casts(im, true);
    im.computeBoundingSphere();
    im.userData.shared = true;
    // The arms of a line (T549) are one thing with the ground and the walls they replace: no ink where two arms of other seeds meet.
    if (line) im.userData.inkThing = TERRAIN_THING;
    group.add(im);
  }
  // Everything of the place relative to its corner (T449): the group stands there, in double precision.
  group.position.set(X0, 0, Z0);
  return { key: ch.key, sig, group, ...(a.cover ? { cover: a.cover } : {}) };
}

/** The meshes of a place's ground made here, on the page's thread (`chunkArrays` from the kernel); the renderer has them made in a worker (T486). */
export function buildChunk(k: Kernel, ch: Chunk, models = ''): TerrainView {
  const src = kernelSource(k, ch);
  return chunkView(k, ch, chunkArrays(src), chunkSig(k, ch, models), src.forms)!;
}

/** The colour of the earth where the terrain is cut under the ground (T416), where a column has no strata (off the places). */
export const CUT_EARTH = '#5f4632';

/** The colour of a column's stratum at a depth under its ground (T418), times `shade`: its terrain's, or the earth's. */
export function stratumColour(k: Kernel, x: number, z: number, depth: number, shade = 1): number[] {
  return rgbOf(k.stratumAt(x, z, depth)?.color ?? CUT_EARTH, shade);
}

/**
 * A side of the column at (x, z) from `y` down to `ny` in the bands of its strata (T418, ADR-0091 point 6): a band a tile deep from its ground
 * down (`stratumRow`), the last one of its place (6 rows in a new plan, 4 in one of before: T478) deeper down, the first one above the ground.
 * Facing (dx, dz) on the plane `p`, from `a` to `e` along it.
 */
export function strataSide(k: Kernel, b: Builder, x: number, z: number, dx: number, dz: number, p: number, a: number, e: number, y: number, ny: number, shade: number): void {
  const g = k.groundAt(x, z);
  const rows = k.strataRowsAt(x, z);
  for (let top = y; top > ny; ) {
    const row = stratumRow(g - top + 1e-6, rows);
    const bottom = row >= rows - 1 ? ny : Math.max(ny, g - row - 1);
    sideQuad(b, dx, dz, p, a, e, top, bottom, stratumColour(k, x, z, g - top + 1e-6, shade));
    top = bottom;
  }
}

/** What the cut's caps depend on: where and how high, towards where, all around or only in front, and the chunks under the disc (their tiles, levels and holes). */
export function cutSig(k: Kernel, u: Cut, towards: Towards): string {
  const S = k.config.chunkSize;
  const R = CUT_REACH + 1;
  const parts = [`${u.tile.x},${u.tile.y},${u.cut.toFixed(3)},${towards.x},${towards.y},${u.around ? 'o' : 'f'}${u.water ? 'w' : ''}`];
  for (let cy = Math.floor((u.tile.y - R) / S); cy <= Math.floor((u.tile.y + R) / S); cy++)
    for (let cx = Math.floor((u.tile.x - R) / S); cx <= Math.floor((u.tile.x + R) / S); cx++) {
      const ch = k.chunks.get(`${cx},${cy}`);
      parts.push(ch ? `${ch.version}.${ch.levels ?? 0}.${k.holesIn(ch).size}` : '-');
    }
  return parts.join('|');
}

/**
 * The cut under the ground (T416, ADR-0091 point 6): the caps of what the shaders do not draw in the disc (`U.cutY`, materials.ts). Every
 * tile of the disc whose top is over the cut has a cap at the cut (on its sub-cells over it, where a cellar opens part of the tile) in the
 * colour of the stratum it reaches there, and every tile around the disc that stands over the cut has its side towards the disc down to the
 * cut in the bands of its strata (T418): the columns cut, never their empty inside; over a gallery that goes on out of the disc, down to its vault. Undefined if nothing is over the cut. In carpet coordinates, with the chunks.
 * The cut towards the camera (T476) is the same on the disc's camera side (`Cut.around` false): the row behind the one standing on keeps its
 * columns, and their sides towards the disc are the cut's back wall, in bands.
 */
export function buildCut(k: Kernel, u: Cut, towards: Towards): THREE.Mesh | undefined {
  const S = k.config.chunkSize;
  const N = HOLE_CELLS;
  const byChunk = new Map<string, Map<number, TileHole>>();
  /** The hole over a cellar at a tile: what the places' meshes lower and draw the sides of themselves. */
  const cellarAt = (x: number, z: number) => {
    const cx = Math.floor(x / S), cy = Math.floor(z / S), key = `${cx},${cy}`;
    let m = byChunk.get(key);
    if (!m) {
      const ch = k.chunks.get(key);
      byChunk.set(key, (m = ch ? k.holesIn(ch) : new Map<number, TileHole>()));
    }
    return m.get((z - cy * S) * S + (x - cx * S));
  };
  // A bore (T734) is covered, but the cut of who stands in it opens it down to its floor, as a cellar's hole. A bore of the nets under the
  // ground (T735): the one whose floor lies under the cut (the sewer for who stands in it, the tunnel under it for who stands there).
  const boreFloor = (x: number, z: number): number | undefined => (cellarAt(x, z) ? undefined : (k.worksAt(x, z)?.bore ?? k.boreAt(x, z, u.cut)));
  const holeAt = (x: number, z: number) => {
    const hole = cellarAt(x, z);
    if (hole) return hole;
    const bore = boreFloor(x, z);
    return bore !== undefined ? { depth: Math.max(0, k.groundAt(x, z) - bore * LEVEL) } : undefined;
  };
  const reads = kernelReads(k);
  const tops = terrainTops(reads, holeAt, N);
  // The tops the places' meshes draw, over the bores: from there down the side of the earth around the disc is the cut's (T828).
  const drawn = terrainTops(reads, cellarAt, N);
  // Under the water (T481) the column of a tile of clear water is its bed: the surface over the head is the shaders' to cut, not a cap.
  const wet = (x: number, z: number) => !!u.water && k.isClearWater(k.tileAt(x, z));
  const subTop = (x: number, z: number, s: number, t: number, of = tops) => (wet(x, z) ? k.bedAt(x + 0.5, z + 0.5) : of.subTop(x, z, s, t));
  const loaded = (x: number, z: number) => k.tileAt(x, z) !== undefined;
  const inDisc = (x: number, z: number) => inCutDisc(x - u.tile.x, z - u.tile.y, towards, u.around);
  // Over the cut by more than the shaders' nudge (`CUT_VERTEX`): what they do not draw.
  const over = (y: number) => y > u.cut + 0.01;
  const b = new Builder();
  for (const { x, y: z } of cutDisc(u.tile, towards, u.around)) {
    if (!loaded(x, z)) continue;
    // The stratum the column reaches at the cut (T418).
    const cap = stratumColour(k, x, z, k.groundAt(x, z) - u.cut);
    const parted = !!holeAt(x, z)?.cover;
    const n = parted ? N : 1;
    // The cap: a run of sub-cells over the cut along a row is one quad (a whole tile, one).
    for (let t = 0; t < n; t++)
      for (let s = 0; s < n; ) {
        if (!over(subTop(x, z, s, t))) {
          s++;
          continue;
        }
        let e = s + 1;
        while (e < n && over(subTop(x, z, e, t))) e++;
        const x0 = x + s / n, x1 = x + e / n, z0 = z + t / n, z1 = z + (t + 1) / n;
        b.quad([x0, u.cut, z0], [x0, u.cut, z1], [x1, u.cut, z1], [x1, u.cut, z0], [0, 1, 0], cap);
        s = e;
      }
    // The sides of the tiles around the disc, towards it: from as high as both stood (higher, the chunk draws it) down to the cut.
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, nz = z + dz;
      if (inDisc(nx, nz) || !loaded(nx, nz)) continue;
      const fine = parted || !!holeAt(nx, nz)?.cover;
      const m = fine ? N : 1;
      // Sub-cell j along the edge: this tile's (`mine`) and the neighbour's next to it (`theirs`).
      const mine = (j: number) => (dx === 1 ? subTop(x, z, N - 1, j, drawn) : dx === -1 ? subTop(x, z, 0, j, drawn) : dz === 1 ? subTop(x, z, j, N - 1, drawn) : subTop(x, z, j, 0, drawn));
      const theirs = (j: number) => (dx === 1 ? subTop(nx, nz, 0, j, drawn) : dx === -1 ? subTop(nx, nz, N - 1, j, drawn) : dz === 1 ? subTop(nx, nz, j, 0, drawn) : subTop(nx, nz, j, N - 1, drawn));
      // Where a gallery goes on out of the disc (T828) the earth over it ends at its vault: the mouth its floor and its rails go on into.
      const here = boreFloor(x, z), there = boreFloor(nx, nz);
      const down = here !== undefined && there !== undefined && Math.abs(here - there) <= STEP ? (there + BORE_CLEAR) * LEVEL : u.cut;
      const high = (j: number) => {
        const at = fine ? j : 0;
        const y = mine(at);
        return over(y) ? Math.min(y, theirs(at)) : -Infinity;
      };
      const p = dx === 1 ? x + 1 : dx === -1 ? x : dz === 1 ? z + 1 : z;
      const o = dx ? z : x;
      for (let j = 0; j < m; ) {
        const y = high(j);
        let e = j + 1;
        while (e < m && high(e) === y) e++;
        // The neighbour's side, in the bands of its strata.
        if (over(y)) strataSide(k, b, nx, nz, -dx, -dz, p, o + j / m, o + e / m, y, down, 0.78);
        j = e;
      }
    }
  }
  if (b.empty) return undefined;
  // Relative to the tile it is cut around (T449), put there in double precision.
  const mesh = new THREE.Mesh(b.geometry([u.tile.x, u.tile.y]), MAT.world);
  mesh.position.set(u.tile.x, 0, u.tile.y);
  mesh.receiveShadow = true;
  mesh.userData.inkThing = TERRAIN_THING;
  return mesh;
}

export function disposeChunk(v: TerrainView): void {
  v.group.traverse((o) => {
    // Instanced models share their geometry with every chunk (models.ts keeps it).
    if (o instanceof THREE.Mesh && !o.userData.shared) o.geometry.dispose();
  });
}
