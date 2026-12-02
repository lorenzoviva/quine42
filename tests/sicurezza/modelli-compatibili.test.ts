import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { COMPATIBLE_ENV, compatibleAnswer, CompatibleEndpoint, compatibleEndpoint, compatibleFromEnv, type CompatibleConfig } from '../../server/compatibleModels';
import { OpenRouterGate, PAYERS_HEADER } from '../../server/openrouterProxy';
import { productionProblems } from '../../server/production';
import { worldEnv } from '../../server/worldHost';
import { TASK_HEADER } from '../../src/kernel/ai/compatible';

// V-057 (T369, ADR-0336): the compatible endpoint of who hosts. Its address comes only from the environment of the server, never from
// `universe.json`, a client, a world or the wire (SSRF); only http and https, no credentials in it, no redirect; what the endpoint says of its own
// cost never counts and its key never comes out. Fake endpoints: nothing leaves the machine.

const KEY = 'chiave-segreta-del-mio-vllm-1234567890';
const BASE = 'http://127.0.0.1:8000/v1';
const CHAT = (extra: Record<string, unknown> = {}) => JSON.stringify({ model: 'google/gemini-3.1-flash-lite', messages: [{ role: 'system', content: 'sei il narratore' }, { role: 'user', content: 'ciao' }], temperature: 0.8, ...extra });
const answer = (usage: Record<string, unknown> = { prompt_tokens: 1000, completion_tokens: 500 }) =>
  new Response(JSON.stringify({ id: 'x', model: 'qwen', choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: '{"say":"ciao"}', reasoning_content: 'pensieri' } }], usage, system_fingerprint: 'fp' }), { status: 200, headers: { 'Content-Type': 'application/json' } });

function recorder(reply: (url: string) => Response = () => answer()) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url: String(url), init });
    return reply(String(url));
  }) as unknown as typeof fetch;
  return { calls, impl };
}

const config = (o: Partial<CompatibleConfig> = {}): CompatibleConfig => ({ base: BASE, model: 'qwen3.8:27b', key: KEY, tasks: new Set(['npc.reply']), price: { input: 0, output: 0 }, ...o });

/** Every source of the game and of the server (not the lab, nor the tests). */
function sources(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.(ts|mjs|js|json|lua|xml|md)$/.test(f)) out.push(p.replace(/\\/g, '/'));
  }
  return out;
}

describe('V-057 · l’endpoint compatibile per i modelli aperti', () => {
  const warned: string[] = [];
  afterEach(() => void warned.splice(0));

  it('V-057 l’indirizzo si legge solo dall’ambiente del server: nessun altro file lo nomina, un mondo non lo riceve', () => {
    const files = [...sources('src'), ...sources('server'), ...sources('universe'), 'vite.config.ts'];
    // The name of the variable, as a string the code reads: only in the module that reads the environment.
    const naming = files.filter((f) => /['"]QUINE_MODELLI_(URL|CHIAVE|MODELLO|COMPITI|PREZZO)['"]/.test(readFileSync(f, 'utf8')));
    expect(naming).toEqual(['server/compatibleModels.ts']);
    // Who reads it: the server of production and the development server, from their environment; never the kernel, the client, a world.
    const readers = files.filter((f) => /compatibleEndpoint\(|compatibleFromEnv\(/.test(readFileSync(f, 'utf8')) && f !== 'server/compatibleModels.ts');
    expect(readers.sort()).toEqual(['server/production.ts', 'vite.config.ts']);
    for (const f of files.filter((f) => f.startsWith('src/'))) expect(readFileSync(f, 'utf8'), f).not.toMatch(/from '[./]*server\/compatibleModels'|['"]QUINE_MODELLI_URL['"]|process\.env\.QUINE_MODELLI/);
    // The environment of a world holds nothing of it, even when the server's does.
    const before = process.env[COMPATIBLE_ENV.url];
    process.env[COMPATIBLE_ENV.url] = BASE;
    try {
      expect(JSON.stringify(worldEnv(0))).not.toMatch(/QUINE_MODELLI|127\.0\.0\.1:8000/);
    } finally {
      if (before === undefined) delete process.env[COMPATIBLE_ENV.url];
      else process.env[COMPATIBLE_ENV.url] = before;
    }
  });

  it('V-057 una richiesta non sceglie l’indirizzo: né i campi del corpo, né il compito, né l’url del canale', async () => {
    const { calls, impl } = recorder();
    const gate = new OpenRouterGate({ apiKey: 'sk-or-v1-ssssssssssssssssssssssssssssssss', fetchImpl: impl, today: () => '2026-12-02', compatible: new CompatibleEndpoint(config(), impl) });
    const tricks = { url: 'http://169.254.169.254/latest', base_url: 'http://evil.example', api_base: 'http://evil.example', provider: { only: ['evil'] }, models: ['x'], route: 'fallback' };
    // A task the endpoint takes: always its base, with the body made again from named fields.
    await gate.forward('chat', CHAT(tricks), [], undefined, 'npc.reply');
    // A task that is an address, or one it does not take: OpenRouter, as before.
    await gate.forward('chat', CHAT(), [], undefined, 'http://evil.example/v1');
    await gate.forward('chat', CHAT(), [], undefined, 'genesis.bible');
    // Over the channel of a world: the url it names is only a door, never an address.
    await gate.direct()('http://evil.example/v1/chat/completions', { method: 'POST', headers: { [TASK_HEADER]: 'npc.reply', [PAYERS_HEADER]: '' }, body: CHAT() });
    expect(calls.map((c) => c.url)).toEqual([`${BASE}/chat/completions`, 'https://openrouter.ai/api/v1/chat/completions', 'https://openrouter.ai/api/v1/chat/completions', `${BASE}/chat/completions`]);
    const sent = JSON.parse(String(calls[0].init.body));
    expect(Object.keys(sent).sort()).toEqual(['max_tokens', 'messages', 'model', 'temperature']);
    expect(sent.model).toBe('qwen3.8:27b');
    expect(JSON.stringify(sent)).not.toMatch(/evil|169\.254/);
    // No redirect is followed: an endpoint that answered with one would send the server elsewhere.
    expect(calls[0].init.redirect).toBe('error');
  });

  it('V-057 solo http e https, niente credenziali né query nell’indirizzo; detto male, il server di produzione non parte', () => {
    for (const bad of ['file:///etc/passwd', 'ftp://host/v1', 'gopher://host', 'http://utente:segreto@host/v1', 'http://host/v1?x=1', 'http://host/v1#a', 'non un indirizzo']) {
      const c = compatibleFromEnv({ [COMPATIBLE_ENV.url]: bad, [COMPATIBLE_ENV.model]: 'qwen' });
      expect(c && 'error' in c, bad).toBe(true);
      expect(JSON.stringify(c)).not.toContain('segreto');
      expect(compatibleEndpoint({ [COMPATIBLE_ENV.url]: bad, [COMPATIBLE_ENV.model]: 'qwen' }, (s) => warned.push(s))).toBeUndefined();
    }
    // The other names without the address, a model that is not a name, tasks that are not the Council's, a price that is not one.
    expect(compatibleFromEnv({ [COMPATIBLE_ENV.key]: KEY })).toMatchObject({ error: expect.stringContaining(COMPATIBLE_ENV.url) });
    expect(compatibleFromEnv({ [COMPATIBLE_ENV.url]: BASE, [COMPATIBLE_ENV.model]: 'qwen; rm -rf' })).toHaveProperty('error');
    expect(compatibleFromEnv({ [COMPATIBLE_ENV.url]: BASE, [COMPATIBLE_ENV.model]: 'qwen', [COMPATIBLE_ENV.tasks]: 'npc.reply,http://evil' })).toHaveProperty('error');
    expect(compatibleFromEnv({ [COMPATIBLE_ENV.url]: BASE, [COMPATIBLE_ENV.model]: 'qwen', [COMPATIBLE_ENV.tasks]: 'text.guard' })).toHaveProperty('error');
    expect(compatibleFromEnv({ [COMPATIBLE_ENV.url]: BASE, [COMPATIBLE_ENV.model]: 'qwen', [COMPATIBLE_ENV.price]: '-1' })).toHaveProperty('error');
    expect(warned.join('\n')).not.toContain(KEY);
    // The server of production lists it among the reasons not to start, by name.
    const problems = productionProblems({ [COMPATIBLE_ENV.url]: 'file:///etc/passwd', [COMPATIBLE_ENV.model]: 'qwen' });
    expect(problems.some((p) => p.startsWith(COMPATIBLE_ENV.url))).toBe(true);
    expect(productionProblems({ [COMPATIBLE_ENV.url]: BASE, [COMPATIBLE_ENV.model]: 'qwen' }).some((p) => p.includes('QUINE_MODELLI'))).toBe(false);
  });

  it('V-057 ciò che l’endpoint dice del suo costo non conta: il prezzo è dell’ambiente, la risposta rifatta da campi nominati', async () => {
    const said = compatibleAnswer(JSON.parse(await answer({ prompt_tokens: 1_000_000, completion_tokens: 1_000_000, cost: 1000, is_byok: true, cost_details: { upstream_inference_cost: 999 } }).text()), { model: 'qwen', price: { input: 0.1, output: 0.4 } });
    const j = JSON.parse(said.text);
    expect(j.usage.cost).toBeCloseTo(0.5, 9);
    expect(j.usage).not.toHaveProperty('is_byok');
    expect(j.usage).not.toHaveProperty('cost_details');
    expect(j.model).toBe('compatibile/qwen');
    expect(JSON.stringify(j)).not.toMatch(/pensieri|fp|reasoning/);
    // Tokens that are not numbers, or absurd, are not believed.
    const odd = JSON.parse(compatibleAnswer({ choices: [{ message: { content: 'x' } }], usage: { prompt_tokens: 1e15, completion_tokens: 'molti' } }, { model: 'q', price: { input: 1, output: 1 } }).text);
    expect(odd.usage.cost).toBeLessThanOrEqual(2);
    expect(odd.usage.completion_tokens).toBe(0);
  });

  it('V-057 la chiave dell’endpoint va solo all’endpoint: mai in una risposta, in un rifiuto o in ciò che il server dice', async () => {
    for (const status of [200, 401, 402, 429, 500, 404]) {
      const { calls, impl } = recorder(() => (status === 200 ? answer() : new Response(JSON.stringify({ error: { message: `rifiuto con ${KEY}` } }), { status })));
      const e = new CompatibleEndpoint(config(), impl);
      const r = await e.forward(CHAT());
      expect(r.text, String(status)).not.toContain(KEY);
      expect((calls[0].init.headers as Record<string, string>).Authorization).toBe(`Bearer ${KEY}`);
      // A refused key of the endpoint is not a player's key: never 401 or 402, which the adapter would read as OpenRouter's.
      expect([401, 402]).not.toContain(r.status);
      expect(e.describe()).not.toContain(KEY);
      expect(e.describe()).not.toContain('/v1');
    }
    const down = new CompatibleEndpoint(config(), (async () => {
      throw new Error(`connessione rifiutata a ${BASE} con ${KEY}`);
    }) as unknown as typeof fetch);
    const r = await down.forward(CHAT());
    expect(r.status).toBe(502);
    expect(r.text).not.toContain(KEY);
  });
});
