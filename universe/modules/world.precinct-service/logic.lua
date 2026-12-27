-- Precinct ring service (T781, T806, ADR-0432): runs runners along the closed seat of the precincts that say what runs on it, purely on
-- kernel events (`place:loaded`, `place:left`, `day:phase`, `net:arrived`, `net:left`), with zero
-- per-tick Lua work. The kernel moves the bodies (`world.net_ride`); all runner state lives in
-- each entity's `track_runner` component (rule 4, never sent to clients).
-- T831: between two races and at night the runners stand in the stalls of the stables, where the precinct has them (`stable`, in
-- the frame of its model); they walk to the start and back a step a tick, by an event the module says to itself only while one walks.
local M = {}

local CHUNK = 18
local STEP = 2
local STAGGER = 0.6

-- What a race of horses is, whatever precinct it is run on: a spot, not a module (whatever horse the world has, its own first, else the seed's).
local RACE = {
  runs = "race.runner",
  count = 4,
  speed = 5,
  laps = 2,
  -- The parts of the day without a race.
  rest = { night = true },
  -- The stables, in tiles from the middle of their model, its front toward +y: the way out (the aisle, the doorway, before it), the
  -- stalls nearest the door first, where a horse stands in one with its head over the half door.
  stable = { model = "impianto-scuderia", aisle = -1.25, door = 1.6, front = 3.4, y = 0.45, stalls = { -1.56, 1.56, -3.62, 3.62, -5.75, 5.75 }, walk = 2, lead = 9 },
  tints = { "#b3261e", "#2f5fa7", "#2e7d4f", "#c9a227", "#6b3fa0", "#d0632a" },
}

local STEP_EVENT = "precinct_step"

-- What the kernel gives is a table for `type` since 0.14.54 (T804); on a kernel of before it is a
-- `userdata`: accept both (same convention as `world.terrain`).
local function is_data(v)
  local t = type(v)
  return t == "table" or t == "userdata"
end

-- The services of the world (T795, ADR-0454): one for every precinct whose voice says what runs on its ring, whoever wrote it (`world.precincts`).
-- Read once a tick: many places may load in one. A voice of a universe born before says nothing, or the horse by its module: it is the race.
local read_at, read_list = nil, {}
local function services()
  if read_at == time then return read_list end
  local out = {}
  local rows = world.precincts()
  if is_data(rows) then
    for i = 1, #rows do
      local r = rows[i]
      local runs = r.runs
      if runs == "npc.cavallo" or (not runs and r.id == "ippodromo") then runs = RACE.runs end
      if r.ring and runs then
        local race = runs == RACE.runs
        out[#out + 1] = {
          id = r.id,
          net = r.ring,
          module = runs,
          count = r.count or RACE.count,
          speed = r.speed or RACE.speed,
          laps = r.laps or RACE.laps,
          width = r.lane or 4,
          rest = race and RACE.rest or nil,
          stable = race and RACE.stable or nil,
          tints = race and RACE.tints or nil,
        }
      end
    end
  end
  read_at, read_list = time, out
  return out
end

local function service_of(id)
  for _, s in ipairs(services()) do
    if s.id == id then return s end
  end
  return nil
end

local function net_level_at(cache, x, y, net)
  local k = x .. "," .. y
  if cache then
    local hit = cache[k]
    if hit ~= nil then return hit or nil end
  end
  local list = world.net_at(x, y)
  local lv = false
  if is_data(list) then
    for i = 1, #list do
      local t = list[i]
      if t and t.net == net and t.walk and t.layer == "ground" then
        lv = t.level or 0
        break
      end
    end
  end
  if cache then cache[k] = lv end
  return lv or nil
end

local function has_net(x, y, net, cache)
  return net_level_at(cache, x, y, net) ~= nil
end

local function ray_mid(mx, my, dx, dy, reach, net, cache)
  local lo, hi = nil, nil
  for d = 1, reach do
    if has_net(mx + d * dx, my + d * dy, net, cache) then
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

-- Signed angular sweep of a tile path around interior point `(mx, my)` (screen coords: S -> W -> N -> E -> S is +2*pi).
local function leg_sweep(leg, mx, my)
  if not is_data(leg) or #leg < 2 then return 0 end
  local total = 0
  for i = 2, #leg do
    local a1 = math.atan(leg[i - 1].y - my, leg[i - 1].x - mx)
    local a2 = math.atan(leg[i].y - my, leg[i].x - mx)
    local da = a2 - a1
    if da > math.pi then da = da - 2 * math.pi
    elseif da < -math.pi then da = da + 2 * math.pi end
    total = total + da
  end
  return total
end

-- Squared distance from `(x, y)` to the nearest tile outside `net` (capped at 8), used to center curves inside wide strips.
local function tile_clearance(cache, clear_cache, x, y, net)
  local k = x .. "," .. y
  local hit = clear_cache[k]
  if hit ~= nil then return hit end
  if not has_net(x, y, net, cache) then
    clear_cache[k] = 0
    return 0
  end
  if not (has_net(x + 1, y, net, cache) and has_net(x - 1, y, net, cache)
      and has_net(x, y + 1, net, cache) and has_net(x, y - 1, net, cache)) then
    clear_cache[k] = 1
    return 1
  end
  if not (has_net(x + 1, y + 1, net, cache) and has_net(x + 1, y - 1, net, cache)
      and has_net(x - 1, y + 1, net, cache) and has_net(x - 1, y - 1, net, cache)) then
    clear_cache[k] = 2
    return 2
  end
  if not (has_net(x + 2, y, net, cache) and has_net(x - 2, y, net, cache)
      and has_net(x, y + 2, net, cache) and has_net(x, y - 2, net, cache)) then
    clear_cache[k] = 4
    return 4
  end
  if not (has_net(x + 2, y + 1, net, cache) and has_net(x + 2, y - 1, net, cache)
      and has_net(x - 2, y + 1, net, cache) and has_net(x - 2, y - 1, net, cache)
      and has_net(x + 1, y + 2, net, cache) and has_net(x - 1, y + 2, net, cache)
      and has_net(x + 1, y - 2, net, cache) and has_net(x - 1, y - 2, net, cache)) then
    clear_cache[k] = 5
    return 5
  end
  clear_cache[k] = 8
  return 8
end

local function has_unique_tiles(pts)
  local seen = {}
  for i = 1, #pts - 1 do
    local k = pts[i].x .. "," .. pts[i].y
    if seen[k] then return false end
    seen[k] = true
  end
  return true
end

-- Replaces 4-connected staircase elbows on curves with 8-connected diagonal steps (`readPoints` accepts
-- 8-connectivity) and nudges curve vertices toward the middle of the strip, preserving uniqueness, step
-- limits, closure and winding so all four lanes get wide, even clearance around the entire ring.
local function smooth_ring(raw_ring, net, cache, mx, my)
  local cur = {}
  for i = 1, #raw_ring - 1 do
    cur[i] = { x = raw_ring[i].x, y = raw_ring[i].y }
  end

  for _ = 1, 4 do
    local next_pts = { cur[1] }
    local n = #cur
    local changed = false
    for i = 2, n do
      local prev = next_pts[#next_pts]
      local a = cur[i]
      local b = cur[(i % n) + 1]
      local can_cut = (#next_pts + (n - i)) >= 8
        and math.abs(prev.x - b.x) == 1 and math.abs(prev.y - b.y) == 1
        and math.abs(prev.x - a.x) + math.abs(prev.y - a.y) == 1
        and math.abs(a.x - b.x) + math.abs(a.y - b.y) == 1
      if can_cut then
        local lp = net_level_at(cache, prev.x, prev.y, net)
        local lb = net_level_at(cache, b.x, b.y, net)
        if lp and lb and math.abs(lp - lb) <= STEP then
          changed = true
        else
          next_pts[#next_pts + 1] = a
        end
      else
        next_pts[#next_pts + 1] = a
      end
    end
    cur = next_pts
    if not changed then break end
  end

  local clear_cache = {}
  local n = #cur
  for _ = 1, 4 do
    local changed = false
    local used = {}
    for i = 1, n do used[cur[i].x .. "," .. cur[i].y] = true end
    for i = 2, n do
      local prev = cur[i - 1]
      local a = cur[i]
      local next_p = cur[(i % n) + 1]
      local lp = net_level_at(cache, prev.x, prev.y, net)
      local ln = net_level_at(cache, next_p.x, next_p.y, net)
      if lp and ln then
        local best_c = tile_clearance(cache, clear_cache, a.x, a.y, net)
        local bx, by = nil, nil
        for dy = -1, 1 do
          for dx = -1, 1 do
            if dx ~= 0 or dy ~= 0 then
              local nx, ny = a.x + dx, a.y + dy
              if math.max(math.abs(nx - prev.x), math.abs(ny - prev.y)) <= 1
                  and math.max(math.abs(nx - next_p.x), math.abs(ny - next_p.y)) <= 1 then
                local nk = nx .. "," .. ny
                if not used[nk] then
                  local lv = net_level_at(cache, nx, ny, net)
                  if lv and math.abs(lv - lp) <= STEP and math.abs(lv - ln) <= STEP then
                    local c = tile_clearance(cache, clear_cache, nx, ny, net)
                    if c > best_c then
                      best_c = c
                      bx, by = nx, ny
                    end
                  end
                end
              end
            end
          end
        end
        if bx then
          used[a.x .. "," .. a.y] = nil
          cur[i] = { x = bx, y = by }
          used[bx .. "," .. by] = true
          changed = true
        end
      end
    end
    if not changed then break end
  end

  cur[#cur + 1] = { x = cur[1].x, y = cur[1].y }
  if #cur < 8 or not has_unique_tiles(cur) then return raw_ring end
  local sweep = leg_sweep(cur, mx, my)
  if math.abs(sweep - 2 * math.pi) > 0.25 then return raw_ring end
  return cur
end

-- Discovers the full closed loop of `net` in loaded places from a hint `(x, y)` using only
-- `world.net_near`, `world.net_at` and four `world.net_route` calls (S -> W -> N -> E -> S).
-- Rejects incomplete/backtracking loops: requires closure, zero repeated tiles and +pi/2 sweep per leg.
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
  local half_chunk = math.floor(CHUNK / 2)
  local probe_r = math.max(1, half_chunk - 1)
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
        local hit = world.net_near(net, nx * CHUNK + half_chunk, ny * CHUNK + half_chunk, probe_r)
        if hit and math.floor(hit.x / CHUNK) == nx and math.floor(hit.y / CHUNK) == ny then
          queue[#queue + 1] = { nx, ny }
        end
      end
    end
  end
  if max_cx - min_cx < 1 or max_cy - min_cy < 1 then return nil end

  local mx = math.floor(((min_cx + max_cx + 1) * CHUNK) / 2)
  local my = math.floor(((min_cy + max_cy + 1) * CHUNK) / 2)
  local cache = {}
  if has_net(mx, my, net, cache) then return nil end
  local reach = math.max(max_cx - min_cx + 1, max_cy - min_cy + 1) * half_chunk + 2

  local S = ray_mid(mx, my, 0, 1, reach, net, cache)
  local W = ray_mid(mx, my, -1, 0, reach, net, cache)
  local N = ray_mid(mx, my, 0, -1, reach, net, cache)
  local E = ray_mid(mx, my, 1, 0, reach, net, cache)
  if not (S and W and N and E) then return nil end

  local l1 = world.net_route(net, S.x, S.y, W.x, W.y)
  if not l1 then return nil end
  local l2 = world.net_route(net, W.x, W.y, N.x, N.y)
  if not l2 then return nil end
  local l3 = world.net_route(net, N.x, N.y, E.x, E.y)
  if not l3 then return nil end
  local l4 = world.net_route(net, E.x, E.y, S.x, S.y)
  if not l4 then return nil end

  local s1 = leg_sweep(l1, mx, my)
  local s2 = leg_sweep(l2, mx, my)
  local s3 = leg_sweep(l3, mx, my)
  local s4 = leg_sweep(l4, mx, my)
  if s1 < 1.0 or s1 > 2.2 or s2 < 1.0 or s2 > 2.2 or s3 < 1.0 or s3 > 2.2 or s4 < 1.0 or s4 > 2.2 then
    return nil
  end
  if math.abs((s1 + s2 + s3 + s4) - 2 * math.pi) > 0.25 then return nil end

  local raw_ring = {}
  append_leg(raw_ring, l1, 1)
  append_leg(raw_ring, l2, 2)
  append_leg(raw_ring, l3, 2)
  append_leg(raw_ring, l4, 2)
  if #raw_ring < 8 or #raw_ring > 512 then return nil end
  if raw_ring[1].x ~= raw_ring[#raw_ring].x or raw_ring[1].y ~= raw_ring[#raw_ring].y then return nil end
  if not has_unique_tiles(raw_ring) then return nil end

  local ring = smooth_ring(raw_ring, net, cache, mx, my)

  -- One check tile per distinct chunk of the ring so unloading any track chunk stops the race
  -- while unloading any place outside the track leaves the race untouched.
  local checks = {}
  local chunk_seen = {}
  local function record_chunks(pts)
    for i = 1, #pts - 1 do
      local p = pts[i]
      local ck = math.floor(p.x / CHUNK) .. "," .. math.floor(p.y / CHUNK)
      if not chunk_seen[ck] then
        chunk_seen[ck] = true
        checks[#checks + 1] = { x = p.x, y = p.y }
      end
    end
  end
  record_chunks(ring)
  record_chunks(raw_ring)

  local width = math.min(S.width, W.width, N.width, E.width)
  return { points = ring, checks = checks, width = width, cache = cache }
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
local function lane_fits(pts, lane, net, closed, cache)
  local px, py = nil, nil
  for i = 1, #pts do
    local x, y = target_at(pts, i, lane, closed)
    if not has_net(math.floor(x), math.floor(y), net, cache) then return false end
    if px then
      local mx, my = (px + x) * 0.5, (py + y) * 0.5
      if not has_net(math.floor(mx), math.floor(my), net, cache) then return false end
    end
    px, py = x, y
  end
  return true
end

-- Computes `count` equally spaced lanes shifted/shrunk together as a group inside the valid
-- lateral interval of `pts`, targeting `width - 1` total span (±1.5, ±0.5 on a 4-tile track).
local function compute_lanes(pts, count, width, net, cache)
  if count <= 1 then return { 0 } end
  local max_lane = math.min(3.0, width)
  local base = 0
  if not lane_fits(pts, 0, net, true, cache) then
    for s = -8, 8 do
      local cand = s * 0.25
      if lane_fits(pts, cand, net, true, cache) then
        base = cand
        break
      end
    end
  end

  local function find_bound(dir)
    local good = base
    local step = 0.25
    local probe = base + step * dir
    while math.abs(probe) <= max_lane + 1e-9 do
      local clamped = dir > 0 and math.min(max_lane, probe) or math.max(-max_lane, probe)
      if lane_fits(pts, clamped, net, true, cache) then
        good = clamped
        if math.abs(clamped) >= max_lane - 1e-9 then return good end
        probe = probe + step * dir
      else
        local bad = clamped
        for _ = 1, 6 do
          local mid = (good + bad) * 0.5
          if lane_fits(pts, mid, net, true, cache) then good = mid else bad = mid end
        end
        return good
      end
    end
    return good
  end

  local lo = find_bound(-1)
  local hi = find_bound(1)
  local margin = math.min(0.10, math.max(0, (hi - lo) * 0.05))
  local safe_lo = lo + margin
  local safe_hi = hi - margin
  local avail = math.max(0, safe_hi - safe_lo)
  local want_span = math.max(0, width - 1.0)
  local span = math.min(want_span, avail)
  local mid = (safe_lo + safe_hi) * 0.5

  for _ = 1, 8 do
    local lanes = {}
    local all_ok = true
    for k = 0, count - 1 do
      local l = mid - span * 0.5 + (span * k) / (count - 1)
      lanes[k + 1] = l
      if not lane_fits(pts, l, net, true, cache) then all_ok = false end
    end
    if all_ok then return lanes end
    span = span * 0.85
  end
  local fallback = {}
  for k = 1, count do fallback[k] = mid end
  return fallback
end

local function rotate_ring(pts, start_i)
  local m = #pts - 1
  if start_i <= 1 or start_i > m then return pts end
  local out = {}
  for i = start_i, m do out[#out + 1] = pts[i] end
  for i = 1, start_i do out[#out + 1] = pts[i] end
  return out
end

local function ring_metrics(pts, lane)
  local xs, ys, cum = {}, {}, { 0 }
  local n = #pts
  for i = 1, n do
    local x, y = target_at(pts, i, lane, true)
    xs[i], ys[i] = x, y
    if i > 1 then
      local dx, dy = x - xs[i - 1], y - ys[i - 1]
      cum[i] = cum[i - 1] + math.sqrt(dx * dx + dy * dy)
    end
  end
  return xs, ys, cum, cum[n]
end

local function sample_ring(pts, xs, ys, cum, L, dist)
  local m = #pts - 1
  local d = L > 0 and (((dist % L) + L) % L) or 0
  local seg_i = 1
  for i = 1, m do
    if cum[i + 1] >= d or i == m then
      seg_i = i
      break
    end
  end
  local seg = cum[seg_i + 1] - cum[seg_i]
  local frac = seg > 1e-6 and math.max(0, math.min(1, (d - cum[seg_i]) / seg)) or 0
  local sx = xs[seg_i] + (xs[seg_i + 1] - xs[seg_i]) * frac
  local sy = ys[seg_i] + (ys[seg_i + 1] - ys[seg_i]) * frac
  local dx, dy = xs[seg_i + 1] - xs[seg_i], ys[seg_i + 1] - ys[seg_i]
  local yaw = (dx * dx + dy * dy > 1e-12) and math.atan(dx, dy) or 0
  local next_i = frac < 0.05 and seg_i or ((seg_i % m) + 1)
  return sx, sy, yaw, next_i
end

-- Plans one runner's spawn pose, path and remaining laps for the current `elapsed` phase time.
local function plan_runner(pts, lane, k, speed, laps, elapsed)
  local xs, ys, cum, L = ring_metrics(pts, lane)
  if L <= 0 then return nil end
  local stagger = k * STAGGER
  local traveled = elapsed * speed
  local total = laps * L
  if traveled >= total then
    local sx, sy, yaw = sample_ring(pts, xs, ys, cum, L, -stagger)
    return { sx = sx, sy = sy, yaw = yaw, lane = lane, running = false, more_laps = 0, closed = true }
  end
  if traveled <= stagger + 0.5 then
    local sx, sy, yaw, next_i = sample_ring(pts, xs, ys, cum, L, traveled - stagger)
    local use_pts = rotate_ring(pts, next_i)
    return {
      sx = sx, sy = sy, yaw = yaw, lane = lane,
      use_pts = use_pts, use_laps = laps, more_laps = 0, closed = true, running = true,
    }
  end
  local pos_dist = traveled - stagger
  local done_laps = math.floor(pos_dist / L)
  local lap_dist = pos_dist - done_laps * L
  local rem_laps = laps - done_laps
  local sx, sy, yaw, next_i = sample_ring(pts, xs, ys, cum, L, lap_dist)
  if next_i == 1 then
    if lap_dist < L * 0.5 then
      return { sx = sx, sy = sy, yaw = yaw, lane = lane, use_pts = pts, use_laps = rem_laps, more_laps = 0, closed = true, running = true }
    elseif rem_laps > 1 then
      return { sx = sx, sy = sy, yaw = yaw, lane = lane, use_pts = pts, use_laps = rem_laps - 1, more_laps = 0, closed = true, running = true }
    else
      return { sx = sx, sy = sy, yaw = yaw, lane = lane, running = false, more_laps = 0, closed = true }
    end
  end
  local tail = {}
  for i = next_i, #pts do tail[#tail + 1] = pts[i] end
  return {
    sx = sx, sy = sy, yaw = yaw, lane = lane,
    use_pts = tail, use_laps = 1, more_laps = math.max(0, rem_laps - 1), closed = false, running = true,
  }
end

-- Elapsed seconds since the start of the current day phase (aligned with `day:phase` transitions).
local function phase_elapsed(d)
  if not is_data(d) then return 0 end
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
  if not is_data(checks) or #checks == 0 then return false end
  for i = 1, #checks do
    local c = checks[i]
    if not c or not has_net(c.x, c.y, net) then return false end
  end
  return true
end

local function save_hint(service_id, x, y)
  local key = "hint:" .. service_id
  local prev = world.store_get(key)
  if is_data(prev) and prev.x == x and prev.y == y then return end
  world.store_set(key, { x = x, y = y })
end

local PROBE_OFFSETS = {
  { 0, 0 }, { 36, 0 }, { -36, 0 }, { 0, 36 }, { 0, -36 },
  { 36, 36 }, { 36, -36 }, { -36, 36 }, { -36, -36 },
}

-- Finds a service's ring even without a fresh `place:loaded` (used on `day:phase` recovery):
-- checks the saved hint first, then probes around loaded wanderers.
local function find_ring_for_service(svc)
  local h = world.store_get("hint:" .. svc.id)
  if is_data(h) and type(h.x) == "number" and type(h.y) == "number" then
    local ring = find_ring(svc.net, h.x, h.y)
    if ring then return ring end
  end
  local origins = {}
  local ws = world.wanderers()
  if is_data(ws) and #ws > 0 then
    for i = 1, #ws do
      local w = ws[i]
      if w and type(w.x) == "number" and type(w.y) == "number" then
        origins[#origins + 1] = { x = w.x, y = w.y }
      end
    end
  else
    local pp = world.player_pos()
    if is_data(pp) and type(pp.x) == "number" and type(pp.y) == "number" then
      origins[#origins + 1] = { x = pp.x, y = pp.y }
    end
  end
  for _, o in ipairs(origins) do
    for _, off in ipairs(PROBE_OFFSETS) do
      local seed = world.net_near(svc.net, o.x + off[1], o.y + off[2], 18)
      if seed then
        local ring = find_ring(svc.net, seed.x, seed.y)
        if ring then
          save_hint(svc.id, ring.checks[1].x, ring.checks[1].y)
          return ring
        end
      end
    end
  end
  return nil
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

-- The stables of a service beside its ring: where they stand and how they are turned, or nil where the precinct has none (their
-- model not of the library, their lot still a ghost).
local function find_stable(svc, ring)
  local s = svc.stable
  if not s then return nil end
  local best, best_d = nil, 20 * 20
  ecs.each("structure, form, pos", function(_, _, f, p)
    if f.model ~= s.model then return end
    for i = 1, #ring.points, 4 do
      local q = ring.points[i]
      local dx, dy = q.x + 0.5 - p.x, q.y + 0.5 - p.y
      local d = dx * dx + dy * dy
      if d < best_d then best, best_d = { x = p.x, y = p.y, yaw = f.yaw or 0 }, d end
    end
  end)
  return best
end

-- A point of the frame of the stables, in the world.
local function from_stable(st, lx, ly)
  local c, s = math.cos(st.yaw), math.sin(st.yaw)
  return { x = st.x + lx * c + ly * s, y = st.y - lx * s + ly * c }
end

-- The same ring from its tile nearest to `(x, y)`.
local function ring_from(pts, x, y)
  local best, best_d = 1, math.huge
  for i = 1, #pts - 1 do
    local dx, dy = pts[i].x + 0.5 - x, pts[i].y + 0.5 - y
    local d = dx * dx + dy * dy
    if d < best_d then best, best_d = i, d end
  end
  return rotate_ring(pts, best)
end

-- A ring made ready for its service: with its stables, the race starts and ends before their door.
local function with_stable(svc, ring)
  if not ring then return nil end
  local st = find_stable(svc, ring)
  if st then
    ring.stable = st
    local front = from_stable(st, 0, svc.stable.front)
    ring.points = ring_from(ring.points, front.x, front.y)
  end
  return ring
end

-- The way between the stall of runner `k` and the front of the stables: out of the stall, along the aisle, through the door.
local function stall_way(svc, st, k)
  local s = svc.stable
  local lx = s.stalls[(k % #s.stalls) + 1]
  return {
    from_stable(st, lx, s.y),
    from_stable(st, lx, s.aisle),
    from_stable(st, 0, s.aisle),
    from_stable(st, 0, s.door),
    from_stable(st, 0, s.front),
  }
end

local function stand(id)
  ecs.set(id, "activity", { kind = "stand", still = true })
end

-- Sends a runner along `way` (a list of points): a step a tick, from the next one.
local function walk(id, tr, way, state)
  tr.way = way
  tr.at = 1
  tr.state = state
  ecs.set(id, "activity", { kind = "run", still = false })
end

local function say_step()
  bus.emit(STEP_EVENT, { t = time })
end

-- Home: from where it is to the front of the stables and into its stall.
local function send_home(svc, id, tr)
  if not is_data(tr.stable) or not svc.stable then return false end
  local out = stall_way(svc, tr.stable, tr.k)
  local way = {}
  for i = #out, 1, -1 do way[#way + 1] = out[i] end
  walk(id, tr, way, "in")
  return true
end

-- Plans all `svc.count` runners together; if any mid-race open tail fails `lane_fits`, scales all lanes
-- uniformly around their midpoint so runners always stay evenly separated.
local function plan_all_runners(svc, ring, speeds, elapsed)
  local pts = ring.points
  local width = math.min(svc.width or 4, ring.width or 4)
  local lanes = compute_lanes(pts, svc.count, width, svc.net, ring.cache)
  local mid = (lanes[1] + lanes[#lanes]) * 0.5
  local base_span = lanes[#lanes] - lanes[1]
  local scale = 1.0

  for attempt = 1, 8 do
    local plans = {}
    local all_ok = true
    for k = 0, svc.count - 1 do
      local lane = svc.count > 1 and (mid - base_span * scale * 0.5 + (base_span * scale * k) / (svc.count - 1)) or lanes[1]
      local pl = plan_runner(pts, lane, k, speeds[k + 1], svc.laps, elapsed)
      if not pl then return nil end
      if pl.running and not pl.closed and not lane_fits(pl.use_pts, lane, svc.net, false, ring.cache) then
        all_ok = false
      end
      plans[k + 1] = pl
    end
    if all_ok or attempt == 8 then return plans end
    scale = scale * 0.85
  end
  return nil
end

local function spawn_service(svc, ring)
  with_stable(svc, ring)
  local st = ring.stable
  local today = world.day()
  local elapsed = phase_elapsed(today)
  if st then elapsed = math.max(0, elapsed - svc.stable.lead) end
  local rest = svc.rest and is_data(today) and svc.rest[today.phase]
  local speeds = {}
  for k = 0, svc.count - 1 do
    local pace = 0.85 + world.draw("precinct_pace:" .. svc.id, k, 0) * 0.15
    speeds[k + 1] = svc.speed * pace
  end
  local plans = plan_all_runners(svc, ring, speeds, elapsed)
  if not plans then return end

  if #ring.checks > 0 then
    save_hint(svc.id, ring.checks[1].x, ring.checks[1].y)
  end

  for k = 0, svc.count - 1 do
    local pl = plans[k + 1]
    local speed = speeds[k + 1]
    if rest then pl.running = false end
    -- Between two races, and at night, in its stall.
    local stalled = st and not pl.running
    if stalled then
      local home = stall_way(svc, st, k)[1]
      pl.sx, pl.sy, pl.yaw = home.x, home.y, st.yaw
    end
    local id = world.spawn(svc.module, pl.sx, pl.sy)
    if not id then return end
    local fc = ecs.get(id, "form")
    if fc then
      if svc.tints and #svc.tints > 0 then
        fc.tint = svc.tints[(k % #svc.tints) + 1]
      end
      fc.yaw = pl.yaw
    end

    local started = false
    local actual_lane = pl.lane
    if pl.running then
      actual_lane, started = launch_ride(id, pl.use_pts, speed, pl.use_laps, pl.lane, pl.closed)
    end
    ecs.set(id, "activity", started and { kind = "run", still = false } or { kind = "stand", still = true })
    ecs.set(id, "track_runner", {
      service = svc.id,
      net = svc.net,
      k = k,
      speed = speed,
      lane = actual_lane,
      more_laps = started and pl.more_laps or 0,
      running = started,
      checks = ring.checks,
      from = { x = ring.points[1].x, y = ring.points[1].y },
      stable = st,
      state = started and "race" or stalled and "stall" or "stand",
    })
  end
end

-- Puts the runners of a service on the start of `ring` and lets them go: from where they stand, or walking out of their stalls first
-- (`on_step` lets them go when the last is there).
local function start_race(svc, ring, list)
  local width = math.min(svc.width or 4, ring.width or 4)
  local lanes = compute_lanes(ring.points, svc.count, width, svc.net, ring.cache)
  local walking = false
  for _, item in ipairs(list) do
    local id, tr = item.id, item.tr
    local k = tr.k or 0
    local lane = lanes[(k % #lanes) + 1]
    local pl = plan_runner(ring.points, lane, k, tr.speed, svc.laps, 0)
    if pl and pl.running then
      tr.lane = lane
      tr.more_laps = 0
      tr.checks = ring.checks
      tr.from = { x = ring.points[1].x, y = ring.points[1].y }
      if tr.state == "stall" and ring.stable then
        tr.stable = ring.stable
        local way = stall_way(svc, ring.stable, k)
        way[#way + 1] = { x = pl.sx, y = pl.sy }
        walk(id, tr, way, "out")
        walking = true
      else
        local pos = ecs.get(id, "pos")
        if pos then
          pos.x = pl.sx
          pos.y = pl.sy
        end
        local fc = ecs.get(id, "form")
        if fc then fc.yaw = pl.yaw end
        local actual_lane, started = launch_ride(id, pl.use_pts, tr.speed, pl.use_laps, pl.lane, pl.closed)
        tr.lane = actual_lane
        tr.running = started
        tr.state = started and "race" or "stand"
        if started then ecs.set(id, "activity", { kind = "run", still = false }) else stand(id) end
      end
    end
  end
  if walking then say_step() end
end

-- A step of who walks between the stalls and the track; the next is asked only while somebody still does.
local function on_step(data)
  local dt = math.max(0, math.min(0.25, time - (tonumber(data.t) or time)))
  local walking = false
  for _, svc in ipairs(services()) do
    local list = runners_of(svc.id)
    local out, ready = 0, 0
    for _, item in ipairs(list) do
      local tr = item.tr
      if tr.state == "out" or tr.state == "in" then
        local pos, fc = ecs.get(item.id, "pos"), ecs.get(item.id, "form")
        local left = dt * (svc.stable and svc.stable.walk or 2)
        while pos and left > 0 and tr.way[tr.at] do
          local q = tr.way[tr.at]
          local dx, dy = q.x - pos.x, q.y - pos.y
          local d = math.sqrt(dx * dx + dy * dy)
          if d > 0.05 and fc then fc.yaw = math.atan(dx, dy) end
          if d <= left then
            pos.x, pos.y = q.x, q.y
            tr.at = tr.at + 1
            left = left - d
          else
            pos.x, pos.y = pos.x + dx / d * left, pos.y + dy / d * left
            left = 0
          end
        end
        if pos and tr.way[tr.at] then
          walking = true
        elseif tr.state == "in" then
          tr.state = "stall"
          tr.way = nil
          if fc and is_data(tr.stable) then fc.yaw = tr.stable.yaw end
          stand(item.id)
        else
          tr.state = "ready"
          tr.way = nil
          stand(item.id)
        end
      end
      if tr.state == "out" then out = out + 1 elseif tr.state == "ready" then ready = ready + 1 end
    end
    if ready > 0 and out == 0 then
      local c = is_data(list[1].tr.checks) and list[1].tr.checks[1]
      local ring = with_stable(svc, c and find_ring(svc.net, c.x, c.y))
      if ring then start_race(svc, ring, list) end
    end
  end
  if walking then say_step() end
end

local function on_place_loaded(data)
  if type(data.x) ~= "number" or type(data.y) ~= "number" then return end
  for _, svc in ipairs(services()) do
    local existing = runners_of(svc.id)
    if #existing == 0 then
      local seed = world.net_near(svc.net, data.x, data.y, 12)
      if seed then
        save_hint(svc.id, seed.x, seed.y)
        local ring = find_ring(svc.net, seed.x, seed.y)
        if ring then spawn_service(svc, ring) end
      end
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
  local today = world.day()
  for _, svc in ipairs(services()) do
    local list = runners_of(svc.id)
    if #list == 0 then
      local ring = find_ring_for_service(svc)
      if ring then spawn_service(svc, ring) end
    elseif not ring_still_loaded(list[1].tr.checks, svc.net) then
      for _, item in ipairs(list) do
        world.release(item.id)
        ecs.destroy(item.id)
      end
    elseif not (svc.rest and is_data(today) and svc.rest[today.phase]) then
      local busy = false
      for _, item in ipairs(list) do
        if item.tr.running or item.tr.state == "out" or item.tr.state == "in" then busy = true end
      end
      if not busy then
        local c = is_data(list[1].tr.checks) and list[1].tr.checks[1]
        local ring = with_stable(svc, (c and find_ring(svc.net, c.x, c.y)) or find_ring_for_service(svc))
        if ring then start_race(svc, ring, list) end
      end
    end
  end
end

local function on_net_ended(data, arrived)
  if type(data.who) ~= "number" then return end
  local tr = ecs.get(data.who, "track_runner")
  if not tr then return end
  if arrived and tr.more_laps and tr.more_laps > 0 then
    local c = is_data(tr.checks) and tr.checks[1]
    local ring = c and find_ring(tr.net, c.x, c.y)
    if ring then
      local more = tr.more_laps
      tr.more_laps = 0
      -- From the tile the race began on: where the stretch just run ends.
      if is_data(tr.from) then ring.points = ring_from(ring.points, tr.from.x + 0.5, tr.from.y + 0.5) end
      local actual_lane, started = launch_ride(data.who, ring.points, tr.speed, more, tr.lane, true)
      tr.lane = actual_lane
      tr.running = started
      tr.checks = ring.checks
      ecs.set(data.who, "activity", started and { kind = "run", still = false } or { kind = "stand", still = true })
      return
    end
  end
  tr.more_laps = 0
  tr.running = false
  -- Its race run, it goes back to its stall; stopped halfway, too.
  local svc = service_of(tr.service)
  if svc and send_home(svc, data.who, tr) then
    say_step()
  else
    tr.state = "stand"
    stand(data.who)
  end
end

function M.on_event(name, data)
  if not is_data(data) then return end
  if name == "place:loaded" then
    on_place_loaded(data)
  elseif name == "place:left" then
    on_place_left()
  elseif name == "day:phase" then
    on_day_phase()
  elseif name == "lua:" .. STEP_EVENT then
    on_step(data)
  elseif name == "net:arrived" then
    on_net_ended(data, true)
  elseif name == "net:left" then
    on_net_ended(data, false)
  end
end

return M
