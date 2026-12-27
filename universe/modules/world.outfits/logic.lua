-- Outfits policy (T791, ADR-0431): chooses what an individual wears (`people:dress`).
-- First the garments named by the Narrator's card (`data.wears`, in order, first per zone),
-- then for every zone still bare (`head`, `torso`, `back`), a garment of their trade among
-- `data.zones[zone]` (a word of its name, description or tags starts with a stem of the trade),
-- picked with `hash_str(who .. "|" .. zone)` so the same individual dresses the same way every time.
local M = {}

local ZONES = { "head", "torso", "back" }

-- The little words no garment is known by.
local STOP = {
  il = true, lo = true, la = true, i = true, gli = true, le = true,
  un = true, uno = true, una = true,
  di = true, del = true, della = true, dei = true, delle = true, da = true,
  the = true, a = true, an = true, of = true,
}

local function trade_stems(job)
  if type(job) ~= "string" or job == "" then return {} end
  local words = lib.text.words(job, STOP)
  local stems = {}
  for i = 1, #words do
    local w = words[i]
    if #w >= 4 then
      local n = math.max(4, math.min(#w - 2, 7))
      stems[#stems + 1] = w:sub(1, n)
    end
  end
  return stems
end

local function garment_fits(id, stems)
  local d = items.def(id)
  if not d then return false end
  local text = (d.name or "") .. " " .. (d.description or "") .. " " .. ((d.tags or ""):gsub(",", " "))
  local words = lib.text.words(text, STOP)
  for i = 1, #words do
    local w = words[i]
    for j = 1, #stems do
      local st = stems[j]
      if w:sub(1, #st) == st then return true end
    end
  end
  return false
end

function M.on_event(name, data)
  if name ~= "people:dress" or type(data) ~= "table" then return end
  local zones = data.zones
  if type(zones) ~= "table" then
    world.choose(data.offer, {})
    return
  end
  local zone_of = {}
  for _, z in ipairs(ZONES) do
    local list = zones[z]
    if type(list) == "table" then
      for i = 1, #list do zone_of[list[i]] = z end
    end
  end
  local out = {}
  if type(data.wears) == "table" then
    for i = 1, #data.wears do
      local id = data.wears[i]
      local z = zone_of[id]
      if z and not out[z] then out[z] = id end
    end
  end
  local stems = trade_stems(data.job)
  if #stems > 0 then
    local who = tostring(data.who or "")
    for _, z in ipairs(ZONES) do
      if not out[z] then
        local list = zones[z]
        if type(list) == "table" and #list > 0 then
          local fit = {}
          for i = 1, #list do
            if garment_fits(list[i], stems) then fit[#fit + 1] = list[i] end
          end
          if #fit > 0 then
            table.sort(fit)
            out[z] = fit[1 + (hash_str(who .. "|" .. z) % #fit)]
          end
        end
      end
    end
  end
  world.choose(data.offer, out)
end

return M
