// The assistant of the MarkovJunior editor (T626, ADR-0322): a question made again field by field, the prompt the server builds from the seed, the
// bodies of the three doors, the answer read, and the route's two ways (the player's key; the author's keys alone on this machine). Offline:
// the providers are fakes. The security of the route is in tests/sicurezza/assistente.test.ts.

import { describe, expect, it } from 'vitest';
import {
  ASSISTANT_DEFAULT_MODEL,
  ASSISTANT_LIMITS,
  ASSISTANT_MAX_TOKENS,
  assistantPrompt,
  assistantRequest,
  cleanState,
  pngOf,
  readAssistantAnswer,
  WHOLE_PROGRAM_TOKENS,
  type AssistantRequest,
} from '../src/mj/assistant';
import { ASSISTANT_MEDIA_RESOLUTION, ASSISTANT_THINKING, anthropicAssistantBody, answerText, assistantSystem, EDITOR_SECTION, geminiAssistantBody, openRouterAssistantBody, seedPromptsFrom } from '../server/assistant';
import { SEED_ASSISTANT_PROMPTS } from '../server/assistantSeed';
import { chatRequest } from '../server/openrouterProxy';
import { messagesRequest } from '../server/anthropicProxy';
import { SCULPTOR_PROMPT, sectionPath } from '../src/kernel/agents/sculptor';
import { estimateTokens } from '../src/mj/trace';
import { ANSWER, png, serveAssistant } from './sicurezza/fixtures/assistente';
import { SOLO } from '../src/kernel/wanderers';

const PROMPTS = seedPromptsFrom(process.cwd());
const SMALL = '<markov values="BW" size="4 4 4">\n  <one in="B" out="W"/>\n  <one in="W" out="B"/>\n</markov>';
const ok = (raw: Record<string, unknown>): AssistantRequest => {
  const r = assistantRequest(raw);
  if ('reason' in r) throw new Error(r.reason);
  return r;
};

describe('la domanda, rifatta dai campi', () => {
  it('prende solo i campi nominati; il modello dall’elenco, Flash se non detto; una classe che non c’è è un oggetto', () => {
    const r = ok({ prompt: ' Perché? ', class: 'nave-volante', size: 'enorme', code: SMALL, system: 'altro', messages: [], provider: { zdr: false }, tools: [1] });
    expect(r).toEqual({ model: ASSISTANT_DEFAULT_MODEL, prompt: 'Perché?', class: 'object', code: SMALL });
    expect(ok({ prompt: 'x', model: 'claude-opus-5-5', class: 'structure', size: 'large', semantics: 'mj' })).toMatchObject({ model: 'claude-opus-5-5', class: 'structure', size: 'large', semantics: 'mj' });
    expect(assistantRequest({ prompt: 'x', model: 'claude-fable-5-1' })).toMatchObject({ status: 403 });
    expect(assistantRequest({ prompt: '   ' })).toMatchObject({ status: 400 });
    expect(assistantRequest([])).toMatchObject({ status: 400 });
  });

  it('ogni campo entro il suo tetto: oltre si rifiuta, non si taglia', () => {
    expect(assistantRequest({ prompt: 'x'.repeat(ASSISTANT_LIMITS.prompt + 1) })).toMatchObject({ status: 413 });
    expect(assistantRequest({ prompt: 'x', code: 'é'.repeat(ASSISTANT_LIMITS.code / 2 + 1) })).toMatchObject({ status: 413 });
    expect(assistantRequest({ prompt: 'x', voxels: 'v'.repeat(ASSISTANT_LIMITS.voxels + 1) })).toMatchObject({ status: 413 });
    expect(assistantRequest({ prompt: 'x', error: 'e'.repeat(ASSISTANT_LIMITS.error + 1) })).toMatchObject({ status: 413 });
    expect(assistantRequest({ prompt: 'x', previous: { prompt: 'p', say: 's'.repeat(ASSISTANT_LIMITS.previousSay + 1) } })).toMatchObject({ status: 413 });
    expect(assistantRequest({ prompt: 'x', part: { from: 5, to: 4, text: 'a' } })).toMatchObject({ status: 400 });
    expect(ok({ prompt: 'x', part: { from: 3, to: 4, text: 'a\nb', extra: 1 } }).part).toEqual({ from: 3, to: 4, text: 'a\nb' });
  });

  it('la foto è un PNG letto dalla sua intestazione: al più 1024 px di lato e un megabyte', () => {
    expect(pngOf(png(849, 600))).toMatchObject({ width: 849, height: 600 });
    expect(ok({ prompt: 'x', photo: png(1024, 768) }).photo).toBeDefined();
    expect(assistantRequest({ prompt: 'x', photo: png(1025, 10) })).toMatchObject({ status: 413 });
    expect(assistantRequest({ prompt: 'x', photo: png(0, 10) })).toMatchObject({ status: 413 });
    expect(assistantRequest({ prompt: 'x', photo: png(100, 100, ASSISTANT_LIMITS.photoBytes) })).toMatchObject({ status: 413 });
    expect(assistantRequest({ prompt: 'x', photo: 'data:image/jpeg;base64,/9j/4AAQ' })).toMatchObject({ status: 400 });
    expect(assistantRequest({ prompt: 'x', photo: 'https://altro.example/foto.png' })).toMatchObject({ status: 400 });
    expect(assistantRequest({ prompt: 'x', photo: `data:image/png;base64,${Buffer.from('non sono un png, davvero no').toString('base64')}` })).toMatchObject({ status: 400 });
  });

  it('lo stato del debugger rifatto dai campi di DebugState: il resto cade, i numeri sono numeri', () => {
    const state = cleanState({
      seed: 7,
      size: [8, 8, 4],
      step: 20,
      actions: 19,
      over: false,
      finished: 'sì',
      why: 'breakpoint',
      current: 2,
      chain: [1, 2, 'tre'],
      nodes: [{ id: 1, depth: 0, type: 'markov', name: 'markov', line: 1, end: 4, runs: 19, cells: 30, first: 1, last: 19, changes: { 'B→W': 10, ['x'.repeat(80)]: 1 }, entries: 1, html: '<script>' }, { senzaId: true }],
      breakpoints: [3],
      semantics: 'mj',
      matches: { node: 2, step: 20, fits: [4], changes: [1], matches: 4, perRule: [4], expected: 1, ceiling: false, spent: false, extra: 'x' },
      secret: 'via',
    })!;
    expect(state).toMatchObject({ seed: 7, size: [8, 8, 4], step: 20, finished: false, why: 'breakpoint', chain: [1, 2], semantics: 'mj' });
    expect(state.nodes).toHaveLength(1);
    expect(state.nodes[0]).not.toHaveProperty('html');
    expect(Object.keys(state.nodes[0].changes!)).toEqual(['B→W', 'x'.repeat(40)]);
    expect(state.matches).not.toHaveProperty('extra');
    expect(state).not.toHaveProperty('secret');
    const huge = { nodes: Array.from({ length: 4000 }, (_, i) => ({ id: i, name: 'n'.repeat(200) })) };
    expect(assistantRequest({ prompt: 'x', state: huge })).toMatchObject({ status: 413 });
  });

  it('il testo per il modello: la domanda, poi ogni allegato sotto il suo titolo; le righe di una porzione con il loro numero', () => {
    const text = assistantPrompt(ok({ prompt: 'Perché non finisce?', class: 'furniture', code: SMALL, part: { from: 2, to: 3, text: '  <one in="B" out="W"/>\n  <one in="W" out="B"/>' }, error: 'riga 2: errore', previous: { prompt: 'Prima', say: 'Detto' } }));
    expect(text.indexOf('## The question before')).toBeLessThan(text.indexOf('## Question'));
    expect(text).toContain('## Program\n```xml\n<markov');
    expect(text).toContain('## Lines 2-3 of the program\n```xml\n2:   <one in="B" out="W"/>\n3:   <one');
    expect(text).toContain('## Error\nriga 2: errore');
    expect(text).toContain('or the whole program');
    expect(assistantPrompt(ok({ prompt: 'x', code: '<a/>\n'.repeat(WHOLE_PROGRAM_TOKENS) }))).toContain('Edits only');
  });
});

describe('la risposta, letta senza fidarsi', () => {
  it('spiegazione e sostituzioni; il programma intero solo se allegato intero e piccolo', () => {
    const answer = JSON.stringify({ say: 'ecco', edits: [{ find: 'B', replace: 'W' }, { find: '', replace: 'x' }, { find: 3 }, 'no'], program: SMALL });
    expect(readAssistantAnswer(answer, { code: SMALL })).toEqual({ say: 'ecco', edits: [{ find: 'B', replace: 'W' }], program: SMALL });
    expect(readAssistantAnswer(answer, {}).program).toBeNull();
    const big = '<a/>\n'.repeat(WHOLE_PROGRAM_TOKENS);
    expect(estimateTokens(big)).toBeGreaterThan(WHOLE_PROGRAM_TOKENS);
    expect(readAssistantAnswer(answer, { code: big }).program).toBeNull();
    expect(readAssistantAnswer('```json\n' + answer + '\n```', { code: SMALL }).edits).toHaveLength(1);
    expect(readAssistantAnswer('Non è JSON.', {})).toEqual({ say: 'Non è JSON.', edits: [], program: null });
    const many = JSON.stringify({ say: 's', edits: Array.from({ length: 100 }, (_, i) => ({ find: `f${i}`, replace: 'r' })) });
    expect(readAssistantAnswer(many, {}).edits).toHaveLength(64);
  });
});

describe('il prompt del server', () => {
  it('dal seme: il nucleo, la sezione del mestiere che specialtyOf sceglie, la sezione dell’editor; senza le note', () => {
    expect(PROMPTS[SCULPTOR_PROMPT]).toBeTruthy();
    expect(PROMPTS[EDITOR_SECTION]).toContain('## In the editor');
    const joiner = assistantSystem(PROMPTS, { class: 'furniture' });
    expect(joiner.specialty).toBe('joiner');
    expect(joiner.system).toContain('## Your trade: the joiner');
    expect(joiner.system.trimEnd().endsWith(PROMPTS[EDITOR_SECTION].trimEnd().split('\n').pop()!)).toBe(true);
    expect(joiner.system).not.toMatch(/^\s*<!--/m);
    expect(assistantSystem(PROMPTS, { class: 'tree' }).specialty).toBe('landscaper');
    expect(assistantSystem(PROMPTS, { class: 'structure', size: 'large' }).specialty).toBe('architect');
    expect(assistantSystem(PROMPTS, { class: 'structure', size: 'large' }).system).toContain('## In the editor');
  });

  it('il server di produzione ha nella sua build gli stessi file del seme', () => {
    expect(Object.keys(SEED_ASSISTANT_PROMPTS).sort()).toEqual(Object.keys(PROMPTS).sort());
    for (const [p, text] of Object.entries(PROMPTS)) expect(SEED_ASSISTANT_PROMPTS[p], p).toBe(text);
    expect(SEED_ASSISTANT_PROMPTS[sectionPath('joiner')]).toBeTruthy();
  });
});

describe('i corpi delle tre porte', () => {
  const r = ok({ prompt: 'Perché?', class: 'furniture', code: SMALL, photo: png(64, 64) });
  const { system } = assistantSystem(PROMPTS, r);

  it('OpenRouter: l’id dell’elenco, la foto come immagine, lo schema, il tetto dei token, la ritenzione zero che il varco tiene', () => {
    const body = openRouterAssistantBody(r, system)!;
    const made = chatRequest(body);
    if ('error' in made) throw new Error(made.error);
    const sent = JSON.parse(made.body);
    expect(sent.model).toBe('google/gemini-3.8-flash');
    expect(sent.provider).toEqual({ require_parameters: true, data_collection: 'deny', zdr: true });
    expect(sent.max_tokens).toBe(ASSISTANT_MAX_TOKENS);
    expect(sent.response_format.json_schema.schema.required).toEqual(['say', 'edits', 'program']);
    expect(sent.messages[0]).toEqual({ role: 'system', content: system });
    expect(sent.messages[1].content[1].image_url.url).toBe(r.photo);
    // T631: Gemini ragiona poco (al predefinito pensava fino al tetto e la risposta arrivava tagliata); Claude senza ragionamento.
    expect(sent.reasoning).toEqual({ effort: ASSISTANT_THINKING, exclude: true });
    const opus = JSON.parse(openRouterAssistantBody({ ...r, model: 'claude-opus-5-5' }, system)!);
    expect(opus.messages[0].content[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(opus.reasoning).toBeUndefined();
    // Sonnet and Haiku are on OpenRouter's list since T627; a model that is not on it has no body.
    expect(JSON.parse(openRouterAssistantBody({ ...r, model: 'claude-sonnet-5-5' }, system)!).model).toBe('anthropic/claude-sonnet-5.5');
    expect(JSON.parse(openRouterAssistantBody({ ...r, model: 'claude-haiku-5-5' }, system)!).model).toBe('anthropic/claude-haiku-5.5');
    expect(openRouterAssistantBody({ ...r, model: 'gpt-not-on-the-list' as AssistantRequest['model'] }, system)).toBeUndefined();
  });

  it('senza zdr nel corpo, il varco non la aggiunge: la ritenzione zero la chiede chi porta il testo del viandante', () => {
    const made = chatRequest(JSON.stringify({ model: 'google/gemini-3.8-flash', messages: [{ role: 'user', content: 'x' }], provider: { zdr: 'sì', order: ['altro'] } }));
    if ('error' in made) throw new Error(made.error);
    expect(JSON.parse(made.body).provider).toEqual({ require_parameters: true, data_collection: 'deny' });
  });

  it('Google e Anthropic: il sistema, la foto inline, lo schema; il corpo di Anthropic passa il suo varco com’è', () => {
    const g = JSON.parse(geminiAssistantBody(r, system));
    expect(g.systemInstruction.parts[0].text).toBe(system);
    expect(g.contents[0].parts[1].inlineData.mimeType).toBe('image/png');
    expect(g.generationConfig).toMatchObject({ responseMimeType: 'application/json', maxOutputTokens: ASSISTANT_MAX_TOKENS });
    // T631: il ragionamento basso, e la foto a risoluzione bassa sulla via diretta (≈ 260 token invece di ≈ 1 080, le stesse risposte).
    expect(g.generationConfig.thinkingConfig).toEqual({ thinkingLevel: ASSISTANT_THINKING });
    expect(g.generationConfig.mediaResolution).toBe(ASSISTANT_MEDIA_RESOLUTION);
    expect(JSON.parse(geminiAssistantBody({ ...r, photo: undefined }, system)).generationConfig.mediaResolution).toBeUndefined();
    const a = anthropicAssistantBody({ ...r, model: 'claude-sonnet-5-5' }, system);
    const made = messagesRequest(a);
    if ('error' in made) throw new Error(made.error);
    expect(made.body.output_config).toMatchObject({ format: { type: 'json_schema' } });
    expect((made.body.messages as any)[0].content[1].source.media_type).toBe('image/png');
    expect(made.maxTokens).toBe(ASSISTANT_MAX_TOKENS);
  });

  it('il testo e il costo di ogni risposta', () => {
    const text = JSON.stringify(ANSWER);
    expect(answerText('openrouter', 'gemini-3.8-flash', JSON.stringify({ choices: [{ message: { content: text } }], usage: { cost: 0.01 } }))).toEqual({ text, usd: 0.01 });
    expect(answerText('gemini', 'gemini-3.8-flash', JSON.stringify({ candidates: [{ content: { parts: [{ text: 'no', thought: true }, { text }] } }], usageMetadata: { promptTokenCount: 1e6, candidatesTokenCount: 0 } }))?.text).toBe(text);
    expect(answerText('anthropic', 'claude-haiku-5-5', JSON.stringify({ content: [{ type: 'text', text }], usage: { input_tokens: 10, output_tokens: 10 } }))?.text).toBe(text);
    expect(answerText('openrouter', 'gemini-3.8-flash', 'non json')).toBeUndefined();
  });
});

describe('le due vie della rotta', () => {
  const question = { prompt: 'Perché la riga 3 non fa niente?', class: 'furniture', code: SMALL };

  it('via A: la chiave di OpenRouter del giocatore, con la ritenzione zero; la risposta letta, col costo detto', async () => {
    const s = await serveAssistant({ author: true });
    try {
      s.openrouter.setKey(SOLO, 'sk-or-v1-chiavedelgiocatore');
      const r = await s.ask({ body: question });
      expect(r.status).toBe(200);
      expect(r.body).toEqual({ ok: true, via: 'own', model: 'gemini-3.8-flash', usd: 0.0123, ...ANSWER });
      expect(s.calls).toHaveLength(1);
      expect(s.calls[0].url).toMatch(/openrouter\.ai\/api\/v1\/chat\/completions$/);
      expect(s.calls[0].headers.Authorization).toBe('Bearer sk-or-v1-chiavedelgiocatore');
      expect(s.calls[0].body.provider.zdr).toBe(true);
    } finally {
      await s.close();
    }
  });

  it('via B, da soli su questa macchina senza una chiave propria: Gemini a Google, Claude ad Anthropic', async () => {
    const s = await serveAssistant({ author: true });
    try {
      const g = await s.ask({ body: question });
      expect(g.status).toBe(200);
      expect(g.body).toMatchObject({ ok: true, via: 'author', model: 'gemini-3.8-flash', say: ANSWER.say });
      expect(s.calls[0].url).toMatch(/generativelanguage.*gemini-3\.8-flash:generateContent$/);
      const c = await s.ask({ body: { ...question, model: 'claude-haiku-5-5' } });
      expect(c.status).toBe(200);
      expect(c.body).toMatchObject({ via: 'author', model: 'claude-haiku-5-5', edits: ANSWER.edits });
      expect(s.calls[1].url).toMatch(/anthropic\.com\/v1\/messages$/);
    } finally {
      await s.close();
    }
  });

  it('via B senza le chiavi di Google e di Anthropic: OpenRouter con la chiave del server, se c’è; altrimenti lo dice', async () => {
    const s = await serveAssistant({ author: 'senza chiavi', serverKey: 'sk-or-v1-chiavedelserver' });
    try {
      const r = await s.ask({ body: question });
      expect(r.status).toBe(200);
      expect(r.body.via).toBe('author');
      expect(s.calls[0].headers.Authorization).toBe('Bearer sk-or-v1-chiavedelserver');
      // Without a key of Anthropic, Claude too goes to OpenRouter with the server's key (Sonnet is on its list since T627).
      const sonnet = await s.ask({ body: { ...question, model: 'claude-sonnet-5-5' } });
      expect(sonnet.status).toBe(200);
      expect(sonnet.body).toMatchObject({ via: 'author', model: 'claude-sonnet-5-5' });
      expect(s.calls[1].headers.Authorization).toBe('Bearer sk-or-v1-chiavedelserver');
      expect(s.calls[1].body.model).toBe('anthropic/claude-sonnet-5.5');
    } finally {
      await s.close();
    }
    const none = await serveAssistant({ author: 'senza chiavi' });
    try {
      expect((await none.ask({ body: question })).status).toBe(503);
      expect(none.calls).toHaveLength(0);
    } finally {
      await none.close();
    }
  });

  it('la domanda di prima: solo domanda e spiegazione arrivano al modello', async () => {
    const s = await serveAssistant({ author: true });
    try {
      await s.ask({ body: { ...question, previous: { prompt: 'Che fa?', say: 'Cambia B in W.', code: 'vecchio' } } });
      const text = s.calls[0].body.contents[0].parts[0].text as string;
      expect(text).toContain('## The question before\nChe fa?');
      expect(text).not.toContain('vecchio');
    } finally {
      await s.close();
    }
  });
});
