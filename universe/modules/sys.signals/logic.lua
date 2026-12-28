-- The signals of the crossings (T835, ADR-0456): each says to the two streets it stands between who goes and who waits. What it says is a function of
-- the clock of the world and of its crossing alone, so it is the same for every wanderer, for every post of the crossing and when the world is
-- opened again; nothing is kept but what it says now, in the component `signal`, which who drives reads (`{x=, y=, expires=, next_x=, next_y=, open=, every=}`: what it says to
-- who goes along x and along y, the second of the world it changes at, those at which each of the two is let by next, for how long and every how long it is; rule 4).
-- Between two changes nothing runs: the module is called back when they change (`world.after`), all at the same moment.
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
-- take turns, half a round apart: every crossing changes when the first does.
local function says(at, x, y)
  local cross = math.floor(x / CHUNK + 0.5) + math.floor(y / CHUNK + 0.5)
  local t = (at + (cross % 2) * HALF) % (2 * HALF)
  local x, y = 2 * HALF - t, (t < HALF and HALF or 3 * HALF) - t
  if t < GO then return SAYS[1], GO - t, x, y end
  if t < HALF then return SAYS[2], HALF - t, x, y end
  if t < HALF + GO then return SAYS[3], HALF + GO - t, x, y end
  return SAYS[4], 2 * HALF - t, x, y
end

-- Every signal says what it says now; whether there is any.
local function say()
  local any = false
  ecs.each("signal, pos", function(id, signal, pos)
    local now, left, next_x, next_y = says(time, pos.x, pos.y)
    if signal.x ~= now.x or signal.y ~= now.y then
      signal.x, signal.y = now.x, now.y
      ecs.set(id, "status", { text = now.text })
      world.form_show(id, now.act)
    end
    signal.expires, signal.next_x, signal.next_y, signal.open, signal.every = time + left, time + next_x, time + next_y, GO, 2 * HALF
    any = true
  end)
  return any
end

-- A place came with its signals, somebody came into a world that has some, or it is time for them to change.
function M.on_event(name, data)
  if not say() then return end
  -- One call waits for all of them: a place that comes finds it asked already.
  local clock = ecs.get(ecs.first("signals_clock"), "signals_clock")
  if clock.expires > time then return end
  local _, left = says(time, 0, 0)
  if world.after(left, "change") then clock.expires = time + left end
end

return M
