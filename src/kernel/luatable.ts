// A table of Lua as JS holds it (T804, ADR-0435). A list is an array (Lua's 1 is JS's 0), any other table an object; what the two languages do
// not share is here, pure, for whoever reads such a value: the crossing (sandbox.ts), a panel that shows a list a module fills (modulepanel.ts).
//
// Two things a JS object cannot say by itself. Which keys were numbers: Lua's `t[17]` and `t["17"]` are two fields, so the number is written as
// Lua writes it, `{"[17]": …}`, on disk too. And whether `{}` is a list or a table still to be filled: nobody knows until something is put in
// it, so an object whose numbers go 1, 2, 3… is a list for whoever counts it (`lengthOf`) or shows it (`listed`), and stays an object.

const NUMBER_KEY = /^\[(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)\]$/;
const OPEN = '['.charCodeAt(0);

/** The number `k` of Lua as the key of an object. */
export const numberKey = (k: number): string => `[${k}]`;

/** The number a key of an object stands for, or undefined where it is a text. */
export function keyNumber(name: string): number | undefined {
  const m = name.charCodeAt(0) === OPEN ? NUMBER_KEY.exec(name) : null;
  return m ? Number(m[1]) : undefined;
}

/**
 * The key the number `k` of Lua has in an object. Until 0.14.53 what a module wrote by number through a view was kept under the text of the
 * number before (`"16"` for 17): where an object has that one and not today's, it is still that one, to read and to write, so what a world
 * saved then reads as it did.
 */
export function numberField(o: object, k: number): string {
  const now = numberKey(k);
  if (Object.hasOwn(o, now)) return now;
  const before = String(k - 1);
  return Object.hasOwn(o, before) ? before : now;
}

const empty = (v: unknown): boolean => v === undefined || v === null;

/**
 * How long a table is, as Lua's `#` counts it: a list up to its last element that is something, an object up to where its numbers stop. Like
 * Lua's, with a hole in the middle it is one of the places after which there is nothing, found without counting them all.
 */
export function lengthOf(o: object): number {
  if (Array.isArray(o)) {
    let n = o.length;
    while (n > 0 && empty(o[n - 1])) n--;
    return n;
  }
  const has = (k: number): boolean => !empty((o as Record<string, unknown>)[numberField(o, k)]);
  if (!has(1)) return 0;
  let there = 1, not = 2;
  while (has(not)) [there, not] = [not, not * 2];
  while (not - there > 1) {
    const k = Math.floor((there + not) / 2);
    if (has(k)) there = k;
    else not = k;
  }
  return there;
}

/** A value as the list it is for Lua: an array, or an object with numbers 1, 2, 3… and nothing else; undefined for the rest, `{}` too. */
export function listed(v: unknown): unknown[] | undefined {
  if (Array.isArray(v)) return v;
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  const n = lengthOf(o);
  if (!n || Object.values(o).filter((x) => !empty(x)).length !== n) return undefined;
  return Array.from({ length: n }, (_, i) => o[numberField(o, i + 1)]);
}
