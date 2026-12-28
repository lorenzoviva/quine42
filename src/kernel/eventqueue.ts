// The events the modules hear (T773, ADR-0421; primitive E of T183, docs/design/confine-kernel-universo.md § 5.1): what happens in the
// world (a thing broken, an item taken, a place seen again, the evening) and what a module says with `bus.emit`, kept in a queue and
// given at the next tick to the modules whose manifest names them (`events`), as `M.on_event(name, data)`. Never inside the call that
// said them: no re-entry, and a loop between two modules is so many events a tick, not a block.
//
// Here is the queue and its ceilings (`LUA_LIMITS.events`, contract.ts): pure, no Lua and no world. The kernel says the events
// (`Kernel.happened`, `Host.emit`) and delivers them (`Kernel.hearEvents`), as the wanderer who caused each one.

import { LUA_LIMITS, MODULE_EVENT, OWN_EVENTS, SPREAD_EVENTS } from './contract';

const LIMITS = LUA_LIMITS.events;

/** The data of an event: a table, or a list, of plain data. */
export type EventData = Record<string, unknown> | unknown[];

/** An event waiting to be heard. */
export interface Pending {
  /** As the listeners name it: an event of the kernel (`item:taken`), or `lua:<name>` for what a module said. */
  name: string;
  /** Plain data, checked: each listener gets a copy of its own. */
  data: EventData;
  /** The wanderer who caused it: it is heard as them. */
  chi?: string;
  /** The tick it was said at: it is heard after it. */
  tick: number;
  /** The listener that hears it next, in the list of its listeners. */
  at: number;
  /** The one module it is for (T786): of those that listen to it, nobody else hears it. */
  to?: string;
  /**
   * How many answers of the Council stand between it and what began it (T786): the answer to a question is one more than the question, and
   * what a module says while it hears an event carries that event's. A question asked while hearing it is of this generation.
   */
  hop?: number;
  /** What a module does by itself since a timer asked from a timer (T854): no wanderer pays for a question asked while hearing it, nor for what comes of it. */
  alone?: true;
}

/** Why an event was not taken: its module said too many in the tick, or the queue has no room. */
export type Refusal = 'share' | 'full';

/**
 * The data of an event as plain data within the ceilings, or why not: only numbers (finite), texts, booleans, and lists and tables of
 * them, at most `dataDepth` tables deep and `dataSize` characters as JSON. A copy: what the module keeps of its table is not what is heard.
 */
export function eventData(value: unknown): { data: EventData } | { reason: string } {
  if (value === undefined || value === null) return { data: {} };
  if (typeof value !== 'object') return { reason: 'i dati di un evento sono una tabella' };
  let reason = '';
  const copy = (v: unknown, depth: number, where: string): unknown => {
    if (reason) return undefined;
    if (typeof v === 'string' || typeof v === 'boolean') return v;
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) reason = `${where || 'un valore'} non è un numero finito`;
      return v;
    }
    if (v === null || typeof v !== 'object') {
      reason = `${where || 'un valore'} non è un dato (numeri, testi, booleani, tabelle)`;
      return undefined;
    }
    if (depth >= LIMITS.dataDepth.value) {
      reason = `tabelle annidate oltre ${LIMITS.dataDepth.value} livelli`;
      return undefined;
    }
    if (Array.isArray(v)) return v.map((x, i) => copy(x, depth + 1, `${where}[${i + 1}]`));
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      // A field a module emptied (nil) is not there, as it is not for Lua.
      if (x === undefined || x === null || k === '__proto__') continue;
      out[k] = copy(x, depth + 1, where ? `${where}.${k}` : k);
    }
    return out;
  };
  const data = copy(value, 0, '') as EventData;
  if (reason) return { reason };
  const size = JSON.stringify(data).length;
  if (size > LIMITS.dataSize.value) return { reason: `${size} caratteri di dati, al più ${LIMITS.dataSize.value}` };
  return { data };
}

/** A module that listens: its id, the events its manifest names, where it stands among the systems. */
export interface Listener {
  id: string;
  events: readonly string[];
  order: number;
}

const NOBODY: readonly string[] = [];

export class EventQueue {
  /** Who listens to each event, in the order they hear it: the systems' order, then the id. */
  private heard = new Map<string, string[]>();
  /** The events waiting, in the order they were said; and those heard by one module a tick, apart. */
  private queue: Pending[] = [];
  private slow: Pending[] = [];
  /** How many of those waiting the modules said. */
  private fromModules = 0;
  /** What each module said or caused in the tick `counted`. */
  private shares = new Map<string, number>();
  private counted = -1;

  /** The listeners of a universe, read again when its modules change. */
  subscribe(listeners: Iterable<Listener>): void {
    this.heard.clear();
    const sorted = [...listeners].sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    for (const l of sorted)
      for (const name of new Set(l.events.slice(0, LIMITS.subscriptions.value))) {
        const list = this.heard.get(name);
        if (list) list.push(l.id);
        else this.heard.set(name, [l.id]);
      }
  }

  /** Who hears an event, in order. */
  listeners(name: string): readonly string[] {
    return this.heard.get(name) ?? NOBODY;
  }

  /** Who hears an event waiting, in order: its listeners, or of them the one module it is for. */
  hearers(e: Pending): readonly string[] {
    const all = this.listeners(e.name);
    if (e.to === undefined) return all;
    return all.includes(e.to) ? [e.to] : NOBODY;
  }

  /** Whether a module listens to an event. */
  listens(id: string, name: string): boolean {
    return this.listeners(name).includes(id);
  }

  /** Whether anybody hears it: an event nobody listens to is never kept. */
  hears(name: string): boolean {
    return this.heard.has(name);
  }

  /**
   * An event is said at `tick`. `by` is the module running when it happened (the one that said it, or whose call caused it): it counts
   * on that module's share of the tick. Kept, or the refusal: over the share, or no room in the queue (what the modules say leaves room
   * for what the kernel says). Nothing is kept, and nothing counted, of an event nobody listens to.
   */
  push(name: string, data: EventData, tick: number, opts: { chi?: string; by?: string; to?: string; hop?: number; alone?: boolean } = {}): true | Refusal {
    if (!this.heard.has(name)) return true;
    // An event for one module that does not listen to it is nobody's: nothing is kept. Nor one that is always for one module, said for none.
    if (opts.to !== undefined ? !this.listens(opts.to, name) : OWN_EVENTS.has(name)) return true;
    if (tick !== this.counted) {
      this.counted = tick;
      this.shares.clear();
    }
    if (opts.by !== undefined) {
      const n = (this.shares.get(opts.by) ?? 0) + 1;
      this.shares.set(opts.by, n);
      if (n > LIMITS.emits.value) return 'share';
    }
    const fromModule = name.startsWith(MODULE_EVENT);
    if (this.size >= LIMITS.pending.value || (fromModule && this.fromModules >= LIMITS.fromModules.value)) return 'full';
    if (fromModule) this.fromModules++;
    (SPREAD_EVENTS.has(name) ? this.slow : this.queue).push({ name, data, tick, at: 0, ...(opts.chi !== undefined ? { chi: opts.chi } : {}), ...(opts.to !== undefined ? { to: opts.to } : {}), ...(opts.hop ? { hop: opts.hop } : {}), ...(opts.alone ? { alone: true as const } : {}) });
    return true;
  }

  /** The first event said before `tick` that someone has still to hear; undefined when there is none. */
  head(tick: number): Pending | undefined {
    const e = this.queue[0];
    return e && e.tick < tick ? e : undefined;
  }

  /** The first of the events heard by one module a tick (`spread`), said before `tick`. */
  slowHead(tick: number): Pending | undefined {
    const e = this.slow[0];
    return e && e.tick < tick ? e : undefined;
  }

  /** The event at the head of its queue has been heard by all its listeners. */
  done(e: Pending): void {
    const list = this.queue[0] === e ? this.queue : this.slow[0] === e ? this.slow : undefined;
    if (!list) return;
    list.shift();
    if (e.name.startsWith(MODULE_EVENT)) this.fromModules--;
  }

  /** Pulls a specific queued policy offer event out of the queue for synchronous delivery without disturbing other events (T791). */
  takeOffer(offer: string): Pending | undefined {
    const i = this.queue.findIndex((e) => !Array.isArray(e.data) && (e.data as { offer?: unknown }).offer === offer);
    if (i < 0) return undefined;
    const [e] = this.queue.splice(i, 1);
    if (e.name.startsWith(MODULE_EVENT)) this.fromModules--;
    return e;
  }

  /** How many events wait. */
  get size(): number {
    return this.queue.length + this.slow.length;
  }

  /** Nothing waits any more: the world was put back, and what was said was of the one before. */
  clear(): void {
    this.queue = [];
    this.slow = [];
    this.fromModules = 0;
    this.shares.clear();
  }
}
