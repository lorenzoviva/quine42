-- Travel trunk of leather and brass: opens with its lock, shows airship labels, straps can be tightened.
-- State is kept in the component "trunk" and, for a thing that stays, in the store under its origin.
-- Tight straps lock the container (world.lock): nobody opens it from the menu until they are loosened.
local M = {}

local PLACES = { "Approdo Grigio", "la Valle Bruna", "le Cascine del Piano" }
local COLOURS = { "crema", "azzurro pallido", "rosso mattone", "verde salvia" }

local function key_of(id)
  return world.origin(id)
end

local function load_state(id)
  local o = key_of(id)
  local s = o and world.store_get(o) or nil
  if type(s) ~= "table" then
    local c = ecs.get(id, "trunk")
    s = { straps = (c and c.straps) or "tight", lid = (c and c.lid) or "closed" }
  end
  if s.straps ~= "loose" then s.straps = "tight" end
  if s.lid ~= "open" then s.lid = "closed" end
  return s
end

local function save_state(id, s)
  ecs.set(id, "trunk", { straps = s.straps, lid = s.lid })
  local o = key_of(id)
  if o then world.store_set(o, { straps = s.straps, lid = s.lid }) end
end

local function label_count(id)
  local k = key_of(id) or ("baule" .. tostring(id))
  return 3 + (hash_str(k) % 8)
end

local function open_container(id)
  world.lock(id, false)
  if world.open(id) then return true end
  world.make_container(id, 8, "cassa")
  return world.open(id)
end

function M.on_spawn(id)
  local s = load_state(id)
  -- a trunk found again in its place is always found with the lid down
  s.lid = "closed"
  ecs.set(id, "trunk", { straps = s.straps, lid = s.lid })
  world.lock(id, s.straps == "tight")
end

local function do_open(id, user)
  local s = load_state(id)
  -- the lock is tried first: nothing changes if it resists
  if math.random() < 0.12 then
    if s.straps == "tight" then
      return "La serratura d'ottone fa resistenza e il coperchio non si alza. Le cinghie restano strette nelle fibbie: riprova con più garbo."
    end
    return "La serratura d'ottone fa resistenza e il coperchio non si alza. Le cinghie restano slacciate, penzoloni sui fianchi: riprova con più garbo."
  end
  if not open_container(id) then
    if s.straps == "tight" then world.lock(id, true) end
    return "La chiave gira, ma il coperchio resta incastrato nei cantonali. Le cinghie restano come erano."
  end
  local was_tight = s.straps == "tight"
  s.straps = "loose"
  s.lid = "open"
  save_state(id, s)
  if was_tight then
    return "Sfili le cinghie dalle fibbie d'ottone, la serratura scatta e il coperchio si alza con un odore di cuoio e di carta vecchia."
  end
  return "La serratura scatta e il coperchio si alza con un odore di cuoio e di carta vecchia."
end

local function do_labels(id)
  local n = label_count(id)
  local k = key_of(id) or ("baule" .. tostring(id))
  local counts = { 0, 0, 0 }
  for i = 1, n do
    local p = 1 + (hash_str(k .. ":" .. i) % #PLACES)
    counts[p] = counts[p] + 1
  end
  local parts = {}
  for i = 1, #PLACES do
    if counts[i] > 0 then
      table.insert(parts, PLACES[i] .. " (" .. counts[i] .. ")")
    end
  end
  local col = COLOURS[1 + (hash_str(k) % #COLOURS)]
  local text = "Conti " .. n .. " etichette della Posta Aerea, partite dalla Torre di San Ferro, storte e sovrapposte; la più fresca è " .. col .. ". Destinazioni: " .. table.concat(parts, ", ") .. "."
  if n >= 10 then
    text = text .. " Dieci etichette: dicono che un baule così non si perde mai e torna sempre a casa."
  elseif n <= 4 then
    text = text .. " Un baule che ha viaggiato poco."
  end
  return text
end

local function do_tighten(id)
  local s = load_state(id)
  if s.straps == "tight" and s.lid == "closed" then
    world.lock(id, true)
    return "Le cinghie sono già strette e le fibbie ben chiuse: il baule è pronto per il viaggio."
  end
  local was_open = s.lid == "open"
  s.lid = "closed"
  s.straps = "tight"
  save_state(id, s)
  world.lock(id, true)
  if was_open then
    return "Abbassi il coperchio finché la serratura scatta, poi tiri le cinghie e le chiudi nelle fibbie d'ottone. Per riaprirlo dovrai sfilarle di nuovo."
  end
  return "Tiri le cinghie consumate e le chiudi nelle fibbie d'ottone: il coperchio è serrato."
end

function M.on_act(id, user, action)
  if action == "open" then
    return do_open(id, user)
  elseif action == "read_labels" then
    return do_labels(id)
  elseif action == "tighten_straps" then
    return do_tighten(id)
  end
  return "Un baule di cuoio bruno con le cinghie consumate e una serratura d'ottone."
end

return M
