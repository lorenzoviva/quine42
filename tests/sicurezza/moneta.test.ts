// V-085 (T855, ADR-0463): the money of the world. What a wanderer has is worth something to them, and a module, ours or of the Council, asks the kernel to
// take a price: no payment may make money, take more than the price, or leave a half of itself (rule 7); what the Council or a file says of the money is
// read without trusting it (rules 2, 8f).

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../../src/kernel/bundle';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { CURRENCY_FILE, currencyModule, currencyOf, pay, readCurrency, type Money, type WorldCurrency } from '../../src/kernel/currency';
import { addItem, countItem, newInventory, type Inventory } from '../../src/kernel/inventory';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { Rng } from '../../src/kernel/rng';
import type { FileMap, ItemSpec } from '../../src/kernel/types';

const COINS: WorldCurrency = { unit: 'soldi', one: 'soldo', coins: [{ item: 'item.uno', value: 1 }, { item: 'item.cinque', value: 5 }, { item: 'item.dodici', value: 12 }, { item: 'item.sacchetto', value: 30, purse: true }] };
const money = readCurrency(COINS, (id) => id) as Money;
const spec = (id: string): ItemSpec | undefined => (id.startsWith('item.') ? { stackable: true, maxStack: 7, weight: 0, equippable: false } : undefined);
const worth = (inv: Inventory) => money.coins.reduce((s, c) => s + c.value * countItem(inv, c.item), 0);

const boot = (files: FileMap = bundledFiles) => {
  const ai = new MockAiModels();
  ai.latency = 0;
  return Kernel.boot({ files, store: memoryStore(), ai });
};

describe('V-085 la moneta del mondo', () => {
  it('V-085 nessuna moneta nasce da un pagamento: ciò che esce vale il prezzo, o non si muove niente', () => {
    const rng = new Rng(855);
    let paid = 0, refused = 0;
    for (let i = 0; i < 4000; i++) {
      const inv = newInventory(2 + rng.int(5));
      for (const c of money.coins) addItem(inv, c.item, rng.int(9), spec(c.item));
      if (rng.chance(0.3)) addItem(inv, 'item.sasso', 7, spec('item.sasso'));
      const was = structuredClone(inv), had = worth(inv), stones = countItem(inv, 'item.sasso'), price = rng.int(90);
      const item = rng.chance(0.5) ? 'item.sasso' : undefined;
      const n = 1 + rng.int(4);
      const after = pay(inv, money, price, item, n, spec);
      expect(inv).toEqual(was);
      if (typeof after === 'string') {
        refused++;
        expect(after === 'poor' ? had < price : after === 'full').toBe(true);
        continue;
      }
      paid++;
      expect(had - worth(after)).toBe(price);
      expect(countItem(after, 'item.sasso')).toBe(stones + (item ? n : 0));
      for (const s of after.slots) if (s) expect(s.count).toBeLessThanOrEqual(7);
    }
    expect(paid).toBeGreaterThan(500);
    expect(refused).toBeGreaterThan(500);
  });

  it('V-085 da Lua: né un prezzo negativo, né NaN, né una moneta comprata, né un pagamento ripetuto ne fanno', async () => {
    const k = await boot();
    const greedy = `local M = {} function M.f(user)
        local coin = items.currency().coins[1].item
        inventory.remove(user, coin, 1e6)
        inventory.add(user, coin, 10)
        for _, p in ipairs({ -5, -0.5, 0/0, 1/0, -1/0, 1e300, 0.1, 11, 2^53 }) do items.pay(user, p) items.pay(user, p, "item.pane", 1) end
        for _, n in ipairs({ -1, 0, 0/0, 1/0, 1e9, 1.5 }) do items.pay(user, 0, "item.pane", n) end
        items.pay(user, 1, coin, 50)
        items.pay(user, 0, coin, 50)
        local now = inventory.count(user, coin)
        for i = 1, 20 do items.pay(user, 1) end
        return { now, inventory.count(user, coin) }
      end return M`;
    expect(k.sandbox.loadModule('prova.avida', greedy)).toBeNull();
    const bread = countItem(k.ecs.get(k.wandererEntity, 'inventory'), 'item.pane');
    expect(k.runModule('prova.avida', 'f', k.wandererEntity).value).toEqual([10, 0]);
    expect(countItem(k.ecs.get(k.wandererEntity, 'inventory'), 'item.pane')).toBe(bread);
    expect(k.faults.list()).toEqual([]);
  });

  it('V-085 una borsa in cui si mettono delle cose non è moneta: non se ne va con ciò che contiene', async () => {
    const k = await boot({ ...bundledFiles, [CURRENCY_FILE]: currencyModule({ unit: 'sacchi', one: 'sacco', coins: [{ item: 'item.sacco', value: 1 }] }) });
    expect(k.currency()).toBeUndefined();
    expect(currencyOf(k.files)).toBeUndefined();
  });

  it('V-085 un campo scritto male non ferma il mondo: chi legge dai file dice che non c’è', () => {
    const odd = [null, 1, 'x', [], {}, { unit: 'a'.repeat(400), one: 'x', coins: [] }, { ...COINS, coins: { length: 1e9 } }, { ...COINS, coins: [{ item: '__proto__', value: 1 }] }, { unit: '<b>', one: 'x', coins: COINS.coins }];
    for (const currency of odd) expect(currencyOf({ ...bundledFiles, [CURRENCY_FILE]: JSON.stringify({ id: 'world.currency', kind: 'data', currency }) }), JSON.stringify(currency)).toBeUndefined();
    // One that does not read is not there: the seed's stands.
    expect(currencyOf({ ...bundledFiles, [CURRENCY_FILE]: '{"currency": ' })).toMatchObject({ unit: 'monete di rame' });
  });
});
