-- The signals of the crossings (T835, ADR-0456): each says to the two streets it stands between who goes and who waits. What it says is a function of
-- the clock of the world and of its crossing alone, so it is the same for every wanderer, for every post of the crossing and when the world is
-- opened again; nothing is kept but what it says now, in the component `signal`, which who drives reads (`{x=, y=, left=}`, rule 4).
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

-- What the signals of a crossing say at an hour of the world, and the seconds until they change. A crossing and the next one take turns.
local function says(at, x, y)
  local cross = math.floor(x / CHUNK + 0.5) + math.floor(y / CHUNK + 0.5)
  local t = (at + (cross % 2) * HALF) % (2 * HALF)
  if t < GO then return SAYS[1], GO - t end
  if t < HALF then return SAYS[2], HALF - t end
  if t < HALF + GO then return SAYS[3], HALF + GO - t end
  return SAYS[4], 2 * HALF - t
end

function M.update(dt)
  -- Once a second of the world: between two, nothing they say changes.
  if math.floor(time) == math.floor(time - dt) then return end
  ecs.each("signal, pos", function(id, signal, pos)
    local now, left = says(math.floor(time), pos.x, pos.y)
    if signal.x ~= now.x or signal.y ~= now.y then
      signal.x, signal.y = now.x, now.y
      ecs.set(id, "status", { text = now.text })
    end
    signal.left = left
    world.form_show(id, now.act)
  end)
end

return M
