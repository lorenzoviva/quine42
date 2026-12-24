-- The proof of the panels in the browser (T782): puts down, once and to stay (`world.place`), the terminal and the chessboard of trial beside
-- where the first wanderer is, each on the first free spot of a spiral around them. And a note that opens by itself, in an event, before
-- whoever drops something: before them alone, in a game of many too.
local M = {}

local THINGS = { "obj.terminal", "obj.chessboard" }

function M.update(dt)
  local t = ecs.get(ecs.first("tables"), "tables")
  if time < t.next then return end
  t.next = time + 0.25
  for n, module in ipairs(THINGS) do
    if not world.store_get(module) then
      t.home = t.home or world.player_pos()
      t.i = t.i + 1
      local a, r = t.i * 2.4, 2 + t.i * 0.12
      local x = math.floor(t.home.x + math.cos(a) * r) + 0.5
      local y = math.floor(t.home.y + math.sin(a) * r) + 0.5
      local id, why = world.place(module, x, y)
      if id then world.store_set(module, world.origin(id)) else log(module, x, y, why) end
      return
    end
  end
end

function M.on_event(name, data)
  ecs.set(data.who, "note", { text = "Hai perso qualcosa, " .. data.chi .. ".", ways = { "Lo leggi di nuovo", "Lo pieghi e lo metti via", "<b>Lo strappi</b>" } })
  ui.open(data.who, "note")
end

function M.on_ui(user, action, value, ctx)
  if action == "what" then return value .. ". " .. ctx.text .. "." end
  ui.close(user)
  return "Il biglietto brucia."
end

return M
