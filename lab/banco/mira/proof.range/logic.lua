-- The range of the proof of the aim (T783): on the first open ground near the start, three targets and a wall that hides one of them; a rifle to
-- whoever comes in; the shots that fly, a stretch a tick, until they meet the ground, a wall or a target; and, while B is held, the point where
-- the line of who aims ends: the others see it move, since it is a thing of the world, not where the other points.
local M = {}

local WIDE, TALL, SPEED, REACH = 9, 7, 22, 12
-- From the corner of the range: who shoots stands at 1.5, 3.5; the wall is between them and the second target.
local TARGETS = { { 8.5, 0.5 }, { 7.5, 3.5 }, { 6.5, 6.5 } }
local WALL = { { 4, 3 }, { 4, 4 } }

local function open_ground(x, y)
  for i = 0, WIDE - 1 do
    for j = 0, TALL - 1 do
      local col, row = x + i + 0.5, y + j + 0.5
      if world.tile(col, row) == "" or not world.free(col, row, 0.4) then return false end
    end
  end
  return true
end

-- Whether the places it lies on are written already: a tile changed into itself is refused by a draft, whose walls are still to come.
local function written(x, y)
  for _, c in ipairs({ { x, y }, { x + WIDE - 1, y }, { x, y + TALL - 1 }, { x + WIDE - 1, y + TALL - 1 } }) do
    if not world.set_tile(c[1], c[2], world.tile(c[1], c[2])) then return false end
  end
  return true
end

local function lay(r)
  local home = world.player_pos()
  -- A few places a tick, going round the start, and again: its places are written one after the other.
  for _ = 1, 6 do
    r.tried = r.tried % 400 + 1
    local a, d = r.tried * 2.4, 2 + r.tried * 0.05
    local x, y = math.floor(home.x + math.cos(a) * d), math.floor(home.y + math.sin(a) * d)
    if open_ground(x, y) and written(x, y) then
      for _, w in ipairs(WALL) do world.set_tile(x + w[1], y + w[2], "b") end
      for _, t in ipairs(TARGETS) do world.spawn("obj.proof-target", x + t[1], y + t[2]) end
      r.x, r.y, r.at = x, y, 1
      log("range", x, y)
      return
    end
  end
end

local function fly(id, s, p, dt, r)
  local go = world.cast(p.x, p.y, s.dx, s.dy, SPEED * dt, { tag = "bersaglio", z = s.z })
  p.x, p.y, s.z, s.left = go.x, go.y, go.z, s.left - go.d
  if go.hit == "thing" and go.id and world.has_tag(go.id, "bersaglio") then
    r.hits = r.hits + 1
    world.speak(go.id, "Colpito! (" .. r.hits .. ")")
  elseif go.hit then
    r.stopped = r.stopped + 1
  end
  if go.hit or s.left <= 0 then ecs.destroy(id) end
end

local function sight(w)
  local d = ecs.get(w.id, "dot")
  if not input.held("alt", w.id) then
    if d and d.id then ecs.destroy(d.id) d.id = nil end
    return
  end
  local a = input.aim(w.id)
  local far = math.sqrt((a.x - w.x) ^ 2 + (a.y - w.y) ^ 2)
  local go = world.cast(w.x, w.y, a.dx, a.dy, math.max(0.5, math.min(REACH, far)))
  if not d or not d.id or not ecs.get(d.id, "pos") then
    ecs.set(w.id, "dot", { id = world.spawn("obj.proof-dot", go.x, go.y) })
  else
    local p = ecs.get(d.id, "pos")
    p.x, p.y = go.x, go.y
  end
end

function M.update(dt)
  local r = ecs.get(ecs.first("range"), "range")
  if r.at == 0 then return lay(r) end
  ecs.each("shot, pos", function(id, s, p) fly(id, s, p, dt, r) end)
  for _, w in ipairs(world.wanderers()) do sight(w) end
end

function M.on_event(name, data)
  if inventory.count(data.who, "item.proof-rifle") == 0 then inventory.add(data.who, "item.proof-rifle", 1) end
end

return M
