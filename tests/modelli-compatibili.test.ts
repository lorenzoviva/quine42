// The compatible endpoint (T369, ADR-0336): the tasks an open-weight model holds go, through the gate of OpenRouter, to the server of who hosts
// (vLLM, Ollama…) in place of OpenRouter; the others stay on OpenRouter. Fake endpoints, offline: the adapter names the task, the gate routes by it,
// the ledger writes the endpoint's model at the environment's price, whoever pays is the one the kernel said. The Genesis with every task on the
// endpoint, answered as the local models answer, is the Genesis of before.
import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { USAGE_FILE, type CallRecord } from '../src/kernel/ai/usage';
import { OpenRouterAiModels } from '../src/kernel/ai/openrouter';
import { CENSUS } from '../src/kernel/coefficients';
import { COMPATIBLE_MAX_TOKENS, compatibleBody, OPEN_WEIGHT_TASKS, routeTaken, TASK_HEADER, taskRoute } from '../src/kernel/ai/compatible';
import { compatibleFromEnv, CompatibleEndpoint, type CompatibleConfig } from '../server/compatibleModels';
import { OpenRouterGate, openrouterRoute, worldsPayWith } from '../server/openrouterProxy';
import { PassThrough } from 'node:stream';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const chat = (content: string, usage: Record<string, unknown>) => ({ choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content } }], usage });
const BASE = 'http://127.0.0.1:11434/v1';

/** OpenRouter and the compatible endpoint behind one fetch: every request kept with where it went. */
function upstreams(answer: (where: 'openrouter' | 'compatibile', body: any) => Response | Promise<Response>) {
  const asked: Array<{ where: 'openrouter' | 'compatibile'; url: string; body: any }> = [];
  const impl = (async (url: string, init: RequestInit) => {
    const where = String(url).startsWith(BASE) ? 'compatibile' : 'openrouter';
    const body = JSON.parse(String(init.body));
    asked.push({ where, url: String(url), body });
    return answer(where, body);
  }) as unknown as typeof fetch;
  return { asked, impl };
}

const config = (tasks: CompatibleConfig['tasks'], price = { input: 0, output: 0 }): CompatibleConfig => ({ base: BASE, model: 'gemma-4-31b', tasks, price });

describe('il corpo e i compiti dell’endpoint compatibile', () => {
  it('il compito di una chiamata, con la specialità dello Scultore; un elenco prende il compito o la sola specialità', () => {
    expect(taskRoute('npc.reply')).toBe('npc.reply');
    expect(taskRoute('model.sculpt', 'joiner')).toBe('model.sculpt:joiner');
    expect(taskRoute('http://x')).toBeUndefined();
    expect(taskRoute(42)).toBeUndefined();
    expect(routeTaken(new Set(['model.sculpt']), 'model.sculpt:joiner')).toBe(true);
    expect(routeTaken(new Set(['model.sculpt:joiner']), 'model.sculpt:architect')).toBe(false);
    expect(routeTaken(new Set(['model.sculpt:joiner']), 'model.sculpt:joiner')).toBe(true);
    expect(routeTaken(new Set(['npc.reply']), undefined)).toBe(false);
  });

  it('il corpo per un server OpenAI: il modello dell’endpoint, il sistema come un testo, lo schema, niente instradamento di OpenRouter', () => {
    const body = compatibleBody(
      {
        model: 'anthropic/claude-opus-5.5',
        messages: [
          { role: 'system', content: [{ type: 'text', text: 'ruolo. ', cache_control: { type: 'ephemeral' } }, { type: 'text', text: 'sezione' }] },
          { role: 'user', content: 'scrivi' },
          { role: 'tool', content: 'x' },
        ],
        temperature: 0.4,
        response_format: { type: 'json_schema', json_schema: { name: 'a', schema: { type: 'object' } } },
        reasoning: { effort: 'low' },
        provider: { require_parameters: true },
        max_tokens: 99_999,
      },
      'qwen3.8:27b',
    );
    expect(body).toEqual({
      model: 'qwen3.8:27b',
      messages: [
        { role: 'system', content: 'ruolo. sezione' },
        { role: 'user', content: 'scrivi' },
      ],
      temperature: 0.4,
      response_format: { type: 'json_schema', json_schema: { name: 'a', schema: { type: 'object' } } },
      max_tokens: COMPATIBLE_MAX_TOKENS,
    });
  });

  it('senza elenco i compiti del banco, ognuno un compito del Concilio; «tutti» li prende tutti; il prezzo detto', () => {
    const c = compatibleFromEnv({ QUINE_MODELLI_URL: `${BASE}/`, QUINE_MODELLI_MODELLO: 'gemma-4-31b' });
    expect(c).toMatchObject({ base: BASE, model: 'gemma-4-31b', price: { input: 0, output: 0 } });
    expect([...((c as CompatibleConfig).tasks as Set<string>)].sort()).toEqual([...OPEN_WEIGHT_TASKS].sort());
    for (const t of OPEN_WEIGHT_TASKS) expect(CENSUS.some((r) => r.compito === t.split(':')[0] && r.via !== 'decide'), t).toBe(true);
    expect(compatibleFromEnv({ QUINE_MODELLI_URL: BASE, QUINE_MODELLI_MODELLO: 'm', QUINE_MODELLI_COMPITI: 'tutti' })).toMatchObject({ tasks: 'all' });
    expect(compatibleFromEnv({ QUINE_MODELLI_URL: BASE, QUINE_MODELLI_MODELLO: 'm', QUINE_MODELLI_COMPITI: 'npc.reply, model.sculpt:joiner' })).toMatchObject({ tasks: new Set(['npc.reply', 'model.sculpt:joiner']) });
    expect(compatibleFromEnv({ QUINE_MODELLI_URL: BASE, QUINE_MODELLI_MODELLO: 'm', QUINE_MODELLI_COMPITI: 'npc.reply:joiner' })).toHaveProperty('error');
    expect(compatibleFromEnv({ QUINE_MODELLI_URL: BASE, QUINE_MODELLI_MODELLO: 'm', QUINE_MODELLI_PREZZO: '0.1, 0.4' })).toMatchObject({ price: { input: 0.1, output: 0.4 } });
    expect(compatibleFromEnv({})).toBeUndefined();
  });
});

describe('l’adattatore verso un endpoint compatibile finto', () => {
  it('i compiti retti vanno all’endpoint, gli altri restano su OpenRouter; il registro scrive il modello dell’endpoint al prezzo dell’ambiente', async () => {
    const { asked, impl } = upstreams((where) => json(chat('{"say":"ciao","action":"none","mood":"calmo"}', where === 'compatibile' ? { prompt_tokens: 2000, completion_tokens: 1000, cost: 50 } : { prompt_tokens: 100, completion_tokens: 10, cost: 0.002 })));
    const gate = new OpenRouterGate({ apiKey: 'sk-or-v1-ssssssssssssssssssssssssssssssss', fetchImpl: impl, today: () => '2026-12-02', compatible: new CompatibleEndpoint(config(new Set(['npc.reply', 'model.sculpt:joiner']), { input: 1, output: 2 }), impl) });
    const calls: CallRecord[] = [];
    const models = new OpenRouterAiModels({ endpoint: 'openrouter:', textModel: 'gemini-3.1-flash-lite', limits: { text: 20 }, fetchImpl: gate.direct() });
    models.onCall = (r) => calls.push(r);
    const base = { system: 'sei', prompt: 'parla', schema: { type: 'OBJECT' as const, properties: { say: { type: 'STRING' as const } } } };
    await models.text({ ...base, agent: 'narrator', task: 'npc.reply', chi: 'anna' });
    await models.text({ ...base, agent: 'narrator', task: 'genesis.bible' });
    await models.text({ ...base, agent: 'sculptor', task: 'model.sculpt', specialty: 'joiner', chi: 'bruno' });
    await models.text({ ...base, agent: 'sculptor', task: 'model.sculpt', specialty: 'architect' });
    expect(asked.map((a) => a.where)).toEqual(['compatibile', 'openrouter', 'compatibile', 'openrouter']);
    expect(asked[0].body.model).toBe('gemma-4-31b');
    expect(asked[0].body.response_format.json_schema.schema.properties.say.type).toBe('string');
    expect(asked[1].body.model).toBe('google/gemini-3.1-flash-lite');
    // The ledger: the endpoint's model at the environment's price (2000 in at 1 $, 1000 out at 2 $ a million), never what it said; who pays as before.
    expect(calls[0]).toMatchObject({ model: 'compatibile/gemma-4-31b', task: 'npc.reply', who: 'anna', prompt: 2000, output: 1000 });
    expect(calls[0].usd).toBeCloseTo(0.004, 9);
    expect(calls[1]).toMatchObject({ model: 'google/gemini-3.1-flash-lite', usd: 0.002 });
    expect(calls[2]).toMatchObject({ model: 'compatibile/gemma-4-31b', who: 'bruno', specialty: 'joiner' });
    // The server's key of OpenRouter paid only its own two calls (0,002 $ each), nothing of the endpoint's.
    expect(gate.spentToday()).toBeCloseTo(0.004, 9);
  });

  it('l’adattatore nomina il compito nell’intestazione; un endpoint occupato si riprova, uno che non risponde no', async () => {
    const seen: Array<Record<string, string>> = [];
    const models = new OpenRouterAiModels({
      endpoint: 'openrouter:',
      textModel: 'gemini-3.1-flash-lite',
      limits: { text: 20 },
      fetchImpl: (async (_u: string, init: RequestInit) => {
        seen.push(init.headers as Record<string, string>);
        return json(chat('ok', {}));
      }) as unknown as typeof fetch,
    });
    await models.text({ agent: 'liaison', task: 'referente.coordinate', system: '', prompt: 'x' });
    await models.text({ agent: 'sculptor', task: 'model.sculpt', specialty: 'tailor', system: '', prompt: 'x' });
    expect(seen.map((h) => h[TASK_HEADER])).toEqual(['referente.coordinate', 'model.sculpt:tailor']);

    let n = 0;
    const { impl } = upstreams((where) => (where === 'compatibile' && ++n === 1 ? new Response('{}', { status: 429 }) : json(chat('ok', { prompt_tokens: 1, completion_tokens: 1 }))));
    const gate = new OpenRouterGate({ fetchImpl: impl, compatible: new CompatibleEndpoint(config('all'), impl) });
    const busy = new OpenRouterAiModels({ endpoint: 'openrouter:', textModel: 'gemini-3.1-flash-lite', limits: { text: 20 }, fetchImpl: gate.direct() });
    expect(await busy.text({ agent: 'narrator', task: 'npc.reply', system: '', prompt: 'x' })).toBe('ok');
    expect(n).toBe(2);
    const silent = new OpenRouterGate({ fetchImpl: impl, compatible: new CompatibleEndpoint(config('all'), (async () => Promise.reject(Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' }))) as unknown as typeof fetch) });
    const late = new OpenRouterAiModels({ endpoint: 'openrouter:', textModel: 'gemini-3.1-flash-lite', limits: { text: 20 }, fetchImpl: silent.direct() });
    await expect(late.text({ agent: 'narrator', task: 'npc.reply', system: '', prompt: 'x' })).rejects.toThrow(/408/);
  });

  it('con «tutti» la rotta c’è anche senza chiavi di OpenRouter, e i mondi ci passano; con un elenco no', async () => {
    const { impl } = upstreams(() => json(chat('ok', {})));
    const all = new OpenRouterGate({ fetchImpl: impl, compatible: new CompatibleEndpoint(config('all'), impl) });
    const some = new OpenRouterGate({ fetchImpl: impl, compatible: new CompatibleEndpoint(config(new Set(['npc.reply'])), impl) });
    expect(worldsPayWith(all, { gemini: true, accounts: false })).toBeDefined();
    expect(worldsPayWith(some, { gemini: true, accounts: false })).toBeUndefined();
    const status = async (gate: OpenRouterGate) => {
      const req = new PassThrough() as any;
      Object.assign(req, { url: '/api/openrouter/status', method: 'GET', headers: { host: 'localhost:5173' }, socket: { remoteAddress: '127.0.0.1' } });
      req.end();
      return new Promise<any>((done) => {
        const res: any = { statusCode: 0, setHeader() {}, end: (s: string) => done(JSON.parse(s)), writeHead(c: number) { res.statusCode = c; } };
        openrouterRoute(gate, { access: { accounts: undefined, internal: 'segreto' }, models: true })(req, res, () => done(undefined));
      });
    };
    expect((await status(all)).available).toBe(true);
    expect((await status(some)).available).toBe(false);
  });
});

describe('la Genesi attraverso l’endpoint compatibile', () => {
  it('con tutti i compiti sull’endpoint che risponde come i modelli locali, il mondo è quello di prima, a costo zero', async () => {
    const direct = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(await direct.runGenesis('un regno di pastori sulle colline')).toBe(true);

    const pending = new Map<string, TextCall[]>();
    const key = (system: string, prompt: string) => `${system}\u0000${prompt}`;
    const mock = new MockAiModels();
    const { asked, impl } = upstreams(async (where, body) => {
      if (where !== 'compatibile') return json({ error: { message: 'OpenRouter non va toccato' } }, 500);
      const user = body.messages.find((m: any) => m.role === 'user').content;
      const prompt = typeof user === 'string' ? user : user.find((p: any) => p.type === 'text').text;
      const system = body.messages.find((m: any) => m.role === 'system')?.content ?? '';
      const call = pending.get(key(system, prompt))?.shift();
      if (!call) return json({ error: { message: 'chiamata sconosciuta' } }, 400);
      return json(chat(await mock.text(call), { prompt_tokens: 100, completion_tokens: 50 }));
    });
    class Tapped extends OpenRouterAiModels {
      async text(call: TextCall): Promise<string> {
        const k = key(call.system, call.prompt);
        pending.set(k, [...(pending.get(k) ?? []), call]);
        return super.text(call);
      }
    }
    const gate = new OpenRouterGate({ fetchImpl: impl, compatible: new CompatibleEndpoint(config('all'), impl) });
    const through = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new Tapped({ endpoint: 'openrouter:', textModel: 'gemini-3.1-flash-lite', limits: { text: 800 }, fetchImpl: gate.direct() }) });
    expect(await through.runGenesis('un regno di pastori sulle colline')).toBe(true);

    expect(asked.length).toBeGreaterThan(5);
    expect(asked.every((a) => a.where === 'compatibile' && a.body.model === 'gemma-4-31b')).toBe(true);
    const world = (k: Kernel) => Object.fromEntries(Object.entries(k.repo.working).filter(([p]) => p !== USAGE_FILE).map(([p, v]) => [p, v?.replace(/,\s*"usd": [0-9.e-]+/g, '').replace(/"hash":"[0-9a-f]+"/, '')]));
    // The local models write no list of outdoor things nor of the signs of the houses (T836) nor of the vehicles and the furniture (T823) and it is no fault of theirs; the same answer from a model that could is asked twice, and noted (T834).
    const { 'world/shortfalls.json': noted, ...same } = world(through);
    expect(JSON.parse(noted!).entries.map((e: { task: string; request: string }) => [e.task, e.request])).toEqual([['genesis.style', 'gli arredi all’aperto di questo universo'], ['genesis.style', 'gli ornamenti delle case di questo universo'], ['genesis.style', 'i mezzi, i mobili e le stanze di questo universo']]);
    expect(same).toEqual(world(direct));
    const usage = JSON.parse(through.repo.working[USAGE_FILE] ?? through.usage.toJson());
    const day = Object.keys(usage.days)[0];
    expect(Object.keys(usage.days[day])).toEqual(['compatibile/gemma-4-31b']);
    expect(through.usage.session.usd).toBe(0);
  }, 120_000);
});
