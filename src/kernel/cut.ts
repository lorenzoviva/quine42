// The cut of the layout (T550, C6 of docs/design/terreno-ricco.md § 3.2 B, ADR-0284): a terrain that digs. Where the layout of a new place
// writes a code whose terrain says `cut` (1 or 2 levels, a quarter of a tile each), the kernel lowers the ground of those tiles as earth
// moved: a ditch along a field, the trench of a railway, a sunken lane. It is a true difference of levels, not only how it looks (the
// inset, `inset.ts`): the body walks lower, the network reads it, the water that flows fills a ditch that goes under its surface (a canal).
//
// The rule 10 of the steps holds by construction (`cutLevels` in `network.ts`): a tile goes down as far as its terrain says and no lower
// than a step under any open neighbour it was within a step of, so what a body walked between stays within a step; never on the border
// (the next place meets it), a lot (flat for its structure), the water, nor what is not walked. The earth it moves goes with the ramps'
// (`Network.moved`, `Chunk.ramps`, `ChunkView.ramps`): derived from the plan, never saved. Only the plans with the mark dig
// (`ChunkPlan.cuts`): a plan of before keeps its levels.
//
// Here what a terrain says of it, read without trusting: pure and lean, the validator and the Genesis import it.

import { BASE_GROUND } from './inset';

/** The levels a terrain may dig (a level is a quarter of a tile): one or two, never more than a step (`STEP`, 2). */
export const CUT_LIMITS = [1, 2] as const;

/** What a terrain says to its cut: where it is drawn, whether it is walked, what it says. */
export interface CutTerrain {
  name?: unknown;
  layer?: unknown;
  solid?: unknown;
  cut?: unknown;
}

/** The ground one walks: what may dig (not a floor, a door, a wall, the water, a wood). */
const isGround = (t: CutTerrain) => t.solid !== true && (t.layer === 'ground' || (t.layer === undefined && t.solid === false));

/** A cut as it is said, without trusting: a finite number rounded to whole levels and kept within the limits; undefined for none (0) or not one. */
export function readCut(raw: unknown): number | undefined {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return undefined;
  const v = Math.min(CUT_LIMITS[1], Math.round(raw));
  return v >= CUT_LIMITS[0] ? v : undefined;
}

/** What is wrong with a cut a manifest says (the validator): nothing if it is 0, 1 or 2 levels on the ground one walks, never the base ground. */
export function cutErrors(code: string, t: CutTerrain): string[] {
  if (t.cut === undefined) return [];
  if (typeof t.cut !== 'number' || !Number.isInteger(t.cut) || t.cut < 0 || t.cut > CUT_LIMITS[1]) return [`tile "${code}": cut è un numero intero di livelli fra 0 e ${CUT_LIMITS[1]}`];
  if (!t.cut) return [];
  if (code === BASE_GROUND) return [`tile "${code}": il suolo di base non si scava`];
  if (!isGround(t)) return [`tile "${code}": si scava solo il suolo che si cammina`];
  return [];
}

/** The levels a terrain digs where the layout writes it: what it says, only of the ground one walks and never of the base ground; 0 none. */
export function cutOf(t: CutTerrain | undefined, code?: string): number {
  if (!t || code === BASE_GROUND || !isGround(t)) return 0;
  return readCut(t.cut) ?? 0;
}
