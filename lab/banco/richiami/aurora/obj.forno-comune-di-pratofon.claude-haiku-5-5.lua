-- Common oven of Pratofondo: lit at dawn by Berta (or by the wanderer with a faggot),
-- bakes dough into loaves, warms whoever stands by it.
-- State lives in the store (the oven is unique): fire, keeper, batches inside.
-- The long wooden peel is part of the oven (component "oven".peel): it is needed
-- both to put the dough in and to take the bread out.
-- The fire goes out by itself: a timer (world.after) is set when it is lit, and the
-- marker component "forno_marker" lets the events reach every oven of the module.
local M = {}

local KEY = "forno_comune"
local MAX_BATCHES = 6
local BAKE_SECONDS = 45
local WARM_SECONDS = 180

local function find_item(names, fallback)
  for _, n in ipairs(names) do
    local i = items.find(n)
    if i then return i end
  end
  return fallback
end

local function dough_id() return find_item({"impasto", "Impasto"}, "item.impasto") end
local function faggot_id() return find_item({"fascina", "Fascina"}, "item.fascina") end
local function bread_id() return find_item({"pagnotta", "Pagnotta", "pane", "Pane"}, "item.pagnotta") end

local function load_state()
  local s = world.store_get(KEY) or {}
  s.lit_until = s.lit_until or 0
  s.keeper = s.keeper or "berta"
  s.batches = s.batches or {}
  s.tithe = s.tithe or 0
  return s
end

local function save_state(s)
  world.store_set(KEY, s)
end

local function is_lit(s)
  return s.lit_until > time
end

local function ensure_oven(id)
  local ov = ecs.get(id, "oven")
  if not ov then
    ecs.set(id, "oven", { peel = true })
    ov = ecs.get(id, "oven")
  end
  if ov and ov.peel == nil then ov.peel = true end
  if not ecs.get(id, "forno_marker") then
    ecs.set(id, "forno_marker", { on = true })
  end
  return ov
end

local function set_light(id, lit)
  local l = ecs.get(id, "light")
  if not l then
    ecs.set(id, "light", { radius = 3, lit = lit, color = "#ff9a40" })
  else
    l.lit = lit
    l.radius = 3
    l.color = "#ff9a40"
  end
end

-- Every oven carries the marker, so this reaches each of them.
local function refresh_all()
  local lit = is_lit(load_state())
  ecs.each("forno_marker", function(oid)
    set_light(oid, lit)
  end)
end

local function light_for(s, who)
  local d = world.day()
  local len = (d and d.length) or 1200
  s.lit_until = time + len * 0.45
  s.keeper = who
  s.day_lit = d and d.day or 0
end

-- The fire burns out at lit_until: the timer rings then, and the oven goes dark.
local function schedule_out(id, s)
  local left = s.lit_until - time
  if left < 1 then left = 1 end
  world.after(left, "fire_out", { thing = id })
end

function M.on_spawn(id)
  ensure_oven(id)
  set_light(id, is_lit(load_state()))
end

local function act_light(id, user, s)
  if is_lit(s) then
    return "Il forno è già acceso: dalla bocca esce un bagliore arancio e un calore che scotta le guance."
  end
  local f = faggot_id()
  if inventory.count(user, f) < 1 then
    return "Ti serve una fascina secca per accendere il forno."
  end
  inventory.remove(user, f, 1)
  light_for(s, "wanderer")
  schedule_out(id, s)
  save_state(s)
  set_light(id, true)
  return "Infili la fascina sotto la cupola e soffi sulla brace: la fiamma prende, scoppietta, e un filo di fumo grigio sale dal comignolo. Chi tiene vivo il forno si tiene la decima pagnotta."
end

local function act_bake(id, user, s, ov)
  if not is_lit(s) then
    return "Il forno è freddo: dentro c'è solo cenere grigia. Prima bisogna accenderlo."
  end
  if not ov.peel then
    return "La lunga pala non è al suo anello: senza, l'impasto non arriva in fondo alla cupola."
  end
  if #s.batches >= MAX_BATCHES then
    return "La bocca del forno è piena di impasti: bisogna aspettare che se ne sforni qualcuno."
  end
  local dg = dough_id()
  if inventory.count(user, dg) < 1 then
    return "Non hai un impasto da infornare."
  end
  inventory.remove(user, dg, 1)
  table.insert(s.batches, { ready = time + BAKE_SECONDS })
  save_state(s)
  return "Posi l'impasto sulla lunga pala, ci premi sopra l'impronta di legno e lo spingi sulle pietre calde. Ci vorrà un poco."
end

local function act_take(id, user, s, ov)
  if #s.batches == 0 then
    return "Nel forno non c'è pane: solo le pietre annerite e il riverbero della brace."
  end
  if not ov.peel then
    return "La lunga pala non è al suo anello: a mani nude non si tira fuori niente da quella bocca."
  end
  local ready, waiting = {}, {}
  for _, b in ipairs(s.batches) do
    if b.ready <= time then table.insert(ready, b) else table.insert(waiting, b) end
  end
  if #ready == 0 then
    return "Allunghi la pala, ma gli impasti sono ancora bianchi e molli. Ancora un poco di pazienza."
  end
  local bid = bread_id()
  local got, left_for_berta = 0, 0
  for _, b in ipairs(ready) do
    s.tithe = s.tithe + 1
    if s.tithe >= 10 and s.keeper == "berta" then
      s.tithe = 0
      left_for_berta = left_for_berta + 1
    else
      if s.tithe >= 10 then s.tithe = 0 end
      local n = inventory.add(user, bid, 1)
      if n and n > 0 then
        got = got + 1
      else
        s.tithe = math.max(0, s.tithe - 1)
        table.insert(waiting, b)
      end
    end
  end
  s.batches = waiting
  save_state(s)
  if got == 0 and left_for_berta == 0 then
    return "Sforni il pane, ma non hai più posto dove metterlo: lo lasci sulla soglia del forno, al caldo."
  end
  local txt = "Con la lunga pala tiri fuori " .. got .. (got == 1 and " pagnotta calda" or " pagnotte calde") .. ", dalla crosta scura che profuma di legna."
  if left_for_berta > 0 then
    txt = txt .. " Una la lasci sulla soglia: è la decima, quella di Berta che tiene vivo il forno."
  end
  if #waiting > 0 then
    txt = txt .. " Dentro resta ancora qualcosa a cuocere."
  end
  return txt
end

local function act_warm(id, user, s)
  if not is_lit(s) then
    return "Appoggi le mani alla cupola: la pietra è fredda come il resto della piazza."
  end
  local st = ecs.get(user, "states") or {}
  st["scaldato_al_forno"] = { speed = 1.05, weight = 0, light = 0, expires = time + WARM_SECONDS }
  ecs.set(user, "states", st)
  local n = ecs.get(user, "needs")
  if n and n.energy then n.energy = math.min(100, n.energy + 5) end
  return "Ti metti con le spalle al calore della bocca: il freddo dell'alba se ne va e le mani tornano svelte."
end

function M.on_act(id, user, action)
  local ov = ensure_oven(id)
  local s = load_state()
  local txt
  if action == "light" then
    txt = act_light(id, user, s)
  elseif action == "bake_dough" then
    txt = act_bake(id, user, s, ov)
  elseif action == "take_bread" then
    txt = act_take(id, user, s, ov)
  elseif action == "warm_up" or action == "use" then
    txt = act_warm(id, user, s)
  else
    txt = is_lit(s) and "Il forno è acceso e manda un bel calore." or "Il forno è spento e freddo."
  end
  set_light(id, is_lit(load_state()))
  return txt
end

function M.on_interact(id, user)
  return M.on_act(id, user, "warm_up")
end

function M.on_event(name, data)
  if name == "day:phase" then
    if data.phase == "morning" then
      local s = load_state()
      if s.day_lit ~= data.day and not is_lit(s) then
        light_for(s, "berta")
        s.day_lit = data.day
        save_state(s)
        ecs.each("forno_marker", function(oid)
          schedule_out(oid, s)
        end)
      end
    end
    refresh_all()
  elseif name == "place:loaded" then
    refresh_all()
  elseif name == "timer" then
    if data.name == "fire_out" then
      refresh_all()
    end
  end
end

function M.on_return(place, elapsed)
  refresh_all()
end

return M
