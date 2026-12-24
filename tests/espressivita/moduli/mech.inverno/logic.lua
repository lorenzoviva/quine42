-- Le stagioni di `mech.stagioni` senza toccare una casella (T774, ADR-0427): l'inverno è chiesto al kernel a ogni fase del giorno, per due
-- fasi in più di quanto dura, e se ne va da sé quando nessuno lo chiede più.
local M = {}

function M.on_event(name, data)
  local a = ecs.get(ecs.first("almanacco"), "almanacco")
  local now = world.day()
  if now.day % a.days < a.winter then return end
  local t = { seconds = now.length * 0.6 }
  world.ambient_set("precip", "snow", { seconds = t.seconds, amount = 0.5 })
  world.ambient_set("ground", "#eef4fa", { seconds = t.seconds, amount = 0.8, tiles = "gpmex" })
end

return M
