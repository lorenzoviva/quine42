// T783 (docs/architettura/contratto.md, «I tasti, la mira e la linea di vista»): what a line of sight costs on a real place, through Lua as a module
// asks it: `world.los`, `world.cast` with and without a tag, against the same line walked in Lua with `world.free` every quarter of a tile (what
// the modules did before). The seed's world, offline; nothing is written.
//
//   npx vite-node lab/scripts/linea-di-vista.ts
//
// Times are of this machine and this Node: read the ratios.

import { bundledFiles } from '../../src/kernel/bundle';
import { Kernel } from '../../src/kernel/kernel';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { memoryStore } from '../../src/kernel/repo';

const LUA = `local M = {}
function M.los(n, x, y, r)
  local seen = 0
  for i = 1, n do local a = i * 0.7 if world.los(x, y, x + math.cos(a) * r, y + math.sin(a) * r) then seen = seen + 1 end end
  return seen
end
function M.cast(n, x, y, r)
  local d = 0
  for i = 1, n do local a = i * 0.7 d = d + world.cast(x, y, math.cos(a), math.sin(a), r).d end
  return d
end
function M.tag(n, x, y, r)
  local d = 0
  for i = 1, n do local a = i * 0.7 d = d + world.cast(x, y, math.cos(a), math.sin(a), r, { tag = "tagliabile" }).d end
  return d
end
function M.walk(n, x, y, r)
  local seen = 0
  for i = 1, n do
    local a, open = i * 0.7, true
    for s = 0.25, r, 0.25 do
      if not world.free(x + math.cos(a) * s, y + math.sin(a) * s, 0) then open = false break end
    end
    if open then seen = seen + 1 end
  end
  return seen
end
return M`;

const files = { ...bundledFiles, 'modules/prova.vista/manifest.json': JSON.stringify({ id: 'prova.vista', name: 'Vista', kind: 'system', logic: 'logic.lua', order: 99 }), 'modules/prova.vista/logic.lua': LUA };
const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
for (let i = 0; i < 300 && [...k.chunks.values()].some((c) => c.stage !== 'planned'); i++) {
  k.tick(1 / 60);
  await new Promise((r) => setTimeout(r, 15));
}
// Its things come with their forms, a few at a time.
for (let i = 0; i < 400; i++) {
  k.tick(1 / 60);
  await new Promise((r) => setTimeout(r, 15));
}

const N = 20;
const at = k.wandererCarpet();
const median = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const cost = (fn: string, r: number): [us: number, value: unknown] => {
  const ms: number[] = [];
  let value: unknown;
  for (let i = 0; i < 120; i++) {
    k.tick(1 / 60);
    const t = performance.now();
    const got = k.runModule('prova.vista', fn, N, at.x, at.y, r);
    ms.push(performance.now() - t);
    if (got.failed) throw new Error(k.faults.list().map((f) => f.message).join('; '));
    value = got.value;
  }
  return [(median(ms) * 1000) / N, value];
};
console.log(`${k.ecs.query('pos', 'body').length} corpi, ${k.chunks.size} luoghi, da ${at.x.toFixed(1)}, ${at.y.toFixed(1)}`);
for (const r of [0.33, 4, 8, 12, 24]) {
  const direct = (() => {
    const ms: number[] = [];
    for (let i = 0; i < 120; i++) {
      const t = performance.now();
      for (let n = 1; n <= N; n++) k.sees(at.x, at.y, at.x + Math.cos(n * 0.7) * r, at.y + Math.sin(n * 0.7) * r);
      ms.push(performance.now() - t);
    }
    return (median(ms) * 1000) / N;
  })();
  const rows = (['los', 'cast', 'tag', 'walk'] as const).map((f) => [f, ...cost(f, r)] as const);
  console.log(`${String(r).padStart(5)} caselle: nel kernel ${direct.toFixed(1)} µs · ${rows.map(([f, us, v]) => `${f} ${us.toFixed(1)} µs (${typeof v === 'number' ? Math.round(v * 10) / 10 : v})`).join(' · ')}`);
}
process.exit(0);
