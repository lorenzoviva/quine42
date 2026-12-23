-- Sarcophagus: what is carved on its lid, the same for the same stone.
local M = {}

local ISCRIZIONI = {
  "«Qui riposa chi tenne le chiavi della rocca per quarant'anni.»",
  "«Dorme con la sua spada. Non svegliatelo.»",
  "«Fratello dei pozzi, figlio delle pietre.»",
  "Le lettere sono consumate: resta soltanto un anno, e un fiore inciso.",
  "«Chi legge preghi per lei, che curò i malati della valle.»",
  "«Ultimo dei signori di questa terra.»",
}

function M.on_act(id, user, action)
  if action ~= "read" then return nil end
  return ISCRIZIONI[math.floor(hash(id, 7) * #ISCRIZIONI) + 1]
end

return M
