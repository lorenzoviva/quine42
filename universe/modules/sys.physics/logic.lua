-- Physics of pushes. When the wanderer overlaps a pushable body, the body is
-- moved out of the overlap (more if it is light, less if it is heavy) and keeps a little
-- momentum; then it slides, slowed by friction, and stops against what is solid.
local M = {}

function M.update(dt)
  local pl = world.player_pos()
  -- What cannot be pushed, most of what stands in a town, is asked nothing else (T819).
  ecs.each("vel", function(id, v)
    local b = ecs.get(id, "body")
    if not b or not b.pushable then return end
    local p = ecs.get(id, "pos")
    if not p then return end
    local dx, dy = p.x - pl.x, p.y - pl.y
    local d = math.sqrt(dx * dx + dy * dy)
    local reach = b.r + 0.3
    if d < reach and d > 0.001 then
      local give = math.min(1, 30 / math.max(1, b.mass or 1))
      local push = (reach - d) * give
      local ux, uy = dx / d, dy / d
      if world.free(p.x + ux * push, p.y, b.r, p.z) then p.x = p.x + ux * push end
      if world.free(p.x, p.y + uy * push, b.r, p.z) then p.y = p.y + uy * push end
      v.x, v.y = ux * push / dt * 0.3, uy * push / dt * 0.3
      return
    end
    if v.x == 0 and v.y == 0 then return end
    local nx, ny = p.x + v.x * dt, p.y + v.y * dt
    if world.free(nx, p.y, b.r, p.z) then p.x = nx else v.x = 0 end
    if world.free(p.x, ny, b.r, p.z) then p.y = ny else v.y = 0 end
    local keep = math.max(0, 1 - (b.friction or 0.6) * 6 * dt)
    v.x, v.y = v.x * keep, v.y * keep
    if math.abs(v.x) < 0.01 then v.x = 0 end
    if math.abs(v.y) < 0.01 then v.y = 0 end
  end)
end

return M
