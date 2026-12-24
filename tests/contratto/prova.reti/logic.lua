-- The proof of the Contract (T771, ADR-0417) for the nets of the world: reads of the loaded places as copies, an ask the kernel keeps or
-- refuses with its reason. `net_at`, `net_near`, `net_route` and `net_ride` are called by the seed (`world.precinct-service`, T781).
local M = {}

local function list(v) return type(v) == "table" or type(v) == "userdata" end

function M.probe()
  local out = {}
  local p = world.player_pos()

  out["world.net_spots"] = list(world.net_spots(p.x, p.y, 8)) and #world.net_spots(p.x, p.y, "far") == 0
  local b = world.border(0, 0, 0)
  out["world.border"] = (b == nil or type(b.size) == "number") and world.border(0, 0, 2) == nil
  local id, why = world.net_ask("net.that-is-not", { x = 0, y = 0 }, { x = 1, y = 0 })
  local none, said = world.net_ask(7, { x = 0, y = 0 }, { x = 1, y = 0 })
  out["world.net_ask"] = id == nil and type(why) == "string" and none == nil and said == "net"
  return out
end

return M
