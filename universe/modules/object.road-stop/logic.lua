-- The post of a stop of the main roads (T839, ADR-0461): what is written on it is the hours of its line (lib.line), read when somebody reads them.
local M = {}

-- What runs along the main roads of this world, and the numbers of its line; nil where nothing does.
local function line()
  local system = ecs.first("traffic")
  local numbers = system and ecs.get(system, "traffic").line
  for _, r in ipairs(world.rides()) do
    if r.line then return numbers, r.name end
  end
end

function M.on_act(id, user, action)
  if action ~= "hours" then return end
  local numbers, name = line()
  if not numbers then return "La tabella è vuota: di qui non passa più niente." end
  local p = ecs.get(id, "pos")
  -- Which way it goes from here: it keeps to the right of its road, and the post is on its right hand.
  for _, s in ipairs(world.net_spots(p.x, p.y, 2, "road.stop")) do
    local way = ({ [0] = "n", "s", "e", "w" })[s.facing]
    local due = lib.line.due(p.x, p.y, way, time, numbers)
    return name .. " verso " .. lib.line.toward(way) .. ": la prossima corsa " .. lib.line.said(due) .. ", poi ogni " .. math.floor(numbers.every / 60 + 0.5) .. " minuti."
  end
end

return M
