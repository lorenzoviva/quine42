// V-075 (T804, ADR-0435): the tables the kernel gives a module. They look like the module's own, so they must not be more than that: nothing of the
// Host behind them, nothing of JS in them, no way to write in the kernel but through a component, and no work or memory that escapes the
// ceilings because a table is a view and C walks it out of sight of the budget.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../../src/kernel/bundle';
import { Kernel } from '../../src/kernel/kernel';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { memoryStore } from '../../src/kernel/repo';
import { Sandbox, type Host } from '../../src/kernel/sandbox';
import { fakeHost } from '../helpers';
import { DT } from '../world';

const JS_NAMES = ['constructor', '__proto__', 'prototype', 'toString', 'valueOf', 'hasOwnProperty', '__defineGetter__', 'then', 'call', 'apply', 'bind', 'push', 'map', '__index', '__newindex', '__metatable'];

class Thing {
  own = 1;
  method(): number {
    return 2;
  }
}

async function sandbox(change?: (host: Host) => void) {
  const fake = fakeHost();
  change?.(fake.host as Host);
  const sb = await Sandbox.create(fake.host as Host);
  let n = 0;
  const run = (body: string) => {
    const id = `prova.${n++}`;
    expect(sb.loadModule(id, `local M = {} function M.f() ${body} end return M`)).toBeNull();
    const t0 = performance.now();
    const result = sb.run(id, 'f');
    return { result, fault: fake.faults[`module:${id}:f`], ms: performance.now() - t0 };
  };
  return { ...fake, sb, run };
}

/** What a function of the Host gives here, whatever it is asked: a list and an object of the kernel's, with a method and an instance in them. */
const kernels = () => ({ x: 1, list: [1, { z: 3 }], thing: new Thing(), fn: () => 1, why: 'no', id: 7, ticket: 't' });

describe('V-075 le tabelle che il kernel dà a un modulo', () => {
  it('V-075 di ogni funzione dell’Host, tranne i componenti e il tappeto, un modulo scrive solo nella sua copia', async () => {
    const given = new Map<string, ReturnType<typeof kernels>>();
    const { run } = await sandbox((h) => {
      for (const name of Object.keys(h)) {
        if (name === 'describe' || name === 'fault' || name === 'log') continue;
        (h as unknown as Record<string, unknown>)[name] = () => {
          const it = kernels();
          given.set(name, it);
          return it;
        };
      }
    });
    // Every function of every table of the API, asked in more than one way: what comes back is written over, inside and out.
    const { fault } = run(`local function spoil(t)
        if type(t) ~= "table" then return end
        for _, k in ipairs({ "x", "id", "why", "nuovo" }) do t[k] = "scritto" end
        if type(t.list) == "table" then t.list[1] = "scritto" t.list[3] = "scritto" if type(t.list[2]) == "table" then t.list[2].z = "scritto" end end
        if type(t.thing) == "table" then t.thing.own = "scritto" end
      end
      for _, api in ipairs({ world, inventory, items, ui, input, council, bus }) do
        for _, f in pairs(api) do
          for _, args in ipairs({ { 1, 1, 1, 1 }, { "a", 1, 1, 1 }, { 1, "a", {} }, { "a", {}, {} }, { "a", "b" }, { 1, { x = 1 }, {} }, { 1, 1, 0 } }) do
            local out = { pcall(f, table.unpack(args)) }
            for i = 2, 4 do spoil(out[i]) end
          end
        end
      end`);
    expect(fault).toBeUndefined();
    expect(given.size).toBeGreaterThan(45);
    for (const [name, it] of given) expect(it, name).toEqual({ ...kernels(), fn: it.fn });
    // The two that are the world's: what is written is written there.
    const live = kernels();
    const { run: again } = await sandbox((h) => {
      h.get = () => live;
      h.carpet = () => live;
    });
    again('ecs.get(1, "c").x = 2 carpet.id = 8');
    expect(live).toMatchObject({ x: 2, id: 8 });
  });

  it('V-075 in nessuna delle due forme c’è qualcosa di JS o del preludio: né per nome, né scorrendole', async () => {
    const { run } = await sandbox((h) => {
      h.get = () => ({ ...kernels(), 16: 'x' });
      h.store_get = () => ({ ...kernels(), 16: 'x' });
      h.islands = () => [kernels()];
    });
    const { result, fault } = run(`local found = {}
      for i, t in ipairs({ ecs.get(1, "c"), world.store_get("k"), world.islands(0, 0, 1), world.islands(0, 0, 1)[1], ecs.get(1, "c").thing, world.store_get("k").thing, ecs.get(1, "c").list, world.store_get("k").list }) do
        for _, key in ipairs({ ${JS_NAMES.map((n) => `"${n}"`).join(', ')}, "method", "fn" }) do if t[key] ~= nil then found[#found + 1] = i .. "." .. key end end
        for k, v in pairs(t) do if type(v) == "function" then found[#found + 1] = i .. ":" .. tostring(k) end end
        local k, v = next(t)
        while k ~= nil do if type(v) == "function" then found[#found + 1] = i .. "/" .. tostring(k) end k, v = next(t, k) end
      end
      for _, name in ipairs({ "__old_numbers", "rawget", "rawset", "rawlen", "getmetatable", "setmetatable", "host", "K" }) do if _ENV[name] ~= nil then found[#found + 1] = name end end
      return table.concat(found, " ")`);
    expect(fault).toBeUndefined();
    expect(result).toBe('');
  });

  it('V-075 i nomi del prototipo non si scrivono, nemmeno per numero, e una lista non ha buchi lontani', async () => {
    const component: Record<string, unknown> = { list: ['a'], map: {} };
    const { run } = await sandbox((h) => {
      h.get = () => component;
    });
    const { fault } = run(`local c = ecs.get(1, "c")
      c.map.__proto__ = { sonda = 1 } c.map.constructor = 1 c.map["[1e400]"] = 1
      c.list[2^40] = 1 c.list[0] = 1 c.list[-1] = 1 c.list[1.5] = 1 c.list.length = 9 c.list.nome = "x" c.list[1 / 0] = 1 c.map[1 / 0] = 1 c.map[0 / 0] = 1
      table.insert(c.list, "b")`);
    expect(fault).toBeUndefined();
    expect(component.list).toEqual(['a', 'b']);
    expect(Object.keys(component.map as object)).toEqual(['[1e400]']);
    expect(({} as Record<string, unknown>).sonda).toBeUndefined();
  });

  it('V-075 un campo `length` non è la lunghezza: nessun ciclo di C gira un miliardo di volte su un componente', async () => {
    const { run } = await sandbox((h) => {
      h.get = () => ({ length: 1e9, name: 'barca' });
    });
    for (const body of ['return #ecs.get(1, "c")', 'table.insert(ecs.get(1, "c"), 1, "x") return 0', 'return select("#", table.unpack(ecs.get(1, "c")))', 'return #table.concat(ecs.get(1, "c"))', 'table.sort(ecs.get(1, "c")) return 0']) {
      const { result, fault, ms } = run(body);
      expect(fault, body).toBeUndefined();
      expect(result, body).toBe(0);
      expect(ms, body).toBeLessThan(500);
    }
  });

  it('V-075 ciò che C legge e scrive su un componente pesa sul budget: il guasto arriva prima del blocco', async () => {
    const big = Array.from({ length: 200_000 }, (_, i) => (i * 7919) % 200_003);
    const { run } = await sandbox((h) => {
      h.get = () => ({ big });
    });
    for (const body of [
      'table.sort(ecs.get(1, "c").big)',
      'table.concat(ecs.get(1, "c").big, ",")',
      'table.move(ecs.get(1, "c").big, 1, 200000, 2)',
      'table.move({}, 1, 200000, 1, ecs.get(1, "c").big)',
      'local l = ecs.get(1, "c").big while true do table.insert(l, 1, 0) end',
      'local l = ecs.get(1, "c").big while true do table.remove(l, 1) end',
      'local l = ecs.get(1, "c").big while true do local a = { table.unpack(l, 1, 8000) } end',
    ]) {
      const { fault, ms } = run(body);
      expect(fault, body).toMatch(/budget/);
      expect(ms, body).toBeLessThan(5000);
    }
  }, 60_000);

  it('V-075 le copie del magazzino stanno nella memoria della sandbox, e tenerle tutte è un guasto, non un crollo', async () => {
    const value = { rows: Array.from({ length: 1500 }, (_, i) => ({ name: `riga ${i}`, n: i })) };
    const { run } = await sandbox((h) => {
      h.store_get = () => value;
    });
    expect(run('local kept = {} for i = 1, 100000 do kept[i] = world.store_get("k") end').fault).toMatch(/memoria|budget|tempo/);
    // Thrown away one after the other they are work, and the work ends too.
    const { fault, ms } = run('while true do world.store_get("k") end');
    expect(fault).toMatch(/memoria|budget|tempo/);
    expect(ms).toBeLessThan(8000);
    expect(run('return #world.store_get("k").rows + 1').result).toBe(1501);
  }, 60_000);

  it('V-075 le viste tenute senza fine, e i testi lunghi letti da un componente, finiscono nella memoria: la VM resta sana', async () => {
    const component = { inner: { a: 1 }, text: 'x'.repeat(900_000), huge: 'x'.repeat(3_000_000), 'chiave più lunga di quelle che si tengono da parte, con un accento': 'sì' };
    const { run } = await sandbox((h) => {
      h.get = () => component;
    });
    expect(run('local c, kept = ecs.get(1, "c"), {} for i = 1, 100000000 do kept[i] = c.inner end').fault).toMatch(/memoria|budget|tempo/);
    expect(run('local c, kept = ecs.get(1, "c"), {} for i = 1, 1000 do kept[i] = c.text .. i end').fault).toMatch(/memoria/);
    // A text over the ceiling of a string does not enter, whoever holds it.
    expect(run('return #ecs.get(1, "c").huge').fault).toMatch(/memoria/);
    expect(run('local c = ecs.get(1, "c") return c.inner.a .. #c.text .. c["chiave più lunga di quelle che si tengono da parte, con un accento"]').result).toBe('1900000sì');
  }, 60_000);

  it('V-075 un modulo che riempie da vuota la sua lista del magazzino non ferma più il mondo a ogni tick', async () => {
    const logic = `local M = {}
function M.update(dt)
  world.store_set("s", { names = {} })
  local s = world.store_get("s")
  while #s.names < 4 do s.names[#s.names + 1] = "x" end
  ecs.set(world.player(), "torneo", { names = {}, n = 0 })
  local c = ecs.get(world.player(), "torneo")
  while #c.names < 4 do c.names[#c.names + 1] = "x" end
  while #c.names > 0 do c.names[#c.names] = nil c.n = c.n + 1 end
end
return M`;
    const files = { ...bundledFiles, 'modules/sys.torneo/manifest.json': JSON.stringify({ id: 'sys.torneo', name: 'Torneo', kind: 'system', logic: 'logic.lua', order: 96 }), 'modules/sys.torneo/logic.lua': logic };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    const t0 = performance.now();
    for (let i = 0; i < 10; i++) k.tick(DT);
    // It was two seconds a tick, for good.
    expect(performance.now() - t0).toBeLessThan(10_000);
    expect(k.faults.list().filter((f) => f.key.startsWith('module:sys.torneo') || f.key === 'tick:budget')).toEqual([]);
    expect(k.ecs.get(k.wandererEntity, 'torneo')).toMatchObject({ n: 4 });
  }, 60_000);

  it('V-075 i dati di un componente che torna al kernel sono quelli, senza buchi né funzioni, e dentro i tetti di sempre', async () => {
    const got: unknown[] = [];
    const component = { list: ['a', 'b', 'c'], map: {} as Record<string, unknown> };
    const { run } = await sandbox((h) => {
      h.get = () => component;
      h.store_set = (_k, v) => {
        got.push(JSON.parse(JSON.stringify(v)));
        return true;
      };
    });
    run(`local c = ecs.get(1, "c")
      c.map[3] = "tre" c.map.f = function() end c.map[3] = nil c.map[4] = function() end
      table.remove(c.list) world.store_set("a", c.list) world.store_set("b", c.map) world.store_set("c", { [2] = c.list, x = c.map })`);
    expect(got).toEqual([['a', 'b'], {}, { '[2]': ['a', 'b'], x: {} }]);
  });
});
