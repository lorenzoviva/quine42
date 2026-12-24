-- The rifle of the proof (T783): F shoots where one points. The shot is born in the middle of the body and flies by itself (proof.range).
local M = {}

function M.on_action(user, target, item)
  local a = input.aim(user)
  local x, y = a.x, a.y
  for _, w in ipairs(world.wanderers()) do
    if w.id == user then x, y = w.x, w.y end
  end
  local id = world.spawn("obj.proof-shot", x, y)
  if not id then return "Il colpo si inceppa." end
  ecs.set(id, "shot", { dx = a.dx, dy = a.dy, left = 14 })
  return "Bang!"
end

return M
