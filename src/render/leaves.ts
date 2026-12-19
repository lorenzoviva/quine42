// The leaves of a complex's real doors on screen (T726, ADR-0393; doors.ts). The leaves are not in the complex's grid, so not in its body:
// each door's leaf, shut in its opening or open in its room, is a small mesh made once from its box (`leafCells`) in the frame of the
// complex's body (the same pivot: the middle of the grid's floor); the leaves of a complex as they stand now are one mesh, made again only
// when a door turns. Pure but the cache: what the tests mesh is what the game draws.

import type { Form } from '../kernel/forms';
import { leafCells } from '../kernel/doors';
import { meshVoxels, type MeshData } from '../mj/mesh';
import { FUSED } from './formmeshes';

/** The mesh of every leaf in each of its states, by the form, the door and the state (null: it draws nothing). */
const pieces = new Map<string, MeshData | null>();
/** How many meshes of leaves are kept: the oldest go first (a block's two hundred doors, both states, a few complexes). */
const PIECES_KEPT = 4096;

/** The mesh of one leaf of a complex's form in a state, in the frame of the body; undefined where it has nothing to draw (a shutter rolled up). */
export function leafMesh(f: Form, k: number, open: boolean): MeshData | undefined {
  const r = f.result;
  const leaf = r?.doors?.[k];
  const box = leaf && (open ? leaf.open : leaf.shut);
  if (!r || !box) return undefined;
  const key = `${f.key}#${k}#${open ? 1 : 0}`;
  let m = pieces.get(key);
  if (m === undefined) {
    const g = r.grid;
    const grid = { X: box.X, Y: box.Y, Z: box.Z, cells: leafCells(box), alphabet: g.alphabet };
    const made = meshVoxels(grid, r.palette, { vpt: f.vpt, merge: FUSED, underside: false, pivot: [g.X / 2 - box.x, g.Y / 2 - box.y, -box.z] });
    m = made.indices.length ? made : null;
    if (pieces.size >= PIECES_KEPT) pieces.delete(pieces.keys().next().value!);
    pieces.set(key, m);
  }
  return m ?? undefined;
}

/** Meshes of one frame as one: the opaque faces of all first, then the translucent ones (`opaqueCount`, as `meshVoxels` gives them). */
export function mergeMeshes(list: readonly MeshData[]): MeshData | undefined {
  if (!list.length) return undefined;
  const V = list.reduce((n, m) => n + m.positions.length / 3, 0);
  const I = list.reduce((n, m) => n + m.indices.length, 0);
  const has = (k: 'glow' | 'alpha' | 'part' | 'voxel') => list.some((m) => m[k]);
  const positions = new Float32Array(V * 3), normals = new Float32Array(V * 3), colors = new Float32Array(V * 3);
  const glow = has('glow') ? new Float32Array(V) : undefined;
  const alpha = has('alpha') ? new Float32Array(V).fill(1) : undefined;
  const part = has('part') ? new Uint8Array(V) : undefined;
  const voxel = has('voxel') ? new Uint16Array(V * 4) : undefined;
  const indices = new Uint32Array(I);
  const translucent = list.some((m) => m.opaqueCount !== undefined);
  let v = 0;
  const starts: number[] = [];
  for (const m of list) {
    starts.push(v);
    positions.set(m.positions, v * 3);
    normals.set(m.normals, v * 3);
    colors.set(m.colors, v * 3);
    if (glow && m.glow) glow.set(m.glow, v);
    if (alpha && m.alpha) alpha.set(m.alpha, v);
    if (part && m.part) part.set(m.part, v);
    if (voxel && m.voxel) voxel.set(m.voxel, v * 4);
    v += m.positions.length / 3;
  }
  let at = 0;
  const copy = (m: MeshData, base: number, from: number, to: number) => {
    for (let i = from; i < to; i++) indices[at++] = m.indices[i] + base;
  };
  list.forEach((m, n) => copy(m, starts[n], 0, m.opaqueCount ?? m.indices.length));
  const opaqueCount = at;
  list.forEach((m, n) => m.opaqueCount !== undefined && copy(m, starts[n], m.opaqueCount, m.indices.length));
  return { positions, normals, colors, indices, ...(glow ? { glow } : {}), ...(alpha ? { alpha } : {}), ...(part ? { part } : {}), ...(voxel ? { voxel } : {}), ...(translucent ? { opaqueCount } : {}) };
}

/** The leaves of a complex's form as they stand (`open(k)`: whether door k is open), as one mesh; undefined if there is nothing to draw. */
export function leavesMesh(f: Form, open: (k: number) => boolean): MeshData | undefined {
  const list: MeshData[] = [];
  (f.result?.doors ?? []).forEach((_leaf, k) => {
    const m = leafMesh(f, k, open(k));
    if (m) list.push(m);
  });
  return mergeMeshes(list);
}
