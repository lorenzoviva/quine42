-- The proof of the Contract (T784, ADR-0439) for the effects: nothing of the seed asks for them yet (a sound does, the rain of `sys.weather`).
local M = {}

function M.probe()
  local out = {}
  local p = world.player_pos()
  local plain = world.flash("spark", p.x, p.y)
  local said = world.flash("smoke", p.x, p.y, { color = "#808080", size = 1.5, seconds = 2, z = 0 })
  local bad, because = world.flash("fireworks", p.x, p.y)
  out["world.flash"] = plain == true and said == true and bad == false and because == "name"
  return out
end

return M
