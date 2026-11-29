// The wave of the fifth trial (T568): T543's way A (grande/via-a.ts), the same solver and the same order of the bans, on the structural set
// (tasselli.ts), with the masks the kernel makes from the massing and the buildings (edifici.ts `cellMasks`) instead of the letters alone;
// the node in the game's engine within the world's ceilings (`engineRun`: a composed letter for every distinct mask, its patterns in the
// node's `map`, the grid compared with the laboratory's); and T543's stitching after the wave (grande/ricucitura.ts) with the same masks, so
// that it never opens a passage between two buildings.

import { performance } from 'node:perf_hooks';
import { Rng } from '../../../src/kernel/rng';
import { runOn, type Grid3, type GridLimits, type NodeCeilings, type WfcNode } from '../../../src/mj/engine';
import { numberedSymbol } from '../../../src/mj/symbols';
import { DX, DY, DZ, waveBytes, WfcSolver } from '../../../src/mj/wfc';
import { sidesMeet, stacks, type BrickSet, type Pattern } from '../grande/facce';
import { goes, reachedBays, walkable, type Fabric } from '../grande/misure';
import type { Semantics } from '../../../src/mj/random';
import type { Masks } from './edifici';
import { ALPHABET, C, H, STRUCTURE } from './tasselli';
import type { Massing } from './masse';

export interface Woven {
  X: number;
  Y: number;
  Z: number;
  observed?: Int32Array;
  ms: number;
  tries: number;
  bytes: number;
  why?: string;
}

/** The wave, as the engine's `WfcRunner` makes it: the bans of every bay in the order of the cells, the run's generator `new Rng(seed)`. */
export function wave(set: BrickSet, m: Massing, masks: Masks, seed: number, tries = 100, deadlineMs = 120_000): Woven {
  const X = m.grid.X, Y = m.grid.Y, Z = m.storeys;
  const P = set.patterns.length;
  const t0 = performance.now();
  const solver = new WfcSolver({ MX: X, MY: Y, MZ: Z, weights: set.weights, propagator: set.propagator, periodic: false, shannon: false });
  for (let i = 0; i < X * Y * Z; i++) {
    const mask = masks.at[i];
    for (let t = 0; t < P; t++) if (!mask[t] && solver.allows(i, t)) solver.ban(i, t);
  }
  const out = solver.solve(new Rng(seed), tries, performance.now() + deadlineMs, () => performance.now());
  return { X, Y, Z, ms: performance.now() - t0, bytes: waveBytes(X * Y * Z, P, 6, false), tries: out.observed ? out.tries + 1 : out.tries, ...(out.observed ? { observed: out.observed } : {}), ...(out.why ? { why: out.why } : {}) };
}

/** The node the kernel would build for the engine: the set's patterns, the composed letters of the massing, their patterns. */
export function wfcNode(set: BrickSet, masks: Masks, tries: number): { node: WfcNode; letters: string[] } {
  const letters = masks.distinct.map((_m, k) => numberedSymbol(10 + k));
  const map: Record<string, number[]> = {};
  masks.distinct.forEach((mask, k) => (map[letters[k]] = [...mask.keys()].filter((t) => mask[t])));
  const text = (p: Pattern) => {
    let s = '';
    for (const v of p.voxels.cells) s += ALPHABET[v];
    return s;
  };
  return { node: { type: 'wfc', model: 'tile', patterns: set.patterns.map(text), dims: [C, C, H], weights: set.weights, propagator: set.propagator, map, tries }, letters };
}

export interface EngineRun {
  ok: boolean;
  error?: string;
  ms: number;
  same?: boolean;
  voxels?: number;
  /** Composed letters (distinct masks) the node's map holds. */
  letters: number;
}

const FLOW: Semantics = 'ours';

/**
 * The wave in the game's engine (`runOn`) on the grid of the composed letters, within `limits` and, if given, the world's `ceilings`;
 * whether its voxels are the laboratory's (a sample of every bay: its diagonal and two faces, as T543).
 */
export function engineRun(set: BrickSet, m: Massing, masks: Masks, seed: number, woven: Woven | undefined, o: { limits: GridLimits; ceilings?: NodeCeilings; tries: number; deadline: number }): EngineRun {
  const X = m.grid.X, Y = m.grid.Y, Z = m.storeys;
  const { node, letters } = wfcNode(set, masks, o.tries);
  const g: Grid3 = { X, Y, Z, cells: new Uint8Array(X * Y * Z), alphabet: ['.', ...letters], log: [], epoch: 0 };
  for (let i = 0; i < X * Y * Z; i++) g.cells[i] = masks.index[i] + 1;
  const palette = Object.fromEntries(ALPHABET.slice(1).map((ch) => [ch, { name: STRUCTURE[ch], color: '808080' }]));
  const t0 = performance.now();
  try {
    const r = runOn(g, { palette, program: node }, seed, 4, o.limits, { deadline: o.deadline, semantics: FLOW, ...(o.ceilings ? { ceilings: o.ceilings } : {}) });
    const ms = performance.now() - t0;
    if (!r.finished) return { ok: false, ms, letters: letters.length, error: `non finita (${(r.unused ?? []).join('; ') || 'tempo'})` };
    if (g.X === X) return { ok: false, ms, letters: letters.length, error: `nessuna soluzione (${(r.unused ?? []).join('; ')})` };
    let same: boolean | undefined;
    if (woven?.observed) {
      same = true;
      const code = ALPHABET.map((ch) => (ch === '.' ? 0 : g.alphabet.indexOf(ch)));
      outer: for (let i = 0; i < woven.observed.length; i++) {
        const bx = i % X, by = Math.floor(i / X) % Y, bz = Math.floor(i / (X * Y));
        const v = set.patterns[woven.observed[i]].voxels.cells;
        for (let k = 0; k < C; k++)
          for (const [x, y, z] of [[k, k, k], [0, k, (k * 7) % H], [k, C - 1, (k * 5) % H]] as const) {
            if (g.cells[bx * C + x + (by * C + y) * g.X + (bz * H + z) * g.X * g.Y] !== code[v[x + y * C + z * C * C]]) {
              same = false;
              break outer;
            }
          }
      }
    }
    return { ok: true, ms, letters: letters.length, voxels: g.cells.length, ...(same !== undefined ? { same } : {}) };
  } catch (e) {
    return { ok: false, ms: performance.now() - t0, letters: letters.length, error: (e as Error).message };
  }
}

// ---------------------------------------------------------------- the stitching (T543's, with the masks)

export interface Stitched {
  opened: number;
  lost: number;
  ms: number;
}

/**
 * T543's stitching (grande/ricucitura.ts) with the kernel's masks: where a wanted bay is not reached and a reached one stands beside it, the
 * two bays are dressed again with patterns their masks allow, of the same family, that meet every neighbour and lose no passage, with a
 * passage there. The masks hold the party walls: the stitching never opens a building onto another.
 */
export function stitch(f: Fabric, masks: Masks, wanted: (p: Pattern, i: number) => boolean, rounds = 4000): Stitched {
  const t0 = performance.now();
  const { X, Y, Z, at, set } = f;
  const P = set.patterns;
  const index = (x: number, y: number, z: number) => (x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z >= Z ? -1 : x + y * X + z * X * Y);
  const dressings = (i: number, d: number, skip: number): Pattern[] => {
    const p = P[at[i]];
    if (p.brick.size.some((n) => n !== 1)) return [];
    const x = i % X, y = Math.floor(i / X) % Y, z = Math.floor(i / (X * Y));
    const mask = masks.at[i];
    const out: Pattern[] = [];
    for (const q of P) {
      if (!mask[q.index] || q.brick.family !== p.brick.family || q.brick.size.some((n) => n !== 1)) continue;
      if (q.faces[d].k !== 'P' && q.faces[d].k !== 'D') continue;
      let ok = true;
      for (let e = 0; e < 6 && ok; e++) {
        const j = index(x + DX[e], y + DY[e], z + DZ[e]);
        if (j < 0 || j === skip) continue;
        const n = P[at[j]];
        ok = e < 4 ? sidesMeet(q.faces[e], n.faces[(e + 2) % 4]) : e === 4 ? stacks(q.faces[4], n.faces[5], !!n.brick.spans) : stacks(n.faces[4], q.faces[5], !!q.brick.spans);
        if (ok && e < 4 && goes(p, n, e)) ok = goes(q, n, e);
      }
      if (ok) out.push(q);
    }
    return out.sort((a, b) => (b.brick === p.brick ? 1 : 0) - (a.brick === p.brick ? 1 : 0) || b.weight - a.weight);
  };
  let opened = 0;
  const seen = reachedBays(f);
  const flood = (start: number) => {
    const stack = [start];
    seen[start] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % X, y = Math.floor(i / X) % Y, z = Math.floor(i / (X * Y));
      for (let e = 0; e < 6; e++) {
        const j = index(x + DX[e], y + DY[e], z + DZ[e]);
        if (j < 0 || seen[j] || !goes(P[at[i]], P[at[j]], e)) continue;
        seen[j] = 1;
        stack.push(j);
      }
    }
  };
  for (let round = 0; round < rounds; round++) {
    let done = false;
    outer: for (let z = 0; z < Z; z++)
      for (let y = 0; y < Y; y++)
        for (let x = 0; x < X; x++) {
          const i = x + y * X + z * X * Y;
          const pb = P[at[i]];
          if (seen[i] || !walkable(pb) || !wanted(pb, i)) continue;
          for (let d = 0; d < 4; d++) {
            const j = index(x + DX[d], y + DY[d], z);
            if (j < 0 || !seen[j]) continue;
            const pa = P[at[j]];
            const od = (d + 2) % 4;
            if (!walkable(pa) || goes(pa, pb, od)) continue;
            const sidesA = pa.faces[od].k === 'P' || pa.faces[od].k === 'D' ? [pa, ...dressings(j, od, i)] : dressings(j, od, i);
            if (!sidesA.length) continue;
            const sidesB = pb.faces[d].k === 'P' || pb.faces[d].k === 'D' ? [pb, ...dressings(i, d, j)] : dressings(i, d, j);
            for (const qa of sidesA)
              for (const qb of sidesB) {
                if (!sidesMeet(qa.faces[od], qb.faces[d]) || !goes(qa, qb, od)) continue;
                at[j] = qa.index;
                at[i] = qb.index;
                opened += (qa !== pa ? 1 : 0) + (qb !== pb ? 1 : 0);
                flood(i);
                done = true;
                break outer;
              }
          }
        }
    if (!done) break;
  }
  const after = reachedBays(f);
  let lost = 0;
  for (let i = 0; i < at.length; i++) if (!after[i] && walkable(P[at[i]]) && wanted(P[at[i]], i)) lost++;
  return { opened, lost, ms: performance.now() - t0 };
}

/**
 * What rule 10 wants reached: rooms, corridors, stairs, cores, the turret, and the terraces (`R`: lived in, where a stair leads); a pitched
 * roof's slab (`F`) is not a place one goes.
 */
export const wantedBays = (m: Massing) => (p: Pattern, i: number) => {
  if (['room', 'corridor', 'stair', 'core', 'turret'].includes(p.brick.family)) return true;
  if (p.brick.family !== 'roof') return false;
  const X = m.grid.X, Y = m.grid.Y;
  return m.letter(i % X, Math.floor(i / X) % Y, Math.floor(i / (X * Y))) === 'R';
};
