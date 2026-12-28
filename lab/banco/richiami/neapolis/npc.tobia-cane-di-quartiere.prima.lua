-- Tobia, the neighbourhood dog of Quartiere Gelsi.
-- He does not speak: he answers with his tail, a snort, a single bark.
-- Petting him makes him walk beside the wanderer for a short stretch,
-- then he goes back. Food (by category, effect or tag) is accepted once a day.
local M = {}

local FOLLOW_SECONDS = 90

-- Lasting friendship with the wanderer (single wanderer game).
local function friendship()
  return tonumber(world.store_get("friend")) or 0
end

local function add_friendship(n)
  local f = friendship() + n
  if f > 20 then f = 20 end
  world.store_set("friend", f)
  return f
end

-- The dog's own state component, created if missing.
local function dog_state(id)
  local t = ecs.get(id, "tobia")
  if not t then
    local p = ecs.get(id, "pos")
    ecs.set(id, "tobia", {
      follow_until = 0,
      home_x = p and p.x or 0,
      home_y = p and p.y or 0,
      last_pet = 0
    })
    t = ecs.get(id, "tobia")
  end
  return t
end

local function set_mode(id, mode)
  local m = ecs.get(id, "mind")
  if m then
    m.mode = mode
  else
    ecs.set(id, "mind", { mode = mode, mood = "calmo" })
  end
end

-- Ends the short walk beside the wanderer once its time is over.
local function check_follow(id)
  local t = ecs.get(id, "tobia")
  if not t then return end
  local until_t = t.follow_until or 0
  if until_t > 0 and time >= until_t then
    t.follow_until = 0
    set_mode(id, "wander")
    if t.home_x and t.home_y then
      ecs.set(id, "goal", { x = t.home_x, y = t.home_y })
    end
    world.speak(id, "*si ferma all'angolo, ti guarda un momento e torna indietro trotterellando*")
  end
end

local function check_all()
  ecs.each("tobia", function(id, t)
    check_follow(id)
  end)
end

-- True when the text tag list (or a table of tags) holds a food tag.
local FOOD_TAGS = { cibo = true, commestibile = true, food = true, carne = true, pane = true }

local function has_food_tag(tags)
  if type(tags) == "table" then
    for _, tg in pairs(tags) do
      if type(tg) == "string" then
        local k = string.lower((tg:gsub("^%s+", ""):gsub("%s+$", "")))
        if FOOD_TAGS[k] then return true end
      end
    end
  elseif type(tags) == "string" then
    for tg in string.gmatch(tags, "[^,]+") do
      local k = string.lower((tg:gsub("^%s+", ""):gsub("%s+$", "")))
      if FOOD_TAGS[k] then return true end
    end
  end
  return false
end

local function is_food(item)
  if not item then return false end
  local d = items.def(item)
  if not d then return false end
  local cat = type(d.category) == "string" and string.lower(d.category) or ""
  if cat == "food" or cat == "cibo" or cat == "alimento" then return true end
  if type(d.effects) == "table" then
    if (tonumber(d.effects.hunger) or 0) > 0 then return true end
    for _, e in pairs(d.effects) do
      if type(e) == "table" and e.type == "needs" and (tonumber(e.hunger) or 0) > 0 then
        return true
      end
    end
  end
  return has_food_tag(d.tags)
end

local function feed(id, user, item)
  local today = world.day().day
  local d = items.def(item)
  local name = d and d.name or "quel boccone"
  if world.store_get("fed_day") == today then
    world.speak(id, "*annusa, si lecca i baffi e gira la testa: oggi ha già mangiato*")
    return "Tobia annusa " .. name .. " con educazione, ma oggi il suo turno l'ha già avuto: sul foglio a quadretti del bar c'è già una crocetta."
  end
  if inventory.remove(user, item, 1) < 1 then
    return "Tobia ti guarda le mani vuote e sbuffa."
  end
  world.store_set("fed_day", today)
  add_friendship(3)
  world.speak(id, "*scodinzola forte*")
  return "Tobia prende " .. name .. " con delicatezza, se lo porta sullo zerbino e lo mangia piano. Poi torna, ti appoggia il muso sul ginocchio e scodinzola."
end

local function pet(id, user)
  local t = dog_state(id)
  check_follow(id)
  local f = add_friendship(1)
  t.last_pet = time
  t.follow_until = time + FOLLOW_SECONDS
  set_mode(id, "follow")
  if f >= 8 then
    world.speak(id, "*si appoggia alle tue gambe, la coda che batte come un tamburo*")
    return "Gratti Tobia dietro l'orecchio piegato. Chiude gli occhi, si appoggia tutto contro le tue gambe e poi ti si mette accanto, deciso ad accompagnarti fino all'angolo."
  end
  world.speak(id, "*scodinzola e ti trotta accanto*")
  return "Gratti Tobia dietro l'orecchio piegato. Scodinzola, si appoggia un attimo alle tue gambe e per qualche passo ti cammina accanto."
end

function M.on_spawn(id)
  dog_state(id)
  local m = ecs.get(id, "mind")
  if not m then ecs.set(id, "mind", { mode = "wander", mood = "calmo" }) end
end

function M.on_act(id, user, action)
  check_follow(id)
  local held = inventory.equipped(user)
  if action == "feed" or (held and is_food(held)) then
    if held and is_food(held) then
      return feed(id, user, held)
    end
    return "Tobia ti annusa le mani, speranzoso, ma non c'è niente da mangiare."
  end
  return pet(id, user)
end

function M.on_interact(id, user)
  dog_state(id)
  check_follow(id)
  local f = friendship()
  if f >= 8 then
    world.speak(id, "*coda forte, uno sbuffo contento*")
    return "Tobia alza la testa al suono della tua voce e la coda batte forte sullo zerbino: ti conosce bene."
  elseif f >= 3 then
    world.speak(id, "*scodinzola*")
    return "Tobia ti guarda con gli occhi scuri e buoni e muove la coda: ormai il tuo passo lo riconosce."
  end
  world.speak(id, "*la coda si muove appena appena*")
  return "Tobia apre un occhio, ti annusa da lontano e muove la coda appena appena, come si fa con uno nuovo del quartiere."
end

function M.on_return(place, elapsed)
  check_all()
end

function M.on_event(name, data)
  -- Every event heard is also a chance to end a walk that has lasted enough.
  check_all()
  if name == "day:phase" then
    ecs.each("tobia", function(id, t)
      if data.phase == "morning" then
        t.follow_until = 0
        set_mode(id, "wander")
        world.speak(id, "*si alza dallo zerbino, si stira e guarda verso la fermata del tram*")
      elseif data.phase == "evening" or data.phase == "night" then
        t.follow_until = 0
        set_mode(id, "wander")
        if t.home_x and t.home_y then
          ecs.set(id, "goal", { x = t.home_x, y = t.home_y })
        end
        if data.phase == "evening" then
          world.speak(id, "*torna verso il bar Sport e si sdraia sul suo zerbino*")
        end
      end
    end)
  elseif name == "spell:cast" then
    if not (data.x and data.y) then return end
    ecs.each("tobia", function(id, t)
      local p = ecs.get(id, "pos")
      if p then
        local dx, dy = p.x - data.x, p.y - data.y
        if dx * dx + dy * dy < 64 then
          world.speak(id, "*si siede, annusa l'aria e ti guarda serio*")
        end
      end
    end)
  end
end

return M
