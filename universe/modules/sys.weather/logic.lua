-- The weather (T813): what the sky does over every region, from its climate, the day and the seed of the world. Nothing is drawn from the
-- clock: the same hour of the same day gives the same weather to every wanderer, and again when the world opens again. The kernel shows it
-- (world.ambient_set, world.sound): it only looks and sounds, and with this module gone the sky is clear.
--
-- The numbers are in the manifest (component `weather`), for the master to change: how long a spell of weather lasts (`hours`) and how long one
-- turns into the next (`turn`), in hours of 24 to a day; how much a region goes its own way from its neighbours (`apart`, 0-1); the climates,
-- each with the terrains that tell it (`codes`, and what `share` of a place they are at least; none: the climate of all the rest) and the
-- `odds` of each kind of weather; the kinds, with their sky, what falls and how much (`least`, `most`), what they are heard as.
-- What goes on is in `weather_now`: the places in sight with their climate, the lands they are of, what was asked for each.
local M = {}

local KEYS = { "sky", "precip", "fog", "tint", "ground" }
local OPEN = "~" -- the land between the regions, and after it which far land it is (a planet has its own)
local FAR = 500000 -- tiles: beyond this from who acts the nature read is not the one of that land
local QUICK = 0.25 -- the most that what falls changes between two looks, whatever comes into sight
local FULL = 720 -- how far the bodies of the void are looked for, all that world.islands reads

local function clamp(v, lo, hi) return math.max(lo, math.min(hi, v)) end
-- What is asked goes by steps of a twentieth: a rain that comes is a dozen asks, a steady one is none.
local function step(v) return math.floor(v * 20 + 0.5) / 20 end

local NUMBERS = { "hours", "turn", "fair", "apart", "heavy", "shelter", "lying", "few", "lands", "every", "beat" }
local KIND = { "id", "sky", "storm", "precip", "least", "most", "sound", "ground", "fog", "tint", "tinted" }
local CLIMATE = { "id", "codes", "share", "anywhere" }

-- The numbers of the manifest as tables of Lua: a field of a component costs a crossing at every reading, and they are read hundreds of times.
-- Copied again at every round (`gather`), so what the master writes counts at once; nothing is kept here that is not there.
local copied = nil
local function data(again)
  if copied and not again then return copied end
  local v = ecs.get(ecs.first("weather"), "weather")
  local c = { kinds = {}, climates = {} }
  for _, f in ipairs(NUMBERS) do c[f] = v[f] end
  for i = 1, #v.kinds do
    local from, to = v.kinds[i], {}
    for _, f in ipairs(KIND) do to[f] = from[f] end
    c.kinds[i] = to
  end
  for i = 1, #v.climates do
    local from, to = v.climates[i], { odds = {} }
    for _, f in ipairs(CLIMATE) do to[f] = from[f] end
    local odds = from.odds
    for _, kind in ipairs(c.kinds) do to.odds[kind.id] = odds[kind.id] end
    c.climates[i] = to
  end
  copied = c
  return c
end
local function now()
  local id = ecs.first("weather")
  local n = ecs.get(id, "weather_now")
  if n then return n end
  ecs.set(id, "weather_now", { places = {}, lands = {}, order = {}, at = 1, next = 0, heard = 0, ear = 0, wake = 0 })
  return ecs.get(id, "weather_now")
end

-- The land a point is of, as world.ambient_set tells them apart: its region, or all that lies between the regions.
local function land_at(x, y)
  local r = world.region_at(x, y)
  return r and r.name or OPEN .. math.floor(x / FAR + 0.5)
end

-- The climate of a place from its terrains, looked at in 25 points around its middle; nil among the stars, where there is no weather.
function M.climate_at(x, y, reach)
  for _, i in ipairs(world.islands(x, y, FULL)) do
    if i.body then return nil end
  end
  local c, n, seen, airless = data(), world.nature(), {}, 0
  local near = math.abs(world.player_pos().x - x) < FAR
  if near and n.sky == "stars" then return nil end
  for i = -2, 2 do
    for j = -2, 2 do
      local px, py = x + i * reach / 2, y + j * reach / 2
      local code = world.tile(px, py)
      seen[code] = (seen[code] or 0) + 1
      if i % 2 == 0 and j % 2 == 0 and not world.air_at(px, py) then airless = airless + 1 end
    end
  end
  if airless > 4 then return nil end
  local admitted = near and n.climates
  local else_ = nil
  for i = 1, #c.climates do
    local climate = c.climates[i]
    if not climate.codes then
      else_ = else_ or climate.id
    else
      local k = 0
      for code in climate.codes:gmatch(".") do k = k + (seen[code] or 0) end
      local ok = not admitted
      for _, a in ipairs(admitted or {}) do ok = ok or a == climate.id or climate.anywhere end
      if ok and (k >= climate.share * 25 or (admitted and #admitted == 1 and not climate.anywhere)) then return climate.id end
    end
  end
  return else_
end

local function count(n, key, d)
  local was = n.places[key]
  local land, climate = was:match("^(.*)|(.-)$")
  local l = n.lands[land]
  if not l then return end
  l.climates[climate] = math.max(0, (l.climates[climate] or 0) + d)
  l.places = l.places + d
end

-- A place in sight: its land and its climate, once. `x`, `y` a point of it.
local function learn(n, key, x, y, reach)
  if n.places[key] then return end
  local climate = M.climate_at(x, y, reach)
  if not climate then return end
  local land = land_at(x, y)
  n.places[key] = land .. "|" .. climate
  if not n.lands[land] then n.lands[land] = { x = x, y = y, places = 0, climates = {}, asked = {}, hard = false } end
  count(n, key, 1)
end

local function forget(n, key)
  if not n.places[key] then return end
  count(n, key, -1)
  n.places[key] = nil
end

-- What each kind of weather weighs over a land: what every climate in sight there admits, and no more than the least of them gives it. The
-- climate of all the rest, the one no terrain tells, has no say where another is of a fourth of the places: it snows on the edge of the snow.
local function odds_of(c, climates)
  local all, told = 0, 0
  for i = 1, #c.climates do
    local n = climates[c.climates[i].id] or 0
    all = all + n
    if c.climates[i].codes then told = told + n end
  end
  local odds = {}
  for i = 1, #c.climates do
    local climate = c.climates[i]
    if (climates[climate.id] or 0) > 0 and (climate.codes or told * 4 < all) then
      for j = 1, #c.kinds do odds[j] = math.min(odds[j] or 1e9, climate.odds[c.kinds[j].id] or 0) end
    end
  end
  return odds
end

-- Where the spell `k` begins, in seconds of the world: never at the same hour, up to a quarter of a spell before or after.
local function start(k, span) return (k + 0.5 * (world.draw("weather:turn", k) - 0.5)) * span end

-- The weather of the spell `k` over a land: which kind, and how strong from 0 to 1. The regions share the draw of the world and add their own,
-- so that neighbours mostly have the same sky, and each still has the odds of its climate.
local function spell(c, land, odds, k)
  -- A world is born under a clear sky.
  if k < c.fair then return c.kinds[1], 0 end
  local total = 0
  for j = 1, #c.kinds do total = total + (odds[j] or 0) end
  local u = (world.draw("weather:front", k) + c.apart * world.draw("weather:" .. land, k)) % 1 * total
  for j = 1, #c.kinds do
    local o = odds[j] or 0
    if o > 0 and u < o then return c.kinds[j], world.draw("weather:strength:" .. land, k) end
    u = u - o
  end
  return nil, 0
end

-- What the sky does over a land at a time of the world: what to ask of each key ({ value, amount }), the kind and how much of it falls.
function M.look(c, land, climates, t, length)
  local odds = odds_of(c, climates)
  local span, turn = c.hours * length / 24, c.turn * length / 24
  local k = math.floor(t / span)
  if t < start(k, span) then k = k - 1 elseif t >= start(k + 1, span) then k = k + 1 end
  local from, to = start(k, span), start(k + 1, span)
  local kind, strong = spell(c, land, odds, k)
  local look = { kind = "clear", amount = 0 }
  if kind then
    local before, after = spell(c, land, odds, k - 1), spell(c, land, odds, k + 1)
    -- It comes and it goes; the same weather twice in a row is one.
    local part = math.min(before and before.id == kind.id and 1 or clamp((t - from) / turn, 0, 1), after and after.id == kind.id and 1 or clamp((to - t) / turn, 0, 1))
    local much = (kind.least or 0) + ((kind.most or 0) - (kind.least or 0)) * strong
    look.kind = kind.id
    if kind.precip then
      -- First the clouds, then what falls from them.
      look.amount = step(much * clamp((part - 0.3) / 0.7, 0, 1))
      if look.amount > 0 then look.precip = { kind.precip, look.amount } end
      look.sound = kind.sound
    end
    if kind.sky and part > 0 then look.sky = { (kind.storm and look.amount >= c.heavy) and kind.storm or kind.sky } end
    if kind.fog then look.fog = { step((kind.precip and kind.fog or much) * part) } end
    if kind.tint and step(kind.tinted * part) > 0 then look.tint = { kind.tint, step(kind.tinted * part) } end
  end
  -- What lies on the ground: it grows while it falls, it goes in the spells after.
  local lying, colour = 0, nil
  for j = 1, #c.kinds do
    if c.kinds[j].ground and (odds[j] or 0) > 0 then colour = c.kinds[j].ground end
  end
  if colour then
    for j = k - 3, k do
      local fell, much = spell(c, land, odds, j)
      local on = clamp((t - start(j, span)) / (start(j + 1, span) - start(j, span)), 0, 1)
      if fell and fell.ground then lying, colour = math.min(1, lying + on * (0.7 + much)), fell.ground
      else lying = math.max(0, lying - on * 1.2) end
    end
    if step(lying * c.lying) > 0 then look.ground = { colour, step(lying * c.lying) } end
  end
  return look, to - t + turn
end

-- The climates that count over a land: those of a share of its places in sight, and those of the places somebody stands in. A far meadow of
-- snow does not stop the rain here; who walks into it sees the rain stop.
local function counted(c, l)
  local out = {}
  for i = 1, #c.climates do
    local id = c.climates[i].id
    local k = l.climates[id] or 0
    if k >= c.few * l.places or (l.here and l.here[id]) then out[id] = k end
  end
  return out
end

-- When other places come into sight a land may ask another weather at once: what falls goes before what comes, and neither jumps.
local function ease(was, look)
  if not was then return end
  local comes = look.precip and look.precip[1] == was.falls and look.amount or 0
  if was.falls and was.amount - comes > QUICK then
    look.kind, look.sound, look.amount = was.kind, was.sound, step(was.amount - QUICK)
    look.precip = { was.falls, look.amount }
    if was.sky then look.sky = look.sky or { was.sky } end
  elseif look.precip and look.amount - (was.falls and was.amount or 0) > QUICK then
    look.amount = step((was.falls and was.amount or 0) + QUICK)
    look.precip[2] = look.amount
  end
end

-- Asks the kernel for what a land looks like, only what changed since it was last asked: what another module asks after stays over it.
local function show(l, look, seconds)
  local first = l.asked == nil or l.asked.at == nil
  local asked = l.asked
  for _, key in ipairs(KEYS) do
    local want = look and look[key]
    local text = want and (tostring(want[1]) .. " " .. tostring(want[2])) or ""
    if first or (asked[key] or "") ~= text or (text ~= "" and time > (asked[key .. "_until"] or 0)) then
      local ok
      if want then ok = world.ambient_set(key, want[1], { x = l.x, y = l.y, amount = want[2], seconds = seconds + 30 })
      else ok = world.ambient_set(key, nil, { x = l.x, y = l.y }) end
      if ok then
        asked[key] = text
        asked[key .. "_until"] = time + seconds
      end
    end
  end
  asked.at = time
end

-- The time of the world in seconds since its first dawn, and the length of a day.
local function clock()
  local d = world.day()
  return d.day * d.length + d.seconds, d.length
end

-- The lands to look after: first those the wanderers are in, then what they see around, as many as the kernel keeps asks for.
local function gather(c, n)
  local order, taken, here_ = {}, {}, {}
  local function add(land)
    if land and not taken[land] and n.lands[land] and #order < c.lands then
      taken[land] = true
      order[#order + 1] = land
    end
  end
  for _, w in ipairs(world.wanderers()) do
    -- A place nobody told of (this module came when it was already in sight): learnt from where one stands.
    local here = world.places(w.x, w.y)[1]
    forget(n, "?")
    local key = here and here.key or "?"
    learn(n, key, w.x, w.y, 4)
    local land, climate = (n.places[key] or ""):match("^(.*)|(.-)$")
    if land then
      here_[land] = here_[land] or {}
      here_[land][climate] = true
    end
    add(land_at(w.x, w.y))
  end
  local gone = {}
  for land, l in pairs(n.lands) do
    l.here = here_[land] or {}
    if l.places > 0 then add(land) end
    if not taken[land] then gone[#gone + 1] = land end
  end
  for _, land in ipairs(gone) do order[#order + 1] = "-" .. land end
  n.order, n.at = order, 1
end

-- One land a tick: a land no longer in sight, or past the ceiling, gives back what it had asked.
local function tend(c, n)
  local land = n.order[n.at]
  n.at = n.at + 1
  if land:sub(1, 1) == "-" then
    local l = n.lands[land:sub(2)]
    if l and l.asked.at then show(l, nil, 0) end
    if l and l.places <= 0 then n.lands[land:sub(2)] = nil elseif l then l.asked, l.look, l.hard = {}, nil, false end
    return
  end
  local l = n.lands[land]
  if not l then return end
  local t, length = clock()
  local look, seconds = M.look(c, land, counted(c, l), t, length)
  ease(l.look, look)
  show(l, look, seconds)
  l.hard = look.amount >= c.shelter
  l.look = { kind = look.kind, amount = look.amount, sound = look.amount > 0 and look.sound or nil, falls = look.precip and look.precip[1], sky = look.sky and look.sky[1] }
end

-- Whether somebody is under the ground: their feet lower than the land around them.
local function under(id, x, y)
  local p = ecs.get(id, "pos")
  if not p or type(p.z) ~= "number" then return false end
  local low = nil
  for _, d in ipairs({ { 3, 0 }, { -3, 0 }, { 0, 3 }, { 0, -3 } }) do
    local c = world.cast(x + d[1], y + d[2], d[1], d[2], 0.05)
    if c and c.z and (not low or c.z < low) then low = c.z end
  end
  return low ~= nil and p.z < low - 0.6
end

-- One wanderer a tick hears the weather they are in, and has it said on them (`weather_here`) for the other modules.
local function hear(c, n, who, all)
  local w = all[who]
  local l = n.lands[land_at(w.x, w.y)]
  local look = l and l.look
  local below = under(w.id, w.x, w.y)
  local kind, amount = look and not below and look.kind or "none", look and not below and look.amount or 0
  local h = ecs.get(w.id, "weather_here")
  if not h or h.kind ~= kind or h.amount ~= amount then ecs.set(w.id, "weather_here", { kind = kind, amount = amount }) end
  if not look or not look.sound or below then return end
  -- Two who are together hear one rain.
  for i = 1, who - 1 do
    if math.abs(all[i].x - w.x) + math.abs(all[i].y - w.y) < 8 then return end
  end
  -- A light one comes from farther.
  world.sound(look.sound, w.x, w.y - 3 - (1 - amount) * 10)
end

function M.on_event(name, d)
  if name == "place:loaded" then learn(now(), d.place, d.x, d.y, 8)
  elseif name == "place:left" then forget(now(), d.place) end
end

function M.update(dt)
  local id = ecs.first("weather_now")
  local n = id and ecs.get(id, "weather_now") or now()
  -- Most ticks there is nothing to do.
  if time < n.wake then
    -- The world went back to an hour of before (a return): it is looked at anew.
    if n.wake - time > 60 then n.wake, n.next, n.heard = 0, 0, 0 end
    return
  end
  if n.at <= #n.order then return tend(data(), n) end
  if time >= n.next then
    local c = data(true)
    n.next = time + c.every
    return gather(c, n)
  end
  if n.ear > 0 then
    local all = world.wanderers()
    local who = n.ear
    n.ear = who < #all and who + 1 or 0
    if all[who] then hear(data(), n, who, all) end
  elseif time >= n.heard then
    n.heard = time + data().beat
    n.ear = 1
  else
    n.wake = math.min(n.next, n.heard)
  end
end

return M
