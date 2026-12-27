-- The proof of the Contract (T774, ADR-0427) for daylight: `world.day` and `world.ambient_set` are called by the seed (`sys.weather`, T813).
local M = {}

function M.probe()
  local out = {}
  local p = world.player_pos()
  local light = world.daylight(p.x, p.y)
  out["world.daylight"] = light >= 0 and light <= 1 and light == world.daylight()
  return out
end

return M
