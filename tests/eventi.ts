// The modules of the tests of the events the modules hear (T773, ADR-0421): a voice that says, ears that listen, a chronicler of what the
// kernel says. Used by `eventi.test.ts` and by the suite of the vulnerabilities (`sicurezza/eventi.test.ts`).

import { bundledFiles } from '../src/kernel/bundle';
import { KERNEL_EVENTS } from '../src/kernel/contract';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';

export const DT = 1 / 60;

export interface TestModule {
  /** `system` unless said. */
  kind?: string;
  order?: number;
  events?: string[];
  singleton?: Record<string, unknown>;
  /** Its panel, or its panels (T782). */
  ui?: unknown;
  logic: string;
}

/** The files of a universe with these modules beside what it has. */
export function withModules(files: FileMap, modules: Record<string, TestModule>): FileMap {
  const out = { ...files };
  for (const [id, m] of Object.entries(modules)) {
    const manifest = { id, name: id, kind: m.kind ?? 'system', logic: 'logic.lua', order: m.order ?? 60, ...(m.events ? { events: m.events } : {}), ...(m.singleton ? { singleton: m.singleton } : {}), ...(m.ui ? { ui: m.ui } : {}) };
    out[`modules/${id}/manifest.json`] = JSON.stringify(manifest, null, 1);
    out[`modules/${id}/logic.lua`] = m.logic;
  }
  return out;
}

/** The seed in a multiplayer game. */
export function manyPlayers(files: FileMap = bundledFiles): FileMap {
  const cfg = JSON.parse(files['universe.json']);
  return { ...files, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2) };
}

/** Says three events, and gives back what the ear had heard when it had said them: nothing, since no event is heard inside the call that says it. */
export const VOICE: TestModule = {
  order: 61,
  singleton: { voce: { say: 0 } },
  logic: `local M = {}
function M.shout(tag)
  local a = bus.emit("alarm", { n = 1, tag = tag })
  local b = bus.emit("alarm", { n = 2, tag = tag })
  local c = bus.emit("bell", { n = 3, tag = tag })
  local ear = ecs.get(ecs.first("orecchio"), "orecchio")
  return { taken = a and b and c, heard = ear.log }
end
function M.on_use(user, item)
  bus.emit("alarm", { n = 5, who = user })
  return nil
end
function M.update(dt)
  local v = ecs.get(ecs.first("voce"), "voce")
  if v.say > 0 then
    v.say = v.say - 1
    bus.emit("alarm", { n = 7 })
  end
end
return M`,
};

/** Hears `alarm` and `bell`: keeps their order, what `data` is, and changes its copy. */
export const EAR: TestModule = {
  order: 62,
  events: ['lua:alarm', 'lua:bell'],
  singleton: { orecchio: { log: '', kind: '', keys: '', as: 0, at: 0 } },
  logic: `local M = {}
function M.on_event(name, data)
  local e = ecs.get(ecs.first("orecchio"), "orecchio")
  e.log = e.log .. name .. "=" .. tostring(data.n) .. ";"
  e.kind = type(data)
  local keys = {}
  for k in pairs(data) do keys[#keys + 1] = k end
  table.sort(keys)
  e.keys = table.concat(keys, ",")
  e.as = world.player()
  e.at = time
  data.n = 99
end
return M`,
};

/** A second listener of `alarm`, after the ear: what it reads is what was said, not what the ear wrote in its own copy. */
export const ECHO: TestModule = {
  order: 63,
  events: ['lua:alarm'],
  singleton: { eco: { seen: '' } },
  logic: `local M = {}
function M.on_event(name, data)
  local e = ecs.get(ecs.first("eco"), "eco")
  e.seen = e.seen .. tostring(data.n) .. ";"
end
return M`,
};

/** Hears everything the kernel says: the order of the events, and the last data of each, with the body it was heard as. */
export const CHRONICLER: TestModule = {
  order: 64,
  events: [...KERNEL_EVENTS],
  singleton: { cronista: { order: '', count: 0 } },
  logic: `local M = {}
function M.on_event(name, data)
  local id = ecs.first("cronista")
  local c = ecs.get(id, "cronista")
  c.count = c.count + 1
  c.order = c.order .. name .. ";"
  data.heard_as = world.player()
  ecs.set(id, "last " .. name, data)
end
return M`,
};

/** Tells who caused an `alarm` that it was heard: `world.say` inside an event. */
export const CRIER: TestModule = {
  order: 65,
  events: ['lua:alarm'],
  logic: `local M = {}
function M.on_event(name, data)
  world.say("Sentito: " .. tostring(data.n))
end
return M`,
};

export async function bootWith(modules: Record<string, TestModule>, files: FileMap = bundledFiles, opts: { develop?: boolean } = {}): Promise<Kernel> {
  const k = await Kernel.boot({ files: withModules(files, modules), store: memoryStore(), ai: new MockAiModels() });
  if (opts.develop) {
    for (let i = 0; i < 200 && k.chunks.get('0,0')?.stage !== 'planned'; i++) {
      k.tick(DT);
      await new Promise((r) => setTimeout(r, 15));
    }
  }
  return k;
}

/** A component of the singleton of a module of the tests. */
export function singleton<T = Record<string, any>>(k: Kernel, name: string): T {
  return k.ecs.get(k.ecs.query(name)[0], name) as T;
}

/** The last data the chronicler heard of an event. */
export function lastHeard(k: Kernel, event: string): Record<string, any> | undefined {
  return k.ecs.get(k.ecs.query('cronista')[0], `last ${event}`) as Record<string, any> | undefined;
}

/** The body of the wanderer who acts by default. */
export const bodyOf = (k: Kernel, id = 'me'): number => k.wandererAt(id)!.entity;
