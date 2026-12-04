// The long lives of the people as data (T245i, ADR-0343; docs/design/comportamento-npc.md, section 8): the calendar of the kernel and what
// it decides with no call (betrothals, weddings, births, moves, a new trade, a natural death, a friendship or a rivalry between colleagues),
// the neighbours and the colleagues derived from the facts the graph of the world has (where one lives, what one does, the team of a
// venture), the lines of a chronicle, and the checks of a reflection (`npc.reflect`). Pure: no state, no call to the models, no import of
// the behaviour of `npc/`. The behaviour that carries it out is `npc/lifetimes.ts`.

import { metaBreak } from '../fourthwall';
import { hashStr } from '../rng';
import { matchJob, normalTrade, type JobProgram } from './jobs';
import {
  alive,
  BINDING_WORDS,
  defaultRoutine,
  freshName,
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

/** A child, a grown-up or an old one, from the words of their age (and of their trade: «bambino»). */
export function lifeStage(p: { age?: string; job?: string }): 'child' | 'adult' | 'old' {
  const t = `${p.age ?? ''} ${p.job ?? ''}`.toLowerCase();
  if (/neonat|bambin|infan|fanciull|ragazzin|cucciol|lattant/.test(t)) return 'child';
  if (/anzian|vecch|canut|decrepit|\bold\b|elder/.test(t)) return 'old';
  return 'adult';
}

/** Words of one without work, and of one young: who may take a trade. */
export const JOBLESS = /disoccupat|senza (lavoro|mestiere)|vagabond|mendicant|nullafacent|in cerca di lavoro|perdigiorno|sfaccendat/i;
export const YOUNG = /giovan|ragazz|adolescen/i;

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

/** One trade said by a man or a woman (contadino, contadina): the words without their last vowel. */
export const tradeStem = (job: string): string => normalTrade(job).replace(/[aeio](?=s|$)/g, '');

/**
 * The colleagues of an individual (T245i): who does the same trade in the same place (the graph's `lavora` the same place, the same trade),
 * and who is in the team of the same venture still open. Derived, never written.
 */
export function colleaguesOf(people: readonly Individual[], name: string, ventures: readonly Venture[] = []): string[] {
  const me = people.find((p) => p.name === name);
  if (!me || !alive(me)) return [];
  const trade = tradeStem(me.job ?? '');
  const out = new Set<string>();
  if (me.place && trade && lifeStage(me) !== 'child') for (const p of living(people)) if (p !== me && p.place === me.place && tradeStem(p.job ?? '') === trade) out.add(p.name);
  for (const v of ventures) {
    if (v.state === 'finished' || !v.team.some((m) => m.name === name)) continue;
    for (const m of v.team) if (m.name !== name && people.some((p) => p.name === m.name && alive(p))) out.add(m.name);
  }
  return [...out];
}

/** The key of a pair, the same whoever is said first. */
export const pairKey = (kind: string, a: string, b: string): string => `${kind}|${[a, b].sort().join('|')}`;

/** The bond of `a` to `b` in the registry (its kind), if any. */
const bondKind = (a: Individual, b: string): string | undefined => {
  const r = a.family.find((f) => !f.wanderer && f.name === b);
  return r ? relationKind(r) : undefined;
};

/** Bound to a wanderer as betrothed or spouse: that is the wanderer's life, the calendar does not touch it. */
const wandererBound = (p: Individual) => p.family.some((f) => f.wanderer && ['spouse', 'betrothed'].includes(relationKind(f)));
const partnerOf = (p: Individual, kind: 'spouse' | 'betrothed') => p.family.find((f) => !f.wanderer && relationKind(f) === kind)?.name;

// --- The calendar -----------------------------------------------------------------------------------

/** How long a bond lasts before the next step (days of the world), and how far apart the steps of one life are. */
export const LIFE_DAYS = { betrothed: 30, married: 60, birthGap: 60, colleagues: 21, bondGap: 30 } as const;
/** The children a couple has at most. */
export const MAX_CHILDREN = 3;
/**
 * The chance a day of each event (the seed draws it): for each candidate a wedding of a betrothal that has lasted, the move after one, a child,
 * a natural death of an old one (about one in 500 days); for the one candidate of the day a new trade (weighed by curiosity and openness), a
 * betrothal among those who could, a bond between colleagues. At most one event a day in the universe, the first drawn in this order.
 */
export const LIFE_CHANCE: Record<LifeKind, number> = { wedding: 0.4, birth: 0.12, death: 0.002, move: 0.5, trade: 0.08, betrothal: 0.15, bond: 0.3 };
const ORDER: LifeKind[] = ['wedding', 'birth', 'death', 'move', 'trade', 'betrothal', 'bond'];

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
const said = (p: Individual, m: string, f: string) => (female(p) ? f : m);

/**
 * The trades a place asks for, as the world says them: of the programs someone of the universe works by (a trade of this world, not every name
 * a program has), those nobody of the place does, the roles of its open ventures first; the word is that of who does it elsewhere, said for a
 * man or a woman when the program has both.
 */
export function wantedTrades(people: readonly Individual[], chunk: string | undefined, place: string | undefined, ventures: readonly Venture[], programs: readonly JobProgram[], seed: number, gender?: Gender): Array<{ program: JobProgram; word: string }> {
  if (!programs.length) return [];
  const alive = living(people);
  const done = new Set(alive.filter((p) => p.place === place).map((p) => matchJob(p.job, programs)?.id).filter(Boolean));
  const words = new Map<string, string>();
  for (const p of alive) {
    const g = matchJob(p.job, programs);
    // The word of the program that took them («eremita» of «eremita e osservatore delle rune»), else their trade as it is.
    const said = normalTrade(p.job);
    if (g && !words.has(g.id)) words.set(g.id, g.names.find((n) => said.split(' ').includes(n)) ?? said);
  }
  const asked = new Set(ventures.filter((v) => v.chunk === chunk && v.state !== 'finished').flatMap((v) => v.roles.map((r) => r.job)));
  const open = programs.filter((p) => words.has(p.id) && !done.has(p.id)).sort((a, b) => Number(asked.has(b.id)) - Number(asked.has(a.id)) || hashStr(`${seed}|${place}|${a.id}`) - hashStr(`${seed}|${place}|${b.id}`));
  return open.map((program) => {
    const word = words.get(program.id)!;
    const same = program.names.filter((n) => tradeStem(n) === tradeStem(word));
    const fit = same.find((n) => (gender === 'female' ? /a$/.test(n) : !/a$/.test(n))) ?? word;
    return { program, word: fit };
  });
}

/**
 * A day of the calendar (T245i): the marks of the bonds it watches brought up to date, and at most one event among those the rules and the
 * seed allow, weighed by the traits. Nothing happens to who a wanderer sees, to who is bound to a wanderer, to who an open plot needs.
 */
export function calendarDay(w: CalendarWorld): { since: Record<string, number>; event?: LifeEvent } {
  const { day, seed } = w;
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
      const q = partnerOf(p, kind);
      if (q && byName.has(q)) keep(pairKey(kind, p.name, q));
    }
    for (const q of colleaguesOf(persons, p.name, ventures)) if (byName.has(q)) keep(pairKey('colleague', p.name, q));
  }
  for (const [k, v] of Object.entries(w.life.since)) if ((k.startsWith('birth|') || k.startsWith('bond|')) && day - v < 365) since[k] = v;
  const lasted = (k: string, days: number) => since[k] !== undefined && day - since[k] >= days;
  const watched = (n: string) => !!w.watched?.(n);
  const busy = (n: string) => !!w.busy?.has(n);
  const traits = (p: Individual) => traitsOf(p, seed);
  const out: Candidate[] = [];
  const seen = new Set<string>();
  for (const a of persons) {
    if (wandererBound(a)) continue;
    // A wedding: a betrothal that lasted.
    const fiance = partnerOf(a, 'betrothed');
    const b = fiance ? byName.get(fiance) : undefined;
    if (b && !wandererBound(b) && !seen.has(pairKey('w', a.name, b.name)) && lasted(pairKey('betrothed', a.name, b.name), LIFE_DAYS.betrothed)) {
      seen.add(pairKey('w', a.name, b.name));
      out.push({ kind: 'wedding', who: [a.name, b.name].sort(), chance: LIFE_CHANCE.wedding * (1 + (traits(a).loyalty + traits(b).loyalty) / 4) });
    }
    const spouseName = partnerOf(a, 'spouse');
    const s = spouseName ? byName.get(spouseName) : undefined;
    if (s && !wandererBound(s) && !seen.has(pairKey('s', a.name, s.name))) {
      seen.add(pairKey('s', a.name, s.name));
      // A move: spouses who do not live together. Who moves is who has fewer of their own in their place (then the seed).
      const together = a.livesWith === s.name || s.livesWith === a.name;
      if (!together) {
        const roots = (p: Individual) => p.family.filter((f) => !f.wanderer && byName.get(f.name)?.place === p.place).length;
        const [mover, host] = roots(a) !== roots(s) ? (roots(a) < roots(s) ? [a, s] : [s, a]) : draw(seed, 0, pairKey('m', a.name, s.name)) < 0.5 ? [a, s] : [s, a];
        if (!busy(mover.name) && (mover.place === host.place || chunkOf(host))) out.push({ kind: 'move', who: [mover.name, host.name], chance: LIFE_CHANCE.move, to: host.name });
      }
      // A child: a married couple of a man and a woman, neither a child nor old, a while after the wedding and after the last child.
      const children = persons.filter((c) => bondKind(c, a.name) === 'child' && bondKind(c, s.name) === 'child').length;
      if (a.gender !== s.gender && a.gender && s.gender && lifeStage(a) === 'adult' && lifeStage(s) === 'adult' && children < MAX_CHILDREN && lasted(pairKey('spouse', a.name, s.name), LIFE_DAYS.married) && !(since[pairKey('birth', a.name, s.name)] !== undefined && day - since[pairKey('birth', a.name, s.name)] < LIFE_DAYS.birthGap)) {
        const mother = female(a) ? a : s;
        if (chunkOf(mother)) out.push({ kind: 'birth', who: [mother.name, (mother === a ? s : a).name], chance: LIFE_CHANCE.birth });
      }
    }
    // A natural death: an old one, not in an open plot.
    if (lifeStage(a) === 'old' && !busy(a.name)) out.push({ kind: 'death', who: [a.name], chance: LIFE_CHANCE.death });
  }
  // A new trade: of those without work (their words say it, or young and with a trade the world does not know how to do), one of the day
  // takes a trade their place asks for. A grown-up with a trade of their own keeps it, program or not: it is who they are.
  const idle = programs.length ? persons.filter((a) => lifeStage(a) === 'adult' && !wandererBound(a) && !matchJob(a.job, programs) && (JOBLESS.test(a.job ?? '') || YOUNG.test(a.age ?? ''))) : [];
  if (idle.length) {
    const a = idle[Math.floor(draw(seed, day, 'idle') * idle.length) % idle.length];
    const wanted = wantedTrades(persons, chunkOf(a), a.place, ventures, programs, seed, a.gender)[0];
    const t = traits(a);
    if (wanted) out.push({ kind: 'trade', who: [a.name], chance: LIFE_CHANCE.trade * (1 + Math.max(0, t.curiosity) + Math.max(0, t.openness)), to: wanted.word });
  }
  // A betrothal: of all the free grown-ups who live or work side by side and are nothing to each other, one pair of the day.
  const free = persons.filter((p) => lifeStage(p) === 'adult' && !wandererBound(p) && !partnerOf(p, 'spouse') && !partnerOf(p, 'betrothed'));
  const pairs: Array<[Individual, Individual]> = [];
  for (let i = 0; i < free.length; i++)
    for (let j = i + 1; j < free.length; j++) {
      const [a, b] = [free[i], free[j]];
      if (a.place && a.place === b.place && !bondKind(a, b.name) && !bondKind(b, a.name)) pairs.push([a, b]);
    }
  if (pairs.length) {
    const [a, b] = pairs[Math.floor(draw(seed, day, 'pair') * pairs.length) % pairs.length];
    const open = (traits(a).openness + traits(b).openness) / 2;
    out.push({ kind: 'betrothal', who: [a.name, b.name].sort(), chance: LIFE_CHANCE.betrothal * (1 + open / 2) });
  }
  // A bond: colleagues of three weeks who are nothing to each other become friends or rivals, by their character; one new bond a month a person.
  const bonds: Array<[Individual, Individual]> = [];
  for (const [k] of Object.entries(since)) {
    if (!k.startsWith('colleague|') || !lasted(k, LIFE_DAYS.colleagues)) continue;
    const [, x, y] = k.split('|');
    const [a, b] = [byName.get(x), byName.get(y)];
    if (!a || !b || bondKind(a, b.name) || bondKind(b, a.name) || lifeStage(a) === 'child' || lifeStage(b) === 'child') continue;
    if ([a, b].some((p) => since[`bond|${p.name}`] !== undefined && day - since[`bond|${p.name}`] < LIFE_DAYS.bondGap)) continue;
    bonds.push([a, b]);
  }
  if (bonds.length) {
    const [a, b] = bonds[Math.floor(draw(seed, day, 'bond') * bonds.length) % bonds.length];
    const [ta, tb] = [traits(a), traits(b)];
    const sour = (ta.temper + tb.temper + ta.distrust + tb.distrust - ta.openness - tb.openness - ta.loyalty - tb.loyalty) / 4;
    out.push({ kind: 'bond', who: [a.name, b.name].sort(), chance: LIFE_CHANCE.bond, to: sour > 0.15 ? 'rival' : 'friend' });
  }
  // One event: the first of the order the seed lets through, among those nobody sees.
  for (const kind of ORDER) {
    for (const c of out.filter((x) => x.kind === kind)) {
      if (c.who.some(watched) || (c.to && kind === 'move' && watched(c.to))) continue;
      if (draw(seed, day, `${kind}|${c.who.join('|')}`) >= c.chance) continue;
      const event = describe(c, day, seed, w.people, byName);
      if (event) return { since, event };
    }
  }
  return { since };
}

/** The event said in the world's words, the child named. */
function describe(c: Candidate, day: number, seed: number, all: readonly Individual[], byName: Map<string, Individual>): LifeEvent | undefined {
  const [a, b] = c.who.map((n) => byName.get(n)!);
  const place = a.place;
  const base = { day, kind: c.kind, who: c.who, ...(place ? { place } : {}) };
  switch (c.kind) {
    case 'betrothal':
      return { ...base, text: `${a.name} e ${b.name} si sono promessi` };
    case 'wedding':
      return { ...base, text: `${a.name} e ${b.name} si sono sposati` };
    case 'birth': {
      const gender: Gender = hashStr(`${seed}|${day}|${a.name}|figli`) % 2 ? 'female' : 'male';
      const child = freshName('person', gender, all.map((p) => p.name), `${seed}|${day}|${a.name}|${b.name}`);
      // No name left (T662: none is coined): nobody is born.
      if (!child) return undefined;
      return { ...base, to: child, who: [a.name, b.name, child], text: `${gender === 'female' ? 'è nata' : 'è nato'} ${child}, ${gender === 'female' ? 'figlia' : 'figlio'} di ${a.name} e ${b.name}` };
    }
    case 'move':
      return { ...base, to: b.name, text: `${a.name} è ${said(a, 'andato', 'andata')} a vivere con ${b.name}${b.place && b.place !== a.place ? ` a ${b.place}` : ''}` };
    case 'trade':
      return { ...base, to: c.to, text: JOBLESS.test(a.job ?? '') ? `${a.name} ha trovato un mestiere: ora fa ${c.to}` : `${a.name} ha lasciato il mestiere di ${a.job} e ora fa ${c.to}` };
    case 'death':
      return { ...base, text: `${a.name} è ${said(a, 'morto', 'morta')} nel sonno` };
    case 'bond':
      return { ...base, to: c.to, text: `${a.name} e ${b.name} sono ${c.to === 'rival' ? 'diventati rivali' : 'diventati amici'}` };
  }
}

/** The line of an event in the chronicle of one of those it touches, without the subject (they are who the chronicle is of). */
export function chronicleLine(e: LifeEvent, name: string, people: readonly Individual[]): string {
  const p = people.find((x) => x.name === name);
  const s = (m: string, f: string) => (p && female(p) ? f : m);
  const other = e.who.find((n) => n !== name && n !== e.to) ?? e.to ?? '';
  switch (e.kind) {
    case 'betrothal':
      return `si è ${s('promesso', 'promessa')} a ${other}`;
    case 'wedding':
      return `ha sposato ${other}`;
    case 'birth':
      return name === e.to ? `è ${s('nato', 'nata')}${e.place ? ` a ${e.place}` : ''}` : `${e.text.startsWith('è nata') ? 'è nata sua figlia' : 'è nato suo figlio'} ${e.to}`;
    case 'move':
      return name === e.who[0] ? `è ${s('andato', 'andata')} a vivere con ${e.to}` : `ha preso in casa ${e.who[0]}`;
    case 'trade':
      return e.text.includes('ha trovato un mestiere') ? `ha trovato un mestiere: ora fa ${e.to}` : `ha lasciato il suo mestiere e ora fa ${e.to}`;
    case 'death':
      return name === e.who[0] ? `è ${s('morto', 'morta')} nel sonno` : `ha perso ${e.who[0]}`;
    case 'bond':
      return e.to === 'rival' ? `è ${s('diventato rivale', 'diventata rivale')} di ${other}` : `è ${s('diventato amico', 'diventata amica')} di ${other}`;
  }
}

/** How much an event weighs in a chronicle and in the memories: a wedding, a birth, a death 3; the rest 2. */
export const lifeWeight = (k: LifeKind): number => (k === 'wedding' || k === 'birth' || k === 'death' ? 3 : 2);

/** The routine of a newborn. */
const CHILD_ROUTINE: RoutineStep[] = [
  { when: 'morning', does: 'gioca vicino a casa', where: 'home', activity: 'stroll' },
  { when: 'day', does: 'gioca in piazza', where: 'square', activity: 'stroll' },
  { when: 'evening', does: 'ascolta storie in piazza', where: 'square', activity: 'chat' },
  { when: 'night', does: 'dorme', where: 'home', activity: 'sleep' },
];

/**
 * An event carried out on the registry (pure): the bonds and the fields it changes, a line of chronicle for whoever it touches. A betrothal
 * and a bond are said on one side (the society writes the other), a wedding on both; the newborn is awaited in the place of the mother as a
 * declared one is (T376: the plan of that place takes them in); who moves to another place leaves their origin and is awaited there. The
 * society is not repaired here: the caller does it (`repairSociety`), as for every change of the registry.
 */
export function applyLifeEvent(people: People, e: LifeEvent): People {
  const all = people.people.map((p) => ({ ...p, family: p.family.map((r) => ({ ...r })) }));
  const of = (n: string) => all.find((p) => p.name === n);
  const [a, b] = [of(e.who[0]), of(e.who[1])];
  if (!a) return people;
  switch (e.kind) {
    case 'betrothal':
      if (b) a.family.push({ name: b.name, bond: said(a, 'fidanzato', 'fidanzata'), kind: 'betrothed' });
      break;
    case 'wedding':
      for (const [x, y] of [[a, b], [b, a]] as Array<[Individual | undefined, Individual | undefined]>) {
        if (!x || !y) continue;
        x.family = x.family.filter((r) => r.wanderer || r.name !== y.name);
        x.family.push({ name: y.name, bond: said(x, 'marito', 'moglie'), kind: 'spouse' });
      }
      break;
    case 'birth': {
      if (!b || !e.to) break;
      const mother = female(a) ? a : b;
      const chunk = chunkOf(mother);
      const gender: Gender = e.text.startsWith('è nata') ? 'female' : 'male';
      const [cx, cy] = (chunk ?? '0,0').split(',').map(Number);
      all.push({
        name: e.to,
        kind: mother.kind,
        species: 'person',
        gender,
        job: gender === 'female' ? 'bambina' : 'bambino',
        age: gender === 'female' ? 'neonata' : 'neonato',
        family: [a, b].map((p) => ({ name: p.name, bond: gender === 'female' ? 'figlia' : 'figlio', kind: 'child' })),
        routine: CHILD_ROUTINE.map((r) => ({ ...r })),
        place: mother.place,
        persona: `Sei ${e.to}, ${gender === 'female' ? 'una bambina appena nata' : 'un bambino appena nato'}, ${gender === 'female' ? 'figlia' : 'figlio'} di ${a.name} e ${b.name}. Guardi tutto con meraviglia e parli a versi.`,
        look: 'piccolissimo, in fasce',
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
      const day = defaultRoutine(e.to).find((r) => r.when === 'day')!;
      a.routine = (a.routine?.length ? a.routine : defaultRoutine(e.to)).map((r) => (r.when === 'day' ? { ...day, activity: inferActivity(e.to!, 'work') } : r));
      break;
    }
    case 'death':
      a.died = e.day;
      delete a.livesWith;
      for (const p of all) if (p.livesWith === a.name) delete p.livesWith;
      break;
    case 'bond':
      if (b) a.family.push({ name: b.name, bond: e.to === 'rival' ? 'rivale' : said(a, 'amico', 'amica'), kind: e.to === 'rival' ? 'rival' : 'friend' });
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

/** The new lines of a chronicle a reflection waits for, and the days between two reflections at the knob's 1 (`stretch(3, lives)`). */
export const REFLECT_LINES = 3;
export const REFLECT_DAYS = 3;
/** How much a trait moves in a reflection, at most; how long a story is. */
export const TRAIT_STEP = 0.1;
export const STORY_MAX = 400;
/** After a reflection the chronicle keeps this many of the lines it folded into the story. */
export const CHRONICLE_AFTER = 8;

const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The bonds a text claims that the registry does not have: «mio fratello Ivo» said by `speaker`, «Ivo, sorella di Ada», «suo padre Ivo»
 * of `speaker` (the same reading as the plots', `reviewPlot`). One line each.
 */
export function bondClaims(text: string, speaker: string, people: readonly Individual[]): string[] {
  const byName = new Map(people.map((p) => [p.name, p]));
  const names = [...byName.keys()].sort((a, b) => b.length - a.length).map(escapeRe).join('|');
  if (!names || !text) return [];
  const out: string[] = [];
  const claim = (who: string, word: string, of: string, quote: string) => {
    if (who === of) return;
    const real = byName.get(who)?.family.find((r) => r.name === of);
    if (real && relationKind(real) === relationKind(word)) return;
    out.push(`«${quote.trim()}»: per il registro ${who} ${real ? `è ${real.bond} di ${of}` : `non è parente di ${of}`}`);
  };
  const end = '(?![\\p{L}])';
  for (const m of text.matchAll(new RegExp(`(?<![\\p{L}])(?:mio|mia|suo|sua)\\s+(?<rel>${BINDING_WORDS})${end}\\s*,?\\s+(?<who>${names})${end}`, 'giu'))) claim(m.groups!.who, m.groups!.rel, speaker, m[0]);
  for (const m of text.matchAll(new RegExp(`(?<who>${names})${end}\\s*,?\\s*(?:è\\s+|era\\s+)?(?:il |la |lo |l')?(?:suo |sua )?(?<rel>${BINDING_WORDS})\\s+di\\s+(?<of>${names})${end}`, 'giu'))) claim(m.groups!.who, m.groups!.rel, m.groups!.of, m[0]);
  return out;
}

/**
 * A reflection made to hold (T245i, design 8.2): the story at most `STORY_MAX` characters; of the opinions, a strength moves by one at most and
 * keeps its words, at most one new one (held lightly: 1-2) while there are fewer than six, at most one goes and only the weakest; each trait
 * moves by `TRAIT_STEP` at most. What cannot hold — a bond the registry does not have, the fourth wall — is a problem: the reflection goes back.
 */
export function settleReflection(p: Individual, raw: unknown, ctx: { seed: number; people: readonly Individual[]; day: number; words?: string[] }): { individual?: Individual; problems: string[]; changes: string[] } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const problems: string[] = [];
  const changes: string[] = [];
  const story = typeof r.story === 'string' && r.story.trim() ? r.story.trim().replace(/\s+/g, ' ').slice(0, STORY_MAX) : p.story;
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
    const moved = Math.round(Math.max(-1, Math.min(1, Math.max(now[t] - TRAIT_STEP, Math.min(now[t] + TRAIT_STEP, v)))) * 100) / 100;
    if (moved !== now[t]) {
      traits[t] = moved;
      changes.push(`${t} ${moved > now[t] ? '+' : ''}${Math.round((moved - now[t]) * 100) / 100}`);
    }
  }
  // What cannot hold.
  const text = [story ?? '', ...opinions.map((o) => `${o.about}: ${o.text}`)].join('\n');
  const wall = metaBreak(text, ctx.words ?? []);
  if (wall) problems.push(`rompe la quarta parete («${wall}»): dentro il mondo nessuno sa di essere in un gioco`);
  problems.push(...bondClaims(story ?? '', p.name, ctx.people));
  if (problems.length) return { problems, changes };
  // The lines folded into the story: the last few stay, the reflection is today.
  const lines = p.chronicle ?? [];
  const chronicle = lines.length > CHRONICLE_AFTER ? lines.slice(-CHRONICLE_AFTER) : lines;
  if (story !== p.story) changes.unshift('la storia è riscritta');
  const individual: Individual = { ...p, ...(story ? { story } : {}), ...(Object.keys(traits).length ? { traits } : {}), ...(chronicle.length ? { chronicle } : {}), reflected: ctx.day };
  if (opinions.length) individual.opinions = opinions;
  else delete individual.opinions;
  return { individual, problems, changes };
}
