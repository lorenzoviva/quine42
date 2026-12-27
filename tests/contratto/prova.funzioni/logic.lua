-- The proof of the pure functions of `lib` no module of the seed calls (T789): on what a real world gives, and on what is nothing at all.
local M = {}

function M.probe()
  local out = {}
  local me = world.player()

  out["lib.dist"] = lib.dist(1, 1, 4, 5) == 5
  out["lib.dir8"] = lib.dir8(0, -2) == "n" and lib.dir8(3, 0.1) == "e" and lib.dir8(-1, 1) == "sw" and lib.dir8(0, 0) == nil

  -- What the wanderer carries, item by item, is what the kernel counts of each.
  local whole = true
  for _, e in ipairs(lib.contents(ecs.get(me, "inventory"))) do whole = whole and e.count == inventory.count(me, e.item) end
  out["lib.contents"] = whole and #lib.contents(nil) == 0
  return out
end

return M
