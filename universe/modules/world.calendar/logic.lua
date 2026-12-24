-- Calendar policy (T792, ADR-0429): chooses among the kernel's daily candidates for the people's
-- long lives (`life:day`) and the rule-born ventures (`ventures:day`).
-- The kernel computes every valid, unwatched candidate and carries out the chosen one (registry,
-- bodies, commits, Narrator's tale). When `scripts` is 0 or no Council answers, the rule decides
-- deterministically on its own; when `scripts > 0` and two or more life candidates pass on the
-- same day, it asks the Council (`council.ask("choose", …)`) with its own rule as floor.
local M = {}

local PENDING_KEY = "life_pending"

local function clean(s, max)
  local text = tostring(s or ""):gsub("[<>]", " "):gsub("%s+", " "):match("^%s*(.-)%s*$") or ""
  local cut = utf8.offset(text, (max or 90) + 1)
  return cut and text:sub(1, cut - 1) or text
end

local function describe_life(c)
  local w = c.who or {}
  local a, b = clean(w[1], 30), clean(w[2], 30)
  local to = clean(c.to, 30)
  local kind = c.kind
  if kind == "wedding" then return a .. " e " .. b .. " si sposano"
  elseif kind == "birth" then return a .. " e " .. b .. " hanno un figlio"
  elseif kind == "death" then return a .. " muore nel sonno"
  elseif kind == "move" then return a .. " va a vivere con " .. (to ~= "" and to or b)
  elseif kind == "trade" then return a .. " prende il mestiere di " .. to
  elseif kind == "betrothal" then return a .. " e " .. b .. " si promettono"
  elseif kind == "bond" then
    return a .. " e " .. b .. (to == "rival" and " diventano rivali" or " diventano amici")
  end
  return a ~= "" and a or tostring(kind or "evento")
end

local function handle_life(data)
  local candidates = data.candidates
  if type(candidates) ~= "table" or #candidates == 0 then
    world.day_choose(data.offer, "none")
    return
  end
  local passing = {}
  for _, c in ipairs(candidates) do
    if c.pass then passing[#passing + 1] = c end
  end
  local rule = (passing[1] and passing[1].id) or data.default or "none"

  local scripts = world.knob("scripts") or 0
  if scripts > 0 and #passing >= 2 then
    local options = {}
    local count = 0
    for _, c in ipairs(passing) do
      if count < 6 then
        options[c.id] = clean(describe_life(c), 90)
        count = count + 1
      end
    end
    if count >= 2 and options[rule] ~= nil then
      local ticket = council.ask("choose", {
        question = "Quale fatto della vita accade oggi nella comunità?",
        options = options,
        rule = rule,
      })
      if ticket then
        world.store_set(PENDING_KEY, { ticket = ticket, offer = data.offer, rule = rule })
        return
      end
    end
  end

  world.day_choose(data.offer, rule)
end

local function handle_ventures(data)
  local chosen = {}
  if type(data.candidates) == "table" then
    for _, c in ipairs(data.candidates) do
      if c.default then chosen[#chosen + 1] = c.id end
    end
  end
  world.day_choose(data.offer, chosen)
end

local function handle_answer(data)
  local pending = world.store_get(PENDING_KEY)
  if not pending or pending.ticket ~= data.ticket then return end
  world.store_set(PENDING_KEY, nil)
  local pick = (data.ok and type(data.answer) == "string" and data.answer) or pending.rule
  local ok = world.day_choose(pending.offer, pick)
  if not ok and pick ~= pending.rule then
    world.day_choose(pending.offer, pending.rule)
  end
end

function M.on_event(name, data)
  if type(data) ~= "table" then return end
  if name == "life:day" then
    handle_life(data)
  elseif name == "ventures:day" then
    handle_ventures(data)
  elseif name == "council:answer" then
    handle_answer(data)
  end
end

return M
