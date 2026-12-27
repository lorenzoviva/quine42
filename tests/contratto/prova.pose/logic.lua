-- The proof of the Contract (T832, ADR-0450) for the seats of a thing; `world.posture` is the bed's of the seed. Nobody sits on a body, nor on what is not there.
-- On the ground one sits and gets up again, and a posture that needs a thing says so.
local M = {}

function M.probe()
  local out = {}
  local me = world.player()
  local none, why = world.posture(me, "straddle")
  local down = world.posture(me, "sit")
  local how = ecs.get(me, "posture")
  local sat = down == true and how and how.kind == "sit" and how.up == 0
  local up = world.posture(me, "stand") == true and ecs.get(me, "posture") == nil
  local no, gone = world.posture(-1, "sit")
  local list = world.seats(me)
  out["world.seats"] = type(list) == "table" and #list == 0 and #world.seats(-1) == 0 and #world.seats("a chair") == 0
    and none == false and why == "none" and sat and up and no == false and gone == "gone"
  return out
end

return M
