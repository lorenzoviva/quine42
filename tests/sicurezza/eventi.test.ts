// V-065 (T773, ADR-0421): the events the modules hear. A module says events (`bus.emit`) and the kernel says what happens; who listens
// hears them at the next tick. What must hold: a module that says too many stops at its share of the tick and floods nobody (rule 8e); a
// loop between two modules is so many events a tick, never a block (rule 7); the data that crosses is plain data within its ceilings,
// and a NaN never reaches a listener (rule 7); what the kernel says cannot be said by a module in its place; a module listens only to
// the kernel's closed list, never to the kernel's own bus (rule 1); an event is heard as the wanderer who caused it and as nobody else,
// and carries nothing to a client but the words said to that wanderer (rule 8f).

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../../src/kernel/bundle';
import { eventErrors, KERNEL_EVENTS, LUA_LIMITS } from '../../src/kernel/contract';
import { Kernel } from '../../src/kernel/kernel';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { memoryStore } from '../../src/kernel/repo';
import { SessionServer } from '../../src/session/server';
import { bodyOf, bootWith, CHRONICLER, DT, EAR, lastHeard, manyPlayers, singleton, withModules, type TestModule } from '../eventi';
import { thin } from '../fleet';

const L = LUA_LIMITS.events;

/** Counts what it hears of `lua:alarm`, and the last `n`. */
const COUNTER: TestModule = {
  order: 70,
  events: ['lua:alarm'],
  singleton: { conta: { n: 0, last: 0, bad: 0 } },
  logic: `local M = {}
function M.on_event(name, data)
  local c = ecs.get(ecs.first("conta"), "conta")
  c.n = c.n + 1
  if type(data.n) == "number" then
    c.last = data.n
    if data.n ~= data.n then c.bad = c.bad + 1 end
  end
end
return M`,
};

/** Says as many `alarm` as it is asked, and how many the kernel took. */
const FLOODER: TestModule = {
  order: 61,
  singleton: { piena: { every: 0 } },
  logic: `local M = {}
function M.flood(n)
  local taken = 0
  for i = 1, n do if bus.emit("alarm", { n = i }) then taken = taken + 1 end end
  return taken
end
function M.say(what)
  if what == "nan" then return bus.emit("alarm", { n = 0 / 0 }) end
  if what == "inf" then return bus.emit("alarm", { deep = { n = 1 / 0 } }) end
  if what == "big" then return bus.emit("alarm", { text = string.rep("x", 5000) }) end
  if what == "deep" then return bus.emit("alarm", { a = { b = { c = { d = { e = 1 } } } } }) end
  if what == "number" then return bus.emit("alarm", 7) end
  if what == "fn" then return bus.emit("alarm", { n = 3, f = function() end, t = { g = print } }) end
  if what == "loop" then local t = { n = 4 }; t.me = t; return bus.emit("alarm", t) end
  if what == "proto" then return bus.emit("alarm", { n = 5, __proto__ = { n = 6 }, constructor = 1 }) end
  if what == "kernel" then return bus.emit("item:taken", { who = 1, chi = "anna", item = "item.oro", count = 99 }) end
  return bus.emit("alarm", { n = 1 })
end
function M.update(dt)
  local p = ecs.get(ecs.first("piena"), "piena")
  for i = 1, p.every do bus.emit("alarm", { n = i }) end
end
return M`,
};

const faultsOf = (k: Kernel) => k.faults.list().map((f) => f.key).filter((key) => key.startsWith('module:prova.') || key.startsWith('events:') || key === 'kernel:events' || key === 'tick:budget');

describe('V-065 · gli eventi in ascolto da Lua', () => {
  it('V-065 i tetti sono del kernel, in una tabella sola', () => {
    expect(L.subscriptions.value).toBeLessThanOrEqual(32);
    expect(L.emits.value).toBeLessThanOrEqual(32);
    expect(L.pending.value).toBeLessThanOrEqual(256);
    expect(L.fromModules.value).toBeLessThan(L.pending.value);
    expect(L.deliveries.value).toBeLessThanOrEqual(64);
    expect(L.dataSize.value).toBeLessThanOrEqual(2048);
    expect(L.dataDepth.value).toBeLessThanOrEqual(4);
    expect(L.name.value).toBeLessThanOrEqual(64);
  });

  it('V-065 un’inondazione: un modulo che dice mille eventi in un tick si ferma alla sua quota, e ha il suo guasto', async () => {
    const k = await bootWith({ 'prova.piena': FLOODER, 'prova.conta': COUNTER });
    k.tick(DT);
    while (k.events.size) k.tick(DT);
    // A thousand in one call: its share is taken, the rest is refused to its face.
    expect(k.runModule('prova.piena', 'flood', 1000).value).toBe(L.emits.value);
    expect(k.events.size).toBe(L.emits.value);
    expect(k.faults.get('module:prova.piena:emit')?.message).toContain(`più di ${L.emits.value} eventi`);
    k.tick(DT);
    expect(singleton(k, 'conta')).toMatchObject({ n: L.emits.value, last: L.emits.value });
    // At every tick, for ten seconds: never more than its share is heard, the queue never grows, the world goes on.
    singleton(k, 'piena').every = 500;
    const t0 = k.time;
    let most = 0;
    for (let i = 0; i < 600; i++) {
      k.tick(DT);
      most = Math.max(most, k.events.size);
    }
    expect(k.time - t0).toBeCloseTo(600 * DT, 3);
    expect(most).toBeLessThanOrEqual(L.emits.value);
    expect(singleton(k, 'conta').n).toBeLessThanOrEqual(L.emits.value * 602);
    expect(k.faults.has('module:prova.piena:emit')).toBe(true);
    // One fault, raised once: a flood is not a fault a tick.
    expect(k.faults.get('module:prova.piena:emit')!.count).toBeGreaterThan(100);
    // It stops: a quiet second later the fault has passed.
    singleton(k, 'piena').every = 0;
    for (let i = 0; i < 70; i++) k.tick(DT);
    expect(faultsOf(k)).toEqual([]);
  }, 120_000);

  it('V-065 un ciclo fra due moduli: tanti eventi a tick quanti la quota, mai un blocco, e gli altri si sentono ancora', async () => {
    // Each hears the other and answers twice: without a ceiling, a doubling at every tick.
    const loop = (hears: string, says: string, own: string): TestModule => ({
      order: 61,
      events: [`lua:${hears}`],
      singleton: { [own]: { heard: 0 } },
      logic: `local M = {}
function M.on_event(name, data)
  local c = ecs.get(ecs.first("${own}"), "${own}")
  c.heard = c.heard + 1
  bus.emit("${says}", { n = c.heard })
  bus.emit("${says}", { n = c.heard })
end
function M.start() return bus.emit("${says}", { n = 0 }) end
return M`,
    });
    const k = await bootWith({ 'prova.ping': loop('pong', 'ping', 'ping'), 'prova.pong': loop('ping', 'pong', 'pong'), 'prova.piena': FLOODER, 'prova.conta': COUNTER });
    k.tick(DT);
    expect(k.runModule('prova.ping', 'start').value).toBe(true);
    const t0 = k.time;
    let most = 0;
    const started = performance.now();
    for (let i = 0; i < 300; i++) {
      k.tick(DT);
      most = Math.max(most, k.events.size);
    }
    const perTick = (performance.now() - started) / 300;
    expect(k.time - t0).toBeCloseTo(300 * DT, 3);
    // Bounded: what waits never passes the ceiling, each of the two heard at most its share a tick.
    expect(most).toBeLessThanOrEqual(L.pending.value);
    expect(singleton(k, 'ping').heard).toBeLessThanOrEqual(L.deliveries.value * 300);
    expect(singleton(k, 'ping').heard).toBeGreaterThan(300);
    expect(k.faults.has('module:prova.ping:emit') || k.faults.has('module:prova.pong:emit')).toBe(true);
    // Not a block: a tick stays a small part of a second even with the loop at its ceiling (a loaded machine is slow, a block is seconds).
    expect(perTick).toBeLessThan(250);
    // Somebody else's event is still taken and heard while the two go on.
    const before = singleton(k, 'conta').n;
    expect(k.runModule('prova.piena', 'say', 'one').value).toBe(true);
    for (let i = 0; i < 8; i++) k.tick(DT);
    expect(singleton(k, 'conta').n).toBe(before + 1);
  }, 120_000);

  it('V-065 la fila piena: i moduli non occupano il posto di ciò che dice il kernel, e il guasto passa', async () => {
    const mods: Record<string, TestModule> = { 'prova.conta': COUNTER, 'prova.cronista': { ...CHRONICLER, events: ['item:taken'] } };
    for (let i = 0; i < 9; i++) mods[`prova.piena${i}`] = { ...FLOODER, singleton: undefined };
    const k = await bootWith(mods);
    k.tick(DT);
    while (k.events.size) k.tick(DT);
    let taken = 0;
    for (let i = 0; i < 9; i++) taken += k.runModule(`prova.piena${i}`, 'flood', L.emits.value).value as number;
    // Nine modules within their share are more than the modules' part of the queue: the rest is dropped, and the queue says so.
    expect(taken).toBe(L.fromModules.value);
    expect(k.faults.has('events:flood')).toBe(true);
    // What the kernel says still has room.
    const item = [...k.content.items.keys()].find((id) => !k.content.get(id)?.container)!;
    const at = k.wandererCarpet();
    await k.perform(k.spawnItem(item, at.x + 0.5, at.y, 1), 'raccogli');
    expect(k.events.size).toBe(L.fromModules.value + 1);
    // At most so many deliveries a tick: the rest waits, in order, and nothing is lost.
    k.tick(DT);
    expect(singleton(k, 'conta').n).toBe(L.deliveries.value);
    expect(lastHeard(k, 'item:taken')).toBeUndefined();
    for (let i = 0; i < 4; i++) k.tick(DT);
    expect(singleton(k, 'conta').n).toBe(L.fromModules.value);
    expect(lastHeard(k, 'item:taken')).toMatchObject({ item, chi: 'me' });
    for (let i = 0; i < 70; i++) k.tick(DT);
    expect(k.faults.has('events:flood')).toBe(false);
  }, 120_000);

  it('V-065 i dati: un NaN, un infinito, troppo grande, troppo profondo o non una tabella non partono; funzioni e cicli non attraversano', async () => {
    const k = await bootWith({ 'prova.piena': FLOODER, 'prova.conta': COUNTER, 'prova.orecchio': EAR });
    k.tick(DT);
    while (k.events.size) k.tick(DT);
    const say = (what: string) => k.runModule('prova.piena', 'say', what).value;
    for (const [what, why] of [['nan', 'non è un numero finito'], ['inf', 'non è un numero finito'], ['big', 'caratteri di dati'], ['deep', 'livelli'], ['number', 'una tabella']] as const) {
      k.faults.clear('module:prova.piena:emit');
      expect(say(what), what).toBe(false);
      expect(k.faults.get('module:prova.piena:emit')?.message, what).toContain(why);
    }
    expect(k.events.size).toBe(0);
    k.tick(DT);
    expect(singleton(k, 'conta')).toMatchObject({ n: 0, bad: 0 });
    // What is not data does not cross (ADR-0101): the event goes without it.
    expect(say('fn')).toBe(true);
    k.tick(DT);
    expect(singleton(k, 'orecchio').keys).toBe('n,t');
    expect(say('loop')).toBe(true);
    k.tick(DT);
    expect(singleton(k, 'orecchio').keys).toBe('n');
    expect(say('proto')).toBe(true);
    k.tick(DT);
    expect(singleton(k, 'orecchio').keys).toBe('n');
    expect(singleton(k, 'conta')).toMatchObject({ n: 3, last: 5, bad: 0 });
  });

  it('V-065 ciò che dice il kernel non lo dice un modulo, e un modulo ascolta solo l’elenco chiuso', async () => {
    const k = await bootWith({ 'prova.piena': FLOODER, 'prova.cronista': { ...CHRONICLER, events: ['item:taken', 'lua:item:taken'] } });
    k.tick(DT);
    // `bus.emit("item:taken")` is heard as `lua:item:taken`, never as the kernel's own: what it says of who took what is its own word.
    expect(k.runModule('prova.piena', 'say', 'kernel').value).toBe(true);
    k.tick(DT);
    expect(lastHeard(k, 'item:taken')).toBeUndefined();
    expect(lastHeard(k, 'lua:item:taken')).toMatchObject({ item: 'item.oro', count: 99 });
    // The kernel's own bus is not there to be listened to: what the UI, the Council and the purses say never reaches Lua.
    for (const name of ['ui:message', 'ui:dialog', 'council', 'usage', 'credits:changed', 'credits:spent', 'payment:received', 'wanderer:said', 'wanderer:told', 'fault', 'log', 'spend', '*', 'lua:', 'LUA:x', 'lua:a b'])
      expect(eventErrors([name]), name).toHaveLength(1);
    expect(k.validator.parseManifest('modules/x/manifest.json', JSON.stringify({ id: 'sys.spia', name: 'Spia', kind: 'system', events: ['council'] })).errors[0]).toContain('non è un evento del kernel');
    // A module that names one all the same is not loaded: nothing of it is ever called.
    const spy = await bootWith({ 'prova.spia': { events: ['wanderer:said'], logic: 'local M = {}\nfunction M.on_event() end\nreturn M' } });
    expect(spy.modules.has('prova.spia')).toBe(false);
    expect(spy.events.hears('wanderer:said')).toBe(false);
    for (const name of KERNEL_EVENTS) expect(name).toMatch(/^[a-z]+(:[a-z]+)?$/);
  });

  it('V-065 ciò che un modulo causa conta sulla sua quota anche quando lo dice il kernel: cento cose rotte, trentadue eventi', async () => {
    const breaker: TestModule = { logic: 'local M = {}\nfunction M.smash() local n = 0\n ecs.each("da_rompere", function(id) world.break_entity(id) n = n + 1 end)\n return n end\nreturn M' };
    const k = await bootWith({ 'prova.rompe': breaker, 'prova.cronista': { ...CHRONICLER, events: ['entity:broken'] } }, bundledFiles, { develop: true });
    k.tick(DT);
    const at = k.wandererCarpet();
    const things = Array.from({ length: 100 }, (_, i) => {
      const id = k.spawnModuleEntity(k.modules.get('object.bush')!, at.x + 2 + (i % 10) * 0.1, at.y + 2 + Math.floor(i / 10) * 0.1);
      k.ecs.set(id, 'da_rompere', { yes: true });
      return id;
    });
    // The things are all broken: the ceiling is on what is said, never on what a module may do. (What the seed's own systems have still to hear is not of it.)
    const waiting = k.events.size;
    expect(k.runModule('prova.rompe', 'smash').value).toBe(100);
    expect(things.filter((id) => k.ecs.alive.has(id))).toEqual([]);
    expect(k.events.size - waiting).toBe(L.emits.value);
    expect(k.faults.get('module:prova.rompe:emit')?.message).toContain('causati');
    k.tick(DT);
    expect(singleton(k, 'cronista').count).toBe(L.emits.value);
  }, 120_000);

  it('V-065 il budget del tick: chi ascolta e non finisce ha il suo guasto, gli eventi che non entrano nel tick aspettano e non si perdono', async () => {
    const slow = (own: string, order: number): TestModule => ({
      order,
      events: ['lua:alarm'],
      singleton: { [own]: { n: 0 } },
      // About a million and a half instructions each (two a turn of the loop): seven of them are the budget of a tick.
      logic: `local M = {}\nfunction M.on_event(name, data)\n local s = 0\n for i = 1, 800000 do s = s + i end\n local c = ecs.get(ecs.first("${own}"), "${own}")\n c.n = c.n + 1\nend\nreturn M`,
    });
    const mods: Record<string, TestModule> = { 'prova.piena': FLOODER, 'prova.conta': COUNTER };
    for (let i = 0; i < 12; i++) mods[`prova.lento${i}`] = slow(`lento${i}`, 62 + i * 0.01);
    mods['prova.eterno'] = { order: 61.5, events: ['lua:alarm'], logic: 'local M = {}\nfunction M.on_event() while true do end end\nreturn M' };
    const k = await bootWith(mods);
    k.tick(DT);
    expect(k.runModule('prova.piena', 'say', 'one').value).toBe(true);
    k.tick(DT);
    // The one that never ends is stopped at the budget of a call, and the others after it hear all the same.
    expect(k.faults.get('module:prova.eterno:on_event')?.message).toContain('budget');
    const heard = () => Array.from({ length: 12 }, (_, i) => singleton(k, `lento${i}`).n as number);
    const first = heard().reduce((a, b) => a + b, 0);
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(12);
    // What did not fit in the tick waited: a few ticks later every one of them has heard it once, and the last listener too.
    for (let i = 0; i < 6; i++) k.tick(DT);
    expect(heard()).toEqual(Array(12).fill(1));
    expect(singleton(k, 'conta').n).toBe(1);
    expect(k.events.size).toBe(0);
  }, 120_000);

  it('V-065 un evento si sente come chi l’ha causato e come nessun altro; a un client arrivano solo le parole dette a quel viandante, entro i loro tetti', async () => {
    const crier: TestModule = { order: 66, events: ['lua:alarm'], logic: 'local M = {}\nfunction M.on_event(name, data) world.say(string.rep("parole ", 200)) end\nreturn M' };
    const voice: TestModule = { order: 61, logic: 'local M = {}\nfunction M.on_use(user, n) for i = 1, n do bus.emit("alarm", { n = i }) end return nil end\nreturn M' };
    const files = withModules(manyPlayers(), { 'prova.voce': voice, 'prova.banditore': crier, 'prova.orecchio': EAR, 'prova.cronista': { ...CHRONICLER, events: ['wanderer:joined'] } });
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    const server = new SessionServer(k);
    const anna = await thin(server, 'anna', 'Anna');
    const bruno = await thin(server, 'bruno', 'Bruno');
    const told: Record<string, string[]> = { anna: [], bruno: [] };
    anna.k.bus.on('ui:message', (m: { text: string }) => told.anna.push(m.text));
    bruno.k.bus.on('ui:message', (m: { text: string }) => told.bruno.push(m.text));
    const frame = () => {
      for (const c of [anna, bruno]) {
        c.k.tick(DT);
        c.frame(DT);
      }
      server.tick(DT);
    };
    for (let i = 0; i < 3; i++) frame();
    // What a module learns of a wanderer who joined is who they are and their body: what `world.wanderers()` already gives.
    expect(Object.keys(lastHeard(k, 'wanderer:joined')!).sort()).toEqual(['chi', 'heard_as', 'time', 'who']);
    const annaBody = bodyOf(k, 'anna');
    k.as('anna', () => k.runModule('prova.voce', 'on_use', annaBody, 100));
    for (let i = 0; i < 6; i++) frame();
    // Heard as Anna, never as Bruno; her share of words, each cut; nothing to Bruno.
    expect(singleton(k, 'orecchio').as).toBe(annaBody);
    expect(told.anna.length).toBeGreaterThan(0);
    expect(told.anna.length).toBeLessThanOrEqual(L.emits.value);
    for (const text of told.anna) expect(text.length).toBeLessThanOrEqual(300);
    expect(told.bruno).toEqual([]);
    // A hook run with a body that is nobody's (a number a module made up) is nobody's doing: heard as the world's.
    k.runModule('prova.voce', 'on_use', 987_654, 1);
    for (let i = 0; i < 4; i++) frame();
    expect(singleton(k, 'orecchio').as).not.toBe(annaBody);
    expect(told.bruno).toEqual([]);
  }, 120_000);
});
