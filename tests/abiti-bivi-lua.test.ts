// T791 (ADR-0431): outfits (`world.outfits`, `people:dress`) and the seed path of work forks (`world.forks`, `people:fork`) in Lua modules
// of the seed via the widened `world.choose(offer, choice)` primitive. Covers: parity with `outfitOf` and `seedFork` (including accented
// names and trades), fallback when missing/silent/broken, refusal of out-of-offer choices, model path (`npc.decide` and `npc.choose` via Jev)
// using the module's choice as its floor, a custom guild module with different rules, single `forkKind` (no duplicate in `sys.work`), and
// measured per-fork latency.

import { describe, expect, it } from 'vitest';
import type { DecisionCall, DecisionModels, Decisions } from '../src/kernel/ai/decisions';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { forkFor, outfitOf, seedFork, traitsOf, type ForkOption, type Garment, type Individual } from '../src/kernel/npc/model';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';
import { prepareUniverse } from '../src/kernel/universes';
import { wornItems } from '../src/kernel/wearing';
import { developAll } from './espressivita/banco';

const STEP = 1 / 20;
const DAY = Kernel.DAY_SECONDS;
const at = (n: number, phase: 'morning' | 'day' | 'evening' | 'night') => (n + { morning: 0, day: 0.12, evening: 0.42, night: 0.58 }[phase] - 0.12) * DAY + 1;
const QUIET = { models: 0, sessions: 0, plots: 0, dialogues: 0, people: 0, packs: 0, entities: 0, inhabitants: 0, pieces: 0, reviews: 0, interiors: 0 };

const withoutPrefix = (files: FileMap, prefix: string): FileMap => Object.fromEntries(Object.entries(files).filter(([p]) => !p.startsWith(prefix)));

const withLogic = (files: FileMap, id: string, events: string[], logic: string, order = 80): FileMap => ({
  ...files,
  [`modules/${id}/manifest.json`]: JSON.stringify({ id, name: id, kind: 'data', version: '0.1.0', logic: 'logic.lua', order, events }, null, 2) + '\n',
  [`modules/${id}/logic.lua`]: logic,
});

const outfitOn = (k: Kernel, id: number) => wornItems(k.ecs.get(id, 'inventory'), (item) => k.wornZone(item));

function garmentsOf(k: Kernel): Garment[] {
  const out: Garment[] = [];
  for (const d of k.content.items.values()) {
    const zone = k.wornZone(d.id);
    if (zone) out.push({ id: d.id, name: d.name, description: d.description, tags: d.tags, zone });
  }
  return out;
}

function spot(k: Kernel, dx: number, dy: number): { x: number; y: number } {
  const pc = k.wandererCarpet();
  for (let d = 0; d < 8; d++)
    for (let oy = -d; oy <= d; oy++)
      for (let ox = -d; ox <= d; ox++) {
        const q = { x: Math.floor(pc.x + dx) + ox + 0.5, y: Math.floor(pc.y + dy) + oy + 0.5 };
        if (k.free(q.x, q.y, 0.45)) return q;
      }
  return { x: pc.x + dx, y: pc.y + dy };
}

class BadAnswerModels extends MockAiModels {
  readonly name = 'prova' as 'offline';
  calls: string[] = [];
  constructor(private readonly invalidChoice = 'vola_via') {
    super();
  }
  async text(call: TextCall): Promise<string> {
    this.calls.push(call.task);
    if (call.task === 'npc.decide') return JSON.stringify({ choice: this.invalidChoice, say: '' });
    return super.text(call);
  }
}

class CaptureJev implements DecisionModels {
  readonly name = 'prova-jev';
  readonly zeroRetention = true;
  calls: DecisionCall[] = [];
  async decide(call: DecisionCall): Promise<Partial<Decisions>> {
    this.calls.push(call);
    return { choice: String((call.questions.choice as { criteria?: Record<string, string> }) ? 'invalid_option' : '') };
  }
}

describe('parità fra i moduli Lua (world.outfits, world.forks) e le funzioni del kernel (T791)', () => {
  it('world.outfits veste allo stesso modo di outfitOf anche con accenti nei nomi e nei mestieri', async () => {
    const extraItems = {
      id: 'items.prova-abiti',
      name: 'Capi di prova',
      kind: 'data',
      version: '0.1.0',
      origin: 'esempio',
      items: [
        { id: 'item.grembiule-tela', name: 'Grembiule di tela', description: 'Bianco di farina per la fornaia.', category: 'clothing', weight: 1, stack: 1, slot: 'torso', tags: ['fornaio'] },
        { id: 'item.berretto-caff', name: 'Berretto da caffè', description: 'Portato dal caffettiere e dall’oste.', category: 'clothing', weight: 1, stack: 1, slot: 'head', tags: ['caffè'] },
        { id: 'item.cappa-erbor', name: 'Cappa d’erborista', description: 'Profuma di erbe e radici.', category: 'clothing', weight: 1, stack: 1, slot: 'back', tags: ['erborista'] },
      ],
    };
    const files: FileMap = {
      ...bundledFiles,
      'modules/items.prova-abiti/manifest.json': JSON.stringify(extraItems, null, 2) + '\n',
    };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    const garments = garmentsOf(k);
    const cases: Array<{ wears: string[]; job: string | undefined; who: string }> = [
      { wears: [], job: 'fabbro', who: 'Tazio' },
      { wears: [], job: 'contadina', who: 'Èlena' },
      { wears: [], job: 'la fornaia', who: 'Nicolò' },
      { wears: [], job: 'fornaia', who: 'Giosuè' },
      { wears: [], job: 'fornaia', who: 'Bàstiano' },
      { wears: [], job: 'caffettiere', who: 'Àgata' },
      { wears: [], job: "l'erborista", who: 'Cosìmo' },
      { wears: ['item.mantello', 'item.cappello-paglia'], job: 'fabbro', who: 'Àda' },
      { wears: ['item.cappello-paglia', 'item.berretto-caff'], job: 'pastore', who: 'Ùgo' },
      { wears: [], job: 'tessitrice', who: 'Cora' },
      { wears: [], job: undefined, who: 'Senza' },
    ];
    for (const c of cases) {
      expect(k.npc.chooseOutfit(c.wears, c.job, c.who), `${c.who}/${c.job}`).toEqual(outfitOf(c.wears, c.job, garments, c.who));
    }
    expect(k.faults.has('module:world.outfits:on_event')).toBe(false);
  }, 60_000);

  it('world.forks sceglie allo stesso modo di seedFork su decine di individui (anche con accenti), tratti, fasi e bivi', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    const seed = k.config.seed;
    const names = ['Ada', 'Èlena', 'Nicolò', 'Giosuè', 'Bàstiano', 'Àgata', 'Cosimo', 'Zeno'];
    const optionsList: ForkOption[][] = [
      ['buy', 'ask_neighbour', 'ask_wanderer', 'wait', 'give_up'],
      ['wait', 'go_home', 'continue'],
      ['wait', 'pray', 'give_up', 'ask_wanderer'],
      ['continue', 'give_up'],
    ];
    const kinds = ['missing:item.grano', 'blocked', 'full'];
    const phases = ['morning', 'day', 'evening', 'night'];
    let checked = 0;
    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      const traits = traitsOf({ name, traits: i % 2 === 0 ? { faith: 0.9, distrust: -0.5, courage: 0.4 } : { temper: 0.8, greed: 0.7, loyalty: -0.6 } }, seed);
      for (const options of optionsList) {
        const kind = kinds[checked % kinds.length];
        const phase = phases[checked % phases.length];
        const day = checked % 30;
        const step = (checked % 3) + 1;
        const item = kind.startsWith('missing:') ? kind.slice('missing:'.length) : undefined;
        const luaChoice = k.npc.chooseSeedFork(options, traits, { name, job: 'cuoca', day, phase, step, kind, item });
        const tsChoice = seedFork(options, traits, { seed, name, day, phase, step, kind });
        expect(luaChoice, `${name}/${kind}/${day}`).toBe(tsChoice);
        checked++;
      }
    }
    expect(checked).toBe(32);
    expect(k.faults.has('module:world.forks:on_event')).toBe(false);
  }, 60_000);
});

describe('ripiego sul kernel se il modulo manca, tace o è rotto (T791)', () => {
  it('senza world.outfits o world.forks (o con moduli muti o rotti) vale la scelta del kernel e i guasti seed:* segnalano l’assenza', async () => {
    const people: Individual[] = [
      { name: 'Tazio', kind: 'npc.villager', species: 'person', gender: 'male', job: 'fabbro', family: [], routine: [], origin: 'test#tazio', carries: [] },
    ];
    const base = prepareUniverse({ ...bundledFiles, 'world/people.json': JSON.stringify({ people, expected: [] }) }, bundledFiles).files;

    // Missing both base modules: seed faults raised, outfits and forks still resolve identically via kernel fallback.
    const missing = withoutPrefix(withoutPrefix(base, 'modules/world.outfits/'), 'modules/world.forks/');
    const km = await Kernel.boot({ files: missing, seed: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(km.faults.get('seed:world.outfits')?.message).toMatch(/manca/);
    expect(km.faults.get('seed:world.forks')?.message).toMatch(/manca/);
    const npcM = km.spawnModuleEntity(km.modules.get('npc.villager')!, 1, 1, undefined, 'test#tazio')!;
    await km.ensureIdentity(npcM);
    expect(outfitOn(km, npcM)).toEqual({ torso: 'item.grembiule-cuoio' });
    const opts: ForkOption[] = ['wait', 'go_home', 'continue'];
    const traits = traitsOf({ name: 'Tazio' }, km.config.seed);
    expect(km.npc.chooseSeedFork(opts, traits, { name: 'Tazio', day: 3, phase: 'morning', step: 1, kind: 'blocked' })).toBe(
      seedFork(opts, traits, { seed: km.config.seed, name: 'Tazio', day: 3, phase: 'morning', step: 1, kind: 'blocked' }),
    );

    // Silent modules: no error, kernel fallback applies.
    const silent = withLogic(
      withLogic(base, 'world.outfits', ['people:dress'], 'local M = {}\nfunction M.on_event() end\nreturn M\n'),
      'world.forks',
      ['people:fork'],
      'local M = {}\nfunction M.on_event() end\nreturn M\n',
    );
    const ks = await Kernel.boot({ files: silent, store: memoryStore(), ai: new MockAiModels() });
    const npcS = ks.spawnModuleEntity(ks.modules.get('npc.villager')!, 1, 1, undefined, 'test#tazio')!;
    await ks.ensureIdentity(npcS);
    expect(outfitOn(ks, npcS)).toEqual({ torso: 'item.grembiule-cuoio' });
    expect(ks.npc.chooseSeedFork(opts, traits, { name: 'Tazio', day: 3, phase: 'morning', step: 1, kind: 'blocked' })).toBe(
      seedFork(opts, traits, { seed: ks.config.seed, name: 'Tazio', day: 3, phase: 'morning', step: 1, kind: 'blocked' }),
    );

    // Broken modules (runtime error): faults recorded, kernel fallback still applies.
    const broken = withLogic(
      withLogic(base, 'world.outfits', ['people:dress'], 'local M = {}\nfunction M.on_event() error("abiti rotti") end\nreturn M\n'),
      'world.forks',
      ['people:fork'],
      'local M = {}\nfunction M.on_event() error("bivi rotti") end\nreturn M\n',
    );
    const kb = await Kernel.boot({ files: broken, store: memoryStore(), ai: new MockAiModels() });
    const npcB = kb.spawnModuleEntity(kb.modules.get('npc.villager')!, 1, 1, undefined, 'test#tazio')!;
    await kb.ensureIdentity(npcB);
    expect(outfitOn(kb, npcB)).toEqual({ torso: 'item.grembiule-cuoio' });
    expect(kb.faults.has('module:world.outfits:on_event')).toBe(true);
    expect(kb.npc.chooseSeedFork(opts, traits, { name: 'Tazio', day: 3, phase: 'morning', step: 1, kind: 'blocked' })).toBe(
      seedFork(opts, traits, { seed: kb.config.seed, name: 'Tazio', day: 3, phase: 'morning', step: 1, kind: 'blocked' }),
    );
    expect(kb.faults.has('module:world.forks:on_event')).toBe(true);
  }, 60_000);
});

describe('scelte fuori dalle opzioni rifiutate e pavimento della via del modello (T791)', () => {
  it('rifiuta scelte fuori dalle opzioni in people:fork e capi/zone non ammessi in people:dress', async () => {
    const forkProbe = `local M = {}
function M.on_event(name, data)
  if name ~= "people:fork" then return end
  local a, wa = world.choose(data.offer, "buy")
  local b, wb = world.choose(data.offer, "inventato")
  local c, wc = world.choose(data.offer, nil)
  local d, wd = world.choose(data.offer, 42)
  local e, we = world.choose(data.offer, { data.options[1] })
  world.store_set("flog", { a = a, wa = wa, b = b, wb = wb, c = c, wc = wc, d = d, wd = wd, e = e, we = we })
end
return M
`;
    const dressProbe = `local M = {}
function M.on_event(name, data)
  if name ~= "people:dress" then return end
  local a, wa = world.choose(data.offer, { head = "item.grembiule-cuoio" })
  local b, wb = world.choose(data.offer, { torso = "item.moneta" })
  local c, wc = world.choose(data.offer, { feet = "item.cappello-paglia" })
  local d, wd = world.choose(data.offer, { head = "item.inventato" })
  local e, we = world.choose(data.offer, "item.cappello-paglia")
  world.store_set("dlog", { a = a, wa = wa, b = b, wb = wb, c = c, wc = wc, d = d, wd = wd, e = e, we = we })
end
return M
`;
    const files = withLogic(
      withLogic(bundledFiles, 'world.forks', ['people:fork'], forkProbe),
      'world.outfits',
      ['people:dress'],
      dressProbe,
    );
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });

    const opts: ForkOption[] = ['wait', 'go_home', 'continue'];
    const traits = traitsOf({ name: 'Ada' }, k.config.seed);
    // All rejected calls leave the offer open -> kernel fallback applies cleanly!
    expect(k.npc.chooseSeedFork(opts, traits, { name: 'Ada', day: 2, phase: 'morning', step: 1, kind: 'blocked' })).toBe(
      seedFork(opts, traits, { seed: k.config.seed, name: 'Ada', day: 2, phase: 'morning', step: 1, kind: 'blocked' }),
    );
    expect(k.stores.get('world.forks', 'flog')).toEqual({
      a: false, wa: 'choice', b: false, wb: 'choice', c: false, wc: 'choice', d: false, wd: 'choice', e: false, we: 'choice',
    });

    expect(k.npc.chooseOutfit([], 'fabbro', 'Tazio')).toEqual({ torso: 'item.grembiule-cuoio' });
    expect(k.stores.get('world.outfits', 'dlog')).toEqual({
      a: false, wa: 'choice', b: false, wb: 'choice', c: false, wc: 'choice', d: false, wd: 'choice', e: false, we: 'choice',
    });
  }, 60_000);

  it('la via del modello (npc.decide e npc.choose di Jev) usa la scelta del modulo come pavimento (o quella del kernel se il modulo tace)', async () => {
    const people: Individual[] = [
      { name: 'Ada', kind: 'npc.villager', species: 'person', gender: 'female', job: 'cuoca', family: [], routine: [], origin: '0,0#ada' },
    ];
    const opts: ForkOption[] = ['wait', 'go_home', 'continue'];
    const seed = JSON.parse(bundledFiles['universe.json']).seme ?? JSON.parse(bundledFiles['universe.json']).seed;
    const traits = traitsOf(people[0], seed);
    const kernelPick = seedFork(opts, traits, { seed, name: 'Ada', day: 0, phase: 'day', step: 1, kind: 'blocked' })!;
    // Pick a different option from the kernel's seedFork so we prove the module's choice wins as floor.
    const modulePick = opts.find((o) => o !== kernelPick)!;
    const customFork = `local M = {}
function M.on_event(name, data)
  if name == "people:fork" then world.choose(data.offer, "${modulePick}") end
end
return M
`;
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const baseFiles: FileMap = {
      ...bundledFiles,
      'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: { ...QUIET, lives: 1 } } }, null, 2),
      'world/people.json': JSON.stringify({ people, expected: [] }),
    };

    // 1. npc.decide returns an invalid choice -> falls back to the MODULE's choice (`modulePick`), not the kernel's (`kernelPick`).
    const kDecide = await Kernel.boot({ files: withLogic(baseFiles, 'world.forks', ['people:fork'], customFork), store: memoryStore(), ai: new BadAnswerModels() });
    const res1 = await kDecide.npc.decideFork('Ada', 'blocked', opts);
    expect(res1?.choice).toBe(modulePick);

    // 2. Jev (`npc.choose`) receives `rule.choice = modulePick` and falls back to `modulePick` on invalid answer.
    const jev = new CaptureJev();
    const kJev = await Kernel.boot({ files: withLogic(baseFiles, 'world.forks', ['people:fork'], customFork), store: memoryStore(), ai: new BadAnswerModels(), decisions: jev });
    const res2 = await kJev.npc.decideFork('Ada', 'blocked', opts);
    expect(jev.calls).toHaveLength(1);
    expect(jev.calls[0].task).toBe('npc.choose');
    expect(jev.calls[0].rule).toEqual({ choice: modulePick });
    expect(res2?.choice).toBe(modulePick);

    // 3. Silent module -> falls back to the KERNEL's `seedFork` (`kernelPick`).
    const kSilent = await Kernel.boot({
      files: withLogic(baseFiles, 'world.forks', ['people:fork'], 'local M = {}\nfunction M.on_event() end\nreturn M\n'),
      store: memoryStore(),
      ai: new BadAnswerModels(),
    });
    const res3 = await kSilent.npc.decideFork('Ada', 'blocked', opts);
    expect(res3?.choice).toBe(kernelPick);
  }, 60_000);
});

describe('modulo di prova con altre regole, forkKind unico e costo a bivio (T791)', () => {
  it('un modulo di prova (order 20) veste e fa scegliere la gente con altre regole, nel mondo vivo', async () => {
    const GUILD_LUA = `local M = {}
function M.on_event(name, data)
  if type(data) ~= "table" then return end
  if name == "people:dress" then
    local out = {}
    if data.zones and data.zones.head then
      for _, id in ipairs(data.zones.head) do if id == "item.cappello-paglia" then out.head = id end end
    end
    if data.zones and data.zones.back then
      for _, id in ipairs(data.zones.back) do if id == "item.mantello" then out.back = id end end
    end
    world.choose(data.offer, out)
  elseif name == "people:fork" then
    -- Always goes home when offered, otherwise picks the last feasible option.
    local pick = data.options[#data.options]
    for _, o in ipairs(data.options) do if o == "go_home" then pick = o break end end
    world.choose(data.offer, pick)
  end
end
return M
`;
    const people: Individual[] = [
      { name: 'Tazio', kind: 'npc.villager', species: 'person', gender: 'male', job: 'fabbro', family: [], routine: [], origin: 'test#gilda-fabbro', carries: [] },
    ];
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const files: FileMap = {
      ...bundledFiles,
      'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: { ...QUIET, lives: 0 } } }, null, 2),
      'world/people.json': JSON.stringify({ people, expected: [] }),
      'modules/prova.gilda/manifest.json': JSON.stringify({
        id: 'prova.gilda',
        name: 'Usanze della gilda',
        kind: 'data',
        version: '0.1.0',
        logic: 'logic.lua',
        order: 20,
        events: ['people:dress', 'people:fork'],
      }),
      'modules/prova.gilda/logic.lua': GUILD_LUA,
    };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    await developAll(k);
    for (const id of k.ecs.query('mind')) k.ecs.destroy(id);

    // 1. Outfit: even though Tazio is a smith (normally leather apron on torso), the guild module dresses him in straw hat + cloak!
    const p = spot(k, 2, 2);
    const smith = k.spawnModuleEntity(k.modules.get('npc.villager')!, p.x, p.y, undefined, 'test#gilda-fabbro')!;
    await k.ensureIdentity(smith);
    expect(outfitOn(k, smith)).toEqual({ head: 'item.cappello-paglia', back: 'item.mantello' });

    // 2. Fork: trigger a blocked fork on a cook; guild module forces `go_home` (`[{ does: 'go', where: 'home' }, { does: 'rest' }]`).
    k.time = at(4, 'morning');
    const cook = k.spawnModuleEntity(k.modules.get('npc.villager')!, p.x, p.y)!;
    k.ecs.set(cook, 'identity', { name: 'Bice Gilda', persona: '', look: '', carrying: [], job: 'cuoca' });
    k.ecs.set(cook, 'mind', { mode: 'wander', mood: '', history: [] });
    for (let i = 0; i < 80 && !k.ecs.get(cook, 'job'); i++) k.tick(STEP);
    const w0 = k.ecs.get(cook, 'work') ?? { phase: 'morning', day: k.day(), step: 1 };
    k.ecs.set(cook, 'work', { ...w0, fork: { reason: 'failed:no_way', step: 1, at: k.time } });
    for (let i = 0; i < 120 && !(Number(k.ecs.get(cook, 'job')?.forked) > 0); i++) k.tick(STEP);
    const job = k.ecs.get(cook, 'job');
    expect(job.forked).toBe(1);
    expect(job.tasks.slice(1)).toEqual([{ does: 'go', where: 'home' }, { does: 'rest' }]);
  }, 90_000);

  it('forkKind vive una sola volta (sys.work non duplica la mappa) e un fallimento fuori dai bivi del programma avanza senza contare un bivio', async () => {
    const workLua = bundledFiles['modules/sys.work/logic.lua'];
    expect(workLua).not.toContain('local function bivio(');
    expect(workLua).not.toContain('local function ha_bivio(');

    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    await developAll(k);
    for (const id of k.ecs.query('mind')) k.ecs.destroy(id);
    // Program with ONLY `missing` fork (no `blocked` fork): `failed:no_way` must advance `work.step` without incrementing `job.forked`.
    k.time = at(4, 'morning');
    const prog = k.jobPrograms().find((p) => p.id === 'farmer')!;
    const p = spot(k, 2, 2);
    const id = k.spawnModuleEntity(k.modules.get('npc.villager')!, p.x, p.y)!;
    k.ecs.set(id, 'identity', { name: 'Nino NonBivio', persona: '', look: '', carrying: [], job: 'contadino' });
    k.ecs.set(id, 'mind', { mode: 'wander', mood: '', history: [] });
    k.ecs.set(id, 'job', { id: prog.id, phase: 'morning', day: k.day(), tasks: [{ does: 'wait', duration: 5 }, { does: 'wait', duration: 5 }], forks: ['missing'] });
    // Pass a non-fork failure (`failed:unknown_behaviour`) directly into `work.fork`: `forkKind` returns undefined -> passNonFork!
    k.ecs.set(id, 'work', { phase: 'morning', day: k.day(), step: 1, fork: { reason: 'failed:unknown_behaviour', step: 1, at: k.time } });
    for (let i = 0; i < 70 && k.ecs.get(id, 'work')?.fork; i++) k.tick(STEP);
    expect(k.ecs.get(id, 'work').fork).toBeUndefined();
    expect(k.ecs.get(id, 'work').step).toBe(2);
    expect(Number(k.ecs.get(id, 'job').forked) || 0).toBe(0);
    expect(forkFor({ forks: [{ when: 'missing', options: ['wait'] }] }, 'blocked')).toBeUndefined();
  }, 90_000);

  it('misura il costo a bivio di people:fork → world.forks → world.choose', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    const opts: ForkOption[] = ['buy', 'ask_neighbour', 'ask_wanderer', 'wait', 'give_up'];
    const traits = traitsOf({ name: 'Ada', traits: { openness: 0.4, distrust: -0.3, faith: 0.2 } }, k.config.seed);
    // Warmup
    for (let i = 0; i < 30; i++) {
      k.npc.chooseSeedFork(opts, traits, { name: 'Ada', job: 'cuoca', day: i, phase: 'morning', step: 1, kind: 'missing:item.grano', item: 'item.grano' });
    }
    const N = 200;
    const got: ForkOption[] = [];
    const t0 = performance.now();
    for (let i = 0; i < N; i++) {
      got.push(k.npc.chooseSeedFork(opts, traits, { name: 'Ada', job: 'cuoca', day: i, phase: 'morning', step: 1, kind: 'missing:item.grano', item: 'item.grano' }));
    }
    const us = ((performance.now() - t0) * 1000) / N;
    for (const c of got) expect(opts).toContain(c);
    console.log(`[T791] costo a bivio (people:fork -> world.forks -> world.choose): ${us.toFixed(1)} µs (media su ${N} bivi)`);
    expect(us).toBeLessThan(1000);
  }, 60_000);
});
