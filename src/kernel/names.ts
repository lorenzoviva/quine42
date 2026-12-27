// The reserve of the names (T662, ADR-0346; docs/design/mondo-dalla-libreria.md § 5, the L3 of its chain): whole proper names the Council
// writes ahead of time, each of a kind (a place, a complex, a shop, a water, an island), of a region of the atlas or of the commons, and of what
// it fits (an environment, a role), which the kernel gives out as it composes the places, never makes up, and never gives twice. A file of the
// library, `world/names.json`: the Cartographer writes it at the Genesis (`genesis.names`) after the atlas and the distributions; a name given
// is marked where it went (`at`) and stays there.
//
// Where the reserve has nothing left, nothing proper: a place is called as its region, or in the commons as its environment (a line the Genesis
// wrote), and marked `unnamed`, so that the name comes the first time the reserve has one for it (`Kernel.nameLate`); a shop has no sign and a
// water no name. Everything here is pure: the file read without trusting it, the reasons why a name is written badly (the validator's), the
// draw of a name, the names of a composed place.

import { hash32 } from './rng';
import { cleanText } from './cleantext';
import type { ChunkPlan, PlacedObject } from './agents/cartography';
import type { FileMap } from './types';

/** The file of the reserve, in the library of the world. */
export const NAMES_FILE = 'world/names.json';

/** What a name is the name of (a closed axis, in English: ADR-0153). */
export const NAME_KINDS = ['place', 'complex', 'shop', 'water', 'island', 'river', 'lake', 'road', 'line'] as const;
export type NameKind = (typeof NAME_KINDS)[number];

/** What each kind is, for the prompts and the docs. */
export const NAME_KIND_NOTE: Record<NameKind, string> = {
  place: 'a place of a region: a hamlet, a clearing, a crossroads, a farmstead (its line says what one sees there)',
  complex: 'a block of buildings that stands as one: a palace, a quarter, a cloister, a rione',
  shop: 'the sign of a shop, a workshop or an inn: «Osteria della Luna», «Forge of the Twin Anvils»',
  water: 'a minor body of water of a region: a bay, a canal, a spring, a pond',
  island: 'an island of an archipelago',
  river: 'a river or stream of the world: «Fiume Brenta», «Torrente Rosso», «Rio delle Gole»',
  lake: 'a lake or salt lake of the world: «Lago dello Specchio», «Salina del Corvo»',
  road: 'a street, an avenue or a road of a town, on the signs at its corners: «Via dei Cordai», «Corso Garibaldi», «Calle del Forno»',
  line: 'a line of a tram, a railway or a coach service, on the signs of its stops: «Linea 9», «Tramvia del Porto», «Ferrovia delle Valli»',
};

/** The roles whose structure has a sign: a shop, a workshop, an inn (`ROLES` of distributions.ts). */
export const SIGN_ROLES: ReadonlySet<string> = new Set(['shop', 'craft', 'inn']);

/** The limits of a name of the reserve: a place's name as `validatePlan` takes it, its line, how many the file keeps. */
export const NAME_LIMITS = { name: 48, description: 300, entries: 2000, id: 64 } as const;

/** The salts of the draws of a place's names (`hash32(seed, cx, cy, salt)`). */
export const NAME_SALTS = { place: 6621, complex: 6622, shop: 6623, water: 6624, island: 6625, river: 6626, lake: 6627, road: 6628, line: 6629 } as const;

/**
 * A name written for a region as its places can take it (T668): every place of a region has the region's environment, so a name that says it
 * fits another environment (the Cartographer is shown the free ones too) would never be given; it is kept, fitting any place of its region. A
 * role, the region's own environment, a name of the commons: as written.
 */
export function fitRegion<T extends { region?: string; fits?: string }>(entry: T, environmentOf: (region: string) => string | undefined, environments: ReadonlySet<string>): T {
  if (entry.region === undefined || entry.fits === undefined || !environments.has(entry.fits)) return entry;
  const own = environmentOf(entry.region);
  if (own === undefined || own === entry.fits) return entry;
  const { fits: _fits, ...rest } = entry;
  return rest as T;
}

/** A name of the reserve. */
export interface NameEntry {
  /** The whole name, in the language of the world. */
  name: string;
  kind: NameKind;
  /** The region of the atlas it belongs to (its id); absent, the commons. */
  region?: string;
  /** What it fits: an environment's id, or a role; absent, anything of its kind and region. */
  fits?: string;
  /** For a place, its line (what one sees there); absent, the region's or the environment's. */
  description?: string;
  /**
   * Where it was given (a place `cx,cy`, a water `water:<region>`, an island `island:<id>`, a river `river:<id>`, a lake `lake:<id>`, a street
   * `road:<net>:<line>:<area>`, a line `line:<net>:<line>`): taken, it never goes back.
   */
  at?: string;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const simpleId = (v: unknown): v is string => typeof v === 'string' && /^[\w.:,-]{1,64}$/u.test(v);

/** A name as it is compared: without accents, case or punctuation, the spaces collapsed. */
export function normalName(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/**
 * Whether two proper names of the world would be mistaken for each other, the whole of them: the same once accents, case and punctuation go,
 * or one or two letters apart («Borgo Ardengo» and «Borgo Ardenga»). «Borgo Ardengo» and «Borgo Pietra» are two names.
 */
export function alikeNames(a: string, b: string): boolean {
  const x = normalName(a);
  const y = normalName(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const short = Math.min(x.length, y.length);
  if (short < 4 || Math.abs(x.length - y.length) > 2) return false;
  return distance(x, y) <= (short <= 8 ? 1 : 2);
}

/** One entry of the file, whatever it says: undefined where it is not a name of a known kind. */
function readEntry(raw: unknown): NameEntry | undefined {
  if (!isObj(raw)) return undefined;
  const name = cleanText(raw.name, NAME_LIMITS.name, 'il nome');
  if (!('text' in name) || !(NAME_KINDS as readonly string[]).includes(raw.kind as string)) return undefined;
  const description = raw.description === undefined ? undefined : cleanText(raw.description, NAME_LIMITS.description, 'la riga');
  return {
    name: name.text,
    kind: raw.kind as NameKind,
    ...(simpleId(raw.region) ? { region: raw.region } : {}),
    ...(simpleId(raw.fits) ? { fits: raw.fits } : {}),
    ...(description && 'text' in description ? { description: description.text } : {}),
    ...(simpleId(raw.at) ? { at: raw.at } : {}),
  };
}

/**
 * The reserve of a world (`world/names.json`), read without trusting it: what is not a name of a known kind is left, a name like one before it
 * (`alikeNames`) is left, at most `NAME_LIMITS.entries`. No file, or one that does not parse: an empty reserve.
 */
export function readNames(files: FileMap): NameEntry[] {
  const text = files[NAMES_FILE];
  if (!text) return [];
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return [];
  }
  const list = isObj(raw) && Array.isArray(raw.names) ? raw.names : [];
  const out: NameEntry[] = [];
  for (const r of list) {
    if (out.length >= NAME_LIMITS.entries) break;
    const e = readEntry(r);
    if (e && !out.some((o) => alikeNames(o.name, e.name))) out.push(e);
  }
  return out;
}

/** The file of the reserve. */
export function writeNames(entries: readonly NameEntry[]): string {
  return JSON.stringify({ names: entries.map((e) => ({ name: e.name, kind: e.kind, ...(e.region ? { region: e.region } : {}), ...(e.fits ? { fits: e.fits } : {}), ...(e.description ? { description: e.description } : {}), ...(e.at ? { at: e.at } : {}) })) }, null, 1) + '\n';
}

/** What a written name is checked against: the regions and what may be fitted, the names the world already has, the fourth wall. */
export interface NamesContext {
  /** The ids of the regions of the atlas a name may belong to. */
  regions: ReadonlySet<string>;
  /** The environments and the roles a name may fit; absent, any. */
  fits?: ReadonlySet<string>;
  /** The proper names the world has already written: the regions, the islands, the planets, the places, the people, the reserve. */
  taken: readonly string[];
  /** The reason a text breaks the fourth wall (`metaBreak`), or undefined. */
  meta?: (text: string) => string | undefined;
}

/**
 * The names of a draft of the reserve that hold, and the reasons of those that do not (rule 2): a line of text of the right length, a kind,
 * a region of the atlas or none, a fit the world has, inside the fourth wall, and like no name the world has already written nor one before
 * it in the draft. A name given (`at`) is never in a draft: the kernel marks it.
 */
export function namesErrors(draft: readonly unknown[], ctx: NamesContext): { kept: NameEntry[]; errors: string[] } {
  const kept: NameEntry[] = [];
  const errors: string[] = [];
  for (const raw of draft) {
    const o = isObj(raw) ? raw : {};
    const label = typeof o.name === 'string' ? `«${o.name.slice(0, NAME_LIMITS.name)}»` : 'un nome';
    const name = cleanText(o.name, NAME_LIMITS.name, 'il nome');
    if ('error' in name) {
      errors.push(`${label}: ${name.error}`);
      continue;
    }
    if (!(NAME_KINDS as readonly string[]).includes(o.kind as string)) {
      errors.push(`${label}: kind «${String(o.kind)}» non è fra ${NAME_KINDS.join(', ')}`);
      continue;
    }
    if (o.region !== undefined && o.region !== '' && !(simpleId(o.region) && ctx.regions.has(o.region))) {
      errors.push(`${label}: la regione «${String(o.region)}» non è dell'atlante`);
      continue;
    }
    if (o.fits !== undefined && o.fits !== '' && !(simpleId(o.fits) && (!ctx.fits || ctx.fits.has(o.fits)))) {
      errors.push(`${label}: fits «${String(o.fits)}» non è un ambiente né un ruolo del mondo`);
      continue;
    }
    const description = o.description === undefined || o.description === '' ? undefined : cleanText(o.description, NAME_LIMITS.description, 'la riga');
    if (description && 'error' in description) {
      errors.push(`${label}: ${description.error}`);
      continue;
    }
    const meta = ctx.meta?.(name.text) ?? (description && 'text' in description ? ctx.meta?.(description.text) : undefined);
    if (meta) {
      errors.push(`${label}: ${meta}`);
      continue;
    }
    const like = [...ctx.taken, ...kept.map((k) => k.name)].find((t) => alikeNames(t, name.text));
    if (like !== undefined) {
      errors.push(`${label}: somiglia a «${like}», già scritto`);
      continue;
    }
    kept.push({
      name: name.text,
      kind: o.kind as NameKind,
      ...(typeof o.region === 'string' && o.region ? { region: o.region } : {}),
      ...(typeof o.fits === 'string' && o.fits ? { fits: o.fits } : {}),
      ...(description && 'text' in description ? { description: description.text } : {}),
    });
  }
  return { kept, errors };
}

/** What a name is wanted for: its kind, its region (undefined, the commons), what it should fit (an environment, a role). */
export interface NameWant {
  kind: NameKind;
  region?: string;
  fits: readonly string[];
}

/**
 * A free name of the reserve for what is wanted, drawn with `h`: among the free names of its kind and region those that fit it, else those
 * that fit nothing in particular; a name meant for something else (a harbour's for a wood) is never given. Undefined when none is left. Pure:
 * the same reserve and the same `h` give the same name, whatever order the file has.
 */
export function drawName(entries: readonly NameEntry[], want: NameWant, h: number): NameEntry | undefined {
  const own = entries.filter((e) => !e.at && e.kind === want.kind && (e.region ?? '') === (want.region ?? ''));
  const fitting = own.filter((e) => e.fits !== undefined && want.fits.includes(e.fits));
  const pool = (fitting.length ? fitting : own.filter((e) => e.fits === undefined)).sort((a, b) => (normalName(a.name) < normalName(b.name) ? -1 : normalName(a.name) > normalName(b.name) ? 1 : 0));
  return pool.length ? pool[(h >>> 0) % pool.length] : undefined;
}

/** What a place composed by the kernel may be named for (T662): its region, what it fits, its complex, its shop, its water. */
export interface NamePlaceInput {
  plan: ChunkPlan;
  entries: readonly NameEntry[];
  seed: number;
  cx: number;
  cy: number;
  /** The region of the atlas (its id); undefined, the commons. */
  region?: string;
  /** The environment of the place and the roles of its structures: what its names should fit. */
  fits: readonly string[];
  /** Whether the place is a complex: a name `complex` before a name `place`. */
  complex?: boolean;
  /** A structure whose role has a sign (`SIGN_ROLES`), and the module of the seed's sign, where the place may have one: the shop's name on it. */
  shop?: { role: string; sign: string };
  /** The water of the place (it has water one swims): the key of its water (`water:<region>`), and the name already given to it, if any. */
  water?: { key: string; given?: string };
  /** The land of a great work outside the regions (T837): one name for all its places, its key (`land:<ward>`), its middle (what the draw is of) and the name already given to it, if any. */
  land?: { key: string; at: [number, number]; given?: NameEntry };
}

/** What naming a place gave: the plan with its names, and the names taken from the reserve with where they went. */
export interface NamedPlace {
  plan: ChunkPlan;
  taken: Array<{ name: string; at: string }>;
}

/**
 * The names of a place the kernel composed (T662, § 5): a name `complex` for a complex, else a name `place`, with its line where it has one; a
 * shop's name on a sign by the door of a shop, a workshop or an inn; the name of the water of its region. Where the reserve has nothing, the
 * name the composer gave (the region's, the environment's) stays, and the plan says `unnamed`. Pure: a draw of the seed among the free names.
 */
export function namePlace(input: NamePlaceInput): NamedPlace {
  const { seed, cx, cy, entries } = input;
  const key = `${cx},${cy}`;
  const at = (salt: number) => hash32(seed, cx, cy, salt);
  const plan: ChunkPlan = { ...input.plan, place: { ...input.plan.place }, objects: [...input.plan.objects] };
  const taken: NamedPlace['taken'] = [];
  const land = input.land;
  const named =
    land?.given ??
    (input.complex && !land ? drawName(entries, { kind: 'complex', region: input.region, fits: input.fits }, at(NAME_SALTS.complex)) : undefined) ??
    drawName(entries, { kind: 'place', region: input.region, fits: input.fits }, land ? hash32(seed, land.at[0], land.at[1], NAME_SALTS.place) : at(NAME_SALTS.place));
  if (named) {
    plan.place.name = named.name;
    if (named.description) plan.place.description = named.description;
    delete plan.unnamed;
    if (!land?.given) taken.push({ name: named.name, at: land?.key ?? key });
  } else plan.unnamed = true;
  if (input.shop) {
    const shop = drawName(entries, { kind: 'shop', region: input.region, fits: [input.shop.role] }, at(NAME_SALTS.shop));
    if (shop) {
      plan.objects.push({ module: input.shop.sign, where: 'outside', sign: shop.name } satisfies PlacedObject);
      taken.push({ name: shop.name, at: key });
    }
  }
  if (input.water) {
    if (input.water.given) plan.place.water = input.water.given;
    else {
      const water = drawName(entries, { kind: 'water', region: input.region, fits: input.fits }, at(NAME_SALTS.water));
      if (water) {
        plan.place.water = water.name;
        taken.push({ name: water.name, at: input.water.key });
      }
    }
  }
  return { plan, taken };
}

/** The reserve with the names taken marked where they went: a name already given is never given again, nor moved. */
export function markTaken(entries: readonly NameEntry[], taken: ReadonlyArray<{ name: string; at: string }>): NameEntry[] {
  const out = entries.map((e) => ({ ...e }));
  for (const t of taken) {
    const e = out.find((x) => !x.at && x.name === t.name);
    if (e) e.at = t.at;
  }
  return out;
}

/** The name already given to the land of a great work (T837, `at` its key), if any. */
export function givenLand(entries: readonly NameEntry[], key: string): NameEntry | undefined {
  return entries.find((e) => e.kind === 'place' && e.at === key);
}

/** The name of a water already given (`at` its key), if any. */
export function givenWater(entries: readonly NameEntry[], key: string): string | undefined {
  return entries.find((e) => e.kind === 'water' && e.at === key)?.name;
}

/** The name of a river or lake already given (`at` its key, e.g. `river:0_0_0:3` or `lake:0_0_0:1`), if any (T706). */
export function givenHydro(entries: readonly NameEntry[], key: string): string | undefined {
  return entries.find((e) => (e.kind === 'river' || e.kind === 'lake') && e.at === key)?.name;
}

/**
 * A free river, lake, street or line name of the reserve (T706, T731), drawn with `h`: in `region` first if given, else in the commons, else
 * any free name of that kind (rivers cross regions). Pure: independent of the file's order; skips entries already taken (`at`) or in `skip`.
 */
export function drawHydroName(entries: readonly NameEntry[], kind: 'river' | 'lake' | 'road' | 'line', region: string | undefined, h: number, skip?: ReadonlySet<string>): NameEntry | undefined {
  const free = entries.filter((e) => !e.at && e.kind === kind && !skip?.has(e.name));
  const pick = (pool: NameEntry[]) => {
    if (!pool.length) return undefined;
    const sorted = [...pool].sort((a, b) => (normalName(a.name) < normalName(b.name) ? -1 : normalName(a.name) > normalName(b.name) ? 1 : 0));
    return sorted[(h >>> 0) % sorted.length];
  };
  return (region ? pick(free.filter((e) => e.region === region)) : undefined) ?? pick(free.filter((e) => e.region === undefined)) ?? pick(free);
}

/** The name of a street or a line already given (`at` its key, `road:…` or `line:…`, T731), if any. */
export function givenNet(entries: readonly NameEntry[], key: string): string | undefined {
  return entries.find((e) => (e.kind === 'road' || e.kind === 'line') && e.at === key)?.name;
}

/** The component of a sign that carries a name (T662): what «Leggi» says, without a call. Written only by the kernel. */
export interface SignComp {
  text: string;
}

/** The reasons a file of the reserve is written badly, for the validator (rule 2): JSON, an object with `names`, each a name of a known kind. */
export function namesFileErrors(content: string): string[] {
  let raw: unknown;
  try {
    raw = JSON.parse(content);
  } catch (e) {
    return [`${NAMES_FILE}: JSON non valido (${(e as Error).message})`];
  }
  if (!isObj(raw) || !Array.isArray(raw.names)) return [`${NAMES_FILE}: un oggetto con «names», un elenco di nomi`];
  const out: string[] = [];
  raw.names.forEach((n, i) => {
    if (!readEntry(n)) out.push(`${NAMES_FILE}: names[${i}]: un nome (una riga di al più ${NAME_LIMITS.name} caratteri) di un genere fra ${NAME_KINDS.join(', ')}`);
  });
  if (raw.names.length > NAME_LIMITS.entries) out.push(`${NAMES_FILE}: al più ${NAME_LIMITS.entries} nomi`);
  return out.slice(0, 20);
}
