// The programs of the trades (T245b, ADR-0140; docs/design/comportamento-npc.md, section 1): how the day of a trade is made, as data of
// the universe (a `data` module with `mestieri`), written once per trade and used by everyone who has it. The tasks are a closed list
// of behaviours, carried out by the Lua system `sys.work` of the seed; a program never holds code. Pure: the validator, the kernel and
// the tests import it.

import { ACTIVITIES, type Activity, type Trait } from './society';
import type { DayPhase } from './society';
import { hashStr } from '../rng';
import { internalFields } from '../internalNames';

/** The seed's system that carries out the trades (T307b: `sys.lavoro` before); its store holds the deposits of the places. */
export const WORK_MODULE = 'sys.work';

/** The behaviours, a closed list: what a task may do (`fa`). */
export const JOB_BEHAVIOURS = ['go', 'take', 'carry', 'transform', 'gather', 'produce', 'use', 'build', 'patrol', 'rest', 'eat', 'pray', 'chat', 'wait'] as const;
export type JobBehaviour = (typeof JOB_BEHAVIOURS)[number];

export const JOB_PHASES: readonly DayPhase[] = ['morning', 'day', 'evening', 'night'];
/** At most this many tasks a phase, and a task's work within these seconds of the world. */
export const MAX_TASKS = 6;
export const MIN_DURATION = 5;
export const MAX_DURATION = 300;
/** At most this many tiles a task changes before the next one. */
export const MAX_REPEAT = 12;
/** Individuals at work in one loaded place: the others live as before (the tick's budget). */
export const WORKERS_PER_PLACE = 12;

/** One task of a phase: what it does and with what. Only the fields its behaviour reads matter; the others are dropped. */
export interface JobTask {
  does: JobBehaviour;
  /** Where: `home | work | square | venture | tile:<codice> | entity:<tag>` (`casella:`, `entita:` until the contract 0.4). */
  where?: string;
  /** A tile: what it is before and after (`transform`), what is gathered and what it leaves (`gather`). */
  from?: string;
  to?: string;
  tile?: string;
  drop?: string;
  /** An item: what is gathered, carried, made; what is used up (`con`). */
  item?: string;
  with?: string;
  /** How many: tiles changed, things made. */
  count?: number;
  /** Seconds of work for each. */
  duration?: number;
  /** The pose while working: one of the activities. */
  pose?: Activity;
  /** What they say starting it, once. */
  says?: string;
  /** `patrol`: the places of the round. */
  route?: string[];
  /** `use`: which action of the thing (an `id` of its manifest's `actions`); without, the first that has no effects. */
  action?: string;
}

export interface JobProgram {
  id: string;
  /** The words of `mestiere` that take this program. */
  names: string[];
  /** Where the work is: the tile of the place they work at. */
  workplace?: { tile?: string; entity?: string };
  day: Record<DayPhase, JobTask[]>;
  /** The forks of the trade (T245h, ADR-0341): where two individuals with this program would do different things. Not said: `DEFAULT_FORKS`; `[]`: none. */
  forks?: JobFork[];
  /** What the module that holds it is: for the log. */
  module?: string;
}

/** What a program may refer to: the tiles of the universe, its items, the tags of its modules. */
export interface JobWorld {
  codes: ReadonlySet<string>;
  items: ReadonlySet<string>;
  tags?: ReadonlySet<string>;
}

const WHERE_RE = /^(home|work|square|venture)$|^(tile|entity):(.+)$/;

/** A text of the world, short. */
const text = (v: unknown, n: number): string | undefined => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined);

/**
 * A program as the data say it, checked by reference as the plans of the places are (rule 2): every tile a code of the universe, every
 * item in the registry, every place one of those known. What is not right is a reason, and the program does not run.
 */
export function validateJobProgram(raw: unknown, world: JobWorld): { program?: JobProgram; errors: string[] } {
  const errors: string[] = [];
  // A program with the fields and the places of the contract 0.3 (`giornata`, `casella:m`) reads internal (T308a).
  const r = internalFields('job', (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>);
  const id = text(r.id, 40);
  if (!id || !/^[a-z0-9-]+$/.test(id)) errors.push('id mancante o non semplice');
  const nomi = Array.isArray(r.names) ? r.names.map((n) => text(n, 40)?.toLowerCase()).filter((n): n is string => !!n) : [];
  if (!nomi.length) errors.push(`${id ?? '?'}: nessun nome`);
  const code = (c: unknown, what: string) => {
    if (typeof c !== 'string' || !world.codes.has(c)) errors.push(`${id}: ${what} «${String(c)}» non è un terreno dell'universo`);
    return typeof c === 'string' ? c : undefined;
  };
  const item = (i: unknown, what: string) => {
    if (typeof i !== 'string' || !world.items.has(i)) errors.push(`${id}: ${what} «${String(i)}» non è un oggetto del registro`);
    return typeof i === 'string' ? i : undefined;
  };
  const where = (d: unknown) => {
    const m = typeof d === 'string' ? WHERE_RE.exec(d) : null;
    if (!m) return void errors.push(`${id}: «${String(d)}» non è un posto (home, work, square, venture, tile:…, entity:…)`);
    if (m[2] === 'tile') code(m[3], 'il posto');
    // A tag no module has is not an error: a universe may have rewritten the module that had it. At work that task finds nothing and is skipped.
    return d as string;
  };
  const posto = r.workplace && typeof r.workplace === 'object' ? (r.workplace as Record<string, unknown>) : undefined;
  if (posto?.tile !== undefined) code(posto.tile, 'il posto di lavoro');
  const giornata = {} as Record<DayPhase, JobTask[]>;
  const day = (r.day && typeof r.day === 'object' ? r.day : {}) as Record<string, unknown>;
  for (const phase of JOB_PHASES) {
    const list = Array.isArray(day[phase]) ? (day[phase] as unknown[]) : [];
    if (list.length > MAX_TASKS) errors.push(`${id}: ${phase} ha più di ${MAX_TASKS} compiti`);
    giornata[phase] = list.slice(0, MAX_TASKS).map((t, i) => {
      const o = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
      const at = `${id}, ${phase} ${i + 1}`;
      const fa = o.does as JobBehaviour;
      if (!JOB_BEHAVIOURS.includes(fa)) errors.push(`${at}: «${String(o.does)}» non è un comportamento (${JOB_BEHAVIOURS.join(', ')})`);
      const task: JobTask = { does: fa };
      if (o.duration !== undefined) {
        const d = Number(o.duration);
        if (!Number.isFinite(d) || d < MIN_DURATION || d > MAX_DURATION) errors.push(`${at}: durata fuori da ${MIN_DURATION}-${MAX_DURATION} secondi`);
        task.duration = Math.max(MIN_DURATION, Math.min(MAX_DURATION, d || MIN_DURATION));
      }
      if (o.count !== undefined) task.count = Math.max(1, Math.min(MAX_REPEAT, Math.round(Number(o.count)) || 1));
      if (o.pose !== undefined) {
        if (!ACTIVITIES.includes(o.pose as Activity)) errors.push(`${at}: la posa «${String(o.pose)}» non è un'attività`);
        else task.pose = o.pose as Activity;
      }
      const said = text(o.says, 80);
      if (said) task.says = said;
      switch (fa) {
        case 'go':
          task.where = where(o.where);
          break;
        case 'transform':
          task.from = code(o.from, 'la casella di partenza');
          task.to = code(o.to, 'la casella che diventa');
          if (o.with !== undefined) task.with = item(o.with, 'ciò che consuma');
          break;
        case 'gather':
          task.tile = code(o.tile, 'la casella');
          task.drop = code(o.drop ?? o.tile, 'ciò che lascia');
          task.item = item(o.item, 'il raccolto');
          break;
        case 'carry':
        case 'take':
          task.item = item(o.item, 'ciò che porta');
          if (o.to !== undefined || o.where !== undefined) task.where = where(o.to ?? o.where);
          break;
        case 'produce':
          task.item = item(o.item, 'ciò che produce');
          if (o.with !== undefined) task.with = item(o.with, 'ciò che consuma');
          if (o.where !== undefined) task.where = where(o.where);
          break;
        case 'use': {
          task.where = where(o.where ?? (typeof o.entity === 'string' ? `entity:${o.entity}` : undefined));
          if (task.where && !task.where.startsWith('entity:')) errors.push(`${at}: si usa una cosa, «entity:<tag>»`);
          const act = text(o.action, 40);
          if (act) task.action = act;
          break;
        }
        case 'patrol': {
          const round = Array.isArray(o.route) ? o.route : [];
          if (round.length < 2) errors.push(`${at}: un giro ha almeno due posti`);
          task.route = round.slice(0, 6).map((d) => where(d)).filter((d): d is string => !!d);
          break;
        }
        default:
          break;
      }
      return task;
    });
  }
  const forks = r.forks === undefined ? undefined : readForks(r.forks, world, errors, id ?? '?');
  if (errors.length) return { errors };
  const program: JobProgram = { id: id!, names: [...new Set(nomi)], day: giornata, ...(forks ? { forks } : {}) };
  if (posto?.tile) program.workplace = { tile: String(posto.tile) };
  else if (typeof posto?.entity === 'string') program.workplace = { entity: posto.entity };
  return { program, errors };
}

/** A trade as the people say it: lower case, without articles and what follows a comma or «del», «della»… */
export function normalTrade(mestiere: string): string {
  return mestiere
    .toLowerCase()
    .replace(/[’']/g, ' ')
    .replace(/\b(il|lo|la|i|gli|le|l|un|uno|una)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * The program of a trade (T245b): first a name of `nomi` as the whole trade, then a name as one of its words («contadino del Rovo»),
 * else none: that individual lives as before. Always the same answer for the same trade and the same programs.
 */
export function matchJob(mestiere: string | undefined, programs: readonly JobProgram[]): JobProgram | undefined {
  if (!mestiere) return undefined;
  const t = normalTrade(mestiere);
  if (!t) return undefined;
  const whole = programs.find((p) => p.names.includes(t));
  if (whole) return whole;
  const words = new Set(t.split(/[^a-zàèéìòù]+/).filter(Boolean));
  return programs.find((p) => p.names.some((n) => words.has(n)));
}

/**
 * What a trade brings to the deposit of its place in a day (T245f, ADR-0149): the things it gathers or makes and then carries there
 * (`carry` to its place, not into a thing), and what making them uses up. The accounting of the places nobody sees counts with this.
 */
export function dailyProduce(p: JobProgram): { gathered: Record<string, number>; made: Array<{ oggetto: string; con?: string; quante: number }> } {
  const tasks = JOB_PHASES.flatMap((f) => p.day[f] ?? []);
  const delivered = new Set(tasks.flatMap((t) => (t.does === 'carry' && t.item && !t.where?.startsWith('entity:') ? [t.item] : [])));
  const gathered: Record<string, number> = {};
  const made: Array<{ oggetto: string; con?: string; quante: number }> = [];
  for (const t of tasks) {
    if (!t.item || !delivered.has(t.item)) continue;
    const n = t.count ?? 1;
    if (t.does === 'gather') gathered[t.item] = (gathered[t.item] ?? 0) + n;
    else if (t.does === 'produce') made.push({ oggetto: t.item, ...(t.with ? { con: t.with } : {}), quante: n });
  }
  return { gathered, made };
}

/**
 * A trade the Narrator says is another name of a program (T245g): its words join that program's `names`, so «bracciante» is the farmer
 * and not a program of its own. It stands in a `data` module of its own (`jobs: [{ id, names, same_as }]`), never in the module of the
 * program it names: the seed's modules stay as the seed brings them.
 */
export interface JobAlias {
  same_as: string;
  names: string[];
}

/** An alias as the data say it, or undefined (then it is read as a program). */
export function readJobAlias(raw: unknown): JobAlias | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const to = text(r.same_as, 40);
  if (!to || !/^[a-z0-9-]+$/.test(to)) return undefined;
  const names = Array.isArray(r.names) ? r.names.map((n) => text(n, 40)?.toLowerCase()).filter((n): n is string => !!n) : [];
  return names.length ? { same_as: to, names: [...new Set(names)].slice(0, 12) } : undefined;
}

/** What a program says in the world (its `says`): the fourth wall reads it before the program goes in (rule 0). */
export function jobProgramText(p: Pick<JobProgram, 'day'>): string {
  return JOB_PHASES.flatMap((f) => (p.day[f] ?? []).map((t) => t.says ?? '')).filter(Boolean).join('\n');
}

/** The things the trades of a universe bring: what some task gathers or makes. A venture's materials come from here (T245g). */
export function producibleItems(programs: readonly JobProgram[]): Set<string> {
  return new Set(programs.flatMap((p) => JOB_PHASES.flatMap((f) => (p.day[f] ?? []).flatMap((t) => ((t.does === 'gather' || t.does === 'produce') && t.item ? [t.item] : [])))));
}

// --- The forks (T245h, ADR-0341; docs/design/comportamento-npc.md, section 2) -----------------------------------------------------
//
// A fork is the one point where two individuals with the same program would do different things: a task of the day fails (what it needs is
// missing, the way is shut, the deposit is full) and `sys.work` stops there instead of going on. The kernel chooses among closed options,
// all carried out without a model: the seed weighed by the traits, or, near a wanderer and within the knob `lives`, the Actor (or the
// Narrator, or Jev) from the sheet. Never free Lua from a model: an option is a few tasks of the vocabulary the kernel writes itself.

/** When a fork is raised: what the failure of a task says. `missing:<item>` is the fork of that thing only. */
export const FORK_WHEN = ['missing', 'blocked', 'full'] as const;
export type ForkWhen = (typeof FORK_WHEN)[number];

/** What an individual may do at a fork: a closed list, every option a few tasks of the vocabulary. */
export const FORK_OPTIONS = ['continue', 'wait', 'go_home', 'give_up', 'ask_neighbour', 'ask_wanderer', 'buy', 'pray'] as const;
export type ForkOption = (typeof FORK_OPTIONS)[number];

export interface JobFork {
  /** `missing`, `missing:<item>`, `blocked`, `full`. */
  when: string;
  options: ForkOption[];
}

/** At most this many forks a program, options a fork. */
export const MAX_FORKS = 4;
export const MAX_FORK_OPTIONS = 6;

/** The forks of a program that does not say them: every trade of before has them, the seed's and the Narrator's. */
export const DEFAULT_FORKS: readonly JobFork[] = [
  { when: 'missing', options: ['buy', 'ask_neighbour', 'ask_wanderer', 'wait', 'give_up'] },
  { when: 'blocked', options: ['wait', 'go_home', 'continue'] },
  { when: 'full', options: ['wait', 'continue', 'give_up'] },
];

/** The options that only make sense when something is missing. */
const ONLY_MISSING: ReadonlySet<ForkOption> = new Set(['buy', 'ask_neighbour']);

function readForks(raw: unknown, world: JobWorld, errors: string[], id: string): JobFork[] | undefined {
  if (!Array.isArray(raw)) {
    errors.push(`${id}: i bivi sono un elenco`);
    return undefined;
  }
  if (raw.length > MAX_FORKS) errors.push(`${id}: più di ${MAX_FORKS} bivi`);
  return raw.slice(0, MAX_FORKS).map((f, i) => {
    const o = (f && typeof f === 'object' ? f : {}) as Record<string, unknown>;
    const at = `${id}, bivio ${i + 1}`;
    const when = typeof o.when === 'string' ? o.when : '';
    const [kind, item] = when.split(/:(.*)/s);
    if (!(FORK_WHEN as readonly string[]).includes(kind) || (item !== undefined && kind !== 'missing')) errors.push(`${at}: «${when}» non è un bivio (${FORK_WHEN.join(', ')}, missing:<oggetto>)`);
    else if (item !== undefined && !world.items.has(item)) errors.push(`${at}: «${item}» non è un oggetto del registro`);
    const list = Array.isArray(o.options) ? o.options : [];
    const options = [...new Set(list.filter((x): x is ForkOption => (FORK_OPTIONS as readonly unknown[]).includes(x)))];
    if (list.length && options.length < list.length) errors.push(`${at}: un'opzione non è fra ${FORK_OPTIONS.join(', ')}`);
    if (!options.length || options.length > MAX_FORK_OPTIONS) errors.push(`${at}: da 1 a ${MAX_FORK_OPTIONS} opzioni`);
    if (kind !== 'missing' && options.some((x) => ONLY_MISSING.has(x))) errors.push(`${at}: «buy» e «ask_neighbour» solo quando manca qualcosa`);
    return { when, options };
  });
}

/** The forks a program has: its own, or the kernel's. */
export const forksOf = (p: Pick<JobProgram, 'forks'>): readonly JobFork[] => p.forks ?? DEFAULT_FORKS;

/**
 * What a failure of `sys.work` is as a fork (the reasons of its behaviours): `missing:<item>`, `blocked`, `full`, or undefined (a failure
 * that is no fork: an unknown behaviour). The same mapping `sys.work` makes before it stops.
 */
export function forkKind(reason: string | undefined): string | undefined {
  const r = typeof reason === 'string' ? reason.replace(/^failed:/, '') : '';
  const item = /^missing:(.+)$/.exec(r)?.[1];
  if (item) return `missing:${item}`;
  if (r === 'deposit_full') return 'full';
  if (/^no_place/.test(r) || r === 'no_way' || r === 'unreachable' || r === 'nothing_to_use') return 'blocked';
  return undefined;
}

/** The fork of a program for a kind: the one of that very thing first (`missing:item.grano`), then the general one (`missing`). */
export function forkFor(p: Pick<JobProgram, 'forks'>, kind: string): JobFork | undefined {
  const all = forksOf(p);
  return all.find((f) => f.when === kind) ?? all.find((f) => kind.startsWith(`${f.when}:`));
}

/** How each option leans on the traits: a brave one goes on, a pious one prays, a suspicious one asks nobody. */
export const FORK_LEANING: Record<ForkOption, Partial<Record<Trait, number>>> = {
  continue: { loyalty: 0.5, courage: 0.4 },
  wait: { temper: -0.7, faith: 0.2 },
  go_home: { courage: -0.6, loyalty: -0.3 },
  give_up: { loyalty: -0.6, temper: 0.4 },
  ask_neighbour: { openness: 0.6, distrust: -0.7 },
  ask_wanderer: { curiosity: 0.6, courage: 0.3, distrust: -0.6 },
  buy: { greed: -0.7, openness: 0.2 },
  pray: { faith: 1 },
};

/** The weight of an option for a character: never below a twentieth, so that nobody is a machine. */
export function forkWeight(option: ForkOption, traits: Partial<Record<Trait, number>>): number {
  const lean = Object.entries(FORK_LEANING[option]) as Array<[Trait, number]>;
  return Math.max(0.05, 1 + lean.reduce((s, [t, w]) => s + w * (traits[t] ?? 0), 0));
}

/**
 * The seed's choice at a fork (grade 0, and the floor of every other): an option drawn from the seed of the universe, the individual's name
 * and the moment (the day, the phase, the task: never the clock, ADR-0055), weighed by their traits. The same fork of the same world gives
 * the same choice.
 */
export function seedFork(options: readonly ForkOption[], traits: Partial<Record<Trait, number>>, key: { seed: number; name: string; day: number; phase: string; step: number; kind: string }): ForkOption | undefined {
  if (!options.length) return undefined;
  const weights = options.map((o) => forkWeight(o, traits));
  const total = weights.reduce((s, w) => s + w, 0);
  let r = (hashStr(`${key.seed}|${key.name}|${key.day}|${key.phase}|${key.step}|${key.kind}`) / 0x100000000) * total;
  for (let i = 0; i < options.length; i++) {
    r -= weights[i];
    if (r < 0) return options[i];
  }
  return options[options.length - 1];
}
