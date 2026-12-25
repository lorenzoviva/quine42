import { mkdtempSync, promises as fs, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { TruncatedAnswer, type TextCall } from '../src/kernel/ai/models';
import { buildEngineerContext, ENGINEER_CONTEXT_LIMIT } from '../src/kernel/agents/engineer';
import { engineerReference } from '../src/kernel/contract';
import { maxOutputTokensFor } from '../src/kernel/coefficients';
import { GeminiAiModels } from '../src/kernel/ai/gemini';
import { OpenRouterAiModels } from '../src/kernel/ai/openrouter';
import { AnthropicAiModels } from '../src/kernel/ai/anthropic';
import { QueueAiModels } from '../src/kernel/ai/subscription';
import { GeminiGate } from '../server/geminiProxy';
import { OpenRouterGate } from '../server/openrouterProxy';
import { AnthropicGate } from '../server/anthropicProxy';
import { CompatibleEndpoint } from '../server/compatibleModels';
import { diskQueueFetch } from '../server/subscriptionQueue';
import { serveOne } from '../tools/abbonamenti/servi';
import { streamed } from './sicurezza/fixtures/anthropicStream';

const dirs: string[] = [];
const tempDir = () => {
  const d = mkdtempSync(path.join(tmpdir(), 'ingegnere-contesto-'));
  dirs.push(d);
  return d;
};
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

class RecordingMock extends MockAiModels {
  readonly calls: TextCall[] = [];
  constructor() {
    super();
    this.latency = 0;
  }
  override async text(call: TextCall): Promise<string> {
    this.calls.push(call);
    return super.text(call);
  }
}

describe('contesto dell’Ingegnere: oggetti, moduli posabili, tetto, cache, zero testo dei viandanti', () => {
  it('buildEngineerContext rispetta sempre il tetto, bilancia le categorie e usa hint solo per ordinare senza copiarlo', () => {
    const items = [
      ...Array.from({ length: 200 }, (_, i) => ({ id: `item.cibo-${i}`, name: `Pane ${i}`, category: 'food' })),
      { id: 'item.moneta', name: 'Moneta di rame', category: 'misc' },
      { id: 'item.martello', name: 'Martello del fabbro', category: 'tool', equippable: true },
      { id: 'item.elmo', name: 'Elmo di ferro', category: 'clothing', slot: 'head', bonus: { defense: 3 } },
    ];
    const placeables = [
      ...Array.from({ length: 120 }, (_, i) => ({ id: `obj.cosa-${i}`, name: `Cosa ${i}` })),
      { id: 'obj.banco-mercato', name: 'Banco del mercato' },
      { id: 'obj.altare', name: 'Altare antico', unique: true },
    ];
    const secretHint = 'mercato moneta SEGRETO_VIANDANTE_77';
    const ctx = buildEngineerContext(items, placeables, { hint: secretHint });
    expect(ctx.text.length).toBeLessThanOrEqual(ENGINEER_CONTEXT_LIMIT);
    expect(ctx.text).toContain('Moneta di rame = item.moneta (misc)');
    expect(ctx.text).toContain('Elmo di ferro = item.elmo [head] (clothing) {"defense":3}');
    expect(ctx.text).toContain('Banco del mercato = obj.banco-mercato');
    expect(ctx.text).not.toContain('SEGRETO_VIANDANTE_77');
    expect(ctx.text).toMatch(/\(\+\d+ more\)/);

    const tight = buildEngineerContext(items, placeables, { hint: secretHint, limit: 600 });
    expect(tight.text.length).toBeLessThanOrEqual(600);
    expect(tight.text).toContain('item.moneta');
    expect(tight.text).toContain('obj.banco-mercato');
    expect(tight.text).not.toContain('SEGRETO_VIANDANTE_77');
  });

  it('Kernel.engineerContext espone gli oggetti con id e i moduli posabili (plainThing), mai NPC, veicoli né testo dei viandanti', async () => {
    const ai = new RecordingMock();
    const k = await Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai });

    // Inject wanderer data in player profile, store, player-edited module and handmade card (origin: 'disco').
    k.repo.write('world/players/me.json', JSON.stringify({ name: 'SENTINEL_PLAYER_NAME', bio: 'SENTINEL_PLAYER_BIO' }));
    k.repo.write('world/stores/sys.work.json', JSON.stringify({ note: 'SENTINEL_STORE_TEXT' }));
    k.repo.write(
      'modules/obj.fatto-da-giocatore/manifest.json',
      JSON.stringify({ id: 'obj.fatto-da-giocatore', name: 'SENTINEL_HANDMADE_OBJ', kind: 'entity', version: '0.1.0', origin: 'disco' }),
    );
    k.repo.commit('carta a mano', 'agent');
    k.repo.write(
      'modules/obj.modificato-da-giocatore/manifest.json',
      JSON.stringify({ id: 'obj.modificato-da-giocatore', name: 'SENTINEL_EDITED_OBJ', kind: 'entity', version: '0.1.0', origin: 'agente' }),
    );
    k.repo.commit('modifica del giocatore', 'player');
    k.repo.write(
      'modules/items.giocatore/manifest.json',
      JSON.stringify({
        id: 'items.giocatore',
        name: 'Oggetti del giocatore',
        kind: 'data',
        version: '0.1.0',
        items: [{ id: 'item.sentinella', name: 'SENTINEL_PLAYER_ITEM', description: 'x', category: 'misc', weight: 1, stack: 1, tags: [], glyph: 'x', color: '#fff' }],
      }),
    );
    k.repo.commit('oggetti del giocatore', 'player');
    k.applyFiles({ ...k.repo.working });

    const ctx = k.engineerContext('SENTINEL_HINT_TEXT moneta');
    expect(ctx.text.length).toBeLessThanOrEqual(ENGINEER_CONTEXT_LIMIT);
    // Exact seed items & placeable modules are present.
    expect(ctx.text).toContain('item.moneta');
    expect(ctx.text).toContain('object.bush');
    expect(ctx.text).toContain('obj.chest');
    // NPCs with persona and vehicles are excluded from world.place placeables.
    expect(ctx.text).not.toContain('npc.villager');
    expect(ctx.text).not.toContain('npc.cat');
    expect(ctx.text).not.toContain('vehicle.capsule');
    // Zero wanderer text from any source.
    for (const s of ['SENTINEL_PLAYER_NAME', 'SENTINEL_PLAYER_BIO', 'SENTINEL_STORE_TEXT', 'SENTINEL_HANDMADE_OBJ', 'SENTINEL_EDITED_OBJ', 'SENTINEL_PLAYER_ITEM', 'SENTINEL_HINT_TEXT']) {
      expect(ctx.text, s).not.toContain(s);
    }
  });

  it('il contesto va nella parte che cambia (prompt) di forge.code, forge.fix e mechanic.design, lasciando intatta la testa in cache (system)', async () => {
    const ai = new RecordingMock();
    const k = await Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai });

    const forged = await k.forgeModule('una lanterna da banco', 'agente', 'object', false);
    expect(forged.ok).toBe(true);
    const codeCall = ai.calls.find((c) => c.task === 'forge.code')!;
    expect(codeCall.prompt).toContain('item.moneta');
    expect(codeCall.prompt).toContain('object.bush');
    expect(codeCall.system).not.toContain('Items of the world');
    expect(codeCall.system).not.toContain('Placeable modules');
    expect(codeCall.maxOutputTokens).toBe(maxOutputTokensFor('forge.code'));

    await k.repairGenerated(`module:${forged.id}:on_act`, 'errore di prova');
    const fixCall = ai.calls.find((c) => c.task === 'forge.fix')!;
    expect(fixCall.prompt).toContain('item.moneta');
    expect(fixCall.prompt).toContain('object.bush');
    expect(fixCall.system).not.toContain('Items of the world');
    expect(fixCall.maxOutputTokens).toBe(maxOutputTokensFor('forge.fix'));

    const mech1 = await k.forgeMechanic('una faretra');
    expect(mech1.ok).toBe(true);
    const mechCall1 = ai.calls.filter((c) => c.task === 'mechanic.design')[0]!;
    expect(mechCall1.prompt).toContain('item.moneta');
    expect(mechCall1.prompt).toContain('object.bush');
    expect(mechCall1.system).not.toContain('Items of the world');
    expect(mechCall1.maxOutputTokens).toBe(maxOutputTokensFor('mechanic.design'));

    // Add a new Council item pack and verify system head stays byte-for-byte identical while prompt updates.
    k.repo.write(
      'modules/items.nuovi/manifest.json',
      JSON.stringify({
        id: 'items.nuovi',
        name: 'Nuovi',
        kind: 'data',
        version: '0.1.0',
        origin: 'agente',
        items: [{ id: 'item.ambra', name: 'Ambra grezza', description: 'resina', category: 'material', weight: 0.5, stack: 10, tags: [], glyph: '*', color: '#fa0' }],
      }),
    );
    k.repo.commit('nuovi oggetti', 'agent');
    k.applyFiles({ ...k.repo.working });

    await k.forgeMechanic('un altro banco');
    const mechCall2 = ai.calls.filter((c) => c.task === 'mechanic.design').at(-1)!;
    expect(mechCall2.prompt).toContain('Ambra grezza = item.ambra');
    expect(mechCall2.system).toBe(mechCall1.system);
  });

  it('il riferimento dell’API porta le tre trappole rimaste da T804 e non quelle già corrette', () => {
    const ref = engineerReference();
    expect(ref).toContain('### What has tripped who wrote before you');
    expect(ref).toContain('world.store_set');
    expect(ref).toContain('ui.slot(panel, slot)');
    expect(ref).toContain('world.say');
    expect(ref).toContain('world.speak');
    expect(ref).not.toMatch(/userdata/i);
  });
});

describe('tetto ai token di risposta: riconosciuto, ritentato una sola volta, poi fra le mancanze su tutte le 5 vie', () => {
  async function bootWith(ai: Kernel['ai']): Promise<Kernel> {
    return Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai });
  }

  it('1 · Google (GeminiAiModels + GeminiGate): MAX_TOKENS ritenta una volta sola, poi registra la mancanza', async () => {
    // Retry succeeds on second attempt → no shortfall.
    let n1 = 0;
    const g1 = new GeminiGate({
      apiKey: 'chiave-finta',
      fetchImpl: (async (_u: unknown, init: RequestInit) => {
        n1++;
        const sent = JSON.parse(String(init.body));
        expect(sent.generationConfig.maxOutputTokens).toBe(8_192);
        const finishReason = n1 === 1 ? 'MAX_TOKENS' : 'STOP';
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"reply":"ciao"}' }] }, finishReason }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 10 } }), { status: 200 });
      }) as typeof fetch,
    });
    const k1 = await bootWith(new GeminiAiModels({ textModel: 'gemini-3.8-flash', limits: { text: 10 }, fetchImpl: g1.direct() }));
    const ok = await k1.council.write('narrator', 'npc.reply', 'saluta');
    expect(ok).toBe('{"reply":"ciao"}');
    expect(n1).toBe(2);
    expect(k1.shortfalls.list()).toHaveLength(0);

    // Truncated twice → stops after 2 calls and records gap(limit: maxOutputTokens).
    let n2 = 0;
    const g2 = new GeminiGate({
      apiKey: 'chiave-finta',
      fetchImpl: (async () => {
        n2++;
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"part' }] }, finishReason: 'MAX_TOKENS' }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 8192 } }), { status: 200 });
      }) as typeof fetch,
    });
    const k2 = await bootWith(new GeminiAiModels({ textModel: 'gemini-3.8-flash', limits: { text: 10 }, fetchImpl: g2.direct() }));
    await expect(k2.council.write('narrator', 'npc.reply', 'saluta')).rejects.toBeInstanceOf(TruncatedAnswer);
    expect(n2).toBe(2);
    expect(k2.shortfalls.list()).toEqual([
      expect.objectContaining({ agent: 'narrator', task: 'npc.reply', outcome: 'gap', needs: { kind: 'limit', name: 'maxOutputTokens' } }),
    ]);
  });

  it('2 · OpenRouter (OpenRouterAiModels + OpenRouterGate): finish_reason length ritenta una volta sola, poi fra le mancanze', async () => {
    let calls = 0;
    const gate = new OpenRouterGate({
      apiKey: 'sk-or-v1-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      fetchImpl: (async (_u: unknown, init: RequestInit) => {
        calls++;
        const sent = JSON.parse(String(init.body));
        expect(sent.max_tokens).toBe(32_000);
        return new Response(
          JSON.stringify({
            choices: [{ index: 0, finish_reason: 'length', message: { role: 'assistant', content: '{"logic":"local M' } }],
            usage: { prompt_tokens: 10, completion_tokens: 32000, cost: 0.01 },
          }),
          { status: 200 },
        );
      }) as typeof fetch,
    });
    const k = await bootWith(new OpenRouterAiModels({ textModel: 'gemini-3.8-flash', limits: { text: 10 }, fetchImpl: gate.direct() }));
    await expect(k.council.write('engineer', 'mechanic.design', 'una banca')).rejects.toBeInstanceOf(TruncatedAnswer);
    expect(calls).toBe(2);
    expect(k.shortfalls.list()).toEqual([
      expect.objectContaining({ agent: 'engineer', task: 'mechanic.design', outcome: 'gap', needs: { kind: 'limit', name: 'maxOutputTokens' } }),
    ]);
  });

  it('3 · Anthropic (AnthropicAiModels + AnthropicGate): stop_reason max_tokens ritenta una volta sola, poi fra le mancanze', async () => {
    let calls = 0;
    const gate = new AnthropicGate({
      apiKey: 'sk-ant-api03-chiave-finta-0123456789',
      fetchImpl: (async (_u: unknown, init: RequestInit) => {
        calls++;
        const sent = JSON.parse(String(init.body));
        // Default textModel (flash-lite) maps via claudeFor to claude-haiku-5-5 whose model ceiling is 16 000 (< 32 000 of forge.code).
        expect(sent.model).toBe('claude-haiku-5-5');
        expect(sent.max_tokens).toBe(16_000);
        return new Response(streamed('{"logic":"cut', { input_tokens: 20, output_tokens: 16000 }, 'max_tokens'), { status: 200 });
      }) as typeof fetch,
    });
    const k = await bootWith(new AnthropicAiModels({ endpoint: 'anthropic:', textModel: 'claude-sonnet-5-5', limits: { text: 10 }, fetchImpl: gate.direct() }));
    await expect(k.council.write('engineer', 'forge.code', 'scrivi')).rejects.toBeInstanceOf(TruncatedAnswer);
    expect(calls).toBe(2);
    expect(k.shortfalls.list()).toEqual([
      expect.objectContaining({ agent: 'engineer', task: 'forge.code', outcome: 'gap', needs: { kind: 'limit', name: 'maxOutputTokens' } }),
    ]);
  });

  it('4 · endpoint compatibile (OpenRouterGate + CompatibleEndpoint): finish_reason length ritenta una volta sola, poi fra le mancanze', async () => {
    let calls = 0;
    const ep = new CompatibleEndpoint(
      { base: 'http://127.0.0.1:11434/v1', model: 'qwen3.8:27b', tasks: 'all', price: { input: 0, output: 0 } },
      (async (_u: unknown, init: RequestInit) => {
        calls++;
        const sent = JSON.parse(String(init.body));
        expect(sent.max_tokens).toBe(8_192);
        return new Response(
          JSON.stringify({ choices: [{ message: { content: 'mezzo testo' }, finish_reason: 'length' }], usage: { prompt_tokens: 10, completion_tokens: 8192 } }),
          { status: 200 },
        );
      }) as typeof fetch,
    );
    const gate = new OpenRouterGate({ compatible: ep });
    const k = await bootWith(new OpenRouterAiModels({ textModel: 'gemini-3.8-flash', limits: { text: 10 }, fetchImpl: gate.direct() }));
    await expect(k.council.write('narrator', 'npc.reply', 'rispondi')).rejects.toBeInstanceOf(TruncatedAnswer);
    expect(calls).toBe(2);
    expect(k.shortfalls.list()).toEqual([
      expect.objectContaining({ agent: 'narrator', task: 'npc.reply', outcome: 'gap', needs: { kind: 'limit', name: 'maxOutputTokens' } }),
    ]);
  });

  it('5 · coda degli abbonamenti (QueueAiModels + serveOne): CLAUDE_CODE_MAX_OUTPUT_TOKENS e stop_reason max_tokens ritentati una volta, poi fra le mancanze', async () => {
    const d = tempDir();
    const seenLimits: string[] = [];
    const script = path.join(d, 'trunc-cli.mjs');
    await fs.writeFile(
      script,
      [
        "import { appendFileSync } from 'node:fs';",
        `appendFileSync(${JSON.stringify(path.join(d, 'seen.log'))}, String(process.env.CLAUDE_CODE_MAX_OUTPUT_TOKENS) + '\\n');`,
        "console.log(JSON.stringify({ type: 'system', subtype: 'init', tools: [], mcp_servers: [], skills: [], slash_commands: [], plugins: [{ path: 'builtin' }] }));",
        "console.log(JSON.stringify({ type: 'assistant', message: { stop_reason: 'max_tokens', content: [{ type: 'text', text: '{\"cut' }] } }));",
        "console.log(JSON.stringify({ type: 'result', result: '{\"cut', stop_reason: 'max_tokens', usage: { input_tokens: 10, output_tokens: 32000 } }));",
      ].join('\n'),
      'utf8',
    );
    const queueModels = new QueueAiModels({ provider: 'claude', fetchImpl: diskQueueFetch(d), poll: 20, timeout: 15_000 });
    const k = await bootWith(queueModels);

    // Serve both attempts in background as soon as they enter the queue.
    let served = 0;
    const worker = (async () => {
      for (let i = 0; i < 200 && served < 2; i++) {
        const s = await serveOne(d, 'claude', { cmd: `node ${script}` });
        if (s.served) served++;
        else await new Promise((r) => setTimeout(r, 20));
      }
    })();

    await expect(k.council.write('engineer', 'mechanic.design', 'un mercato', { schema: { type: 'OBJECT' } })).rejects.toBeInstanceOf(TruncatedAnswer);
    await worker;
    seenLimits.push(...(await fs.readFile(path.join(d, 'seen.log'), 'utf8')).trim().split('\n'));
    expect(served).toBe(2);
    expect(seenLimits).toEqual(['32000', '32000']);
    expect(k.shortfalls.list()).toEqual([
      expect.objectContaining({ agent: 'engineer', task: 'mechanic.design', outcome: 'gap', needs: { kind: 'limit', name: 'maxOutputTokens' } }),
    ]);
  }, 30_000);
});
