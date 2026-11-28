// The faces fused (T523, ADR-0287): `meshVoxels` with `merge` draws the faces of before, no more and no less, each once, with the same
// colours but for the grain of each voxel (which the shader takes from the `voxel` attribute), the same parts, glow, glass and sway; and
// fewer triangles. The meshes of before (`merge` off) stay byte for byte as they were: `tests/mesh-underside.test.ts` and the others.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Forms, InlineRunner, runForm } from '../src/kernel/forms';
import { meshVoxels, VOXEL_ON, voxelGrain, type MeshData, type MeshOptions, type VoxelGrid } from '../src/mj/mesh';
import type { PaletteEntry } from '../src/mj/engine';
import { rig } from '../src/mj/rig';
import { formMeshes } from '../src/render/formmeshes';

const forms = new Forms(new InlineRunner());
forms.load(bundledFiles);

/** The face of `FACES` (mesh.ts) that looks along an engine normal. */
const faceOf = (n: number[]): number => (n[0] === 1 ? 0 : n[0] === -1 ? 1 : n[1] === 1 ? 2 : n[1] === -1 ? 3 : n[2] === 1 ? 4 : 5);
/** The normal of vertex `v` in the engine's axes (the mesh has three's: x, z, y). */
const normalOf = (m: MeshData, v: number) => [m.normals[v * 3]!, m.normals[v * 3 + 2]!, m.normals[v * 3 + 1]!];

interface Face {
  /** The voxel the face is of, and which face. */
  key: string;
  /** The quad it is drawn in (its first vertex is 4 × this). */
  quad: number;
  /** The voxel, for its grain. */
  voxel: [number, number, number];
}

/** The faces of a mesh of before (one quad a face), by voxel and side; where the vertices are in voxels from the positions. */
function unitFaces(m: MeshData, vpt: number, pivot: [number, number, number]): Face[] {
  const out: Face[] = [];
  for (let q = 0; q < m.positions.length / 12; q++) {
    const c = [0, 0, 0];
    for (let k = 0; k < 4; k++) {
      const v = q * 4 + k;
      c[0] += Math.round(m.positions[v * 3]! * vpt + pivot[0]) / 4;
      c[1] += Math.round(m.positions[v * 3 + 2]! * vpt + pivot[1]) / 4;
      c[2] += Math.round(m.positions[v * 3 + 1]! * vpt + pivot[2]) / 4;
    }
    const n = normalOf(m, q * 4);
    const voxel = [0, 1, 2].map((a) => Math.floor(c[a]! - n[a]! / 2)) as [number, number, number];
    out.push({ key: `${faceOf(n)}|${voxel.join(',')}`, quad: q, voxel });
  }
  return out;
}

interface Polygon {
  /** Its vertices (consecutive in the mesh) and its triangles (three vertices each). */
  verts: number[];
  tris: number[][];
  /** The axis it looks along, and its two tangent axes. */
  a: number;
  t: [number, number];
  /** How many faces of voxels it covers. */
  rect?: number;
}

/** The polygons of a fused mesh: its vertices joined by its triangles (a quad with the points on its sides is one). */
function polygons(m: MeshData): Polygon[] {
  const root = Array.from({ length: m.positions.length / 3 }, (_, i) => i);
  const find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i]!)));
  for (let i = 0; i < m.indices.length; i += 3) for (let k = 1; k < 3; k++) root[find(m.indices[i + k]!)] = find(m.indices[i]!);
  const by = new Map<number, Polygon>();
  for (let v = 0; v < root.length; v++) {
    const r = find(v);
    if (!by.has(r)) {
      const a = normalOf(m, v).findIndex((x) => x !== 0);
      by.set(r, { verts: [], tris: [], a, t: [0, 1, 2].filter((x) => x !== a) as [number, number] });
    }
    by.get(r)!.verts.push(v);
  }
  for (let i = 0; i < m.indices.length; i += 3) by.get(find(m.indices[i]!))!.tris.push([m.indices[i]!, m.indices[i + 1]!, m.indices[i + 2]!]);
  return [...by.values()];
}

const voxOf = (m: MeshData, v: number) => [m.voxel![v * 4]!, m.voxel![v * 4 + 1]!, m.voxel![v * 4 + 2]!];

/**
 * The fused mesh draws exactly the faces of the flat one, each once: every polygon lies on a plane, its triangles face out, none is flat,
 * and they cover its rectangle (their areas add up to it); no side of a polygon passes by a vertex of the mesh (a T-junction, a crack on
 * screen). The colour at every corner of every face is the flat one's over the grain of its voxel (a polygon has one value, or one along
 * an axis: the vertices at one coordinate across it have one), its part, glow and glass the same, its sway the same; a face left alone is
 * the flat one, corner by corner, with the same diagonal; the glass comes after the opaque.
 */
function expectSameFaces(flat: MeshData, fused: MeshData, vpt: number, pivot: [number, number, number]): void {
  const errors: string[] = [];
  const fail = (s: string) => void (errors.length < 8 && errors.push(s));
  const faces = unitFaces(flat, vpt, pivot);
  expect(new Set(faces.map((f) => f.key)).size, 'una faccia una volta sola, prima').toBe(faces.length);
  expect(fused.voxel!.length).toBe((fused.positions.length / 3) * 4);
  for (let v = 0; v < fused.voxel!.length / 4; v++) if (fused.voxel![v * 4 + 3] !== VOXEL_ON) fail(`voxel ${v} senza VOXEL_ON`);
  const polys = polygons(fused);
  const lattice = (p: number[]) => `${p[0]},${p[1]},${p[2]}`;
  const vertices = new Set<string>();
  for (let v = 0; v < fused.positions.length / 3; v++) vertices.add(lattice(voxOf(fused, v)));
  const drawn = new Map<string, Polygon>();
  const P = fused.positions;
  for (const poly of polys) {
    const [t0, t1] = poly.t;
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const v of poly.verts) for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i]!, voxOf(fused, v)[i]!);
      hi[i] = Math.max(hi[i]!, voxOf(fused, v)[i]!);
    }
    if (lo[poly.a] !== hi[poly.a]) fail('un poligono non sta su un piano');
    // Its triangles: facing out, none flat, covering its rectangle; the sides (an edge of one triangle only) pass by no vertex.
    let area = 0;
    const edges = new Map<string, number>();
    for (const [a, b, c] of poly.tris) {
      const [pa, pb, pc] = [voxOf(fused, a!), voxOf(fused, b!), voxOf(fused, c!)];
      const cross2 = (pb[t0]! - pa[t0]!) * (pc[t1]! - pa[t1]!) - (pb[t1]! - pa[t1]!) * (pc[t0]! - pa[t0]!);
      if (cross2 === 0) fail(`un triangolo piatto in ${lattice(lo)}`);
      area += Math.abs(cross2) / 2;
      const u = [0, 1, 2].map((j) => P[b! * 3 + j]! - P[a! * 3 + j]!), w = [0, 1, 2].map((j) => P[c! * 3 + j]! - P[a! * 3 + j]!);
      const cross = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!];
      if (cross[0]! * fused.normals[a! * 3]! + cross[1]! * fused.normals[a! * 3 + 1]! + cross[2]! * fused.normals[a! * 3 + 2]! <= 0) fail(`un triangolo guarda dentro in ${lattice(lo)}`);
      for (const [x, y] of [[a, b], [b, c], [c, a]]) {
        const key = x! < y! ? `${x}|${y}` : `${y}|${x}`;
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
    }
    const rect = (hi[t0]! - lo[t0]!) * (hi[t1]! - lo[t1]!);
    poly.rect = rect;
    if (area !== rect) fail(`i triangoli di ${lattice(lo)} coprono ${area} su ${rect}`);
    for (const [key, uses] of edges) {
      if (uses !== 1) continue;
      const [x, y] = key.split('|').map(Number);
      const [px, py] = [voxOf(fused, x!), voxOf(fused, y!)];
      const len = Math.abs(py[0]! - px[0]!) + Math.abs(py[1]! - px[1]!) + Math.abs(py[2]! - px[2]!);
      for (let j = 1; j < len; j++) {
        const at = [0, 1, 2].map((i) => px[i]! + ((py[i]! - px[i]!) / len) * j);
        if (vertices.has(lattice(at))) fail(`giunzione a T: il lato ${lattice(px)}-${lattice(py)} passa per il vertice ${lattice(at)}`);
      }
    }
    // The faces it covers: the voxels behind it.
    const n = normalOf(fused, poly.verts[0]!);
    const layer = lo[poly.a]! - (n[poly.a]! > 0 ? 1 : 0);
    const v0 = [...lo], v1 = [...hi];
    v0[poly.a] = layer;
    v1[poly.a] = layer + 1;
    for (let z = v0[2]!; z < v1[2]!; z++)
      for (let y = v0[1]!; y < v1[1]!; y++)
        for (let x = v0[0]!; x < v1[0]!; x++) {
          const key = `${faceOf(n)}|${x},${y},${z}`;
          if (drawn.has(key)) fail(`la faccia ${key} è in due poligoni`);
          drawn.set(key, poly);
        }
  }
  expect(drawn.size, 'le stesse facce, nessuna in più').toBe(faces.length);
  /** A vertex attribute at a point of a polygon: one for all, or the one of its vertices at the same coordinate along the axis it changes on. */
  const valueAt = (poly: Polygon, point: number[], read: (v: number) => number): number | undefined => {
    // A vertex there: what is drawn there is its value.
    const there = poly.verts.find((v) => voxOf(fused, v).every((c, i) => c === point[i]));
    if (there !== undefined) return read(there);
    const vals = poly.verts.map(read);
    if (vals.every((x) => x === vals[0])) return vals[0];
    for (const ax of poly.t) {
      const by = new Map<number, number>();
      const one = poly.verts.every((v, i) => {
        const c = voxOf(fused, v)[ax]!;
        if (by.has(c)) return by.get(c) === vals[i];
        by.set(c, vals[i]!);
        return true;
      });
      if (one) return by.get(point[ax]!);
    }
    return undefined;
  };
  // The six indices of each face of the flat mesh, from its first vertex.
  const flatSix = new Map<number, number[]>();
  for (let i = 0; i < flat.indices.length; i += 6) {
    const q = Math.floor(Math.min(...flat.indices.slice(i, i + 6)) / 4);
    flatSix.set(q, [...flat.indices.slice(i, i + 6)].map((x) => x - q * 4));
  }
  for (const f of faces) {
    const poly = drawn.get(f.key);
    if (!poly) {
      fail(`la faccia ${f.key} manca`);
      continue;
    }
    const grain = voxelGrain(...f.voxel);
    for (let k = 0; k < 4; k++) {
      const fv = f.quad * 4 + k;
      const at = [flat.positions[fv * 3]!, flat.positions[fv * 3 + 2]!, flat.positions[fv * 3 + 1]!].map((x, i) => Math.round(x * vpt + pivot[i]!));
      for (let i = 0; i < 3; i++) {
        const c = valueAt(poly, at, (v) => fused.colors[v * 3 + i]!);
        if (c === undefined || Math.abs(c * grain - flat.colors[fv * 3 + i]!) > 1e-6) fail(`colore di ${f.key}: ${c === undefined ? 'non lineare' : c * grain} contro ${flat.colors[fv * 3 + i]}`);
      }
      if (valueAt(poly, at, (v) => fused.part![v]!) !== flat.part![fv]) fail(`parte di ${f.key}`);
      if ((valueAt(poly, at, (v) => fused.glow?.[v] ?? 0) ?? -1) !== (flat.glow?.[fv] ?? 0)) fail(`bagliore di ${f.key}`);
      if ((valueAt(poly, at, (v) => fused.alpha?.[v] ?? 1) ?? -1) !== (flat.alpha?.[fv] ?? 1)) fail(`vetro di ${f.key}`);
      if (flat.sway) {
        const s = valueAt(poly, at, (v) => fused.sway![v]!);
        if (s === undefined || Math.abs(s - flat.sway[fv]!) > 1e-6) fail(`vento di ${f.key}`);
      }
    }
    // A face left alone: the same corners and the same diagonal.
    if (poly.rect === 1) {
      const q = poly.verts[0]!;
      for (let k = 0; k < 4; k++) for (let i = 0; i < 3; i++) if (Math.abs(flat.positions[(f.quad * 4 + k) * 3 + i]! - P[(q + k) * 3 + i]!) > 1e-6) fail(`gli angoli di ${f.key}`);
      const mine = poly.tris.flat().map((x) => x - q);
      if (mine.join() !== flatSix.get(f.quad)?.join()) fail(`la diagonale di ${f.key}`);
    }
  }
  // The glass after the opaque.
  for (let i = 0; i < fused.indices.length; i += 3) {
    const glass = (fused.alpha?.[fused.indices[i]!] ?? 1) < 1;
    if (glass !== i >= (fused.opaqueCount ?? fused.indices.length)) fail('il vetro non è dopo l’opaco');
  }
  if (flat.opaqueCount !== undefined) {
    // The glass as before, triangle by triangle in the same order: drawn without writing the depth, the order is how it blends.
    const glass = (m: MeshData) => [...m.indices.slice(m.opaqueCount)].map((v) => [...m.positions.slice(v * 3, v * 3 + 3)].join()).join('|');
    expect(glass(fused) === glass(flat), 'il vetro come prima, nello stesso ordine').toBe(true);
  }
  expect(errors).toEqual([]);
}

const box = (X: number, Y: number, Z: number, fill: (x: number, y: number, z: number) => number, alphabet = ['.', 'A', 'F', 'G']): VoxelGrid => {
  const cells = new Uint8Array(X * Y * Z);
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) cells[x + y * X + z * X * Y] = fill(x, y, z);
  return { X, Y, Z, cells, alphabet };
};
const PAL: Record<string, PaletteEntry> = { A: { color: '#808080' }, F: { color: '#ffcc66', glow: true }, G: { color: '#88ccff', alpha: 0.5 } };

/** Both meshes of a grid, with the same options but `merge`, and their check. */
function both(g: VoxelGrid, pal: Record<string, PaletteEntry>, o: MeshOptions): { flat: MeshData; fused: MeshData } {
  const flat = meshVoxels(g, pal, o);
  const fused = meshVoxels(g, pal, { ...o, merge: true });
  expectSameFaces(flat, fused, o.vpt, o.pivot ?? [g.X / 2, g.Y / 2, 0]);
  return { flat, fused };
}

describe('the faces fused (T523)', () => {
  it('a cube is six quads, its colours the flat ones over the grain', () => {
    const { flat, fused } = both(box(4, 4, 4, () => 1), PAL, { vpt: 4 });
    expect(flat.indices.length / 6).toBe(6 * 16);
    expect(fused.indices.length / 6).toBe(6);
  });

  it('keeps the occlusion: a column on a floor leaves its corners alone', () => {
    const { fused } = both(box(6, 6, 3, (x, y, z) => (z === 0 || (x === 2 && y === 2) ? 1 : 0)), PAL, { vpt: 6, underside: false });
    // The top of the floor: a ring of faces darkened round the column, the rest fused.
    expect(fused.indices.length / 6).toBeLessThan(40);
  });

  it('fuses what glows; what lets light through stays as before, its triangles in the same order (that is how it blends)', () => {
    const { flat, fused } = both(box(6, 3, 3, (x) => (x < 2 ? 1 : x < 4 ? 2 : 3)), PAL, { vpt: 3 });
    expect(fused.glow).toBeDefined();
    expect(fused.alpha).toBeDefined();
    const glass = (m: MeshData) => [...m.indices.slice(m.opaqueCount)].map((v) => [...m.positions.slice(v * 3, v * 3 + 3)].join());
    expect(glass(fused)).toEqual(glass(flat));
    expect(fused.opaqueCount!).toBeLessThan(flat.opaqueCount! / 3);
  });

  it('a limb of a figure, round its joint, with only its cells', () => {
    const req = forms.request('person', 1)!;
    const r = runForm(req);
    const limbs = rig({ ...r.grid, log: [], epoch: 0 }, r.palette).limbs;
    expect(limbs.length).toBeGreaterThan(0);
    for (const l of limbs) {
      const set = new Set(l.cells);
      const pivot: [number, number, number] = [l.joint[0] + 0.5, l.joint[1] + 0.5, l.joint[2] + 0.5];
      both(r.grid, r.palette, { vpt: req.vpt, only: (i) => set.has(i), pivot });
    }
  });

  it('the models of the seed: the same faces, fewer triangles (a structure, a tree that sways, glass, light, furniture, cover, an arm)', () => {
    const counts: Record<string, [number, number]> = {};
    for (const model of ['structure', 'quercia', 'circuito-3D', 'capsule', 'barile', 'person', 'cover-tuft', 'arm-rails', 'schermo-scritte']) {
      const req = forms.request(model, 1)!;
      const r = runForm(req);
      const { flat, fused } = both(r.grid, r.palette, { vpt: req.vpt, sway: req.sway, underside: false });
      counts[model] = [flat.indices.length / 3, fused.indices.length / 3];
      expect(fused.indices.length, model).toBeLessThanOrEqual(flat.indices.length);
      if (req.sway) {
        // A side of what sways never spans heights: where it bends is a function of the height.
        for (const poly of polygons(fused)) {
          if (poly.a === 2) continue;
          const zs = poly.verts.map((v) => voxOf(fused, v)[2]!);
          expect(Math.max(...zs) - Math.min(...zs), model).toBe(1);
        }
      }
    }
    // The structure of the seed: a third of its triangles or less.
    expect(counts.structure![1]).toBeLessThan(counts.structure![0] / 3);
  });

  it('formMeshes fuses by default, and not with merge false (the meshes of before, `?nonfuse`)', () => {
    const req = forms.request('person', 1)!;
    const r = runForm(req);
    const fused = formMeshes(r, req);
    const flat = formMeshes(r, req, { merge: false });
    expect(fused.body.voxel).toBeDefined();
    expect(flat.body.voxel).toBeUndefined();
    expect(fused.limbs.length).toBe(flat.limbs.length);
    expect(fused.body.indices.length).toBeLessThan(flat.body.indices.length);
    const moving = new Set(rig({ ...r.grid, log: [], epoch: 0 }, r.palette).limbs.flatMap((l) => l.cells));
    expect(flat.body).toEqual(meshVoxels(r.grid, r.palette, { vpt: req.vpt, sway: req.sway, only: (i) => !moving.has(i) }));
  });

  it('the grain of the shader is the grain of the mesh: the same 32 bits without sign', () => {
    // The shader's `voxelGrainOf` (materials.ts) in uint arithmetic, as the GPU does it, against `voxelGrain` of the mesh.
    const M = 2n ** 32n;
    const shader = (x: number, y: number, z: number) => {
      let h = (BigInt(x) * 374761393n + BigInt(y) * 668265263n + BigInt(z) * 2147483647n) % M;
      h = ((h ^ (h >> 13n)) * 1274126177n) % M;
      h = h ^ (h >> 16n);
      return 0.93 + 0.1 * (Number(h) / 4294967296);
    };
    let seed = 7;
    const next = (n: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
    for (let i = 0; i < 2000; i++) {
      const [x, y, z] = [next(1200), next(1200), next(600)];
      expect(Math.abs(shader(x, y, z) - voxelGrain(x, y, z)), `grana di ${x},${y},${z}`).toBeLessThan(1e-12);
    }
  });
});
