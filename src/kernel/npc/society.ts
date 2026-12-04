// The people of the world as a society: every individual has a job, a family, a home and a daily
// routine, and is related to the others. The registry lives in the universe (world/people.json): the
// Narrator reads it when it creates someone new, so new people fit among the old ones (a daughter of
// the miller, the blacksmith's rival). The kernel turns routines into places to go (sys.wander walks
// there) and lets related people greet each other when they meet. No model calls here.

import { internalFields, internalIndividual, italianName } from '../internalNames';
import { hashStr } from '../rng';
import type { FileMap } from '../types';
import { SOLO, WANDERER_NAME, wandererOf } from '../wandererIds';

// The values are internal (T307b, ADR-0153): English; the world says them in its language (italianName).
export type DayPhase = 'morning' | 'day' | 'evening' | 'night';
export const DAY_PHASES: DayPhase[] = ['morning', 'day', 'evening', 'night'];
export type Where = 'home' | 'work' | 'square' | 'about';
export const WHERES: Where[] = ['home', 'work', 'square', 'about'];

/** What an individual is physically doing: the renderer shows it (lying in bed, hoeing, fishing…). */
export const ACTIVITIES = ['sleep', 'hoe', 'work', 'cook', 'eat', 'pray', 'trade', 'patrol', 'chat', 'read', 'fish', 'chop_wood', 'graze', 'stroll'] as const;
export type Activity = (typeof ACTIVITIES)[number];

/** A sign over the head while doing it. */
export const ACTIVITY_ICON: Record<Activity, string> = {
  sleep: 'z', hoe: '⚒', work: '⚒', cook: '♨', eat: 'ò', pray: '✦', trade: '⚖', patrol: '⚔', chat: '…', read: '▤', fish: '≈', chop_wood: '⚒', graze: '♣', stroll: '',
};

/** The activity a routine step describes, when the Narrator did not say. */
export function inferActivity(fa: string, dove: string): Activity {
  const t = fa.toLowerCase();
  const rules: Array<[RegExp, Activity]> = [
    [/dorm|riposa|letto|sonn/, 'sleep'], [/zapp|semin|ar[ao]|campo|orto|raccol|mietere|mieti/, 'hoe'], [/cucin|impast|forno|pane|zuppa/, 'cook'], [/mangi|cena|pranz|colazion/, 'eat'],
    [/preg|tempio|altare|medita/, 'pray'], [/vend|commerc|merc|banco|baratt/, 'trade'], [/guard|pattugl|ronda|sorveglia/, 'patrol'], [/legg|studi|scriv|libr/, 'read'],
    [/pesc/, 'fish'], [/legna|ascia|taglia|tronc/, 'chop_wood'], [/pecor|greg|pascol|capre|mucche/, 'graze'], [/chiacchier|parla|racconta|piazza/, 'chat'],
    [/lavor|forgia|martell|cuc[ie]|tess|ripara|intaglia|bottega/, 'work'],
  ];
  return rules.find(([re]) => re.test(t))?.[1] ?? (dove === 'home' ? 'eat' : dove === 'square' ? 'chat' : 'stroll');
}

export interface RoutineStep {
  when: DayPhase;
  does: string;
  where: Where;
  activity?: Activity;
}

/** Something an individual remembers: what happened, with whom, how much it mattered (1-3). */
export interface Memory {
  when: string;
  text: string;
  with?: string;
  /** The wanderer it is about (their id, T34): only they hear of it. */
  wanderer?: string;
  weight: number;
}

export interface Relation {
  name: string;
  /** The word of the world («madre», «apprendista»): what this individual is to the other. */
  bond: string;
  /** Its kind as an id (T310b, `RELATION_KINDS`: `parent`, `apprentice`…), written by the Narrator's schema and by the kernel; without it the word says it (Italian only). */
  kind?: string;
  /** A relation with a wanderer: their id (`nome` is how they are called). */
  wanderer?: string;
}

export type Species = 'person' | 'animal';
export type Gender = 'male' | 'female';

export interface Individual {
  name: string;
  /** A person or an animal (from the archetype): it decides which relations are possible. */
  species?: Species;
  gender?: Gender;
  /** Archetype module. */
  kind: string;
  job: string;
  age?: string;
  family: Relation[];
  routine: RoutineStep[];
  story?: string;
  /** Where they were met (place name) and the stable origin of their entity, to meet them again. */
  place?: string;
  origin?: string;
  persona?: string;
  look?: string;
  carries?: string[];
  /** What the Narrator's card says they wear (T353, ADR-0181): names of garments, head, torso and back; the trade dresses the rest. */
  wears?: string[];
  memories?: Memory[];
  /** Before T34: what they were to the only wanderer (read into `famiglia` with the id `io`). */
  wandererBond?: string;
  /** The sheet the Narrator wrote for the Actor (T157): the text, and the fingerprint of what it was written from. */
  sheet?: IndividualSheet;
  /** Declared by the master (T376, ADR-0188 §5.2): where they are; without `origin` they are awaited, and the first plan of that place takes them in. */
  declared?: DeclaredPlace;
  /** Their character on eight closed axes, from -1 to 1 (T245h, ADR-0341): written by the Narrator; an axis not said is drawn from the seed (`traitsOf`). */
  traits?: Traits;
  /** What they think, at most six (T245h): of their world, never of ours; only a reflection changes them (T245i). */
  opinions?: Opinion[];
  /**
   * What they did, a line a time, written by the kernel with no call (T245i, ADR-0343): the events of their life, a fork, a venture done. At most
   * `CHRONICLE_MAX`; a reflection (`npc.reflect`) folds the old lines into the story, else the lightest of the old ones goes.
   */
  chronicle?: ChronicleLine[];
  /** The day of their last reflection (T245i): the lines after it are the new ones. */
  reflected?: number;
  /** The day they died (T245i): the registry keeps them (who remembers them, their bonds), the world no longer makes them. */
  died?: number;
  /** Whose home they share (T245i): a spouse who moved in with the other; home and bed are that one's. */
  livesWith?: string;
  /**
   * Their repertoire (T664, ADR-0348): short lines of their own for an occasion, written by the Narrator with them (in the reserve or at their
   * individuation). The kernel says a line whole, never changing it; without the Council «Parla» gives one.
   */
  repertoire?: RepertoireLine[];
  /** The last lines they said to the wanderers (T664): kept with the memories, so that the words said do not go with the session. */
  said?: SaidLine[];
}

/** The occasions of a line of the repertoire (T664): greeting, at work, at rest, taking leave, when they have things to do. */
export const OCCASIONS = ['greet', 'work', 'rest', 'bye', 'busy'] as const;
export type Occasion = (typeof OCCASIONS)[number];

/** A line of a repertoire: its occasion and its words, whole. */
export interface RepertoireLine {
  on: Occasion;
  text: string;
}

/** A line said to a wanderer (T664): who heard it (their id), the words, the day of the world. */
export interface SaidLine {
  wanderer: string;
  text: string;
  day: number;
}

/** How many lines a repertoire holds and how long one is; how many said lines an individual keeps. */
export const REPERTOIRE_LIMITS = { lines: 12, text: 140, said: 8 } as const;

/** One line of text of the world: trimmed, without what makes another line or a tag; empty when there is nothing. */
const oneLine = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/[\r\n\t]+/g, ' ').replace(/[<>{}]/g, '').trim().slice(0, max) : '');

/** A repertoire as the data say it: lines of a known occasion with words, each once, at most `REPERTOIRE_LIMITS.lines`. */
export function readRepertoire(raw: unknown): RepertoireLine[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: RepertoireLine[] = [];
  for (const l of raw) {
    if (!l || typeof l !== 'object') continue;
    const o = l as Record<string, unknown>;
    const on = typeof o.on === 'string' && (OCCASIONS as readonly string[]).includes(o.on) ? (o.on as Occasion) : undefined;
    const text = oneLine(o.text, REPERTOIRE_LIMITS.text);
    if (on && text && !out.some((x) => x.text === text)) out.push({ on, text });
    if (out.length >= REPERTOIRE_LIMITS.lines) break;
  }
  return out.length ? out : undefined;
}

/** The said lines as the data say them: a wanderer, words, a day; the last `REPERTOIRE_LIMITS.said`. */
export function readSaid(raw: unknown): SaidLine[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out = raw
    .filter((l): l is Record<string, unknown> => !!l && typeof l === 'object')
    .map((l) => ({ wanderer: oneLine(l.wanderer, 60), text: oneLine(l.text, 300), day: Math.max(0, Math.floor(Number(l.day) || 0)) }))
    .filter((l) => l.wanderer && l.text)
    .slice(-REPERTOIRE_LIMITS.said);
  return out.length ? out : undefined;
}

/**
 * A nucleus of the reserve (T664, ADR-0348; docs/design/mondo-dalla-libreria.md § 8): two to four individuals bound to each other (a family, a
 * workshop), written together by the Narrator for a region and what it fits, without a place. The kernel puts a nucleus whole in one place it
 * composes, once: its individuals leave the reserve for the registry with the origin of their place.
 */
export interface Nucleus {
  /** The region of the atlas it is for (its id); absent, the commons. */
  region?: string;
  /** A role of a building or an environment it fits (the baker's family by an oven); absent, any inhabited place. */
  fits?: string;
  /** The world it was written for (the bible's title): a nucleus of another world is never placed. */
  world: string;
  members: Individual[];
  /**
   * Who wrote it and who paid (T666, ADR-0350: a family of the reserve is a card): the stamp as the file has it, kept as it is (the cards read
   * it without trusting it); its individuals take it when the nucleus is placed.
   */
  card?: Record<string, unknown>;
  /**
   * The promise it was written for (T667, ADR-0351): the people of a structure somebody said (`world/promises.json`), placed only in its
   * building, never drawn for another place.
   */
  promise?: string;
}

/** The caps of the reserve: how many nuclei, how many in a nucleus. */
export const RESERVE_LIMITS = { nuclei: 120, members: 4 } as const;

/** An individual of a nucleus as the data say it: a name and a kind, their words cut to their lengths; the bonds only among the nucleus. */
function readMember(raw: unknown): Individual | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const o = raw as Record<string, unknown>;
  const name = oneLine(o.name, 40);
  const kind = oneLine(o.kind, 80);
  if (!name || !kind) return undefined;
  const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);
  const names = (v: unknown, n: number) => (Array.isArray(v) ? v.map((x) => oneLine(x, 60)).filter(Boolean).slice(0, n) : []);
  const routine = (Array.isArray(o.routine) ? o.routine : [])
    .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object')
    .filter((s) => (DAY_PHASES as readonly unknown[]).includes(s.when) && typeof s.does === 'string' && s.does.trim())
    .map((s) => {
      const where = ((WHERES as readonly unknown[]).includes(s.where) ? s.where : 'about') as Where;
      const does = oneLine(s.does, 60);
      return { when: s.when as DayPhase, does, where, activity: (ACTIVITIES as readonly unknown[]).includes(s.activity) ? (s.activity as Activity) : inferActivity(does, where) };
    });
  const family = (Array.isArray(o.family) ? o.family : [])
    .filter((f): f is Record<string, unknown> => !!f && typeof f === 'object')
    .map((f) => ({ name: oneLine(f.name, 40), bond: oneLine(f.bond, 20).toLowerCase(), ...(typeof f.kind === 'string' && (RELATION_KINDS as readonly string[]).includes(f.kind) ? { kind: f.kind } : {}) }))
    .filter((f) => f.name && f.bond)
    .slice(0, 4);
  const job = oneLine(o.job, 40);
  const gender = o.gender === 'male' || o.gender === 'female' ? o.gender : undefined;
  const species = o.species === 'animal' || o.species === 'person' ? o.species : undefined;
  const traits = readTraits(o.traits);
  const opinions = readOpinions(o.opinions);
  const repertoire = readRepertoire(o.repertoire);
  return {
    name,
    kind,
    job: job || kind,
    family,
    routine: DAY_PHASES.map((q) => routine.find((s) => s.when === q) ?? defaultRoutine(job).find((s) => s.when === q)!),
    ...(species ? { species } : {}),
    ...(gender ? { gender } : {}),
    ...(text(o.age, 20) ? { age: text(o.age, 20) } : {}),
    ...(text(o.story, 300) ? { story: text(o.story, 300) } : {}),
    ...(text(o.persona, 1200) ? { persona: text(o.persona, 1200) } : {}),
    ...(text(o.look, 200) ? { look: text(o.look, 200) } : {}),
    ...(names(o.carries, 8).length ? { carries: names(o.carries, 8) } : {}),
    ...(names(o.wears, 3).length ? { wears: names(o.wears, 3) } : {}),
    ...(traits ? { traits } : {}),
    ...(opinions ? { opinions: opinions.slice(0, 4) } : {}),
    ...(repertoire ? { repertoire } : {}),
  };
}

/**
 * The reserve as the data say it (T664), read without trusting it: nuclei of a world with one to four individuals of a name and a kind, the
 * bonds only among them; a nucleus with nobody left is left out. The checks of a text of the world are the writer's (`reserveErrors`).
 */
export function readReserve(raw: unknown): Nucleus[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: Nucleus[] = [];
  for (const n of raw.slice(0, RESERVE_LIMITS.nuclei)) {
    if (!n || typeof n !== 'object' || Array.isArray(n)) continue;
    const o = n as Record<string, unknown>;
    const world = oneLine(o.world, 120);
    if (!world) continue;
    const members = (Array.isArray(o.members) ? o.members : []).map(readMember).filter((m): m is Individual => !!m).slice(0, RESERVE_LIMITS.members);
    const inside = new Set(members.map((m) => m.name.toLowerCase()));
    for (const m of members) m.family = m.family.filter((f) => inside.has(f.name.toLowerCase()) && f.name.toLowerCase() !== m.name.toLowerCase());
    if (!members.length) continue;
    const region = oneLine(o.region, 80);
    const fits = oneLine(o.fits, 80);
    const card = o.card && typeof o.card === 'object' && !Array.isArray(o.card) ? (o.card as Record<string, unknown>) : undefined;
    const promise = typeof o.promise === 'string' && /^[\w.:,-]{1,64}$/u.test(o.promise) ? o.promise : undefined;
    out.push({ ...(region ? { region } : {}), ...(fits ? { fits } : {}), world, members, ...(card ? { card } : {}), ...(promise ? { promise } : {}) });
  }
  return out.length ? out : undefined;
}

/** A line of a chronicle (T245i): the day of the world, what they did (in the world's words, without the subject), how much it mattered (1-3). */
export interface ChronicleLine {
  day: number;
  text: string;
  weight?: number;
}
/** The lines a chronicle keeps (the design's 24): its cost does not grow with the story. */
export const CHRONICLE_MAX = 24;

/** A chronicle as the data say it: lines with a day and a text, a weight of 1-3, at most `CHRONICLE_MAX`. */
export function readChronicle(raw: unknown): ChronicleLine[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out = raw
    .filter((l): l is Record<string, unknown> => !!l && typeof l === 'object')
    .map((l) => ({ day: Math.max(0, Math.floor(Number(l.day) || 0)), text: String(l.text ?? '').trim().slice(0, 160), weight: Math.max(1, Math.min(3, Math.round(Number(l.weight) || 1))) }))
    .filter((l) => l.text)
    .slice(-CHRONICLE_MAX);
  return out.length ? out : undefined;
}

/** A line more in a chronicle: past the ceiling the lightest of the oldest goes (the last eight stay whatever they weigh). */
export function addChronicle(list: ChronicleLine[] | undefined, line: ChronicleLine): ChronicleLine[] {
  const all = [...(list ?? []), { day: line.day, text: line.text.slice(0, 160), weight: Math.max(1, Math.min(3, line.weight ?? 1)) }];
  while (all.length > CHRONICLE_MAX) {
    const old = all.length - 8;
    let drop = 0;
    for (let i = 1; i < old; i++) if ((all[i].weight ?? 1) < (all[drop].weight ?? 1)) drop = i;
    all.splice(drop, 1);
  }
  return all;
}

/** The lines of a chronicle after the last reflection. */
export function newLines(p: Pick<Individual, 'chronicle' | 'reflected'>): ChronicleLine[] {
  return (p.chronicle ?? []).filter((l) => p.reflected === undefined || l.day > p.reflected);
}

/** Alive (T245i): the registry keeps the dead, the world does not. */
export const alive = (p: Pick<Individual, 'died'>): boolean => p.died === undefined;

/** The axes of a character (T245h, ADR-0341): what weighs on the choices at a fork, and what the sheet says of them. */
export const TRAITS = ['courage', 'openness', 'greed', 'loyalty', 'faith', 'temper', 'curiosity', 'distrust'] as const;
export type Trait = (typeof TRAITS)[number];
export type Traits = Partial<Record<Trait, number>>;
/** The words of the world for the axes, at their two ends (the sheet and the prompts say them). */
export const TRAIT_WORDS: Record<Trait, [string, string]> = {
  courage: ['pavido', 'coraggioso'],
  openness: ['chiuso', 'aperto'],
  greed: ['generoso', 'avido'],
  loyalty: ['volubile', 'leale'],
  faith: ['scettico', 'devoto'],
  temper: ['paziente', 'collerico'],
  curiosity: ['indifferente', 'curioso'],
  distrust: ['fiducioso', 'diffidente'],
};

/** An opinion: what it is about, what they think, how strongly (1-3). */
export interface Opinion {
  about: string;
  text: string;
  strength: number;
}
export const MAX_OPINIONS = 6;

/** Traits as the data say them: the known axes, each a number within -1..1 to two decimals; nothing else. */
export function readTraits(raw: unknown): Traits | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const out: Traits = {};
  for (const t of TRAITS) {
    if (r[t] === undefined || r[t] === null || r[t] === '') continue;
    const v = Number(r[t]);
    if (Number.isFinite(v)) out[t] = Math.round(Math.max(-1, Math.min(1, v)) * 100) / 100;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Opinions as the data say them: at most six, with something said, a strength of 1-3. */
export function readOpinions(raw: unknown): Opinion[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out = raw
    .filter((o): o is Record<string, unknown> => !!o && typeof o === 'object')
    .map((o) => ({ about: String(o.about ?? '').trim().slice(0, 40), text: String(o.text ?? '').trim().slice(0, 160), strength: Math.max(1, Math.min(3, Math.round(Number(o.strength) || 1))) }))
    .filter((o) => o.about && o.text)
    .slice(0, MAX_OPINIONS);
  return out.length ? out : undefined;
}

/**
 * The traits of an individual (T245h): what the Narrator wrote, and for every axis it did not write a mild one drawn from the seed of the
 * universe and their name (-0.3..0.3: an individual of before is nobody in particular, and always the same nobody).
 */
export function traitsOf(p: Pick<Individual, 'name' | 'traits'>, seed: number): Record<Trait, number> {
  const out = {} as Record<Trait, number>;
  for (const t of TRAITS) {
    const said = p.traits?.[t];
    out[t] = typeof said === 'number' && Number.isFinite(said) ? said : Math.round(((hashStr(`${seed}|${p.name}|${t}`) / 0xffffffff) * 0.6 - 0.3) * 100) / 100;
  }
  return out;
}

/** The traits that stand out (beyond 0.3), in the words of the world: «coraggioso, molto diffidente». */
export function traitWords(traits: Traits | undefined): string {
  return TRAITS.filter((t) => Math.abs(traits?.[t] ?? 0) > 0.3)
    .map((t) => {
      const v = traits![t]!;
      return `${Math.abs(v) > 0.7 ? 'molto ' : ''}${TRAIT_WORDS[t][v > 0 ? 1 : 0]}`;
    })
    .join(', ');
}

/** The opinions in a line each: «su i signori del catasto (forte): mentono». */
export function opinionLines(opinions: Opinion[] | undefined): string[] {
  return (opinions ?? []).map((o) => `su ${o.about}${o.strength >= 3 ? ' (forte)' : o.strength <= 1 ? ' (debole)' : ''}: ${o.text}`);
}

/**
 * Where a declared individual is (T376): the place as the master said it, and either the place planned (`at`, its chunk) or the region of
 * the atlas (`region`, its id: the first place planned in it). Read by the kernel, which puts them in the plan of that place.
 */
export interface DeclaredPlace {
  place: string;
  at?: [number, number];
  region?: string;
  /** Awaited not because the master said so but by the calendar (T245i): a newborn, or who moved in with a spouse of another place. */
  why?: 'birth' | 'move';
}

/** The individuals the master declared who are still awaited (T376): no entity of a place is theirs yet. */
export function awaitedDeclared(people: People): Individual[] {
  return people.people.filter((p) => p.declared && !p.origin);
}

/** Of the awaited individuals, those a place takes in (T376): its chunk is theirs, or it lies in their region. */
export function declaredFor(people: People, cx: number, cy: number, region?: string): Individual[] {
  return awaitedDeclared(people).filter((p) => (p.declared!.at ? p.declared!.at[0] === cx && p.declared!.at[1] === cy : !!region && p.declared!.region === region));
}

/** The sheet of an individual (T157): written once, rewritten when their bonds or story change (`sheetFingerprint`). */
export interface IndividualSheet {
  text: string;
  fingerprint: string;
}

/** What a sheet depends on: who they are, their trade, their story, their bonds. Memories are not here: they go with every line. */
export function sheetFingerprint(p: Pick<Individual, 'name' | 'persona' | 'job' | 'story' | 'family' | 'age' | 'gender' | 'traits' | 'opinions'>): string {
  const bonds = [...(p.family ?? [])].map((f) => `${f.name}=${f.bond}`).sort().join(',');
  // Traits and opinions (T245h) only when there are some: the sheets of the individuals of before keep their fingerprint, and are not written again.
  const character = p.traits || p.opinions?.length ? `|${traitWords(p.traits)}|${opinionLines(p.opinions).join(';')}` : '';
  return String(hashStr(`${p.name}|${p.persona ?? ''}|${p.job}|${p.story ?? ''}|${p.age ?? ''}|${p.gender ?? ''}|${bonds}${character}`));
}

/** Keeps memories that matter: the heavy ones and the recent ones (at most 30). */
export function remember(list: Memory[] | undefined, m: Memory): Memory[] {
  const all = [...(list ?? []), m];
  if (all.length <= 30) return all;
  // Forget the lightest of the oldest.
  const old = all.slice(0, all.length - 10);
  const drop = old.reduce((best, x, i) => (x.weight < old[best].weight ? i : best), 0);
  return all.filter((_, i) => i !== drop);
}

export function memorySummary(list: Memory[] | undefined, n = 12): string {
  return (list ?? [])
    .slice(-n)
    .map((m) => `- (${m.when}${m.with ? `, con ${m.with}` : ''}${m.weight >= 3 ? ', importante' : ''}) ${m.text}`)
    .join('\n');
}

export interface People {
  people: Individual[];
  /** Named by someone, not met yet: a later individual of a fitting kind may turn out to be them. */
  expected: Array<{ name: string; bond: string; kind?: string; of: string }>;
  /** The reserve (T664, ADR-0348): nuclei written ahead, without a place, that the kernel puts in the places it composes. */
  reserve?: Nucleus[];
}

/** The reserve of a registry, carried as it is by whoever writes the registry again. */
export const withReserve = (people: Pick<People, 'reserve'>): Pick<People, 'reserve'> => (people.reserve?.length ? { reserve: people.reserve } : {});

export function readPeople(files: FileMap): People {
  try {
    const p = JSON.parse(files['world/people.json'] ?? '{}');
    // Values of the contract 0.2 (`femmina`, `mattina`, T307b) and fields of 0.3 (`nome`, `famiglia`, T308a) read internal: the
    // migration ports the file, this a stray one. The values first: their repair reads the fields of before.
    const people = (p.people ?? p.persone ?? []).map((x: Individual) => withCharacter(withWandererIds(internalFields('individual', internalIndividual(x)))));
    const reserve = readReserve(p.reserve);
    return { people, expected: (internalFields('people', { attesi: p.expected ?? p.attesi ?? [] }) as unknown as { expected?: People['expected'] }).expected ?? [], ...(reserve ? { reserve } : {}) };
  } catch {
    return { people: [], expected: [] };
  }
}

/**
 * Traits and opinions as they read (T245h), the fields of the long lives (T245i), the repertoire and the said lines (T664): a hand-written file
 * may say anything; what is not one of them goes.
 */
function withCharacter(p: Individual): Individual {
  if (p.traits === undefined && p.opinions === undefined && p.chronicle === undefined && p.reflected === undefined && p.died === undefined && p.livesWith === undefined && p.repertoire === undefined && p.said === undefined) return p;
  const { traits: t, opinions: o, chronicle: c, reflected: r, died: d, livesWith: w, repertoire: l, said: s, ...rest } = p;
  const traits = readTraits(t);
  const opinions = readOpinions(o);
  const chronicle = readChronicle(c);
  const day = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : undefined);
  const reflected = day(r);
  const died = day(d);
  const livesWith = typeof w === 'string' && w.trim() ? w.trim().slice(0, 60) : undefined;
  const repertoire = readRepertoire(l);
  const said = readSaid(s);
  return { ...rest, ...(traits ? { traits } : {}), ...(opinions ? { opinions } : {}), ...(chronicle ? { chronicle } : {}), ...(reflected !== undefined ? { reflected } : {}), ...(died !== undefined ? { died } : {}), ...(livesWith ? { livesWith } : {}), ...(repertoire ? { repertoire } : {}), ...(said ? { said } : {}) };
}

/** A registry written before T34 speaks of «Viandante»: that is the wanderer `io`. */
function withWandererIds(p: Individual): Individual {
  const famiglia = (p.family ?? []).map((r) => (r.wanderer || wandererOf(r) !== SOLO ? r : { ...r, wanderer: SOLO }));
  if (p.wandererBond && !famiglia.some((r) => wandererOf(r) === SOLO)) famiglia.push({ name: WANDERER_NAME, bond: p.wandererBond, wanderer: SOLO });
  const ricordi = p.memories?.map((m) => (m.wanderer || wandererOf(m) !== SOLO ? m : { ...m, wanderer: SOLO }));
  const { wandererBond: _, ...rest } = p;
  return { ...rest, family: famiglia, ...(ricordi ? { memories: ricordi } : {}) };
}

// --- A coherent society: species, gender, relations both ways, names that do not repeat ----------
//
// A relation in an individual's `famiglia` says what THIS individual is to the other one: Berta's
// { nome: 'Ada', legame: 'figlia' } means Berta is Ada's daughter. The word agrees with this individual's
// gender; what is possible depends on both species (a cat has no human brother and no apprentice, it
// has at most one owner). The kernel writes the other side itself.

/** Who can be what to whom: same species, people only, anyone, a person to an animal (or a servant), an animal to its owner. */
type Between = 'same' | 'people' | 'all' | 'owner' | 'pet';

interface Kind {
  id: string;
  m: string;
  f: string;
  /** The word when the gender is unknown (someone named, not met). */
  n?: string;
  words: RegExp;
  /** What the other one is, in order of preference. */
  back: string[];
  between: Between;
}

const KINDS: Kind[] = [
  { id: 'parent', m: 'padre', f: 'madre', n: 'genitore', words: /^(padre|madre|mamma|papà|babbo|genitore)$/, back: ['child'], between: 'same' },
  { id: 'child', m: 'figlio', f: 'figlia', words: /^(figli[oa]|figliastr[oa]|bambin[oa])$/, back: ['parent'], between: 'same' },
  { id: 'sibling', m: 'fratello', f: 'sorella', words: /^(fratell(o|astro)|sorell(a|astra)|gemell[oa])$/, back: ['sibling'], between: 'same' },
  { id: 'spouse', m: 'marito', f: 'moglie', n: 'coniuge', words: /^(marito|moglie|spos[oa]|coniuge|consorte)$/, back: ['spouse'], between: 'people' },
  { id: 'betrothed', m: 'fidanzato', f: 'fidanzata', words: /^fidanzat[oa]$/, back: ['betrothed'], between: 'people' },
  { id: 'grandparent', m: 'nonno', f: 'nonna', words: /^nonn[oa]$/, back: ['grandchild_or_nephew'], between: 'people' },
  { id: 'uncle_or_aunt', m: 'zio', f: 'zia', words: /^zi[oa]$/, back: ['grandchild_or_nephew'], between: 'people' },
  { id: 'grandchild_or_nephew', m: 'nipote', f: 'nipote', words: /^nipot(e|in[oa])$/, back: ['grandparent', 'uncle_or_aunt'], between: 'people' },
  { id: 'cousin', m: 'cugino', f: 'cugina', words: /^cugin[oa]$/, back: ['cousin'], between: 'people' },
  { id: 'sibling_in_law', m: 'cognato', f: 'cognata', words: /^cognat[oa]$/, back: ['sibling_in_law'], between: 'people' },
  { id: 'parent_in_law', m: 'suocero', f: 'suocera', words: /^suocer[oa]$/, back: ['child_in_law'], between: 'people' },
  { id: 'child_in_law', m: 'genero', f: 'nuora', words: /^(genero|nuora)$/, back: ['parent_in_law'], between: 'people' },
  { id: 'mentor', m: 'maestro', f: 'maestra', words: /^(maestr[oa]|mentore)$/, back: ['apprentice'], between: 'people' },
  { id: 'apprentice', m: 'apprendista', f: 'apprendista', words: /^(apprendista|garzone|allievo|allieva|discepol[oa])$/, back: ['mentor'], between: 'people' },
  { id: 'owner', m: 'padrone', f: 'padrona', words: /^padron[ea]$/, back: ['pet', 'servant'], between: 'owner' },
  { id: 'servant', m: 'servo', f: 'serva', words: /^serv[oa]$/, back: ['owner'], between: 'people' },
  { id: 'pet', m: 'animale', f: 'animale', words: /^(animale|gatt[oa]|can[ei]|cagnolin[oa]|mici[oa])$/, back: ['owner'], between: 'pet' },
  { id: 'friend', m: 'amico', f: 'amica', words: /^(amic[oa]|compagn[oa])$/, back: ['friend'], between: 'all' },
  { id: 'rival', m: 'rivale', f: 'rivale', words: /^(rivale|nemic[oa])$/, back: ['rival'], between: 'all' },
  { id: 'neighbor', m: 'vicino', f: 'vicina', words: /^vicin[oa]$/, back: ['neighbor'], between: 'all' },
  { id: 'colleague', m: 'collega', f: 'collega', words: /^(collega|soci[oa])$/, back: ['colleague'], between: 'people' },
  { id: 'acquaintance', m: 'conoscente', f: 'conoscente', words: /^conoscente$/, back: ['acquaintance'], between: 'all' },
];
const KIND = new Map(KINDS.map((k) => [k.id, k]));

/** The kinds of a relation as ids (T310b): what the Narrator's schema says beside the word, what the registry keeps. */
export const RELATION_KINDS: readonly string[] = KINDS.map((k) => k.id);

/** The words a relation can be said with, for the Narrator. */
export const RELATION_WORDS = KINDS.flatMap((k) => (k.m === k.f ? [k.m] : [k.m, k.f]));

/** A relation as the registry keeps it, or only its word. */
type RelationLike = string | { bond: string; kind?: string };

/**
 * The kind of a relation: its id when it says one (T310b), else the first word that means something ("nipote lontano" is a nipote, in
 * the Italian of today: the words of the other languages are T239's); else an acquaintance.
 */
function kindOf(rel: RelationLike): Kind {
  if (typeof rel !== 'string') {
    const known = rel.kind !== undefined ? KIND.get(rel.kind) : undefined;
    if (known) return known;
  }
  const word = typeof rel === 'string' ? rel : rel.bond;
  for (const w of String(word ?? '').toLowerCase().split(/[^\p{L}]+/u)) {
    const k = KINDS.find((x) => x.words.test(w));
    if (k) return k;
  }
  return KIND.get('acquaintance')!;
}

function allowed(k: Kind, a: Species, b: Species | undefined): boolean {
  switch (k.between) {
    case 'same': return !b || a === b;
    case 'people': return a === 'person' && (!b || b === 'person');
    case 'all': return true;
    case 'owner': return a === 'person';
    case 'pet': return a === 'animal' && (!b || b === 'person');
  }
}

/** What a relation can be between these two: family across species becomes ownership, the rest friendship. */
function fitKind(k: Kind, a: Species, b: Species | undefined): Kind {
  if (allowed(k, a, b)) return k;
  if (a === 'person' && b === 'animal') return KIND.get('owner')!;
  if (a === 'animal' && b === 'person') return KIND.get('pet')!;
  return KIND.get('friend')!;
}

const wordOf = (k: Kind, g: Gender | undefined) => (g === 'female' ? k.f : g === 'male' ? k.m : k.n ?? k.m);

const backOf = (k: Kind, a: Species, b: Species) => KIND.get(k.back.find((id) => allowed(KIND.get(id)!, b, a)) ?? 'acquaintance')!;

/** The other side of a relation: if Ada is Berta's mother, Berta is Ada's child (in Berta's gender). */
export function reverseRelation(rel: RelationLike, gender?: Gender, a: Species = 'person', b: Species = a): string {
  return wordOf(backOf(fitKind(kindOf(rel), a, b), a, b), gender);
}

/** The other side of a relation as a kind (T310b): what the registry writes beside the word. */
export function reverseKind(rel: RelationLike, a: Species = 'person', b: Species = a): string {
  return backOf(fitKind(kindOf(rel), a, b), a, b).id;
}

/** What is wrong with a relation between these two (species, the word's gender), or undefined when it can be. */
export function relationProblem(rel: RelationLike, a: { species?: Species; gender?: Gender }, b: { species?: Species }): string | undefined {
  const k = kindOf(rel);
  const legame = typeof rel === 'string' ? rel : rel.bond;
  const sa = a.species ?? 'person';
  if (!allowed(k, sa, b.species)) return `«${legame}» non si dà tra ${sa === 'animal' ? 'un animale' : 'una persona'} e ${b.species === 'animal' ? 'un animale' : 'una persona'}`;
  const word = legame.toLowerCase().split(/[^\p{L}]+/u).find((w) => k.words.test(w));
  if (word && k.m !== k.f && a.gender && word === (a.gender === 'female' ? k.m : k.f)) return `«${legame}» non si dice di ${a.gender === 'female' ? 'una femmina' : 'un maschio'}`;
  return undefined;
}

/** True when two relations can be the two sides of one bond (Ada madre di Berta, Berta figlia di Ada). */
export function relationsAgree(ab: RelationLike, ba: RelationLike): boolean {
  const x = kindOf(ab);
  const y = kindOf(ba);
  return x.back.includes(y.id) || y.back.includes(x.id);
}

/** Relations anyone may claim loosely (a friend, a rival, a neighbour): the others bind and are checked. */
const LOOSE = new Set(['friend', 'rival', 'neighbor', 'colleague', 'acquaintance']);

/** The words of the binding relations (family, master and apprentice, owner and animal), as a regex alternation (Italian: the plots read texts, T239 has the other languages). */
export const BINDING_WORDS = KINDS.filter((k) => !LOOSE.has(k.id)).map((k) => k.words.source.slice(1, -1)).join('|');

/** The kind of a relation: "sorella" and "fratello" are one kind, to compare what is said with the registry; a relation with its `kind` says it itself. */
export function relationKind(rel: RelationLike): string {
  return kindOf(rel).id;
}

// Names: two names are alike when their given names are close ("Elias il Giovane" and "Elias la
// Rossa", "Vecchia Elara" and "Elara del Pozzo", "Ombra" and "Ombroso", "Elia" and "Elias"); a
// shared family or place name ("Isolde del Riflesso", "Lyra del Riflesso") is fine.
const NAME_FILLER = new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'l', 'del', 'della', 'dello', 'dei', 'degli', 'delle', 'dal', 'dalla', 'dai', 'di', 'da', 'de', 'd', 'e', 'giovane', 'vecchio', 'vecchia', 'rosso', 'rossa', 'sotto', 'sopra', 'pozzo', 'mulino', 'collina', 'piccolo', 'piccola']);

function nameWords(name: string): string[] {
  const all = name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const core = all.filter((w) => !NAME_FILLER.has(w));
  return core.length ? core : all;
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

function closeWords(a: string, b: string): boolean {
  if (a === b) return true;
  const short = Math.min(a.length, b.length);
  let prefix = 0;
  while (prefix < short && a[prefix] === b[prefix]) prefix++;
  return prefix >= 4 || distance(a, b) <= (short <= 5 ? 1 : 2);
}

/** True when two names would be mistaken for each other. */
export function similarNames(a: string, b: string): boolean {
  const [x] = nameWords(a);
  const [y] = nameWords(b);
  return !!x && !!y && closeWords(x, y);
}

const NAME_POOL: Record<Species, Record<Gender, string[]>> = {
  person: {
    female: ['Adelina', 'Brunella', 'Clelia', 'Dorotea', 'Elvira', 'Filomena', 'Giuditta', 'Irene', 'Lucrezia', 'Nives', 'Ornella', 'Petronilla', 'Quirina', 'Rosalba', 'Serafina', 'Teodora', 'Ursula', 'Violante', 'Zelinda', 'Albina', 'Benedetta', 'Costanza', 'Dafne', 'Ersilia', 'Fosca', 'Gisella', 'Ippolita', 'Letizia', 'Marianna', 'Noemi'],
    male: ['Adelmo', 'Baldo', 'Cosimo', 'Damiano', 'Ermanno', 'Fulvio', 'Gerardo', 'Ivo', 'Leandro', 'Manfredi', 'Nestore', 'Oreste', 'Pasquale', 'Quinto', 'Raniero', 'Settimio', 'Teobaldo', 'Umberto', 'Vitale', 'Zeno', 'Amedeo', 'Bonifacio', 'Clemente', 'Donato', 'Egidio', 'Folco', 'Gaspare', 'Lazzaro', 'Matteo', 'Ottavio'],
  },
  animal: {
    female: ['Briciola', 'Cannella', 'Fuliggine', 'Lucciola', 'Mora', 'Nocciola', 'Pepita', 'Stella', 'Zucca', 'Perla', 'Ruggine', 'Viola'],
    male: ['Baffo', 'Carbone', 'Fumo', 'Gomitolo', 'Lampo', 'Pepe', 'Tizzone', 'Bricco', 'Ciuffo', 'Pallino', 'Tobia', 'Zenzero'],
  },
};

/**
 * A name unlike every name taken, from the pool (deterministic for a seed); undefined when the pool has none left. The kernel never coins a name
 * of syllables any more (T662, ADR-0346): who has no name of their own is not born, or keeps the one they had.
 */
export function freshName(specie: Species, genere: Gender, taken: string[], seed: string): string | undefined {
  const free = (n: string) => !taken.some((t) => similarNames(t, n));
  const pool = NAME_POOL[specie][genere];
  const h = hashStr(seed);
  for (let i = 0; i < pool.length; i++) if (free(pool[(h + i) % pool.length])) return pool[(h + i) % pool.length];
  return undefined;
}

const MALE_IN_A = /^(luca|andrea|elia|barnaba|nicola|mattia|tobia|enea|battista|geremia|isaia|giona|zaccaria|evangelista)$/;

/** A gender for someone who has none written: the name, the job, the words they are called by. */
export function guessGender(p: Pick<Individual, 'name' | 'job' | 'family'>): Gender {
  const first = nameWords(p.name)[0] ?? '';
  if (MALE_IN_A.test(first)) return 'male';
  if (/a$/.test(first)) return 'female';
  if (/o$/.test(first)) return 'male';
  const job = (p.job ?? '').toLowerCase().split(/\s+/)[0] ?? '';
  if (/(trice|essa|iera|aia|ina)$/.test(job)) return 'female';
  if (/(tore|iere|aio|ino|o)$/.test(job)) return 'male';
  let f = 0;
  let m = 0;
  for (const r of p.family ?? []) {
    const w = r.bond.toLowerCase().split(/\s+/)[0];
    const k = kindOf(r);
    if (k.m === k.f) continue;
    if (w === k.f) f++;
    else if (w === k.m) m++;
  }
  return f > m ? 'female' : 'male';
}

export interface SocietyRepair {
  people: People;
  /** What was wrong (and is now right), one line each: empty when the society is coherent. */
  fixes: string[];
  /** Names given to people whose name was too like an older one's: [old, new]. */
  renames: Array<[string, string]>;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Replaces a full name in a text, but not when it is the start of a longer one ("Elia" in "Elia delle Rive"). */
export function renameIn(text: string, from: string, to: string): string {
  return text.replace(new RegExp(`(?<![\\p{L}])${escapeRe(from)}(?![\\p{L}]| (il|la|lo|del|della|dello|dei|delle|di|dal|dalla|da)\\b)`, 'gu'), to);
}

function renameDeep<T>(value: T, from: string, to: string): T {
  if (typeof value === 'string') return renameIn(value, from, to) as T;
  if (Array.isArray(value)) return value.map((v) => renameDeep(v, from, to)) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, renameDeep(v, from, to)])) as T;
  return value;
}

/** Renames people in another file of the universe (plots name them). */
export function applyRenames<T>(value: T, renames: Array<[string, string]>): T {
  return renames.reduce((v, [from, to]) => renameDeep(v, from, to), value);
}

/**
 * Makes the society coherent: everyone has a species (from their type) and a gender; names are not
 * alike (later namesakes get a new name, everywhere); relations point to someone, are possible
 * between these two species, agree with the gender and exist on both sides (the first one said
 * wins); an animal has at most one owner and does an animal's job. The fixes are the validator's report.
 */
export function repairSociety(people: People, speciesOf: (tipo: string) => Species | undefined = () => undefined): SocietyRepair {
  const fixes: string[] = [];
  const renames: Array<[string, string]> = [];
  let persone: Individual[] = people.people.map((p) => ({ ...p, family: (p.family ?? []).map((r) => ({ ...r })) }));
  // Species and gender.
  for (const p of persone) {
    const sp = speciesOf(p.kind) ?? p.species ?? 'person';
    if (p.species !== sp) fixes.push(`${p.name}: specie ${italianName('specie', sp)}`);
    p.species = sp;
    if (p.gender !== 'male' && p.gender !== 'female') {
      p.gender = guessGender(p);
      fixes.push(`${p.name}: genere ${italianName('specie', p.gender)}`);
    }
  }
  // Names: the first one keeps it.
  const taken: string[] = ['Viandante'];
  for (let i = 0; i < persone.length; i++) {
    const p = persone[i];
    if (taken.some((t) => similarNames(t, p.name))) {
      const old = p.name;
      const nuovo = freshName(p.species!, p.gender!, [...taken, ...persone.map((x) => x.name)], p.origin ?? old);
      // No name left in the pool (T662: none is coined): they keep theirs, the namesake of someone before them.
      if (!nuovo) {
        taken.push(p.name);
        continue;
      }
      renames.push([old, nuovo]);
      fixes.push(`${old} → ${nuovo}: nome troppo simile a un altro`);
      // An exact namesake: only their own record speaks of them (the others mean the first one).
      if (persone.some((x) => x !== p && x.name === old)) persone[i] = renameDeep(p, old, nuovo);
      else persone = persone.map((x) => renameDeep(x, old, nuovo));
      persone[i].name = nuovo;
    }
    taken.push(persone[i].name);
  }
  const byName = new Map<string, Individual>();
  for (const p of persone) if (!byName.has(p.name.toLowerCase())) byName.set(p.name.toLowerCase(), p);
  // Relations, as pairs: the first said is the truth, the other side follows.
  interface Edge { a: Individual; b: Individual; ab: Kind; ba?: Kind }
  const edges = new Map<string, Edge>();
  const own = new Map<Individual, Array<Edge | Relation>>(persone.map((p) => [p, []]));
  const said = (p: Individual, r: Relation, k: Kind, to: string) => {
    if (wordOf(k, p.gender) !== r.bond) fixes.push(`${p.name}: ${r.bond} di ${to} → ${wordOf(k, p.gender)}`);
  };
  for (const p of persone) {
    for (const r of p.family) {
      if (wandererOf(r)) {
        // A bond with a wanderer is theirs as they said it; its kind, when it did not say one, from the word (T310b).
        own.get(p)!.push(r.kind !== undefined && KIND.has(r.kind) ? r : { ...r, kind: kindOf(r).id });
        continue;
      }
      const q = byName.get(r.name.toLowerCase());
      if (q === p) {
        fixes.push(`${p.name}: legame con se stesso`);
        continue;
      }
      const k = fitKind(kindOf(r), p.species!, q?.species);
      if (!q) {
        // Someone named, not met yet.
        if (own.get(p)!.some((x) => !('a' in x) && x.name.toLowerCase() === r.name.toLowerCase())) continue;
        said(p, r, k, r.name);
        own.get(p)!.push({ name: r.name, bond: wordOf(k, p.gender), kind: k.id });
        continue;
      }
      const key = [p.name, q.name].sort().join('\u0000');
      const e = edges.get(key);
      if (!e) {
        const edge: Edge = { a: p, b: q, ab: k };
        edges.set(key, edge);
        own.get(p)!.push(edge);
        own.get(q)!.push(edge);
        said(p, r, k, q.name);
      } else if (e.a === p || e.ba) {
        fixes.push(`${p.name}: un secondo legame con ${q.name}`);
      } else if (e.ab.back.includes(k.id) && allowed(k, p.species!, q.species)) {
        // The other side, said by the second one: kept if it agrees.
        e.ba = k;
        said(p, r, k, q.name);
      } else {
        e.ba = backOf(e.ab, q.species!, p.species!);
        fixes.push(`${p.name}: ${r.bond} di ${q.name} non torna con ${wordOf(e.ab, q.gender)} di ${p.name} → ${wordOf(e.ba, p.gender)}`);
      }
    }
  }
  for (const e of edges.values()) {
    if (e.ba) continue;
    e.ba = backOf(e.ab, e.a.species!, e.b.species!);
    fixes.push(`${e.b.name}: manca ${wordOf(e.ba, e.b.gender)} di ${e.a.name}`);
  }
  // An animal has one owner: the first.
  const owned = new Set<Individual>();
  for (const e of edges.values()) {
    const animal = e.ab.id === 'owner' && e.b.species === 'animal' ? e.b : e.ba!.id === 'owner' && e.a.species === 'animal' ? e.a : undefined;
    if (!animal) continue;
    if (owned.has(animal)) {
      e.ab = e.ba = KIND.get('friend')!;
      fixes.push(`${animal.name}: un solo padrone (${e.a === animal ? e.b.name : e.a.name} diventa amico)`);
    } else owned.add(animal);
  }
  // One father and one mother, one spouse, and spouses are not children of the same parent.
  const parents = new Map<Individual, Individual[]>();
  const spouse = new Map<Individual, Individual>();
  const parentsOf = (p: Individual) => parents.get(p) ?? [];
  for (const e of edges.values()) {
    const [parent, child] = e.ab.id === 'parent' ? [e.a, e.b] : e.ba!.id === 'parent' ? [e.b, e.a] : [];
    let wrong = '';
    if (parent && child) {
      const s = spouse.get(child);
      if (parentsOf(child).some((x) => x.gender === parent.gender)) wrong = `${child.name}: ha già ${parent.gender === 'female' ? 'una madre' : 'un padre'} (non ${parent.name})`;
      else if (s && (s === parent || parentsOf(s).includes(parent))) wrong = `${child.name}: ${parent.name} è già genitore del suo coniuge`;
      else parents.set(child, [...parentsOf(child), parent]);
    } else if (e.ab.id === 'spouse') {
      if (spouse.has(e.a) || spouse.has(e.b)) wrong = `${e.a.name} e ${e.b.name}: uno dei due è già sposato`;
      else if (parentsOf(e.a).some((x) => parentsOf(e.b).includes(x))) wrong = `${e.a.name} e ${e.b.name}: hanno un genitore in comune`;
      else spouse.set(e.a, e.b).set(e.b, e.a);
    }
    if (!wrong) continue;
    e.ab = e.ba = KIND.get('acquaintance')!;
    fixes.push(`${wrong} → conoscenti`);
  }
  for (const p of persone) {
    p.family = own.get(p)!.map((x) => ('a' in x ? { name: x.a === p ? x.b.name : x.a.name, bond: wordOf(x.a === p ? x.ab : x.ba!, p.gender), kind: (x.a === p ? x.ab : x.ba!).id } : x));
  }
  // An animal does what animals of its kind do, not a person's job.
  const words = (s: string) => s.toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length >= 4);
  for (const p of persone) {
    if (p.species !== 'animal') continue;
    const kin = persone.filter((x) => x !== p && x.kind === p.kind && x.species === 'animal');
    const mine = words(p.job ?? '');
    if (!kin.length || kin.some((x) => words(x.job ?? '').some((w) => mine.includes(w)))) continue;
    const counts = new Map<string, number>();
    for (const x of kin) counts.set(x.job, (counts.get(x.job) ?? 0) + 1);
    const best = [...counts].sort((x, y) => y[1] - x[1])[0][0];
    fixes.push(`${p.name}: ${p.job} → ${best}`);
    p.job = best;
  }
  // Named, not met: what they are to whoever named them.
  const attesi: People['expected'] = [];
  for (const p of persone) {
    for (const r of p.family) {
      if (wandererOf(r) || byName.has(r.name.toLowerCase()) || attesi.some((a) => a.name.toLowerCase() === r.name.toLowerCase())) continue;
      attesi.push({ name: r.name, bond: reverseRelation(r, undefined, p.species, p.species), kind: reverseKind(r, p.species, p.species), of: p.name });
    }
  }
  return { people: { people: persone, expected: attesi.slice(-60), ...withReserve(people) }, fixes, renames };
}

/** The validator of the society: what is wrong in it (nothing, when it is coherent). */
export function checkSociety(people: People, speciesOf?: (tipo: string) => Species | undefined): string[] {
  return repairSociety(people, speciesOf).fixes;
}

/** Adds an individual; the society is then made coherent (the other side of each relation, the awaited ones). */
export function addIndividual(people: People, p: Individual, speciesOf?: (tipo: string) => Species | undefined): People {
  const persone = [...people.people.filter((x) => x.name !== p.name), p].slice(-200);
  return repairSociety({ people: persone, expected: people.expected, ...withReserve(people) }, speciesOf).people;
}

/** What the society looks like, for the Narrator creating someone new. */
export function societySummary(people: People, n = 16): string {
  // For the Council's prompts (English since T310): the names, trades and bonds are the world's words.
  const who = (p: Individual) => (p.species === 'animal' ? `animal${p.gender ? `, ${p.gender}` : ''}` : p.gender === 'female' ? 'woman' : p.gender === 'male' ? 'man' : '');
  const lines = people.people.slice(-n).map((p) => `- ${p.name}, ${p.job}${who(p) ? ` — ${who(p)}` : ''}${p.place ? ` (${p.place})` : ''}${p.family.length ? `; ${p.family.map((r) => `${r.bond} of ${r.name}`).join(', ')}` : ''}`);
  const waiting = people.expected.slice(-10).map((a) => `- ${a.name} (${a.bond} of ${a.of})`);
  return [lines.length ? `People already known:\n${lines.join('\n')}` : 'Nobody has been met yet.', waiting.length ? `Named but never met (you could be one of them, if the kind fits):\n${waiting.join('\n')}` : ''].filter(Boolean).join('\n\n');
}

/** The part of the day, from the kernel's clock (same phase as daylight). */
export function dayPhase(time: number, daySeconds: number): DayPhase {
  const phase = (time / daySeconds + 0.12) % 1;
  // daylight peaks at 0.25; night is centred on 0.75.
  if (phase < 0.12 || phase >= 0.96) return 'morning';
  if (phase < 0.42) return 'day';
  if (phase < 0.58) return 'evening';
  return 'night';
}

/** A sensible routine when the Narrator gave none. */
export function defaultRoutine(job: string): RoutineStep[] {
  return [
    { when: 'morning', does: 'si prepara per la giornata', where: 'home', activity: 'eat' },
    { when: 'day', does: job ? `lavora come ${job}` : 'lavora', where: 'work', activity: inferActivity(job || 'lavora', 'work') },
    { when: 'evening', does: 'chiacchiera in piazza', where: 'square', activity: 'chat' },
    { when: 'night', does: 'dorme', where: 'home', activity: 'sleep' },
  ];
}

/** What an individual is to a wanderer, if anything (T34; here since T327: a fact of the people, the wanderer is only an id). */
export function bondWith(p: { family?: Array<{ name: string; bond: string; wanderer?: string }>; wandererBond?: string }, id: string): string | undefined {
  const r = (p.family ?? []).find((f) => wandererOf(f) === id);
  return r?.bond ?? (id === SOLO ? p.wandererBond : undefined);
}

/** The memories an individual brings to a talk with a wanderer: theirs together and those of the others in the world, not of other wanderers. */
export function memoriesFor<T extends { with?: string; wanderer?: string }>(list: T[] | undefined, id: string): T[] {
  return (list ?? []).filter((m) => {
    const w = wandererOf(m);
    return !w || w === id;
  });
}
