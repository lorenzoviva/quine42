local M = {}

local GUM = "item.gomma-da-masticare-alla-"
local ORDER = {"red", "yellow", "green", "blue"}
local NAMES = { red = "rossa", yellow = "gialla", green = "verde", blue = "blu" }

local function stock_of(id)
  local g = ecs.get(id, "gum")
  if not g then
    g = { red = 6, yellow = 6, green = 8, blue = 4 }
    ecs.set(id, "gum", g)
    g = ecs.get(id, "gum") or g
  end
  return g
end

function M.on_act(id, user, action)
  if action ~= "buy_gum" then return "Il distributore non risponde." end
  local g = stock_of(id)
  local total = 0
  for _, c in ipairs(ORDER) do total = total + (g[c] or 0) end
  if total <= 0 then
    return "Il globo è vuoto: Nando dovrà riempirlo di palline nuove."
  end
  if inventory.count(user, "item.moneta-da-cento-lire") < 1 and inventory.count(user, "item.banconota-da-mille-lire") < 1 then
    return "Serve una moneta da cento lire per la fessura."
  end
  local ok, why = items.pay(user, 100, GUM, 1)
  if not ok then
    if why == "poor" then return "Non hai cento lire per la fessura." end
    if why == "full" then return "Hai le mani e le tasche troppo piene per la pallina." end
    return "La moneta non scende: il meccanismo non gira."
  end
  local r = math.random() * total
  local pick = ORDER[#ORDER]
  local acc = 0
  for _, c in ipairs(ORDER) do
    acc = acc + (g[c] or 0)
    if r <= acc and (g[c] or 0) > 0 then pick = c break end
  end
  g[pick] = math.max(0, (g[pick] or 0) - 1)
  ecs.set(id, "gum", g)
  local p = ecs.get(id, "pos")
  if p then world.sound("coin-trade", p.x, p.y) end
  local txt = "Infili la moneta, giri la manopola: cade una pallina " .. NAMES[pick] .. "."
  if pick == "blue" then
    if math.random() < 0.5 and inventory.add(user, GUM, 1) > 0 then
      txt = txt .. " La blu porta fortuna: ne cade un'altra insieme!"
    else
      txt = txt .. " Chicca giura che la blu porta fortuna."
    end
  elseif pick == "green" then
    txt = txt .. " Le verdi restano sempre nel globo: nessuno le vuole."
  elseif pick == "yellow" then
    txt = txt .. " Sa di limone e di zucchero."
  else
    txt = txt .. " Sa di fragola."
  end
  return txt
end

return M
