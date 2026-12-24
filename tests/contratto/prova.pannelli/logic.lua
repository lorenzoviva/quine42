-- The proof of the Contract (T782, ADR-0430) for the panels a module opens: nobody did anything here, so nothing is opened to anybody, and the
-- reason is said; what is not a wanderer or not a panel is refused as well, and there is nothing to close. No module of the seed opens one yet.
local M = {}

function M.probe()
  local out = {}
  local me = world.player()
  local no, why = ui.open(me, "a panel nobody has")
  local none, who = ui.open("somebody", {}, "from nowhere")
  out["ui.open"] = no == false and why == "user" and none == false and who == "user"
  out["ui.close"] = ui.close(me) == false and ui.close(nil) == false
  return out
end

return M
