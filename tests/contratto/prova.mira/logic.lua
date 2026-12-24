-- The proof of the Contract (T783, ADR-0433) for what one presses, where one points and what a line meets: nobody pressed anything here and nobody
-- holds a thing that aims, so the aim is some tiles ahead of the face. No module of the seed shoots yet.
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

  -- A line and the sight of its end say the same: where it stops one sees, and past what stops it one does not.
  local c = world.cast(p.x, p.y, a.dx, a.dy, 8)
  local short = c.d <= 8 and near(c.x, p.x + a.dx * c.d) and near(c.y, p.y + a.dy * c.d) and world.los(p.x, p.y, c.x, c.y) == true
  local kinds = { ground = true, thing = true, edge = true }
  local stopped = (c.hit == nil and near(c.d, 8)) or (kinds[c.hit] == true and c.d < 8)
  out["world.cast"] = short and stopped and (c.hit ~= "thing" or type(c.id) == "number")
    and world.cast(p.x, p.y, 0, 0, 8) == nil and world.cast(p.x, p.y, 1, 0, -1) == nil and world.cast(p.x, p.y, 1, 0, 8, "a tag") == nil
  return out
end

return M
