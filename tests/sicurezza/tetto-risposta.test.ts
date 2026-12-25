import { mkdtempSync, promises as fs, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { afterEach, describe, expect, it } from 'vitest';
import { GeminiGate, geminiRequest, geminiRoute } from '../../server/geminiProxy';
import { chatRequest, OpenRouterGate } from '../../server/openrouterProxy';
import { AnthropicGate, messagesRequest } from '../../server/anthropicProxy';
import { CompatibleEndpoint } from '../../server/compatibleModels';
import { enqueue, take } from '../../server/subscriptionQueue';
import { childEnv } from '../../tools/abbonamenti/api';
import { serveOne } from '../../tools/abbonamenti/servi';
import { COMPATIBLE_MAX_TOKENS, compatibleBody, TASK_HEADER } from '../../src/kernel/ai/compatible';
import { DEFAULT_MAX_OUTPUT_TOKENS, MAX_OUTPUT_TOKENS } from '../../src/kernel/ai/models';
import { maxOutputTokensFor } from '../../src/kernel/coefficients';
import { readConfig, repairAiSettings } from '../../src/kernel/universe';
import { streamed } from './fixtures/anthropicStream';

// V-076: the output token ceiling is decided by the kernel/server per task (CENSUS) and enforced on every gate; a client can never raise or remove it.

const dirs: string[] = [];
const tempDir = () => {
  const d = mkdtempSync(path.join(tmpdir(), 'tetto-risposta-'));
  dirs.push(d);
  return d;
};
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const BAD_LIMITS: unknown[] = [undefined, null, 0, -1, 1.5, NaN, Infinity, '999999', 999_999, 128_000];

describe('V-076 il tetto ai token di risposta non lo decide il client', () => {
  it('V-076 GeminiGate: sovrascrive maxOutputTokens per compito o al predefinito, mai oltre il tetto', async () => {
    for (const v of BAD_LIMITS) {
      const noTask = geminiRequest(JSON.stringify({ contents: [], ...(v === undefined ? {} : { generationConfig: { maxOutputTokens: v } }) }));
      expect('body' in noTask && JSON.parse(noTask.body).generationConfig.maxOutputTokens, `noTask ${String(v)}`).toBe(DEFAULT_MAX_OUTPUT_TOKENS);

      const reply = geminiRequest(JSON.stringify({ contents: [], generationConfig: { maxOutputTokens: v } }), 'npc.reply');
      expect('body' in reply && JSON.parse(reply.body).generationConfig.maxOutputTokens, `npc.reply ${String(v)}`).toBe(8_192);

      const bible = geminiRequest(JSON.stringify({ contents: [], generationConfig: { maxOutputTokens: v } }), 'genesis.bible');
      expect('body' in bible && JSON.parse(bible.body).generationConfig.maxOutputTokens, `genesis.bible ${String(v)}`).toBe(16_000);

      const names = geminiRequest(JSON.stringify({ contents: [], generationConfig: { maxOutputTokens: v } }), 'genesis.names');
      expect('body' in names && JSON.parse(names.body).generationConfig.maxOutputTokens, `genesis.names ${String(v)}`).toBe(64_000);

      const unknown = geminiRequest(JSON.stringify({ contents: [], generationConfig: { maxOutputTokens: v } }), 'compito.inventato');
      expect('body' in unknown && JSON.parse(unknown.body).generationConfig.maxOutputTokens, `unknown ${String(v)}`).toBe(DEFAULT_MAX_OUTPUT_TOKENS);
    }
    // Lower than the task ceiling is kept; higher is clamped.
    const smaller = geminiRequest(JSON.stringify({ generationConfig: { maxOutputTokens: 1_000 } }), 'npc.reply');
    expect('body' in smaller && JSON.parse(smaller.body).generationConfig.maxOutputTokens).toBe(1_000);
    const higher = geminiRequest(JSON.stringify({ generationConfig: { maxOutputTokens: 16_000 } }), 'npc.reply');
    expect('body' in higher && JSON.parse(higher.body).generationConfig.maxOutputTokens).toBe(8_192);

    // Through HTTP route: client cannot bypass ceiling with body or unknown header.
    const sent: any[] = [];
    const gate = new GeminiGate({
      apiKey: 'chiave-finta',
      fetchImpl: (async (_u: unknown, init: RequestInit) => {
        sent.push(JSON.parse(String(init.body)));
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }), { status: 200 });
      }) as typeof fetch,
    });
    const req = new PassThrough() as any;
    req.url = '/api/gemini/models/gemini-3.8-flash:generateContent';
    req.method = 'POST';
    req.headers = { host: 'localhost:5173', origin: 'http://localhost:5173', 'content-type': 'application/json', [TASK_HEADER]: 'npc.reply' };
    req.socket = { remoteAddress: '127.0.0.1' };
    const status = await new Promise<number>((resolve, reject) => {
      const res: any = { statusCode: 200, setHeader: () => undefined, end: () => resolve(res.statusCode) };
      geminiRoute(gate)(req, res, () => reject(new Error('non gestita')));
      req.end(JSON.stringify({ contents: [], generationConfig: { maxOutputTokens: 128_000 } }));
    });
    expect(status).toBe(200);
    expect(sent[0].generationConfig.maxOutputTokens).toBe(8_192);
  });

  it('V-076 OpenRouterGate: impone max_tokens su TUTTI i modelli (anche Google) entro il minimo fra modello e compito', () => {
    const msg = [{ role: 'user', content: 'x' }];
    for (const model of ['google/gemini-3.8-flash', 'google/gemini-3.1-flash-lite', 'anthropic/claude-sonnet-5.5', 'anthropic/claude-opus-5.6']) {
      for (const v of BAD_LIMITS) {
        const r = chatRequest(JSON.stringify({ model, messages: msg, ...(v === undefined ? {} : { max_tokens: v }) }), 'npc.reply');
        expect('body' in r && JSON.parse(r.body).max_tokens, `${model} ${String(v)}`).toBe(8_192);
      }
      const mech = chatRequest(JSON.stringify({ model, messages: msg, max_tokens: 99_999 }), 'mechanic.design');
      expect('body' in mech && JSON.parse(mech.body).max_tokens, model).toBe(32_000);
    }
    // 64k tasks reach 64 000 on Google models (no model-specific ceiling) while Claude models keep their 32 000 model ceiling.
    const google64 = chatRequest(JSON.stringify({ model: 'google/gemini-4-argon', messages: msg, max_tokens: 99_999 }), 'genesis.names');
    expect('body' in google64 && JSON.parse(google64.body).max_tokens).toBe(64_000);
    const claude64 = chatRequest(JSON.stringify({ model: 'anthropic/claude-opus-5.6', messages: msg, max_tokens: 99_999 }), 'model.sculpt');
    expect('body' in claude64 && JSON.parse(claude64.body).max_tokens).toBe(32_000);
    // Without task header, Google models still get DEFAULT_MAX_OUTPUT_TOKENS (never uncapped).
    const googleNoTask = chatRequest(JSON.stringify({ model: 'google/gemini-3.8-flash', messages: msg, max_tokens: 65_536 }));
    expect('body' in googleNoTask && JSON.parse(googleNoTask.body).max_tokens).toBe(DEFAULT_MAX_OUTPUT_TOKENS);
  });

  it('V-076 AnthropicGate: riscrive max_tokens al minimo fra il modello e il compito', async () => {
    const body = (model: string, max_tokens?: unknown) =>
      JSON.stringify({ model, ...(max_tokens === undefined ? {} : { max_tokens }), messages: [{ role: 'user', content: 'x' }] });
    for (const v of BAD_LIMITS) {
      const r = messagesRequest(body('claude-opus-5-6', v), false, 'npc.reply');
      expect('body' in r && r.maxTokens, String(v)).toBe(8_192);
    }
    // Model ceilings stay unchanged: Haiku 16 000, Opus/Sonnet 32 000 even for 64 000 tasks.
    const haiku = messagesRequest(body('claude-haiku-5-5', 99_999), false, 'model.sculpt');
    expect('body' in haiku && haiku.maxTokens).toBe(16_000);
    const opus = messagesRequest(body('claude-opus-5-6', 99_999), false, 'model.sculpt');
    expect('body' in opus && opus.maxTokens).toBe(32_000);
    // Unknown task falls back to DEFAULT_MAX_OUTPUT_TOKENS (8 192).
    const unknown = messagesRequest(body('claude-opus-5-6', 32_000), false, 'compito.finto');
    expect('body' in unknown && unknown.maxTokens).toBe(DEFAULT_MAX_OUTPUT_TOKENS);

    const sent: any[] = [];
    const gate = new AnthropicGate({
      apiKey: 'sk-ant-api03-chiave-finta-0123456789',
      fetchImpl: (async (_u: unknown, init: RequestInit) => {
        sent.push(JSON.parse(String(init.body)));
        return new Response(streamed('ok'), { status: 200 });
      }) as typeof fetch,
    });
    const direct = gate.direct()!;
    const res = await direct('anthropic:/v1/messages', { method: 'POST', headers: { [TASK_HEADER]: 'forge.physics' }, body: body('claude-sonnet-5-5', 32_000) });
    expect(res.status).toBe(200);
    expect(sent[0].max_tokens).toBe(8_192);
  });

  it('V-076 endpoint compatibile: max_tokens sempre entro il minimo fra COMPATIBLE_MAX_TOKENS e il compito', async () => {
    const msg = [{ role: 'user', content: 'x' }];
    expect(compatibleBody({ messages: msg, max_tokens: 99_999 }, 'qwen3', 8_192).max_tokens).toBe(8_192);
    expect(compatibleBody({ messages: msg }, 'qwen3', 8_192).max_tokens).toBe(8_192);
    expect(compatibleBody({ messages: msg, max_tokens: 99_999 }, 'qwen3', 64_000).max_tokens).toBe(COMPATIBLE_MAX_TOKENS);

    const sent: any[] = [];
    const ep = new CompatibleEndpoint(
      { base: 'http://127.0.0.1:11434/v1', model: 'qwen3', tasks: 'all', price: { input: 0, output: 0 } },
      (async (_u: unknown, init: RequestInit) => {
        sent.push(JSON.parse(String(init.body)));
        return new Response(JSON.stringify({ choices: [{ message: { content: 'ok' }, finish_reason: 'stop' }], usage: { prompt_tokens: 1, completion_tokens: 1 } }), { status: 200 });
      }) as typeof fetch,
    );
    const gate = new OpenRouterGate({ compatible: ep });
    const r = await gate.forward('chat', JSON.stringify({ model: 'google/gemini-3.8-flash', messages: msg, max_tokens: 99_999 }), [], undefined, 'npc.reply');
    expect(r.status).toBe(200);
    expect(sent[0].max_tokens).toBe(8_192);
  });

  it('V-076 coda degli abbonamenti: enqueue e servi impongono il tetto del compito anche con file manomesso o variabile ereditata', async () => {
    const d = tempDir();
    // 1. enqueue clamps client-provided maxOutputTokens to the task ceiling.
    const id = await enqueue(d, { provider: 'claude', agent: 'engineer', task: 'forge.physics', system: 's', prompt: 'p', maxOutputTokens: 999_999 });
    const queued = await take(d, 'claude');
    expect(queued?.id).toBe(id);
    expect(queued?.maxOutputTokens).toBe(8_192);

    // 2. childEnv strips inherited CLAUDE_CODE_MAX_OUTPUT_TOKENS and writes only the clamped ceiling.
    const env = childEnv({ PATH: '/bin', CLAUDE_CODE_MAX_OUTPUT_TOKENS: '999999' }, undefined, undefined, 8_192);
    expect(env.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBe('8192');
    const stripped = childEnv({ PATH: '/bin', CLAUDE_CODE_MAX_OUTPUT_TOKENS: '999999' });
    expect(stripped.CLAUDE_CODE_MAX_OUTPUT_TOKENS).toBeUndefined();

    // 3. Even if a file on disk was tampered with to ask for 999 999 tokens, serveOne clamps CLAUDE_CODE_MAX_OUTPUT_TOKENS to the task ceiling.
    const script = path.join(d, 'echo-limit.mjs');
    await fs.writeFile(
      script,
      [
        "console.log(JSON.stringify({ type: 'system', subtype: 'init', tools: [], mcp_servers: [], skills: [], slash_commands: [], plugins: [{ path: 'builtin' }] }));",
        "console.log(JSON.stringify({ type: 'result', result: String(process.env.CLAUDE_CODE_MAX_OUTPUT_TOKENS ?? 'MISSING'), stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } }));",
      ].join('\n'),
      'utf8',
    );
    await fs.writeFile(
      path.join(d, 'tampered-01.richiesta.json'),
      JSON.stringify({ id: 'tampered-01', provider: 'claude', agent: 'engineer', task: 'forge.physics', system: 's', prompt: 'p', maxOutputTokens: 999_999, creata: new Date().toISOString() }),
      'utf8',
    );
    const step = await serveOne(d, 'claude', { cmd: `node ${script}` });
    expect(step.status).toBe('ok');
    expect(step.text).toBe('8192');

    // 4. 64 000 task reaches CLAUDE_CODE_MAX_OUTPUT_TOKENS=64000 (not cut at old 32 000).
    await fs.writeFile(
      path.join(d, 'sculpt-01.richiesta.json'),
      JSON.stringify({ id: 'sculpt-01', provider: 'claude', agent: 'sculptor', task: 'model.sculpt', system: 's', prompt: 'p', maxOutputTokens: 999_999, creata: new Date().toISOString() }),
      'utf8',
    );
    const step64 = await serveOne(d, 'claude', { cmd: `node ${script}` });
    expect(step64.status).toBe('ok');
    expect(step64.text).toBe('64000');
  });

  it('V-076 trattenuta dei varchi: le chiamate in parallelo di una Genesi (tetti 32k/64k) non vengono respinte dal tetto di fabbrica quando la spesa vera ci sta', async () => {
    // 1. GeminiGate on gemini-4-argon ($20/M output after 2026-12-01): 4 concurrent 64k calls would hold 4 * 1.28 = $5.12 if held at ceiling,
    // failing a $2 remaining budget even though actual spend is ~$0.40; holding typical HELD_OUTPUT_TOKENS (8 192) lets all 4 pass and settles actual usage.
    const releaseG: Array<() => void> = [];
    const gemini = new GeminiGate({
      apiKey: 'chiave-finta',
      dailyCap: 2,
      today: () => '2026-12-25',
      fetchImpl: (() =>
        new Promise<Response>((resolve) =>
          releaseG.push(() =>
            resolve(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'ok' }] } }], usageMetadata: { promptTokenCount: 5_000, candidatesTokenCount: 4_000 } }), { status: 200 })),
          ),
        )) as unknown as typeof fetch,
    });
    const gCalls = ['genesis.names', 'genesis.layouts', 'model.sculpt', 'model.sculpt'].map((task) =>
      gemini.forward('gemini-4-argon', JSON.stringify({ contents: [{ parts: [{ text: 'p' }] }] }), undefined, task),
    );
    await new Promise((r) => setTimeout(r, 0));
    expect(releaseG).toHaveLength(4);
    releaseG.forEach((fn) => fn());
    const gRes = await Promise.all(gCalls);
    expect(gRes.every((r) => r.status === 200)).toBe(true);
    // Settled at actual usage: 4 * (5k * $4/M + 4k * $20/M) = 4 * $0.10 = $0.40.
    expect(gemini.spentToday()).toBeCloseTo(0.4, 5);

    // 2. OpenRouterGate on google/gemini-4-argon (64k) and anthropic/claude-fable-5.1 (32k, $50/M): 4 concurrent calls pass on a $2.50 budget and settle actual cost.
    const releaseOr: Array<() => void> = [];
    const orGate = new OpenRouterGate({
      apiKey: 'sk-or-v1-ssssssssssssssssssssssssssssssss',
      dailyCap: 2.5,
      today: () => '2026-12-25',
      fetchImpl: (() =>
        new Promise<Response>((resolve) =>
          releaseOr.push(() =>
            resolve(new Response(JSON.stringify({ choices: [{ message: { content: 'ok' }, finish_reason: 'stop' }], usage: { prompt_tokens: 5_000, completion_tokens: 4_000, cost: 0.1 } }), { status: 200 })),
          ),
        )) as unknown as typeof fetch,
    });
    const msg = [{ role: 'user', content: 'p' }];
    const orCalls = [
      orGate.forward('chat', JSON.stringify({ model: 'google/gemini-4-argon', messages: msg }), [], undefined, 'genesis.names'),
      orGate.forward('chat', JSON.stringify({ model: 'google/gemini-4-argon', messages: msg }), [], undefined, 'genesis.layouts'),
      orGate.forward('chat', JSON.stringify({ model: 'anthropic/claude-fable-5.1', messages: msg }), [], undefined, 'model.sculpt'),
      orGate.forward('chat', JSON.stringify({ model: 'anthropic/claude-fable-5.1', messages: msg }), [], undefined, 'model.sculpt'),
    ];
    await new Promise((r) => setTimeout(r, 0));
    expect(releaseOr).toHaveLength(4);
    releaseOr.forEach((fn) => fn());
    const orRes = await Promise.all(orCalls);
    expect(orRes.every((r) => r.status === 200)).toBe(true);
    expect(orGate.spentToday()).toBeCloseTo(0.4, 5);

    // 3. AnthropicGate at its default $10 daily cap (model ceiling unchanged at 32 000): 4 concurrent Opus Genesis calls fit and settle actual cost.
    const releaseA: Array<() => void> = [];
    const anth = new AnthropicGate({
      apiKey: 'sk-ant-api03-chiave-finta-0123456789',
      today: () => '2026-12-25',
      fetchImpl: (() =>
        new Promise<Response>((resolve) =>
          releaseA.push(() => resolve(new Response(streamed('ok', { input_tokens: 5_000, output_tokens: 4_000 }), { status: 200 }))),
        )) as unknown as typeof fetch,
    });
    const aCalls = ['genesis.people', 'forge.code', 'model.sculpt', 'model.sculpt'].map((task) =>
      anth.forward(JSON.stringify({ model: 'claude-opus-5-5', messages: [{ role: 'user', content: 'p' }] }), undefined, task),
    );
    await new Promise((r) => setTimeout(r, 0));
    expect(releaseA).toHaveLength(4);
    releaseA.forEach((fn) => fn());
    const aRes = await Promise.all(aCalls);
    expect(aRes.every((r) => r.status === 200)).toBe(true);
    // Settled at actual usage: 4 * (5k * $4/M + 4k * $20/M) = $0.40.
    expect(anth.spentToday()).toBeCloseTo(0.4, 5);
  });

  it('V-076 universe.json e repairAiSettings non accettano un tetto ai token di risposta dal client', async () => {
    const repaired = repairAiSettings({ maxOutputTokens: 999_999, max_tokens: 999_999, outputLimits: { 'npc.reply': 999_999 } });
    expect(repaired.settings).not.toHaveProperty('maxOutputTokens');
    expect(repaired.settings).not.toHaveProperty('max_tokens');
    expect(repaired.settings).not.toHaveProperty('outputLimits');
    const cfg = readConfig({ 'universe.json': JSON.stringify({ name: 'u', ai: { textModel: 'gemini-3.1-flash-lite', maxOutputTokens: 999_999 } }) });
    // Even if universe.json carries an unknown field, the Council's ceiling comes solely from CENSUS, never from universe.json.
    expect(cfg.config.ai.textModel).toBe('gemini-3.1-flash-lite');
    expect(maxOutputTokensFor('npc.reply')).toBe(8_192);
    expect(maxOutputTokensFor('model.sculpt')).toBe(MAX_OUTPUT_TOKENS);
  });
});
