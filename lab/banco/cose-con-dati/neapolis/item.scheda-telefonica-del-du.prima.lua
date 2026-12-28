-- Phone card of the Duomo: holds units (scatti) spent at the grey card booths.
-- An item id carries no state of its own, so the module's store keeps, for the
-- single wanderer, how many of their cards are spent and the units left on the
-- card in use. The other loaded cards are taken as full.
local M = {}

local FULL = 50
local SHOW_WINDOW = 12
local BOOTH_TAGS = { "cabina", "cabina telefonica", "telefono" }

local CALLS = {
  "Chiami Ciok Ciok: dopo tre squilli ti mettono in attesa con una canzone, poi Mirella Conti ti saluta in diretta.",
  "Chiami casa: risponde una voce assonnata che ti chiede se hai mangiato.",
  "Chiami un amico di Quartiere Gelsi: ride, ti racconta del cortile e del motorino che non parte.",
  "Chiami la videoteca per sapere se è rientrata la cassetta che volevi: ancora no.",
  "Chiami un numero scritto a penna sul muro della cabina: risponde una signora che vende un divano.",
  "Chiami il taxi: la centralinista ripete l'indirizzo due volte e dice dieci minuti."
}

local THANKS_FULL = {
  "Una scheda carica? Grazie, stasera telefono io!",
  "Col Duomo e ancora piena... non so come ringraziarti.",
  "Questa la uso per chiamare la radio, giuro."
}

local THANKS_SPENT = {
  "Finita, ma col Duomo: va dritta nell'album, grazie!",
  "Al Mercatino del Ponte queste le cercano. Grazie davvero.",
  "Me la tengo nel cassetto, accanto alle figurine."
}

local ADMIRE = {
  "Bella, quella col Duomo! Io l'avevo cercata ovunque.",
  "Ah, la serie della festa della città. Fortunato.",
  "Guarda i piccioni sul sagrato, sembrano veri."
}

local function pick(list)
  return list[math.random(1, #list)]
end

local function is_booth(id)
  if not id then return false end
  for _, t in ipairs(BOOTH_TAGS) do
    if world.has_tag(id, t) then return true end
  end
  return false
end

local function find_booth(user)
  local p = ecs.get(user, "pos")
  if not p then return nil end
  for _, t in ipairs(BOOTH_TAGS) do
    local b = world.nearest(p.x, p.y, 1.8, t)
    if b then return b end
  end
  return nil
end

local function is_person(id)
  if not id then return false end
  return ecs.get(id, "mind") ~= nil or ecs.get(id, "job") ~= nil or world.has_tag(id, "persona")
end

-- Reads and normalises the state against what the wanderer really carries.
local function read_state(user, item)
  local s = world.store_get("cards") or {}
  s.spent = s.spent or 0
  local n = inventory.count(user, item)
  if s.spent > n then s.spent = n end
  if s.spent < 0 then s.spent = 0 end
  local loaded = n - s.spent
  if loaded > 0 then
    if not s.units or s.units <= 0 then s.units = FULL end
  else
    s.units = nil
  end
  return s, n, loaded
end

local function save(s)
  world.store_set("cards", s)
end

local function call(user, item, booth)
  local s, n, loaded = read_state(user, item)
  if n <= 0 then return "Non hai nessuna scheda da infilare." end
  if loaded <= 0 then
    save(s)
    return "Infili la scheda nella fessura, ma il display segna zero: la cabina la risputa fuori. È finita, buona solo per l'album."
  end
  local cost = math.random(3, 8)
  local text = pick(CALLS)
  if booth then world.speak(booth, "Tuuu... tuuu...") end
  if s.units <= cost then
    s.units = nil
    s.spent = s.spent + 1
    save(s)
    local more = loaded - 1
    local tail = "A metà frase il display arriva a zero e la linea cade. La scheda esce vuota: ora è da collezione."
    if more > 0 then
      tail = tail .. " Te ne resta un'altra carica."
    else
      tail = tail .. " Chi è innamorato dice che l'ultimo scatto va speso per una buonanotte."
    end
    return text .. " " .. tail
  end
  s.units = s.units - cost
  save(s)
  return text .. " Riattacchi: sul display restano " .. s.units .. " scatti."
end

local function describe(user, item)
  local s, n, loaded = read_state(user, item)
  save(s)
  if n <= 0 then return "Non hai schede in tasca." end
  local parts = {}
  if loaded > 0 then
    table.insert(parts, "Sulla scheda che stai usando restano " .. s.units .. " scatti")
    if loaded > 1 then
      table.insert(parts, (loaded - 1) .. " ancora intere")
    end
  end
  if s.spent > 0 then
    table.insert(parts, s.spent .. " finite, da tenere nell'album")
  end
  return "Rigiri il Duomo tra le dita. " .. table.concat(parts, "; ") .. ". Per telefonare serve una cabina a scheda."
end

local function give(user, item, target)
  local s, n, loaded = read_state(user, item)
  if n <= 0 then return "Non hai nessuna scheda da regalare." end
  local loaded_gift = loaded > 0
  if loaded_gift then
    -- give a whole card if there is one besides the one in use, else the one in use
    if loaded == 1 then s.units = nil end
  else
    s.spent = s.spent - 1
  end
  inventory.add(target, item, 1)
  inventory.remove(user, item, 1)
  world.store_set("show", nil)
  save(s)
  if loaded_gift then
    world.speak(user, "Tieni, mi presti la voce: chiamami quando vuoi.")
    world.speak(target, pick(THANKS_FULL))
    return "Le porgi la scheda ancora carica, e se la mette nel portafoglio."
  end
  world.speak(target, pick(THANKS_SPENT))
  return "Le regali la scheda finita: la guarda contro la luce, contenta come per una figurina rara."
end

function M.on_use(user, item)
  local booth = find_booth(user)
  if booth then return call(user, item, booth) end
  return describe(user, item)
end

function M.on_action(user, target, item)
  if is_booth(target) then return call(user, item, target) end
  if not target then
    local booth = find_booth(user)
    if booth then return call(user, item, booth) end
    return describe(user, item)
  end
  if is_person(target) then
    local sh = world.store_get("show")
    if sh and sh.id == target and (time - (sh.t or 0)) <= SHOW_WINDOW then
      return give(user, item, target)
    end
    world.store_set("show", { id = target, t = time })
    world.speak(target, pick(ADMIRE))
    return "Le mostri la scheda col Duomo, tenendola stretta. Se gliela porgi di nuovo, gliela lasci."
  end
  return "Infilarla lì non serve: ci vuole la fessura di una cabina."
end

return M
