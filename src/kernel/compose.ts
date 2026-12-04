// The composition of a place (T660, ADR-0344; docs/design/mondo-dalla-libreria.md § 4): the plan of a new place written by the kernel from
// the library of its world, with the seed of the place, in the format of the Cartographer's (`ChunkPlan`), without a call. Pure: what it is
// given and the seed decide everything, never the clock nor the order in which things happen (ADR-0055); the same place composed twice, or by
// two kernels over the same library, is the same plan.
//
// Its weights are the fallback ones (§ 9.4) until the library has distributions (L2): the free environments at par, the structures at par
// among those the largest lot holds, the things by their `spawn`. It chooses only among what the library has whole (§ 4.2), and «nothing» is
// always among the choices: a world with a poor library is barer, never wrong. No person without an individual (§ 8: no reserve yet, nobody),
// no name it makes up (§ 5: the region's, or the environment's), no thing it names on the ground (the loot of the terrain is the kernel's, as
// ever), nothing new for the Forge.

import { pickWeighted } from './complexprops';
import { hash32, Rng } from './rng';
import type { ChunkPlan, PlacedObject, PlanStructure, Where } from './agents/cartography';
import type { SizeTier } from '../mj/classes';

/** An environment a place may be composed of: the ones its region or its climate leave (`Kernel.environmentsFor`). */
export interface ComposeEnvironment {
  id: string;
  name: string;
  description: string;
  /** A settlement (`settles`): the start of the world is one where the world has one. */
  settles?: boolean;
}

/** A thing of the catalogue the kernel may put in a place: a module with its rule of appearance (`spawn`), never a person. */
export interface ComposeThing {
  id: string;
  /** The tile codes it stands on. */
  tiles: readonly string[];
  /** The chance of each attempt, 0-1. */
  chance: number;
  /** The attempts in a place. */
  max: number;
}

/** A structure of the library the largest lot of a place holds whole: its concept at the largest of its sizes the lot takes. */
export interface ComposeStructure {
  concept: string;
  size: SizeTier;
  cellar?: boolean;
}

/** What an environment lays out on the draft of the place (the kernel runs its program): the codes it leaves, and what its largest lot holds. */
export interface ComposeLaid {
  codes: ReadonlySet<string>;
  structures: readonly ComposeStructure[];
}

export interface ComposeInput {
  /** The seed of the world. */
  seed: number;
  cx: number;
  cy: number;
  /** The start of the world (0, 0). */
  start?: boolean;
  /** The region of the atlas the place is in, when its environment is the region's: its name and its line are the place's. */
  region?: { name: string; description: string };
  environments: readonly ComposeEnvironment[];
  things: readonly ComposeThing[];
  /** The tile codes of the palette that are inside a building: a thing that stands only there goes `inside`. */
  indoor: ReadonlySet<string>;
  /** The rune fragments of the world, each with its weight (`RuneFragment`: 1 if it says none). */
  fragments: readonly { line: string; weight?: number }[];
  /** What an environment lays out on this place (deterministic: the kernel runs its program on the draft, with the place's seed). */
  laid: (environment: string) => ComposeLaid;
}

/** The limits of a composed place: as many things as the Cartographer puts at most, the runes it scatters, the lengths `validatePlan` takes. */
export const COMPOSE_LIMITS = { things: 6, attempts: 6, runes: 2, name: 60, description: 300 } as const;

/** The salts of the draws of a place (`hash32(seed, cx, cy, salt)`): each choice a draw of its own. */
export const COMPOSE_SALTS = { environment: 6601, structure: 6602, things: 6603, runes: 6604, keep: 6605 } as const;

const byId = <T extends { id: string }>(a: T, b: T) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** A text of the world cut to what a plan holds: whole if it fits, else up to its last sentence that fits, else up to the limit. */
export function clipText(text: string, max: number): string {
  const t = text.trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return end > 0 ? cut.slice(0, end + 1) : cut;
}

/** Where a thing goes in a place: inside if every code it stands on there is inside a building, outside if none is, else anywhere. */
function whereOf(codes: readonly string[], indoor: ReadonlySet<string>): Where {
  const inside = codes.filter((c) => indoor.has(c)).length;
  return inside === codes.length ? 'inside' : inside === 0 ? 'outside' : 'anywhere';
}

/**
 * The plan of a place composed from the library (T660, § 4.1): its environment (the region's, else one of the free ones at par; at the start
 * a settlement where there is one), its name and line (the region's, else the environment's), the structure of its largest lot (one of the
 * library the lot holds, or none), its things (by their `spawn`, on the codes the environment leaves), its runes (0-2 fragments). Undefined when
 * no environment is left to compose it with: the place stays a draft.
 */
export function composePlace(input: ComposeInput): ChunkPlan | undefined {
  const { seed, cx, cy } = input;
  const draw = (salt: number) => hash32(seed, cx, cy, salt);
  const environments = [...input.environments].filter((e) => e.id).sort(byId);
  const settled = environments.filter((e) => e.settles);
  const pool = input.start && settled.length ? settled : environments;
  const environment = pickWeighted(pool.map((e) => ({ e, weight: 1 })), draw(COMPOSE_SALTS.environment))?.e;
  if (!environment) return undefined;
  const region = input.region?.name.trim() ? input.region : undefined;
  const place = {
    name: clipText(region?.name ?? '', COMPOSE_LIMITS.name) || clipText(environment.name, COMPOSE_LIMITS.name),
    description: clipText(region?.description.trim() ? region.description : environment.description ?? '', COMPOSE_LIMITS.description),
  };
  if (!place.name) return undefined;
  const laid = input.laid(environment.id);

  // The structure of the largest lot: one the library holds whole at a size the lot takes, at par, or none (a common house).
  const candidates = [...laid.structures].sort((a, b) => (a.concept < b.concept ? -1 : a.concept > b.concept ? 1 : a.size < b.size ? -1 : a.size > b.size ? 1 : 0));
  const options: Array<{ s?: ComposeStructure; weight: number }> = [{ weight: 1 }, ...candidates.map((s) => ({ s, weight: 1 }))];
  const chosen = candidates.length ? pickWeighted(options, draw(COMPOSE_SALTS.structure))?.s : undefined;
  const structures: PlanStructure[] = chosen ? [{ concept: chosen.concept, size: chosen.size, ...(chosen.cellar ? { cellar: true } : {}) }] : [];

  // The things: each by its rule of appearance, on the codes of the place; at most as many as a place holds, a draw of the seed among them.
  const rng = new Rng(draw(COMPOSE_SALTS.things));
  let objects: PlacedObject[] = [];
  for (const t of [...input.things].sort(byId)) {
    const on = [...new Set(t.tiles)].filter((c) => laid.codes.has(c));
    const chance = Number.isFinite(t.chance) ? Math.max(0, Math.min(1, t.chance)) : 0;
    const attempts = Number.isFinite(t.max) ? Math.max(0, Math.min(COMPOSE_LIMITS.attempts, Math.floor(t.max))) : 0;
    if (!on.length || chance <= 0) continue;
    const where = whereOf(on, input.indoor);
    for (let i = 0; i < attempts; i++) if (rng.chance(chance)) objects.push({ module: t.id, where });
  }
  if (objects.length > COMPOSE_LIMITS.things) {
    const keep = new Rng(draw(COMPOSE_SALTS.keep));
    const order = objects.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = keep.int(i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    const kept = new Set(order.slice(0, COMPOSE_LIMITS.things));
    objects = objects.filter((_, i) => kept.has(i));
  }

  // The runes: none, one or two lines of the fragments of the world by their weights, never the same twice.
  const weights = new Map<string, number>();
  for (const f of input.fragments) {
    const line = typeof f.line === 'string' ? f.line.trim() : '';
    const w = f.weight === undefined ? 1 : Number.isFinite(f.weight) ? Math.max(0, f.weight) : 0;
    if (line && w > 0) weights.set(line, Math.max(weights.get(line) ?? 0, w));
  }
  let lines = [...weights].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([line, weight]) => ({ line, weight }));
  const runes: string[] = [];
  const rr = new Rng(draw(COMPOSE_SALTS.runes));
  const count = Math.min(lines.length, rr.int(COMPOSE_LIMITS.runes + 1));
  while (runes.length < count) {
    const line = pickWeighted(lines, hash32(rr.seed(), runes.length))!.line;
    runes.push(line);
    lines = lines.filter((p) => p.line !== line);
  }

  return { place, layout: environment.id, objects, ground: [], fresh: [], runes, structures };
}
