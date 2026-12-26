-- Following: the character makes the decision while talking (mind.mode = "follow"), here it is carried out.
local M = {}

function M.update(dt)
  local target = world.player_pos()
  -- Only the mind of everyone (T819): their place and their body are asked of who follows, one in a town.
  ecs.each("mind", function(id, mind)
    if mind.mode ~= "follow" then return end
    local p, b = ecs.get(id, "pos"), ecs.get(id, "body")
    if not p or not b then return end
    local dx, dy = target.x - p.x, target.y - p.y
    local d = math.sqrt(dx * dx + dy * dy)
    if d < 1.4 then return end
    if d > 14 then mind.mode = "wander" return end -- it lost sight of you
    local w = ecs.get(id, "wander")
    local v = ((w and w.speed or 1.2) + 1.5) * world.speed_at(p.x, p.y) * dt
    local nx, ny = p.x + dx / d * v, p.y + dy / d * v
    if world.free(nx, p.y, b.r, p.z) then p.x = nx end
    if world.free(p.x, ny, b.r, p.z) then p.y = ny end
  end)
end

return M
