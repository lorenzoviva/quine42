// The only place that spends ANTHROPIC_API_KEY for the game (T585, ADR-0291), as GeminiGate spends Google's (ADR-0099): models on a list (Opus 5.5,
// Sonnet 5.5, Haiku 5.5; Fable only where who hosts said so, ANTHROPIC_FABLE), the body made again field by field (no tools, no servers of
// tools, no speed, no tier, no metadata: what a call of the Council has and nothing else), the ceiling of an answer's tokens written again, a
// daily cap in dollars (ANTHROPIC_TETTO_GIORNALIERO, the spending in `universes/.anthropic-spend.json`). Two doors, as Google's: the route
// /api/anthropic for the kernel in the browser of whoever plays alone on this machine (loopback only, same origin; never on the production server),
// and `direct()`, for the multiplayer worlds, which ask over their channel (ADR-0110), and for the commands of this machine (`npm run genera`).
// Upstream every call streams (`stream: true`): a long answer (the structures' Sculptor writes up to thirty thousand tokens) keeps the connection
// alive and is put together here into the one message the adapter reads, which never sees the stream. The key never reaches a client, a world,
// a log or the bundle: the subscriptions' queue reads it too (`--api`, ADR-0262), only for the CLI's child.

import fs from 'node:fs';
import path from 'node:path';
import type { Connect, Plugin } from 'vite';
import type { ServerResponse } from 'node:http';
import { accessRefusal, MAX_BODY, readBody, STATUS_CAP, TooLarge } from './geminiProxy';
import { isJson } from './access';
import { anthropicCost } from '../src/kernel/ai/prices';
import { clampMaxOutputTokens } from '../src/kernel/ai/models';
import { maxOutputTokensFor } from '../src/kernel/coefficients';
import { TASK_HEADER } from '../src/kernel/ai/compatible';
import { ANTHROPIC_API, ANTHROPIC_MODELS, ANTHROPIC_VERSION, EFFORTS, IMAGE_TYPES, isClaude, messageTokens } from '../src/kernel/ai/anthropic';

/** USD a day, unless `.env` says otherwise (ANTHROPIC_TETTO_GIORNALIERO). */
export const DEFAULT_ANTHROPIC_CAP = 10;
/** The most messages a call carries (the Council's are one), the most parts in one, the most marks of the cache (the API takes four). */
const MAX_MESSAGES = 8;
const MAX_PARTS = 16;
const MAX_MARKS = 4;
const MESSAGES_PATH = /\/v1\/messages$/;

/** The id of a workspace, for a key of none (`ANTHROPIC_WORKSPACE_ID`, as the queue's `--api`, ADR-0262). */
export const WORKSPACE_RE = /^[A-Za-z0-9_-]{1,128}$/;

export interface AnthropicGateOptions {
  apiKey?: string;
  /** The workspace the calls go to, for a key of none (header `anthropic-workspace-id`). */
  workspace?: string;
  /** USD a day; a value that is not a number ≥ 0 means the default. */
  dailyCap?: number | string;
  /** Whether Fable may be asked (ANTHROPIC_FABLE): its price is two and a half times Opus's. */
  fable?: boolean;
  /** Whether who hosts wants Claude's calls here even with Google's key (QUINE_ANTHROPIC=sempre). */
  preferred?: boolean;
  /** The file that keeps the day's spending across restarts; without, it stays in memory. */
  ledgerFile?: string;
  fetchImpl?: typeof fetch;
  /** The day (ISO), in tests. */
  today?: () => string;
}

/** What a gate is made of, read from `.env`: the key, the cap, Fable, the preference. */
export function anthropicSettings(env: Record<string, string | undefined>): Pick<AnthropicGateOptions, 'apiKey' | 'workspace' | 'dailyCap' | 'fable' | 'preferred'> {
  const workspace = env.ANTHROPIC_WORKSPACE_ID?.trim();
  return {
    apiKey: env.ANTHROPIC_API_KEY || undefined,
    ...(workspace && WORKSPACE_RE.test(workspace) ? { workspace } : {}),
    dailyCap: env.ANTHROPIC_TETTO_GIORNALIERO,
    fable: /^(1|si|sì|true)$/i.test(env.ANTHROPIC_FABLE ?? ''),
    preferred: (env.QUINE_ANTHROPIC ?? '').trim().toLowerCase() === 'sempre',
  };
}

export interface AnthropicAnswer {
  status: number;
  text: string;
}

const refusal = (status: number, message: string): AnthropicAnswer => ({ status, text: JSON.stringify({ type: 'error', error: { type: 'gate', message } }) });

type Mark = { type: 'ephemeral' };
type Rebuilt = { model: string; maxTokens: number; body: Record<string, unknown> } | { error: string; status: number };

/** A mark of the cache as it was asked: only `ephemeral`, five minutes (an hour costs twice the input: never asked by the game). */
function markOf(v: unknown, marks: { n: number }): Mark | undefined | false {
  if (v === undefined) return undefined;
  if (!v || typeof v !== 'object' || (v as Record<string, unknown>).type !== 'ephemeral' || Object.keys(v).length !== 1) return false;
  return ++marks.n > MAX_MARKS ? false : { type: 'ephemeral' };
}

/** A text part, made again: its text and its mark, nothing else. */
function textPart(p: Record<string, unknown>, marks: { n: number }): Record<string, unknown> | undefined {
  if (typeof p.text !== 'string' || !p.text) return undefined;
  const mark = markOf(p.cache_control, marks);
  if (mark === false) return undefined;
  return { type: 'text', text: p.text, ...(mark ? { cache_control: mark } : {}) };
}

/** An image part, made again: base64 of a type the API reads. */
function imagePart(p: Record<string, unknown>): Record<string, unknown> | undefined {
  const s = p.source && typeof p.source === 'object' ? (p.source as Record<string, unknown>) : undefined;
  if (!s || s.type !== 'base64' || typeof s.media_type !== 'string' || !(IMAGE_TYPES as readonly string[]).includes(s.media_type)) return undefined;
  if (typeof s.data !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(s.data)) return undefined;
  return { type: 'image', source: { type: 'base64', media_type: s.media_type, data: s.data } };
}

/**
 * The body as it goes to Anthropic, made again from what arrived: a model of the list (Fable only if allowed), the system in text parts, messages of
 * text and images, the most tokens (never above the model's on the list), the effort and the schema of the structured output. Anything else
 * (tools, `mcp_servers`, `speed`, `service_tier`, `metadata`, `thinking`, sampling, `stream`) is dropped.
 */
export function messagesRequest(body: string, fable = false, task?: string): Rebuilt {
  let j: unknown;
  try {
    j = JSON.parse(body);
  } catch {
    return { status: 400, error: 'non è JSON' };
  }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return { status: 400, error: 'non è una richiesta' };
  const r = j as Record<string, unknown>;
  if (!isClaude(r.model as string) || (ANTHROPIC_MODELS[r.model as string].fable && !fable)) return { status: 403, error: 'modello non ammesso' };
  const model = r.model as string;
  const most = task !== undefined ? Math.min(ANTHROPIC_MODELS[model].maxTokens, maxOutputTokensFor(task)) : ANTHROPIC_MODELS[model].maxTokens;
  const maxTokens = clampMaxOutputTokens(r.max_tokens, most);
  const marks = { n: 0 };
  const out: Record<string, unknown> = { model, max_tokens: maxTokens };
  if (r.system !== undefined) {
    if (typeof r.system === 'string') out.system = r.system;
    else if (Array.isArray(r.system) && r.system.length && r.system.length <= MAX_PARTS) {
      const parts = r.system.map((p) => (p && typeof p === 'object' && (p as Record<string, unknown>).type === 'text' ? textPart(p as Record<string, unknown>, marks) : undefined));
      if (parts.some((p) => !p)) return { status: 400, error: 'istruzioni di sistema non ammesse' };
      out.system = parts;
    } else return { status: 400, error: 'istruzioni di sistema non ammesse' };
  }
  if (!Array.isArray(r.messages) || !r.messages.length || r.messages.length > MAX_MESSAGES) return { status: 400, error: 'messaggi mancanti o troppi' };
  const messages: unknown[] = [];
  for (const m of r.messages) {
    const msg = m && typeof m === 'object' ? (m as Record<string, unknown>) : undefined;
    if (!msg || (msg.role !== 'user' && msg.role !== 'assistant')) return { status: 400, error: 'messaggio non ammesso' };
    if (typeof msg.content === 'string' && msg.content) {
      messages.push({ role: msg.role, content: msg.content });
      continue;
    }
    if (!Array.isArray(msg.content) || !msg.content.length || msg.content.length > MAX_PARTS) return { status: 400, error: 'messaggio non ammesso' };
    const content = msg.content.map((p) => {
      const part = p && typeof p === 'object' ? (p as Record<string, unknown>) : undefined;
      if (part?.type === 'text') return textPart(part, marks);
      if (part?.type === 'image' && msg.role === 'user') return imagePart(part);
      return undefined;
    });
    if (content.some((p) => !p)) return { status: 400, error: 'parte del messaggio non ammessa' };
    messages.push({ role: msg.role, content });
  }
  if (messages[0] && (messages[0] as { role: string }).role !== 'user') return { status: 400, error: 'il primo messaggio è del giocatore' };
  out.messages = messages;
  const oc = r.output_config;
  if (oc !== undefined) {
    if (!oc || typeof oc !== 'object' || Array.isArray(oc)) return { status: 400, error: 'output_config non ammesso' };
    const o = oc as Record<string, unknown>;
    const config: Record<string, unknown> = {};
    if (o.effort !== undefined) {
      if (typeof o.effort !== 'string' || !(EFFORTS as readonly string[]).includes(o.effort)) return { status: 400, error: 'sforzo non ammesso' };
      config.effort = o.effort;
    }
    if (o.format !== undefined) {
      const f = o.format && typeof o.format === 'object' ? (o.format as Record<string, unknown>) : undefined;
      if (!f || f.type !== 'json_schema' || !f.schema || typeof f.schema !== 'object' || Array.isArray(f.schema)) return { status: 400, error: 'formato non ammesso' };
      config.format = { type: 'json_schema', schema: f.schema };
    }
    if (Object.keys(config).length) out.output_config = config;
  }
  return { model, maxTokens, body: out };
}

/**
 * The events of a streamed answer (`text/event-stream`) put together into the message the API would have given without the stream: its text parts
 * (the reasoning, which the game never reads, is left out), why it stopped, its usage. An `error` event, or no message, says so.
 */
export function assembleStream(raw: string): { message: Record<string, any> } | { error: Record<string, any>; status: number } {
  let msg: Record<string, any> | undefined;
  const blocks: Array<Record<string, any> | undefined> = [];
  for (const chunk of raw.split(/\r?\n\r?\n/)) {
    const data = chunk
      .split(/\r?\n/)
      .filter((l) => l.startsWith('data:'))
      .map((l) => l.slice(5).trimStart())
      .join('\n');
    if (!data) continue;
    let e: any;
    try {
      e = JSON.parse(data);
    } catch {
      continue;
    }
    if (e?.type === 'error') return { status: e?.error?.type === 'overloaded_error' ? 529 : 500, error: e };
    if (e?.type === 'message_start' && e.message && typeof e.message === 'object') msg = { ...e.message, content: [], usage: { ...(e.message.usage ?? {}) } };
    else if (e?.type === 'content_block_start' && Number.isInteger(e.index)) blocks[e.index] = e.content_block?.type === 'text' ? { type: 'text', text: String(e.content_block.text ?? '') } : undefined;
    else if (e?.type === 'content_block_delta' && Number.isInteger(e.index) && e.delta?.type === 'text_delta' && blocks[e.index]) blocks[e.index]!.text += String(e.delta.text ?? '');
    else if (e?.type === 'message_delta' && msg) {
      if (typeof e.delta?.stop_reason === 'string') msg.stop_reason = e.delta.stop_reason;
      if (e.delta?.stop_details) msg.stop_details = e.delta.stop_details;
      if (e.usage && typeof e.usage === 'object') Object.assign(msg.usage, e.usage);
    }
  }
  if (!msg) return { status: 502, error: { type: 'error', error: { type: 'api_error', message: 'risposta senza messaggio' } } };
  msg.content = blocks.filter((b): b is Record<string, any> => !!b);
  return { message: msg };
}

export class AnthropicGate {
  private spent = 0;
  private held = 0;
  private day = '';
  private readonly cap: number;
  private readonly fetchImpl: typeof fetch;
  private readonly today: () => string;
  private warnedKey = false;

  constructor(private opts: AnthropicGateOptions) {
    const cap = opts.dailyCap === undefined || opts.dailyCap === '' ? NaN : Number(opts.dailyCap);
    this.cap = Number.isFinite(cap) && cap >= 0 ? cap : DEFAULT_ANTHROPIC_CAP;
    this.fetchImpl = opts.fetchImpl ?? ((...a) => fetch(...a));
    this.today = opts.today ?? (() => new Date().toISOString().slice(0, 10));
    this.restore();
  }

  get available(): boolean {
    return !!this.opts.apiKey;
  }

  /** Whether Fable may be asked here. */
  get fable(): boolean {
    return this.opts.fable === true;
  }

  /** Whether who hosts wants Claude's calls here even with Google's key. */
  get preferred(): boolean {
    return this.opts.preferred === true;
  }

  /** USD a day. */
  get dailyCap(): number {
    return this.cap;
  }

  /** USD spent today, what is in flight excluded. */
  spentToday(): number {
    this.roll();
    return this.spent;
  }

  /**
   * One call to Anthropic. A refusal is an answer; a failed connection throws, so that each door says it in its own way. What fails with no answer
   * stays counted as what it held: it may have been generated and billed anyway.
   */
  async forward(body: string, signal?: AbortSignal | null, task?: string): Promise<AnthropicAnswer> {
    if (!this.opts.apiKey) return refusal(503, 'ANTHROPIC_API_KEY mancante in .env');
    if (Buffer.byteLength(body) > MAX_BODY) return refusal(413, 'richiesta troppo grande');
    const req = messagesRequest(body, this.fable, task);
    if ('error' in req) return refusal(req.status, req.error);
    this.roll();
    const day = this.day;
    const clean = JSON.stringify({ ...req.body, stream: true });
    const hold = anthropicCost(req.model, { input: Buffer.byteLength(clean) / 4, output: req.maxTokens }) ?? 0;
    if (this.spent + this.held + hold > this.cap) return refusal(STATUS_CAP, 'tetto di spesa del giorno raggiunto');
    this.held += hold;
    let cost = hold;
    try {
      const upstream = await this.fetchImpl(`${ANTHROPIC_API}/v1/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': this.opts.apiKey, 'anthropic-version': ANTHROPIC_VERSION, ...(this.opts.workspace && WORKSPACE_RE.test(this.opts.workspace) ? { 'anthropic-workspace-id': this.opts.workspace } : {}) },
        body: clean,
        ...(signal ? { signal } : {}),
      });
      const text = await upstream.text();
      if (!upstream.ok) {
        // A refusal is not billed; a key Anthropic does not know is said once, without the key.
        cost = 0;
        if (upstream.status === 401 && !this.warnedKey) {
          this.warnedKey = true;
          console.warn('ANTHROPIC_API_KEY rifiutata da Anthropic: la via diretta non risponde');
        }
        return { status: upstream.status, text };
      }
      const put = assembleStream(text);
      if ('error' in put) return { status: put.status, text: JSON.stringify(put.error) };
      cost = messageTokens(req.model, put.message.usage).usd ?? hold;
      return { status: 200, text: JSON.stringify(put.message) };
    } finally {
      this.held -= hold;
      this.spend(cost, day);
    }
  }

  /** The door of the multiplayer worlds and of this machine's commands: a `fetch` for AnthropicAiModels that goes to Anthropic with no route. Undefined without a key. */
  direct(): typeof fetch | undefined {
    if (!this.available) return undefined;
    return (async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string> | undefined;
      const task = headers?.[TASK_HEADER];
      const r = MESSAGES_PATH.test(String(input)) ? await this.forward(String(init?.body ?? ''), init?.signal, typeof task === 'string' ? task : undefined) : refusal(404, 'endpoint sconosciuto');
      return new Response(r.text, { status: r.status, headers: { 'Content-Type': 'application/json' } });
    }) as typeof fetch;
  }

  private roll(): void {
    const day = this.today();
    if (day !== this.day) {
      this.day = day;
      this.spent = 0;
    }
  }

  private spend(cost: number, day: string): void {
    if (!(cost > 0)) return;
    this.roll();
    if (day !== this.day) return;
    this.spent += cost;
    this.save();
  }

  private restore(): void {
    this.roll();
    const file = this.opts.ledgerFile;
    if (!file) return;
    try {
      const j = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (j.day === this.day && Number.isFinite(j.spent) && j.spent > 0) this.spent = j.spent;
    } catch {
      /* never saved: nothing spent yet */
    }
  }

  private save(): void {
    const file = this.opts.ledgerFile;
    if (!file) return;
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify({ day: this.day, spent: this.spent }));
    } catch (e) {
      console.warn(`spesa di Anthropic non salvata: ${(e as NodeJS.ErrnoException)?.code ?? 'errore'}`);
    }
  }
}

/** What a multiplayer world gets of the gate (T585): the door over the channel, whether Fable, whether who hosts prefers it. Undefined without a key. */
export interface WorldsAnthropic {
  fetch: typeof fetch;
  fable: boolean;
  preferred: boolean;
}

export function worldsAnthropic(gate: AnthropicGate): WorldsAnthropic | undefined {
  const f = gate.direct();
  return f ? { fetch: f, fable: gate.fable, preferred: gate.preferred } : undefined;
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

/** The route, as a middleware of the development server and of the preview: never of the production server. */
export function anthropicRoute(gate: AnthropicGate): Connect.NextHandleFunction {
  return (req, res, next) => {
    if (!req.url?.startsWith('/api/anthropic')) return next();
    const denied = accessRefusal(req);
    if (denied) return send(res, 403, { error: { message: denied } });
    const route = req.url.split('?')[0];
    if (route === '/api/anthropic/status') return send(res, 200, { available: gate.available, fable: gate.fable, preferred: gate.preferred });
    if (route !== '/api/anthropic/v1/messages' || req.method !== 'POST') return send(res, 404, { error: { message: 'endpoint sconosciuto' } });
    // A form of another site cannot send this type without asking first.
    if (!isJson(req)) return send(res, 415, { error: { message: 'solo JSON' } });
    const task = req.headers[TASK_HEADER];
    readBody(req)
      .then((body) => gate.forward(body, undefined, typeof task === 'string' ? task : undefined))
      .then((answer) => send(res, answer.status, answer.text))
      .catch((e: Error) => {
        if (e instanceof TooLarge) {
          res.setHeader('Connection', 'close');
          req.resume();
          return send(res, 413, { error: { message: 'richiesta troppo grande' } });
        }
        console.warn(`Anthropic non raggiunto: ${e?.name ?? 'errore'}`);
        send(res, 502, { error: { message: 'Anthropic non raggiungibile' } });
      });
  };
}

export function anthropicProxy(gate: AnthropicGate): Plugin {
  const handler = anthropicRoute(gate);
  return {
    name: 'quine-anthropic-proxy',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}
