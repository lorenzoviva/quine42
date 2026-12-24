// What a module asks the Council (T786, ADR-0426; primitive R of T183, docs/design/confine-kernel-universo.md § 5.10): a choice, a line or a
// short text, asked with `council.ask(kind, data)` and answered later with the event `council:answer`, to the module that asked and to
// nobody else. It is the one primitive that spends money without a wanderer having written anything, so everything that bounds it is here,
// in one place: what a question may be (`readAsk`, from `LUA_ASKS` of the Contract), the tickets and their ceilings (`Asks`: per module,
// per payer, the one hop from an answer to a question, the answer of before for the same question), what is kept of them when the world is
// saved (`savedAsks`).
//
// Pure: no Lua, no world, no model. The kernel decides who pays when the question is asked and writes it in the ticket
// (`Kernel.askCouncil`, rule 8i), looks up what a question refers to, asks the Council and says the answer; this file never names a payer
// of its own and never asks again by itself.

import { ASK_KINDS, LUA_ASKS, LUA_LIMITS, type AskKind, type AskReason, type LuaAsk, type LuaAskField } from './contract';
import { cleanText } from './cleantext';

const L = LUA_LIMITS.council;

/** An hour of the world, in its seconds: what the ceilings «an hour» count. */
export const ASK_HOUR = 3600;
/** The characters of a reference given as a text (a name, an id, the key of a place). */
const MAX_REF = 80;
/** The tickets read from a saved state at most: a file written by hand does not flood the world with answers. */
const MAX_SAVED = 256;
const OPTION_KEY = /^[a-z][a-z0-9_]*$/;

/** A reference as a module gives it: the id of an entity, or a text the kernel looks up (an individual, an item, a module, a place). */
export type AskRef = number | string;

/** A question as the kernel keeps it: every field read, checked and clean; nothing the module did not say, nothing the kind does not have. */
export interface AskQuestion {
  kind: AskKind;
  /** Its free texts by field (`question`, `about`): what is treated as words of a wanderer. */
  texts: Record<string, string>;
  /** What it refers to, by field (`who`, `to`, `on`, `by`), as the module gave it: the kernel looks each up. */
  refs: Record<string, AskRef>;
  /** What it chose from a closed list, by field (`mood`, `what`). */
  enums: Record<string, string>;
  /** The options of a `choose`, key → what it means, the keys in order. */
  options?: Record<string, string>;
  /** The key a `choose` is answered with when no model is asked. */
  rule?: string;
}

/** Whether a question carries free text: then it may leave only along a route that keeps nothing (rule 9). */
export const hasFreeText = (q: AskQuestion): boolean => Object.keys(q.texts).length > 0 || q.options !== undefined;

/** Every free text of a question in one, for the guard: the texts, then what the options mean. */
export const freeTextOf = (q: AskQuestion): string => [...Object.values(q.texts), ...Object.values(q.options ?? {})].join('\n');

/** Why a question is not one: the word Lua gets, and the reason for the fault of the module (in Italian, as every fault). */
export interface AskError {
  why: 'kind' | 'data';
  reason: string;
}

const isTable = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function readOptions(raw: unknown): { options: Record<string, string> } | { reason: string } {
  if (!isTable(raw)) return { reason: 'options: una tabella chiave → significato' };
  // Counted before anything is done with them: a table of a million keys is refused, not sorted.
  const all = Object.keys(raw);
  if (all.length < 2 || all.length > L.options.value) return { reason: `options: da 2 a ${L.options.value} opzioni (sono ${all.length})` };
  const keys = all.filter((k) => k !== '__proto__').sort();
  if (keys.length < 2) return { reason: `options: da 2 a ${L.options.value} opzioni` };
  const options: Record<string, string> = {};
  for (const k of keys) {
    if (k.length > L.key.value || !OPTION_KEY.test(k)) return { reason: `options: la chiave «${k.slice(0, 40)}» non è una chiave (lettere minuscole, cifre, _, al più ${L.key.value} caratteri)` };
    const text = cleanText(raw[k], L.option.value, `options.${k}`);
    if ('error' in text) return { reason: text.error };
    options[k] = text.text;
  }
  return { options };
}

function readRef(name: string, raw: unknown): { ref: AskRef } | { reason: string } {
  if (typeof raw === 'number') return Number.isInteger(raw) && raw >= 0 && raw < 2 ** 31 ? { ref: raw } : { reason: `${name}: l'id di un'entità è un numero intero` };
  const text = cleanText(raw, MAX_REF, name);
  return 'error' in text ? { reason: `${text.error} (l'id di un'entità, o un nome che il mondo conosce)` } : { ref: text.text };
}

/**
 * A question as a module asked it, read without trusting it (rule 7): a kind of the closed list and a table with the fields of that kind,
 * each of its type and within its ceiling, the required ones there, no other field, at most `dataSize` characters in all. Or why not.
 */
export function readAsk(kind: unknown, data: unknown): { question: AskQuestion } | AskError {
  if (typeof kind !== 'string' || !(ASK_KINDS as readonly string[]).includes(kind)) return { why: 'kind', reason: `i generi di domanda sono ${ASK_KINDS.join(', ')}` };
  if (!isTable(data)) return { why: 'data', reason: 'i dati di una domanda sono una tabella' };
  const spec: LuaAsk = LUA_ASKS[kind as AskKind];
  const fields = spec.fields as Record<string, LuaAskField>;
  // The fields first, by their names alone: what a kind does not have is refused before anything of it is read or measured.
  const given = Object.keys(data);
  if (given.length > Object.keys(fields).length) return { why: 'data', reason: `${kind}: ${given.length} campi, questa domanda ne ha al più ${Object.keys(fields).length} (${Object.keys(fields).join(', ')})` };
  for (const name of given) if (!Object.prototype.hasOwnProperty.call(fields, name)) return { why: 'data', reason: `${kind}: «${name.slice(0, 40)}» non è un campo di questa domanda (${Object.keys(fields).join(', ')})` };
  let size: number;
  try {
    size = JSON.stringify(data).length;
  } catch {
    return { why: 'data', reason: 'i dati di una domanda sono dati (numeri, testi, tabelle)' };
  }
  if (size > L.dataSize.value) return { why: 'data', reason: `${size} caratteri di dati, al più ${L.dataSize.value}` };
  const q: AskQuestion = { kind: kind as AskKind, texts: {}, refs: {}, enums: {} };
  const bad = (reason: string): AskError => ({ why: 'data', reason: `${kind}: ${reason}` });
  for (const [name, f] of Object.entries(fields)) {
    const raw = data[name];
    if (raw === undefined || raw === null) {
      if (f.required) return bad(`manca ${name}`);
      continue;
    }
    if (f.type === 'text') {
      const text = cleanText(raw, f.max ?? L.about.value, name);
      if ('error' in text) return bad(text.error);
      q.texts[name] = text.text;
    } else if (f.type === 'ref') {
      const ref = readRef(name, raw);
      if ('reason' in ref) return bad(ref.reason);
      q.refs[name] = ref.ref;
    } else if (f.type === 'enum') {
      if (typeof raw !== 'string' || !(f.of ?? []).includes(raw)) return bad(`${name} è uno fra ${(f.of ?? []).join(', ')}`);
      q.enums[name] = raw;
    } else if (f.type === 'options') {
      const options = readOptions(raw);
      if ('reason' in options) return bad(options.reason);
      q.options = options.options;
    }
  }
  // The rule after the options, whatever order the fields are in: it is one of their keys.
  if (q.options) {
    const rule = data.rule;
    if (typeof rule !== 'string' || !Object.prototype.hasOwnProperty.call(q.options, rule)) return bad(`rule è una delle chiavi di options (${Object.keys(q.options).join(', ')})`);
    q.rule = rule;
  }
  return { question: q };
}

/** The same question, the same text: what the answer of before is kept under (the fields in order, whatever order Lua gave them in). */
export function askKey(q: AskQuestion): string {
  const sorted = (o: Record<string, unknown>) => Object.keys(o).sort().map((k) => [k, o[k]]);
  return JSON.stringify([q.kind, sorted(q.texts), sorted(q.refs), sorted(q.enums), q.options ? sorted(q.options) : null, q.rule ?? null]);
}

/** What the answer to a `write` is. */
export interface WrittenText {
  title: string;
  text: string;
}

/** The answer to a question, as its event says it. */
export interface AskAnswer {
  ok: boolean;
  /** With `ok`: the key of an option, a line, or a title and a text. */
  answer?: string | WrittenText;
  /** With `ok`: who gave it, a model of the Council or the rule of the module. */
  by?: 'council' | 'rule';
  /** Without `ok`: why. */
  why?: AskReason;
}

/** A ticket: a question waiting for its answer. */
export interface Ticket {
  id: string;
  /** The module that asked: the only one that hears the answer. */
  by: string;
  kind: AskKind;
  /** Who pays (rule 8i): a wanderer's id or `comune`, decided by the kernel when the question was asked. Lua never says it. */
  chi: string;
  /** How many answers stand between the question and what began it: 0, or 1 for one asked while an answer was heard. */
  gen: number;
  /** The second of the world it was asked at. */
  at: number;
}

/** What is kept of a ticket when the world is saved: enough to tell its module that it was lost. */
export interface SavedAsk {
  id: string;
  by: string;
  kind: AskKind;
}

/** The tickets of a saved state (`world/state.json → asks`), read without trusting the file: a master may write it by hand. */
export function savedAsks(raw: unknown): SavedAsk[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedAsk[] = [];
  const seen = new Set<string>();
  for (const r of raw.slice(0, MAX_SAVED)) {
    if (!isTable(r)) continue;
    const { id, by, kind } = r;
    if (typeof id !== 'string' || !/^q[a-z0-9]{1,24}$/.test(id) || seen.has(id)) continue;
    if (typeof by !== 'string' || !by || by.length > 120) continue;
    if (typeof kind !== 'string' || !(ASK_KINDS as readonly string[]).includes(kind)) continue;
    seen.add(id);
    out.push({ id, by, kind: kind as AskKind });
  }
  return out;
}

/** Why a module's question gets no ticket: one hop too many, too many open, too many in the hour. */
export type TicketRefusal = 'hop' | 'open' | 'hour';

/**
 * The tickets of a world and what bounds them (rule 8e). Per module: so many open, so many in an hour of the world, one hop. Per payer:
 * so many questions and so many cents an hour of the world that go to a model, so many at once and so many waiting. And the answer a
 * question of a module had within `same` seconds, so that asking again costs nothing.
 */
export class Asks {
  private open = new Map<string, Ticket>();
  /** When each module asked, in its last hour. */
  private asked = new Map<string, number[]>();
  /** The questions of each payer that went to a model in their last hour: when, and what the calls cost so far. */
  private paid = new Map<string, Array<{ at: number; usd: number }>>();
  /** The answers of before: module and question → when it was given, and what it was. */
  private before = new Map<string, { at: number; answer: AskAnswer }>();
  /** The questions of each payer the Council is working at, and those waiting their turn. */
  private running = new Map<string, number>();
  private waiting = new Map<string, Array<() => void>>();
  private seq = 0;

  /** The ticket of an id, while it is open. */
  get(id: string): Ticket | undefined {
    return this.open.get(id);
  }

  /** How many tickets are open, in all or of a module. */
  count(by?: string): number {
    if (by === undefined) return this.open.size;
    let n = 0;
    for (const t of this.open.values()) if (t.by === by) n++;
    return n;
  }

  /** Why a module gets no ticket now, if it does not: a ceiling of its own, never of who pays. */
  refusal(by: string, gen: number, now: number): TicketRefusal | undefined {
    if (gen > L.hops.value) return 'hop';
    if (this.count(by) >= L.open.value) return 'open';
    if (this.inHour(this.asked.get(by), now).length >= L.hourly.value) return 'hour';
    return undefined;
  }

  /** A ticket for a question that passed `refusal`: counted in the module's hour. `salt` makes its id (from the seed, never from the clock). */
  issue(by: string, kind: AskKind, chi: string, gen: number, now: number, salt: number): Ticket {
    this.asked.set(by, [...this.inHour(this.asked.get(by), now), now]);
    const id = `q${(++this.seq).toString(36)}${(salt >>> 0).toString(36)}`;
    const t: Ticket = { id, by, kind, chi, gen, at: now };
    this.open.set(id, t);
    return t;
  }

  /** The answer the same question of the module had within `same` seconds of the world, if any. */
  same(by: string, key: string, now: number): AskAnswer | undefined {
    const b = this.before.get(`${by}\n${key}`);
    if (!b) return undefined;
    if (now - b.at < L.same.value && now >= b.at) return b.answer;
    this.before.delete(`${by}\n${key}`);
    return undefined;
  }

  /** An answer a call gave: the same question of the module takes it for a while. */
  remember(by: string, key: string, now: number, answer: AskAnswer): void {
    for (const [k, b] of this.before) if (now - b.at >= L.same.value || now < b.at) this.before.delete(k);
    this.before.set(`${by}\n${key}`, { at: now, answer });
  }

  /** What a payer's questions took of their hour: how many went to a model, and their dollars. */
  spent(chi: string, now: number): { asks: number; usd: number } {
    const hour = this.paidInHour(chi, now);
    return { asks: hour.length, usd: hour.reduce((s, p) => s + p.usd, 0) };
  }

  /** Whether a payer may have one more question go to a model in this hour: within the questions and the cents of an hour. */
  affords(chi: string, now: number): boolean {
    const s = this.spent(chi, now);
    return s.asks < L.payerHourly.value && s.usd * 100 < L.payerCents.value;
  }

  /** A question of a payer goes to a model: counted in their hour. */
  pays(chi: string, now: number): void {
    this.paid.set(chi, [...this.paidInHour(chi, now), { at: now, usd: 0 }]);
  }

  /** What a call for a question of a payer cost: on their last question of the hour (the dollars count, whichever question spent them). */
  cost(chi: string, now: number, usd: number): void {
    if (!(usd > 0)) return;
    const hour = this.paidInHour(chi, now);
    if (hour.length) hour[hour.length - 1].usd += usd;
    else hour.push({ at: now, usd });
    this.paid.set(chi, hour);
  }

  /** Whether a payer has room for one more question at the Council: running, or waiting its turn. */
  room(chi: string): boolean {
    return (this.running.get(chi) ?? 0) < L.running.value || (this.waiting.get(chi)?.length ?? 0) < L.waiting.value;
  }

  /**
   * The work of a question of a payer (the calls to the Council), in their turn: at most `running` of one payer together, the others
   * wait in order. False, and nothing is done, when there is no room (`room`). The work never throws: it ends with an answer.
   */
  run(chi: string, work: () => Promise<void>): boolean {
    if (!this.room(chi)) return false;
    const start = () => {
      this.running.set(chi, (this.running.get(chi) ?? 0) + 1);
      void work()
        .catch(() => undefined)
        .finally(() => {
          const n = (this.running.get(chi) ?? 1) - 1;
          if (n > 0) this.running.set(chi, n);
          else this.running.delete(chi);
          const next = this.waiting.get(chi)?.shift();
          if (!this.waiting.get(chi)?.length) this.waiting.delete(chi);
          next?.();
        });
    };
    if ((this.running.get(chi) ?? 0) < L.running.value) start();
    else this.waiting.set(chi, [...(this.waiting.get(chi) ?? []), start]);
    return true;
  }

  /** How many questions the Council is working at, and how many wait: of a payer, or of all. */
  busy(chi?: string): { running: number; waiting: number } {
    const sum = <T>(m: Map<string, T>, n: (v: T) => number) => (chi !== undefined ? (m.has(chi) ? n(m.get(chi)!) : 0) : [...m.values()].reduce((s, v) => s + n(v), 0));
    return { running: sum(this.running, (v) => v), waiting: sum(this.waiting, (v) => v.length) };
  }

  /** A ticket has its answer: it is open no more. The ticket, or undefined when it was not open (answered already, or of another world). */
  close(id: string): Ticket | undefined {
    const t = this.open.get(id);
    if (t) this.open.delete(id);
    return t;
  }

  /** The open tickets, as the save keeps them. */
  toSave(): SavedAsk[] {
    return [...this.open.values()].map((t) => ({ id: t.id, by: t.by, kind: t.kind }));
  }

  private inHour(times: number[] | undefined, now: number): number[] {
    return (times ?? []).filter((t) => now - t < ASK_HOUR && now >= t);
  }

  private paidInHour(chi: string, now: number): Array<{ at: number; usd: number }> {
    return (this.paid.get(chi) ?? []).filter((p) => now - p.at < ASK_HOUR && now >= p.at);
  }
}
