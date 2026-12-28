-- Brass miner's lantern: toggled from the inventory; while lit it gives the wanderer
-- a state with light, and the oil burns down by the seconds of the world.
-- The oil of each lantern lives on the lantern itself (inventory.set_data).
local M = {}

local ITEM = "item.lanterna-da-minatore-d-o"
local COMP = "lanterna_minatore" -- legacy: oil once kept on the wanderer
local STATE = "lanterna_minatore"
local OIL_NAMES = { "Olio da lanterna", "Olio per lanterne", "Olio di lampada", "Olio" }
local TICK = 60

-- A full tank lasts about one night of this world.
local function full_tank()
  local d = world.day()
  local len = (d and d.length) or 1200
  return len * 0.35
end

local function set_light(user, on, seconds)
  local st = ecs.get(user, "states") or {}
  if on then
    st[STATE] = { speed = 1, weight = 0, light = 3, expires = time + seconds }
  else
    st[STATE] = nil
  end
  ecs.set(user, "states", st)
end

local function try_refill(user)
  for _, name in ipairs(OIL_NAMES) do
    local oil = items.find(name)
    if oil and inventory.count(user, oil) > 0 then
      if inventory.remove(user, oil, 1) > 0 then
        return true
      end
    end
  end
  return false
end

local function describe(fuel)
  local f = fuel / full_tank()
  if f > 0.75 then return "il serbatoio è quasi pieno" end
  if f > 0.4 then return "nel serbatoio c'è ancora olio per un bel pezzo" end
  if f > 0.15 then return "l'olio comincia a scarseggiare" end
  return "resta appena un velo d'olio sul fondo"
end

-- Burn the oil spent since the last write.
local function burn(lamp)
  lamp.fuel = tonumber(lamp.fuel) or 0
  if lamp.lit then
    local burned = time - (tonumber(lamp.since) or time)
    lamp.fuel = math.max(0, lamp.fuel - burned)
    lamp.since = time
  end
end

local function write(owner, slot, lamp)
  return inventory.set_data(owner, slot, lamp, {
    bar = lib.clamp((tonumber(lamp.fuel) or 0) / full_tank(), 0, 1),
    word = lamp.lit and "accesa" or "spenta"
  })
end

local function read(user, slot)
  local lamp = slot and inventory.data(user, slot)
  if not lamp then
    local old = ecs.get(user, COMP)
    if old then
      lamp = { lit = old.lit and true or false, fuel = tonumber(old.fuel) or 0, since = tonumber(old.since) or time }
      ecs.set(user, COMP, nil)
    else
      lamp = { lit = false, fuel = full_tank(), since = 0 }
    end
  end
  return lamp
end

-- Go through what a body carries: burn every lit lantern, keep the light while one burns.
local function check(owner)
  local best = 0
  for _, e in ipairs(inventory.list(owner) or {}) do
    if e.item == ITEM and e.data and e.data.lit then
      local lamp = e.data
      burn(lamp)
      if lamp.fuel <= 0 then
        lamp.lit = false
        world.speak(owner, "La fiammella della lanterna trema e si spegne.")
      elseif lamp.fuel > best then
        best = lamp.fuel
      end
      write(owner, e.slot, lamp)
    end
  end
  if best > 0 then
    set_light(owner, true, best)
    world.after(math.max(1, math.min(TICK, best)), "burn", { thing = owner })
  else
    set_light(owner, false)
  end
end

function M.on_use(user, item, slot)
  local lamp = read(user, slot)
  burn(lamp)

  local burnt_out = false
  if lamp.lit then
    lamp.lit = false
    if lamp.fuel > 0 then
      write(user, slot, lamp)
      check(user)
      return "Abbassi lo stoppino e la fiammella muore dietro la reticella. L'ottone resta tiepido; " .. describe(lamp.fuel) .. "."
    end
    burnt_out = true
  end

  -- Lighting it.
  local p = world.player_pos()
  if p and world.air_at(p.x, p.y) == false then
    write(user, slot, lamp)
    check(user)
    return "Lo stoppino non prende: qui non c'è aria che tenga viva una fiamma."
  end

  local refilled = false
  if lamp.fuel <= 1 then
    if try_refill(user) then
      lamp.fuel = full_tank()
      refilled = true
    else
      lamp.fuel = 0
      write(user, slot, lamp)
      check(user)
      if burnt_out then
        return "La fiammella si era già spenta da sola: il serbatoio è asciutto. Serve un goccio d'olio."
      end
      return "Giri la rotella, ma lo stoppino è secco: nel serbatoio non c'è più olio."
    end
  end

  lamp.lit = true
  lamp.since = time
  write(user, slot, lamp)
  check(user)

  if refilled then
    return "Versi l'olio nel serbatoio, accendi lo stoppino e una luce calda e ferma si allarga attorno a te dal vetro verdastro."
  end
  return "Appendi la lanterna alla cintura e accendi: un cerchio di luce calda si apre attorno a te. Ora " .. describe(lamp.fuel) .. "."
end

function M.on_event(name, data)
  if name == "timer" and data.name == "burn" then
    local owner = data.data and data.data.thing
    if owner then check(owner) end
  elseif name == "item:moved" then
    if data.item ~= ITEM then return end
    -- A lantern put down or stored goes out; the light stays with who has it.
    if data.to and data.slot and not data.bag then
      local lamp = inventory.data(data.to, data.slot)
      if lamp and lamp.lit and not ecs.get(data.to, "player") then
        burn(lamp)
        lamp.lit = false
        write(data.to, data.slot, lamp)
      end
    elseif data.to and not data.slot then
      local lamp = inventory.data(data.to)
      if lamp and lamp.lit then
        burn(lamp)
        lamp.lit = false
        write(data.to, nil, lamp)
      end
    end
    if data.from and ecs.get(data.from, "player") then check(data.from) end
    if data.to and ecs.get(data.to, "player") then check(data.to) end
  end
end

return M
