// The catalogues of the settings as data (T778, ADR-0443): the themes of the Genesis, what the people of each setting ride, the furniture of the
// rooms, the outdoor things a universe's own list starts from (T834, worldprops.ts), the words of the kinds of its land vehicles (T833, landcraft.ts). They are
// the seed's base module `world.settings` (no `origin`), in eight fields of its manifest (the signs of the houses a universe's own list starts from are the eighth: T836, ornaments.ts). Here: why a field does not hold (rule 2:
// closed values, plain words, ceilings on everything), and what a universe's copy says (`ridesOf`, `landcraftIn`, `furnishingOf`), over the seed's. The themes and
// the environments of no age are read from the bundled seed alone (themes.ts): the kernel knows of which seed it is made.

import seedManifest from '../../universe/modules/world.settings/manifest.json';
import { isLandKind, LAND_KINDS } from '../mj/classes';
import { ROOM_USES } from './brickfabric';
import { ZONE_KINDS } from './complexplan';
import { INTERIOR_LIMITS } from './furnish';
import { furnishing, SEED_FURNISHING, SEED_FURNITURE, type Furnishing, type FurnitureSpec, type RoomSpec } from './furniture';
import { hydroPremisesOf } from './hydro';
import { SEED_LANDCRAFT, type LandcraftSaid } from './landcraft';
import { repairNature } from './nature';
import { reservedName } from './paths';
import { OWN_RIDES, SEED_RIDES, type RidesBySetting, type SettingRide } from './rides';
import { SEAT_USES } from './seats';
import { SETTINGS_FILE, themeOfText, WORLD_THEMES } from './themes';
import { propsByThemeErrors } from './worldprops';
import type { FileMap } from './types';
import { VEHICLE_MEDIA } from './vehicle';
import { ornamentsByThemeErrors } from './ornaments';
import { wordsErrors } from './wordlists';

/** The ceilings of the catalogues: whatever a universe writes, reading it costs little and what the Forge is asked stays a sentence. `rooms` are the rules of an interior (`INTERIOR_LIMITS.rules`). */
export const SETTINGS_LIMITS = { themes: 24, name: 40, lines: 60, line: 200, timeless: 64, settings: 32, rides: 8, request: 240, furniture: 48, rooms: 24, things: 8 } as const;

/**
 * The catalogues a universe may have whole (`Manifest.whole`, T823, ADR-0460): its own list and no other. The rest of a copy is read over the seed's, entry by
 * entry, so what its world does not have would come back; of a field named here nothing of the seed's is added, neither where it is read nor when the
 * universe is opened (`mergeKeyed`). The Council says it of the lists it wrote; a master may.
 */
export const WHOLE_FIELDS = ['rides', 'furniture', 'rooms'] as const;
export type WholeField = (typeof WHOLE_FIELDS)[number];

/** The lists a manifest says are whole: those it has. A client reads the same (`src/session/files.ts`). */
export function wholeOf(m: Fields): ReadonlySet<WholeField> {
  const said = Array.isArray(m.whole) ? m.whole : [];
  return new Set(WHOLE_FIELDS.filter((f) => said.includes(f) && isFields(m[f])));
}

const KEY = /^[a-z][a-z0-9-]{1,31}$/;
const CONTROL = /[\u0000-\u001f\u007f<>]/;
const MAX_REASONS = 12;

type Fields = Record<string, unknown>;
const isFields = (v: unknown): v is Fields => !!v && typeof v === 'object' && !Array.isArray(v);
const goodKey = (id: string) => KEY.test(id) && !reservedName(id);
const goodText = (v: unknown, max: number): v is string => typeof v === 'string' && !!v.trim() && v.length <= max && !CONTROL.test(v);

/** The entries of a map by id, within a ceiling: its reasons go to `errs`, the entries only where the map itself holds. */
function entriesOf(raw: unknown, field: string, max: number, errs: string[]): Array<[string, unknown]> {
  if (!isFields(raw)) {
    errs.push(`${field}: deve essere un oggetto (id → voce)`);
    return [];
  }
  const all = Object.entries(raw);
  if (!all.length || all.length > max) {
    errs.push(`${field}: da 1 a ${max} voci (sono ${all.length})`);
    return [];
  }
  return all.filter(([id]) => goodKey(id) || (errs.push(`${field}: id non valido «${id.slice(0, 40)}» (minuscole, cifre e trattini, 2-32)`), false));
}

/** Values of a closed list, each once. */
function closedErrors(v: unknown, at: string, list: readonly string[]): string[] {
  return Array.isArray(v) && v.length <= list.length && new Set(v).size === v.length && v.every((x) => list.includes(x as string)) ? [] : [`${at}: valori tra ${list.join(', ')}, uno per volta`];
}

/** Whether what a theme says of the nature is what the kernel makes of it: a field it would repair is not true (`repairNature`). */
function kept(said: unknown, made: unknown): boolean {
  if (Array.isArray(said)) return Array.isArray(made) && said.length === made.length && said.every((x, i) => kept(x, made[i]));
  if (isFields(said)) return isFields(made) && Object.entries(said).every(([k, v]) => kept(v, made[k]));
  return said === made;
}

/** Why these are no themes of the Genesis (`Manifest.themes`): a name, a text by lines, a nature and waters the kernel can make true. */
export function themesErrors(raw: unknown): string[] {
  const errs: string[] = [];
  for (const [id, t] of entriesOf(raw, 'themes', SETTINGS_LIMITS.themes, errs)) {
    const at = `themes.${id}`;
    if (id === OWN_RIDES) errs.push(`${at}: «${OWN_RIDES}» è il nome dei mezzi di un tema scritto a mano`);
    if (!isFields(t)) {
      errs.push(`${at}: { "name", "text", "nature", "hydro" }`);
      continue;
    }
    if (!goodText(t.name, SETTINGS_LIMITS.name)) errs.push(`${at}.name: da 1 a ${SETTINGS_LIMITS.name} caratteri`);
    if (!Array.isArray(t.text) || !t.text.length || t.text.length > SETTINGS_LIMITS.lines || !t.text.every((l) => l === '' || goodText(l, SETTINGS_LIMITS.line)) || !t.text.some((l) => l !== ''))
      errs.push(`${at}.text: da 1 a ${SETTINGS_LIMITS.lines} righe di al più ${SETTINGS_LIMITS.line} caratteri`);
    if (t.nature !== undefined && (!isFields(t.nature) || !kept(t.nature, repairNature(t.nature)))) errs.push(`${at}.nature: dice qualcosa che il kernel non può rendere vero (repairNature)`);
    if (t.hydro !== undefined && (!isFields(t.hydro) || !kept(t.hydro, hydroPremisesOf(undefined, t.hydro)))) errs.push(`${at}.hydro: dice qualcosa che il kernel non può rendere vero (HYDRO_LIMITS)`);
    if (errs.length >= MAX_REASONS) break;
  }
  return errs.slice(0, MAX_REASONS);
}

/** Why these are no ids of environments of no age (`Manifest.timeless`). */
export function timelessErrors(raw: unknown): string[] {
  return Array.isArray(raw) && raw.length <= SETTINGS_LIMITS.timeless && raw.every((id) => typeof id === 'string' && goodKey(id)) ? [] : [`timeless: al più ${SETTINGS_LIMITS.timeless} id di ambienti`];
}

/** Why these are no vehicles by setting (`Manifest.rides`): the id of a theme, or `own`, → its vehicles, the most common first. */
export function ridesErrors(raw: unknown): string[] {
  const errs: string[] = [];
  for (const [id, list] of entriesOf(raw, 'rides', SETTINGS_LIMITS.settings, errs)) {
    if (!Array.isArray(list) || list.length > SETTINGS_LIMITS.rides) {
      errs.push(`rides.${id}: una lista di al più ${SETTINGS_LIMITS.rides} mezzi`);
      continue;
    }
    const keys = new Set<unknown>();
    list.forEach((r, i) => {
      const at = `rides.${id}[${i}]`;
      if (!isFields(r)) return void errs.push(`${at}: { "key", "medium", "request", "words", "line" }`);
      if (typeof r.key !== 'string' || !goodKey(r.key) || keys.has(r.key)) errs.push(`${at}.key: un nome suo (minuscole, cifre e trattini, 2-32)`);
      keys.add(r.key);
      // Never what runs on rails (ADR-0420): a line of the world asks for its own.
      if (r.medium === 'rail' || !(VEHICLE_MEDIA as readonly unknown[]).includes(r.medium)) errs.push(`${at}.medium: uno tra ${VEHICLE_MEDIA.filter((m) => m !== 'rail').join(', ')}`);
      if (!goodText(r.request, SETTINGS_LIMITS.request)) errs.push(`${at}.request: ciò che si chiede alla Fucina, da 1 a ${SETTINGS_LIMITS.request} caratteri`);
      if (r.words !== undefined) errs.push(...wordsErrors(r.words, `${at}.words`, true));
      // What carries people along the main roads (T839): one, by land, that its words tell from the others.
      if (r.line !== undefined && (r.line !== true || r.medium !== 'land' || !r.words || list.some((o, j) => j < i && isFields(o) && o.line === true))) errs.push(`${at}.line: true, per un mezzo di terra solo, con le sue parole`);
    });
    if (errs.length >= MAX_REASONS) break;
  }
  return errs.slice(0, MAX_REASONS);
}

/** The id of a model of the library, as a file of `models/` is called. */
const MODEL = /^[a-z0-9][a-z0-9-]{0,63}$/;

/** Why these are no words of the kinds of the land vehicles (`Manifest.landcraft`): a kind of the kernel's (`LANDCRAFT`) → its words, the model that stands for it. */
export function landcraftSaidErrors(raw: unknown): string[] {
  if (!isFields(raw)) return ['landcraft: deve essere un oggetto (genere → { "words", "model" })'];
  const errs: string[] = [];
  for (const [kind, k] of Object.entries(raw)) {
    const at = `landcraft.${kind.slice(0, 32)}`;
    if (!isLandKind(kind)) errs.push(`${at}: genere sconosciuto (${LAND_KINDS.join(', ')})`);
    else if (!isFields(k)) errs.push(`${at}: { "words", "model" }`);
    else {
      if (k.words !== undefined) errs.push(...wordsErrors(k.words, `${at}.words`, true));
      if (k.model !== undefined && (typeof k.model !== 'string' || !MODEL.test(k.model) || reservedName(k.model))) errs.push(`${at}.model: l'id di un modello della libreria`);
    }
    if (errs.length >= MAX_REASONS) break;
  }
  return errs.slice(0, MAX_REASONS);
}

/** Why these are no kinds of furniture (`Manifest.furniture`), the most needed first. */
export function furnitureErrors(raw: unknown): string[] {
  const errs: string[] = [];
  for (const [key, k] of entriesOf(raw, 'furniture', SETTINGS_LIMITS.furniture, errs)) {
    const at = `furniture.${key}`;
    if (!isFields(k)) {
      errs.push(`${at}: { "uses", "essential", "home", "used", "once", "request", "seat", "words" }`);
      continue;
    }
    errs.push(...wordsErrors(k.words, `${at}.words`));
    for (const f of ['uses', 'essential'] as const) if (k[f] !== undefined) errs.push(...closedErrors(k[f], `${at}.${f}`, ROOM_USES));
    for (const f of ['home', 'used', 'once'] as const) if (k[f] !== undefined && typeof k[f] !== 'boolean') errs.push(`${at}.${f}: true o false`);
    if (k.request !== undefined && !goodText(k.request, SETTINGS_LIMITS.request)) errs.push(`${at}.request: ciò che si chiede alla Fucina, da 1 a ${SETTINGS_LIMITS.request} caratteri`);
    if (k.seat !== undefined) errs.push(...closedErrors(k.seat, `${at}.seat`, SEAT_USES));
    if (errs.length >= MAX_REASONS) break;
  }
  return errs.slice(0, MAX_REASONS);
}

/** Why these are not what the rooms take (`Manifest.rooms`); a thing is a kind of `furniture` (the module's or the seed's) or words of its own. */
export function roomsErrors(raw: unknown, furniture?: unknown): string[] {
  const errs: string[] = [];
  const known = (key: string) => Object.hasOwn(SEED_FURNITURE.furniture, key) || (isFields(furniture) && Object.hasOwn(furniture, key));
  for (const [id, r] of entriesOf(raw, 'rooms', SETTINGS_LIMITS.rooms, errs)) {
    const at = `rooms.${id}`;
    if (!isFields(r) || (r.use === undefined) === (r.zone === undefined)) {
      errs.push(`${at}: { "use" oppure "zone", "things", "count" }`);
      continue;
    }
    if (r.use !== undefined && !(ROOM_USES as readonly unknown[]).includes(r.use)) errs.push(`${at}.use: una tra ${ROOM_USES.join(', ')}`);
    if (r.zone !== undefined && !(ZONE_KINDS as readonly unknown[]).includes(r.zone)) errs.push(`${at}.zone: una tra ${ZONE_KINDS.join(', ')}`);
    if (!Number.isInteger(r.count) || (r.count as number) < 1 || (r.count as number) > INTERIOR_LIMITS.count) errs.push(`${at}.count: intero da 1 a ${INTERIOR_LIMITS.count}`);
    if (!Array.isArray(r.things) || !r.things.length || r.things.length > SETTINGS_LIMITS.things) errs.push(`${at}.things: da 1 a ${SETTINGS_LIMITS.things} cose`);
    else
      r.things.forEach((t, i) => {
        if (typeof t !== 'string') errs.push(...wordsErrors(t, `${at}.things[${i}]`));
        else if (!known(t)) errs.push(`${at}.things[${i}]: «${t.slice(0, 32)}» non è un genere di furniture`);
      });
    if (errs.length >= MAX_REASONS) break;
  }
  return errs.slice(0, MAX_REASONS);
}

/** Why this does not say which lists are whole (`Manifest.whole`, T823). */
export function wholeErrors(raw: unknown): string[] {
  return closedErrors(raw, 'whole', WHOLE_FIELDS);
}

/** The fields of the module and who checks each (`Validator.parseManifest`): only there, wherever else they would say nothing. */
export const SETTINGS_FIELDS = {
  themes: themesErrors,
  timeless: timelessErrors,
  rides: ridesErrors,
  landcraft: landcraftSaidErrors,
  props: propsByThemeErrors,
  furniture: furnitureErrors,
  rooms: roomsErrors,
  // The signs of the houses (T836).
  ornaments: ornamentsByThemeErrors,
  // Which of its lists are whole (T823).
  whole: wholeErrors,
} as const satisfies Record<string, (raw: unknown, furniture?: unknown) => string[]>;

// --- What a universe's copy says --------------------------------------------------------------------------------------------------------

/** A reading of the module's text, kept for the last texts read: the kernel asks at every load of the files, the text changes almost never. */
function reading<T>(seed: () => T, read: (m: Fields) => T): (files: FileMap) => T {
  const known = new Map<string, T>();
  return (files) => {
    const text = files[SETTINGS_FILE];
    if (text === undefined) return seed();
    const had = known.get(text);
    if (had !== undefined) return had;
    let out = seed();
    try {
      const m = JSON.parse(text);
      if (isFields(m)) out = read(m);
    } catch {
      // Not readable: the seed's; the module that does not load is a fault with its name (`Kernel.seedFaults`).
    }
    if (known.size >= 8) known.clear();
    known.set(text, out);
    return out;
  };
}

/** The vehicles of the settings of a universe: its own of a setting, the seed's of those it does not say; all the seed's if its do not hold. */
export const ridesOf: (files: FileMap) => RidesBySetting = reading<RidesBySetting>(
  () => SEED_RIDES,
  (m) => (m.rides === undefined || ridesErrors(m.rides).length ? SEED_RIDES : { ...SEED_RIDES, ...(m.rides as RidesBySetting) }),
);

/** The words of the kinds of a universe's land vehicles, and what stands for each (T833): its own of a kind, the seed's of those it does not say; all the seed's if its do not hold. */
export const landcraftIn: (files: FileMap) => LandcraftSaid = reading<LandcraftSaid>(
  () => SEED_LANDCRAFT,
  (m) => (m.landcraft === undefined || landcraftSaidErrors(m.landcraft).length ? SEED_LANDCRAFT : { ...SEED_LANDCRAFT, ...(m.landcraft as LandcraftSaid) }),
);

/**
 * What the rooms and the places read of a kind of furniture, and the only fields of it a client gets (`src/session/files.ts`): both weave the same
 * complexes and find the same places on what is in them (T832), so both decide on these alone whether a universe's copy holds. The rest is the
 * director's, on the server.
 */
export const FURNISHING_FIELDS = ['words', 'essential', 'used', 'once', 'seat'] as const satisfies ReadonlyArray<keyof FurnitureSpec>;

/**
 * The furniture of a universe: its own kinds and rooms, the seed's of those it does not say; all the seed's if its do not hold. A kind whose
 * request or functions do not hold is only recognised, never asked for.
 */
export const furnishingOf: (files: FileMap) => Furnishing = reading<Furnishing>(() => SEED_FURNISHING, (m) => {
  // A field that is no map or list at all does not reach a client (`playerFiles`): it says nothing here either.
  const said = (v: unknown) => !!v && typeof v === 'object';
  if (!said(m.furniture) && !said(m.rooms)) return SEED_FURNISHING;
  const own = isFields(m.furniture) ? m.furniture : {};
  const shown = Object.fromEntries(Object.entries(own).map(([k, v]) => [k, isFields(v) ? Object.fromEntries(FURNISHING_FIELDS.filter((f) => v[f] !== undefined).map((f) => [f, v[f]])) : v]));
  if ((said(m.furniture) && (!isFields(m.furniture) || furnitureErrors(shown).length)) || (said(m.rooms) && roomsErrors(m.rooms, own).length)) return SEED_FURNISHING;
  // A copy older than the places (T832) says nothing of them: its kinds have the seed's of the same key.
  const seat = (k: string) => (Object.hasOwn(SEED_FURNITURE.furniture, k) ? SEED_FURNITURE.furniture[k].seat : undefined);
  const whole = wholeOf(m);
  const kinds = Object.fromEntries(Object.entries(own).map(([k, v]) => [k, { ...(seat(k) ? { seat: seat(k) } : {}), ...((furnitureErrors({ [k]: v }).length ? shown[k] : v) as FurnitureSpec) }]));
  return furnishing({ ...(whole.has('furniture') ? {} : SEED_FURNITURE.furniture), ...kinds }, { ...(whole.has('rooms') ? {} : SEED_FURNITURE.rooms), ...(isFields(m.rooms) ? (m.rooms as Record<string, RoomSpec>) : {}) });
});

// --- The lists a universe has of its own (T823, ADR-0460) -------------------------------------------------------------------------------

/** What the Council writes of the catalogues, for one universe: the vehicles of its setting, its furniture, what its rooms take. */
export interface OwnLists {
  rides?: readonly SettingRide[];
  furniture?: Readonly<Record<string, FurnitureSpec>>;
  rooms?: Readonly<Record<string, RoomSpec>>;
}

/** The key of the vehicles of a universe: the id of its theme, or `own` for one written by hand (as `settingRides` reads them). */
export const ridesKey = (theme: string | undefined): string => (theme === undefined ? WORLD_THEMES[0].id : (themeOfText(theme)?.id ?? OWN_RIDES));

/** The module's manifest in these files, or the bundled seed's where it is not there or is not readable. */
function settingsManifest(files: FileMap): Fields {
  try {
    const m = JSON.parse(files[SETTINGS_FILE] ?? '');
    if (isFields(m)) return m;
  } catch {
    // The seed's.
  }
  return structuredClone(seedManifest) as Fields;
}

/** Which of its lists a universe has whole, that hold: what it need not ask for. */
export function ownLists(files: FileMap): ReadonlySet<WholeField> {
  const m = files[SETTINGS_FILE] === undefined ? {} : settingsManifest(files);
  const whole = wholeOf(m);
  return new Set([...whole].filter((f) => !SETTINGS_FIELDS[f](m[f], m.furniture).length));
}

/** The catalogues a universe has, entry by entry, as whoever writes its own list starts from them: the vehicles of its theme, the kinds of furniture, the rooms. */
export function listsOf(files: FileMap, theme: string | undefined): Required<OwnLists> {
  const m = settingsManifest(files);
  const whole = wholeOf(m), id = ridesKey(theme);
  const furniture = m.furniture === undefined || furnitureErrors(m.furniture).length ? {} : (m.furniture as Record<string, FurnitureSpec>);
  const rooms = m.rooms === undefined || roomsErrors(m.rooms, furniture).length ? {} : (m.rooms as Record<string, RoomSpec>);
  const rides = ridesOf(files);
  return {
    rides: Object.hasOwn(rides, id) ? rides[id] : (SEED_RIDES[id] ?? []),
    furniture: { ...(whole.has('furniture') && Object.keys(furniture).length ? {} : SEED_FURNITURE.furniture), ...furniture },
    rooms: { ...(whole.has('rooms') && Object.keys(rooms).length ? {} : SEED_FURNITURE.rooms), ...rooms },
  };
}

/** The module's manifest with these lists as the universe's own, whole; the rest of it as it is. */
export function writeLists(files: FileMap, theme: string | undefined, lists: OwnLists): string {
  const m = settingsManifest(files);
  if (lists.rides) m.rides = { [ridesKey(theme)]: lists.rides };
  if (lists.furniture) m.furniture = lists.furniture;
  if (lists.rooms) m.rooms = lists.rooms;
  const whole = new Set<string>([...wholeOf(m), ...WHOLE_FIELDS.filter((f) => lists[f])]);
  m.whole = WHOLE_FIELDS.filter((f) => whole.has(f));
  return JSON.stringify(m, null, 2) + '\n';
}

/** The files as a world born again finds them (T823): the lists the world of before had whole are its own and go with it, the seed's come back. */
export function withoutOwnLists(files: FileMap): FileMap {
  if (files[SETTINGS_FILE] === undefined) return files;
  const m = settingsManifest(files);
  if (m.whole === undefined) return files;
  const seed = seedManifest as unknown as Fields;
  for (const f of wholeOf(m)) m[f] = seed[f];
  delete m.whole;
  return { ...files, [SETTINGS_FILE]: JSON.stringify(m, null, 2) + '\n' };
}
