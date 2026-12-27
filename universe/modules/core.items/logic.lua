-- Generic use of items, by category and effects (written by the Council in the packs).
local M = {}

local VERBI = { food = "Mangi", drink = "Bevi", medicine = "Usi", magic = "Assorbi" }

-- A need goes from 0 to 100.
local function need(v) return lib.clamp(v, 0, 100) end

function M.use(user, item)
  local d = items.def(item)
  if not d then return "Non sai cosa farne." end
  local verbo = VERBI[d.category]
  local e = d.effects or {}
  local n = ecs.get(user, "needs")
  -- An air tank (T446): whatever its category, what gives oxygen is breathed, where the world counts the breath (needs.oxygen).
  if not verbo and e.oxygen and n and n.oxygen then verbo = "Respiri" end
  if verbo then
    if n then
      n.hunger = need(n.hunger + (e.hunger or 0))
      n.thirst = need(n.thirst + (e.thirst or 0))
      n.energy = need(n.energy + (e.energy or 0))
      n.health = need(n.health + (e.health or 0))
      n.mana = need((n.mana or 0) + (e.mana or 0))
      if n.oxygen then n.oxygen = need(n.oxygen + (e.oxygen or 0)) end
    end
    inventory.remove(user, item, 1)
    return verbo .. ": " .. d.name .. "."
  end
  if d.category == "light" then
    local l = ecs.get(user, "light") or { lit = false }
    l.lit = not l.lit
    ecs.set(user, "light", l)
    return l.lit and ("Accendi: " .. d.name .. ".") or ("Spegni: " .. d.name .. ".")
  end
  if d.category == "clothing" then return "Indossi " .. d.name .. ". Ti sta come se fosse stato fatto per te." end
  return d.name .. ": non si usa così. Prova a impugnarlo (F) o a combinarlo."
end

return M
