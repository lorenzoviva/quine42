// The composition of a place (T660, ADR-0344; docs/design/mondo-dalla-libreria.md § 4): the plan of a new place written by the kernel from
// the library of its world, with the seed of the place, in the format of the Cartographer's (`ChunkPlan`), without a call. Pure: what it is
// given and the seed decide everything, never the clock nor the order in which things happen (ADR-0055); the same place composed twice, or by
// two kernels over the same library, is the same plan.
//
// Its weights are the fallback ones (§ 9.4) where the library has no distribution: the free environments at par on their biome, in the wards
// outside the regions (T673), the structures at par among
// those the largest lot holds, the things by their `spawn`. Where it has one (T661, ADR-0345: `distributions.ts`), the region's or the commons',
// the true weights: the structure of the largest lot and every thing drawn on two levels (a role by its share, a voice by its weight), and
// outside the regions the environment of the ward the place is in, from the biome of the ward's centre. It chooses only among what the library has whole (§ 4.2), and «nothing» is
// always among the choices: a world with a poor library is barer, never wrong. No person without an individual (§ 8: the kernel puts a nucleus
// of the reserve after, T664; outside the regions no settlement without people of the reserve),
// no name it makes up (§ 5: the region's, or the environment's, and the plan says `unnamed`: the proper ones come from the reserve, T662), no thing it names on the ground (the loot of the terrain is the kernel's, as
// ever), nothing new for the Forge.

import { pickWeighted } from './complexprops';
import { hash32, Rng } from './rng';
import type { ChunkPlan, PlacedObject, PlanStructure, Where } from './agents/cartography';
import { sizeRank, type SizeTier } from '../mj/classes';
import { drawVoice, NO_STRUCTURE, WARD_SALTS, type BiomeId, type PlaceWeights, type Role, type Ward } from './distributions';
import type { VehicleMedium } from './vehicle';
import { PLACE_RIDES } from './vehicleclaim';

/** An environment a place may be composed of: the ones its region or its climate leave (`Kernel.environmentsFor`). */
export interface ComposeEnvironment {
  id: string;
  name: string;
  description: string;
  /** A settlement (`settles`): the start of the world is one where the world has one. */
  settles?: boolean;
  /** The biomes of the draft it stands on (T661); undefined, every one. */
  biomes?: readonly BiomeId[];
  /**
   * An environment of a shore (T668; ADR-0230): its program lays a harbour, a pier from a shore out to the deep water, and elsewhere draws
   * nothing. Only where the place has a coast (`ComposeInput.coast`), and there now and then (`SHORE_CHANCE`).
   */
  shore?: boolean;
  /** Wide streets (T678; `EnvironmentDef.street`): the vehicles of a town are parked along them. */
  street?: boolean;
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
  /** Its role and weight (T661): read only where the place has a distribution. */
  role?: Role;
  weight?: number;
  /**
   * Wider than a tile (T676d: a Large piece of furniture, the press of sidera): where every code it stands on is inside a building, only in a
   * place whose structure has rooms (`ROOMY_SIZE` or more); anywhere else it stays out of the plan, never in another house nor on the street.
   */
  wide?: boolean;
}

/** A structure of the library the largest lot of a place holds whole: its concept at the largest of its sizes the lot takes. */
export interface ComposeStructure {
  concept: string;
  size: SizeTier;
  cellar?: boolean;
  /** Its role and weight (T661): read only where the place has a distribution. */
  role?: Role;
  weight?: number;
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
  /**
   * The vehicles of the Council that can move in this place (T668; the kernel offers one only where its hull floats, rolls or hovers,
   * `Kernel.ridesFor`), with what they move on: a settlement, a street of a town or a harbour has them (T678, `ridesWanted`), outside, and
   * the kernel parks each where it moves. Absent, none.
   */
  rides?: readonly { id: string; weight?: number; medium?: VehicleMedium }[];
  /** The centre of the place's land (T678): the start of the world, or the middle place of its region. It has one vehicle more. */
  centre?: boolean;
  /** Whether the place has a coast (T668): on an island of an archipelago, sea one swims and land both in its draft. Absent, none. */
  coast?: boolean;
  /** The tile codes of the palette that are inside a building: a thing that stands only there goes `inside`. */
  indoor: ReadonlySet<string>;
  /** The rune fragments of the world, each with its weight (`RuneFragment`: 1 if it says none). */
  fragments: readonly { line: string; weight?: number }[];
  /** What an environment lays out on this place (deterministic: the kernel runs its program on the draft, with the place's seed). */
  laid: (environment: string) => ComposeLaid;
  /** The weights of the place (T661): its region's distribution, or the commons'; absent, the fallback ones (as L1). */
  weights?: PlaceWeights;
  /**
   * The uses of each structure of the library in the places within `REPEAT_RADIUS` of this one (T676d, ADR-0387): by concept, the structures
   * of the plans already written there (`Kernel.structureUses`). Each use halves the voice's weight (`repeatDamp`), never forbids it. Absent,
   * none.
   */
  uses?: ReadonlyMap<string, number>;
  /**
   * Outside the regions (T661, § 9.3): the weights of the free environments where the world has commons (absent, at par: the fallback of § 9.4,
   * T673), the ward of the place and the biome of its centre (absent on a planet), the biome of the place's own draft. The ward draws its
   * environment once among those that stand on its centre's biome; a place whose draft is of a biome that environment does not stand on draws its
   * own among those that stand on it. Absent, the free environments at par anywhere (as L1).
   */
  commons?: { environments?: ReadonlyMap<string, number>; ward?: Ward; wardBiome?: BiomeId; biome: BiomeId };
  /**
   * Whether the reserve of the individuals has people for the land outside the regions (T664, ADR-0348; § 8 point 4). `false`: there a
   * settlement does not enter the draw of the environment (without people a countryside is born, which without people is coherent), unless the
   * world has nothing else; never at the start. Absent, not said (as before).
   */
  peopled?: boolean;
}

/** The limits of a composed place: as many things as the Cartographer puts at most, the runes it scatters, the lengths `validatePlan` takes. */
export const COMPOSE_LIMITS = { things: 6, attempts: 6, runes: 2, name: 60, description: 300 } as const;

/** The chance a place with a coast, outside the regions, is one of the environments of a shore (T668: a harbour, as the Cartographer chose it on the islands). */
export const SHORE_CHANCE = 0.6;

/**
 * The chance a settlement has one vehicle more than its streets and its centre give it (T678; before, T668, the chance it had one at all: in the
 * fourth run of the beta a city had one in every two of its places, and one kind).
 */
export const EXTRA_RIDE = 0.35;

/**
 * How many vehicles a place has (T678, the author's proposal): one where people live, by a harbour or on the wide streets of a town; one more on
 * wide streets, one more in the centre of its land, now and then one more in a settlement (`draw` 0-1 under `EXTRA_RIDE`); at most
 * `PLACE_RIDES`. None in the country, the woods, the ruins: a place of nobody has no vehicle left in it.
 */
export function ridesWanted(env: Pick<ComposeEnvironment, 'settles' | 'shore' | 'street'>, centre: boolean, draw: number): number {
  if (!env.settles && !env.shore && !env.street) return 0;
  const n = 1 + (env.street ? 1 : 0) + (centre ? 1 : 0) + (env.settles && draw < EXTRA_RIDE ? 1 : 0);
  return Math.min(PLACE_RIDES, n);
}

/**
 * The places around a place whose structures lower a voice's weight (T676d, the author's B): within 3 places each way, the 48 around it. A
 * village may have three farms alike, a city not ten blocks of flats in a row.
 */
export const REPEAT_RADIUS = 3;

/** What each use of a voice nearby leaves of its weight (T676d): a half. */
export const REPEAT_DECAY = 0.5;

/** The factor of a voice used `uses` times nearby: `REPEAT_DECAY` to that power, 1 when unused. */
export const repeatDamp = (uses: number | undefined): number => (uses && uses > 0 && Number.isFinite(uses) ? REPEAT_DECAY ** Math.floor(uses) : 1);

/** The least size of a structure a wide thing goes inside (T676d): a Large one, that grows by rules and has rooms. */
export const ROOMY_SIZE: SizeTier = 'large';

/** The salts of the draws of a place (`hash32(seed, cx, cy, salt)`): each choice a draw of its own. */
export const COMPOSE_SALTS = { environment: 6601, structure: 6602, things: 6603, runes: 6604, keep: 6605, roles: 6606, ride: 6607, shore: 6608 } as const;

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

const stands = (e: ComposeEnvironment, b: BiomeId) => !e.biomes || e.biomes.includes(b);

/** Whether a biome has fewer than two environments of those offered (T743): it is not a choice, and the other environments of the commons come on it too. */
const lonely = (environments: readonly ComposeEnvironment[], c: NonNullable<ComposeInput['commons']>, b: BiomeId): boolean => standing(environments, c, b).length < 2;

const weighed = (environments: readonly ComposeEnvironment[], c: NonNullable<ComposeInput['commons']>): Array<{ e: ComposeEnvironment; weight: number }> =>
  environments.map((e) => ({ e, weight: c.environments ? (c.environments.get(e.id) ?? 0) : 1 })).filter((o) => o.weight > 0);
const standing = (environments: readonly ComposeEnvironment[], c: NonNullable<ComposeInput['commons']>, b: BiomeId) => weighed(environments.filter((e) => stands(e, b)), c);

/**
 * The environments that stand on a biome, each with its weight in the commons (at par where the world has none), those of no weight left out.
 * One alone on its biome covers half of it (T743, ADR-0440), those of plain ground by their weights the other half; where none stands there,
 * they have it all: the Genesis of orichalcum wrote only its mines for the snow, and the land around its start, all snow, was one mine.
 */
function biomePool(environments: readonly ComposeEnvironment[], c: NonNullable<ComposeInput['commons']>, b: BiomeId): Array<{ e: ComposeEnvironment; weight: number }> {
  const own = standing(environments, c, b);
  if (own.length > 1) return own;
  // Those of plain ground, a village or a field: never a jungle nor a desert on the snow.
  const plain = environments.filter((e) => stands(e, 'grassland'));
  const rest = weighed(plain.length ? plain : environments, c).filter((o) => o.e !== own[0]?.e);
  const sum = rest.reduce((n, o) => n + o.weight, 0);
  return own.length && sum > 0 ? [...own.map((o) => ({ ...o, weight: sum })), ...rest] : [...own, ...rest];
}

/**
 * The environment of a ward (T661, § 9.3): drawn once, from the biome of its centre, among the environments a place outside the regions
 * is drawn among (`drawnEnvironments`) by the commons' weights. What the composer gives every place of the ward whose own draft is of a
 * biome it stands on, and what the district reads to say whether the ward is a town (T730, `Kernel.districtAt`). Undefined on a planet
 * (no ward), and where no environment stands there.
 */
export function wardEnvironment(seed: number, commons: NonNullable<ComposeInput['commons']>, environments: readonly ComposeEnvironment[]): ComposeEnvironment | undefined {
  return commons.ward && commons.wardBiome ? pickWeighted(biomePool(environments, commons, commons.wardBiome), hash32(seed, commons.ward.i, commons.ward.j, WARD_SALTS.environment))?.e : undefined;
}

/** Whether a place outside the regions takes the environment of its ward: where it stands on the biome of the place's own draft, or fewer than two do (`lonely`). */
export const takesWard = (ward: ComposeEnvironment, c: NonNullable<ComposeInput['commons']>, environments: readonly ComposeEnvironment[]): boolean => stands(ward, c.biome) || lonely(environments, c, c.biome);

/**
 * The environments a place is drawn among, of those it is offered (the head of `composePlace`): in the order of their ids; outside the
 * regions without the settlements where the reserve has no people for them (T664), unless the world has nothing else; without those of a
 * shore, which a coast draws apart, unless the world has nothing else.
 */
export function drawnEnvironments(input: Pick<ComposeInput, 'environments' | 'peopled' | 'region' | 'start'>): { peopled: ComposeEnvironment[]; environments: ComposeEnvironment[] } {
  const all = [...input.environments].filter((e) => e.id).sort(byId);
  const open = input.peopled === false && !input.region && !input.start ? all.filter((e) => !e.settles) : all;
  const peopled = open.length ? open : all;
  const dry = peopled.filter((e) => !e.shore);
  return { peopled, environments: dry.length ? dry : peopled };
}

/**
 * The environment of a place: at the start a settlement where there is one; outside the regions (T661) the ward's (drawn once from the biome of
 * its centre by the commons' weights, or at par where the world has none, T673), or, where the place's draft is of a biome it does not stand on,
 * the place's own among those that stand on it; else, and where the weights leave none, one of the free ones at par (L1).
 */
function chooseEnvironment(input: ComposeInput, environments: readonly ComposeEnvironment[], draw: (salt: number) => number): ComposeEnvironment | undefined {
  const c = input.commons;
  if (c && !input.start) {
    const ward = wardEnvironment(input.seed, c, environments);
    if (ward && takesWard(ward, c, environments)) return ward;
    const own = pickWeighted(biomePool(environments, c, c.biome), draw(COMPOSE_SALTS.environment))?.e;
    if (own) return own;
  }
  const settled = environments.filter((e) => e.settles);
  const pool = input.start && settled.length ? settled : environments;
  return pickWeighted(pool.map((e) => ({ e, weight: 1 })), draw(COMPOSE_SALTS.environment))?.e;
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
  // Outside the regions a settlement needs people of the reserve (T664): without, the land is countryside, where the world has some.
  const { peopled, environments } = drawnEnvironments(input);
  // An environment of a shore (a harbour) only where the place has a coast, and there now and then one of them, at par; never at the start. In a
  // region the environment is the region's, whatever it is.
  const shores = input.coast && !input.start && !input.region ? peopled.filter((e) => e.shore) : [];
  const onShore = shores.length && draw(COMPOSE_SALTS.shore) / 4294967296 < SHORE_CHANCE ? pickWeighted(shores.map((e) => ({ e, weight: 1 })), hash32(draw(COMPOSE_SALTS.shore), 1))?.e : undefined;
  const environment = onShore ?? chooseEnvironment(input, environments, draw);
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
  // Each use of a voice in the places around halves its weight (T676d, ADR-0387): repeated less, never forbidden.
  const damp = (s: ComposeStructure) => repeatDamp(input.uses?.get(s.concept));
  const options: Array<{ s?: ComposeStructure; weight: number }> = [{ weight: 1 }, ...candidates.map((s) => ({ s, weight: damp(s) }))];
  const sw = input.weights?.structures;
  const chosen = !candidates.length
    ? undefined
    : sw
      ? drawVoice(candidates.map((s) => ({ item: s, role: s.role, weight: s.weight ?? 1, keys: [s.concept], ...(damp(s) < 1 ? { damp: damp(s) } : {}) })), sw, input.weights?.entries, draw(COMPOSE_SALTS.structure), sw.get(NO_STRUCTURE) ?? 0, true)
      : pickWeighted(options, draw(COMPOSE_SALTS.structure))?.s;
  const structures: PlanStructure[] = chosen ? [{ concept: chosen.concept, size: chosen.size, ...(chosen.cellar ? { cellar: true } : {}) }] : [];

  // The things: each by its rule of appearance, on the codes of the place; at most as many as a place holds, a draw of the seed among them.
  const rng = new Rng(draw(COMPOSE_SALTS.things));
  let objects: PlacedObject[] = [];
  const voices: Array<{ item: PlacedObject; role?: Role; weight: number; keys: string[] }> = [];
  // A wide thing goes inside only a structure with rooms (T676d): the press of sidera stood in another house or on the street.
  const roomy = !!chosen && sizeRank(chosen.size) >= sizeRank(ROOMY_SIZE);
  for (const t of [...input.things].sort(byId)) {
    const on = [...new Set(t.tiles)].filter((c) => laid.codes.has(c));
    const chance = Number.isFinite(t.chance) ? Math.max(0, Math.min(1, t.chance)) : 0;
    const attempts = Number.isFinite(t.max) ? Math.max(0, Math.min(COMPOSE_LIMITS.attempts, Math.floor(t.max))) : 0;
    if (!on.length || chance <= 0) continue;
    const where = whereOf(on, input.indoor);
    if (t.wide && where === 'inside' && !roomy) continue;
    for (let i = 0; i < attempts; i++) if (rng.chance(chance)) objects.push({ module: t.id, where });
    if (attempts > 0) voices.push({ item: { module: t.id, where }, role: t.role, weight: (t.weight ?? 1) * chance * attempts, keys: [t.id] });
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
  // With a distribution (T661) as many things as their rules of appearance give, each drawn again on two levels: a role by its share, a thing of
  // that role by its weight and its rule (the chance times the attempts).
  const tw = input.weights?.things;
  if (tw && objects.length) {
    const h = draw(COMPOSE_SALTS.roles);
    objects = objects.flatMap((_, i) => {
      const o = drawVoice(voices, tw, input.weights?.entries, hash32(h, i));
      return o ? [{ ...o }] : [];
    });
  }

  // The vehicles (T668, T678): as many as the place has (`ridesWanted`), each by its weight among those of the Council that can move there, a
  // different one each until every one is there; a harbour's first a boat where one can float there.
  const rides = [...(input.rides ?? [])].filter((r) => r.id).sort(byId);
  const pool = rides.map((r) => ({ r, weight: r.weight === undefined ? 1 : Number.isFinite(r.weight) ? Math.max(0, r.weight) : 0 })).filter((o) => o.weight > 0);
  if (pool.length) {
    const h = draw(COMPOSE_SALTS.ride);
    const want = ridesWanted(environment, input.centre === true, h / 4294967296);
    let left = pool;
    for (let i = 0; i < want; i++) {
      let from = left.length ? left : pool;
      if (i === 0 && environment.shore && from.some((o) => o.r.medium === 'water')) from = from.filter((o) => o.r.medium === 'water');
      const ride = pickWeighted(from, hash32(h, i + 1))?.r;
      if (!ride) break;
      objects.push({ module: ride.id, where: 'outside' });
      left = left.filter((o) => o.r !== ride);
    }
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

  // Its name is the region's or the environment's, never a proper one of its own: the kernel gives it one from the reserve (T662, `namePlace`).
  return { place, layout: environment.id, objects, ground: [], fresh: [], runes, structures, unnamed: true };
}
