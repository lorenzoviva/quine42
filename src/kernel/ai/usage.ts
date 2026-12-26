// The usage log: what every call to a model cost, per day, model and task, in tokens and dollars.
// GeminiAiModels (and OpenRouterAiModels, T362) reports each call (onCall); the kernel keeps the usage log and saves it in the universe
// (world/usage.json) with every commit, so the spending of every session stays with the world it made.
// Google's own usage page lags hours behind: this one is right after every call. Every call also has a payer
// (`chi`, T36): the wanderer it was made for, or `comune` when the whole world asked for it.

import { costOf, priceOf, PRICES_READ_ON, type Tokens } from './prices';
import { internalFields, internalSoloIn } from '../internalNames';

/** One call as the model layer saw it. */
export interface CallRecord {
  model: string;
  /**
   * The model that answered, where `model` is only the name of the route in the log (T818: a subscription's queue, whose CLI chooses or is told
   * the model). What the world keeps as the author of a program or of an interior (`answeredBy`); the tallies and the prices read `model`.
   */
  by?: string;
  agent: string;
  task: string;
  prompt: number;
  /** Of the prompt, the tokens served from the cache. */
  cached: number;
  /**
   * Of the prompt, the tokens this call wrote to a cache, where the route says them (T788: Anthropic's `cache_creation_input_tokens`,
   * OpenRouter's `cache_write_tokens`): a call that follows within the life of that cache reads them at the `cached` price. Not in the
   * file nor in the tallies: a request in turns estimates its next call with it (`EngineerRequest`).
   */
  written?: number;
  output: number;
  /** Reasoning tokens, billed as output. */
  thoughts: number;
  /**
   * The write of an explicit cache (T351, task `cache.write`): its tokens times the hours Google keeps them, paid with the write at the
   * storage price; the tokens themselves are in `prompt`.
   */
  stored?: number;
  /** Retries after 429 or a server error (the failed tries are not billed). */
  retries?: number;
  /** The call never got an answer (a timeout, the network), or one broken off by an error after it was accepted. It may still have been billed. */
  failed?: 'timeout' | 'errore';
  /**
   * What the provider said the call cost, in dollars (OpenRouter's `usage.cost`, T362, ADR-0193): the usage log and the charge take it over the price
   * list, which stays for whoever does not say. Only a finite number ≥ 0 counts (`callCost`).
   */
  usd?: number;
  /** ISO day; default today. */
  day?: string;
  /** Who pays (T36): a wanderer's id, or `comune` (also when missing). */
  who?: string;
  /**
   * Whose key of OpenRouter answered the call (T363, ADR-0197), as the gate said it: a wanderer's id. Absent on the server's key, on Gemini,
   * on the local models. Not in the file: the charge reads it, the tallies keep who asked (`who`).
   */
  paidBy?: string;
  /** The Sculptor's specialty the call was for (T468, ADR-0239): the usage log counts each specialty apart (`UsageFile.specialties`). */
  specialty?: string;
}

export interface Tally {
  calls: number;
  prompt: number;
  cached: number;
  output: number;
  thoughts: number;
  /** Token-hours of explicit caches written (T351). */
  stored: number;
  usd: number;
  retries: number;
  timeouts: number;
  failures: number;
  /** Calls whose model has no price at all: their dollars are missing from usd. */
  unpriced: number;
}

export const emptyTally = (): Tally => ({ calls: 0, prompt: 0, cached: 0, output: 0, thoughts: 0, stored: 0, usd: 0, retries: 0, timeouts: 0, failures: 0, unpriced: 0 });

/** world/usage.json */
export interface UsageFile {
  /** When the prices used for the dollars were read. */
  prices: string;
  /** day → model → task → tally */
  days: Record<string, Record<string, Record<string, Tally>>>;
  /** day → payer (a wanderer's id or `comune`) → tally (T36). */
  payers?: Record<string, Record<string, Tally>>;
  /**
   * day → who asked (a wanderer other than the master, or `comune`) → what the master was charged for them, in a match where the master
   * pays (T372, ADR-0188): the master's wallet says it, and a player's own spending is what is left of theirs. Absent where nobody paid for another.
   */
  masterPaid?: Record<string, Record<string, Tally>>;
  /**
   * day → the Sculptor's specialty (`landscaper`, `joiner`…, T468, ADR-0239) → tally: the calls of `model.sculpt`, `model.action` and `model.part` the
   * calls themselves said they were for, so that the trades are measured apart. Absent where no call said one.
   */
  specialties?: Record<string, Record<string, Tally>>;
}

/** Who wrote the answer a call records (T818): the model that answered, else the one the call went to. */
export const answeredBy = (r: Pick<CallRecord, 'model' | 'by'>): string => r.by ?? r.model;

export const USAGE_FILE = 'world/usage.json';
/** The tokens of a call as the prices read them: the storage of an explicit cache too (T351). */
export const tokensOf = (r: CallRecord): Tokens => ({ prompt: r.prompt, cached: r.cached, output: r.output, thoughts: r.thoughts, ...(r.stored ? { stored: r.stored } : {}) });

/** The dollars of a call: what its provider said (`usd`, a finite number ≥ 0), else the price list of `model` (its own if not said); undefined: no price. */
export function callCost(r: CallRecord, day?: string, model = r.model): number | undefined {
  return typeof r.usd === 'number' && Number.isFinite(r.usd) && r.usd >= 0 ? r.usd : costOf(model, tokensOf(r), day);
}

/** The payer of a call nobody in particular asked for (as COMUNE in cards.ts, which this layer does not import). */
const COMMON = 'comune';

const today = () => new Date().toISOString().slice(0, 10);

function add(t: Tally, r: CallRecord, usd: number | undefined): void {
  t.calls++;
  t.prompt += r.prompt;
  t.cached += r.cached;
  t.output += r.output;
  t.thoughts += r.thoughts;
  t.stored += r.stored ?? 0;
  t.retries += r.retries ?? 0;
  if (r.failed === 'timeout') t.timeouts++;
  if (r.failed) t.failures++;
  if (usd === undefined) t.unpriced++;
  else t.usd += usd;
}

function sum(into: Tally, t: Tally): Tally {
  for (const k of Object.keys(into) as Array<keyof Tally>) into[k] += t[k] ?? 0;
  return into;
}

export class UsageLog {
  private file: UsageFile & { payers: Record<string, Record<string, Tally>>; masterPaid: Record<string, Record<string, Tally>>; specialties: Record<string, Record<string, Tally>> } = { prices: PRICES_READ_ON, days: {}, payers: {}, masterPaid: {}, specialties: {} };
  /** This session only (since the page opened). */
  readonly session = emptyTally();
  readonly sessionByModel: Record<string, Tally> = {};
  /** This session by agent (the file keeps models and tasks only), and each agent's last call (the Direction's screens, T46b). */
  readonly sessionByAgent: Record<string, Tally> = {};
  readonly lastCall: Record<string, { model: string; task: string; time: number }> = {};
  /** This session by payer (T36). */
  readonly sessionByPayer: Record<string, Tally> = {};
  /** This session by the Sculptor's specialty (T468). */
  readonly sessionBySpecialty: Record<string, Tally> = {};
  /** Seconds of play of this session (T496): the kernel adds every tick, so that the session's spending is projected to an hour (`hourlyPace`). */
  played = 0;
  /** Bumped at every call: the kernel writes the file when it changed. */
  version = 0;
  onChange?: () => void;

  /** Merges what an earlier session saved (the file is the history; this session adds to it). */
  load(json: string | undefined): void {
    if (!json) return;
    try {
      // A file of the contract 0.3 (`giorni`, `paganti`, the payer `io`) reads internal (T308a).
      const f = internalSoloIn(internalFields('usage', JSON.parse(json))) as Partial<UsageFile>;
      for (const [day, models] of Object.entries(f.days ?? {}))
        for (const [model, tasks] of Object.entries(models ?? {}))
          for (const [task, t] of Object.entries(tasks ?? {})) {
            const slot = (((this.file.days[day] ??= {})[model] ??= {})[task] ??= emptyTally());
            sum(slot, { ...emptyTally(), ...t });
          }
      for (const [day, payers] of Object.entries(f.payers ?? {}))
        for (const [chi, t] of Object.entries(payers ?? {})) sum(((this.file.payers[day] ??= {})[chi] ??= emptyTally()), { ...emptyTally(), ...t });
      for (const [day, askers] of Object.entries(f.masterPaid ?? {}))
        for (const [chi, t] of Object.entries(askers ?? {})) sum(((this.file.masterPaid[day] ??= {})[chi] ??= emptyTally()), { ...emptyTally(), ...t });
      for (const [day, trades] of Object.entries(f.specialties ?? {}))
        for (const [s, t] of Object.entries(trades ?? {})) sum(((this.file.specialties[day] ??= {})[s] ??= emptyTally()), { ...emptyTally(), ...t });
    } catch {
      /* a broken file is replaced by this session's */
    }
  }

  record(r: CallRecord): void {
    const day = r.day ?? today();
    const usd = callCost(r, day);
    add(((this.file.days[day] ??= {})[r.model] ??= {})[r.task] ??= emptyTally(), r, usd);
    add(this.session, r, usd);
    add((this.sessionByModel[r.model] ??= emptyTally()), r, usd);
    add((this.sessionByAgent[r.agent] ??= emptyTally()), r, usd);
    const chi = r.who || COMMON;
    add(((this.file.payers[day] ??= {})[chi] ??= emptyTally()), r, usd);
    add((this.sessionByPayer[chi] ??= emptyTally()), r, usd);
    if (r.specialty) {
      add(((this.file.specialties[day] ??= {})[r.specialty] ??= emptyTally()), r, usd);
      add((this.sessionBySpecialty[r.specialty] ??= emptyTally()), r, usd);
    }
    this.lastCall[r.agent] = { model: r.model, task: r.task, time: Date.now() };
    this.version++;
    this.onChange?.();
  }

  /**
   * A call the master was charged for, asked by someone else (T372, ADR-0188): `record` already counted it for who asked; this says who
   * paid it instead, at the same price.
   */
  paidByMaster(r: CallRecord): void {
    const day = r.day ?? today();
    add(((this.file.masterPaid[day] ??= {})[r.who || COMMON] ??= emptyTally()), r, callCost(r, day));
    this.version++;
    this.onChange?.();
  }

  /** What the master paid for each of the others: on a day, or (without one) on every day (T372). */
  paidForOthers(day?: string): Record<string, Tally> {
    const out: Record<string, Tally> = {};
    for (const d of day ? [day] : Object.keys(this.file.masterPaid)) for (const [chi, t] of Object.entries(this.file.masterPaid[d] ?? {})) sum((out[chi] ??= emptyTally()), t);
    return out;
  }

  /** A day's total (default today), and per model. */
  day(day = today()): { total: Tally; byModel: Record<string, Tally> } {
    const total = emptyTally();
    const byModel: Record<string, Tally> = {};
    for (const [model, tasks] of Object.entries(this.file.days[day] ?? {})) {
      const m = (byModel[model] = emptyTally());
      for (const t of Object.values(tasks)) sum(m, t);
      sum(total, m);
    }
    return { total, byModel };
  }

  /** Every day, every model. */
  total(): Tally {
    const t = emptyTally();
    for (const day of Object.keys(this.file.days)) sum(t, this.day(day).total);
    return t;
  }

  /** What each payer spent: on a day, or (without one) on every day. */
  payers(day?: string): Record<string, Tally> {
    const out: Record<string, Tally> = {};
    for (const d of day ? [day] : Object.keys(this.file.payers)) for (const [chi, t] of Object.entries(this.file.payers[d] ?? {})) sum((out[chi] ??= emptyTally()), t);
    return out;
  }

  /** What each of the Sculptor's specialties cost: on a day, or (without one) on every day (T468). */
  specialties(day?: string): Record<string, Tally> {
    const out: Record<string, Tally> = {};
    for (const d of day ? [day] : Object.keys(this.file.specialties)) for (const [s, t] of Object.entries(this.file.specialties[d] ?? {})) sum((out[s] ??= emptyTally()), t);
    return out;
  }

  /** The most expensive tasks of a day. */
  tasks(day = today()): Array<{ model: string; task: string; tally: Tally }> {
    const out: Array<{ model: string; task: string; tally: Tally }> = [];
    for (const [model, tasks] of Object.entries(this.file.days[day] ?? {})) for (const [task, tally] of Object.entries(tasks)) out.push({ model, task, tally });
    return out.sort((a, b) => b.tally.usd - a.tally.usd);
  }

  toJson(): string {
    const round = (t: Tally): Tally => ({ ...t, usd: Math.round(t.usd * 1e6) / 1e6 });
    const giorni: UsageFile['days'] = {};
    for (const day of Object.keys(this.file.days).sort())
      for (const [model, tasks] of Object.entries(this.file.days[day]))
        for (const [task, t] of Object.entries(tasks)) ((giorni[day] ??= {})[model] ??= {})[task] = round(t);
    const paganti: NonNullable<UsageFile['payers']> = {};
    for (const day of Object.keys(this.file.payers).sort())
      for (const chi of Object.keys(this.file.payers[day]).sort()) (paganti[day] ??= {})[chi] = round(this.file.payers[day][chi]);
    const masterPaid: NonNullable<UsageFile['masterPaid']> = {};
    for (const day of Object.keys(this.file.masterPaid).sort())
      for (const chi of Object.keys(this.file.masterPaid[day]).sort()) (masterPaid[day] ??= {})[chi] = round(this.file.masterPaid[day][chi]);
    const specialties: NonNullable<UsageFile['specialties']> = {};
    for (const day of Object.keys(this.file.specialties).sort())
      for (const s of Object.keys(this.file.specialties[day]).sort()) (specialties[day] ??= {})[s] = round(this.file.specialties[day][s]);
    // Only where the master paid for someone (T372), only where a call said its specialty (T468): every other universe's file stays as it was.
    return JSON.stringify({ prices: PRICES_READ_ON, days: giorni, payers: paganti, ...(Object.keys(masterPaid).length ? { masterPaid } : {}), ...(Object.keys(specialties).length ? { specialties } : {}) } satisfies UsageFile, null, 1) + '\n';
  }
}

/** The seconds of play before the spending of a session is projected to an hour (T496): before them a call or two would say too much. */
export const PACE_SECONDS = 120;

/** What a session spends in an hour at its pace (T496, D69.4): its dollars over the seconds played, from `PACE_SECONDS` on; undefined before. */
export function hourlyPace(usd: number, seconds: number): number | undefined {
  if (!Number.isFinite(usd) || !Number.isFinite(seconds) || seconds < PACE_SECONDS) return undefined;
  return (Math.max(0, usd) * 3600) / seconds;
}

/**
 * The spending of the session as a wanderer is shown it (T496, D69.4), out of the world (rule 0: only the interface says it): `world` alone and
 * for the master, everything the models cost; `mine` in a multiplayer game where everyone pays: what this wanderer asked, and the common expenses
 * of the session, divided between who plays; `master` where the master pays the match: what this wanderer asked, which the master pays.
 * The dollars are the usage log's (`Tally.usd`: what the provider said where it says, else the price list), without the platform's fee.
 */
export interface SpendView {
  whose: 'world' | 'mine' | 'master';
  session: number;
  /** `session` projected to an hour (`hourlyPace`); absent in the first `PACE_SECONDS`. */
  hour?: number;
  /** `mine`: the common expenses of the session, all of them. */
  common?: number;
}

const WHOSE: ReadonlySet<SpendView['whose']> = new Set(['world', 'mine', 'master']);
const money = (v: unknown, digits: number): number | undefined => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v * 10 ** digits) / 10 ** digits : undefined);

/** A spending as it goes on the wire (T496): the dollars to a thousandth, the hour to a cent, so that the state is not sent again at every tick. */
export function shownSpend(v: SpendView): SpendView {
  const hour = money(v.hour, 2);
  const common = money(v.common, 3);
  return { whose: v.whose, session: money(v.session, 3) ?? 0, ...(hour !== undefined ? { hour } : {}), ...(common !== undefined ? { common } : {}) };
}

/** A spending read from the wire (T496): what it is not is dropped; undefined if it says nothing usable. */
export function readSpend(raw: unknown): SpendView | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const whose = typeof r.whose === 'string' && WHOSE.has(r.whose as SpendView['whose']) ? (r.whose as SpendView['whose']) : undefined;
  const session = money(r.session, 9);
  if (!whose || session === undefined) return undefined;
  const hour = money(r.hour, 9);
  const common = money(r.common, 9);
  return { whose, session, ...(hour !== undefined ? { hour } : {}), ...(common !== undefined ? { common } : {}) };
}

/** "$0.0123" (four decimals under a cent), "$1.23". */
export const usd = (v: number | undefined) => (v === undefined ? 'n.d.' : v < 0.01 ? `$${v.toFixed(4)}` : `$${v.toFixed(2)}`);

/** One line for a panel: calls, tokens and dollars. */
export function tallyLine(t: Tally): string {
  const k = (n: number) => (n >= 10_000 ? `${Math.round(n / 1000)}k` : String(n));
  return `${t.calls} chiamate · ${usd(t.usd)}${t.unpriced ? ` (+${t.unpriced} senza prezzo)` : ''} · input ${k(t.prompt)}${t.cached ? ` (cache ${k(t.cached)})` : ''} · risposta ${k(t.output)} · ragionamento ${k(t.thoughts)}${t.stored ? ` · cache esplicita ${k(Math.round(t.stored))} token·ora` : ''}${t.timeouts ? ` · ${t.timeouts} scadute` : ''}${t.retries ? ` · ${t.retries} ripetute` : ''}`;
}

/** Whether a model has a price (estimated or published) on a day. */
export const priced = (model: string, day?: string) => !!priceOf(model, day);
