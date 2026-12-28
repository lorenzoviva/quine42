// The modules of the tests of what one thing knows of itself (T856, ADR-0467): a lantern that burns its oil, a locker with a padlock, hands that do
// what they are asked with the functions of `inventory`, a thief of another module. Used by `cose-con-dati.test.ts` and by the suite of the
// vulnerabilities (`sicurezza/cose-con-dati.test.ts`).

import { bundledFiles } from '../src/kernel/bundle';
import type { Inventory, Slot } from '../src/kernel/inventory';
import { KEPT, type Keeps } from '../src/kernel/itemdata';
import type { Kernel } from '../src/kernel/kernel';
import type { FileMap } from '../src/kernel/types';
import { withModules, type TestModule } from './eventi';

export const LANTERN = 'item.lanterna-di-prova';
export const LOCKER = 'obj.armadietto-di-prova';
export const HANDS = 'prova.mani';
export const THIEF = 'prova.ladra';
export const BELT = 'prova.cintura';
/** An item of the seed that stacks. */
export const BREAD = 'item.pane';

const lantern = `local M = {}
local ITEM, TANK = "${LANTERN}", 100
local function burn(d)
  if not d.lit then return end
  d.oil = math.max(0, d.oil - (time - d.since))
  d.since = time
  if d.oil <= 0 then d.lit = false end
end
local function keep(id, slot, d) return inventory.set_data(id, slot, d, { bar = d.oil / TANK, word = d.lit and "accesa" or "spenta" }) end
local function glow(who, on)
  if not ecs.get(who, "player") then return end
  local st = ecs.get(who, "states") or {}
  st.lume = on and { light = 4 } or nil
  ecs.set(who, "states", st)
end
-- What is lit in the hands of somebody burns, and they have its light for as long as one does.
local function look(who)
  local any = false
  for _, s in ipairs(inventory.list(who)) do
    if s.item == ITEM and s.data and s.data.lit and not s.bag then
      burn(s.data)
      keep(who, s.slot, s.data)
      any = any or s.data.lit
    end
  end
  glow(who, any)
  if any then world.after(5, "burn", { thing = who }) end
end
function M.on_use(user, item, slot)
  local d = inventory.data(user, slot) or { oil = TANK }
  burn(d)
  d.lit = not d.lit and d.oil > 0
  d.since = time
  keep(user, slot, d)
  look(user)
  return d.lit and "Si accende." or "Si spegne."
end
function M.on_action(user, target, item, slot)
  local d = inventory.data(user, slot) or { oil = TANK }
  return "olio " .. math.floor(d.oil) .. " nel posto " .. math.floor(slot)
end
function M.on_event(name, e)
  if name == "timer" and e.data.thing then look(e.data.thing) end
  if name == "item:moved" then
    local log = world.store_get("log") or ""
    local d = inventory.data(e.to, e.slot)
    world.store_set("log", log .. (d and d.tag or "?") .. "@" .. tostring(e.slot) .. (e.bag and ("/" .. e.bag) or "") .. ";")
    if ecs.get(e.from, "player") then look(e.from) end
    if ecs.get(e.to, "player") then look(e.to) end
  end
end
return M`;

const locker = `local M = {}
function M.on_spawn(id)
  if world.store_get("open:" .. (world.origin(id) or "?")) == nil then world.lock(id) end
end
function M.on_act(id, user, action)
  if action == "unlock" then
    world.store_set("open:" .. (world.origin(id) or "?"), true)
    world.lock(id, false)
    return world.open(id) and "Lo sportello si apre." or "Non si apre."
  end
  if action == "try" then return world.open(id) and "Si apre." or "È chiuso." end
  world.store_set("open:" .. (world.origin(id) or "?"), nil)
  world.lock(id)
  return "Il lucchetto scatta."
end
return M`;

/** One function for each of the primitives, which gives back what came; the same code in the hands of who it is not for (`THIEF`). */
export const DOING = `local M = {}
function M.put(id, slot, data, show)
  local ok, why = inventory.set_data(id, slot, data, show)
  return ok and "ok" or why
end
function M.raw(id, slot, what)
  if what == "nan" then return M.put(id, slot, { v = 0 / 0 }) end
  if what == "function" then return M.put(id, slot, { v = print }) end
  if what == "deep" then return M.put(id, slot, { a = { b = { c = { d = 1 } } } }) end
  if what == "big" then return M.put(id, slot, { text = string.rep("x", 260) }) end
  if what == "text" then return M.put(id, slot, "olio") end
  if what == "list" then return M.put(id, slot, { 1, 2, 3 }) end
  if what == "empty" then return M.put(id, slot, {}) end
  if what == "nil" then return M.put(id, slot, nil) end
end
function M.data(id, slot) return inventory.data(id, slot) end
function M.list(id) return inventory.list(id) end
function M.move(from, slot, to, n) return inventory.move(from, slot, to, n) end
function M.add(id, item, n) return inventory.add(id, item, n) end
function M.remove(id, item, n) return inventory.remove(id, item, n) end
function M.count(id, item) return inventory.count(id, item) end
function M.lock(id, shut) return world.lock(id, shut) end
function M.locked(id) return world.locked(id) end
function M.open(id) return world.open(id) end
function M.burst(id, slot, n)
  local done = 0
  for i = 1, n do if inventory.set_data(id, slot, { n = i }) then done = done + 1 end end
  return done
end
-- Every way a place can be written from Lua without asking the kernel.
function M.forge(id, slot)
  local inv = ecs.get(id, "inventory") or ecs.get(id, "container").inv
  local s = inv.slots[slot]
  s.data = { oil = 999, tag = "falso" }
  s.show = { bar = 1, word = "falso" }
  if s.data then s.data.oil = 1000 end
  return s.item
end
function M.forge_whole(id)
  return ecs.set(id, "inventory", { slots = { { item = "${LANTERN}", count = 1, data = { oil = 999, tag = "falso" }, show = { word = "falso" } } }, equipped = 1 })
end
function M.forge_lying(x, y)
  return ecs.spawn({ pos = { x = x, y = y }, pickup = { item = "${LANTERN}", count = 1, data = { oil = 999, tag = "falso" }, show = { word = "falso" } } })
end
function M.unlock_by_hand(id)
  local box = ecs.get(id, "container")
  box.locked = false
  box.shut = false
  ecs.set(id, "container", { inv = box.inv, loot = "", filled = true })
  return world.locked(id)
end
return M`;

const manifestOf = (id: string, more: Record<string, unknown>): string => JSON.stringify({ id, name: id, version: '0.1.0', origin: 'agente', description: `${id}, di prova.`, logic: 'logic.lua', ...more });

/** A locker one sees open and shut: a box, and a door on its front that an action takes away and another puts back. */
const LOCKER_MODEL = `<sequence values="BPAL" size="16 16 32" origin="bottom">
  <color symbol="P" value="8a9099" name="lamiera"/>
  <color symbol="A" hidden="True" name="aria"/>
  <color symbol="L" value="6b7078" name="sportello"/>
  <box at="8 8 0" size="14 12 32" color="P"/>
  <box at="8 15 0" size="14 2 30" color="L"/>
  <action name="open" label="Apri lo sportello"><all><rule in="L" out="A"/></all></action>
  <action name="close" label="Chiudi lo sportello"><all><rule in="A" out="L"/></all></action>
</sequence>
`;

export function filesOf(base: FileMap = bundledFiles, more: Record<string, TestModule> = {}): FileMap {
  const index = JSON.parse(base['models/index.json']);
  index['prova-armadietto'] = { class: 'furniture', name: 'Armadietto di prova' };
  return {
    ...withModules(base, {
      [HANDS]: { logic: DOING },
      [THIEF]: { logic: DOING },
      [BELT]: { ui: { id: 'belt', title: 'Cintura', elements: [{ type: 'slot', id: 'hook', label: 'Gancio', accepts: ['luce'] }] }, logic: 'return {}' },
      ...more,
    }),
    'models/index.json': JSON.stringify(index, null, 1),
    'models/prova-armadietto.xml': LOCKER_MODEL,
    [`modules/${LANTERN}/manifest.json`]: manifestOf(LANTERN, {
      name: 'Lanterna di prova',
      kind: 'item',
      tags: ['luce'],
      events: ['timer', 'item:moved'],
      appearance: { glyph: 'l', color: '#ffcc66' },
      item: { stackable: false, maxStack: 1, weight: 1, equippable: true },
    }),
    [`modules/${LANTERN}/logic.lua`]: lantern,
    [`modules/${LOCKER}/manifest.json`]: manifestOf(LOCKER, {
      name: 'Armadietto di prova',
      kind: 'entity',
      takeable: true,
      appearance: { model: 'prova-armadietto', glyph: 'A', color: '#99aabb', class: 'furniture' },
      physics: { solid: true, radius: 0.35, pushable: false, mass: 20, friction: 0.7, speed: 0 },
      container: { size: 4, loot: 'comune' },
      actions: [{ id: 'unlock', label: 'Apri il lucchetto' }, { id: 'force', label: 'Forza il lucchetto', requires: 'coltello' }, { id: 'try', label: 'Prova lo sportello' }, { id: 'shut', label: 'Chiudi col lucchetto' }],
    }),
    [`modules/${LOCKER}/logic.lua`]: locker,
  };
}

/** What Lua gave back, from the hands or from the thief. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const lua = (k: Kernel, fn: string, ...args: unknown[]): any => k.runModule(HANDS, fn, ...args).value;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const thief = (k: Kernel, fn: string, ...args: unknown[]): any => k.runModule(THIEF, fn, ...args).value;

type HostFns = Record<string, (...a: unknown[]) => unknown>;

/** Runs with the kernel taking the calls of the Host for a module's. */
export function withModule(k: Kernel, id: string, f: (host: HostFns) => unknown): unknown {
  const inside = k as unknown as { sandbox: { host: HostFns }; luaModule?: string };
  const was = inside.luaModule;
  inside.luaModule = id;
  try {
    return f(inside.sandbox.host);
  } finally {
    inside.luaModule = was;
  }
}

/** The lantern's own module writes, which alone may: `true`, or why not. */
export const asLantern = (k: Kernel, id: number, slot: number | undefined, data: unknown, show?: unknown): string => String(withModule(k, LANTERN, (h) => h.inv_set_data(id, slot, data, show)));

const must = (got: unknown, want: unknown): void => {
  if (got !== want) throw new Error(`${String(got)} invece di ${String(want)}`);
};

/** A lantern in the bag of the wanderer acting, with a tag and so much oil; its place (from 0). */
export function lanternWith(k: Kernel, tag: string, oil = 40): number {
  must(k.give(LANTERN, 1), 1);
  const i = k.inventory().slots.findIndex((s) => s?.item === LANTERN && !s[KEPT]);
  must(asLantern(k, k.wandererEntity, i + 1, { oil, tag }, { bar: oil / 100, word: 'spenta' }), 'true');
  return i;
}

export const placeOfTag = (inv: Inventory, tag: string): number => inv.slots.findIndex((s) => s?.[KEPT]?.data.tag === tag);

/** Every place of the world that has the thing with that tag: a bag, a chest, the ground, a slot of a panel. */
export function whereIs(k: Kernel, tag: string): string[] {
  const out: string[] = [];
  const has = (s: Keeps | null | undefined) => s?.[KEPT]?.data.tag === tag;
  const walk = (inv: Inventory | undefined, name: string): void =>
    inv?.slots?.forEach((s, i) => {
      if (has(s)) out.push(`${name}:${i + 1}`);
      if (s?.inv) walk(s.inv, `${name}:${i + 1}/`);
    });
  for (const id of k.ecs.query('inventory')) walk(k.ecs.get(id, 'inventory'), `e${id}`);
  for (const id of k.ecs.query('container')) walk(k.ecs.get(id, 'container').inv, `e${id}`);
  for (const id of k.ecs.query('pickup')) {
    if (has(k.ecs.get(id, 'pickup'))) out.push(`e${id}`);
    walk(k.ecs.get(id, 'pickup').inv, `e${id}/`);
  }
  for (const id of k.ecs.query('slots'))
    for (const [p, of] of Object.entries(k.ecs.get(id, 'slots') as Record<string, Record<string, Slot | null>>)) for (const [n, s] of Object.entries(of ?? {})) if (has(s)) out.push(`e${id}:${p}.${n}`);
  return out;
}
