-- Bamboo fishing rod: cast the line into the water ahead, wait, then pull it up when a fish bites.
-- The cast lives in a component of the wanderer ("pesca_lenza"), not in Lua variables.
-- The waits are timers (world.after): the bite and the escape come at their hour, with no update.
local M = {}

local WATER = { w = "lake", o = "deep", ["="] = "ford" }

-- Each fish carries its own grammatical forms, so every sentence agrees with it.
local FISH = {
  { key = "tinca", names = { "Tinca", "tinca" }, sing = "una tinca", adj = "lucida e guizzante", pron = "la", put = "metterla", gone = "tornare", weight = 5 },
  { key = "carpa", names = { "Carpa", "carpa" }, sing = "una carpa", adj = "grassa e dorata", pron = "la", put = "metterla", gone = "tornare", weight = 4 },
  { key = "luccio", names = { "Luccio", "luccio" }, sing = "un luccio", adj = "lucido e guizzante", pron = "lo", put = "metterlo", gone = "tornare", weight = 1 }
}

local function water_ahead(user)
  local p = world.player_pos()
  local a = input.aim(user)
  if a then
    local code = world.tile(a.x, a.y)
    if WATER[code] then
      local dx, dy = a.x - p.x, a.y - p.y
      if dx * dx + dy * dy <= 16 then return a.x, a.y, code end
    end
    local dx, dy = a.dx or 0, a.dy or 0
    for s = 1, 4 do
      local x, y = p.x + dx * s, p.y + dy * s
      local c = world.tile(x, y)
      if WATER[c] then return x, y, c end
    end
  end
  return nil
end

local function pick_fish(kind)
  local pike_bonus = 0
  if kind == "deep" then pike_bonus = 2 end
  local total = 0
  for _, f in ipairs(FISH) do
    total = total + f.weight + ((f.key == "luccio") and pike_bonus or 0)
  end
  local r = math.random() * total
  for _, f in ipairs(FISH) do
    r = r - (f.weight + ((f.key == "luccio") and pike_bonus or 0))
    if r <= 0 then return f end
  end
  return FISH[1]
end

local function fish_item(f)
  for _, n in ipairs(f.names) do
    local id = items.find(n)
    if id then return id end
  end
  return items.find("Pesce") or items.find("pesce")
end

-- Takes the line back: cancels the timer still waiting for it.
local function clear_line(user, line)
  if line and line.ticket then world.after_cancel(line.ticket) end
  ecs.set(user, "pesca_lenza", {})
end

local function cast(user, x, y, kind)
  local wait = 4 + math.random() * 8
  if kind == "deep" then wait = wait + 4 end
  if kind == "ford" then wait = wait * 0.7 end
  local worm = items.find("Lombrico") or items.find("lombrico")
  local baited = false
  if worm and inventory.count(user, worm) > 0 then
    inventory.remove(user, worm, 1)
    baited = true
    wait = wait * 0.6
  end
  local p = world.player_pos()
  local ticket = world.after(wait, "bite", { x = x, y = y })
  ecs.set(user, "pesca_lenza", { x = x, y = y, px = p.x, py = p.y, kind = kind, state = "waiting", ticket = ticket })
  if baited then
    return "Infili un lombrico sull'amo, sciogli la lenza dal piolo e la cali nell'acqua. Il galleggiante rosso dondola piano."
  end
  return "Sciogli la lenza dal piolo e la cali nell'acqua. Il galleggiante rosso dondola piano: ora si aspetta."
end

-- The timers: the float goes under when the bite comes, and the fish is gone after a while.
function M.on_event(name, data)
  if name ~= "timer" then return end
  local who = data.who
  if not who then return end
  local line = ecs.get(who, "pesca_lenza")
  if not line or not line.ticket or line.ticket ~= data.ticket then return end
  if data.name == "bite" then
    line.state = "bitten"
    line.ticket = world.after(8, "gone", { x = line.x, y = line.y })
    ecs.set(who, "pesca_lenza", line)
    world.flash("splash", line.x, line.y, { seconds = 0.7 })
    world.sound("water-step", line.x, line.y)
    world.say("Il galleggiante va sotto di colpo!")
  elseif data.name == "gone" then
    ecs.set(who, "pesca_lenza", {})
    world.say("Il galleggiante era già andato sotto da un pezzo: l'amo torna su pulito, l'esca se l'è mangiata qualcuno.")
  end
end

function M.on_action(user, target, item)
  local line = ecs.get(user, "pesca_lenza")
  if line and line.state then
    local state = line.state
    local p = world.player_pos()
    local dx, dy = p.x - (line.px or p.x), p.y - (line.py or p.y)
    clear_line(user, line)
    if dx * dx + dy * dy > 4 then
      return "Ti eri allontanato e la lenza si è afflosciata: la riavvolgi sul piolo."
    end
    if state == "waiting" then
      return "Tiri su troppo presto: l'amo torna vuoto e gocciolante. Il lago insegna ad aspettare."
    end
    local f = pick_fish(line.kind)
    local id = fish_item(f)
    if not id then
      return "Abbocca " .. f.sing .. ", " .. f.adj .. ", ma all'ultimo si slama e sparisce nell'acqua scura."
    end
    local n = inventory.add(user, id, 1)
    if n < 1 then
      return "Abbocca " .. f.sing .. ", " .. f.adj .. ", ma nella sacca non hai dove " .. f.put .. ": " .. f.pron .. " sganci e " .. f.pron .. " lasci " .. f.gone .. " nell'acqua."
    end
    return "Il galleggiante va sotto di colpo! Tiri su " .. f.sing .. ", " .. f.adj .. ", e " .. f.pron .. " metti nella sacca. Grazie all'acqua che te l'ha dato."
  end
  local x, y, code = water_ahead(user)
  if not x then
    return "Davanti a te non c'è acqua: qui non abbocca niente."
  end
  return cast(user, x, y, WATER[code])
end

return M
