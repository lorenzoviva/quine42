import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnthropicGate, anthropicRoute, anthropicSettings, messagesRequest, worldsAnthropic, type AnthropicGateOptions } from '../../server/anthropicProxy';
import { productionProblems } from '../../server/production';
import { worldEnv } from '../../server/worldHost';
import { AnthropicAiModels } from '../../src/kernel/ai/anthropic';
import { BudgetError } from '../../src/kernel/ai/models';
import { streamed } from './fixtures/anthropicStream';

// V-050 (T585, ADR-0291): the key of Anthropic is spent only for the game, from the gate, within its daily cap; it never reaches a browser, a world,
// a log, an answer or the bundle. Fake upstream: no call ever reaches Anthropic.

const KEY = 'sk-ant-api03-chiave-finta-di-prova-0123456789';
const LOCAL = { host: 'localhost:5173', origin: 'http://localhost:5173', 'content-type': 'application/json' };

function upstream(answer: () => Response = () => new Response(streamed('{"ok":true}'), { status: 200, headers: { 'Content-Type': 'text/event-stream' } })) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return answer();
  }) as unknown as typeof fetch;
  return { calls, impl };
}

const gateOf = (impl: typeof fetch, opts: AnthropicGateOptions = {}) => new AnthropicGate({ apiKey: KEY, fetchImpl: impl, dailyCap: 5, today: () => '2026-11-28', ...opts });

const call = (extra: Record<string, unknown> = {}) => JSON.stringify({ model: 'claude-opus-5-5', max_tokens: 1000, system: [{ type: 'text', text: 'sistema', cache_control: { type: 'ephemeral' } }], messages: [{ role: 'user', content: [{ type: 'text', text: 'ciao' }] }], ...extra });

async function ask(g: AnthropicGate, o: { url?: string; method?: string; headers?: Record<string, string>; body?: string; address?: string } = {}) {
  const req = new PassThrough() as any;
  req.url = o.url ?? '/api/anthropic/v1/messages';
  req.method = o.method ?? 'POST';
  req.headers = o.headers ?? LOCAL;
  req.socket = { remoteAddress: o.address ?? '127.0.0.1' };
  const answer = new Promise<{ status: number; text: string }>((resolve, reject) => {
    const res: any = { statusCode: 200, setHeader: () => undefined, end: (text: string) => resolve({ status: res.statusCode, text }) };
    anthropicRoute(g)(req, res, () => reject(new Error('passata oltre')));
  });
  req.end(o.body ?? call());
  return answer;
}

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe('V-050 il varco di Anthropic', () => {
  it('V-050 da questa macchina e dalla stessa origine la richiesta arriva ad Anthropic, con la chiave solo lì; la risposta e lo stato non la dicono', async () => {
    const up = upstream();
    const g = gateOf(up.impl);
    const r = await ask(g);
    expect(r.status).toBe(200);
    expect(JSON.parse(r.text).content).toEqual([{ type: 'text', text: '{"ok":true}' }]);
    expect(up.calls[0].url).toBe('https://api.anthropic.com/v1/messages');
    expect((up.calls[0].init.headers as Record<string, string>)['x-api-key']).toBe(KEY);
    expect(r.text).not.toContain(KEY);
    // The reasoning never comes back, not even in the message the gate puts together.
    expect(r.text).not.toContain('segreto');
    const status = await ask(g, { url: '/api/anthropic/status', method: 'GET' });
    expect(JSON.parse(status.text)).toEqual({ available: true, fable: false, preferred: false });
    expect(status.text).not.toContain(KEY);
  });

  it('V-050 rifiuta chi non è su questa macchina, chi arriva da un tunnel, un altro sito e un corpo che non è JSON, senza chiamare Anthropic', async () => {
    const up = upstream();
    const g = gateOf(up.impl);
    expect((await ask(g, { address: '10.0.0.7' })).status).toBe(403);
    expect((await ask(g, { headers: { ...LOCAL, 'x-forwarded-for': '1.2.3.4' } })).status).toBe(403);
    expect((await ask(g, { headers: { ...LOCAL, origin: 'https://altro.example' } })).status).toBe(403);
    expect((await ask(g, { headers: { ...LOCAL, host: 'quine.example' } })).status).toBe(403);
    expect((await ask(g, { headers: { ...LOCAL, 'content-type': 'text/plain' } })).status).toBe(415);
    expect((await ask(g, { url: '/api/anthropic/v1/messages/batches' })).status).toBe(404);
    expect(up.calls).toHaveLength(0);
  });

  it('V-050 il corpo si rifà campo per campo: modelli a elenco (Fable solo se detto), niente strumenti, server, velocità, livelli né metadati; il tetto dei token riscritto; sempre a flusso', async () => {
    expect(messagesRequest(call({ model: 'claude-3-opus-latest' }))).toMatchObject({ status: 403 });
    // Opus 5.6 (T764): l'id esatto passa col tetto riscritto; l'alias, un'altra versione e un id datato no.
    const opus56 = messagesRequest(call({ model: 'claude-opus-5-6', max_tokens: 999_999 }));
    expect('body' in opus56 && opus56.body).toMatchObject({ model: 'claude-opus-5-6', max_tokens: 32_000 });
    for (const model of ['claude-opus-latest', 'opus', 'claude-opus-5-7', 'claude-opus-5-6-20261221', 'anthropic/claude-opus-5.6']) expect(messagesRequest(call({ model })), model).toMatchObject({ status: 403 });
    expect(messagesRequest(call({ model: 'claude-fable-5-1' }))).toMatchObject({ status: 403 });
    expect(messagesRequest(call({ model: 'claude-fable-5-1' }), true)).toMatchObject({ model: 'claude-fable-5-1' });
    const r = messagesRequest(call({ max_tokens: 999_999, tools: [{ name: 'bash' }], mcp_servers: [{ url: 'x' }], speed: 'fast', service_tier: 'priority', metadata: { user_id: 'x' }, thinking: { type: 'enabled' }, temperature: 1, stream: false, output_config: { effort: 'low', format: { type: 'json_schema', schema: { type: 'object' } }, task_budget: { total: 1 } } }));
    expect('body' in r && r.body).toEqual({
      model: 'claude-opus-5-5',
      max_tokens: 32_000,
      system: [{ type: 'text', text: 'sistema', cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: [{ type: 'text', text: 'ciao' }] }],
      output_config: { effort: 'low', format: { type: 'json_schema', schema: { type: 'object' } } },
    });
    // A mark of an hour, more than four marks, an image by URL, a part of another kind: refused.
    expect(messagesRequest(call({ system: [{ type: 'text', text: 's', cache_control: { type: 'ephemeral', ttl: '1h' } }] }))).toMatchObject({ status: 400 });
    expect(messagesRequest(call({ system: Array.from({ length: 5 }, () => ({ type: 'text', text: 's', cache_control: { type: 'ephemeral' } })) }))).toMatchObject({ status: 400 });
    expect(messagesRequest(call({ messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'url', url: 'https://x' } }] }] }))).toMatchObject({ status: 400 });
    expect(messagesRequest(call({ messages: [{ role: 'user', content: [{ type: 'document', source: {} }] }] }))).toMatchObject({ status: 400 });
    const up = upstream();
    await gateOf(up.impl).forward(call({ tools: [{ name: 'bash' }] }));
    const sent = JSON.parse(String(up.calls[0].init.body));
    expect(sent.stream).toBe(true);
    expect(sent.tools).toBeUndefined();
  });

  it('V-050 al tetto del giorno non spende più (tante chiamate insieme non passano tutte), e il giorno dopo riparte; la spesa resta dopo un riavvio, senza la chiave', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'anthropic-gate-'));
    dirs.push(dir);
    const ledgerFile = path.join(dir, '.anthropic-spend.json');
    let day = '2026-11-28';
    const up = upstream(() => new Response(streamed('x', { input_tokens: 10_000, output_tokens: 10_000 }), { status: 200 }));
    // 10 000 + 10 000 tokens of Opus: 0,04 + 0,20 = 0,24 $; each call holds its 32 000 tokens of answer (0,64 $).
    const g = gateOf(up.impl, { dailyCap: 1, ledgerFile, today: () => day });
    const all = await Promise.all([1, 2, 3].map(() => g.forward(call({ max_tokens: undefined }))));
    expect(all.filter((a) => a.status === 402)).toHaveLength(2);
    expect(g.spentToday()).toBeCloseTo(0.24, 5);
    const again = gateOf(up.impl, { dailyCap: 1, ledgerFile, today: () => day });
    expect(again.spentToday()).toBeCloseTo(0.24, 5);
    expect(readFileSync(ledgerFile, 'utf8')).not.toContain(KEY);
    day = '2026-11-29';
    expect(g.spentToday()).toBe(0);
  });

  it('V-050 ciò che Anthropic rifiuta non si conta; senza chiave la rotta lo dice e non chiama nessuno; una chiave rifiutata si dice senza la chiave', async () => {
    const up = upstream(() => new Response(JSON.stringify({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }), { status: 401 }));
    const g = gateOf(up.impl);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      expect((await g.forward(call())).status).toBe(401);
      expect(g.spentToday()).toBe(0);
      for (const c of warn.mock.calls) expect(c.join(' ')).not.toContain(KEY);
    } finally {
      warn.mockRestore();
    }
    const none = upstream();
    const empty = new AnthropicGate({ fetchImpl: none.impl });
    expect((await ask(empty)).status).toBe(503);
    expect(JSON.parse((await ask(empty, { url: '/api/anthropic/status', method: 'GET' })).text).available).toBe(false);
    expect(empty.direct()).toBeUndefined();
    expect(none.calls).toHaveLength(0);
  });

  it('V-050 al tetto l’adattatore si ferma come a un budget, senza ripetere la chiamata', async () => {
    const up = upstream();
    const g = gateOf(up.impl, { dailyCap: 0 });
    const models = new AnthropicAiModels({ endpoint: 'anthropic:', fetchImpl: g.direct(), textModel: 'claude-opus-5-5', limits: { text: 10 } });
    await expect(models.text({ agent: 'narrator', task: 't', system: 's', prompt: 'p' })).rejects.toBeInstanceOf(BudgetError);
    expect(up.calls).toHaveLength(0);
  });
});

describe('V-050 la chiave fuori dal browser, dai mondi e dalla produzione', () => {
  it('V-050 i mondi chiedono per il canale: il loro ambiente e il loro programma non hanno la chiave; il canale dice solo Fable e la preferenza', () => {
    const g = gateOf(upstream().impl, { fable: true, preferred: true });
    const w = worldsAnthropic(g)!;
    expect(Object.keys(w).sort()).toEqual(['fable', 'fetch', 'preferred']);
    expect(JSON.stringify(w)).not.toContain(KEY);
    process.env.ANTHROPIC_API_KEY = KEY;
    try {
      expect(JSON.stringify(worldEnv(0))).not.toContain('ANTHROPIC');
    } finally {
      delete process.env.ANTHROPIC_API_KEY;
    }
    expect(worldsAnthropic(new AnthropicGate({}))).toBeUndefined();
  });

  it('V-050 nessun file del browser né del mondo nomina la chiave o la sua intestazione; nessuna variabile VITE_ la porta nel pacchetto', () => {
    const files: string[] = [];
    const walk = (d: string) => {
      for (const e of readdirSync(d)) {
        const p = path.join(d, e);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(ts|js|mjs)$/.test(e)) files.push(p);
      }
    };
    walk('src');
    walk('site');
    for (const f of files) {
      const text = readFileSync(f, 'utf8');
      expect(text, f).not.toContain('ANTHROPIC_API_KEY');
      expect(text, f).not.toMatch(/['"]x-api-key['"]/);
      expect(text, f).not.toMatch(/sk-ant-/);
    }
    expect(readFileSync('vite.config.ts', 'utf8')).not.toMatch(/VITE_ANTHROPIC|define:\s*\{[^}]*ANTHROPIC/);
  });

  it('V-050 il server di produzione non ha la rotta, vuole un tetto per la chiave e non ne dice il valore', () => {
    const prod = readFileSync('server/production.ts', 'utf8');
    expect(prod).not.toContain('anthropicRoute');
    expect(prod).not.toContain('/api/anthropic');
    const base = { FIREBASE_PROJECT_ID: 'p', FIREBASE_API_KEY: 'k', STRIPE_WEBHOOK_SECRET: 'whsec_x', QUINE_ORIGINI: 'https://quine42.example', QUINE_PROXY_FIDATI: '0' };
    const said = productionProblems({ ...base, ANTHROPIC_API_KEY: KEY }).join('\n');
    expect(said).toContain('ANTHROPIC_TETTO_GIORNALIERO');
    expect(said).not.toContain(KEY);
    expect(productionProblems({ ...base, ANTHROPIC_API_KEY: KEY, ANTHROPIC_TETTO_GIORNALIERO: '5' })).toEqual([]);
  });

  it('V-050 le impostazioni dal .env: Fable e la preferenza solo se dette, un workspace solo se è un id', () => {
    expect(anthropicSettings({ ANTHROPIC_API_KEY: KEY })).toMatchObject({ fable: false, preferred: false });
    expect(anthropicSettings({ ANTHROPIC_API_KEY: KEY, ANTHROPIC_FABLE: '1', QUINE_ANTHROPIC: 'sempre', ANTHROPIC_WORKSPACE_ID: 'wrkspc_01' })).toMatchObject({ fable: true, preferred: true, workspace: 'wrkspc_01' });
    expect(anthropicSettings({ ANTHROPIC_WORKSPACE_ID: 'a b\nx-api-key: y' }).workspace).toBeUndefined();
  });
});
