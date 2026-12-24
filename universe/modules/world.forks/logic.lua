-- Fork policy (T791, ADR-0431): chooses the seed option at a work fork (`people:fork`)
-- from the feasible options offered by the kernel, weighed by the individual's traits and
-- drawn with `data.draw` (the kernel's deterministic hash of seed, name, day, phase, step
-- and kind). Serves as the floor of the model path (`npc.decide` / `npc.choose`) too.
local M = {}

local MIN_WEIGHT = 0.05

-- How each option leans on the individual's traits (ordered pairs for exact deterministic sums).
local LEANING = {
  continue = { { "loyalty", 0.5 }, { "courage", 0.4 } },
  wait = { { "temper", -0.7 }, { "faith", 0.2 } },
  go_home = { { "courage", -0.6 }, { "loyalty", -0.3 } },
  give_up = { { "loyalty", -0.6 }, { "temper", 0.4 } },
  ask_neighbour = { { "openness", 0.6 }, { "distrust", -0.7 } },
  ask_wanderer = { { "curiosity", 0.6 }, { "courage", 0.3 }, { "distrust", -0.6 } },
  buy = { { "greed", -0.7 }, { "openness", 0.2 } },
  pray = { { "faith", 1 } },
}

local function weight(option, traits)
  local lean = LEANING[option]
  local s = 0
  if lean then
    for i = 1, #lean do
      local pair = lean[i]
      s = s + pair[2] * (traits[pair[1]] or 0)
    end
  end
  local w = 1 + s
  return w < MIN_WEIGHT and MIN_WEIGHT or w
end

function M.on_event(name, data)
  if name ~= "people:fork" or type(data) ~= "table" then return end
  local options = data.options
  if type(options) ~= "table" or #options == 0 then return end
  local traits = type(data.traits) == "table" and data.traits or {}
  local weights = {}
  local total = 0
  for i = 1, #options do
    local w = weight(options[i], traits)
    weights[i] = w
    total = total + w
  end
  local r = (tonumber(data.draw) or 0) * total
  local pick = options[#options]
  for i = 1, #options do
    r = r - weights[i]
    if r < 0 then
      pick = options[i]
      break
    end
  end
  world.choose(data.offer, pick)
end

return M
