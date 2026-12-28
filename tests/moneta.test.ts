// The money of a universe (T855, ADR-0463): the field and what its validator says, the payment (the change, not enough, no room, all or nothing), who
// knows it (the Engineer, whoever speaks for the world, the words of the bag), the Genesis that writes it with the things of the world, and a world born
// before that is asked once. The seed's own: copper coins. That no money is born of a payment is in tests/sicurezza/moneta.test.ts.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { lexiconSummary } from '../src/kernel/agents/council';
import { taskMayWrite } from '../src/kernel/coefficients';
import { amountSaid, CURRENCY_FILE, currencyErrors, currencyFrom, currencyLine, currencyModule, currencyOf, currencySummary, pay, readCurrency, settle, type Money, type WorldCurrency } from '../src/kernel/currency';
import { addItem, countItem, newInventory, type Inventory } from '../src/kernel/inventory';
import { Kernel } from '../src/kernel/kernel';
import { currencySteps } from '../src/kernel/regenerate';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap, ItemDef, ItemSpec } from '../src/kernel/types';
import { playerFiles } from '../src/session/files';
import { parseArgs } from '../tools/generazione/genera';

const LIRE: WorldCurrency = { unit: 'lire', one: 'lira', coins: [{ item: 'item.cinquecento', value: 500 }, { item: 'item.cento', value: 100 }, { item: 'item.mille', value: 1000 }] };
const NAMES: Record<string, string> = { 'item.cento': 'Moneta da cento lire', 'item.cinquecento': 'Moneta da cinquecento lire', 'item.mille': 'Banconota da mille lire' };
const lire = readCurrency(LIRE, (id) => NAMES[id]) as Money;
const SPEC: ItemSpec = { stackable: true, maxStack: 10, weight: 0.01, equippable: false };
const spec = (id: string): ItemSpec | undefined => (id in NAMES || id === 'item.gelato' ? SPEC : undefined);
const purse = (what: Record<string, number>, size = 6): Inventory => {
  const inv = newInventory(size);
  for (const [id, n] of Object.entries(what)) expect(addItem(inv, id, n, SPEC)).toBe(n);
  return inv;
};
const held = (inv: Inventory) => Object.fromEntries([...Object.keys(NAMES), 'item.gelato'].flatMap((id) => (countItem(inv, id) ? [[id, countItem(inv, id)]] : [])));

/** The local models, with what a task answers said by the test. */
class Said extends MockAiModels {
  readonly calls: TextCall[] = [];
  constructor(private answers: Record<string, (raw: any) => unknown> = {}) {
    super();
    this.latency = 0;
  }
  override async text(call: TextCall): Promise<string> {
    this.calls.push(call);
    const raw = await super.text(call);
    const mine = this.answers[call.task ?? ''];
    return mine ? JSON.stringify(mine(JSON.parse(raw))) : raw;
  }
}
const boot = (files: FileMap = bundledFiles, ai: MockAiModels = new Said()) => Kernel.boot({ files, store: memoryStore(), ai });

/** A world born before (T855): the seed without its coin nor anything that says its money, and these things more. */
function before(items: Array<{ id: string; name: string }> = []): FileMap {
  const base = JSON.parse(bundledFiles['modules/items.base/manifest.json']);
  delete base.currency;
  base.items = base.items.filter((d: ItemDef) => d.id !== 'item.moneta');
  for (const it of items) base.items.push({ description: it.name, category: 'misc', weight: 0.1, stack: 10, tags: [], glyph: '•', color: '#cccccc', ...it });
  for (const t of Object.values<any>(base.loot)) t.entries = t.entries.filter((e: { item?: string }) => e.item !== 'item.moneta');
  return { ...bundledFiles, 'modules/items.base/manifest.json': JSON.stringify(base) };
}

describe('il campo', () => {
  it('ciò che regge e ciò che no, col motivo', () => {
    expect(currencyErrors(LIRE)).toEqual([]);
    expect(currencyErrors({ barter: true })).toEqual([]);
    expect(currencyErrors({ barter: true, unit: 'lire' }).join()).toMatch(/si baratta/);
    expect(currencyErrors({}).join()).toMatch(/currency\.unit.*currency\.one.*almeno una moneta/);
    expect(currencyErrors({ ...LIRE, coins: [{ item: 'item.cento', value: 0.5 }] }).join()).toMatch(/numero intero/);
    expect(currencyErrors({ ...LIRE, coins: [{ item: 'item.cento', value: 100 }, { item: 'item.cento', value: 200 }] }).join()).toMatch(/due volte/);
    expect(currencyErrors({ ...LIRE, coins: [{ item: 'item.due', value: 2 }, { item: 'item.cinque', value: 5 }] }).join()).toMatch(/multiplo del più piccolo \(2\)/);
    expect(currencyErrors({ ...LIRE, coins: Array.from({ length: 9 }, (_, i) => ({ item: `item.m${i}`, value: 1 })) }).join()).toMatch(/al più 8/);
    expect(currencyErrors(LIRE, (id) => id !== 'item.cento').join()).toMatch(/«item\.cento» non è un oggetto di questo mondo/);
    for (const v of [undefined, null, 3, 'lire', [], { coins: 'x' }, { ...LIRE, coins: [null] }]) expect(currencyErrors(v).length, JSON.stringify(v)).toBeGreaterThan(0);
  });

  it('di ciò che il mondo dice vale ciò che c’è: una moneta che non è più un oggetto non lo è', () => {
    expect(lire.coins.map((c) => c.value)).toEqual([100, 500, 1000]);
    expect((readCurrency(LIRE, (id) => (id === 'item.cinquecento' ? undefined : NAMES[id])) as Money).coins.map((c) => c.item)).toEqual(['item.cento', 'item.mille']);
    // Without the smallest a thousand and five hundred still go together; what does not go with the smallest left is no money.
    expect((readCurrency(LIRE, (id) => (id === 'item.cento' ? undefined : NAMES[id])) as Money).coins.map((c) => c.value)).toEqual([500, 1000]);
    expect(readCurrency({ ...LIRE, coins: [{ item: 'item.cento', value: 1 }, { item: 'item.cinquecento', value: 2 }, { item: 'item.mille', value: 5 }] }, (id) => (id === 'item.cento' ? undefined : NAMES[id]))).toBeUndefined();
    expect(readCurrency(LIRE, () => undefined)).toBeUndefined();
    expect(readCurrency({ barter: true }, () => undefined)).toEqual({ barter: true });
  });

  it('dalla risposta del Narratore, coi nomi delle cose', () => {
    const idOf = (n: string) => Object.entries(NAMES).find(([, name]) => name.toLowerCase() === n.toLowerCase())?.[0];
    const from = (raw: unknown) => currencyFrom(raw, idOf, [], 'it');
    expect(from({ unit: ' lire', one: 'lira', coins: [{ name: 'moneta da cento lire', value: 100 }, { name: 'Banconota da mille lire', value: 1000 }] })).toEqual({ currency: { unit: 'lire', one: 'lira', coins: [{ item: 'item.cento', value: 100 }, { item: 'item.mille', value: 1000 }] }, why: [] });
    expect(from({ barter: true, unit: 'sale', coins: [] })).toEqual({ currency: { barter: true }, why: [] });
    expect(from({ unit: 'lire', one: 'lira', coins: [{ name: 'Gettone', value: 1 }] }).why.join()).toMatch(/«Gettone» non è una moneta di questo mondo/);
    expect(from({ unit: 'lire', one: 'lira', coins: [{ name: 'Moneta da cento lire', value: 0 }] }).why.join()).toMatch(/«Moneta da cento lire»: value/);
    expect(from({ unit: 'lire', one: 'lira', coins: [] }).why.join()).toMatch(/almeno una moneta/);
    expect(from('lire').why.length).toBe(1);
  });

  it('nel validatore: solo nel suo modulo o in un pacchetto di oggetti; a mano, solo oggetti che esistono', async () => {
    const k = await boot();
    expect(k.validator.validateFile(CURRENCY_FILE, currencyModule(LIRE))).toEqual([]);
    expect(k.validator.validateFile('modules/world.altro/manifest.json', currencyModule(LIRE).replace('"world.currency"', '"world.altro"')).join()).toMatch(/currency vale solo/);
    expect(taskMayWrite('content.items', CURRENCY_FILE)).toBe(true);
    expect(taskMayWrite('library.currency', CURRENCY_FILE)).toBe(true);
    expect(taskMayWrite('forge.code', CURRENCY_FILE)).toBe(false);
    const by = (item: string) => k.saveFile(CURRENCY_FILE, currencyModule({ unit: 'soldi', one: 'soldo', coins: [{ item, value: 1 }] }));
    expect(by('item.doblone').errors.join()).toMatch(/non è un oggetto di questo mondo/);
    expect(by('item.sacco').errors.join()).toMatch(/non è un oggetto di questo mondo/);
    expect(by('item.chiodi')).toMatchObject({ errors: [], committed: true });
    // The universe's own over the seed's.
    expect(k.currency()).toMatchObject({ unit: 'soldi', coins: [{ item: 'item.chiodi', name: 'Chiodi' }] });
  });
});

describe('il pagamento', () => {
  const buy = (inv: Inventory, price: unknown, item: string | undefined = 'item.gelato', n: unknown = 1) => pay(inv, lire, price, item, n, spec);

  it('l’importo esatto, e col resto', () => {
    expect(held(buy(purse({ 'item.cento': 7 }), 300) as Inventory)).toEqual({ 'item.cento': 4, 'item.gelato': 1 });
    expect(held(buy(purse({ 'item.cinquecento': 1 }), 300) as Inventory)).toEqual({ 'item.cento': 2, 'item.gelato': 1 });
    // The five hundred and the hundred go; the hundred still missing is made with the least coin that is left.
    expect(held(buy(purse({ 'item.cinquecento': 2, 'item.cento': 1 }), 700) as Inventory)).toEqual({ 'item.cento': 4, 'item.gelato': 1 });
    expect(held(buy(purse({ 'item.mille': 2 }), 1100) as Inventory)).toEqual({ 'item.cinquecento': 1, 'item.cento': 4, 'item.gelato': 1 });
    // Without a thing: a ride. And more of a thing at once.
    expect(held(pay(purse({ 'item.cento': 3 }), lire, 200, undefined, 1, spec) as Inventory)).toEqual({ 'item.cento': 1 });
    expect(held(buy(purse({ 'item.cento': 3 }), 300, 'item.gelato', 3) as Inventory)).toEqual({ 'item.gelato': 3 });
    expect(held(buy(purse({ 'item.cento': 3 }), 0) as Inventory)).toEqual({ 'item.cento': 3, 'item.gelato': 1 });
  });

  it('ciò che è in una borsa si spende, e il resto torna in tasca', () => {
    const inv = purse({});
    inv.slots[0] = { item: 'item.sacca', count: 1, inv: purse({ 'item.cinquecento': 1 }, 2) };
    const after = buy(inv, 100) as Inventory;
    expect(held(after)).toEqual({ 'item.cento': 4, 'item.gelato': 1 });
    expect(after.slots[0]!.inv!.slots).toEqual([null, null]);
  });

  it('senza abbastanza, con la borsa piena, con un prezzo che non si può dire: niente si muove, e perché', () => {
    const inv = purse({ 'item.cinquecento': 1, 'item.cento': 2 });
    const was = structuredClone(inv);
    expect(buy(inv, 800)).toBe('poor');
    expect(buy(purse({}), 100)).toBe('poor');
    // Full: the five hundred leaves its place to the change, and nothing is left for the ice cream.
    const full = purse({ 'item.cinquecento': 1, 'item.mille': 10 }, 2);
    expect(buy(full, 300)).toBe('full');
    expect(held(full)).toEqual({ 'item.cinquecento': 1, 'item.mille': 10 });
    // Full, but what is paid leaves its place.
    expect(held(buy(purse({ 'item.cinquecento': 1, 'item.mille': 10 }, 2), 500) as Inventory)).toEqual({ 'item.mille': 10, 'item.gelato': 1 });
    for (const price of [150, 0.5, -100, NaN, Infinity, 2_000_000, '300', undefined]) expect(buy(inv, price), String(price)).toBe('price');
    for (const [item, n] of [['item.nessuno', 1], ['item.gelato', 0], ['item.gelato', 1.5], ['item.gelato', NaN], ['item.gelato', 1000], ['item.cento', 1]] as const) expect(buy(inv, 100, item, n), `${item} ${n}`).toBe('thing');
    expect(pay(undefined, lire, 100, undefined, 1, spec)).toBe('who');
    expect(pay(inv, { barter: true }, 100, undefined, 1, spec)).toBe('barter');
    expect(pay(inv, undefined, 100, undefined, 1, spec)).toBe('none');
    expect(inv).toEqual(was);
  });

  it('ciò che si impugna e si indossa resta dov’era', () => {
    const inv = purse({ 'item.cento': 5 });
    inv.slots[3] = { item: 'item.cappello', count: 1 };
    inv.equipped = 3;
    inv.worn = { head: 3 };
    expect(buy(inv, 500)).toMatchObject({ equipped: 3, worn: { head: 3 } });
  });

  it('la scelta delle monete paga ogni prezzo che chi compra può pagare, e il resto torna sempre', () => {
    for (let a = 0; a < 5; a++)
      for (let b = 0; b < 3; b++)
        for (let c = 0; c < 2; c++) {
          const has: Record<string, number> = { 'item.cento': a, 'item.cinquecento': b, 'item.mille': c };
          const worth = a * 100 + b * 500 + c * 1000;
          for (let price = 0; price <= worth + 200; price += 100) {
            const deal = settle(lire, (id) => has[id], price);
            expect(!!deal, `${JSON.stringify(has)} ${price}`).toBe(price <= worth);
            const sum = (m: Map<string, number>) => [...m].reduce((s, [id, n]) => s + n * lire.coins.find((x) => x.item === id)!.value, 0);
            if (deal) expect(sum(deal.give) - sum(deal.change)).toBe(price);
          }
        }
  });
});

describe('da Lua, sul mondo del seme', () => {
  const seller = (body: string) => `local M = {} function M.f(user) ${body} end return M`;

  it('legge la moneta e vende; in un mondo che baratta e in uno che non la dice, lo sa', async () => {
    const run = async (files: FileMap, body: string) => {
      const k = await boot(files);
      expect(k.sandbox.loadModule('prova.vende', seller(body))).toBeNull();
      const r = k.runModule('prova.vende', 'f', k.wandererEntity);
      expect(r.failed).toBe(false);
      return r.value;
    };
    const said = 'local c = items.currency() if c == nil or c.barter then local _, why = items.pay(user, 1) return why end return c.unit .. "|" .. c.one .. "|" .. c.coins[1].name';
    expect(await run(bundledFiles, said)).toBe('monete di rame|moneta di rame|Moneta di rame');
    expect(await run({ ...bundledFiles, [CURRENCY_FILE]: currencyModule({ barter: true }) }, said)).toBe('barter');
    expect(await run(before(), said)).toBe('none');
    // What Lua holds is a copy: writing in it changes nothing for the next.
    expect(await run(bundledFiles, 'local c = items.currency() pcall(function() c.coins[1].value = 1000 c.unit = "x" end) return items.currency().coins[1].value')).toBe(1);
  });

  it('chi paga non è un corpo, o non è una cosa: si dice, senza un guasto', async () => {
    const k = await boot();
    const tries = '{ nil, 1 }, { user, "1" }, { user, 1, {} }, { user, 1, "item.pane", "due" }, { 999999, 1 }, { user, 0/0 }';
    expect(k.sandbox.loadModule('prova.vende', seller(`local out = {} for i, a in ipairs({ ${tries} }) do local ok, why = items.pay(a[1], a[2], a[3], a[4]) out[i] = tostring(ok) .. " " .. tostring(why) end return out`))).toBeNull();
    expect(k.runModule('prova.vende', 'f', k.wandererEntity).value).toEqual(['false who', 'false price', 'false thing', 'false thing', 'false who', 'false price']);
    expect(k.faults.list()).toEqual([]);
  });
});

describe('chi la sa', () => {
  it('le parole: chi parla per il mondo, l’Ingegnere, la borsa', async () => {
    expect(amountSaid(1, lire)).toBe('1 lira');
    expect(amountSaid(500, lire)).toBe('500 lire');
    expect(currencySummary(lire)).toMatch(/Prices are said in lire.*Moneta da cento lire \(100 lire\)/s);
    expect(currencySummary({ barter: true })).toMatch(/Nobody uses money/);
    expect(currencySummary(undefined)).toBe('');
    expect(currencyLine(lire)).toBe('Money of this world (items.currency, items.pay): prices in lire (one: lira), whole multiples of 100; Moneta da cento lire = item.cento (100), Moneta da cinquecento lire = item.cinquecento (500), Banconota da mille lire = item.mille (1000)');
    expect(lexiconSummary(bundledFiles)).toContain('Prices are said in monete di rame');
    expect(lexiconSummary(before())).not.toContain('The money of this world');
    const k = await boot();
    expect(k.engineerContext('un banco').text).toContain('Money of this world (items.currency, items.pay): prices in monete di rame');
    expect(k.itemUseWords('item.moneta')).toContain('Ci si paga.');
    const nails = await boot({ ...bundledFiles, [CURRENCY_FILE]: currencyModule({ unit: 'soldi', one: 'soldo', coins: [{ item: 'item.moneta', value: 1 }, { item: 'item.dadi', value: 20 }] }) });
    expect(nails.itemUseWords('item.dadi')).toContain('Ci si paga: vale 20 soldi.');
    // From the files alone, as the Council reads it, the same as the kernel.
    expect(currencyOf(k.files)).toEqual(k.currency());
    const barter = await boot({ ...bundledFiles, [CURRENCY_FILE]: currencyModule({ barter: true }) });
    expect(barter.engineerContext('un banco').text).toContain('people barter');
    expect(barter.council.context('narrator')).toContain('Nobody uses money here');
  });

  it('al client solo l’unità e le monete', () => {
    const files = { ...bundledFiles, [CURRENCY_FILE]: currencyModule({ ...LIRE, coins: [{ ...LIRE.coins![0], note: 'segreto' } as never] }) };
    expect(JSON.parse(playerFiles(files)[CURRENCY_FILE]).currency).toEqual({ unit: 'lire', one: 'lira', coins: [{ item: 'item.cinquecento', value: 500 }] });
  });
});

describe('la Genesi', () => {
  const THEME = 'un regno di pastori sulle colline';

  it('la moneta è nella risposta degli oggetti, e i pacchetti dopo non la chiedono', async () => {
    const ai = new Said();
    const k = await boot(bundledFiles, ai);
    expect(await k.runGenesis(THEME)).toBe(true);
    const packs = () => ai.calls.filter((c) => c.task === 'content.items');
    expect(packs()).toHaveLength(1);
    expect(packs()[0].prompt).toContain('"currency"');
    expect(ai.calls.some((c) => c.task === 'library.currency')).toBe(false);
    expect(k.currency()).toMatchObject({ barter: false, unit: 'monete di rame', coins: [{ item: 'item.moneta-di-rame', value: 1 }] });
    expect(JSON.parse(k.repo.working[CURRENCY_FILE]).currency.coins).toEqual([{ item: 'item.moneta-di-rame', value: 1 }]);
    await k.growContent('prova', 4, true);
    expect(packs()[1].prompt).not.toContain('"currency"');
    expect(JSON.stringify(packs()[1].schema)).not.toContain('"currency"');
  });

  it('quella che non regge si chiede di nuovo da sola, col motivo; quella del mondo di prima non resta', async () => {
    const ai = new Said({ 'content.items': (raw) => ({ ...raw, currency: { unit: 'talleri', one: 'tallero', coins: [{ name: 'Tallero d’argento', value: 1 }] } }) });
    const k = await boot({ ...bundledFiles, [CURRENCY_FILE]: currencyModule({ barter: true }) }, ai);
    expect(await k.runGenesis(THEME)).toBe(true);
    const asked = ai.calls.filter((c) => c.task === 'library.currency');
    expect(asked).toHaveLength(1);
    expect(asked[0].prompt).toMatch(/Tallero d’argento» non è una moneta/);
    expect(k.currency()).toMatchObject({ barter: false, unit: 'monete di rame' });
  });

  it('un mondo che baratta', async () => {
    const k = await boot(bundledFiles, new Said({ 'content.items': (raw) => ({ ...raw, currency: { barter: true } }) }));
    expect(await k.runGenesis(THEME)).toBe(true);
    expect(k.currency()).toEqual({ barter: true });
  });
});

describe('un mondo di prima (`--rigenera moneta`)', () => {
  const round = async (k: Kernel) => {
    const lines: string[] = [], ids: string[] = [];
    for await (const s of currencySteps(k, { log: (l) => lines.push(l) }, new Set())) {
      await s.run();
      ids.push(s.id);
    }
    return { lines, ids };
  };

  it('una chiamata: la moneta che c’è resta quella, quelle che mancano si aggiungono; poi basta', async () => {
    const ai = new Said({
      'library.currency': () => ({
        currency: {
          unit: 'lire',
          one: 'lira',
          coins: [
            { name: 'Moneta da cento lire', value: 100, description: 'La moneta di tutti i giorni.', glance: 'Una moneta chiara, con una figura in piedi.', look: 'una moneta d’acciaio' },
            { name: 'Banconota da mille lire', value: 1000, description: 'Un’altra.', glance: 'Una banconota.', look: 'una banconota' },
          ],
        },
      }),
    });
    const k = await boot(before([{ id: 'item.mille', name: 'Banconota da mille lire' }]), ai);
    expect(k.currency()).toBeUndefined();
    const { ids, lines } = await round(k);
    expect(ids).toEqual(['moneta:scrivi']);
    expect(lines.join()).toMatch(/lire — Moneta da cento lire \(100\), Banconota da mille lire \(1000\)/);
    expect(k.currency()).toMatchObject({ unit: 'lire', coins: [{ item: 'item.moneta-da-cento-lire', value: 100 }, { item: 'item.mille', value: 1000 }] });
    expect(k.content.byName('Moneta da cento lire')).toMatchObject({ stack: 50, category: 'misc', model: 'shape-coin' });
    expect(k.content.items.get('item.mille')).toMatchObject({ stack: 10, description: 'Banconota da mille lire' });
    expect(k.repo.head().message).toMatch(/^moneta: lire/);
    expect(k.faults.list()).toEqual([]);
    // Said once: neither the round nor the kernel asks again.
    expect((await round(k)).ids).toEqual([]);
    expect(ai.calls.filter((c) => c.task === 'library.currency')).toHaveLength(1);
  });

  it('due risposte sbagliate (il pane col suo prezzo): resta senza, e la mancanza lo dice', async () => {
    const ai = new Said({ 'library.currency': () => ({ currency: { unit: 'lire', one: 'lira', coins: [{ name: 'Pagnotta', value: 1 }] } }) });
    const k = await boot(before(), ai);
    expect((await round(k)).lines.join()).toMatch(/moneta: nessuna/);
    expect(ai.calls.filter((c) => c.task === 'library.currency').map((c) => /SENT IT BACK/.test(c.prompt))).toEqual([false, true]);
    expect(k.currency()).toBeUndefined();
    expect(k.repo.working[CURRENCY_FILE]).toBeUndefined();
    expect(k.shortfalls.list().some((s) => s.task === 'library.currency' && s.outcome === 'invalid')).toBe(true);
  });

  it('il comando', () => {
    expect(parseArgs(['neapolis', '--rigenera', 'moneta', '--via', 'coda', '--tetto', '1'])).toMatchObject({ rigenera: 'moneta', name: 'neapolis', via: 'coda', tetto: 1 });
  });
});
