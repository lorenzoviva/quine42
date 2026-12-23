// T768 (docs/design/confine-kernel-universo.md § 6.4): what a piece of the kernel's TypeScript costs once it is Lua in the sandbox. Read only,
// nothing of the game changed: the real prelude and the real crossing (`Sandbox`), a Host over a small ECS as the kernel's is (a component
// goes to Lua as a view of the live object, a field read crosses again), and the same work written twice, in Lua and in TypeScript.
//
//   1. the crossing: `ecs.get` and a field read; `ecs.set` with a new table; `world.tile`
//   2. pure work: a loop of integer mixing (what a hash, a draw, a score is made of)
//   3. the beat of the routines, as `Npc.tick` does once a second for the people loaded: phase, activity, goal, arrival
//   4. the pairs of the calendar of the lives (`calendarDay`: every pair of free adults), where the budget of a call is the ceiling
//
//   npx vite-node lab/scripts/confine-costo-lua.ts
//
// Times are of this machine and this Node: read the ratios, not the microseconds.

import { World } from '../../src/kernel/ecs';
import { hash32 } from '../../src/kernel/rng';
import { Sandbox, type Host } from '../../src/kernel/sandbox';
import { fakeHost } from '../../tests/helpers';

const PHASES = ['morning', 'day', 'evening', 'night'] as const;

function makeWorld(n: number): { world: World; ids: number[] } {
  const world = new World();
  const ids: number[] = [];
  for (let i = 0; i < n; i++) {
    ids.push(
      world.spawn({
        pos: { x: (i * 7) % 40, y: (i * 13) % 40 },
        mind: { mode: 'wander' },
        identity: {
          name: `Persona ${i}`,
          job: 'farmer',
          traits: { bold: (i * 37) % 100, kind: (i * 53) % 100 },
          routine: PHASES.map((when, k) => ({ when, does: `fa la cosa ${k}`, where: k % 2 ? 'home' : 'work', activity: k === 3 ? 'sleep' : 'work', x: (i + k * 5) % 40, y: (i * 3 + k) % 40 })),
        },
        activity: { kind: 'idle', still: false },
        goal: { x: 0, y: 0 },
        beat: { phase: '' },
      }),
    );
  }
  return { world, ids };
}

const LUA = `local M = {}

-- 1. the crossing
function M.read(n, id)
  local s = 0
  for _ = 1, n do
    local p = ecs.get(id, "pos")
    s = s + p.x
  end
  return s
end

-- the parts of a crossing: a call that gives back a number, a call that gives back a component, a field of a component already had
function M.call(n)
  local s = 0
  for _ = 1, n do s = s + world.player() end
  return s
end

function M.get_only(n, id)
  local p
  for _ = 1, n do p = ecs.get(id, "pos") end
  return p ~= nil
end

function M.field(n, id)
  local p = ecs.get(id, "pos")
  local s = 0
  for _ = 1, n do s = s + p.x end
  return s
end

function M.write(n, id)
  for i = 1, n do
    ecs.set(id, "activity", { kind = "work", still = (i % 2) == 0 })
  end
  return n
end

function M.tiles(n)
  local s = 0
  for i = 1, n do
    if world.tile(i % 40, 7) == "g" then s = s + 1 end
  end
  return s
end

-- 2. pure work
function M.mix(n)
  local h = 2166136261
  for i = 1, n do
    h = ((h ~ i) * 16777619) & 0xffffffff
    h = h ~ (h >> 13)
    h = (h * 0x5bd1e995) & 0xffffffff
    h = h ~ (h >> 15)
  end
  return h
end

-- 3. the beat of the routines
local PHASE = { "morning", "day", "evening", "night" }
function M.beat(phase_index)
  local phase = PHASE[phase_index]
  local done = 0
  ecs.each("mind, pos, identity", function(id, mind, pos, identity)
    if mind.mode ~= "wander" then return end
    local now
    for i = 1, 4 do
      local r = identity.routine[i]
      if r and r.when == phase then now = r break end
    end
    if not now then return end
    local beat = ecs.get(id, "beat")
    if beat.phase ~= phase then
      beat.phase = phase
      ecs.set(id, "activity", { kind = now.activity, still = false })
      ecs.set(id, "goal", { x = now.x, y = now.y })
    end
    local goal = ecs.get(id, "goal")
    local act = ecs.get(id, "activity")
    local dx, dy = goal.x - pos.x, goal.y - pos.y
    act.still = (dx * dx + dy * dy) < 1.69 and now.activity ~= "stroll"
    done = done + 1
  end)
  return done
end

-- 4. the pairs of the calendar: every pair, a score from two numbers and a draw
function M.pairs_of(n, seed)
  local best, best_score = 0, -1
  for a = 1, n do
    for b = a + 1, n do
      local score = (hash(seed, a, b) * 1000) // 1 + ((a * 37) % 100 + (b * 53) % 100) // 2
      if score > best_score then best_score = score best = a * 1000 + b end
    end
  end
  return best
end

return M`;

function beatTs(world: World, phase: string): number {
  let done = 0;
  for (const id of world.query('mind', 'pos', 'identity')) {
    const mind = world.get(id, 'mind');
    if (mind.mode !== 'wander') continue;
    const pos = world.get(id, 'pos');
    const identity = world.get(id, 'identity');
    const now = identity.routine.find((r: { when: string }) => r.when === phase);
    if (!now) continue;
    const beat = world.get(id, 'beat');
    if (beat.phase !== phase) {
      beat.phase = phase;
      world.set(id, 'activity', { kind: now.activity, still: false });
      world.set(id, 'goal', { x: now.x, y: now.y });
    }
    const goal = world.get(id, 'goal');
    const act = world.get(id, 'activity');
    const dx = goal.x - pos.x, dy = goal.y - pos.y;
    act.still = dx * dx + dy * dy < 1.69 && now.activity !== 'stroll';
    done++;
  }
  return done;
}

function mixTs(n: number): number {
  let h = 2166136261 >>> 0;
  for (let i = 1; i <= n; i++) {
    h ^= i | 0;
    h = Math.imul(h, 16777619);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
  }
  return h >>> 0;
}

function pairsTs(n: number, seed: number): number {
  let best = 0, bestScore = -1;
  for (let a = 1; a <= n; a++)
    for (let b = a + 1; b <= n; b++) {
      const score = Math.floor((hash32(seed, a, b) / 4294967296) * 1000) + Math.floor((((a * 37) % 100) + ((b * 53) % 100)) / 2);
      if (score > bestScore) {
        bestScore = score;
        best = a * 1000 + b;
      }
    }
  return best;
}

/** The median time of `fn`, in microseconds, over `runs` runs of `reps` calls each (after a warm-up). */
function time(fn: () => unknown, reps: number, runs = 7): number {
  for (let i = 0; i < Math.min(reps, 20); i++) fn();
  const out: number[] = [];
  for (let k = 0; k < runs; k++) {
    const t0 = performance.now();
    for (let i = 0; i < reps; i++) fn();
    out.push(((performance.now() - t0) * 1000) / reps);
  }
  return out.sort((a, b) => a - b)[Math.floor(runs / 2)];
}

const fmt = (us: number): string => (us >= 100 ? us.toFixed(0) : us >= 10 ? us.toFixed(1) : us.toFixed(2)).replace('.', ',');

async function main(): Promise<void> {
  const { world, ids } = makeWorld(200);
  const fake = fakeHost();
  const faults: string[] = [];
  const host: Host = {
    ...(fake.host as Host),
    query: (names) => world.query(...names.split(',').map((s) => s.trim()).filter(Boolean)).join(','),
    get: (id, name) => world.get(id, name) ?? undefined,
    set: (id, name, data) => {
      world.set(id, name, data);
      return true;
    },
    tile: () => 'g',
    fault: (key, message) => {
      faults.push(`${key}: ${message}`);
    },
  };
  const sandbox = await Sandbox.create(host);
  const err = sandbox.loadModule('bench.cost', LUA);
  if (err) throw new Error(err);
  const lua = (fn: string, ...args: unknown[]) => sandbox.run('bench.cost', fn, ...args);

  const rows: Array<[string, number, number, string]> = [];
  const N = 2000;
  const id = ids[0];
  // The same answers first: a measure of two different things would say nothing.
  const same = (what: string, a: unknown, b: unknown) => {
    if (a !== b) throw new Error(`${what}: Lua dà ${String(a)}, TypeScript ${String(b)}`);
  };
  same('mix', lua('mix', 1000), mixTs(1000));
  same('pairs', lua('pairs_of', 60, 42), pairsTs(60, 42));

  rows.push(['una chiamata che torna un numero (`world.player()`)', time(() => lua('call', N), 30) / N, time(() => { let s = 0; for (let i = 0; i < N; i++) s += host.player_id(); return s; }, 300) / N, 'per chiamata']);
  rows.push(['`ecs.get` da solo (torna la vista di un componente)', time(() => lua('get_only', N, id), 30) / N, time(() => { let p; for (let i = 0; i < N; i++) p = host.get(id, 'pos'); return p; }, 300) / N, 'per chiamata']);
  rows.push(['un campo di un componente già avuto (`p.x`)', time(() => lua('field', N, id), 30) / N, time(() => { const p = host.get(id, 'pos') as { x: number }; let s = 0; for (let i = 0; i < N; i++) s += p.x; return s; }, 300) / N, 'per lettura']);
  rows.push(['`ecs.get` e la lettura di un campo', time(() => lua('read', N, id), 30) / N, time(() => { let s = 0; for (let i = 0; i < N; i++) s += (host.get(id, 'pos') as { x: number }).x; return s; }, 300) / N, 'per chiamata']);
  rows.push(['`ecs.set` con una tabella nuova', time(() => lua('write', N, id), 20) / N, time(() => { for (let i = 0; i < N; i++) host.set(id, 'activity', { kind: 'work', still: i % 2 === 0 }); }, 300) / N, 'per chiamata']);
  rows.push(['`world.tile`', time(() => lua('tiles', N), 30) / N, time(() => { let s = 0; for (let i = 0; i < N; i++) if (host.tile(i % 40, 7) === 'g') s++; return s; }, 300) / N, 'per chiamata']);
  const M = 100_000;
  rows.push(['calcolo puro (mescolare interi)', time(() => lua('mix', M), 10) / M, time(() => mixTs(M), 50) / M, 'per iterazione']);

  for (const n of [50, 200]) {
    const small = makeWorld(n);
    const h2: Host = { ...host, query: (names) => small.world.query(...names.split(',').map((s) => s.trim()).filter(Boolean)).join(','), get: (i, name) => small.world.get(i, name) ?? undefined, set: (i, name, data) => (small.world.set(i, name, data), true) };
    const sb = await Sandbox.create(h2);
    sb.loadModule('bench.cost', LUA);
    let k = 0;
    // Half the beats change the phase (the costly ones, twice a tick here; in the game four times a day), half find it as it was.
    const luaBeat = time(() => sb.run('bench.cost', 'beat', 1 + (Math.floor(k++ / 2) % 4)), 60);
    let j = 0;
    const tsBeat = time(() => beatTs(small.world, PHASES[Math.floor(j++ / 2) % 4]), 600);
    rows.push([`il battito delle routine, ${n} individui`, luaBeat, tsBeat, 'per battito']);
    sb.close();
  }

  for (const n of [100, 200]) rows.push([`le coppie del calendario, ${n} adulti (${(n * (n - 1)) / 2} coppie)`, time(() => lua('pairs_of', n, 42), 6), time(() => pairsTs(n, 42), 60), 'per giorno']);

  // Where the budget of a call (2 million instructions, ADR-0105) stops the pairs.
  let ceiling = 0;
  for (let n = 200; n <= 1200; n += 50) {
    faults.length = 0;
    lua('pairs_of', n, 42);
    if (faults.length) break;
    ceiling = n;
  }

  console.log('| Che cosa | Lua nella sandbox (µs) | TypeScript (µs) | Lua / TS | Unità |');
  console.log('|---|---:|---:|---:|---|');
  for (const [what, l, t, unit] of rows) console.log(`| ${what} | ${fmt(l)} | ${t < 0.005 ? '< 0,01' : fmt(t)} | ${l / t >= 1000 ? '> 1000' : (l / t).toFixed(0)}× | ${unit} |`);
  console.log(`\nLe coppie del calendario stanno nel budget di una chiamata fino a ${ceiling} adulti (${(ceiling * (ceiling - 1)) / 2} coppie); oltre, il guasto è «${(faults[0] ?? '').replace(/^.*?: /, '')}».`);
  const beat200 = rows.find((r) => r[0].includes('200 individui'))!;
  console.log(`Un tick a 60 al secondo dura 16 667 µs: il battito di 200 individui in Lua ne è il ${((100 * beat200[1]) / 16667).toFixed(1).replace('.', ',')} %, una volta al secondo (in TypeScript il ${((100 * beat200[2]) / 16667).toFixed(2).replace('.', ',')} %).`);
  sandbox.close();
}

void main();
