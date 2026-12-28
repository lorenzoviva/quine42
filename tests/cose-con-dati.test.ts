// What one single thing knows of itself (T856, ADR-0467): the oil of this lantern goes with it wherever it goes, whole and never twice, in the save
// and in a game of many; a container is read and filled from Lua; one its module keeps shut stays shut.

import { beforeAll, describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { cloneInventory, countItem, moveSlot, newInventory, restoredInventory, savedInventory, shownInventory, shownOf, type Inventory } from '../src/kernel/inventory';
import { KEPT } from '../src/kernel/itemdata';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';
import { fakeLink } from '../src/session/protocol';
import { SessionClient } from '../src/session/client';
import { SessionServer } from '../src/session/server';
import { ThinClient } from '../src/session/thin';
import { asLantern, BREAD, filesOf, HANDS, LANTERN, lanternWith, LOCKER, lua, placeOfTag, whereIs, withModule } from './borsa';
import { manyPlayers } from './eventi';
import { clearArea, develop, DT, run, spawnInFront } from './world';

const BAG = 'item.zaino-di-prova';
/** The files of the tests, with a bag that takes anything. */
function files(base: FileMap = bundledFiles): FileMap {
  const out = filesOf(base);
  const pack = JSON.parse(out['modules/items.base/manifest.json']);
  pack.items.push({ id: BAG, name: 'Zaino di prova', description: 'uno zaino', category: 'container', weight: 1, stack: 1, tags: [], glyph: 'z', color: '#886644', container: { size: 4 } });
  out['modules/items.base/manifest.json'] = JSON.stringify(pack);
  return out;
}
const bootOf = (f: FileMap = files()) => {
  const ai = new MockAiModels();
  ai.latency = 0;
  return Kernel.boot({ files: f, store: memoryStore(), ai });
};
const oilOf = (inv: Inventory, tag: string) => inv.slots[placeOfTag(inv, tag)]?.[KEPT]?.data.oil;
type Row = Record<string, unknown>;

describe('una cosa portata coi suoi dati', () => {
  let k: Kernel;
  beforeAll(async () => {
    k = await bootOf();
    run(k, 0.2);
    clearArea(k);
  }, 120_000);

  it('due lanterne sono due: ognuna i suoi, letti da chiunque, in una copia', () => {
    const me = k.wandererEntity;
    const a = lanternWith(k, 'a', 40), b = lanternWith(k, 'b', 7);
    expect(a).not.toBe(b);
    expect(lua(k, 'data', me, a + 1)).toEqual({ oil: 40, tag: 'a' });
    expect(lua(k, 'data', me, b + 1)).toEqual({ oil: 7, tag: 'b' });
    const rows = (lua(k, 'list', me) as Row[]).filter((r) => r.item === LANTERN);
    expect(rows).toEqual([
      { slot: a + 1, item: LANTERN, count: 1, data: { oil: 40, tag: 'a' } },
      { slot: b + 1, item: LANTERN, count: 1, data: { oil: 7, tag: 'b' } },
    ]);
    // The hand is said.
    k.equipSlot(b);
    expect((lua(k, 'list', me) as Row[]).find((r) => r.slot === b + 1)!.held).toBe(true);
    k.equipSlot(b);
    // Dragged one on the other they trade places: nothing of either is lost.
    k.moveSlot(a, b);
    expect([placeOfTag(k.inventory(), 'a'), placeOfTag(k.inventory(), 'b')]).toEqual([b, a]);
    k.moveSlot(b, a);
    // What is taken by its name leaves those that know something for last.
    k.give(LANTERN, 1);
    expect(lua(k, 'remove', me, LANTERN, 1)).toBe(1);
    expect([whereIs(k, 'a').length, whereIs(k, 'b').length]).toEqual([1, 1]);
    // nil makes it as new.
    expect(asLantern(k, me, b + 1, undefined)).toBe('true');
    expect(lua(k, 'data', me, b + 1) ?? null).toBeNull();
    lua(k, 'remove', me, LANTERN, 9);
    expect(whereIs(k, 'a')).toEqual([]);
  });

  it('l’hook dice il posto: quella impugnata, e non un’altra', () => {
    const a = lanternWith(k, 'a', 40), b = lanternWith(k, 'b', 7);
    const said: string[] = [];
    k.bus.on('ui:message', (m) => said.push(String(m.text)));
    k.equipSlot(b);
    k.action();
    expect(said.at(-1)).toBe(`olio 7 nel posto ${b + 1}`);
    k.equipSlot(a);
    k.action();
    expect(said.at(-1)).toBe(`olio 40 nel posto ${a + 1}`);
    lua(k, 'remove', k.wandererEntity, LANTERN, 9);
  });

  it('brucia il suo olio con un richiamo, e la borsa lo dice', () => {
    const at = lanternWith(k, 'a', 12);
    k.useSlot(at);
    const show = () => shownOf(k.inventory().slots[at]);
    expect(show()).toEqual({ bar: 0.12, word: 'accesa' });
    expect(k.states().lume).toBeTruthy();
    run(k, 6);
    expect(show()!.bar).toBeCloseTo(0.07, 1);
    run(k, 10);
    expect(show()).toEqual({ bar: 0, word: 'spenta' });
    expect(k.states().lume ?? null).toBeNull();
    lua(k, 'remove', k.wandererEntity, LANTERN, 9);
  });

  it('a terra e di nuovo in mano, in uno zaino, in un baule, su un mobile, a un gancio: sempre una, coi suoi dati, e il modulo lo sa', async () => {
    const log = () => withModule(k, LANTERN, (h) => h.store_get('log')) as string;
    withModule(k, LANTERN, (h) => h.store_set('log', ''));
    k.inventory().slots.fill(null);
    let at = lanternWith(k, 'a', 40);
    const whole = () => {
      expect(whereIs(k, 'a')).toHaveLength(1);
      return whereIs(k, 'a')[0];
    };
    // On the ground.
    k.dropSlot(at);
    const lying = k.ecs.query('pickup').find((e) => k.ecs.get(e, 'pickup')[KEPT])!;
    expect(whole()).toBe(`e${lying}`);
    expect(lua(k, 'data', lying)).toEqual({ oil: 40, tag: 'a' });
    expect(countItem(k.inventory(), LANTERN)).toBe(0);
    run(k, 0.1);
    expect(log()).toBe('a@nil;');
    await k.perform(lying, 'raccogli');
    at = placeOfTag(k.inventory(), 'a');
    expect(whole()).toBe(`e${k.wandererEntity}:${at + 1}`);
    run(k, 0.1);
    expect(log()).toBe(`a@nil;a@${at + 1};`);
    // In a bag, listed with the bag it is in.
    k.give(BAG, 1);
    const bag = k.inventory().slots.findIndex((s) => s?.item === BAG);
    k.putIntoBag(bag, at);
    expect(whole()).toBe(`e${k.wandererEntity}:${bag + 1}/:1`);
    expect((lua(k, 'list', k.wandererEntity) as Row[]).find((r) => r.item === LANTERN)).toEqual({ bag: bag + 1, item: LANTERN, count: 1, data: { oil: 40, tag: 'a' } });
    k.takeFromBag(bag, 0);
    at = placeOfTag(k.inventory(), 'a');
    // In a chest.
    const chest = spawnInFront(k, 'obj.chest', 1.1);
    const box = k.openContainer(chest)!;
    box.inv.slots.fill(null);
    k.putIntoContainer(chest, at);
    expect(whole()).toBe(`e${chest}:1`);
    k.takeFromContainer(chest, 0);
    at = placeOfTag(k.inventory(), 'a');
    expect(whole()).toBe(`e${k.wandererEntity}:${at + 1}`);
    k.ecs.destroy(chest);
    // On a counter.
    const bench = spawnInFront(k, 'obj.counter', 1.1);
    const fc = k.ecs.get(bench, 'form');
    await k.forms.wait(fc.model, fc.seed, fc.tint);
    run(k, 0.1);
    k.equipSlot(at);
    await k.perform(bench, 'posa');
    const on = k.ecs.query('placed', 'pickup').at(-1)!;
    expect(whole()).toBe(`e${on}`);
    await k.perform(on, 'raccogli');
    k.ecs.destroy(bench);
    at = placeOfTag(k.inventory(), 'a');
    // On the hook of a panel; another put in its place sends it home.
    expect(k.equip('belt', 'hook', at)).toBe(true);
    expect(whole()).toBe(`e${k.wandererEntity}:belt.hook`);
    const b = lanternWith(k, 'b', 9);
    expect(k.equip('belt', 'hook', b)).toBe(true);
    expect(whole()).toBe(`e${k.wandererEntity}:${placeOfTag(k.inventory(), 'a') + 1}`);
    expect(whereIs(k, 'b')).toEqual([`e${k.wandererEntity}:belt.hook`]);
    expect(k.unequip('belt', 'hook')).toBe(true);
    expect(oilOf(k.inventory(), 'a')).toBe(40);
    expect(oilOf(k.inventory(), 'b')).toBe(9);
    k.inventory().slots.fill(null);
  }, 60_000);

  it('la borsa piena: non va persa, né a chi la riprende né a chi la sgancia', async () => {
    const inv = k.inventory();
    const fill = () => inv.slots.forEach((s, i) => s || (inv.slots[i] = { item: BREAD, count: 5 }));
    inv.slots.fill(null);
    expect(k.equip('belt', 'hook', lanternWith(k, 'a', 40))).toBe(true);
    fill();
    expect(k.unequip('belt', 'hook')).toBe(false);
    expect(whereIs(k, 'a')).toEqual([`e${k.wandererEntity}:belt.hook`]);
    k.inventory().slots.fill(null);
    expect(k.unequip('belt', 'hook')).toBe(true);
    // Picked up with the bag full: it stays where it lies.
    inv.slots.fill(null);
    k.dropSlot(lanternWith(k, 'c', 3));
    const lying = k.ecs.query('pickup').find((e) => k.ecs.get(e, 'pickup')[KEPT]?.data.tag === 'c')!;
    fill();
    await k.perform(lying, 'raccogli');
    expect(whereIs(k, 'c')).toEqual([`e${lying}`]);
    k.ecs.destroy(lying);
    inv.slots.fill(null);
  });

  it('un baule che si rompe, un abitante che la dà: la stessa cosa', async () => {
    const chest = spawnInFront(k, 'obj.chest', 1.1);
    const box = k.openContainer(chest)!;
    box.inv.slots.fill(null);
    k.putIntoContainer(chest, lanternWith(k, 'a', 40));
    (k as unknown as { breakEntity(id: number): void }).breakEntity(chest);
    const where = whereIs(k, 'a');
    expect(where).toHaveLength(1);
    const lying = Number(where[0].slice(1));
    expect(k.ecs.get(lying, 'pickup').item).toBe(LANTERN);
    // Given to somebody of the world with `inventory.move`, and back.
    const who = k.ecs.spawn({ pos: { x: 1, y: 1 }, inventory: newInventory(4) });
    await k.perform(lying, 'raccogli');
    expect(lua(k, 'move', k.wandererEntity, placeOfTag(k.inventory(), 'a') + 1, who)).toBe(1);
    expect(whereIs(k, 'a')).toEqual([`e${who}:1`]);
    expect(lua(k, 'move', who, 1, k.wandererEntity)).toBe(1);
    expect(whereIs(k, 'a')).toHaveLength(1);
    expect(oilOf(k.inventory(), 'a')).toBe(40);
    k.ecs.destroy(who);
    k.inventory().slots.fill(null);
  });

  it('un pagamento, un ritorno a un commit di prima: la borsa rifatta li ha ancora', () => {
    lanternWith(k, 'a', 40);
    const money = k.currency()!;
    if (money.barter) throw new Error('il seme ha una moneta');
    k.give(money.coins[0].item, 5);
    expect(withModule(k, HANDS, (h) => h.pay(k.wandererEntity, 2, undefined, 1))).toBe(true);
    expect(oilOf(k.inventory(), 'a')).toBe(40);
    k.saveState();
    k.rollback();
    expect(oilOf(k.inventory(), 'a')).toBe(40);
    expect(whereIs(k, 'a')).toHaveLength(1);
    k.inventory().slots.fill(null);
  });

  it('alla morte: resta a chi tiene le sue cose, si perde con chi perde tutto', async () => {
    lanternWith(k, 'a', 40);
    const verdicts = (k as unknown as { deathVerdicts: Map<string, Promise<unknown>> }).deathVerdicts;
    const me = k.wanderer().id;
    verdicts.set(me, Promise.resolve({ story: 'Ti risvegli.', loseAll: false, effects: [], restart: 'here' }));
    await k.continueAfterDeath();
    expect(whereIs(k, 'a')).toHaveLength(1);
    expect(oilOf(k.inventory(), 'a')).toBe(40);
    verdicts.set(me, Promise.resolve({ story: 'Ti risvegli.', loseAll: true, effects: [], restart: 'here' }));
    await k.continueAfterDeath();
    expect(whereIs(k, 'a')).toEqual([]);
  });
});

describe('dura con la partita', () => {
  it('nella borsa, in uno zaino, a un gancio, in un baule, su un mobile: alla riapertura è lì coi suoi dati', async () => {
    const k = await bootOf();
    run(k, 0.2);
    k.inventory().slots.fill(null);
    lanternWith(k, 'mano', 1);
    k.give(BAG, 1);
    k.putIntoBag(k.inventory().slots.findIndex((s) => s?.item === BAG), lanternWith(k, 'zaino', 2));
    expect(k.equip('belt', 'hook', lanternWith(k, 'gancio', 3))).toBe(true);
    // A chest of a place, by its origin.
    const seat = Object.values(k.inventory().slots).length;
    expect(seat).toBeGreaterThan(0);
    const chest = k.spawnModuleEntity(k.modules.get('obj.chest')!, 2.5, 2.5, undefined, 'prova#baule');
    const box = k.openContainer(chest)!;
    box.inv.slots.fill(null);
    k.putIntoContainer(chest, lanternWith(k, 'baule', 4));
    // What lies on furniture is written with its data.
    const lying = k.spawnItem(LANTERN, 2.5, 3.5);
    k.ecs.set(lying, 'placed', { z: 1 });
    expect(asLantern(k, lying, undefined, { oil: 5, tag: 'mobile' }, { word: 'spenta' })).toBe('true');
    expect(k.saveState()).toBe(true);
    const saved = JSON.parse(k.files[Object.keys(k.files).find((p) => p.startsWith('world/players/'))!]);
    expect(saved.inventory.slots.find((s: { item?: string } | null) => s?.item === LANTERN)).toEqual({ item: LANTERN, count: 1, data: { oil: 1, tag: 'mano' }, show: { bar: 0.01, word: 'spenta' } });
    const k2 = await bootOf({ ...k.files });
    for (const tag of ['mano', 'zaino', 'gancio', 'mobile']) expect(whereIs(k2, tag), tag).toHaveLength(1);
    expect(oilOf(k2.inventory(), 'mano')).toBe(1);
    expect(shownOf(k2.inventory().slots[placeOfTag(k2.inventory(), 'mano')])).toEqual({ bar: 0.01, word: 'spenta' });
    // The chest comes back with its place, and what is in it with it.
    const back = k2.spawnModuleEntity(k2.modules.get('obj.chest')!, 2.5, 2.5, undefined, 'prova#baule');
    expect(whereIs(k2, 'baule')).toEqual([`e${back}:1`]);
    expect(lua(k2, 'data', back, 1)).toEqual({ oil: 4, tag: 'baule' });
    // And once more, as it was read.
    k2.give(BREAD, 1);
    expect(k2.saveState()).toBe(true);
    const k3 = await bootOf({ ...k2.files });
    for (const tag of ['mano', 'zaino', 'gancio', 'mobile']) expect(whereIs(k3, tag), tag).toHaveLength(1);
  }, 120_000);

  it('un salvataggio di prima si apre com’era, e senza dati si scrive uguale', async () => {
    const inv: Inventory = { slots: [{ item: BREAD, count: 3 }, null, { item: BAG, count: 1, inv: { slots: [{ item: 'rune:x', count: 2 }, null], equipped: null } }], equipped: 0 };
    expect(savedInventory(inv)).toBe(inv);
    expect(restoredInventory(JSON.parse(JSON.stringify(inv)))).toEqual(inv);
    expect(JSON.stringify(cloneInventory(inv))).toBe(JSON.stringify(inv));
    const k = await bootOf();
    k.give(BREAD, 2);
    expect(k.saveState()).toBe(true);
    const k2 = await bootOf({ ...k.files });
    expect(JSON.stringify(k2.inventory())).toBe(JSON.stringify(k.inventory()));
  });

  it('le funzioni della borsa: una con dati non si impila, non si divide, si copia intera', () => {
    const inv = newInventory(3);
    inv.slots[0] = { item: LANTERN, count: 1, [KEPT]: { data: { oil: 1 }, show: { word: 'accesa' } } };
    inv.slots[1] = { item: LANTERN, count: 1, [KEPT]: { data: { oil: 2 } } };
    // Even of an item that stacks since: they are two things.
    moveSlot(inv, 0, 1, () => ({ stackable: true, maxStack: 9, weight: 1, equippable: true }));
    expect(inv.slots.map((s) => s?.[KEPT]?.data.oil)).toEqual([2, 1, undefined]);
    const copy = cloneInventory(inv);
    expect(copy.slots[1]![KEPT]).toEqual({ data: { oil: 1 }, show: { word: 'accesa' } });
    copy.slots[1]![KEPT] = { data: { oil: 9 } };
    expect(inv.slots[1]![KEPT]!.data.oil).toBe(1);
    // What goes to a client: what is shown, never what it knows.
    expect(JSON.stringify(shownInventory(inv))).toBe(JSON.stringify({ slots: [{ item: LANTERN, count: 1 }, { item: LANTERN, count: 1, show: { word: 'accesa' } }, null], equipped: null }));
  });
});

describe('un contenitore da Lua', () => {
  it('si legge e si riempie entro la sua capienza, e un vuoto è vuoto', async () => {
    const k = await bootOf();
    run(k, 0.2);
    const chest = k.spawnModuleEntity(k.modules.get(LOCKER)!, 3, 3);
    const box = k.container(chest)!;
    // What it holds the first time is there for Lua too, before anybody opens it.
    const had = (lua(k, 'list', chest) as unknown[]).length;
    expect(box.filled).toBe(true);
    expect(had).toBe(box.inv.slots.filter(Boolean).length);
    box.inv.slots.fill(null);
    expect(Object.keys(lua(k, 'list', chest))).toEqual([]);
    expect(lua(k, 'add', chest, LANTERN, 9)).toBe(4);
    expect(lua(k, 'count', chest, LANTERN)).toBe(4);
    expect(lua(k, 'remove', chest, LANTERN, 3)).toBe(3);
    expect(lua(k, 'add', chest, BREAD, 2)).toBe(2);
    const rows = (lua(k, 'list', chest) as Row[]).map((r) => `${r.item}×${r.count}`).sort();
    expect(rows).toEqual([`${LANTERN}×1`, `${BREAD}×2`].sort());
    expect(lua(k, 'move', chest, 9, k.wandererEntity)).toBe(0);
    expect(lua(k, 'count', 999_999, BREAD)).toBe(0);
    expect(Object.keys(lua(k, 'list', 999_999))).toEqual([]);
  });
});

describe('un contenitore chiuso resta chiuso', () => {
  let k: Kernel;
  let id: number;
  const said: string[] = [];
  const opened: number[] = [], shut: number[] = [];
  beforeAll(async () => {
    k = await bootOf();
    await develop(k);
    clearArea(k);
    k.bus.on('ui:message', (m) => said.push(String(m.text)));
    k.bus.on('ui:dialog', (m) => said.push(String(m.text)));
    id = spawnInFront(k, LOCKER, 1.1);
    k.bus.on('ui:container', (e: { id: number }) => opened.push(e.id));
    k.bus.on('ui:container:shut', (e: { id: number }) => shut.push(e.id));
  }, 120_000);

  it('né dal menu, né dalla presa, né da world.open; il menu ha le azioni del suo modulo', async () => {
    expect(k.locked(id)).toBe(true);
    expect(k.actionsFor(id).map((o) => o.id)).not.toContain('apri');
    expect(k.actionsFor(id).map((o) => o.id)).toContain('act:unlock');
    await k.perform(id, 'apri');
    expect(k.openContainer(id)).toBeUndefined();
    expect(said.at(-1)).toBe('Armadietto di prova non si apre.');
    k.give(BREAD, 1);
    const bread = k.inventory().slots.findIndex((s) => s?.item === BREAD);
    k.container(id)!.inv.slots[0] = { item: BREAD, count: 1 };
    k.takeFromContainer(id, 0);
    k.putIntoContainer(id, bread);
    expect(k.container(id)!.inv.slots.map((s) => s?.count ?? 0)).toEqual([1, 0, 0, 0]);
    await k.perform(id, 'act:try');
    expect(said.at(-1)).toBe('È chiuso.');
    expect(opened).toEqual([]);
    // What an action wants is a word of who wrote the module: the name of an item will do, as for the code that looks for it.
    const force = () => k.actionsFor(id).find((o) => o.id === 'act:force')!;
    expect(force()).toMatchObject({ enabled: false, reason: 'serve: coltello' });
    k.give('item.coltello', 1);
    expect(force().enabled).toBe(true);
    // One without actions of its own says it in the menu.
    const m = k.modules.get(LOCKER)!.manifest;
    const was = m.actions;
    m.actions = undefined;
    expect(k.actionsFor(id).find((o) => o.id === 'apri')).toMatchObject({ enabled: false, reason: 'non si apre' });
    m.actions = was;
  });

  it('si apre quando il suo modulo lo dice, e chi lo ha davanti mentre si chiude smette di vederlo', async () => {
    await k.perform(id, 'act:unlock');
    expect(k.locked(id)).toBe(false);
    expect(opened).toEqual([id]);
    expect(k.actionsFor(id).map((o) => o.id)).toContain('apri');
    await k.perform(id, 'act:shut');
    expect(shut).toEqual([id]);
    expect(k.locked(id)).toBe(true);
    // Shut twice is shut once.
    await k.perform(id, 'act:shut');
    expect(shut).toEqual([id]);
  });

  it('il suo sportello si chiude con lui, e dal menu non si apre finché è chiuso', async () => {
    const fc = () => k.ecs.get(id, 'form');
    await k.forms.wait(fc().model, fc().seed, fc().tint);
    run(k, 0.1);
    const models = () => k.actionsFor(id).map((o) => o.id).filter((o) => o.startsWith('modello:'));
    expect(k.locked(id)).toBe(true);
    expect(models()).toEqual([]);
    await k.perform(id, 'modello:open');
    expect(fc().done ?? []).toEqual([]);
    await k.perform(id, 'act:unlock');
    expect(models()).toEqual(['modello:open']);
    await k.perform(id, 'modello:open');
    expect(models()).toEqual(['modello:close']);
    await k.perform(id, 'act:shut');
    expect(fc().done ?? []).toEqual([]);
    expect(models()).toEqual([]);
  });

  it('dura: alla riapertura, portato altrove; uno mai aperto resta da riempire', async () => {
    const chest = k.modules.get('obj.chest')!;
    const kept = k.spawnModuleEntity(chest, 4.5, 4.5, undefined, 'prova#baule');
    expect(k.container(kept)!.filled).toBe(false);
    expect(withModule(k, 'obj.chest', (h) => h.lock(kept, true))).toBe(true);
    const state = () => JSON.parse(k.files['world/state.json']).containers['prova#baule'];
    k.saveState();
    expect(state()).toMatchObject({ filled: false, locked: true });
    const k2 = await bootOf({ ...k.files });
    const back = k2.spawnModuleEntity(k2.modules.get('obj.chest')!, 4.5, 4.5, undefined, 'prova#baule');
    expect(k2.locked(back)).toBe(true);
    expect(k2.container(back)!.filled).toBe(false);
    expect(k2.openContainer(back)).toBeUndefined();
    // Open again: nothing is kept of one never opened.
    expect(withModule(k, 'obj.chest', (h) => h.lock(kept, false))).toBe(true);
    k.give(BREAD, 1);
    k.saveState();
    expect(state()).toBeUndefined();
    // Carried and put down, empty: still shut.
    k.container(id)!.inv.slots.fill(null);
    expect(k.takeThing(id)).toBeTruthy();
    const slot = k.inventory().equipped!;
    let put: string | false = false;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const c = k.wandererAt(k.wanderer().id)!;
      put = put || (await k.placeCarried(slot, { col: Math.floor(c.x + dx), row: Math.floor(c.y + dy) }));
    }
    expect(put, said.slice(-4).join(' | ')).toBeTruthy();
    const there = k.ecs.query('container', 'module').filter((e) => k.ecs.get(e, 'module').id === LOCKER).at(-1)!;
    expect(k.locked(there)).toBe(true);
  }, 120_000);

  it('col suo luogo via e tornato: chiuso com’era, e aperto se nel frattempo si è riaperto', () => {
    const ch = [...k.chunks.values()].find((c) => c.stage === 'planned')!;
    const away = () => (k as unknown as { unloadChunk(c: unknown): void }).unloadChunk(ch);
    const make = () => k.spawnModuleEntity(k.modules.get('obj.chest')!, 5.5, 5.5, ch.key, 'prova#via');
    let id2 = make();
    withModule(k, 'obj.chest', (h) => h.lock(id2, true));
    away();
    expect(k.ecs.alive.has(id2)).toBe(false);
    id2 = make();
    expect(k.locked(id2)).toBe(true);
    withModule(k, 'obj.chest', (h) => h.lock(id2, false));
    away();
    id2 = make();
    expect(k.locked(id2)).toBe(false);
    expect(k.container(id2)!.filled).toBe(false);
  });
});

describe('in molti', () => {
  async function thin(server: SessionServer, id: string): Promise<ThinClient> {
    const { server: s, client: c } = fakeLink();
    server.connect(s);
    const session = new SessionClient(c, { id, name: id });
    await session.ready;
    const k = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
    return new ThinClient(k, session);
  }
  const go = (server: SessionServer, clients: ThinClient[], frames: number) => {
    for (let i = 0; i < frames; i++) {
      for (const c of clients) {
        c.k.tick(DT);
        c.frame(DT);
      }
      server.tick(DT);
    }
  };
  const flush = async (server: SessionServer, clients: ThinClient[]) => {
    for (let i = 0; i < 6; i++) {
      go(server, clients, 6);
      await new Promise((r) => setTimeout(r, 5));
    }
  };

  it('donata a un altro: il suo olio va con lei, la luce passa di mano, e il client sa solo ciò che si mostra', async () => {
    const k = await bootOf(files(manyPlayers()));
    const server = new SessionServer(k);
    const anna = await thin(server, 'anna'), bruno = await thin(server, 'bruno');
    const both = [anna, bruno];
    await flush(server, both);
    const a = k.wandererAt('anna')!;
    k.as('bruno', () => {
      const p = k.wandererPos();
      Object.assign(k.carpet()!, { ox: a.x + 0.8 - p.x, oy: a.y - p.y });
    });
    const SECRET = 'segno-segreto';
    const at = k.as('anna', () => (k.inventory().slots.fill(null), lanternWith(k, SECRET, 60)));
    await flush(server, both);
    const seen = (c: ThinClient) => c.k.inventory().slots.find((s) => s?.item === LANTERN);
    expect(shownOf(seen(anna))).toEqual({ bar: 0.6, word: 'spenta' });
    expect(seen(anna)![KEPT]!.data).toEqual({});
    anna.k.useSlot(at);
    await flush(server, both);
    expect(shownOf(seen(anna))!.word).toBe('accesa');
    expect(k.as('anna', () => k.states().lume)).toBeTruthy();
    // Moved about by the client: at once there, and what it shows goes with it.
    anna.k.moveSlot(at, 9);
    expect(shownOf(anna.k.inventory().slots[9])!.word).toBe('accesa');
    await flush(server, both);
    expect(shownOf(anna.k.inventory().slots[9])!.word).toBe('accesa');
    expect(k.as('anna', () => k.giveTo('bruno', placeOfTag(k.inventory(), SECRET)))).toBeTruthy();
    await flush(server, both);
    expect(whereIs(k, SECRET)).toHaveLength(1);
    expect(seen(anna)).toBeUndefined();
    expect(shownOf(seen(bruno))!.word).toBe('accesa');
    // Its module heard of it: the light is with who has it, and it burns there.
    expect(k.as('anna', () => k.states().lume) ?? null).toBeNull();
    expect(k.as('bruno', () => k.states().lume)).toBeTruthy();
    const left = () => k.as('bruno', () => oilOf(k.inventory(), SECRET)) as number;
    const was = left();
    go(server, both, 60 * 6);
    expect(left()).toBeLessThan(was - 4);
    expect(JSON.stringify([anna.session.state, bruno.session.state])).not.toContain(SECRET);
  }, 120_000);

  it('l’armadietto: chi lo ha aperto davanti smette di vederlo quando si chiude', async () => {
    const k = await bootOf(files(manyPlayers()));
    const server = new SessionServer(k);
    const anna = await thin(server, 'anna');
    await flush(server, [anna]);
    const a = k.wandererAt('anna')!;
    const box = k.spawnModuleEntity(k.modules.get(LOCKER)!, a.x + 1.1, a.y);
    k.container(box)!.filled = true;
    k.container(box)!.inv.slots[0] = { item: BREAD, count: 3 };
    await flush(server, [anna]);
    const here = anna.k.ecs.query('container').find((e) => Math.hypot(anna.k.ecs.get(e, 'pos').x - k.ecs.get(box, 'pos').x, anna.k.ecs.get(e, 'pos').y - k.ecs.get(box, 'pos').y) < 0.05)!;
    expect(anna.k.locked(here)).toBe(true);
    expect(anna.k.actionsFor(here).map((o) => o.id)).not.toContain('apri');
    const opened: number[] = [], shut: number[] = [];
    anna.k.bus.on('ui:container', (e: { id: number }) => opened.push(e.id));
    anna.k.bus.on('ui:container:shut', (e: { id: number }) => shut.push(e.id));
    void anna.k.perform(here, 'act:unlock');
    await flush(server, [anna]);
    expect(opened).toEqual([here]);
    expect(anna.k.locked(here)).toBe(false);
    expect(anna.k.container(here)!.inv.slots[0]).toEqual({ item: BREAD, count: 3 });
    // Its module shuts it: who had it open sees it no more, nor what was in it.
    expect(withModule(k, LOCKER, (h) => h.lock(box, true))).toBe(true);
    await flush(server, [anna]);
    expect(shut).toEqual([here]);
    expect(anna.k.container(here)!.inv).toBeUndefined();
  }, 120_000);
});
