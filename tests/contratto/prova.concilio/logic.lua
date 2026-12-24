-- The proof of the Contract (T786, ADR-0424) for what a module asks the Council: what is not a question is refused with its reason, and a
-- question well made gets no ticket here only because this module does not listen to the answer (a proof names no events): nobody is
-- asked, nothing is spent. No module of the seed asks yet.
local M = {}

function M.probe()
  local out = {}
  local me = world.player()
  local none, kind = council.ask(7, {})
  local no, data = council.ask("say", "not a table")
  local deaf, listen = council.ask("say", { who = me, mood = "glad" })
  local pick, why = council.ask("choose", { question = "Che fare?", options = { a = "questo", b = "quello" }, rule = "b" })
  out["council.ask"] = none == nil and kind == "kind" and no == nil and data == "data" and deaf == nil and listen == "listen"
    and pick == nil and why == "listen"
  return out
end

return M
