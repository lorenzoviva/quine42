-- The proof of the Contract (T783, ADR-0433) for what one presses, where one points and what a line meets: nobody pressed anything here and nobody
-- holds a thing that aims, so the aim is some tiles ahead of the face. A line is cast by the seed (`sys.weather`).
local M = {}

local function near(a, b) return math.abs(a - b) < 0.001 end

function M.probe()
  local out = {}
  local me = world.player()
  local p = world.player_pos()

  out["input.pressed"] = input.pressed("use") == false and input.pressed("up", me) == false and input.pressed("a key nobody has", me) == false
  local a = input.aim(me)
  local ahead = math.sqrt((a.x - p.x) ^ 2 + (a.y - p.y) ^ 2)
  local mine = input.aim()
  out["input.aim"] = near(ahead, 3) and near(a.dx ^ 2 + a.dy ^ 2, 1) and near(a.x, p.x + a.dx * 3) and mine.x == a.x and input.aim(-1) == nil

  -- One sees where one stands, and nothing farther than the kernel looks; what is no point is not seen.
  out["world.los"] = world.los(p.x, p.y, p.x, p.y) == true and world.los(p.x, p.y, p.x + 400, p.y) == false and world.los("x", p.y, p.x, p.y) == false
  return out
end

return M
