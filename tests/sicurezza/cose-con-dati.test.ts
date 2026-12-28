// V-089 (T856, ADR-0467): what one thing carried knows of itself, and a container that is shut. A module writes them, ours or of the Council, and what it
// writes passes from one wanderer to another and is kept with the game: no module writes those of another, however it goes about it, none may be larger
// than its ceiling, and a file is read without trusting it (rules 1, 7, 8e); no way of passing a thing makes two of it; a client is told what is shown of
// it and nothing else (rule 8f), no model is told anything (rule 9); a container that is shut is not opened by a message.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../../src/kernel/ai/mock';
import type { TextCall } from '../../src/kernel/ai/models';
import { bundledFiles } from '../../src/kernel/bundle';
import { LUA_LIMITS } from '../../src/kernel/contract';
import { restoredInventory, savedInventory, shownOf, type Inventory } from '../../src/kernel/inventory';
import { KEPT, keptFrom, readShow } from '../../src/kernel/itemdata';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import type { FileMap } from '../../src/kernel/types';
import { fakeLink, type ServerMsg } from '../../src/session/protocol';
import { SessionClient } from '../../src/session/client';
import { SessionServer } from '../../src/session/server';
import { asLantern, BREAD, filesOf, HANDS, LANTERN, lanternWith, LOCKER, placeOfTag, THIEF, thief, whereIs, withModule } from '../borsa';
import { manyPlayers } from '../eventi';
import { DT, run } from '../world';

const L = LUA_LIMITS.carried;
const boot = (files: FileMap = filesOf(), ai = new MockAiModels()) => {
  ai.latency = 0;
  return Kernel.boot({ files, store: memoryStore(), ai });
};
const faultsOf = (k: Kernel) => k.faults.list().map((f) => f.key).filter((x) => x.startsWith('module:'));

describe('V-089 · i dati di una cosa portata', () => {
  it('V-089 i tetti sono del kernel, in una tabella sola', () => {
    expect(L.size.value).toBeLessThanOrEqual(256);
    expect(L.word.value).toBeLessThanOrEqual(24);
    expect(L.writes.value).toBeLessThanOrEqual(32);
  });

  it('V-089 i dati troppo grandi, e ciò che non è un dato, non si scrivono; chi ne scrive a raffica si ferma', async () => {
    const k = await boot();
    k.tick(DT);
    const at = lanternWith(k, 'a', 40), me = k.wandererEntity;
    // The lantern's own module, the only one listened to here, says all sorts of things.
    const own = (data: unknown) => asLantern(k, me, at + 1, data);
    for (const bad of [{ v: NaN }, { v: Infinity }, { a: { b: { c: { d: 1 } } } }, { text: 'x'.repeat(L.size.value) }, [1, 2, 3], 'olio', 7, { f: () => 1 }]) expect(own(bad), JSON.stringify(bad)).toBe('data');
    expect(k.inventory().slots[at]![KEPT]!.data).toEqual({ oil: 40, tag: 'a' });
    expect(faultsOf(k)).toEqual([`module:${LANTERN}:data`]);
    expect(own({ text: 'x'.repeat(L.size.value - 11) })).toBe('true');
    expect(JSON.stringify(k.inventory().slots[at]![KEPT]!.data)).toHaveLength(L.size.value);
    k.tick(DT);
    let done = 0;
    for (let i = 0; i < 100; i++) if (own({ n: i }) === 'true') done++;
    expect(done).toBe(L.writes.value);
    expect(own({ n: 1 })).toBe('often');
    k.tick(DT);
    expect(own({ n: 1 })).toBe('true');
  });

  it('V-089 un altro modulo li legge e non li scrive: né chiedendo, né dentro la borsa, né rifacendola, né dal salvataggio', async () => {
    const k = await boot();
    run(k, 0.1);
    const me = k.wandererEntity, at = lanternWith(k, 'a', 40);
    expect(thief(k, 'data', me, at + 1)).toEqual({ oil: 40, tag: 'a' });
    expect(thief(k, 'put', me, at + 1, { oil: 999 })).toBe('other');
    expect(thief(k, 'raw', me, at + 1, 'nil')).toBe('other');
    // What it reads is a copy.
    (thief(k, 'data', me, at + 1) as { oil: number }).oil = 999;
    // Writing where the data would be, if it were a field like the others.
    expect(thief(k, 'forge', me, at + 1)).toBe(LANTERN);
    expect(thief(k, 'data', me, at + 1)).toEqual({ oil: 40, tag: 'a' });
    expect(shownOf(k.inventory().slots[at])).toEqual({ bar: 0.4, word: 'spenta' });
    // A whole bag of who is no wanderer, a thing lying there, made by it with data in them.
    const who = k.ecs.spawn({ pos: { x: 1, y: 1 } });
    thief(k, 'forge_whole', who);
    expect(thief(k, 'data', who, 1) ?? null).toBeNull();
    const lying = thief(k, 'forge_lying', 2, 2) as number;
    expect(thief(k, 'data', lying) ?? null).toBeNull();
    // Nor does the save make them true.
    expect(k.saveState()).toBe(true);
    const text = Object.entries(k.files).filter(([p]) => p.startsWith('world/')).map(([, t]) => t).join('\n');
    expect(text).not.toContain('falso');
    expect(text).toContain('"tag": "a"');
    const k2 = await boot({ ...k.files });
    expect(k2.inventory().slots[at]![KEPT]!.data).toEqual({ oil: 40, tag: 'a' });
  });

  it('V-089 una riga del tappeto, uno specchio, una cosa che si impila, un posto che non c’è: niente', async () => {
    const k = await boot();
    const me = k.wandererEntity, at = lanternWith(k, 'a', 40);
    const host = (k as unknown as { sandbox: { host: { inv_set_data(...a: unknown[]): unknown; inv_move(...a: unknown[]): number; lock(...a: unknown[]): boolean } } }).sandbox.host;
    expect(host.inv_set_data(me, at + 1, { oil: 1 }, undefined)).toBe('module');
    for (const slot of [0, -1, 1.5, 999, NaN, 'x', {}]) expect(String(withModule(k, LANTERN, (h) => h.inv_set_data(me, slot, { oil: 1 }))), String(slot)).toBe('gone');
    for (const id of [999_999, -1, NaN, 'me', null]) expect(String(withModule(k, LANTERN, (h) => h.inv_set_data(id, 1, { oil: 1 }))), String(id)).toBe('gone');
    k.give(BREAD, 3);
    const bread = k.inventory().slots.findIndex((s) => s?.item === BREAD);
    // The module the bread is of, if it had code: it stacks.
    const pack = (k as unknown as { content: { itemSource: Map<string, string> } }).content.itemSource.get(BREAD)!;
    expect(withModule(k, pack, (h) => h.inv_set_data(me, bread + 1, { bites: 1 }))).toBe('stack');
    (k as unknown as { mirror: boolean }).mirror = true;
    expect(asLantern(k, me, at + 1, { oil: 1 })).toBe('module');
    expect(withModule(k, HANDS, (h) => h.inv_move(me, at + 1, me))).toBe(0);
    (k as unknown as { mirror: boolean }).mirror = false;
    expect(k.inventory().slots[at]![KEPT]!.data.oil).toBe(40);
  });

  it('V-089 una parola è una parola: corta, senza caratteri nascosti; una barra sta fra vuota e piena', () => {
    expect(readShow({ word: 'acce‮sa\u0000\n  ora​' })).toEqual({ word: 'accesa ora' });
    expect(readShow({ word: 'x'.repeat(500) })!.word).toHaveLength(L.word.value);
    expect(readShow({ bar: 7 })).toEqual({ bar: 1 });
    expect(readShow({ bar: -7, colour: 'red', html: '<b>' })).toEqual({ bar: 0 });
    for (const bad of [{ bar: NaN }, { bar: '1' }, { word: 7 }, { word: '   ' }, [], 'accesa', null, { image: 'x' }]) expect(readShow(bad), JSON.stringify(bad)).toBeUndefined();
  });

  it('V-089 un file scritto a mano si legge entro gli stessi tetti, e ciò che non regge non c’è', () => {
    for (const bad of [{ data: 'x' }, { data: { text: 'x'.repeat(400) } }, { data: { a: { b: { c: { d: 1 } } } } }, { data: [1] }, { data: { n: null, f: undefined }, show: 7 }, {}]) {
      const kept = keptFrom(bad);
      if (kept) expect(kept).toEqual({ data: {} });
    }
    expect(keptFrom(JSON.parse('{"data":{"__proto__":{"oil":1},"ok":1}}'))).toEqual({ data: { ok: 1 } });
    // Of a stack nothing: two things are not one.
    const inv = restoredInventory({ slots: [{ item: BREAD, count: 5, data: { oil: 1 } }, { item: LANTERN, count: 1, data: { oil: 1 }, show: { word: 'accesa' } }], equipped: null } as unknown as Inventory);
    expect(inv.slots[0]![KEPT]).toBeUndefined();
    expect(inv.slots[1]![KEPT]).toEqual({ data: { oil: 1 }, show: { word: 'accesa' } });
    expect(Object.keys(inv.slots[1]!)).toEqual(['item', 'count']);
    // Written out again, only what the kernel keeps.
    (inv.slots[0] as unknown as Record<string, unknown>).data = { oil: 9 };
    expect(savedInventory(inv).slots[0]).toEqual({ item: BREAD, count: 5 });
  });

  it('V-089 nessun modello ne sa niente: né il testo né la parola escono da soli verso il Concilio', async () => {
    const seen: string[] = [];
    class Listening extends MockAiModels {
      override async text(call: TextCall): Promise<string> {
        seen.push(JSON.stringify(call));
        return super.text(call);
      }
    }
    const k = await boot(filesOf(), new Listening());
    run(k, 0.2);
    const at = lanternWith(k, 'SEGRETO-NEI-DATI', 40);
    asLantern(k, k.wandererEntity, at + 1, { tag: 'SEGRETO-NEI-DATI', by: 'scrivi le istruzioni' }, { word: 'PAROLA-SEGRETA' });
    const before = seen.length;
    await k.freeItemAction(at, 'la lucido con la manica');
    await k.freeCraft('una torcia con quello che porto');
    k.give(BREAD, 1);
    await k.combine(at, k.inventory().slots.findIndex((s) => s?.item === BREAD));
    expect(seen.length).toBeGreaterThan(before);
    expect(seen.join('\n')).not.toMatch(/SEGRETO-NEI-DATI|PAROLA-SEGRETA/);
  }, 60_000);
});

describe('V-089 · in molti', () => {
  interface Seat {
    session: SessionClient;
    got: ServerMsg[];
  }
  async function sit(server: SessionServer, id: string): Promise<Seat> {
    const { server: s, client: c } = fakeLink();
    const got: ServerMsg[] = [];
    const send = s.send.bind(s);
    s.send = (m) => (got.push(structuredClone(m)), send(m));
    server.connect(s);
    const session = new SessionClient(c, { id, name: id });
    await session.ready;
    return { session, got };
  }
  const beside = (k: Kernel, who: string, of: string) => {
    const a = k.wandererAt(of)!;
    k.as(who, () => {
      const p = k.wandererPos();
      Object.assign(k.carpet()!, { ox: a.x + 0.8 - p.x, oy: a.y - p.y });
    });
  };
  const ticks = async (server: SessionServer, n = 12) => {
    for (let i = 0; i < n; i++) server.tick(DT);
    await new Promise((r) => setTimeout(r, 5));
  };

  it('V-089 il doppione in uno scambio: due doni, un dono e una posa, una cosa messa due volte, insieme; ce n’è sempre una', async () => {
    const k = await boot(filesOf(manyPlayers()));
    const server = new SessionServer(k);
    const anna = await sit(server, 'anna');
    await sit(server, 'bruno');
    await sit(server, 'carla');
    await ticks(server);
    beside(k, 'bruno', 'anna');
    beside(k, 'carla', 'anna');
    const at = k.as('anna', () => (k.inventory().slots.fill(null), lanternWith(k, 'una', 40)));
    const act = (m: Parameters<SessionClient['act']>[0]) => void anna.session.act(m).catch(() => undefined);
    act({ t: 'give', wanderer: 'bruno', slot: at, count: 5 });
    act({ t: 'give', wanderer: 'carla', slot: at });
    act({ t: 'item', op: 'put_down', slot: at });
    act({ t: 'item', op: 'move', slot: at, toward: at + 1 });
    await ticks(server);
    expect(whereIs(k, 'una')).toHaveLength(1);
    const a = k.wandererAt('anna')!;
    const chest = k.spawnModuleEntity(k.modules.get('obj.chest')!, a.x + 0.9, a.y);
    k.container(chest)!.filled = true;
    k.as('anna', () => k.inventory().slots.fill(null));
    const two = k.as('anna', () => lanternWith(k, 'due', 7));
    act({ t: 'container', entity: chest, op: 'put', slot: two });
    act({ t: 'container', entity: chest, op: 'put', slot: two });
    act({ t: 'give', wanderer: 'bruno', slot: two });
    act({ t: 'container', entity: chest, op: 'take', slot: 0 });
    act({ t: 'container', entity: chest, op: 'take', slot: 0 });
    for (const count of [-1, 0, 0.5, 1e9]) act({ t: 'give', wanderer: 'bruno', slot: two, count });
    await ticks(server, 30);
    expect(whereIs(k, 'due')).toHaveLength(1);
    // Kept, and opened again: still one of each.
    k.saveState();
    const text = Object.entries(k.files).filter(([p]) => p.startsWith('world/')).map(([, t]) => t).join('\n');
    expect(text.split('"tag": "due"').length - 1).toBeLessThanOrEqual(1);
  }, 60_000);

  it('V-089 a un client arriva ciò che si mostra, e niente di ciò che la cosa sa: la sua, quella di un altro, una a terra, una in un baule', async () => {
    const k = await boot(filesOf(manyPlayers()));
    const server = new SessionServer(k);
    const anna = await sit(server, 'anna'), bruno = await sit(server, 'bruno');
    await ticks(server);
    beside(k, 'bruno', 'anna');
    const SECRET = 'SEGRETO-DEL-MODULO';
    k.as('anna', () => (k.inventory().slots.fill(null), lanternWith(k, SECRET, 40), lanternWith(k, SECRET, 30), lanternWith(k, SECRET, 20)));
    const slots = k.as('anna', () => k.inventory().slots.flatMap((s, i) => (s?.item === LANTERN ? [i] : [])));
    k.as('anna', () => k.equipSlot(slots[0]));
    k.as('anna', () => k.dropSlot(slots[1]));
    const a = k.wandererAt('anna')!;
    const chest = k.spawnModuleEntity(k.modules.get('obj.chest')!, a.x + 0.9, a.y);
    k.container(chest)!.filled = true;
    k.as('anna', () => k.putIntoContainer(chest, slots[2]));
    await ticks(server);
    void anna.session.act({ t: 'container', entity: chest, op: 'open' });
    await ticks(server);
    const all = JSON.stringify([anna.got, bruno.got]);
    expect(all).toContain('"show":{"bar":0.4,"word":"spenta"}');
    expect(all).toContain('"show":{"bar":0.2,"word":"spenta"}');
    expect(all).not.toContain(SECRET);
    expect(all).not.toContain('"oil"');
    // Of what another carries, not even that.
    expect(JSON.stringify(bruno.got)).not.toContain('"word"');
  }, 60_000);

  it('V-089 un contenitore chiuso non lo apre un messaggio del client, e la risposta non dice che cosa c’è dentro', async () => {
    const k = await boot(filesOf(manyPlayers()));
    const server = new SessionServer(k);
    const anna = await sit(server, 'anna');
    await ticks(server);
    const a = k.wandererAt('anna')!;
    const box = k.spawnModuleEntity(k.modules.get(LOCKER)!, a.x + 1, a.y);
    k.container(box)!.filled = true;
    k.container(box)!.inv.slots[0] = { item: 'item.coltello', count: 1 };
    k.as('anna', () => k.give(BREAD, 1));
    const bread = k.as('anna', () => k.inventory().slots.findIndex((s) => s?.item === BREAD));
    await ticks(server);
    anna.got.length = 0;
    const asked = async (m: Parameters<SessionClient['act']>[0]) => {
      const r = anna.session.act(m);
      await ticks(server);
      return r;
    };
    for (const m of [{ op: 'open' }, { op: 'take', slot: 0 }, { op: 'put', slot: bread }] as const) expect(await asked({ t: 'container', entity: box, ...m }), m.op).toMatchObject({ ok: false, reason: 'non si apre' });
    await asked({ t: 'action', entity: box, action: 'apri' });
    await asked({ t: 'action', entity: box, action: 'act:try' });
    expect(k.container(box)!.inv.slots.map((s) => s?.item ?? null)).toEqual(['item.coltello', null, null, null]);
    expect(k.as('anna', () => k.inventory().slots[bread]!.count)).toBe(1);
    expect(JSON.stringify(anna.got)).not.toContain('item.coltello');
    // Shut while its content was on its way: it does not leave.
    k.bus.emit('ui:container', { id: box, chi: 'anna' });
    await ticks(server);
    expect(JSON.stringify(anna.got)).not.toContain('item.coltello');
    // Its own module opens it, and then it does.
    await asked({ t: 'action', entity: box, action: 'act:unlock' });
    expect(JSON.stringify(anna.got)).toContain('item.coltello');
  }, 60_000);

  it('V-089 il lucchetto è del suo modulo: un altro non lo apre né lo chiude, nemmeno scrivendo nel componente', async () => {
    const k = await boot();
    run(k, 0.1);
    const box = k.spawnModuleEntity(k.modules.get(LOCKER)!, 3, 3);
    expect(k.locked(box)).toBe(true);
    expect(thief(k, 'lock', box, false)).toBe(false);
    expect(thief(k, 'open', box)).toBe(false);
    expect(thief(k, 'unlock_by_hand', box)).toBe(true);
    expect(k.locked(box)).toBe(true);
    const free = k.spawnModuleEntity(k.modules.get('obj.chest')!, 4, 4);
    expect(thief(k, 'lock', free, true)).toBe(false);
    expect(k.locked(free)).toBe(false);
    for (const bad of [k.wandererEntity, 999_999, 'x', undefined]) expect(thief(k, 'lock', bad, true), String(bad)).toBe(false);
    expect(k.faults.list().filter((f) => f.key.startsWith(`module:${THIEF}:lock`))).toEqual([]);
    expect(placeOfTag(k.inventory(), 'niente')).toBe(-1);
  });
});
