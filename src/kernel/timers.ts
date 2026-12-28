// A module asks to be called back later (T854, ADR-0465): `world.after(seconds, name, data)` gives a ticket, and when those seconds of the
// world have passed the module that asked, and nobody else, hears the event `timer` once, with its data. Only a system has an `update`: a
// thing, a tool or an inhabitant had no way to put out a light by itself, or to stop following.
//
// Here is what waits and what bounds it (`LUA_LIMITS.timers`, contract.ts): pure, no Lua and no world. The kernel reads what a module asks
// (`Kernel.afterAsked`), says those that are due on the queue of the events (`Kernel.timersTick`) and keeps them in the save beside the hour
// they are counted in (`world/state.json → timers`): they stand still with the world, and last like the store of their module.

import { LUA_LIMITS, moduleEventName, type AfterReason } from './contract';
import { eventData, type EventData } from './eventqueue';
import { stripLuaText } from './libraries';

const L = LUA_LIMITS.timers;

/** The event a timer is heard as. */
export const TIMER_EVENT = 'timer';
/** The entries read from a saved state at most: a file written by hand does not fill the memory. */
const MAX_SAVED = 4096;
const ID_RE = /^t[a-z0-9]{1,32}$/;

/**
 * What a timer speaks of (`thing` in its data), so that it is found again: the entity it was, and who that is at every opening of the world
 * (its origin, or the wanderer whose body it is). A number alone would name another thing in the world opened again.
 */
export interface TimerThing {
  id?: number;
  origin?: string;
  chi?: string;
}

/** A module's timer, waiting. */
export interface Timer {
  id: string;
  /** The module that asked: the only one that hears it, or takes it back. */
  by: string;
  /** The second of the world it is due at. */
  at: number;
  name: string;
  data: EventData;
  thing?: TimerThing;
  /** The wanderer it was asked for: it is heard as them. */
  chi?: string;
  /** How many answers of the Council stand before it (T786): waiting is no way around the one hop. */
  hop?: number;
  /** Asked while another was heard: from here on it is the module's own doing, and what it asks the Council the world pays. */
  chain?: true;
}

/** Whether a code asks to be called back: then its module listens to `timer`, and the kernel writes it in its manifest. */
export const asksTimers = (logic: string): boolean => /\bworld\s*[.:]\s*after\b/.test(stripLuaText(logic));

/** The events of a generated module: those the Engineer said, and `timer` where its code asks for one (as `uses` and `aim`: what the code does, the kernel says). */
export const eventsOf = (said: readonly string[], logic: string): string[] => (asksTimers(logic) && !said.includes(TIMER_EVENT) ? [...said, TIMER_EVENT] : [...said]);

/**
 * What a module asked, read without trusting it (rule 7), or why not: the word Lua gets, and the reason of its fault in Italian. A time that
 * is too near is the nearest there may be; one too far is refused, for a timer that rang before its hour would be wrong. `day`: the seconds
 * of a day of the world. The `thing` of its data comes apart: the kernel says who it is.
 */
export function readAfter(seconds: unknown, name: unknown, data: unknown, day: number): { seconds: number; name: string; data: EventData; thing?: number } | { why: AfterReason; reason: string } {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds)) return { why: 'seconds', reason: 'i secondi sono un numero finito' };
  if (seconds > L.days.value * day) return { why: 'seconds', reason: `al più ${L.days.value} giorni del mondo (${Math.round(L.days.value * day)} secondi), non ${Math.round(seconds)}` };
  if (typeof name !== 'string' || !moduleEventName(name)) return { why: 'name', reason: `il nome è un testo semplice (lettere minuscole, cifre, _ . : -), al più ${LUA_LIMITS.events.name.value} caratteri` };
  const clean = timerData(data);
  if ('reason' in clean) return { why: 'data', reason: clean.reason };
  const out = { seconds: Math.max(L.near.value, seconds), name };
  if (Array.isArray(clean.data)) return { ...out, data: clean.data };
  const { thing, ...rest } = clean.data;
  return typeof thing === 'number' ? { ...out, data: rest, thing } : { ...out, data: clean.data };
}

/** The data of a timer: those of an event, a table less deep (they are inside one) and shorter (they are kept). */
function timerData(raw: unknown): { data: EventData } | { reason: string } {
  const clean = eventData(raw === undefined || raw === null ? {} : { data: raw });
  if ('reason' in clean) return clean;
  const data = ((clean.data as { data?: unknown }).data ?? {}) as EventData;
  if (typeof data !== 'object') return { reason: 'i dati di un richiamo sono una tabella' };
  const size = JSON.stringify(data).length;
  return size > L.dataSize.value ? { reason: `${size} caratteri di dati, al più ${L.dataSize.value}: tieni il resto nel magazzino del modulo` } : { data };
}

/** The timers of a world, and what bounds them (rule 8e). */
export class Timers {
  private waiting = new Map<string, Timer>();
  /** Those said on the queue of the events and not heard yet: still of the module, which may take them back. */
  private said = new Set<string>();
  private seq = 0;

  get size(): number {
    return this.waiting.size;
  }

  /** How many a module has waiting. */
  count(by: string): number {
    let n = 0;
    for (const t of this.waiting.values()) if (t.by === by) n++;
    return n;
  }

  get(id: string): Timer | undefined {
    return this.waiting.get(id);
  }

  /** Why a module gets no more now, if it does not: too many of its own, or of the world. */
  refusal(by: string): 'open' | 'full' | undefined {
    if (this.count(by) >= L.open.value) return 'open';
    return this.waiting.size >= L.universe.value ? 'full' : undefined;
  }

  /** One that passed `refusal`. `salt` makes its ticket, from the seed and never from the clock. */
  add(t: Omit<Timer, 'id'>, salt: number): Timer {
    let id: string;
    do id = `t${(++this.seq).toString(36)}${(salt >>> 0).toString(36)}`;
    while (this.waiting.has(id));
    const timer: Timer = { id, ...t };
    this.waiting.set(id, timer);
    return timer;
  }

  /** A module takes back one of its own: whether there was one, not heard yet. */
  cancel(by: string, id: unknown): boolean {
    if (typeof id !== 'string' || this.waiting.get(id)?.by !== by) return false;
    this.close(id);
    return true;
  }

  /** It was heard, or nobody will: it waits no more. */
  close(id: string): void {
    this.waiting.delete(id);
    this.said.delete(id);
  }

  /** The first `most` due at an hour and not said yet, in the order they are due (of two at the same moment, the one asked first). */
  due(now: number, most: number): Timer[] {
    const out: Timer[] = [];
    for (const t of this.waiting.values()) if (t.at <= now && !this.said.has(t.id)) out.push(t);
    return out.sort((a, b) => a.at - b.at).slice(0, most);
  }

  /** It is on the queue of the events (`on`), or it left it unheard: its module could not listen just then, and it waits for it. */
  say(id: string, on: boolean): void {
    if (on) this.said.add(id);
    else this.said.delete(id);
  }

  /** Those of the modules that are gone go with them. */
  prune(gone: (by: string) => boolean): void {
    for (const t of [...this.waiting.values()]) if (gone(t.by)) this.close(t.id);
  }

  clear(): void {
    this.waiting.clear();
    this.said.clear();
  }

  /** What the save keeps, in the order they are due: those on the queue too, for they are not heard yet. The id an entity had is of this session only. */
  toSave(): Timer[] {
    return [...this.waiting.values()]
      .sort((a, b) => a.at - b.at)
      .map(({ thing, ...t }) => ({ ...t, at: Math.round(t.at * 100) / 100, ...(thing?.origin !== undefined || thing?.chi !== undefined ? { thing: { ...(thing.origin !== undefined ? { origin: thing.origin } : {}), ...(thing.chi !== undefined ? { chi: thing.chi } : {}) } } : {}) }));
  }

  /**
   * What a save says, read without trusting it (a master may write the file by hand): what is no timer within the ceilings is not there, and
   * none is due later than one asked at the hour of the save. `now`: that hour; `day`: the seconds of a day.
   */
  read(raw: unknown, now: number, day: number): void {
    this.clear();
    if (!Array.isArray(raw)) return;
    const short = (v: unknown, max: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= max;
    for (const r of raw.slice(0, MAX_SAVED)) {
      if (!r || typeof r !== 'object' || Array.isArray(r)) continue;
      const { id, by, at, name, data, thing, chi, hop, chain } = r as Record<string, unknown>;
      if (!short(id, 40) || !ID_RE.test(id) || this.waiting.has(id) || !short(by, 120) || typeof at !== 'number' || !Number.isFinite(at)) continue;
      const read = readAfter(0, name, data, day);
      if ('why' in read || this.refusal(by)) continue;
      const of = thing && typeof thing === 'object' ? (thing as Record<string, unknown>) : undefined;
      const about: TimerThing | undefined = short(of?.origin, 200) ? { origin: of.origin } : short(of?.chi, 200) ? { chi: of.chi } : undefined;
      this.waiting.set(id, {
        id,
        by,
        at: Math.min(at, now + L.days.value * day),
        name: read.name,
        data: read.data,
        ...(about ? { thing: about } : {}),
        ...(short(chi, 200) ? { chi } : {}),
        // Of a number that is not one, the most: a file does not give a question back.
        ...(hop !== undefined ? { hop: typeof hop === 'number' && Number.isInteger(hop) && hop >= 0 && hop < 100 ? hop : 100 } : {}),
        ...(chain ? { chain: true as const } : {}),
      });
    }
  }
}
