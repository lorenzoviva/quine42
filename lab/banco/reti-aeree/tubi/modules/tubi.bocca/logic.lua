-- The mouths of the pneumatic tubes (net.tubi, T740): a module of the universe written with the low primitives of the nets alone
-- (world.net_near, world.net_route, world.net_ride). «Entra» carries who enters along the tubes to another mouth the tubes reach: each
-- time the next one, the nearest first. The kernel knows nothing of tubes: it carries a body along a way of a net that is not on the
-- ground and sets it down where it arrives. A mouth a few tiles away along the same tube is no journey: it is left out.
local M = {}

local NET = "net.tubi"
local MOUTH = "tubi.bocca"
local REACH = 6
local SHORTEST = 8

-- The tile of the tube over a mouth, or nil where the tube has not come yet.
local function tube_at(x, y)
  return world.net_near(NET, x, y, REACH)
end

function M.on_act(id, user, action)
  if action ~= "entra" then return nil end
  local here = ecs.get(id, "pos")
  if not here then return nil end
  local from = tube_at(here.x, here.y)
  if not from then return "Lo sportello è chiuso: il tubo non è ancora arrivato fin qui." end
  -- The other mouths the tubes reach, the nearest first.
  local ways = {}
  ecs.each("module,pos", function(other, m, p)
    if other == id or not m or m.id ~= MOUTH or not p then return end
    local to = tube_at(p.x, p.y)
    if not to then return end
    local way = world.net_route(NET, from.x, from.y, to.x, to.y)
    if way and #way >= SHORTEST then ways[#ways + 1] = way end
  end)
  if #ways == 0 then return "Lo sportello si apre su un tubo che non porta a nessun'altra bocca." end
  table.sort(ways, function(a, b) return #a < #b end)
  local key = "next:" .. tostring(math.floor(here.x)) .. "," .. tostring(math.floor(here.y))
  local k = tonumber(world.store_get(key)) or 0
  local way = ways[(k % #ways) + 1]
  world.store_set(key, k + 1)
  if world.net_ride(user, way) then return "Lo sportello si chiude alle tue spalle: l'aria ti spinge lungo il tubo." end
  return "Lo sportello non si apre."
end

return M
