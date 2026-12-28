// The modules of the tests of `world.after` (T854, ADR-0465): one that asks to be called back and keeps what it hears, a lamp that goes out by
// itself. Used by `richiami.test.ts` and by the suite of the vulnerabilities (`sicurezza/richiami.test.ts`, V-087).

import { bundledFiles } from '../src/kernel/bundle';
import type { Kernel } from '../src/kernel/kernel';
import type { FileMap } from '../src/kernel/types';
import { DT, singleton, withModules, type TestModule } from './eventi';

export { DT };

export const CALLER = 'prova.richiama';
export const LAMP = 'obj.lampada-di-prova';

/** Asks with what it is given, says why not; hears its timers in a line each. `chain`: from what it hears it asks for the next, so many seconds on. */
export const CALLING: TestModule = {
  order: 61,
  events: ['timer'],
  singleton: { sentito: { log: '', n: 0, as: 0, thing: '', who: '', chain: 0, asked: '', at: 0, extra: '' } },
  logic: `local M = {}
local function state() return ecs.get(ecs.first("sentito"), "sentito") end
local function ask(seconds, name, data)
  local t, why = world.after(seconds, name, data)
  return t or ("nil:" .. tostring(why))
end
function M.ask(seconds, name, data) return ask(seconds, name, data) end
function M.burst(n, seconds)
  local out = {}
  for i = 1, n do out[i] = ask(seconds, "burst", { i = i }) end
  return table.concat(out, ";")
end
function M.raw(what)
  if what == "nan" then return ask(0 / 0, "a") end
  if what == "inf" then return ask(math.huge, "a") end
  if what == "text" then return ask("dieci", "a") end
  if what == "name" then return ask(5, "Un nome, con spazi") end
  if what == "noname" then return ask(5) end
  if what == "long" then return ask(5, string.rep("a", 41)) end
  if what == "number" then return ask(5, "a", 7) end
  if what == "nan in" then return ask(5, "a", { v = 0 / 0 }) end
  if what == "deep" then return ask(5, "a", { a = { b = { c = { d = 1 } } } }) end
  if what == "big" then return ask(5, "a", { text = string.rep("x", 600) }) end
  if what == "far" then return ask(8 * world.nature().day, "a") end
  if what == "past" then return ask(-3, "a") end
end
function M.on_use(user, item) return ask(2, "used", { thing = user, item = item }) end
function M.cancel(ticket) return world.after_cancel(ticket) end
function M.on_event(name, d)
  local s = state()
  if name ~= "timer" then s.log = s.log .. "!" .. name .. ";" return end
  s.n = s.n + 1
  s.log = s.log .. d.name .. "=" .. tostring(d.data.v) .. ";"
  s.as, s.thing, s.who, s.at = world.player(), tostring(d.data.thing), tostring(d.who), d.time
  if s.extra == "ask" then s.asked = tostring((council.ask("say", { who = world.player() }))) end
  if s.chain > 0 then ask(s.chain, "again", d.data) end
end
return M`,
};

/** A lamp one lights, and that goes out by itself: what the reference shows. */
export const LAMP_FILES: FileMap = {
  [`modules/${LAMP}/manifest.json`]: JSON.stringify({ id: LAMP, name: 'Lampada di prova', kind: 'entity', version: '0.1.0', origin: 'agente', description: 'Una lampada.', logic: 'logic.lua', events: ['timer'], appearance: { glyph: 'l', color: '#ffcc88', look: 'una lampada', class: 'object' }, physics: { solid: false, radius: 0.3 }, components: { light: { radius: 3, lit: false } }, actions: [{ id: 'light', label: 'Accendi' }] }, null, 1),
  [`modules/${LAMP}/logic.lua`]: `local M = {}
function M.on_act(id, user, action)
  ecs.get(id, "light").lit = true
  world.after(60, "out", { thing = id })
  return "Si accende."
end
function M.on_event(name, data)
  if name == "timer" and data.name == "out" and data.data.thing then
    ecs.get(data.data.thing, "light").lit = false
    world.say("La lampada si spegne.")
  end
end
return M
`,
};

export const filesOf = (more: Record<string, TestModule> = {}, base: FileMap = bundledFiles): FileMap => ({ ...withModules(base, { [CALLER]: CALLING, ...more }), ...LAMP_FILES });
export const heard = (k: Kernel) => singleton(k, 'sentito');
export const ask = (k: Kernel, seconds: unknown, name?: unknown, data?: unknown): string => String(k.runModule(CALLER, 'ask', seconds, name, data).value);
/** So many seconds of the world, a tick of `dt` each step. */
export const pass = (k: Kernel, seconds: number, dt = 1 / 20): void => {
  const end = k.time + seconds;
  while (k.time < end - 1e-9) k.tick(dt);
};
/** The timers of the tests alone: the seed's own modules have theirs. */
export const mine = (k: Kernel, by = CALLER): number => k.timers.count(by);
export const faultsOf = (k: Kernel): string[] => k.faults.list().map((f) => f.key).filter((x) => x.startsWith('module:') || x.startsWith('events:') || x.startsWith('kernel:'));
