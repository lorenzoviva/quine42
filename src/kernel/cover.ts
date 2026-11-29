// The cover of the terrains (T545, C1 of docs/design/terreno-ricco.md, ADR-0269): what grows or lies on the ground of a terrain, tufts of
// grass on the meadow, wheat on the ripe field, small stones on the sand, a low shrub here and there. Small models of the class `cover`, one
// program a kind and many seeds, scattered by a hash on the tiles of every terrain that says them (`coverOnTile`): every client sees the
// same, nothing goes on the wire, nothing is in the state or in the plans. Only how a terrain looks.
//
// `TerrainDef.cover` says it (at most `COVER_LIMITS.kinds` kinds, each `density` instances a tile, 0-4), read without trusting (`readCover`).
// The world stays open to more (D1 of T509): the Council changes a terrain's cover with the world on (`Kernel.setCover`, one commit, within
// these limits), and a single instance becomes a thing of the world where one is needed (`Kernel.uncover`: the stone the key lies under),
// written in its place's plan (`ChunkPlan.uncovered`, `readUncovered`) and never drawn as cover again.
//
// Who says it (T546, C2, ADR-0275): the Genesis, the Cartographer choosing for each terrain from its name and description among the covers of
// the library or a new one, which the Landscaper sculpts (a kind with its `name` and `look`, until the library has its program: the
// `ModelDirector` puts it in its queue); a terrain of a universe of before that says nothing takes the cover of the seed its name says
// (`coverByName`: a meadow, a wood, wheat, sand; never written to disk), unless the master turned it off (`coverByName: false` in the
// terrains' manifest, `Kernel.setCoverByName`).
// Pure and lean: the worker of the ground imports it.

import { hash32, hashStr } from './rng';
import { cleanText } from './cleantext';
import { readWindborne, windborneErrors, type Windborne } from './windborne';

/**
 * A kind of cover of a terrain: a program of `models/` (class `cover`) and how many of it stand on a tile, on average. A kind the library
 * does not have yet says what the Landscaper is to sculpt (T546): its `name` in the language of the world and its `look`.
 */
export interface CoverKind {
  model: string;
  density: number;
  /** The name of a kind still to sculpt (T546), as the library will call it. */
  name?: string;
  /** What it shows, for the Landscaper (T546): a tuft of what grass, what stones. */
  look?: string;
  /**
   * What the wind takes from it (T551, ADR-0294): at most two kinds of particles (the leaves of a shrub, the fluff of a tuft), only how it
   * looks; unsaid, what its program's id says (`sheddingOf`); an empty list, none. Never a thing of the world: that is the terrain's.
   */
  windborne?: Windborne[];
}

/** The prefix of the programs of cover the kernel names (T546): `cover-` and the words of their name. */
export const COVER_PREFIX = 'cover-';

/** How long the name and the look of a kind still to sculpt may be (T546). */
export const COVER_TEXT = { name: 60, look: 240 } as const;

/** A text of a kind still to sculpt, cleaned to one line within its length; undefined if it is not one. */
const coverText = (raw: unknown, max: number): string | undefined => {
  const t = cleanText(raw, max, 'cover');
  return 'text' in t ? t.text : undefined;
};

/**
 * The id of a program of cover with this name (T546): `cover-` and its words without accents, at most 40 characters; `taken` says the ids
 * that are other things (a model of another class), and the id takes a number until it is free. Undefined if the name has no letters.
 */
export function coverModelId(name: string, taken: (id: string) => boolean = () => false): string | undefined {
  const words = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, '');
  if (!words) return undefined;
  const base = `${COVER_PREFIX}${words}`;
  for (let n = 1; n < 100; n++) {
    const id = n === 1 ? base : `${base}-${n}`;
    if (!taken(id)) return id;
  }
  return undefined;
}

/** At most three kinds a terrain, 0-4 instances a tile each (D2 of T509), in steps of 0.05. */
export const COVER_LIMITS = { kinds: 3, density: [0, 4] as const, step: 0.05 } as const;

/** The instances of cover drawn on the loaded window at most (D2 of T509): two a tile on average over the covered ground of 35 places. */
export const COVER_CAP = 20_000;

/** The instances of a place that may be things of the world (`ChunkPlan.uncovered`) at most: a few hiding places, not a second cover. */
export const MAX_UNCOVERED = 24;

/** The instances a tile has at most: three kinds at four, and the one a fraction adds to each. */
export const MAX_ON_TILE = COVER_LIMITS.kinds * (COVER_LIMITS.density[1] + 1);

/** How far from a tile's edges an instance stands (tiles): its middle never on the edge, where the next tile's are. */
const MARGIN = 0.12;

/** A program of `models/` as a cover names it. */
const MODEL_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;

/** A module as an uncovered instance names the thing it became. */
const MODULE_ID = /^[a-z0-9][a-z0-9_.:-]{0,79}$/i;

const round = (d: number) => Number((Math.round(d / COVER_LIMITS.step) * COVER_LIMITS.step).toFixed(2));

/**
 * A cover as it is said, without trusting it: a list of `{ model, density }` with a program's id and a finite density, clamped to the range
 * and to its step; the first of a model kept, the kinds past the third and those at 0 dropped. `null` where it says none (an empty list, or
 * every kind at 0), undefined where what is there is not a cover (the terrain then has none either).
 */
export function readCover(raw: unknown): CoverKind[] | null | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: CoverKind[] = [];
  for (const k of raw) {
    if (out.length >= COVER_LIMITS.kinds) break;
    if (!k || typeof k !== 'object' || Array.isArray(k)) continue;
    const { model, density } = k as { model?: unknown; density?: unknown };
    if (typeof model !== 'string' || !MODEL_ID.test(model) || typeof density !== 'number' || !Number.isFinite(density)) continue;
    if (out.some((o) => o.model === model)) continue;
    const d = Math.min(COVER_LIMITS.density[1], Math.max(0, round(density)));
    if (d <= 0) continue;
    // What a kind still to sculpt is (T546): kept where it is a text, dropped where it is not.
    const name = coverText((k as { name?: unknown }).name, COVER_TEXT.name);
    const look = coverText((k as { look?: unknown }).look, COVER_TEXT.look);
    // What the wind takes from it (T551): kept where it is a list of particles (an empty one too: it says none).
    const wind = readWindborne((k as { windborne?: unknown }).windborne, false);
    out.push({ model, density: d, ...(name ? { name } : {}), ...(look ? { look } : {}), ...(wind !== undefined ? { windborne: wind ?? [] } : {}) });
  }
  return out.length ? out : null;
}

/** What is wrong with a cover a manifest says (the validator): nothing if it is one (or says none). */
export function coverErrors(code: string, raw: unknown): string[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) return [`tile "${code}": cover è un elenco di {model, density}`];
  const errors: string[] = [];
  const [lo, hi] = COVER_LIMITS.density;
  if (raw.length > COVER_LIMITS.kinds) errors.push(`tile "${code}": cover al più ${COVER_LIMITS.kinds} tipi`);
  const seen = new Set<string>();
  for (const k of raw) {
    if (!k || typeof k !== 'object' || Array.isArray(k)) {
      errors.push(`tile "${code}": ogni tipo di cover è {model, density}`);
      continue;
    }
    const { model, density } = k as { model?: unknown; density?: unknown };
    if (typeof model !== 'string' || !MODEL_ID.test(model)) errors.push(`tile "${code}": cover.model è l'id di un programma di models/`);
    else if (seen.has(model)) errors.push(`tile "${code}": cover nomina «${model}» due volte`);
    else seen.add(model);
    if (typeof density !== 'number' || !Number.isFinite(density) || density < lo || density > hi) errors.push(`tile "${code}": cover.density fra ${lo} e ${hi}`);
    // A kind still to sculpt says its name and its look (T546): one line each, within their length.
    const { name, look } = k as { name?: unknown; look?: unknown };
    if (name !== undefined && !coverText(name, COVER_TEXT.name)) errors.push(`tile "${code}": cover.name è un testo di una riga, al più ${COVER_TEXT.name} caratteri`);
    if (look !== undefined && !coverText(look, COVER_TEXT.look)) errors.push(`tile "${code}": cover.look è un testo di una riga, al più ${COVER_TEXT.look} caratteri`);
    // What the wind takes from it (T551): particles only, at most two kinds.
    errors.push(...windborneErrors(code, (k as { windborne?: unknown }).windborne, 'cover'));
  }
  return errors;
}

/** What a terrain says to its cover: where it is drawn, whether it blocks, the cover itself; its name and id, for the repair (T546). */
export interface CoveredTerrain {
  layer?: unknown;
  solid?: unknown;
  cover?: unknown;
  name?: unknown;
  id?: unknown;
}

/** Whether a terrain is ground one walks, the only one a cover grows on (not a wall, a floor, the water, a wood, the rock, the void). */
export function coversGround(t: CoveredTerrain | undefined): boolean {
  if (!t || t.solid === true) return false;
  return t.layer === 'ground' || (t.layer === undefined && t.solid === false);
}

/** A terrain's cover: what it says, only on the ground one walks; undefined where there is none. */
export function coverOf(t: CoveredTerrain | undefined): CoverKind[] | undefined {
  if (!coversGround(t)) return undefined;
  return readCover(t!.cover) ?? undefined;
}

// ---------------------------------------------------------------------------------------------------- the repair by the name (T546, D6 A)

/**
 * The kinds of cover a terrain's name says (T546, D6 A of T509): the words (it and en, accents off) and the seed's programs, at the densities
 * the seed gives its own terrains of that kind (the meadow, the stump field, the ripe wheat, the sand). A trodden ground (a path, a road, a
 * pavement) never: the feet keep it bare.
 */
const KINDS: ReadonlyArray<{ kind: string; words: RegExp; cover: readonly CoverKind[] }> = [
  // Wheat first: «campo di grano» is not a meadow.
  { kind: 'wheat', words: /\bgran[oi]\b|frument|\bspig|\bmess[ei]\b|\borz[oi]\b|\bsegale|\bwheat|\bcornfield|\bbarley|\brye\b|\bgrain field/, cover: [{ model: 'cover-wheat', density: 2.5 }] },
  { kind: 'wood', words: /\bbosc|sottobosc|forest|\bselv|radur|\bmacchi[ae]\b|ceppai|\bwoods?\b|woodland|undergrowth|\bglade|clearing|\bthicket/, cover: [{ model: 'cover-shrub', density: 0.5 }, { model: 'cover-tuft', density: 0.8 }] },
  { kind: 'meadow', words: /\bprat[oi]|\berb[ae]\b|erbos|pascol|prateri|aiuol|giardin|\bpastur|\bmeadow|\bgrass|\blawn|\bsavan|\bsteppa?\b|\bprairie/, cover: [{ model: 'cover-tuft', density: 1.5 }, { model: 'cover-shrub', density: 0.2 }, { model: 'cover-stones', density: 0.15 }] },
  { kind: 'sand', words: /\bsabbi|spiagg|\bdun[ae]\b|arenil|\bsand|\bbeach|\bdunes?\b/, cover: [{ model: 'cover-stones', density: 0.3 }] },
];

/** What keeps a ground bare whatever else its name says: the ground the feet and the wheels wear down. */
const TRODDEN = /sentier|tratturo|mulattier|\bstrad|asfalt|selciat|lastric|marciapied|carreggiat|\bpista\b|\bpaths?\b|\btrails?\b|\broads?\b|\bstreets?\b|pavement|asphalt|\btarmac|sidewalk/;

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** The kind of cover a terrain's name (or its id) says (T546), if any: only of the ground one walks, never of a trodden one. */
export function coverKind(t: CoveredTerrain | undefined): string | undefined {
  if (!coversGround(t)) return undefined;
  const words = fold([t!.name, t!.id].filter((s): s is string => typeof s === 'string').join(' '));
  if (TRODDEN.test(words)) return undefined;
  return KINDS.find((k) => k.words.test(words))?.kind;
}

/**
 * The cover a terrain's name says (the repair of the universes of before, T546), if any, among the programs `has` says the library has (of
 * the class `cover`): fresh copies.
 */
export function coverByName(t: CoveredTerrain | undefined, has: (model: string) => boolean = () => true): CoverKind[] | undefined {
  const kind = KINDS.find((k) => k.kind === coverKind(t));
  const out = kind?.cover.filter((c) => has(c.model)).map((c) => ({ ...c }));
  return out?.length ? out : undefined;
}

/** The programs the repair by the name may give (T546): the seed's covers. */
export const COVER_BY_NAME_MODELS: readonly string[] = [...new Set(KINDS.flatMap((k) => k.cover.map((c) => c.model)))];

/**
 * A palette with the repair by the name (T546): every terrain of the ground one walks that says no cover (no field at all, not an empty
 * list) takes the one its name says, as a copy of the terrain; the others as they are. `on` false (the master's switch): the palette as it is.
 */
export function withCoverByName<T extends CoveredTerrain>(palette: Record<string, T>, has: (model: string) => boolean, on = true): Record<string, T> {
  if (!on) return palette;
  let out: Record<string, T> | undefined;
  for (const [code, t] of Object.entries(palette)) {
    if (!t || t.cover !== undefined) continue;
    const cover = coverByName(t, has);
    if (!cover) continue;
    (out ??= { ...palette })[code] = { ...t, cover };
  }
  return out ?? palette;
}

/** An instance of cover: which kind and which of its tile (`n`, from 0), which seed of its program (from 1), where, how turned and how big. */
export interface CoverInstance {
  model: string;
  n: number;
  seed: number;
  /** Carpet coordinates of its middle (x along the columns, y along the rows), inside its tile. */
  x: number;
  y: number;
  yaw: number;
  scale: number;
}

/**
 * The `n`-th instance of a kind on a tile: from the tile, the program's name and `n` only, so a kind added or another made denser moves no
 * other; its seed among the `seeds` of its program. The same on every client, at every load.
 */
export function coverInstance(model: string, col: number, row: number, n: number, seeds: number): CoverInstance {
  const q = hash32(col, row, hashStr(model), n + 1);
  const r = hash32(q, 0x5eed, n);
  const s = Math.max(1, Math.floor(seeds) || 1);
  return {
    model,
    n,
    seed: 1 + (r % s),
    x: col + MARGIN + ((q & 1023) / 1023) * (1 - 2 * MARGIN),
    y: row + MARGIN + (((q >>> 10) & 1023) / 1023) * (1 - 2 * MARGIN),
    yaw: ((r >>> 8) % 628) / 100,
    scale: 0.8 + ((r >>> 18) % 41) / 100,
  };
}

/** How many instances of a kind stand on a tile: the whole of its density, and one more where the tile's hash falls under the fraction. */
export function coverCount(model: string, density: number, col: number, row: number): number {
  const whole = Math.floor(density);
  const part = density - whole;
  return whole + (part > 0 && (hash32(col, row, hashStr(model), 0xc0e) & 1023) / 1024 < part ? 1 : 0);
}

/** The instances of cover on a tile, kind by kind in the order the terrain says them; `seeds`: how many seeds a program has. */
export function coverOnTile(kinds: readonly CoverKind[], col: number, row: number, seeds: (model: string) => number, out: CoverInstance[] = []): CoverInstance[] {
  for (const k of kinds) {
    const count = coverCount(k.model, k.density, col, row);
    if (!count) continue;
    const s = seeds(k.model);
    for (let n = 0; n < count; n++) out.push(coverInstance(k.model, col, row, n, s));
  }
  return out;
}

/** An instance of cover that became a thing of the world (`Kernel.uncover`): its tile in its place, which one, the module it became, its seed. */
export interface Uncovered {
  tile: number;
  model: string;
  n: number;
  module: string;
  seed: number;
}

/** The key of an instance in its place: its tile, its program, which one. */
export const uncoveredKey = (tile: number, model: string, n: number) => `${tile}|${model}|${n}`;

/** The keys of a place's uncovered instances as a server sends them (`ChunkView.uncovered`), without trusting: well formed, in the place, at most `MAX_UNCOVERED`. */
export function readUncoveredKeys(raw: unknown, S: number): string[] {
  if (!Array.isArray(raw)) return [];
  const out = new Set<string>();
  for (const k of raw) {
    if (out.size >= MAX_UNCOVERED) break;
    if (typeof k !== 'string' || k.length > 100) continue;
    const m = /^(\d+)\|([a-z0-9][a-z0-9-]{0,63})\|(\d+)$/.exec(k);
    if (!m || Number(m[1]) >= S * S || Number(m[3]) >= MAX_ON_TILE) continue;
    out.add(uncoveredKey(Number(m[1]), m[2]!, Number(m[3])));
  }
  return [...out];
}

/**
 * The uncovered instances of a place as its plan says them, without trusting: a list of `{ tile, model, n, module, seed }` with a tile of the
 * place, a program's and a module's id, the instance and the seed in their ranges; the first of an instance kept, at most `MAX_UNCOVERED`.
 */
export function readUncovered(raw: unknown, S: number): Uncovered[] {
  if (!Array.isArray(raw)) return [];
  const out: Uncovered[] = [];
  const seen = new Set<string>();
  for (const u of raw) {
    if (out.length >= MAX_UNCOVERED) break;
    if (!u || typeof u !== 'object' || Array.isArray(u)) continue;
    const { tile, model, n, module, seed } = u as Record<string, unknown>;
    if (!Number.isInteger(tile) || (tile as number) < 0 || (tile as number) >= S * S) continue;
    if (typeof model !== 'string' || !MODEL_ID.test(model) || typeof module !== 'string' || !MODULE_ID.test(module)) continue;
    if (!Number.isInteger(n) || (n as number) < 0 || (n as number) >= MAX_ON_TILE) continue;
    if (!Number.isInteger(seed) || (seed as number) < 1 || (seed as number) > 64) continue;
    const key = uncoveredKey(tile as number, model, n as number);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ tile: tile as number, model, n: n as number, module, seed: seed as number });
  }
  return out;
}

/**
 * How many instances of each place are drawn under the cap (D2 of T509): the places nearest the wanderer whole, the one that would pass the
 * cap with what is left of it, the farther ones none. `counts` in the order of distance, nearest first.
 */
export function coverBudget(counts: readonly number[], cap = COVER_CAP): number[] {
  let left = Math.max(0, Math.floor(cap));
  return counts.map((c) => {
    const keep = Math.min(Math.max(0, c), left);
    left -= keep;
    return keep;
  });
}

/** Whether the `i`-th of `count` instances is among the `keep` drawn: spread over the place, not its first rows. */
export const keptOf = (i: number, count: number, keep: number): boolean => keep >= count || Math.floor(((i + 1) * keep) / count) > Math.floor((i * keep) / count);
