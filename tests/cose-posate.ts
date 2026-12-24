// The modules and the models of the tests of what the modules put in the world to stay and of the forms they change (T775, ADR-0428). Used by
// `cose-posate.test.ts` and by the suite of the vulnerabilities (`sicurezza/cose-posate.test.ts`).

import { bundledFiles } from '../src/kernel/bundle';
import type { Kernel } from '../src/kernel/kernel';
import type { FormComp } from '../src/kernel/forms';
import type { PlacedThing } from '../src/kernel/placedthings';
import type { FileMap } from '../src/kernel/types';
import { withModules, type TestModule } from './eventi';

export const HAND = 'prova.mano';

/** A system that does what it is asked, one function for each of the primitives, and gives back what came. */
export const HANDS: TestModule = {
  logic: `local M = {}
function M.put(module, x, y, yaw, state)
  local id, why = world.place(module, x, y, { yaw = yaw, state = state })
  return { id = id, why = why }
end
function M.bare(module, x, y)
  local id, why = world.place(module, x, y)
  return { id = id, why = why }
end
function M.raw(module, x, y, t)
  local id, why = world.place(module, x, y, t)
  return { id = id, why = why }
end
function M.many(module, x, y, n)
  local whys = {}
  local put = 0
  for i = 1, n do
    local id, why = world.place(module, x + i, y)
    if id then put = put + 1 else whys[why] = (whys[why] or 0) + 1 end
  end
  return { put = put, whys = whys }
end
function M.away(id) return world.unplace(id) end
function M.who(id) return world.origin(id) end
function M.act(id, action) return world.form_do(id, action) end
function M.acts(id) return world.form_actions(id) end
function M.reset(id) return world.form_reset(id) end
function M.toggle(id, n)
  local done = 0
  for i = 1, n do if world.form_do(id, i % 2 == 1 and "close" or "open") then done = done + 1 end end
  return done
end
function M.look(id, n)
  local seen = 0
  for i = 1, n do if #world.form_actions(id) > 0 then seen = seen + 1 end end
  return seen
end
function M.spawn(module, x, y, n)
  local made = 0
  for i = 1, n do if world.spawn(module, x, y) then made = made + 1 end end
  return made
end
function M.bareSpawn(n)
  local made = 0
  for i = 1, n do if ecs.spawn({ prova_nuda = { n = i } }) then made = made + 1 end end
  return made
end
function M.drop(id) ecs.destroy(id) end
function M.keep(key, value) return world.store_set(key, value) end
function M.kept(key) return world.store_get(key) end
function M.on_act(id, user, action)
  return nil
end
function M.on_ui(user, action)
  local p = world.player_pos()
  local id, why = world.place("obj.chest", p.x + 2, p.y)
  return why
end
return M
`,
};

/** A gate: two posts, and between them a leaf that is not there until \`close\` makes it (three tiles wide, half a tile thick, two tall). */
const GATE = `<sequence values="BPAL" size="48 16 32" origin="bottom">
  <color symbol="P" value="6b4a2e" name="montante"/>
  <color symbol="A" hidden="True" name="aria"/>
  <color symbol="L" value="7a5232" name="anta"/>
  <box at="1 8 0" size="2 8 32" color="P"/>
  <box at="47 8 0" size="2 8 32" color="P"/>
  <box at="24 8 0" size="44 8 30" color="A"/>
  <action name="close" label="Chiudi"><all><rule in="A" out="L"/></all></action>
  <action name="open" label="Apri"><all><rule in="L" out="A"/></all></action>
</sequence>
`;

const entity = (id: string, extra: object): string => JSON.stringify({ id, name: id, kind: 'entity', version: '0.1.0', description: 'una cosa di prova', ...extra }, null, 1);

/** The seed with the hands, a gate, a box that reads the state it was put down with, a plain block; and what a test adds. */
export function world(extra: FileMap = {}, files: FileMap = bundledFiles): FileMap {
  const index = JSON.parse(files['models/index.json']);
  index['prova-cancello'] = { class: 'furniture', size: 'large', name: 'Cancello di prova' };
  return {
    ...withModules(files, { [HAND]: HANDS, 'prova.altra': HANDS }),
    'models/index.json': JSON.stringify(index, null, 1),
    'models/prova-cancello.xml': GATE,
    'modules/prova.cancello/manifest.json': entity('prova.cancello', { appearance: { model: 'prova-cancello', glyph: '#', color: '#7a5232' }, physics: { solid: true, radius: 0.4 } }),
    'modules/prova.masso/manifest.json': entity('prova.masso', { appearance: { model: 'object', glyph: 'o', color: '#888888' }, physics: { solid: true, radius: 0.45 } }),
    'modules/prova.scrigno/manifest.json': entity('prova.scrigno', { appearance: { model: 'object', glyph: 'o', color: '#c09040' }, physics: { solid: false, radius: 0.3 }, logic: 'logic.lua', components: { scritta: { di: '' } } }),
    'modules/prova.scrigno/logic.lua': `local M = {}
function M.on_spawn(id)
  local s = world.store_get(world.origin(id) or "nessuna")
  if s then ecs.get(id, "scritta").di = s.di end
end
return M
`,
    ...extra,
  };
}

export const run = (k: Kernel, fn: string, ...args: unknown[]): any => k.runModule(HAND, fn, ...args).value;

/** What a plan says the modules put in a place. */
export const placedOf = (k: Kernel, key = '0,0'): PlacedThing[] => k.chunks.get(key)?.plan?.placed ?? [];

/** The entity with an origin, if it is in the world. */
export const byOrigin = (k: Kernel, origin: string): number | undefined => k.ecs.query('origin').find((id) => k.ecs.get(id, 'origin').key === origin);

/** The forms of the modules the tests put down, ready: what `world.place` reads of them in the middle of a tick. */
export async function formsReady(k: Kernel, ...modules: string[]): Promise<void> {
  const forms = k as unknown as { formFor(m: unknown, who: string): FormComp };
  for (const id of modules) for (let i = 0; i < 24; i++) {
    const fc = forms.formFor(k.modules.get(id)!.manifest, `0,0#p${i}`);
    await k.forms.wait(fc.model, fc.seed, fc.tint, fc.stratum);
  }
}

/** Nobody walks about: a person in the middle of an open gate is no obstacle to the gate, and a test wants the spot for itself. */
export function alone(k: Kernel): void {
  for (const id of k.ecs.query('pos', 'body')) if (['mind', 'wander', 'identity'].some((c) => k.ecs.has(id, c)) && !k.ecs.has(id, 'player')) k.ecs.destroy(id);
}

/** The points of a place, from its middle out, where a thing of a module goes down when it is asked: tried one a tick, `n` of them. */
export function freeSpots(k: Kernel, module: string, n: number, key = '0,0'): Array<{ x: number; y: number }> {
  const S = k.config.chunkSize;
  const [cx, cy] = key.split(',').map(Number);
  const out: Array<{ x: number; y: number }> = [];
  const all = Array.from({ length: S * S }, (_, i) => ({ x: cx * S + (i % S) + 0.5, y: cy * S + Math.floor(i / S) + 0.5 }));
  const mid = { x: (cx + 0.5) * S, y: (cy + 0.5) * S };
  all.sort((a, b) => Math.hypot(a.x - mid.x, a.y - mid.y) - Math.hypot(b.x - mid.x, b.y - mid.y));
  const spot = k as unknown as { spotFailure(m: unknown, fc: FormComp, x: number, y: number): string | undefined; formFor(m: unknown, who: string): FormComp };
  const man = k.modules.get(module)!.manifest;
  for (const p of all) {
    if (out.length >= n) break;
    if (out.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 4)) continue;
    // Nothing in the middle of a gate either: its posts would go down around it.
    if ([-1, 0, 1].some((i) => [-1, 0, 1].some((j) => !k.free(p.x + i, p.y + j, 0.35)))) continue;
    if (!spot.spotFailure(man, { ...spot.formFor(man, 'prova'), yaw: 0 }, p.x, p.y)) out.push(p);
  }
  return out;
}
