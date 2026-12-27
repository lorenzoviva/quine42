-- Needs of the wanderer. Rates per second: in about ten minutes of walking hunger comes.
local M = {}

local CALO = { hunger = 0.12, thirst = 0.18, energy = 0.06 }
-- What rest gives back, by the posture (the kernel's component: a chair, the grass, a bed, which says how long it is).
local RIPOSO = { sit = 0.12, lie = 0.3 }
local LETTO = 0.6

function M.update(dt)
  ecs.each("needs, player", function(id, n, pl)
    local how = ecs.get(id, "posture")
    local riposo = how and (how.long and LETTO or RIPOSO[how.kind]) or 0
    -- Who sits, rides or steers does not walk, whatever keys they hold.
    local moving = not how and (input.held("left") or input.held("right") or input.held("up") or input.held("down"))
    local fatica = moving and 1.6 or 1
    n.hunger = math.max(0, n.hunger - CALO.hunger * dt)
    n.thirst = math.max(0, n.thirst - CALO.thirst * dt * fatica)
    n.energy = math.min(100, math.max(0, n.energy - CALO.energy * dt * fatica + riposo * dt))
    if n.hunger <= 0 or n.thirst <= 0 then
      n.health = math.max(0, n.health - 0.6 * dt)
    elseif n.hunger > 50 and n.thirst > 50 then
      n.health = math.min(100, n.health + 0.08 * dt)
    end
    -- Mana comes back slowly, by itself; magic crystals give it back at once.
    n.mana = math.min(100, (n.mana or 0) + 0.12 * dt)
    if n.health <= 0 and not n.dead then
      -- The end of the journey: the kernel closes the session (one can go on in the same world).
      n.health = 0
      n.dead = true
      bus.emit("death", { hunger = n.hunger <= 0, thirst = n.thirst <= 0 })
    end
  end)
end

return M
