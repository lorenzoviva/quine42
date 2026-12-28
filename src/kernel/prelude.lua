-- RUNE kernel prelude.
-- This file belongs to the KERNEL. Universe code (modules and runes) runs in environments that
-- cannot see _G, debug, load, os, io, package or this file's locals: it can break the universe,
-- never the kernel.

local host = __host
__host = nil
-- What the kernel's allocator measures (sandbox.ts): on while universe code runs, it gives back the bytes allocated.
local meter = __meter
__meter = nil

-- From the real table: the strings' metatable points to it, so a copy without it would not be enough.
string.dump = nil

local sethook = debug.sethook
local load, pcall, error, assert, type, tostring, tonumber, next =
  load, pcall, error, assert, type, tostring, tonumber, next
local setmetatable, rawget, rawset, rawlen, pairs, ipairs, select = setmetatable, rawget, rawset, rawlen, pairs, ipairs, select
local gmatch, match, format, concat, pack, unpack =
  string.gmatch, string.match, string.format, table.concat, table.pack, table.unpack
local mtype, floor = math.type, math.floor
local randomseed, random, sqrt, atan, pi = math.randomseed, math.random, math.sqrt, math.atan, math.pi
local metaof = debug.getmetatable
local clock = os.clock
local byte, char, sub, strfind, tconcat, tinsert, tremove, tmove, tsort =
  string.byte, string.char, string.sub, string.find, table.concat, table.insert, table.remove, table.move, table.sort
local utf8len, utf8codepoint, utf8offset, utf8codes = utf8.len, utf8.codepoint, utf8.offset, utf8.codes

-- The limits of universe code (ADR-0105). Exceeding one is a fault, not a hang.
-- VM instructions per call into universe code, and for all of a tick (work in C functions counts in both).
local BUDGET = 2000000
local TICK_BUDGET = 12000000
-- How often the hook runs, in instructions: it is the only thing that can stop a Lua function.
local SLICE = 4096
-- The net under what cannot be measured (comparing long strings, `next` on an emptied table), the only clock of the
-- simulation (ADR-0055): the same in every kernel unless the world is already stuck.
local CALL_SECONDS = 2
-- Allocated bytes per instruction of the tick budget.
local CHURN_WEIGHT = 16
-- Also enforced by the allocator (sandbox.ts), on every string however it is made.
local MAX_STRING = 1048576
local MAX_PATTERN = 1024
-- Values a call may spread on the stack (`unpack`, `string.byte`, `utf8.codepoint`) and elements `table.move` may move.
local MAX_RESULTS = 8192
local MAX_MOVE = 1048576
-- Above this worst case a pattern runs in Lua, where the budget counts it; below, in C, charged for its worst case.
local NATIVE_PATTERN = 16384
local PATTERN_WEIGHT = 16
local MAX_CAPTURES = 32
local MAX_MATCH_DEPTH = 200
-- What a field of a view costs where a C function reads or writes it, out of sight of the hook: each one crosses to JS and back (1 µs, 10 to write).
local VIEW_WEIGHT = 16
local MEMORY_ERROR = "not enough memory"
local CLIP = 400

local K = {}
local modules = {}  -- id -> table returned by the module's logic
local libraries = {} -- id of a library -> { src, chunk, names }: what each module that uses it makes its own copy from (T789)
local lines = {}    -- rune line key -> { f = compiled, expr = boolean }
local U             -- the universe environment shared by modules and runes
local bindings      -- live symbols bound to kernel state (x, y, carpet, ...)
local overrides     -- bindings that universe code reassigned (e.g. `carpet = nil`)
local locked = false -- a line of a wanderer who may not write the bindings is running (T37)

local getinfo = debug.getinfo
local guarded, finish

local spent = 0         -- instructions of this call (the innermost: calls can nest through the Host)
local depth = 0         -- how many calls into universe code are open
local started = 0       -- when the outermost began
local tick_open = false -- between tick_begin and tick_end
local tick_spent = 0
local tick_skipped = 0  -- calls not made because the tick had no budget left
local exempt = false    -- core.*: the floor of the tick runs even when the budget is gone
local why               -- what ran out

local function poisoned()
  -- The kernel's own frames (after pcall returned) are exempt.
  local f = getinfo(2, "f").func
  if f == guarded or f == finish then return end
  error(why, 2)
end

-- From now on every instruction errors, so a pcall inside a loop cannot swallow it.
local function exhausted(message, level)
  why = message
  sethook(poisoned, "", 1)
  error(message, level)
end

local function overrun()
  if spent > BUDGET then return "budget di istruzioni esaurito (ciclo infinito?)" end
  if tick_open and not exempt and tick_spent > TICK_BUDGET then return "budget del tick esaurito" end
  return nil
end

-- Work done in C, which the hook does not see.
local function charge(n)
  spent = spent + n
  if tick_open then tick_spent = tick_spent + n end
  local message = overrun()
  if message then exhausted(message, 4) end
end

local function slice()
  spent = spent + SLICE
  if tick_open then tick_spent = tick_spent + SLICE end
  local message = overrun() or (clock() - started > CALL_SECONDS and "tempo della chiamata esaurito")
  if not message then return end
  local f = getinfo(2, "f").func
  if f == guarded or f == finish then return end
  exhausted(message, 3)
end

function finish(outer, ok, r)
  sethook()
  local churn = meter(false)
  depth = depth - 1
  spent = outer
  if tick_open then tick_spent = tick_spent + churn // CHURN_WEIGHT end
  return ok, r
end

function guarded(f, ...)
  local outer = spent
  spent = 0
  if depth == 0 then started = clock() end
  depth = depth + 1
  meter(true)
  sethook(slice, "", SLICE)
  return finish(outer, pcall(f, ...))
end

-- What a fault says of an error: short, whatever the code threw.
local function reason(r)
  local text = tostring(r)
  if strfind(text, MEMORY_ERROR, 1, true) then return "memoria esaurita (limite della sandbox)" end
  if #text > CLIP then return sub(text, 1, CLIP) .. "…" end
  return text
end

-- A pcall of universe code cannot go on after running out of memory: every new failure would cost a full collection.
local function after_pcall(ok, ...)
  if not ok and (...) == MEMORY_ERROR then exhausted(MEMORY_ERROR, 0) end
  return ok, ...
end
local function safe_pcall(f, ...) return after_pcall(pcall(f, ...)) end

-- Tables of the kernel ------------------------------------------------------------------------
-- What the kernel gives a module is a table of its own, but for what lives in the kernel and is written in place (a component, the carpet): a
-- view, that Lua calls a userdata (T804, ADR-0435; `Crossing`, sandbox.ts). For universe code the two are one thing: `type` says "table",
-- `next` walks both, and the functions of `table` work on both.

local function is_table(v)
  local t = type(v)
  return t == "table" or t == "userdata"
end

local function kind_of(v)
  local t = type(v)
  if t == "userdata" then return "table" end
  return t
end

-- How much one field of a table weighs on the budget.
local function weight(t) return type(t) == "userdata" and VIEW_WEIGHT or 1 end

local function next_of(t, k)
  if type(t) ~= "userdata" then
    -- A table nobody writes (`frozen`) holds nothing itself: what it shows is behind it.
    local meta = type(t) == "table" and metaof(t)
    return next(meta and meta.__data or t, k)
  end
  local step, s, at = pairs(t)
  if k ~= nil then
    repeat at = step(s, at) until at == nil or at == k
    if at == nil then error("invalid key to 'next'", 2) end
  end
  return step(s, at)
end

-- Until 0.14.53 the number k a module wrote in a value of its store that was no list was kept as the text of k - 1 (`numberField`,
-- luatable.ts). A table that has such texts still answers to the number, where it has none of its own: a store saved then reads as it did.
local function old_text(t, k)
  local n = mtype(k) and floor(k)
  if n ~= k or mtype(n) ~= "integer" then return nil end
  local text = format("%d", n - 1)
  if rawget(t, text) ~= nil then return text end
  return nil
end
__old_numbers = {
  __index = function(t, k)
    local text = old_text(t, k)
    if text then return rawget(t, text) end
    return nil
  end,
  __newindex = function(t, k, v) rawset(t, old_text(t, k) or k, v) end,
  __len = function(t)
    local n = rawlen(t)
    while t[n + 1] ~= nil do n = n + 1 end
    return n
  end,
}

-- Patterns ------------------------------------------------------------------------------------
-- The C matcher backtracks with no way to stop it: its cost is bounded here before it runs. A pattern that could cost too
-- much runs in the same matcher written in Lua (a port of lstrlib.c, same results and same errors), where the hook counts it.

local CAP_UNFINISHED, CAP_POSITION = -1, -2
local CLASSES = {}

local function in_class(c, cl)
  if cl < 65 or cl > 122 or (cl > 90 and cl < 97) then return cl == c end
  local set = CLASSES[cl]
  if set == nil then
    -- From the C matcher itself; a letter that is no class matches only itself, which is what C does too.
    local letter = char(cl)
    set = {}
    for i = 0, 255 do set[i] = strfind(char(i), "%" .. letter) ~= nil end
    CLASSES[cl] = set
  end
  return set[c]
end

local function class_end(pat, p)
  local c = byte(pat, p)
  p = p + 1
  if c == 37 then
    if p > #pat then error("malformed pattern (ends with '%')", 0) end
    return p + 1
  elseif c == 91 then
    if byte(pat, p) == 94 then p = p + 1 end
    repeat
      if p > #pat then error("malformed pattern (missing ']')", 0) end
      local d = byte(pat, p)
      p = p + 1
      if d == 37 and p <= #pat then p = p + 1 end
    until byte(pat, p) == 93
    return p + 1
  end
  return p
end

local function in_bracket(pat, c, p, ec)
  local sig = true
  if byte(pat, p + 1) == 94 then
    sig = false
    p = p + 1
  end
  p = p + 1
  while p < ec do
    local d = byte(pat, p)
    if d == 37 then
      p = p + 1
      if in_class(c, byte(pat, p)) then return sig end
    elseif byte(pat, p + 1) == 45 and p + 2 < ec then
      if d <= c and c <= byte(pat, p + 2) then return sig end
      p = p + 2
    elseif d == c then
      return sig
    end
    p = p + 1
  end
  return not sig
end

local function single(ms, s, p, ep)
  if s > ms.slen then return false end
  local c, d = byte(ms.src, s), byte(ms.pat, p)
  if d == 46 then return true end
  if d == 37 then return in_class(c, byte(ms.pat, p + 1)) end
  if d == 91 then return in_bracket(ms.pat, c, p, ep - 1) end
  return d == c
end

local do_match

local function balance(ms, s, p)
  if p + 1 > ms.plen then error("malformed pattern (missing arguments to '%b')", 0) end
  local src = ms.src
  if s > ms.slen or byte(src, s) ~= byte(ms.pat, p) then return nil end
  local b, e, open = byte(ms.pat, p), byte(ms.pat, p + 1), 1
  s = s + 1
  while s <= ms.slen do
    local c = byte(src, s)
    if c == e then
      open = open - 1
      if open == 0 then return s + 1 end
    elseif c == b then
      open = open + 1
    end
    s = s + 1
  end
  return nil
end

local function max_expand(ms, s, p, ep)
  local i = 0
  while single(ms, s + i, p, ep) do i = i + 1 end
  while i >= 0 do
    local r = do_match(ms, s + i, ep + 1)
    if r then return r end
    i = i - 1
  end
  return nil
end

local function min_expand(ms, s, p, ep)
  while true do
    local r = do_match(ms, s, ep + 1)
    if r then return r end
    if not single(ms, s, p, ep) then return nil end
    s = s + 1
  end
end

local function start_capture(ms, s, p, what)
  local level = ms.level
  if level >= MAX_CAPTURES then error("too many captures", 0) end
  ms.init[level] = s
  ms.len[level] = what
  ms.level = level + 1
  local r = do_match(ms, s, p)
  if not r then ms.level = ms.level - 1 end
  return r
end

local function end_capture(ms, s, p)
  local l
  for level = ms.level - 1, 0, -1 do
    if ms.len[level] == CAP_UNFINISHED then
      l = level
      break
    end
  end
  if not l then error("invalid pattern capture", 0) end
  ms.len[l] = s - ms.init[l]
  local r = do_match(ms, s, p)
  if not r then ms.len[l] = CAP_UNFINISHED end
  return r
end

local function same_capture(ms, s, d)
  local l = d - 49
  if l < 0 or l >= ms.level or ms.len[l] == CAP_UNFINISHED then error("invalid capture index %" .. (l + 1), 0) end
  local n = ms.len[l]
  if n < 0 or ms.slen - s + 1 < n then return nil end
  local from = ms.init[l]
  if sub(ms.src, from, from + n - 1) == sub(ms.src, s, s + n - 1) then return s + n end
  return nil
end

-- The body of do_match: the end of the match, or nil.
local function match_here(ms, s, p)
  local pat, plen = ms.pat, ms.plen
  while p <= plen do
    local c = byte(pat, p)
    local d = c == 37 and byte(pat, p + 1) or nil
    if c == 40 then
      if byte(pat, p + 1) == 41 then return start_capture(ms, s, p + 2, CAP_POSITION) end
      return start_capture(ms, s, p + 1, CAP_UNFINISHED)
    elseif c == 41 then
      return end_capture(ms, s, p + 1)
    elseif c == 36 and p == plen then
      if s == ms.slen + 1 then return s end
      return nil
    elseif d == 98 then
      s = balance(ms, s, p + 2)
      if not s then return nil end
      p = p + 4
    elseif d == 102 then
      p = p + 2
      if byte(pat, p) ~= 91 then error("missing '[' after '%f' in pattern", 0) end
      local ep = class_end(pat, p)
      local before = s == 1 and 0 or byte(ms.src, s - 1)
      local here = s <= ms.slen and byte(ms.src, s) or 0
      if in_bracket(pat, before, p, ep - 1) or not in_bracket(pat, here, p, ep - 1) then return nil end
      p = ep
    elseif d and d >= 48 and d <= 57 then
      s = same_capture(ms, s, d)
      if not s then return nil end
      p = p + 2
    else
      local ep = class_end(pat, p)
      local q = byte(pat, ep)
      if not single(ms, s, p, ep) then
        if q ~= 42 and q ~= 63 and q ~= 45 then return nil end
        p = ep + 1
      elseif q == 63 then
        local r = do_match(ms, s + 1, ep + 1)
        if r then return r end
        p = ep + 1
      elseif q == 43 then
        return max_expand(ms, s + 1, p, ep)
      elseif q == 42 then
        return max_expand(ms, s, p, ep)
      elseif q == 45 then
        return min_expand(ms, s, p, ep)
      else
        s = s + 1
        p = ep
      end
    end
  end
  return s
end

function do_match(ms, s, p)
  if ms.depth == 0 then error("pattern too complex", 0) end
  ms.depth = ms.depth - 1
  local r = match_here(ms, s, p)
  ms.depth = ms.depth + 1
  return r
end

local function new_match(src, pat)
  return { src = src, pat = pat, slen = #src, plen = #pat, level = 0, depth = MAX_MATCH_DEPTH, init = {}, len = {} }
end

local function again(ms)
  ms.level = 0
  ms.depth = MAX_MATCH_DEPTH
end

local function one_capture(ms, i, s, e)
  if i >= ms.level then
    if i ~= 0 then error("invalid capture index %" .. (i + 1), 0) end
    return sub(ms.src, s, e - 1)
  end
  local n = ms.len[i]
  if n == CAP_UNFINISHED then error("unfinished capture", 0) end
  if n == CAP_POSITION then return ms.init[i] end
  return sub(ms.src, ms.init[i], ms.init[i] + n - 1)
end

-- Every capture, and the whole match if `whole` and there are none.
local function captures(ms, s, e, whole)
  local n = (ms.level == 0 and whole) and 1 or ms.level
  local out = {}
  for i = 1, n do out[i] = one_capture(ms, i - 1, s, e) end
  return unpack(out, 1, n)
end

local function start_of(init, n)
  if init == nil then return 1 end
  if init > 0 then return init end
  if init == 0 or init < -n then return 1 end
  return n + init + 1
end

local function lua_find(src, pat, init, is_find)
  local from = start_of(init, #src)
  if from > #src + 1 then return nil end
  local anchor = byte(pat, 1) == 94
  local p = anchor and 2 or 1
  local ms = new_match(src, pat)
  local s = from
  repeat
    again(ms)
    local e = do_match(ms, s, p)
    if e then
      if is_find then return s, e - 1, captures(ms, s, e, false) end
      return captures(ms, s, e, true)
    end
    s = s + 1
  until s > ms.slen + 1 or anchor
  return nil
end

local function lua_gmatch(src, pat, init)
  local ms = new_match(src, pat)
  local s = start_of(init, #src)
  local last
  return function()
    while s <= ms.slen + 1 do
      again(ms)
      local e = do_match(ms, s, 1)
      if e and e ~= last then
        local from = s
        s = e
        last = e
        return captures(ms, from, e, true)
      end
      s = s + 1
    end
    return nil
  end
end

local function expand(ms, repl, s, e, out)
  local i, n = 1, #repl
  while i <= n do
    local percent = strfind(repl, "%", i, true)
    if not percent then
      out[#out + 1] = sub(repl, i)
      return
    end
    out[#out + 1] = sub(repl, i, percent - 1)
    local d = byte(repl, percent + 1)
    if d == 37 then
      out[#out + 1] = "%"
    elseif d == 48 then
      out[#out + 1] = sub(ms.src, s, e - 1)
    elseif d and d >= 49 and d <= 57 then
      out[#out + 1] = tostring(one_capture(ms, d - 49, s, e))
    else
      error("invalid use of '%' in replacement string", 0)
    end
    i = percent + 2
  end
end

local function lua_gsub(src, pat, repl, limit)
  local kind = type(repl)
  local anchor = byte(pat, 1) == 94
  local p = anchor and 2 or 1
  local ms = new_match(src, pat)
  local max = limit or ms.slen + 1
  local s, n, last, out = 1, 0, nil, {}
  while n < max do
    again(ms)
    local e = do_match(ms, s, p)
    if e and e ~= last then
      n = n + 1
      if kind == "string" then
        expand(ms, repl, s, e, out)
      else
        local v
        if kind == "table" then v = repl[one_capture(ms, 0, s, e)]
        else v = repl(captures(ms, s, e, true)) end
        if not v then
          out[#out + 1] = sub(src, s, e - 1)
        elseif type(v) == "string" or mtype(v) then
          out[#out + 1] = tostring(v)
        else
          error("invalid replacement value (a " .. type(v) .. ")", 0)
        end
      end
      s = e
      last = e
    elseif s <= ms.slen then
      out[#out + 1] = sub(src, s, s)
      s = s + 1
    else
      break
    end
    if anchor then break end
  end
  if s <= ms.slen then out[#out + 1] = sub(src, s) end
  return tconcat(out), n
end

-- The most steps the C matcher can take on `n` characters, or nil if the pattern is not well formed (the error, then, comes
-- from the Lua matcher, not after who knows how much backtracking in C). Every repetition, %b and back-reference chooses
-- how far to go: k of them on n characters are C(n + k, k) ways, for each starting position and each pattern character.
local function pattern_cost(n, pat)
  local m, p, k, q = #pat, 1, 0, 0
  while p <= m do
    local c, d = byte(pat, p), byte(pat, p + 1)
    local item = true
    if c == 40 or c == 41 then
      p = p + 1
      item = false
    elseif c == 37 then
      if not d then return nil end
      if d == 98 then
        if p + 3 > m then return nil end
        k = k + 1
        p = p + 4
        item = false
      elseif d == 102 then
        p = p + 2
        if byte(pat, p) ~= 91 then return nil end
        local ok, ep = pcall(class_end, pat, p)
        if not ok then return nil end
        p = ep
        item = false
      elseif d >= 48 and d <= 57 then
        k = k + 1
        p = p + 2
        item = false
      else
        p = p + 2
      end
    elseif c == 91 then
      local ok, ep = pcall(class_end, pat, p)
      if not ok then return nil end
      p = ep
    else
      p = p + 1
    end
    if item then
      local e = byte(pat, p)
      if e == 42 or e == 43 or e == 45 then
        k = k + 1
        p = p + 1
      elseif e == 63 then
        q = q + 1
        p = p + 1
      end
    end
  end
  local cost = (n + 1.0) * (m + 1)
  for i = 1, k do
    cost = cost * (n + i) / i
    if cost > NATIVE_PATTERN then return cost end
  end
  for _ = 1, q do
    cost = cost * 2
    if cost > NATIVE_PATTERN then return cost end
  end
  return cost
end

-- True if the C matcher may do it, already charged.
local function native_pattern(src, pat)
  if #pat > MAX_PATTERN then error("pattern troppo lungo", 3) end
  local cost = pattern_cost(#src, pat)
  if not cost or cost > NATIVE_PATTERN then return false end
  charge(cost // PATTERN_WEIGHT + 1)
  return true
end

-- As string.* and table.* do: a number where a string goes, a numeric string where a number goes. What is neither stays as
-- it is and the C function refuses it, at no cost.
local function str(v)
  if mtype(v) then return tostring(v) end
  return v
end

local function num(v)
  if type(v) == "string" then return tonumber(v) or v end
  return v
end

local function is_int(v) return v == nil or (mtype(v) ~= nil and v == floor(v)) end

-- The same characters C looks for: `)` and `]` alone leave a pattern plain.
local function plain_text(p) return not strfind(p, "[%^%$%*%+%?%.%(%[%%%-]") end

-- How many values [i, j] of a sequence of n would give.
local function span(n, i, j)
  local a, b = start_of(i, n), j or i or 1
  if b < 0 then b = n + b + 1 elseif b > n then b = n end
  return b - a + 1
end

-- The limits of the standard library, in the real tables: the strings' metatable points to `string`.
local native = { find = string.find, match = string.match, gmatch = string.gmatch, gsub = string.gsub, rep = string.rep,
  byte = string.byte, unpack = table.unpack, concat = table.concat, tonumber = tonumber }

local function linear(fn)
  return function(s, ...)
    if type(s) == "string" then charge(#s // 8) end
    return fn(s, ...)
  end
end

function string.find(s, p, init, plain)
  s, p, init = str(s), str(p), num(init)
  if type(s) ~= "string" or type(p) ~= "string" or not is_int(init) then return native.find(s, p, init, plain) end
  if plain or plain_text(p) then
    charge((#s + 1) * (#p + 1) // PATTERN_WEIGHT + 1)
    return native.find(s, p, init, true)
  end
  if native_pattern(s, p) then return native.find(s, p, init) end
  return lua_find(s, p, init and floor(init), true)
end

function string.match(s, p, init)
  s, p, init = str(s), str(p), num(init)
  if type(s) ~= "string" or type(p) ~= "string" or not is_int(init) or native_pattern(s, p) then return native.match(s, p, init) end
  return lua_find(s, p, init and floor(init), false)
end

function string.gmatch(s, p, init)
  s, p, init = str(s), str(p), num(init)
  if type(s) ~= "string" or type(p) ~= "string" or not is_int(init) or native_pattern(s, p) then return native.gmatch(s, p, init) end
  return lua_gmatch(s, p, init and floor(init))
end

function string.gsub(s, p, repl, limit)
  s, p, repl, limit = str(s), str(p), str(repl), num(limit)
  if type(repl) == "userdata" then
    local view = repl
    repl = function(k) return view[k] end
  end
  local kind = type(repl)
  if type(s) ~= "string" or type(p) ~= "string" or (kind ~= "string" and kind ~= "table" and kind ~= "function") or not is_int(limit) or native_pattern(s, p) then
    return native.gsub(s, p, repl, limit)
  end
  return lua_gsub(s, p, repl, limit and floor(limit))
end

function string.rep(s, n, sep)
  s, n, sep = str(s), num(n), str(sep)
  if type(s) == "string" and mtype(n) and (sep == nil or type(sep) == "string") and n > 0 then
    -- The count alone too: with an empty string C would loop over it, allocating nothing.
    local total = (#s + (sep and #sep or 0)) * (n + 0.0)
    if n > MAX_STRING or total > MAX_STRING then error("string.rep: stringa troppo lunga", 2) end
    charge(floor(total) // 8)
  end
  return native.rep(s, n, sep)
end

function string.byte(s, i, j)
  s, i, j = str(s), num(i), num(j)
  if type(s) == "string" and is_int(i) and is_int(j) and span(#s, i, j) > MAX_RESULTS then error("string.byte: troppi valori", 2) end
  return native.byte(s, i, j)
end

string.lower, string.upper, string.reverse = linear(string.lower), linear(string.upper), linear(string.reverse)
string.pack, string.unpack = linear(string.pack), linear(string.unpack)
utf8.len, utf8.offset = linear(utf8len), linear(utf8offset)

function utf8.codepoint(s, i, j, lax)
  s, i, j = str(s), num(i), num(j)
  if type(s) == "string" and is_int(i) and is_int(j) then
    if span(#s, i, j) > MAX_RESULTS then error("utf8.codepoint: troppi valori", 2) end
    charge(#s // 8)
  end
  return utf8codepoint(s, i, j, lax)
end

function table.unpack(t, i, j)
  i, j = num(i), num(j)
  if is_int(i) and is_int(j) then
    local count = (j or ((is_table(t) or type(t) == "string") and #t or 0)) - (i or 1) + 1.0
    if count > MAX_RESULTS then error("table.unpack: troppi valori", 2) end
    if count > 0 then charge(floor(count) * weight(t)) end
  end
  return native.unpack(t, i, j)
end

function table.concat(t, sep, i, j)
  i, j = num(i), num(j)
  if is_table(t) and is_int(i) and is_int(j) then
    local count = (j or #t) - (i or 1) + 1.0
    if count > 0 then charge((count >= MAX_MOVE and MAX_MOVE or floor(count)) * weight(t)) end
  end
  return native.concat(t, sep, i, j)
end

local function shifting(t, pos)
  pos = num(pos)
  if is_table(t) and mtype(pos) then
    local shift = #t - pos
    if shift > 0 then charge(shift * weight(t)) end
  end
end

function table.insert(t, ...)
  if select("#", ...) == 2 then shifting(t, (...)) end
  return tinsert(t, ...)
end

function table.remove(t, ...)
  if select("#", ...) == 1 then shifting(t, (...)) end
  return tremove(t, ...)
end

function table.move(a, f, e, t, b)
  local from, to = num(f), num(e)
  if mtype(from) and mtype(to) then
    local count = (to + 0.0) - from + 1
    if count > MAX_MOVE then error("table.move: troppi elementi", 2) end
    if count > 0 then charge(floor(count) * (type(b) == "userdata" and VIEW_WEIGHT or weight(a))) end
  end
  return tmove(a, f, e, t, b)
end

function table.sort(t, f)
  if is_table(t) then
    local n, log = #t, 1
    while (1 << log) < n do log = log + 1 end
    charge(n * log * weight(t))
  end
  return tsort(t, f)
end

local function safe_tonumber(v, base)
  if type(v) == "string" then charge(#v // 8) end
  return native.tonumber(v, base)
end

-- What ends up in the kernel's lists stays short.
local function clipped(text)
  if #text > 4 * CLIP then return sub(text, 1, 4 * CLIP) end
  return text
end

local function copy(t)
  local c = {}
  for k, v in pairs(t) do c[k] = v end
  return c
end

-- What a line of the log or of the carpet says of a table: its first plain fields, as `Kernel.describe` says those of a component.
local function brief(t)
  local keys, seen = {}, 0
  for k, v in pairs(t) do
    seen = seen + 1
    if (type(k) == "string" or mtype(k)) and (type(v) == "string" or type(v) == "boolean" or mtype(v)) then keys[#keys + 1] = k end
    if seen >= 64 then break end
  end
  tsort(keys, function(a, b)
    if type(a) == type(b) then return a < b end
    return type(a) == "number"
  end)
  local parts = {}
  for i = 1, #keys < 5 and #keys or 5 do
    local v = t[keys[i]]
    if mtype(v) == "float" then v = format("%.14g", floor(v * 100 + 0.5) / 100) end
    v = tostring(v)
    parts[i] = tostring(keys[i]) .. "=" .. (#v > CLIP and sub(v, 1, CLIP) or v)
  end
  return "{" .. tconcat(parts, ", ") .. "}"
end

local function fmt(v)
  local t = type(v)
  if t == "number" then
    if mtype(v) == "integer" then return tostring(v) end
    return format("%.3f", v)
  elseif t == "string" then
    if #v > CLIP then v = sub(v, 1, CLIP) end
    return format("%q", v)
  elseif t == "userdata" then
    return host.describe(v)
  elseif t == "table" then
    return brief(v)
  end
  return tostring(v)
end

local function mix(h, v)
  v = floor(tonumber(v) or 0)
  h = ((h ~ (v & 0xffffffff)) * 16777619) & 0xffffffff
  h = h ~ (h >> 13)
  h = (h * 0x5bd1e995) & 0xffffffff
  return h ~ (h >> 15)
end

-- Deterministic hash in [0,1) of up to 4 integer arguments. Pure: safe for stateless systems.
local function hash(a, b, c, d)
  local h = mix(2166136261, a)
  if b ~= nil then h = mix(h, b) end
  if c ~= nil then h = mix(h, c) end
  if d ~= nil then h = mix(h, d) end
  return h / 4294967296
end

-- A text as a whole number, 0..2^32-1 (T785): the kernel's `hashStr` (rng.ts), FNV-1a over the UTF-16 units of the text, so that a name with
-- an accent, or a sign beyond them all, gives in Lua the number it gives in the kernel. A text that is not UTF-8 (only Lua can make one) is
-- read byte by byte. In Lua, and not through the Host: a name costs less than the crossing, and the budget counts a long text.
local function hash_str(s)
  if type(s) ~= "string" then s = tostring(s) end
  local h = 2166136261
  if utf8len(s, 1, -1, true) then
    for _, c in utf8codes(s, true) do
      if c > 0xffff then
        c = c - 0x10000
        h = ((h ~ (0xd800 | (c >> 10))) * 16777619) & 0xffffffff
        c = 0xdc00 | (c & 0x3ff)
      end
      h = ((h ~ c) * 16777619) & 0xffffffff
    end
    return h
  end
  for i = 1, #s do h = ((h ~ byte(s, i)) * 16777619) & 0xffffffff end
  return h
end

-- Libraries (T789, ADR-0457) --------------------------------------------------------------------
-- `lib` holds the few pure functions every module writes for itself, and the libraries a module says it uses (`uses`): Lua that no way leads
-- from to the Host. A module gets a table nobody writes.

local function refuse() error("una libreria non si scrive", 2) end

-- A table that shows what `t` holds, the tables inside it too, and that cannot be written. `__data` is where `next` and the kernel's reader
-- (`Crossing.readTable`) find it; universe code has no `getmetatable`, and `pairs` never hands it over.
local function frozen(t, done)
  local meta = metaof(t)
  if meta and meta.__data then return t end
  done = done or {}
  if done[t] then return done[t] end
  local data, view = {}, {}
  done[t] = view
  for k, v in pairs(t) do
    if type(k) ~= "table" then data[k] = type(v) == "table" and frozen(v, done) or v end
  end
  local function step(_, k) return next(data, k) end
  return setmetatable(view, {
    __index = data, __newindex = refuse, __data = data,
    __len = function() return #data end,
    __pairs = function(self) return step, self, nil end,
  })
end

local WAYS = { "e", "se", "s", "sw", "w", "nw", "n", "ne" }
local pure = {}

-- What is no number comes out as `hi`, as from math.max(lo, math.min(hi, v)): a need is never lost to a NaN (rule 7).
function pure.clamp(v, lo, hi)
  if v < lo then return lo end
  if v <= hi then return v end
  return hi
end

function pure.lerp(a, b, t) return a + (b - a) * t end

function pure.dist(x0, y0, x1, y1)
  local dx, dy = x1 - x0, y1 - y0
  return sqrt(dx * dx + dy * dy)
end

-- One of the eight ways of the compass (y grows to the south), nil for no way at all.
function pure.dir8(dx, dy)
  if dx == 0 and dy == 0 then return nil end
  return WAYS[floor(atan(dy, dx) / (pi / 4) + 0.5) % 8 + 1]
end

-- One of a list: by a number from 0 to 1 (`hash`, `world.draw`), else by chance.
function pure.pick(list, r)
  local n = #list
  local i = floor((r or random()) * n) + 1
  if not (i >= 1) then i = 1 elseif i > n then i = n end
  return list[i]
end

-- What a bag holds, first place first: an `inventory` or a `container`, whose places may be empty (`ipairs` stops at the first that is), with
-- what is inside the bags in it, each item once.
function pure.contents(bag)
  local out, at = {}, {}
  local function add(b, deep)
    if not is_table(b) then return end
    local slots = b.slots
    if slots == nil and is_table(b.inv) then slots = b.inv.slots end
    if not is_table(slots) or deep > 4 then return end
    for i = 1, #slots do
      local s = slots[i]
      local item = is_table(s) and s.item
      if item then
        local e = at[item]
        if not e then
          e = { item = item, count = 0 }
          at[item] = e
          out[#out + 1] = e
        end
        e.count = e.count + (s.count or 1)
        if s.inv then add(s.inv, deep + 1) end
      end
    end
  end
  add(bag, 0)
  return out
end

local LIB = frozen(pure)

local function split(names)
  local list = {}
  for n in gmatch(names, "[^,%s]+") do list[#list + 1] = n end
  return list
end

local function make_api()
  local ecs = {}
  function ecs.each(names, fn)
    local list = split(names)
    local n = #list
    for sid in gmatch(host.query(names), "%d+") do
      local id = tonumber(sid)
      local c = {}
      for i = 1, n do c[i] = host.get(id, list[i]) end
      fn(id, unpack(c, 1, n))
    end
  end
  function ecs.get(id, name) return host.get(id, name) end
  function ecs.set(id, name, data) return host.set(id, tostring(name), data) end
  function ecs.spawn(components) return host.spawn(components) end
  function ecs.destroy(id) host.destroy(id) end
  function ecs.first(name) return host.first(name) end

  local input = {
    held = function(action, id) return host.held(tostring(action), id) end,
    -- A press, for one tick; where they point (T783, ADR-0433): a copy, what their client said within the kernel's reach.
    pressed = function(action, id) return host.pressed(tostring(action), id) end,
    aim = function(id) return host.aim(id) end,
  }
  local world = {
    free = function(x, y, r, z) return host.free(x, y, r or 0, z) end,
    free_real = function(x, y, r, z) return host.free_real(x, y, r or 0, z) end,
    -- The line of sight, and where a line stops (T783, ADR-0433): one question for all of a line.
    los = function(x0, y0, x1, y1, z0, z1) return host.los(x0, y0, x1, y1, z0, z1) end,
    cast = function(x, y, dx, dy, max, t)
      if t ~= nil and not is_table(t) then return nil end
      return host.cast(x, y, dx, dy, max, t and t.tag, t and t.z)
    end,
    tile = function(x, y) return host.tile(x, y) end,
    speed_at = function(x, y) return host.speed_at(x, y) end,
    spawn = function(module, x, y) return host.spawn_module(tostring(module), x, y) end,
    player = function() return host.player_id() end,
    player_pos = function() return host.player_pos() end,
    nearest = function(x, y, r, tag) return host.nearest(x, y, r or 1, tag) end,
    has_tag = function(id, tag) return host.has_tag(id, tostring(tag)) end,
    break_entity = function(id) host.break_entity(id) end,
    -- Things that stay, and the forms of things (T775, ADR-0428): asked of the kernel, which finds whether they fit, writes and remembers.
    place = function(module, x, y, t)
      if type(module) ~= "string" then return nil, "thing" end
      if type(x) ~= "number" or type(y) ~= "number" then return nil, "nowhere" end
      if t ~= nil and not is_table(t) then return nil, "state" end
      t = t or {}
      local r = host.place(module, x, y, t.yaw, t.state)
      if r.id then return r.id end
      return nil, r.why
    end,
    unplace = function(id) return host.unplace(id) end,
    origin = function(id) return host.origin(id) end,
    form_do = function(id, action) return host.form_do(id, action) end,
    form_actions = function(id) return host.form_actions(id) end,
    form_reset = function(id) return host.form_reset(id) end,
    form_show = function(id, actions)
      if type(actions) == "table" then
        local names = {}
        for i = 1, #actions do if type(actions[i]) == "string" then names[#names + 1] = actions[i] end end
        actions = table.concat(names, ",")
      end
      return host.form_show(id, actions)
    end,
    -- A sound of the world and an effect at a point (T784, ADR-0439): once, for who is near; asked of the kernel, nothing of them stays.
    sound = function(name, x, y)
      local r = host.sound(name, x, y)
      if r == true then return true end
      return false, r
    end,
    flash = function(kind, x, y, t)
      if t ~= nil and not is_table(t) then return false, "value" end
      t = t or {}
      local r = host.flash(kind, x, y, t.color, t.size, t.seconds, t.z)
      if r == true then return true end
      return false, r
    end,
    say = function(text) host.say(clipped(tostring(text))) end,
    speak = function(id, text) host.speak(id, clipped(tostring(text))) end,
    set_tile = function(x, y, code) return host.set_tile(x, y, tostring(code)) end,
    open = function(id) return host.open(id) end,
    make_container = function(id, size, loot) return host.make_container(id, size or 6, tostring(loot or "cassa")) end,
    -- A container shut by its module, or let open again (T856, ADR-0467): unsaid, shut.
    lock = function(id, shut) return host.lock(id, shut ~= false) end,
    locked = function(id) return host.locked(id) end,
    wanderers = function() return host.wanderers() end,
    path = function(x, y, tx, ty, r) return host.path(x, y, tx, ty, r) end,
    find_tile = function(code, x, y, r) return host.find_tile(tostring(code), x, y, r or 8) end,
    act = function(user, target, action) return host.act(user, target, action ~= nil and tostring(action) or nil) end,
    venture = function(id) return host.venture(id) end,
    venture_bring = function(id, item) return host.venture_bring(id, item ~= nil and tostring(item) or nil) end,
    -- The registries of the world (T785, ADR-0422): what is written of it, loaded or not, field by field; copies, read only. One line in the
    -- chronicle of an individual, which the kernel checks. A draw that is the universe's own, a knob of the lobby.
    places = function(x, y, r)
      if type(x) ~= "number" or type(y) ~= "number" then return {} end
      return host.places(x, y, type(r) == "number" and r or 0)
    end,
    people = function(place) return host.people(place) end,
    person = function(name) return host.person(name) end,
    ventures = function(place) return host.ventures(place) end,
    precincts = function() return host.precincts() end,
    rides = function() return host.rides() end,
    chronicle = function(name, text)
      if type(name) ~= "string" or type(text) ~= "string" then return false, "name, text" end
      local r = host.chronicle(name, text)
      if r == true then return true end
      return false, r
    end,
    choose = function(offer, choice)
      if type(offer) ~= "string" then return false, "offer" end
      local n
      if is_table(choice) then
        n = 0
        for _ in pairs(choice) do
          n = n + 1
          if n > 64 then n = -1 break end
        end
      end
      local r = host.choose(offer, choice, n)
      if r == true then return true end
      return false, r
    end,
    draw = function(key, a, b) return host.draw(tostring(key), a, b) end,
    knob = function(name) return host.knob(name) end,
    store_get = function(key) return host.store_get(tostring(key)) end,
    store_set = function(key, value) return host.store_set(tostring(key), value) end,
    -- To be called back later (T854, ADR-0465): a ticket, or nil and why; then the event "timer", to the module that asked.
    after = function(seconds, name, data)
      local r = host.after(seconds, name, data)
      if r and r.ticket then return r.ticket end
      return nil, r and r.why
    end,
    after_cancel = function(ticket) return host.after_cancel(ticket) == true end,
    -- The nature of the world (T437, ADR-0224): a copy each call, read only.
    nature = function() return host.nature() end,
    -- The hour of the world and its light (T774, ADR-0427): a copy, a number.
    day = function() return host.day() end,
    daylight = function(x, y) return host.daylight(x, y) end,
    -- The atlas and the islands (T441, ADR-0229): read only, copies.
    region_at = function(x, y)
      if type(x) ~= "number" or type(y) ~= "number" then return nil end
      return host.region_at(x, y)
    end,
    -- The air (T446, ADR-0238): whether a body breathes at the tile, read only.
    air_at = function(x, y)
      if type(x) ~= "number" or type(y) ~= "number" then return true end
      return host.air_at(x, y)
    end,
    -- The strata under the ground (T479, ADR-0253): read only, a fresh copy per call.
    stratum_at = function(x, y, depth)
      if type(x) ~= "number" or type(y) ~= "number" then return nil end
      if depth ~= nil and type(depth) ~= "number" then return nil end
      return host.stratum_at(x, y, depth or 0)
    end,
    -- The hydrography (T702, ADR-0376): the river, the lake, the spring or the dry bed of a tile, read only, a fresh copy per call.
    hydro_at = function(x, y)
      if type(x) ~= "number" or type(y) ~= "number" then return nil end
      return host.hydro_at(x, y)
    end,
    -- The cover of the terrains (T545, ADR-0269): the instances of a tile (copies), read only; and one of them made a thing of the world.
    cover_at = function(x, y)
      if type(x) ~= "number" or type(y) ~= "number" then return {} end
      return host.cover_at(x, y)
    end,
    -- The nets (T732, ADR-0398): reads of the loaded places (copies), an ask of a span, a ride along a net; the kernel checks everything.
    border = function(x, y, axis)
      if type(x) ~= "number" or type(y) ~= "number" or (axis ~= 0 and axis ~= 1) then return nil end
      return host.net_border(x, y, axis)
    end,
    net_at = function(x, y)
      if type(x) ~= "number" or type(y) ~= "number" then return {} end
      return host.net_at(x, y)
    end,
    net_near = function(net, x, y, r)
      if type(net) ~= "string" or type(x) ~= "number" or type(y) ~= "number" then return nil end
      if r ~= nil and type(r) ~= "number" then return nil end
      return host.net_near(net, x, y, r or 8)
    end,
    net_route = function(net, x0, y0, x1, y1)
      if type(net) ~= "string" or type(x0) ~= "number" or type(y0) ~= "number" or type(x1) ~= "number" or type(y1) ~= "number" then return nil end
      return host.net_route(net, x0, y0, x1, y1)
    end,
    net_spots = function(x, y, r, spot)
      if type(x) ~= "number" or type(y) ~= "number" then return {} end
      if r ~= nil and type(r) ~= "number" then return {} end
      if spot ~= nil and type(spot) ~= "string" then return {} end
      return host.net_spots(x, y, r or 8, spot)
    end,
    net_ask = function(net, from, to)
      if type(net) ~= "string" then return nil, "net" end
      if not is_table(from) or not is_table(to) then return nil, "from, to" end
      local r = host.net_ask(net, from, to)
      if r and r.id then return r.id end
      return nil, r and r.why
    end,
    net_ride = function(who, via, opts)
      if type(who) ~= "number" or not is_table(via) then return false end
      if opts ~= nil and not is_table(opts) then return false end
      return host.net_ride(who, via, opts)
    end,
    -- The roads as wheels find them (T839, ADR-0461): copies of the loaded places; and a vehicle sent along one, which the kernel drives.
    net_roads = function(x, y, r)
      if type(x) ~= "number" or type(y) ~= "number" then return {} end
      if r ~= nil and type(r) ~= "number" then return {} end
      return host.net_roads(x, y, r or 24)
    end,
    net_drive = function(id, via, opts)
      if type(id) ~= "number" or not is_table(via) then return false, "way" end
      if opts ~= nil and not is_table(opts) then return false, "way" end
      local r = host.net_drive(id, via, opts)
      if r == true then return true end
      return false, r
    end,
    uncover = function(x, y, module, model, n)
      if type(x) ~= "number" or type(y) ~= "number" or type(module) ~= "string" then return nil end
      if model ~= nil and type(model) ~= "string" then return nil end
      if n ~= nil and type(n) ~= "number" then return nil end
      return host.uncover(x, y, module, model, n)
    end,
    -- Cellular automata fields (T482, V-048): read a sample (copy) or add a bounded source/sink; never step a field in Lua.
    field = function(id, x, y)
      if type(id) ~= "string" or type(x) ~= "number" or type(y) ~= "number" then return nil end
      return host.field(id, x, y)
    end,
    field_add = function(id, x, y, amount, amount_y)
      if type(id) ~= "string" or type(x) ~= "number" or type(y) ~= "number" or type(amount) ~= "number" then return false end
      if amount_y ~= nil and type(amount_y) ~= "number" then return false end
      return host.field_add(id, x, y, amount, amount_y)
    end,
    -- The world's wind (T484, ADR-0255): a copy {vx, vy, speed} in the world's units (a full prevailing wind is 1), nil without wind.
    wind = function(x, y)
      if type(x) ~= "number" or type(y) ~= "number" then return nil end
      return host.wind(x, y)
    end,
    -- The ambience (T774, ADR-0427): a colour, a mist, a sky, what falls, the colour of the ground, for a region (or the world) and a while.
    ambient_set = function(key, value, t)
      if type(key) ~= "string" then return false, "key" end
      if t ~= nil and not is_table(t) then return false, "{x=, y=, seconds=, amount=, tiles=}" end
      t = t or {}
      local r = host.ambient_set(key, value, t.x, t.y, t.seconds, t.amount, t.tiles)
      if r == true then return true end
      return false, r
    end,
    islands = function(x, y, r)
      if type(x) ~= "number" or type(y) ~= "number" then return {} end
      return host.islands(x, y, type(r) == "number" and r or 200)
    end,
    -- The vehicle (T439, ADR-0227): read, asked for power, course, anchor and helm; never moved by Lua (the kernel moves it).
    vehicle = function(id) return host.vehicle(id) end,
    vehicle_set = function(id, t)
      if not is_table(t) then return false end
      return host.vehicle_set(id, t.thrust, t.steer, t.power, t.anchored, t.helm)
    end,
    vehicle_of = function(id) return host.vehicle_of(id) end,
    -- A blow to a hull (T444): what is left of it (0..100), nil when it is not taken; at 0 the vehicle goes down and leaves its wreck.
    vehicle_damage = function(id, amount) return host.vehicle_damage(id, amount) end,
    -- Carried by (T511, ADR-0298): asked of the kernel, which checks it and carries; never where it goes after.
    carry = function(id, by, t)
      if type(id) ~= "number" or type(by) ~= "number" then return false end
      if t ~= nil and not is_table(t) then return false end
      t = t or {}
      -- `trail` (T738, ADR-0411): a car of a train, so many tiles behind `by` along the track (true: coupled where it stands).
      return host.carry(id, by, t.lx, t.ly, t.lz, t.yaw, t.leave, t.trail)
    end,
    release = function(id)
      if type(id) ~= "number" then return false end
      return host.release(id)
    end,
    carrier = function(id)
      if type(id) ~= "number" then return nil end
      return host.carrier(id)
    end,
    carrying = function(id)
      if type(id) ~= "number" then return {} end
      return host.carrying(id)
    end,
    -- The postures (T832, ADR-0451): a body on a place of a thing, on the ground, on its feet again; asked of the kernel, true or why not.
    posture = function(id, kind, t)
      if type(id) ~= "number" then return false, "gone" end
      if type(kind) ~= "string" then return false, "none" end
      if t ~= nil and not is_table(t) then return false, "none" end
      local r = host.posture(id, kind, t and t.on, t and t.seat)
      if r == true then return true end
      return false, r
    end,
    seats = function(id)
      if type(id) ~= "number" then return {} end
      return host.seats(id)
    end,
  }
  local inventory = {
    add = function(id, item, n) return host.inv_add(id, tostring(item), n or 1) end,
    remove = function(id, item, n) return host.inv_remove(id, tostring(item), n or 1) end,
    count = function(id, item) return host.inv_count(id, tostring(item)) end,
    equipped = function(id) return host.inv_equipped(id) end,
    -- What one single thing knows of itself (T856, ADR-0467): a place of a bag or of a container, counted from 1, or a thing lying there.
    list = function(id)
      if type(id) ~= "number" then return {} end
      return host.inv_list(id)
    end,
    data = function(id, slot)
      if type(id) ~= "number" then return nil end
      local d = host.inv_data(id, slot)
      return d
    end,
    set_data = function(id, slot, data, show)
      if type(id) ~= "number" then return false, "gone" end
      if data ~= nil and not is_table(data) then return false, "data" end
      local r = host.inv_set_data(id, slot, data, is_table(show) and show or nil)
      if r == true then return true end
      return false, r
    end,
    move = function(from, slot, to, n)
      if type(from) ~= "number" or type(to) ~= "number" then return 0 end
      return host.inv_move(from, slot, to, n)
    end,
  }
  local items = {
    find = function(name) return host.item_find(tostring(name)) end,
    def = function(id) return host.item_def(tostring(id)) end,
    bonus = function(id, name) return host.item_bonus(tostring(id), tostring(name)) end,
    -- The money of the world and a payment (T855, ADR-0463): the kernel counts the coins, true or why not.
    currency = function() return host.currency() end,
    pay = function(user, price, item, n)
      if type(user) ~= "number" then return false, "who" end
      if type(price) ~= "number" then return false, "price" end
      if item ~= nil and type(item) ~= "string" then return false, "thing" end
      if n ~= nil and type(n) ~= "number" then return false, "thing" end
      local r = host.pay(user, price, item, n or 1)
      if r == true then return true end
      return false, r
    end,
  }
  -- Interfaces of modules: what sits in a slot of a panel; a panel opened to the wanderer who acts, or closed (T782, ADR-0430): asked of the
  -- kernel, which says to whom, from what and how often.
  local ui = {
    slot = function(panel, slot) return host.slot_get(tostring(panel), tostring(slot)) end,
    open = function(user, panel, t)
      if type(user) ~= "number" then return false, "user" end
      if type(panel) ~= "string" then return false, "panel" end
      if t ~= nil and not is_table(t) then return false, "entity" end
      local r = host.panel_open(user, panel, t and t.entity)
      if r == true then return true end
      return false, r
    end,
    close = function(user)
      if type(user) ~= "number" then return false end
      return host.panel_close(user)
    end,
  }
  -- Events (T773, ADR-0421): the kernel hears the ones it knows at once; the modules that listen, at the next tick. True when it was taken.
  local bus = { emit = function(name, data) return host.emit(tostring(name), data) == true end }
  -- What a module asks the Council (T786, ADR-0426): a ticket at once, or nil and why; the answer is the event "council:answer", later, to
  -- the module that asked. The kernel reads the question, holds its ceilings and decides who pays: there is nothing here to say it with.
  local council = {
    ask = function(kind, data)
      if type(kind) ~= "string" then return nil, "kind" end
      if not is_table(data) then return nil, "data" end
      local r = host.ask(kind, data)
      if r and r.ticket then return r.ticket end
      return nil, r and r.why
    end,
  }
  local function log(...)
    local parts = {}
    for i = 1, select("#", ...) do
      local v = (select(i, ...))
      parts[i] = type(v) == "string" and v or fmt(v)
    end
    host.log(clipped(concat(parts, " ")))
  end
  return ecs, input, world, bus, log, inventory, items, ui, council
end

local function player_binding(key)
  return {
    get = function() return host.player_get(key) end,
    set = function(v)
      local err = host.player_set(key, v)
      if err then error(err, 3) end
    end,
  }
end

function K.reset()
  randomseed(0)
  overrides = {}
  bindings = {
    x = player_binding("x"),
    y = player_binding("y"),
    speed = player_binding("speed"),
    -- No setter: reassigning these replaces the symbol itself (and whoever depends on it breaks).
    carpet = { get = function() return host.carpet() end },
    time = { get = function() return host.time() end },
  }
  local ecs, input, world, bus, log, inventory, items, ui, council = make_api()
  local base = {
    math = copy(math), string = copy(string), table = copy(table), utf8 = copy(utf8),
    pairs = pairs, ipairs = ipairs, next = next_of, select = select, type = kind_of,
    tostring = tostring, tonumber = safe_tonumber, pcall = safe_pcall, error = error, assert = assert,
    unpack = table.unpack, print = log, log = log, hash = hash, hash_str = hash_str,
    ecs = ecs, input = input, world = world, bus = bus, inventory = inventory, items = items, ui = ui, council = council, lib = LIB,
  }
  -- Shared seeds (T35): the kernel reseeds before every call into universe code; reseeding from the
  -- universe is allowed, but never from the clock (Lua's randomseed() without arguments reads it).
  base.math.randomseed = function(a, b) randomseed(floor(tonumber(a) or 0), floor(tonumber(b) or 0)) end
  U = setmetatable(base, {
    __index = function(_, k)
      local o = overrides[k]
      if o then return o[1] end
      local b = bindings[k]
      if b then return b.get() end
      return nil
    end,
    __newindex = function(t, k, v)
      local b = bindings[k]
      if b then
        -- In a multiplayer game only the master moves the carpet: the others' writes go nowhere (T37).
        if locked then return end
        if b.set then b.set(v) else overrides[k] = { v } end
        return
      end
      rawset(t, k, v)
    end,
  })
  modules = {}
  libraries = {}
  lines = {}
end

-- Modules -------------------------------------------------------------------------------------

-- What a library sees: the language and the pure functions, all its own. No table of the API, no `log`, no symbol of the runes, no other library:
-- nothing here leads to the Host.
local function library_env()
  local own = copy(math)
  own.randomseed = nil
  return {
    math = own, string = copy(string), table = copy(table), utf8 = copy(utf8),
    pairs = pairs, ipairs = ipairs, next = next_of, select = select, type = kind_of,
    tostring = tostring, tonumber = safe_tonumber, pcall = safe_pcall, error = error, assert = assert,
    unpack = table.unpack, hash = hash, hash_str = hash_str, lib = LIB,
  }
end

-- A copy of a library: its code run anew, what it returns as a table nobody writes. Or nil and why.
local function open_library(src, chunk)
  local f, err = load(src, "@" .. chunk, "t", library_env())
  if not f then return nil, tostring(err) end
  local ok, r = guarded(function()
    local M = f()
    if type(M) ~= "table" then error("la libreria deve restituire una tabella (return M)", 0) end
    return frozen(M)
  end)
  if not ok then return nil, reason(r) end
  return r
end

-- A library for the modules that will say they use it: tried here once, so that its fault is its own.
function K.load_library(id, src, chunkname)
  libraries[id] = nil
  local view, err = open_library(src, chunkname or id)
  if not view then return err end
  local names = {}
  for k, v in pairs(view) do
    if type(k) == "string" and type(v) == "function" then names[#names + 1] = k end
  end
  tsort(names)
  libraries[id] = { src = src, chunk = chunkname or id, names = tconcat(names, ",") }
  return nil
end

-- The functions of a library that loaded, a text with commas.
function K.library_functions(id)
  local from = libraries[id]
  return from and from.names or nil
end

-- `uses`: the ids of the libraries the module says it uses, a text with commas. It gets a copy of each for itself alone, so whatever a library
-- keeps or hands out is never what another module sees.
function K.load_module(id, src, chunkname, uses)
  local own = LIB
  if uses and uses ~= "" then
    local all = copy(pure)
    for _, name in ipairs(split(uses)) do
      local from = libraries[name]
      if not from then return "la libreria «" .. name .. "» non c'è o non si carica" end
      local view, why = open_library(from.src, from.chunk)
      if not view then return why end
      all[match(name, "[^.]+$")] = view
    end
    own = frozen(all)
  end
  local env = setmetatable({ lib = own }, { __index = function(_, k) return U[k] end })
  local f, err = load(src, "@" .. (chunkname or id), "t", env)
  if not f then return tostring(err) end
  local ok, M = guarded(f)
  if not ok then return reason(M) end
  if type(M) ~= "table" then return "il modulo deve restituire una tabella (return M)" end
  modules[id] = M
  return nil
end

-- The random generator of universe code, from (universe seed, tick, module, entity): see Kernel.seedLua.
function K.seed(n) randomseed(floor(n)) end

function K.unload_module(id)
  modules[id] = nil
  libraries[id] = nil
end

function K.has(id, fname)
  local M = modules[id]
  return M ~= nil and type(M[fname]) == "function"
end

-- A hook receives at most five arguments (`HOOK_ARGS`, contract.ts): the widest the kernel calls is `apply(target, user, effect, x, y)`.
function K.run(id, fname, a, b, c, d, e)
  local M = modules[id]
  if not M then return nil end
  local f = M[fname]
  if type(f) ~= "function" then return nil end
  local core = sub(id, 1, 5) == "core."
  if tick_open and not core and tick_spent > TICK_BUDGET then
    tick_skipped = tick_skipped + 1
    return nil
  end
  local outer = exempt
  exempt = core
  local ok, r = guarded(f, a, b, c, d, e)
  exempt = outer
  if not ok then
    host.fault("module:" .. id .. ":" .. fname, reason(r))
    return nil
  end
  return r
end

-- A call with the seed of its random generator (T773): `K.seed` then `K.run` are two crossings from the kernel, and a crossing costs
-- more than most calls do (30 µs measured, docs/architettura/lua-sandbox.md); here they are one. The same draws as before.
function K.run_seeded(seed, id, fname, a, b, c, d, e)
  randomseed(floor(seed))
  return K.run(id, fname, a, b, c, d, e)
end

-- An event to a module (T773, ADR-0421): its `on_event(name, data)`, with `data` a table of its own. As `K.run`, but the kernel must
-- know whether it was heard: false when the tick has not the budget of a whole call left (the event waits for the next tick), true
-- otherwise, also when the module has no such function or it failed (its fault says so: an event is not said twice). A whole call, not
-- any budget at all: a listener cut short by what the others spent would lose its event, half heard, for no fault of its own.
-- `seed`: the seed of the call's random generator, set here and not in a crossing of its own (see `K.run_seeded`).
function K.hear(id, name, data, seed)
  local M = modules[id]
  if not M then return true end
  local f = M.on_event
  if type(f) ~= "function" then return true end
  local core = sub(id, 1, 5) == "core."
  if tick_open and not core and tick_spent > TICK_BUDGET - BUDGET then return false end
  if seed then randomseed(floor(seed)) end
  local outer = exempt
  exempt = core
  local ok, r = guarded(f, name, data)
  exempt = outer
  if not ok then host.fault("module:" .. id .. ":on_event", reason(r)) end
  return true
end

-- The tick's budget (ADR-0105): universe code from here to tick_end shares it. What comes after it is gone waits for the
-- next tick, without a fault of its own; core.* always runs.
function K.tick_begin()
  tick_open = true
  tick_spent = 0
  tick_skipped = 0
end

-- How many calls were not made.
function K.tick_end()
  tick_open = false
  return tick_skipped
end

-- For the tests: every pattern above this cost runs in the Lua matcher.
function K.native_pattern(limit) NATIVE_PATTERN = limit end

-- After an error that came out of `guarded` itself (no memory left even in its own frame): how many calls are still open.
function K.unwind(open)
  sethook()
  depth = open
  if open == 0 then
    spent = 0
    exempt = false
  end
end

-- Validation ----------------------------------------------------------------------------------

function K.check(src, chunkname)
  local f, err = load(src, "@" .. chunkname, "t", {})
  if f then return nil end
  return tostring(err)
end

local function compile_rune(src)
  local f = load("return " .. src, "=runa", "t", U)
  if f then return f, true end
  local g, err = load(src, "=runa", "t", U)
  if g then return g, false end
  return nil, err
end

-- "expr" | "stmt" | "error: <message>"
function K.rune_kind(src)
  local f, r = compile_rune(src)
  if not f then return "error: " .. tostring(r) end
  return r and "expr" or "stmt"
end

-- Rune lines: what is written on the carpet runs, every tick -----------------------------------

function K.set_line(key, src)
  local f, r = compile_rune(src)
  if not f then
    lines[key] = nil
    return tostring(r)
  end
  lines[key] = { f = f, expr = r }
  return nil
end

function K.remove_line(key) lines[key] = nil end

function K.run_line(key, lock)
  local l = lines[key]
  if not l then return nil end
  if tick_open and tick_spent > TICK_BUDGET then
    tick_skipped = tick_skipped + 1
    return nil
  end
  locked = lock == true
  local outer = exempt
  exempt = false
  local ok, r = guarded(l.f)
  exempt = outer
  locked = false
  if not ok then
    host.fault("rune:" .. key, reason(r))
    return nil
  end
  if l.expr then return fmt(r) end
  return "✓"
end

-- Read a symbol (identifier or dotted path) for tooltips. Never calls functions.
function K.eval(src)
  if not match(src, "^[%a_][%w_]*[%w_%.]*$") then return nil end
  local f = load("return " .. src, "=eval", "t", U)
  if not f then return nil end
  local ok, r = guarded(f)
  if not ok then return "errore: " .. reason(r) end
  return fmt(r)
end

K.reset()
return K
