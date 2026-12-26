// A deferred generation makes the whole world in one run (T818): the budgets of a session (`ai.maxForges`, `ai.maxModels`…) are the game's, and
// what stops a run is the end of what lacks or what it spent; what one sees from the start comes first; the entries say who answered; a world
// lived in without a Genesis is never asked for one. Offline.

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { answer, diskQueueFetch, take } from '../server/subscriptionQueue';
import { Council, LOCAL_AUTHOR } from '../src/kernel/agents/council';
import { AnthropicAiModels } from '../src/kernel/ai/anthropic';
import { GeminiAiModels } from '../src/kernel/ai/gemini';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { AiModels, TextCall } from '../src/kernel/ai/models';
import { OpenRouterAiModels } from '../src/kernel/ai/openrouter';
import { answeringModelOf, QueueAiModels } from '../src/kernel/ai/subscription';
import { answeredBy, type CallRecord } from '../src/kernel/ai/usage';
import type { SculptRequest } from '../src/kernel/agents/sculptor';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { DeferredModels, deferredTable, fromStart, librarySooner, LIBRARY_STEP, runDeferred, START_SIGHT, stepsOf, type DeferredProgress, type DeferredRun, type StepGate, type WeeklyUsage } from '../src/kernel/deferred';
import { FURNITURE_KINDS, isKind } from '../src/kernel/furniture';
import { Kernel, type SeenModel } from '../src/kernel/kernel';
import type { LibraryGenre } from '../src/kernel/library';
import { livedIn, SEED_WORLD } from '../src/kernel/lived';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';

const json = (v: unknown) => JSON.stringify(v, null, 2) + '\n';

/** The local models as the queue of a subscription: they answer at once, and every call says who wrote it. */
class Queue extends MockAiModels {
  readonly name = 'abbonamento-claude' as 'offline';
  onCall?: AiModels['onCall'];
  constructor() {
    super();
    this.latency = 0;
    this.corruptRate = 0;
  }
  async text(call: TextCall): Promise<string> {
    const text = await super.text(call);
    const r: CallRecord = { model: 'abbonamento-claude', by: 'claude-opus-5-5', agent: call.agent, task: call.task, prompt: 1, cached: 0, output: 1, thoughts: 0 };
    this.onCall?.(r);
    call.onRecord?.(r);
    return text;
  }
}
/** The models of a game: not offline, not deferred. */
class Game extends Queue {
  readonly name = 'prova' as 'offline';
}

const THINGS = 60;
/** The kinds of furniture the library lacks: those the local Forge can make by their request. */
const PIECES = FURNITURE_KINDS.filter((k) => ['table', 'chair', 'bed', 'wardrobe', 'stove'].includes(k.key));
/**
 * A world lived in (no Genesis asked), whose library lacks five kinds of furniture and the models of sixty things no place has; what the
 * director would ask beside them is quiet.
 */
function lacking(ai: Record<string, unknown> = {}): FileMap {
  const files: FileMap = { ...bundledFiles };
  const cfg = JSON.parse(files['universe.json']);
  files['universe.json'] = json({ ...cfg, ai: { ...cfg.ai, coefficients: { ...cfg.ai.coefficients, inhabitants: 0, packs: 0 }, ...ai } });
  files['world/atlas.json'] = json({ regions: [] });
  files['world/cards.json'] = json({ uses: {}, chunks: { '9_9': { author: 'cartographer', payer: 'me', holder: 'me', name: 'Un luogo' } } });
  const index = JSON.parse(files['models/index.json']) as Record<string, { class?: string; name?: string }>;
  for (const [id, e] of Object.entries(index)) if (e.class === 'furniture' && PIECES.some((k) => isKind(k, { id, name: e.name ?? id }))) delete index[id];
  files['models/index.json'] = json(index);
  for (let i = 0; i < THINGS; i++) {
    const id = `obj.ciottolo-${i}`;
    files[`modules/${id}/manifest.json`] = json({ id, name: `Ciottolo ${i}`, kind: 'entity', version: '0.1.0', origin: 'cartografo', appearance: { glyph: 'o', color: '#888888', class: 'pebble', model: `obj-ciottolo-${i}`, look: 'un ciottolo tondo' } });
  }
  return files;
}

/** The deferred generation over a world in memory: what it did, and its progress. */
async function generate(files: FileMap, o: Partial<DeferredRun> & { tetto?: number; weekly?: () => Promise<WeeklyUsage | undefined>; chunks?: MemoryChunks } = {}) {
  const models = new DeferredModels(deferredTable(undefined), { claude: new Queue() });
  const { chunks, tetto, ...rest } = o;
  const k = await Kernel.boot({ files, store: memoryStore(), ai: models, chunks: chunks ?? new MemoryChunks() });
  let progress: DeferredProgress = { passi: [], tetto: tetto ?? 10 };
  const gate = { waiting: 0, commit: async () => null, flush: async () => 0, discard: () => 0 } as unknown as StepGate;
  const run: DeferredRun = { kernel: k, models, gate, progress: { load: () => structuredClone(progress), save: (p) => void (progress = structuredClone(p)) }, weekly: async () => ({ usato: 1, reset: 'x' }), theme: '', luoghi: 0, brani: 0, ...rest };
  return { k, out: await runDeferred(run), progress: () => progress };
}

describe('una generazione differita finisce il mondo in un giro (T818)', () => {
  it('cinque mobili e sessanta modelli che mancano: tutti in una corsa, oltre i tetti di una partita', async () => {
    const files = lacking({ maxForges: 3, maxModels: 40 });
    const { k, out } = await generate(files);
    expect(out.motivo).toBeUndefined();
    expect(out.esito).toBe('finito');
    const furniture = out.fatti.filter((id) => id.startsWith(`${LIBRARY_STEP}furniture:`));
    expect(furniture.map((id) => id.split(':')[2]).sort()).toEqual(PIECES.map((k) => k.key).sort());
    expect(k.libraryState().furnitureLacking).toEqual([]);
    const pebbles = out.fatti.filter((id) => id.startsWith('modello:obj-ciottolo-'));
    expect(pebbles).toHaveLength(THINGS);
    expect(k.sculpting.missing(true)).toEqual([]);
    // The things of the catalogue too, asked again as long as one comes: a step each, never the same name.
    expect(out.fatti.filter((id) => id.startsWith(`${LIBRARY_STEP}things:world`)).length).toBeGreaterThan(1);
    expect(new Set(out.fatti).size).toBe(out.fatti.length);
    // Who answered is in every entry: the model of the CLI, not the one of the settings.
    for (const id of pebbles) expect(k.forms.info(id.slice('modello:'.length))?.author).toBe('claude-opus-5-5');
    expect(k.files['models/obj-ciottolo-0.xml']).toContain('sculpted by claude-opus-5-5');
  }, 600_000);

  it('si ferma alla spesa: il tetto della settimana, con ciò che ha fatto tenuto', async () => {
    let used = 0;
    const { out, progress } = await generate(lacking(), { tetto: 5, weekly: async () => ({ usato: used++, reset: 'x' }) });
    expect(out.esito).toBe('tetto');
    expect(out.fatti).toHaveLength(4);
    expect(progress().passi).toEqual(out.fatti);
    // What one sees first: the furniture of the rooms before the things no place has yet.
    expect(out.fatti.some((id) => id.startsWith('modello:'))).toBe(false);
  }, 300_000);

  it('i numeri scritti a mano valgono ancora: --modelli, --libreria', async () => {
    const { out } = await generate(lacking(), { modelli: 2, libreria: 1 });
    expect(out.esito).toBe('finito');
    expect(out.fatti.filter((id) => id.startsWith('modello:'))).toHaveLength(2);
    expect(out.fatti.filter((id) => id.startsWith(LIBRARY_STEP))).toHaveLength(1);
  }, 300_000);

  it('la stessa libreria in partita si ferma ai tetti di oggi', async () => {
    const k = await Kernel.boot({ files: lacking({ maxForges: 3, maxModels: 5 }), store: memoryStore(), ai: new Game() });
    expect(k.deferred).toBe(false);
    let forged = 0;
    for (let d = k.enriching.deficits().find((x) => x.genre === 'furniture' && k.enriching.askable(x)); d; d = k.enriching.deficits().find((x) => x.genre === 'furniture' && k.enriching.askable(x))) {
      await k.enriching.make(d);
      if (++forged > 5) break;
    }
    expect(forged).toBe(3);
    expect(k.rhythmLeft('furniture')).toBe(false);
    expect(k.libraryState().furnitureLacking!.length).toBeGreaterThan(0);
    // The Sculptor's: the three pieces, then up to five models.
    for (let i = 0; k.sculpting.blocked() === undefined && i < 20; i++) await k.sculpting.make(k.sculpting.missing()[0]);
    expect(k.sculpting.count).toBe(5);
    expect(k.sculpting.blocked()).toMatch(/ha già scritto i 5 modelli/);
    k.sculpting.pump();
    expect(k.sculpting.working).toBe(false);
    expect([k.budgetCap('maxCast'), k.budgetCap('maxPacks'), k.budgetCap('maxPieces'), k.budgetCap('maxText')]).toEqual([3, 4, 8, 800]);
    expect(k.ai.limits.text).toBe(800);
  }, 300_000);
});

describe('prima ciò che si vede alla partenza (T818)', () => {
  const req = (id: string, classe: string): SculptRequest => ({ id, nome: id, aspetto: id, classe }) as SculptRequest;

  it('case, mezzi e vagoni, mobili delle stanze, il resto; poi per distanza; in fondo ciò che nessun luogo mostra', () => {
    const seen = new Map<string, SeenModel>([
      ['casa-lontana', { away: 6, ride: false }],
      ['casa', { away: 2, ride: false }],
      ['pozzo', { away: 0, ride: false }],
      ['vespa', { away: 1, ride: true }],
      ['vagone', { away: 0, ride: true }],
      ['divano', { away: 1, ride: false }],
      ['fontana', { away: 0, ride: false }],
      ['tram-lontano', { away: 4, ride: true }],
      ['albero-lontano', { away: 4, ride: false }],
    ]);
    const asked = [req('chiave', 'object'), req('fontana', 'object'), req('albero-lontano', 'tree'), req('tram-lontano', 'railcar'), req('casa-lontana', 'structure'), req('divano', 'furniture'), req('vespa', 'object'), req('vagone', 'railcar'), req('pozzo', 'building'), req('casa', 'structure')];
    expect(fromStart(asked, seen).map((r) => r.id)).toEqual(['casa', 'pozzo', 'vespa', 'vagone', 'divano', 'fontana', 'tram-lontano', 'albero-lontano', 'casa-lontana', 'chiave']);
    // The same place and the same kind: the order of before, which groups the trades for the cache.
    expect(fromStart([req('b', 'object'), req('a', 'object')], new Map()).map((r) => r.id)).toEqual(['b', 'a']);
  });

  it('la libreria: la terra della partenza, i mezzi, i mobili, ciò che non ha un luogo, le terre lontane', () => {
    const d = (genre: LibraryGenre, distance: number) => librarySooner({ genre, distance });
    expect([d('distribution', 0), d('structure', START_SIGHT), d('promise', Infinity), d('nets', 9)]).toEqual([0, 0, 0, 0]);
    expect([d('rides', Infinity), d('furniture', Infinity), d('openings', Infinity), d('things', Infinity), d('names', Infinity)]).toEqual([1, 2, 2, 3, 3]);
    expect([d('structure', 3), d('names', 12), d('promise', 7)]).toEqual([4, 4, 4]);
  });

  it('nel mondo: i luoghi attorno alla partenza e i loro modelli vengono prima dei luoghi lontani', async () => {
    const files = lacking();
    // The houses of its lots are still to sculpt.
    const terrain = JSON.parse(files['modules/world.terrain/manifest.json']);
    files['modules/world.terrain/manifest.json'] = json({ ...terrain, commonHouse: 'un condominio di quattro piani con i balconi' });
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new DeferredModels(deferredTable(undefined), { claude: new Queue() }), chunks: new MemoryChunks() });
    const gate = { waiting: 0, commit: async () => null } as unknown as StepGate;
    const ids: string[] = [];
    const shown = new Map<string, number>();
    // The places are composed, the models only listed: what each step is and where what it makes is seen.
    for await (const s of stepsOf(k, { luoghi: 30, libreria: 0, brani: 0, modelli: 400, gate } as DeferredRun, new Set())) {
      ids.push(s.id);
      if (s.id.startsWith('luogo:')) expect(await s.run()).toBe(true);
      else if (s.id.startsWith('modello:')) shown.set(s.id, k.seenFromStart().get(s.id.slice(8))?.away ?? Infinity);
    }
    const at = (id: string) => {
      const [x, y] = id.slice(6).split(',').map(Number);
      return Math.max(Math.abs(x), Math.abs(y));
    };
    const places = ids.filter((id) => id.startsWith('luogo:'));
    expect(places).toHaveLength(30);
    expect(new Set(places).size).toBe(30);
    const far = ids.findIndex((id) => id.startsWith('luogo:') && at(id) > START_SIGHT);
    const before = ids.slice(0, far).filter((id) => id.startsWith('modello:')), after = ids.slice(far).filter((id) => id.startsWith('modello:'));
    expect(before[0]).toMatch(/^modello:casa-comune-/);
    expect(before.every((id) => shown.get(id)! <= START_SIGHT)).toBe(true);
    expect(after.every((id) => shown.get(id)! > START_SIGHT)).toBe(true);
    // The pebbles, which no place shows, last of all.
    expect(after.slice(-THINGS).every((id) => id.startsWith('modello:obj-ciottolo-'))).toBe(true);
  }, 300_000);
});

describe('chi ha risposto (T818)', () => {
  let dir: string | undefined;
  afterEach(() => dir && rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));

  /** Who the Council says wrote the answer of a call through these models. */
  async function writer(ai: AiModels, model = 'gemini-3.8-flash'): Promise<string | undefined> {
    let by: string | undefined;
    const c = new Council(ai, () => ({ files: bundledFiles, palette: {}, strata: {}, catalog: [], graph: () => ({ nodes: [], links: [] }) as never }) as never);
    await c.write('sculptor', 'model.sculpt', 'scolpisci', { model, onAnswered: (m) => (by = m), data: { request: { nome: 'x', classe: 'object' }, classe: 'object' } });
    return by;
  }
  const reply = (body: unknown) => (async () => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })) as unknown as typeof fetch;

  it('la coda: il modello che la CLI dice, altrimenti quello chiesto alla coda; il registro resta quello dell’abbonamento', async () => {
    dir = mkdtempSync(path.join(tmpdir(), 'quine-autore-'));
    const d = dir;
    const serve = async (model?: string) => {
      for (;;) {
        const r = await take(d, 'claude');
        if (r) return void (await answer(d, r.id, { text: '<one/>', ...(model ? { model } : {}) }));
        await new Promise((res) => setTimeout(res, 2));
      }
    };
    const ask = async (said: string | undefined, told?: string) => {
      const records: CallRecord[] = [];
      const q = new QueueAiModels({ provider: 'claude', fetchImpl: diskQueueFetch(d), poll: 2, ...(told ? { model: told } : {}) });
      q.onCall = (r) => records.push(r);
      const [by] = await Promise.all([writer(q), serve(said)]);
      return { by, model: records[0].model };
    };
    expect(await ask('claude-opus-5-5[1m]')).toEqual({ by: 'claude-opus-5-5', model: 'abbonamento-claude' });
    expect(await ask(undefined, 'claude-sonnet-5-5')).toEqual({ by: 'claude-sonnet-5-5', model: 'abbonamento-claude' });
    // A CLI that says nothing, told nothing: the subscription, never the model of the settings.
    expect((await ask(undefined)).by).toBe('abbonamento-claude');
    expect([answeringModelOf('claude-opus-5-5-20260101'), answeringModelOf('../x'), answeringModelOf('<b>'), answeringModelOf(7)]).toEqual(['claude-opus-5-5-20260101', undefined, undefined, undefined]);
  });

  it('la via diretta, Google, OpenRouter e i modelli locali', async () => {
    const anthropic = new AnthropicAiModels({ fetchImpl: reply({ content: [{ type: 'text', text: '<one/>' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } }), textModel: 'claude-opus-5-5', limits: { text: 5 }, only: 'claude-sonnet-5-5' });
    expect(await writer(anthropic)).toBe('claude-sonnet-5-5');
    const gemini = new GeminiAiModels({ fetchImpl: reply({ candidates: [{ content: { parts: [{ text: '<one/>' }] }, finishReason: 'STOP' }], usageMetadata: {} }), textModel: 'gemini-3.1-flash-lite', limits: { text: 5 } } as never);
    expect(await writer(gemini)).toBe('gemini-3.8-flash');
    const router = new OpenRouterAiModels({ fetchImpl: reply({ choices: [{ message: { content: '<one/>' }, finish_reason: 'stop' }], usage: { prompt_tokens: 1, completion_tokens: 1 } }), textModel: 'gemini-3.1-flash-lite', limits: { text: 5 } });
    expect(await writer(router)).toMatch(/gemini-3\.8-flash/);
    expect(await writer(new MockAiModels())).toBe(LOCAL_AUTHOR);
    expect(answeredBy({ model: 'a' })).toBe('a');
  });

  it('gli interni e i brani dicono chi ha risposto, e una voce già scritta resta com’è', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new Game() });
    const authors = () => Object.fromEntries(Object.entries(JSON.parse(k.files['models/index.json']) as Record<string, { author?: string }>).map(([id, e]) => [id, e.author]));
    const before = authors();
    const r = await k.composing.make({ richiesta: 'un brano per il bosco', nome: 'Il bosco di prova', uso: 'music', ambienti: ['forest'] });
    expect(r.ok, r.summary).toBe(true);
    const after = authors();
    const made = Object.keys(after).filter((id) => !(id in before));
    expect(made).toHaveLength(1);
    expect(after[made[0]]).toBe('claude-opus-5-5');
    expect(k.files[`models/${made[0]}.xml`]).toContain('scritto da claude-opus-5-5');
    for (const [id, a] of Object.entries(before)) expect(after[id], id).toBe(a);
  }, 120_000);
});

describe('un mondo vissuto senza la sua Genesi nella storia (T818)', () => {
  const person = (over: Record<string, unknown>) => json({ people: [{ name: 'Ottone', kind: 'npc.villager', job: 'pastore', family: [], routine: [], ...over }], expected: [] });
  const card = { author: 'narrator', payer: 'me', holder: 'me' };

  it('la bibbia, la gente e i luoghi del Concilio dicono che è vissuto; il seme, il master e ciò che posa il kernel no', () => {
    expect(JSON.parse(bundledFiles['world/bible.json']).title).toBe(SEED_WORLD);
    expect(livedIn(bundledFiles)).toBe(false);
    expect(livedIn({ ...bundledFiles, 'world/bible.json': json({ title: 'Borgoleone' }) })).toBe(true);
    expect(livedIn({ ...bundledFiles, 'world/people.json': person({ card }) })).toBe(true);
    expect(livedIn({ ...bundledFiles, 'world/cards.json': json({ uses: {}, chunks: { '0_0': { ...card, name: 'Prato' } } }) })).toBe(true);
    // An individual the master declared for the campaign, one of a reserve, an atlas of the kernel's, files that do not read.
    expect(livedIn({ ...bundledFiles, 'world/people.json': person({ card, declared: { place: 'Lago' } }) })).toBe(false);
    expect(livedIn({ ...bundledFiles, 'world/people.json': json({ people: [], reserve: [{ world: SEED_WORLD, members: [] }] }) })).toBe(false);
    expect(livedIn({ ...bundledFiles, 'world/cards.json': json({ uses: { a: {} }, chunks: {} }), 'world/state.json': '{}' })).toBe(false);
    for (const bad of ['', 'null', '[]', '{"people":{}}', '{"people":[null,7]}', '{"chunks":[]}', '{"title":7}']) expect(livedIn({ 'world/bible.json': bad, 'world/people.json': bad, 'world/cards.json': bad }), bad).toBe(false);
  });

  it('il kernel non chiede una Genesi sopra di lui, né la generazione differita; un universo appena nato sì', async () => {
    const fresh = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(fresh.needsGenesis()).toBe(true);
    const files = { ...bundledFiles, 'world/people.json': person({ card }) };
    const { k, out } = await generate(files, { libreria: 0, modelli: 0 });
    expect(k.needsGenesis()).toBe(false);
    expect(out).toEqual({ esito: 'finito', fatti: [] });
  }, 120_000);
});
