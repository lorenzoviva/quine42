-- The proof of the Contract (T774, ADR-0427) for daylight and ambience: `world.day` is called by the seed (`world.precinct-service`, T781).
local M = {}

function M.probe()
  local out = {}
  local p = world.player_pos()
  local light = world.daylight(p.x, p.y)
  out["world.daylight"] = light >= 0 and light <= 1 and light == world.daylight()

  local here = { x = p.x, y = p.y, seconds = 60 }
  local ok = world.ambient_set("sky", "storm", here)
  local ground = world.ambient_set("ground", "#eef4fa", { x = p.x, y = p.y, tiles = world.tile(p.x, p.y), amount = 0.5 })
  local none, why = world.ambient_set("sky", "green", here)
  local bad = world.ambient_set(7, "storm", here)
  local back = world.ambient_set("sky", nil, here) and world.ambient_set("ground", nil, here)
  out["world.ambient_set"] = ok == true and ground == true and none == false and type(why) == "string" and bad == false and back == true
  return out
end

return M
