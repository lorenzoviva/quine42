-- The proof of the Contract (T784, ADR-0439) for the sounds and the effects: nothing of the seed asks for them yet.
local M = {}

function M.probe()
  local out = {}
  local p = world.player_pos()
  local short = world.sound("forge-hammer", p.x, p.y)
  local whole = world.sound("sound-effect-forge-hammer", p.x, p.y)
  local none, why = world.sound("no-such-sound", p.x, p.y)
  out["world.sound"] = short == true and whole == true and none == false and why == "name"

  local plain = world.flash("spark", p.x, p.y)
  local said = world.flash("smoke", p.x, p.y, { color = "#808080", size = 1.5, seconds = 2, z = 0 })
  local bad, because = world.flash("fireworks", p.x, p.y)
  out["world.flash"] = plain == true and said == true and bad == false and because == "name"
  return out
end

return M
