// T773 (ADR-0421): the events the modules hear. A module names what it listens to in the `events` of its manifest and has
// `M.on_event(name, data)`; what the kernel says (a thing broken, an item taken, a place loaded, the part of the day) and what a module
// says with `bus.emit` are heard at the next tick, in the order they were said, never inside the call that said them, as the wanderer who
// caused them. The ceilings and what stops a flood are in `sicurezza/eventi.test.ts`.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { eventErrors, KERNEL_EVENTS, LUA_EVENTS, LUA_LIMITS } from '../src/kernel/contract';
import { eventData, EventQueue } from '../src/kernel/eventqueue';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { flat, Sandbox, type Host } from '../src/kernel/sandbox';
import { SessionServer } from '../src/session/server';
import { thin } from './fleet';
import { fakeHost } from './helpers';
import { bodyOf, bootWith, CHRONICLER, CRIER, DT, EAR, ECHO, lastHeard, manyPlayers, singleton, VOICE, withModules } from './eventi';

describe('the flat table: what the kernel gives Lua as a copy', () => {
  it('is a Lua table of its own data, with tables in it: read, walked with pairs, kept and written at no further crossing', async () => {
    const sandbox = await Sandbox.create(fakeHost().host as Host);
    expect(
      sandbox.loadModule(
        'prova.piana',
        `local M = {}
local kept
function M.look(d)
  local keys = {}
  for k in pairs(d) do keys[#keys + 1] = k end
  table.sort(keys)
  d.mine = true
  kept = d
  return { kind = type(d), inner = type(d.at), list = type(d.tags), n = #d.tags, first = d.tags[1], keys = table.concat(keys, ","),
    id = tostring(d.who), x = tostring(d.x), at = d.at.place, ok = d.yes, no = d.no, missing = d.nothing == nil, fn = d.fn == nil, text = d.name }
end
function M.kept() return { mine = kept.mine, who = kept.who } end
function M.view(d) d.mine = true return type(d) end
return M`,
      ),
    ).toBeNull();
    const data = { who: 12, x: 2.5, name: 'Bàrbara «la rossa»', yes: true, no: false, nothing: undefined, nil: null, fn: () => 1, tags: ['a', 'b', 'c'], at: { place: '3,-2', deep: { deeper: [1, 2] } } };
    const seen = sandbox.run('prova.piana', 'look', flat(data)) as Record<string, unknown>;
    expect(seen).toEqual({ kind: 'table', inner: 'table', list: 'table', n: 3, first: 'a', keys: 'at,name,no,tags,who,x,yes', id: '12', x: '2.5', at: '3,-2', ok: true, no: false, missing: true, fn: true, text: 'Bàrbara «la rossa»' });
    // What Lua wrote in it is its own: the kernel's object is as it was, and Lua still holds its copy after the call.
    expect((data as Record<string, unknown>).mine).toBeUndefined();
    expect(sandbox.run('prova.piana', 'kept')).toEqual({ mine: true, who: 12 });
    // The same object without `flat` is a view: a table for Lua too (T804), but what Lua writes in it is written in the kernel's.
    expect(sandbox.run('prova.piana', 'view', data)).toBe('table');
    expect((data as Record<string, unknown>).mine).toBe(true);
    sandbox.close();
  });

  it('a function of the Host may give one back; a cycle is not followed, what is too deep is not there', async () => {
    const { host } = fakeHost();
    const loop: Record<string, unknown> = { n: 1 };
    loop.self = loop;
    let deep: Record<string, unknown> = { bottom: true };
    for (let i = 0; i < 40; i++) deep = { down: deep };
    host.nature = () => flat({ day: 600, loop, deep, text: 'x'.repeat(10_000), zero: 'a\0b' });
    const sandbox = await Sandbox.create(host as Host);
    expect(
      sandbox.loadModule(
        'prova.piana',
        `local M = {}
function M.look()
  local n = world.nature()
  local depth, d = 0, n.deep
  while type(d) == "table" and d.down do depth = depth + 1; d = d.down end
  return { kind = type(n), day = n.day, n = n.loop.n, self = n.loop.self == nil, depth = depth, long = #n.text, zero = #n.zero }
end
return M`,
      ),
    ).toBeNull();
    const seen = sandbox.run('prova.piana', 'look') as Record<string, number>;
    expect(seen.kind).toBe('table');
    expect(seen).toMatchObject({ day: 600, n: 1, self: true, long: 10_000, zero: 3 });
    expect(seen.depth).toBeGreaterThan(8);
    expect(seen.depth).toBeLessThan(40);
    sandbox.close();
  });
});

describe('the events the modules hear', () => {
  it('what a module says is heard at the next tick, in the order it was said, never inside the call that says it', async () => {
    const k = await bootWith({ 'prova.voce': VOICE, 'prova.orecchio': EAR, 'prova.eco': ECHO });
    // Drain the kernel's opening `day:phase` event heard by seed listeners before measuring module events.
    k.tick(DT);
    while (k.events.size) k.tick(DT);
    const t0 = k.time;
    const said = k.runModule('prova.voce', 'shout', 'a').value as { taken: boolean; heard: string };
    // Taken, and nothing heard yet: no re-entry.
    expect(said).toEqual({ taken: true, heard: '' });
    expect(k.events.size).toBe(3);
    k.tick(DT);
    const ear = singleton(k, 'orecchio');
    expect(ear.log).toBe('lua:alarm=1;lua:alarm=2;lua:bell=3;');
    expect(ear.at).toBeCloseTo(t0 + DT, 5);
    expect(k.events.size).toBe(0);
    // Heard once: the next tick brings nothing more.
    k.tick(DT);
    expect(ear.log).toBe('lua:alarm=1;lua:alarm=2;lua:bell=3;');
    expect(k.faults.list().filter((f) => f.key.startsWith('module:prova.') || f.key.startsWith('events:'))).toEqual([]);
  });

  it('what is said during a tick waits for the tick after: an `update` that says an event is not heard in the same tick', async () => {
    const k = await bootWith({ 'prova.voce': VOICE, 'prova.orecchio': EAR });
    k.tick(DT);
    singleton(k, 'voce').say = 2;
    k.tick(DT);
    expect(singleton(k, 'orecchio').log).toBe('');
    k.tick(DT);
    expect(singleton(k, 'orecchio').log).toBe('lua:alarm=7;');
    k.tick(DT);
    expect(singleton(k, 'orecchio').log).toBe('lua:alarm=7;lua:alarm=7;');
  });

  it('`data` is a table of the listener, a copy for each: one changes its own, the next reads what was said', async () => {
    const k = await bootWith({ 'prova.voce': VOICE, 'prova.orecchio': EAR, 'prova.eco': ECHO });
    k.runModule('prova.voce', 'shout', 'b');
    k.tick(DT);
    const ear = singleton(k, 'orecchio');
    expect(ear.kind).toBe('table');
    expect(ear.keys).toBe('n,tag');
    // The ear wrote 99 in its copy of each `alarm`; the echo, after it, reads 1 and 2.
    expect(singleton(k, 'eco').seen).toBe('1;2;');
  });

  it('the listeners of an event hear it in the systems’ order, and an event nobody listens to is never kept', async () => {
    const first = { ...ECHO, order: 10, singleton: { primo: { seen: '' } }, logic: ECHO.logic.replace(/eco/g, 'primo') };
    const k = await bootWith({ 'prova.voce': VOICE, 'prova.orecchio': EAR, 'prova.eco': ECHO, 'prova.primo': first });
    expect(k.events.listeners('lua:alarm')).toEqual(['prova.primo', 'prova.orecchio', 'prova.eco']);
    expect(k.events.listeners('lua:bell')).toEqual(['prova.orecchio']);
    expect(k.events.hears('lua:nobody')).toBe(false);
    // The seed's own systems may have something of the boot to hear still.
    const waiting = k.events.size;
    const said = k.runModule('prova.voce', 'shout', 'c').value as { taken: boolean };
    expect(said.taken).toBe(true);
    // The kernel still hears on its own bus what a module says, at once (`lua:death` closes a life this way).
    const heardNow: string[] = [];
    k.bus.on('lua:whisper', (d: { n?: number }) => heardNow.push(`whisper ${d?.n}`));
    expect(k.sandbox.loadModule('prova.sussurro', 'local M = {}\nfunction M.say() return bus.emit("whisper", { n = 4 }) end\nreturn M')).toBeNull();
    expect(k.runModule('prova.sussurro', 'say').value).toBe(true);
    expect(heardNow).toEqual(['whisper 4']);
    expect(k.events.size - waiting).toBe(3);
  });

  it('the kernel says what happens: a wanderer joined, the part of the day, an item taken and put down, a thing broken, with who did it', async () => {
    const k = await bootWith({ 'prova.cronista': CHRONICLER }, bundledFiles, { develop: true });
    k.tick(DT);
    const me = bodyOf(k);
    // At the boot: the wanderer has a body, the places around have their things; the part of the day the world opens in, one module a tick.
    expect(lastHeard(k, 'wanderer:joined')).toMatchObject({ who: me, chi: 'me', heard_as: me });
    expect(lastHeard(k, 'day:phase')).toMatchObject({ phase: 'day', day: k.day() });
    expect(lastHeard(k, 'place:loaded')?.place).toMatch(/^-?\d+,-?\d+$/);
    expect(Number.isFinite(lastHeard(k, 'place:loaded')?.x)).toBe(true);

    // An item on the ground, picked up: who, what, how many, where.
    const item = [...k.content.items.keys()].find((id) => !k.content.get(id)?.container)!;
    const at = k.wandererCarpet();
    const lying = k.spawnItem(item, at.x + 0.5, at.y, 2);
    await k.perform(lying, 'raccogli');
    expect(lastHeard(k, 'item:taken')).toBeUndefined();
    k.tick(DT);
    expect(lastHeard(k, 'item:taken')).toMatchObject({ who: me, chi: 'me', item, count: 2, heard_as: me });
    expect(lastHeard(k, 'item:taken')!.x).toBeCloseTo(at.x + 0.5, 3);
    expect(lastHeard(k, 'item:taken')!.time).toBeGreaterThan(0);

    // Put down again: `target` is the thing lying there.
    k.dropSlot(k.inventory().slots.findIndex((s) => s?.item === item), 1);
    k.tick(DT);
    const dropped = lastHeard(k, 'item:dropped')!;
    expect(dropped).toMatchObject({ who: me, chi: 'me', item, count: 1 });
    expect(k.ecs.get(dropped.target, 'pickup')?.item).toBe(item);

    // A thing broken by a wanderer's doing (a hook with them as `user`): what it was, and who did it.
    expect(k.sandbox.loadModule('prova.ascia', 'local M = {}\nfunction M.on_use(user, item) world.break_entity(item) return nil end\nfunction M.update() world.break_entity(ecs.first("da_rompere")) end\nreturn M')).toBeNull();
    const bush = k.spawnModuleEntity(k.modules.get('object.bush')!, at.x + 2, at.y);
    k.runModule('prova.ascia', 'on_use', me, bush);
    expect(k.ecs.alive.has(bush)).toBe(false);
    k.tick(DT);
    const broken = lastHeard(k, 'entity:broken')!;
    expect(broken).toMatchObject({ target: bush, module: 'object.bush', who: me, chi: 'me', heard_as: me });
    expect(broken.tags).toEqual(k.modules.get('object.bush')!.manifest.tags);
    expect(typeof broken.name).toBe('string');
    // Broken by the world's own code (a system of all): nobody did it.
    const other = k.spawnModuleEntity(k.modules.get('object.bush')!, at.x + 3, at.y);
    k.ecs.set(other, 'da_rompere', { yes: true });
    k.runModule('prova.ascia', 'update', DT);
    k.tick(DT);
    expect(lastHeard(k, 'entity:broken')).toMatchObject({ target: other, module: 'object.bush' });
    expect(lastHeard(k, 'entity:broken')!.chi).toBeUndefined();
    expect(lastHeard(k, 'entity:broken')!.who).toBeUndefined();
    expect(k.faults.list().filter((f) => f.key.startsWith('module:prova.') || f.key.startsWith('events:') || f.key === 'kernel:events')).toEqual([]);
  }, 120_000);

  it('the part of the day is told when it changes, to one module a tick', async () => {
    const second = { ...CHRONICLER, order: 70, singleton: { secondo: { order: '', count: 0 } }, logic: CHRONICLER.logic.replace(/cronista/g, 'secondo') };
    const k = await bootWith({ 'prova.cronista': { ...CHRONICLER, events: ['day:phase'] }, 'prova.secondo': { ...second, events: ['day:phase'] } });
    k.tick(DT);
    // Said at the first tick, heard from the second on: the first listener, then the other a tick later.
    k.tick(DT);
    expect(singleton(k, 'cronista').count).toBe(1);
    expect(singleton(k, 'secondo').count).toBe(0);
    k.tick(DT);
    expect(singleton(k, 'secondo').count).toBe(1);
    // The evening comes: both hear it, once.
    k.time = k.daySeconds() * 0.35;
    for (let i = 0; i < 5; i++) k.tick(DT);
    expect(lastHeard(k, 'day:phase')).toMatchObject({ phase: 'evening' });
    expect(singleton(k, 'cronista').count).toBe(2);
    expect(singleton(k, 'secondo').count).toBe(2);
  });

  it('a wanderer who comes and goes is heard: joined as them, left when their body is gone', async () => {
    const k = await bootWith({ 'prova.cronista': { ...CHRONICLER, events: ['wanderer:joined', 'wanderer:left'] } }, manyPlayers());
    k.tick(DT);
    k.tick(DT);
    const ada = k.addWanderer('ada', 'Ada')!;
    k.tick(DT);
    expect(lastHeard(k, 'wanderer:joined')).toMatchObject({ who: ada, chi: 'ada', heard_as: ada });
    expect(k.removeWanderer('ada')).toBe(true);
    k.tick(DT);
    expect(lastHeard(k, 'wanderer:left')).toMatchObject({ chi: 'ada' });
    // Heard as nobody in particular: who left has no body to be heard as.
    expect(lastHeard(k, 'wanderer:left')!.heard_as).toBe(bodyOf(k));
    expect(singleton(k, 'cronista').order).toBe('wanderer:joined;wanderer:joined;wanderer:left;');
  });

  it('an event a wanderer caused is heard as that wanderer, and `world.say` inside it reaches them outside any action', async () => {
    const files = withModules(manyPlayers(), { 'prova.voce': VOICE, 'prova.orecchio': EAR, 'prova.banditore': CRIER });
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
    // Anna uses a thing whose code says an event (the hook has her body as `user`).
    const annaBody = bodyOf(k, 'anna');
    k.as('anna', () => k.runModule('prova.voce', 'on_use', annaBody, 'x'));
    for (let i = 0; i < 4; i++) frame();
    expect(singleton(k, 'orecchio').as).toBe(annaBody);
    expect(told.anna).toContain('Sentito: 5');
    expect(told.bruno).not.toContain('Sentito: 5');
    // What the world's own code says (a system of all) is nobody's: it is heard, and its words reach no client.
    singleton(k, 'voce').say = 1;
    for (let i = 0; i < 5; i++) frame();
    expect(singleton(k, 'orecchio').log).toBe('lua:alarm=5;lua:alarm=7;');
    expect([...told.anna, ...told.bruno]).not.toContain('Sentito: 7');
  }, 120_000);

  it('a mirror says and hears nothing: the events are the server’s', async () => {
    const k = await Kernel.boot({ files: withModules(bundledFiles, { 'prova.voce': VOICE, 'prova.orecchio': EAR, 'prova.cronista': CHRONICLER }), store: memoryStore(), ai: new MockAiModels(), mirror: true });
    const said = k.runModule('prova.voce', 'shout', 'm').value as { taken: boolean };
    expect(said.taken).toBe(false);
    for (let i = 0; i < 3; i++) k.tick(DT);
    expect(k.events.size).toBe(0);
    expect(singleton(k, 'orecchio').log).toBe('');
    expect(singleton(k, 'cronista').count).toBe(0);
  });

  it('a listener that fails has its fault and the others still hear; a rollback forgets what was waiting', async () => {
    const broken = { order: 61.5, events: ['lua:alarm'], logic: 'local M = {}\nfunction M.on_event(name, data) error("rotto") end\nreturn M' };
    const k = await bootWith({ 'prova.voce': VOICE, 'prova.guasto': broken, 'prova.orecchio': EAR });
    k.tick(DT);
    while (k.events.size) k.tick(DT);
    k.runModule('prova.voce', 'shout', 'd');
    k.tick(DT);
    expect(k.faults.get('module:prova.guasto:on_event')?.message).toContain('rotto');
    expect(singleton(k, 'orecchio').log).toBe('lua:alarm=1;lua:alarm=2;lua:bell=3;');
    k.runModule('prova.voce', 'shout', 'e');
    expect(k.events.size).toBe(3);
    k.applyFiles({ ...k.files }, { reset: true });
    expect(k.events.size).toBe(0);
  });
});

describe('the registry of the events', () => {
  it('the events of a manifest are names of the kernel’s list, or `lua:<name>`: the rest goes back with its reason', () => {
    expect(eventErrors(['item:taken', 'lua:alarm', 'day:phase'])).toEqual([]);
    expect(eventErrors('item:taken')[0]).toContain('lista');
    expect(eventErrors(['item:stolen'])[0]).toContain('non è un evento del kernel');
    expect(eventErrors(['lua:'])[0]).toContain('non è un evento del kernel');
    expect(eventErrors(['lua:Bad Name'])).toHaveLength(1);
    expect(eventErrors([`lua:${'a'.repeat(LUA_LIMITS.events.name.value + 1)}`])).toHaveLength(1);
    expect(eventErrors(['item:taken', 'item:taken'])[0]).toContain('due volte');
    expect(eventErrors([7])[0]).toContain('nome');
    expect(eventErrors(Array.from({ length: LUA_LIMITS.events.subscriptions.value + 1 }, (_, i) => `lua:e${i}`))[0]).toContain(`al più ${LUA_LIMITS.events.subscriptions.value}`);
    // Every event of the kernel may be named, the one a module says to the kernel may not be named bare.
    for (const name of KERNEL_EVENTS) expect(eventErrors([name]), name).toEqual([]);
    expect(LUA_EVENTS.filter((e) => e.from === 'module').map((e) => e.name)).toEqual(['death']);
  });

  it('a manifest that names an event nobody says is refused, and the Forge holds the manifest to the code', async () => {
    const k = await bootWith({});
    const manifest = (events?: string[]) => ({ id: 'obj.prova-eventi', name: 'Campana', kind: 'entity' as const, logic: 'logic.lua', appearance: { glyph: 'C', color: '#ffffff' }, ...(events ? { events } : {}) });
    const hears = 'local M = {}\nfunction M.on_event(name, data) end\nreturn M';
    const deaf = 'local M = {}\nreturn M';
    const ids = new Set(k.modules.keys());
    expect(k.validator.validateForged(manifest(['item:taken']), hears, ids)).toEqual([]);
    expect(k.validator.validateForged(manifest(), deaf, ids)).toEqual([]);
    expect(k.validator.validateForged(manifest(['item:stolen']), hears, ids).join(' ')).toContain('non è un evento del kernel');
    expect(k.validator.validateForged(manifest(['item:taken']), deaf, ids).join(' ')).toContain('non ha M.on_event');
    expect(k.validator.validateForged(manifest(), hears, ids).join(' ')).toContain('non dice quali eventi ascolta');
    expect(k.validator.parseManifest('modules/x/manifest.json', JSON.stringify(manifest(['item:stolen']))).errors).toHaveLength(1);
  });

  it('the data of an event is plain data within the ceilings: the queue keeps a copy', () => {
    expect(eventData(undefined)).toEqual({ data: {} });
    expect(eventData({ a: 1, b: 'x', c: true, d: [1, 2], e: { f: { g: { h: 1 } } } })).toEqual({ data: { a: 1, b: 'x', c: true, d: [1, 2], e: { f: { g: { h: 1 } } } } });
    expect(eventData(7)).toHaveProperty('reason');
    expect(eventData({ a: Number.NaN })).toEqual({ reason: 'a non è un numero finito' });
    expect(eventData({ a: { b: [1, Infinity] } })).toEqual({ reason: 'a.b[2] non è un numero finito' });
    expect((eventData({ a: { b: { c: { d: { e: 1 } } } } }) as { reason: string }).reason).toContain(`${LUA_LIMITS.events.dataDepth.value} livelli`);
    expect((eventData({ text: 'x'.repeat(LUA_LIMITS.events.dataSize.value) }) as { reason: string }).reason).toContain('caratteri di dati');
    const given = { list: [1, 2] };
    const kept = (eventData(given) as { data: { list: number[] } }).data;
    given.list.push(3);
    expect(kept.list).toEqual([1, 2]);
  });

  it('the queue: the share of a module in a tick, the room left for what the kernel says, one module a tick for what is spread', () => {
    const q = new EventQueue();
    q.subscribe([{ id: 'b', events: ['lua:x', 'item:taken', 'day:phase'], order: 60 }, { id: 'a', events: ['lua:x', 'day:phase'], order: 60 }, { id: 'z', events: ['lua:x'], order: 5 }]);
    expect(q.listeners('lua:x')).toEqual(['z', 'a', 'b']);
    // Nobody listens: taken, and nothing kept nor counted.
    for (let i = 0; i < 100; i++) expect(q.push('lua:nobody', {}, 1, { by: 'm' })).toBe(true);
    expect(q.size).toBe(0);
    const emits = LUA_LIMITS.events.emits.value;
    for (let i = 0; i < emits; i++) expect(q.push('lua:x', { i }, 1, { by: 'm' })).toBe(true);
    expect(q.push('lua:x', {}, 1, { by: 'm' })).toBe('share');
    // What the kernel says while that module runs is on its share too; another module has its own; a new tick, a new share.
    expect(q.push('item:taken', {}, 1, { by: 'm' })).toBe('share');
    expect(q.push('lua:x', {}, 1, { by: 'n' })).toBe(true);
    expect(q.push('lua:x', {}, 2, { by: 'm' })).toBe(true);
    // The modules fill the queue up to their part, the kernel still has room; then nobody has.
    let by = 0;
    while (q.push('lua:x', {}, 3, { by: `m${by++}` }) === true);
    expect(q.size).toBe(LUA_LIMITS.events.fromModules.value);
    expect(q.push('lua:x', {}, 3, { by: 'fresh' })).toBe('full');
    expect(q.push('item:taken', {}, 3)).toBe(true);
    while (q.push('item:taken', {}, 3) === true);
    expect(q.size).toBe(LUA_LIMITS.events.pending.value);
    // Heard after the tick they were said at, in order; what is spread waits in its own line.
    expect(q.head(1)).toBeUndefined();
    expect(q.head(2)?.data).toEqual({ i: 0 });
    q.clear();
    expect(q.push('day:phase', { phase: 'night' }, 5)).toBe(true);
    expect(q.head(6)).toBeUndefined();
    expect(q.slowHead(6)?.name).toBe('day:phase');
  });
});
