// The dive (T481, ADR-0323: the row 8 of T459, R5, `docs/design/terreno-3d.md` § 3.3). A movement of the kernel as the climb is (ADR-0252):
// where the wanderer swims over a seabed deep enough for a body to go under (`DIVE_DEPTH` from the level of the water's tile to its bed,
// only where the world has a seabed: the true relief of ADR-0256, ADR-0259), «Immergiti» takes the body under the surface and down to the
// bed, where what lies there is within reach; «Risali» (or Space) brings it up again, and it comes up by itself when the breath is over.
// Under the surface the body does not breathe: the breath is T446's oxygen (ADR-0238), which the kernel gives the needs for the dive in a
// world that does not count it, and takes back once it is full again at the surface. Meanwhile the body swims as at the surface (the pace,
// the fatigue, the drowning of ADR-0225), along the bed, which lifts it where it rises, and never out of the water. The people do not dive
// (they do not swim). Pure: the kernel calls these with what it reads of the wanderer and of the water, and keeps the depth in `dive`.

import { SWIM_FEET } from './swim';

/** The least water (tiles, from the level of the water's tile to its bed) where a body goes under: the head under the surface (1.5, six levels). */
export const DIVE_DEPTH = 1.5;
/** Tiles a second going down and coming up (the body floats: up is quicker). Seven tiles of the deep sea are about six seconds down. */
export const DIVE_DOWN = 1.2;
export const DIVE_UP = 1.8;
/** Below this breath (of 100) nobody goes under: first one breathes again. */
export const DIVE_MIN_OXYGEN = 20;
/** Below this energy (of 100) nobody goes under: as nobody starts a climb (`CLIMB_MIN_ENERGY`). */
export const DIVE_MIN_ENERGY = 1;
/** The deepest a dive goes under the swimming feet (tiles): more than the deepest bed of the true relief (`RELIEF_DEPTH` levels, eight tiles). */
export const MAX_DIVE = 9;
/** How deep (tiles) a dive's height goes to the cut of the renderer and on the wire in steps: a level. */
export const DIVE_GRAIN = 0.25;
/** The ids of the dive in the menu of a tile (`t:_dive`, `t:_surface`), as `CLIMB_ACTION` is of the climb. */
export const DIVE_ACTION = '_dive';
export const SURFACE_ACTION = '_surface';

/** Why a dive is not made: the water too shallow over the bed, busy (carried, at a helm), out of breath, too tired. */
export type DiveRefusal = 'shallow' | 'busy' | 'breath' | 'tired';

/** What the world says of a dive: the menu's words, the refusals, the going under and the breath that ends. */
export const DIVE_WORDS = {
  down: 'Immergiti',
  up: 'Risali in superficie',
  rising: 'Stai già risalendo.',
  refusal: {
    shallow: 'Qui l’acqua è troppo bassa per immergerti.',
    busy: 'Non ora.',
    breath: 'Ti manca il fiato: riprendilo prima di immergerti.',
    tired: 'Sei troppo stanco per immergerti.',
  } satisfies Record<DiveRefusal, string>,
  under: 'Trattieni il fiato e ti immergi.',
  breathless: 'Il fiato finisce: risali.',
  /** What lies on the bed, out of reach from the surface; what is above, out of reach from under it. */
  beneath: 'È sul fondo: immergiti per arrivarci.',
  above: 'Da sott’acqua non ci arrivi: risali prima.',
} as const;

/** A dive under way, on the wanderer (the component `dive`): how far under the swimming feet the feet are (tiles), and whether it comes up. */
export interface DiveComp {
  depth: number;
  up?: boolean;
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** A dive read without trusting it (a component Lua or the wire may have broken): a depth within 0 and `MAX_DIVE`, a plain flag. */
export function saneDive(v: unknown): DiveComp | undefined {
  const d = v as DiveComp | undefined;
  if (!d || typeof d !== 'object' || !finite(d.depth) || d.depth < 0) return undefined;
  return { depth: Math.min(MAX_DIVE, d.depth), ...(d.up === true ? { up: true } : {}) };
}

/** Whether a body goes under where the water's tile is at `surface` and its bed at `bed` (tiles): the water `DIVE_DEPTH` deep or more. */
export const divesAt = (surface: number, bed: number): boolean => finite(surface) && finite(bed) && surface - bed >= DIVE_DEPTH;

/** How far under the swimming feet the bed lies (tiles) where the water's tile is at `surface` and its bed at `bed`: as deep as a dive goes there. */
export function roomUnder(surface: number, bed: number): number {
  if (!finite(surface) || !finite(bed)) return 0;
  return Math.max(0, Math.min(MAX_DIVE, surface - SWIM_FEET - bed));
}

/**
 * A step of a dive (`dt` seconds) where the bed lies `room` tiles under the swimming feet: going down to the bed, coming up to the surface;
 * the bed lifts the body where it rises (at once: it does not go through it). True when it is over: back at the surface, or where the water
 * has no room under it any more (swum into the shallows). Changes `d` in place.
 */
export function diveStep(d: DiveComp, room: number, dt: number): boolean {
  const r = finite(room) ? Math.max(0, room) : 0;
  const step = finite(dt) && dt > 0 ? dt : 0;
  if (!finite(d.depth)) d.depth = 0;
  if (d.up) d.depth = Math.max(0, d.depth - DIVE_UP * step);
  else d.depth = Math.min(r, d.depth + DIVE_DOWN * step);
  d.depth = Math.min(d.depth, r);
  return (d.up && d.depth <= 0) || r <= 0;
}

/** A dive's depth in whole steps of `DIVE_GRAIN` (the wire, the cut of the renderer): what changes only a few times a second. */
export const diveGrain = (depth: number): number => (finite(depth) && depth > 0 ? Math.round(Math.min(MAX_DIVE, depth) / DIVE_GRAIN) * DIVE_GRAIN : 0);

/** How far under the swimming feet another wanderer dives, from the wire (T481): a number within 0 and `MAX_DIVE`, else none. */
export function readDive(v: unknown): number | undefined {
  return finite(v) && v > 0 && v <= MAX_DIVE ? v : undefined;
}
