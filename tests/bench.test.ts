// T27: the bench of the Sala sistemi. A case of a system runs with the real code in a kernel in miniature
// (only core.*, the content and that system, on a scene of 5 × 5 tiles); the Engineer writes the cases of the
// mechanics he forges and the kernel keeps only those that show the mechanic working.

import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { BENCH, benchFiles, cleanCases, fieldLabel, trialId, valueText, type BenchShown } from '../src/kernel/bench';
import { BENCH_AT } from '../src/kernel/corona';
import type { BenchCase, Manifest } from '../src/kernel/types';

const boot = () => Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
const seed = (k: Kernel, id: string) => ({ manifest: JSON.parse(k.files[`modules/${id}/manifest.json`]) as Manifest, logic: k.files[`modules/${id}/logic.lua`] });

describe('the bench of the Sala sistemi', () => {
  it('runs a case of a seed system with its real code, on its scene, without touching the universe', async () => {
    const k = await boot();
    const before = JSON.stringify(k.files);
    const { manifest, logic } = seed(k, 'sys.needs');
    const c: BenchCase = { title: 'La fame', story: 'Senza mangiare la salute cala.', wanderer: { components: { needs: { hunger: 0, health: 50 } } }, duration: 5, watch: ['needs.health', 'needs.thirst'] };
    const run = await k.runBenchCase(manifest, logic, c);
    expect(run.errori).toEqual([]);
    expect(run.prima['needs.health']).toBe(50);
    expect(run.dopo['needs.health'] as number).toBeCloseTo(47, 0);
    expect(run.cambiati).toEqual(['needs.health', 'needs.thirst']);
    // Frames every half second, the wanderer in the middle of the scene.
    expect(run.frames.length).toBe(11);
    expect(run.frames[0].pos[0]).toEqual([0.5, 0.5]);
    expect(JSON.stringify(k.files)).toBe(before);
    expect(k.needs()!.health).toBe(100);
  });

  it('puts the things of the case on its terrain: the fire burns the bramble and scorches the wanderer', async () => {
    const k = await boot();
    const { manifest, logic } = seed(k, 'sys.fire');
    const c: BenchCase = {
      title: 'Il fuoco',
      story: 'Una fiamma accanto al rovo e al viandante.',
      terrain: ['ggggg', 'ggggg', 'ggggg', 'ggggg', 'ggggg'],
      entities: [
        { module: 'object.bush', x: 1, y: 1 },
        { module: 'object.sign', x: 1, y: 0, components: { ephemeral: { expires: 99 }, fire: { radius: 1 } } },
      ],
      duration: 2,
      watch: ['0:body.solid', 'needs.health'],
    };
    const run = await k.runBenchCase(manifest, logic, c);
    expect(run.errori).toEqual([]);
    expect(run.prima['0:body.solid']).toBe(true);
    expect(run.dopo['0:body.solid']).toBe('assente');
    expect(run.dopo['needs.health'] as number).toBeLessThan(100);
    expect(run.frames.at(-1)!.pos[1]).toBeNull();
  });

  it('says why a case shows nothing: no change, a fault, a step that fails', async () => {
    const k = await boot();
    const { manifest } = seed(k, 'sys.needs');
    const idle = await k.runBenchCase(manifest, 'local M = {}\nfunction M.update(dt) end\nreturn M\n', { title: 'Niente', story: '', duration: 1, watch: ['needs.health'] });
    expect(idle.errori.join()).toMatch(/non cambia nulla/);
    const broken = await k.runBenchCase(manifest, 'local M = {}\nfunction M.update(dt) error("rotto") end\nreturn M\n', { title: 'Rotto', story: '', duration: 1, watch: ['needs.health'] });
    expect(broken.errori.join()).toMatch(/update: .*rotto/);
  });

  it('keeps only what the scene needs: core, content, the system; objects the universe lacks are trial objects', async () => {
    const k = await boot();
    const { manifest, logic } = seed(k, 'sys.fire');
    const c: BenchCase = { title: 'x', story: '', wanderer: { items: [{ name: 'Elmo di prova', slot: 'head', bonus: { defense: 2 } }, { name: 'Ciocco di legna' }] }, duration: 1, watch: ['needs.health'] };
    const known = (n: string) => k.content.byName(n)?.id;
    const files = benchFiles(k.files, manifest, logic, c, known);
    const modules = [...new Set(Object.keys(files).filter((p) => p.startsWith('modules/')).map((p) => p.split('/')[1]))];
    expect(modules).toContain('sys.fire');
    expect(modules).toContain('core.carpet');
    expect(modules).toContain('items.base');
    expect(modules.filter((m) => m.startsWith('sys.'))).toEqual(['sys.fire']);
    expect(Object.keys(files).some((p) => p.startsWith('models/') || p.startsWith('world/'))).toBe(false);
    const trial = JSON.parse(files['modules/bench.prova/manifest.json']).items;
    expect(trial.map((i: { id: string }) => i.id)).toEqual([trialId('Elmo di prova')]);
    expect(trial[0]).toMatchObject({ slot: 'head', bonus: { defense: 2 }, category: 'clothing' });
    expect(BENCH).toBe(5);
  });

  it('cleans the cases the Engineer writes: slots and buttons of the panel, paths to watch, at most 30 seconds', () => {
    const panel = { id: 'equip', title: 'Equip', elements: [{ type: 'slot' as const, id: 'testa', label: 'Testa' }, { type: 'button' as const, id: 'riposa', label: 'Riposa' }] };
    const { cases, errors } = cleanCases(
      [
        { titolo: 'A', racconto: 'a', viandante_json: '{"needs":{"health":10}}', oggetti: [{ nome: 'Elmo', posto: 'Testa', bonus_json: '{"difesa":1}' }], passi: [{ tipo: 'slot', slot: 'Testa', oggetto: 'Elmo' }, { tipo: 'slot', slot: 'piedi', oggetto: 'Elmo' }, { tipo: 'pulsante', azione: 'riposa' }, { tipo: 'vola' }], durata: 99, guarda: ['difesa.valore', 'non un campo'], righe: [2, 400] },
        { titolo: 'B', racconto: 'b', durata: 1, guarda: [] },
      ],
      panel,
      10,
    );
    expect(cases.length).toBe(1);
    expect(cases[0]).toMatchObject({ duration: 30, watch: ['difesa.valore'], lines: [2], wanderer: { components: { needs: { health: 10 } }, items: [{ name: 'Elmo', slot: 'head', bonus: { defense: 1 } }] } });
    expect(cases[0].steps).toEqual([{ type: 'slot', slot: 'testa', item: 'Elmo' }, { type: 'button', action: 'riposa' }]);
    expect(errors.join()).toMatch(/piedi/);
    expect(errors.join()).toMatch(/«B»/);
  });

  it('a forged mechanic comes with its cases, run with its code; rewriting the code changes the case', async () => {
    const k = await boot();
    const r = await k.forgeMechanic('equipaggiamento: slot per indossare e impugnare');
    expect(r.ok).toBe(true);
    const { manifest, logic } = seed(k, r.id!);
    expect(manifest.cases?.map((c) => c.title)).toEqual(["Si indossa l'elmo"]);
    expect(manifest.cases![0].lines).toEqual([4, 9, 14, 17]);
    expect(logic.split('\n')[13]).toMatch(/ecs\.set\(user, "difesa"/);
    // The trial helmet stays on the bench.
    expect(k.content.get(trialId('Elmo di prova'))).toBeUndefined();
    const run = await k.runBenchCase(manifest, logic, manifest.cases![0]);
    expect(run.errori).toEqual([]);
    expect(run.prima['difesa.valore']).toBeNull();
    expect(run.dopo['difesa.valore']).toBe(3);
    expect(run.cambiati).toEqual(['difesa.valore', 'states.equipaggiamento']);
    expect(run.messaggi).toContain('Ti senti più protetto.');
    // The player rewrites the mechanic: the case shows what the new code does.
    const doubled = logic.replace('difesa = difesa + items.bonus(it, "defense")', 'difesa = difesa + 2 * items.bonus(it, "defense")');
    expect((await k.runBenchCase(manifest, doubled, manifest.cases![0])).dopo['difesa.valore']).toBe(6);
    // T27d: the mechanic lives in the Sala sistemi, with the systems; the studio has no Archive for it.
    const ids = k.corona.buildings.map((b) => b.id);
    expect(ids).not.toContain('altro');
    expect(k.corona.folders.find((f) => f.id === 'sistemi')!.files).toContain(`modules/${r.id}/manifest.json`);
  });

  it('a mechanic whose cases show nothing goes back to the Engineer once', async () => {
    const models = new MockAiModels();
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: models });
    const asked: string[] = [];
    const real = models.text.bind(models);
    models.text = async (call) => {
      const text = await real(call);
      if (call.task !== 'mechanic.design') return text;
      asked.push(call.prompt);
      const out = JSON.parse(text);
      if (asked.length === 1) out.cases = [{ ...out.cases[0], steps: [], watch: ['difesa.valore'] }];
      return JSON.stringify(out);
    };
    const r = await k.forgeMechanic('equipaggiamento');
    expect(r.ok).toBe(true);
    expect(asked.length).toBe(2);
    expect(asked[1]).toMatch(/non mostrano la meccanica: .*non cambia nulla/);
    expect(seed(k, r.id!).manifest.cases?.length).toBe(1);
  });
});

// T804: what the bench did not give the Engineer (the rows of T787): the registry of the places failed in the world in miniature, which has no
// bible, and nobody told him that a case may have a ground and somebody on it, so that fishing had no water and stealth nobody to hide from.
describe('the scene of a case', () => {
  it('no function of `world` fails for being in the bench: the places are a list, with none in it', async () => {
    const k = await boot();
    const { manifest } = seed(k, 'sys.needs');
    const logic = `local M = {}
local SKIP = { break_entity = true }
function M.update(dt)
  local id, p = world.player(), world.player_pos()
  if ecs.get(id, "tried") then return end
  local bad, tried = {}, 0
  local around, here = world.places(p.x, p.y, 60), world.places(p.x, p.y, 0)
  for name, f in pairs(world) do
    if not SKIP[name] then
      for _, args in ipairs({ { p.x, p.y, 0 }, { p.x, p.y, 60 }, { id }, { "0,0" }, { "road", p.x, p.y, 8 }, { id, { { x = 1, y = 1 }, { x = 2, y = 1 } } } }) do
        local ok, why = pcall(f, table.unpack(args))
        tried = tried + 1
        if not ok then bad[#bad + 1] = name .. ": " .. tostring(why) end
      end
    end
  end
  table.sort(bad)
  ecs.set(id, "tried", { n = tried, bad = table.concat(bad, "; "), places = #around, kind = type(here) })
end
return M`;
    const run = await k.runBenchCase(manifest, logic, { title: 'Tutto', story: '', duration: 0.2, watch: ['tried.bad', 'tried.places', 'tried.kind', 'tried.n'] });
    // Asked so many times in a tick, the registries say so (T785), and the sounds (T784), and `world.after` of what is no name (T854): nothing else does.
    expect(run.errori.filter((e) => !e.startsWith('registries: ') && !e.startsWith('cue: ') && !e.startsWith('after: '))).toEqual([]);
    expect(run.dopo).toMatchObject({ 'tried.bad': '', 'tried.places': 0, 'tried.kind': 'table' });
    expect(run.dopo['tried.n'] as number).toBeGreaterThan(200);
  });

  it('the Engineer is told the ground and the things a case may have, by the codes and the modules of this world, and a case with them stays', async () => {
    const models = new MockAiModels();
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: models });
    const calls: Array<{ prompt: string; schema: string }> = [];
    const real = models.text.bind(models);
    models.text = async (call) => {
      const text = await real(call);
      if (call.task !== 'mechanic.design') return text;
      calls.push({ prompt: call.prompt, schema: JSON.stringify(call.schema) });
      // Fishing, with somebody who watches: a pond before the wanderer, a villager beside them, a net in their hand.
      return JSON.stringify({
        name: 'Pesca',
        description: 'Si getta la lenza nell’acqua vicina.',
        panel: { title: 'Pesca', elements: [{ type: 'button', id: 'getta', label: 'Getta' }, { type: 'list', field: 'pesca.preso', label: 'Preso' }] },
        logic: `local M = {}
function M.on_ui(user, action)
  local p = world.player_pos()
  local c = ecs.get(user, "pesca")
  if not c then ecs.set(user, "pesca", { preso = {}, occhi = 0 }) c = ecs.get(user, "pesca") end
  for dx = -2, 2 do for dy = -2, 2 do
    if world.tile(p.x + dx, p.y + dy) == "w" then c.preso[#c.preso + 1] = "trota" end
  end end
  ecs.each("identity, pos", function(id) if id ~= user then c.occhi = c.occhi + 1 end end)
  return "Hai pescato."
end
return M`,
        cases: [
          {
            title: 'Si pesca nello stagno',
            story: 'Tre caselle d’acqua davanti, un passante accanto.',
            terrain: ['ggggg', 'gwwwg', 'ggggg', 'ggggg', 'ggggg'],
            entities: [{ module: 'npc.villager', x: 1, y: 1, components_json: '{"identity":{"name":"Berta"}}' }],
            steps: [{ type: 'button', action: 'getta' }],
            duration: 0.5,
            watch: ['pesca.preso', 'pesca.occhi', '0:identity.name'],
          },
        ],
      });
    };
    const r = await k.forgeMechanic('la pesca con la lenza');
    expect(r.ok, r.summary).toBe(true);
    expect(calls).toHaveLength(1);
    for (const field of ['"terrain"', '"entities"', '"components_json"']) expect(calls[0].schema).toContain(field);
    for (const word of ['w acqua', 'g prato', 'npc.villager', 'object.bush']) expect(calls[0].prompt, word).toContain(word);
    const { manifest, logic } = seed(k, r.id!);
    expect(manifest.cases?.[0]).toMatchObject({ terrain: ['ggggg', 'gwwwg', 'ggggg', 'ggggg', 'ggggg'], entities: [{ module: 'npc.villager', x: 1, y: 1, components: { identity: { name: 'Berta' } } }] });
    const run = await k.runBenchCase(manifest, logic, manifest.cases![0]);
    expect(run.errori).toEqual([]);
    expect(run.dopo).toMatchObject({ 'pesca.preso': { '[1]': 'trota', '[2]': 'trota', '[3]': 'trota' }, 'pesca.occhi': 1, '0:identity.name': 'Berta' });
  });

  it('a ground that is not five rows of five is told, not dropped in silence', () => {
    const { cases, errors } = cleanCases([{ title: 'A', story: '', terrain: ['ggg', 'gwg'], duration: 1, watch: ['needs.thirst'] }], undefined, 5);
    expect(cases[0].terrain).toBeUndefined();
    expect(errors).toEqual(['«A»: il terreno della scena è di 5 righe di 5 codici']);
  });
});

// T27b: the bench of the Systems Room with the cases of the seed: a glass case in the middle of the room, «<» «>» across
// the cases of all the systems, each run with the code the system has now.
describe('the bench with the cases of the seed', () => {
  it('every system of the seed has cases, and each one shows its system working with the real code', async () => {
    const k = await boot();
    const systems = k.systems.map((m) => m.manifest.id).filter((id) => id.startsWith('sys.'));
    expect(systems).toEqual(['sys.physics', 'sys.work', 'sys.wander', 'sys.follow', 'sys.needs', 'sys.fire', 'sys.signals', 'sys.weather', 'sys.traffic']);
    for (const id of systems) {
      const { manifest, logic } = seed(k, id);
      expect(manifest.cases?.length, id).toBeGreaterThanOrEqual(2);
      // The cases are already clean: the kernel would not change them.
      expect(cleanCases(manifest.cases, manifest.ui, logic.split('\n').length).cases, id).toEqual(manifest.cases);
      for (const c of manifest.cases!) {
        const run = await k.runBenchCase(manifest, logic, c);
        expect(run.errori, `${id}: ${c.title}`).toEqual([]);
        expect(run.cambiati.length, `${id}: ${c.title}`).toBeGreaterThan(0);
      }
    }
  }, 30000);

  it('the cases say what the code does: the bramble burns and the crate not, the shield protects, the follower stops a step away', async () => {
    const k = await boot();
    const fire = seed(k, 'sys.fire');
    const [burn, shield] = fire.manifest.cases!;
    const a = await k.runBenchCase(fire.manifest, fire.logic, burn);
    expect(a.dopo).toMatchObject({ '0:body.solid': 'assente', '1:body.solid': true, '2:ephemeral.expires': 'assente' });
    expect(a.dopo['needs.health'] as number).toBeLessThan(100);
    expect((await k.runBenchCase(fire.manifest, fire.logic, shield)).dopo['needs.health']).toBe(100);
    const follow = seed(k, 'sys.follow');
    const f = await k.runBenchCase(follow.manifest, follow.logic, follow.manifest.cases![0]);
    const [px, py] = f.frames.at(-1)!.pos[0]!, [x, y] = f.frames.at(-1)!.pos[1]!;
    expect(Math.hypot(x - px, y - py)).toBeGreaterThan(1.3);
    expect(Math.hypot(x - px, y - py)).toBeLessThan(1.6);
    // A walk of the wanderer pushes the crate.
    const physics = seed(k, 'sys.physics');
    const push = await k.runBenchCase(physics.manifest, physics.logic, physics.manifest.cases![0]);
    expect(push.dopo['0:pos.x'] as number).toBeGreaterThan((push.prima['0:pos.x'] as number) + 1);
  });

  it('cleans the walks of the cases: the four directions, a time', () => {
    const { cases, errors } = cleanCases([{ titolo: 'A', racconto: '', passi: [{ tipo: 'cammina', verso: 'Giù', secondi: 0.5 }, { tipo: 'cammina', verso: 'sopra' }, { tipo: 'cammina', verso: 'in diagonale' }], durata: 1, guarda: ['needs.thirst'] }], undefined, 5);
    // The Engineer still writes the Italian steps (T310): the bench takes them as the internal ones.
    expect(cases[0].steps).toEqual([{ type: 'walk', toward: 'down', seconds: 0.5 }, { type: 'walk', toward: 'up', seconds: 1 }]);
    expect(errors.join()).toMatch(/in diagonale/);
  });

  it('stands in the middle of the Systems Room; «<» «>» go through the cases of all the systems in the order of the tick', async () => {
    const k = await boot();
    const room = k.corona.building('sistemi')!.storeys[0];
    const bench = room.items.find((i) => i.kind === 'bench')!;
    expect([bench.x - room.ox, bench.y - room.oy, bench.w, bench.h]).toEqual([BENCH_AT.x, BENCH_AT.y, 3, 3]);
    expect(room.items.filter((i) => (i.kind === 'prev' || i.kind === 'next') && i.target === 'bench').length).toBe(2);
    const all = k.benchCases();
    expect(all[0]).toMatchObject({ id: 'sys.physics#0', system: 'sys.physics', of: 0, path: 'modules/sys.physics/logic.lua' });
    expect([...new Set(all.map((c) => c.system))]).toEqual(['sys.physics', 'sys.work', 'sys.wander', 'sys.follow', 'sys.needs', 'sys.fire', 'sys.signals', 'sys.weather', 'sys.traffic']);
    // Asking for the bench starts its run; it arrives with studio:bench.
    const done = new Promise<BenchShown>((ok) => k.bus.on('studio:bench', (b: BenchShown) => b?.run && ok(b)));
    const first = k.benchOf()!;
    expect(first.run).toBeUndefined();
    expect(first.scene.tiles.length).toBe(25);
    expect(first.scene.entities).toEqual([expect.objectContaining({ name: expect.any(String), radius: 0.42, individual: false, fire: false })]);
    const ran = await done;
    expect(ran.key).toBe(first.key);
    expect(ran.run!.errori).toEqual([]);
    expect(k.benchOf()!.run).toBe(ran.run);
    k.stepBench(-1);
    expect(k.benchOf()!.entry.id).toBe(all.at(-1)!.id);
    k.stepBench(1);
    expect(k.benchOf()!.entry.id).toBe('sys.physics#0');
    const panels: Array<{ bench: BenchShown }> = [];
    k.bus.on('ui:bench', (e: { bench: BenchShown }) => panels.push(e));
    k.openBench();
    expect(panels[0].bench.entry.id).toBe('sys.physics#0');
  });

  it('rewriting the system runs its case again with the new code', async () => {
    const k = await boot();
    const before = k.benchOf()!;
    const path = 'modules/sys.physics/logic.lua';
    k.applyFiles({ ...k.files, [path]: k.files[path].replace('local give = math.min(1, 30 / math.max(1, b.mass or 1))', 'local give = 0') });
    const after = k.benchOf()!;
    expect(after.key).not.toBe(before.key);
    const run = await new Promise<BenchShown>((ok) => {
      const check = (b?: BenchShown) => b?.key === after.key && b.run && ok(b);
      k.bus.on('studio:bench', check);
    });
    // Nobody pushes any more: the crate stays where it was.
    expect(run.run!.cambiati).toEqual([]);
    expect(run.run!.errori.join()).toMatch(/non cambia nulla/);
  });

  // T788 (ADR-0447): the scene of a case is a place planned. Before, `world.set_tile` and `world.place` answered no on the bench, and a case that
  // looked at the ground showed nothing.
  it('the scene is a place planned: what a module does to the ground is done, a thing is put down, and a case watches a tile', async () => {
    const k = await boot();
    const manifest: Manifest = { id: 'mech.selciato', name: 'Selciato', kind: 'system', logic: 'logic.lua', ui: { id: 'selciato', title: 'Selciato', elements: [{ type: 'button', id: 'posa', label: 'Posa' }, { type: 'text', label: 'Fatto', field: 'paving.done' }] } };
    const logic = [
      'local M = {}',
      'function M.on_ui(user, action)',
      '  local p = world.player_pos()',
      '  local x, y = math.floor(p.x), math.floor(p.y)',
      '  local laid = world.set_tile(x + 1, y, "p")',
      '  local id, why = world.place("object.crate", x + 0.5, y + 1.5)',
      '  ecs.set(user, "paving", { done = laid, crate = id ~= nil, why = why or "" })',
      'end',
      'return M',
    ].join('\n');
    const { cases, errors } = cleanCases([{ title: 'Si posa il selciato', story: 'Un pulsante, una casella di sentiero e una cassa.', steps: [{ type: 'button', action: 'posa' }], duration: 0.5, watch: ['tile:1,0', 'paving.done', 'paving.crate', 'paving.why', 'tile:9,9', 'niente'] }], manifest.ui, 9);
    expect(errors).toEqual([]);
    // A tile out of the scene and a word that is no field are left out.
    expect(cases[0].watch).toEqual(['tile:1,0', 'paving.done', 'paving.crate', 'paving.why']);
    const before = JSON.stringify(k.files);
    const run = await k.runBenchCase(manifest, logic, cases[0]);
    expect(run.errori).toEqual([]);
    expect(run.prima['tile:1,0']).toBe('g');
    expect(run.dopo).toMatchObject({ 'tile:1,0': 'p', 'paving.done': true, 'paving.crate': true, 'paving.why': '' });
    expect(run.cambiati).toContain('tile:1,0');
    // Nothing of it reaches the universe: the place of the scene is the miniature's own.
    expect(JSON.stringify(k.files)).toBe(before);
    expect(k.tileAt(1, 0)).not.toBe('p');
    expect(fieldLabel('tile:1,0')).toBe('terreno (1, 0)');
  });

  it('a step uses a thing of the scene: one of its actions by its id, or what the kernel says when it has none', async () => {
    const k = await boot();
    const manifest: Manifest = { id: 'mech.more', name: 'More', kind: 'system', logic: 'logic.lua', ui: { id: 'more', title: 'More', elements: [{ type: 'text', label: 'Salute', field: 'needs.health' }] } };
    // The bramble of the seed: «Raccogli le more» is `gather`, and what it leaves on the bush is `harvested.yes`.
    const action = seed(k, 'object.bush').manifest.actions![0].id;
    const { cases, errors } = cleanCases(
      [
        { title: 'Si raccolgono le more', story: 'x', entities: [{ module: 'object.bush', x: 1, y: 0 }], steps: [{ type: 'act', entity: 0, action }], duration: 0.5, watch: ['0:harvested.yes'] },
        { title: 'Un’azione che non c’è', story: 'x', entities: [{ module: 'object.bush', x: 1, y: 0 }], steps: [{ type: 'act', entity: 0, action: 'vola' }, { type: 'act', entity: 3 }], duration: 0.5, watch: ['0:harvested.yes'] },
      ],
      manifest.ui,
      1,
    );
    expect(errors).toEqual([]);
    expect(cases[0].steps).toEqual([{ type: 'act', entity: 0, action }]);
    const picked = await k.runBenchCase(manifest, 'return {}', cases[0]);
    expect(picked.errori).toEqual([]);
    expect(picked.prima['0:harvested.yes']).toBe(null);
    expect(picked.dopo['0:harvested.yes']).toBe(true);
    const wrong = await k.runBenchCase(manifest, 'return {}', cases[1]);
    expect(wrong.errori.join(' · ')).toMatch(/passo 1: «vola» non è un'azione di quella cosa \(gather\)/);
    expect(wrong.errori.join(' · ')).toMatch(/passo 2: nella scena non c'è la cosa 3/);
  });

  it('says the watched fields in words', () => {
    const scene = { tiles: [], entities: [{ name: 'Rovo', color: '#0f0', radius: 0.45, individual: false, fire: false }] };
    expect(fieldLabel('needs.health')).toBe('salute');
    expect(fieldLabel('0:body.solid', scene)).toBe('Rovo: c’è');
    expect(fieldLabel('2:difesa.valore', scene)).toBe('cosa 2: difesa.valore');
    expect([valueText(57.78), valueText(true), valueText('assente'), valueText(null)]).toEqual(['57,8', 'sì', 'sparita', '—']);
  });
});
