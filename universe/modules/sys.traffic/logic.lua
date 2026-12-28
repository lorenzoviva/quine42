-- The traffic (T839, ADR-0461): along the roads near who plays go a few of the vehicles of this world, each with somebody at its controls, and along the main
-- roads what carries people from stop to stop by the hour. Nothing here runs at every tick: the kernel drives (`world.net_drive`: in its lane, round what stands
-- there, behind who is before it, before who crosses), and a vehicle is heard of when it comes near the end of its way, where whoever drives has to decide. While something is
-- missing the module is called back when it is to be looked for again (`world.after`, one call at a time).
--
-- The numbers are in the manifest (component `traffic`), for the master to change: how far from every wanderer a vehicle goes away (`near`) and comes in out of sight
-- (`unseen`, tiles), how many there are at once in the whole world (`most`); by theme, how many near a wanderer at most, and one for how many tiles of road
-- (`themes`: `most`, `one`); how many of those at each hour (`hours`); of each kind of vehicle how often it is seen and how fast it goes (`kinds`); of the line its
-- hours (`line`: a run `every` so many seconds, `between` a ward and the next, `first` and `back` the hours of the ward 0, 0 each way), how long it stands at a
-- stop at least (`stand`), for how long at most it waits there for its hour (`hold`), how many vehicles it has (`most`).
-- What each is doing is in its component `on_road` (rule 4). A vehicle made here is gone when the world opens again, and others come.
local M = {}

local AHEAD = 16 -- how many tiles before the end of its way who drives looks where to go on: early enough for who comes the other way to know
local FAR, POINTS = 48, 32 -- how much road at most who drives has before them, through what only bends (tiles, points of its middle): past that they look again as they go
local SHORT = 0.3 -- how far before a crossing one stops
local BEHIND = 16 -- how much of the road behind it one that comes about where it stands may use
local TRIES = 4 -- how many places are looked at for one to come in, in a round
local KERB = 0.1 -- how far from the kerb what is narrow keeps, as wide as its kind is
local OFF = 3 -- for how long who stands about in the road walks off it, in seconds
local SOON = 12 -- how long before its hour, at the most, the line comes in: it would stand in everybody's way
local NEARER = 4 -- how much nearer to who plays it may come in where there is no other place, in tiles
local LATE = 20 -- by how much it may be late, where nobody could come in before
local WARD_REACH = 16 -- how far from the node of a ward the stops around it are looked for
local AGAIN, LINE_AGAIN = 3, 8 -- how long after one did not come in another is tried, in seconds
local ENOUGH = 45 -- how long one stands behind something before it is no way for today
local RETRY = 20 -- how long after it stayed by the road one tries again to go on
local BY = 16 -- how far from every wanderer one that could not twice goes away all the same

local floor, abs, huge = math.floor, math.abs, math.huge

-- The numbers of the manifest as tables of Lua (a field of a component costs a crossing): read again at every round, so what the master writes counts at once.
local kept = nil
local function numbers(again)
  if kept and not again then return kept end
  local t = ecs.get(ecs.first("traffic"), "traffic")
  local n = { near = t.near, unseen = t.unseen, most = t.most, hours = {}, kinds = {}, line = {}, theme = { most = 3, one = 70 } }
  for _, h in ipairs({ "dawn", "day", "dusk", "night" }) do n.hours[h] = t.hours[h] end
  local theme = world.nature().theme
  for i = 1, #t.themes do
    local e = t.themes[i]
    if e.id == theme then n.theme = { most = e.most, one = e.one } end
  end
  for i = 1, #t.kinds do
    local e = t.kinds[i]
    n.kinds[e.id] = { share = e.share, speed = e.speed }
  end
  for _, f in ipairs({ "every", "between", "first", "back", "stand", "hold", "most" }) do n.line[f] = t.line[f] end
  kept = n
  return n
end

-- What a vehicle is doing, as a table of Lua: the way it has (`kind`, how it ends; `road`, `key`, the road it ends on and the end that one came in by; `node`, the end it
-- goes to; `last`, `came`, its last two points; `stop`), and in `on` the one it is still on, when that is the next already.
local SAID = { "role", "driver", "wide", "long", "speed", "lane", "net", "way", "left", "out", "tried", "fails", "stays", "stuck" }
local WAY = { "kind", "road", "key", "stop" }
local function way_of(c, v)
  for _, f in ipairs(WAY) do v[f] = c[f] end
  for _, f in ipairs({ "node", "last", "came" }) do
    local p = c[f]
    if p then v[f] = { key = p.key, x = p.x, y = p.y } end
  end
  return v
end
local function read(id)
  local c = ecs.get(id, "on_road")
  if not c then return nil end
  local v = way_of(c, {})
  for _, f in ipairs(SAID) do v[f] = c[f] end
  if c.on then v.on = way_of(c.on, {}) end
  return v
end

-- --- Lines of points ---------------------------------------------------------------------------------------------------------------

local function length(p)
  local s = 0
  for i = 2, #p do s = s + lib.dist(p[i - 1].x, p[i - 1].y, p[i].x, p[i].y) end
  return s
end

-- The part of a line up to so many tiles from its beginning.
local function upto(p, d)
  local out = { p[1] }
  for i = 2, #p do
    local a, b = p[i - 1], p[i]
    local l = lib.dist(a.x, a.y, b.x, b.y)
    if d <= l and l > 0 then
      out[#out + 1] = { x = a.x + (b.x - a.x) * d / l, y = a.y + (b.y - a.y) * d / l }
      return out
    end
    d = d - l
    out[#out + 1] = b
  end
  return out
end

-- Where a point is along a line: how far on, how far to its right (`y` grows to the south), how far from it.
local function along(p, x, y)
  local best, at, right, s = huge, 0, 0, 0
  for i = 2, #p do
    local a, b = p[i - 1], p[i]
    local dx, dy = b.x - a.x, b.y - a.y
    local l = math.sqrt(dx * dx + dy * dy)
    if l > 0 then
      local t = lib.clamp(((x - a.x) * dx + (y - a.y) * dy) / l, 0, l)
      local d = lib.dist(a.x + dx * t / l, a.y + dy * t / l, x, y)
      if d < best then best, at, right = d, s + t, ((y - a.y) * dx - (x - a.x) * dy) / l end
    end
    s = s + l
  end
  return at, right, best
end

-- What is left of a line from so far along it.
local function from(p, d)
  local out = {}
  for i = 2, #p do
    local a, b = p[i - 1], p[i]
    local l = lib.dist(a.x, a.y, b.x, b.y)
    if #out > 0 then
      out[#out + 1] = b
    elseif d < l - 0.01 then
      out[1] = { x = a.x + (b.x - a.x) * d / l, y = a.y + (b.y - a.y) * d / l }
      out[2] = b
    else
      d = d - l
    end
  end
  return out
end

-- Which way one goes from a point to another: "e", "s", "w", "n".
local function heading(a, b)
  local dx, dy = b.x - a.x, b.y - a.y
  if abs(dx) >= abs(dy) then return dx >= 0 and "e" or "w" end
  return dy >= 0 and "s" or "n"
end

-- --- The roads ---------------------------------------------------------------------------------------------------------------------

-- How far to the right of the middle of a road something so wide keeps: in the middle of its half of the carriageway, or of that and the verge beside it; what is narrow
-- nearer to the kerb, so what is wide goes by. Nil where it would not pass by who comes the other way, or where trains run along it.
local function lane(road, wide)
  if road.served then return nil end
  if wide <= road.half then return math.max(road.half / 2, road.half - wide / 2 - KERB) end
  if wide <= road.verge then return road.verge / 2 end
  return nil
end

local function other_end(road, key) return road.from.key == key and road.to or road.from end

-- The points of a road from one of its ends.
local function points(road, key)
  local out, p = {}, road.points
  if road.from.key == key then
    for i = 1, #p do out[i] = p[i] end
  else
    for i = #p, 1, -1 do out[#out + 1] = p[i] end
  end
  return out
end

-- The roads that meet at an end, but one. In what is done at a time the world is asked once of each (`met`, new at every word it hears).
local met = {}
local function arms(node, but)
  local all, out = met[node.key], {}
  if not all then
    all = {}
    for _, r in ipairs(world.net_roads(node.x, node.y, 1)) do
      if r.from.key == node.key or r.to.key == node.key then all[#all + 1] = r end
    end
    met[node.key] = all
  end
  for _, r in ipairs(all) do
    if r.id ~= but then out[#out + 1] = r end
  end
  return out
end

-- Whether more than two roads meet at an end: elsewhere a road only goes on.
local function crossing(node) return (node.ways or 2) > 2 end

-- How far before a crossing something so long stops, its middle: past the sidewalks of the widest road that meets there; what is longer than a car a little before, or it
-- could not go round the lamp at the corner.
local function widest(roads, of)
  for _, r in ipairs(roads) do of = math.max(of, r.wide) end
  return of
end
local function short_of(others, long) return widest(others, 0) + SHORT + math.max(0, long - 4) * 0.6 + long / 2 end

-- How much a road that leaves a node goes on the way one came (1: straight on), and whether it turns right (positive) or left.
local function turn(node, came, road)
  local out = points(road, node.key)
  local ax, ay, bx, by = node.x - came.x, node.y - came.y, out[2].x - node.x, out[2].y - node.y
  local l = math.sqrt((ax * ax + ay * ay) * (bx * bx + by * by))
  if l == 0 then return 1, 0 end
  return (ax * bx + ay * by) / l, (ax * by - ay * bx) / l
end

-- The road on which the line goes on past a node, of those that leave it: the main road straight on, or the only other where it bends there; nil where it ends there for
-- something so wide.
local function goes_on(node, came, net, others, wide)
  local bend, n = nil, 0
  for _, r in ipairs(others) do
    if r.net == net then
      if turn(node, came, r) > 0.7 then return lane(r, wide) and r or nil end
      bend, n = r, n + 1
    end
  end
  return n == 1 and lane(bend, wide) and bend or nil
end

-- The first stop of the line on the right of a way, past `least` tiles of it: how far along, its key.
local function stop_on(p, least)
  local mid, long = upto(p, length(p) / 2), length(p)
  local best, key = nil, nil
  for _, s in ipairs(world.net_spots(mid[#mid].x, mid[#mid].y, 24, "road.stop")) do
    local at, right, off = along(p, s.x + 0.5, s.y + 0.5)
    if right > 1 and abs(off - right) < 0.5 and off < 7 and at > least and at < long - 0.5 and (not best or at < best) then
      best, key = at, s.x .. "," .. s.y
    end
  end
  return best, key
end

-- The way of a vehicle along a road, from one of its ends or from a point of it on, through what only bends, to where who drives has to do something: before a
-- crossing (`node`), at a stop of the line (`stop`), where the road ends for it and it comes about (`turn`), or stands as the line does where it ends (`last`), where the
-- world is not here yet, or there is more road than one looks along (`edge`).
local function way_on(v, road, key, start)
  local out, seen = nil, {}
  while true do
    local far = other_end(road, key)
    local all = points(road, key)
    local p = start and from(all, (along(all, start.x, start.y))) or all
    seen[road.id] = true
    -- Who starts at the very end of a stretch goes on with the next.
    if #p >= 2 then
      if v.role == "line" then
        local at, stop = stop_on(p, start and 1 or 0)
        if at and stop ~= v.left then
          p = upto(p, at)
          if out then for i = 2, #p do out[#out + 1] = p[i] end else out = p end
          return { points = out, kind = "stop", stop = stop, road = road.id, key = key, node = far }
        end
      end
      if out then for i = 2, #p do out[#out + 1] = p[i] end else out = p end
    end
    start = nil
    local others, open = arms(far, road.id), {}
    for _, r in ipairs(others) do
      if lane(r, v.wide) then open[#open + 1] = r end
    end
    local on = far.here and #others == 1 and open[1] or nil
    local more = on and on.laid and not seen[on.id]
    if more and not (out and (#out > POINTS or length(out) > FAR)) then
      key, road = far.key, on
    elseif not out then
      return nil
    else
      local kind = "node"
      if not far.here then kind = "edge"
      elseif #others == 0 then kind = far.ways == 1 and "turn" or "edge"
      elseif #open == 0 then kind = "turn"
      elseif more then kind = "edge"
      elseif v.role == "line" and not goes_on(far, all[#all - 1], v.net, others, v.wide) then kind = "turn"
      elseif on and not on.laid then kind = "edge" end
      if kind == "turn" and v.role == "line" then kind = "last" end
      local back, long = 0, length(out)
      if kind == "node" then
        back = short_of(others, v.long)
      elseif kind == "last" then
        -- Before what it may not go through (a road the line does not take), or at the very end.
        back = #others > 0 and short_of(others, v.long) or SHORT + v.long / 2
      elseif kind == "edge" and not more then
        -- What crosses there may be rails.
        back = widest(others, road.wide) + v.long / 2
      end
      if kind ~= "turn" and long - back < 0.6 then return nil end
      return { points = back > 0 and upto(out, long - back) or out, kind = kind, road = road.id, key = key, node = far }
    end
  end
end

-- --- Who is where ------------------------------------------------------------------------------------------------------------------

local function wanderers()
  local out = {}
  for _, w in ipairs(world.wanderers()) do out[#out + 1] = { x = w.x, y = w.y } end
  return out
end

-- How far the nearest wanderer is.
local function away(x, y, all)
  local d = huge
  for _, w in ipairs(all) do d = math.min(d, lib.dist(x, y, w.x, w.y)) end
  return d
end

local function remove(id, driver)
  ecs.destroy(id)
  if driver then ecs.destroy(driver) end
end

-- It goes away if every wanderer is farther than that, and none is on it. Whether it did.
local function vanish(id, driver, all, beyond)
  local p = ecs.get(id, "pos")
  if not p then return true end
  if away(p.x, p.y, all or wanderers()) < beyond then return false end
  local s = world.vehicle(id)
  if s and #s.aboard > 0 then return false end
  remove(id, driver)
  return true
end

-- The road a vehicle is on and the end it leaves behind, by where it is and where its bow points.
local function where(id)
  local p, s = ecs.get(id, "pos"), world.vehicle(id)
  if not p or not s then return nil end
  local x, y, hx, hy = p.x, p.y, math.sin(s.heading), math.cos(s.heading)
  local best, road, key = 3.5, nil, nil
  for _, r in ipairs(world.net_roads(x, y, 4)) do
    local q = points(r, r.from.key)
    local at, _, off = along(q, x, y)
    local a, b = upto(q, at), from(q, at)
    local on = #b >= 2 and { b[1], b[2] } or { a[#a - 1], a[#a] }
    local cos = ((on[2].x - on[1].x) * hx + (on[2].y - on[1].y) * hy) / math.max(0.01, lib.dist(on[1].x, on[1].y, on[2].x, on[2].y))
    -- One that lies the way it points, before one that crosses there.
    local cost = off + (1 - abs(cos)) * 3
    if cost < best then best, road, key = cost, r, cos >= 0 and r.from.key or r.to.key end
  end
  return road, key, { x = x, y = y }
end

-- --- What a vehicle does next ------------------------------------------------------------------------------------------------------

-- The kernel is given a way; what whoever drives has to know at the end of it is kept.
local function give(id, v, way, o)
  local p, turns = way.points, way.kind == "turn"
  if not world.net_drive(id, p, {
    speed = turns and math.min(v.speed, 3) or v.speed,
    lane = o.lane or v.lane,
    after = o.after or false,
    wait = o.wait or 0,
    stand = o.stand or 0,
    gate = o.gate,
    across = o.across,
    near = o.near or (turns or way.kind == "last") and 0 or AHEAD,
    turn = turns,
    service = way.kind == "stop" or way.kind == "last",
    start = o.start or false,
    driver = o.driver,
  }) then return false end
  v.on = o.after and way_of(v, {}) or nil
  v.kind, v.road, v.key, v.stop = way.kind, way.road, way.key, way.stop
  v.node = { key = way.node.key, x = way.node.x, y = way.node.y }
  v.last = { x = p[#p].x, y = p[#p].y }
  v.came = { x = p[#p - 1].x, y = p[#p - 1].y }
  ecs.set(id, "on_road", v)
  return true
end

-- When the signals of a crossing let by who comes to it from a point (a `gate` of `world.net_drive`): not in the last moments of it. Nil where it has none.
local function lights(node, came)
  local gate = nil
  local axis = abs(node.x - came.x) >= abs(node.y - came.y) and "x" or "y"
  ecs.each("signal, pos", function(_, s, p)
    if not gate and s.every and abs(p.x - node.x) < 7 and abs(p.y - node.y) < 7 then
      -- The last time they did, or this: one is let by at once where they do.
      gate = { from = ((axis == "x" and s.next_x or s.next_y) - time) % s.every, open = s.open - 2, every = s.every }
    end
  end)
  return gate
end

-- Past the crossing before it: straight on more often than not, never back; `o`, how long it stands first, its hour, a road by which it cannot (`but`). False where there is
-- no way on from there.
local function cross(id, v, after, o)
  local others, open = arms(v.node, v.road), {}
  for _, r in ipairs(others) do
    if r.laid and lane(r, v.wide) and not (o and o.but == r.id) then open[#open + 1] = r end
  end
  local on
  if v.role == "line" then
    on = goes_on(v.node, v.came, v.net, others, v.wide)
    if on and not on.laid then on = nil end
  else
    local sum, share = 0, {}
    for i, r in ipairs(open) do
      local straight, right = turn(v.node, v.came, r)
      share[i] = straight < -0.7 and 0 or straight > 0.7 and 3 or right > 0 and 2 or 1.3
      -- Rather not where it ends a little on, and one has to come about.
      if other_end(r, v.node.key).ways == 1 then share[i] = share[i] * 0.2 end
      sum = sum + share[i]
    end
    local at = math.random() * sum
    for i, r in ipairs(open) do
      at = at - share[i]
      if not on and share[i] > 0 and at <= 0 then on = r end
    end
  end
  local way = on and way_on(v, on, v.node.key)
  if not way then return false end
  -- From where the way it has ends, through the crossing: it is out of it past the widest road there, all of it.
  table.insert(way.points, 1, v.last)
  v.left, v.out = nil, on.id
  local across = lib.dist(v.last.x, v.last.y, v.node.x, v.node.y) + widest(others, 0) + v.long / 2
  return give(id, v, way, { after = after, wait = o and o.wait, stand = o and o.stand, gate = lights(v.node, v.came), across = across, lane = math.min(v.lane, lane(on, v.wide)) })
end

-- The same from a point of a road where it already stands before the crossing, or a step from there; false where it is farther.
local function through(id, v, road, key, at, after, o)
  local p, far = points(road, key), other_end(road, key)
  local on = upto(p, (along(p, at.x, at.y)))
  if not far.here or lib.dist(on[#on].x, on[#on].y, far.x, far.y) > short_of(arms(far, road.id), v.long) + 1 then return false end
  v.kind, v.road, v.key, v.node, v.last, v.came = "node", road.id, key, { key = far.key, x = far.x, y = far.y }, on[#on], p[#p - 1]
  return cross(id, v, after, o)
end

-- On from where it stands, along the road it is on, the way its bow points; through the crossing, where it stands before one already.
local function onward(id, v, o)
  local road, key, at = where(id)
  if not road then return false end
  local way = way_on(v, road, key, at)
  if way then return give(id, v, way, {}) end
  return through(id, v, road, key, at, false, o)
end

-- The road a vehicle's way ends on, from where that ends.
local function road_at(v)
  for _, r in ipairs(world.net_roads(v.last.x, v.last.y, 1)) do
    if r.id == v.road then return r end
  end
end

-- On past where the world was not here yet, if it is meanwhile.
local function past_edge(id, v, after)
  local road = road_at(v)
  local way = road and way_on(v, road, v.key, v.last)
  return way and give(id, v, way, { after = after }) or false
end

-- On past the stop it comes to, or stands at: at its hour there, if that is soon, and after as long as it takes to get on and off. Said before it is there, so who comes
-- the other way knows where it goes next.
local function past_stop(id, v, after)
  local n, road = numbers().line, road_at(v)
  if not road then return false end
  v.left, v.way = v.stop, heading(v.came, v.last)
  -- The hour written on its post, which may stand in the ward beside: the main roads run between two.
  local x, y = v.stop:match("^(-?%d+),(-?%d+)$")
  local due = lib.line.due(tonumber(x), tonumber(y), v.way, time, n)
  local o = { after = after, stand = n.stand, wait = due <= n.hold and due or 0 }
  local way = way_on(v, road, v.key, v.last)
  -- Where the line ends the stop before is its last.
  if way and way.kind ~= "last" then return give(id, v, way, o) end
  return not way and through(id, v, road, v.key, v.last, after, o)
end

-- Nothing else to do: out of sight it goes; else it comes about, and where there is no room for that it stays there a while, and the others go round it.
local function gives_up(id, v)
  if vanish(id, v.driver, nil, numbers().unseen) then return end
  if not v.tried then
    v.tried = true
    local road, key, at = where(id)
    local line = road and points(road, key)
    if line then
      -- With some of the road behind it, not the crossing it came from: it may come about right there.
      local s, back = (along(line, at.x, at.y)), road.from.key == key and road.from or road.to
      line = from(line, math.max(0, math.min(s, short_of(arms(back, road.id), v.long)), s - BEHIND))
    end
    -- The line first stands there for who gets off.
    local way = line and #line >= 2 and { points = line, kind = "turn", road = road.id, key = key, node = other_end(road, key) }
    if way and give(id, v, way, { stand = (v.kind == "last" or v.kind == "stop") and numbers().line.stand or 0 }) then return end
  end
  if v.stuck and vanish(id, v.driver, nil, BY) then return end
  v.stays, v.stuck = time, true
  ecs.set(id, "on_road", v)
end

-- After the way it has, by how that ends: false where there is none.
local function next_way(id, v)
  return (v.kind == "stop" and past_stop or v.kind == "edge" and past_edge or cross)(id, v, true)
end

-- --- Who comes in ------------------------------------------------------------------------------------------------------------------

-- A vehicle just made on a way, with somebody at its controls; where that is short with the next at once, so nobody comes in where they could not go on.
local function make(ride, v, way, wait)
  local at = way.points[1]
  local id = world.spawn(ride.id, at.x, at.y)
  if not id then return false end
  v.driver = world.spawn("road.driver", at.x, at.y)
  if v.driver then ecs.set(v.driver, "drives", { on = id }) end
  local soon = way.kind ~= "turn" and way.kind ~= "last" and length(way.points) <= AHEAD
  if give(id, v, way, { start = true, driver = v.driver, wait = wait, near = soon and 0 or nil }) then
    if soon then next_way(id, v) end
    return true
  end
  remove(id, v.driver)
  return false
end

-- One of a list by its share (`w`); nil where none has any.
local function drawn(list)
  local sum = 0
  for _, e in ipairs(list) do sum = sum + e.w end
  if sum <= 0 then return nil end
  local at = math.random() * sum
  for _, e in ipairs(list) do
    at = at - e.w
    if at <= 0 then return e end
  end
end

-- A vehicle of the world comes in along a road near a wanderer, where nobody sees it.
local function bring(w, all, roads, rides, n)
  local spots = {}
  for _, r in ipairs(roads) do
    local long = r.laid and length(r.points) or 0
    for _, e in ipairs(long > 6 and { r.from, r.to } or {}) do
      local p = points(r, e.key)
      local far = p[#p]
      -- Past the crossing it would come from.
      for s = crossing(e) and r.wide + 4 or 2, long - (crossing(other_end(r, e.key)) and r.wide + 3 or 2), 3 do
        local at = upto(p, s)
        local h = at[#at]
        local d = lib.dist(h.x, h.y, w.x, w.y)
        -- Rather toward who looks than away from them.
        if d < n.near - 4 and away(h.x, h.y, all) >= n.unseen then spots[#spots + 1] = { road = r, key = e.key, at = h, w = lib.dist(far.x, far.y, w.x, w.y) < d and 4 or 1 } end
      end
    end
  end
  for _ = 1, TRIES do
    local spot, fit = drawn(spots), {}
    if not spot then return false end
    for _, r in ipairs(rides) do
      local k = r.medium == "land" and not r.line and n.kinds[r.kind]
      if k and k.share > 0 and lane(spot.road, r.width) then fit[#fit + 1] = { ride = r, w = k.share, speed = k.speed } end
    end
    local f = drawn(fit)
    if f then
      local v = { role = "own", wide = f.ride.width, long = f.ride.length, speed = math.min(f.ride.speed, f.speed), lane = lane(spot.road, f.ride.width) }
      local way = way_on(v, spot.road, spot.key, spot.at)
      if way and way.kind ~= "edge" and make(f.ride, v, way, 0) then return true end
    end
    -- Not there again.
    spot.w = 0
  end
  return false
end

-- Along the main road from a node by `road` and on: the first places of it nobody sees, near enough to somebody to stay. Of each the road it is on, the end it comes in by toward
-- the node, the point, how far it is from the node, how many crossings are between.
local function places_along(node, road, wide, long, all, n, unseen)
  local at, by, done, crossings, out = node, road, 0, 0, {}
  for _ = 1, 24 do
    if not by or not by.laid or not lane(by, wide) then break end
    local p = points(by, at.key)
    local far = other_end(by, at.key)
    -- Between two crossings, with room to stop before the next.
    for d = crossing(at) and short_of(arms(at, by.id), long) + 1 or 0.5, length(p) - (crossing(far) and by.wide + 2 or far.ways == 1 and long / 2 + 1 or 0), 2 do
      local h = upto(p, d)
      local e = h[#h]
      local off = away(e.x, e.y, all)
      if off >= unseen and off < n.near - 4 then
        out[#out + 1] = { road = by, key = far.key, at = { x = e.x, y = e.y }, far = done + d, crossings = crossings }
        if #out == TRIES then return out end
      end
    end
    if crossing(far) then crossings = crossings + 1 end
    done, at, by = done + length(p), far, goes_on(far, p[#p - 1], road.net, arms(far, by.id), wide)
  end
  return out
end

-- The line of the main roads comes in for a stop near a wanderer, from as far up the road as nobody sees, in time for its hour there: one each way at a time. Else, in
-- how long to look again. `ran`: by way, the last run that came in, for which stop and hour: not a second time for that.
local function bring_line(all, roads, ride, n, ran)
  local wide, long = ride.width, ride.length
  local speed = math.min(ride.speed, (n.kinds[ride.kind] or { speed = 4 }).speed)
  local there, seen, best = {}, {}, nil
  ecs.each("on_road", function(_, o) if o.role == "line" and o.way then there[o.way] = true end end)
  for _, r in ipairs(roads) do
    for _, node in ipairs({ r.from, r.to }) do
      if node.main and not seen[node.key] then
        seen[node.key] = true
        local meet = arms(node)
        for _, s in ipairs(world.net_spots(node.x, node.y, WARD_REACH, "road.stop")) do
          for _, road in ipairs(meet) do
            local p = points(road, node.key)
            local at, right, off = along(p, s.x + 0.5, s.y + 0.5)
            -- On the right of who leaves the node, or, where the line ends, of who arrives: then it comes along that road itself.
            local ends = right < 0
            local way = ends and heading(p[2], p[1]) or heading(p[1], p[2])
            if lane(road, wide) and abs(right) > 1 and abs(off - abs(right)) < 0.5 and off < 7 and at > 1 and not there[way] then
              local up = ends and road or goes_on(node, p[2], road.net, arms(node, road.id), wide)
              local ups = places_along(node, up, wide, long, all, n, n.unseen)
              -- Where the line ends near who plays: not from as far, still out of the sight of who is on foot.
              if not ups[1] then ups = places_along(node, up, wide, long, all, n, n.unseen - NEARER) end
              if ups[1] then
                local far, stop = ups[1].far + (ends and -at or at), s.x .. "," .. s.y
                local due, takes = lib.line.due(s.x, s.y, way, time, n.line), far / speed + 6 + 9 * (ups[1].crossings + 1)
                local wait, hour = due - takes, time + due
                -- Rather a little late than the run after, unless it is there already.
                if wait < -LATE then wait, hour = wait + n.line.every, hour + n.line.every end
                local last = ran[way]
                if last and last.stop == stop and abs(last.hour - hour) < n.line.every / 2 then wait, hour = wait + n.line.every, hour + n.line.every end
                wait = math.max(0, wait)
                if not best or wait < best.wait then best = { wait = wait, ups = ups, way = way, net = road.net, stop = stop, hour = hour } end
              end
            end
          end
        end
      end
    end
  end
  if not best then return false end
  -- Nobody waits for its hour in the middle of the road.
  if best.wait > SOON then return false, best.wait - SOON / 2 end
  -- From the first of those places where there is nobody.
  for _, up in ipairs(best.ups) do
    local v = { role = "line", way = best.way, net = best.net, wide = wide, long = long, speed = speed, lane = lane(up.road, wide) }
    local way, wait = way_on(v, up.road, up.key, up.at), math.max(0, best.wait - (up.far - best.ups[1].far) / speed)
    if way and make(ride, v, way, wait) then
      ran[best.way] = { stop = best.stop, hour = best.hour }
      return true
    end
  end
  return false
end

-- The last run of each way that came in, as a table of Lua; but the one of a way (`but`), which did not after all.
local function runs(was, but)
  local out = {}
  for _, way in ipairs({ "e", "s", "w", "n" }) do
    local r = was and was.ran and was.ran[way]
    if r and way ~= but then out[way] = { stop = r.stop, hour = r.hour } end
  end
  return out
end

-- When the module is to look again: one call waits at a time, the soonest. Its hour and its ticket.
local function call_back(at, was)
  if was and was.wake and was.wake > time and was.wake <= at then return was.wake, was.ticket end
  if was and was.ticket then world.after_cancel(was.ticket) end
  local ticket = world.after(at - time, "round")
  return ticket and at, ticket
end

-- A round: who is far goes away, and near each wanderer comes in one of what is missing. `now`: also a moment after one that did not come in.
local function round(now)
  local id = ecs.first("traffic")
  local was = ecs.get(id, "traffic_now")
  local at, own_at, line_at, ran = was and was.at, was and was.own or 0, was and was.line or 0, runs(was)
  if at == time then return end
  local n, all = numbers(now), wanderers()
  local living, line, here, stay, again = 0, 0, {}, nil, nil
  local function look(hour) again = math.min(again or hour, hour) end
  ecs.each("on_road, pos", function(e, v, p)
    local x, y = p.x, p.y
    if #all > 0 and vanish(e, v.driver, all, n.near) then return end
    if v.stays then
      if time - v.stays > RETRY then stay = e else look(v.stays + RETRY + 1) end
    end
    living = living + 1
    if v.role == "line" then line = line + 1 end
    for i, w in ipairs(all) do
      if v.role == "own" and lib.dist(x, y, w.x, w.y) < n.near + 6 then here[i] = (here[i] or 0) + 1 end
    end
  end)
  -- Whoever drove what is gone goes too.
  ecs.each("drives", function(e, d)
    if not ecs.get(d.on, "on_road") then ecs.destroy(e) end
  end)
  -- Who stayed by the road tries again, one a round.
  if stay then
    local v = read(stay)
    v.stays, v.tried, v.fails = nil, nil, nil
    if not onward(stay, v) then gives_up(stay, v) end
    look(time + RETRY + 1)
  end
  if living < n.most and #all > 0 then
    local rides, on_line = world.rides(), nil
    for _, r in ipairs(rides) do if r.line then on_line = r end end
    for i, w in ipairs(all) do
      local roads, laid = world.net_roads(w.x, w.y, n.near), 0
      for _, r in ipairs(roads) do
        if r.laid and not r.served then laid = laid + length(r.points) end
      end
      local want = floor(math.min(n.theme.most, laid / n.theme.one) * (n.hours[world.day().phase] or 1) + 0.5)
      if (here[i] or 0) < want then
        if now or time >= own_at then
          if bring(w, all, roads, rides, n) then living = living + 1 else own_at = time + AGAIN end
        end
        look(math.max(own_at, time + AGAIN))
      end
      if on_line and #roads > 0 and line < n.line.most then
        if now or time >= line_at then
          local came, later = bring_line(all, roads, on_line, n, ran)
          if came then living, line = living + 1, line + 1 else line_at = time + (later or LINE_AGAIN) end
        end
        look(math.max(line_at, time + AGAIN))
      end
    end
  end
  local wake, ticket = was and was.wake, was and was.ticket
  if again then wake, ticket = call_back(again, was) end
  ecs.set(id, "traffic_now", { at = time, own = own_at, line = line_at, ran = ran, wake = wake, ticket = ticket })
end

-- Whoever stands about in the road steps off it, to the side they are on, once who drives has waited for them a while: they walk on their own legs (`sys.wander`), and who
-- plays goes where they like.
local function steps_off(who, id)
  local w, p, q, s = ecs.get(who, "wander"), ecs.get(who, "pos"), ecs.get(id, "pos"), world.vehicle(id)
  if not w or not p or not q or not s then return end
  -- Its right, as every lane's.
  local rx, ry = -math.cos(s.heading), math.sin(s.heading)
  if (p.x - q.x) * rx + (p.y - q.y) * ry < -0.4 then rx, ry = -rx, -ry end
  if ecs.get(who, "goal") then w.sx, w.sy, w.scansa = rx, ry, OFF
  else w.dx, w.dy, w.t = rx, ry, OFF end
end

-- --- What it hears -----------------------------------------------------------------------------------------------------------------

function M.on_event(name, d)
  met = {}
  if name == "place:loaded" or name == "place:left" or name == "wanderer:joined" or name == "day:phase" then return round(name ~= "place:left") end
  if name == "timer" then return round() end
  local id = d.who
  local v = id and read(id)
  if not v or v.stays then return end
  if name == "net:near" then
    if not vanish(id, v.driver, nil, numbers().near) then next_way(id, v) end
  elseif name == "net:arrived" then
    -- It goes on along the way it was given meanwhile.
    if d.on then
      v.on, v.fails = nil, nil
      ecs.set(id, "on_road", v)
      return
    end
    if vanish(id, v.driver, nil, numbers().near) then return round() end
    v.tried, v.stuck = nil, nil
    local done
    if v.kind == "stop" then
      done = past_stop(id, v, false)
    elseif v.kind == "node" and (v.fails or 0) < 4 then
      done = v.fails and v.out and v.role == "own" and cross(id, v, false, { but = v.out }) or cross(id, v, false)
    else
      -- It has come about, or the world goes on where it did not before.
      if v.kind == "turn" then v.left = nil end
      done = onward(id, v)
    end
    if not done then gives_up(id, v) end
  elseif name == "net:left" then
    if d.why == "taken" then
      -- Somebody is there: another in a while.
      remove(id, v.driver)
      local at = ecs.first("traffic")
      local was = ecs.get(at, "traffic_now")
      ecs.set(at, "traffic_now", { at = time - 1, own = time + AGAIN, line = time + LINE_AGAIN, ran = runs(was, v.role == "line" and v.way or nil), wake = was and was.wake, ticket = was and was.ticket })
    elseif v.on then
      -- The way after the one it is on: at the end of this it looks for another.
      way_of(v.on, v)
      v.on, v.fails = nil, (v.fails or 0) + 1
      ecs.set(id, "on_road", v)
      return
    else
      -- From where it stands it does not get round that corner: by another road, if there is one.
      v.fails = (v.fails or 0) + 1
      local other = v.role == "own" and v.kind ~= "turn" and v.fails < 4 and v.out
      if not (other and onward(id, v, { but = other })) then gives_up(id, v) end
    end
  elseif name == "net:held" then
    -- Of those who wait for each other one goes, where nobody sees it; and who stands before what will not move (the end of the world that is here).
    if (d.tied and ecs.get(d.by, "on_road") or not d.by) and vanish(id, v.driver, nil, numbers().unseen) then return round() end
    -- Behind another of these one waits: the first of them has to do something. Unless they all wait for each other.
    local o = d.by and ecs.get(d.by, "on_road")
    if d.by and not o then steps_off(d.by, id) end
    if d.still >= ((not o or o.stays or d.tied) and ENOUGH or 2 * ENOUGH) then gives_up(id, v) end
  end
  round()
end

return M
