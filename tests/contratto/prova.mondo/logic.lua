-- The proof of the Contract (T771, ADR-0417): the functions of the API no module of the seed calls, called here on a real world, so that
-- none is given without anybody having tried it. Each line says what the function promises on any world, whatever that world has;
-- `probe` returns, by the name of the function, true or false. tests/contratto.test.ts loads it beside the seed and reads the answers.
local M = {}

local function list(v) return type(v) == "table" or type(v) == "userdata" end

function M.probe()
  local out = {}
  local me = world.player()
  local p = world.player_pos()

  out["ecs.first"] = ecs.first("player") ~= nil and ecs.first("a component nobody has") == nil
  local all = world.wanderers()
  out["world.wanderers"] = list(all) and #all >= 1 and type(all[1].id) == "number" and type(all[1].chi) == "string" and type(all[1].x) == "number"
  world.say("prova del Contratto")
  out["world.say"] = true
  out["inventory.count"] = inventory.count(me, "item.that-is-not") == 0
  local held = inventory.equipped(me)
  out["inventory.equipped"] = held == nil or type(held) == "string"
  out["ui.slot"] = ui.slot("panel.that-is-not", "head") == nil
  out["items.bonus"] = items.bonus("item.that-is-not", "defense") == 0

  -- The land: a copy or nothing, and what is not a tile answers as nothing would.
  local r = world.region_at(p.x, p.y)
  out["world.region_at"] = (r == nil or type(r.name) == "string") and world.region_at("x", 1) == nil
  out["world.islands"] = list(world.islands(p.x, p.y, 40)) and #world.islands("x", 1, 1) == 0
  out["world.air_at"] = type(world.air_at(p.x, p.y)) == "boolean" and world.air_at("x", 1) == true
  local s = world.stratum_at(p.x, p.y, 1)
  out["world.stratum_at"] = (s == nil or type(s.code) == "string") and world.stratum_at(p.x, p.y, "deep") == nil
  out["world.cover_at"] = list(world.cover_at(p.x, p.y)) and #world.cover_at("x", 1) == 0
  out["world.uncover"] = world.uncover(p.x, p.y, 7) == nil and world.uncover(p.x, p.y, "module.that-is-not") == nil
  out["world.field"] = world.field("a field nobody declared", p.x, p.y) == nil
  out["world.field_add"] = world.field_add("a field nobody declared", p.x, p.y, 1) == false and world.field_add("x", p.x, p.y, "much") == false
  return out
end

return M
