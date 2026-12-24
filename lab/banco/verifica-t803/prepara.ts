// T803: the copy of aurora for two tabs: the two wanderers (`me`, the master, and `bea`) by the hippodrome, and a lever of trial that, pulled, puts down a
// gate and a chest to stay (`world.place`) and then closes the gate (`world.form_do`), the models of tests/cose-posate.ts. The copy is one of this worktree.
//   npx vite-node lab/banco/verifica-t803/prepara.ts -- universes/aurora-molti [x,y]
// `x,y`: the middle of the hippodrome, where the first opening bound it (`world/precincts.json`: the middle of its 3 × 3 places).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { world } from '../../../tests/cose-posate';

const [dir, middle] = process.argv.slice(2).filter((a) => a !== '--');
const [mx, my] = (middle ?? '-207,-240').split(',').map(Number);
const write = (p: string, v: unknown): void => {
  fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true });
  fs.writeFileSync(path.join(dir, p), typeof v === 'string' ? v : JSON.stringify(v, null, 1) + '\n');
};
const read = (p: string) => JSON.parse(fs.readFileSync(path.join(dir, p), 'utf8'));
const trial = world();
for (const p of ['models/prova-cancello.xml', 'modules/prova.cancello/manifest.json']) write(p, trial[p]);
write('models/index.json', { ...read('models/index.json'), 'prova-cancello': { class: 'furniture', size: 'large', name: 'Cancello di prova' } });
write('modules/prova.leva/manifest.json', {
  id: 'prova.leva', name: 'Leva di prova', kind: 'entity', version: '0.1.0', description: 'Una leva piantata nell’erba.', logic: 'logic.lua',
  appearance: { model: 'object', glyph: '/', color: '#c04040' }, physics: { solid: false, radius: 0.3 }, interaction: { type: 'lua' },
  actions: [{ id: 'put', label: 'Posa' }, { id: 'close', label: 'Chiudi il cancello' }, { id: 'open', label: 'Apri il cancello' }],
});
write('modules/prova.leva/logic.lua', `local M = {}
local function gate()
  local found
  ecs.each("origin", function(id, o) if o.key == world.store_get("gate") then found = id end end)
  return found
end
function M.on_act(id, user, action)
  local p = ecs.get(id, "pos")
  if action == "put" then
    local g, why = world.place("prova.cancello", p.x + 3, p.y)
    if g then world.store_set("gate", world.origin(g)) end
    local c, why2 = world.place("obj.madia-di-castagno", p.x - 2, p.y)
    return "cancello: " .. tostring(why or "posato") .. "; cassapanca: " .. tostring(why2 or "posata")
  end
  local g = gate()
  return g and (world.form_do(g, action) and "fatto" or "no") or "niente cancello"
end
return M
`);
write('modules/prova.banco/manifest.json', { id: 'prova.banco', name: 'Il banco della prova', kind: 'system', version: '0.1.0', description: 'Pianta la leva.', logic: 'logic.lua', order: 60, singleton: { bench: { next: 2, i: 0 } } });
write('modules/prova.banco/logic.lua', `local M = {}
function M.update(dt)
  local t = ecs.get(ecs.first("bench"), "bench")
  if time < t.next or world.store_get("done") then return end
  t.next = time + 1
  t.i = t.i + 1
  local id = world.place("prova.leva", ${mx - 0.5} + (t.i % 5), ${my + 1.5} + math.floor(t.i / 5))
  if id then world.store_set("done", true) end
end
return M
`);
const me = read('world/players/me.json');
const full = { hunger: 100, thirst: 100, energy: 100, health: 100, mana: 100 };
write('world/players/me.json', { ...me, pos: { x: mx, y: my }, needs: full });
write('world/players/bea.json', { ...me, pos: { x: mx + 1.5, y: my }, needs: full });
execFileSync('git', ['-C', dir, 'add', '-A']);
execFileSync('git', ['-C', dir, 'commit', '-qm', 'prova T803: i due viandanti all’ippodromo, la leva']);
console.log('fatto');
