// The money of a universe (T855, ADR-0463): what everybody there pays with. One field of the world (`currency`, of a data module): the name of the
// unit, which items are money and how many units each is worth; or that people barter. At a Genesis the Narrator writes it with the things of the world
// (`content.items`), in the same answer; a world born before is asked once (`library.currency`, `npm run genera -- <universo> --rigenera moneta`); the seed
// says its own beside its items (`items.base`). Lua reads it (`items.currency`) and pays with it in one call (`items.pay`): the price, the change and the
// thing bought, all or nothing. Here, pure: whether what is said holds, what of it a world has, the words that say it, and the payment.
//
// The invariant (rule 7, V-085): a payment never makes money. What leaves a purse is worth exactly the price; so the coins are whole numbers of units, each
// a multiple of the smallest, and a price that is not one is refused, never rounded. A first choice of the largest coins is then always enough: what is
// missing after it is less than any coin left, and the change is always sayable.

import { cleanText } from './cleantext';
import type { PayReason } from './contract';
import { metaBreak } from './fourthwall';
import { addItem, cloneInventory, countItem, removeItem, type Inventory, type ItemLookup } from './inventory';
import type { WorldLanguage } from './language';
import type { FileMap, ItemDef, Manifest } from './types';

/** The module of the universe's own; the seed's money stands in its pack of items, and goes with it at a Genesis. */
export const CURRENCY_MODULE = 'world.currency';
export const CURRENCY_FILE = `modules/${CURRENCY_MODULE}/manifest.json`;
/** The pack the coins a world lacked are written in, when it is asked for its money. */
export const MONEY_PACK = 'items.money';

export const CURRENCY_LIMITS = { coins: 8, unit: 32, value: 1_000_000, price: 1_000_000, things: 99 } as const;

/** An item that is money. */
export interface WorldCoin {
  item: string;
  /** How many units it is worth. */
  value: number;
}

/** The field `currency` of a manifest. */
export interface WorldCurrency {
  /** The name of the unit as one says it after a number («lire»), and of a single one («lira»). */
  unit?: string;
  one?: string;
  coins?: WorldCoin[];
  /** Nobody uses money there: a thing for a thing. Then it says nothing else. */
  barter?: true;
}

/** The money a world has, with the names of its coins, the smallest first; `barter`: none, people barter. */
export type Currency = { barter: true } | { barter: false; unit: string; one: string; coins: Array<WorldCoin & { name: string }> };
export type Money = Extract<Currency, { barter: false }>;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;

/** Why the coins of a list do not go together: the change must always be sayable. */
function coinsWhy(coins: ReadonlyArray<Pick<WorldCoin, 'value'>>): string | undefined {
  if (!coins.length) return 'almeno una moneta';
  const smallest = Math.min(...coins.map((c) => c.value));
  const odd = coins.find((c) => c.value % smallest !== 0);
  if (!odd) return undefined;
  // The piece that is missing, said: a model that is only told the rule sends the same coins back.
  const gcd = coins.reduce((a, c) => { let b = c.value; while (b) [a, b] = [b, a % b]; return a; }, 0);
  return `ogni valore è un multiplo del più piccolo (${smallest}), e ${odd.value} non lo è: manca un pezzo più piccolo, da ${gcd}`;
}

/** Why a `currency` does not hold; `known` says whether an item is of the world, where that can be asked. */
export function currencyErrors(raw: unknown, known?: (item: string) => boolean): string[] {
  if (!isObj(raw)) return ['currency: { "unit", "one", "coins": [{ "item", "value" }] } o { "barter": true }'];
  if (raw.barter !== undefined && typeof raw.barter !== 'boolean') return ['currency.barter: true o false'];
  if (raw.barter === true) return raw.unit === undefined && raw.one === undefined && raw.coins === undefined ? [] : ['currency: dove si baratta non ci sono né unità né monete'];
  const errs: string[] = [];
  for (const k of ['unit', 'one'] as const) {
    const said = cleanText(raw[k], CURRENCY_LIMITS.unit, `currency.${k}`);
    if ('error' in said) errs.push(said.error);
  }
  const coins = Array.isArray(raw.coins) ? raw.coins : [];
  if (!coins.length) errs.push('currency.coins: almeno una moneta');
  if (coins.length > CURRENCY_LIMITS.coins) return [...errs, `currency.coins: al più ${CURRENCY_LIMITS.coins} monete`];
  const seen = new Set<string>();
  for (const [i, c] of coins.entries()) {
    const at = `currency.coins[${i}]`;
    if (!isObj(c) || typeof c.item !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,79}$/.test(c.item)) {
      errs.push(`${at}.item: l'id di un oggetto`);
      continue;
    }
    if (seen.has(c.item)) errs.push(`${at}: «${c.item}» due volte`);
    seen.add(c.item);
    if (known && !known(c.item)) errs.push(`${at}: «${c.item}» non è un oggetto di questo mondo`);
    if (!whole(c.value, 1, CURRENCY_LIMITS.value)) errs.push(`${at}.value: un numero intero di unità, da 1 a ${CURRENCY_LIMITS.value}`);
  }
  if (!errs.length) {
    const why = coinsWhy(coins as unknown as WorldCoin[]);
    if (why) errs.push(`currency.coins: ${why}`);
  }
  return errs;
}

/** What a world has of a `currency`: the coins that are items of it (`nameOf`). Undefined where it does not hold, or where none of them is there. */
export function readCurrency(raw: unknown, nameOf: (item: string) => string | undefined): Currency | undefined {
  if (currencyErrors(raw).length) return undefined;
  const c = raw as WorldCurrency;
  if (c.barter) return { barter: true };
  const coins = c.coins!.flatMap(({ item, value }) => {
    const name = nameOf(item);
    return name === undefined ? [] : [{ item, value, name }];
  });
  if (coinsWhy(coins)) return undefined;
  coins.sort((a, b) => a.value - b.value || (a.item < b.item ? -1 : 1));
  return { barter: false, unit: c.unit!.trim(), one: c.one!.trim(), coins };
}

/**
 * Whether a thing may be one the Council says is money: a small thing that is not for something else, never what one eats, wears, or does something with by
 * itself (a model asked for coins answered with the loaves and their prices, and with the token of the telephone). By hand any thing that holds nothing may be: a world where one pays in salt or in axes.
 */
export const mayBeMoney = (d: Pick<ItemDef, 'category' | 'container' | 'effects' | 'slot' | 'actions'>): boolean => (d.category === 'misc' || d.category === 'material') && !d.container && !d.effects && !d.slot && !d.actions?.length;

const isPack = (id: unknown): boolean => typeof id === 'string' && id.startsWith('items.');

/** The `currency` a world says: its own module's, else that of a pack of items (the seed's). */
export function saidCurrency(manifests: Iterable<Partial<Manifest>>): unknown {
  let pack: unknown;
  for (const m of manifests) {
    if (m.kind !== 'data' || m.currency === undefined) continue;
    if (m.id === CURRENCY_MODULE) return m.currency;
    if (isPack(m.id)) pack ??= m.currency;
  }
  return pack;
}

/** The money of a world from its files, for who has no kernel (the Council's context): only the manifests that may say it are read. */
export function currencyOf(files: FileMap): Currency | undefined {
  const read = (path: string): Partial<Manifest> | undefined => {
    try {
      const m = JSON.parse(files[path]);
      return isObj(m) ? (m as Partial<Manifest>) : undefined;
    } catch {
      return undefined;
    }
  };
  const packs = Object.keys(files).filter((p) => /^modules\/items?\.[^/]+\/manifest\.json$/.test(p)).sort();
  const said = saidCurrency([CURRENCY_FILE, ...packs].flatMap((p) => (files[p]?.includes('"currency"') ? (read(p) ?? []) : [])));
  if (said === undefined) return undefined;
  const wanted = new Set(isObj(said) && Array.isArray(said.coins) ? said.coins.flatMap((c) => (isObj(c) && typeof c.item === 'string' ? [c.item] : [])) : []);
  const names = new Map<string, string>();
  for (const p of packs) {
    if (names.size === wanted.size) break;
    if (![...wanted].some((id) => files[p].includes(`"${id}"`))) continue;
    const m = read(p);
    if (m?.kind === 'item' && wanted.has(String(m.id))) names.set(m.id!, String(m.name));
    for (const it of Array.isArray(m?.items) ? m.items : []) if (wanted.has(it?.id) && !it.container) names.set(it.id, String(it.name));
  }
  return readCurrency(said, (id) => names.get(id));
}

/** The module that says the money of a universe. */
export const currencyModule = (c: WorldCurrency): string =>
  JSON.stringify({ id: CURRENCY_MODULE, name: 'La moneta', kind: 'data', version: '0.1.0', origin: 'genesi', description: 'Con che cosa si paga in questo mondo, e quanto vale.', currency: c }, null, 2) + '\n';

// --- What the Narrator answers -----------------------------------------------------------------------------------------------------

/**
 * The money of an answer (`unit`, `one`, `barter`, `coins` by the names of the things), or why it does not hold: `idOf` finds a thing by its exact name;
 * `lexicon`, the words no text explains (`metaBreak`).
 */
export function currencyFrom(raw: unknown, idOf: (name: string) => string | undefined, lexicon: readonly string[], lang: WorldLanguage): { currency?: WorldCurrency; why: string[] } {
  if (!isObj(raw)) return { why: ['currency: la moneta di questo mondo, o "barter": true'] };
  // One that barters has nothing else to say, whatever stands beside it.
  if (raw.barter === true) return { currency: { barter: true }, why: [] };
  const why: string[] = [];
  const coins = (Array.isArray(raw.coins) ? raw.coins : []).flatMap((c): WorldCoin[] => {
    const o = isObj(c) ? c : {};
    const name = typeof o.name === 'string' ? o.name : '';
    const item = idOf(name);
    if (item === undefined) why.push(`«${name.slice(0, 40)}» non è una moneta di questo mondo: di una nuova servono description, glance e look, e una cosa che serve ad altro non lo è`);
    else if (!whole(o.value, 1, CURRENCY_LIMITS.value)) why.push(`«${name.slice(0, 40)}»: value è quante unità vale quel pezzo, un numero intero da 1 in su`);
    return item === undefined ? [] : [{ item, value: o.value as number }];
  });
  const text = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : v) as string;
  const currency: WorldCurrency = { unit: text(raw.unit), one: text(raw.one), coins };
  if (why.length) return { why };
  why.push(...currencyErrors(currency));
  for (const k of ['unit', 'one'] as const) {
    const m = why.length ? undefined : metaBreak(currency[k]!, [...lexicon], lang);
    if (m) why.push(`currency.${k}: «${m}» rompe la quarta parete`);
  }
  return why.length ? { why } : { currency, why: [] };
}

// --- The words -----------------------------------------------------------------------------------------------------------------------

/** An amount as one says it: «500 lire», «1 lira». */
export const amountSaid = (n: number, c: Pick<Money, 'unit' | 'one'>): string => `${n} ${n === 1 ? c.one : c.unit}`;

const coinsSaid = (c: Money, one: (x: Money['coins'][number]) => string): string => c.coins.map(one).join(', ');

/** What whoever speaks for the world knows of its money (the Narrator, the Actor, the Arbiter): who sells says a price in it and in nothing else. */
export function currencySummary(c: Currency | undefined): string {
  if (!c) return '';
  const said = c.barter
    ? 'Nobody uses money here: a thing is given for a thing, or for some work. Who sells says what they want for it, never a price; no coin exists.'
    : `Prices are said in ${c.unit} («${amountSaid(1, c)}», «${amountSaid(c.coins[c.coins.length - 1].value * 2, c)}»). One pays with: ${coinsSaid(c, (x) => `${x.name} (${amountSaid(x.value, c)})`)}. Who sells says prices in it; no other money exists, and nobody lists its coins.`;
  return `### The money of this world\n${said}`;
}

/** The same for the Engineer, in one line: the ids, and what a price may be. */
export function currencyLine(c: Currency | undefined): string {
  if (!c) return '';
  if (c.barter) return 'Money of this world: none, people barter; who sells wants a thing for a thing (inventory.count, inventory.remove), never a price.';
  return `Money of this world (items.currency, items.pay): prices in ${c.unit} (one: ${c.one}), whole multiples of ${smallestOf(c)}; ${coinsSaid(c, (x) => `${x.name} = ${x.item} (${x.value})`)}`;
}

/** The smallest coin: every price is a multiple of it. */
export const smallestOf = (c: Money): number => c.coins[0].value;

// --- The payment --------------------------------------------------------------------------------------------------------------------

/** The coins that pay a price, by item: given, and taken back as change; undefined without enough. `price` a multiple of the smallest. */
export function settle(c: Money, has: (item: string) => number, price: number): { give: Map<string, number>; change: Map<string, number> } | undefined {
  const give = new Map<string, number>(), change = new Map<string, number>();
  const down = [...c.coins].reverse();
  let left = price;
  for (const x of down) {
    const n = Math.min(has(x.item), Math.floor(left / x.value));
    if (n > 0) give.set(x.item, n);
    left -= n * x.value;
  }
  if (left > 0) {
    // Each coin still held is worth more than what is missing: the smallest of them, and the rest comes back.
    const more = c.coins.find((x) => has(x.item) > (give.get(x.item) ?? 0));
    if (!more) return undefined;
    give.set(more.item, (give.get(more.item) ?? 0) + 1);
    let back = more.value - left;
    for (const x of down) {
      const n = Math.floor(back / x.value);
      if (n > 0) change.set(x.item, n);
      back -= n * x.value;
    }
  }
  return { give, change };
}

/**
 * Pays `price` from an inventory, and puts in it the `n` of `item` bought, if any: the inventory as it is after, or why not. The one given is never touched,
 * so that whoever asks keeps all or nothing.
 */
export function pay(inv: Inventory | undefined, c: Currency | undefined, price: unknown, item: string | undefined, n: unknown, spec: ItemLookup): Inventory | PayReason {
  if (!c) return 'none';
  if (c.barter) return 'barter';
  if (!inv) return 'who';
  if (!whole(price, 0, CURRENCY_LIMITS.price) || price % smallestOf(c) !== 0) return 'price';
  if (item !== undefined && (!spec(item) || !whole(n, 1, CURRENCY_LIMITS.things) || c.coins.some((x) => x.item === item))) return 'thing';
  const deal = settle(c, (id) => countItem(inv, id), price);
  if (!deal) return 'poor';
  const after = cloneInventory(inv);
  for (const [id, k] of deal.give) if (removeItem(after, id, k) !== k) return 'poor';
  for (const [id, k] of [...deal.change, ...(item !== undefined ? [[item, n as number] as const] : [])]) if (addItem(after, id, k, spec(id)) !== k) return 'full';
  return after;
}
