-- Outfits policy (T791, ADR-0431): chooses what an individual wears (`people:dress`).
-- First the garments named by the Narrator's card (`data.wears`, in order, first per zone),
-- then for every zone still bare (`head`, `torso`, `back`), a garment of their trade among
-- `data.zones[zone]` (a word of its name, description or tags starts with a stem of the trade),
-- picked with `hash_str(who .. "|" .. zone)` so the same individual dresses the same way every time.
local M = {}

local ZONES = { "head", "torso", "back" }

-- Latin-1 & Latin-Extended-A letters folded to ASCII lower-case (matches JS NFD + combining mark strip).
local FOLD = {
  [0x00c0] = "a", [0x00c1] = "a", [0x00c2] = "a", [0x00c3] = "a", [0x00c4] = "a", [0x00c5] = "a",
  [0x00c7] = "c", [0x00c8] = "e", [0x00c9] = "e", [0x00ca] = "e", [0x00cb] = "e",
  [0x00cc] = "i", [0x00cd] = "i", [0x00ce] = "i", [0x00cf] = "i", [0x00d1] = "n",
  [0x00d2] = "o", [0x00d3] = "o", [0x00d4] = "o", [0x00d5] = "o", [0x00d6] = "o",
  [0x00d9] = "u", [0x00da] = "u", [0x00db] = "u", [0x00dc] = "u", [0x00dd] = "y",
  [0x00e0] = "a", [0x00e1] = "a", [0x00e2] = "a", [0x00e3] = "a", [0x00e4] = "a", [0x00e5] = "a",
  [0x00e7] = "c", [0x00e8] = "e", [0x00e9] = "e", [0x00ea] = "e", [0x00eb] = "e",
  [0x00ec] = "i", [0x00ed] = "i", [0x00ee] = "i", [0x00ef] = "i", [0x00f1] = "n",
  [0x00f2] = "o", [0x00f3] = "o", [0x00f4] = "o", [0x00f5] = "o", [0x00f6] = "o",
  [0x00f9] = "u", [0x00fa] = "u", [0x00fb] = "u", [0x00fc] = "u", [0x00fd] = "y", [0x00ff] = "y",
  [0x0100] = "a", [0x0101] = "a", [0x0102] = "a", [0x0103] = "a", [0x0104] = "a", [0x0105] = "a",
  [0x0106] = "c", [0x0107] = "c", [0x010c] = "c", [0x010d] = "c",
  [0x0112] = "e", [0x0113] = "e", [0x0118] = "e", [0x0119] = "e", [0x011a] = "e", [0x011b] = "e",
  [0x012a] = "i", [0x012b] = "i", [0x0143] = "n", [0x0144] = "n", [0x014c] = "o", [0x014d] = "o",
  [0x015a] = "s", [0x015b] = "s", [0x0160] = "s", [0x0161] = "s",
  [0x016a] = "u", [0x016b] = "u", [0x0179] = "z", [0x017a] = "z", [0x017b] = "z", [0x017c] = "z", [0x017d] = "z", [0x017e] = "z",
}

local STOP = {
  il = true, lo = true, la = true, i = true, gli = true, le = true,
  un = true, uno = true, una = true,
  di = true, del = true, della = true, dei = true, delle = true, da = true,
  the = true, a = true, an = true, of = true,
}

local function fold_ascii(s)
  if type(s) ~= "string" or s == "" then return "" end
  if not utf8.len(s) then return s:lower() end
  local out = {}
  for _, cp in utf8.codes(s) do
    if cp >= 65 and cp <= 90 then
      out[#out + 1] = string.char(cp + 32)
    elseif cp < 128 then
      out[#out + 1] = string.char(cp)
    elseif cp >= 0x0300 and cp <= 0x036f then
      -- combining diacritical mark: drop
    else
      local rep = FOLD[cp]
      out[#out + 1] = rep or " "
    end
  end
  return table.concat(out)
end

-- Exact mirror of `normName` + `.split(/[^a-z]+/)` (`src/kernel/content.ts`, `src/kernel/npc/outfits.ts`).
local function norm_words(s)
  local folded = fold_ascii(s)
  local words = {}
  for w in folded:gmatch("[a-z0-9]+") do
    if not STOP[w] then
      for alpha in w:gmatch("[a-z]+") do
        words[#words + 1] = alpha
      end
    end
  end
  return words
end

local function trade_stems(job)
  if type(job) ~= "string" or job == "" then return {} end
  local words = norm_words(job)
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
  local words = norm_words(text)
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
