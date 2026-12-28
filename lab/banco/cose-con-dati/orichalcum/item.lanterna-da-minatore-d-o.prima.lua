-- Brass miner's lantern: toggled from the inventory; while lit it gives the wanderer
-- a state with light, and the oil burns down by the seconds of the world.
local M = {}

local COMP = "lanterna_minatore"
local STATE = "lanterna_minatore"
local OIL_NAMES = { "Olio da lanterna", "Olio per lanterne", "Olio di lampada", "Olio" }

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

function M.on_use(user, item)
  local lamp = ecs.get(user, COMP)
  if not lamp then
    lamp = { lit = false, fuel = full_tank(), since = 0 }
  end
  lamp.fuel = tonumber(lamp.fuel) or 0

  local burnt_out = false
  if lamp.lit then
    local burned = time - (tonumber(lamp.since) or time)
    lamp.fuel = math.max(0, lamp.fuel - burned)
    lamp.lit = false
    set_light(user, false)
    if lamp.fuel > 0 then
      ecs.set(user, COMP, lamp)
      return "Abbassi lo stoppino e la fiammella muore dietro la reticella. L'ottone resta tiepido; " .. describe(lamp.fuel) .. "."
    end
    burnt_out = true
  end

  -- Lighting it.
  local p = world.player_pos()
  if p and world.air_at(p.x, p.y) == false then
    ecs.set(user, COMP, lamp)
    return "Lo stoppino non prende: qui non c'è aria che tenga viva una fiamma."
  end

  local refilled = false
  if lamp.fuel <= 1 then
    if try_refill(user) then
      lamp.fuel = full_tank()
      refilled = true
    else
      lamp.fuel = 0
      ecs.set(user, COMP, lamp)
      if burnt_out then
        return "La fiammella si era già spenta da sola: il serbatoio è asciutto. Serve un goccio d'olio."
      end
      return "Giri la rotella, ma lo stoppino è secco: nel serbatoio non c'è più olio."
    end
  end

  lamp.lit = true
  lamp.since = time
  set_light(user, true, lamp.fuel)
  ecs.set(user, COMP, lamp)

  if refilled then
    return "Versi l'olio nel serbatoio, accendi lo stoppino e una luce calda e ferma si allarga attorno a te dal vetro verdastro."
  end
  return "Appendi la lanterna alla cintura e accendi: un cerchio di luce calda si apre attorno a te. Ora " .. describe(lamp.fuel) .. "."
end

return M
