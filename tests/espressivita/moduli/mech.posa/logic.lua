-- Costruzioni del viandante: un muro è una casella e dura; un mobile è una cosa posata (T775) e dura anche lui. Chi l'ha fatto sta nel
-- magazzino, sotto la chiave della cosa, che è la stessa a ogni apertura del mondo.
local M = {}
local AVANTI = { up = { 0, -2 }, down = { 0, 2 }, left = { -2, 0 }, right = { 2, 0 } }

function M.on_ui(user, azione)
  local p = world.player_pos()
  local d = AVANTI[ecs.get(user, "player").facing] or AVANTI.down
  local x, y = p.x + d[1], p.y + d[2]
  if azione == "muro" then
    if not world.set_tile(x, y, "b") then return "Non si può." end
    return "Fatto."
  end
  local id = world.place("object.crate", x, y)
  if not id then return "Non si può." end
  world.store_set(world.origin(id), { viandante = world.wanderers()[1].chi })
  return "Fatto."
end

function M.update(dt) end

return M
