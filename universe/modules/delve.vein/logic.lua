-- Vein of ore: three pieces of ore, then it is spent; the rock gives again after a while (the state is its component).
local M = {}

local RICRESCE = 600

function M.on_act(id, user, action)
  if action ~= "dig" then return nil end
  local v = ecs.get(id, "vein") or { left = 3, at = 0 }
  if v.left <= 0 and time - (v.at or 0) >= RICRESCE then v.left = 3 end
  if v.left <= 0 then
    ecs.set(id, "vein", v)
    return "La vena è esausta: la roccia qui non dà altro, per ora."
  end
  v.left = v.left - 1
  v.at = time
  ecs.set(id, "vein", v)
  local ore = items.find("Minerale grezzo")
  if ore then inventory.add(user, ore, 1) end
  if v.left == 0 then return "Stacchi l'ultimo pezzo buono: la vena si assottiglia nella roccia." end
  return "Il piccone morde la roccia: ne cade un pezzo di minerale."
end

return M
