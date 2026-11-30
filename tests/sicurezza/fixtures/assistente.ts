// The route of the editor's assistant on a real port, with fake providers (T626): what goes upstream is kept to be looked at.

import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { assistantHandler, type AssistantRouteOptions } from '../../../server/assistant';
import { OpenRouterGate } from '../../../server/openrouterProxy';
import { GeminiGate } from '../../../server/geminiProxy';
import { AnthropicGate } from '../../../server/anthropicProxy';
import { seedPromptsFrom } from '../../../server/assistant';

/** A PNG's header (signature, IHDR with its size), and `extra` bytes after it: enough for whoever reads only the header. */
export function png(width: number, height: number, extra = 16): string {
  const u32 = (n: number) => {
    const b = Buffer.alloc(4);
    b.writeUInt32BE(n);
    return b;
  };
  const head = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), u32(13), Buffer.from('IHDR'), u32(width), u32(height), Buffer.from([8, 6, 0, 0, 0]), u32(0)]);
  return `data:image/png;base64,${Buffer.concat([head, Buffer.alloc(extra)]).toString('base64')}`;
}

export const ANSWER = { say: 'La regola della riga 3 non trova mai il legno.', edits: [{ find: '<one in="W" out="B"/>', replace: '<one in="WW" out="WB"/>' }], program: null };

export interface Upstream {
  url: string;
  headers: Record<string, string>;
  body: any;
}

/** OpenRouter, Google and Anthropic as fakes: each says the same answer, and every call is kept. */
export function fakeProviders(answer: unknown = ANSWER) {
  const calls: Upstream[] = [];
  const text = JSON.stringify(answer);
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = JSON.parse(String(init?.body ?? '{}'));
    calls.push({ url, headers: { ...(init?.headers as Record<string, string>) }, body });
    if (url.includes('openrouter.ai')) return new Response(JSON.stringify({ choices: [{ message: { content: text } }], usage: { cost: 0.0123, prompt_tokens: 1000, completion_tokens: 100 } }), { status: 200 });
    if (url.includes('generativelanguage')) return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'pensiero', thought: true }, { text }] } }], usageMetadata: { promptTokenCount: 1000, candidatesTokenCount: 100 } }), { status: 200 });
    const events = [
      { type: 'message_start', message: { id: 'm', type: 'message', role: 'assistant', content: [], model: body.model, usage: { input_tokens: 1000, output_tokens: 1 } } },
      { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
      { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } },
      { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 100 } },
    ];
    return new Response(events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(''), { status: 200 });
  }) as typeof fetch;
  return { calls, fetchImpl };
}

export interface Served {
  ask: (o?: { method?: string; path?: string; token?: string; body?: unknown; headers?: Record<string, string> }) => Promise<{ status: number; text: string; body: any; headers: http.IncomingHttpHeaders }>;
  close: () => Promise<void>;
  calls: Upstream[];
  openrouter: OpenRouterGate;
}

/** The route alone on a port of this machine; `author` gives it the author's gates (way B), with fake keys. */
export async function serveAssistant(o: Partial<AssistantRouteOptions> & { serverKey?: string; author?: boolean | 'senza chiavi'; answer?: unknown } = {}): Promise<Served> {
  const { calls, fetchImpl } = fakeProviders(o.answer);
  const openrouter = o.openrouter ?? new OpenRouterGate({ fetchImpl, ...(o.serverKey ? { apiKey: o.serverKey } : {}) });
  const keys = o.author === true;
  const author = o.author ? { gemini: new GeminiGate({ ...(keys ? { apiKey: 'chiave-google-finta' } : {}), fetchImpl }), anthropic: new AnthropicGate({ ...(keys ? { apiKey: 'chiave-anthropic-finta' } : {}), fetchImpl }) } : undefined;
  const { author: _a, serverKey: _s, answer: _n, ...rest } = o;
  const handler = assistantHandler({ labs: () => true, prompts: seedPromptsFrom(process.cwd()), ...rest, openrouter, ...(author ? { author } : {}) });
  const server = http.createServer((req, res) =>
    handler(req as never, res, () => {
      res.statusCode = 418;
      res.end('{}');
    }),
  );
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const port = (server.address() as AddressInfo).port;
  const ask: Served['ask'] = (a = {}) =>
    new Promise((resolve, reject) => {
      const payload = a.body === undefined ? undefined : typeof a.body === 'string' ? a.body : JSON.stringify(a.body);
      const r = http.request(
        {
          host: '127.0.0.1',
          port,
          path: a.path ?? '/api/assistant',
          method: a.method ?? 'POST',
          headers: { Host: `127.0.0.1:${port}`, ...(payload !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(a.token ? { Authorization: `Bearer ${a.token}` } : {}), ...a.headers },
        },
        (res) => {
          const chunks: Buffer[] = [];
          res.on('data', (c) => chunks.push(c));
          res.on('end', () => {
            const text = Buffer.concat(chunks).toString('utf8');
            let body: unknown;
            try {
              body = JSON.parse(text);
            } catch {
              body = undefined;
            }
            resolve({ status: res.statusCode ?? 0, text, body, headers: res.headers });
          });
        },
      );
      r.on('error', reject);
      r.end(payload);
    });
  return { ask, close: () => new Promise<void>((r) => server.close(() => r())), calls, openrouter };
}
