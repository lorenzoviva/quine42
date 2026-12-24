// Inventories: fixed slots, stacks, weight, one equipped slot, the slots worn on the body (T290). Pure functions over component data,
// shared by the player and by NPCs (who can give things away).

import { readThing, thingSeed, type CarriedThing } from './moving';
import type { ItemSpec } from './types';
import type { WornZone } from '../mj/worn';

export interface Slot {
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
    if (s && s.item === item && s.count < cap) {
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

/** Removes up to n items (equipped and worn slots last); returns how many were removed. */
export function removeItem(inv: Inventory, item: string, n: number): number {
  let left = Math.max(0, Math.floor(n));
  const kept = (i: number) => (i === inv.equipped || isWorn(inv, i) ? 1 : 0);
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

/** Drag and drop: merges stacks of the same item, otherwise swaps. The equipped and worn marks follow their items. */
export function moveSlot(inv: Inventory, from: number, to: number, lookup: ItemLookup): void {
  if (from === to || !inv.slots[from]) return;
  const a = inv.slots[from]!;
  const b = inv.slots[to];
  if (b && b.item === a.item) {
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
    // A bag leaves with what is inside it, a thing of the world with who it is (T292).
    if (s.inv || s.thing) return { item: s.item, count: k, ...(s.inv ? { inv: s.inv } : {}), ...(s.thing ? { thing: s.thing } : {}) };
  }
  return { item: s.item, count: k };
}

/** Puts a taken slot back somewhere: bags (with contents) and things of the world (T292) into an empty slot, the rest stacked. */
export function putSlot(inv: Inventory, slot: Slot, spec: ItemSpec | undefined): number {
  if (!slot.inv && !slot.thing) return addItem(inv, slot.item, slot.count, spec);
  const i = inv.slots.indexOf(null);
  if (i < 0) return 0;
  inv.slots[i] = { item: slot.item, count: 1, ...(slot.inv ? { inv: slot.inv } : {}), ...(slot.thing ? { thing: slot.thing } : {}) };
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
      return { item, count: Math.min(count, 999), ...(bag ? { inv: bag } : {}) };
    }),
    equipped: null,
  };
}

/** The thing of the world a slot carries (T292), read without trusting it: the wanderer's file is the universe's, and Lua writes slots. */
export const thingOf = (slot: Slot | null | undefined): CarriedThing | undefined => (slot ? readThing(slot.thing) : undefined);

/**
 * An inventory as a client sees it (T292): a thing carried only with the seed of its look; who it is and its state stay on the
 * server. Not an `Inventory` (a client's slot has no origin): what goes on the wire.
 */
export function shownInventory(inv: Inventory): unknown {
  if (!inv.slots.some((s) => s?.thing)) return inv;
  return {
    ...inv,
    slots: inv.slots.map((s) => {
      if (!s?.thing) return s;
      const seed = thingSeed(s);
      return { item: s.item, count: s.count, ...(s.inv ? { inv: s.inv } : {}), ...(seed !== undefined ? { thing: { seed } } : {}) };
    }),
  };
}

/** What F says with nothing in hand, alone and on a client of a game of many (T783). */
export const EMPTY_HANDED = 'Non impugni nulla (1–6 o inventario).';

export function equippedItem(inv: Inventory): string | null {
  return inv.equipped !== null ? (inv.slots[inv.equipped]?.item ?? null) : null;
}
