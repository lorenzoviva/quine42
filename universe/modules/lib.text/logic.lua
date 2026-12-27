-- Texts (T789): what a module needs to compare and to show words, whatever the language of the world. A library: it sees nothing of the
-- world, and who uses it says so in its manifest ("uses": ["lib.text"]) and calls it as lib.text.
local M = {}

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

-- In lower case and without accents; what has no letter of the alphabet becomes a space.
function M.fold(s)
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

-- Its words, folded, letters only: the same the kernel finds in a name (`normName`, src/kernel/content.ts). `skip`: a set of words to leave out.
function M.words(s, skip)
  local words = {}
  for w in M.fold(s):gmatch("[a-z0-9]+") do
    if not (skip and skip[w]) then
      for alpha in w:gmatch("[a-z]+") do
        words[#words + 1] = alpha
      end
    end
  end
  return words
end

-- On one line, without angle brackets, at most `max` characters.
function M.clean(s, max)
  local text = tostring(s or ""):gsub("[<>]", " "):gsub("%s+", " "):match("^%s*(.-)%s*$") or ""
  local cut = utf8.offset(text, (max or 90) + 1)
  return cut and text:sub(1, cut - 1) or text
end

return M
