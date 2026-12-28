// The Artist writes what the people of its universe ride, their furniture and what every room takes (T823, ADR-0460; the author's 26/12: «ogni universo
// deve avere i propri»), in the same answers as its outdoor things and the signs of its houses (agents/props.ts, agents/ornaments.ts): with the style
// guide at the Genesis (`genesis.style`), with the lists of a world born before (`library.props`). The lists of its theme (`world.settings`) are where it
// starts from: an entry that stays is said by its key alone, one left out goes, what the world has of its own is added; so an answer is short, and the
// words, the functions and the places of what stays are the seed's. Here: what is asked, the lists an answer makes of the start's, why they do not hold.
//
// What the kernel holds whatever the answer says: a function of the rooms its buildings have is never left without what it must have (`essential`); what a
// world born before already made stays, and its rooms keep what they take; where the main roads are, what carries people along them (T839) stays.

import type { Schema } from '../ai/models';
import { ROOM_USES, type RoomUse } from '../brickfabric';
import { ZONE_KINDS } from '../complexplan';
import { INTERIOR_LIMITS } from '../furnish';
import { metaBreak } from '../fourthwall';
import { isKind, usedFunctions, type FurniturePiece, type FurnitureSpec, type RoomSpec } from '../furniture';
import { DEFAULT_LANGUAGE, WORLD_LANGUAGES, type WorldLanguage } from '../language';
import { isRide, rideHead, RIDES_FLOOR, type SettingRide } from '../rides';
import { SEAT_USES } from '../seats';
import { furnitureErrors, ridesErrors, roomsErrors, SETTINGS_LIMITS, type OwnLists } from '../settingsdata';
import type { VehicleMedium } from '../vehicle';
import { headOfName, namesOne, tokensOf, unaccented, type WordList, type WordsByLanguage } from '../wordlists';

/** The ceilings of what one answer may ask for: every vehicle and every piece of furniture is a thing the Forge and the Sculptor make. */
export const OWN_LISTS = { rides: RIDES_FLOOR, land: 2, furniture: 20, rooms: SETTINGS_LIMITS.rooms } as const;

/** The functions of the rooms of a home: those a world without complexes has furniture for. */
const HOME: readonly RoomUse[] = ['kitchen', 'living', 'bedroom'];

/** The functions of the rooms its buildings have: those of the kinds of unit of its complexes, or a home's. */
export const roomNeeds = (units: Parameters<typeof usedFunctions>[0] | undefined): RoomUse[] => (units?.length ? [...usedFunctions(units, ROOM_USES)] : [...HOME]);

/** What the writer of the lists starts from and is held to. */
export interface ListsStart extends Required<OwnLists> {
  /** Which are asked. */
  asked: { rides: boolean; furniture: boolean };
  /** What its vehicles may move on (`worldMedia`; never rails: a line asks for its own). */
  media: readonly VehicleMedium[];
  /** Whether it has main roads one drives along. */
  roads: boolean;
  /** The functions of the rooms its buildings have (`roomNeeds`). */
  needs: readonly RoomUse[];
  /** What a world born before has made already: its vehicles, its pieces of furniture. Absent at a Genesis. */
  made?: { rides: ReadonlyArray<{ name: string; medium: VehicleMedium }>; furniture: readonly FurniturePiece[] };
}

const STRINGS = (description: string): Schema => ({ type: 'ARRAY', items: { type: 'STRING' }, description });
const WORDS = STRINGS('the nouns, singular and plural, its name begins with, in the language of the world');
const WORDS_EN = STRINGS('the same in English');

/** The three lists in an answer: in the style guide's (`genesis.style`) and in `library.props`; only what an entry changes is said. */
export const RIDES_FIELD_SCHEMA: Schema = {
  type: 'ARRAY',
  description: `what the people of this world ride, the most common first, at most ${OWN_LISTS.rides}`,
  items: {
    type: 'OBJECT',
    properties: {
      key: { type: 'STRING', description: 'its short name in English: lowercase letters and dashes; of one of the start, its key' },
      medium: { type: 'STRING', enum: ['land', 'water', 'void'] },
      request: { type: 'STRING', description: 'what the Forge is asked, one sentence in the language of the world that begins with its noun' },
      words: WORDS,
      words_en: WORDS_EN,
      line: { type: 'BOOLEAN', description: 'true for the one that carries people along the main roads by the hour' },
    },
    required: ['key'],
  },
};
export const FURNITURE_FIELD_SCHEMA: Schema = {
  type: 'ARRAY',
  description: `the furniture of the rooms of this world, the most needed first, at most ${OWN_LISTS.furniture}`,
  items: {
    type: 'OBJECT',
    properties: {
      key: { type: 'STRING', description: 'its short name in English: lowercase letters and dashes; of one of the start, its key' },
      uses: { type: 'ARRAY', items: { type: 'STRING', enum: [...ROOM_USES] } },
      essential: { type: 'ARRAY', items: { type: 'STRING', enum: [...ROOM_USES] }, description: 'the rooms that must have one' },
      once: { type: 'BOOLEAN', description: 'true if a room has only one' },
      request: { type: 'STRING', description: 'what the Forge is asked, one sentence in the language of the world that begins with its noun' },
      seat: { type: 'ARRAY', items: { type: 'STRING', enum: [...SEAT_USES] }, description: 'what a body does on it, if anything' },
      words: WORDS,
      words_en: WORDS_EN,
    },
    required: ['key'],
  },
};
export const ROOMS_FIELD_SCHEMA: Schema = {
  type: 'ARRAY',
  description: 'only the rooms that change',
  items: {
    type: 'OBJECT',
    properties: {
      id: { type: 'STRING', description: 'of one of the start, its id' },
      use: { type: 'STRING', enum: [...ROOM_USES] },
      zone: { type: 'STRING', enum: [...ZONE_KINDS] },
      things: STRINGS('keys of the furniture, in the order they are put'),
      count: { type: 'INTEGER', description: `how many pieces, 1 to ${INTERIOR_LIMITS.count}` },
    },
    required: ['id'],
  },
};

/** The fields of the lists that are asked, for the schema of an answer. */
export const listsFields = (asked: ListsStart['asked']): Record<string, Schema> => ({ ...(asked.rides ? { rides: RIDES_FIELD_SCHEMA } : {}), ...(asked.furniture ? { furniture: FURNITURE_FIELD_SCHEMA, rooms: ROOMS_FIELD_SCHEMA } : {}) });

/** The noun a request begins with, and what goes with it: how the list of the start shows an entry. */
const noun = (request: string): string => headOfName(request).split(' ').slice(0, 3).join(' ');
const firstWord = (by: WordsByLanguage, lang: WorldLanguage): string => {
  const list = by[lang] ?? by.en ?? Object.values(by)[0];
  return (list?.words ?? list?.stems ?? [''])[0];
};
/** A thing of a room as the start shows it: the kind it is, by its key, where one is; else a word of it. */
function thingShown(t: string | WordsByLanguage, kinds: Readonly<Record<string, FurnitureSpec>>, lang: WorldLanguage): string {
  if (typeof t === 'string') return t;
  const word = firstWord(t, lang);
  return Object.keys(kinds).find((k) => namesOne(tokensOf(word), kinds[k].words)) ?? word;
}

/** What the Artist is asked of the lists: whose they are, how an entry is said, the lists its age starts from, what the kernel holds them to. */
export function listsAsk(s: ListsStart, lang: WorldLanguage = DEFAULT_LANGUAGE): string {
  const L = OWN_LISTS;
  const made = (is: boolean) => (is ? ', made already: it stays' : '');
  const out = [
    'The lists below are what an age like this starts from. Write this world\'s own, as this bible tells it, never a general one: keep what its people have, leave out what they would not, add what is theirs and of no other world. Of an entry that stays as it is say only its "key"; of one that is otherwise here say the key and what changes; an entry you do not write is not of this world. Each new one says everything: "request" is what a maker is told, one sentence that begins with its noun; "words" the nouns its name begins with, singular and plural.',
  ];
  if (lang !== DEFAULT_LANGUAGE) out.push(`A request below that is not in ${WORLD_LANGUAGES[lang]} is said again in it, with its words.`);
  if (s.asked.rides)
    out.push(
      `Write in "rides" what its people ride and steer, the most common first, at most ${L.rides}, moving on ${s.media.join(' or ')}: nothing that runs on rails, nothing that flies. The start: ${s.rides.map((r) => `${r.key} («${noun(r.request)}», ${r.medium}${r.line ? ', line' : ''}${made(!!s.made?.rides.some((v) => isRide(r, v)))})`).join(', ')}.${s.roads ? ` This world has main roads: at least ${L.land} go by land with somebody at the helm, and exactly one of them, with "line": true, is what carries people along those roads by the hour (a bus, an omnibus, a stagecoach, whatever it is here).` : ''}`,
    );
  if (s.asked.furniture) {
    const asked = Object.entries(s.furniture).filter(([, k]) => k.request !== undefined);
    const must = s.needs.filter((u) => asked.some(([, k]) => k.essential?.includes(u)));
    out.push(
      `Write in "furniture" the pieces its rooms have, the most needed first, at most ${L.furniture}, each one thing that stands on the floor (no lamps on a wall, no carpets, no small things on a table). The start: ${asked.map(([key, k]) => `${key} («${noun(k.request!)}»; ${(k.uses ?? []).join(', ')}${k.essential?.length ? `; essential ${k.essential.join(', ')}` : ''}${made(!!s.made?.furniture.some((p) => isKind(k, p)))})`).join(', ')}.${must.length ? ` Each of these rooms must have at least one piece that says it in "essential": ${must.join(', ')}.` : ''}`,
      `What each room takes is, in the start: ${Object.entries(s.rooms).map(([id, r]) => `${id}: ${r.things.map((t) => thingShown(t, s.furniture, lang)).join(', ')} (${r.count})`).join('; ')}. A new piece goes by itself into the rooms of its "uses", one left out leaves them: write in "rooms" only those that take other things, or another number of them, in this world.`,
    );
  }
  return out.join('\n');
}

type Raw = Record<string, unknown>;
const isRaw = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
const keyOf = (v: unknown): string => (typeof v === 'string' ? v.trim().toLowerCase().replace(/[\s_]+/g, '-') : '');
const textOf = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

/** The words an answer says, plain: lower case, no signs around them; a ride's without accents, as its name is read. */
function plainWords(v: unknown, plain: boolean): string[] {
  if (!Array.isArray(v)) return [];
  const said = v.flatMap((w) => (typeof w === 'string' ? [tokensOf(plain ? unaccented(w) : w.toLowerCase()).join(' ')] : []));
  return [...new Set(said.filter(Boolean))];
}

/**
 * The words that recognise an entry: those it started with, so that what a library has of it is still it, and those the answer adds. A new entry that says
 * none takes its noun (the first word of its request); in English, its key.
 */
function wordsOfEntry(raw: Raw, start: WordsByLanguage | undefined, request: string | undefined, key: string, lang: WorldLanguage, plain: boolean): WordsByLanguage | undefined {
  const own = plainWords(raw.words, plain), english = plainWords(raw.words_en, plain);
  const first = request === undefined ? undefined : tokensOf(plain ? unaccented(request) : request.toLowerCase())[0];
  if (!start && !own.length && first) own.push(first);
  if (!start && !english.length && lang !== 'en') english.push(key.replace(/-/g, ' '));
  const out: WordsByLanguage = { ...start };
  for (const [l, more] of [[lang, own], ['en', english]] as const) {
    if (!more.length) continue;
    const had: WordList = out[l] ?? {};
    const words = [...new Set([...(had.words ?? []), ...more])].slice(0, 48);
    out[l] = { words, ...(had.stems ? { stems: had.stems } : {}) };
  }
  return Object.keys(out).length ? out : undefined;
}

/** What an answer makes of the start's lists: each that holds, and why one that was asked does not (the ids of the module's fields). */
export interface TakenLists {
  rides?: SettingRide[];
  furniture?: Record<string, FurnitureSpec>;
  rooms?: Record<string, RoomSpec>;
  why: { rides?: string[]; furniture?: string[]; rooms?: string[] };
}

/** The entries of a list of an answer by their keys; twice the same, or no list at all, is a reason. */
function saidBy(raw: unknown, field: string, key: 'key' | 'id', errs: string[]): Array<[string, Raw]> {
  if (!Array.isArray(raw)) {
    errs.push(`${field}: una lista di voci`);
    return [];
  }
  const out = new Map<string, Raw>();
  for (const e of raw.slice(0, 64)) {
    const id = isRaw(e) ? keyOf(e[key]) : '';
    if (!id) errs.push(`${field}: ogni voce ha "${key}"`);
    else if (out.has(id)) errs.push(`${field}.${id.slice(0, 32)}: due volte`);
    else out.set(id, e as Raw);
  }
  return [...out];
}

const MAX_REASONS = 12;

/** What of a request does not hold beside its length: the fourth wall, a noun its words do not say. */
function requestErrors(at: string, request: string, by: WordsByLanguage | undefined, head: readonly string[], words: readonly string[], lang: WorldLanguage): string[] {
  const m = metaBreak(request, [...words], lang);
  if (m) return [`${at}.request: «${m}» rompe la quarta parete`];
  return by && !namesOne(head, by) ? [`${at}: "request" comincia col nome della cosa, e "words" lo dice (ora «${head.slice(0, 3).join(' ')}» non è fra le sue parole)`] : [];
}

/** The vehicles of an answer, over the start's. `last`, the second asking: what is only missing is then done without. */
function takeRides(raw: unknown, s: ListsStart, words: readonly string[], lang: WorldLanguage, last: boolean): { list?: SettingRide[]; why: string[] } {
  const why: string[] = [];
  const start = new Map(s.rides.map((r) => [r.key, r]));
  let list = saidBy(raw, 'rides', 'key', why).map(([key, e]): SettingRide => {
    const had = start.get(key);
    const request = textOf(e.request) ?? had?.request;
    const medium = (e.medium ?? had?.medium) as VehicleMedium;
    // One of the start with no words of its own (a theme written by hand) that stays as it is: any of its medium is it.
    const by = had && !had.words && (e.request === undefined || request === had.request) ? undefined : wordsOfEntry(e, had?.words, request, key, lang, true);
    const line = medium === 'land' && (typeof e.line === 'boolean' ? e.line : had?.line === true);
    return { key, medium, request: request as string, ...(by ? { words: by } : {}), ...(line ? { line: true as const } : {}) };
  });
  if (!why.length && !list.length) why.push('rides: almeno un mezzo');
  if (list.length > OWN_LISTS.rides) why.push(`rides: al più ${OWN_LISTS.rides} mezzi (sono ${list.length})`);
  for (const r of list) {
    if (typeof r.request !== 'string') why.push(`rides.${r.key}: è nuovo, servono "medium", "request" e "words"`);
    else {
      if (r.medium !== undefined && !s.media.includes(r.medium)) why.push(`rides.${r.key}.medium: in questo mondo ci si muove su ${s.media.join(', ')}`);
      why.push(...requestErrors(`rides.${r.key}`, r.request, r.words, tokensOf(rideHead(r.request)), words, lang));
    }
  }
  if (why.length) return { why: why.slice(0, MAX_REASONS) };
  // What carries people along the main roads: the start's, where the answer has none.
  if (s.roads && !list.some((r) => r.line)) {
    const line = s.rides.find((r) => r.line);
    if (line && !list.some((r) => r.key === line.key)) list = [...list.slice(0, OWN_LISTS.rides - 1), line];
    else if (line) list = list.map((r) => (r.key === line.key ? { ...r, medium: 'land', line: true } : r));
    else if (!last) why.push('rides: questo mondo ha strade maestre, e un mezzo di terra con "line": true porta la gente lungo quelle');
  }
  if (s.roads && list.filter((r) => r.medium === 'land').length < OWN_LISTS.land && !last) why.push(`rides: in un mondo con le strade almeno ${OWN_LISTS.land} mezzi di terra`);
  // What a world born before already has stays the vehicle it is; past the ceiling of the asked it is there, and never asked for.
  const kept = s.rides.filter((r) => !list.some((x) => x.key === r.key) && s.made?.rides.some((v) => isRide(r, v) && !list.some((x) => isRide(x, v))));
  list = [...list, ...kept.map(({ line, ...r }) => (line && list.some((x) => x.line) ? r : { ...r, ...(line ? { line } : {}) }))].slice(0, SETTINGS_LIMITS.rides);
  why.push(...ridesErrors({ own: list }).map((e) => e.replace(/^rides\.own/, 'rides')));
  return why.length ? { why: why.slice(0, MAX_REASONS) } : { list, why: [] };
}

/** The furniture of an answer, over the start's. */
function takeFurniture(raw: unknown, s: ListsStart, words: readonly string[], lang: WorldLanguage): { kinds?: Record<string, FurnitureSpec>; why: string[] } {
  const why: string[] = [];
  const start = s.furniture;
  const said = saidBy(raw, 'furniture', 'key', why);
  // The functions a world asks furniture for only where it uses them (`FurnitureSpec.used`): those no other kind of the start is for.
  const always = new Set(Object.values(start).flatMap((k) => (k.used ? [] : (k.uses ?? []))));
  const kinds: Record<string, FurnitureSpec> = {};
  for (const [key, e] of said) {
    const had = Object.hasOwn(start, key) ? start[key] : undefined;
    const request = textOf(e.request) ?? had?.request;
    if (!had && request === undefined) {
      why.push(`furniture.${key.slice(0, 32)}: è nuovo, servono "uses", "request" e "words"`);
      continue;
    }
    const uses = Array.isArray(e.uses) && e.uses.length ? ([...new Set(e.uses)] as RoomUse[]) : had?.uses;
    // One must have it only where it goes.
    const essential = Array.isArray(e.essential) ? ([...new Set(e.essential)] as RoomUse[]).filter((u) => uses?.includes(u)) : had?.essential?.filter((u) => uses?.includes(u));
    const by = wordsOfEntry(e, had?.words, request, key, lang, false) ?? {};
    const seat = Array.isArray(e.seat) ? ([...new Set(e.seat)] as NonNullable<FurnitureSpec['seat']>) : had?.seat;
    const home = had ? had.home : uses?.some((u) => HOME.includes(u)) && uses.some((u) => always.has(u));
    const used = had ? had.used : !!uses?.length && !uses.some((u) => always.has(u));
    const once = typeof e.once === 'boolean' ? e.once : had?.once;
    if (!uses?.length && request !== undefined) why.push(`furniture.${key}: "uses", le stanze in cui sta`);
    if (e.request !== undefined || !had) why.push(...requestErrors(`furniture.${key}`, request!, by, tokensOf(request!.toLowerCase()).slice(0, 4), words, lang));
    kinds[key] = { ...(uses ? { uses } : {}), ...(essential?.length ? { essential } : {}), ...(home ? { home } : {}), ...(used ? { used } : {}), ...(once ? { once } : {}), ...(request !== undefined ? { request } : {}), ...(seat?.length ? { seat } : {}), words: by };
  }
  const asked = Object.values(kinds).filter((k) => k.request !== undefined);
  if (asked.length > OWN_LISTS.furniture) why.push(`furniture: al più ${OWN_LISTS.furniture} mobili (sono ${asked.length}): ognuno è una cosa da fare`);
  // What a function of its rooms must have: a piece of the answer, never the one the world just left out.
  const must = (list: Record<string, FurnitureSpec>) => new Set(Object.values(list).flatMap((k) => (k.request !== undefined ? (k.essential ?? []) : [])));
  const have = must(kinds);
  if (!why.length) for (const u of s.needs) if (!have.has(u) && must(start).has(u)) why.push(`furniture: la stanza «${u}» deve avere qualcosa: nessun mobile la dice in "essential"`);
  if (why.length) return { why: why.slice(0, MAX_REASONS) };
  for (const [key, k] of Object.entries(start)) {
    if (Object.hasOwn(kinds, key)) continue;
    const kept =
      // Only recognised, never asked for: it names what a room or a body finds there.
      k.request === undefined ||
      // Of a function its buildings do not have now, nobody asks for it; a storey written later that has it is not bare.
      k.essential?.some((u) => !s.needs.includes(u) && !have.has(u)) ||
      // Made already.
      s.made?.furniture.some((p) => isKind(k, p) && !Object.values(kinds).some((x) => isKind(x, p)));
    if (kept) kinds[key] = k;
  }
  why.push(...furnitureErrors(kinds));
  return why.length ? { why: why.slice(0, MAX_REASONS) } : { kinds, why: [] };
}

/**
 * What the rooms take in a world with this furniture: the start's rooms with what the answer says of them, without what the world does not have, and its new
 * pieces in the rooms of their uses, what a room must have first. Where rooms are there already (`made`) each keeps its things, their order and its number,
 * and only gains.
 */
function takeRooms(raw: unknown, s: ListsStart, kinds: Readonly<Record<string, FurnitureSpec>>, lang: WorldLanguage): { rooms: Record<string, RoomSpec>; why: string[] } {
  const why: string[] = [];
  const has = (key: string) => Object.hasOwn(kinds, key);
  /** A thing as an answer says it: a kind by its key, a thing the start's room had, a kind by one of its words, a plain word. */
  const thingOf = (t: unknown, had: RoomSpec | undefined): string | WordsByLanguage | undefined => {
    if (typeof t !== 'string' || !t.trim()) return undefined;
    if (has(keyOf(t))) return keyOf(t);
    if (Object.hasOwn(s.furniture, keyOf(t))) return undefined;
    const tokens = tokensOf(t.toLowerCase());
    const known = had?.things.find((x) => typeof x !== 'string' && namesOne(tokens, x)) ?? Object.keys(kinds).find((k) => namesOne(tokens, kinds[k].words));
    return known ?? (tokens.length ? { [lang]: { words: [tokens.join(' ')] } } : undefined);
  };
  const rooms: Record<string, RoomSpec> = {};
  for (const [id, r] of Object.entries(s.rooms)) rooms[id] = { ...r };
  for (const [id, e] of raw === undefined ? [] : saidBy(raw, 'rooms', 'id', why)) {
    const had = Object.hasOwn(rooms, id) ? rooms[id] : undefined;
    const things = Array.isArray(e.things) ? e.things.flatMap((t) => thingOf(t, had) ?? []) : undefined;
    if (had) rooms[id] = s.made ? { ...had, things: [...had.things, ...(things ?? []).filter((t) => !had.things.includes(t))] } : { ...had, ...(things ? { things } : {}), ...(e.count !== undefined ? { count: e.count as number } : {}) };
    else rooms[id] = { ...(e.use !== undefined ? { use: e.use as RoomUse } : {}), ...(e.zone !== undefined && e.use === undefined ? { zone: e.zone as RoomSpec['zone'] } : {}), things: things ?? [], count: (e.count as number) ?? Math.max(1, things?.length ?? 1) };
  }
  for (const [id, r] of Object.entries(rooms)) {
    let things = r.things.filter((t) => typeof t !== 'string' || has(t));
    if (r.use) {
      const own = Object.entries(kinds).filter(([key, k]) => !Object.hasOwn(s.furniture, key) && k.uses?.includes(r.use!) && !things.includes(key));
      // Said already by words of the room's own.
      const more = own.filter(([, k]) => !things.some((t) => typeof t !== 'string' && k.request !== undefined && namesOne(tokensOf(k.request.toLowerCase()).slice(0, 4), t)));
      more.sort(([, a], [, b]) => Number(!!b.essential?.includes(r.use!)) - Number(!!a.essential?.includes(r.use!)));
      things = [...things, ...more.map(([key]) => key)];
      // What a room must have is there whatever the ceiling cuts.
      const must = (t: string | WordsByLanguage) => typeof t === 'string' && !!kinds[t].essential?.includes(r.use!);
      for (let i = things.length - 1; i >= 0 && things.length > SETTINGS_LIMITS.things; i--) if (!must(things[i])) things.splice(i, 1);
    }
    if (things.length) rooms[id] = { ...r, things: things.slice(0, SETTINGS_LIMITS.things) };
    else delete rooms[id];
  }
  for (const u of s.needs) if (Object.values(s.rooms).some((r) => r.use === u) && !Object.values(rooms).some((r) => r.use === u)) why.push(`rooms: la stanza «${u}» non prende niente`);
  why.push(...roomsErrors(rooms, kinds));
  return { rooms, why: why.slice(0, MAX_REASONS) };
}

/**
 * The lists of an answer, over the start's (T823): each valid or refused by itself. The rooms go with the furniture: where what the answer says of them
 * does not hold they are the start's with that furniture, and the reasons say it. `last`, the second asking.
 */
export function takeLists(answer: unknown, s: ListsStart, words: readonly string[], lang: WorldLanguage = DEFAULT_LANGUAGE, last = false): TakenLists {
  const a = isRaw(answer) ? answer : {};
  const out: TakenLists = { why: {} };
  if (s.asked.rides) {
    const { list, why } = takeRides(a.rides, s, words, lang, last);
    if (list) out.rides = list;
    else out.why.rides = why;
  }
  if (s.asked.furniture) {
    const { kinds, why } = takeFurniture(a.furniture, s, words, lang);
    if (!kinds) out.why.furniture = why;
    else {
      out.furniture = kinds;
      const said = takeRooms(a.rooms, s, kinds, lang);
      out.rooms = said.why.length ? takeRooms(undefined, s, kinds, lang).rooms : said.rooms;
      if (said.why.length) out.why.rooms = said.why;
    }
  }
  return out;
}

/** How the feed says a list that holds. */
export const listsSaid = (t: TakenLists): string =>
  [...(t.rides ? [`i mezzi: ${t.rides.map((r) => noun(r.request)).join(', ')}`] : []), ...(t.furniture ? [`i mobili: ${Object.values(t.furniture).flatMap((k) => (k.request !== undefined ? [noun(k.request)] : [])).join(', ')}`] : [])].join('; ');

/** The reasons of the lists that do not hold, by what they are of. */
export const listsWhy = (why: TakenLists['why']): string => [why.rides, why.furniture, why.rooms].flatMap((w) => w ?? []).join('; ');
