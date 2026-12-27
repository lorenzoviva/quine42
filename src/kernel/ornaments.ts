// The ornaments of a universe's houses (T836, ADR-0459; the author's 26/12: «ogni universo deve avere i propri»): the few large signs by which one tells
// at a glance of which world a house is: the stacks and the pipes of a city of steam, the aerials and the awnings of a city of the nineties. The typologies
// of a complex say theirs (`stacks`, `clock`, `gears`, `pipes`); the houses of the small lots and the structures the Sculptor writes had nobody who asked
// for them, so in `orichalcum` they had a chimney and little else.
//
// The list is the universe's, as that of its outdoor things (worldprops.ts): the Council writes it with the style guide at the Genesis (`genesis.style`)
// and keeps it in `world/ornaments.json`; a world born before asks for its own with the list of its things (`library.props`). The seed has one to start
// from for every theme (`Manifest.ornaments` of `world.settings`): the example in the request, and what a world without a list of its own has.
//
// The request of a building one enters names two or three of them (`ornamentsFor`), drawn by who that building is, never one its kind does not bear.
// Pure: the values, the reasons why a list does not hold, the reading, the draw. Only the Sculptor and the Artist read them: no client gets the file.

import seedManifest from '../../universe/modules/world.settings/manifest.json';
import { reservedName } from './paths';
import { hash32, hashStr } from './rng';
import { themeOfText, WORLD_THEMES } from './themes';
import type { FileMap } from './types';

/** Where an ornament stands on a building. */
export const ORNAMENT_PLACES = ['roof', 'front', 'wall', 'corner', 'foot'] as const;
export type OrnamentPlace = (typeof ORNAMENT_PLACES)[number];

/** Which buildings bear it, by what the kernel knows of one: a dwelling (`dwellingOf`), or any other one enters (a workshop, a shop, a station, a chapel). */
export const ORNAMENT_BEARERS = ['dwelling', 'public'] as const;
export type OrnamentBearer = (typeof ORNAMENT_BEARERS)[number];

/** An ornament of the houses of a universe. */
export interface WorldOrnament {
  /** Its own name, in English. */
  key: string;
  /** What it is called, in the language of the world: the Council reads it, nobody else. */
  name: string;
  /** What it looks like and how large it is, for the Sculptor (English). */
  look: string;
  places: OrnamentPlace[];
  /** The buildings that bear it. */
  on: OrnamentBearer[];
  /** How often it is drawn, 1 to 5 (1 where it says none). */
  weight?: number;
  /** Only on a building of the Large size or more: a factory stack stands on no cottage. */
  large?: true;
  /** The part of the library that makes it (`part-chimney`): the request offers it with its contract (`partResources`). */
  part?: string;
}

/** The list of a universe, in its library. */
export const ORNAMENTS_FILE = 'world/ornaments.json';

/** The ceilings of a list: from four to eight signs, and for every kind of bearer enough of them that a small building has two to wear. */
export const ORNAMENT_LIMITS = { most: 8, least: 4, eachBearer: 2, name: 40, look: 300, weight: 5 } as const;

/** How many the request of a building names: two for the small ones, three from the Large up. */
export const ORNAMENTS_WORN = { small: 2, large: 3 } as const;

/** The key of the list of a theme written by hand (as `OWN_PROPS`). */
export const OWN_ORNAMENTS = 'own';

const KEY = /^[a-z][a-z0-9-]{1,23}$/;
const PART = /^part-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CONTROL = /[\u0000-\u001f\u007f<>]/;
const MAX_REASONS = 12;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const goodText = (v: unknown, max: number): v is string => typeof v === 'string' && !!v.trim() && v.length <= max && !CONTROL.test(v);
const someOf = (v: unknown, list: readonly string[]): boolean => Array.isArray(v) && v.length > 0 && new Set(v).size === v.length && v.every((x) => list.includes(x as string));

/** Why an ornament of a list does not hold (`at`, how the reason names it). */
function ornamentErrors(o: unknown, at: string): string[] {
  if (!isObj(o)) return [`${at}: { "key", "name", "look", "places", "on" }`];
  const L = ORNAMENT_LIMITS;
  const out: string[] = [];
  // A name in a list, never a file nor a field: «clock» is one, whatever Windows makes of it (`reservedName`).
  if (typeof o.key !== 'string' || !KEY.test(o.key)) out.push(`${at}.key: un nome semplice in inglese (minuscole, cifre e trattini, 2-24)`);
  if (!goodText(o.name, L.name)) out.push(`${at}.name: da 1 a ${L.name} caratteri`);
  if (!goodText(o.look, L.look)) out.push(`${at}.look: da 1 a ${L.look} caratteri`);
  if (!someOf(o.places, ORNAMENT_PLACES)) out.push(`${at}.places: uno o più tra ${ORNAMENT_PLACES.join(', ')}, uno per volta`);
  if (!someOf(o.on, ORNAMENT_BEARERS)) out.push(`${at}.on: uno o più tra ${ORNAMENT_BEARERS.join(', ')}, uno per volta`);
  if (o.weight !== undefined && (!Number.isInteger(o.weight) || (o.weight as number) < 1 || (o.weight as number) > L.weight)) out.push(`${at}.weight: intero da 1 a ${L.weight}`);
  if (o.large !== undefined && o.large !== true) out.push(`${at}.large: true, o niente`);
  if (o.part !== undefined && (typeof o.part !== 'string' || o.part.length > 41 || !PART.test(o.part))) out.push(`${at}.part: il nome di una parte della libreria (part-…), o niente`);
  return out;
}

/** Why a list does not hold (rule 2): every ornament well said, each once, from four to eight, and enough of them for a small building of either kind. */
export function worldOrnamentsErrors(raw: unknown): string[] {
  const L = ORNAMENT_LIMITS;
  const list = isObj(raw) ? raw.ornaments : raw;
  if (!Array.isArray(list)) return ['ornaments: una lista di ornamenti'];
  const out: string[] = [];
  if (list.length < L.least || list.length > L.most) out.push(`ornaments: da ${L.least} a ${L.most} ornamenti (sono ${list.length})`);
  const seen = new Set<string>();
  list.slice(0, L.most * 2).forEach((o, i) => {
    const key = isObj(o) && typeof o.key === 'string' ? o.key : '';
    out.push(...ornamentErrors(o, key ? `ornaments.${key.slice(0, 40)}` : `ornaments[${i}]`));
    if (key && seen.has(key)) out.push(`ornaments.${key.slice(0, 40)}: due volte`);
    seen.add(key);
  });
  if (!out.length)
    for (const on of ORNAMENT_BEARERS) {
      const n = (list as WorldOrnament[]).filter((o) => o.on.includes(on) && !o.large).length;
      if (n < L.eachBearer) out.push(`ornaments: per gli edifici "${on}" almeno ${L.eachBearer} ornamenti senza "large" (sono ${n})`);
    }
  return out.slice(0, MAX_REASONS);
}

/** Why these are no lists by theme (`Manifest.ornaments` of `world.settings`): the id of a theme, or `own`, → its ornaments. */
export function ornamentsByThemeErrors(raw: unknown): string[] {
  if (!isObj(raw)) return ['ornaments: deve essere un oggetto (tema → lista)'];
  const out: string[] = [];
  const themes = Object.keys(raw);
  if (!themes.length || themes.length > 32) out.push(`ornaments: da 1 a 32 temi (sono ${themes.length})`);
  for (const id of themes.slice(0, 32)) {
    if (!/^[a-z][a-z0-9-]{1,31}$/.test(id) || reservedName(id)) out.push(`ornaments: id non valido «${id.slice(0, 40)}»`);
    else out.push(...worldOrnamentsErrors(raw[id]).map((e) => e.replace(/^ornaments/, `ornaments.${id}`)));
    if (out.length >= MAX_REASONS) break;
  }
  return out.slice(0, MAX_REASONS);
}

/** An ornament as the library keeps it: its fields and nothing else, in one order. */
export function plainOrnament(o: WorldOrnament): WorldOrnament {
  return {
    key: o.key,
    name: o.name.trim(),
    look: o.look.trim(),
    places: ORNAMENT_PLACES.filter((x) => o.places.includes(x)),
    on: ORNAMENT_BEARERS.filter((x) => o.on.includes(x)),
    ...(o.weight !== undefined && o.weight !== 1 ? { weight: o.weight } : {}),
    ...(o.large ? { large: true as const } : {}),
    ...(o.part ? { part: o.part } : {}),
  };
}

/** The file of a universe's list: the same text on every machine. */
export const writeWorldOrnaments = (list: readonly WorldOrnament[]): string => JSON.stringify({ ornaments: list.map(plainOrnament) }, null, 1) + '\n';

/** Why the file of the list is written badly (the validator's). */
export function worldOrnamentsFileErrors(text: string): string[] {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    return [`${ORNAMENTS_FILE}: JSON non valido (${(e as Error).message})`];
  }
  if (!isObj(raw)) return [`${ORNAMENTS_FILE}: { "ornaments": [ … ] }`];
  return worldOrnamentsErrors(raw).map((e) => `${ORNAMENTS_FILE}: ${e}`);
}

// ---------------------------------------------------------------- the seed's lists, and what a universe has

/** What the bundled seed starts from, by the id of the theme: whatever universe is there (a list of its own is its file's). */
export const SEED_ORNAMENTS: Readonly<Record<string, readonly WorldOrnament[]>> = (seedManifest as unknown as { ornaments: Record<string, WorldOrnament[]> }).ornaments;

/** The seed's list for a theme by its id; a theme it does not have (one written by hand) takes the one of no age. */
export const startingOrnaments = (theme: string | undefined): readonly WorldOrnament[] => (theme !== undefined && Object.hasOwn(SEED_ORNAMENTS, theme) ? SEED_ORNAMENTS[theme] : SEED_ORNAMENTS[OWN_ORNAMENTS]);

const known = new Map<string, readonly WorldOrnament[] | null>();

/** The list a universe has of its own (`world/ornaments.json`), or undefined: none written, or one that does not hold. Read once for every text. */
export function ownOrnaments(files: FileMap): readonly WorldOrnament[] | undefined {
  const text = files[ORNAMENTS_FILE];
  if (text === undefined) return undefined;
  let got = known.get(text);
  if (got === undefined) {
    got = worldOrnamentsFileErrors(text).length ? null : Object.freeze((JSON.parse(text) as { ornaments: WorldOrnament[] }).ornaments.map(plainOrnament));
    if (known.size >= 8) known.clear();
    known.set(text, got);
  }
  return got ?? undefined;
}

/** The ornaments of the houses of a universe: its own list, else the seed's to start from for its theme (`prompts/theme.md`). */
export function ornamentsOf(files: FileMap): readonly WorldOrnament[] {
  const own = ownOrnaments(files);
  if (own) return own;
  const text = files['prompts/theme.md'];
  return startingOrnaments(text === undefined ? WORLD_THEMES[0].id : themeOfText(text)?.id);
}

/** What the draw knows of a building: who it is (the id of its model), whether one lives in it, whether it is of the Large size or more. */
export interface OrnamentBearing {
  id: string;
  dwelling: boolean;
  large: boolean;
}

/** The salt of the draw. */
const ORNAMENT_SALT = 836;

/**
 * The ornaments the request of a building names: among those its kind bears, by weight, drawn by who it is (the id of its model says its concept and its
 * size), so that two buildings of one concept do not wear the same because their words are the same. A place of the building already taken is drawn again
 * only when nothing stands elsewhere: two signs on one roof hide each other. The same building, the same list: the same ornaments, on every machine.
 */
export function ornamentsFor(list: readonly WorldOrnament[], b: OrnamentBearing): WorldOrnament[] {
  const n = b.large ? ORNAMENTS_WORN.large : ORNAMENTS_WORN.small;
  const who = hashStr(b.id);
  // The order of a draw by weight without putting back: the least of -ln(u)/weight first.
  const drawn = list
    .filter((o) => o.on.includes(b.dwelling ? 'dwelling' : 'public') && (b.large || !o.large))
    .map((o) => ({ o, at: -Math.log((hash32(who, hashStr(o.key), ORNAMENT_SALT) + 1) / 4294967297) / (o.weight ?? 1) }))
    .sort((x, y) => x.at - y.at || (x.o.key < y.o.key ? -1 : 1))
    .map((x) => x.o);
  const out: WorldOrnament[] = [];
  const taken = new Set<OrnamentPlace>();
  for (const apart of [true, false])
    for (const o of drawn) {
      if (out.length >= n || out.includes(o)) continue;
      const free = o.places.find((p) => !taken.has(p));
      if (apart && !free) continue;
      out.push(o);
      if (free) taken.add(free);
    }
  return out;
}
