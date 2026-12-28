-- Phone card of the Duomo: holds units (scatti) spent at the grey card booths.
-- Each card carries its own units as item data, wherever it goes.
local M = {}

local ITEM = "item.scheda-telefonica-del-du"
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

local function write(user, slot, units)
  inventory.set_data(user, slot, { units = units }, {
    bar = units / FULL,
    word = units > 0 and (units .. " scatti") or "esaurita"
  })
end

-- Units of one card; a card without data takes what the old store knew.
local function units_of(user, slot)
  local d = inventory.data(user, slot)
  if d and d.units then return d.units end
  local u = FULL
  local s = world.store_get("cards")
  if s then
    if (s.spent or 0) > 0 then
      u = 0; s.spent = s.spent - 1
    elseif s.units and s.units > 0 then
      u = s.units; s.units = nil
    end
    if (s.spent or 0) <= 0 and not s.units then s = nil end
    world.store_set("cards", s)
  end
  write(user, slot, u)
  return u
end

-- The card held, or the one used, or the first loaded one carried.
local function card_slot(user, slot)
  if slot then
    local d = inventory.list(user)
    for _, e in ipairs(d) do
      if e.slot == slot and e.item == ITEM then return slot end
    end
  end
  local first
  for _, e in ipairs(inventory.list(user)) do
    if e.item == ITEM then
      if e.held then return e.slot end
      first = first or e.slot
    end
  end
  return first
end

local function tally(user)
  local loaded, spent = 0, 0
  for _, e in ipairs(inventory.list(user)) do
    if e.item == ITEM then
      if units_of(user, e.slot) > 0 then loaded = loaded + 1 else spent = spent + 1 end
    end
  end
  return loaded, spent
end

local function call(user, slot, booth)
  slot = card_slot(user, slot)
  if not slot then return "Non hai nessuna scheda da infilare." end
  local units = units_of(user, slot)
  if units <= 0 then
    return "Infili la scheda nella fessura, ma il display segna zero: la cabina la risputa fuori. È finita, buona solo per l'album."
  end
  local cost = math.random(3, 8)
  local text = pick(CALLS)
  if booth then world.speak(booth, "Tuuu... tuuu...") end
  if units <= cost then
    write(user, slot, 0)
    local loaded = tally(user)
    local tail = "A metà frase il display arriva a zero e la linea cade. La scheda esce vuota: ora è da collezione."
    if loaded > 0 then
      tail = tail .. " Te ne resta un'altra carica."
    else
      tail = tail .. " Chi è innamorato dice che l'ultimo scatto va speso per una buonanotte."
    end
    return text .. " " .. tail
  end
  units = units - cost
  write(user, slot, units)
  return text .. " Riattacchi: sul display restano " .. units .. " scatti."
end

local function describe(user, slot)
  slot = card_slot(user, slot)
  if not slot then return "Non hai schede in tasca." end
  local units = units_of(user, slot)
  local loaded, spent = tally(user)
  local parts = {}
  if units > 0 then
    table.insert(parts, "Sulla scheda che stai usando restano " .. units .. " scatti")
    if loaded > 1 then table.insert(parts, (loaded - 1) .. " ancora cariche") end
  elseif loaded > 0 then
    table.insert(parts, loaded .. " ancora cariche")
  end
  if spent > 0 then
    table.insert(parts, spent .. " finite, da tenere nell'album")
  end
  return "Rigiri il Duomo tra le dita. " .. table.concat(parts, "; ") .. ". Per telefonare serve una cabina a scheda."
end

local function give(user, slot, target)
  slot = card_slot(user, slot)
  if not slot then return "Non hai nessuna scheda da regalare." end
  local loaded_gift = units_of(user, slot) > 0
  if inventory.move(user, slot, target, 1) < 1 then
    return "Fa per prenderla, ma ha le mani piene: la scheda resta a te."
  end
  world.store_set("show", nil)
  if loaded_gift then
    world.speak(user, "Tieni, mi presti la voce: chiamami quando vuoi.")
    world.speak(target, pick(THANKS_FULL))
    return "Le porgi la scheda ancora carica, e se la mette nel portafoglio."
  end
  world.speak(target, pick(THANKS_SPENT))
  return "Le regali la scheda finita: la guarda contro la luce, contenta come per una figurina rara."
end

function M.on_use(user, item, slot)
  local booth = find_booth(user)
  if booth then return call(user, slot, booth) end
  return describe(user, slot)
end

function M.on_action(user, target, item, slot)
  if is_booth(target) then return call(user, slot, target) end
  if not target then
    local booth = find_booth(user)
    if booth then return call(user, slot, booth) end
    return describe(user, slot)
  end
  if is_person(target) then
    local sh = world.store_get("show")
    if sh and sh.id == target and (time - (sh.t or 0)) <= SHOW_WINDOW then
      return give(user, slot, target)
    end
    world.store_set("show", { id = target, t = time })
    world.speak(target, pick(ADMIRE))
    return "Le mostri la scheda col Duomo, tenendola stretta. Se gliela porgi di nuovo, gliela lasci."
  end
  return "Infilarla lì non serve: ci vuole la fessura di una cabina."
end

return M
