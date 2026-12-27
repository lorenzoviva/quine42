// The reserve of the individuals and their repertoire (T664, ADR-0348; docs/design/mondo-dalla-libreria.md § 8): what the Narrator writes ahead
// (nuclei of two to four individuals bound to each other, for a region and what they fit, each with a repertoire of short lines of their own),
// the checks of a nucleus that comes in (`reserveErrors`), the draw of the nucleus a place composed by the kernel takes (`drawNucleus`, with the
// place's seed), whether a nucleus is of this world (`foreignNucleus`), and the line an individual says when the Council is not there
// (`pickLine`: a line of their repertoire, or one they already said, whole). Pure: the data and the seed decide, never the clock. Part of the
// data of `npc/` (the format is `society.ts`).

import { hash32, hashStr } from '../rng';
import { alikeNames } from '../names';
import {
  addIndividual,
  OCCASIONS,
  readReserve,
  REPERTOIRE_LIMITS,
  sameFirstWord,
  similarNames,
  surnameOf,
  type Activity,
  type Individual,
  type Nucleus,
  type Occasion,
  type People,
  type RepertoireLine,
  type SaidLine,
  type Species,
} from './society';

/** The file the reserve lives in, beside the registry. */
export const RESERVE_FILE = 'world/people.json';

/** The salt of the draw of a place's nucleus (`hash32(seed, cx, cy, salt)`). */
export const RESERVE_SALT = 6641;

/** What each occasion of the repertoire is, for the prompts. */
export const OCCASION_NOTE: Record<Occasion, string> = {
  greet: 'greeting someone who comes up to them',
  work: 'at work, about what they are doing',
  rest: 'at rest, in the evening or at home',
  bye: 'taking leave',
  busy: 'when they have things to do and little time',
};

/** How many lines a repertoire written now has at least, and how many members a nucleus written now has. */
export const RESERVE_WRITE = { lines: 4, members: [2, 4] } as const;

/** How many nuclei a region asks at the Genesis: a settled one a few, a land without settlements one; the commons two. */
export function nucleiWanted(settles: boolean, radius: number): number {
  return settles ? 2 + (radius >= 2 ? 1 : 0) : 1;
}

/**
 * The people the Genesis writes for the places around the start (T819, ADR-0444): the places within `reach` of it count for their land,
 * `settled` households each where it is a settlement, `open` where it is not (measured on the three worlds of T743); at most `land` nuclei a land,
 * asked `ask` at a time (an answer of three was up to 13 000 tokens).
 */
export const START_PEOPLE = { reach: 4, settled: 0.8, open: 0.2, land: 12, ask: 3 } as const;

/** The nuclei a land asks at the Genesis with `near` of its places around the start (T819): what those places will want, never less than before. */
export function startNuclei(settles: boolean, radius: number, near: number): number {
  return Math.max(nucleiWanted(settles, radius), Math.min(START_PEOPLE.land, Math.ceil(near * (settles ? START_PEOPLE.settled : START_PEOPLE.open))));
}

/** The nuclei the enrichment keeps in the reserve of a land (T819): twice the Genesis's for a settlement, whose places take more than one each. */
export const nucleiKept = (settles: boolean, radius: number): number => nucleiWanted(settles, radius) * (settles ? 2 : 1);

/** What a nucleus written now is checked against: the world, its kinds of inhabitant, its regions, what a nucleus may fit, the names written. */
export interface ReserveContext {
  /** The world it is written for (the bible's title). */
  world: string;
  /** The kinds of inhabitant of the world (modules with a persona) and their species. */
  kinds: ReadonlyMap<string, Species>;
  regions: ReadonlySet<string>;
  /** The roles of a building and the environments a nucleus may fit. */
  fits: ReadonlySet<string>;
  /** The names already written (people, regions, places, planets): no individual's may be like one of them. */
  taken: readonly string[];
  /**
   * Which of them are names of places (T743): a person is not mistaken for one, so only the same first word is refused. «Ornella» was like
   * «Fornello dei Lumi», «Brando» like «Grande Serra», and a family came back whole.
   */
  places?: ReadonlySet<string>;
  /**
   * The names said already (T674: a promise's people, as the bible or an individual said them): a member with one of them is that person, not a
   * new one, and is not checked against the names written; it still differs from the others of its nucleus.
   */
  said?: readonly string[];
  /** A member with the kind of its species (T830, `fitAnimal`): a cat written with the only animal of the world, a dog, takes another. */
  fit?: (member: Individual) => Individual;
  /** The fourth wall (rule 0): what breaks it, or undefined. */
  meta: (text: string) => string | undefined;
  /** What one sees of a member (T838, the Council's `glanceFault` and `glance`): why it does not hold, and what of it is kept. */
  glances?: { glanceFault: (text: unknown) => string | undefined; glance: (text: unknown) => { glance?: string } };
}

/**
 * The checks of the nuclei the Narrator writes (rule 2): read without trusting them (`readReserve`), each must be of a region of the atlas (or
 * of the commons) and fit what the world has, have two to four individuals of a kind of inhabitant of the world, bound to each other (the bonds
 * made coherent both ways), with a name like no name written before nor in the nucleus, a repertoire of a few lines, nothing past the fourth
 * wall. What holds is kept, with the world it is for; the reasons of what does not, one a nucleus.
 */
export function reserveErrors(raw: unknown, ctx: ReserveContext): { kept: Nucleus[]; errors: string[] } {
  const kept: Nucleus[] = [];
  const errors: string[] = [];
  const written = [...ctx.taken];
  const items = Array.isArray(raw) ? raw : [];
  // What the model writes never says its card (T666): the kernel stamps it when it commits.
  const read = readReserve(items.map((n) => (n && typeof n === 'object' ? { ...(n as object), world: ctx.world, card: undefined } : n))) ?? [];
  if (items.length && !read.length) errors.push('nessun nucleo si legge: ognuno ha membri con un nome e un tipo');
  for (const n of read) {
    const who = n.members.map((m) => m.name).join(', ');
    const wrong = (why: string) => errors.push(`nucleo di ${who}: ${why}`);
    if (n.region !== undefined && !ctx.regions.has(n.region)) {
      wrong(`la regione «${n.region}» non è dell'atlante`);
      continue;
    }
    if (n.fits !== undefined && !ctx.fits.has(n.fits)) {
      wrong(`«${n.fits}» non è un ruolo né un ambiente del mondo`);
      continue;
    }
    if (n.members.length < RESERVE_WRITE.members[0]) {
      wrong(`da ${RESERVE_WRITE.members[0]} a ${RESERVE_WRITE.members[1]} persone legate fra loro`);
      continue;
    }
    const stranger = n.members.find((m) => !ctx.kinds.has(m.kind));
    if (stranger) {
      wrong(`«${stranger.kind}» non è un tipo di abitante del mondo (${[...ctx.kinds.keys()].slice(0, 12).join(', ')})`);
      continue;
    }
    const names = n.members.map((m) => m.name);
    const isSaid = (name: string) => (ctx.said ?? []).some((x) => alikeNames(x, name));
    const alike = n.members.flatMap((m, i) => [...(isSaid(m.name) ? [] : written), ...names.filter((_, j) => j !== i)].filter((t) => (ctx.places?.has(t) ? sameFirstWord(t, m.name) : similarNames(t, m.name))).map((t) => `${m.name} somiglia a ${t}`));
    if (alike.length) {
      wrong(`${alike[0]}: un nome nuovo, anche nella prima parola`);
      continue;
    }
    const thin = n.members.find((m) => (m.repertoire?.length ?? 0) < RESERVE_WRITE.lines);
    if (thin) {
      wrong(`${thin.name} ha ${thin.repertoire?.length ?? 0} righe nel repertorio, almeno ${RESERVE_WRITE.lines}`);
      continue;
    }
    const wall = n.members.map((m) => ctx.meta([m.persona, m.story, m.job, m.look, ...(m.repertoire ?? []).map((l) => l.text)].filter(Boolean).join('\n'))).find(Boolean);
    if (wall) {
      wrong(`nel mondo non si dice «${wall}»`);
      continue;
    }
    // The bonds made coherent both ways among them (the kernel writes the other side), with the species of their kinds.
    const species = (k: string) => ctx.kinds.get(k);
    const members = addIndividual({ people: n.members.slice(1).map((m) => ({ ...m, species: species(m.kind) })), expected: [] }, { ...n.members[0], species: species(n.members[0].kind) }, species).people;
    const loose = members.find((m) => !m.family.some((f) => members.some((o) => o !== m && o.name === f.name)));
    if (loose) {
      wrong(`${loose.name} non è legato a nessuno degli altri`);
      continue;
    }
    kept.push({ ...(n.region !== undefined ? { region: n.region } : {}), ...(n.fits !== undefined ? { fits: n.fits } : {}), world: ctx.world, members: n.members.map((m) => members.find((x) => x.name === m.name)!).map((m) => ctx.fit?.(m) ?? m) });
    written.push(...names);
  }
  // What one sees of someone that does not hold (T838) goes back only with what else does: a family is not written again for a word, and the local
  // rule mends it.
  const unseen = ctx.glances && errors.length ? read.flatMap((n) => n.members.flatMap((m) => { const why = ctx.glances!.glanceFault(m.glance); return why ? [`${m.name}: ${why}`] : []; })) : [];
  return { kept: ctx.glances ? kept.map((n) => ({ ...n, members: n.members.map(({ glance, ...m }) => ({ ...m, ...ctx.glances!.glance(glance) })) })) : kept, errors: [...errors, ...unseen.slice(0, 3)] };
}

/**
 * Why a nucleus is not of this world (§ 3.6), or undefined: written for another world (a bible of before), or an individual of a kind the world
 * does not have (the local models' `npc.villager`, a kind of the world that the folder had before). A nucleus that is not is never placed.
 */
export function foreignNucleus(n: Pick<Nucleus, 'world' | 'members'>, world: string | undefined, kinds: ReadonlySet<string>): string | undefined {
  if (!world || n.world !== world) return `scritto per un altro mondo («${n.world}»)`;
  const stranger = n.members.find((m) => !kinds.has(m.kind));
  return stranger ? `${stranger.name} è di un tipo che il mondo non ha («${stranger.kind}»)` : undefined;
}

/** What a place asks of the reserve: its land (a region, or the commons), what it fits, its seed and where it is, the world, the names in use. */
export interface NucleusQuery {
  region?: string;
  /** Its environment and the roles of its structures: a nucleus that fits one of them first, then those that fit anything. */
  fits: readonly string[];
  seed: number;
  cx: number;
  cy: number;
  world: string | undefined;
  kinds: ReadonlySet<string>;
  /** The names of the registry: a nucleus with a name like one of them is not drawn. */
  taken: readonly string[];
  /** The surnames of who lives there already (T819): two families of one place never share one. */
  surnames?: ReadonlySet<string>;
  /** False where the place has no house (T819): only who is written for what it has comes, never a nucleus that fits anything. */
  any?: boolean;
  /** Which of the households of the place it is (T819), from 0. */
  nth?: number;
}

/** The surnames of the people of a nucleus (T819, `surnameOf`): an animal has none. */
export const surnamesOf = (members: ReadonlyArray<Pick<Individual, 'name' | 'species'>>): string[] =>
  members.flatMap((m) => {
    const s = m.species === 'animal' ? undefined : surnameOf(m.name);
    return s ? [s] : [];
  });

/**
 * The nucleus a place takes (T664, § 8 point 2), its index in the reserve or undefined: among those of its land and of this world whose names
 * are free, the ones that fit what it is first, then those that fit anything, never one meant for something else; one of them by the place's
 * seed, over an order of their own (the reserve's order does not matter).
 */
export function drawNucleus(reserve: readonly Nucleus[], q: NucleusQuery): number | undefined {
  const key = (n: Nucleus) => n.members.map((m) => m.name).join('|');
  const free = reserve
    .map((n, i) => ({ n, i }))
    .filter(({ n }) => n.promise === undefined && (n.region ?? undefined) === (q.region ?? undefined) && (n.fits === undefined ? q.any !== false : q.fits.includes(n.fits)))
    .filter(({ n }) => !foreignNucleus(n, q.world, q.kinds) && !surnamesOf(n.members).some((s) => q.surnames?.has(s)) && !n.members.some((m) => q.taken.some((t) => similarNames(t, m.name))));
  const fitting = free.filter(({ n }) => n.fits !== undefined);
  const pool = (fitting.length ? fitting : free).sort((a, b) => (key(a.n) < key(b.n) ? -1 : key(a.n) > key(b.n) ? 1 : 0));
  if (!pool.length) return undefined;
  return pool[(q.nth ? hash32(q.seed, q.cx, q.cy, RESERVE_SALT, q.nth) : hash32(q.seed, q.cx, q.cy, RESERVE_SALT)) % pool.length].i;
}

/** Whether the reserve has a nucleus for a land (a region, or the commons) of this world. */
export function reserveHas(reserve: readonly Nucleus[] | undefined, region: string | undefined, world: string | undefined, kinds: ReadonlySet<string>): boolean {
  return (reserve ?? []).some((n) => n.promise === undefined && (n.region ?? undefined) === (region ?? undefined) && !foreignNucleus(n, world, kinds));
}

/** The gestures of who rests, and those of no trade: at any of the others one is at work. */
const RESTING: ReadonlySet<string> = new Set(['sleep', 'eat', 'read']);
const IDLE: ReadonlySet<string> = new Set(['stroll', 'chat', 'pray']);

/**
 * The occasion of a moment, from what one is doing (T830, `Npc.doing`), never from the hour: at rest who is still at it, at work whose gesture is a
 * trade's, else a greeting (who is on the way home at night too); a farewell now and then.
 */
export function occasionOf(now: { activity?: Activity; still: boolean }, talks: number): Occasion {
  if (talks > 0 && talks % 3 === 2) return 'bye';
  if (!now.activity || IDLE.has(now.activity)) return 'greet';
  if (RESTING.has(now.activity)) return now.still ? 'rest' : 'greet';
  return talks > 0 ? 'busy' : 'work';
}

/** The occasions to look at, in order, for one: itself, then the nearest ones, then any. */
const NEAR: Record<Occasion, Occasion[]> = {
  greet: ['greet', 'rest', 'work', 'busy', 'bye'],
  work: ['work', 'busy', 'greet', 'rest', 'bye'],
  busy: ['busy', 'work', 'greet', 'bye', 'rest'],
  rest: ['rest', 'greet', 'bye', 'work', 'busy'],
  bye: ['bye', 'greet', 'rest', 'busy', 'work'],
};

/**
 * The line an individual says when the Council is not there (T664, § 8 point 7): one of their repertoire for the occasion (or the nearest one
 * they have), or one of the words they already said to this wanderer, whole, never changed and with no name put in; chosen by the seed of who,
 * to whom and how many times, so it changes as one keeps talking. Undefined when they have nothing of their own: a gesture.
 */
export function pickLine(q: { name: string; repertoire?: readonly RepertoireLine[]; said?: readonly SaidLine[]; wanderer: string; occasion: Occasion; seed: number; turn: number }): string | undefined {
  const lines = q.repertoire ?? [];
  const on = NEAR[q.occasion].find((o) => lines.some((l) => l.on === o));
  const own = on ? lines.filter((l) => l.on === on).map((l) => l.text) : [];
  const said = (q.said ?? []).filter((s) => s.wanderer === q.wanderer).map((s) => s.text);
  const pool = [...new Set([...own, ...said])];
  if (!pool.length) return undefined;
  return pool[hash32(q.seed, hashStr(`${q.name}|${q.wanderer}`), q.turn, OCCASIONS.indexOf(q.occasion)) % pool.length];
}

/** The said lines with one more: the last `REPERTOIRE_LIMITS.said`. */
export function addSaid(list: readonly SaidLine[] | undefined, line: SaidLine): SaidLine[] {
  const text = line.text.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 300);
  if (!text) return [...(list ?? [])];
  return [...(list ?? []), { ...line, text }].slice(-REPERTOIRE_LIMITS.said);
}

/** The individuals of a nucleus as they enter the registry: the origin of their character in the place and the place's name. */
export function settledMembers(n: Nucleus, origins: readonly string[], place: string): Individual[] {
  // The family's card goes to its individuals (T666): who paid for it paid for them, once: what it cost is shared among them (T819), a
  // millionth of a dollar the least (as the cards keep it), never more than it was.
  const card = n.card && typeof n.card.usd === 'number' ? { ...n.card, usd: Math.floor((n.card.usd / n.members.length) * 1e6) / 1e6 } : n.card;
  return n.members.map((m, i) => ({ ...m, origin: origins[i], place, ...(card ? { card } : {}) }) as Individual);
}

/**
 * A nucleus put in a place (T664, § 8 point 3): its individuals leave the reserve for the registry, each with the origin of their character in
 * the place and the place's name, the society made coherent (`repairSociety`). One name, one memory, one place: the nucleus is no longer in the
 * reserve.
 */
export function settleNucleus(people: People, index: number, origins: readonly string[], place: string, speciesOf?: (kind: string) => Species | undefined): People {
  const n = people.reserve?.[index];
  if (!n) return people;
  const reserve = people.reserve!.filter((_, i) => i !== index);
  let next: People = { people: people.people, expected: people.expected, ...(reserve.length ? { reserve } : {}) };
  for (const m of settledMembers(n, origins, place)) next = addIndividual(next, m, speciesOf);
  return next;
}

/** A nucleus taken back (T664): a place composed and not saved gives its individuals back to the reserve, as they were. */
export function unsettleNucleus(people: People, n: Nucleus, origins: readonly string[]): People {
  const gone = new Set(origins);
  const names = new Set(n.members.map((m) => m.name));
  const kept = people.people.filter((p) => !(names.has(p.name) && p.origin !== undefined && gone.has(p.origin)));
  if (kept.length === people.people.length) return people;
  return { people: kept, expected: people.expected, reserve: [...(people.reserve ?? []), n] };
}

