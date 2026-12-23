-- Wall torch: put out and lit again by hand; its light is a component.
local M = {}

function M.on_act(id, user, action)
  if action ~= "toggle" then return nil end
  local l = ecs.get(id, "light") or { radius = 4, lit = false }
  l.lit = not l.lit
  ecs.set(id, "light", l)
  if l.lit then return "Soffi sulla brace: la torcia riprende a bruciare." end
  return "Soffochi la fiamma contro la roccia. Resta il fumo."
end

return M
