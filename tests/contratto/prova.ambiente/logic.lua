-- The proof of the Contract (T774, ADR-0427) for the hour and the ambience: the day the kernel counts, its light, and what a module asks of the
-- land around the wanderer, changes and takes back. No module of the seed asks for a weather yet.
local M = {}

function M.probe()
  local out = {}
  local d = world.day()
  local phases = { morning = true, day = true, evening = true, night = true }
  out["world.day"] = d.day >= 0 and phases[d.phase] == true and d.seconds >= 0 and d.seconds < d.length and d.length == world.nature().day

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
