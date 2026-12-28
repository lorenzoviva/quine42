// What one thing carried knows of itself (T856, ADR-0467): the oil left in this lantern, the units left on this card. A place of a bag was
// `{item, count}`, so two lanterns were one lantern with a count, and what a module knew of each stayed in its own lists, by wanderer: who gave
// the lantern away gave it without its oil.
//
// The data of a thing is a small table its module writes (`inventory.set_data`), and with it, for who carries it, what the bag shows of it: a bar,
// a word (`ItemShow`, a closed list). Both stand in the place that holds the thing, and go with it wherever it goes (src/kernel/inventory.ts).
//
// They are under a key only the kernel has, `KEPT`. A place is a table Lua sees and may write in, the whole bag of who is no wanderer too
// (`ecs.set`): a field written there with the name of the data is not the data. Nor does it leave by accident: JSON has no such key, so a file or a
// client gets it only from who writes it out on purpose (`savedInventory`, `shownInventory`).

import { LUA_LIMITS } from './contract';
import { eventData } from './eventqueue';

const L = LUA_LIMITS.carried;

/** The data of a thing: a table of numbers, texts and booleans, and of such tables. */
export type ItemData = Record<string, unknown>;

/** What a bag shows of a thing beside its name: how full a bar is (0-1), a word. A text a module wrote: shown as a text, never to a model. */
export interface ItemShow {
  bar?: number;
  word?: string;
}

/** What a place keeps of the thing in it. */
export interface Kept {
  readonly data: ItemData;
  readonly show?: ItemShow;
}

/** The key of what is kept in a place, an entity lying there, a slot of a panel. Lua sees no symbol, and writes none. */
export const KEPT: unique symbol = Symbol('kept');
/** The key of a container its module keeps shut (T856): the same, for the same reasons. */
export const LOCKED: unique symbol = Symbol('locked');

export interface Keeps {
  [KEPT]?: Kept;
}

/** A short word as a bag can show it: no control nor invisible characters, the blanks collapsed, cut. */
const wordOf = (v: string): string =>
  [...v.normalize('NFC').replace(/\s+/g, ' ').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Cs}]/gu, '').trim()].slice(0, L.word.value).join('').trim();

/** What a bag shows of a thing, from what a module or a file says: only what is on the list, nothing when nothing is. */
export function readShow(raw: unknown): ItemShow | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const { bar, word } = raw as Record<string, unknown>;
  const out: ItemShow = {};
  if (typeof bar === 'number' && Number.isFinite(bar)) out.bar = Math.round(Math.min(1, Math.max(0, bar)) * 1000) / 1000;
  const said = typeof word === 'string' ? wordOf(word) : '';
  if (said) out.word = said;
  return out.bar !== undefined || out.word !== undefined ? out : undefined;
}

/** The data a module gives a thing, read without trusting it (rule 7): a copy within the ceilings, or why not, in Italian. */
export function readData(raw: unknown): { data: ItemData } | { reason: string } {
  if (!raw || typeof raw !== 'object') return { reason: 'i dati di una cosa sono una tabella' };
  const clean = eventData({ data: raw });
  if ('reason' in clean) return clean;
  const data = (clean.data as { data?: unknown }).data;
  // An empty table of Lua may come as a list: it has nothing in it either way.
  if (Array.isArray(data)) return data.length ? { reason: 'i dati di una cosa sono una tabella con dei nomi, non una lista' } : { data: {} };
  const size = JSON.stringify(data).length;
  return size > L.size.value ? { reason: `${size} caratteri di dati, al più ${L.size.value}: tieni il resto nel magazzino del modulo` } : { data: data as ItemData };
}

/** What a file says a place keeps (`data`, `show`): read as a module's, and nothing when it does not hold. */
export function keptFrom(raw: unknown): Kept | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const { data, show } = raw as Record<string, unknown>;
  if (data === undefined) return undefined;
  const read = readData(data);
  if ('reason' in read) return undefined;
  const seen = readShow(show);
  return { data: read.data, ...(seen ? { show: seen } : {}) };
}

/** What a place keeps, as a file has it: the fields `data` and `show`. */
export const keptOut = (k: Kept | undefined): { data?: ItemData; show?: ItemShow } => (k ? { data: k.data, ...(k.show ? { show: k.show } : {}) } : {});
