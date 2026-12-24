-- A terminal of its time (T782, ADR-0430): a screen of characters and a line one writes. Whoever sits at it has a screen of their own, in a
-- component of theirs: nobody reads another's. In it there is a game, a maze one walks with the keys: a second panel of the same module.
local M = {}

local COLS, ROWS = 32, 12
local GREEN, BRIGHT, AMBER = "1", "2", "3"
local PHASES = { morning = "mattina", day = "giorno", evening = "sera", night = "notte" }
local FILES = {
  { name = "leggimi", text = "Questa macchina tiene i conti del mulino. Scrivi un comando e premi invio." },
  { name = "conti", text = "Grano 1200 sacchi\nSale 88 sacchi\nDebiti: troppi" },
}
-- `#` a wall, `@` where one begins, `X` the way out.
local MAZE = {
  "################",
  "#@ #     #     #",
  "## # ### # ### #",
  "#    # # #   # #",
  "# #### # ### # #",
  "# #    #   # # #",
  "# # ## # # # # #",
  "# #  # # # # # #",
  "#    #   #   #X#",
  "################",
}

local function split(text)
  local out = {}
  if text ~= "" then
    for line in (text .. "\n"):gmatch("(.-)\n") do out[#out + 1] = line end
  end
  return out
end

-- The rows of a text on this screen: a long one is broken at a space, or where the screen ends.
local function fold(text)
  local out = {}
  for _, line in ipairs(split(text)) do
    while (utf8.len(line) or 0) > COLS do
      local last = utf8.offset(line, COLS + 1) - 1
      local space = line:sub(1, last + 1):match("^.+() ")
      out[#out + 1] = line:sub(1, space and space - 1 or last)
      line = line:sub((space or last) + 1)
    end
    out[#out + 1] = line
  end
  return out
end

-- Writes on the screen of a wanderer: the last rows stay, each in its ink.
local function write(user, text, ink)
  local t = ecs.get(user, "terminal")
  local rows, inks = split(t.screen), split(t.ink)
  for _, line in ipairs(fold(text)) do
    rows[#rows + 1], inks[#inks + 1] = line, ink:rep(utf8.len(line) or 0)
  end
  t.screen = table.concat(rows, "\n", math.max(1, #rows - ROWS + 1))
  t.ink = table.concat(inks, "\n", math.max(1, #inks - ROWS + 1))
end

-- The maze of a wanderer as it is now: the sign where they are, the walls and the way out by their colour.
local function draw(user)
  local g = ecs.get(user, "maze")
  local map, floor = {}, {}
  for r, line in ipairs(MAZE) do
    map[r] = r == g.row and (" "):rep(g.col - 1) .. "@" or ""
    floor[r] = line:gsub(".", function(c) return c == "#" and "1" or c == "X" and "2" or "0" end)
  end
  g.map, g.floor = table.concat(map, "\n"), table.concat(floor, "\n")
end

local function begin(user)
  ecs.set(user, "maze", { row = 2, col = 2, steps = 0, map = "", floor = "" })
  draw(user)
end

local COMMANDS = {
  aiuto = function(user) write(user, "aiuto  elenco  leggi <nome>\nora  labirinto  pulisci  esci", GREEN) end,
  elenco = function(user)
    for _, f in ipairs(FILES) do write(user, "  " .. f.name, GREEN) end
  end,
  leggi = function(user, name)
    for _, f in ipairs(FILES) do
      if f.name == name then return write(user, f.text, GREEN) end
    end
    write(user, name == "" and "Che cosa?" or "Non c'è nessun «" .. name .. "».", AMBER)
  end,
  ora = function(user)
    local d = world.day()
    write(user, "Giorno " .. math.floor(d.day + 1) .. ", " .. (PHASES[d.phase] or "") .. ".", GREEN)
  end,
  labirinto = function(user, _, id)
    begin(user)
    ui.open(user, "maze", { entity = id })
  end,
  pulisci = function(user)
    local t = ecs.get(user, "terminal")
    t.screen, t.ink = "", ""
  end,
  esci = function(user) ui.close(user) end,
}

function M.on_interact(id, user)
  if not ecs.get(user, "terminal") then
    ecs.set(user, "terminal", { screen = "", ink = "" })
    write(user, "MULINO, macchina dei conti", BRIGHT)
    write(user, "Scrivi aiuto.", GREEN)
  end
  ui.open(user, "terminal", { entity = id })
  return nil
end

function M.on_ui(user, action, value, ctx)
  if action == "line" then
    write(user, "> " .. value, BRIGHT)
    local word, rest = value:lower():match("^%s*(%S*)%s*(.-)%s*$")
    if word == "" then return nil end
    local run = COMMANDS[word]
    if run then run(user, rest, ctx.entity) else write(user, "Non conosco «" .. word .. "».", AMBER) end
    return nil
  end
  if action == "back" then
    ui.open(user, "terminal", { entity = ctx.entity })
    return nil
  end
  if action ~= "key" then return nil end
  if value == "use" then
    begin(user)
    return nil
  end
  local g = ecs.get(user, "maze")
  local row = g.row + (value == "down" and 1 or value == "up" and -1 or 0)
  local col = g.col + (value == "right" and 1 or value == "left" and -1 or 0)
  local there = MAZE[row]:sub(col, col)
  if there == "#" or (row == g.row and col == g.col) then return nil end
  g.row, g.col, g.steps = row, col, g.steps + 1
  draw(user)
  if there ~= "X" then return nil end
  local steps = math.floor(g.steps)
  local best = world.store_get("best")
  if not best or steps < best then world.store_set("best", steps) end
  write(user, "Labirinto: fuori in " .. steps .. " passi.", AMBER)
  ui.open(user, "terminal", { entity = ctx.entity })
  return nil
end

return M
