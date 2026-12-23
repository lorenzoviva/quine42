-- The proof of the Contract (T771, ADR-0416) for the vehicles and for «carried by»: a module asks, the kernel checks and does. A capsule
-- of the seed is made, read, asked and struck; two bare things carry one another and let go. No module of the seed calls these yet.
local M = {}

local function list(v) return type(v) == "table" or type(v) == "userdata" end

function M.probe()
  local out = {}
  local me = world.player()
  local p = world.player_pos()

  -- What is not a vehicle answers as nothing.
  local nothing = world.vehicle(me) == nil and world.vehicle_set(me, { power = 1 }) == false and world.vehicle_damage(me, 10) == nil
  local on = world.vehicle_of(me)
  out["world.vehicle_of"] = on == nil or type(on) == "number"

  local capsule = world.spawn("vehicle.capsule", p.x + 3, p.y)
  local v = capsule and world.vehicle(capsule)
  out["world.vehicle"] = nothing and v ~= nil and v.medium == "void" and type(v.speed) == "number" and list(v.aboard)
  -- A copy: what a module writes on it is its own.
  if v then v.speed = 99 end
  local again = capsule and world.vehicle(capsule)
  out["world.vehicle_set"] = capsule ~= nil and world.vehicle_set(capsule, { power = 0.5, anchored = true }) == true and world.vehicle_set(capsule, "full ahead") == false and again ~= nil and again.speed ~= 99
  local left = capsule and world.vehicle_damage(capsule, 10)
  out["world.vehicle_damage"] = type(left) == "number" and left < 100 and left >= 0 and world.vehicle_damage(capsule, "hard") == nil
  if capsule then ecs.destroy(capsule) end

  -- Carried by: a thing on another, asked of the kernel; then let go.
  local below = ecs.spawn({ pos = { x = p.x + 2, y = p.y + 2 }, body = { r = 0.2 } })
  local above = ecs.spawn({ pos = { x = p.x + 2, y = p.y + 2 }, body = { r = 0.2 } })
  local carried = world.carry(above, below, { lx = 0, ly = 0, lz = 1 })
  local c = world.carrier(above)
  local load = world.carrying(below)
  out["world.carry"] = carried == true and world.carry(above, above) == false and world.carry("a", below) == false
  out["world.carrier"] = c ~= nil and c.by == below and c.lz == 1 and world.carrier(below) == nil
  out["world.carrying"] = list(load) and #load == 1 and load[1] == above and #world.carrying(above) == 0
  out["world.release"] = world.release(above) == true and world.release(above) == false and world.carrier(above) == nil
  ecs.destroy(above)
  ecs.destroy(below)
  return out
end

return M
