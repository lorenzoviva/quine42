// T804 (ADR-0435): what the kernel gives a module is a table, whatever way it crosses. The rows of the bench of the Engineer (T787) paid for it:
// modules that checked what they read with `type(x) == "table"` threw their own data away, and a tournament that filled an empty list of its
// store with `while #s.names < 4` never ended, and held the world two seconds at every tick. What nobody may do with these tables is in
// `sicurezza/tabelle-lua.test.ts`; what a read costs, in `lab/scripts/letture-da-lua.ts`.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { keyNumber, lengthOf, listed, numberField, numberKey } from '../src/kernel/luatable';
import { listRows } from '../src/kernel/modulepanel';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { flat, Sandbox, type Host } from '../src/kernel/sandbox';
import { ModuleStores, storePath } from '../src/kernel/store';
import type { FileMap } from '../src/kernel/types';
import { closeWorld, newLasting, open } from './espressivita/banco';
import { fakeHost } from './helpers';
import { DT } from './world';

/** A sandbox with one component and one store, the store's rules those of the kernel. */
async function tables(component: Record<string, unknown> = {}, stores = new ModuleStores()) {
  const fake = fakeHost();
  const host = fake.host as Host;
  host.get = () => component;
  host.set = (_id, _name, data) => {
    for (const k of Object.keys(component)) delete component[k];
    Object.assign(component, data);
    return true;
  };
  host.store_get = (key) => stores.kept('mech.prova', key);
  host.store_set = (key, value) => stores.set('mech.prova', key, value);
  const sb = await Sandbox.create(host);
  let n = 0;
  const run = (body: string, ...args: unknown[]): unknown => {
    const id = `prova.${n++}`;
    expect(sb.loadModule(id, `local M = {} function M.f(a, b) ${body} end return M`)).toBeNull();
    const out = sb.run(id, 'f', ...args);
    expect(fake.faults).toEqual({});
    return out;
  };
  /** What a store saved by an older kernel gives: its file, read as the kernel reads it. */
  const saved = (value: unknown) => stores.load({ [storePath('mech.prova')]: JSON.stringify(value) });
  return { ...fake, component, stores, saved, sb, run };
}

const seedKernel = (files: FileMap = {}) => Kernel.boot({ files: { ...bundledFiles, ...files }, store: memoryStore(), ai: new MockAiModels() });
const system = (id: string, logic: string, extra: Record<string, unknown> = {}): FileMap => ({
  [`modules/${id}/manifest.json`]: JSON.stringify({ id, name: id, kind: 'system', logic: 'logic.lua', order: 96, ...extra }),
  [`modules/${id}/logic.lua`]: logic,
});

describe('a table of Lua as JS holds it', () => {
  it('a number of Lua is a key of its own, never the text of it, and reads back as a number', () => {
    for (const k of [1, 17, 0, -3, 1.5, 1e21]) expect(keyNumber(numberKey(k)), String(k)).toBe(k);
    for (const text of ['17', '-3', 'a', '', '[', '[]', '[a]', '[1', '1]', '[1][2]', '[NaN]', '#17']) expect(keyNumber(text), text).toBeUndefined();
    expect(numberField({}, 17)).toBe('[17]');
    // The text of the number before, until 0.14.53: only where today's is not there.
    expect(numberField({ 16: 'x' }, 17)).toBe('16');
    expect(numberField({ 16: 'x', '[17]': 'y' }, 17)).toBe('[17]');
  });

  it('is as long as its numbers go, a list up to its last element that is something', () => {
    expect(lengthOf([])).toBe(0);
    expect(lengthOf(['a', 'b'])).toBe(2);
    expect(lengthOf(['a', null, 'c', null, null])).toBe(3);
    expect(lengthOf({})).toBe(0);
    expect(lengthOf({ length: 9, name: 'x' })).toBe(0);
    for (const n of [1, 2, 3, 4, 7, 8, 9, 100]) expect(lengthOf(Object.fromEntries(Array.from({ length: n }, (_, i) => [numberKey(i + 1), i])))).toBe(n);
    expect(lengthOf({ 0: 'a', 1: 'b' })).toBe(2);
    expect(lengthOf({ '[1]': 'a', '[2]': 'b', '[17]': 'c' })).toBe(2);
  });

  it('is a list for who shows it when it has the numbers from 1 and nothing else', () => {
    const list = ['a', 'b'];
    expect(listed(list)).toBe(list);
    expect(listed({ '[1]': 'a', '[2]': 'b' })).toEqual(['a', 'b']);
    expect(listed({ 0: 'a', 1: 'b' })).toEqual(['a', 'b']);
    for (const none of [{}, { '[1]': 'a', name: 'x' }, { '[2]': 'b' }, { name: 'x' }, 'a', 3, null, undefined]) expect(listed(none)).toBeUndefined();
  });
});

describe('what the kernel gives is a table', () => {
  it('for `type`: a component and what is in it, a value of the store, what the functions of `world` give', async () => {
    const { run, stores, host } = await tables({ at: { x: 1 }, list: [1, 2] });
    stores.set('mech.prova', 'prices', { bread: 2, days: [1, 2] });
    host.islands = () => [{ id: 'a' }];
    expect(
      run(`local c, s = ecs.get(1, "c"), world.store_get("prices")
        local out = {}
        for _, v in ipairs({ c, c.at, c.list, s, s.days, world.nature(), world.day(), world.player_pos(), world.wanderers(), world.islands(0, 0, 9), world.islands(0, 0, 9)[1], carpet }) do out[#out + 1] = type(v) end
        return table.concat(out, " ")`),
    ).toBe(Array(12).fill('table').join(' '));
    // Nothing else changes its name.
    expect(run('return table.concat({ type(nil), type(1), type("a"), type(true), type(print), type({}), type(ecs.first("x")) }, " ")')).toBe('nil number string boolean function table nil');
  });

  it('in the words of an error', async () => {
    const { sb, faults } = await tables({ list: [1] });
    sb.loadModule('prova.x', 'local M = {} function M.f() return ecs.get(1, "c").list() end function M.g() return ecs.get(1, "c").list + 1 end return M');
    sb.run('prova.x', 'f');
    sb.run('prova.x', 'g');
    expect(faults['module:prova.x:f']).toContain('attempt to call a table value');
    expect(faults['module:prova.x:g']).toContain('attempt to perform arithmetic on a table value');
  });

  it('`#`, `ipairs`, `pairs` and `next` walk a component as they walk a table of the module', async () => {
    const { run } = await tables({ list: ['a', 'b', 'c'], name: 'x', gone: null, seen: {}, fn: () => 1 });
    const walked = `local function walk(t)
        local out = {}
        for k, v in pairs(t) do out[#out + 1] = math.type(k) or type(k) out[#out + 1] = tostring(k) .. "=" .. tostring(type(v) == "table" and "{}" or v) end
        return table.concat(out, " ")
      end `;
    expect(run(`${walked} return walk(ecs.get(1, "c").list)`)).toBe('integer 1=a integer 2=b integer 3=c');
    // What holds nothing is not there, a function never was.
    expect(run(`${walked} return walk(ecs.get(1, "c"))`)).toBe('string list={} string name=x string seen={}');
    expect(run('local out = {} for i, v in ipairs(ecs.get(1, "c").list) do out[#out + 1] = i .. v end return #ecs.get(1, "c").list .. table.concat(out)')).toBe('31a2b3c');
    expect(run('local c = ecs.get(1, "c") return tostring(next(c.seen)) .. tostring(next(c.list)) .. next(c, "list") .. tostring(next(c.list, 3)) .. tostring(next(c.list, 1))')).toBe('nil1namenil2');
    expect(run('return select(2, pcall(next, ecs.get(1, "c"), "nobody"))')).toContain("invalid key to 'next'");
    // A list has its numbers and nothing else.
    expect(run('local l = ecs.get(1, "c").list return tostring(l["1"]) .. tostring(l.length) .. tostring(l[0]) .. tostring(l[4]) .. tostring(l[1.5])')).toBe('nilnilnilnilnil');
  });

  it('the functions of `table` and `gsub` work on a component, and what they change is changed in the world', async () => {
    const { run, component } = await tables({ list: ['c', 'a'], words: { who: 'Berta' } });
    expect(
      run(`local l = ecs.get(1, "c").list
        table.insert(l, "d") table.insert(l, 1, "b") table.sort(l)
        local gone = table.remove(l, 1)
        return gone .. " " .. table.concat(l, ",") .. " " .. select("#", table.unpack(l)) .. " " .. #l .. " " .. string.gsub("ciao $who", "%$(%w+)", ecs.get(1, "c").words)`),
    ).toBe('a b,c,d 3 3 ciao Berta');
    expect(component.list).toEqual(['b', 'c', 'd']);
    expect(run('local l = ecs.get(1, "c").list while #l > 0 do table.remove(l) end return #l')).toBe(0);
    expect(run('local l = ecs.get(1, "c").list for i = 1, 3 do l[#l + 1] = i end while #l > 1 do l[#l] = nil end return #l')).toBe(1);
    expect(component.list).toEqual([1]);
  });

  it('what a module writes through a component is written in the world, and the copies are its own', async () => {
    const position = { x: 1, y: 2 };
    const { run, component, host } = await tables({ speed: 1, at: { x: 1 } });
    host.player_pos = () => position;
    run('local c = ecs.get(1, "c") c.speed = 2 c.at.x = 5 c.new = { 1, 2 } c.at = c.at c.speed = c.speed + 1 local p = world.player_pos() p.x = 99');
    expect(component).toEqual({ speed: 3, at: { x: 5 }, new: [1, 2] });
    expect(position).toEqual({ x: 1, y: 2 });
  });

  it('a nil in the last place of an inventory empties it: a bag keeps its places', async () => {
    const { run, component } = await tables({ slots: [null, { item: 'item.pane', count: 1 }], equipped: null });
    expect(run('local c = ecs.get(1, "c") c.slots[2] = nil return #c.slots')).toBe(2);
    expect(component.slots).toEqual([null, null]);
  });

  it('a line of the log and one of the carpet say what is in it', async () => {
    const { run, logs, sb, host } = await tables({ x: 1.234, name: 'a' });
    host.describe = (v) => JSON.stringify(v);
    run('log({ b = 2.5, a = 1, deep = {}, [2] = "due" }, ecs.get(1, "c"), {})');
    expect(logs).toEqual(['{2=due, a=1, b=2.5} {"x":1.234,"name":"a"} {}']);
    expect(sb.setLine('r', 'world.player_pos()')).toBeNull();
    expect(sb.runLine('r')).toBe('{x=0, y=0}');
  });
});

describe('an empty list is a list', () => {
  it('in a component: `#` grows with it, and a panel shows it', async () => {
    const { run, component } = await tables({});
    run('ecs.set(1, "c", { names = {}, seen = {} })');
    expect(run('local c = ecs.get(1, "c") c.names[1] = "Anna" c.names[#c.names + 1] = "Berta" table.insert(c.names, "Carlo") return #ecs.get(1, "c").names .. table.concat(c.names)')).toBe('3AnnaBertaCarlo');
    expect(listRows(component.names)).toEqual(['Anna', 'Berta', 'Carlo']);
    expect(run('local c = ecs.get(1, "c") table.remove(c.names, 1) local out = {} for k, v in pairs(c.names) do out[#out + 1] = k .. v end return #c.names .. table.concat(out)')).toBe('21Berta2Carlo');
    // Saved and read again, it goes on.
    component.names = JSON.parse(JSON.stringify(component.names));
    expect(run('local n = ecs.get(1, "c").names n[#n + 1] = "Dino" return table.concat(n, ",")')).toBe('Berta,Carlo,Dino');
    // And the same `{}` is as well a table to be filled by name or by number, whatever the numbers.
    expect(run('local s = ecs.get(1, "c").seen s[1] = true s[17] = true s.anna = true s["17"] = false local n = 0 for _ in pairs(s) do n = n + 1 end s[17] = nil return n .. tostring(s[17]) .. tostring(s["17"]) .. tostring(s[1]) .. #s')).toBe('4nilfalsetrue1');
  });

  it('in the store: the tournament of the bench fills its four places and the world goes on', async () => {
    const logic = `local M = {}
local NAMES = { "Anna", "Berta", "Carlo", "Dino" }
function M.update(dt)
  local s = world.store_get("tournament")
  if type(s) ~= "table" then s = { names = {}, round = 0 } world.store_set("tournament", s) s = world.store_get("tournament") end
  while #s.names < 4 do s.names[#s.names + 1] = NAMES[#s.names + 1] end
  s.round = s.round + 1
  world.store_set("tournament", s)
end
return M`;
    const w = newLasting({ ...bundledFiles, ...system('sys.torneo', logic) });
    const k = await open(w);
    for (let i = 0; i < 3; i++) k.tick(DT);
    expect(k.faults.list().filter((f) => f.key.startsWith('module:sys.torneo') || f.key === 'tick:budget')).toEqual([]);
    const now = k.stores.get('sys.torneo', 'tournament') as { names: string[]; round: number };
    expect(now.names).toEqual(['Anna', 'Berta', 'Carlo', 'Dino']);
    expect(now.round).toBeGreaterThanOrEqual(3);
    await closeWorld(k, w);
    // Opened again it is the same tournament: `type` says so, and the module does not start another.
    const again = await open(w);
    again.tick(DT);
    expect((again.stores.get('sys.torneo', 'tournament') as { round: number }).round).toBeGreaterThan(now.round);
  });

  it('a list filled backwards is a list, and a table with the text "1" is not', async () => {
    const { run, stores } = await tables();
    run('local t = {} for i = 5, 1, -1 do t[i] = i * 10 end world.store_set("back", t) world.store_set("byname", { ["1"] = true }) world.store_set("mixed", { "a", "b", n = 2 })');
    expect(stores.get('mech.prova', 'back')).toEqual([10, 20, 30, 40, 50]);
    expect(stores.get('mech.prova', 'byname')).toEqual({ 1: true });
    expect(run('local m, b = world.store_get("mixed"), world.store_get("byname") return m[1] .. m[2] .. m.n .. #m .. tostring(b["1"])')).toBe('ab22true');
  });
});

describe('the store', () => {
  it('gives back the numbers as numbers and the texts as texts', async () => {
    const { run } = await tables();
    run('world.store_set("visits", { [17] = 1, [203] = 2, ["17"] = "text", [1.5] = "half" })');
    expect(run('local v = world.store_get("visits") return v[17] .. v[203] .. v["17"] .. v[1.5] .. tostring(v[204]) .. tostring(v[16])')).toBe('12texthalfnilnil');
    expect(run('local n = 0 for k in pairs(world.store_get("visits")) do if math.type(k) == "integer" then n = n + k end end return n')).toBe(220);
    // The count of a visitor, as a module writes it: read, one more, kept.
    for (let i = 0; i < 3; i++) run('local v = world.store_get("visits") or {} v[17] = (v[17] or 0) + 1 v[203] = nil world.store_set("visits", v)');
    expect(run('local v = world.store_get("visits") return v[17] .. tostring(v[203])')).toBe('4nil');
  });

  it('a value is the module’s own until it is put back', async () => {
    const { run, stores } = await tables();
    run('world.store_set("prices", { bread = 2 })');
    run('local p = world.store_get("prices") p.bread = 9 p.more = {}');
    expect(stores.get('mech.prova', 'prices')).toEqual({ bread: 2 });
  });

  // What a kernel until 0.14.53 left on disk: an empty list a module had filled (`{"0": …}`: 1 was written as 0), counts by number (17 as "16").
  it('one saved before reads as it did, and goes on', async () => {
    const { run, saved, stores } = await tables();
    saved({
      board: ['Anna', { name: 'Berta' }],
      prices: { bread: 2, oil: { price: 3 } },
      empty: {},
      filled: { 0: 'Anna', 1: 'Berta' },
      visits: { 16: 5, 202: 1 },
      days: { 0: 'market', 1: 'fair', 7: 'rest' },
    });
    expect(run('local b, p, e = world.store_get("board"), world.store_get("prices"), world.store_get("empty") return #b .. b[1] .. b[2].name .. p.bread .. p.oil.price .. #e .. tostring(next(e))')).toBe('2AnnaBerta230nil');
    expect(run('local f = world.store_get("filled") local out = {} for i, v in ipairs(f) do out[#out + 1] = i .. v end return #f .. table.concat(out) .. f["0"]')).toBe('21Anna2BertaAnna');
    expect(run('local v = world.store_get("visits") return v[17] .. v[203] .. tostring(v[18]) .. tostring(v.x) .. tostring(v[1.5]) .. tostring(v[1 / 0])')).toBe('51nilnilnilnil');
    expect(run('local d = world.store_get("days") return d["0"] .. d["1"] .. d["7"]')).toBe('marketfairrest');
    // Written on, by the same numbers and by new ones.
    run(`local f, v = world.store_get("filled"), world.store_get("visits")
      while #f < 4 do f[#f + 1] = "nuovo" .. #f end
      v[17] = v[17] + 1 v[203] = nil v[30] = 1
      world.store_set("filled", f) world.store_set("visits", v)`);
    expect(run('local f, v = world.store_get("filled"), world.store_get("visits") return #f .. table.concat(f, ",") .. " " .. v[17] .. tostring(v[203]) .. v[30]')).toBe('4Anna,Berta,nuovo2,nuovo3 6nil1');
    expect(stores.get('mech.prova', 'visits')).toEqual({ 16: 6, '[30]': 1 });
    // A component an older world saved is the same: read and written where it was.
    const old = await tables({ seen: { 0: 'a', 16: 'b' } });
    expect(old.run('local s = ecs.get(1, "c").seen s[17] = "c" s[2] = "d" return s[1] .. s[17] .. s[2] .. #s')).toBe('acd2');
    expect(old.component.seen).toEqual({ 0: 'a', 16: 'c', '[2]': 'd' });
  });

  it('gives all that it keeps, as deep as it keeps it', async () => {
    const { run, stores } = await tables();
    let deep: unknown = 'bottom';
    for (let i = 0; i < 17; i++) deep = { down: deep };
    expect(stores.set('mech.prova', 'deep', deep)).toBe(true);
    expect(stores.set('mech.prova', 'deeper', { down: deep })).toBe(false);
    expect(run('local d, n = world.store_get("deep"), 0 while type(d) == "table" do d = d.down n = n + 1 end return n .. tostring(d)')).toBe('17bottom');
    const many = Array.from({ length: 20_000 }, (_, i) => i % 10);
    expect(stores.set('mech.prova', 'many', many)).toBe(true);
    expect(run('local t, s = world.store_get("many"), 0 for i = 1, #t do s = s + t[i] end return #t .. " " .. s')).toBe('20000 90000');
  });
});

describe('the order of `pairs`', () => {
  afterEach(() => vi.useRealTimers());

  it('does not come from the clock: worlds opened at different seconds walk the same table alike', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const names = ['anna', 'berta', 'carlo', 'dino', 'elsa', 'franco', 'gina', 'ugo', 'ivo', 'lea'];
    const orders = new Set<unknown>();
    for (let i = 0; i < 4; i++) {
      vi.setSystemTime(1_700_000_000_000 + i * 7_000);
      const now = Date.now;
      const { host } = fakeHost();
      host.store_get = () => Object.fromEntries(names.map((n, at) => [n, at]));
      const sb = await Sandbox.create(host as Host);
      expect(Date.now).toBe(now);
      sb.loadModule('m', 'local M = {} function M.f() local out = {} for k in pairs(world.store_get("x")) do out[#out + 1] = k end local own = {} for _, k in ipairs(out) do own[k] = true end for k in pairs(own) do out[#out + 1] = k end return table.concat(out, " ") end return M');
      orders.add(sb.run('m', 'f'));
      sb.close();
    }
    expect(orders.size).toBe(1);
    expect(String([...orders][0]).split(' ')).toHaveLength(20);
  });
});

describe('in a whole kernel', () => {
  it('the components, the store and the lists of `world` of a module that checks what it reads', async () => {
    const logic = `local M = {}
function M.check()
  local id = world.player()
  local bad = {}
  local function is(name, v) if type(v) ~= "table" then bad[#bad + 1] = name .. " " .. type(v) end end
  is("pos", ecs.get(id, "pos")) is("needs", ecs.get(id, "needs")) is("inventory", ecs.get(id, "inventory").slots)
  ecs.each("player, pos", function(_, player, pos) is("each", player) is("each", pos) end)
  world.store_set("a", { list = {} })
  is("store", world.store_get("a")) is("store", world.store_get("a").list)
  local p = world.player_pos()
  is("player_pos", p) is("wanderers", world.wanderers()) is("nature", world.nature()) is("islands", world.islands(p.x, p.y, 9)) is("net_at", world.net_at(p.x, p.y))
  is("cover_at", world.cover_at(p.x, p.y)) is("carrying", world.carrying(id)) is("net_spots", world.net_spots(p.x, p.y, 4)) is("find_tile", world.find_tile("prato", p.x, p.y, 20) or {})
  is("path", world.path(p.x, p.y, p.x + 1, p.y) or {}) is("carpet", carpet)
  return table.concat(bad, "; ")
end
return M`;
    const k = await seedKernel(system('sys.controllo', logic));
    k.tick(DT);
    expect(k.runModule('sys.controllo', 'check')).toEqual({ value: '', failed: false });
  });

  it('the carpet and the components are still the world’s: a line of the carpet writes them', async () => {
    const k = await seedKernel(system('sys.scrive', 'local M = {} function M.go() carpet.rate = 3 local n = ecs.get(world.player(), "needs") n.hunger = 42 return carpet.rate end return M'));
    expect(k.runModule('sys.scrive', 'go').value).toBe(3);
    expect(k.carpet()!.rate).toBe(3);
    expect(k.needs()!.hunger).toBe(42);
  });

  it('`flat` and a view of the same data read the same', async () => {
    const data = { a: 1, list: [1, 2, { b: 'x' }], '[17]': 'n', 16: 'old', text: 'è', no: false };
    const { sb } = await tables();
    const walk = `local M = {}
function M.f(d)
  local function say(t)
    local keys, out = {}, {}
    for k in pairs(t) do keys[#keys + 1] = k end
    table.sort(keys, function(a, b) return type(a) .. tostring(a) < type(b) .. tostring(b) end)
    for _, k in ipairs(keys) do out[#out + 1] = type(k) .. ":" .. tostring(k) .. "=" .. (type(t[k]) == "table" and say(t[k]) or tostring(t[k])) end
    return "{" .. table.concat(out, ",") .. "}" .. #t
  end
  return say(d) .. d[17]
end
return M`;
    expect(sb.loadModule('walk', walk)).toBeNull();
    const view = sb.run('walk', 'f', data);
    expect(view).toBe(sb.run('walk', 'f', flat(data)));
    expect(view).toContain('number:17=n,string:16=old');
  });
});
