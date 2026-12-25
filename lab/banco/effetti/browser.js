// Il banco dei suoni e degli effetti da Lua (T784, ADR-0439): incollare nella console del gioco (da soli, su un universo di prova: scrive un modulo).
// `EFFETTI.aiuto()` dice i comandi. Per una partita in molti il modulo lo mette `prepara.mjs`: gira da sé, un effetto ogni due secondi.
(() => {
  const ID = 'prova.effetti';
  const LOGIC = `local M = {}
local KINDS = { "spark", "smoke", "dust", "splash", "glow", "shake" }
local SOUNDS = { "forge-hammer", "heavy-door", "coin-trade", "explosion-collapse", "steam-pressure", "siren-alarm" }
local function said(ok, why) return ok and "ok" or why end
function M.sound(name, x, y) return said(world.sound(name, x, y)) end
function M.flash(kind, x, y, t) return said(world.flash(kind, x, y, t)) end
-- In a game of many (T784): something every two seconds near whoever is there, three tiles east and then eighteen, a sound and an effect together.
function M.update(dt)
  local s = ecs.get(ecs.first("effetti_prova"), "effetti_prova")
  if not s or s.on ~= 1 then return end
  s.t = s.t + dt
  if s.t < 2 then return end
  s.t, s.n = 0, s.n + 1
  local far = s.n % 2 == 0 and 18 or 3
  local i = (s.n - 1) // 2 % #KINDS + 1
  for _, w in ipairs(world.wanderers()) do
    world.sound(SOUNDS[i], w.x + far, w.y)
    world.flash(KINDS[i], w.x + far, w.y)
  end
end
return M
`;
  const files = (on) => ({
    [`modules/${ID}/logic.lua`]: LOGIC,
    [`modules/${ID}/manifest.json`]: `${JSON.stringify({ id: ID, name: 'prova degli effetti', kind: 'system', version: '0.1.0', origin: 'esempio', logic: 'logic.lua', order: 90, singleton: { effetti_prova: { on: on ? 1 : 0, t: 0, n: 0 } } }, null, 2)}\n`,
  });
  const k = () => window.quine;
  const ask = (fn, name, d, t) => {
    const p = k().wandererCarpet();
    return k().runModule(ID, fn, name, p.x + d, p.y, t).value;
  };
  window.EFFETTI = {
    files,
    /** Mette il modulo nel mondo (prima il codice, poi il manifest). */
    mette: () => Object.entries(files(false)).map(([p, v]) => k().saveFile(p, v).errors),
    /** I nomi dei suoni del mondo. */
    suoni: () => k().engineerContext().sounds,
    /** Un suono a `d` caselle a est (negativo: a ovest). */
    suono: (name = 'forge-hammer', d = 3) => ask('sound', name, d),
    /** Un effetto a `d` caselle a est, con `{ color, size, seconds, z }`. */
    effetto: (kind = 'spark', d = 3, t) => ask('flash', kind, d, t),
    /** Tutti gli effetti, uno ogni secondo e mezzo. */
    tutti: (d = 3) => ['spark', 'smoke', 'dust', 'splash', 'glow', 'shake'].forEach((f, i) => setTimeout(() => console.log(f, ask('flash', f, d)), i * 1500)),
    /** Tutti i suoni, uno ogni tre secondi. */
    ascolta: (d = 3) => k().engineerContext().sounds.forEach((s, i) => setTimeout(() => console.log(s, ask('sound', s, d)), i * 3000)),
    /** Venti bagliori forti in due secondi: se ne devono vedere al più tre al secondo. */
    lampi: () => {
      let n = 0;
      const t = setInterval(() => (n++ < 20 ? ask('flash', 'glow', 2, { size: 4, seconds: 0.2 }) : clearInterval(t)), 100);
    },
    /** Ciò che si disegna ora. */
    ora: () => window.view.flashes.stats,
    aiuto: () => 'mette() · suoni() · suono(nome, d) · effetto(tipo, d, {color,size,seconds,z}) · tutti(d) · ascolta(d) · lampi() · ora()',
  };
  return window.EFFETTI.aiuto();
})();
