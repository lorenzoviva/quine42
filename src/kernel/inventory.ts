// Inventories: fixed slots, stacks, weight, one equipped slot, the slots worn on the body (T290). Pure functions over component data,
// shared by the player and by NPCs (who can give things away).

import { KEPT, keptFrom, keptOut, readShow, type ItemData, type ItemShow, type Keeps } from './itemdata';
import { readThing, thingSeed, type CarriedThing } from './moving';
import type { ItemSpec } from './types';
import type { WornZone } from '../mj/worn';

/** Beside what is written here a place keeps the data of its thing (`KEPT`, T856, itemdata.ts): never stacked, never split. */
export interface Slot extends Keeps {
  item: string;
  count: number;
  /** Contents, for items that are containers (bags, pouches): never stacked. */
  inv?: Inventory;
  /** A thing of the world carried (T292, ADR-0168): who it is and its state; never stacked, never split, never in a bag. */
  thing?: CarriedThing;
}

export interface Inventory {
  slots: Array<Slot | null>;
  /** Index of the equipped slot (the item held in hand), or null. */
  equipped: number | null;
  /**
   * What is worn on the body (T290, ADR-0180): zone → the slot of the thing, which stays in the inventory. A mark follows its thing
   * when it moves, and goes when its slot empties; absent when nothing is worn. Who reads it does not trust it (`wornSlots`).
   */
  worn?: Partial<Record<WornZone, number>>;
}

export const SLOTS = 24;
export const HOTBAR = 6;
/** Weight carried without slowing down. */
export const CARRY_CAPACITY = 20;

export type ItemLookup = (item: string) => ItemSpec | undefined;

export function newInventory(size = SLOTS): Inventory {
  return { slots: Array.from({ length: size }, () => null), equipped: null };
}

/** Whether what is in a place is one thing of its own, with what is in it, who it is or what it knows of itself: it goes whole, into a place of its own. */
export const isWhole = (s: Slot | null | undefined): boolean => !!s && !!(s.inv || s.thing || s[KEPT]);

/** What follows a thing from a place to another beside its item: its contents, who it is, its data. */
export const wholeOf = (s: Partial<Slot>): Pick<Slot, 'inv' | 'thing' | typeof KEPT> => ({ ...(s.inv ? { inv: s.inv } : {}), ...(s.thing ? { thing: s.thing } : {}), ...(s[KEPT] ? { [KEPT]: s[KEPT] } : {}) });

const maxStack = (spec: ItemSpec | undefined) => (spec?.stackable ? Math.max(1, spec.maxStack) : 1);

/** The zones whose mark is on a slot. */
const wornAt = (inv: Inventory, i: number): WornZone[] => (inv.worn ? (Object.keys(inv.worn) as WornZone[]).filter((z) => inv.worn![z] === i) : []);

/** What a slot has on comes off (T290): the thing stays where it is. */
export function takeOff(inv: Inventory, i: number): void {
  if (!inv.worn) return;
  for (const z of wornAt(inv, i)) delete inv.worn[z];
  if (!Object.keys(inv.worn).length) delete inv.worn;
}

/** A slot that emptied: what was held or worn from it is not any more. */
export function emptied(inv: Inventory, i: number): void {
  if (inv.equipped === i) inv.equipped = null;
  takeOff(inv, i);
}

/** The marks worn on two slots trade places (a swap), or those of `from` go to `to` (a stack merged whole). */
function moveWorn(inv: Inventory, from: number, to: number, swap: boolean): void {
  if (!inv.worn) return;
  const a = wornAt(inv, from);
  const b = swap ? wornAt(inv, to) : [];
  for (const z of a) inv.worn[z] = to;
  for (const z of b) inv.worn[z] = from;
}

/** Whether a slot is worn (T290). */
export const isWorn = (inv: Inventory, i: number): boolean => wornAt(inv, i).length > 0;

/** Adds up to n items; returns how many fit. */
export function addItem(inv: Inventory, item: string, n: number, spec: ItemSpec | undefined): number {
  let left = Math.max(0, Math.floor(n));
  const cap = maxStack(spec);
  for (const s of inv.slots) {
    if (!left) break;
    if (s && s.item === item && s.count < cap && !s[KEPT]) {
      const k = Math.min(left, cap - s.count);
      s.count += k;
      left -= k;
    }
  }
  for (let i = 0; i < inv.slots.length && left; i++) {
    if (inv.slots[i]) continue;
    const k = Math.min(left, cap);
    inv.slots[i] = { item, count: k };
    left -= k;
  }
  return Math.floor(n) - left;
}

/** Removes up to n items (those with data of their own after the others, equipped and worn slots last); returns how many were removed. */
export function removeItem(inv: Inventory, item: string, n: number): number {
  let left = Math.max(0, Math.floor(n));
  const kept = (i: number) => (i === inv.equipped || isWorn(inv, i) ? 2 : 0) + (inv.slots[i]?.[KEPT] ? 1 : 0);
  const order = inv.slots.map((_, i) => i).sort((a, b) => kept(a) - kept(b) || b - a);
  for (const i of order) {
    const s = inv.slots[i];
    if (!left) break;
    if (!s || s.item !== item) continue;
    const k = Math.min(left, s.count);
    s.count -= k;
    left -= k;
    if (s.count <= 0) {
      inv.slots[i] = null;
      emptied(inv, i);
    }
  }
  // Then from inside bags.
  for (const s of inv.slots) {
    if (!left) break;
    if (s?.inv) left -= removeItem(s.inv, item, left);
  }
  return Math.floor(n) - left;
}

/** How many, including what is inside bags and pouches. */
export function countItem(inv: Inventory, item: string): number {
  return inv.slots.reduce((n, s) => n + (s && s.item === item ? s.count : 0) + (s?.inv ? countItem(s.inv, item) : 0), 0);
}

/** Drag and drop: merges stacks of the same item, otherwise (two things each of its own, T856) swaps. The equipped and worn marks follow their items. */
export function moveSlot(inv: Inventory, from: number, to: number, lookup: ItemLookup): void {
  if (from === to || !inv.slots[from]) return;
  const a = inv.slots[from]!;
  const b = inv.slots[to];
  if (b && b.item === a.item && !isWhole(a) && !isWhole(b)) {
    const k = Math.min(a.count, maxStack(lookup(a.item)) - b.count);
    b.count += k;
    a.count -= k;
    if (a.count <= 0) {
      inv.slots[from] = null;
      if (inv.equipped === from) inv.equipped = to;
      // The stack it went into is worn now if this one was (the same thing, the same zone).
      moveWorn(inv, from, to, false);
    }
    return;
  }
  inv.slots[to] = a;
  inv.slots[from] = b;
  if (inv.equipped === from) inv.equipped = to;
  else if (inv.equipped === to) inv.equipped = b ? from : null;
  moveWorn(inv, from, to, true);
}

/** Takes n items out of a slot (all if omitted). */
export function takeFromSlot(inv: Inventory, index: number, n?: number): Slot | null {
  const s = inv.slots[index];
  if (!s) return null;
  const k = Math.min(s.count, n ?? s.count);
  s.count -= k;
  if (s.count <= 0) {
    inv.slots[index] = null;
    emptied(inv, index);
    // A bag leaves with what is inside it, a thing of the world with who it is (T292), a lantern with its oil (T856).
    if (isWhole(s)) return { item: s.item, count: k, ...wholeOf(s) };
  }
  return { item: s.item, count: k };
}

/** Puts a taken slot back somewhere: what is a thing of its own (`isWhole`) into an empty slot, the rest stacked. */
export function putSlot(inv: Inventory, slot: Slot, spec: ItemSpec | undefined): number {
  if (!isWhole(slot)) return addItem(inv, slot.item, slot.count, spec);
  const i = inv.slots.indexOf(null);
  if (i < 0) return 0;
  inv.slots[i] = { item: slot.item, count: 1, ...wholeOf(slot) };
  return 1;
}

export function totalWeight(inv: Inventory, lookup: ItemLookup): number {
  return inv.slots.reduce((w, s) => w + (s ? (lookup(s.item)?.weight ?? 1) * s.count + (s.inv ? totalWeight(s.inv, lookup) : 0) : 0), 0);
}

/**
 * An inventory as a file of the universe holds it (a bag lying somewhere, with what is in it, T291), or undefined: only slots with an item
 * and a whole count, and bags in them a little deep; nothing held. What is not that is left out, never thrown at the world. Not who a
 * thing of the world carried is (T292): a bag holds no furniture.
 */
export function readInventory(v: unknown, depth = 0): Inventory | undefined {
  if (!v || typeof v !== 'object' || depth > 2) return undefined;
  const slots = (v as { slots?: unknown }).slots;
  if (!Array.isArray(slots) || slots.length < 1 || slots.length > SLOTS) return undefined;
  return {
    slots: slots.map((s) => {
      if (!s || typeof s !== 'object') return null;
      const { item, count, inv } = s as Record<string, unknown>;
      if (typeof item !== 'string' || typeof count !== 'number' || !Number.isInteger(count) || count < 1) return null;
      const bag = readInventory(inv, depth + 1);
      const kept = count === 1 ? keptFrom(s) : undefined;
      return { item, count: Math.min(count, 999), ...(bag ? { inv: bag } : {}), ...(kept ? { [KEPT]: kept } : {}) };
    }),
    equipped: null,
  };
}

/** A place as a file has it (T856): what the kernel keeps of its thing written out, and nothing that Lua wrote under the same names. */
export function savedSlot<T extends Slot>(s: T): T {
  const kept = s[KEPT];
  if (!kept && !('data' in s) && !('show' in s) && (!s.inv || savedInventory(s.inv) === s.inv)) return s;
  const { data: _, show: __, ...rest } = s as T & { data?: unknown; show?: unknown };
  return { ...rest, ...(s.inv ? { inv: savedInventory(s.inv) } : {}), ...keptOut(kept) } as unknown as T;
}

/** An inventory as a file has it (T856): the same one where nothing in it has data. */
export function savedInventory(inv: Inventory): Inventory {
  if (!Array.isArray(inv?.slots)) return inv;
  let same = true;
  const slots = inv.slots.map((s) => {
    const out = s && typeof s === 'object' ? savedSlot(s) : s;
    if (out !== s) same = false;
    return out;
  });
  return same ? inv : { ...inv, slots };
}

/** The place a file has, read (T856): the data of its thing where the kernel keeps it, those that do not hold left out. In place. */
export function restoredSlot<T extends Slot>(s: T): T {
  const kept = s.count === 1 ? keptFrom(s) : undefined;
  delete (s as { data?: unknown }).data;
  delete (s as { show?: unknown }).show;
  if (kept) s[KEPT] = kept;
  if (s.inv) restoredInventory(s.inv);
  return s;
}

/** An inventory from a file (T856), in place: what `savedInventory` wrote out goes back where the kernel keeps it. */
export function restoredInventory(inv: Inventory): Inventory {
  if (Array.isArray(inv?.slots)) for (const s of inv.slots) if (s && typeof s === 'object') restoredSlot(s);
  return inv;
}

/** A copy of an inventory, with the data of what is in it (T856): `structuredClone` and JSON leave them behind. */
export const cloneInventory = (inv: Inventory): Inventory => restoredInventory(JSON.parse(JSON.stringify(savedInventory(inv))) as Inventory);

/** What a bag shows of the thing in a place (T856): what its module said, or on a client what the server says it said. */
export const shownOf = (s: Slot | null | undefined): ItemShow | undefined => s?.[KEPT]?.show;

/**
 * A place of an inventory, or of a container, as Lua reads it (`inventory.list`, T856), counted from 1. What is inside a bag has no `slot` but `bag`, the
 * place of the bag: a code that took its place there for one of the inventory would write on another thing.
 */
export interface PlaceSeen {
  slot?: number;
  item: string;
  count: number;
  data?: ItemData;
  bag?: number;
}

/** What is in an inventory, place by place, with what is in its bags after them. */
export function heldIn(inv: Inventory, bag?: number): PlaceSeen[] {
  const out: PlaceSeen[] = [];
  inv.slots.forEach((s, i) => s && typeof s === 'object' && out.push({ ...(bag === undefined ? { slot: i + 1 } : { bag }), item: s.item, count: s.count, ...(s[KEPT] ? { data: s[KEPT].data } : {}) }));
  if (bag === undefined) inv.slots.forEach((s, i) => s?.inv && out.push(...heldIn(s.inv, i + 1)));
  return out;
}

/** The thing of the world a slot carries (T292), read without trusting it: the wanderer's file is the universe's, and Lua writes slots. */
export const thingOf = (slot: Slot | null | undefined): CarriedThing | undefined => (slot ? readThing(slot.thing) : undefined);

/**
 * An inventory as a client sees it (T292, T856), place by place and field by field: what is there and how many, what is in its bags, of a
 * thing of the world the seed of its look, of a thing with data what its module says to show. Who a thing is, its state and its data stay on
 * the server. Not an `Inventory`: what goes on the wire, read by `restoredShown`.
 */
export function shownInventory(inv: Inventory): unknown {
  return {
    slots: inv.slots.map((s) => {
      if (!s) return s;
      const seed = s.thing ? thingSeed(s) : undefined, show = shownOf(s);
      return { item: s.item, count: s.count, ...(s.inv ? { inv: shownInventory(s.inv) } : {}), ...(seed !== undefined ? { thing: { seed } } : {}), ...(show ? { show } : {}) };
    }),
    equipped: inv.equipped,
    ...(inv.worn ? { worn: inv.worn } : {}),
  };
}

/** What came on the wire (T856), in place: what is shown of a thing goes where its data would be, and follows it while the client moves it about. */
export function restoredShown(inv: Inventory): Inventory {
  for (const s of Array.isArray(inv?.slots) ? inv.slots : []) {
    if (!s || typeof s !== 'object') continue;
    const show = readShow((s as { show?: unknown }).show);
    delete (s as { show?: unknown }).show;
    if (show) s[KEPT] = { data: {}, show };
    if (s.inv) restoredShown(s.inv);
  }
  return inv;
}

/** What F says with nothing in hand, alone and on a client of a game of many (T783). */
export const EMPTY_HANDED = 'Non impugni nulla (1–6 o inventario).';

export function equippedItem(inv: Inventory): string | null {
  return inv.equipped !== null ? (inv.slots[inv.equipped]?.item ?? null) : null;
}
