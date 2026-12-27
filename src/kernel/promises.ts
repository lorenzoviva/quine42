// The promises (T667, ADR-0351; docs/design/mondo-dalla-libreria.md § 7, the L8 of its chain): what the world owes because somebody said it.
// Online an individual says the key is «in the prison of Slutosta», and the world has no Slutosta: from then on the world owes a thing. Every
// text of the Council that affirms a fact (a reply, a dialogue, a plot with its quest) says in its schema what it names that the world does not
// have (`names`: the name, its kind, where it is if it knows); a proper name the world does not know and the text did not declare goes back once
// to whoever wrote it, with the reason, as every invalid (rule 2), and what still holds it the second time is left out (the principle of the
// author: where the coherence is not there, the detail is not generated). Who writes is given the notable places the world has not placed yet
// (the reserve of the names, the promises open) and chooses among them when it can; past an hourly ceiling of new promises the schema lets pass
// only the names the world or the reserve has.
//
// A promise is registered (`world/promises.json`, never to the clients) and bound at once: a place or a structure to the free land (where no
// place has a plan, so nobody has seen it) in the direction said, with a region reserved on the atlas; a structure said to be near to the
// building of a composed place nobody has entered (the unseen, the way B of the author's answer 1); a person to the promise or the land they
// belong to. The enrichment writes it first (the director of the library, ADR-0350). Who arrives before, offline, finds the shell: the name and
// a shut building of the world, never a meadow where a prison was said nor a prison the kernel made up; after, the interior and who is there,
// the outside as it was.
//
// Everything here is pure: the file read without trusting it, the declarations read and checked, the proper names of a text, the names the
// world knows, the free land, the hourly ceiling, the marks of what a wanderer has seen of a place.

import type { Schema } from './ai/models';
import { cleanText } from './cleantext';
import { COMPASS, placeRegion, placeRegionOn, type Atlas } from './atlas';
import { ROLES, type Role } from './distributions';
import { hash32 } from './rng';
import { alikeNames, normalName } from './names';
import type { FileMap } from './types';

/** The register of the promises, in the library of the world. It never leaves the server (rule 8f: it is not named in `files.ts`). */
export const PROMISES_FILE = 'world/promises.json';

/** What a promise is the promise of (a closed axis, in English: ADR-0153). */
export const PROMISE_KINDS = ['place', 'structure', 'person'] as const;
export type PromiseKind = (typeof PROMISE_KINDS)[number];

/** What each kind is, for the prompts. */
export const PROMISE_KIND_NOTE: Record<PromiseKind, string> = {
  place: 'a place of the world: a village, a valley, a quarter, a hill',
  structure: 'a building one could enter: an inn, a prison, a mill, a shop, a chapel',
  person: 'a person of the world, by their proper name',
};

/**
 * Where a promise is: `open`, said and not written yet (who arrives finds its shell); `written`, the library has it (its region, its structure,
 * its people), and the place shows it the first time it is laid out; `kept`, a wanderer reached it written.
 */
export const PROMISE_STATES = ['open', 'written', 'kept'] as const;
export type PromiseState = (typeof PROMISE_STATES)[number];

/** The limits of the register: a name, its line, how many the file keeps, how many a text declares. */
export const PROMISE_LIMITS = { name: 60, line: 200, entries: 400, declared: 4, id: 64 } as const;

/** The new promises an hour of the world (a name nobody had written): past them only the names the world or the reserve has. */
export const PROMISES_PER_HOUR = 6;

/** The window of the ceiling, in seconds of the world. */
export const PROMISE_HOUR = 3600;

/** How many places from where it was said a structure said to be near may be bound inside a composed place (the unseen). */
export const UNSEEN_NEAR = 3;

/** How far from where it was said a promise without a direction goes, at least, in places: past what anyone has explored (`placeRegion`). */
export const PROMISE_DISTANCE = 3;

/** The salts of the draws of a promise (`hash32(seed, …, salt)`). */
export const PROMISE_SALTS = { direction: 6671, environment: 6672, structure: 6673 } as const;

/** A promise of the register. */
export interface PromiseEntry {
  /** Its id: `p` and a number, given by the kernel. */
  id: string;
  /** The whole name, as it was said. */
  name: string;
  kind: PromiseKind;
  /** What was said of it, a line: for whoever writes it. */
  line?: string;
  /** A structure's role, on the closed axis of the roles (ADR-0345). */
  role?: Role;
  /** A place's environment, an id of the world, when it was said. */
  environment?: string;
  /** Who said it: an individual's name, `bible` for the bible of the Genesis, an agent. */
  by: string;
  /** To whom: a wanderer's id. */
  to?: string;
  /** The place it was said in. */
  from?: [number, number];
  /** The place it is bound to: free land, or (`unseen`) a composed place whose largest building nobody entered. */
  at?: [number, number];
  /** Bound inside a composed place, to the building of its largest lot that nobody entered (the way B). */
  unseen?: true;
  /** The region reserved on the atlas for it (a place, a structure on free land), its id. */
  region?: string;
  /** The land a person belongs to (a region's id; absent, the commons), and the promise of the structure or the place they are in. */
  land?: string;
  in?: string;
  state: PromiseState;
  /** When it was said, in seconds of the world (the hourly ceiling); and the day of the world. */
  time?: number;
  day?: number;
}

/** What a text declares it names (its `names` field), checked. */
export interface Declared {
  name: string;
  kind: PromiseKind;
  line?: string;
  role?: Role;
  environment?: string;
  /** Said to be near where it was said (a structure: inside a composed place nobody saw, the way B). */
  near?: boolean;
  /** The direction it was said to be in, from where it was said (`COMPASS`). */
  direction?: string;
  /** The name of the place (a region, a promise) it was said to be in. */
  in?: string;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const cell = (v: unknown): [number, number] | undefined => (Array.isArray(v) && v.length === 2 && v.every((n) => Number.isInteger(n) && Math.abs(n as number) < 1e6) ? [v[0] as number, v[1] as number] : undefined);
const simpleId = (v: unknown): v is string => typeof v === 'string' && /^[\w.:,-]{1,64}$/u.test(v);
const text = (v: unknown, max: number): string | undefined => {
  if (v === undefined) return undefined;
  const t = cleanText(v, max, 'testo');
  return 'text' in t ? t.text : undefined;
};

/** One entry of the register, whatever it says: undefined where it is not a promise of a known kind. */
function readEntry(raw: unknown): PromiseEntry | undefined {
  if (!isObj(raw) || !simpleId(raw.id)) return undefined;
  const name = text(raw.name, PROMISE_LIMITS.name);
  if (!name || !(PROMISE_KINDS as readonly string[]).includes(raw.kind as string)) return undefined;
  const state = (PROMISE_STATES as readonly string[]).includes(raw.state as string) ? (raw.state as PromiseState) : 'open';
  const by = text(raw.by, PROMISE_LIMITS.name) ?? 'narrator';
  const line = text(raw.line, PROMISE_LIMITS.line);
  const role = (ROLES as readonly string[]).includes(raw.role as string) ? (raw.role as Role) : undefined;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
  const from = cell(raw.from);
  const at = cell(raw.at);
  const time = num(raw.time);
  const day = num(raw.day);
  return {
    id: raw.id,
    name,
    kind: raw.kind as PromiseKind,
    ...(line ? { line } : {}),
    ...(role ? { role } : {}),
    ...(simpleId(raw.environment) ? { environment: raw.environment } : {}),
    by,
    ...(typeof raw.to === 'string' && raw.to.length <= PROMISE_LIMITS.id ? { to: raw.to } : {}),
    ...(from ? { from } : {}),
    ...(at ? { at } : {}),
    ...(raw.unseen === true && at ? { unseen: true as const } : {}),
    ...(simpleId(raw.region) ? { region: raw.region } : {}),
    ...(simpleId(raw.land) ? { land: raw.land } : {}),
    ...(simpleId(raw.in) ? { in: raw.in } : {}),
    state,
    ...(time !== undefined ? { time } : {}),
    ...(day !== undefined ? { day } : {}),
  };
}

/**
 * The register of a world (`world/promises.json`), read without trusting it: what is not a promise of a known kind is left, as is a second
 * promise with the id or the name of one before it, at most `PROMISE_LIMITS.entries`. No file, or one that does not parse: no promise.
 */
export function readPromises(files: FileMap): PromiseEntry[] {
  const t = files[PROMISES_FILE];
  if (!t) return [];
  let raw: unknown;
  try {
    raw = JSON.parse(t);
  } catch {
    return [];
  }
  const list = isObj(raw) && Array.isArray(raw.promises) ? raw.promises : [];
  const out: PromiseEntry[] = [];
  for (const r of list) {
    if (out.length >= PROMISE_LIMITS.entries) break;
    const e = readEntry(r);
    if (e && !out.some((o) => o.id === e.id || (o.kind === e.kind && alikeNames(o.name, e.name)))) out.push(e);
  }
  return out;
}

/** The file of the register. */
export function writePromises(list: readonly PromiseEntry[]): string {
  return JSON.stringify({ promises: list.slice(-PROMISE_LIMITS.entries) }, null, 1) + '\n';
}

/** The next id of the register: `p` and the number after the highest. */
export function nextPromiseId(list: readonly PromiseEntry[]): string {
  const n = list.reduce((m, p) => Math.max(m, Number(/^p(\d+)$/.exec(p.id)?.[1] ?? 0)), 0);
  return `p${n + 1}`;
}

/** The new promises of the last hour of the world (those of the bible are not new: the Genesis wrote them). */
export function promisesInHour(list: readonly PromiseEntry[], now: number): number {
  return list.filter((p) => p.by !== 'bible' && p.time !== undefined && p.time > now - PROMISE_HOUR && p.time <= now).length;
}

// --- The field of what is named ------------------------------------------------------------------------------------------------------

/**
 * The field a text that affirms facts adds to its schema (§ 7.2): what it names that the world does not have. `listed`: past the hourly
 * ceiling the names it may say are only these (the world's and the reserve's), empty: none.
 */
export function namesField(listed?: readonly string[]): Schema {
  return {
    type: 'ARRAY',
    description: 'the proper names of places, buildings or people you say in this text that are NOT in what you were told of the world: each one you name, declared here; empty if you named none',
    items: {
      type: 'OBJECT',
      properties: {
        name: { type: 'STRING', ...(listed?.length ? { enum: [...listed] } : {}), description: 'the whole name, exactly as you wrote it' },
        kind: { type: 'STRING', enum: [...PROMISE_KINDS], description: PROMISE_KINDS.map((k) => `${k}: ${PROMISE_KIND_NOTE[k]}`).join('; ') },
        line: { type: 'STRING', description: 'what it is, in one short line of the world' },
        role: { type: 'STRING', enum: [...ROLES], description: 'only for a structure: what it is for' },
        near: { type: 'BOOLEAN', description: 'true if it is here, close by (a house one can see from here)' },
        direction: { type: 'STRING', enum: [...COMPASS], description: 'the direction it lies in from here, if you said one' },
        in: { type: 'STRING', description: 'the place it is in, by its name, if you said one (a person: the building or the place they live in)' },
      },
      required: ['name', 'kind'],
    },
  };
}

/** A notable place the world has not placed yet, as the writer is told it: its name and its line. */
export interface Notable {
  name: string;
  line?: string;
  /** Promised already (it exists in no form yet), or a name of the reserve. */
  promised?: boolean;
}

/** How many notable places go with a text, at most. */
export const NOTABLE_MAX = 10;

/**
 * What a writer is told of the names (§ 7.2, «si narra dalla libreria»): the notable places the world has not placed yet, the rule of the
 * declaration, and past the ceiling that no new name may be said.
 */
export function namingNote(notable: readonly Notable[], over: boolean): string {
  const list = notable.slice(0, NOTABLE_MAX).map((n) => `- «${n.name}»${n.line ? `: ${n.line}` : ''}${n.promised ? ' (already said: it exists, nobody has reached it yet)' : ''}`);
  return [
    'NAMES OF THE WORLD. Name only what the world has (what you were told above) or these notable places, which exist and nobody has reached yet:',
    list.length ? list.join('\n') : '- none',
    over
      ? 'Do NOT make up any other proper name of a place, a building or a person: in "names" only the names of this list you use.'
      : 'If you name a place, a building or a person the world does not have, declare it in "names" (its name exactly as written, its kind, where it is if you said it): the world will make it real. A proper name you write and do not declare is sent back to you. Prefer the notable places above to a new name.',
  ].join('\n');
}

/** A declaration read from a text's `names`, checked: undefined where it is not one (a name, a kind). */
export function readDeclared(raw: unknown, environments?: ReadonlySet<string>): Declared | undefined {
  if (!isObj(raw)) return undefined;
  const name = text(raw.name, PROMISE_LIMITS.name);
  if (!name || !(PROMISE_KINDS as readonly string[]).includes(raw.kind as string)) return undefined;
  const line = text(raw.line, PROMISE_LIMITS.line);
  const role = (ROLES as readonly string[]).includes(raw.role as string) ? (raw.role as Role) : undefined;
  const direction = (COMPASS as readonly string[]).includes(raw.direction as string) ? (raw.direction as string) : undefined;
  const where = text(raw.in, PROMISE_LIMITS.name);
  const env = typeof raw.environment === 'string' && (!environments || environments.has(raw.environment)) ? raw.environment : undefined;
  return {
    name,
    kind: raw.kind as PromiseKind,
    ...(line ? { line } : {}),
    ...(role && raw.kind === 'structure' ? { role } : {}),
    ...(env ? { environment: env } : {}),
    ...(raw.near === true ? { near: true } : {}),
    ...(direction ? { direction } : {}),
    ...(where && !alikeNames(where, name) ? { in: where } : {}),
  };
}

/** The declarations of an answer (its `names` field), checked, at most `PROMISE_LIMITS.declared`, a name once. */
export function declaredOf(answer: unknown, environments?: ReadonlySet<string>): Declared[] {
  const list = isObj(answer) && Array.isArray(answer.names) ? answer.names : [];
  const out: Declared[] = [];
  for (const r of list) {
    if (out.length >= PROMISE_LIMITS.declared) break;
    const d = readDeclared(r, environments);
    if (d && !out.some((o) => alikeNames(o.name, d.name))) out.push(d);
  }
  return out;
}

// --- The proper names of a text, and those the world knows ---------------------------------------------------------------------------

/** The little words inside a proper name: «Carcere di Slutosta», «Bar Sport da Nino», «Mill of the Ford». */
const LINKS = new Set(['di', 'de', 'del', 'della', 'dello', 'dei', 'degli', 'delle', 'd', 'of', 'the', 'von', 'van']);

/** The words that never tell a name apart: the little words, and the articles and conjunctions around them. */
const LITTLE = new Set([...LINKS, 'da', 'dal', 'dalla', 'dallo', 'dai', 'dagli', 'dalle', 'dell', 'dall', 'all', 'nell', 'sull', 'l', 'e', 'ed', 'la', 'le', 'lo', 'il', 'i', 'gli', 'al', 'alla', 'allo', 'ai', 'agli', 'alle', 'sul', 'sulla', 'in', 'a', 'and', 'on', 'upon']);

/**
 * The capitalised words that are no proper name of the world: titles, kin, the sky, God, the days and the months (English writes them with a
 * capital), the pronoun «I». A name made only of them is not a name; with another word it is (that word says it).
 */
const COMMON = new Set(
  (
    'i io dio dei signore signora signor signorina madonna cristo santo santa san re regina principe principessa duca duchessa conte contessa barone marchese ' +
    'messere messer mastro maestro maestra don donna padre madre fratello sorella zio zia nonno nonna figlio figlia dottore dottor dottoressa professor professore ' +
    'sole luna terra cielo mare inferno paradiso capitano sergente generale cavaliere dama frate suor suora monsignore vescovo papa sindaco ' +
    'god lord lady sir mr mrs miss ms dr mister master mistress father mother brother sister uncle aunt king queen prince princess duke earl baron captain ' +
    'monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december ' +
    'lunedì martedì mercoledì giovedì venerdì sabato domenica ok eh oh ah ehi ecco viandante'
  )
    .split(' ')
    .map((w) => normalName(w)),
);

/** A capitalised word: a letter of upper case first, a letter of lower case after (not an acronym, not «A»). */
const capitalised = (w: string) => /^\p{Lu}/u.test(w) && /\p{Ll}/u.test(w);

/**
 * The proper names a text says (§ 7.2): runs of capitalised words not at the start of a sentence (after «.», «!», «?», «:», a line, an opening
 * quote or dash), with the little words of a name between them (`LINKS`). A name at the start of a sentence is not seen: the same word would be
 * any word there. A run made only of common capitalised words (`COMMON`) is no name.
 */
export function properNames(raw: string): string[] {
  const out: string[] = [];
  const tokens = String(raw ?? '').split(/\s+/u).filter(Boolean);
  let start = true;
  let run: string[] = [];
  let links: string[] = [];
  const flush = () => {
    if (run.some((w) => !COMMON.has(normalName(w)))) {
      const name = run.join(' ').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
      if (name && !out.includes(name)) out.push(name);
    }
    run = [];
    links = [];
  };
  for (const tok of tokens) {
    const opens = /^[«“"(\[—–-]/u.test(tok);
    const word = tok.replace(/^[«“"'(\[—–-]+|[»”"')\].,;:!?…]+$/gu, '');
    const ends = /[.!?…:]["»”')\]]*$/u.test(tok) || /[»”]$/u.test(tok);
    const atStart = start || opens;
    // An elided article («dell'Orso», «d'Arco») opens on the name.
    const elided = /^\p{L}{1,4}['’](\p{Lu}.*)$/u.exec(word);
    const w = elided ? elided[1] : word;
    if (w && capitalised(w) && !atStart) {
      if (run.length && links.length) run.push(...links);
      run.push(word);
      links = [];
    } else if (run.length && w && LINKS.has(normalName(w)) && !ends && !opens) {
      links.push(w);
    } else flush();
    if (ends) flush();
    start = ends || (!w && opens);
    if (w && opens && !capitalised(w)) start = false;
  }
  flush();
  return out;
}

/** The names a world knows, as words and as wholes: `knownNames` makes it, `isKnown` reads it. */
export interface KnownNames {
  words: ReadonlySet<string>;
  wholes: readonly string[];
}

/** The words of a name that tell it apart: three letters or more, not a little word, not a common capitalised one. */
const tellingWords = (name: string) => normalName(name).split(' ').filter((w) => w.length >= 3 && !LITTLE.has(w) && !COMMON.has(w));

/**
 * The words that tell a name of the bible apart (T669): its capitalised words after the first, of four letters or more («La Torre degli Ormeggi»:
 * torre, ormeggi); a name with none, its long words. As `lab/scripts/libreria-mondo.ts` measures them.
 */
export function distinctiveWords(name: string): string[] {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const proper = words.slice(1).filter((w) => /^\p{Lu}/u.test(w) && w.length >= 4).map(normalName);
  return proper.length ? proper : words.filter((w) => w.length >= 5).map(normalName);
}

/**
 * Whether the world has already, in some form, what a line of the bible names (T669): a name of the world in which every distinctive word of it
 * begins a word («La campagna di Pianalba» is the region «Campagne di Pianalba», «La Piazza della Stazione di Ferrolva» the place «Ferrolva,
 * piazza della Stazione»). The universes generated before the promises named their places in their own words.
 */
export function namedAlready(name: string, names: readonly string[]): boolean {
  const words = distinctiveWords(name);
  if (!words.length) return false;
  return names.some((n) => {
    const text = ` ${normalName(n)}`;
    return words.every((w) => text.includes(` ${w}`));
  });
}

/** The known names of these texts and names: every name whole, and every word of them; of the free texts only their capitalised words. */
export function knownNames(names: Iterable<string>, texts: Iterable<string> = []): KnownNames {
  const words = new Set<string>();
  const wholes: string[] = [];
  for (const n of names) {
    if (typeof n !== 'string' || !n.trim()) continue;
    wholes.push(n);
    for (const w of normalName(n).split(' ')) if (w.length >= 3) words.add(w);
  }
  for (const t of texts) {
    if (typeof t !== 'string') continue;
    for (const w of t.split(/[^\p{L}\p{N}'’]+/u)) {
      const bare = w.replace(/^\p{L}{1,4}['’]/u, '');
      if (capitalised(bare)) for (const x of normalName(bare).split(' ')) if (x.length >= 3) words.add(x);
    }
  }
  return { words, wholes };
}

/** Whether the world knows a proper name: one of its names whole (or like it), or every word of it that tells it apart is a word of its names. */
export function isKnown(name: string, known: KnownNames): boolean {
  if (known.wholes.some((w) => alikeNames(w, name))) return true;
  const telling = tellingWords(name);
  return telling.length === 0 || telling.every((w) => known.words.has(w));
}

/**
 * The proper names of the texts that the world does not know and that are not declared (§ 7.2): what goes back to whoever wrote them, once,
 * with the reason. A name declared is one of the declarations, whole or like it, or a part of one («Slutosta» of «il carcere di Slutosta»).
 */
export function undeclaredNames(texts: readonly (string | undefined)[], known: KnownNames, declared: readonly string[] = []): string[] {
  const out: string[] = [];
  const said = knownNames(declared);
  for (const t of texts) {
    if (typeof t !== 'string' || !t) continue;
    for (const n of properNames(t)) {
      if (out.some((o) => alikeNames(o, n)) || isKnown(n, known) || isKnown(n, said)) continue;
      out.push(n);
    }
  }
  return out;
}

/** The reason a text goes back, for whoever wrote it. */
export function undeclaredReason(names: readonly string[]): string {
  return `${names.map((n) => `«${n}»`).join(', ')}: ${names.length > 1 ? 'nomi che il mondo non ha e che non hai dichiarato' : 'un nome che il mondo non ha e che non hai dichiarato'}. Dichiaralo in "names" (nome, genere, dove sta), oppure usa un nome del mondo o dei luoghi notevoli`;
}

/** The sentences of a text, with what ends them. */
function sentences(t: string): string[] {
  return t.match(/[^.!?…]+(?:[.!?…]+["»”')\]]*\s*|$)/gu) ?? [t];
}

/**
 * A text without the sentences that say one of these names (§ 7.2, the second time): the detail that the coherence does not hold is not said.
 * What is left, trimmed; empty when every sentence said one.
 */
export function stripNames(t: string | undefined, names: readonly string[]): string {
  if (typeof t !== 'string' || !names.length) return t ?? '';
  const keys = names.map((n) => normalName(n)).filter(Boolean);
  return sentences(t)
    .filter((s) => !keys.some((k) => ` ${normalName(s)} `.includes(` ${k} `)))
    .join('')
    .trim();
}

/** What a text that affirms facts is, for the declaration: which of its strings say facts, what the wanderer said, who says it, its strip. */
export interface NamingSpec {
  /** The strings of an answer that affirm facts of the world. */
  texts: (answer: any) => Array<string | undefined>;
  /** What the wanderer said in the call (a name they say is not the world's for that). */
  heard?: (data: any) => string[];
  /** Who says it, for the register. */
  by?: (data: any) => string | undefined;
  /** The answer without the sentences of these names. */
  strip: (answer: any, names: readonly string[]) => any;
}

const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/**
 * The texts of the Council that affirm facts of the world, and so declare what they name (§ 7.2): a reply of an individual, a dialogue between
 * two, a plot with its beats and its quest. The Narrator's or the Actor's, whoever plays.
 */
export const NAMING_TASKS: Readonly<Record<string, NamingSpec>> = {
  'npc.reply': {
    texts: (a) => [a?.say, a?.memory],
    heard: (d) => [String(d?.wandererText ?? ''), ...(Array.isArray(d?.npc?.history) ? d.npc.history.filter((t: any) => t?.who === 'player').map((t: any) => String(t.text ?? '')) : [])],
    by: (d) => (typeof d?.npc?.name === 'string' ? d.npc.name : undefined),
    strip: (a, n) => ({ ...a, say: stripNames(a?.say, n) || '…', ...(typeof a?.memory === 'string' ? { memory: stripNames(a.memory, n) } : {}) }),
  },
  'npc.dialogue': {
    texts: (a) => (Array.isArray(a?.lines) ? a.lines.map((l: any) => l?.say) : []),
    by: (d) => (typeof d?.a?.name === 'string' ? d.a.name : undefined),
    strip: (a, n) => ({ ...a, lines: (Array.isArray(a?.lines) ? a.lines : []).map((l: any) => ({ ...l, say: stripNames(l?.say, n) })).filter((l: any) => l.say) }),
  },
  'plot.weave': {
    texts: (a) => [a?.title, a?.mystery, ...(Array.isArray(a?.beats) ? a.beats.flatMap((b: any) => [b?.what, b?.line, b?.clue]) : []), a?.quest?.text, a?.quest?.reward],
    by: () => 'narrator',
    strip: (a, n) => ({
      ...a,
      mystery: stripNames(a?.mystery, n),
      beats: (Array.isArray(a?.beats) ? a.beats : []).map((b: any) => ({ ...b, what: stripNames(b?.what, n), ...(b?.line ? { line: stripNames(b.line, n) } : {}), ...(b?.clue ? { clue: stripNames(b.clue, n) } : {}) })).filter((b: any) => b.what),
      ...(a?.quest && stripNames(a.quest.text, n) === String(a.quest.text ?? '').trim() ? {} : { quest: undefined }),
    }),
  },
};

/** Whether a task's texts declare what they name. */
export const namingTask = (task: string): NamingSpec | undefined => (Object.hasOwn(NAMING_TASKS, task) ? NAMING_TASKS[task] : undefined);

/**
 * The names a world's files know (§ 7.2): the regions and the islands of the atlas, the reserve of the names, the promises, the people (the
 * registry, the reserve, those awaited, the families), the bible (its title, the heads of its places and characters, and the capitalised words
 * of all its lines), the names of the modules and of what they define (items, environments, terrains, recipes, runes, spells), the words of the
 * lexicon. Pure; the kernel adds the places loaded and the wanderers.
 */
export function worldNames(files: FileMap): { names: string[]; texts: string[] } {
  const names: string[] = [];
  const texts: string[] = [];
  const json = (path: string): any => {
    try {
      return JSON.parse(files[path] ?? 'null');
    } catch {
      return null;
    }
  };
  const push = (v: unknown) => {
    if (typeof v === 'string' && v.trim()) names.push(v);
  };
  const atlas = json('world/atlas.json');
  for (const r of Array.isArray(atlas?.regions ?? atlas?.regioni) ? (atlas.regions ?? atlas.regioni) : []) push(r?.name ?? r?.nome);
  for (const w of Array.isArray(atlas?.waters) ? atlas.waters : []) push(w?.name);
  for (const n of Array.isArray(json('world/names.json')?.names) ? json('world/names.json').names : []) push(n?.name);
  for (const p of Array.isArray(json(PROMISES_FILE)?.promises) ? json(PROMISES_FILE).promises : []) push(p?.name);
  const people = json('world/people.json');
  for (const p of [...(Array.isArray(people?.people) ? people.people : []), ...(Array.isArray(people?.persone) ? people.persone : [])]) {
    push(p?.name ?? p?.nome);
    for (const f of Array.isArray(p?.family ?? p?.famiglia) ? (p.family ?? p.famiglia) : []) push(f?.name ?? f?.nome);
  }
  for (const n of Array.isArray(people?.reserve) ? people.reserve : []) for (const m of Array.isArray(n?.members) ? n.members : []) push(m?.name);
  for (const a of Array.isArray(people?.expected ?? people?.attesi) ? (people.expected ?? people.attesi) : []) push(a?.name ?? a?.nome);
  const bible = json('world/bible.json');
  if (bible && typeof bible === 'object') {
    push(bible.title);
    for (const line of [...strs(bible.places), ...strs(bible.characters)]) push(line.split(' — ')[0]);
    for (const v of Object.values(bible)) {
      if (typeof v === 'string') texts.push(v);
      else texts.push(...strs(v));
    }
  }
  for (const [path, src] of Object.entries(files)) {
    if (!/^modules\/[^/]+\/manifest\.json$/.test(path) || typeof src !== 'string') continue;
    let m: any;
    try {
      m = JSON.parse(src);
    } catch {
      continue;
    }
    push(m?.name);
    for (const it of Array.isArray(m?.items) ? m.items : []) push(it?.name);
    for (const l of isObj(m?.layouts) ? Object.values(m.layouts) : []) push((l as any)?.name);
    for (const t of isObj(m?.tiles) ? Object.values(m.tiles) : []) push((t as any)?.name);
    for (const r of Array.isArray(m?.recipes) ? m.recipes : []) push(r?.name);
    for (const r of Array.isArray(m?.runes) ? m.runes : []) push(r?.name);
    for (const s of Array.isArray(m?.spells) ? m.spells : []) push(s?.name);
  }
  const lexicon = files['world/lexicon.md'] ?? files['world/lessico.md'];
  if (lexicon) texts.push(lexicon);
  const worldLex = json('world/lexicon.json');
  for (const w of Array.isArray(worldLex?.words) ? worldLex.words : []) {
    push(w?.word);
    if (typeof w?.note === 'string' && w.note.trim()) texts.push(w.note);
  }
  names.push(...graphNames(files));
  return { names, texts };
}

/** The node types of the graph of the world whose labels are names of things the world has (a place planned, a person, a building, a thing). */
const NAMED_NODES = new Set(['individual', 'kind', 'chunk', 'region', 'river', 'lake', 'environment', 'structure', 'item', 'recipe', 'rune', 'spell']);

/**
 * The names the graph of the world has (`world/graph.json`, written with every commit): the places planned and not loaded, the people, the
 * buildings, the things. What the Council is told in its focus, so what it may name without declaring it.
 */
export function graphNames(files: FileMap): string[] {
  let g: any;
  try {
    g = JSON.parse(files['world/graph.json'] ?? 'null');
  } catch {
    return [];
  }
  const nodes = Array.isArray(g?.nodes) ? g.nodes : [];
  // A place only the bible names (`dalla_bibbia`) is not a thing of the world (T795): it is what the bible promises (`biblePromises`).
  return nodes.filter((n: any) => NAMED_NODES.has(n?.tipo) && n.dalla_bibbia !== true && typeof n?.label === 'string' && n.label.length <= 80).map((n: any) => n.label as string);
}

// --- Binding a promise ------------------------------------------------------------------------------------------------------------------

/**
 * The free land a promise is bound to (§ 7.3): from where it was said, in the direction said (else one of the compass by the seed and the
 * name), past `PROMISE_DISTANCE` places, where no place has a plan nor is loaded (`explored`: nobody has seen it), far from the regions of
 * the atlas and from the start (`placeRegion`). With `land` (T674, rule 10) only on a place one walks: the way said, then the ways of the
 * compass nearest to it; undefined where none has land within reach (the promise waits, unbound). Pure: the same promise on the same world
 * goes to the same place.
 */
type FreeLandQuery = { atlas: Atlas; from: [number, number]; direction?: string; seed: number; name: string; radius: number; explored: ReadonlySet<string>; distance?: number };
export function freeLand(o: FreeLandQuery): [number, number];
export function freeLand(o: FreeLandQuery & { land: (cx: number, cy: number) => boolean }): [number, number] | undefined;
export function freeLand(o: FreeLandQuery & { land?: (cx: number, cy: number) => boolean }): [number, number] | undefined {
  const dir = o.direction && (COMPASS as readonly string[]).includes(o.direction) ? o.direction : COMPASS[hash32(o.seed, hashName(o.name), PROMISE_SALTS.direction) % COMPASS.length];
  if (!o.land) return placeRegion(o.atlas, o.from, dir, o.distance ?? PROMISE_DISTANCE, o.radius, new Set(o.explored));
  const i = COMPASS.indexOf(dir as (typeof COMPASS)[number]);
  for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
    const way = COMPASS[(i + turn + COMPASS.length) % COMPASS.length];
    const at = placeRegionOn(o.atlas, o.from, way, o.distance ?? PROMISE_DISTANCE, o.radius, new Set(o.explored), o.land);
    if (at) return at;
  }
  return undefined;
}

/** A name as a number, for the draws. */
export function hashName(name: string): number {
  let h = 2166136261;
  for (const ch of normalName(name)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

/**
 * The places of a region nobody has seen, nearest to its centre first (ties by place): where a structure said to be in it goes. Free of the
 * explored and of the places a promise holds already; with `land` (T674, rule 10) only those one walks.
 */
export function freeInRegion(center: [number, number], radius: number, explored: ReadonlySet<string>, held: ReadonlySet<string>, land?: (cx: number, cy: number) => boolean): [number, number] | undefined {
  const out: Array<[number, number]> = [];
  for (let y = center[1] - radius; y <= center[1] + radius; y++) for (let x = center[0] - radius; x <= center[0] + radius; x++) if (!explored.has(`${x},${y}`) && !held.has(`${x},${y}`) && (x !== 0 || y !== 0) && (!land || land(x, y))) out.push([x, y]);
  out.sort((a, b) => Math.max(Math.abs(a[0] - center[0]), Math.abs(a[1] - center[1])) - Math.max(Math.abs(b[0] - center[0]), Math.abs(b[1] - center[1])) || a[1] - b[1] || a[0] - b[0]);
  return out[0];
}

/** The environment of a place promised (§ 7.4: «l'ambiente del suo genere»): the one said, else the one whose name the promise says, else one by the seed. */
export function promiseEnvironment(p: Pick<PromiseEntry, 'name' | 'line' | 'environment' | 'kind'>, environments: ReadonlyArray<{ id: string; name: string; settles?: boolean }>, seed: number): string | undefined {
  const sorted = [...environments].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  if (!sorted.length) return undefined;
  if (p.environment && sorted.some((e) => e.id === p.environment)) return p.environment;
  const said = ` ${normalName(`${p.name} ${p.line ?? ''}`)} `;
  const named = sorted.find((e) => tellingWords(e.name).some((w) => said.includes(` ${w} `)));
  if (named) return named.id;
  // A structure stands where people live; a place, anywhere.
  const pool = p.kind === 'structure' && sorted.some((e) => e.settles) ? sorted.filter((e) => e.settles) : sorted;
  return pool[hash32(seed, hashName(p.name), PROMISE_SALTS.environment) % pool.length].id;
}

/**
 * The role of a structure of the bible (§ 7, «le promesse della bibbia»): the bible says a place as a line («Bar Sport Da Nino — il bar della
 * piazza»); the first word of a building says what it is for. Undefined: a place, not a structure.
 */
const ROLE_WORDS: ReadonlyArray<[RegExp, Role]> = [
  [/^(bar|osteria|taverna|locanda|trattoria|caffe|caffè|birreria|albergo|pensione|inn|tavern|alehouse|pub)$/, 'inn'],
  [/^(bottega|negozio|drogheria|emporio|mercato|forno|panetteria|macelleria|farmacia|libreria|shop|store|market|bakery|centro)$/, 'shop'],
  [/^(officina|fucina|mulino|segheria|fornace|tintoria|conceria|laboratorio|cantiere|forge|mill|smithy|workshop)$/, 'craft'],
  [/^(chiesa|cappella|tempio|santuario|abbazia|convento|monastero|pieve|duomo|basilica|church|chapel|temple|shrine|abbey)$/, 'worship'],
  [/^(carcere|prigione|caserma|forte|fortezza|torre|rocca|bastione|castello|prison|jail|barracks|fort|tower|castle|keep)$/, 'defense'],
  [/^(palazzo|municipio|scuola|biblioteca|stazione|radio|teatro|ospedale|museo|ufficio|archivio|tribunale|hall|school|library|station|theatre|theater|hospital)$/, 'civic'],
  [/^(fattoria|cascina|masseria|podere|stalla|granaio|farm|barn|stable)$/, 'farm'],
  [/^(porto|molo|darsena|cantiere navale|harbour|harbor|pier|dock|wharf)$/, 'harbour'],
  [/^(magazzino|deposito|warehouse|depot)$/, 'storage'],
  [/^(casa|villa|dimora|house|manor|cottage)$/, 'dwelling'],
];

/** The role of a building the bible names, by the first word of its name that is not a little word; undefined for a place. */
export function biblePlaceRole(name: string): Role | undefined {
  const first = normalName(name).split(' ').find((w) => w && !LITTLE.has(w));
  if (!first) return undefined;
  return ROLE_WORDS.find(([re]) => re.test(first))?.[1];
}

// --- What a wanderer has seen of a place (the unseen, the way B) ------------------------------------------------------------------------

/**
 * What a wanderer has seen of a composed place, in its plan (§ 7.5, the way B): the buildings entered (by their place among the plan's
 * structures, 0 the largest lot's, as `structureSlot` counts them), the individuals met (their names), the containers opened (their origins).
 * The completion of the unseen never touches any of them.
 */
export interface SeenParts {
  entered?: number[];
  met?: string[];
  opened?: string[];
}

/** The parts of a plan seen, read without trusting them. */
export function readSeen(raw: unknown): SeenParts {
  if (!isObj(raw)) return {};
  const entered = Array.isArray(raw.entered) ? raw.entered.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 4096) : [];
  const met = strs(raw.met).slice(0, 256);
  const opened = strs(raw.opened).filter((s) => s.length <= 64).slice(0, 256);
  return { ...(entered.length ? { entered } : {}), ...(met.length ? { met } : {}), ...(opened.length ? { opened } : {}) };
}

/** The parts seen with one more, or undefined when it was there already (nothing to save). */
export function withSeen(seen: SeenParts | undefined, part: keyof SeenParts, value: number | string): SeenParts | undefined {
  const s = readSeen(seen);
  const list = (s[part] ?? []) as Array<number | string>;
  if (list.includes(value)) return undefined;
  return { ...s, [part]: [...list, value] };
}

/** The mark of a promise on the plan of the place it is bound to: its id, and whether its building is still shut (the shell). */
export interface PlanPromise {
  id: string;
  shut?: true;
}

/**
 * The plan of the place a great work stands on where a promise named it (T795): what the library composed there, with the promise's name and its mark; never
 * shut, for the work is whole.
 */
export function promisedGreat<P extends { place: { name: string; description: string }; unnamed?: unknown }>(plan: P, p: PromiseEntry): Omit<P, 'unnamed'> & { promise: PlanPromise } {
  const { unnamed: _unnamed, ...rest } = plan;
  return { ...rest, place: { name: p.name.slice(0, PROMISE_LIMITS.name), description: (p.line ?? plan.place.description).slice(0, 300) }, promise: { id: p.id } };
}

/** The mark of a plan, read without trusting it. */
export function readPlanPromise(raw: unknown): PlanPromise | undefined {
  if (!isObj(raw) || !simpleId(raw.id)) return undefined;
  return { id: raw.id, ...(raw.shut === true ? { shut: true as const } : {}) };
}

/**
 * Whether the building of a composed place may take a promise said to be near (§ 7.5, the way B): a single structure on its largest lot, or a
 * common house (a house seen from outside may become «my sister's inn»), not a complex, not a block's; nobody ever entered it, no promise is
 * bound there yet, not the start of the world. Whether the place has a lot at all the kernel knows.
 */
export function unseenHost(plan: { structures?: ReadonlyArray<{ concept?: string; complex?: string }>; block?: unknown; promise?: unknown; seenParts?: unknown }, cx: number, cy: number): boolean {
  if (plan.structures?.[0]?.complex !== undefined || plan.block || plan.promise) return false;
  if (cx === 0 && cy === 0) return false;
  return !(readSeen(plan.seenParts).entered ?? []).includes(0);
}

/**
 * The place of a lot among the structures of its plan (0 the largest, by area then by index), as the kernel lays the plan's structures out
 * (`lotsOf`): the n-th structure stands on the n-th lot of that order.
 */
export function structureSlot(lots: ReadonlyArray<{ x0: number; y0: number; x1: number; y1: number }>, lot: number): number {
  const order = lots.map((b, i) => ({ i, area: (b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1) })).sort((a, b) => b.area - a.area || a.i - b.i);
  return order.findIndex((o) => o.i === lot);
}

/** The lot the first structure of a plan stands on: the largest (by area, then by index), as the kernel lays the structures out (`lotsOf`). */
export function largestLot(lots: ReadonlyArray<{ x0: number; y0: number; x1: number; y1: number }>): number | undefined {
  const i = lots.findIndex((_, n) => structureSlot(lots, n) === 0);
  return i >= 0 ? i : undefined;
}

/**
 * What the kernel gives the Council for a text that affirms facts (§ 7.2): the names the world knows (its files, the places loaded, the
 * wanderers), the notable places it has not placed yet, whether the hour of the new promises is full (then only `listed` may be said), and
 * where the declarations go. Undefined from the kernel: no declaration (a mirror, the local models).
 */
export interface NamingFrame {
  known: KnownNames;
  notable: readonly Notable[];
  over: boolean;
  listed: readonly string[];
  /** The environments of the world: a declaration may say one. */
  environments?: ReadonlySet<string>;
  declare: (names: readonly Declared[], ctx: { task: string; chi: string; by?: string; data: unknown }) => void;
}

/** The known names with more: the frame's and those the writer was told in the call. */
export function withKnown(a: KnownNames, b: KnownNames): KnownNames {
  return { words: new Set([...a.words, ...b.words]), wholes: [...a.wholes, ...b.wholes] };
}

/**
 * What the writer was told in the call, as known names (§ 7.2): the capitalised words of its prompt, less those only the wanderer said (a
 * name the wanderer makes up is not the world's because they said it).
 */
export function toldNames(prompt: string, heard: readonly string[], world: KnownNames): KnownNames {
  const told = knownNames([], [prompt]);
  const theirs = knownNames([], heard);
  const words = new Set([...told.words].filter((w) => !theirs.words.has(w) || world.words.has(w)));
  return { words, wholes: [] };
}

/** The names of the people promised and not kept yet (T667): whom a quest may send to while they are not in the world. */
export function promisedPeople(files: FileMap): string[] {
  return readPromises(files)
    .filter((p) => p.kind === 'person' && p.state !== 'kept')
    .map((p) => p.name);
}
