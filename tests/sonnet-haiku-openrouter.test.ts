// T627 (D/T521 2A, riga A2 di docs/design/assistente-editor.md § 12): Sonnet 5.5 e Haiku 5.5 nell'elenco di OpenRouter, per l'assistente
// dell'editor MJ. Gli id fissi e gli snapshot letti il 30/11, il prezzo uguale a quello di Anthropic, il corpo della richiesta (sistema in
// cache, niente temperatura, il tetto ai token, le foto come image_url) e il varco che li ammette senza ammettere i vicini.
import { describe, expect, it } from 'vitest';
import type { Schema, TextCall } from '../src/kernel/ai/models';
import { ANTHROPIC_PRICES, costOf, priceOf } from '../src/kernel/ai/prices';
import { OPENROUTER_MODELS, openRouterBody, openRouterId } from '../src/kernel/ai/openrouter';
import { pricedAiModels } from '../src/kernel/coefficients';
import { chatRequest } from '../server/openrouterProxy';

const SONNET = 'claude-sonnet-5-5';
const HAIKU = 'claude-haiku-5-5';
const PHOTO = 'data:image/png;base64,iVBORw0KGgo=';
const CALL: TextCall = { agent: 'editor', task: 'editor.assist', system: 'Aiuti nell’editor.', prompt: 'Perché a z = 12 c’è un buco?' };

describe('Sonnet 5.5 e Haiku 5.5 nell’elenco di OpenRouter', () => {
  it('hanno un id fisso e lo snapshot letto', () => {
    expect(openRouterId(SONNET)).toBe('anthropic/claude-sonnet-5.5');
    expect(openRouterId(HAIKU)).toBe('anthropic/claude-haiku-5.5');
    expect(OPENROUTER_MODELS[SONNET]).toMatchObject({ snapshot: 'anthropic/claude-sonnet-5.5-20260928', temperature: false, cacheSystem: true, maxTokens: 32_000 });
    expect(OPENROUTER_MODELS[HAIKU]).toMatchObject({ snapshot: 'anthropic/claude-haiku-5.5-20261007', temperature: false, cacheSystem: true, maxTokens: 32_000 });
  });

  it('il prezzo è quello di Anthropic, anche letto dall’id di OpenRouter', () => {
    for (const m of [SONNET, HAIKU]) {
      const p = priceOf(m)!;
      expect(p).toMatchObject({ input: ANTHROPIC_PRICES[m].input, output: ANTHROPIC_PRICES[m].output, cached: ANTHROPIC_PRICES[m].cached });
      expect(priceOf(OPENROUTER_MODELS[m].id)).toEqual(p);
    }
    expect(costOf('anthropic/claude-sonnet-5.5', { prompt: 1e6, output: 1e6 })).toBeCloseTo(12, 9);
    expect(costOf('anthropic/claude-haiku-5.5', { prompt: 1e6, output: 1e6 })).toBeCloseTo(0.6, 9);
  });

  it('non entrano nella lobby: l’elenco del varco non è una scelta del master', () => {
    expect(pricedAiModels()).not.toContain(SONNET);
    expect(pricedAiModels()).not.toContain(HAIKU);
  });

  it('il corpo: il sistema in cache, niente temperatura, il tetto ai token, lo schema, la foto come image_url', () => {
    const schema: Schema = { type: 'OBJECT', properties: { answer: { type: 'STRING' } }, required: ['answer'] };
    for (const m of [SONNET, HAIKU]) {
      const body = openRouterBody({ ...CALL, schema, temperature: 0.7, images: [PHOTO] }, OPENROUTER_MODELS[m], 'medium') as any;
      expect(body.model).toBe(OPENROUTER_MODELS[m].id);
      expect(body.messages[0]).toEqual({ role: 'system', content: [{ type: 'text', text: CALL.system, cache_control: { type: 'ephemeral' } }] });
      // Nessuna risoluzione da scegliere: su OpenRouter un endpoint di Claude non ha un parametro per le immagini, Claude conta l'area.
      expect(body.messages[1].content).toEqual([{ type: 'text', text: CALL.prompt }, { type: 'image_url', image_url: { url: PHOTO } }]);
      expect(body).not.toHaveProperty('temperature');
      expect(body.max_tokens).toBe(32_000);
      expect(body.reasoning).toEqual({ effort: 'medium', exclude: true });
      expect(body.response_format.json_schema.schema).toMatchObject({ type: 'object', required: ['answer'] });
    }
  });

  it('il varco li ammette col loro tetto; gli altri modelli di Anthropic e le varianti no', () => {
    for (const m of [SONNET, HAIKU]) {
      const ok = chatRequest(JSON.stringify({ ...openRouterBody(CALL, OPENROUTER_MODELS[m], 'low'), max_tokens: 100_000 }));
      expect(ok).toMatchObject({ model: OPENROUTER_MODELS[m].id });
      const sent = JSON.parse((ok as { body: string }).body);
      expect(sent.max_tokens).toBe(32_000);
      expect(sent.messages[0].content[0].cache_control).toEqual({ type: 'ephemeral' });
    }
    for (const model of ['anthropic/claude-sonnet-5', 'anthropic/claude-haiku-4.5', 'anthropic/claude-sonnet-5.5:floor', 'anthropic/claude-haiku-5.5-20261007', 'claude-sonnet-5-5', '~anthropic/claude-sonnet-latest']) {
      expect(chatRequest(JSON.stringify({ model, messages: [{ role: 'user', content: 'x' }] })), model).toMatchObject({ status: 403 });
    }
  });
});
