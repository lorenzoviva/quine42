-- The hours of the line of the main roads (T839, ADR-0461): who drives it and who waits for it at a stop read the same table, which is no table but a
-- sum: every ward of the world a run leaves its stop so much later than the ward before, eastward and southward one way, westward and northward the
-- other. So a stop nobody has seen yet has its hours already, and they are the same for everybody and when the world opens again.
local M = {}

-- The tiles of a ward, whose node every main road goes through.
local WARD = 72

function M.due(x, y, way, now, line)
  local wards = math.floor(x / WARD) + math.floor(y / WARD)
  local at
  if way == "e" or way == "s" then at = line.first + wards * line.between
  else at = line.back - wards * line.between end
  return (at - now) % line.every
end

function M.said(seconds)
  if seconds < 12 then return "adesso" end
  if seconds < 45 then return "fra mezzo minuto" end
  if seconds < 90 then return "fra un minuto" end
  return "fra " .. math.floor(seconds / 60 + 0.5) .. " minuti"
end

local TOWARD = { e = "est", s = "sud", w = "ovest", n = "nord" }
function M.toward(way) return TOWARD[way] or "" end

return M
