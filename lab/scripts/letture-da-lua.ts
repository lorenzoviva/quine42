// T804 (ADR-0435): what a module pays to read what the kernel gives it. The state of the world lives in the components, and `ecs.get` runs at
// every tick for every thing a system walks: whatever makes those reads more like a table must not make them dearer.
//
// The same script runs on the kernel of before (`git archive` of its commit in a folder of its own, this file copied there) and on the one of
// now: it asks only what a module may ask, in a whole kernel with the seed's world.
//
//   node node_modules/vite-node/dist/cli.mjs lab/scripts/letture-da-lua.ts
//
// Times are of this machine and this Node: read the ratios between two runs made one after the other, never the microseconds.

import { MockAiModels } from '../../src/kernel/ai/mock';
import { bundledFiles } from '../../src/kernel/bundle';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';

const LUA = `local M = {}
local id

function M.setup()
  id = ecs.spawn({ probe = { a = 1.5, b = 2, name = "x", list = { 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16 } } })
  world.store_set("small", { price = 12, sold = 3, by = "anna", at = 1.5, open = true, day = 4, note = "ok" })
  local list = {}
  for i = 1, 50 do list[i] = { name = "n" .. i, score = i } end
  world.store_set("board", list)
end

function M.empty(n) local s = 0 for i = 1, n do s = s + i end return s end
function M.get(n) for _ = 1, n do local c = ecs.get(id, "probe") end return n end
function M.get_two(n) local s = 0 for _ = 1, n do local c = ecs.get(id, "probe") s = s + c.a + c.b end return s end
function M.get_write(n) for i = 1, n do local c = ecs.get(id, "probe") c.a = i end return n end
function M.field(n) local c, s = ecs.get(id, "probe"), 0 for _ = 1, n do s = s + c.a end return s end
function M.write(n) local c = ecs.get(id, "probe") for i = 1, n do c.b = i end return n end
function M.list(n) local s = 0 for _ = 1, n do local l = ecs.get(id, "probe").list for i = 1, #l do s = s + l[i] end end return s end
function M.list_ipairs(n) local s = 0 for _ = 1, n do for _, v in ipairs(ecs.get(id, "probe").list) do s = s + v end end return s end
function M.walk(n) local s = 0 for _ = 1, n do for k, v in pairs(ecs.get(id, "probe").list) do s = s + v end end return s end
function M.kind(n) local c, s = ecs.get(id, "probe"), 0 for _ = 1, n do if type(c) ~= "nil" then s = s + 1 end end return s end
function M.kind_own(n) local c, s = {}, 0 for _ = 1, n do if type(c) == "table" then s = s + 1 end end return s end
function M.store(n) for _ = 1, n do local d = world.store_get("small") end return n end
function M.store_read(n) local s = 0 for _ = 1, n do local d = world.store_get("small") s = s + d.price + d.sold + #d.by + d.at + (d.open and 1 or 0) + d.day + #d.note end return s end
function M.store_board(n) local s = 0 for _ = 1, n do local d = world.store_get("board") for i = 1, #d do s = s + d[i].score end end return s end
function M.store_set(n) for i = 1, n do world.store_set("small", { price = i, sold = 3, by = "anna", at = 1.5, open = true, day = 4, note = "ok" }) end return n end
function M.wanderers(n) local s = 0 for _ = 1, n do local w = world.wanderers() for i = 1, #w do s = s + w[i].x + w[i].y end end return s end
function M.pos(n) local s = 0 for _ = 1, n do local p = world.player_pos() s = s + p.x + p.y end return s end
function M.nature(n) local s = 0 for _ = 1, n do local w = world.nature() s = s + w.day + w.gravity end return s end

return M`;

const ROWS: Array<[string, string, number]> = [
  ['`ecs.get`, niente letto', 'get', 400],
  ['`ecs.get` e due campi letti (un sistema che muove qualcosa)', 'get_two', 300],
  ['`ecs.get` e un campo scritto', 'get_write', 300],
  ['un campo di un componente già avuto', 'field', 600],
  ['un campo scritto di un componente già avuto', 'write', 600],
  ['una lista di 16 numeri in un componente, con `#` e l\'indice', 'list', 30],
  ['la stessa con `ipairs`', 'list_ipairs', 30],
  ['la stessa con `pairs`', 'walk', 30],
  ['`type` di un componente', 'kind', 4000],
  ['`type` di una tabella del modulo', 'kind_own', 4000],
  ['`world.store_get` di 7 campi, non letti', 'store', 300],
  ['la stessa, coi 7 campi letti', 'store_read', 100],
  ['`world.store_get` di una lista di 50 righe, letta tutta', 'store_board', 8],
  ['`world.store_set` di 7 campi', 'store_set', 100],
  ['`world.wanderers`, letti tutti', 'wanderers', 200],
  ['`world.player_pos`, coi due campi', 'pos', 300],
  ['`world.nature`, due campi letti', 'nature', 200],
];

const median = (xs: number[]): number => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
const fmt = (us: number): string => (us >= 100 ? us.toFixed(0) : us >= 10 ? us.toFixed(1) : us.toFixed(2)).replace('.', ',');

async function main(): Promise<void> {
  const files = { ...bundledFiles };
  files['modules/bench.reads/manifest.json'] = JSON.stringify({ id: 'bench.reads', name: 'reads', kind: 'system', logic: 'logic.lua', order: 99 });
  files['modules/bench.reads/logic.lua'] = LUA;
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
  for (let i = 0; i < 60; i++) k.tick(1 / 60);
  k.runModule('bench.reads', 'setup');
  const once = (fn: string, n: number): number => {
    const t0 = performance.now();
    const { failed } = k.runModule('bench.reads', fn, n);
    const us = (performance.now() - t0) * 1000;
    if (failed) throw new Error(`${fn}: ${k.faults.list().map((f) => `${f.key}: ${f.message}`).join('; ')}`);
    return us;
  };
  console.log(`kernel ${k.config.kernel ?? '?'}\n\n| Che cosa | µs |\n|---|---:|`);
  for (const [what, fn, n] of ROWS) {
    for (let i = 0; i < 12; i++) once(fn, n);
    const rounds = Array.from({ length: 41 }, () => once(fn, n));
    console.log(`| ${what} | ${fmt(median(rounds) / n)} |`);
  }
  const ticks: number[] = [];
  for (let i = 0; i < 600; i++) {
    const t0 = performance.now();
    k.tick(1 / 60);
    ticks.push((performance.now() - t0) * 1000);
  }
  console.log(`| un tick del mondo del seme (mediana di 600) | ${fmt(median(ticks))} |`);
  process.exit(0);
}

void main();
