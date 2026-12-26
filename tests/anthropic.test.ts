import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { AnthropicAiModels, anthropicBody, claudeFor, ClaudeRoutedAiModels, effortOf, imageBlock, messageText, messageTokens, outputSchema, withClaude } from '../src/kernel/ai/anthropic';
import { AnthropicGate, assembleStream } from '../server/anthropicProxy';
import { MockAiModels } from '../src/kernel/ai/mock';
import { emptyUsage, type AiModels, type Schema, type TextCall } from '../src/kernel/ai/models';
import type { CallRecord } from '../src/kernel/ai/usage';
import { sculptorsOn } from '../src/kernel/agents/sculptor';
import { RoutedAiModels } from '../src/kernel/ai/subscription';
import { directRoute, parseArgs, viaOf } from '../tools/generazione/genera';
import { streamed } from './sicurezza/fixtures/anthropicStream';

// T585, ADR-0291: the direct route to Anthropic's API. Fake upstream: nothing reaches Anthropic.

const KEY = 'sk-ant-api03-chiave-finta-0123456789';
const call = (o: Partial<TextCall> = {}): TextCall => ({ agent: 'sculptor', task: 'model.sculpt', system: 'nucleo|sezione|focus', prompt: 'una rocca', ...o });

/** A fake Anthropic behind a real gate: what it was sent, and the answer it gives (a streamed message, or a refusal). */
function fake(answer: (body: any, n: number) => Response = () => new Response(streamed('{"ok":1}'), { status: 200 })) {
  const sent: any[] = [];
  const impl = (async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    sent.push(body);
    return answer(body, sent.length);
  }) as unknown as typeof fetch;
  const gate = new AnthropicGate({ apiKey: KEY, fetchImpl: impl, dailyCap: 10, today: () => '2026-11-28', fable: false });
  return { sent, gate };
}

const schema: Schema = { type: 'OBJECT', properties: { name: { type: 'STRING' }, size: { type: 'STRING', enum: ['large', 'huge'], nullable: true }, parts: { type: 'ARRAY', items: { type: 'OBJECT', properties: { id: { type: 'STRING' } }, required: ['id', 'nope'] } } }, required: ['name'] };

describe('l’adattatore di Anthropic', () => {
  it('lo schema come uscita strutturata: tipi minuscoli, additionalProperties false su ogni oggetto, nullable come scelta con null; un oggetto senza proprietà lo manda nel prompt', () => {
    expect(outputSchema(schema)).toEqual({
      type: 'object',
      properties: {
        name: { type: 'string' },
        size: { anyOf: [{ type: 'string', enum: ['large', 'huge'] }, { type: 'null' }] },
        parts: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' } }, additionalProperties: false, required: ['id'] } },
      },
      additionalProperties: false,
      required: ['name'],
    });
    expect(outputSchema({ type: 'OBJECT', properties: { free: { type: 'OBJECT' } } })).toBeUndefined();
    const b = anthropicBody(call({ schema: { type: 'OBJECT', properties: { free: { type: 'OBJECT' } } } }), 'claude-opus-5-5') as any;
    expect(b.output_config.format).toBeUndefined();
    expect(b.messages[0].content.at(-1).text).toMatch(/^una rocca\n\nAnswer only with a valid JSON value/);
  });

  it('il corpo: il sistema in parti coi segni della cache, le foto prima del testo, lo sforzo, il tetto dei token; niente temperatura', () => {
    const png = 'data:image/png;base64,iVBORw0KGgo=';
    const b = anthropicBody(call({ cacheBreaks: [7, 15], images: [png], schema, temperature: 0.3, thinking: 'medium' }), 'claude-opus-5-5') as any;
    expect(b.system).toEqual([
      { type: 'text', text: 'nucleo|', cache_control: { type: 'ephemeral' } },
      { type: 'text', text: 'sezione|', cache_control: { type: 'ephemeral' } },
      { type: 'text', text: 'focus' },
    ]);
    expect(b.messages[0].content[0]).toEqual({ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0KGgo=' } });
    expect(b.messages[0].content[1]).toEqual({ type: 'text', text: 'una rocca' });
    expect(b.output_config.effort).toBe('medium');
    expect(b.output_config.format.type).toBe('json_schema');
    expect(b.max_tokens).toBe(32_000);
    expect(b.temperature).toBeUndefined();
    expect(effortOf('off')).toBe('low');
    expect(() => imageBlock('data:image/svg+xml;base64,AAAA')).toThrow();
  });

  it('il Claude di ogni rango: Flash-Lite → Haiku, Flash → Sonnet, il resto → Opus; Fable solo dove è ammesso', () => {
    expect(claudeFor('gemini-3.1-flash-lite')).toBe('claude-haiku-5-5');
    expect(claudeFor('gemini-3.8-flash')).toBe('claude-sonnet-5-5');
    expect(claudeFor('gemini-4-argon')).toBe('claude-opus-5-5');
    expect(claudeFor('claude-sonnet-5-5')).toBe('claude-sonnet-5-5');
    expect(claudeFor('claude-fable-5-1')).toBe('claude-opus-5-5');
    expect(claudeFor('claude-fable-5-1', true)).toBe('claude-fable-5-1');
  });

  it('il costo dall’usage al listino di Anthropic: scritto in cache, letto, il resto', () => {
    const t = messageTokens('claude-opus-5-5', { input_tokens: 1000, cache_creation_input_tokens: 2000, cache_read_input_tokens: 10_000, output_tokens: 500, cache_creation: { ephemeral_5m_input_tokens: 2000, ephemeral_1h_input_tokens: 0 } });
    // What it wrote to the cache is said apart (T788): a request in turns estimates its next call with it. Nothing written, no field.
    expect(t).toMatchObject({ prompt: 13_000, cached: 10_000, written: 2000, output: 500 });
    expect('written' in messageTokens('claude-opus-5-5', { input_tokens: 1000, cache_read_input_tokens: 10_000, output_tokens: 500 })).toBe(false);
    // 1000 × 4 + 2000 × 5 + 10 000 × 0,2 + 500 × 20, al milione.
    expect(t.usd).toBeCloseTo((4000 + 10_000 + 2000 + 10_000) / 1e6, 9);
    expect(messageText({ stop_reason: 'refusal', stop_details: { category: 'cyber' }, content: [] })).toMatchObject({ status: 422 });
  });

  it('una chiamata intera attraverso il varco: il testo, il registro col costo detto, il flusso messo insieme', async () => {
    const f = fake();
    const records: CallRecord[] = [];
    const m = new AnthropicAiModels({ endpoint: 'anthropic:', fetchImpl: f.gate.direct(), textModel: 'gemini-3.1-flash-lite', limits: { text: 5 } });
    m.onCall = (r) => records.push(r);
    expect(await m.text(call({ model: 'claude-opus-5-5', schema, chi: 'anna', specialty: 'architect' }))).toBe('{"ok":1}');
    expect(f.sent[0]).toMatchObject({ model: 'claude-opus-5-5', stream: true });
    expect(records[0]).toMatchObject({ model: 'claude-opus-5-5', agent: 'sculptor', who: 'anna', specialty: 'architect', prompt: 1000, output: 200 });
    expect(records[0].usd).toBeCloseTo((1000 * 4 + 200 * 20) / 1e6, 9);
    expect(f.gate.spentToday()).toBeCloseTo(records[0].usd!, 9);
    // A call of the Narrator on Flash-Lite goes to Haiku.
    await m.text(call({ agent: 'narrator', task: 'npc.reply', model: undefined }));
    expect(f.sent[1].model).toBe('claude-haiku-5-5');
  });

  it('uno schema che l’API non prende si chiede di nuovo una volta nel prompt, e quel compito va così da allora', async () => {
    const f = fake((body) => (body.output_config?.format ? new Response(JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message: 'output_config.format.schema: too many optional properties' } }), { status: 400 }) : new Response(streamed('{"name":"x"}'), { status: 200 })));
    const m = new AnthropicAiModels({ endpoint: 'anthropic:', fetchImpl: f.gate.direct(), textModel: 'claude-opus-5-5', limits: { text: 5 } });
    expect(await m.text(call({ schema }))).toBe('{"name":"x"}');
    expect(await m.text(call({ schema }))).toBe('{"name":"x"}');
    expect(f.sent.map((b) => !!b.output_config?.format)).toEqual([true, false, false]);
    expect(f.sent[1].messages[0].content.at(-1).text).toContain('JSON Schema');
  });

  it('429 e 529 si ripetono, 400 no; un errore a metà flusso arriva come tale', async () => {
    const f = fake((_b, n) => (n === 1 ? new Response('{}', { status: 529, headers: { 'retry-after': '0' } }) : new Response(streamed('ok'), { status: 200 })));
    const m = new AnthropicAiModels({ endpoint: 'anthropic:', fetchImpl: f.gate.direct(), textModel: 'claude-opus-5-5', limits: { text: 5 } });
    expect(await m.text(call())).toBe('ok');
    expect(m.usage.retries).toBe(1);
    const bad = fake(() => new Response(JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message: 'messages: roles must alternate' } }), { status: 400 }));
    const m2 = new AnthropicAiModels({ endpoint: 'anthropic:', fetchImpl: bad.gate.direct(), textModel: 'claude-opus-5-5', limits: { text: 5 } });
    await expect(m2.text(call())).rejects.toThrow(/400/);
    expect(bad.sent).toHaveLength(1);
    expect(assembleStream('event: error\ndata: {"type":"error","error":{"type":"overloaded_error","message":"x"}}\n\n')).toMatchObject({ status: 529 });
    expect(assembleStream('event: ping\ndata: {"type":"ping"}\n\n')).toMatchObject({ status: 502 });
  });
});

describe('la scelta della via', () => {
  const base = (): AiModels => new MockAiModels();
  const claude = () => new AnthropicAiModels({ endpoint: 'anthropic:', fetchImpl: (async () => new Response(JSON.stringify({ type: 'message', content: [{ type: 'text', text: 'diretto' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } }), { status: 200 })) as unknown as typeof fetch, textModel: 'x', limits: { text: 9 } });

  it('con la chiave di Google la via diretta solo se chi ospita lo dice; senza, sopra le altre o da sola', () => {
    const b = base();
    expect(withClaude(b, claude(), { google: true, preferred: false, fable: false })).toBe(b);
    expect(withClaude(b, claude(), { google: true, preferred: true, fable: false })).toBeInstanceOf(ClaudeRoutedAiModels);
    expect(withClaude(b, claude(), { google: false, preferred: false, fable: false })).toBeInstanceOf(ClaudeRoutedAiModels);
    expect(withClaude(undefined, claude(), { google: false, preferred: false, fable: false })).toBeInstanceOf(AnthropicAiModels);
    expect(withClaude(b, undefined, { google: false, preferred: true, fable: false })).toBe(b);
    expect(withClaude(undefined, undefined, { google: false, preferred: false, fable: false })).toBeUndefined();
  });

  it('dietro l’instradamento solo le chiamate per Claude vanno ad Anthropic; il resto alle altre; Fable solo se ammesso', async () => {
    const seen: string[] = [];
    const other: AiModels = { name: 'gemini', usage: emptyUsage(), limits: { text: 9 }, textModel: 'gemini-3.1-flash-lite', text: async (c) => (seen.push(c.model ?? 'testo'), 'altro') };
    const r = new ClaudeRoutedAiModels(other, claude());
    expect(await r.text(call({ model: 'claude-opus-5-5' }))).toBe('diretto');
    expect(await r.text(call({ model: 'gemini-3.8-flash' }))).toBe('altro');
    // Fable not allowed: Google has no Claude, so Opus answers it here; over OpenRouter it goes there.
    expect(await r.text(call({ model: 'claude-fable-5-1' }))).toBe('diretto');
    const onOr = new ClaudeRoutedAiModels({ ...other, name: 'openrouter', text: other.text }, claude());
    expect(await onOr.text(call({ model: 'claude-fable-5-1' }))).toBe('altro');
    expect(await r.text(call())).toBe('altro');
    expect(r.name).toBe('gemini');
    expect(r.modelsRoute).toBe('anthropic');
    expect(r.usage.text).toBe(2);
    // Behind the subscriptions' router too.
    expect(new RoutedAiModels(r, { provider: 'api', agenti: {} }, {}).modelsRoute).toBe('anthropic');
  });

  it('sulla via diretta lo Scultore delle strutture è quello di OpenRouter: Opus dall’1/12, i livelli del master', () => {
    expect(sculptorsOn({}, 'anthropic', '2026-12-01').structure).toBe('claude-opus-5-5');
    expect(sculptorsOn({}, 'anthropic', '2026-11-28').structure).toBe('gemini-4-argon');
    expect(sculptorsOn({}, 'anthropic', '2026-11-28', 'strong').structure).toBe('claude-opus-5-5');
    expect(sculptorsOn({}, 'anthropic', '2026-11-28', 'max').important).toBe('claude-fable-5-1');
    expect(sculptorsOn({}, 'google', '2026-12-01', 'max').structure).toBe('gemini-4-neon');
    expect(sculptorsOn({}, 'google', '2026-11-30', 'max').structure).toBe('gemini-4-argon');
  });
});

describe('npm run genera sulla via diretta', () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  it('la via: detta, o la diretta dove c’è la chiave; --via e --modello di Claude nelle opzioni', () => {
    expect(viaOf({ envValues: { ANTHROPIC_API_KEY: KEY } })).toBe('diretta');
    expect(viaOf({ envValues: {} })).toBe('coda');
    expect(viaOf({ via: 'coda', envValues: { ANTHROPIC_API_KEY: KEY } })).toBe('coda');
    expect(parseArgs(['valle', '--via', 'diretta', '--modello', 'claude-haiku-5-5'])).toMatchObject({ via: 'diretta', modello: 'claude-haiku-5-5' });
    expect(parseArgs(['valle', '--via', 'api'])).toMatch(/^via: diretta o coda/);
  });

  it('il varco nel processo: ogni chiamata al Claude del suo rango o al modello detto, la spesa del giorno come misura del tetto; senza chiave non parte', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'quine-diretta-'));
    dirs.push(dir);
    const sent: any[] = [];
    const anthropicFetch = (async (_u: string, init: RequestInit) => (sent.push(JSON.parse(String(init.body))), new Response(streamed('{}', { input_tokens: 100_000, output_tokens: 10_000 }), { status: 200 }))) as unknown as typeof fetch;
    const r = directRoute({ name: 'valle', dir, envValues: { ANTHROPIC_API_KEY: KEY, ANTHROPIC_TETTO_GIORNALIERO: '2' }, anthropicFetch }, {});
    if (typeof r === 'string') throw new Error(r);
    expect(r.said).not.toContain(KEY);
    expect((await r.weekly())!.usato).toBe(0);
    await r.models.text(call({ model: 'gemini-3.1-flash-lite' }));
    expect(sent[0].model).toBe('claude-haiku-5-5');
    // 100 000 × 0,10 + 10 000 × 0,50 al milione = 0,015 $ di 2 $: 0,75 %.
    expect((await r.weekly())!.usato).toBeCloseTo(0.75, 6);
    const only = directRoute({ name: 'valle', dir, envValues: { ANTHROPIC_API_KEY: KEY }, anthropicFetch }, { model: 'claude-opus-5-5', effort: 'low' });
    if (typeof only === 'string') throw new Error(only);
    await only.models.text(call({ model: 'gemini-3.1-flash-lite', thinking: 'high' }));
    expect(sent[1]).toMatchObject({ model: 'claude-opus-5-5', output_config: { effort: 'low' } });
    expect(directRoute({ name: 'valle', dir, envValues: {} }, {})).toMatch(/ANTHROPIC_API_KEY/);
    expect(directRoute({ name: 'valle', dir, envValues: { ANTHROPIC_API_KEY: KEY } }, { model: 'claude-fable-5-1' })).toMatch(/modello della via diretta/);
  });
});
