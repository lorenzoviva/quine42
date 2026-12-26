// The models of the Engineer's bench (T787): Claude on the subscription (the isolated CLI of the queue, ADR-0077, ADR-0106: no tools, no settings,
// the login of the machine), Google with its own key, never OpenRouter; the brake that stops the bench before a call could pass the money it was
// given; and a scripted Engineer that answers without a call, for the proof of the prototype.

import fs from 'node:fs';
import path from 'node:path';
import { GeminiAiModels } from '../../../src/kernel/ai/gemini';
import { emptyUsage, Semaphore, TruncatedAnswer, type AiModels, type Limits, type TextCall } from '../../../src/kernel/ai/models';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import { anthropicCost, priceOf } from '../../../src/kernel/ai/prices';
import { callCost, type CallRecord } from '../../../src/kernel/ai/usage';
import { priceRun } from '../../../tools/abbonamenti/api';
import { runIsolated } from '../../../tools/abbonamenti/servi';

// ------------------------------------------------------------------------------------------------ the brake

export class BrakeError extends Error {}

/**
 * The tokens a call of Google's may answer with, reasoning included: asked of Gemini with every call (`maxOutputTokens`), so the brake knows what a
 * call may cost at most. Without it one answer in fifteen of the Flash models never ended: 65 000 tokens of a text that repeats itself, sixteen
 * times the price of a whole request, or five minutes and no answer. The longest good answer of the bench is half of this.
 */
export const MOST_OUTPUT = 16_000;

/** The most a call may cost, before it is made: its whole prompt at the full price (no cache is promised) and the longest answer. */
export function worstCost(model: string, chars: number, output = MOST_OUTPUT): number {
  const p = priceOf(model);
  if (!p) throw new BrakeError(`nessun prezzo per «${model}»: non si chiama`);
  // Three characters a token is on the safe side for code, JSON and English.
  return ((chars / 3) * p.input + output * p.output) / 1e6;
}

/**
 * The brake: what was spent in every launch of the bench (kept in a file) and what the calls under way may still cost. A call starts only if
 * the ceiling holds it even at its dearest, so the ceiling is never passed; a call that never answered counts as its dearest (it may be billed).
 */
export class Brake {
  private spentUsd = 0;
  private held = 0;
  constructor(
    readonly ceiling: number,
    private readonly file?: string,
  ) {
    if (!(ceiling >= 0)) throw new BrakeError(`tetto non valido: ${ceiling}`);
    if (file && fs.existsSync(file)) {
      const said = Number(JSON.parse(fs.readFileSync(file, 'utf8')).usd);
      // A ledger that does not read stops the bench: what was spent is not known.
      if (!Number.isFinite(said) || said < 0) throw new BrakeError(`il registro della spesa non si legge: ${file}`);
      this.spentUsd = said;
    }
  }

  get spent(): number {
    return this.spentUsd;
  }

  /** Whether a call that may cost this much may start now; if so it is held until `settle`. */
  hold(worst: number): void {
    if (this.spentUsd + this.held + worst > this.ceiling) throw new BrakeError(`freno: speso ${this.spentUsd.toFixed(3)} $ (in corso ${this.held.toFixed(3)} $), la chiamata può costare ${worst.toFixed(3)} $, il tetto è ${this.ceiling} $`);
    this.held += worst;
  }

  settle(worst: number, real: number): void {
    this.held = Math.max(0, this.held - worst);
    this.spentUsd += real;
    if (this.file) {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      fs.writeFileSync(this.file, JSON.stringify({ usd: this.spentUsd }) + '\n');
    }
  }
}

// ------------------------------------------------------------------------------------------------ the real models

/** The subscription has nothing left in its window or its week: the row stops there. */
export class SubscriptionLimit extends Error {
  constructor(
    message: string,
    readonly reset?: Date,
  ) {
    super(message);
  }
}

export interface BenchModelsOptions {
  /** Google's key: without it, a call to a model of Google's is refused. */
  googleKey?: string;
  brake: Brake;
  /** The reasoning of every call, as the game's default (`low`): the same word goes to Gemini and to the CLI's `--effort`. */
  effort?: 'low' | 'medium' | 'high';
  /** Where the calls to Google go (a fake one in the tests). */
  fetchImpl?: typeof fetch;
  /** Calls of the CLI at once. */
  parallel?: number;
  /** The CLI (a fake one in the tests). */
  cmd?: string;
  timeoutMs?: number;
  /**
   * A cold cache for every request of Claude (T788): a word at the head of the system that no call before had, the same in every turn of a
   * request. The CLI keeps its cache an hour and a run next to another reads its head; the game asks for a mechanic now and then, and
   * finds it cold. Without it the calls are as they are.
   */
  cold?: string;
}

/** The head of the system for a cold cache: one line with a word made of the launch and of the request, so that its turns read what the first wrote. */
export function coldHead(cold: string, request: unknown): string {
  let h = 2166136261;
  for (const c of `${cold}\n${typeof request === 'string' ? request : ''}`) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return `Session ${(h >>> 0).toString(36)}.`;
}

/** The body of a call to Gemini with the most tokens it may answer with. */
function capped(body: BodyInit | null | undefined): string {
  const b = JSON.parse(String(body)) as { generationConfig?: Record<string, unknown> };
  return JSON.stringify({ ...b, generationConfig: { ...b.generationConfig, maxOutputTokens: MOST_OUTPUT } });
}

/**
 * The characters a token of the Engineer's system has, as the CLI counted them (T788): 71 698 characters, 27 573 tokens read from the cache
 * at every turn after the first, on Opus 5.6 and on Haiku 5.5 alike. The share of the prompt by characters would not do: the CLI adds the
 * schema and its own frame to the rest, which no character of the call counts.
 */
export const SYSTEM_CHARS_PER_TOKEN = 2.6;

/**
 * Of the tokens a call of the CLI wrote to the cache, those of the system: its tokens by its characters, less what the call read from the
 * cache (the system, written by a turn before), never more than what was written.
 */
export function systemWritten(written: number, read: number, system: number): number {
  return Math.max(0, Math.min(written, Math.round(system / SYSTEM_CHARS_PER_TOKEN) - read));
}

/** Every call of the bench by its model: `claude-…` to the subscription, the rest to Google within the brake. */
export class BenchModels implements AiModels {
  readonly name = 'banco dell’Ingegnere';
  readonly usage = emptyUsage();
  limits: Limits = { text: 10_000 };
  onCall?: (r: CallRecord) => void;
  /** Set at the first limit of the subscription: no other call of that model goes to the CLI. */
  readonly over = new Map<string, SubscriptionLimit>();
  private readonly gate: Semaphore;
  private readonly google?: AiModels;

  constructor(private readonly opts: BenchModelsOptions) {
    this.gate = new Semaphore(opts.parallel ?? 3);
    const key = opts.googleKey;
    if (key)
      this.google = new GeminiAiModels({
        endpoint: 'https://generativelanguage.googleapis.com/v1beta',
        textModel: 'gemini-3.1-flash-lite',
        limits: this.limits,
        thinking: opts.effort ?? 'low',
        timeout: opts.timeoutMs ?? 300_000,
        fetchImpl: (url, init) => (opts.fetchImpl ?? fetch)(url, { ...init, body: capped(init?.body), headers: { ...(init?.headers as Record<string, string>), 'x-goog-api-key': key } }),
      });
  }

  async text(call: TextCall): Promise<string> {
    if (!call.model) throw new Error('il banco chiama solo il modello che la riga dice');
    return call.model.startsWith('claude-') ? this.gate.run(() => this.claude(call, call.model!)) : this.gemini(call, call.model);
  }

  private async gemini(call: TextCall, model: string): Promise<string> {
    if (!this.google) throw new Error('nessuna chiave di Google');
    const worst = worstCost(model, call.system.length + call.prompt.length + JSON.stringify(call.schema ?? {}).length);
    this.opts.brake.hold(worst);
    let paid = 0;
    try {
      return await this.google.text({
        ...call,
        thinking: call.thinking ?? this.opts.effort ?? 'low',
        onRecord: (r) => {
          const usd = callCost(r) ?? worst;
          paid += r.failed && !r.prompt ? worst : usd;
          this.onCall?.(r);
          call.onRecord?.(r);
        },
      });
    } finally {
      this.opts.brake.settle(worst, paid);
    }
  }

  private async claude(call: TextCall, model: string): Promise<string> {
    const over = this.over.get(model);
    if (over) throw over;
    const system = this.opts.cold ? `${coldHead(this.opts.cold, (call.data as { request?: unknown } | undefined)?.request)}\n\n${call.system}` : call.system;
    const run = await runIsolated('claude', { task: call.task, system, prompt: call.prompt, schema: call.schema, ...(call.maxOutputTokens ? { maxOutputTokens: call.maxOutputTokens } : {}) }, { cmd: this.opts.cmd, timeoutMs: this.opts.timeoutMs ?? 15 * 60_000, choice: { model, effort: call.thinking && call.thinking !== 'off' ? call.thinking : (this.opts.effort ?? 'low') } });
    if (run.status === 'limit') {
      const e = new SubscriptionLimit(run.errore ?? 'limite', run.reset);
      this.over.set(model, e);
      throw e;
    }
    const p = priceRun(run.raw, model);
    // What it would cost on Anthropic's API, the subscription pays it and the brake does not count it: at the list, with the head written to
    // the cache of five minutes the game's route asks for (the CLI writes one of an hour, twice the price of the prompt).
    const usd = anthropicCost(model, { input: p.input, written5m: p.written5m + p.written1h, read: p.read, output: p.output }) ?? p.usd ?? p.usdCli ?? 0;
    // The game's routes write to the cache only the system, the stable head of the prompt; the CLI writes the whole prompt. What the record
    // says written is the system alone, less what was read of it: so a request in turns estimates its next call here as it does in the
    // game (T788).
    const prompt = p.input + p.written5m + p.written1h + p.read;
    const written = systemWritten(p.written5m + p.written1h, p.read, system.length);
    const record: CallRecord = { model, agent: call.agent, task: call.task, prompt, cached: p.read, ...(written ? { written } : {}), output: p.output, thoughts: 0, usd, ...(run.status === 'ok' ? {} : { failed: 'errore' as const }) };
    this.onCall?.(record);
    call.onRecord?.(record);
    if (run.truncated) throw new TruncatedAnswer(call.task, model, call.maxOutputTokens ?? MOST_OUTPUT, run.errore);
    // An answer that is no JSON is an answer all the same: who asked reads it and says so, as with any other route of the game.
    const said = (run.raw as { result?: unknown } | undefined)?.result;
    if (run.status === 'error' && /JSON valido/.test(run.errore ?? '') && typeof said === 'string' && said) return said;
    if (run.status !== 'ok') throw new Error(run.errore ?? run.status);
    return run.text!;
  }
}

// ------------------------------------------------------------------------------------------------ the local Engineer

/**
 * An Engineer without a model: a single call gets the answer of the kernel's local models (`mechanic.design`); a loop gets a script of turns
 * around that same answer, that uses every tool once: it reads, writes a function that does not exist, is refused, mends it, runs its cases, hands
 * it in. It proves the prototype and its tools, never how good a loop is.
 */
export class LocalEngineer implements AiModels {
  readonly name = 'locale';
  readonly usage = emptyUsage();
  limits: Limits = { text: 10_000 };
  private readonly mock = new MockAiModels();
  readonly prompts: string[] = [];

  async text(call: TextCall): Promise<string> {
    this.prompts.push(call.prompt);
    const turn = (call.data as { turn?: number } | undefined)?.turn;
    const answer = await this.mock.text(call);
    call.onRecord?.({ model: call.model ?? 'locale', agent: call.agent, task: call.task, prompt: 1000, cached: 0, output: 100, thoughts: 0, usd: 0.01 });
    if (turn === undefined) return answer;
    const good = JSON.parse(answer) as Record<string, unknown> & { logic: string };
    if (turn === 1)
      return JSON.stringify({
        plan: 'I look at a system with a panel and write the first draft.',
        calls: [{ tool: 'read', argument: 'modules/sys.work/logic.lua' }, { tool: 'read', argument: 'world/people.json' }, { tool: 'contract', argument: 'limits' }, { tool: 'validate' }],
        bundle: { ...good, logic: good.logic.replace('local difesa, passo = 0, 1', 'local difesa, passo = 0, 1\n  world.armour_up(user)') },
      });
    if (turn === 2) return JSON.stringify({ plan: 'world.armour_up does not exist: I take it away and try the cases.', calls: [{ tool: 'validate' }, { tool: 'bench' }], bundle: { logic: good.logic } });
    return JSON.stringify({ plan: 'The cases pass: I hand it in.', calls: [{ tool: 'submit' }] });
  }
}
