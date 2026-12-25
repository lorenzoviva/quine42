// The compatible endpoint (T369, ADR-0336): who hosts may point this server at their own server of open-weight models that speaks OpenAI's chat
// format (vLLM, Ollama, llama.cpp; on their own GPU, on RunPod or on Vast.ai), and OpenRouterGate sends there the tasks an open model holds
// (`OPEN_WEIGHT_TASKS`, the bench of docs/design/modelli-aperti.md) in place of OpenRouter; the others stay where they are.
//
// The address comes only from this process's environment (`QUINE_MODELLI_URL`, read once at start by `compatibleFromEnv`): never from
// `universe.json`, a client, a world or the wire, else anyone could make the server ask wherever they like (SSRF, V-057). Only http and https,
// no credentials in the address, no query, no redirect followed. Its key (`QUINE_MODELLI_CHIAVE`, facultative) stays here, as every key.
// The answer is made again from named fields (the text, the reason it ended, the tokens): what the endpoint says of its own cost never counts;
// the price is the environment's (`QUINE_MODELLI_PREZZO`, dollars a million tokens in and out, 0 if not said), and who pays stays whom the
// kernel says (rule 8i): no key of a player is spent here.

import { CENSUS, maxOutputTokensFor } from '../src/kernel/coefficients';
import { SPECIALTIES } from '../src/kernel/agents/sculptor';
import { COMPATIBLE_MAX_TOKENS, COMPATIBLE_PREFIX, compatibleBody, OPEN_WEIGHT_TASKS, routeTaken, TASK_ROUTE_RE } from '../src/kernel/ai/compatible';

/** What the environment says of the compatible endpoint: the names, never their values in a message. */
export const COMPATIBLE_ENV = {
  url: 'QUINE_MODELLI_URL',
  key: 'QUINE_MODELLI_CHIAVE',
  model: 'QUINE_MODELLI_MODELLO',
  tasks: 'QUINE_MODELLI_COMPITI',
  price: 'QUINE_MODELLI_PREZZO',
} as const;

/** `QUINE_MODELLI_COMPITI=tutti`: every task to the compatible endpoint (who has nothing else, or chooses so). */
export const ALL_TASKS = 'tutti';

/** The name of a model as an endpoint knows it (`qwen3.8:27b`, `google/gemma-4-31b-it`). */
const MODEL_RE = /^[\w.:/@+-]{1,128}$/;
/** The most tokens of an answer counted: an endpoint that says more is not believed (the price would run away). */
const MOST_TOKENS = 2_000_000;
/** A request with no signal of its own is given up after this (the adapters give theirs). */
const DEFAULT_TIMEOUT = 300_000;

export interface CompatibleConfig {
  /** The base, as OpenAI's clients want it (`http://127.0.0.1:11434/v1`): `/chat/completions` follows. */
  base: string;
  model: string;
  key?: string;
  /** The routes it takes (`npc.reply`, `model.sculpt:joiner`), or every one. */
  tasks: ReadonlySet<string> | 'all';
  /** Dollars a million tokens, in and out. */
  price: { input: number; output: number };
}

/** The routes a server may name: the tasks of the census, the Sculptor's with a specialty. */
function knownRoute(route: string): boolean {
  if (!TASK_ROUTE_RE.test(route)) return false;
  const [task, specialty] = route.split(':');
  if (!CENSUS.some((c) => c.compito === task && c.via !== 'decide')) return false;
  return specialty === undefined || (CENSUS.find((c) => c.compito === task)?.agente === 'sculptor' && (SPECIALTIES as readonly string[]).includes(specialty));
}

/** The base of the endpoint, or why it is not one: http or https, a host, no credentials, no query, no fragment. */
export function compatibleBase(raw: string): { base: string } | { error: string } {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return { error: `${COMPATIBLE_ENV.url}: non è un indirizzo` };
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return { error: `${COMPATIBLE_ENV.url}: solo http o https` };
  if (u.username || u.password) return { error: `${COMPATIBLE_ENV.url}: niente credenziali nell’indirizzo (la chiave va in ${COMPATIBLE_ENV.key})` };
  if (u.search || u.hash) return { error: `${COMPATIBLE_ENV.url}: niente query né frammento` };
  return { base: `${u.origin}${u.pathname.replace(/\/+$/, '')}` };
}

/**
 * The compatible endpoint the environment says, undefined if it says none, or why it cannot be used (the names, never a value): read once, when
 * the server starts. Who hosts chooses the tasks; the default is what the bench says open models hold.
 */
export function compatibleFromEnv(env: Record<string, string | undefined>): CompatibleConfig | undefined | { error: string } {
  const said = (k: string) => env[k]?.trim() || undefined;
  const raw = said(COMPATIBLE_ENV.url);
  if (!raw) {
    const stray = [COMPATIBLE_ENV.model, COMPATIBLE_ENV.tasks, COMPATIBLE_ENV.price, COMPATIBLE_ENV.key].filter((k) => said(k));
    return stray.length ? { error: `${stray.join(', ')} senza ${COMPATIBLE_ENV.url}` } : undefined;
  }
  const base = compatibleBase(raw);
  if ('error' in base) return base;
  const model = said(COMPATIBLE_ENV.model);
  if (!model || !MODEL_RE.test(model)) return { error: `${COMPATIBLE_ENV.model}: il nome del modello come l’endpoint lo conosce (lettere, cifre, . : / @ + - _)` };
  const list = said(COMPATIBLE_ENV.tasks);
  let tasks: CompatibleConfig['tasks'];
  if (list?.toLowerCase() === ALL_TASKS) tasks = 'all';
  else {
    const routes = list ? list.split(',').map((s) => s.trim()).filter(Boolean) : [...OPEN_WEIGHT_TASKS];
    const unknown = routes.filter((r) => !knownRoute(r));
    if (unknown.length) return { error: `${COMPATIBLE_ENV.tasks}: ${unknown.slice(0, 5).join(', ')} non è un compito del Concilio (o «${ALL_TASKS}»)` };
    tasks = new Set(routes);
  }
  const prices = (said(COMPATIBLE_ENV.price) ?? '0,0').split(/[,;]/).map((s) => Number(s.trim()));
  const [input, output = input] = prices;
  if (prices.length > 2 || ![input, output].every((p) => Number.isFinite(p) && p >= 0 && p <= 1000)) return { error: `${COMPATIBLE_ENV.price}: dollari al milione di token, «entrata,uscita» (per esempio 0.1,0.4)` };
  const key = said(COMPATIBLE_ENV.key);
  return { base: base.base, model, ...(key ? { key } : {}), tasks, price: { input, output } };
}

const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(v, MOST_TOKENS) : 0);

const refusal = (status: number, message: string) => ({ status, text: JSON.stringify({ error: { message } }) });

/**
 * The answer as it goes back to the adapter: the text and the reason it ended, the tokens and the price of the environment, the model as
 * `compatibile/<model>`; nothing else of what the endpoint said (its own cost, its routing, its reasoning).
 */
export function compatibleAnswer(j: unknown, c: Pick<CompatibleConfig, 'model' | 'price'>): { status: number; text: string } {
  const r = j && typeof j === 'object' ? (j as Record<string, any>) : undefined;
  const choice = Array.isArray(r?.choices) ? r!.choices[0] : undefined;
  const content = choice?.message?.content;
  const text = typeof content === 'string' ? content : Array.isArray(content) ? content.map((p: any) => (typeof p?.text === 'string' ? p.text : '')).join('') : undefined;
  if (text === undefined) return refusal(502, 'endpoint compatibile: risposta senza testo');
  const prompt = count(r?.usage?.prompt_tokens);
  const completion = count(r?.usage?.completion_tokens);
  const cost = (prompt * c.price.input + completion * c.price.output) / 1e6;
  const finish = typeof choice?.finish_reason === 'string' ? choice.finish_reason.slice(0, 32) : 'stop';
  return {
    status: 200,
    text: JSON.stringify({
      model: `${COMPATIBLE_PREFIX}${c.model}`,
      choices: [{ index: 0, message: { role: 'assistant', content: text }, finish_reason: finish }],
      usage: { prompt_tokens: prompt, completion_tokens: completion, total_tokens: prompt + completion, cost },
    }),
  };
}

/** The endpoint of who hosts: which calls it takes, and one call to it. */
export class CompatibleEndpoint {
  private readonly fetchImpl: typeof fetch;

  constructor(
    readonly config: CompatibleConfig,
    fetchImpl?: typeof fetch,
  ) {
    this.fetchImpl = fetchImpl ?? ((...a) => fetch(...a));
  }

  /** Whether every task goes there. */
  get all(): boolean {
    return this.config.tasks === 'all';
  }

  /** Whether a call of this route goes there (the route as the adapter named it, read again here). */
  takes(route: string | undefined): boolean {
    if (this.config.tasks === 'all') return true;
    return !!route && TASK_ROUTE_RE.test(route) && routeTaken(this.config.tasks, route);
  }

  /** What is said at the start: the host of the endpoint, the model, how many tasks; never the key nor the path. */
  describe(): string {
    const host = new URL(this.config.base).host;
    const tasks = this.config.tasks === 'all' ? 'tutti i compiti' : `${this.config.tasks.size} compiti`;
    return `${COMPATIBLE_ENV.url}: ${tasks} del Concilio a ${this.config.model} su ${host}${this.config.price.input || this.config.price.output ? `, a ${this.config.price.input}/${this.config.price.output} $ al milione` : ', a costo zero'}`;
  }

  /**
   * One chat call, from the body the gate already made for OpenRouter (`chatRequest`): the endpoint's model in place of OpenRouter's, never a
   * redirect. A refusal is an answer (429 and 5xx the adapter tries again; a refused key is not a player's key, so not a 401 nor a 402); what
   * does not answer in time is 408, never repeated.
   */
  async forward(body: string, signal?: AbortSignal | null, task?: string): Promise<{ status: number; text: string }> {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(body);
    } catch {
      return refusal(400, 'non è JSON');
    }
    const cap = task !== undefined ? Math.min(COMPATIBLE_MAX_TOKENS, maxOutputTokensFor(task)) : COMPATIBLE_MAX_TOKENS;
    const out = JSON.stringify(compatibleBody(parsed, this.config.model, cap));
    let upstream: Response;
    try {
      upstream = await this.fetchImpl(`${this.config.base}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(this.config.key ? { Authorization: `Bearer ${this.config.key}` } : {}) },
        body: out,
        redirect: 'error',
        signal: signal ?? AbortSignal.timeout(DEFAULT_TIMEOUT),
      });
    } catch (e) {
      const timeout = /abort|timeout/i.test(`${(e as Error)?.name} ${(e as Error)?.message}`);
      return timeout ? refusal(408, 'endpoint compatibile: tempo scaduto') : refusal(502, 'endpoint compatibile non raggiungibile');
    }
    if (!upstream.ok) {
      await upstream.body?.cancel().catch(() => undefined);
      const s = upstream.status;
      if (s === 429) return refusal(429, 'endpoint compatibile occupato');
      if (s >= 500) return refusal(502, `endpoint compatibile: ${s}`);
      if (s === 401 || s === 402 || s === 403) return refusal(400, `endpoint compatibile: la chiave non vale (${s})`);
      return refusal(s >= 400 && s < 500 ? s : 502, `endpoint compatibile: ${s}`);
    }
    let j: unknown;
    try {
      j = await upstream.json();
    } catch {
      return refusal(502, 'endpoint compatibile: risposta non JSON');
    }
    return compatibleAnswer(j, this.config);
  }
}

/** The endpoint the environment says, undefined if none; a configuration that is not one is said by name, and the endpoint stays off. */
export function compatibleEndpoint(env: Record<string, string | undefined>, warn: (s: string) => void = console.warn, fetchImpl?: typeof fetch): CompatibleEndpoint | undefined {
  const c = compatibleFromEnv(env);
  if (!c) return undefined;
  if ('error' in c) {
    warn(`endpoint compatibile spento: ${c.error}`);
    return undefined;
  }
  return new CompatibleEndpoint(c, fetchImpl);
}
