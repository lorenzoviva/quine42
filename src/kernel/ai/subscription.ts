// Generating with subscriptions (T68, ADR-0077): the slow tasks of the Council (Genesis, Forge, the Sculptor's models,
// the Council's sessions) may run on the CLI subscription of whoever plays locally (Claude Code; not Antigravity, which
// cannot exclude its tools: ADR-0106) instead of the paid API. Which provider for which agent is a table in `universe.json → ai` (`provider` is the default,
// `agenti` the exceptions); every other task stays on the API. Never on the multiplayer server (ADR-0058): the
// subscription is personal, so only `main.ts` in single play and development builds these models.
//
// The request does not go to the CLI from here: `QueueAiModels` puts it in a queue on disk (`/api/coda`, see
// server/subscriptionQueue.ts) that a process using the CLIs serves (T68b); the answer comes back with the same
// schema, and its tokens go to the same usage log (at the price of a subscription, zero dollars).

import { clampMaxOutputTokens, DEFAULT_MAX_OUTPUT_TOKENS, emptyUsage, MAX_OUTPUT_TOKENS, Semaphore, TruncatedAnswer, type Limits, type AiModels, type TextCall } from './models';
import type { CallRecord } from './usage';
import { ANTHROPIC_PRICES } from './prices';
import { internalAgent } from '../internalNames';

/** `api`: Gemini, paid per call. The others: a subscription's CLI, through the queue. */
export type Provider = 'api' | 'claude';
export const PROVIDERS: readonly Provider[] = ['api', 'claude'];
export const SUBSCRIPTIONS: readonly Exclude<Provider, 'api'>[] = ['claude'];

/** The name a subscription's calls have in the usage log (prices.ts prices them at zero). */
export const SUBSCRIPTION_MODEL: Record<Exclude<Provider, 'api'>, string> = { claude: 'abbonamento-claude' };

/**
 * The models of the CLI a request of the queue may name (T411, ADR-0216): the ones of Anthropic's list, never another id. A request that names
 * none goes to the CLI's own (ADR-0077); the deferred generation names one (the regeneration of the models, Opus 5.5).
 */
export const CLI_MODELS: readonly string[] = Object.keys(ANTHROPIC_PRICES);
/** The efforts of the CLI a request may say (`--effort`), never another word. */
export const CLI_EFFORTS: readonly string[] = ['low', 'medium', 'high', 'xhigh', 'max'];
/** A model of the CLI, if it is one of `CLI_MODELS`. */
export const cliModelOf = (m: unknown): string | undefined => (typeof m === 'string' && CLI_MODELS.includes(m) ? m : undefined);
/** The model the CLI says it answered with (T818: its `init`), as the entry of a model may keep it: an id of Claude's, without the mark of its window; undefined, anything else. */
export const answeringModelOf = (m: unknown): string | undefined => (typeof m === 'string' ? /^(claude-[a-z0-9.-]{1,60})(?:\[[a-z0-9]{1,8}\])?$/.exec(m)?.[1] : undefined);
/** An effort of the CLI, if it is one of `CLI_EFFORTS`. */
export const cliEffortOf = (e: unknown): string | undefined => (typeof e === 'string' && CLI_EFFORTS.includes(e) ? e : undefined);

/**
 * The tasks already slow enough that a CLI answering in seconds or minutes changes nothing for whoever plays.
 * The Artist's judgement (`model.judge`) looks at photos: it stays on the API. The Scenografo's interior (`interior.design`, T410) is asked
 * once per type of building, while the bare building is already there: it may wait for the queue. A part of the world (`model.part`,
 * T472) follows the model it is taken from.
 */
const SLOW = [/^genesis\./, /^forge\./, /^model\.(sculpt|resculpt|part)$/, /^council\.session$/, /^mechanic\.design$/, /^interior\.design$/];

export const slowTask = (task: string): boolean => SLOW.some((r) => r.test(task));

export interface Subscriptions {
  /** The provider of every agent the table does not name. */
  provider: Provider;
  /** agent id → provider. */
  agenti: Record<string, Provider>;
}

const isProvider = (v: unknown): v is Provider => typeof v === 'string' && (PROVIDERS as readonly string[]).includes(v);

/** The table of `universe.json → ai`, repaired: unknown providers fall back to the API, nothing else is guessed. */
export function subscriptionsOf(ai: { provider?: unknown; agents?: unknown; agenti?: unknown } | undefined): Subscriptions {
  const agenti: Record<string, Provider> = {};
  // `ai.agents` since the contract 0.4, `ai.agenti` before (T308a).
  const table = ai?.agents ?? ai?.agenti;
  if (table && typeof table === 'object' && !Array.isArray(table))
    // An agent of the contract 0.2 (`narratore`) reads internal (T307b).
    for (const [agent, p] of Object.entries(table as Record<string, unknown>)) if (isProvider(p)) agenti[internalAgent(agent)] = p;
  return { provider: isProvider(ai?.provider) ? ai.provider : 'api', agenti };
}

/** Whether any agent can run on a subscription at all. */
export const usesSubscriptions = (s: Subscriptions): boolean => s.provider !== 'api' || Object.values(s.agenti).some((p) => p !== 'api');

/** Where a call goes: the API unless the task is slow and the table says otherwise. */
export function providerFor(s: Subscriptions, agent: string, task: string): Provider {
  if (!slowTask(task)) return 'api';
  return s.agenti[agent] ?? s.provider;
}

/**
 * The models of the kernel when some agents run on subscriptions: each call to the provider of the table. `usage` and
 * `limits` are the API's (the session budget is for what is paid); the queues count their calls in the same usage log.
 */
export class RoutedAiModels implements AiModels {
  readonly name: string;
  readonly routes: Partial<Record<Provider, AiModels>>;

  constructor(
    readonly api: AiModels,
    readonly table: Subscriptions,
    readonly queues: Partial<Record<Exclude<Provider, 'api'>, AiModels>>,
  ) {
    this.name = api.name;
    this.routes = { ...queues, api };
  }

  get usage() {
    return this.api.usage;
  }
  /** The API's route (T585): Claude on the direct route stays so behind the subscriptions. */
  get modelsRoute() {
    return this.api.modelsRoute;
  }
  get limits(): Limits {
    return this.api.limits;
  }
  set limits(l: Limits) {
    this.api.limits = l;
  }
  get onCall() {
    return this.api.onCall;
  }
  get textModel(): string | undefined {
    return this.api.textModel;
  }
  set textModel(m: string | undefined) {
    if (m && this.api.textModel !== undefined) this.api.textModel = m;
  }
  set onCall(f: ((r: CallRecord) => void) | undefined) {
    for (const m of Object.values(this.routes)) m.onCall = f;
  }

  /** The provider a call would go to (the API when that queue is not there). */
  route(call: Pick<TextCall, 'agent' | 'task'>): Provider {
    const p = providerFor(this.table, call.agent, call.task);
    return this.routes[p] ? p : 'api';
  }

  text(call: TextCall): Promise<string> {
    return this.routes[this.route(call)]!.text(call);
  }

  /** Free text nobody sent themselves (T786): as the models the call would go to say; a queue keeps what it reads, and says nothing. */
  keepsNothing(call: Pick<TextCall, 'agent' | 'task' | 'model'>): boolean {
    return this.routes[this.route(call)]!.keepsNothing?.(call) === true;
  }
}

/** What the queue answers (server/subscriptionQueue.ts). */
export interface QueuedAnswer {
  stato: 'in coda' | 'in corso' | 'fatta' | 'fallita';
  text?: string;
  errore?: string;
  /** True when the CLI hit its output token ceiling (`stop_reason: "max_tokens"`). */
  truncated?: boolean;
  /** The model the CLI answered with (T818), when it says so. */
  model?: string;
  /** The tokens the CLI says it used, when it says so. */
  usage?: { prompt?: number; cached?: number; output?: number; thoughts?: number };
}

export interface QueueOptions {
  provider: Exclude<Provider, 'api'>;
  endpoint?: string;
  fetchImpl?: typeof fetch;
  /** Milliseconds between two looks at the queue (default 500: almost in real time). */
  poll?: number;
  /** Milliseconds before a request is given up (default 15 minutes: a CLI may wait for its turn). */
  timeout?: number;
  /** Requests waiting at once (default 2: the CLI serves them one by one anyway). */
  parallel?: number;
  /**
   * The model of the CLI for the calls that do not name one of `CLI_MODELS` (T411): undefined, the CLI's own (ADR-0077). A call that names a
   * model of the CLI (`claude-opus-5-5`) goes to it whatever this says; one that names an API model (`gemini-…`) goes to this.
   */
  model?: string;
  /** The effort of the CLI for every call (`--effort`, one of `CLI_EFFORTS`); undefined, the CLI's own. */
  effort?: string;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The header that carries the queue's local secret (ADR-0106). Not a simple header: another site's page cannot send it without asking. */
export const QUEUE_SECRET_HEADER = 'x-quine-coda';

/** The secret of each queue, as the page got it from its own server. */
const secrets = new Map<string, Promise<string | undefined>>();

function secretOf(endpoint: string, fetchImpl: typeof fetch): Promise<string | undefined> {
  let s = secrets.get(endpoint);
  if (!s) {
    s = fetchImpl(`${endpoint}/segreto`)
      .then(async (r) => (r.ok ? (await r.json())?.segreto : undefined))
      .then((v) => (typeof v === 'string' ? v : undefined))
      .catch(() => undefined);
    secrets.set(endpoint, s);
  }
  return s;
}

/** A request to the queue with its secret; the secret lives as long as the server: after a restart it is asked again, once. */
async function askQueue(endpoint: string, fetchImpl: typeof fetch, url: string, init: RequestInit = {}): Promise<Response> {
  const send = async () => {
    const secret = await secretOf(endpoint, fetchImpl);
    return fetchImpl(url, { ...init, headers: { ...(init.headers as Record<string, string>), ...(secret ? { [QUEUE_SECRET_HEADER]: secret } : {}) } });
  };
  const first = await send();
  if (first.status !== 403) return first;
  secrets.delete(endpoint);
  return send();
}

export interface QueueItem {
  id: string;
  provider: Exclude<Provider, 'api'>;
  agent: string;
  task: string;
}

export interface QueueState {
  serviti: Array<Exclude<Provider, 'api'>>;
  inCoda: number;
  richieste?: QueueItem[];
  inEsecuzione?: QueueItem[];
}

/** A subscription's CLI, through the queue on disk. A request that is not answered in time is not repeated. */
export class QueueAiModels implements AiModels {
  readonly name: string;
  readonly usage = emptyUsage();
  /** The queue has no budget of its own: the CLI's limits are the subscription's. */
  limits: Limits = { text: Infinity };
  onCall?: (r: CallRecord) => void;
  readonly endpoint: string;
  readonly fetchImpl: typeof fetch;
  private gate: Semaphore;

  constructor(readonly opts: QueueOptions) {
    this.name = opts.provider;
    this.endpoint = opts.endpoint ?? '/api/coda';
    this.fetchImpl = opts.fetchImpl ?? ((...a) => fetch(...a));
    this.gate = new Semaphore(opts.parallel ?? 2);
  }

  /** Whether a process serves the queue for this provider (its heartbeat is recent). */
  static async available(provider: Exclude<Provider, 'api'>, endpoint = '/api/coda', fetchImpl: typeof fetch = (...a) => fetch(...a)): Promise<boolean> {
    try {
      const r = await askQueue(endpoint, fetchImpl, `${endpoint}/stato`);
      const j = r.ok ? await r.json() : undefined;
      return Array.isArray(j?.serviti) && j.serviti.includes(provider);
    } catch {
      return false;
    }
  }

  /** The state of the queue and the requests waiting or running. */
  static async queryState(endpoint = '/api/coda', fetchImpl: typeof fetch = (...a) => fetch(...a)): Promise<QueueState | undefined> {
    try {
      const r = await askQueue(endpoint, fetchImpl, `${endpoint}/stato`);
      const j = r.ok ? await r.json() : undefined;
      if (!j || typeof j !== 'object') return undefined;
      return {
        serviti: Array.isArray(j.serviti) ? j.serviti : [],
        inCoda: typeof j.inCoda === 'number' ? j.inCoda : 0,
        richieste: Array.isArray(j.richieste) ? j.richieste : [],
        inEsecuzione: Array.isArray(j.inEsecuzione) ? j.inEsecuzione : [],
      };
    } catch {
      return undefined;
    }
  }

  text(call: TextCall): Promise<string> {
    this.usage.text++;
    return this.gate.run(async () => {
      const model = SUBSCRIPTION_MODEL[this.opts.provider];
      // The model and the effort of the CLI only when said (T411): a model of the CLI the call names, else the one of this queue; never an API model.
      const cliModel = cliModelOf(call.model) ?? cliModelOf(this.opts.model);
      // Who answers (T818): the model the CLI says, else the one it was told; the log keeps the name of the subscription.
      const report = (u: QueuedAnswer['usage'], extra: Partial<CallRecord> = {}, said?: string) => {
        const by = answeringModelOf(said) ?? cliModel;
        const r: CallRecord = {
          model,
          ...(by ? { by } : {}),
          agent: call.agent,
          task: call.task,
          prompt: u?.prompt ?? 0,
          cached: u?.cached ?? 0,
          output: u?.output ?? 0,
          thoughts: u?.thoughts ?? 0,
          ...(call.chi ? { who: call.chi } : {}),
          ...(call.specialty ? { specialty: call.specialty } : {}),
          ...extra,
        };
        this.usage.inputTokens += r.prompt;
        this.usage.cachedTokens += r.cached;
        this.usage.outputTokens += r.output;
        this.usage.thoughtTokens += r.thoughts;
        this.onCall?.(r);
        call.onRecord?.(r);
      };
      const fail = (why: string, kind: 'timeout' | 'errore' = 'errore'): never => {
        this.usage.failures++;
        if (kind === 'timeout') this.usage.timeouts++;
        report(undefined, { failed: kind });
        throw new Error(`${this.opts.provider}: ${why} (non ripetuta)`);
      };
      // `data` is for the offline models; the rest is the request as the API would get it.
      const effort = cliEffortOf(this.opts.effort);
      const maxOutputTokens = call.maxOutputTokens !== undefined ? clampMaxOutputTokens(call.maxOutputTokens, MAX_OUTPUT_TOKENS) : DEFAULT_MAX_OUTPUT_TOKENS;
      const request = {
        provider: this.opts.provider,
        agent: call.agent,
        task: call.task,
        system: call.system,
        prompt: call.prompt,
        maxOutputTokens,
        ...(call.schema ? { schema: call.schema } : {}),
        ...(call.images?.length ? { images: call.images } : {}),
        ...(call.temperature !== undefined ? { temperature: call.temperature } : {}),
        ...(call.thinking ? { thinking: call.thinking } : {}),
        ...(call.chi ? { chi: call.chi } : {}),
        ...(cliModel ? { model: cliModel } : {}),
        ...(effort ? { effort } : {}),
      };
      let id: string;
      try {
        const r = await askQueue(this.endpoint, this.fetchImpl, this.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || typeof j.id !== 'string') return fail(`la coda non accetta la richiesta (${j.errore ?? r.status})`);
        id = j.id;
      } catch (e) {
        return fail((e as Error).message);
      }
      const until = Date.now() + (this.opts.timeout ?? 15 * 60_000);
      while (Date.now() < until) {
        await sleep(this.opts.poll ?? 500);
        let a: QueuedAnswer;
        try {
          const r = await askQueue(this.endpoint, this.fetchImpl, `${this.endpoint}/${encodeURIComponent(id)}`);
          a = await r.json();
        } catch {
          continue; // the server restarting: the request is still on disk
        }
        if (a.truncated) {
          this.usage.failures++;
          report(a.usage, { failed: 'errore' });
          throw new TruncatedAnswer(call.task, cliModel ?? model, maxOutputTokens, a.errore);
        }
        if (a.stato === 'fatta' && typeof a.text === 'string' && a.text) {
          report(a.usage, {}, a.model);
          return a.text;
        }
        if (a.stato === 'fatta' || a.stato === 'fallita') return fail(a.errore ?? 'risposta vuota');
      }
      // Withdrawn, so the process does not serve it after the game stopped waiting.
      await askQueue(this.endpoint, this.fetchImpl, `${this.endpoint}/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => undefined);
      return fail('tempo scaduto', 'timeout');
    });
  }
}

/**
 * Describes which agents go to which subscription according to the table.
 * Examples:
 *   "abbonamenti: claude (tutti gli agenti)"
 *   "abbonamenti: claude (scultore)"
 *   "abbonamenti: claude (altri agenti), api (scultore)"
 */
export function describeSubscriptions(s: Subscriptions): string {
  if (!usesSubscriptions(s)) return 'nessun abbonamento';
  const parts: string[] = [];
  if (s.provider !== 'api') {
    const exceptions = Object.entries(s.agenti).filter(([, p]) => p !== s.provider);
    if (exceptions.length === 0) {
      parts.push(`${s.provider} (tutti gli agenti)`);
    } else {
      parts.push(`${s.provider} (altri agenti)`);
    }
  }
  const byProv: Record<string, string[]> = {};
  for (const [agent, prov] of Object.entries(s.agenti)) {
    if (prov !== s.provider) {
      if (!byProv[prov]) byProv[prov] = [];
      byProv[prov].push(agent);
    }
  }
  for (const [prov, agents] of Object.entries(byProv)) {
    agents.sort();
    parts.push(`${prov} (${agents.join(', ')})`);
  }
  return `abbonamenti: ${parts.join(', ')}`;
}

/**
 * Short summary of what is waiting or running in the queue.
 * Examples:
 *   "in coda: 0"
 *   "in coda: 1 (scultore: model.sculpt)"
 *   "in coda: 0 · in corso: scultore: model.sculpt"
 */
export function describeQueue(state?: QueueState): string {
  if (!state) return 'coda non disponibile';
  const parts: string[] = [];
  if (state.inCoda > 0) {
    const list = state.richieste?.length ? ` (${state.richieste.map((r) => `${r.agent}: ${r.task}`).join(', ')})` : '';
    parts.push(`in coda: ${state.inCoda}${list}`);
  } else {
    parts.push('in coda: 0');
  }
  if (state.inEsecuzione && state.inEsecuzione.length > 0) {
    parts.push(`in corso: ${state.inEsecuzione.map((r) => `${r.agent}: ${r.task}`).join(', ')}`);
  }
  return parts.join(' · ');
}

/** Multiline detail for tooltip or console. */
export function describeQueueDetails(state?: QueueState): string {
  if (!state) return '';
  const lines: string[] = [];
  if (state.inCoda > 0) {
    lines.push(`Richieste in coda (${state.inCoda}):`);
    for (const r of state.richieste ?? []) {
      lines.push(`  - [${r.provider}] ${r.agent} (${r.task})`);
    }
  } else {
    lines.push('Coda vuota');
  }
  if (state.inEsecuzione && state.inEsecuzione.length > 0) {
    lines.push('In corso:');
    for (const r of state.inEsecuzione) {
      lines.push(`  - [${r.provider}] ${r.agent} (${r.task})`);
    }
  }
  return lines.join('\n');
}
