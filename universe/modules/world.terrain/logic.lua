-- Terrain of Valmora.
-- generate_chunk returns size*size tile codes, row by row.
-- generate_relief returns size*size integer levels (and a second line of bed levels under water)
-- when the world's nature has true relief (T475, ADR-0256).
-- Deterministic: same seed, same coordinates, same world. It is only a continuous DRAFT:
-- the Cartographer uses it as a starting point and transforms it. Codes of the draft: g p t w r (base),
-- s sand, j jungle, o sea, k mountain, n snow (biomes). The climates a world admits (nature.climates, T510): a climate it does not
-- admit becomes the temperate land, or the first it admits; the snow on the cold peaks only where it admits the frozen land.
-- Where the world has its hydrography (nature.hydro, T702) the waters are the kernel's: the rivers from their springs to the sea and the
-- lakes in the hollows are read tile by tile (world.hydro_at), and the generator draws no river and no pond of its own, only the sea and
-- the water of its shore; its relief is the land alone.
local M = {}

local function smooth(t) return t * t * (3 - 2 * t) end
local function lerp(a, b, t) return a + (b - a) * t end
local function clamp(v, lo, hi)
  if v < lo then return lo end
  if v > hi then return hi end
  return v
end
local function smoothstep(a, b, v)
  return smooth(clamp((v - a) / (b - a), 0, 1))
end

-- C: cache of the lattice values, it lives only for the length of one call (no state).
local function lattice(C, ix, iy, s)
  local layer = C[s]
  if not layer then layer = {}; C[s] = layer end
  local k = ix * 1000003 + iy
  local v = layer[k]
  if not v then v = hash(ix, iy, s); layer[k] = v end
  return v
end

local function vnoise(C, x, y, s)
  local ix, iy = math.floor(x), math.floor(y)
  local fx, fy = smooth(x - ix), smooth(y - iy)
  local a, b = lattice(C, ix, iy, s), lattice(C, ix + 1, iy, s)
  local c, d = lattice(C, ix, iy + 1, s), lattice(C, ix + 1, iy + 1, s)
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy)
end

-- Pure Lua 5.4 integer hash for the relief's own layers (avoids crossing the JS bridge per lattice point).
local function ihash(a, b, s)
  local h = 2166136261
  h = ((h ~ (a & 0xffffffff)) * 16777619) & 0xffffffff
  h = h ~ (h >> 13)
  h = (h * 0x5bd1e995) & 0xffffffff
  h = h ~ (h >> 15)
  h = ((h ~ (b & 0xffffffff)) * 16777619) & 0xffffffff
  h = h ~ (h >> 13)
  h = (h * 0x5bd1e995) & 0xffffffff
  h = h ~ (h >> 15)
  h = ((h ~ (s & 0xffffffff)) * 16777619) & 0xffffffff
  h = h ~ (h >> 13)
  h = (h * 0x5bd1e995) & 0xffffffff
  h = h ~ (h >> 15)
  return h / 4294967296
end

local function ilattice(C, ix, iy, s)
  local layer = C[s]
  if not layer then layer = {}; C[s] = layer end
  local k = ix * 1000003 + iy
  local v = layer[k]
  if not v then v = ihash(ix, iy, s); layer[k] = v end
  return v
end

local function inoise(C, x, y, s)
  local ix, iy = math.floor(x), math.floor(y)
  local dx, dy = x - ix, y - iy
  local fx, fy = dx * dx * (3 - 2 * dx), dy * dy * (3 - 2 * dy)
  local a, b = ilattice(C, ix, iy, s), ilattice(C, ix + 1, iy, s)
  local c, d = ilattice(C, ix, iy + 1, s), ilattice(C, ix + 1, iy + 1, s)
  local ab = a + (b - a) * fx
  return ab + (c + (d - c) * fx - ab) * fy
end

local function iridge(C, x, y, s)
  return 1 - math.abs(2 * inoise(C, x, y, s) - 1)
end

local function fbm(C, x, y, s)
  return vnoise(C, x / 24, y / 24, s) * 0.6 + vnoise(C, x / 9, y / 9, s + 1) * 0.3 + vnoise(C, x / 4, y / 4, s + 2) * 0.1
end

-- Large-scale biomes: temperature and humidity change slowly (tens of places), the continent
-- decides where the sea is. Near the origin the climate is mild: one starts from a temperate village.
local function bioma(C, wx, wy, seed)
  local d = math.min(1, math.sqrt(wx * wx + wy * wy) / 90)
  local temp = 0.5 + (vnoise(C, wx / 170, wy / 170, seed + 31) - 0.5) * 2 * d
  local umid = 0.5 + (vnoise(C, wx / 140, wy / 140, seed + 37) - 0.5) * 2 * d
  local cont = 0.5 + (vnoise(C, wx / 120, wy / 120, seed + 41) - 0.5) * 2 * d
  return temp, umid, cont
end

-- The climate of a column from its temperature and humidity, as the biomes below are drawn.
local function climate_of(temp, umid)
  if temp > 0.68 and umid < 0.42 then return "desert" end
  if temp > 0.62 and umid > 0.6 then return "jungle" end
  if temp < 0.3 then return "frozen" end
  return "temperate"
end

local CLIMATES = { "temperate", "desert", "jungle", "frozen" }

-- The climates the nature admits, as a set; nil when it says none (all of them, the world of today).
local function is_data(v) local t = type(v); return t == "table" or t == "userdata" end

local function admitted_climates(nature)
  if not is_data(nature) or not is_data(nature.climates) then return nil end
  local set, any = {}, false
  for _, c in ipairs(nature.climates) do
    if type(c) == "string" then set[c] = true; any = true end
  end
  return any and set or nil
end

-- The climate drawn where the world admits it; else the temperate land, else the first it admits.
local function admitted(climate, set)
  if not set or set[climate] then return climate end
  if set.temperate then return "temperate" end
  for _, c in ipairs(CLIMATES) do
    if set[c] then return c end
  end
  return "temperate"
end

-- The water of the hydrography on a tile (T702), as a code of the draft: water, the sand of the bed of a river that dried, the ice of a
-- frozen river; nil on the land. The kernel draws the course of a place before it asks for its draft, and lays it again after.
local function hydro_tile(wx, wy)
  local hy = world.hydro_at(wx, wy)
  if not is_data(hy) then return nil end
  if hy.kind == "dry" then return "s" end
  if hy.frozen then return "n" end
  return "w"
end

-- Large-scale true relief signal shared between generate_chunk (when nature.relief == "true") and generate_relief:
-- massifs with terraces and passes, gentle coastal slopes, and deep/shallow beds under water.
-- Always the continent's: in an archipelago the kernel lays its islands over it (islandRelief), and the places planned there stand on
-- this relief (T541: it never saw the archipelago, and the ground under them stays as it was).
-- watered (T702): the waters are the hydrography's, so the relief has no river and no pond of its own, only the water of the shore.
local function relief_at(C, wx, wy, seed, cont_in, h_in, river_dist_in, watered)
  local dist = math.sqrt(wx * wx + wy * wy)
  local cont = cont_in
  if not cont then
    local d = math.min(1, dist / 90)
    cont = 0.5 + (vnoise(C, wx / 120, wy / 120, seed + 41) - 0.5) * 2 * d
  end

  -- Open sea: surface 0, deep bed below (with occasional reefs at -1).
  if cont < 0.24 then
    local reef = inoise(C, wx / 7, wy / 7, seed + 914) > 0.82
    local depth = reef and 1 or (8 + math.floor(20 * inoise(C, wx / 11, wy / 11, seed + 915) + 0.5))
    return -depth, -depth, 0
  end

  -- Starting square stays gentle and welcoming; massifs rise beyond it.
  local origin_fade = smoothstep(8, 28, dist)
  -- Coasts slope down toward the sea so sandy beaches meet the water smoothly.
  local coast_fade = smoothstep(0.24, 0.34, cont)
  local massif_coast = smoothstep(0.26, 0.38, cont)

  local hills = (inoise(C, wx / 28, wy / 28, seed + 901) * 5 + inoise(C, wx / 12, wy / 12, seed + 902) * 2) * coast_fade
  local m_noise = 0.65 * iridge(C, wx / 150, wy / 150, seed + 911) + 0.35 * inoise(C, wx / 50, wy / 50, seed + 912)
  local m = smoothstep(0.54, 0.85, m_noise) * origin_fade * massif_coast

  -- Terraced massif (8 levels per tier = 2 tiles, gentle slope inside, ~6-level climbable cliffs between tiers)
  -- softened along narrow mountain passes.
  local raw = m * 56
  local tier = math.floor(raw / 8)
  local terraced = tier * 8 + (raw - tier * 8) * 0.25
  local pass = smoothstep(0.90, 0.97, iridge(C, wx / 46, wy / 46, seed + 913))
  local lift = terraced + (raw - terraced) * pass
  local level = math.max(0, math.min(64, math.floor(hills + lift + 0.5)))

  -- Shallow water (coastal strip, rivers, ponds): surface stays continuous with its banks, bed lies 2..7 levels below.
  local fiume = false
  if not watered then
    local river_dist = river_dist_in or math.abs(vnoise(C, wx / 55, wy / 55, seed + 17) - 0.5)
    fiume = river_dist < 0.014
  end
  local is_shallow = fiume
  local coastal_water = false
  if not is_shallow then
    local h = h_in or fbm(C, wx, wy, seed)
    coastal_water = cont < 0.28 and h < 0.45
    is_shallow = coastal_water or (not watered and h < 0.3)
  end
  if is_shallow then
    local surf = coastal_water and 0 or level
    local depth = 2 + math.floor(5 * inoise(C, wx / 11, wy / 11, seed + 915) + 0.5)
    return surf, math.max(-32, surf - depth), m
  end

  return level, level, m
end

local function tile_at(C, wx, wy, seed, islands, true_relief, climates, watered)
  -- The starting square is always clear: grass, or the open ground of the only climates the world admits (the ice of a frozen planet).
  if wx > -3 and wx < 3 and wy > -3 and wy < 3 then
    if not climates or climates.temperate or climates.jungle then return "g" end
    return climates.frozen and "n" or "s"
  end
  local h = fbm(C, wx, wy, seed)
  local m = fbm(C, wx, wy, seed + 7)
  local road = math.abs(vnoise(C, wx / 30, wy / 30, seed + 13) - 0.5) < 0.025
  local river_dist = watered and 1 or math.abs(vnoise(C, wx / 55, wy / 55, seed + 17) - 0.5)
  local fiume = river_dist < 0.014
  local r = hash(wx, wy, seed + 3)
  local temp, umid, cont = bioma(C, wx, wy, seed)
  -- Open sea, then the sandy shore. In an archipelago the kernel draws the sea around its islands: inside them, land.
  if not islands and cont < 0.24 then return "o" end
  -- The waters of the hydrography (T702): a river crosses the shore to the sea.
  if watered then
    local t = hydro_tile(wx, wy)
    if t then return t end
  end
  if not islands and cont < 0.28 then return h < 0.45 and "w" or "s" end
  if true_relief then
    if fiume then return "w" end
    if road then return "p" end
    local lv, _, massif = relief_at(C, wx, wy, seed, cont, h, river_dist, watered)
    -- In true relief, k is walkable bare mountain rock on massifs and ridges; snow caps the highest cold peaks.
    if massif > 0.35 or lv >= 24 then
      if lv >= 42 and temp < 0.55 and (not climates or climates.frozen) then return "n" end
      if h > 0.78 and r < 0.25 then return "r" end
      return "k"
    end
  end
  if h > 0.8 then return "k" end
  if h > 0.73 then return "r" end
  if fiume then return "w" end
  if road then return "p" end
  local climate = admitted(climate_of(temp, umid), climates)
  -- The ponds and the oases are the generator's only where the waters are not the hydrography's.
  local pond = not watered and h < 0.3
  if climate == "desert" then
    -- Desert: sand, a few rocks, rare oases.
    if pond then return "w" end
    if r < 0.03 then return "r" end
    return "s"
  end
  if climate == "jungle" then
    -- Jungle: very dense, with clearings.
    if pond then return "w" end
    if m > 0.45 and r < 0.8 then return "j" end
    return "g"
  end
  if climate == "frozen" then
    -- Frozen north: snow and firs.
    if pond then return "w" end
    if m > 0.6 and r < 0.5 then return "t" end
    return "n"
  end
  if pond then return "w" end
  if m > 0.62 then
    if r < 0.55 then return "t" end
    return "g"
  end
  return "g"
end

function M.generate_chunk(cx, cy, seed, size)
  local out, C = {}, {}
  -- The nature reaches Lua as a read-only copy, a userdata and not a table (T541): is_data, never type(...) == "table".
  local nature = world.nature()
  local islands = is_data(nature) and nature.geography == "archipelago"
  local true_relief = is_data(nature) and nature.relief == "true"
  local climates = admitted_climates(nature)
  local watered = is_data(nature) and nature.hydro == true
  for row = 0, size - 1 do
    for col = 0, size - 1 do
      out[#out + 1] = tile_at(C, cx * size + col, cy * size + row, seed, islands, true_relief, climates, watered)
    end
  end
  return table.concat(out)
end

-- Returns two lines of size*size comma-separated integers: surface/ground levels, then bed levels under water.
function M.generate_relief(cx, cy, seed, size)
  local levels, beds, C = {}, {}, {}
  local nature = world.nature()
  local watered = is_data(nature) and nature.hydro == true
  for row = 0, size - 1 do
    for col = 0, size - 1 do
      local lv, bd = relief_at(C, cx * size + col, cy * size + row, seed, nil, nil, nil, watered)
      levels[#levels + 1] = lv
      beds[#beds + 1] = bd
    end
  end
  return table.concat(levels, ",") .. "\n" .. table.concat(beds, ",")
end

-- The samples of a row of cells of a sheet of the hydrography (T701, ADR-0370): what the kernel reads of the generator without making a
-- place. Both take the first tile of the row (x0, y0), meta = step * 1000 + count (count cells of step tiles going east: a call takes
-- four arguments) and the seed. A generator without them is read place by place, more slowly (generate_relief, generate_chunk).

-- For each cell the lowest level of its land: one line of count integers. The land as relief_at has it under the water the draft draws
-- (a river and a pond of the draft lie on their banks), read on three points a side of the cell, its corners among them: a slope is
-- lowest at a corner, and the lower side of a cliff holds one of the nine but where it is a sliver (measured against every tile of
-- 2674 cells: the same level in 98.5%, within one in 99.5%, never lower).
function M.sample_relief(x0, y0, meta, seed)
  local out, C = {}, {}
  local step, count = math.floor(meta / 1000), math.floor(meta % 1000)
  local sub = math.min(step, 3)
  local at = {}
  for a = 0, sub - 1 do at[a] = sub > 1 and math.floor(a * (step - 1) / (sub - 1)) or 0 end
  for i = 0, count - 1 do
    local cx = x0 + i * step
    local low = nil
    for a = 0, sub - 1 do
      for b = 0, sub - 1 do
        local lv = relief_at(C, cx + at[a], y0 + at[b], seed, nil, 1, 1)
        if low == nil or lv < low then low = lv end
      end
    end
    out[#out + 1] = math.floor(low)
  end
  return table.concat(out, ",")
end

-- For each cell, at its middle: how wet its climate is (a whole percentage) and whether it is the open sea (1) or not (0): two lines of
-- count integers. The sea as the draft has it: the open water of the continent and the water of its shore.
function M.sample_climate(x0, y0, meta, seed)
  local wet, sea, C = {}, {}, {}
  local step, count = math.floor(meta / 1000), math.floor(meta % 1000)
  local my = y0 + math.floor(step / 2)
  for i = 0, count - 1 do
    local mx = x0 + i * step + math.floor(step / 2)
    local _, umid, cont = bioma(C, mx, my, seed)
    local open = cont < 0.24 or (cont < 0.28 and fbm(C, mx, my, seed) < 0.45)
    wet[#wet + 1] = math.floor(clamp(umid, 0, 1) * 100 + 0.5)
    sea[#sea + 1] = open and 1 or 0
  end
  return table.concat(wet, ",") .. "\n" .. table.concat(sea, ",")
end

return M
