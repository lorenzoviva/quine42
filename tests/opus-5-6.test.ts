// T764: Opus 5.6 (uscito il 21/12/2026) accanto a Opus 5.5, mai predefinito. Il prezzo con la data nei due listini, l'id fisso negli elenchi
// della via diretta e di OpenRouter (col suo snapshot), la coda degli abbonamenti che lo prende; i predefiniti restano Opus 5.5.
import { describe, expect, it } from 'vitest';
import { anthropicCost, ANTHROPIC_PRICES, costOf, OPUS_5_6_PRICES_READ_ON, priceOf } from '../src/kernel/ai/prices';
import { ANTHROPIC_MODELS, claudeFor, claudeModels, isClaude, OPUS_5_6_DIRECT_READ_ON } from '../src/kernel/ai/anthropic';
import { OPENROUTER_MODELS, openRouterId, OPUS_5_6_READ_ON } from '../src/kernel/ai/openrouter';
import { CLI_MODELS } from '../src/kernel/ai/subscription';
import { DEFAULT_SCULPTORS, sculptorsOn, TIER_MODELS } from '../src/kernel/agents/sculptor';
import { REGEN_MODEL } from '../src/kernel/regenerate';
import { ASSISTANT_MODELS } from '../src/mj/assistant';
import { pricedAiModels } from '../src/kernel/coefficients';
import { checkRequest } from '../server/subscriptionQueue';

const OPUS_56 = 'claude-opus-5-6';

describe('Opus 5.6 accanto a Opus 5.5 (T764)', () => {
  it('il prezzo letto il 23/12/2026: lo stesso di Opus 5.5, nei due listini', () => {
    expect(OPUS_5_6_PRICES_READ_ON).toBe('2026-12-23');
    expect(priceOf(OPUS_56)).toMatchObject({ input: 4, output: 20, cached: 0.2 });
    expect(priceOf(OPUS_56)).toMatchObject({ input: priceOf('claude-opus-5-5')!.input, output: priceOf('claude-opus-5-5')!.output });
    // Il registro di OpenRouter scrive il suo id col punto: lo stesso prezzo.
    expect(priceOf('anthropic/claude-opus-5.6')).toEqual(priceOf(OPUS_56));
    expect(costOf('anthropic/claude-opus-5.6', { prompt: 1e6, output: 1e6 })).toBeCloseTo(24, 9);
    expect(ANTHROPIC_PRICES[OPUS_56]).toEqual({ input: 4, output: 20, cached: 0.2, write: 5 });
    // La scrittura di un'ora a 8,00 (2 × ingresso), come dice la pagina del modello.
    expect(anthropicCost(OPUS_56, { input: 0, written5m: 1e6, written1h: 1e6, read: 1e6, output: 0 })).toBeCloseTo(5 + 8 + 0.2, 9);
  });

  it('la via diretta lo prende col suo id esatto e lo stesso tetto ai token, senza Fable', () => {
    expect(OPUS_5_6_DIRECT_READ_ON).toBe('2026-12-23');
    expect(isClaude(OPUS_56)).toBe(true);
    expect(ANTHROPIC_MODELS[OPUS_56]).toEqual({ maxTokens: 32_000 });
    expect(claudeModels(false)).toContain(OPUS_56);
    expect(claudeFor(OPUS_56)).toBe(OPUS_56);
    for (const m of ['claude-opus-5-6-20261221', 'claude-opus-latest', 'opus']) expect(isClaude(m), m).toBe(false);
  });

  it('OpenRouter: l’id e lo snapshot letti sugli endpoint, niente temperatura, il sistema in cache, il tetto ai token', () => {
    expect(OPUS_5_6_READ_ON).toBe('2026-12-23');
    expect(openRouterId(OPUS_56)).toBe('anthropic/claude-opus-5.6');
    expect(OPENROUTER_MODELS[OPUS_56]).toEqual({ id: 'anthropic/claude-opus-5.6', snapshot: 'anthropic/claude-opus-5.6-20261221', temperature: false, cacheSystem: true, maxTokens: 32_000 });
  });

  it('la coda degli abbonamenti lo prende (la CLI 2.1.332 lo accetta), un id vicino no', () => {
    expect(CLI_MODELS).toContain(OPUS_56);
    const ask = { provider: 'claude', agent: 'sculptor', task: 'model.sculpt', system: 's', prompt: 'p' };
    expect(checkRequest({ ...ask, model: OPUS_56 })).toBeUndefined();
    expect(checkRequest({ ...ask, model: 'claude-opus-5-6 --dangerously-skip-permissions' })).toMatch(/non ammesso/);
    expect(checkRequest({ ...ask, model: 'claude-opus-5-7' })).toMatch(/non ammesso/);
  });

  it('i predefiniti restano Opus 5.5: lo Scultore, il livello forte, la rigenerazione, la via diretta e l’assistente; la lobby non lo offre', () => {
    expect(DEFAULT_SCULPTORS.openRouterStructure).toBe('claude-opus-5-5');
    expect(TIER_MODELS.strong).toBe('claude-opus-5-5');
    expect(sculptorsOn({}, 'openrouter', '2026-12-23', 'strong').structure).toBe('claude-opus-5-5');
    expect(REGEN_MODEL).toBe('claude-opus-5-5');
    expect(claudeFor('gemini-4-argon')).toBe('claude-opus-5-5');
    expect(claudeFor('claude-fable-5-2')).toBe('claude-opus-5-5');
    expect(ASSISTANT_MODELS as readonly string[]).not.toContain(OPUS_56);
    expect(pricedAiModels()).not.toContain(OPUS_56);
  });
});
