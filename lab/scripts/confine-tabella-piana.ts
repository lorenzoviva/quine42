// T773 (docs/design/confine-kernel-universo.md § 1.5 and § 5.1): what the kernel pays to give Lua a table. A JS object crosses as a view (its
// every field read crosses again); a flat table (`flat`, src/kernel/sandbox.ts) is a copy made once in the crossing, a Lua table Lua reads at
// its own speed. The costs of every primitive that gives Lua data hang on this number: the data of an event, a list of places, a row of a
// registry. Since T804 (ADR-0435) only `ecs.get` and the carpet give a view, so the views of this measure are components.
//
//   1. a function of the Host that gives back the same data, as a view and as a flat table: the crossing alone, then with its fields read
//   2. the same as an argument of a call from the kernel (`Sandbox.run`): what a delivery of `on_event` costs
//   3. the way back: `bus.emit(name, data)`, a Lua table read by the kernel
//   4. the two ways of making the copy: through wasmoon's `ccall`, by name, and straight through the exports of the wasm module
//   5. the events in a whole kernel (the seed's world): what saying one costs, what a delivery to a module that listens costs
//
//   node node_modules/vite-node/dist/cli.mjs lab/scripts/confine-tabella-piana.ts
//
// Times are of this machine and this Node: read the ratios first, the microseconds as an order of magnitude.

import { LuaFactory } from 'wasmoon';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { bundledFiles } from '../../src/kernel/bundle';
import { LUA_LIMITS } from '../../src/kernel/contract';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { flat, Sandbox, type Host } from '../../src/kernel/sandbox';
import { fakeHost } from '../../tests/helpers';

/** What an event knows: the seven names of § 5.1. */
const EVENT = { who: 12, chi: 'io', target: 345, x: 12.5, y: -7.25, place: '3,-2', time: 1234.5 };
/** A way along a net: sixteen points. */
const ROUTE = Array.from({ length: 16 }, (_, i) => ({ x: 10 + i, y: 20 - i * 0.5 }));
/** As much as an event may carry: four levels, about 2 KB as JSON. */
const DEEP = {
  kind: 'report',
  time: 1234.5,
  rows: Array.from({ length: 12 }, (_, i) => ({ name: `Persona numero ${i}`, job: 'farmer', at: { x: i * 3, y: i * 5, place: `${i},${-i}` }, tags: ['a', 'b', 'c'] })),
};

const LUA = `local M = {}

function M.nothing() return 0 end
function M.pass(data) return 0 end

function M.event1(d) return d.who + d.target + d.x + d.y + d.time + #d.chi + #d.place end
function M.event3(d)
  local s = 0
  for _ = 1, 3 do s = s + d.who + d.target + d.x + d.y + d.time + #d.chi + #d.place end
  return s
end

function M.route1(r)
  local s = 0
  for i = 1, #r do local p = r[i]; s = s + p.x + p.y end
  return s
end

function M.deep1(d)
  local s = d.time + #d.kind
  for i = 1, #d.rows do
    local r = d.rows[i]
    s = s + #r.name + #r.job + r.at.x + r.at.y + #r.at.place + #r.tags
  end
  return s
end

-- The same through a function of the Host, n times inside one call: the crossing with no call from the kernel around it.
function M.host_view(n)
  local s = 0
  for _ = 1, n do local d = ecs.get(1, "event"); s = s + 1 end
  return s
end
function M.host_view_read(n)
  local s = 0
  for _ = 1, n do local d = ecs.get(1, "event"); s = s + d.who + d.target + d.x + d.y + d.time + #d.chi + #d.place end
  return s
end
function M.host_flat(n)
  local s = 0
  for _ = 1, n do local d = world.region_at(0, 0); s = s + 1 end
  return s
end
function M.host_flat_read(n)
  local s = 0
  for _ = 1, n do local d = world.region_at(0, 0); s = s + d.who + d.target + d.x + d.y + d.time + #d.chi + #d.place end
  return s
end
function M.host_route_view(n)
  local s = 0
  for _ = 1, n do
    local r = ecs.get(1, "route")
    for i = 1, #r do local p = r[i]; s = s + p.x + p.y end
  end
  return s
end
function M.host_route_flat(n)
  local s = 0
  for _ = 1, n do
    local r = world.cover_at(0, 0)
    for i = 1, #r do local p = r[i]; s = s + p.x + p.y end
  end
  return s
end

-- The way back: a table of Lua the kernel reads.
function M.emit(n)
  for i = 1, n do bus.emit("measure", { who = 12, chi = "io", target = 345, x = 12.5, y = -7.25, place = "3,-2", time = i }) end
  return n
end
function M.emit_bare(n)
  for _ = 1, n do bus.emit("measure") end
  return n
end

-- The two measures of the study (§ 1.5), to read the others against: a call that gives back a number, a field of a view already had.
function M.call(n)
  local s = 0
  for _ = 1, n do s = s + world.player() end
  return s
end
function M.field(n)
  local d = ecs.get(1, "event")
  local s = 0
  for _ = 1, n do s = s + d.x end
  return s
end

return M`;

/** The median time of `fn`, in microseconds, over `runs` runs of `reps` calls each (after a warm-up). */
function time(fn: () => unknown, reps: number, runs = 9): number {
  for (let i = 0; i < Math.min(reps, 200); i++) fn();
  const out: number[] = [];
  for (let k = 0; k < runs; k++) {
    const t0 = performance.now();
    for (let i = 0; i < reps; i++) fn();
    out.push(((performance.now() - t0) * 1000) / reps);
  }
  return out.sort((a, b) => a - b)[Math.floor(runs / 2)];
}

const fmt = (us: number): string => (us >= 100 ? us.toFixed(0) : us >= 10 ? us.toFixed(1) : us.toFixed(2)).replace('.', ',');

/** The copy made the way wasmoon makes its own tables (every C function through `ccall`), and straight through the exports: a bare VM. */
async function twoWays(): Promise<{ ccall: number; raw: number }> {
  const engine = await new LuaFactory().createEngine({ openStandardLibs: true, injectObjects: false, enableProxy: false });
  const lua = engine.global.lua;
  const L = engine.global.address;
  const raw = lua.module as unknown as {
    _lua_createtable(L: number, a: number, b: number): void;
    _lua_pushnumber(L: number, n: number): void;
    _lua_pushinteger(L: number, n: bigint): void;
    _lua_pushlstring(L: number, s: number, len: number): number;
    _lua_setfield(L: number, idx: number, k: number): void;
    _lua_settop(L: number, idx: number): void;
    _lua_gettop(L: number): number;
    _malloc(n: number): number;
    stringToUTF8(s: string, p: number, max: number): number;
    stringToNewUTF8(s: string): number;
  };
  const entries = Object.entries(EVENT);
  const viaCcall = () => {
    lua.lua_createtable(L, 0, entries.length);
    const at = lua.lua_gettop(L);
    for (const [k, v] of entries) {
      if (typeof v === 'string') lua.lua_pushstring(L, v);
      else if (Number.isInteger(v)) lua.lua_pushinteger(L, BigInt(v));
      else lua.lua_pushnumber(L, v);
      lua.lua_setfield(L, at, k);
    }
    lua.lua_settop(L, at - 1);
  };
  const scratch = raw._malloc(256);
  const keys = new Map(entries.map(([k]) => [k, raw.stringToNewUTF8(k)]));
  const viaRaw = () => {
    raw._lua_createtable(L, 0, entries.length);
    const at = raw._lua_gettop(L);
    for (const [k, v] of entries) {
      if (typeof v === 'string') raw._lua_pushlstring(L, scratch, raw.stringToUTF8(v, scratch, 256));
      else if (Number.isInteger(v)) raw._lua_pushinteger(L, BigInt(v));
      else raw._lua_pushnumber(L, v);
      raw._lua_setfield(L, at, keys.get(k)!);
    }
    raw._lua_settop(L, at - 1);
  };
  const out = { ccall: time(viaCcall, 20_000), raw: time(viaRaw, 20_000) };
  engine.global.close();
  return out;
}

/**
 * The events in a whole kernel: the seed's world with one module that listens to `item:taken` and to `lua:measure`, and one that says.
 * What the kernel pays to say an event somebody listens to, and one nobody does; what a delivery costs, the listener reading its data.
 */
async function inKernel(): Promise<{ say: number; unheard: number; deliver: number; emit: number; emitUnheard: number; tick: number }> {
  const files = { ...bundledFiles };
  const module = (id: string, extra: Record<string, unknown>, logic: string) => {
    files[`modules/${id}/manifest.json`] = JSON.stringify({ id, name: id, kind: 'system', logic: 'logic.lua', order: 90, ...extra });
    files[`modules/${id}/logic.lua`] = logic;
  };
  // The listener only reads its data (a sum kept in a variable of the measure): what a module does with an event is its own cost.
  module('bench.ear', { events: ['item:taken', 'lua:measure'] }, `local M = {}
local n = 0
function M.on_event(name, d)
  n = n + d.who + d.count + d.x + d.y + d.time + #d.chi + #d.item
end
return M`);
  module('bench.voice', {}, `local M = {}
function M.say(n, name)
  for i = 1, n do bus.emit(name, { who = 12, chi = "me", item = "item.x", count = 1, x = 12.5, y = -7.25, time = i }) end
  return n
end
return M`);
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
  for (let i = 0; i < 30; i++) k.tick(1 / 60);
  const self = k as unknown as { happened(name: string, data: Record<string, unknown>, chi?: string): void; hearEvents(): void; tickCount: number };
  const data = { who: 12, item: 'item.x', count: 1, x: 12.5, y: -7.25 };
  const n = Math.min(32, LUA_LIMITS.events.deliveries.value);
  const round = (fn: () => void): number => {
    const out: number[] = [];
    for (let r = 0; r < 60; r++) {
      const t0 = performance.now();
      fn();
      out.push(((performance.now() - t0) * 1000) / n);
      // Whatever was said is heard, outside the measure, and the next round is a new tick.
      self.tickCount++;
      self.hearEvents();
      self.tickCount++;
    }
    return out.sort((a, b) => a - b)[30];
  };
  const say = round(() => {
    for (let i = 0; i < n; i++) self.happened('item:taken', data, 'me');
  });
  const unheard = round(() => {
    for (let i = 0; i < n; i++) self.happened('item:used', data, 'me');
  });
  const deliver = (() => {
    const out: number[] = [];
    for (let r = 0; r < 60; r++) {
      for (let i = 0; i < n; i++) self.happened('item:taken', data, 'me');
      self.tickCount++;
      const t0 = performance.now();
      self.hearEvents();
      out.push(((performance.now() - t0) * 1000) / n);
      self.tickCount++;
    }
    return out.sort((a, b) => a - b)[30];
  })();
  // From Lua: thirty-two events in a call is the share of a module in a tick.
  const emit = round(() => void k.runModule('bench.voice', 'say', n, 'measure'));
  const emitUnheard = round(() => void k.runModule('bench.voice', 'say', n, 'nobody'));
  const tick = time(() => k.tick(1 / 60), 120, 5);
  const faults = k.faults.list().filter((f) => f.key.startsWith('module:bench.') || f.key.startsWith('events:'));
  if (faults.length) throw new Error(faults.map((f) => `${f.key}: ${f.message}`).join('; '));
  return { say, unheard, deliver, emit, emitUnheard, tick };
}

async function main(): Promise<void> {
  const fake = fakeHost();
  const faults: string[] = [];
  let heard = 0;
  const host: Host = {
    ...(fake.host as Host),
    // Three functions of the Host lent to the measure: the same data as a view and as a flat table.
    get: (_id, name) => (name === 'route' ? ROUTE : EVENT),
    region_at: () => EVENT,
    cover_at: () => ROUTE,
    emit: (_name, data) => {
      if (data && typeof data === 'object') heard++;
      return true;
    },
    fault: (key, message) => {
      faults.push(`${key}: ${message}`);
    },
  };
  const sandbox = await Sandbox.create(host);
  const err = sandbox.loadModule('bench.flat', LUA);
  if (err) throw new Error(err);
  const lua = (fn: string, ...args: unknown[]) => sandbox.run('bench.flat', fn, ...args);

  // The same answers first: a view and a copy must say the same thing.
  const same = (what: string, a: unknown, b: unknown) => {
    if (a !== b || typeof a !== 'number' || !Number.isFinite(a)) throw new Error(`${what}: la vista dà ${String(a)}, la tabella piana ${String(b)}`);
  };
  same('event', lua('event1', EVENT), lua('event1', flat(EVENT)));
  same('route', lua('route1', ROUTE), lua('route1', flat(ROUTE)));
  same('deep', lua('deep1', DEEP), lua('deep1', flat(DEEP)));
  same('host', lua('host_view_read', 3), lua('host_flat_read', 3));
  same('host route', lua('host_route_view', 3), lua('host_route_flat', 3));

  const N = 500;
  const call = time(() => lua('nothing'), 4000);
  const rows: Array<[string, number, number]> = [];
  const inLua = (view: string, copy: string, reps = 40): [number, number] => [time(() => lua(view, N), reps) / N, time(() => lua(copy, N), reps) / N];

  const [hv, hf] = inLua('host_view', 'host_flat');
  rows.push(['una funzione dell\'Host che torna i 7 campi di un evento, non letti', hv, hf]);
  const [hvr, hfr] = inLua('host_view_read', 'host_flat_read');
  rows.push(['la stessa, e i 7 campi letti una volta', hvr, hfr]);
  const [rv, rf] = inLua('host_route_view', 'host_route_flat', 12);
  rows.push(['una funzione dell\'Host che torna una via di 16 punti, letta tutta', rv, rf]);

  rows.push(['`Sandbox.run` con i 7 campi di un evento, non letti', time(() => lua('pass', EVENT), 4000), time(() => lua('pass', flat(EVENT)), 4000)]);
  rows.push(['la stessa, e i 7 campi letti una volta (una consegna di `on_event`)', time(() => lua('event1', EVENT), 3000), time(() => lua('event1', flat(EVENT)), 3000)]);
  rows.push(['la stessa, e i 7 campi letti tre volte', time(() => lua('event3', EVENT), 1500), time(() => lua('event3', flat(EVENT)), 1500)]);
  rows.push(['`Sandbox.run` con una via di 16 punti, letta tutta', time(() => lua('route1', ROUTE), 1000), time(() => lua('route1', flat(ROUTE)), 1000)]);
  rows.push([`\`Sandbox.run\` con ${JSON.stringify(DEEP).length} byte su 4 livelli, letti tutti`, time(() => lua('deep1', DEEP), 300), time(() => lua('deep1', flat(DEEP)), 300)]);

  const emit = time(() => lua('emit', N), 30) / N;
  const emitBare = time(() => lua('emit_bare', N), 30) / N;
  const refCall = time(() => lua('call', N), 40) / N;
  const refField = time(() => lua('field', N), 40) / N;
  const ways = await twoWays();
  const world = await inKernel();

  console.log('| Che cosa | Vista (µs) | Tabella piana (µs) | Vista / piana |');
  console.log('|---|---:|---:|---:|');
  for (const [what, view, copy] of rows) console.log(`| ${what} | ${fmt(view)} | ${fmt(copy)} | ${(view / copy).toFixed(1).replace('.', ',')}× |`);
  console.log(`\nUna chiamata dal kernel a una funzione di un modulo senza argomenti (\`Sandbox.run\`): ${fmt(call)} µs.`);
  console.log(`\`bus.emit(nome)\` da Lua: ${fmt(emitBare)} µs; con una tabella di 7 campi che il kernel legge: ${fmt(emit)} µs (${heard > 0 ? 'letta' : 'NON letta'}).`);
  console.log(`La copia dei 7 campi da sola, su una VM spoglia: ${fmt(ways.ccall)} µs chiamando le funzioni C per nome come wasmoon (\`ccall\`), ${fmt(ways.raw)} µs dalle esportazioni del modulo wasm (${(ways.ccall / ways.raw).toFixed(0)}× meno).`);
  console.log(`Le due misure dello studio (§ 1.5) su questa macchina, adesso: una chiamata che torna un numero ${fmt(refCall)} µs (lì 4,0), un campo di una vista già avuta ${fmt(refField)} µs (lì 14,4).`);
  console.log('\nGli eventi in un kernel intero (il mondo del seme, un modulo che ascolta e legge i 7 campi):');
  console.log('| Che cosa | µs |');
  console.log('|---|---:|');
  console.log(`| il kernel dice un evento che qualcuno ascolta (controllo dei dati, copia, fila) | ${fmt(world.say)} |`);
  console.log(`| il kernel dice un evento che nessuno ascolta | ${world.unheard < 0.005 ? '< 0,01' : fmt(world.unheard)} |`);
  console.log(`| una consegna: \`on_event\` di un modulo, come il viandante che l'ha causato | ${fmt(world.deliver)} |`);
  console.log(`| \`bus.emit\` con 7 campi da un modulo, qualcuno ascolta | ${fmt(world.emit)} |`);
  console.log(`| \`bus.emit\` con 7 campi da un modulo, nessuno ascolta | ${fmt(world.emitUnheard)} |`);
  console.log(`\nUn tick del mondo del seme senza eventi: ${fmt(world.tick)} µs. Le consegne di un tick al tetto (${LUA_LIMITS.events.deliveries.value}) sono ${fmt((world.deliver * LUA_LIMITS.events.deliveries.value) / 1000)} ms, il ${((world.deliver * LUA_LIMITS.events.deliveries.value) / 166.67).toFixed(0)} % di un tick a 60 al secondo.`);
  if (faults.length) console.log(`\nGuasti: ${faults.join('; ')}`);
  sandbox.close();
}

void main();
