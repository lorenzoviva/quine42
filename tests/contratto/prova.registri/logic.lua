-- The proof of the Contract (T785, ADR-0422) for the registries of the world: what is written of it is read field by field, as copies, and
-- what is asked wrong answers as nothing would. No module of the seed reads them yet.
local M = {}

function M.probe()
  local out = {}
  local p = world.player_pos()

  local around = world.places(p.x, p.y, 40)
  local here = world.places(p.x, p.y)
  out["world.places"] = type(around) == "table" and #around >= 1 and #here == 1 and here[1].key == around[1].key and type(here[1].name) == "string"
    and here[1].loaded == true and #world.places("x", 1, 1) == 0

  local all = world.people()
  out["world.people"] = type(all) == "table" and #world.people("not a place") == 0
  local first = all[1]
  local one = first and world.person(first.name)
  out["world.person"] = world.person("nobody is called so") == nil and (first == nil or (one ~= nil and one.kind == first.kind and type(one.alive) == "boolean"))
  local works = world.ventures()
  out["world.ventures"] = type(works) == "table" and (works[1] == nil or type(works[1].progress) == "number")
  local ok, why = world.chronicle("nobody is called so", "ha vinto la gara dei remi")
  local none, said = world.chronicle(7, "ha vinto la gara dei remi")
  out["world.chronicle"] = ok == false and type(why) == "string" and none == false and said == "name, text"

  local d = world.draw("rain", 3)
  out["world.draw"] = d >= 0 and d < 1 and d == world.draw("rain", 3, 0) and d ~= world.draw("rain", 4)
  local lives = world.knob("lives")
  out["world.knob"] = type(lives) == "number" and lives >= 0 and lives <= 1 and world.knob("provider") == nil and world.knob(3) == nil
  return out
end

return M
