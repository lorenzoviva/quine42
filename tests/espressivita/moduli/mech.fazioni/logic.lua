-- La legge: quando una cosa sotto protezione viene rotta, il modulo lo sente (`entity:broken`, T773): l'evento dice che cosa era e chi
-- è stato, e arriva come quel viandante. Niente si conta a ogni giro, e nessuno è accusato per vicinanza. Le guardie vanno da chi ha una taglia.
local M = {}

function M.on_ui(user, azione)
  local f = ecs.get(user, "fedina")
  if f and azione == "paga" then f.taglia = 0 end
  if azione == "abbatti" then
    local p = world.player_pos()
    local statua = nil
    ecs.each("protetto, pos", function(id, _, q)
      if math.abs(q.x - p.x) < 3 and math.abs(q.y - p.y) < 3 then statua = id end
    end)
    if statua then world.break_entity(statua) end
  end
  return nil
end

-- Il reato: una cosa protetta rotta da un viandante. Senza `chi` non l'ha rotta nessuno (un crollo, un incendio): non è un reato.
function M.on_event(name, data)
  if not data.chi then return end
  local protetta = false
  for _, tag in ipairs(data.tags) do
    if tag == "protetto" then protetta = true end
  end
  if not protetta then return end
  local f = ecs.get(world.player(), "fedina")
  if not f then return end
  f.reati = f.reati + 1
  f.taglia = f.taglia + 50
  world.say("Hai abbattuto " .. data.name .. ": c'è una taglia su di te.")
end

function M.update(dt)
  local f = ecs.get(world.player(), "fedina")
  if not f or f.taglia <= 0 then return end
  local w = world.player_pos()
  ecs.each("guardia, pos", function(id, g, p)
    local dx, dy = w.x - p.x, w.y - p.y
    local d = math.sqrt(dx * dx + dy * dy)
    if d > 1 then
      p.x, p.y = p.x + dx / d * g.passo * dt, p.y + dy / d * g.passo * dt
    elseif not g.detto then
      g.detto = true
      world.speak(id, "Fermo. C'è una taglia su di te.")
    end
  end)
end

return M
