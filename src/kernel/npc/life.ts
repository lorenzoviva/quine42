// The long lives of the people as data (T245i, ADR-0343; docs/design/comportamento-npc.md, section 8): the calendar of the kernel and what
// it decides with no call (betrothals, weddings, births, moves, a new trade, a natural death, a friendship or a rivalry between colleagues),
// the neighbours and the colleagues derived from the facts the graph of the world has (where one lives, what one does, the team of a
// venture), the lines of a chronicle, and the checks of a reflection (`npc.reflect`). Pure: no state, no call to the models, no import of
// the behaviour of `npc/`. The behaviour that carries it out is `npc/lifetimes.ts`.

import { metaBreak } from '../fourthwall';
import { hashStr } from '../rng';
import { fillTemplate, hasAnyWord, hasStem, SEED_SOCIETY, type GenderedText, type SocietyData } from '../societydata';
import { matchJob, normalTrade, type JobProgram } from './jobs';
import {
  alive,
  defaultRoutine,
  freshName,
  guessGender,
  inferActivity,
  MAX_OPINIONS,
  readOpinions,
  relationKind,
  TRAITS,
  traitsOf,
  withReserve,
  type Gender,
  type Individual,
  type Opinion,
  type People,
  type RoutineStep,
  type Traits,
} from './society';
import type { Venture } from './ventures';

/** The calendar's file (T245i): the last day it lived, since when the bonds it watches hold, the events of late. Written by the kernel only. */
export const LIFE_FILE = 'world/life.json';

export const LIFE_KINDS = ['betrothal', 'wedding', 'birth', 'move', 'trade', 'death', 'bond'] as const;
export type LifeKind = (typeof LIFE_KINDS)[number];

/** An event of a life: the day, what, who (the first is who it happens to), what the world says of it; the new trade, the child, the home. */
export interface LifeEvent {
  day: number;
  kind: LifeKind;
  who: string[];
  text: string;
  /** The trade taken, the child born, whom one moved in with, `friend` or `rival`. */
  to?: string;
  /** The place it happened in (its name). */
  place?: string;
  /** What the Narrator told of it (`npc.life`), when the knob let it. */
  tale?: string;
}

/** In-memory metadata attached to events constructed by `calendarDay`, so `applyLifeEvent` and `chronicleLine` never read `e.text` as data (T790) while keeping `world/life.json` unchanged on disk. */
interface EventMeta {
  gender?: Gender;
  jobless?: boolean;
}
const EVENT_META = new WeakMap<LifeEvent, EventMeta>();

export interface LifeState {
  /** The last day of the world the calendar lived (-1: none). */
  day: number;
  /** Since which day a pair (or a mark) holds: `betrothed|A|B`, `spouse|A|B`, `colleague|A|B`, `birth|A|B` (the last child), `bond|A` (the last bond made). */
  since: Record<string, number>;
  /** The latest events, at most `LIFE_EVENTS_KEPT`. */
  events: LifeEvent[];
}

export const LIFE_EVENTS_KEPT = 60;

export function readLife(text: string | undefined): LifeState | undefined {
  if (!text) return undefined;
  try {
    const raw = JSON.parse(text);
    if (!raw || typeof raw !== 'object') return undefined;
    const since: Record<string, number> = {};
    for (const [k, v] of Object.entries(raw.since ?? {})) if (typeof v === 'number' && Number.isFinite(v)) since[k.slice(0, 200)] = Math.floor(v);
    const events = (Array.isArray(raw.events) ? raw.events : [])
      .filter((e: unknown): e is Record<string, unknown> => !!e && typeof e === 'object' && (LIFE_KINDS as readonly string[]).includes(String((e as Record<string, unknown>).kind)))
      .map((e: Record<string, unknown>) => ({
        day: Math.max(0, Math.floor(Number(e.day) || 0)),
        kind: e.kind as LifeKind,
        who: (Array.isArray(e.who) ? e.who : []).map(String).slice(0, 4),
        text: String(e.text ?? '').slice(0, 200),
        ...(typeof e.to === 'string' ? { to: e.to.slice(0, 60) } : {}),
        ...(typeof e.place === 'string' ? { place: e.place.slice(0, 80) } : {}),
        ...(typeof e.tale === 'string' ? { tale: e.tale.slice(0, 400) } : {}),
      }))
      .slice(-LIFE_EVENTS_KEPT);
    const day = Number(raw.day);
    return { day: Number.isFinite(day) ? Math.floor(day) : -1, since, events };
  } catch {
    return undefined;
  }
}

export function writeLife(s: LifeState): string {
  return JSON.stringify({ day: s.day, since: s.since, events: s.events.slice(-LIFE_EVENTS_KEPT) }, null, 2) + '\n';
}

// --- Who is who to whom, derived ---------------------------------------------------------------------

/** A child, a grown-up or an old one, from the words of their age and trade (`world.society`). */
export function lifeStage(p: { age?: string; job?: string }, society: SocietyData = SEED_SOCIETY): 'child' | 'adult' | 'old' {
  const t = `${p.age ?? ''} ${p.job ?? ''}`;
  const stages = society.words.life.stages;
  if (hasStem(t, stages.child)) return 'child';
  if (hasStem(t, stages.old) || hasAnyWord(t, society.oldWordSet)) return 'old';
  return 'adult';
}

/** Whether a trade string denotes someone without work (`world.society`). */
export const isJobless = (job: string | undefined, society: SocietyData = SEED_SOCIETY): boolean => !!job && hasStem(job, society.words.life.stages.jobless);

/** Whether an age string denotes someone young (`world.society`). */
export const isYoung = (age: string | undefined, society: SocietyData = SEED_SOCIETY): boolean => !!age && hasStem(age, society.words.life.stages.young);

/** The place of an individual as a chunk key (`cx,cy`): their origin's, or where the master or a birth awaits them. */
export function chunkOf(p: Pick<Individual, 'origin' | 'declared'>): string | undefined {
  if (p.origin && /^-?\d+,-?\d+#/.test(p.origin)) return p.origin.slice(0, p.origin.indexOf('#'));
  return p.declared?.at ? `${p.declared.at[0]},${p.declared.at[1]}` : undefined;
}

const living = (people: readonly Individual[]) => people.filter((p) => alive(p) && (p.species ?? 'person') === 'person');

/**
 * The neighbours of an individual (T245i): the living people of their place, as the graph says it (`abita` the same place), the nearest
 * first by the order of the registry. Derived, never written: who moves has other neighbours.
 */
export function neighboursOf(people: readonly Individual[], name: string): string[] {
  const me = people.find((p) => p.name === name);
  if (!me?.place) return [];
  return living(people).filter((p) => p !== me && p.place === me.place).map((p) => p.name);
}

/** One trade said by a man or a woman (contadino, contadina): the words without their last vowel (`world.society`). */
export function tradeStem(job: string, society: SocietyData = SEED_SOCIETY): string {
  const base = normalTrade(job, society);
  const vowels = society.words.names.gender.tradeStemVowels;
  if (!vowels.length) return base;
  const set = new Set(vowels);
  let out = '';
  for (let i = 0; i < base.length; i++) {
    const ch = base[i];
    const next = base[i + 1];
    if (set.has(ch) && (next === undefined || next === 's')) continue;
    out += ch;
  }
  return out;
}

/**
 * The colleagues of an individual (T245i): who does the same trade in the same place (the graph's `lavora` the same place, the same trade),
 * and who is in the team of the same venture still open. Derived, never written.
 */
export function colleaguesOf(people: readonly Individual[], name: string, ventures: readonly Venture[] = [], society: SocietyData = SEED_SOCIETY): string[] {
  const me = people.find((p) => p.name === name);
  if (!me || !alive(me)) return [];
  const trade = tradeStem(me.job ?? '', society);
  const out = new Set<string>();
  if (me.place && trade && lifeStage(me, society) !== 'child') for (const p of living(people)) if (p !== me && p.place === me.place && tradeStem(p.job ?? '', society) === trade) out.add(p.name);
  for (const v of ventures) {
    if (v.state === 'finished' || !v.team.some((m) => m.name === name)) continue;
    for (const m of v.team) if (m.name !== name && people.some((p) => p.name === m.name && alive(p))) out.add(m.name);
  }
  return [...out];
}

/** The key of a pair, the same whoever is said first. */
export const pairKey = (kind: string, a: string, b: string): string => `${kind}|${[a, b].sort().join('|')}`;

/** The bond of `a` to `b` in the registry (its kind), if any. */
const bondKind = (a: Individual, b: string, society: SocietyData): string | undefined => {
  const r = a.family.find((f) => !f.wanderer && f.name === b);
  return r ? relationKind(r, society) : undefined;
};

/** Bound to a wanderer as betrothed or spouse: that is the wanderer's life, the calendar does not touch it. */
const wandererBound = (p: Individual, society: SocietyData) => p.family.some((f) => f.wanderer && ['spouse', 'betrothed'].includes(relationKind(f, society)));
const partnerOf = (p: Individual, kind: 'spouse' | 'betrothed', society: SocietyData) => p.family.find((f) => !f.wanderer && relationKind(f, society) === kind)?.name;

// --- The calendar -----------------------------------------------------------------------------------

/** How long a bond lasts before the next step (days of the world), and how far apart the steps of one life are (from `world.society`). */
export const LIFE_DAYS = SEED_SOCIETY.life.days;
/** The children a couple has at most (from `world.society`). */
export const MAX_CHILDREN = SEED_SOCIETY.life.maxChildren;
/** The chance a day of each event (from `world.society`). */
export const LIFE_CHANCE: Record<LifeKind, number> = SEED_SOCIETY.life.chance;

export interface CalendarWorld {
  people: readonly Individual[];
  life: LifeState;
  /** The day being lived. */
  day: number;
  seed: number;
  ventures?: readonly Venture[];
  /** The programs of the trades: a trade taken is one of them. */
  programs?: readonly JobProgram[];
  /** A wanderer sees them now (their body is in sight): nothing happens to them today. */
  watched?: (name: string) => boolean;
  /** In an open plot: no death, no move (the plot needs them where they are). */
  busy?: ReadonlySet<string>;
  /** Taken from the world (their origin consumed): as if dead. */
  gone?: (p: Individual) => boolean;
  /** The species of an individual by their kind (the kernel's, from the archetype); else what the registry says. */
  speciesOf?: (p: Individual) => 'person' | 'animal' | undefined;
  /** The active tables of `world.society` (defaults to the bundled seed). */
  society?: SocietyData;
}

export interface LifeCandidate {
  /** Short stable key within the day (`c1`, `c2`, ...): also valid as a `council.ask("choose")` option key. */
  id: string;
  kind: LifeKind;
  who: string[];
  chance: number;
  /** Exact deterministic draw in [0, 1) from the universe seed and the day. */
  draw: number;
  /** Whether `draw < chance` (exact kernel verdict). */
  pass: boolean;
  to?: string;
  place?: string;
  chunk?: string;
}

export interface DayLifeCandidates {
  since: Record<string, number>;
  /** All unwatched, describable candidates of the day, ordered by `society.life.order`. */
  candidates: LifeCandidate[];
  /** The candidate the kernel would choose by itself (first with `pass === true`), if any. */
  defaultId?: string;
}

interface Candidate {
  kind: LifeKind;
  who: string[];
  chance: number;
  to?: string;
}

/** A draw of the seed, the day and a key, in 0..1 (the hash mixed again: the keys differ in a few characters). */
const draw = (seed: number, day: number, key: string) => {
  let h = hashStr(`${seed}|${day}|${key}`);
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 0xffffffff;
};
const female = (p: Individual) => p.gender === 'female';
const gendered = (g: Gender | undefined, t: GenderedText): string => (g === 'female' ? t.f : t.m);

/**
 * The trades a place asks for, as the world says them: of the programs someone of the universe works by (a trade of this world, not every name
 * a program has), those nobody of the place does, the roles of its open ventures first; the word is that of who does it elsewhere, said for a
 * man or a woman when the program has both.
 */
export function wantedTrades(people: readonly Individual[], chunk: string | undefined, place: string | undefined, ventures: readonly Venture[], programs: readonly JobProgram[], seed: number, gender?: Gender, society: SocietyData = SEED_SOCIETY): Array<{ program: JobProgram; word: string }> {
  if (!programs.length) return [];
  const alivePeople = living(people);
  const done = new Set(alivePeople.filter((p) => p.place === place).map((p) => matchJob(p.job, programs, society)?.id).filter(Boolean));
  const words = new Map<string, string>();
  for (const p of alivePeople) {
    const g = matchJob(p.job, programs, society);
    // The word of the program that took them («eremita» of «eremita e osservatore delle rune»), else their trade as it is.
    const said = normalTrade(p.job, society);
    if (g && !words.has(g.id)) words.set(g.id, g.names.find((n) => said.split(' ').includes(n)) ?? said);
  }
  const asked = new Set(ventures.filter((v) => v.chunk === chunk && v.state !== 'finished').flatMap((v) => v.roles.map((r) => r.job)));
  const open = programs.filter((p) => words.has(p.id) && !done.has(p.id)).sort((a, b) => Number(asked.has(b.id)) - Number(asked.has(a.id)) || hashStr(`${seed}|${place}|${a.id}`) - hashStr(`${seed}|${place}|${b.id}`));
  const femEnd = society.words.names.gender.femaleTradeEnd;
  return open.map((program) => {
    const word = words.get(program.id)!;
    const same = program.names.filter((n) => tradeStem(n, society) === tradeStem(word, society));
    const fit = femEnd ? (same.find((n) => (gender === 'female' ? n.endsWith(femEnd) : !n.endsWith(femEnd))) ?? word) : word;
    return { program, word: fit };
  });
}

/**
 * Computes the marks and every unwatched, valid candidate of a day of the calendar (T792, ADR-0429), ordered by `society.life.order`,
 * together with the exact deterministic draw and the kernel's default choice (first with `pass === true`). Pure: no state, no call.
 */
export function calendarCandidates(w: CalendarWorld): DayLifeCandidates {
  const { day, seed } = w;
  const soc = w.society ?? SEED_SOCIETY;
  const daysCfg = soc.life.days;
  const chanceCfg = soc.life.chance;
  const gone = w.gone ?? (() => false);
  const people = w.people.filter((p) => alive(p) && !gone(p));
  const persons = people.filter((p) => (w.speciesOf?.(p) ?? p.species ?? 'person') === 'person');
  const byName = new Map(persons.map((p) => [p.name, p]));
  const ventures = w.ventures ?? [];
  const programs = w.programs ?? [];
  // The marks: the pairs that hold now keep their day, the new ones take today, the gone ones go; the marks of a birth and of a bond stay a year.
  const since: Record<string, number> = {};
  const keep = (k: string) => (since[k] = w.life.since[k] ?? day);
  for (const p of persons) {
    for (const kind of ['betrothed', 'spouse'] as const) {
      const q = partnerOf(p, kind, soc);
      if (q && byName.has(q)) keep(pairKey(kind, p.name, q));
    }
    for (const q of colleaguesOf(persons, p.name, ventures, soc)) if (byName.has(q)) keep(pairKey('colleague', p.name, q));
  }
  for (const [k, v] of Object.entries(w.life.since)) if ((k.startsWith('birth|') || k.startsWith('bond|')) && day - v < 365) since[k] = v;
  const lasted = (k: string, days: number) => since[k] !== undefined && day - since[k] >= days;
  const watched = (n: string) => !!w.watched?.(n);
  const busy = (n: string) => !!w.busy?.has(n);
  const traits = (p: Individual) => traitsOf(p, seed);
  const out: Candidate[] = [];
  const seen = new Set<string>();
  for (const a of persons) {
    if (wandererBound(a, soc)) continue;
    // A wedding: a betrothal that lasted.
    const fiance = partnerOf(a, 'betrothed', soc);
    const b = fiance ? byName.get(fiance) : undefined;
    if (b && !wandererBound(b, soc) && !seen.has(pairKey('w', a.name, b.name)) && lasted(pairKey('betrothed', a.name, b.name), daysCfg.betrothed)) {
      seen.add(pairKey('w', a.name, b.name));
      out.push({ kind: 'wedding', who: [a.name, b.name].sort(), chance: chanceCfg.wedding * (1 + (traits(a).loyalty + traits(b).loyalty) / 4) });
    }
    const spouseName = partnerOf(a, 'spouse', soc);
    const s = spouseName ? byName.get(spouseName) : undefined;
    if (s && !wandererBound(s, soc) && !seen.has(pairKey('s', a.name, s.name))) {
      seen.add(pairKey('s', a.name, s.name));
      // A move: spouses who do not live together. Who moves is who has fewer of their own in their place (then the seed).
      const together = a.livesWith === s.name || s.livesWith === a.name;
      if (!together) {
        const roots = (p: Individual) => p.family.filter((f) => !f.wanderer && byName.get(f.name)?.place === p.place).length;
        const [mover, host] = roots(a) !== roots(s) ? (roots(a) < roots(s) ? [a, s] : [s, a]) : draw(seed, 0, pairKey('m', a.name, s.name)) < 0.5 ? [a, s] : [s, a];
        if (!busy(mover.name) && (mover.place === host.place || chunkOf(host))) out.push({ kind: 'move', who: [mover.name, host.name], chance: chanceCfg.move, to: host.name });
      }
      // A child: a married couple of a man and a woman, neither a child nor old, a while after the wedding and after the last child.
      const children = persons.filter((c) => bondKind(c, a.name, soc) === 'child' && bondKind(c, s.name, soc) === 'child').length;
      if (a.gender !== s.gender && a.gender && s.gender && lifeStage(a, soc) === 'adult' && lifeStage(s, soc) === 'adult' && children < soc.life.maxChildren && lasted(pairKey('spouse', a.name, s.name), daysCfg.married) && !(since[pairKey('birth', a.name, s.name)] !== undefined && day - since[pairKey('birth', a.name, s.name)] < daysCfg.birthGap)) {
        const mother = female(a) ? a : s;
        if (chunkOf(mother)) out.push({ kind: 'birth', who: [mother.name, (mother === a ? s : a).name], chance: chanceCfg.birth });
      }
    }
    // A natural death: an old one, not in an open plot.
    if (lifeStage(a, soc) === 'old' && !busy(a.name)) out.push({ kind: 'death', who: [a.name], chance: chanceCfg.death });
  }
  // A new trade: of those without work (their words say it, or young and with a trade the world does not know how to do), one of the day
  // takes a trade their place asks for. A grown-up with a trade of their own keeps it, program or not: it is who they are.
  const idle = programs.length ? persons.filter((a) => lifeStage(a, soc) === 'adult' && !wandererBound(a, soc) && !matchJob(a.job, programs, soc) && (isJobless(a.job, soc) || isYoung(a.age, soc))) : [];
  if (idle.length) {
    const a = idle[Math.floor(draw(seed, day, 'idle') * idle.length) % idle.length];
    const wanted = wantedTrades(persons, chunkOf(a), a.place, ventures, programs, seed, a.gender, soc)[0];
    const t = traits(a);
    if (wanted) out.push({ kind: 'trade', who: [a.name], chance: chanceCfg.trade * (1 + Math.max(0, t.curiosity) + Math.max(0, t.openness)), to: wanted.word });
  }
  // A betrothal: of all the free grown-ups who live or work side by side and are nothing to each other, one pair of the day.
  const free = persons.filter((p) => lifeStage(p, soc) === 'adult' && !wandererBound(p, soc) && !partnerOf(p, 'spouse', soc) && !partnerOf(p, 'betrothed', soc));
  const pairs: Array<[Individual, Individual]> = [];
  for (let i = 0; i < free.length; i++)
    for (let j = i + 1; j < free.length; j++) {
      const [a, b] = [free[i], free[j]];
      if (a.place && a.place === b.place && !bondKind(a, b.name, soc) && !bondKind(b, a.name, soc)) pairs.push([a, b]);
    }
  if (pairs.length) {
    const [a, b] = pairs[Math.floor(draw(seed, day, 'pair') * pairs.length) % pairs.length];
    const open = (traits(a).openness + traits(b).openness) / 2;
    out.push({ kind: 'betrothal', who: [a.name, b.name].sort(), chance: chanceCfg.betrothal * (1 + open / 2) });
  }
  // A bond: colleagues of three weeks who are nothing to each other become friends or rivals, by their character; one new bond a month a person.
  const bonds: Array<[Individual, Individual]> = [];
  for (const [k] of Object.entries(since)) {
    if (!k.startsWith('colleague|') || !lasted(k, daysCfg.colleagues)) continue;
    const [, x, y] = k.split('|');
    const [a, b] = [byName.get(x), byName.get(y)];
    if (!a || !b || bondKind(a, b.name, soc) || bondKind(b, a.name, soc) || lifeStage(a, soc) === 'child' || lifeStage(b, soc) === 'child') continue;
    if ([a, b].some((p) => since[`bond|${p.name}`] !== undefined && day - since[`bond|${p.name}`] < daysCfg.bondGap)) continue;
    bonds.push([a, b]);
  }
  if (bonds.length) {
    const [a, b] = bonds[Math.floor(draw(seed, day, 'bond') * bonds.length) % bonds.length];
    const [ta, tb] = [traits(a), traits(b)];
    const sour = (ta.temper + tb.temper + ta.distrust + tb.distrust - ta.openness - tb.openness - ta.loyalty - tb.loyalty) / 4;
    out.push({ kind: 'bond', who: [a.name, b.name].sort(), chance: chanceCfg.bond, to: sour > soc.life.rivalThreshold ? 'rival' : 'friend' });
  }
  const candidates: LifeCandidate[] = [];
  let defaultId: string | undefined;
  let seq = 0;
  for (const kind of soc.life.order) {
    for (const c of out.filter((x) => x.kind === kind)) {
      if (c.who.some(watched) || (c.to && kind === 'move' && watched(c.to))) continue;
      // Verify a birth still has a fresh name before offering it as a candidate.
      if (kind === 'birth' && !describe(c, day, seed, w.people, byName, soc)) continue;
      const d = draw(seed, day, `${kind}|${c.who.join('|')}`);
      const pass = d < c.chance;
      const subject = byName.get(c.who[0]);
      const id = `c${++seq}`;
      const chunk = subject ? chunkOf(subject) : undefined;
      candidates.push({
        id,
        kind: c.kind,
        who: c.who,
        chance: c.chance,
        draw: d,
        pass,
        ...(c.to !== undefined ? { to: c.to } : {}),
        ...(subject?.place ? { place: subject.place } : {}),
        ...(chunk ? { chunk } : {}),
      });
      if (pass && defaultId === undefined) defaultId = id;
    }
  }
  return { since, candidates, ...(defaultId !== undefined ? { defaultId } : {}) };
}

/**
 * Turns a chosen candidate into its `LifeEvent` in the world's words (pure, using the current registry). Returns undefined if a participant
 * is no longer present or a newborn has no fresh name left.
 */
export function describeLifeCandidate(c: Pick<LifeCandidate, 'kind' | 'who' | 'chance' | 'to'>, w: Pick<CalendarWorld, 'people' | 'day' | 'seed' | 'society'>): LifeEvent | undefined {
  const soc = w.society ?? SEED_SOCIETY;
  const byName = new Map(w.people.map((p) => [p.name, p]));
  if (c.who.some((n) => !byName.has(n))) return undefined;
  return describe(c, w.day, w.seed, w.people, byName, soc);
}

/**
 * Caps and trims candidates for the `life:day` event so it stays within the candidate limit and JSON size limit while always keeping the
 * kernel's default candidate and a fair spread across event kinds.
 */
export function selectLifeCandidates(candidates: readonly LifeCandidate[], defaultId: string | undefined, cap: number): LifeCandidate[] {
  if (candidates.length <= cap) return [...candidates];
  const picked = new Set<string>();
  if (defaultId) picked.add(defaultId);
  // First pass: every passing candidate, then up to 2 per kind so many elders never crowd out weddings, moves, trades or bonds.
  for (const c of candidates) if (c.pass && picked.size < cap) picked.add(c.id);
  const perKind = new Map<LifeKind, number>();
  for (const c of candidates) if (picked.has(c.id)) perKind.set(c.kind, (perKind.get(c.kind) ?? 0) + 1);
  for (let round = 1; round <= 2 && picked.size < cap; round++) {
    for (const c of candidates) {
      if (picked.size >= cap || picked.has(c.id)) continue;
      const n = perKind.get(c.kind) ?? 0;
      if (n < round) {
        picked.add(c.id);
        perKind.set(c.kind, n + 1);
      }
    }
  }
  for (const c of candidates) {
    if (picked.size >= cap) break;
    picked.add(c.id);
  }
  return candidates.filter((c) => picked.has(c.id));
}

/**
 * A day of the calendar (T245i): the marks of the bonds it watches brought up to date, and at most one event among those the rules and the
 * seed allow, weighed by the traits. Nothing happens to who a wanderer sees, to who is bound to a wanderer, to who an open plot needs.
 */
export function calendarDay(w: CalendarWorld): { since: Record<string, number>; event?: LifeEvent } {
  const { since, candidates, defaultId } = calendarCandidates(w);
  const picked = defaultId ? candidates.find((c) => c.id === defaultId) : undefined;
  const event = picked ? describeLifeCandidate(picked, w) : undefined;
  return event ? { since, event } : { since };
}

/** The event said in the world's words (`world.society`), the child named. */
function describe(c: Candidate, day: number, seed: number, all: readonly Individual[], byName: Map<string, Individual>, society: SocietyData): LifeEvent | undefined {
  const [a, b] = c.who.map((n) => byName.get(n)!);
  const place = a.place;
  const base = { day, kind: c.kind, who: c.who, ...(place ? { place } : {}) };
  const ev = society.words.life.events;
  switch (c.kind) {
    case 'betrothal':
      return { ...base, text: fillTemplate(ev.betrothal, { a: a.name, b: b.name }) };
    case 'wedding':
      return { ...base, text: fillTemplate(ev.wedding, { a: a.name, b: b.name }) };
    case 'birth': {
      const gender: Gender = hashStr(`${seed}|${day}|${a.name}|figli`) % 2 ? 'female' : 'male';
      const child = freshName('person', gender, all.map((p) => p.name), `${seed}|${day}|${a.name}|${b.name}`, society);
      // No name left (T662: none is coined): nobody is born.
      if (!child) return undefined;
      const out: LifeEvent = { ...base, to: child, who: [a.name, b.name, child], text: fillTemplate(gendered(gender, ev.birth), { child, a: a.name, b: b.name }) };
      EVENT_META.set(out, { gender });
      return out;
    }
    case 'move': {
      const suffix = b.place && b.place !== a.place ? fillTemplate(ev.movePlace, { place: b.place }) : '';
      return { ...base, to: b.name, text: `${fillTemplate(gendered(a.gender, ev.move), { a: a.name, b: b.name })}${suffix}` };
    }
    case 'trade': {
      const jobless = isJobless(a.job, society);
      const out: LifeEvent = { ...base, to: c.to, text: fillTemplate(jobless ? ev.tradeFound : ev.tradeChanged, { a: a.name, job: a.job, to: c.to ?? '' }) };
      EVENT_META.set(out, { jobless });
      return out;
    }
    case 'death':
      return { ...base, text: fillTemplate(gendered(a.gender, ev.death), { a: a.name }) };
    case 'bond':
      return { ...base, to: c.to, text: fillTemplate(c.to === 'rival' ? ev.bondRival : ev.bondFriend, { a: a.name, b: b.name }) };
  }
}

/** Gender of a newborn from event metadata, the registry, or the name pool — never by parsing `e.text` (T790). */
function birthGender(e: LifeEvent, people: readonly Individual[], society: SocietyData): Gender {
  const meta = EVENT_META.get(e)?.gender;
  if (meta) return meta;
  const child = e.to ? people.find((x) => x.name === e.to) : undefined;
  if (child?.gender) return child.gender;
  const low = (e.to ?? '').toLowerCase();
  if (society.femalePoolSet.has(low)) return 'female';
  if (society.malePoolSet.has(low)) return 'male';
  return guessGender({ name: e.to ?? '', job: '', family: [] }, society);
}

/** Whether a `trade` event was taking a first trade (rather than changing one), from metadata or the registry — never by parsing `e.text`. */
function tradeWasJobless(e: LifeEvent, people: readonly Individual[], society: SocietyData): boolean {
  const meta = EVENT_META.get(e)?.jobless;
  if (meta !== undefined) return meta;
  const subject = e.who[0] ? people.find((x) => x.name === e.who[0]) : undefined;
  return isJobless(subject?.job, society);
}

/** The line of an event in the chronicle of one of those it touches, without the subject (they are who the chronicle is of). */
export function chronicleLine(e: LifeEvent, name: string, people: readonly Individual[], society: SocietyData = SEED_SOCIETY): string {
  const p = people.find((x) => x.name === name);
  const g = p?.gender;
  const other = e.who.find((n) => n !== name && n !== e.to) ?? e.to ?? '';
  const ch = society.words.life.chronicle;
  switch (e.kind) {
    case 'betrothal':
      return fillTemplate(gendered(g, ch.betrothal), { other });
    case 'wedding':
      return fillTemplate(ch.wedding, { other });
    case 'birth': {
      if (name === e.to) return `${gendered(g, ch.birthSelf)}${e.place ? fillTemplate(ch.birthPlace, { place: e.place }) : ''}`;
      const cg = birthGender(e, people, society);
      return fillTemplate(gendered(cg, ch.birthParent), { child: e.to ?? '' });
    }
    case 'move':
      return name === e.who[0] ? fillTemplate(gendered(g, ch.moveSelf), { to: e.to ?? '' }) : fillTemplate(ch.moveHost, { who: e.who[0] ?? '' });
    case 'trade':
      return fillTemplate(tradeWasJobless(e, people, society) ? ch.tradeFound : ch.tradeChanged, { to: e.to ?? '' });
    case 'death':
      return name === e.who[0] ? gendered(g, ch.deathSelf) : fillTemplate(ch.deathOther, { who: e.who[0] ?? '' });
    case 'bond':
      return fillTemplate(gendered(g, e.to === 'rival' ? ch.bondRival : ch.bondFriend), { other });
  }
}

/** How much an event weighs in a chronicle and in the memories (from `world.society`). */
export const lifeWeight = (k: LifeKind, society: SocietyData = SEED_SOCIETY): number => society.life.weights[k] ?? 2;

function childRoutine(society: SocietyData): RoutineStep[] {
  return society.words.routines.child.map((r) => ({ when: r.when, does: r.does, where: r.where, ...(r.activity ? { activity: r.activity } : {}) }));
}

/**
 * An event carried out on the registry (pure): the bonds and the fields it changes, a line of chronicle for whoever it touches. A betrothal
 * and a bond are said on one side (the society writes the other), a wedding on both; the newborn is awaited in the place of the mother as a
 * declared one is (T376: the plan of that place takes them in); who moves to another place leaves their origin and is awaited there. The
 * society is not repaired here: the caller does it (`repairSociety`), as for every change of the registry.
 */
export function applyLifeEvent(people: People, e: LifeEvent, society: SocietyData = SEED_SOCIETY): People {
  const all = people.people.map((p) => ({ ...p, family: p.family.map((r) => ({ ...r })) }));
  const of = (n: string) => all.find((p) => p.name === n);
  const [a, b] = [of(e.who[0]), of(e.who[1])];
  if (!a) return people;
  const relWord = (kind: string, g: Gender | undefined) => {
    const rw = society.words.relations[kind] ?? SEED_SOCIETY.words.relations[kind];
    return g === 'female' ? rw.f : rw.m;
  };
  switch (e.kind) {
    case 'betrothal':
      if (b) a.family.push({ name: b.name, bond: relWord('betrothed', a.gender), kind: 'betrothed' });
      break;
    case 'wedding':
      for (const [x, y] of [[a, b], [b, a]] as Array<[Individual | undefined, Individual | undefined]>) {
        if (!x || !y) continue;
        x.family = x.family.filter((r) => r.wanderer || r.name !== y.name);
        x.family.push({ name: y.name, bond: relWord('spouse', x.gender), kind: 'spouse' });
      }
      break;
    case 'birth': {
      if (!b || !e.to) break;
      const mother = female(a) ? a : b;
      const chunk = chunkOf(mother);
      const gender = birthGender(e, all, society);
      const [cx, cy] = (chunk ?? '0,0').split(',').map(Number);
      const nb = society.words.life.newborn;
      all.push({
        name: e.to,
        kind: mother.kind,
        species: 'person',
        gender,
        job: gendered(gender, nb.job),
        age: gendered(gender, nb.age),
        family: [a, b].map((p) => ({ name: p.name, bond: relWord('child', gender), kind: 'child' })),
        routine: childRoutine(society),
        place: mother.place,
        persona: fillTemplate(gendered(gender, nb.persona), { child: e.to, a: a.name, b: b.name }),
        look: nb.look,
        carries: [],
        declared: { place: mother.place ?? '', at: [cx, cy], why: 'birth' },
      });
      break;
    }
    case 'move': {
      if (!b) break;
      a.livesWith = b.name;
      const there = chunkOf(b);
      if (b.place !== a.place && there) {
        const [cx, cy] = there.split(',').map(Number);
        delete a.origin;
        a.place = b.place;
        a.declared = { place: b.place ?? '', at: [cx, cy], why: 'move' };
      }
      break;
    }
    case 'trade': {
      if (!e.to) break;
      a.job = e.to;
      const def = defaultRoutine(e.to, society);
      const day = def.find((r) => r.when === 'day')!;
      a.routine = (a.routine?.length ? a.routine : def).map((r) => (r.when === 'day' ? { ...day, activity: inferActivity(e.to!, 'work', society) } : r));
      break;
    }
    case 'death':
      a.died = e.day;
      delete a.livesWith;
      for (const p of all) if (p.livesWith === a.name) delete p.livesWith;
      break;
    case 'bond':
      if (b) a.family.push({ name: b.name, bond: e.to === 'rival' ? relWord('rival', a.gender) : relWord('friend', a.gender), kind: e.to === 'rival' ? 'rival' : 'friend' });
      break;
  }
  return { people: all, expected: people.expected, ...withReserve(people) };
}

/** The marks an event leaves on the calendar: the last child of a couple, the last bond of each of the two. */
export function markLife(since: Record<string, number>, e: LifeEvent): Record<string, number> {
  const out = { ...since };
  if (e.kind === 'birth') out[pairKey('birth', e.who[0], e.who[1])] = e.day;
  if (e.kind === 'bond') for (const n of e.who) out[`bond|${n}`] = e.day;
  return out;
}

// --- The reflection (`npc.reflect`) -------------------------------------------------------------------

/** The new lines of a chronicle a reflection waits for, and the days between two reflections at the knob's 1 (`world.society`). */
export const REFLECT_LINES = SEED_SOCIETY.life.reflect.lines;
export const REFLECT_DAYS = SEED_SOCIETY.life.reflect.days;
/** How much a trait moves in a reflection, at most; how long a story is (from `world.society`). */
export const TRAIT_STEP = SEED_SOCIETY.life.reflect.traitStep;
export const STORY_MAX = SEED_SOCIETY.life.reflect.storyMax;
/** After a reflection the chronicle keeps this many of the lines it folded into the story (from `world.society`). */
export const CHRONICLE_AFTER = SEED_SOCIETY.life.reflect.chronicleAfter;

const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const alt = (list: readonly string[]) => list.map(escapeRe).join('|');
const optArticles = (list: readonly string[]) => list.map((a) => (a.endsWith("'") ? escapeRe(a) : `${escapeRe(a)} `)).join('|');

/**
 * The bonds a text claims that the registry does not have: «mio fratello Ivo» said by `speaker`, «Ivo, sorella di Ada», «suo padre Ivo»
 * of `speaker` (the same reading as the plots', `reviewPlot`). One line each.
 */
export function bondClaims(text: string, speaker: string, people: readonly Individual[], society: SocietyData = SEED_SOCIETY): string[] {
  const byName = new Map(people.map((p) => [p.name, p]));
  const names = [...byName.keys()].sort((a, b) => b.length - a.length).map(escapeRe).join('|');
  const binding = alt(society.bindingWords);
  if (!names || !binding || !text) return [];
  const c = society.words.plots.claims;
  const out: string[] = [];
  const claim = (who: string, word: string, of: string, quote: string) => {
    if (who === of) return;
    const real = byName.get(who)?.family.find((r) => r.name === of);
    if (real && relationKind(real, society) === relationKind(word, society)) return;
    out.push(`«${quote.trim()}»: per il registro ${who} ${real ? `è ${real.bond} di ${of}` : `non è parente di ${of}`}`);
  };
  const end = '(?![\\p{L}])';
  const poss = alt([...c.mine, ...c.his]);
  const copula = alt(c.copula);
  const articles = optArticles(c.articles);
  const his = alt(c.his);
  const ofWord = alt(c.of);
  for (const m of text.matchAll(new RegExp(`(?<![\\p{L}])(?:${poss})\\s+(?<rel>${binding})${end}\\s*,?\\s+(?<who>${names})${end}`, 'giu'))) claim(m.groups!.who, m.groups!.rel, speaker, m[0]);
  for (const m of text.matchAll(new RegExp(`(?<who>${names})${end}\\s*,?\\s*(?:(?:${copula})\\s+)?(?:${articles})?(?:(?:${his})\\s+)?(?<rel>${binding})\\s+(?:${ofWord})\\s+(?<of>${names})${end}`, 'giu'))) claim(m.groups!.who, m.groups!.rel, m.groups!.of, m[0]);
  return out;
}

/**
 * A reflection made to hold (T245i, design 8.2): the story at most `storyMax` characters; of the opinions, a strength moves by one at most and
 * keeps its words, at most one new one (held lightly: 1-2) while there are fewer than six, at most one goes and only the weakest; each trait
 * moves by `traitStep` at most. What cannot hold — a bond the registry does not have, the fourth wall — is a problem: the reflection goes back.
 */
export function settleReflection(p: Individual, raw: unknown, ctx: { seed: number; people: readonly Individual[]; day: number; words?: string[]; society?: SocietyData }): { individual?: Individual; problems: string[]; changes: string[] } {
  const soc = ctx.society ?? SEED_SOCIETY;
  const { storyMax, traitStep, chronicleAfter } = soc.life.reflect;
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const problems: string[] = [];
  const changes: string[] = [];
  const story = typeof r.story === 'string' && r.story.trim() ? r.story.trim().replace(/\s+/g, ' ').slice(0, storyMax) : p.story;
  // Opinions.
  const old = p.opinions ?? [];
  const said = readOpinions(Array.isArray(r.opinions) ? r.opinions.map((o) => ({ ...(o as object), strength: (o as { strength?: unknown })?.strength ?? 1 })) : undefined) ?? [];
  const match = (o: Opinion) => said.find((x) => norm(x.about) === norm(o.about));
  let opinions: Opinion[] = [];
  const weakest = old.length ? Math.min(...old.map((o) => o.strength)) : 0;
  let dropped = false;
  for (const o of old) {
    const m = match(o);
    if (!m && Array.isArray(r.opinions) && !dropped && o.strength === weakest) {
      dropped = true;
      changes.push(`non pensa più «${o.text}»`);
      continue;
    }
    const strength = m ? Math.max(1, Math.min(3, Math.max(o.strength - 1, Math.min(o.strength + 1, m.strength)))) : o.strength;
    if (strength !== o.strength) changes.push(`su ${o.about} ${strength > o.strength ? 'più convinto' : 'meno convinto'}`);
    opinions.push({ ...o, strength });
  }
  const fresh = said.find((x) => !old.some((o) => norm(o.about) === norm(x.about)));
  if (fresh && opinions.length < MAX_OPINIONS) {
    opinions.push({ ...fresh, strength: Math.min(2, fresh.strength) });
    changes.push(`ora pensa che ${fresh.about}: ${fresh.text}`);
  }
  opinions = opinions.slice(0, MAX_OPINIONS);
  // Traits.
  const now = traitsOf(p, ctx.seed);
  const traits: Traits = { ...(p.traits ?? {}) };
  const rt = r.traits && typeof r.traits === 'object' ? (r.traits as Record<string, unknown>) : {};
  for (const t of TRAITS) {
    const v = Number(rt[t]);
    if (rt[t] === undefined || rt[t] === null || !Number.isFinite(v)) continue;
    const moved = Math.round(Math.max(-1, Math.min(1, Math.max(now[t] - traitStep, Math.min(now[t] + traitStep, v)))) * 100) / 100;
    if (moved !== now[t]) {
      traits[t] = moved;
      changes.push(`${t} ${moved > now[t] ? '+' : ''}${Math.round((moved - now[t]) * 100) / 100}`);
    }
  }
  // What cannot hold.
  const text = [story ?? '', ...opinions.map((o) => `${o.about}: ${o.text}`)].join('\n');
  const wall = metaBreak(text, ctx.words ?? [], soc.language);
  if (wall) problems.push(`rompe la quarta parete («${wall}»): dentro il mondo nessuno sa di essere in un gioco`);
  problems.push(...bondClaims(story ?? '', p.name, ctx.people, soc));
  if (problems.length) return { problems, changes };
  // The lines folded into the story: the last few stay, the reflection is today.
  const lines = p.chronicle ?? [];
  const chronicle = lines.length > chronicleAfter ? lines.slice(-chronicleAfter) : lines;
  if (story !== p.story) changes.unshift('la storia è riscritta');
  const individual: Individual = { ...p, ...(story ? { story } : {}), ...(Object.keys(traits).length ? { traits } : {}), ...(chronicle.length ? { chronicle } : {}), reflected: ctx.day };
  if (opinions.length) individual.opinions = opinions;
  else delete individual.opinions;
  return { individual, problems, changes };
}
