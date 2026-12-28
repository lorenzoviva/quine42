-- Locker: a padlocked steel locker. Opens with the padlock key, or by forcing it with a screwdriver.
-- State per placed locker is kept in the store under its origin; spawned ones keep it in the 'locker' component.
-- The padlock is a real lock of the container (world.lock): nobody opens it from the menu while it is shut.
-- It cannot be carried away while it is padlocked: if it is lifted locked, it is put back where it stood.
local M = {}

local KEY_ITEM = "chiave del lucchetto"
local TOOL_ITEM = "cacciavite"

local function has_item(user, name)
  local it = items.find(name)
  if not it then return false end
  return inventory.count(user, it) > 0
end

local function module_name(id)
  local m = ecs.get(id, "module")
  if type(m) == "string" then return m end
  if type(m) == "table" then return m.id or m.name or m[1] end
  return nil
end

local function load_state(id)
  local o = world.origin(id)
  if o then
    local all = world.store_get("lockers") or {}
    local r = all[o]
    if not r then r = { locked = true, forced = false } end
    return r
  end
  local c = ecs.get(id, "locker")
  if not c then
    c = { locked = true, forced = false }
    ecs.set(id, "locker", c)
  end
  return { locked = c.locked, forced = c.forced }
end

local function save_state(id, r)
  local p = ecs.get(id, "pos")
  if p then r.x = p.x; r.y = p.y end
  local o = world.origin(id)
  if o then
    local all = world.store_get("lockers") or {}
    all[o] = { locked = r.locked and true or false, forced = r.forced and true or false, x = r.x, y = r.y }
    world.store_set("lockers", all)
  end
  ecs.set(id, "locker", { locked = r.locked and true or false, forced = r.forced and true or false })
  world.lock(id, r.locked and true or false)
end

function M.on_spawn(id)
  if not ecs.get(id, "container") then
    world.make_container(id, 6, "comune")
  end
  local mn = module_name(id)
  if mn and world.store_get("modname") ~= mn then
    world.store_set("modname", mn)
  end
  local o = world.origin(id)
  if o then
    local all = world.store_get("lockers") or {}
    local r = all[o]
    if not r then
      save_state(id, { locked = true, forced = false })
    else
      ecs.set(id, "locker", { locked = r.locked, forced = r.forced })
      world.lock(id, r.locked and true or false)
    end
  else
    local c = ecs.get(id, "locker") or { locked = true, forced = false }
    world.lock(id, c.locked and true or false)
  end
end

function M.on_act(id, user, action)
  local r = load_state(id)
  if action == "open" then
    if not r.locked then
      save_state(id, r)
      world.open(id)
      return "Lo sportello di lamiera si apre con un cigolio."
    end
    if not has_item(user, KEY_ITEM) then
      return "Il lucchetto d'ottone è chiuso: senza la sua chiave non si apre."
    end
    r.locked = false
    save_state(id, r)
    world.open(id)
    return "La chiavetta gira, il lucchetto scatta e lo sportello si apre."
  elseif action == "force_open" then
    if not r.locked then
      save_state(id, r)
      world.open(id)
      return "Non serve forzare: il lucchetto è già aperto."
    end
    if not has_item(user, TOOL_ITEM) then
      return "Ci vorrebbe un cacciavite per far leva sul lucchetto."
    end
    r.locked = false
    r.forced = true
    save_state(id, r)
    world.open(id)
    return "Fai leva col cacciavite: l'occhiello si piega con uno schiocco e lo sportello cede. Al deposito direbbero che ti aspetta un mese di tram sbagliati."
  elseif action == "close" then
    if r.forced then
      return "Il lucchetto è piegato e non chiude più: lo sportello resta solo accostato."
    end
    if r.locked then
      return "Il lucchetto è già chiuso."
    end
    r.locked = true
    save_state(id, r)
    return "Accosti lo sportello e fai scattare il lucchetto d'ottone."
  end
  return nil
end

local function nearest_record(all, x, y, radius)
  local best, bestd = nil, radius * radius
  for o, r in pairs(all) do
    if type(r) == "table" and r.x and r.y then
      local dx, dy = r.x - x, r.y - y
      local d = dx * dx + dy * dy
      if d <= bestd then best, bestd = o, d end
    end
  end
  return best
end

function M.on_event(name, data)
  local mn = world.store_get("modname")
  if not mn or not data then return end
  local thing = "thing:" .. mn
  if data.item ~= thing then return end
  if name == "item:taken" then
    if not data.x or not data.y then return end
    local all = world.store_get("lockers") or {}
    local o = nearest_record(all, data.x, data.y, 2.5)
    if not o then return end
    local r = all[o]
    all[o] = nil
    if not r.locked then
      world.store_set("lockers", all)
      return
    end
    local who = data.who or world.player()
    local n = inventory.remove(who, thing, 1)
    if n and n > 0 then
      local nid = world.place(mn, r.x, r.y, {})
      if nid then
        world.store_set("lockers", all)
        local no = world.origin(nid)
        if no then
          local all2 = world.store_get("lockers") or {}
          all2[no] = { locked = true, forced = false, x = r.x, y = r.y }
          world.store_set("lockers", all2)
        end
        ecs.set(nid, "locker", { locked = true, forced = false })
        world.lock(nid, true)
        world.say("L'armadietto è chiuso col lucchetto e dentro qualcosa sbatte: così pieno non te lo carichi in spalla. Lo rimetti giù dov'era.")
      else
        inventory.add(who, thing, 1)
        all[o] = r
        world.store_set("lockers", all)
      end
    end
  elseif name == "item:dropped" then
    if data.target then
      local o = world.origin(data.target)
      if o then
        local all = world.store_get("lockers") or {}
        local p = ecs.get(data.target, "pos") or {}
        all[o] = { locked = false, forced = false, x = p.x or data.x, y = p.y or data.y }
        world.store_set("lockers", all)
        ecs.set(data.target, "locker", { locked = false, forced = false })
        world.lock(data.target, false)
      end
    end
  end
end

return M
