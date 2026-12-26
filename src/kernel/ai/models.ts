// The model layer: the only place that talks to generative models. Agents (src/kernel/agents)
// build prompts on top of it; the kernel validates whatever comes back.

import type { CallRecord } from './usage';

/** Gemini-style response schema (OpenAPI subset, uppercase types). Mock models ignore it. */
export type Schema = {
  type: 'OBJECT' | 'ARRAY' | 'STRING' | 'NUMBER' | 'INTEGER' | 'BOOLEAN';
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
  enum?: string[];
  description?: string;
  nullable?: boolean;
};

export interface TextCall {
  agent: string;
  /** Stable task name ("chunk.plan", "forge.concept"…): routing for mocks, label for logs. */
  task: string;
  system: string;
  prompt: string;
  schema?: Schema;
  /** Data URLs (image/png, image/jpeg) the model should look at. */
  images?: string[];
  temperature?: number;
  /** Structured context, used by offline models instead of parsing the prompt. */
  data?: unknown;
  /** A model other than the configured text model (the Sculptor and the Artist have their own). */
  model?: string;
  /** Reasoning effort; default the configuration's (`low`). */
  thinking?: Thinking;
  /** Who pays (T36): a wanderer's id, or `comune`. */
  chi?: string;
  /**
   * `system` is a stable prefix worth an explicit cache (T351, ADR-0186: the Actor's), where the model has one: whatever changes
   * from a call to the next goes in `prompt`. The models without caches ignore it.
   */
  cache?: boolean;
  /**
   * Where the stable parts of `system` end, in characters, in order (T468, ADR-0239): the common part of the agent (role, principles,
   * «Lingua», context), then each part of the task's own instructions (the Sculptor's section, the examples). A model that caches only what a
   * request marks (OpenRouter's Anthropic models, `cacheSystem`) puts a mark at each, at most four; what follows the last one (a focus,
   * which changes at every call) is not marked. Without: one mark at the end of `system`, as before. The other models ignore it.
   */
  cacheBreaks?: number[];
  /** The Sculptor's specialty the call is for (T468): the model layer copies it into the usage log (`CallRecord.specialty`). */
  specialty?: string;
  /** Who asked hears what this call cost, as the usage log does (T777: the ceiling of a request to the Engineer). It stays in this process. */
  onRecord?: (r: CallRecord) => void;
  /**
   * The prompt carries free text a wanderer may have written, which no wanderer sent to the Council themselves (T786, ADR-0426: what a
   * module asks): the call may be answered only where nothing of it is kept. The Council makes it only on models that say so
   * (`AiModels.keepsNothing`); OpenRouter's then ask for an endpoint of zero retention (`provider.zdr`).
   */
  freeText?: boolean;
  /** Per-task ceiling on output tokens (thinking included), set by the Council from `CENSUS` and enforced again by every gate. */
  maxOutputTokens?: number;
}

/** Fallback output token ceiling when a task is absent or unnamed on a gate (fits the assistant's 8 192 and caps unlabelled calls). */
export const DEFAULT_MAX_OUTPUT_TOKENS = 8_192;
/** Hard upper ceiling across all tasks and gates (ADR-0437 / T811: 64 000 from real consumptions; each model keeps its own upper bound). */
export const MAX_OUTPUT_TOKENS = 64_000;

/** Clamps a requested output token limit to a positive integer at or below `ceiling` (never above `MAX_OUTPUT_TOKENS`). */
export function clampMaxOutputTokens(asked: unknown, ceiling = DEFAULT_MAX_OUTPUT_TOKENS): number {
  const cap = Number.isInteger(ceiling) && ceiling > 0 ? Math.min(ceiling, MAX_OUTPUT_TOKENS) : DEFAULT_MAX_OUTPUT_TOKENS;
  return typeof asked === 'number' && Number.isInteger(asked) && asked > 0 ? Math.min(asked, cap) : cap;
}

/** The model stopped at its output token ceiling (`MAX_TOKENS` / `length` / `max_tokens`): Council retries once, then records a shortfall. */
export class TruncatedAnswer extends Error {
  constructor(
    readonly task: string,
    readonly model: string,
    readonly limit: number,
    message?: string,
  ) {
    super(message ?? `risposta tagliata al tetto di ${limit} token (${task}, ${model})`);
    this.name = 'TruncatedAnswer';
  }
}

/** Gemini 3 `thinkingLevel`; `off` sends nothing (the model's default). */
export type Thinking = 'low' | 'medium' | 'high' | 'off';

export interface Usage {
  text: number;
  failures: number;
  inputTokens: number;
  outputTokens: number;
  /** Of the input, served from the cache. */
  cachedTokens: number;
  /** Reasoning, billed as output. */
  thoughtTokens: number;
  /** Calls that never got an answer (timeout, network): not repeated, they may have been billed. */
  timeouts: number;
  /** Tries repeated after 429 or a server error. */
  retries: number;
}

export interface Limits {
  text: number;
}

export interface AiModels {
  readonly name: string;
  readonly usage: Usage;
  limits: Limits;
  /** The configured text model, where there is one (T45b: chosen at the Genesis, it changes without a reload). */
  textModel?: string;
  /**
   * The one world these models write, by the title of its bible, if they write only one (T433): the local models write Valmora's. Over a
   * universe with another bible they plan no new place and make no new individual (`Kernel.localModelsAbroad`); undefined, any world.
   */
  world?: string;
  /**
   * The route these models reach, where it is not the name's (T585, ADR-0291): `anthropic` where Claude goes on the direct route to Anthropic
   * (`ClaudeRoutedAiModels`, `AnthropicAiModels`); the kernel reads it in `aiRoute`. Absent: `openrouter` for OpenRouter's, `google` for the rest.
   */
  readonly modelsRoute?: 'google' | 'openrouter' | 'anthropic';
  /**
   * Whether a call that carries such free text (`TextCall.freeText`) would leave these models along a route that keeps nothing of what it
   * reads (rule 9; T786, ADR-0426): OpenRouter's, which asks for zero retention and is refused rather than sent elsewhere, and the local
   * ones, which send nothing anywhere. Absent or false (Google's key, the direct route to Anthropic, a queue): that call is never made.
   */
  keepsNothing?(call: Pick<TextCall, 'agent' | 'task' | 'model'>): boolean;
  /** Every call, with its tokens (the kernel's usage log listens). */
  onCall?: (r: CallRecord) => void;
  /**
   * The model that answers a call, where it is not the one the call names (T788): on the direct route to Anthropic a call for a model of
   * Google's is answered by the Claude of its rank. Absent: the model named, or the text model.
   */
  modelOf?(call: Pick<TextCall, 'model'>): string;
  text(call: TextCall): Promise<string>;
}

export class BudgetError extends Error {
  constructor(kind: string) {
    super(`budget di sessione esaurito per ${kind}`);
  }
}

export const emptyUsage = (): Usage => ({ text: 0, failures: 0, inputTokens: 0, outputTokens: 0, cachedTokens: 0, thoughtTokens: 0, timeouts: 0, retries: 0 });

/** Parses a model's JSON answer, tolerating code fences and leading prose. */
export function parseJson<T>(text: string): T {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
  const body = (fenced ? fenced[1] : text).trim();
  const start = body.search(/[[{]/);
  return JSON.parse(start > 0 ? body.slice(start) : body) as T;
}

export class Semaphore {
  private waiting: Array<() => void> = [];
  constructor(private free: number) {}
  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.free > 0) this.free--;
    else await new Promise<void>((r) => this.waiting.push(r));
    try {
      return await fn();
    } finally {
      const next = this.waiting.shift();
      if (next) next();
      else this.free++;
    }
  }
}
