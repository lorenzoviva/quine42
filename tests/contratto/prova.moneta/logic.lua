-- The proof of the money of the world (T855, ADR-0463): the seed says copper coins; a loaf is sold for three of them, all or nothing, and what cannot
-- be sold says why. No module of the seed sells anything yet.
local M = {}

function M.probe()
  local out = {}
  local me = world.player()
  local c = items.currency()
  out["items.currency"] = c ~= nil and c.barter == false and type(c.unit) == "string" and type(c.one) == "string" and #c.coins == 1
    and c.coins[1].value == 1 and items.def(c.coins[1].item).name == c.coins[1].name

  local coin, loaf = c.coins[1].item, "item.pane"
  inventory.remove(me, coin, inventory.count(me, coin))
  local had = inventory.count(me, loaf)
  local ok, why = items.pay(me, 3, loaf)
  local poor = ok == false and why == "poor" and inventory.count(me, loaf) == had
  inventory.add(me, coin, 5)
  local sold = items.pay(me, 3, loaf) == true and inventory.count(me, coin) == 2 and inventory.count(me, loaf) == had + 1
  local _, half = items.pay(me, 1.5, loaf)
  local _, what = items.pay(me, 1, coin)
  local _, who = items.pay("nobody", 1)
  out["items.pay"] = poor and sold and half == "price" and what == "thing" and who == "who" and inventory.count(me, coin) == 2
  inventory.remove(me, coin, 2)
  return out
end

return M
