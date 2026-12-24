-- Il fucile: un proiettile vero, un'entità che vola dove si punta e si ferma contro ciò che è solido o contro chi colpisce (T183; dal T783 mira
-- col cursore e chiede la linea al kernel una volta a tick, non una casella alla volta). Si spara dal pannello, o col tasto F.
local M = {}
local VELOCITA, DANNO = 20, 10

local function spara(user)
  local f = ecs.get(user, "fucile")
  if not f or f.colpi <= 0 then return "Click. Il caricatore è vuoto." end
  f.colpi = f.colpi - 1
  local mira = input.aim(user)
  -- Dal mezzo del corpo: un passo più in là potrebbe essere già oltre il muro.
  local x, y = mira.x, mira.y
  for _, w in ipairs(world.wanderers()) do if w.id == user then x, y = w.x, w.y end end
  ecs.spawn({
    pos = { x = x, y = y },
    proiettile = { dx = mira.dx, dy = mira.dy, fino = time + 1 },
    glyph = { ch = "*", color = "#ffee88" },
    light = { radius = 1, lit = true },
  })
  return "Bang!"
end

function M.on_ui(user, azione)
  if azione == "spara" then return spara(user) end
end

function M.update(dt)
  for _, w in ipairs(world.wanderers()) do
    if input.pressed("use", w.id) then spara(w.id) end
  end
  ecs.each("proiettile, pos", function(id, b, p)
    local tratto = world.cast(p.x, p.y, b.dx, b.dy, VELOCITA * dt, { tag = "bersaglio", z = b.z })
    p.x, p.y, b.z = tratto.x, tratto.y, tratto.z
    if tratto.hit then
      if tratto.id and world.has_tag(tratto.id, "bersaglio") then
        local s = ecs.get(tratto.id, "salute")
        s.valore = s.valore - DANNO
        world.speak(tratto.id, "Ahi!")
        if s.valore <= 0 then world.break_entity(tratto.id) end
      end
      ecs.destroy(id)
    elseif time > b.fino then
      ecs.destroy(id)
    end
  end)
end

return M
