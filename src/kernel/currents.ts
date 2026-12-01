// The water that flows (T483, A1 of T459 § 5.2, ADR-0327): the first `flow` automaton a world declares (`nature.automata`, ADR-0254) is its
// water, in place of `water.ts`. The kernel binds it from the places' plans (the bed, the water, the sea that keeps its level, the springs
// of the draft that keep the water a place draws, the cascades between two places it does not cross), steps it at two cells a tile side
// (D3) by blocks that sleep when they are still, writes what one sees of it into the plans as `water.ts` did (land that the water reaches,
// water that dries: the levels the feet, the swimmers and the hulls read), and reads its currents where something floats in it. Pure
// functions here: which automaton, a tile from its cells, what a tile says, the push of a current.

import type { AutomatonSpec, FlowField, FlowSpec } from './automata';

/** The world's water: the first `flow` automaton it declares (in their order), or none (then `water.ts`, as before T483). */
export function waterSpecOf(specs: readonly AutomatonSpec[] | undefined): FlowSpec | undefined {
  return specs?.find((s): s is FlowSpec => s.family === 'flow');
}

/**
 * How the current carries what floats (T483, § 5.2), in tiles a second: a swimmer at most `swimmer` (below the slowest swimming, 0.2 × 6 =
 * 1.2 tiles a second: one always swims out of a current, rule 10), a hull at most `hull`; nothing where the water is shallower than
 * `depth` tiles (a film over the ground carries nobody).
 */
export const CURRENT = { swimmer: 0.8, hull: 1.5, depth: 0.05 } as const;

/** A current somewhere: where it goes (x and y of the world, tiles a second), and how fast (their length). */
export interface CurrentHere {
  vx: number;
  vy: number;
  speed: number;
}

/** A current within `cap` tiles a second, finite (a copy). */
export function currentHere(vx: number, vy: number, cap: number = Infinity): CurrentHere {
  const x = Number.isFinite(vx) ? vx : 0, y = Number.isFinite(vy) ? vy : 0;
  const len = Math.sqrt(x * x + y * y);
  const max = Number.isFinite(cap) && cap >= 0 ? cap : len;
  const k = len > max && len > 0 ? max / len : 1;
  return { vx: x * k, vy: y * k, speed: Math.min(len, max) };
}

/** The water of a tile as the field has it: the mean of its cells (tiles), whether they are the sea, and the level its springs keep. */
export interface TileWater {
  bed: number;
  depth: number;
  source: boolean;
  /** The level its springs keep (tiles), when the tile is water its place draws. */
  rest?: number;
}

/** A tile of a field from its cells (one, or four at two cells a tile side); undefined outside the field or on a wall. */
export function tileWater(f: FlowField, col: number, row: number): TileWater | undefined {
  const per = Math.max(1, Math.round(1 / f.cell));
  const x0 = col * per - f.ox, y0 = row * per - f.oy;
  if (x0 < 0 || y0 < 0 || x0 + per > f.W || y0 + per > f.H) return undefined;
  let bed = 0, depth = 0, rest = 0, rested = 0, source = false;
  for (let y = y0; y < y0 + per; y++)
    for (let x = x0; x < x0 + per; x++) {
      const i = y * f.W + x;
      if (f.wall[i]) return undefined;
      bed += f.bed[i]!;
      depth += f.depth[i]!;
      if (f.source[i]) source = true;
      const r = f.rest[i]!;
      if (r === r) {
        rest += r;
        rested++;
      }
    }
  const n = per * per;
  return { bed: bed / n, depth: depth / n, source, ...(rested ? { rest: rest / rested } : {}) };
}

/**
 * What one sees of a tile's water (as `water.ts` says it): water at a surface rounded to a level, or land. Levels are the relief's (a
 * quarter of a tile); `wet` is `WET` of `water.ts`.
 */
export function waterSays(bed: number, water: number, wet: number): string {
  return water > wet ? `w${Math.round(bed + water)}` : 'l';
}
