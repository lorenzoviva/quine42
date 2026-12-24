// T777 (ADR-0424): il livello dell'Ingegnere scelto alla Genesi e nella lobby, standard, performante o massimo, a elenco per via; vale per i tre
// compiti che scrivono codice, col tetto a richiesta; chi paga non cambia; fermo a partita in corso come le altre regolazioni.
import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { AnthropicAiModels, isClaude } from '../src/kernel/ai/anthropic';
import { GeminiAiModels } from '../src/kernel/ai/gemini';
import type { TextCall } from '../src/kernel/ai/models';
import { OpenRouterAiModels, openRouterId } from '../src/kernel/ai/openrouter';
import { priceOf } from '../src/kernel/ai/prices';
import type { CallRecord } from '../src/kernel/ai/usage';
import { ENGINEER_CEILING, ENGINEER_MODELS, ENGINEER_TASKS, engineerModel, EngineerRequest, repairEngineerTier } from '../src/kernel/agents/engineer';
import { CENSUS, engineerTiers, FULL_DETAIL, hourlyEstimate } from '../src/kernel/coefficients';
import { readConfig, repairAiSettings, withinMinimums } from '../src/kernel/universe';
import { publicFiles } from '../src/session/files';
import { ask, asking, bootAsking, Told, until } from './domande-lua';

const LITE = 'gemini-3.1-flash-lite';
const FLASH = 'gemini-3.8-flash';
const ARGON = 'gemini-4-argon';
const SONNET = 'claude-sonnet-5-5';
const OPUS = 'claude-opus-5-6';
const DAY = '2026-12-24';

/** I modelli locali che tengono ogni chiamata e, se ha un modello suo, dicono quanto è costata a chi l'ha chiesta. */
class Heard extends MockAiModels {
  calls: TextCall[] = [];
  usd = 0.01;
  /** Le prime risposte di un compito, al posto di quelle locali. */
  first: Record<string, string[]> = {};
  async text(call: TextCall): Promise<string> {
    this.calls.push(call);
    call.onRecord?.({ model: call.model ?? LITE, agent: call.agent, task: call.task, prompt: 0, cached: 0, output: 0, thoughts: 0, usd: this.usd });
    return this.first[call.task]?.shift() ?? super.text(call);
  }
  of(task: string) {
    return this.calls.filter((c) => c.task === task);
  }
}
const boot = (ai: Kernel['ai']) => Kernel.boot({ files: bundledFiles, store: memoryStore(), ai });
const BAD = JSON.stringify({ logic: 'questo non è lua (', note: '' });

describe('i tre livelli dell’Ingegnere', () => {
  it('standard è il modello del Concilio; sopra, un modello a elenco per ogni via', () => {
    for (const route of ['google', 'openrouter', 'anthropic'] as const) expect(engineerModel(LITE, route, 'standard', DAY)).toBeUndefined();
    expect(engineerModel(LITE, 'google', 'strong', DAY)).toBe(FLASH);
    expect(engineerModel(LITE, 'google', 'max', DAY)).toBe(ARGON);
    for (const route of ['openrouter', 'anthropic'] as const) {
      expect(engineerModel(LITE, route, 'strong', DAY)).toBe(SONNET);
      expect(engineerModel(LITE, route, 'max', DAY)).toBe(OPUS);
    }
    for (const m of Object.values(ENGINEER_MODELS)) {
      expect(isClaude(m.claude)).toBe(true);
      for (const id of [m.google, m.claude]) {
        expect(openRouterId(id), id).toBeDefined();
        expect(priceOf(id), id).toBeDefined();
      }
    }
    // I tre compiti sono dell'Ingegnere, e sono tutti i suoi.
    expect(CENSUS.filter((c) => c.agente === 'engineer').map((c) => c.compito).sort()).toEqual([...ENGINEER_TASKS].sort());
  });

  it('un livello non abbassa mai il modello che il Concilio ha già, né il minimo del master', () => {
    expect(engineerModel(ARGON, 'google', 'strong', DAY)).toBeUndefined();
    expect(engineerModel(ARGON, 'openrouter', 'strong', DAY)).toBeUndefined();
    expect(engineerModel(ARGON, 'openrouter', 'max', DAY)).toBe(OPUS);
    const ai = withinMinimums({ ...readConfig(bundledFiles).config.ai, textModel: LITE, engineerTier: 'strong', minimums: { textModel: ARGON } });
    // Performante è il modello del Concilio stesso: niente tetto da dire; massimo a pari prezzo è il suo.
    expect(engineerTiers(ai, 'google', DAY).map((t) => [t.model, t.ceiling])).toEqual([[ARGON, undefined], [ARGON, undefined], [ARGON, 0.6]]);
  });

  it('assente, o una parola che non è un livello, è standard; dalla lobby passa solo uno dei tre, mai un modello', () => {
    expect(repairEngineerTier(undefined)).toBe('standard');
    expect(repairEngineerTier(OPUS)).toBe('standard');
    expect(repairAiSettings({ engineerTier: 'max' }).settings.engineerTier).toBe('max');
    const bad = repairAiSettings({ engineerTier: OPUS });
    expect(bad.settings).not.toHaveProperty('engineerTier');
    expect(bad.riparati.join(' ')).toMatch(/Ingegnere/);
    const read = (tier: unknown) => readConfig({ 'universe.json': JSON.stringify({ name: 'u', ai: { textModel: LITE, engineerTier: tier } }) }).config.ai.engineerTier;
    expect(read('strong')).toBe('strong');
    expect(read('tutto')).toBe('standard');
    expect(read(undefined)).toBeUndefined();
  });
});

describe('la stima in lobby', () => {
  const ai = readConfig(bundledFiles).config.ai;

  it('ogni livello dice modello, costo di una richiesta e tetto; una richiesta sta sotto il suo tetto su ogni via', () => {
    for (const route of ['google', 'openrouter', 'anthropic'] as const) {
      const t = engineerTiers(ai, route, DAY);
      expect(t.map((x) => x.name)).toEqual(['standard', 'performante', 'massimo']);
      expect(t.map((x) => x.ceiling)).toEqual([undefined, 0.25, 0.6]);
      expect(t[0].perRequest).toBeLessThan(t[1].perRequest);
      expect(t[1].perRequest).toBeLessThan(t[2].perRequest);
      for (const x of t) if (x.ceiling !== undefined) expect(x.perRequest, `${route} ${x.tier}`).toBeLessThan(x.ceiling);
    }
  });

  it('l’ora segue il livello solo nelle righe della Fucina; assente è uguale a standard', () => {
    const hour = (tier?: 'standard' | 'strong' | 'max', route: 'google' | 'openrouter' = 'google') => hourlyEstimate({ ...ai, engineerTier: tier }, DAY, { route });
    expect(hour()).toEqual(hour('standard'));
    for (const route of ['google', 'openrouter'] as const) {
      expect(hour('standard', route).dollari).toBeLessThan(hour('strong', route).dollari);
      expect(hour('strong', route).dollari).toBeLessThan(hour('max', route).dollari);
      expect(hour('max', route).chiamate).toBe(hour('standard', route).chiamate);
    }
    const base = hour('standard').righe;
    const changed = hour('max').righe.filter((r, i) => r.dollari !== base[i].dollari).map((r) => r.voce);
    expect(changed.length).toBeGreaterThan(0);
    expect(changed.length).toBeLessThanOrEqual(3);
  });

  it('chi entra in un mondo di un altro legge i livelli scelti dal master', () => {
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const shown = publicFiles({ ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, engineerTier: 'max', sculptorTier: 'strong', provider: 'claude' } }) });
    expect(JSON.parse(shown['universe.json']).ai).toMatchObject({ engineerTier: 'max', sculptorTier: 'strong' });
    expect(JSON.parse(shown['universe.json']).ai).not.toHaveProperty('provider');
  });
});

describe('nel kernel', () => {
  it('solo i compiti del codice prendono il modello del livello, e chi paga non cambia (8i)', async () => {
    const payers: Record<string, unknown> = {};
    for (const tier of ['standard', 'strong'] as const) {
      const ai = new Heard();
      const k = await boot(ai);
      expect(k.setAi({ engineerTier: tier })).toBe(true);
      expect((await k.forgeModule('una lanterna da pescatore', 'agente', undefined, false, 'anna')).ok).toBe(true);
      expect((await k.forgeMechanic('una faretra', 'anna')).ok).toBe(true);
      expect(ai.of('forge.code').length).toBeGreaterThan(0);
      for (const c of ai.calls) expect(c.model, c.task).toBe(tier === 'strong' && ENGINEER_TASKS.includes(c.task) ? FLASH : undefined);
      for (const t of ['forge.code', 'mechanic.design']) expect(ai.of(t).every((c) => c.chi === 'anna'), t).toBe(true);
      payers[tier] = ai.calls.map((c) => [c.task, c.chi]);
    }
    expect(payers.strong).toEqual(payers.standard);
  });

  it('la riparazione va col livello, a spese comuni come sempre', async () => {
    const ai = new Heard();
    const k = await boot(ai);
    k.setAi({ engineerTier: 'max' });
    const made = await k.forgeModule('una lanterna da pescatore', 'agente');
    ai.first['forge.fix'] = [BAD];
    await k.repairGenerated(`module:${made.id}:on_use`, 'attempt to index a nil value');
    expect(ai.of('forge.fix').length).toBe(2);
    for (const c of ai.of('forge.fix')) expect(c).toMatchObject({ model: ARGON, chi: 'comune' });
  });

  it('una richiesta oltre il tetto continua col modello del Concilio, e lo dice una volta; la richiesta dopo riparte', async () => {
    const ai = new Heard();
    ai.usd = 0.2;
    ai.first['forge.code'] = [BAD, BAD];
    const k = await boot(ai);
    k.setAi({ engineerTier: 'strong' });
    expect((await k.forgeModule('una lanterna da pescatore', 'agente')).ok).toBe(true);
    // 0,20 spesi: un'altra come quella passerebbe 0,25.
    expect(ai.of('forge.code').map((c) => c.model)).toEqual([FLASH, undefined, undefined]);
    expect(k.council.feed.filter((e) => /tetto \(0,25 \$\)/.test(e.text))).toHaveLength(1);
    await k.forgeMechanic('una faretra');
    expect(ai.of('mechanic.design')[0].model).toBe(FLASH);
  });

  it('il conto di una richiesta: mai una chiamata che col più caro dei precedenti passerebbe il tetto', () => {
    const record = (usd: number): CallRecord => ({ model: OPUS, agent: 'engineer', task: 'forge.code', prompt: 0, cached: 0, output: 0, thoughts: 0, usd });
    const r = new EngineerRequest(OPUS, ENGINEER_CEILING.max);
    let calls = 0;
    for (let i = 0; i < 20; i++) {
      const c = r.call();
      if (!c.model) continue;
      calls++;
      c.onRecord!(record(0.17));
    }
    expect(calls).toBe(3);
    expect(r.spent).toBeCloseTo(0.51, 9);
    expect(new EngineerRequest(undefined).call()).toEqual({});
  });

  it('è una regolazione come le altre: scritta in universe.json, ferma a partita in corso anche per il master (8b-bis)', async () => {
    const k = await boot(new MockAiModels());
    expect(k.engineerModel()).toBeUndefined();
    expect(k.applySettings({ engineerTier: 'max' }).ok).toBe(true);
    expect(JSON.parse(k.repo.working['universe.json']).ai.engineerTier).toBe('max');
    expect(k.engineerModel()).toBe(ARGON);
    k.lockSettings();
    expect(k.applySettings({ engineerTier: 'standard' }).ok).toBe(false);
    expect(k.setAi({ engineerTier: 'strong' })).toBe(false);
    expect(k.engineerModel()).toBe(ARGON);
  });
});

describe('accanto alle domande dei moduli al Concilio (`scripts`, T786)', () => {
  const both = { engineerTier: 'max' as const, coefficients: FULL_DETAIL };

  it('le due regolazioni vivono insieme: scritte, lette da chi entra, ferme a partita in corso', async () => {
    const k = await boot(new MockAiModels());
    expect(k.coefficients().scripts).toBe(0);
    expect(k.applySettings(both).ok).toBe(true);
    expect(k.coefficients().scripts).toBe(1);
    expect(k.engineerModel()).toBe(ARGON);
    const shown = JSON.parse(publicFiles(k.repo.working)['universe.json']).ai;
    expect(shown.engineerTier).toBe('max');
    expect(shown.coefficients.scripts).toBe(1);
    k.lockSettings();
    expect(k.applySettings({ engineerTier: 'standard', coefficients: { ...both.coefficients, scripts: 0 } }).ok).toBe(false);
    expect([k.coefficients().scripts, k.engineerModel()]).toEqual([1, ARGON]);
  });

  it('nella stima ognuna muove le sue righe, e insieme fanno la somma', () => {
    const ai = readConfig(bundledFiles).config.ai;
    const hour = (scripts: number, tier: 'standard' | 'max') => hourlyEstimate({ ...ai, engineerTier: tier, coefficients: { ...both.coefficients, scripts } }, DAY, { route: 'openrouter', decisions: true, guards: true });
    const none = hour(0, 'standard'), asks = hour(1, 'standard'), code = hour(0, 'max'), all = hour(1, 'max');
    const moved = (a: typeof none, b: typeof none) => a.righe.filter((r, i) => r.dollari !== b.righe[i].dollari).map((r) => r.voce);
    expect(moved(asks, none)).toEqual(['Richieste dei moduli']);
    expect(moved(code, none)).not.toContain('Richieste dei moduli');
    expect(all.dollari - none.dollari).toBeCloseTo(asks.dollari - none.dollari + (code.dollari - none.dollari), 9);
  });

  it('il livello non dà il suo modello né il suo tetto ai compiti `lua.*`, e l’Ingegnere non conta sull’ora delle domande', async () => {
    const ai = new Told();
    const k = await bootAsking({ ai, files: asking(1, { ai: { engineerTier: 'max' } }) });
    expect(k.engineerModel()).toBe(ARGON);
    const me = k.wandererAt('me')!.entity;
    expect(ask(k, 'on_action', me, 0, 'glad')).toMatch(/^q/);
    expect(ask(k, 'write', 'notice')).toMatch(/^q/);
    await until(k, 2);
    for (const t of ['lua.say', 'lua.write']) {
      expect(ai.of(t), t).toHaveLength(1);
      expect(ai.of(t)[0].model, t).toBeUndefined();
      expect(ai.of(t)[0].onRecord, t).toBeUndefined();
    }
    const before = k.asks.spent('me', k.time);
    expect(before.asks).toBe(1);
    expect((await k.forgeModule('una lanterna da pescatore', 'agente', undefined, false, 'me')).ok).toBe(true);
    expect(ai.of('forge.code').at(-1)).toMatchObject({ model: ARGON, chi: 'me' });
    // Mezzo dollaro di codice di chi gioca: le sue domande hanno ancora la loro ora.
    k.ai.onCall!({ model: ARGON, agent: 'engineer', task: 'forge.code', prompt: 0, cached: 0, output: 0, thoughts: 0, usd: 0.5, who: 'me' });
    expect(k.asks.spent('me', k.time)).toEqual(before);
    expect(k.asks.affords('me', k.time)).toBe(true);
  });
});

describe('gli adattatori dicono a chi ha chiesto quanto è costata la chiamata', () => {
  const CALL = { agent: 'engineer', task: 'forge.code', system: 'Sei l’Ingegnere.', prompt: 'Una lanterna.' };
  const answer = (body: object) => (async () => new Response(JSON.stringify(body), { status: 200 })) as unknown as typeof fetch;
  const opts = { textModel: LITE, limits: { text: 9 } };

  it('Google, OpenRouter e Anthropic, lo stesso conto del registro', async () => {
    const all: Array<[Kernel['ai'], string]> = [
      [new GeminiAiModels({ ...opts, fetchImpl: answer({ candidates: [{ content: { parts: [{ text: 'ok' }] } }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 10 } }) }), FLASH],
      [new OpenRouterAiModels({ ...opts, fetchImpl: answer({ choices: [{ message: { content: 'ok' }, finish_reason: 'stop' }], usage: { prompt_tokens: 100, completion_tokens: 10, cost: 0.02 } }) }), SONNET],
      [new AnthropicAiModels({ ...opts, fetchImpl: answer({ content: [{ type: 'text', text: 'ok' }], stop_reason: 'end_turn', usage: { input_tokens: 100, output_tokens: 10 } }) }), SONNET],
    ];
    for (const [ai, model] of all) {
      const ledger: CallRecord[] = [];
      const heard: CallRecord[] = [];
      ai.onCall = (r) => ledger.push(r);
      await ai.text({ ...CALL, model, onRecord: (r) => heard.push(r) });
      expect(heard, ai.name).toHaveLength(1);
      expect(heard).toEqual(ledger);
      expect(heard[0].prompt).toBe(100);
    }
  });
});
