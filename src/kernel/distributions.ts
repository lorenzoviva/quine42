// The distributions of the weights (T661, ADR-0345; docs/design/mondo-dalla-libreria.md § 9, the L2 of its chain): how often the composer
// (`composePlace`) draws each voice of the library, on two levels. A voice (a structure of the models' index, a thing of the catalogue) says its
// tag on a closed axis, its **role**, and its **weight**; an environment says the **biomes** of the draft it stands on. A **distribution** weighs
// the tags, never the voices: a new voice enters the draw without rewriting any distribution. The regions of the atlas say theirs
// (`region.distribution`); outside the regions the **commons** weigh the free environments, and are divided into **wards**: cells of a few
// places around the points of a lattice moved by the seed, each drawing its environment once from the biome of its centre, so that two
// machines exploring in a different order compose the same world (ADR-0055).
//
// Everything here is pure: the module of the universe (`world.distributions`, a data module, rule 5) read without trusting it, the reasons why
// one is written badly (the validator's), the two-stage draw, the wards, the biome of a draft.

import { hash32 } from './rng';
import { pickWeighted } from './complexprops';
import type { TerrainDef } from './types';

/**
 * What a structure or a thing does (the role, a closed axis, in English: the internal language, ADR-0153). The Council chooses among these;
 * the free tags in the language of the world stay for the story.
 */
export const ROLES = ['dwelling', 'shop', 'craft', 'inn', 'worship', 'civic', 'defense', 'farm', 'harbour', 'storage', 'ruin', 'monument', 'nature', 'furniture', 'tool'] as const;
export type Role = (typeof ROLES)[number];

/** What each role is, for the prompts and the docs. */
export const ROLE_NOTE: Record<Role, string> = {
  dwelling: 'where people live',
  shop: 'where things are sold',
  craft: 'where things are made (a forge, a mill, a workshop)',
  inn: 'where one eats, drinks and sleeps for a fee',
  worship: 'a place of worship',
  civic: 'of everyone: a well, a fountain, a town hall, a sign',
  defense: 'walls, towers, barracks',
  farm: 'fields, barns, stables',
  harbour: 'piers, boats, what the water trades',
  storage: 'chests, crates, warehouses',
  ruin: 'what is left of something',
  monument: 'what stands to be seen',
  nature: 'plants, rocks, animals of the place',
  furniture: 'what furnishes a room',
  tool: 'what one uses in the hand',
};

/**
 * The biome of the draft an environment stands on (a closed axis): the ground the generator drew, before any environment. A place's biome is
 * the most of its draft (`placeBiome`).
 */
export const BIOMES = ['grassland', 'forest', 'jungle', 'sand', 'snow', 'mountain', 'water'] as const;
export type BiomeId = (typeof BIOMES)[number];

/** The weight of a voice: 0 never drawn, 1 if it says none, at most 10 (ten times as often as its peers of the same role). */
export const VOICE_WEIGHT = { min: 0, max: 10, otherwise: 1 } as const;

/** The module of the universe that holds the distributions and the commons (a data module). */
export const DISTRIBUTIONS_MODULE = 'world.distributions';

/** The keys a map of a distribution takes besides the roles: `none` (structures only: the largest lot keeps a common house), `other` (the voices of no role, or of a role it does not name). */
export const NO_STRUCTURE = 'none';
export const OTHER_ROLE = 'other';

/** The caps of the module: how many distributions, how many keys a map, the length of a name, the largest weight of a tag. */
export const DISTRIBUTION_LIMITS = { distributions: 32, keys: 40, name: 40, weight: 100 } as const;

/** The side of a cell of the lattice of the wards, in places: a ward is about this many places across. */
export const WARD_SPACING = 4;

/** The salts of the wards' draws. */
export const WARD_SALTS = { point: 6611, environment: 6612 } as const;

const NAME_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** The role a voice says, if it is one of the axis. */
export const readRole = (raw: unknown): Role | undefined => (typeof raw === 'string' && (ROLES as readonly string[]).includes(raw) ? (raw as Role) : undefined);

/** The weight a voice says, within its range: 1 where it says none or says nonsense. */
export function readWeight(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return VOICE_WEIGHT.otherwise;
  return Math.max(VOICE_WEIGHT.min, Math.min(VOICE_WEIGHT.max, raw));
}

/** The biomes an environment says it stands on (one or a list), the known ones in the axis's order; undefined where it says none: every one. */
export function readBiomes(raw: unknown): BiomeId[] | undefined {
  const said = typeof raw === 'string' ? [raw] : Array.isArray(raw) ? raw : undefined;
  if (!said) return undefined;
  const known = BIOMES.filter((b) => said.includes(b));
  return known.length ? known : undefined;
}

/** Why the tags of a voice (its role and weight) are written badly. */
export function voiceErrors(raw: { role?: unknown; weight?: unknown }): string[] {
  const out: string[] = [];
  if (raw.role !== undefined && !readRole(raw.role)) out.push(`role: uno di ${ROLES.join(', ')}`);
  if (raw.weight !== undefined && (typeof raw.weight !== 'number' || !Number.isFinite(raw.weight) || raw.weight < VOICE_WEIGHT.min || raw.weight > VOICE_WEIGHT.max)) out.push(`weight: un numero da ${VOICE_WEIGHT.min} a ${VOICE_WEIGHT.max}`);
  return out;
}

/** Why the biomes of an environment are written badly: each one of the axis. */
export function biomeErrors(raw: unknown): string[] {
  if (raw === undefined) return [];
  const said = typeof raw === 'string' ? [raw] : Array.isArray(raw) ? raw : undefined;
  if (!said || !said.length || !said.every((b) => typeof b === 'string' && (BIOMES as readonly string[]).includes(b))) return [`biome: uno o più di ${BIOMES.join(', ')}`];
  return [];
}

/**
 * A distribution of the universe (§ 9.2): the weights of the roles of the structures and of the things of a region, a voice by its id when a
 * case is special, the quarter of its complexes. Written once and never changed, like a quarter: a region that wants other weights has a new one.
 */
export interface DistributionSpec {
  /** A simple name, unique in the module; `region.distribution` says it. */
  id: string;
  /** What the world calls it, in its language. */
  name: string;
  /** Role (or `none`, or `other`) → weight: the share of the places whose largest lot takes a structure of that role. */
  structures?: Record<string, number>;
  /** Role (or `other`) → weight: the share of the things of that role among the things of a place. */
  things?: Record<string, number>;
  /** A voice by its id (a module, the concept of a structure) → a factor on its weight within its role: 0 never. */
  entries?: Record<string, number>;
  /** The quarter of its complexes (a quarter of the universe's module of complexes), where the region has not chosen one. */
  quarter?: string;
}

/** The commons (§ 9.3): the weights of the free environments outside the regions, and of their structures and things. */
export interface CommonsSpec {
  /** Environment id → weight on every biome it stands on; an environment it does not name is not drawn by a ward. */
  environments: Record<string, number>;
  structures?: Record<string, number>;
  things?: Record<string, number>;
  entries?: Record<string, number>;
}

/** The weights of a place as the composer reads them: maps of finite weights from 0 up, never what was written badly. */
export interface PlaceWeights {
  structures?: ReadonlyMap<string, number>;
  things?: ReadonlyMap<string, number>;
  entries?: ReadonlyMap<string, number>;
}

/** The distributions of a universe as the kernel reads them (`readDistributions`): what is written badly is left out, one by one. */
export interface Distributions {
  byId: ReadonlyMap<string, DistributionSpec & { weights: PlaceWeights }>;
  commons?: { environments: ReadonlyMap<string, number>; weights: PlaceWeights };
}

/** Why a map of weights is written badly: the keys it takes, finite weights from 0 to the cap, at least one above 0. */
function weightMapErrors(raw: unknown, at: string, keys: readonly string[] | undefined, what: string): string[] {
  if (!isObj(raw)) return [`${at}: un oggetto ${what} → peso`];
  const out: string[] = [];
  const entries = Object.entries(raw);
  if (entries.length > DISTRIBUTION_LIMITS.keys) out.push(`${at}: al più ${DISTRIBUTION_LIMITS.keys} voci`);
  for (const [k, w] of entries) {
    if (keys && !keys.includes(k)) out.push(`${at}.${k}: non è ${what === 'ruolo' ? `un ruolo (${keys.join(', ')})` : `uno di ${keys.join(', ')}`}`);
    if (typeof w !== 'number' || !Number.isFinite(w) || w < 0 || w > DISTRIBUTION_LIMITS.weight) out.push(`${at}.${k}: un peso da 0 a ${DISTRIBUTION_LIMITS.weight}`);
  }
  if (!out.length && entries.length && !entries.some(([, w]) => (w as number) > 0)) out.push(`${at}: almeno un peso sopra 0`);
  return out;
}

const STRUCTURE_KEYS: readonly string[] = [...ROLES, NO_STRUCTURE, OTHER_ROLE];
const THING_KEYS: readonly string[] = [...ROLES, OTHER_ROLE];

/** What the world has that a distribution names, when the caller knows it: its environments, its quarters. Unknown, not checked. */
export interface DistributionContext {
  environments?: ReadonlySet<string>;
  quarters?: ReadonlySet<string>;
}

/** Why one distribution is written badly (`at` says which, in the reasons). */
function distributionErrors(raw: unknown, at: string, ctx: DistributionContext): string[] {
  if (!isObj(raw)) return [`${at}: un oggetto con id, name e i pesi`];
  const out: string[] = [];
  if (typeof raw.id !== 'string' || !NAME_RE.test(raw.id)) out.push(`${at}: id, un nome semplice (minuscole, cifre, trattini)`);
  if (typeof raw.name !== 'string' || !raw.name.trim() || raw.name.length > DISTRIBUTION_LIMITS.name) out.push(`${at}: name, come il mondo la chiama (al più ${DISTRIBUTION_LIMITS.name} caratteri)`);
  if (raw.structures === undefined && raw.things === undefined) out.push(`${at}: structures o things, i pesi dei ruoli`);
  if (raw.structures !== undefined) out.push(...weightMapErrors(raw.structures, `${at}.structures`, STRUCTURE_KEYS, 'ruolo'));
  if (raw.things !== undefined) out.push(...weightMapErrors(raw.things, `${at}.things`, THING_KEYS, 'ruolo'));
  if (raw.entries !== undefined) out.push(...weightMapErrors(raw.entries, `${at}.entries`, undefined, 'voce'));
  if (raw.quarter !== undefined && (typeof raw.quarter !== 'string' || (ctx.quarters && !ctx.quarters.has(raw.quarter)))) out.push(`${at}.quarter: un quartiere del modulo dei complessi${ctx.quarters ? ` (${[...ctx.quarters].join(', ') || 'nessuno'})` : ''}`);
  return out;
}

/**
 * Why the distributions of a module are written badly (the validator's, rule 2): the shape of each one, unique ids, the roles of the axis, the
 * weights within range, the commons' environments among the world's (when the caller knows them). Every reason, in the words the Council reads.
 */
export function distributionsErrors(m: { distributions?: unknown; commons?: unknown }, ctx: DistributionContext = {}): string[] {
  const out: string[] = [];
  if (m.distributions !== undefined) {
    if (!Array.isArray(m.distributions)) out.push('distributions: una lista');
    else {
      if (m.distributions.length > DISTRIBUTION_LIMITS.distributions) out.push(`distributions: al più ${DISTRIBUTION_LIMITS.distributions}`);
      const ids = new Set<string>();
      m.distributions.forEach((d, i) => {
        const at = `distributions[${isObj(d) && typeof d.id === 'string' ? d.id : i}]`;
        out.push(...distributionErrors(d, at, ctx));
        if (isObj(d) && typeof d.id === 'string') {
          if (ids.has(d.id)) out.push(`${at}: id ripetuto`);
          ids.add(d.id);
        }
      });
    }
  }
  if (m.commons !== undefined) {
    const c = m.commons;
    if (!isObj(c)) out.push('commons: un oggetto con environments e i pesi');
    else {
      if (c.environments === undefined) out.push('commons.environments: gli ambienti liberi → peso');
      else {
        out.push(...weightMapErrors(c.environments, 'commons.environments', ctx.environments ? [...ctx.environments] : undefined, 'ambiente'));
        if (isObj(c.environments) && !Object.keys(c.environments).length) out.push('commons.environments: almeno un ambiente');
      }
      if (c.structures !== undefined) out.push(...weightMapErrors(c.structures, 'commons.structures', STRUCTURE_KEYS, 'ruolo'));
      if (c.things !== undefined) out.push(...weightMapErrors(c.things, 'commons.things', THING_KEYS, 'ruolo'));
      if (c.entries !== undefined) out.push(...weightMapErrors(c.entries, 'commons.entries', undefined, 'voce'));
    }
  }
  return out;
}

/** A map of weights read without trusting it: the keys it may have, finite weights from 0 to the cap; undefined if nothing is above 0. */
function readWeightMap(raw: unknown, keys?: readonly string[]): Map<string, number> | undefined {
  if (!isObj(raw)) return undefined;
  const out = new Map<string, number>();
  for (const k of Object.keys(raw).sort().slice(0, DISTRIBUTION_LIMITS.keys)) {
    const w = raw[k];
    if (keys && !keys.includes(k)) continue;
    if (typeof w === 'number' && Number.isFinite(w) && w >= 0) out.set(k, Math.min(DISTRIBUTION_LIMITS.weight, w));
  }
  return [...out.values()].some((w) => w > 0) ? out : undefined;
}

/**
 * The role a distribution is led by (T837): the one whose structures weigh more than every other's, than none and than the voices of no role; undefined
 * where two weigh the same or nothing is most. A region half of whose places want a defence asks one; a village with a watch tower among its houses does not.
 */
export function leadingRole(structures: ReadonlyMap<string, number> | undefined): Role | undefined {
  let best: [string, number] | undefined, tied = false;
  for (const [k, w] of structures ?? []) {
    if (!best || w > best[1]) (best = [k, w]), (tied = false);
    else if (w === best[1]) tied = true;
  }
  return best && !tied && best[1] > 0 ? readRole(best[0]) : undefined;
}

const weightsOf = (raw: Record<string, unknown>): PlaceWeights => {
  const structures = readWeightMap(raw.structures, STRUCTURE_KEYS);
  const things = readWeightMap(raw.things, THING_KEYS);
  const entries = isObj(raw.entries) ? new Map(Object.entries(raw.entries).filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1]) && e[1] >= 0).map(([k, w]) => [k, Math.min(DISTRIBUTION_LIMITS.weight, w)])) : undefined;
  return { ...(structures ? { structures } : {}), ...(things ? { things } : {}), ...(entries?.size ? { entries } : {}) };
};

/**
 * The distributions of a universe from its modules (the data modules that have `distributions` or `commons`, in the order of their ids; the first
 * that says one wins), read without trusting them: a distribution written badly is left out, a commons with no environment above 0 too.
 */
export function readDistributions(manifests: Iterable<{ id: string; kind?: string; distributions?: unknown; commons?: unknown }>): Distributions {
  const byId = new Map<string, DistributionSpec & { weights: PlaceWeights }>();
  let commons: Distributions['commons'];
  for (const m of [...manifests].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    if (m.kind !== 'data') continue;
    if (Array.isArray(m.distributions))
      for (const d of m.distributions.slice(0, DISTRIBUTION_LIMITS.distributions)) {
        if (!isObj(d) || distributionErrors(d, '', {}).length || byId.has(d.id as string)) continue;
        const weights = weightsOf(d);
        byId.set(d.id as string, { ...(d as unknown as DistributionSpec), weights });
      }
    if (!commons && isObj(m.commons)) {
      const environments = readWeightMap(m.commons.environments);
      if (environments) commons = { environments, weights: weightsOf(m.commons) };
    }
  }
  return { byId, ...(commons ? { commons } : {}) };
}

/** A voice of the library in a draw: its role (or none), its weight, and the ids a distribution may weigh it by. */
export interface Voice<T> {
  item: T;
  role?: Role;
  weight: number;
  /** The ids a distribution's `entries` know it by (a module's id, a structure's concept). */
  keys: readonly string[];
  /**
   * The factor of its repetition nearby (T676d, ADR-0387; `repeatDamp` in compose.ts), 0-1: its weight times it, as if the voice weighed that
   * much less in the whole draw (its tag's share falls by what the factor takes from the tag's voices). Absent, 1.
   */
  damp?: number;
}

/**
 * The draw of a voice on two levels (§ 9.1): first a tag by its share among the tags that have a voice (the voices of no role, or of a role the
 * map does not name, are the tag `other`: its weight is the map's, or 0 where a named role has a voice, else 1), and `none` when `none` says
 * so; then a voice of that tag by its weight (times the factor `entries` gives it). Undefined is `none`, or nothing to draw. The tags in the
 * axis's order, the voices in the order given (the caller's, by id): the same draw on every machine.
 *
 * A voice's `damp` (T676d) lowers it in the whole draw: its tag's share times what the damped voices leave of the tag's weight, the voice of the
 * tag by its damped weight; a role with one voice used nearby gives way to `none` and to the other roles, the world barer rather than repeated.
 * `standIn` (T676d, the structures): where no role the map names has a voice in the draw, the weights of the roles it names go to `none`: the
 * common house stands in for what the library has not for this lot, and a voice of no role (`other` at 1) is rare beside them, never on every
 * small lot.
 */
export function drawVoice<T>(voices: readonly Voice<T>[], tags: ReadonlyMap<string, number>, entries: ReadonlyMap<string, number> | undefined, h: number, none = 0, standIn = false): T | undefined {
  const weightOf = (v: Voice<T>) => {
    let w = Number.isFinite(v.weight) ? Math.max(0, v.weight) : 0;
    for (const k of v.keys) {
      const f = entries?.get(k);
      if (f !== undefined) w *= f;
    }
    return w;
  };
  const dampOf = (v: Voice<T>) => (v.damp === undefined ? 1 : Number.isFinite(v.damp) ? Math.max(0, Math.min(1, v.damp)) : 1);
  const groups = new Map<string, Voice<T>[]>();
  for (const v of voices) {
    if (!(weightOf(v) > 0)) continue;
    const tag = v.role && tags.has(v.role) ? v.role : OTHER_ROLE;
    groups.set(tag, [...(groups.get(tag) ?? []), v]);
  }
  const named = [...groups.keys()].some((t) => t !== OTHER_ROLE && (tags.get(t) ?? 0) > 0);
  // What the damped voices leave of a tag (1 where none is damped: the same draw as before T676d).
  const left = (tag: string) => {
    const list = groups.get(tag)!;
    if (!list.some((v) => dampOf(v) < 1)) return 1;
    const all = list.reduce((n, v) => n + weightOf(v), 0);
    return all > 0 ? list.reduce((n, v) => n + weightOf(v) * dampOf(v), 0) / all : 0;
  };
  // The roles the map names that have no voice here, where none has one: the common house stands in for them (T676d).
  const absent = standIn && !named ? [...tags].filter(([t, w]) => t !== OTHER_ROLE && t !== NO_STRUCTURE && w > 0 && !groups.has(t)).reduce((n, [, w]) => n + w, 0) : 0;
  const options: Array<{ tag?: string; weight: number }> = [
    ...[...ROLES, OTHER_ROLE]
      .filter((t) => groups.has(t))
      .map((tag) => ({ tag, weight: (tag === OTHER_ROLE ? (tags.get(OTHER_ROLE) ?? (named ? 0 : 1)) : (tags.get(tag) ?? 0)) * left(tag) })),
    { weight: Math.max(0, none) + absent },
  ].filter((o) => o.weight > 0);
  const tag = pickWeighted(options, h)?.tag;
  if (!tag) return undefined;
  return pickWeighted(groups.get(tag)!.map((v) => ({ v, weight: weightOf(v) * dampOf(v) })), hash32(h, 1))?.v.item;
}

/** A ward of the commons: its cell of the lattice, and its centre, the place whose draft says its biome. */
export interface Ward {
  i: number;
  j: number;
  cx: number;
  cy: number;
}

/** The point of a cell of the lattice: the cell's corner moved by the seed within the cell. The ward of that cell is around it (`wardOf`). */
export function wardPoint(seed: number, i: number, j: number): Ward {
  const h = hash32(seed, i, j, WARD_SALTS.point);
  return { i, j, cx: i * WARD_SPACING + (h % WARD_SPACING), cy: j * WARD_SPACING + ((h >>> 8) % WARD_SPACING) };
}

/**
 * The ward a place is in (§ 9.3): the nearest point of the lattice among the cells around its own (ties to the lower cell), as the islands of an
 * archipelago. A function of the seed and the place alone: never of what was explored before.
 */
export function wardOf(seed: number, cx: number, cy: number): Ward {
  const ci = Math.floor(cx / WARD_SPACING), cj = Math.floor(cy / WARD_SPACING);
  let best: Ward | undefined;
  let bd = Infinity;
  for (let dj = -1; dj <= 1; dj++)
    for (let di = -1; di <= 1; di++) {
      const p = wardPoint(seed, ci + di, cj + dj);
      const d = (p.cx - cx) ** 2 + (p.cy - cy) ** 2;
      if (d < bd) [best, bd] = [p, d];
    }
  return best!;
}

/** The biome of a code of the draft: by its code where the generator's is known, else by its terrain. */
export function codeBiome(code: string, terrain: Pick<TerrainDef, 'layer' | 'cross' | 'solid'> | undefined): BiomeId | undefined {
  switch (code) {
    case '?':
      return undefined;
    case 'w': case 'o': case 'y':
      return 'water';
    case 'k': case 'r':
      return 'mountain';
    case 't':
      return 'forest';
    case 'j':
      return 'jungle';
    case 's':
      return 'sand';
    case 'n':
      return 'snow';
  }
  if (terrain?.layer === 'liquid') return terrain.cross === 'none' ? 'mountain' : 'water';
  if (terrain?.layer === 'rock') return 'mountain';
  if (terrain?.layer === 'vegetation') return 'forest';
  return 'grassland';
}

/**
 * The words of a terrain's name (or id) that say a biome (T674), in the languages of the worlds (the Italian and the English): what a terrain is,
 * whatever letter its world gave it. The draft's letters are the generator's (`codeBiome`): in a city the snow's `n` may be gravel and the sand's
 * `s` a sidewalk, and a program that lays them makes neither snow nor sand.
 */
const BIOME_WORDS: ReadonlyArray<[BiomeId, RegExp]> = [
  ['snow', /\b(nev[ei]|nevos|ghiacci|brina|gelat|snow|ice\b|icy|frost|glacier|permafrost)/],
  ['sand', /\b(sabbi|spiaggi|dun[ae]\b|desert|regolit|sand|beach|dunes?\b)/],
  ['jungle', /\b(giungl|jungle|tropical|tropic)/],
  ['mountain', /\b(rocci|rupe|montagn|scogli|pietraia|rock|cliff|crag|mountain|boulder)/],
];

/**
 * The biome a terrain is (T674), for what an environment lays (`madeBiome`): by its layer (the water, the rock, the trees: the jungle by its
 * name), else by the words of its name; the plain ground, the floors, the walls, what its name says nothing of, the grassland.
 */
export function terrainBiome(t: Pick<TerrainDef, 'layer' | 'cross' | 'solid' | 'name' | 'id'> | undefined): BiomeId {
  if (!t) return 'grassland';
  const words = ` ${`${t.id ?? ''} ${t.name ?? ''}`.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[_-]+/g, ' ')}`;
  const said = (b: BiomeId) => BIOME_WORDS.find(([x]) => x === b)![1].test(words);
  if (t.layer === 'liquid') return t.cross === 'none' ? 'mountain' : 'water';
  if (t.layer === 'rock') return 'mountain';
  if (t.layer === 'vegetation') return said('jungle') ? 'jungle' : 'forest';
  if (t.layer === 'wall' || t.layer === 'floor' || t.layer === 'door' || t.layer === 'void') return 'grassland';
  for (const [b, re] of BIOME_WORDS) if (re.test(words)) return b;
  return 'grassland';
}

/** The share of a place of plain ground an environment must turn into other biomes to be of the one it makes most (`madeBiome`): a quarter. */
export const MADE_SHARE = 0.25;

/**
 * The biome of a code an environment lays (T674): the draft's letter (`codeBiome`) where the terrain the world has there is of its kind (the
 * trees of `j` and `t`, the water of `w`, `o` and `y`, the rock or the bare ground of `k` and `r`); the ground's letters `n` and `s`, which
 * every world gives to a ground of its own (gravel, a sidewalk, mud), and a letter whose terrain is of another kind, by what the terrain is
 * (`terrainBiome`). The base ground `g` the program is laid on is the grassland.
 */
export function madeCodeBiome(code: string, t: Pick<TerrainDef, 'layer' | 'cross' | 'solid' | 'name' | 'id'> | undefined): BiomeId {
  if (code === 'g') return 'grassland';
  const letter = codeBiome(code, t);
  if (code === 'n' || code === 's' || !letter) return terrainBiome(t);
  if (letter === 'water') return t?.layer === 'liquid' ? 'water' : terrainBiome(t);
  if (letter === 'jungle' || letter === 'forest') return t?.layer === 'vegetation' ? letter : terrainBiome(t);
  if (letter === 'mountain' && (code === 'k' || code === 'r')) return t?.layer === 'liquid' || t?.layer === 'vegetation' ? terrainBiome(t) : 'mountain';
  return terrainBiome(t);
}

/**
 * The biome an environment that says none makes (T673): its program laid on a draft of plain ground (grassland, the code `g`), the codes it
 * leaves read by the terrain the world has there where its letter is not of that kind (`madeCodeBiome`, T674). Where at least `MADE_SHARE` of them are of
 * biomes other than grassland, the one of those that holds the most (the desert's sand, the jungle's, the mountains' rock under the snow, the
 * woods' trees); else undefined: it stands on every biome, as one that says none did before.
 */
export function madeBiome(codes: Iterable<string>, palette: Record<string, Pick<TerrainDef, 'layer' | 'cross' | 'solid' | 'name' | 'id'> | undefined>): BiomeId | undefined {
  const counts = new Map<BiomeId, number>();
  const read = new Map<string, BiomeId>();
  let n = 0;
  for (const c of codes) {
    n++;
    let b = read.get(c);
    if (b === undefined) read.set(c, (b = madeCodeBiome(c, palette[c])));
    if (b !== 'grassland') counts.set(b, (counts.get(b) ?? 0) + 1);
  }
  let best: BiomeId | undefined;
  let most = 0;
  let other = 0;
  for (const b of BIOMES) {
    other += counts.get(b) ?? 0;
    if ((counts.get(b) ?? 0) > most) [best, most] = [b, counts.get(b)!];
  }
  return best && n && other >= MADE_SHARE * n ? best : undefined;
}

/** The biome of a place: the most of its draft's codes (ties in the axis's order); grassland where the draft says nothing. */
export function placeBiome(draft: string, palette: Record<string, Pick<TerrainDef, 'layer' | 'cross' | 'solid'> | undefined>): BiomeId {
  const counts = new Map<BiomeId, number>();
  for (const c of draft) {
    const b = codeBiome(c, palette[c]);
    if (b) counts.set(b, (counts.get(b) ?? 0) + 1);
  }
  let best: BiomeId = 'grassland';
  let n = 0;
  for (const b of BIOMES) if ((counts.get(b) ?? 0) > n) [best, n] = [b, counts.get(b)!];
  return best;
}
