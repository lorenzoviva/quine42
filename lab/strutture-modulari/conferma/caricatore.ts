// The source of a set from a bench model (T559): a model of `lab/banco/conferma/` at a seed, run as the game runs it, made a source of T557
// (`Source` of ../estratti/sorgente.ts) that the extractor, the set and the program of T557 take as they are. What changes from T557's
// `loadSource`, because the bench's models are richer and drawn otherwise than the universes' structures:
//
// 1. the storeys: the models are at 20 voxels a tile with 34-36 voxels from slab to slab; the slabs are read from the voxels (a layer that
//    covers much of the building, far more than two voxels under it) and every storey goes onto a bay of its own, the slab at its bottom,
//    stretched or pressed to 32; the plan goes to 16 a tile as in T557;
// 2. the props by their shape, not only by their name: a bench model draws its furniture in the same wood as its stair and its cladding
//    («legno»). A voxel whose column of building reaches the ceiling is wall, pillar, lintel or glass; what does not is cut in pieces, and a
//    piece stays if it is thin (a parapet, a railing, a sill), wide (a gallery, a roof), a stair (stepped from the floor towards the slab
//    above) or, on the roof, tall (a volume); the rest, blocky and short under a ceiling, is furniture and goes;
// 3. the stairs by their shape too (moderna/1's is «legno»), and made a ramp at 16 a tile: a step of 4 voxels at 20 is 3,75 at 16, more
//    than the walk's step (3); a column of the stair, or of the floor at its foot, is raised to within a step of the one beside it.
//
// No calls: the models are on the disk, run by the game's own code.

import { FormCache, Forms, InlineRunner, runForm } from '../../../src/kernel/forms';
import type { FileMap } from '../../../src/kernel/types';
import type { PaletteEntry } from '../../../src/mj/engine';
import { act } from '../../../src/mj/run';
import { C, H, VPT, type Source } from '../estratti/sorgente';
import { benchFiles, benchId, type BenchModel } from './sorgente';

/** What the names say is no part of the building: T557's list and what the bench's models call their props (plants, cloth, water, steam, lights, gears). */
const PROP_NAME = /antenn|panni|bucato|bott[ei]|baril|panc[ah]|tavol|sedi[ae]|letto|credenz|fuoc|fumo|insegn|alber|chiom|tronc|platan|cespugl|fior|vas[oi]\b|lampion|lantern|cass[ae]\b|sacc|comign|camin|legna|fieno|carro|carrett|pannell|parabol|stendin|tenda|ombrell|bandier|statua|fontan|pozzo|abbeverat|cartell|piant|verde|tessut|stoff|copert|tappet|cuscin|\boro\b|acqua|vapor|luce|ingranagg|caldai|laundry|barrel|bench|chair|table|bed\b|crate|tree|chimney|smoke|fire|plant|cloth|water|steam|light|gear/i;
const GROUND_NAME = /terra(?!cott)|basolat|selciat|acciottolat|lastricat|marciapied|strad|asfalt|sabbi|prat|giardin|erba|polvere|sterrat|ground|paving|soil/i;
const STAIR_NAME = /scal|gradin|stair|step/i;
/** The walk's step at 16 a tile (estrattore.ts, `stepOf(16)`). */
const STEP16 = 3;

export type BenchKind = 'build' | 'ground' | 'prop' | 'hidden';

export function benchKind(e: PaletteEntry | undefined): BenchKind {
  if (!e || e.hidden || !e.color) return 'hidden';
  const name = e.name ?? '';
  if (PROP_NAME.test(name)) return 'prop';
  if (GROUND_NAME.test(name)) return 'ground';
  return 'build';
}

export interface BenchSource extends Source {
  /** The source's slabs (voxels from the bottom of its grid, at its own density): a storey from one to the next, the last the roof's. */
  levels: number[];
  /** Voxels taken away by their name (a letter the palette names a prop) and by their shape (furniture: blocky, not under a ceiling). */
  byName: number;
  byShape: number;
  /** Bay voxels read as a stair, and those the walk needed added to climb it at 16 a tile. */
  stairVoxels: number;
  ramped: number;
}

/**
 * A bench model at a seed as a source of T557: run as the game runs it, cleaned (props by name and by shape), fitted to the bays (the plan
 * to 16 a tile, every storey onto a bay of its own), the ring of street around and the air on top; `stairless` without its stairs.
 */
export function loadBenchSource(m: BenchModel, seed: number, o: { inset?: number; stairless?: boolean } = {}): BenchSource {
  const files = benchFiles(m);
  const id = benchId(m.at);
  const forms = new Forms(new InlineRunner(new FormCache()));
  forms.load(files as FileMap);
  const q = forms.request(id, seed, undefined, { bare: true })!;
  const t0 = performance.now();
  const r = runForm({ ...q, interior: undefined });
  const ms = performance.now() - t0;
  if (!r.finished) throw new Error(`${m.at} seme ${seed}: il programma non finisce`);
  const g = r.grid;
  const GX = g.X, GY = g.Y, GXY = GX * GY;
  const palette = { ...(r.palette as Record<string, PaletteEntry>) };
  const alphabet = [...g.alphabet];
  const doors = new Set<number>();
  const open = r.model.actions.find((a) => /^(open|apr)/i.test(a.name));
  if (open) {
    const copy = { X: g.X, Y: g.Y, Z: g.Z, cells: new Uint8Array(g.cells), alphabet: [...g.alphabet], log: [] as number[], epoch: 0 };
    act(copy, open, seed);
    for (let i = 0; i < g.cells.length; i++) if (g.alphabet[g.cells[i]] !== copy.alphabet[copy.cells[i]]) doors.add(g.cells[i]);
  }
  const kind: BenchKind[] = alphabet.map((ch, c) => (c === 0 ? 'hidden' : benchKind(palette[ch])));
  const vpt = q.vpt;
  // The cellar the target asks for is under the ground: the storeys start above it.
  const z0 = (m.target.sotto ?? 0) * vpt;
  const zm = Math.min(g.Z - 1, z0 + Math.round(vpt));
  // The building's box at mid-ground storey (as T557): the largest 4-connected piece of what is built there.
  const seen = new Uint8Array(GXY);
  let box = { x0: 0, x1: -1, y0: 0, y1: -1, n: 0 };
  for (let y = 0; y < GY; y++)
    for (let x = 0; x < GX; x++) {
      if (seen[x + y * GX] || kind[g.cells[x + y * GX + zm * GXY]] !== 'build') continue;
      const b = { x0: x, x1: x, y0: y, y1: y, n: 0 };
      const stack = [x + y * GX];
      seen[x + y * GX] = 1;
      while (stack.length) {
        const i = stack.pop()!;
        const cx = i % GX, cy = Math.floor(i / GX);
        b.n++;
        b.x0 = Math.min(b.x0, cx), b.x1 = Math.max(b.x1, cx), b.y0 = Math.min(b.y0, cy), b.y1 = Math.max(b.y1, cy);
        for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
          if (nx < 0 || ny < 0 || nx >= GX || ny >= GY || seen[nx + ny * GX]) continue;
          if (kind[g.cells[nx + ny * GX + zm * GXY]] !== 'build') continue;
          seen[nx + ny * GX] = 1;
          stack.push(nx + ny * GX);
        }
      }
      if (b.n > box.n) box = b;
    }
  if (box.n === 0) throw new Error(`${m.at}: niente di costruito a metà del pianterreno (z ${zm})`);
  const area = (box.x1 - box.x0 + 1) * (box.y1 - box.y0 + 1);
  const inBox = (x: number, y: number) => x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1;
  // What stays a building voxel: built or ground, not hidden, not named a prop.
  const keep = new Uint8Array(g.cells.length);
  let byName = 0;
  const removed: Record<string, number> = {};
  for (let i = 0; i < g.cells.length; i++) {
    const c = g.cells[i];
    if (!c) continue;
    if (kind[c] === 'build' || kind[c] === 'ground') keep[i] = 1;
    else if (kind[c] === 'prop') {
      byName++;
      removed[alphabet[c]] = (removed[alphabet[c]] ?? 0) + 1;
    }
  }
  // The slabs: from the ground up, a layer where what is built covers a good part of the box and much more than two voxels under it,
  // never closer to the last one than a storey a body stands in (1.4 tiles).
  const fills: number[] = [];
  for (let z = 0; z < g.Z; z++) {
    let n = 0;
    for (let y = box.y0; y <= box.y1; y++) for (let x = box.x0; x <= box.x1; x++) if (keep[x + y * GX + z * GXY]) n++;
    fills.push(n / area);
  }
  let top = z0;
  for (let z = g.Z - 1; z >= z0; z--)
    if (fills[z] > 0) {
      top = z + 1;
      break;
    }
  const minStorey = Math.round(1.4 * vpt);
  const levels = [z0];
  for (let z = z0 + minStorey; z < top - 2; z++) {
    if (z < levels[levels.length - 1] + minStorey) continue;
    if (fills[z] >= 0.3 && fills[z] > (fills[z - 2] ?? 0) + 0.15) levels.push(z);
  }
  const last = levels[levels.length - 1];
  const hPrev = levels.length > 1 ? last - levels[levels.length - 2] : Math.round(1.7 * vpt);
  // Furniture by its shape, storey by storey (the header, point 2).
  const stairMask = new Uint8Array(g.cells.length);
  let byShape = 0;
  const bounds = levels.map((L, k): [number, number, number | undefined] =>
    k + 1 < levels.length ? [L + 2, levels[k + 1] - 1, levels[k + 1] - 1] : [L + 2, top - 1, undefined],
  );
  const attached = new Uint8Array(g.cells.length);
  const label = new Uint8Array(g.cells.length);
  for (const [za, zb, ceiling] of bounds) {
    if (zb < za) continue;
    const interior = zb - za + 1;
    if (ceiling !== undefined)
      for (let y = 0; y < GY; y++)
        for (let x = 0; x < GX; x++) for (let z = ceiling; z >= za && keep[x + y * GX + z * GXY]; z--) attached[x + y * GX + z * GXY] = 1;
    for (let z = za; z <= zb; z++)
      for (let y = 0; y < GY; y++)
        for (let x = 0; x < GX; x++) {
          const i = x + y * GX + z * GXY;
          if (!keep[i] || attached[i] || label[i]) continue;
          const piece: number[] = [];
          const stack = [i];
          label[i] = 1;
          let x0 = x, x1 = x, y0 = y, y1 = y, zlo = z, zhi = z;
          while (stack.length) {
            const a = stack.pop()!;
            piece.push(a);
            const ax = a % GX, ay = Math.floor(a / GX) % GY, az = Math.floor(a / GXY);
            x0 = Math.min(x0, ax), x1 = Math.max(x1, ax), y0 = Math.min(y0, ay), y1 = Math.max(y1, ay), zlo = Math.min(zlo, az), zhi = Math.max(zhi, az);
            for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
              const bx = ax + dx, by = ay + dy, bz = az + dz;
              if (bx < 0 || by < 0 || bx >= GX || by >= GY || bz < za || bz > zb) continue;
              const b = bx + by * GX + bz * GXY;
              if (!keep[b] || attached[b] || label[b]) continue;
              label[b] = 1;
              stack.push(b);
            }
          }
          const w = x1 - x0 + 1, d = y1 - y0 + 1, span = zhi - zlo + 1;
          // The top of every column of the piece: a stair's rise from low to high, a chest's is flat.
          const tops = new Map<number, number>();
          for (const a of piece) {
            const col = a % GXY, az = Math.floor(a / GXY);
            tops.set(col, Math.max(tops.get(col) ?? -1, az));
          }
          let hi = -Infinity, lo = Infinity;
          for (const t of tops.values()) (hi = Math.max(hi, t)), (lo = Math.min(lo, t));
          const stair = ceiling !== undefined && span >= 0.6 * interior && hi - lo >= 0.5 * interior && tops.size >= 3 * vpt;
          const thin = Math.min(w, d) <= 3;
          const wide = tops.size >= 0.12 * area;
          const tall = ceiling === undefined && span >= 0.5 * hPrev;
          const named = piece.some((a) => STAIR_NAME.test(palette[alphabet[g.cells[a]]]?.name ?? ''));
          if (stair || named) for (const a of piece) stairMask[a] = 1;
          if (stair || named || thin || wide || tall) continue;
          for (const a of piece) {
            keep[a] = 0;
            byShape++;
            const ch = alphabet[g.cells[a]];
            removed[ch] = (removed[ch] ?? 0) + 1;
          }
        }
  }
  // Source voxels to bay voxels: the plan to 16 a tile (pressed a little where the box is too large, as T557), every storey onto a bay.
  const scale = VPT / vpt;
  const inset = o.inset ?? 2;
  const fitAxis = (w: number) => {
    const ww = w * scale;
    let n = Math.max(1, Math.round((ww + 2 * inset) / C));
    if (n * C < ww + 2 * inset && (ww + 2 * inset) / (n * C) > 1.1) n++;
    const s = Math.min(scale, (n * C - 2 * inset) / w);
    return { n, s, room: Math.max(0, n * C - Math.round(w * s)) };
  };
  const fx = fitAxis(box.x1 - box.x0 + 1), fy = fitAxis(box.y1 - box.y0 + 1);
  const stairX: number[] = [], stairY: number[] = [];
  for (let i = 0; i < stairMask.length; i++)
    if (stairMask[i]) {
      const x = i % GX, y = Math.floor(i / GX) % GY;
      if (inBox(x, y)) stairX.push(Math.round((x - box.x0) * fx.s)), stairY.push(Math.round((y - box.y0) * fy.s));
    }
  // The bays shifted so that the stair crosses as few bay sides as it can (as T557's `bestShift`).
  const shift = (stairs: number[], room: number) => {
    if (!stairs.length || room <= 0) return Math.floor(room / 2);
    let best = Math.floor(room / 2), bestScore = Infinity;
    for (let s = 0; s <= room; s++) {
      let score = 0;
      for (const v of stairs) {
        const t = (((v + s) % C) + C) % C;
        const dd = Math.min(t, C - 1 - t);
        if (dd < 3) score += 3 - dd;
      }
      score += Math.abs(s - room / 2) * 1e-3;
      if (score < bestScore) (bestScore = score), (best = s);
    }
    return best;
  };
  const ox = Math.max(Math.min(inset, fx.room), Math.min(fx.room - Math.min(inset, fx.room), shift(stairX, fx.room)));
  const oy = Math.max(Math.min(inset, fy.room), Math.min(fy.room - Math.min(inset, fy.room), shift(stairY, fy.room)));
  const storeys = levels.length - 1;
  const nz = storeys + Math.max(1, Math.ceil((top - last) / hPrev));
  /** The source's z of a bay voxel's z: a storey onto a bay (the slab at its bottom), above the last slab at the last storey's height. */
  const zOf = (z: number) => {
    const k = Math.floor(z / H), dz = z % H;
    if (k < storeys) return levels[k] + Math.floor((dz * (levels[k + 1] - levels[k])) / H);
    return last + (k - storeys) * hPrev + Math.floor((dz * hPrev) / H);
  };
  const nx = fx.n, ny = fy.n;
  const X = (nx + 2) * C, Y = (ny + 2) * C, Z = (nz + 1) * H;
  const cells = new Uint8Array(X * Y * Z);
  const stairs = new Uint8Array(X * Y * Z);
  // The paving: the commonest ground letter at the source's ground outside the building, else a cobble of its own.
  const counts = new Map<number, number>();
  for (let y = 0; y < GY; y++)
    for (let x = 0; x < GX; x++) {
      if (inBox(x, y)) continue;
      for (const z of [z0 - 1, z0]) {
        if (z < 0 || z >= g.Z) continue;
        const c = g.cells[x + y * GX + z * GXY];
        if (c && kind[c] === 'ground') counts.set(c, (counts.get(c) ?? 0) + 1);
      }
    }
  let pavingCode = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (pavingCode === undefined) {
    const ground = alphabet.findIndex((_ch, c) => c > 0 && kind[c] === 'ground');
    if (ground > 0) pavingCode = ground;
    else {
      const ch = [...'rqjnmkzyxw'].find((l) => !alphabet.includes(l))!;
      pavingCode = alphabet.length;
      alphabet.push(ch);
      palette[ch] = { name: 'selciato', color: '8e8a84' } as PaletteEntry;
      kind.push('ground');
    }
  }
  const bx = C, by = C;
  for (let z = 0; z < Z; z++) {
    const srcZ = z < nz * H ? zOf(z) : -1;
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        let v = 0, st = 0;
        const inBuilding = x >= bx && x < bx + nx * C && y >= by && y < by + ny * C;
        if (inBuilding && srcZ >= 0 && srcZ < g.Z) {
          const sxv = box.x0 + Math.floor((x - bx - ox) / fx.s);
          const syv = box.y0 + Math.floor((y - by - oy) / fy.s);
          if (sxv >= 0 && syv >= 0 && sxv < GX && syv < GY) {
            const i = sxv + syv * GX + srcZ * GXY;
            if (keep[i]) (v = g.cells[i]), (st = stairMask[i]);
          }
        }
        if (z === 0 && !v) v = pavingCode;
        cells[x + y * X + z * X * Y] = v;
        stairs[x + y * X + z * X * Y] = st;
      }
  }
  const at = (x: number, y: number, z: number) => x + y * X + z * X * Y;
  let stairVoxels = 0;
  for (let i = 0; i < stairs.length; i++) stairVoxels += stairs[i];
  let ramped = 0;
  if (o.stairless) {
    // As T557: the stair taken away above every slab, the slab closed over it with the letter of the slab around.
    let x0 = X, x1 = -1, y0 = Y, y1 = -1;
    for (let z = 0; z < Z; z++)
      for (let y = 0; y < Y; y++)
        for (let x = 0; x < X; x++) {
          const i = at(x, y, z);
          if (!stairs[i] || z % H < 2) continue;
          cells[i] = 0;
          x0 = Math.min(x0, x), x1 = Math.max(x1, x), y0 = Math.min(y0, y), y1 = Math.max(y1, y);
        }
    if (x1 >= 0)
      for (let k = 1; k * H < Z; k++)
        for (const z of [k * H, k * H + 1]) {
          const count = new Map<number, number>();
          for (let y = Math.max(0, y0 - 4); y <= Math.min(Y - 1, y1 + 4); y++)
            for (let x = Math.max(0, x0 - 4); x <= Math.min(X - 1, x1 + 4); x++) {
              const c = cells[at(x, y, z)];
              if (c && (x < x0 || x > x1 || y < y0 || y > y1)) count.set(c, (count.get(c) ?? 0) + 1);
            }
          const slab = [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
          if (!slab) continue;
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!cells[at(x, y, z)]) cells[at(x, y, z)] = slab;
        }
  } else {
    // The header, point 3: the treads become a ramp the walk climbs.
    for (let k = 0; k < nz; k++) {
      const zb = k * H, ze = Math.min(Z - 1, k * H + H + 1);
      const h = new Int32Array(X * Y);
      const queue: number[] = [];
      for (let y = 0; y < Y; y++)
        for (let x = 0; x < X; x++) {
          // The top of what stands on the floor without a gap (a tread on its stair, the floor alone, a wall up to the ceiling).
          let t = zb;
          while (t <= ze && cells[at(x, y, t)]) t++;
          h[x + y * X] = t;
          for (let z = zb + 2; z <= ze; z++)
            if (stairs[at(x, y, z)]) {
              queue.push(x + y * X);
              break;
            }
        }
      const isStair = new Uint8Array(X * Y);
      for (const c of queue) isStair[c] = 1;
      // Among the stair's columns: the lower raised to within a step of the higher beside it.
      let guard = 0;
      while (queue.length && guard++ < 500_000) {
        const c = queue.pop()!;
        const cx = c % X, cy = Math.floor(c / X);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx2 = cx + dx, ny2 = cy + dy;
          if (nx2 < 0 || ny2 < 0 || nx2 >= X || ny2 >= Y) continue;
          const n = nx2 + ny2 * X;
          if (!isStair[n] || h[c] - h[n] <= STEP16) continue;
          const letter = cells[at(nx2, ny2, h[n] - 1)] || cells[at(cx, cy, h[c] - 1)];
          for (let z = h[n]; z < h[c] - STEP16; z++) {
            if (cells[at(nx2, ny2, z)]) continue;
            cells[at(nx2, ny2, z)] = letter;
            stairs[at(nx2, ny2, z)] = 1;
            ramped++;
          }
          h[n] = h[c] - STEP16;
          queue.push(n);
        }
      }
      // The foot: a column of the first tread beside the floor, more than a step above it, lowered to a step.
      for (let c = 0; c < X * Y; c++) {
        if (!isStair[c] || h[c] > zb + 2 + 2 * STEP16 + 1) continue;
        const cx = c % X, cy = Math.floor(c / X);
        let floor = Infinity;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx2 = cx + dx, ny2 = cy + dy;
          if (nx2 < 0 || ny2 < 0 || nx2 >= X || ny2 >= Y || isStair[nx2 + ny2 * X]) continue;
          const hn = h[nx2 + ny2 * X];
          if (hn >= zb + 1 && hn <= zb + 4) floor = Math.min(floor, hn);
        }
        if (floor === Infinity || h[c] - floor <= STEP16) continue;
        for (let z = floor + STEP16; z < h[c]; z++) cells[at(cx, cy, z)] = 0;
        ramped -= h[c] - floor - STEP16;
        h[c] = floor + STEP16;
      }
    }
  }
  return {
    universe: 'conferma',
    model: id,
    name: `${m.target.nome} (${m.at})`,
    seed,
    X,
    Y,
    Z,
    cells,
    alphabet,
    palette,
    nx,
    ny,
    nz,
    paving: alphabet[pavingCode],
    doors,
    fit: { bx0: box.x0, bx1: box.x1, by0: box.y0, by1: box.y1, sx: fx.s, sy: fy.s, ox, oy, z0 },
    removed,
    actions: r.model.actions.map((a) => ({ name: a.name, ...(a.label ? { label: a.label } : {}) })),
    ms,
    levels,
    byName,
    byShape,
    stairVoxels,
    ramped,
  };
}
