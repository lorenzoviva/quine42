// The route of the assistant of the MarkovJunior editor (T626, A1 of T521, ADR-0322): `POST /api/assistant`. The browser sends the question and
// the attachments it chose, by name (src/mj/assistant.ts); this server makes the body again from those fields, builds the prompt itself (the core
// of the Sculptor, the trade's section from `specialtyOf`, the editor's section, all from the seed) and sends it with the asker's key.
//
// Who pays (D/T521 1A, study § 3):
// - way A, everywhere and the only one in production: the asker's key of OpenRouter (`OpenRouterGate.forward('chat', body, [who.id])`), with zero
//   retention (`provider.zdr`) and no data collection; never the server's key: without a key of their own, 402 and the link to make one.
// - way B, only alone on this machine (the development server and the preview, `author`): a caller on this machine without a key of their own
//   is answered on the author's keys, Gemini by `GeminiGate`, Claude by `AnthropicGate`, else OpenRouter on the server's key, each with its cap.
// Only with `laboratori` on (404 otherwise, as if it were not there), through `gate`, an account (or, without accounts, this machine), at an
// account's rhythm (rule 8e) beside the per-key one of the gate. What comes back is read field by field (`readAssistantAnswer`): the model's text
// is not trusted, the editor shows it as text and applies nothing without the player. Neither the question nor the answer is kept here.

import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect, Plugin } from 'vite';
import type { AccountSettings } from './account';
import { callerOf, gate, isJson, newSecret } from './access';
import { readBody, TooLarge, type GeminiGate } from './geminiProxy';
import type { AnthropicGate } from './anthropicProxy';
import type { OpenRouterGate } from './openrouterProxy';
import { Rates, type Pace } from './rates';
import { SOLO } from '../src/kernel/wanderers';
import type { FileMap } from '../src/kernel/types';
import type { Schema } from '../src/kernel/ai/models';
import { SCULPTOR_PROMPT, sculptorRole, sculptorSection, sectionPath, SPECIALTIES, specialtyOf, withoutNotes, type SculptorSpecialty } from '../src/kernel/agents/sculptor';
import { imagePart, OPENROUTER_MODELS, openRouterId, reportedCost, systemParts, toJsonSchema } from '../src/kernel/ai/openrouter';
import { isClaude, messageTokens, outputSchema } from '../src/kernel/ai/anthropic';
import { costOf } from '../src/kernel/ai/prices';
import { classOf } from '../src/mj/classes';
import {
  ASSISTANT_ANSWER_SCHEMA,
  ASSISTANT_MAX_BODY,
  ASSISTANT_MAX_TOKENS,
  ASSISTANT_ROUTE,
  assistantPrompt,
  assistantRequest,
  readAssistantAnswer,
  type AssistantAnswer,
  type AssistantRequest,
} from '../src/mj/assistant';

export { ASSISTANT_ROUTE };

/** The editor's section of the Sculptor's prompt, in the seed. */
export const EDITOR_SECTION = 'prompts/agents/sculptor/editor.md';
/** The seed's files the prompt is made of: the core, the sections of the trades, the editor's. */
export const ASSISTANT_PROMPT_FILES: readonly string[] = [SCULPTOR_PROMPT, ...SPECIALTIES.map(sectionPath), EDITOR_SECTION];
/** Questions per account (rule 8e, study § 11.3): a few in a row, then one every ten seconds. */
export const ASSISTANT_PACE: Pace = { burst: 5, perSecond: 1 / 10 };

/** The seed's prompts from the disk (`universe/` under `root`): for the development server and the preview, where the seed is. */
export function seedPromptsFrom(root: string): FileMap {
  const out: FileMap = {};
  for (const p of ASSISTANT_PROMPT_FILES) {
    try {
      out[p] = fs.readFileSync(path.join(root, 'universe', p), 'utf8').replace(/\r\n/g, '\n');
    } catch {
      /* a section the seed does not have: the prompt goes without it */
    }
  }
  return out;
}

/**
 * The system of a question (study § 7): the core of the Sculptor and the section of the trade that sculpts the class and size the editor said
 * (ADR-0239), then the editor's section. From the seed, never from a universe (one may have rewritten its prompts); no principles of the fourth
 * wall: the lab is outside the world. The same for the same trade, so that the providers' caches keep it.
 */
export function assistantSystem(prompts: FileMap, r: Pick<AssistantRequest, 'class' | 'size'>): { system: string; specialty: SculptorSpecialty } {
  const specialty = specialtyOf(classOf(r.class) ?? classOf('object')!, { taglia: r.size });
  const editor = prompts[EDITOR_SECTION];
  const system = [sculptorRole(prompts, specialty), sculptorSection(prompts, specialty), editor ? withoutNotes(editor).trim() : ''].filter(Boolean).join('\n\n');
  return { system, specialty };
}

const SCHEMA = ASSISTANT_ANSWER_SCHEMA as unknown as Schema;

/**
 * The reasoning of Gemini on a question (T631, the paid trial of the study's § 6): low. At the model's default Gemini 3.8 Flash thought ≈ 7 900
 * tokens on a question that asks for edits, the answer stopped at the ceiling (`ASSISTANT_MAX_TOKENS`, which counts the thoughts) and came cut,
 * with no edits; low it answers whole, sooner and for less. Claude answers without reasoning on both ways (none is asked).
 */
export const ASSISTANT_THINKING = 'low';

/**
 * The photo on Google's direct way (way B): at low resolution, ≈ 260 tokens instead of ≈ 1 080 (T631: the barrel 252 against 1 073, the oak 270
 * against 1 080, the forge 256 against 1 089), and the same answers: the photo 3/4 is in flat tints, and the edits come from the code. On
 * OpenRouter the resolution is not chosen (study § 5): there the photo goes at Google's default.
 */
export const ASSISTANT_MEDIA_RESOLUTION = 'MEDIA_RESOLUTION_LOW';

/** The body for OpenRouter's chat: the model's id on its list, the system with the marks of the cache where it caches only what is marked, zero retention. */
export function openRouterAssistantBody(r: AssistantRequest, system: string): string | undefined {
  const id = openRouterId(r.model);
  if (!id) return undefined;
  const text = assistantPrompt(r);
  return JSON.stringify({
    model: id,
    messages: [
      { role: 'system', content: OPENROUTER_MODELS[r.model].cacheSystem ? systemParts(system) : system },
      { role: 'user', content: r.photo ? [{ type: 'text', text }, imagePart(r.photo)] : text },
    ],
    response_format: { type: 'json_schema', json_schema: { name: 'assistant', strict: false, schema: toJsonSchema(SCHEMA) } },
    max_tokens: ASSISTANT_MAX_TOKENS,
    ...(r.model.startsWith('gemini-') ? { reasoning: { effort: ASSISTANT_THINKING, exclude: true } } : {}),
    provider: { zdr: true },
  });
}

/** The body for Google's `generateContent` (way B). */
export function geminiAssistantBody(r: AssistantRequest, system: string): string {
  const photo = r.photo ? /^data:([^;]+);base64,(.*)$/.exec(r.photo) : null;
  return JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: assistantPrompt(r) }, ...(photo ? [{ inlineData: { mimeType: photo[1], data: photo[2] } }] : [])] }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, maxOutputTokens: ASSISTANT_MAX_TOKENS, thinkingConfig: { thinkingLevel: ASSISTANT_THINKING }, ...(photo ? { mediaResolution: ASSISTANT_MEDIA_RESOLUTION } : {}) },
  });
}

/** The body for Anthropic's messages (way B): the system marked for the cache, the photo as an image, the answer's schema as structured output. */
export function anthropicAssistantBody(r: AssistantRequest, system: string): string {
  const photo = r.photo ? /^data:([^;]+);base64,(.*)$/.exec(r.photo) : null;
  const format = outputSchema(SCHEMA);
  return JSON.stringify({
    model: r.model,
    max_tokens: ASSISTANT_MAX_TOKENS,
    system: systemParts(system),
    messages: [{ role: 'user', content: [{ type: 'text', text: assistantPrompt(r) }, ...(photo ? [{ type: 'image', source: { type: 'base64', media_type: photo[1], data: photo[2] } }] : [])] }],
    ...(format ? { output_config: { format: { type: 'json_schema', schema: format } } } : {}),
  });
}

/** The text and the dollars of an answer, by who gave it; undefined if it says none. */
export function answerText(via: 'openrouter' | 'gemini' | 'anthropic', model: string, text: string): { text: string; usd?: number } | undefined {
  let j: any;
  try {
    j = JSON.parse(text);
  } catch {
    return undefined;
  }
  const said = (usd: number | undefined, t: unknown) => (typeof t === 'string' && t ? { text: t, ...(usd !== undefined && Number.isFinite(usd) ? { usd } : {}) } : undefined);
  if (via === 'openrouter') {
    const c = j?.choices?.[0]?.message?.content;
    const t = typeof c === 'string' ? c : Array.isArray(c) ? c.map((p: any) => (typeof p?.text === 'string' ? p.text : '')).join('') : undefined;
    const u = j?.usage;
    return said(reportedCost(u) ?? costOf(model, { prompt: Number(u?.prompt_tokens) || 0, output: Number(u?.completion_tokens) || 0 }), t);
  }
  if (via === 'gemini') {
    const parts = j?.candidates?.[0]?.content?.parts;
    const t = Array.isArray(parts) ? parts.filter((p: any) => !p?.thought && typeof p?.text === 'string').map((p: any) => p.text).join('') : undefined;
    const u = j?.usageMetadata;
    return said(costOf(model, { prompt: Number(u?.promptTokenCount) || 0, cached: Number(u?.cachedContentTokenCount) || 0, output: Number(u?.candidatesTokenCount) || 0, thoughts: Number(u?.thoughtsTokenCount) || 0 }), t);
  }
  const blocks = j?.content;
  const t = Array.isArray(blocks) ? blocks.filter((b: any) => b?.type === 'text' && typeof b.text === 'string').map((b: any) => b.text).join('') : undefined;
  return said(messageTokens(model, j?.usage).usd, t);
}

/** What the player reads of a refusal upstream: words of this server, never the provider's (they may name what is inside). */
function upstreamRefusal(status: number): { status: number; reason: string } {
  if (status === 402) return { status: 402, reason: 'la chiave non ha più credito, o il tetto del giorno è raggiunto' };
  if (status === 401) return { status: 402, reason: 'la chiave non è più valida: collegala di nuovo' };
  if (status === 404) return { status: 502, reason: 'nessun fornitore a ritenzione zero risponde per questo modello: scegline un altro' };
  if (status === 413) return { status: 413, reason: 'richiesta troppo grande' };
  if (status === 429) return { status: 429, reason: 'troppe domande: riprova tra poco' };
  if (status === 403) return { status: 403, reason: 'modello non ammesso' };
  if (status === 503) return { status: 503, reason: 'nessuna chiave per questo modello su questa macchina' };
  return { status: 502, reason: 'il modello non ha risposto: riprova tra poco' };
}

export interface AssistantRouteOptions {
  accounts?: AccountSettings;
  /** The switch (`site/beta.json → laboratori`), asked at every request: off, the route is not there. */
  labs: () => boolean;
  /** The keys of the players (way A). */
  openrouter: OpenRouterGate;
  /** The seed's prompts (`ASSISTANT_PROMPT_FILES`): the production server's from its build, the development server's from the disk. */
  prompts: FileMap | (() => FileMap);
  /**
   * Way B, alone on this machine: the author's gates, for a caller on this machine without a key of their own (the server's key of OpenRouter is
   * the third). Only the development server and the preview give it; the production server never.
   */
  author?: { gemini?: GeminiGate; anthropic?: AnthropicGate };
  /** For the tests: only by code. */
  pace?: Pace;
  now?: () => number;
}

type Answered = { ok: true; via: 'own' | 'author'; model: string; usd?: number } & AssistantAnswer;

function send(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

const no = (res: ServerResponse, status: number, reason: string, more: Record<string, unknown> = {}) => send(res, status, { ok: false, reason, ...more });

export function assistantHandler(o: AssistantRouteOptions): Connect.NextHandleFunction {
  const access = { accounts: o.accounts, internal: newSecret() };
  const questions = new Rates(o.pace ?? ASSISTANT_PACE, o.now);
  const prompts = () => (typeof o.prompts === 'function' ? o.prompts() : o.prompts);

  /** Who answers, on whose key: the asker's own (way A), the author's on this machine (way B), or nobody. */
  const payer = (id: string, local: boolean): 'own' | 'author' | undefined => {
    const own = o.openrouter.keyOf(id);
    if (own && !own.exhausted) return 'own';
    return o.author && local ? 'author' : undefined;
  };

  const ask = async (r: AssistantRequest, id: string, via: 'own' | 'author'): Promise<Answered | { status: number; reason: string }> => {
    const { system } = assistantSystem(prompts(), r);
    const read = (door: 'openrouter' | 'gemini' | 'anthropic', a: { status: number; text: string }): Answered | { status: number; reason: string } => {
      if (a.status < 200 || a.status >= 300) return upstreamRefusal(a.status);
      const said = answerText(door, r.model, a.text);
      if (!said) return { status: 502, reason: 'il modello non ha risposto: riprova tra poco' };
      return { ok: true, via, model: r.model, ...(said.usd !== undefined ? { usd: said.usd } : {}), ...readAssistantAnswer(said.text, r) };
    };
    if (via === 'own') {
      const body = openRouterAssistantBody(r, system);
      if (!body) return { status: 403, reason: 'questo modello non c’è ancora su OpenRouter: scegline un altro' };
      // Only the asker's key: never the server's (a list of payers that is not empty never reaches it), never another's.
      return read('openrouter', await o.openrouter.forward('chat', body, [id]));
    }
    const gemini = o.author?.gemini;
    const anthropic = o.author?.anthropic;
    if (r.model.startsWith('gemini-') && gemini?.available) return read('gemini', await gemini.forward(r.model, geminiAssistantBody(r, system)));
    if (isClaude(r.model) && anthropic?.available) return read('anthropic', await anthropic.forward(anthropicAssistantBody(r, system)));
    const body = openRouterAssistantBody(r, system);
    if (!body || !o.openrouter.serverKey) return { status: 503, reason: 'nessuna chiave per questo modello su questa macchina' };
    return read('openrouter', await o.openrouter.forward('chat', body, []));
  };

  const handle = async (req: IncomingMessage, res: ServerResponse) => {
    const refused = gate(req, o.accounts);
    if (refused) return no(res, refused.status, refused.refused);
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return no(res, 405, 'solo POST');
    }
    if (!isJson(req)) return no(res, 415, 'solo JSON');
    const who = await callerOf(req, access);
    if ('refused' in who) return no(res, who.status, who.refused);
    if (who.server) return no(res, 403, 'non per un mondo');
    // Without accounts only this machine is here (`gate`): the id it says, or the one who plays alone.
    const id = o.accounts?.verify ? who.id : (who.id ?? SOLO);
    if (!id) return no(res, 401, 'serve un account');
    const via = payer(id, who.local);
    if (!via) return no(res, 402, 'collega la tua chiave di OpenRouter per chiedere all’assistente', { link: true });
    if (!questions.take(id)) {
      res.setHeader('Retry-After', '10');
      return no(res, 429, 'troppe domande: riprova tra poco');
    }
    let raw: unknown;
    try {
      raw = JSON.parse(await readBody(req, ASSISTANT_MAX_BODY));
    } catch (e) {
      if (e instanceof TooLarge) {
        res.setHeader('Connection', 'close');
        req.resume();
        return no(res, 413, 'richiesta troppo grande');
      }
      return no(res, 400, 'richiesta non valida');
    }
    const r = assistantRequest(raw);
    if ('reason' in r) return no(res, r.status, r.reason);
    const answer = await ask(r, id, via);
    if (!('ok' in answer)) return no(res, answer.status, answer.reason);
    send(res, 200, answer);
  };

  return (req, res, next) => {
    const pathname = (req.url ?? '').split('?')[0];
    if (pathname !== ASSISTANT_ROUTE && !pathname.startsWith(`${ASSISTANT_ROUTE}/`)) return next();
    // Off, or a path under it: not found, as any route that is not on the list.
    if (!o.labs() || pathname !== ASSISTANT_ROUTE) return no(res, 404, 'non trovato');
    void handle(req, res).catch((e: Error) => {
      console.warn(`[assistente] ${e?.name ?? 'errore'}`);
      if (res.headersSent) return void res.destroy();
      no(res, 502, 'il modello non è raggiungibile: riprova tra poco');
    });
  };
}

/** The route in `npm run dev` and in the preview: the switch read at every request, the author's keys for whoever is on this machine (way B). */
export function assistantRoute(o: AssistantRouteOptions): Plugin {
  const handler = assistantHandler(o);
  return {
    name: 'quine-assistant',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}
