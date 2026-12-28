-- The signals of the crossings (T835, ADR-0456): each says to the two streets it stands between who goes and who waits. What it says is a function of
-- the clock of the world and of its crossing alone, so it is the same for every wanderer, for every post of the crossing and when the world is
-- opened again; nothing is kept but what it says now, in the component `signal`, which who drives reads (`{x=, y=, left=, next_x=, next_y=, open=, every=}`: what it says to
-- who goes along x and along y, the seconds until it changes, those until each of the two is let by next, for how many and every how many it is; rule 4).
local M = {}

-- Seconds of the world: a street goes, then its lamps say it is about to change, then the other goes.
local GO, WAIT = 16, 3
local HALF = GO + WAIT
local CHUNK = 18

local SAYS = {
  { act = "go-x", x = "go", y = "stop", text = "via libera a chi va a est e a ovest" },
  { act = "wait-x", x = "wait", y = "stop", text = "sta per cambiare" },
  { act = "go-y", x = "stop", y = "go", text = "via libera a chi va a nord e a sud" },
  { act = "wait-y", x = "stop", y = "wait", text = "sta per cambiare" },
}

-- What the signals of a crossing say at an hour of the world, the seconds until they change, those until the next green along x and along y. A crossing and the next one
-- take turns.
local function says(at, x, y)
  local cross = math.floor(x / CHUNK + 0.5) + math.floor(y / CHUNK + 0.5)
  local t = (at + (cross % 2) * HALF) % (2 * HALF)
  local x, y = 2 * HALF - t, (t < HALF and HALF or 3 * HALF) - t
  if t < GO then return SAYS[1], GO - t, x, y end
  if t < HALF then return SAYS[2], HALF - t, x, y end
  if t < HALF + GO then return SAYS[3], HALF + GO - t, x, y end
  return SAYS[4], 2 * HALF - t, x, y
end

function M.update(dt)
  -- Once a second of the world: between two, nothing they say changes.
  if math.floor(time) == math.floor(time - dt) then return end
  ecs.each("signal, pos", function(id, signal, pos)
    local now, left, next_x, next_y = says(math.floor(time), pos.x, pos.y)
    if signal.x ~= now.x or signal.y ~= now.y then
      signal.x, signal.y = now.x, now.y
      ecs.set(id, "status", { text = now.text })
    end
    signal.left, signal.next_x, signal.next_y, signal.open, signal.every = left, next_x, next_y, GO, 2 * HALF
    world.form_show(id, now.act)
  end)
end

return M
