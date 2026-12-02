// Voxels → triangles for the 3D sandbox, without three.js (it runs in the worker too): one quad per
// voxel face that touches the empty, coloured from the palette, darkened at the vertices by ambient
// occlusion, with a faint per-voxel grain so large surfaces are not flat. Glowing letters are not
// occluded and carry a `glow` weight per vertex (the renderer makes them emit and bloom).
//
// Axes: the engine's x (left → right), y (back → front) and z (up) become three.js x, z and y. One tile
// is one unit, so a voxel is 1 / voxels-per-tile. The mesh's origin is the centre of the model's floor.

import type { PaletteEntry } from './engine';

export interface MeshData {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  indices: Uint32Array;
  /** Per vertex, how much the wind moves it (0 at the foot, 1 at the top): vegetation only. */
  sway?: Float32Array;
  /** Per vertex, 1 where the voxel gives light (`<color glow="True">`): only if the mesh has some. */
  glow?: Float32Array;
  /** Per vertex, which part of the model it belongs to (`partTable`), what the cartoon's ink follows (ADR-0093). */
  part?: Uint8Array;
  /** Per vertex, alpha transparency in 0..1 (<color alpha="0.5">): only if the mesh has translucent voxels. */
  alpha?: Float32Array;
  /** Number of opaque indices at start of indices array, when mesh has translucent voxels. */
  opaqueCount?: number;
  /**
   * Per vertex, four numbers (T523, only with `merge`): where the vertex is in voxels of the grid (the engine's x, y, z) and `VOXEL_ON`. A
   * fused face spans many voxels, so the grain of each one is not in the colours: the shader takes it from here (`voxelGrain`).
   */
  voxel?: Uint16Array;
}

export interface VoxelGrid {
  X: number;
  Y: number;
  Z: number;
  cells: Uint8Array;
  alphabet: string[];
}

export interface MeshOptions {
  /** Voxels per tile (20 at the lab's scale; 8 for the models of step 8A). */
  vpt: number;
  /** Only these cells (the rest counts as empty): a body without its limbs, a single limb. */
  only?: (idx: number) => boolean;
  /** Voxel coordinates that become the mesh's origin (default: the centre of the floor). */
  pivot?: [number, number, number];
  sway?: boolean;
  /** Draw the faces that look down from the floor of the grid (z = 0); default yes. The game's forms stand on the ground and leave them out (T356). */
  underside?: boolean;
  /**
   * Fuse the faces (T523, `meshMerged`): in each slice, the faces of one letter that look the same way and have one light at their four
   * corners become rectangles (greedy meshing), the grain of the voxels goes to the shader (`voxel`). The same look with fewer triangles;
   * without it the mesh of before, byte for byte.
   */
  merge?: boolean;
}

/** The fourth number of `MeshData.voxel`: the grain is on. Never 0 or 1, which an attribute missing from a geometry reads (T523). */
export const VOXEL_ON = 2;

/** The grain of a voxel, what the colour of each of its faces is multiplied by: also in the shader (`VOXEL_GRAIN` in materials.ts). */
export const voxelGrain = (x: number, y: number, z: number): number => 0.93 + 0.1 * hash(x, y, z);

const lin = (c: number) => Math.pow(c / 255, 2.2);

/** Per alphabet index: linear RGB, or null for the empty, hidden and colourless. */
export function colorTable(alphabet: string[], palette: Record<string, PaletteEntry>): Array<[number, number, number] | null> {
  return alphabet.map((ch, i) => {
    const e = palette[ch];
    if (i === 0 || !e?.color || e.hidden) return null;
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(e.color);
    return m ? [lin(parseInt(m[1], 16)), lin(parseInt(m[2], 16)), lin(parseInt(m[3], 16))] : null;
  });
}

/** Per alphabet index: alpha in 0..1 (default 1.0). */
export function alphaTable(alphabet: string[], palette: Record<string, PaletteEntry>): number[] {
  return alphabet.map((ch, i) => {
    const e = palette[ch];
    if (i === 0 || !e) return 1.0;
    if (typeof e.alpha === 'number' && Number.isFinite(e.alpha)) {
      return Math.max(0.05, Math.min(1.0, e.alpha));
    }
    return 1.0;
  });
}

/** CIE Lab of a colour `#rrggbb`, or undefined. */
function labOf(color: string | undefined): [number, number, number] | undefined {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color ?? '');
  if (!m) return undefined;
  const [r, g, b] = [m[1], m[2], m[3]].map((h) => {
    const c = parseInt(h, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** How far apart two shades of one part can be, in Lab: lightness, hue in degrees, and what counts as grey (no hue to speak of). */
const SHADE_LIGHTNESS = 25;
const SHADE_HUE = 15;
const SHADE_GREY = 10;

/** Whether two colours are shades of one thing: the same hue, not far in lightness. Two greys only have the lightness. */
function shades(p: [number, number, number], q: [number, number, number]): boolean {
  if (Math.abs(p[0] - q[0]) > SHADE_LIGHTNESS) return false;
  const [cp, cq] = [Math.hypot(p[1], p[2]), Math.hypot(q[1], q[2])];
  if (cp < SHADE_GREY && cq < SHADE_GREY) return true;
  if (cp < SHADE_GREY || cq < SHADE_GREY) return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < SHADE_GREY;
  const turn = Math.abs(Math.atan2(p[2], p[1]) - Math.atan2(q[2], q[1])) * (180 / Math.PI);
  return Math.min(turn, 360 - turn) <= SHADE_HUE;
}

/**
 * Per alphabet index, the part of the model that letter belongs to: the first letter of its group. Letters are not parts: a
 * program often scatters three greens over a crown, and a line along every one of them is the noise ADR-0093 wants gone. So
 * shades of one colour are one part, also through a third (dark, middle, light), and only a real change of colour is a border.
 * Letters that move as one limb (`<color part>`) are one part whatever their colour; what gives light or lets it through never
 * joins what does not.
 */
export function partTable(alphabet: string[], palette: Record<string, PaletteEntry>): Uint8Array {
  const root = alphabet.map((_, i) => i);
  const find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])));
  const lab = alphabet.map((ch) => labOf(palette[ch]?.color));
  const kind = (ch: string) => `${!!palette[ch]?.glow}|${(palette[ch]?.alpha ?? 1) < 1}`;
  for (let i = 1; i < alphabet.length; i++) {
    const [p, a] = [lab[i], palette[alphabet[i]]];
    if (!p) continue;
    for (let j = 1; j < i; j++) {
      const [q, b] = [lab[j], palette[alphabet[j]]];
      if (!q || kind(alphabet[i]) !== kind(alphabet[j]) || a?.part !== b?.part) continue;
      if (a?.part || shades(p, q)) root[Math.max(find(i), find(j))] = Math.min(find(i), find(j));
    }
  }
  return Uint8Array.from(alphabet.map((_, i) => find(i)));
}

// Faces: normal (engine axes), the four corners (as offsets 0/1), and the two tangent axes for AO.
const FACES: Array<{ n: [number, number, number]; corners: Array<[number, number, number]> }> = [
  { n: [1, 0, 0], corners: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
  { n: [-1, 0, 0], corners: [[0, 1, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1]] },
  { n: [0, 1, 0], corners: [[1, 1, 0], [0, 1, 0], [0, 1, 1], [1, 1, 1]] },
  { n: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], corners: [[0, 1, 0], [1, 1, 0], [1, 0, 0], [0, 0, 0]] },
];

/** Per face and corner, the two offsets (along the face's tangent axes) of the neighbours the ambient occlusion looks at. */
const AO: Array<Array<[[number, number, number], [number, number, number]]>> = FACES.map((f) => {
  const t = [0, 1, 2].filter((a) => f.n[a] === 0);
  return f.corners.map(([cx, cy, cz]) => {
    const d = [cx * 2 - 1, cy * 2 - 1, cz * 2 - 1];
    const a1: [number, number, number] = [0, 0, 0], a2: [number, number, number] = [0, 0, 0];
    a1[t[0]] = d[t[0]];
    a2[t[1]] = d[t[1]];
    return [a1, a2];
  });
});

const hash = (x: number, y: number, z: number) => {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/**
 * Voxels → triangles, in two passes (T356): the first counts the faces that touch the empty, the second writes them into arrays of
 * their final size. The same quads, vertices, colours and winding as before, in the same order (the fingerprints of the seed's models do
 * not change); without the arrays of numbers that grew by push, whose peak was eight times the mesh (the farm of 20 × 20 tiles: 440 MB
 * in Node for 57 MB of mesh). `underside: false` leaves out the faces that look down from the floor of the grid (z = 0), which a thing
 * standing on the ground never shows: half the mesh of a large flat structure.
 */
export function meshVoxels(g: VoxelGrid, palette: Record<string, PaletteEntry>, o: MeshOptions): MeshData {
  if (o.merge) return meshMerged(g, palette, o);
  const { X, Y, Z, cells } = g;
  const XY = X * Y;
  const colors = colorTable(g.alphabet, palette);
  const glows = g.alphabet.map((ch) => !!palette[ch]?.glow);
  const alphas = alphaTable(g.alphabet, palette);
  const parts = partTable(g.alphabet, palette);
  const only = o.only;
  const underside = o.underside !== false;
  const solid = (x: number, y: number, z: number) => {
    if (x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z >= Z) return false;
    const i = x + y * X + z * XY;
    return colors[cells[i]] !== null && (!only || only(i));
  };
  const cellAt = (x: number, y: number, z: number): number => {
    if (x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z >= Z) return 0;
    const i = x + y * X + z * XY;
    return !only || only(i) ? cells[i] : 0;
  };
  /** Whether a face of a cell is drawn: it touches the empty, or glass against something else; never under the floor if not asked. */
  const drawn = (x: number, y: number, z: number, cell: number, alphaVal: number, f: number): boolean => {
    const [nx, ny, nz] = FACES[f].n;
    if (!underside && nz < 0 && z === 0) return false;
    const nCell = cellAt(x + nx, y + ny, z + nz);
    if (colors[nCell] !== null && nCell !== 0) {
      const nAlpha = alphas[nCell];
      // Both opaque: a hidden inner face. Both translucent and of one material: an inner face too.
      if (alphaVal >= 1.0 && nAlpha >= 1.0) return false;
      if (alphaVal < 1.0 && nAlpha < 1.0 && cell === nCell) return false;
    }
    return true;
  };
  const s = 1 / o.vpt;
  const [px, py, pz] = o.pivot ?? [X / 2, Y / 2, 0];
  // Top of the model, for the sway weight.
  let top = 1;
  if (o.sway) for (let i = cells.length - 1; i >= 0; i--) if (colors[cells[i]]) {
    top = Math.floor(i / XY) + 1;
    break;
  }
  // Pass 1: how many faces, opaque and translucent; whether anything glows or lets light through (as a cell, drawn or not).
  let nOpaque = 0, nTrans = 0;
  let glowing = false;
  let hasTranslucent = false;
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const i = x + y * X + z * XY;
        const cell = cells[i];
        if (!colors[cell] || (only && !only(i))) continue;
        if (glows[cell]) glowing = true;
        const alphaVal = alphas[cell];
        if (alphaVal < 1.0) hasTranslucent = true;
        for (let f = 0; f < 6; f++) if (drawn(x, y, z, cell, alphaVal, f)) alphaVal < 1.0 ? nTrans++ : nOpaque++;
      }
  const faces = nOpaque + nTrans;
  const V = faces * 4;
  const positions = new Float32Array(V * 3);
  const normals = new Float32Array(V * 3);
  const col = new Float32Array(V * 3);
  const part = new Uint8Array(V);
  const sway = o.sway ? new Float32Array(V) : undefined;
  const glow = glowing ? new Float32Array(V) : undefined;
  const alpha = hasTranslucent ? new Float32Array(V) : undefined;
  const indices = new Uint32Array(faces * 6);
  // Pass 2: the vertices in scan order, the indices of the opaque faces first and those of the translucent after.
  let v = 0;
  let io = 0, it = nOpaque * 6;
  const light4 = [0, 0, 0, 0];
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const i = x + y * X + z * XY;
        const cell = cells[i];
        const c = colors[cell];
        if (!c || (only && !only(i))) continue;
        const grain = 0.93 + 0.1 * hash(x, y, z);
        const isGlow = glows[cell];
        const alphaVal = alphas[cell];
        const flat = isGlow || alphaVal < 1.0;
        for (let f = 0; f < 6; f++) {
          if (!drawn(x, y, z, cell, alphaVal, f)) continue;
          const face = FACES[f];
          const [nx, ny, nz] = face.n;
          const ox = x + nx, oy = y + ny, oz = z + nz;
          const base = v;
          for (let k = 0; k < 4; k++) {
            const [cx, cy, cz] = face.corners[k];
            // Ambient occlusion: the two side neighbours and the corner, in front of the face.
            const [a1, a2] = AO[f][k];
            const s1 = solid(ox + a1[0], oy + a1[1], oz + a1[2]);
            const s2 = solid(ox + a2[0], oy + a2[1], oz + a2[2]);
            const sc = solid(ox + a1[0] + a2[0], oy + a1[1] + a2[1], oz + a1[2] + a2[2]);
            const occ = s1 && s2 ? 3 : (s1 ? 1 : 0) + (s2 ? 1 : 0) + (sc ? 1 : 0);
            const light = flat ? grain : (1 - occ * 0.17) * grain;
            const vx = x + cx, vy = y + cy, vz = z + cz;
            const p3 = v * 3;
            positions[p3] = (vx - px) * s;
            positions[p3 + 1] = (vz - pz) * s;
            positions[p3 + 2] = (vy - py) * s;
            normals[p3] = nx;
            normals[p3 + 1] = nz;
            normals[p3 + 2] = ny;
            const r = c[0] * light, gr = c[1] * light;
            col[p3] = r;
            col[p3 + 1] = gr;
            col[p3 + 2] = c[2] * light;
            light4[k] = r + gr;
            part[v] = parts[cell];
            if (glow) glow[v] = isGlow ? 1 : 0;
            if (alpha) alpha[v] = alphaVal;
            if (sway) {
              const h = Math.max(0, vz / top - 0.25) / 0.75;
              sway[v] = h * h;
            }
            v++;
          }
          // The diagonal that keeps the occlusion smooth. Swapping y and z mirrors the corners, so the
          // triangles go round the other way to face out in three.js.
          let at = alphaVal < 1.0 ? it : io;
          if (light4[0] + light4[2] >= light4[1] + light4[3]) {
            indices[at++] = base; indices[at++] = base + 2; indices[at++] = base + 1;
            indices[at++] = base; indices[at++] = base + 3; indices[at++] = base + 2;
          } else {
            indices[at++] = base + 1; indices[at++] = base + 3; indices[at++] = base + 2;
            indices[at++] = base + 1; indices[at++] = base; indices[at++] = base + 3;
          }
          if (alphaVal < 1.0) it = at;
          else io = at;
        }
      }
  return {
    positions,
    normals,
    colors: col,
    indices,
    part,
    ...(sway ? { sway } : {}),
    ...(glow ? { glow } : {}),
    ...(alpha ? { alpha, opaqueCount: nOpaque * 6 } : {}),
  };
}

/** Per face of `FACES`, its normal axis and its two tangent axes (in the order of `AO`). */
const AXES: Array<[a: number, t0: number, t1: number]> = FACES.map((f) => {
  const a = f.n.findIndex((c) => c !== 0);
  const [t0, t1] = [0, 1, 2].filter((x) => x !== a);
  return [a, t0!, t1!];
});

/**
 * Per face of `FACES`, its corners by side: the two at the start and the two at the end of its first tangent axis, then of its second
 * (at the start of an axis: where the corner's offset is 0 along it, as `FACES` writes them).
 */
const SIDES_OF: Array<Array<readonly [number, number]>> = FACES.map((f, i) => {
  const [, t0, t1] = AXES[i]!;
  const side = (axis: number, end: number) => [0, 1, 2, 3].filter((k) => f.corners[k]![axis] === end) as unknown as readonly [number, number];
  return [side(t0, 0), side(t0, 1), side(t1, 0), side(t1, 1)];
});

/** The numbers of a quad in `meshMerged`'s list: its face, its first voxel (x, y, z), its voxels along the two tangent axes, its cell, its occlusion. */
const QUAD = 8;

/**
 * Voxels → triangles with the faces fused (T523, ADR-0287): the faces `meshVoxels` draws, with the same colours, light, occlusion, parts,
 * glow, glass and sway, but in each slice the faces of one letter that look the same way are joined into rectangles, greedily, where the
 * light lets them: one light at their four corners (no occlusion or the same at every corner: a wall, a floor, a roof away from its edges;
 * every face of what glows) in two dimensions, the same light at both ends along an axis (the shaded strip at the foot of a wall) along that
 * axis; so a rectangle is interpolated as its faces were, with either diagonal. A face whose corners differ stays alone, with its diagonal as
 * before; the glass is never fused and keeps its order (it is drawn without writing the depth: the order is how it blends). What a fused face
 * cannot carry is the grain of each voxel, which `meshVoxels` puts in the colours: here the colours are without it, and each vertex says where
 * it is in the grid (`voxel`), from which the shader takes the grain of the voxel under each pixel (`voxelGrain`). The sway of the vegetation
 * is a function of the height: a side never fuses across heights. A side of a rectangle gets a vertex wherever a corner of another face lies
 * on it: no T-junction, no pixel left undrawn between the two.
 */
function meshMerged(g: VoxelGrid, palette: Record<string, PaletteEntry>, o: MeshOptions): MeshData {
  const { X, Y, Z, cells } = g;
  const XY = X * Y;
  const D = [X, Y, Z];
  const colors = colorTable(g.alphabet, palette);
  const glows = g.alphabet.map((ch) => !!palette[ch]?.glow);
  const alphas = alphaTable(g.alphabet, palette);
  const parts = partTable(g.alphabet, palette);
  /** What has no occlusion: what glows and what lets light through (`flat` of `meshVoxels`). */
  const flats = g.alphabet.map((_, i) => glows[i]! || alphas[i]! < 1.0);
  const only = o.only;
  const underside = o.underside !== false;
  const solid = (x: number, y: number, z: number) => {
    if (x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z >= Z) return false;
    const i = x + y * X + z * XY;
    return colors[cells[i]] !== null && (!only || only(i));
  };
  const cellAt = (x: number, y: number, z: number): number => {
    if (x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z >= Z) return 0;
    const i = x + y * X + z * XY;
    return !only || only(i) ? cells[i] : 0;
  };
  /** As `drawn` in `meshVoxels`. */
  const drawn = (x: number, y: number, z: number, cell: number, f: number): boolean => {
    const [nx, ny, nz] = FACES[f].n;
    if (!underside && nz < 0 && z === 0) return false;
    const nCell = cellAt(x + nx, y + ny, z + nz);
    if (colors[nCell] !== null && nCell !== 0) {
      const alphaVal = alphas[cell], nAlpha = alphas[nCell];
      if (alphaVal >= 1.0 && nAlpha >= 1.0) return false;
      if (alphaVal < 1.0 && nAlpha < 1.0 && cell === nCell) return false;
    }
    return true;
  };
  /** The occlusion at the four corners of a face, two bits a corner, as `meshVoxels` counts it. */
  const occlusion = (f: number, x: number, y: number, z: number): number => {
    const [nx, ny, nz] = FACES[f].n;
    const ox = x + nx, oy = y + ny, oz = z + nz;
    let packed = 0;
    for (let k = 0; k < 4; k++) {
      const [a1, a2] = AO[f][k];
      const s1 = solid(ox + a1[0], oy + a1[1], oz + a1[2]);
      const s2 = solid(ox + a2[0], oy + a2[1], oz + a2[2]);
      const sc = solid(ox + a1[0] + a2[0], oy + a1[1] + a2[1], oz + a1[2] + a2[2]);
      packed |= (s1 && s2 ? 3 : (s1 ? 1 : 0) + (s2 ? 1 : 0) + (sc ? 1 : 0)) << (2 * k);
    }
    return packed;
  };
  const sway = !!o.sway;
  // Pass 1: the quads. A slice of a face at a time: which of its cells have the face, and how its light goes along each axis.
  let quads = new Int32Array(QUAD * 4096);
  let nq = 0;
  let glowing = false, hasTranslucent = false;
  const push = (f: number, x: number, y: number, z: number, w: number, h: number, cell: number, occ: number) => {
    if ((nq + 1) * QUAD > quads.length) {
      const grown = new Int32Array(quads.length * 2);
      grown.set(quads);
      quads = grown;
    }
    const at = nq * QUAD;
    quads[at] = f;
    quads[at + 1] = x;
    quads[at + 2] = y;
    quads[at + 3] = z;
    quads[at + 4] = w;
    quads[at + 5] = h;
    quads[at + 6] = cell;
    quads[at + 7] = occ;
    nq++;
    if (alphas[cell] < 1.0) hasTranslucent = true;
    if (glows[cell]) glowing = true;
  };
  // Pass 1a: every face drawn, as `meshVoxels` finds them (the voxels in order, six faces each), into a list for each way a face looks:
  // the voxel, its key along the first tangent axis and along the second (the light at the two sides across it; -1 where its light changes
  // along it), its occlusion.
  const same = (occ: number, [i, j]: readonly [number, number]) => ((occ >> (2 * i)) & 3) === ((occ >> (2 * j)) & 3);
  const occAt = (occ: number, [i]: readonly [number, number]) => (occ >> (2 * i)) & 3;
  const lists = FACES.map(() => new Int32Array(4 * 1024));
  const counts = new Int32Array(6);
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const i = x + y * X + z * XY;
        const cell = cells[i]!;
        if (!colors[cell] || (only && !only(i))) continue;
        for (let f = 0; f < 6; f++) {
          if (!drawn(x, y, z, cell, f)) continue;
          // What lets light through is drawn without writing the depth, so the order of its triangles is how it blends: never fused,
          // each face in the order of `meshVoxels` (the voxels in order, six faces each), the glass of before.
          if (alphas[cell]! < 1.0) {
            push(f, x, y, z, 1, 1, cell, 0);
            continue;
          }
          const occ = flats[cell] ? 0 : occlusion(f, x, y, z);
          const [lo0, hi0, lo1, hi1] = SIDES_OF[f]!;
          let list = lists[f]!;
          const at = counts[f]! * 4;
          if (at + 4 > list.length) {
            const grown = new Int32Array(list.length * 2);
            grown.set(list);
            lists[f] = list = grown;
          }
          list[at] = i;
          list[at + 1] = same(occ, lo1) && same(occ, hi1) ? 1 + cell * 16 + occAt(occ, lo1) * 4 + occAt(occ, hi1) : -1;
          list[at + 2] = same(occ, lo0) && same(occ, hi0) ? 1 + cell * 16 + occAt(occ, lo0) * 4 + occAt(occ, hi0) : -1;
          list[at + 3] = occ;
          counts[f]!++;
        }
      }
  // Pass 1b: for each way a face looks, a slice at a time, its faces in a mask, and greedily from each face not yet taken: along the
  // first tangent axis while the light is the same at both ends, then, where it is one light at the four corners, rows of that width
  // along the second; or, where it changes along the first, along the second alone.
  const p = [0, 0, 0];
  for (let f = 0; f < 6; f++) {
    const [a, t0, t1] = AXES[f]!;
    const U = D[t0]!, V = D[t1]!, S = D[a]!;
    const list = lists[f]!, nf = counts[f]!;
    lists[f] = new Int32Array(0);
    // The faces by slice, in the order they came (a slice's in rows along the second axis, along the first in each).
    const sliceOf = (k: number) => {
      const i = list[k * 4]!;
      return a === 0 ? i % X : a === 1 ? Math.floor(i / X) % Y : Math.floor(i / XY);
    };
    const first = new Int32Array(S + 1);
    for (let k = 0; k < nf; k++) first[sliceOf(k) + 1]!++;
    for (let s = 0; s < S; s++) first[s + 1]! += first[s]!;
    const order = new Int32Array(nf);
    const next = first.slice(0, S);
    for (let k = 0; k < nf; k++) order[next[sliceOf(k)]!++] = k;
    const has = new Uint8Array(U * V);
    const along = new Int32Array(U * V);
    const across = new Int32Array(U * V);
    const occs = new Uint8Array(U * V);
    const cellOf = new Int32Array(U * V);
    // A side of what sways is fused along the ground, never up its height.
    const free0 = !(sway && t0 === 2), free1 = !(sway && t1 === 2);
    const uv = (i: number) => {
      p[0] = i % X;
      p[1] = Math.floor(i / X) % Y;
      p[2] = Math.floor(i / XY);
      return p[t0]! + p[t1]! * U;
    };
    for (let s = 0; s < S; s++) {
      for (let o = first[s]!; o < first[s + 1]!; o++) {
        const k = order[o]! * 4;
        const m = uv(list[k]!);
        has[m] = 1;
        along[m] = list[k + 1]!;
        across[m] = list[k + 2]!;
        occs[m] = list[k + 3]!;
        cellOf[m] = cells[list[k]!]!;
      }
      for (let o = first[s]!; o < first[s + 1]!; o++) {
        const m = uv(list[order[o]! * 4]!);
        if (!has[m]) continue;
        const u = m % U, v = Math.floor(m / U);
        const k0 = along[m]!, k1 = across[m]!;
        let w = 1, h = 1;
        if (k0 > 0 && free0) while (u + w < U && has[m + w] && along[m + w] === k0) w++;
        if (k0 > 0 && k1 > 0) {
          if (free1)
            grow: while (v + h < V) {
              const row = m + h * U;
              for (let j = 0; j < w; j++) if (!has[row + j] || along[row + j] !== k0 || across[row + j] !== k1) break grow;
              h++;
            }
        } else if (k1 > 0 && w === 1 && free1) while (v + h < V && has[m + h * U] && across[m + h * U] === k1) h++;
        for (let j = 0; j < h; j++) has.fill(0, m + j * U, m + j * U + w);
        p[a] = s;
        p[t0] = u;
        p[t1] = v;
        push(f, p[0]!, p[1]!, p[2]!, w, h, cellOf[m]!, occs[m]!);
      }
    }
  }
  const s = 1 / o.vpt;
  const [px, py, pz] = o.pivot ?? [X / 2, Y / 2, 0];
  let top = 1;
  if (sway) for (let i = cells.length - 1; i >= 0; i--) if (colors[cells[i]]) {
    top = Math.floor(i / XY) + 1;
    break;
  }
  // The corners of the quads, in voxels; and where they are, a bit a point of the lattice.
  const e = [0, 0, 0];
  const cornerOf = (q: number, k: number): void => {
    const at = q * QUAD;
    const f = quads[at]!;
    const [, t0, t1] = AXES[f]!;
    const corner = FACES[f]!.corners[k]!;
    // The corner of the unit face, stretched along the tangent axes over the voxels the quad spans.
    e[0] = corner[0];
    e[1] = corner[1];
    e[2] = corner[2];
    e[t0] *= quads[at + 4]!;
    e[t1] *= quads[at + 5]!;
    e[0] += quads[at + 1]!;
    e[1] += quads[at + 2]!;
    e[2] += quads[at + 3]!;
  };
  const XX = X + 1, YY = Y + 1;
  const bits = new Uint32Array(Math.ceil((XX * YY * (Z + 1)) / 32));
  const point = (x: number, y: number, z: number) => x + XX * (y + YY * z);
  for (let q = 0; q < nq; q++)
    for (let k = 0; k < 4; k++) {
      cornerOf(q, k);
      const i = point(e[0]!, e[1]!, e[2]!);
      bits[i >>> 5]! |= 1 << (i & 31);
    }
  // Each quad as the points round it: its four corners and, on the sides of a fused one, every corner of another quad that lies there.
  // Without them a side would pass by a corner of its neighbour (a T-junction), and between the two the GPU leaves a pixel undrawn now
  // and then: a crack, which the ink makes a dark dot. Four numbers a point: where (x, y, z), and the corner whose light it has (the side's
  // start: a fused quad has one light along the axis it was fused along, and no side across it longer than a voxel).
  let around = new Int32Array(16 * nq + 64);
  let n = 0;
  const start = new Int32Array(nq + 1);
  /** Where its corner 1 and its corner 3 are round a quad: the fan from corner 0 is the triangles between them. */
  const one = new Int32Array(nq), three = new Int32Array(nq);
  let nOpaqueIndices = 0, nIndices = 0;
  const add = (x: number, y: number, z: number, k: number) => {
    if (n * 4 + 4 > around.length) {
      const grown = new Int32Array(around.length * 2);
      grown.set(around);
      around = grown;
    }
    around[n * 4] = x;
    around[n * 4 + 1] = y;
    around[n * 4 + 2] = z;
    around[n * 4 + 3] = k;
    n++;
  };
  const from = [0, 0, 0];
  for (let q = 0; q < nq; q++) {
    start[q] = n;
    const fused = quads[q * QUAD + 4]! > 1 || quads[q * QUAD + 5]! > 1;
    for (let k = 0; k < 4; k++) {
      if (k === 1) one[q] = n - start[q]!;
      if (k === 3) three[q] = n - start[q]!;
      cornerOf(q, k);
      add(e[0]!, e[1]!, e[2]!, k);
      if (!fused) continue;
      from[0] = e[0]!;
      from[1] = e[1]!;
      from[2] = e[2]!;
      cornerOf(q, (k + 1) & 3);
      const dx = Math.sign(e[0]! - from[0]!), dy = Math.sign(e[1]! - from[1]!), dz = Math.sign(e[2]! - from[2]!);
      const len = Math.abs(e[0]! - from[0]!) + Math.abs(e[1]! - from[1]!) + Math.abs(e[2]! - from[2]!);
      for (let j = 1; j < len; j++) {
        const x = from[0]! + dx * j, y = from[1]! + dy * j, z = from[2]! + dz * j;
        const i = point(x, y, z);
        if ((bits[i >>> 5]! >>> (i & 31)) & 1) add(x, y, z, k);
      }
    }
    const count = 3 * (n - start[q]! - 2);
    nIndices += count;
    if (alphas[quads[q * QUAD + 6]!]! >= 1.0) nOpaqueIndices += count;
  }
  start[nq] = n;
  // Pass 2: the vertices in the order of the quads, the indices of the opaque quads first and those of the translucent after.
  const nV = n;
  const positions = new Float32Array(nV * 3);
  const normals = new Float32Array(nV * 3);
  const col = new Float32Array(nV * 3);
  const part = new Uint8Array(nV);
  const voxel = new Uint16Array(nV * 4);
  const swayOut = sway ? new Float32Array(nV) : undefined;
  const glow = glowing ? new Float32Array(nV) : undefined;
  const alpha = hasTranslucent ? new Float32Array(nV) : undefined;
  const indices = new Uint32Array(nIndices);
  let v = 0;
  let io = 0, it = nOpaqueIndices;
  const light4 = [0, 0, 0, 0];
  for (let q = 0; q < nq; q++) {
    const at = q * QUAD;
    const f = quads[at]!, x = quads[at + 1]!, y = quads[at + 2]!, z = quads[at + 3]!, w = quads[at + 4]!, h = quads[at + 5]!, cell = quads[at + 6]!, occ = quads[at + 7]!;
    const [nx, ny, nz] = FACES[f]!.n;
    const c = colors[cell]!;
    const alphaVal = alphas[cell]!;
    const flat = flats[cell]!;
    const isGlow = glows[cell]!;
    const fused = w > 1 || h > 1;
    const base = v;
    // The diagonal of a face left alone is chosen as `meshVoxels` chooses it, with the grain: two diagonals almost as good do not swap.
    const grain = fused ? 1 : voxelGrain(x, y, z);
    for (let a = start[q]!; a < start[q + 1]!; a++) {
      const vx = around[a * 4]!, vy = around[a * 4 + 1]!, vz = around[a * 4 + 2]!, k = around[a * 4 + 3]!;
      const occK = (occ >> (2 * k)) & 3;
      const light = flat ? 1 : 1 - occK * 0.17;
      const p3 = v * 3;
      positions[p3] = (vx - px) * s;
      positions[p3 + 1] = (vz - pz) * s;
      positions[p3 + 2] = (vy - py) * s;
      normals[p3] = nx;
      normals[p3 + 1] = nz;
      normals[p3 + 2] = ny;
      col[p3] = c[0] * light;
      col[p3 + 1] = c[1] * light;
      col[p3 + 2] = c[2] * light;
      if (!fused) {
        const lit = flat ? grain : (1 - occK * 0.17) * grain;
        light4[k] = c[0] * lit + c[1] * lit;
      }
      part[v] = parts[cell]!;
      const v4 = v * 4;
      voxel[v4] = vx;
      voxel[v4 + 1] = vy;
      voxel[v4 + 2] = vz;
      voxel[v4 + 3] = VOXEL_ON;
      if (glow) glow[v] = isGlow ? 1 : 0;
      if (alpha) alpha[v] = alphaVal;
      if (swayOut) {
        const hh = Math.max(0, vz / top - 0.25) / 0.75;
        swayOut[v] = hh * hh;
      }
      v++;
    }
    let to = alphaVal < 1.0 ? it : io;
    if (fused) {
      // The points round the quad in n - 2 triangles, none flat, every point a corner of one: a fan from the corner 0 over the far sides
      // (from the corner 1 to the corner 3), and in the place of its first and its last triangle, where a near side has points, a fan from
      // their third point over that side. Each triangle (a, b, c) goes round the other way, (a, c, b): swapping y and z mirrors the corners,
      // as `meshVoxels`' (0, 2, 1) faces out in three.js.
      const m = start[q + 1]! - start[q]!, i1 = one[q]!, i3 = three[q]!;
      const tri = (a: number, b: number, c: number) => {
        indices[to++] = base + a;
        indices[to++] = base + (c % m);
        indices[to++] = base + b;
      };
      for (let i = i1; i < i3; i++) {
        if (i === i1 && i1 > 1) for (let j = 0; j < i1; j++) tri(i1 + 1, j, j + 1);
        else if (i === i3 - 1 && m - i3 > 1) for (let j = i3; j < m; j++) tri(i3 - 1, j, j + 1);
        else tri(0, i, i + 1);
      }
    } else if (light4[0]! + light4[2]! >= light4[1]! + light4[3]!) {
      indices[to++] = base; indices[to++] = base + 2; indices[to++] = base + 1;
      indices[to++] = base; indices[to++] = base + 3; indices[to++] = base + 2;
    } else {
      indices[to++] = base + 1; indices[to++] = base + 3; indices[to++] = base + 2;
      indices[to++] = base + 1; indices[to++] = base; indices[to++] = base + 3;
    }
    if (alphaVal < 1.0) it = to;
    else io = to;
  }
  return {
    positions,
    normals,
    colors: col,
    indices,
    part,
    voxel,
    ...(swayOut ? { sway: swayOut } : {}),
    ...(glow ? { glow } : {}),
    ...(alpha ? { alpha, opaqueCount: nOpaqueIndices } : {}),
  };
}


/**
 * What one can stand on: per voxel column, how many voxels of solid start at the floor and go up without
 * a gap (at most 255), if no more than `cap`, else 0. Without a cap every column has its height: a step of a
 * stair is a floor as high as it is, and whether one gets up there is a matter of the steps around (ADR-0043).
 */
export function floors(g: VoxelGrid, palette: Record<string, PaletteEntry>, cap = Infinity): Uint8Array {
  const colors = colorTable(g.alphabet, palette);
  const out = new Uint8Array(g.X * g.Y);
  const XY = g.X * g.Y;
  for (let i = 0; i < XY; i++) {
    let h = 0;
    while (h < g.Z && colors[g.cells[i + h * XY]]) h++;
    out[i] = h <= cap ? Math.min(255, h) : 0;
  }
  return out;
}

/** Every floor of a model, per voxel column (T53b): the heights one may stand at, bottom up, from `start[i]` to `start[i + 1]`. */
export interface Levels {
  start: Uint32Array;
  /** The height (voxels) of each floor: the top of a run of solid, or 0 if the column starts empty. */
  z: Uint16Array;
  /** Where the run of solid under each floor starts (voxels; 0 for the ground of a column that starts empty): what a jump meets (T56b). */
  base: Uint16Array;
  /** Whether something solid is between `from` and `to` voxels above that floor (a ceiling too low). */
  block: Uint8Array;
}

/**
 * Every floor of every column (T53b): the top of each run of solid (the ground storey, the floor above, the roof),
 * and the ground itself where the column starts empty; for each, whether a body standing there hits its head.
 * With `fill` (T52b, a model that goes under the ground) a column is solid below `fill[i]` voxels too: the earth
 * around a cellar, where the model has nothing under the ground.
 */
export function surfaces(g: VoxelGrid, palette: Record<string, PaletteEntry>, from: number, to: number, fill?: Uint16Array): Levels {
  const colors = colorTable(g.alphabet, palette);
  const XY = g.X * g.Y;
  const solid = (i: number, z: number) => (fill && fill[i] > z) || !!colors[g.cells[i + z * XY]];
  const start = new Uint32Array(XY + 1);
  const zs: number[] = [];
  const bases: number[] = [];
  const blocks: number[] = [];
  const add = (i: number, z: number, b0: number) => {
    zs.push(z);
    bases.push(b0);
    let b = 0;
    for (let k = Math.max(0, z + from); k < Math.min(g.Z, z + to); k++)
      if (solid(i, k)) {
        b = 1;
        break;
      }
    blocks.push(b);
  };
  for (let i = 0; i < XY; i++) {
    start[i] = zs.length;
    let z = 0;
    if (!solid(i, 0)) add(i, 0, 0);
    while (z < g.Z) {
      while (z < g.Z && !solid(i, z)) z++;
      if (z >= g.Z) break;
      const b0 = z;
      while (z < g.Z && solid(i, z)) z++;
      add(i, z, b0);
    }
  }
  start[XY] = zs.length;
  return { start, z: Uint16Array.from(zs), base: Uint16Array.from(bases), block: Uint8Array.from(blocks) };
}

/** Where a person or an animal can stand: per voxel column, whether something solid is at body height. */
export function footprint(g: VoxelGrid, palette: Record<string, PaletteEntry>, from: number, to: number): Uint8Array {
  const colors = colorTable(g.alphabet, palette);
  const out = new Uint8Array(g.X * g.Y);
  const XY = g.X * g.Y;
  for (let z = Math.max(0, from); z < Math.min(g.Z, to); z++)
    for (let i = 0; i < XY; i++) if (colors[g.cells[i + z * XY]]) out[i] = 1;
  return out;
}

// --- A building that rises by stages (T245e, ADR-0148) ---------------------------------------------------------------
// The program of a structure runs once, with its seed; the grid it gives is shown filtered by the stage of its venture: the lot
// marked with stakes and a rope (0), the ground storey (0.2), the walls up to the base of the roof (0.7), the whole with its lights
// off (0.9), finished (1). The palette has no classes of voxels (a letter is a colour): the stages are heights, not materials.

/** The letters of what the kernel adds to a site: the scaffolding (wood) and the stakes with their rope. */
export const SCAFFOLD_LETTER = 'ǂ';
export const STAKE_LETTER = 'ǀ';
const SITE_PALETTE: Record<string, PaletteEntry> = { [SCAFFOLD_LETTER]: { name: 'impalcatura', color: '#9b7653' }, [STAKE_LETTER]: { name: 'picchetti', color: '#d8c79a' } };

export interface StageHeights {
  /** The top of the ground storey (voxels): the end of the first full layer from the ground, at least one voxel. */
  floor: number;
  /** Where the roof begins: the start of the last full layer above the ground storey (the whole height if there is none). */
  roof: number;
  /** One above the highest voxel. */
  top: number;
}

/**
 * The heights of a finished grid that the stages cut at, from the grid alone: a layer is full when at least 60 % of the columns of
 * the building have something there. `base`: voxels under the ground (a cellar), which no stage shows before the roof.
 */
export function stageHeights(g: VoxelGrid, palette: Record<string, PaletteEntry>, base = 0): StageHeights {
  const colors = colorTable(g.alphabet, palette);
  const XY = g.X * g.Y;
  const any = new Uint8Array(XY);
  let top = base;
  const layer = new Uint32Array(g.Z);
  for (let z = base; z < g.Z; z++)
    for (let i = 0; i < XY; i++)
      if (colors[g.cells[i + z * XY]]) {
        any[i] = 1;
        layer[z]++;
        top = z + 1;
      }
  const cols = any.reduce((n, a) => n + a, 0);
  const full = (z: number) => cols > 0 && layer[z] / cols >= 0.6;
  const runs: Array<[number, number]> = [];
  for (let z = base; z < top; z++) {
    if (!full(z)) continue;
    const s = z;
    while (z < top && full(z)) z++;
    runs.push([s, z]);
  }
  let floor = base + 1;
  if (runs.length && runs[0][0] <= base + 2) floor = Math.max(floor, runs[0][1]);
  const above = runs.filter(([s]) => s > floor);
  let roof = above.length ? above[above.length - 1][0] : top;
  if (roof <= floor) roof = top;
  return { floor: Math.min(floor, top), roof, top };
}

/** The visible height at a stage (voxels): nothing at 0, the ground storey up to 0.2, then up to the base of the roof at 0.7, the whole from 0.9. */
export function stageHeight(h: StageHeights, stadio: number): number {
  const s = Math.max(0, Math.min(1, Number.isFinite(stadio) ? stadio : 1));
  if (s <= 0) return 0;
  if (s <= 0.2) return h.floor;
  if (s < 0.9) return Math.round(h.floor + (h.roof - h.floor) * Math.min(1, (s - 0.2) / 0.5));
  return h.top;
}

export interface StageOptions {
  /** Voxels under the ground. */
  base?: number;
  /** Voxels per tile: the spacing of the scaffolding and the height of the stakes. */
  vpt?: number;
  /** The scaffolding and the stakes (for drawing); without them the grid is what a body meets (for the footprint and the floors). */
  site?: boolean;
}

/**
 * A finished grid as the stage shows it (a pure function): the voxels above the stage's height are taken away. With `site` the
 * kernel's site is added around it, one voxel outside the building on every side (the grid grows by one each way, so its centre
 * stays): stakes at the corners and a rope at stage 0, scaffolding (poles and boards every tile) up to above the height while it is
 * under way. Under 1 the lights are off: the palette returned has no glow. At 1, the grid and the palette as they are.
 */
export function stageGrid(g: VoxelGrid, palette: Record<string, PaletteEntry>, stadio: number, o: StageOptions = {}): { grid: VoxelGrid; palette: Record<string, PaletteEntry> } {
  const s = Math.max(0, Math.min(1, Number.isFinite(stadio) ? stadio : 1));
  if (s >= 1) return { grid: g, palette };
  const base = o.base ?? 0;
  const h = stageHeights(g, palette, base);
  const cut = s >= 0.9 ? g.Z : stageHeight(h, s);
  const unlit: Record<string, PaletteEntry> = {};
  for (const [k, e] of Object.entries(palette)) unlit[k] = e.glow ? { ...e, glow: false } : e;
  const XY = g.X * g.Y;
  const kept = new Uint8Array(g.cells);
  for (let z = 0; z < g.Z; z++) if (z >= cut || (s < 0.9 && z < base)) kept.fill(0, z * XY, (z + 1) * XY);
  if (!o.site) return { grid: { ...g, cells: kept }, palette: unlit };
  // One voxel more on every side, and the two letters of the site in the alphabet.
  const X = g.X + 2, Y = g.Y + 2, Z = g.Z;
  const alphabet = [...g.alphabet];
  const letter = (c: string) => (alphabet.includes(c) ? alphabet.indexOf(c) : alphabet.push(c) - 1);
  const pole = letter(SCAFFOLD_LETTER);
  const rope = letter(STAKE_LETTER);
  const cells = new Uint8Array(X * Y * Z);
  for (let z = 0; z < Z; z++) for (let y = 0; y < g.Y; y++) for (let x = 0; x < g.X; x++) cells[x + 1 + (y + 1) * X + z * X * Y] = kept[x + y * g.X + z * XY];
  // The box of the building, in the grown grid: its columns, then one voxel out.
  const colors = colorTable(g.alphabet, palette);
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let z = base; z < g.Z; z++)
    for (let y = 0; y < g.Y; y++)
      for (let x = 0; x < g.X; x++)
        if (colors[g.cells[x + y * g.X + z * XY]]) {
          x0 = Math.min(x0, x);
          y0 = Math.min(y0, y);
          x1 = Math.max(x1, x);
          y1 = Math.max(y1, y);
        }
  if (x1 < 0) return { grid: { X, Y, Z, cells, alphabet }, palette: { ...unlit, ...SITE_PALETTE } };
  const bx0 = x0, by0 = y0, bx1 = x1 + 2, by1 = y1 + 2;
  const vpt = Math.max(2, o.vpt ?? 8);
  const ring = (fn: (x: number, y: number, corner: boolean, i: number) => void) => {
    let i = 0;
    for (let x = bx0; x <= bx1; x++) for (const y of [by0, by1]) fn(x, y, x === bx0 || x === bx1, i++);
    for (let y = by0 + 1; y < by1; y++) for (const x of [bx0, bx1]) fn(x, y, false, i++);
  };
  const put = (x: number, y: number, z: number, c: number) => {
    if (x >= 0 && y >= 0 && x < X && y < Y && z >= 0 && z < Z && !cells[x + y * X + z * X * Y]) cells[x + y * X + z * X * Y] = c;
  };
  if (s <= 0) {
    // Stakes at the corners, a rope between them at the height of a knee.
    const tall = Math.max(2, Math.round(0.6 * vpt));
    const knee = base + Math.max(1, Math.round(0.35 * vpt));
    ring((x, y, corner) => {
      if (corner) for (let z = base; z < base + tall; z++) put(x, y, z, rope);
      else put(x, y, knee, rope);
    });
  } else {
    // Poles every tile and at the corners, boards every tile of height, up to a little above what stands.
    const up = Math.min(Z, Math.max(base + vpt, (s >= 0.9 ? h.top : cut) + Math.round(0.3 * vpt)));
    ring((x, y, corner) => {
      const pole_ = corner || (x - bx0) % vpt === 0 || (y - by0) % vpt === 0;
      for (let z = base; z < up; z++) if (pole_ || (z - base) % vpt === vpt - 1) put(x, y, z, pole);
    });
  }
  return { grid: { X, Y, Z, cells, alphabet }, palette: { ...unlit, ...SITE_PALETTE } };
}
