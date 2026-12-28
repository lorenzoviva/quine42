-- The proof of what one single thing knows of itself, and of a container that is shut (T856, ADR-0467): two lanterns of the same item, each with its own
-- oil; one goes into a chest and comes back as it was; the chest is locked, and no word of Lua opens it to anybody while it is. The seed has no thing
-- that knows anything of itself yet.
local M = {}

local ITEM = "prova.borsa"

function M.probe()
  local out = {}
  local me, p = world.player(), world.player_pos()
  local function mine(who)
    local found = {}
    for _, s in ipairs(inventory.list(who)) do if s.item == ITEM then found[#found + 1] = s end end
    return found
  end

  inventory.add(me, ITEM, 2)
  local two = mine(me)
  local a, b = two[1].slot, two[2].slot
  local blank = inventory.data(me, a) == nil and two[1].data == nil
  local ok = inventory.set_data(me, a, { oil = 12, by = "Berta" }, { bar = 0.4, word = "accesa" }) and inventory.set_data(me, b, { oil = 3 })
  local _, other = inventory.set_data(me, a, "a text is no table")
  local _, gone = inventory.set_data(me, 99, { oil = 1 })
  out["inventory.set_data"] = ok == true and other == "data" and gone == "gone"
  out["inventory.data"] = blank and inventory.data(me, a).oil == 12 and inventory.data(me, a).by == "Berta" and inventory.data(me, b).oil == 3

  local chest = ecs.spawn({ pos = { x = p.x + 1, y = p.y } })
  world.make_container(chest, 4, "comune")
  local had = #inventory.list(chest)
  local moved = had < 4 and inventory.move(me, a, chest) or 0
  local there = mine(chest)
  out["inventory.move"] = moved == 1 and #there == 1 and there[1].data.oil == 12 and #mine(me) == 1 and inventory.move(me, 99, chest) == 0
  out["inventory.list"] = #inventory.list(chest) == had + 1 and #inventory.list("nobody") == 0 and inventory.count(chest, ITEM) == 1

  local free = world.locked(chest) == false and world.lock(chest) == true and world.locked(chest) == true and world.open(chest) == false
  out["world.lock"] = free and world.lock(chest, false) == true and world.lock(me, true) == false
  out["world.locked"] = world.locked(chest) == false and world.locked("nobody") == false

  -- What is taken away by its name is first what knows nothing of itself.
  inventory.remove(chest, ITEM, 1)
  inventory.remove(me, ITEM, 2)
  ecs.destroy(chest)
  return out
end

return M
