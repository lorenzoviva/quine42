// The only list of prices in the project (the kernel's usage log, the Council panel and the lab use it). A model of Google's through OpenRouter
// (`google/<id>`, T362) has the same price as from Google (OpenRouter adds nothing to it, read on OPENROUTER_PRICES_READ_ON), and its calls say
// what they cost (`CallRecord.usd`): this list is then the estimate.
// Read from https://aistudio.google.com/docs/pricing on PRICES_READ_ON (paid tier, Standard, USD per million
// tokens). Prices change: keep the date, and the report in docs/reports/ that shows every calculation.
// Thinking tokens are billed as output; prompt tokens served from the cache at the cache price.

export interface Price {
  /** USD per million prompt tokens (text and images). */
  input: number;
  /** USD per million output tokens, thinking included. */
  output: number;
  /** USD per million prompt tokens served from the cache. */
  cached: number;
  /**
   * USD per million tokens kept an hour in an explicit cache (T351, ADR-0186): only the models that have it may hold one
   * (`ExplicitCaches`, the gate). Without it a model is never cached explicitly.
   */
  storage?: number;
  /** From this date (ISO) the prices change to `next`. */
  until?: string;
  next?: Omit<Price, 'until' | 'next'>;
  note?: string;
}

export const PRICES_READ_ON = '2026-10-22';

export const PRICES: Record<string, Price> = {
  'gemini-4-argon': { input: 2.0, output: 10.0, cached: 0.1, until: '2026-12-01', next: { input: 4.0, output: 20.0, cached: 0.2 } },
  // Read on CARBON_HYDROGEN_READ_ON (T391): Carbon at the price of Argon, with the same change on 1/12; Hydrogen a quarter less, no change said.
  // Both with the implicit cache only (no storage: never cached explicitly).
  'gemini-4-carbon': { input: 2.0, output: 10.0, cached: 0.1, until: '2026-12-01', next: { input: 4.0, output: 20.0, cached: 0.2 } },
  'gemini-4-hydrogen': { input: 1.5, output: 7.5, cached: 0.075 },
  // Read on NEON_READ_ON (T590): Gemini 4 Neon, the structures' Sculptor on Google's route from 1/12 (ADR-0293), the same as the announcement of
  // 18/11 that T577's bench priced it at; no change said. The implicit cache only (no storage: never cached explicitly).
  'gemini-4-neon': { input: 3.0, output: 15.0, cached: 0.15 },
  // The storage of an explicit cache (T351): 0.50 $ per million tokens an hour until the end of 2026, then 1.00 $ (read on
  // STORAGE_READ_ON on the pages that copy Google's; to check on the first bill, as the write: see EXPLICIT_CACHE).
  'gemini-3.8-flash': { input: 0.75, output: 3.75, cached: 0.075, storage: 0.5, until: '2027-01-01', next: { input: 1.5, output: 7.5, cached: 0.15, storage: 1.0 } },
  'gemini-3.6-flash': { input: 0.75, output: 3.75, cached: 0.075, until: '2027-01-01', next: { input: 1.5, output: 7.5, cached: 0.15 } },
  // Read on FLASH_3_5_READ_ON on OpenRouter (google/gemini-3.5-flash, T395, D55.3): not on Google's page; cached at a tenth, as the others.
  'gemini-3.5-flash': { input: 1.5, output: 9.0, cached: 0.15, note: 'OpenRouter, 14/11/2026' },
  'gemini-3.5-flash-lite': { input: 0.3, output: 2.5, cached: 0.03 },
  'gemini-3.1-flash-lite': { input: 0.25, output: 1.5, cached: 0.025 },
  'gemini-3.1-pro-preview': { input: 2.0, output: 12.0, cached: 0.2, note: 'fino a 200k token di prompt; oltre: 4,00 / 18,00 / 0,40' },
  'gemini-3-flash-preview': { input: 0.5, output: 3.0, cached: 0.05, note: 'modello «legacy»' },
  // Opus 5.5 through OpenRouter (anthropic/claude-opus-5.5, T397, D57), read on OPUS_PRICES_READ_ON: the same as Anthropic's list
  // (ANTHROPIC_PRICES). A prompt written to the cache costs 5,00 (for an hour 8,00): not here, the calls say what they cost.
  'claude-opus-5-5': { input: 4.0, output: 20.0, cached: 0.2, note: 'OpenRouter, 16/11/2026; scrittura in cache 5,00' },
  // Opus 5.6 (T764, out on 21/12/2026), read on OPUS_5_6_PRICES_READ_ON on Anthropic's model page and on OpenRouter (anthropic/claude-opus-5.6,
  // four endpoints at the list price): the same as Opus 5.5. Beside it, never a default yet: no paid bench of the Sculptor has measured it.
  'claude-opus-5-6': { input: 4.0, output: 20.0, cached: 0.2, note: 'Anthropic e OpenRouter, 23/12/2026; scrittura in cache 5,00' },
  // Fable 5.1 through OpenRouter (anthropic/claude-fable-5.1, T398): the structures' Sculptor of the tier `max`, read on FABLE_PRICES_READ_ON,
  // the same as Anthropic's list; a prompt written to the cache 12,50 (for an hour 20,00), one regional endpoint 10 % more.
  'claude-fable-5-1': { input: 10.0, output: 50.0, cached: 0.25, note: 'OpenRouter, 17/11/2026; scrittura in cache 12,50' },
  // The direct route to Anthropic (T585, ADR-0291), read on ANTHROPIC_PRICES_READ_ON: the models a call of Google's rank is answered by there
  // (`claudeFor`), for the estimates; the calls say what they cost from their usage (ANTHROPIC_PRICES).
  // The same on OpenRouter (anthropic/claude-sonnet-5.5, anthropic/claude-haiku-5.5, T627), read on SONNET_HAIKU_PRICES_READ_ON: every endpoint
  // at the list price, Haiku with the same step above 100k tokens of prompt.
  'claude-sonnet-5-5': { input: 2.0, output: 10.0, cached: 0.1, note: 'Anthropic, 28/11/2026, OpenRouter 30/11/2026; scrittura in cache 2,50' },
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cached: 0.01, note: 'Anthropic, 28/11/2026, OpenRouter 30/11/2026, fino a 100k token di prompt (oltre 0,50 / 2,50); scrittura in cache 0,125' },
  'claude-fable-5-2': { input: 8.0, output: 40.0, cached: 0.2, note: 'Anthropic, 28/11/2026; scrittura in cache 10,00' },
};

/** When the prices of Sonnet 5.5 and Haiku 5.5 were read on OpenRouter (T627): the same as Anthropic's on every endpoint. */
export const SONNET_HAIKU_PRICES_READ_ON = '2026-11-30';

/** When the price of Opus 5.5 was read on OpenRouter (T397): its endpoints at the list price (a few regional ones ask 10 % more). */
export const OPUS_PRICES_READ_ON = '2026-11-16';

/** When the price of Opus 5.6 was read (T764): https://platform.claude.com/docs/en/models/opus-5-6/overview and OpenRouter's endpoints. */
export const OPUS_5_6_PRICES_READ_ON = '2026-12-23';

/** When the price of Fable 5.1 was read on OpenRouter (T398). */
export const FABLE_PRICES_READ_ON = '2026-11-17';

/** When the price of Gemini 3.5 Flash was read on OpenRouter (T395). */
export const FLASH_3_5_READ_ON = '2026-11-14';

/** When the price of Gemini 4 Neon was read on Google's page (T590, paid tier, Standard). */
export const NEON_READ_ON = '2026-11-29';

/** When the prices of Gemini 4 Carbon and Hydrogen were read (T391). */
export const CARBON_HYDROGEN_READ_ON = '2026-11-14';

/** When the storage price of the explicit cache was read (T351). */
export const STORAGE_READ_ON = '2026-11-13';

/**
 * The explicit cache of Gemini (T351, ADR-0186): a prefix (the system instructions) kept by Google for `ttl` seconds and named in
 * the calls that follow, which pay it at the `cached` price. Its write is billed here as prompt at the `input` price (the pages
 * do not agree on a fee for the write: never lower than it may be) and its storage for the whole `ttl` at the `storage` price,
 * paid when it is written. `ttl` is the most a cache lives: when it ends a new one is written, if it is still asked for.
 * `maxTtl` is the most the gate lets anybody ask; `minTokens` is what Gemini wants at least in a cache (under it, no cache).
 */
export const EXPLICIT_CACHE = { ttl: 1800, maxTtl: 3600, minTokens: 1024 } as const;

/**
 * Not on the pricing page. The report of step 8.2B priced them between the Flash-Lite and the 3.8 Flash
 * prices; the usage log uses the higher estimate (its note says so), so a cost is never shown as lower than it is.
 */
export const ESTIMATED: Record<string, Price> = {
  'gemini-3.7-flash': { input: 0.75, output: 3.75, cached: 0.075, note: 'stima (report 8.2B)' },
};
export const UNPRICED = Object.keys(ESTIMATED);

/**
 * The models that choose instead of writing (ADR-0157, `decisions.ts`): TypeSafe's Jev, read from https://docs.typesafe.ai/models.md on
 * DECISION_PRICES_READ_ON. Input tokens only: the answer is free; no cache.
 */
export const DECISION_PRICES_READ_ON = '2026-11-06';
/** When the prices of OpenRouter were read (its ids of Jev below, and Google's models through it: https://openrouter.ai/api/v1/models/<id>/endpoints). */
export const OPENROUTER_PRICES_READ_ON = '2026-11-14';
export const DECISION_PRICES: Record<string, Price> = {
  'jev-1.13.0': { input: 0.042, output: 0, cached: 0.042, note: 'TypeSafe: solo i token in ingresso' },
  'jev-1.14.0': { input: 0.042, output: 0, cached: 0.042, note: 'TypeSafe: solo i token in ingresso' },
  // Jev through OpenRouter (D52): the same price, read on OPENROUTER_PRICES_READ_ON; the calls say their cost.
  'typesafe/jev-1.13': { input: 0.042, output: 0, cached: 0.042, note: 'TypeSafe via OpenRouter: solo i token in ingresso' },
  'typesafe/jev-1.14': { input: 0.042, output: 0, cached: 0.042, note: 'TypeSafe via OpenRouter: solo i token in ingresso' },
};

/** The calls served by a subscription's CLI (T68): already paid with the subscription, zero dollars per call. */
export const SUBSCRIPTION_PRICES: Record<string, Price> = {
  'abbonamento-claude': { input: 0, output: 0, cached: 0, note: 'abbonamento (Claude Code)' },
  // Only for the calls already in a usage log: Antigravity is no longer on the queue (ADR-0106).
  'abbonamento-antigravity': { input: 0, output: 0, cached: 0, note: 'abbonamento (Antigravity)' },
};

/**
 * A model as the lists name it. Google's name (`models/…`) and OpenRouter's (`google/…`) of the same model: the same price.
 * Anthropic's on OpenRouter (`anthropic/claude-opus-5.5`, T397) has a dot where ours has a hyphen.
 */
const listed = (model: string): string => model.replace(/^(models|google)\//, '').replace(/^anthropic\/(claude-[a-z]+-\d+)\.(\d+)$/, '$1-$2');

export function priceOf(model: string, date = new Date().toISOString().slice(0, 10)): Price | undefined {
  const id = listed(model);
  const p = PRICES[id] ?? ESTIMATED[id] ?? DECISION_PRICES[id] ?? SUBSCRIPTION_PRICES[id];
  if (!p) return undefined;
  return p.until && p.next && date >= p.until ? { ...p.next } : p;
}

/**
 * What a token of the prompt costs when a call writes it to the cache, per million (T788): Anthropic's list for a Claude (five minutes),
 * for any other model as the input (no other route says what it wrote). Undefined for a model without a price.
 */
export function writePriceOf(model: string, date?: string): number | undefined {
  // `ANTHROPIC_PRICES` is declared below: read when called, never while the module loads.
  return ANTHROPIC_PRICES[listed(model)]?.write ?? priceOf(model, date)?.input;
}

export interface Tokens {
  prompt: number;
  cached?: number;
  output: number;
  thoughts?: number;
  /** Tokens kept in an explicit cache, times the hours they are kept (T351). */
  stored?: number;
}

/** The dearest of Google's on the list: a model of Google's off it is never shown or billed lower. */
export const DEAREST_MODEL = Object.keys(PRICES).filter((m) => m.startsWith('gemini-')).reduce((a, b) => (PRICES[b].output > PRICES[a].output ? b : a));

/** The model a call of Google's (from Google or through OpenRouter) is billed as: its own, or the dearest if it is off the list. The others (local, subscriptions) as they are. */
export const billedModel = (model: string): string => (/^(models\/|google\/)?gemini-/.test(model) && !priceOf(model) ? DEAREST_MODEL : model);

/**
 * USD for some usage: the cached part of the prompt at the cache price, thinking at the output price, the storage of an explicit
 * cache at its price (at the input price, an hour, for a model without one: never lower than it may be).
 */
export function costOf(model: string, t: Tokens, date?: string): number | undefined {
  const p = priceOf(model, date);
  if (!p) return undefined;
  const cached = t.cached ?? 0;
  const stored = t.stored ?? 0;
  return ((t.prompt - cached) * p.input + cached * p.cached + (t.output + (t.thoughts ?? 0)) * p.output + (stored ? stored * (p.storage ?? p.input) : 0)) / 1e6;
}

/** Whether a model may hold an explicit cache: only those whose storage has a price (T351). */
export const cacheable = (model: string, date?: string): boolean => priceOf(model, date)?.storage !== undefined;

export const usd = (v: number | undefined) => (v === undefined ? 'n.d.' : v < 0.01 ? `$${v.toFixed(4)}` : `$${v.toFixed(3)}`);

/**
 * Anthropic's API list (T391, read on ANTHROPIC_PRICES_READ_ON): what a call of the Sculptor answered on Claude's subscription would cost if the game
 * paid the API. `write` is a prompt token written to the 5-minute cache (1.25 × input); one written for an hour costs 2 × input. Not in `priceOf`,
 * but for Opus 5.5 and 5.6, which the game calls through OpenRouter from T397 and T764 (`PRICES`, the same numbers); a usage log of the CLI says its dollars (`CallRecord.usd`, `anthropicCost`).
 */
export const ANTHROPIC_PRICES_READ_ON = '2026-11-28';
export const ANTHROPIC_PRICES: Record<string, Price & { write: number }> = {
  // Sonnet 5.5 reads its cache at 0,10 (read again on 28/11 for the direct route, T585); Haiku 5.5 up to 100k tokens of prompt (beyond 0,50 / 2,50: an
  // estimate never lower holds there only for the gate's own cap), its cache at a tenth and the write at 1,25 × as the others.
  'claude-sonnet-5-5': { input: 2.0, output: 10.0, cached: 0.1, write: 2.5 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cached: 0.01, write: 0.125 },
  'claude-opus-5-5': { input: 4.0, output: 20.0, cached: 0.2, write: 5.0 },
  // Opus 5.6 (T764, OPUS_5_6_PRICES_READ_ON): the same list as 5.5, an hour's write 8,00 (2 × input, as `anthropicCost` counts it).
  'claude-opus-5-6': { input: 4.0, output: 20.0, cached: 0.2, write: 5.0 },
  'claude-fable-5-1': { input: 10.0, output: 50.0, cached: 0.25, write: 12.5 },
  'claude-fable-5-2': { input: 8.0, output: 40.0, cached: 0.2, write: 10.0 },
};

/** The tokens of a call of Claude as its usage says them: input not cached, written to the cache (5 minutes, an hour), read from it, output (thinking included). */
export interface AnthropicTokens {
  input: number;
  written5m?: number;
  written1h?: number;
  read?: number;
  output: number;
}

/** USD at Anthropic's API list for a call of Claude; undefined for a model off the list. */
export function anthropicCost(model: string, t: AnthropicTokens): number | undefined {
  const p = ANTHROPIC_PRICES[model];
  if (!p) return undefined;
  return (t.input * p.input + (t.written5m ?? 0) * p.write + (t.written1h ?? 0) * 2 * p.input + (t.read ?? 0) * p.cached + t.output * p.output) / 1e6;
}
