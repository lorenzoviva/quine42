-- A chessboard two wanderers play at (T782, ADR-0430). The game is of the board (its component `game`, and the store, which lasts); what each
-- one sees is theirs: their own side near them, the piece they hold. The first who sits has the white, the second the black, the others watch.
local M = {}

local START = "rnbqkbnrpppppppp" .. ("."):rep(32) .. "PPPPPPPPRNBQKBNR"
local FIGURE = { k = "♚", q = "♛", r = "♜", b = "♝", n = "♞", p = "♟" }
local LIGHT, DARK, HELD, WHITE, BLACK = "0", "1", "2", "3", "4"

local function at(pieces, square) return pieces:sub(square, square) end
local function put(pieces, square, piece) return pieces:sub(1, square - 1) .. piece .. pieces:sub(square + 1) end
local function is_white(piece) return piece:match("%u") ~= nil end

-- Where a board stands is its name in the store: its id is of this session only.
local function key(id)
  local p = ecs.get(id, "pos")
  return "board." .. math.floor(p.x) .. "." .. math.floor(p.y)
end

local function game_of(id)
  local g = ecs.get(id, "game")
  if g then return g end
  local kept = world.store_get(key(id))
  ecs.set(id, "game", { pieces = kept and kept.pieces or START, white = not kept or kept.white == true })
  return ecs.get(id, "game")
end

-- Whether a piece may go from a square to another (1 to 64, the black's side first): how it moves, and nothing in its way.
local function may(pieces, from, to)
  local piece = at(pieces, from)
  local r, c, r2, c2 = (from - 1) // 8, (from - 1) % 8, (to - 1) // 8, (to - 1) % 8
  local dr, dc = r2 - r, c2 - c
  local far = math.max(math.abs(dr), math.abs(dc))
  local straight, slanted = dr == 0 or dc == 0, math.abs(dr) == math.abs(dc)
  local function clear()
    for i = 1, far - 1 do
      if at(pieces, (r + dr * i // far) * 8 + c + dc * i // far + 1) ~= "." then return false end
    end
    return true
  end
  local kind = piece:lower()
  if kind == "n" then return math.abs(dr * dc) == 2 end
  if kind == "k" then return far == 1 end
  if kind == "r" then return straight and clear() end
  if kind == "b" then return slanted and clear() end
  if kind == "q" then return (straight or slanted) and clear() end
  local ahead, home = is_white(piece) and -1 or 1, is_white(piece) and 6 or 1
  if dc == 0 then return at(pieces, to) == "." and (dr == ahead or (dr == 2 * ahead and r == home and clear())) end
  return math.abs(dc) == 1 and dr == ahead and at(pieces, to) ~= "."
end

-- What a wanderer sees of the board they are at.
local function draw(user, id)
  local g, mine = game_of(id), ecs.get(user, "chess")
  local black = g.black_by == user
  local pieces, ink, squares = {}, {}, {}
  for i = 1, 64 do
    local square = black and 65 - i or i
    local piece = at(g.pieces, square)
    pieces[i] = FIGURE[piece:lower()] or " "
    ink[i] = is_white(piece) and WHITE or BLACK
    squares[i] = square == mine.held and HELD or ((square - 1) // 8 + square) % 2 == 1 and LIGHT or DARK
  end
  mine.pieces, mine.ink, mine.squares = table.concat(pieces), table.concat(ink), table.concat(squares)
  mine.turn = g.over and "la partita è finita" or g.white and "il bianco" or "il nero"
  mine.seat = g.white_by == user and "col bianco" or black and "col nero" or "guardi"
end

-- Everybody at that board sees the same game, each from their side.
local function show(id)
  for _, w in ipairs(world.wanderers()) do
    local c = ecs.get(w.id, "chess")
    if c and c.board == id then draw(w.id, id) end
  end
end

function M.on_act(id, user, action)
  local g = game_of(id)
  if g.white_by ~= user and g.black_by ~= user then
    if not g.white_by then g.white_by = user elseif not g.black_by then g.black_by = user end
  end
  ecs.set(user, "chess", { board = id })
  ui.open(user, "chess", { entity = id })
  show(id)
  return nil
end

-- Who gets up leaves their side to another.
function M.on_event(name, data)
  local g = data.target and ecs.get(data.target, "game")
  if not g then return end
  if g.white_by == data.who then g.white_by = nil end
  if g.black_by == data.who then g.black_by = nil end
  ecs.set(data.who, "chess", { board = 0 })
  show(data.target)
end

function M.on_ui(user, action, value, ctx)
  local id = ctx.entity
  local g, mine = game_of(id), ecs.get(user, "chess")
  if action == "again" then
    g.pieces, g.white, g.over = START, true, nil
  elseif action == "board" then
    if g.over then return "La partita è finita." end
    local white = g.white_by == user
    if g.white ~= white or not (white or g.black_by == user) then return "Non tocca a te." end
    local square = white and value or 65 - value
    local piece = at(g.pieces, square)
    if piece ~= "." and is_white(piece) == white then
      mine.held = square
    elseif mine.held and may(g.pieces, mine.held, square) then
      local moved = at(g.pieces, mine.held)
      -- A pawn at the end of the board is a queen.
      if moved == "P" and square <= 8 then moved = "Q" elseif moved == "p" and square > 56 then moved = "q" end
      g.pieces = put(put(g.pieces, mine.held, "."), square, moved)
      g.over = piece:lower() == "k" or nil
      g.white, mine.held = not white, nil
    end
  end
  world.store_set(key(id), { pieces = g.pieces, white = g.white })
  show(id)
  return nil
end

return M
