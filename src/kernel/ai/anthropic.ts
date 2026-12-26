// The direct route to Anthropic's API (T585, ADR-0291): the Council's calls to Claude through the Messages API, paid by the key of who hosts, which
// never comes here: the gate of the server (`server/anthropicProxy.ts`, AnthropicGate) adds it, as GeminiGate adds Google's. One door,
// `/v1/messages`, behind a base (`/api/anthropic` in the browser of who plays alone on this machine, `anthropic:` over a world's channel, the
// gate's own `direct()` in a command of this machine).
//
// The ids are fixed and on a list (ANTHROPIC_MODELS): Opus 5.5 and 5.6 (T764, beside it, never a default), Sonnet 5.5, Haiku 5.5, and Fable only where who hosts said so (the gate refuses it
// otherwise). A call for a model of Google's is answered by the Claude of its rank (`claudeFor`: Flash-Lite → Haiku, Flash → Sonnet, the rest
// → Opus), so a world with only Anthropic's key has a whole Council; behind `ClaudeRoutedAiModels` only the calls for Claude come here.
// The Council's schema goes as structured output (`output_config.format`, a JSON Schema with `additionalProperties: false` on every object);
// a schema the API does not take (a 400 that names it) is asked again once with the schema in the prompt, as the subscriptions' CLI does, and
// that task goes so from then on: the validator is the safety net anyway (rule 2). The reasoning is `output_config.effort` (Opus 5.5 cannot turn
// it off: `off` is `low`); no temperature (the API refuses it on these models). The system goes in parts with the marks of the cache
// (`systemParts`, the same as OpenRouter's, T468): the Sculptor's common part and its section are read from the cache by the calls that follow.
// What a call cost is said from its `usage` at Anthropic's list (`anthropicCost`, `prices.ts`, with its date): written to the cache, read from
// it, the rest. As the other adapters: a request with no answer is never repeated (it may have been billed); 429, 5xx and 529 are, a few times,
// after `Retry-After`; the gate's cap (402) and an account without credit are a BudgetError; 401 says the key is not good.

import { BudgetError, clampMaxOutputTokens, emptyUsage, Semaphore, TruncatedAnswer, type AiModels, type Limits, type Schema, type TextCall, type Thinking, type Usage } from './models';
import { TASK_HEADER, taskRoute } from './compatible';
import type { CallRecord } from './usage';
import { anthropicCost } from './prices';
import { retryWait, systemParts, toJsonSchema, type SystemPart } from './openrouter';
import type { AiRoute } from '../agents/sculptor';

/** When the ids, the parameters and the prices below were read (the claude-api reference of 03/11/2026, the API version below). */
export const ANTHROPIC_READ_ON = '2026-11-28';
/** When Opus 5.6's id and parameters were read (T764): https://platform.claude.com/docs/en/models/opus-5-6/overview. */
export const OPUS_5_6_DIRECT_READ_ON = '2026-12-23';
/** Anthropic's API, for the gate and the lab's scripts; the game goes through the gate. */
export const ANTHROPIC_API = 'https://api.anthropic.com';
/** The version of the API every call asks (`anthropic-version`): no sampling parameter, which this adapter never sends. */
export const ANTHROPIC_VERSION = '2026-10-21';

export interface AnthropicModel {
  /** The most tokens an answer may have, thinking included: what a call holds of the gate's cap, and the gate writes it again, never above. */
  maxTokens: number;
  /** Fable (and its price): only where who hosts said so (`ANTHROPIC_FABLE`). */
  fable?: boolean;
}

/** The models of the direct route: exact ids, never an alias. */
export const ANTHROPIC_MODELS: Readonly<Record<string, AnthropicModel>> = {
  'claude-opus-5-5': { maxTokens: 32_000 },
  // Out on 21/12/2026 (T764, read on OPUS_5_6_DIRECT_READ_ON): the same price and window as 5.5 (1M, 128k out), the same ceiling here. Anthropic
  // may answer with 5.5 a request its classifier stops (the announcement): the same price. An organisation without the 30 days of retention
  // the model asks (and not eligible to zero retention) gets a 400: an error as any other, the local models answer (rule 7).
  'claude-opus-5-6': { maxTokens: 32_000 },
  'claude-sonnet-5-5': { maxTokens: 32_000 },
  'claude-haiku-5-5': { maxTokens: 16_000 },
  // The structures' Sculptor of the tier `max` (T398) and its successor, cheaper: only where who hosts allows Fable.
  'claude-fable-5-1': { maxTokens: 32_000, fable: true },
  'claude-fable-5-2': { maxTokens: 32_000, fable: true },
};

/** Whether an id is one of the direct route's. */
export const isClaude = (model: string | undefined): model is string => typeof model === 'string' && Object.prototype.hasOwnProperty.call(ANTHROPIC_MODELS, model);

/** The models a gate lets through: Fable only if it said so. */
export const claudeModels = (fable: boolean): string[] => Object.keys(ANTHROPIC_MODELS).filter((m) => fable || !ANTHROPIC_MODELS[m].fable);

/**
 * The Claude that answers a call for `model` on this route: a Claude of the list as it is (Fable only where allowed, else Opus), a Gemini by its
 * rank (Flash-Lite → Haiku 5.5, Flash → Sonnet 5.5, the rest: Argon, Carbon, Pro → Opus 5.5).
 */
export function claudeFor(model: string | undefined, fable = false): string {
  if (isClaude(model)) return ANTHROPIC_MODELS[model].fable && !fable ? 'claude-opus-5-5' : model;
  const m = String(model ?? '');
  if (/flash-lite/.test(m)) return 'claude-haiku-5-5';
  if (/flash/.test(m)) return 'claude-sonnet-5-5';
  return 'claude-opus-5-5';
}

export type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';
export const EFFORTS: readonly Effort[] = ['low', 'medium', 'high', 'xhigh', 'max'];

/** Gemini's `thinkingLevel` as Claude's effort: one to one; `off` is `low` (the reasoning of these models does not turn off). */
export const effortOf = (t: Thinking | undefined): Effort => (t === 'medium' || t === 'high' ? t : 'low');

/** A JSON Schema as structured output wants it. */
export type OutputSchema = Record<string, unknown>;

/**
 * The Council's schema as structured output: the types in lower case, `additionalProperties: false` on every object (the API wants it), `required`
 * only for properties the schema has, `nullable` as a choice with `null`. Undefined where an object has no properties: structured output would hold
 * it to `{}`, so that call goes with the schema in the prompt.
 */
export function outputSchema(s: Schema): OutputSchema | undefined {
  const type = String(s?.type ?? 'STRING').toLowerCase();
  const out: OutputSchema = { type };
  if (typeof s.description === 'string' && s.description) out.description = s.description;
  if (Array.isArray(s.enum)) out.enum = [...s.enum];
  if (type === 'object') {
    const props = s.properties && typeof s.properties === 'object' ? Object.entries(s.properties) : [];
    if (!props.length) return undefined;
    const properties: Record<string, OutputSchema> = {};
    for (const [k, v] of props) {
      const inner = outputSchema(v);
      if (!inner) return undefined;
      properties[k] = inner;
    }
    out.properties = properties;
    out.additionalProperties = false;
    const required = Array.isArray(s.required) ? s.required.filter((k) => Object.prototype.hasOwnProperty.call(properties, k)) : [];
    if (required.length) out.required = required;
  }
  if (type === 'array' && s.items) {
    const items = outputSchema(s.items);
    if (!items) return undefined;
    out.items = items;
  }
  return s.nullable ? { anyOf: [out, { type: 'null' }] } : out;
}

/** What a call asks when its schema goes in the prompt (the subscriptions' CLI says the same, `promptWithSchema`). */
export function schemaInPrompt(prompt: string, schema: Schema): string {
  return `${prompt}\n\nAnswer only with a valid JSON value that follows this JSON Schema (no introduction, no comments, only the JSON):\n${JSON.stringify(toJsonSchema(schema))}`;
}

export interface ImageBlock {
  type: 'image';
  source: { type: 'base64'; media_type: string; data: string };
}

/** The image types the API reads. */
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const;

/** An image of the Artist's (a data URL of today) as a block of the Messages API. */
export function imageBlock(dataUrl: string): ImageBlock {
  const m = typeof dataUrl === 'string' ? /^data:(image\/[\w.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl) : null;
  if (!m || !(IMAGE_TYPES as readonly string[]).includes(m[1])) throw new Error('immagine non in formato data URL png, jpeg, webp o gif');
  return { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } };
}

/**
 * The body of a call, as it goes to `/v1/messages`: the system first, in parts with the marks of the cache (a stable prefix), the photos and the
 * prompt after it, the effort and, where it fits, the schema as structured output; the most tokens of the model. Nothing else: the gate makes it
 * again field by field.
 */
export function anthropicBody(call: TextCall, model: string, opts: { thinking?: Thinking; effort?: Effort; structured?: boolean } = {}): Record<string, unknown> {
  const images = (call.images ?? []).map(imageBlock);
  const format = call.schema && opts.structured !== false ? outputSchema(call.schema) : undefined;
  const prompt = call.schema && !format ? schemaInPrompt(call.prompt, call.schema) : call.prompt;
  const system: SystemPart[] | undefined = call.system?.trim() ? systemParts(call.system, call.cacheBreaks) : undefined;
  const maxTokens = clampMaxOutputTokens(call.maxOutputTokens, ANTHROPIC_MODELS[model]?.maxTokens ?? 16_000);
  return {
    model,
    max_tokens: maxTokens,
    ...(system ? { system } : {}),
    messages: [{ role: 'user', content: [...images, { type: 'text', text: prompt.trim() ? prompt : '…' }] }],
    output_config: { effort: opts.effort ?? effortOf(call.thinking ?? opts.thinking), ...(format ? { format: { type: 'json_schema', schema: format } } : {}) },
  };
}

const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);

/**
 * The tokens and the dollars of an answer, from its `usage`: the prompt is the part not cached, the part written to the cache (five minutes or an
 * hour) and the part read from it; the output has the reasoning in it (the API does not say it apart). The dollars at Anthropic's list.
 */
export function messageTokens(model: string, usage: unknown): Pick<CallRecord, 'prompt' | 'cached' | 'written' | 'output' | 'thoughts'> & { usd?: number } {
  const u = usage && typeof usage === 'object' ? (usage as Record<string, any>) : {};
  const input = count(u.input_tokens);
  const written = count(u.cache_creation_input_tokens);
  const read = count(u.cache_read_input_tokens);
  const hour = Math.min(written, count(u.cache_creation?.ephemeral_1h_input_tokens));
  const output = count(u.output_tokens);
  const usd = anthropicCost(model, { input, written5m: written - hour, written1h: hour, read, output });
  return { prompt: input + written + read, cached: read, ...(written ? { written } : {}), output, thoughts: 0, ...(usd !== undefined ? { usd } : {}) };
}

/** The text of an answer, or why there is none: an error in the body, a refusal of the model's. */
export function messageText(j: any): { text: string; stop?: string } | { error: string; status: number } {
  if (j?.type === 'error' || (j?.error && !j?.content)) return { status: 502, error: short(String(j?.error?.message ?? 'errore del fornitore')) };
  if (j?.stop_reason === 'refusal') return { status: 422, error: `il modello ha rifiutato (${short(String(j?.stop_details?.category ?? 'senza categoria'))})` };
  const blocks: any[] = Array.isArray(j?.content) ? j.content : [];
  const text = blocks.map((b) => (b?.type === 'text' && typeof b.text === 'string' ? b.text : '')).join('');
  return { text, ...(typeof j?.stop_reason === 'string' ? { stop: j.stop_reason } : {}) };
}

const short = (s: string): string => s.replace(/\s+/g, ' ').slice(0, 200);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const RETRIES = 3;
/** 429, the server's errors and 529 (overloaded): try again. Not 408 (it may have been billed). */
const tryAgain = (status: number) => status === 429 || status >= 500;
/** A 400 that says the schema of the structured output is not taken: asked again with the schema in the prompt. */
const schemaRefused = (status: number, message: string) => status === 400 && /schema|output_config|format|grammar/i.test(message);
/** What Anthropic says of an account without credit (a 400): nothing more on this key. */
const noCredit = (message: string) => /credit balance|billing|insufficient/i.test(message);

function refused(what: string, status: number, message: string): Error {
  if (status === 402) return Object.assign(new BudgetError('il tetto di spesa di Anthropic'), { status });
  if (status === 400 && noCredit(message)) return Object.assign(new BudgetError('il credito della chiave di Anthropic'), { status });
  if (status === 401) return Object.assign(new Error(`${what}: chiave di Anthropic non valida o revocata`), { status });
  return Object.assign(new Error(`${what}: ${status} ${message}`), { status });
}

/** What a failed request becomes in the usage log: never repeated, it may have been billed. */
function unanswered(e: unknown): { failed: 'timeout' | 'errore'; message: string } {
  const timeout = /abort|timeout/i.test(`${(e as Error)?.name} ${(e as Error)?.message}`);
  return { failed: timeout ? 'timeout' : 'errore', message: timeout ? 'tempo scaduto' : (e as Error)?.message ?? 'rete' };
}

/** The least a call of Claude waits for its answer (ms): a program of the structures' Sculptor runs to thirty thousand tokens. */
export const MIN_TIMEOUT = 600_000;

export interface AnthropicOptions {
  /** The base: the gate in the game (`/api/anthropic`), `anthropic:` over a world's channel, anything with a `fetchImpl` that adds the key in a script. */
  endpoint?: string;
  textModel: string;
  limits: Limits;
  fetchImpl?: typeof fetch;
  /** Default reasoning (`low`). */
  thinking?: Thinking;
  /** Milliseconds before a request is given up, at least MIN_TIMEOUT; it is then not repeated. */
  timeout?: number;
  /** Whether who hosts allows Fable (the gate says it): without, a call for Fable is answered by Opus. */
  fable?: boolean;
  /** Every call on this model, whatever it asks (`npm run genera` on the direct route: `--modello`). */
  only?: string;
  /** Every call at this effort, whatever its reasoning (`npm run genera`: `--sforzo`). */
  effort?: Effort;
}

/** The models that write, on Anthropic's API: the same AiModels as GeminiAiModels, the same calls, the same text back. */
export class AnthropicAiModels implements AiModels {
  readonly name = 'anthropic';
  readonly modelsRoute: AiRoute = 'anthropic';
  readonly usage = emptyUsage();
  limits: Limits;
  onCall?: (r: CallRecord) => void;
  private textGate = new Semaphore(4);
  private endpoint: string;
  private fetchImpl: typeof fetch;
  /** The tasks whose schema the API did not take: they go with the schema in the prompt. */
  private unstructured = new Set<string>();

  get textModel(): string {
    return this.opts.textModel;
  }
  set textModel(m: string) {
    this.opts.textModel = m;
  }

  constructor(private opts: AnthropicOptions) {
    this.limits = opts.limits;
    this.endpoint = opts.endpoint ?? '/api/anthropic';
    this.fetchImpl = opts.fetchImpl ?? ((...a) => fetch(...a));
  }

  /** What the gate of this machine says: whether it has a key, whether Fable, whether who hosts wants the direct route even beside Google's key. */
  static async status(endpoint = '/api/anthropic'): Promise<{ available: boolean; fable: boolean; preferred: boolean }> {
    try {
      const r = await fetch(`${endpoint}/status`);
      const j = r.ok ? await r.json() : {};
      return { available: j?.available === true, fable: j?.fable === true, preferred: j?.preferred === true };
    } catch {
      return { available: false, fable: false, preferred: false };
    }
  }

  /** The model a call goes to (`claudeFor`, or `only`). */
  modelOf(call: Pick<TextCall, 'model'>): string {
    return this.opts.only && isClaude(this.opts.only) ? this.opts.only : claudeFor(call.model ?? this.opts.textModel, this.opts.fable === true);
  }

  async text(call: TextCall): Promise<string> {
    const model = this.modelOf(call);
    if (this.usage.text >= this.limits.text) throw new BudgetError('il testo');
    this.usage.text++;
    return this.textGate.run(async () => {
      const thinking = this.opts.thinking ?? 'low';
      const firstBody = anthropicBody(call, model, { thinking, effort: this.opts.effort, structured: !this.unstructured.has(call.task) });
      const maxTokens = firstBody.max_tokens as number;
      let j = await this.post(model, JSON.stringify(firstBody), call, true);
      if (j === SCHEMA_REFUSED) {
        this.unstructured.add(call.task);
        j = await this.post(model, JSON.stringify(anthropicBody(call, model, { thinking, effort: this.opts.effort, structured: false })), call, false);
      }
      const a = messageText(j);
      if ('error' in a) throw Object.assign(new Error(`Anthropic ${model}: ${a.status} ${a.error} (non ripetuta)`), { status: a.status });
      if (a.stop === 'max_tokens') {
        this.usage.failures++;
        throw new TruncatedAnswer(call.task, model, maxTokens);
      }
      if (!a.text) throw new Error(`risposta vuota (${a.stop ?? 'sconosciuto'})`);
      return a.text;
    });
  }

  private async post(model: string, body: string, call: TextCall, structured: boolean): Promise<any> {
    const report = (j: any, extra: Partial<CallRecord> = {}) => {
      const r: CallRecord = { model, agent: call.agent, task: call.task, ...messageTokens(model, j?.usage), ...(call.chi ? { who: call.chi } : {}), ...(call.specialty ? { specialty: call.specialty } : {}), ...extra };
      this.usage.inputTokens += r.prompt;
      this.usage.cachedTokens += r.cached;
      this.usage.outputTokens += r.output;
      this.onCall?.(r);
      call.onRecord?.(r);
    };
    let last: Error | undefined;
    let retries = 0;
    const route = taskRoute(call.task, call.specialty);
    const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(route ? { [TASK_HEADER]: route } : {}) };
    for (let attempt = 0; attempt <= RETRIES; attempt++) {
      let r: Response;
      try {
        r = await this.fetchImpl(`${this.endpoint}/v1/messages`, {
          method: 'POST',
          headers,
          body,
          signal: AbortSignal.timeout(Math.max(this.opts.timeout ?? 0, MIN_TIMEOUT)),
        });
      } catch (e) {
        const u = unanswered(e);
        this.usage.failures++;
        if (u.failed === 'timeout') this.usage.timeouts++;
        report(undefined, { failed: u.failed, retries });
        throw new Error(`Anthropic ${model}: ${u.message} (non ripetuta)`);
      }
      const j: any = await r.json().catch(() => ({}));
      if (r.ok) {
        const broken = 'error' in messageText(j);
        if (broken) this.usage.failures++;
        report(j, { retries, ...(broken ? { failed: 'errore' as const } : {}) });
        return j;
      }
      const message = short(typeof j?.error?.message === 'string' ? j.error.message : r.statusText);
      if (structured && schemaRefused(r.status, message)) return SCHEMA_REFUSED;
      last = refused(`Anthropic ${model}`, r.status, message);
      if (!tryAgain(r.status)) break;
      if (attempt < RETRIES) {
        retries++;
        this.usage.retries++;
        await sleep(retryWait(r, attempt, 1000));
      }
    }
    this.usage.failures++;
    throw last ?? new Error(`Anthropic ${model}: nessuna risposta`);
  }
}

const SCHEMA_REFUSED = Symbol('schema non accettato');

/**
 * The world's models with Claude on the direct route (T585): a call for a model of the direct route's list goes to Anthropic, the others to the
 * models of before (Google's key, or OpenRouter). What the kernel reads of the models is the base's; the route says Claude is reachable.
 */
export class ClaudeRoutedAiModels implements AiModels {
  readonly modelsRoute: AiRoute = 'anthropic';
  private allowed: Set<string>;

  constructor(
    readonly base: AiModels,
    readonly claude: AnthropicAiModels,
    fable = false,
  ) {
    this.allowed = new Set(claudeModels(fable));
  }

  get name(): string {
    return this.base.name;
  }
  /** The two routes' counts, summed. */
  get usage(): Usage {
    const a = this.base.usage;
    const b = this.claude.usage;
    return Object.fromEntries(Object.keys(a).map((k) => [k, a[k as keyof Usage] + b[k as keyof Usage]])) as unknown as Usage;
  }
  get limits(): Limits {
    return this.base.limits;
  }
  set limits(l: Limits) {
    this.base.limits = l;
    this.claude.limits = l;
  }
  get textModel(): string | undefined {
    return this.base.textModel;
  }
  set textModel(m: string | undefined) {
    this.base.textModel = m;
  }
  get world(): string | undefined {
    return this.base.world;
  }
  get onCall(): ((r: CallRecord) => void) | undefined {
    return this.base.onCall;
  }
  set onCall(f: ((r: CallRecord) => void) | undefined) {
    this.base.onCall = f;
    this.claude.onCall = f;
  }

  /**
   * Whether a call goes to Anthropic: its model is one of the direct route's that the gate lets through; Fable where it does not, only to
   * OpenRouter if the others are OpenRouter's, else here, where Opus answers it (`claudeFor`): Google has no Claude.
   */
  direct(call: Pick<TextCall, 'model'>): boolean {
    const m = call.model ?? this.base.textModel;
    return typeof m === 'string' && (this.allowed.has(m) || (isClaude(m) && this.base.name !== 'openrouter'));
  }

  text(call: TextCall): Promise<string> {
    return this.direct(call) ? this.claude.text(call) : this.base.text(call);
  }

  /** The model that answers a call (T788): Claude's on the direct route, else the base's own. */
  modelOf(call: Pick<TextCall, 'model'>): string {
    return this.direct(call) ? this.claude.modelOf(call) : (this.base.modelOf?.(call) ?? call.model ?? this.base.textModel ?? '');
  }

  /** Free text nobody sent themselves (T786): never on the direct route (Anthropic keeps what it reads for a while); else as the other models say. */
  keepsNothing(call: Pick<TextCall, 'agent' | 'task' | 'model'>): boolean {
    return !this.direct(call) && this.base.keepsNothing?.(call) === true;
  }
}

/**
 * The models with the direct route where it is chosen (T585, ADR-0291): with a key of Anthropic's, and without Google's key or where who hosts says
 * so (`preferred`). With other models of the world (Google's, OpenRouter) Claude's calls only go there; without, every call (`claudeFor`).
 * `base` undefined: no other route. Otherwise the models as they were.
 */
export function withClaude(base: AiModels | undefined, claude: AnthropicAiModels | undefined, o: { google: boolean; preferred: boolean; fable: boolean }): AiModels | undefined {
  if (!claude || (o.google && !o.preferred)) return base;
  return base ? new ClaudeRoutedAiModels(base, claude, o.fable) : claude;
}
