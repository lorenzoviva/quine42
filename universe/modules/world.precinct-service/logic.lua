-- Precinct ring service (T781, ADR-0432): runs runners along a precinct's closed seat purely on
-- kernel events (`place:loaded`, `place:left`, `day:phase`, `net:arrived`, `net:left`), with zero
-- per-tick Lua work. The kernel moves the bodies (`world.net_ride`); all runner state lives in
-- each entity's `track_runner` component (rule 4, never sent to clients).
local M = {}

local CHUNK = 18

local SERVICES = {
  {
    id = "ippodromo",
    net = "precinct.ippodromo.1",
    module = "npc.cavallo",
    count = 4,
    speed = 5,
    laps = 2,
    width = 4,
    tints = { "#b3261e", "#2f5fa7", "#2e7d4f", "#c9a227", "#6b3fa0", "#d0632a" },
  },
}

local BY_ID = {}
for _, s in ipairs(SERVICES) do BY_ID[s.id] = s end

local function has_net(x, y, net)
  local list = world.net_at(x, y)
  if not list then return false end
  for i = 1, #list do
    local t = list[i]
    if t and t.net == net and t.walk and t.layer == "ground" then return true end
  end
  return false
end

local function ray_mid(mx, my, dx, dy, reach, net)
  local lo, hi = nil, nil
  for d = 1, reach do
    if has_net(mx + d * dx, my + d * dy, net) then
      if not lo then lo = d end
      hi = d
    elseif lo then
      break
    end
  end
  if not lo then return nil end
  local mid = math.floor((lo + hi) / 2)
  return { x = mx + mid * dx, y = my + mid * dy, width = hi - lo + 1 }
end

local function append_leg(dst, leg, start_i)
  for i = start_i, #leg do
    local p = leg[i]
    local prev = dst[#dst]
    if not prev or prev.x ~= p.x or prev.y ~= p.y then
      dst[#dst + 1] = { x = p.x, y = p.y }
    end
  end
end

-- Discovers the full closed loop of `net` in loaded places from a hint `(x, y)` using only
-- `world.net_near`, `world.net_at` and four `world.net_route` calls (S -> W -> N -> E -> S).
local function find_ring(net, x, y)
  local seed = world.net_near(net, x, y, 12)
  if not seed then return nil end
  local scx, scy = math.floor(seed.x / CHUNK), math.floor(seed.y / CHUNK)
  local seen = {}
  local queue = { { scx, scy } }
  seen[scx .. "," .. scy] = true
  local min_cx, max_cx = scx, scx
  local min_cy, max_cy = scy, scy
  local head = 1
  while head <= #queue do
    local cur = queue[head]
    head = head + 1
    local cx, cy = cur[1], cur[2]
    if cx < min_cx then min_cx = cx end
    if cx > max_cx then max_cx = cx end
    if cy < min_cy then min_cy = cy end
    if cy > max_cy then max_cy = cy end
    local dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }
    for _, d in ipairs(dirs) do
      local nx, ny = cx + d[1], cy + d[2]
      local key = nx .. "," .. ny
      if not seen[key] and math.abs(nx - scx) <= 3 and math.abs(ny - scy) <= 3 then
        seen[key] = true
        if world.net_near(net, nx * CHUNK + CHUNK / 2, ny * CHUNK + CHUNK / 2, math.floor(CHUNK / 2)) then
          queue[#queue + 1] = { nx, ny }
        end
      end
    end
  end
  if max_cx - min_cx < 1 or max_cy - min_cy < 1 then return nil end

  local mx = math.floor(((min_cx + max_cx + 1) * CHUNK) / 2)
  local my = math.floor(((min_cy + max_cy + 1) * CHUNK) / 2)
  local reach = math.max(max_cx - min_cx + 1, max_cy - min_cy + 1) * math.floor(CHUNK / 2) + 2

  local S = ray_mid(mx, my, 0, 1, reach, net)
  local W = ray_mid(mx, my, -1, 0, reach, net)
  local N = ray_mid(mx, my, 0, -1, reach, net)
  local E = ray_mid(mx, my, 1, 0, reach, net)
  if not (S and W and N and E) then return nil end

  local l1 = world.net_route(net, S.x, S.y, W.x, W.y)
  if not l1 then return nil end
  local l2 = world.net_route(net, W.x, W.y, N.x, N.y)
  if not l2 then return nil end
  local l3 = world.net_route(net, N.x, N.y, E.x, E.y)
  if not l3 then return nil end
  local l4 = world.net_route(net, E.x, E.y, S.x, S.y)
  if not l4 then return nil end

  local ring = {}
  append_leg(ring, l1, 1)
  append_leg(ring, l2, 2)
  append_leg(ring, l3, 2)
  append_leg(ring, l4, 2)
  if #ring < 8 or #ring > 512 then return nil end

  local checks = {}
  local n = #ring - 1
  for i = 0, 7 do
    local p = ring[1 + math.floor((i * n) / 8)]
    checks[#checks + 1] = { x = p.x, y = p.y }
  end
  local width = math.min(S.width, W.width, N.width, E.width)
  return { points = ring, checks = checks, width = width }
end

local function path_length(pts)
  local total = 0
  for i = 2, #pts do
    local dx = pts[i].x - pts[i - 1].x
    local dy = pts[i].y - pts[i - 1].y
    total = total + math.sqrt(dx * dx + dy * dy)
  end
  return total
end

local function index_at_dist(pts, dist)
  local acc = 0
  for i = 2, #pts do
    local dx = pts[i].x - pts[i - 1].x
    local dy = pts[i].y - pts[i - 1].y
    local seg = math.sqrt(dx * dx + dy * dy)
    if acc + seg >= dist then return i - 1 end
    acc = acc + seg
  end
  return #pts
end

local function target_at(pts, k, lane, closed)
  local p = pts[k]
  local n = #pts
  local same_end = closed and n > 2 and pts[1].x == pts[n].x and pts[1].y == pts[n].y
  local m = same_end and (n - 1) or n
  local w = math.max(1, math.min(3, math.floor(m / 4)))
  local i = closed and (((k - 1) % m) + 1) or math.max(1, math.min(n, k))
  local prev = closed and pts[((i - 1 - w) % m) + 1] or pts[math.max(1, i - w)]
  local nextp = closed and pts[((i - 1 + w) % m) + 1] or pts[math.min(n, i + w)]
  local dx, dy = nextp.x - prev.x, nextp.y - prev.y
  local len = math.sqrt(dx * dx + dy * dy)
  if len < 1e-6 then
    local a = closed and pts[((i - 2) % m) + 1] or pts[math.max(1, i - 1)]
    local b = closed and pts[(i % m) + 1] or pts[math.min(n, i + 1)]
    dx, dy = b.x - a.x, b.y - a.y
    len = math.sqrt(dx * dx + dy * dy)
  end
  local yaw = len > 1e-6 and math.atan(dx, dy) or 0
  if not lane or lane == 0 or len < 1e-6 then
    return p.x + 0.5, p.y + 0.5, yaw
  end
  return p.x + 0.5 + (-dy / len) * lane, p.y + 0.5 + (dx / len) * lane, yaw
end

-- Checks that every vertex and intermediate segment sample of `pts` at offset `lane` stays strictly inside `net`.
local function lane_fits(pts, lane, net, closed)
  local px, py = nil, nil
  for i = 1, #pts do
    local x, y = target_at(pts, i, lane, closed)
    if not has_net(math.floor(x), math.floor(y), net) then return false end
    if px then
      local mx, my = (px + x) * 0.5, (py + y) * 0.5
      if not has_net(math.floor(mx), math.floor(my), net) then return false end
    end
    px, py = x, y
  end
  return true
end

-- Picks the lateral offset closest to `wanted` whose entire course remains inside `net`.
local function fit_lane(pts, wanted, net, closed)
  if wanted == 0 then return 0 end
  for _, scale in ipairs({ 1, 0.85, 0.7, 0.55, 0.4, 0.25, 0 }) do
    local l = wanted * scale
    if lane_fits(pts, l, net, closed) then return l end
  end
  return 0
end

-- Elapsed seconds since the start of the current day phase (aligned with `day:phase` transitions).
local function phase_elapsed(d)
  local len = d.length or 600
  local f = (d.seconds or 0) / len
  if d.phase == "day" then
    return math.max(0, (f - 0.12) * len)
  elseif d.phase == "evening" then
    return math.max(0, (f - 0.42) * len)
  elseif d.phase == "night" then
    return math.max(0, (f - 0.58) * len)
  else
    return math.max(0, (f >= 0.96 and (f - 0.96) or (f + 0.04)) * len)
  end
end

local function runners_of(service_id)
  local out = {}
  ecs.each("track_runner", function(id, tr)
    if tr and (not service_id or tr.service == service_id) then
      out[#out + 1] = { id = id, tr = tr }
    end
  end)
  return out
end

local function ring_still_loaded(checks, net)
  if type(checks) ~= "table" or #checks == 0 then return false end
  for i = 1, #checks do
    local c = checks[i]
    if not c or not has_net(c.x, c.y, net) then return false end
  end
  return true
end

local function launch_ride(id, pts, speed, laps, lane, closed)
  if world.net_ride(id, pts, { speed = speed, laps = laps, lane = lane }) then
    return lane, true
  end
  if lane ~= 0 then
    local sx, sy = target_at(pts, 1, 0, closed)
    local pos = ecs.get(id, "pos")
    if pos then
      pos.x = sx
      pos.y = sy
    end
    if world.net_ride(id, pts, { speed = speed, laps = laps, lane = 0 }) then
      return 0, true
    end
  end
  return lane, false
end

local function spawn_service(svc, ring)
  local pts = ring.points
  local L = path_length(pts)
  if L <= 0 then return end
  local d = world.day()
  local elapsed = phase_elapsed(d)
  local width = math.min(svc.width or 4, ring.width or 4)
  local half = math.max(0, width / 2 - 1.0)

  for k = 0, svc.count - 1 do
    local pace = 0.85 + world.draw("precinct_pace:" .. svc.id, k, 0) * 0.15
    local speed = svc.speed * pace
    local wanted_lane = svc.count > 1 and (-half + (2 * half * k) / (svc.count - 1)) or 0
    local lane = fit_lane(pts, wanted_lane, svc.net, true)
    local traveled = elapsed * speed
    local total = svc.laps * L
    local running = traveled < total
    local idx = 1
    local rem_laps = svc.laps
    local use_pts = pts
    local use_laps = svc.laps
    local more_laps = 0
    local closed = true

    if running and traveled > 0.5 then
      local done_laps = math.floor(traveled / L)
      rem_laps = svc.laps - done_laps
      idx = index_at_dist(pts, traveled - done_laps * L)
      if idx >= #pts - 1 then
        if rem_laps > 1 then
          idx = 1
          use_laps = rem_laps - 1
        else
          running = false
          idx = 1
        end
      elseif idx > 1 then
        local tail = {}
        for i = idx, #pts do tail[#tail + 1] = pts[i] end
        use_pts = tail
        use_laps = 1
        more_laps = math.max(0, rem_laps - 1)
        closed = false
        lane = fit_lane(use_pts, lane, svc.net, false)
      else
        use_laps = rem_laps
      end
    end

    local sx, sy, yaw = target_at(use_pts, 1, lane, closed)
    local id = world.spawn(svc.module, sx, sy)
    if not id then return end
    local fc = ecs.get(id, "form")
    if fc then
      if svc.tints and #svc.tints > 0 then
        fc.tint = svc.tints[(k % #svc.tints) + 1]
      end
      fc.yaw = yaw
    end

    local started = false
    local actual_lane = lane
    if running then
      actual_lane, started = launch_ride(id, use_pts, speed, use_laps, lane, closed)
    end
    ecs.set(id, "activity", started and { kind = "run", still = false } or { kind = "stand", still = true })
    ecs.set(id, "track_runner", {
      service = svc.id,
      net = svc.net,
      k = k,
      speed = speed,
      lane = actual_lane,
      more_laps = started and more_laps or 0,
      running = started,
      checks = ring.checks,
    })
  end
end

local function on_place_loaded(data)
  if type(data.x) ~= "number" or type(data.y) ~= "number" then return end
  for _, svc in ipairs(SERVICES) do
    local existing = runners_of(svc.id)
    if #existing == 0 then
      local ring = find_ring(svc.net, data.x, data.y)
      if ring then spawn_service(svc, ring) end
    end
  end
end

local function on_place_left()
  local all = runners_of(nil)
  if #all == 0 then return end
  local checked = {}
  for _, item in ipairs(all) do
    local sid = item.tr.service
    if checked[sid] == nil then
      checked[sid] = ring_still_loaded(item.tr.checks, item.tr.net)
    end
    if not checked[sid] then
      world.release(item.id)
      ecs.destroy(item.id)
    end
  end
end

local function on_day_phase()
  local all = runners_of(nil)
  if #all == 0 then return end
  local by_svc = {}
  for _, item in ipairs(all) do
    local sid = item.tr.service
    if not by_svc[sid] then by_svc[sid] = {} end
    by_svc[sid][#by_svc[sid] + 1] = item
  end
  for sid, list in pairs(by_svc) do
    local svc = BY_ID[sid]
    if svc then
      local any_running = false
      for _, item in ipairs(list) do
        if item.tr.running then any_running = true end
      end
      if not any_running then
        local first = list[1]
        local c = first.tr.checks and first.tr.checks[1]
        local ring = c and find_ring(svc.net, c.x, c.y)
        if ring then
          for _, item in ipairs(list) do
            local sx, sy, yaw = target_at(ring.points, 1, item.tr.lane, true)
            local pos = ecs.get(item.id, "pos")
            if pos then
              pos.x = sx
              pos.y = sy
            end
            local fc = ecs.get(item.id, "form")
            if fc then fc.yaw = yaw end
            local actual_lane, started = launch_ride(item.id, ring.points, item.tr.speed, svc.laps, item.tr.lane, true)
            item.tr.lane = actual_lane
            item.tr.more_laps = 0
            item.tr.running = started
            item.tr.checks = ring.checks
            ecs.set(item.id, "activity", started and { kind = "run", still = false } or { kind = "stand", still = true })
          end
        end
      end
    end
  end
end

local function on_net_ended(data, arrived)
  if type(data.who) ~= "number" then return end
  local tr = ecs.get(data.who, "track_runner")
  if not tr then return end
  if arrived and tr.more_laps and tr.more_laps > 0 then
    local c = tr.checks and tr.checks[1]
    local ring = c and find_ring(tr.net, c.x, c.y)
    if ring then
      local more = tr.more_laps
      tr.more_laps = 0
      local actual_lane, started = launch_ride(data.who, ring.points, tr.speed, more, tr.lane, true)
      tr.lane = actual_lane
      tr.running = started
      ecs.set(data.who, "activity", started and { kind = "run", still = false } or { kind = "stand", still = true })
      return
    end
  end
  tr.more_laps = 0
  tr.running = false
  ecs.set(data.who, "activity", { kind = "stand", still = true })
end

function M.on_event(name, data)
  if type(data) ~= "table" then return end
  if name == "place:loaded" then
    on_place_loaded(data)
  elseif name == "place:left" then
    on_place_left()
  elseif name == "day:phase" then
    on_day_phase()
  elseif name == "net:arrived" then
    on_net_ended(data, true)
  elseif name == "net:left" then
    on_net_ended(data, false)
  end
end

return M
