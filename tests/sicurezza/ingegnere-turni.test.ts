// V-080 (T788, ADR-0447): the Engineer in turns and the bundle of modules. What must hold: a loop never spends without an end (turns, room
// and dollars each have a ceiling, and past them no other model goes on); what it reads of the universe is on a closed list, never who plays,
// what they said, what they spent, the settings, nor what a wanderer wrote by hand; what it hands in is written only inside the lanes of the
// task, in the folders of its own new modules, all of it or none; and the world never falls silent while a bench works (rule 8g: a world
// that is silent dies).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bundleFiles, checkBundle, type BundleWorld } from '../../src/kernel/agents/bundles';
import { CHARS_PER_TOKEN, ENGINEER_CEILING, ENGINEER_TURNS, EngineerRequest } from '../../src/kernel/agents/engineer';
import { LOOP_LIMITS, loopFiles, readable, readTool } from '../../src/kernel/agents/engineerloop';
import { mechanicDraft, type MechanicAnswer } from '../../src/kernel/agents/mechanics';
import { claudeFor } from '../../src/kernel/ai/anthropic';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { TruncatedAnswer, type TextCall } from '../../src/kernel/ai/models';
import { anthropicCost } from '../../src/kernel/ai/prices';
import type { CallRecord } from '../../src/kernel/ai/usage';
import { BENCH_SLICE_MS, BENCH_STILL, BENCH_WORK_MS, cleanCases } from '../../src/kernel/bench';
import { bundledFiles } from '../../src/kernel/bundle';
import { maxOutputTokensFor, taskMayWrite } from '../../src/kernel/coefficients';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { TRIAL_TICK_MS, trialRefusal, tryBundle } from '../../src/kernel/trial';
import type { FileMap, Manifest } from '../../src/kernel/types';

const LITE = 'gemini-3.1-flash-lite';
const OPUS = 'claude-opus-5-6';
const HAIKU = 'claude-haiku-5-5';

class Scripted extends MockAiModels {
  readonly modelsRoute = 'anthropic' as const;
  calls: TextCall[] = [];
  usd = 0.01;
  /** What the n-th call says it used, where a test says it: the tokens, what was written to the cache, the dollars. */
  used?: (n: number, call: TextCall) => Partial<CallRecord>;
  /** What every call cost, as its record said. */
  paid: number[] = [];
  /** What it answers at every turn, by the number of the call. */
  script: (n: number) => unknown = () => undefined;
  ranked = false;
  modelOf = (call: Pick<TextCall, 'model'>): string => (this.ranked ? claudeFor(call.model ?? LITE) : (call.model ?? LITE));
  override async text(call: TextCall): Promise<string> {
    if (call.task !== 'mechanic.design') return super.text(call);
    this.calls.push(call);
    const record: CallRecord = { model: this.modelOf(call), agent: call.agent, task: call.task, prompt: 100, cached: 0, output: 10, thoughts: 0, usd: this.usd, ...this.used?.(this.calls.length, call) };
    this.paid.push(record.usd ?? 0);
    call.onRecord?.(record);
    // As every route: an answer as long as the call may have is cut there, paid, and said cut.
    if (record.output >= (call.maxOutputTokens ?? Infinity)) throw new TruncatedAnswer(call.task, record.model, call.maxOutputTokens!);
    const a = this.script(this.calls.length);
    return a === undefined ? super.text(call) : typeof a === 'string' ? a : JSON.stringify(a);
  }
}

async function world(tier: 'standard' | 'max', files: FileMap = bundledFiles, ai = new Scripted()): Promise<{ k: Kernel; ai: Scripted }> {
  ai.corruptRate = 0;
  const k = await Kernel.boot({ files: { ...files }, store: memoryStore(), ai });
  expect(k.setAi({ engineerTier: tier })).toBe(true);
  return { k, ai };
}

const counter = (logic?: string) => ({
  name: 'Conta',
  description: 'Un pulsante che conta.',
  panel: { title: 'Conta', elements: [{ type: 'button', id: 'conta', label: 'Conta' }, { type: 'text', label: 'Quante', field: 'tally.n' }] },
  logic:
    logic ??
    ['local M = {}', 'function M.on_ui(user, action)', '  local n = (world.store_get("n") or 0) + 1', '  world.store_set("n", n)', '  ecs.set(user, "tally", { n = n })', '  return "Uno in più."', 'end', 'function M.update(dt)', '  for _, w in ipairs(world.wanderers()) do', '    if not ecs.get(w.id, "tally") then ecs.set(w.id, "tally", { n = world.store_get("n") or 0 }) end', '  end', 'end', 'return M'].join('\n'),
  cases: [{ title: 'Si conta', story: 'Il conto sale.', steps: [{ type: 'button', action: 'conta' }], duration: 0.5, watch: ['tally.n'] }],
});
/** A system whose `update` never ends: the kernel cuts it, at every tick anew. */
const ENDLESS = 'local M = {}\nfunction M.on_ui(user) ecs.set(user, "tally", { n = 1 }) end\nfunction M.update(dt)\n  local n = 0\n  while true do n = n + 1 end\nend\nreturn M';

describe('V-080 · l’Ingegnere a turni e il pacchetto di moduli', () => {
  it('V-080 i turni hanno un tetto: un Ingegnere che non consegna mai fa al più le chiamate del suo livello, e niente entra', async () => {
    for (const [tier, ranked] of [['max', false], ['standard', true]] as const) {
      const ai = new Scripted();
      ai.ranked = ranked;
      ai.usd = 0;
      const { k } = await world(tier, bundledFiles, ai);
      ai.script = () => ({ plan: 'Leggo ancora.', calls: [{ tool: 'read', argument: 'modules/' }] });
      const before = k.repo.log().length;
      const r = await k.forgeMechanic('un contatore');
      const turns = Object.values(ENGINEER_TURNS).find((t) => t.tier === tier)!.turns;
      expect(r.ok, tier).toBe(false);
      expect(ai.calls.length, tier).toBe(turns);
      expect(k.repo.log().length, tier).toBe(before);
      // Each of them within the ceiling of tokens of the task, and paid by who asked.
      for (const c of ai.calls) expect(c.maxOutputTokens, tier).toBe(maxOutputTokensFor('mechanic.design'));
    }
  });

  it('V-080 i dollari hanno un tetto: la richiesta non lo passa mai, e oltre non continua nessun altro modello', async () => {
    // A route that says what it used as Anthropic's does, at the list or dearer: the first turn writes the head of the prompt to the cache,
    // the turns after read it. The Engineer never hands in, and wants to answer at length every time: the route cuts it where the call says.
    for (const [tier, ranked, model, ceiling, dearer] of [['max', false, OPUS, ENGINEER_CEILING.max, 1], ['max', false, OPUS, ENGINEER_CEILING.max, 1.4], ['standard', true, HAIKU, 0.1, 1], ['standard', true, HAIKU, 0.1, 5]] as const) {
      const ai = new Scripted();
      ai.ranked = ranked;
      ai.used = (n, call) => {
        const head = Math.ceil(call.system.length / 3.3);
        const rest = Math.ceil(call.prompt.length / 3.3);
        const output = Math.min(8_000, call.maxOutputTokens!);
        const usd = dearer * anthropicCost(model, n === 1 ? { input: rest, written5m: head, output } : { input: rest, read: head, output })!;
        return { prompt: head + rest, ...(n === 1 ? { written: head } : { cached: head }), output, usd };
      };
      ai.script = () => ({ plan: 'Riscrivo e riprovo.', calls: [{ tool: 'validate' }, { tool: 'bench' }, { tool: 'read', argument: 'modules/' }], bundle: counter() });
      const { k } = await world(tier, bundledFiles, ai);
      await k.forgeMechanic('un contatore');
      const what = `${tier} × ${dearer}: ${ai.paid.map((p) => p.toFixed(3)).join(' + ')}`;
      expect(ai.paid.reduce((a, b) => a + b, 0), what).toBeLessThanOrEqual(ceiling + 1e-9);
      // At `max` and at the list the second and the third turn start (T831), those that read what the kernel said of the first draft: a turn is not taken
      // as dear as the first, which wrote the head to the cache. If this fails with fewer, the head has grown past what the ceiling holds.
      if (model === OPUS && dearer === 1) expect(ai.calls.length, what).toBeGreaterThanOrEqual(3);
      // Haiku at the list ends its turns first; five times dearer, the money ends before them.
      if (model === HAIKU) dearer === 1 ? expect(ai.calls.length, what).toBe(6) : expect(ai.calls.length, what).toBeLessThan(6);
      // A call the money sizes is never asked again when it is cut, and each asks for no more than the task may have.
      for (const c of ai.calls) expect(c.maxOutputTokens, what).toBeLessThanOrEqual(maxOutputTokensFor('mechanic.design'));
      expect(k.council.feed.some((e) => /ritento una volta/.test(e.text)), what).toBe(false);
      // Never a call on another model once the ceiling is near: the request ends there.
      expect(new Set(ai.calls.map((c) => c.model)).size, what).toBe(1);
    }
    // A route whose dollars do not follow its tokens: the measure of the last call holds, and the ceiling with it.
    for (const [tier, ranked, usd, ceiling] of [['max', false, 0.25, ENGINEER_CEILING.max], ['max', false, 0.5, ENGINEER_CEILING.max], ['standard', true, 0.04, 0.1], ['standard', true, 0.09, 0.1]] as const) {
      const ai = new Scripted();
      ai.ranked = ranked;
      ai.usd = usd;
      const { k } = await world(tier, bundledFiles, ai);
      ai.script = () => ({ plan: 'Leggo ancora.', calls: [{ tool: 'read', argument: 'modules/' }] });
      await k.forgeMechanic('un contatore');
      expect(ai.calls.length, `${tier} ${usd}`).toBeGreaterThanOrEqual(1);
      expect(ai.calls.length * usd, `${tier} ${usd}`).toBeLessThanOrEqual(ceiling + 1e-9);
      expect(new Set(ai.calls.map((c) => c.model)).size, `${tier} ${usd}`).toBe(1);
    }
  });

  it('V-080 un turno non passa mai il tetto, qualunque cosa risponda: la risposta è tagliata dove finirebbero i soldi', () => {
    // Whatever a turn used, whatever the route charges against the list, however long the Engineer would answer: a turn that reads again
    // what the last read or wrote, with a conversation grown by what was said, ends within the ceiling, because its answer has the room
    // the request says and no more.
    let seed = 20261226;
    const rnd = (): number => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    let started = 0;
    let cut = 0;
    for (let i = 0; i < 600; i++) {
      const model = i % 2 ? OPUS : HAIKU;
      const ceiling = model === OPUS ? 0.6 : 0.1;
      const dearer = 0.5 + rnd() * 2;
      const head = Math.round(5_000 + rnd() * 40_000);
      let rest = Math.round(500 + rnd() * 15_000);
      const request = new EngineerRequest(model, ceiling);
      let spent = 0;
      for (let n = 1; n <= 8; n++) {
        const grown = n === 1 ? 0 : Math.round(rnd() * 40_000);
        const room = n === 1 ? Infinity : request.room(grown);
        if (room < LOOP_LIMITS.answer) break;
        if (n > 1) started++;
        // The tokens of what was added are never more than its characters by `CHARS_PER_TOKEN`.
        rest += Math.floor((grown / CHARS_PER_TOKEN) * rnd());
        const wanted = Math.round(200 + rnd() * 30_000);
        const output = Math.min(wanted, room, maxOutputTokensFor('mechanic.design'));
        if (output < wanted) cut++;
        const usd = dearer * anthropicCost(model, n === 1 ? { input: rest, written5m: head, output } : { input: rest, read: head, output })!;
        const record: CallRecord = { model, agent: 'engineer', task: 'mechanic.design', prompt: head + rest, cached: n === 1 ? 0 : head, ...(n === 1 ? { written: head } : {}), output, thoughts: 0, usd };
        request.turn().onRecord!(record);
        spent += usd;
        // The first call is always made, whatever it costs: a single answer cannot be stopped halfway.
        if (n > 1) expect(spent, `${model} × ${dearer.toFixed(2)}, turno ${n}`).toBeLessThanOrEqual(ceiling + 1e-9);
      }
      expect(request.spent).toBeCloseTo(spent, 9);
    }
    // The property is not empty: hundreds of turns after the first were let start, and many answers were cut.
    expect(started).toBeGreaterThan(300);
    expect(cut).toBeGreaterThan(100);
  });

  it('V-080 la conversazione ha un tetto: turni enormi la chiudono prima dei turni', async () => {
    const { k, ai } = await world('max');
    ai.usd = 0;
    const huge = `-- ${'x'.repeat(120_000)}\nlocal M = {}\nfunction M.on_ui(user) world.nope(user) end\nreturn M`;
    ai.script = () => ({ plan: 'Riscrivo tutto.', calls: [{ tool: 'validate' }], bundle: counter(huge) });
    const r = await k.forgeMechanic('un contatore');
    expect(r.ok).toBe(false);
    expect(ai.calls.length).toBeLessThan(ENGINEER_TURNS[OPUS].turns);
    expect(Math.max(...ai.calls.map((c) => c.prompt.length))).toBeLessThan(LOOP_LIMITS.talkChars + 2 * 130_000);
    expect(k.council.feed.some((e) => /al tetto della conversazione/.test(e.text))).toBe(true);
  });

  it('V-080 in un turno al più cinque strumenti, in una richiesta sei letture di dodicimila caratteri e cinque banchi', async () => {
    const big = { ...bundledFiles, 'world/canon.md': `# Canone\n${'riga del canone\n'.repeat(2000)}` };
    const { k, ai } = await world('max', big);
    ai.usd = 0;
    ai.script = (n) =>
      n === 1
        ? { plan: 'Tutto insieme.', calls: Array.from({ length: 9 }, () => ({ tool: 'read', argument: 'world/canon.md' })), bundle: counter() }
        : n === 2
          ? { plan: 'Ancora letture.', calls: Array.from({ length: 5 }, () => ({ tool: 'read', argument: 'world/lexicon.md' })) }
          : { plan: 'Banchi.', calls: Array.from({ length: 5 }, () => ({ tool: 'bench' })) };
    await k.forgeMechanic('un contatore');
    const second = ai.calls[1].prompt.split('# Turn 1: the kernel')[1];
    // Nine reads were asked: five are done, each cut at its ceiling, and what the kernel says of a turn has a ceiling of its own.
    expect(second.match(/## read world\/canon\.md/g)?.length).toBeGreaterThanOrEqual(2);
    expect(second).toMatch(/… \(cut: \d+ characters in all\)/);
    for (const part of second.split('## read world/canon.md').slice(1)) expect(part.length).toBeLessThan(LOOP_LIMITS.readSize + 200);
    expect(second.split('# Turn 2 of 8')[0].length).toBeLessThanOrEqual(LOOP_LIMITS.turnChars + 4);
    const third = ai.calls[2].prompt.split('# Turn 2: the kernel')[1];
    expect(third.match(/no more reads: at most 6/g)?.length).toBe(4);
    const all = ai.calls.at(-1)!.prompt;
    expect(all.match(/## bench\ncase «Si conta»/g)?.length).toBe(LOOP_LIMITS.benches);
    expect(all).toMatch(/no more benches: at most 5/);
  });

  it('V-080 legge solo l’elenco chiuso: mai chi gioca, la gente, i magazzini, i consumi, le regolazioni, i prompt degli agenti', async () => {
    for (const p of ['modules/sys.needs/logic.lua', 'modules/sys.needs/manifest.json', 'models/index.json', 'world/canon.md', 'world/lexicon.md', 'world/style.md', 'world/rules.json', 'prompts/theme.md']) expect(readable(p), p).toBe(true);
    const never = [
      'universe.json', 'seed.json', 'world/players/anna.json', 'world/people.json', 'world/stores/mech.conta.json', 'world/usage.json', 'world/cards.json', 'world/shortfalls.json', 'world/campaign.md', 'world/bible.json',
      'prompts/agents/engineer.md', 'prompts/agents/sculptor/plan.md', 'maps/0_0.json', 'models/pino.xml', 'modules/sys.needs/secret.env', 'modules/sys.needs/sub/logic.lua', 'modules/../universe.json', 'modules/sys.needs/../../universe.json',
      'modules\\sys.needs\\logic.lua', '/etc/passwd', 'C:/Users/x/.env', '../.env', '.env', 'WORLD/people.json', 'world/canon.md/../people.json', 'modules/%2e%2e/universe.json', '',
    ];
    for (const p of never) expect(readable(p), p).toBe(false);
    const secret = 'PAROLA-CHE-NON-ESCE';
    const files: FileMap = { ...bundledFiles };
    for (const p of never) if (p && !p.includes('..') && !p.includes('\\') && !/^[/.C]/.test(p)) files[p] = files[p] ? `${files[p]}\n${secret}` : secret;
    const host = loopFiles(files);
    for (const p of never) {
      const said = readTool(host, p);
      expect(said, p).not.toContain(secret);
      expect(said, p).toMatch(/cannot be read|there is no/);
    }
    expect(host.paths().every(readable)).toBe(true);
    expect(readTool(host, 'modules/')).not.toContain(secret);
    // Through the kernel, as a turn asks: the answers of the kernel never carry them.
    const { k, ai } = await world('max', { ...files, 'universe.json': bundledFiles['universe.json'] });
    ai.usd = 0;
    const asked = ['world/players/anna.json', 'world/people.json', 'world/stores/mech.conta.json', 'world/usage.json', 'universe.json'];
    ai.script = (n) => (n === 1 ? { plan: 'Leggo.', calls: asked.map((argument) => ({ tool: 'read', argument })) } : { plan: 'Basta.', calls: [{ tool: 'submit' }], bundle: counter() });
    await k.forgeMechanic('un contatore');
    const told = ai.calls[1].prompt.split('# Turn 1: the kernel')[1];
    expect(told).not.toContain(secret);
    expect(told.match(/cannot be read/g)?.length).toBe(asked.length);
    expect(told).not.toMatch(/"ai"\s*:/);
  });

  it('V-080 ciò che un viandante ha scritto a mano non si legge né si elenca (regola 9)', async () => {
    const { k, ai } = await world('max');
    ai.usd = 0;
    // A module of the Council, then rewritten by the player and not committed: its last author is the player.
    k.repo.write('modules/obj.mio/manifest.json', JSON.stringify({ id: 'obj.mio', name: 'Il mio diario', kind: 'entity', origin: 'disco', appearance: { glyph: 'D', color: '#aaaaaa' } }));
    k.repo.write('modules/obj.mio/logic.lua', '-- QUI-SCRIVO-I-FATTI-MIEI\nreturn {}');
    k.repo.write('modules/sys.needs/logic.lua', `${k.repo.working['modules/sys.needs/logic.lua']}\n-- NOTA-DEL-GIOCATORE`);
    k.applyFiles({ ...k.repo.working });
    ai.script = (n) => (n === 1 ? { plan: 'Leggo.', calls: [{ tool: 'read', argument: 'modules/obj.mio/logic.lua' }, { tool: 'read', argument: 'modules/sys.needs/logic.lua' }, { tool: 'read', argument: 'modules/' }, { tool: 'read', argument: 'modules/sys.wander/logic.lua' }] } : { plan: 'Basta.', calls: [{ tool: 'submit' }], bundle: counter() });
    await k.forgeMechanic('un contatore');
    const told = ai.calls[1].prompt.split('# Turn 1: the kernel')[1];
    expect(told).not.toContain('QUI-SCRIVO-I-FATTI-MIEI');
    expect(told).not.toContain('NOTA-DEL-GIOCATORE');
    expect(told).not.toContain('Il mio diario');
    expect(told).toMatch(/there is no file «modules\/obj\.mio\/logic\.lua»/);
    // And the head of the request, which lists the modules with Lua, does not name them either.
    expect(ai.calls[0].system).not.toContain('obj.mio');
    expect(ai.calls[0].system).not.toMatch(/^sys\.needs /m);
    expect(ai.calls[0].system).toMatch(/^sys\.wander /m);
    expect(told).toMatch(/## read modules\/sys\.wander\/logic\.lua\n--/);
  });

  it('V-080 i percorsi del compito: i moduli di un pacchetto, mai il resto dell’universo', () => {
    for (const p of ['modules/mech.mercato/manifest.json', 'modules/mech.mercato/logic.lua', 'modules/obj.banco/manifest.json', 'modules/obj.banco/logic.lua', 'modules/item.lenza/logic.lua', 'modules/items.mercato/manifest.json']) expect(taskMayWrite('mechanic.design', p), p).toBe(true);
    for (const p of [
      'universe.json', 'seed.json', 'prompts/agents/engineer.md', 'prompts/theme.md', 'world/people.json', 'world/rules.json', 'world/players/anna.json', 'world/stores/mech.mercato.json', 'world/usage.json',
      'modules/core.player/manifest.json', 'modules/sys.needs/logic.lua', 'modules/npc.oste/manifest.json', 'modules/world.terrain/manifest.json', 'modules/items.mercato/logic.lua', 'modules/job.oste/manifest.json', 'modules/net.strada/manifest.json',
      'models/banco.xml', 'models/index.json', 'maps/0_0.json', 'modules/mech.mercato/../../universe.json', '.git/config',
    ])
      expect(taskMayWrite('mechanic.design', p), p).toBe(false);
  });

  it('V-080 un pacchetto scrive solo nelle cartelle dei suoi moduli nuovi, qualunque nome gli si dia', () => {
    const w: BundleWorld = { ids: new Set(['sys.needs']), named: new Set(), fits: new Set(), validate: () => [], manifestErrors: () => [], wall: () => undefined };
    const evil = ['../../universe', 'core.player', 'sys.needs', '..\\..\\seed', 'world/people', 'a'.repeat(200), '.git', 'CON', '/etc/passwd'];
    const draft = (names: string[]): MechanicAnswer => ({
      name: names[0],
      description: 'x',
      panel: { title: 'x', elements: [{ type: 'button', id: 'a', label: 'a' }] },
      logic: 'local M = {}\nfunction M.on_ui() end\nreturn M',
      cases: [],
      things: names.slice(1, 4).map((name) => ({ name, description: 'x', look: 'x', logic: 'return {}' })),
      pack: names.slice(4, 7).map((name) => ({ name, description: 'x', category: 'misc' })),
    });
    for (let i = 0; i < evil.length; i++) {
      const b = checkBundle(mechanicDraft(draft([...evil.slice(i), ...evil.slice(0, i)]), 'x'), w);
      const ids = new Set(b.modules.map((m) => m.id));
      for (const m of b.modules) expect(m.id).toMatch(/^(?:mech|obj|item|items)\.[a-z0-9][a-z0-9-]{0,40}$/);
      for (const it of b.modules.flatMap((m) => m.manifest.items ?? [])) expect(it.id).toMatch(/^item\.[a-z0-9][a-z0-9-]{0,40}$/);
      for (const path of Object.keys(bundleFiles(b))) {
        const m = /^modules\/([^/]+)\/(manifest\.json|logic\.lua)$/.exec(path);
        expect(m, path).not.toBeNull();
        expect(ids.has(m![1]), path).toBe(true);
        expect(taskMayWrite('mechanic.design', path), path).toBe(true);
        expect(w.ids.has(m![1]), path).toBe(false);
      }
    }
  });

  it('V-080 tutto o niente: mai sopra un file che c’è, e ciò che è già scritto torna indietro', async () => {
    // A folder the universe has, whose manifest does not read: the kernel does not know the module, and a bundle would name it.
    const files = { ...bundledFiles, 'modules/obj.banco-della-lotteria/manifest.json': '{ questo non è un manifest' };
    const models = new MockAiModels();
    models.corruptRate = 0;
    const k = await Kernel.boot({ files, store: memoryStore(), ai: models });
    const before = { log: k.repo.log().length, working: JSON.stringify(k.repo.working) };
    const r = await k.forgeMechanic('la lotteria del borgo');
    expect(r.ok).toBe(false);
    expect(r.summary).toMatch(/non si scrive in modules\/obj\.banco-della-lotteria\/manifest\.json/);
    expect(JSON.stringify(k.repo.working)).toBe(before.working);
    expect(k.repo.log().length).toBe(before.log);
    expect(k.modules.has('mech.lotteria')).toBe(false);
    expect(k.repo.working['modules/obj.banco-della-lotteria/manifest.json']).toBe('{ questo non è un manifest');
  });

  it('V-080 solo chi guida il mondo ritira un pacchetto; mai uno specchio, mai un universo che si legge soltanto, mai un modulo del seme', async () => {
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const many = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, game: { ...cfg.game, mode: 'multiplayer', master: 'bea' } }, null, 2) };
    const models = new MockAiModels();
    models.corruptRate = 0;
    const k = await Kernel.boot({ files: many, store: memoryStore(), ai: models });
    for (const who of ['bea', 'ugo']) k.addWanderer(who, who);
    expect((await k.as('bea', () => k.forgeMechanic('la lotteria del borgo', 'bea'))).ok).toBe(true);
    expect(k.withdrawBundle('Lotteria', 'ugo')).toMatchObject({ ok: false, reason: expect.stringMatching(/solo chi guida il mondo/) });
    expect(k.as('ugo', () => k.withdrawBundle('Lotteria'))).toMatchObject({ ok: false });
    expect(k.modules.has('mech.lotteria')).toBe(true);
    // A module written by hand that says the name of the bundle is not the Council's: it stays.
    k.repo.write('modules/obj.intruso/manifest.json', JSON.stringify({ id: 'obj.intruso', name: 'Intruso', kind: 'entity', origin: 'disco', bundle: 'lotteria', appearance: { glyph: 'I', color: '#aaaaaa' } }));
    k.applyFiles({ ...k.repo.working });
    expect(k.withdrawBundle('sys.needs', 'bea')).toMatchObject({ ok: false });
    const r = k.withdrawBundle('Lotteria', 'bea');
    expect(r.ok).toBe(true);
    expect(k.modules.has('obj.intruso')).toBe(true);
    expect(k.modules.has('sys.needs')).toBe(true);
    expect(k.modules.has('mech.lotteria')).toBe(false);
  });

  it('V-080 il mondo non tace mentre gira il banco: un caso lavora a fette, e fra due fette il turno torna a chi lo ospita', async () => {
    const models = new MockAiModels();
    models.corruptRate = 0;
    const k = await Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai: models });
    const c = counter();
    const manifest: Manifest = { id: 'mech.conta', name: 'Conta', kind: 'system', logic: 'logic.lua', ui: { id: 'conta', title: 'Conta', elements: c.panel.elements as never } };
    const [long] = cleanCases([{ ...c.cases[0], duration: 30 }], manifest.ui, 13).cases;
    // The host of the bench, as the process of a world: a turn of the event loop, and the longest stretch of work between two of them.
    let turns = 0, longest = 0, last = performance.now();
    k.benchTurn = async () => {
      longest = Math.max(longest, performance.now() - last);
      turns++;
      await new Promise<void>((r) => setImmediate(r));
      last = performance.now();
    };
    const t0 = performance.now();
    const run = await k.runBenchCase(manifest, c.logic, long);
    const work = performance.now() - t0;
    expect(run.errori).toEqual([]);
    // Thirty simulated seconds are more than one slice of work: the turn went back, and no stretch of work was a silence.
    if (work > 4 * BENCH_SLICE_MS) expect(turns).toBeGreaterThan(0);
    expect(longest).toBeLessThan(1000);
    // Without a host it works in one go, as in the tests: the same run.
    k.benchTurn = undefined;
    expect((await k.runBenchCase(manifest, c.logic, long)).dopo).toEqual(run.dopo);
  });

  it('V-080 un modulo che non finisce mai non tiene il banco: il caso e la prova si fermano dopo pochi tick, e non entra', async () => {
    const models = new MockAiModels();
    models.corruptRate = 0;
    const k = await Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai: models });
    const manifest: Manifest = { id: 'mech.fermo', name: 'Fermo', kind: 'system', logic: 'logic.lua', ui: { id: 'fermo', title: 'Fermo', elements: [{ type: 'button', id: 'conta', label: 'Conta' }, { type: 'text', label: 'Quante', field: 'tally.n' }] } };
    const [long] = cleanCases([{ title: 'Si aspetta', story: 'x', steps: [{ type: 'button', action: 'conta' }], duration: 30, watch: ['tally.n'] }], manifest.ui, 7).cases;
    let turns = 0;
    k.benchTurn = async () => {
      turns++;
      await new Promise<void>((r) => setImmediate(r));
    };
    const t0 = performance.now();
    const run = await k.runBenchCase(manifest, ENDLESS, long);
    const took = performance.now() - t0;
    expect(run.errori.join(' · ')).toMatch(/tiene fermo il mondo|costa troppo|update: /);
    // Six hundred ticks were asked for: it stopped long before them, within the ceiling of its work, giving the turn back between its ticks.
    expect(run.frames.at(-1)!.t).toBeLessThan(30);
    expect(took).toBeLessThan(BENCH_WORK_MS + BENCH_STILL.ticks * 5000 + 5000);
    expect(turns).toBeGreaterThan(0);
    // The trial the same, and what holds the world still never enters.
    const trial = await tryBundle(k.files, { manifest, logic: ENDLESS }, [], undefined, { boot: (o) => Kernel.boot(o), turn: k.benchTurn });
    expect(trialRefusal(trial)).toMatch(/il mondo sta fermo|ogni tick del mondo costa/);
    // A module that works as it should costs a tick almost nothing, and is not refused.
    const good = await tryBundle(k.files, { manifest, logic: counter().logic }, [], undefined, { boot: (o) => Kernel.boot(o) });
    expect(good.tickMs).toBeLessThan(TRIAL_TICK_MS);
    expect(trialRefusal(good)).toBeUndefined();
  }, 120_000);

  it('V-080 nel processo di un mondo il banco restituisce il turno al ciclo degli eventi', () => {
    const host = readFileSync('src/session/host.ts', 'utf8');
    expect(host).toMatch(/kernel\.benchTurn = \(\) => new Promise<void>\(\(r\) => setImmediate\(r\)\);/);
    const kernel = readFileSync('src/kernel/kernel.ts', 'utf8');
    // Every bench of the kernel, a case or a trial, is given it.
    expect(kernel.match(/this\.benchTurn \? \{ turn: this\.benchTurn \} : \{\}/g)?.length).toBe(2);
  });
});
