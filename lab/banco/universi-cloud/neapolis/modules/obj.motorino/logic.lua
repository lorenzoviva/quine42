-- Motorino: driven as every vehicle on land (the kernel carries it: «Sali» puts one in the saddle and at the controls, «Scendi» beside it, T512).
-- Here only the mix in its tank (component "serbatoio"), which the mechanic of the quarter makes with the engine oil.
local M = {}

function M.on_act(id, user, action)
  local s = ecs.get(id, "serbatoio") or { miscela = 0 }
  if action == "rifornisci" then
    inventory.remove(user, "item.olio-motore", 1)
    ecs.set(id, "serbatoio", { miscela = s.miscela + 3 })
    return "Benzina e un goccio d’olio, il tappo ben chiuso: la miscela basta per tre giri."
  end
  return nil
end

return M
