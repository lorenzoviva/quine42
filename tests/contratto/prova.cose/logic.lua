-- The proof of the Contract (T775, ADR-0428) for the things that stay and the forms of things: a crate is put down where it goes, it is the
-- same thing for who asks its origin, it has no action of its own to do, and it is taken away; what is asked wrong says why. No module of the
-- seed puts anything down yet.
local M = {}

function M.probe()
  local out = {}
  local p = world.player_pos()

  local none, what = world.place("a module nobody wrote", p.x, p.y)
  local far, where = world.place("object.crate", p.x + 100000, p.y)
  local id
  for i = 1, 6 do
    id = id or world.place("object.crate", p.x + math.cos(i) * (1.5 + i / 2), p.y + math.sin(i) * (1.5 + i / 2), { yaw = i })
  end
  out["world.place"] = id ~= nil and ecs.get(id, "pos") ~= nil and none == nil and what == "thing" and far == nil and where == "nowhere"

  local origin = world.origin(id)
  out["world.origin"] = type(origin) == "string" and world.store_set(origin, { seen = true }) and world.store_get(origin).seen == true
    and world.origin(world.player()) == nil and world.origin("nobody") == nil

  local acts = world.form_actions(id)
  out["world.form_actions"] = type(acts) == "table" and #acts == 0 and #world.form_actions(world.player()) == 0
  out["world.form_do"] = world.form_do(id, "an action it does not have") == false and world.form_do(world.player(), "open") == false
  out["world.form_reset"] = world.form_reset(id) == false

  out["world.unplace"] = world.unplace(id) == true and ecs.get(id, "pos") == nil and world.unplace(id) == false and world.unplace(world.player()) == false
  return out
end

return M
