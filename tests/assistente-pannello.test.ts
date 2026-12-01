// The assistant's panel in the editor, its pure part (T629, A4 of T521, ADR-0322): the models, the boxes and their defaults, the price of a
// question before it goes, what the route answers read by its type, the cost said after.

import { describe, expect, it } from 'vitest';
import { ASSISTANT_DEFAULT_MODEL, ASSISTANT_MAX_TOKENS, ASSISTANT_MODELS } from '../src/mj/assistant';
import { assistantBody, questionTokens } from '../src/mj/assistantAttachments';
import { priceOf } from '../src/kernel/ai/prices';
import {
  BOXES,
  MODEL_CHOICES,
  SYSTEM_TOKENS,
  WHOLE_CODE_TOKENS,
  architectFor,
  boxLabel,
  bytesWords,
  checkedBoxes,
  costWords,
  defaultChecks,
  estimateQuestion,
  expectedOutput,
  EXPECTED_OUTPUT,
  modelOr,
  readReply,
  systemTokens,
  tokenWords,
  usdOf,
  usdWords,
  type Availability,
} from '../lab/editor/assistantlogic';

const BARREL = `<sequence values="BW" origin="True">\n  <one in="B" out="W"/>\n</sequence>`;

describe('il pannello dell’assistente: i modelli', () => {
  it('offre i quattro modelli della rotta, Flash per primo e predefinito, ognuno col suo prezzo', () => {
    expect(MODEL_CHOICES.map((c) => c.id).sort()).toEqual([...ASSISTANT_MODELS].sort());
    expect(MODEL_CHOICES[0].id).toBe(ASSISTANT_DEFAULT_MODEL);
    expect(MODEL_CHOICES.find((c) => c.id === 'claude-opus-5-5')!.label).toMatch(/forte/);
    for (const c of MODEL_CHOICES) expect(priceOf(c.id, '2026-12-01'), c.id).toBeDefined();
  });

  it('un modello tenuto dalla pagina che non è dell’elenco torna al predefinito', () => {
    expect(modelOr('claude-haiku-5-5')).toBe('claude-haiku-5-5');
    expect(modelOr('claude-fable-5-1')).toBe(ASSISTANT_DEFAULT_MODEL);
    expect(modelOr(null)).toBe(ASSISTANT_DEFAULT_MODEL);
    expect(modelOr({})).toBe(ASSISTANT_DEFAULT_MODEL);
  });
});

describe('il pannello dell’assistente: il prezzo prima di mandare', () => {
  it('il sistema è il nucleo e la sezione del mestiere, quella dell’Architetto per una struttura che cresce a regole', () => {
    expect(architectFor('structure')).toBe(true);
    expect(architectFor('structure', 'medium')).toBe(false);
    expect(architectFor('furniture')).toBe(false);
    expect(architectFor('non-una-classe')).toBe(false);
    expect(systemTokens('gemini', 'furniture')).toBe(SYSTEM_TOKENS.gemini.core + SYSTEM_TOKENS.gemini.section);
    expect(systemTokens('claude', 'structure')).toBe(SYSTEM_TOKENS.claude.core + SYSTEM_TOKENS.claude.architect);
    // Le uscite misurate nella prova pagata (T631): Flash scrive poco, Claude di più, una struttura di più su Claude.
    expect(expectedOutput('gemini', 'furniture')).toBe(EXPECTED_OUTPUT.gemini.small);
    expect(expectedOutput('claude', 'furniture')).toBe(EXPECTED_OUTPUT.claude.small);
    expect(expectedOutput('claude', 'structure')).toBe(EXPECTED_OUTPUT.claude.structure);
    expect(EXPECTED_OUTPUT.claude.structure).toBeGreaterThan(EXPECTED_OUTPUT.claude.small);
    expect(EXPECTED_OUTPUT.gemini.small).toBeLessThan(EXPECTED_OUTPUT.claude.small);
  });

  it('il prezzo è quello dell’elenco alla data: il barile del § 6 su Flash sta vicino a 1,5 centesimi', () => {
    // § 6: 9 400 token in ingresso e 2 000 in uscita su Gemini 3.8 Flash: 0,015 $.
    expect(usdOf('gemini-3.8-flash', 9400, 2000, '2026-12-01')).toBeCloseTo(0.01455, 5);
    // Dal 1/1/2027 Flash raddoppia.
    expect(usdOf('gemini-3.8-flash', 9400, 2000, '2027-01-02')).toBeCloseTo(0.0291, 4);
    expect(usdOf('claude-opus-5-5', 10500, 2000, '2026-12-01')).toBeCloseTo(0.082, 3);
    expect(usdOf('non-un-modello', 1, 1)).toBeUndefined();
  });

  it('la stima di una domanda: gli allegati, il sistema, una risposta attesa e al più il tetto della rotta', () => {
    const built = assistantBody({ prompt: 'perché il barile resta bianco?', class: 'furniture', code: BARREL });
    expect(built.ready).toBe(true);
    const t = questionTokens(built.body, 'gemini');
    const e = estimateQuestion('gemini-3.8-flash', t, 'furniture', undefined, '2026-12-01');
    expect(e.system).toBe(systemTokens('gemini', 'furniture'));
    expect(e.input).toBe(t.total + e.system);
    expect(e.output).toBe(EXPECTED_OUTPUT.gemini.small);
    expect(e.usd).toBeCloseTo(usdOf('gemini-3.8-flash', e.input, EXPECTED_OUTPUT.gemini.small, '2026-12-01')!, 10);
    expect(e.most).toBeCloseTo(usdOf('gemini-3.8-flash', e.input, ASSISTANT_MAX_TOKENS, '2026-12-01')!, 10);
    expect(e.most!).toBeGreaterThan(e.usd!);
    // Lo stesso su Opus costa di più, e su Claude il sistema è più grande.
    const o = estimateQuestion('claude-opus-5-5', questionTokens(built.body, 'claude'), 'furniture', undefined, '2026-12-01');
    expect(o.system).toBeGreaterThan(e.system);
    expect(o.usd!).toBeGreaterThan(e.usd! * 5);
  });

  it('i numeri come li dice il pannello', () => {
    expect(tokenWords(0)).toBe('0');
    expect(tokenWords(1234)).toBe('1 234');
    expect(tokenWords(46200.4)).toBe('46 200');
    expect(tokenWords(-5)).toBe('0');
    expect(bytesWords(640)).toBe('640 byte');
    expect(bytesWords(88 * 1024)).toBe('88,0 KiB');
    expect(usdWords(undefined)).toBe('—');
    expect(usdWords(NaN)).toBe('—');
    expect(usdWords(0)).toBe('0 $');
    expect(usdWords(0.00004)).toBe('< 0,0001 $');
    expect(usdWords(0.0021)).toBe('0,0021 $');
    expect(usdWords(0.0146)).toBe('0,015 $');
    expect(usdWords(0.323)).toBe('0,323 $');
  });
});

describe('il pannello dell’assistente: le caselle degli allegati', () => {
  const all: Availability = {
    code: { bytes: 300 },
    part: { from: 2, to: 2, source: 'node' },
    photo: {},
    state: { step: 20 },
    voxels: {},
    error: { line: 3 },
    previous: { prompt: 'e prima?' },
  };

  it('di base: il programma intero, la foto, lo stato, l’errore, la domanda di prima; mai i voxel; la porzione solo se scelta o se il programma è grande', () => {
    const d = defaultChecks(all, 500);
    expect(d).toEqual({ code: true, part: false, photo: true, state: true, voxels: false, error: true, previous: true });
    // Una selezione del giocatore è la sua scelta.
    expect(defaultChecks({ ...all, part: { from: 4, to: 9, source: 'selection' } }, 500).part).toBe(true);
    // Un programma grande va come porzione, se ce n’è una; senza porzione va intero.
    const big = defaultChecks(all, WHOLE_CODE_TOKENS + 1);
    expect(big.code).toBe(false);
    expect(big.part).toBe(true);
    expect(defaultChecks({ code: { bytes: 90_000 } }, WHOLE_CODE_TOKENS + 1).code).toBe(true);
  });

  it('una casella toccata resta come il giocatore l’ha messa; una che non ha il suo allegato è sempre spenta', () => {
    expect([...checkedBoxes(all, 500, { voxels: true, photo: false })].sort()).toEqual(['code', 'error', 'previous', 'state', 'voxels'].sort());
    const none = checkedBoxes({ code: { bytes: 10 } }, 5, { state: true, photo: true, voxels: true });
    expect([...none]).toEqual(['code']);
    expect(checkedBoxes({}, 0, {}).size).toBe(0);
  });

  it('ogni casella dice che cosa tiene, o perché è spenta', () => {
    for (const k of BOXES) {
      expect(boxLabel(k, all).why, k).toBeUndefined();
      expect(boxLabel(k, {}).why, k).toBeTruthy();
    }
    expect(boxLabel('part', all).label).toMatch(/riga 2.*nodo del passo/);
    expect(boxLabel('part', { part: { from: 4, to: 9, source: 'selection' } }).label).toMatch(/righe 4-9.*selezione/);
    expect(boxLabel('state', all).label).toMatch(/passo 20/);
    expect(boxLabel('error', all).label).toMatch(/riga 3/);
    expect(boxLabel('code', all).label).toMatch(/300 byte/);
  });
});

describe('il pannello dell’assistente: la risposta della rotta', () => {
  it('una risposta: la spiegazione, le sostituzioni ben fatte, il costo detto, chi paga', () => {
    const r = readReply(200, {
      ok: true,
      via: 'own',
      model: 'gemini-3.8-flash',
      usd: 0.0123,
      say: 'La regola non trova mai B.',
      edits: [{ find: 'in="B"', replace: 'in="W"' }, { find: 3 }, null, 'x', { find: 'a', replace: 'b', extra: 1 }],
      program: null,
    });
    expect(r).toEqual({
      kind: 'answer',
      say: 'La regola non trova mai B.',
      edits: [{ find: 'in="B"', replace: 'in="W"' }, { find: 'a', replace: 'b' }],
      program: null,
      model: 'gemini-3.8-flash',
      via: 'own',
      usd: 0.0123,
    });
    if (r.kind !== 'answer') throw new Error('non una risposta');
    expect(costWords(r, 0.015)).toBe('Costo: 0,012 $ sulla tua chiave di OpenRouter · stimato prima 0,015 $.');
    expect(r.edits).toHaveLength(2);
  });

  it('il costo non detto, le chiavi dell’autore, nessuna modifica', () => {
    const r = readReply(200, { ok: true, via: 'author', model: 'claude-haiku-5-5', say: 'Va bene così.', edits: [], program: null, usd: -1 });
    if (r.kind !== 'answer') throw new Error('non una risposta');
    expect(r.usd).toBeUndefined();
    expect(costWords(r)).toBe('Costo non detto dal fornitore sulle chiavi dell’autore, da soli su questo PC.');
    expect(r.edits).toEqual([]);
    const p = readReply(200, { ok: true, say: '', edits: [], program: '<one/>' });
    if (p.kind !== 'answer') throw new Error('non una risposta');
    expect(p.via).toBe('own');
    expect(p.program).toBe('<one/>');
  });

  it('402 col collegamento, 404 senza la rotta, un rifiuto con le parole del server, il server muto: mai un’eccezione', () => {
    expect(readReply(402, { ok: false, reason: 'collega la tua chiave di OpenRouter per chiedere all’assistente', link: true })).toEqual({
      kind: 'link',
      reason: 'collega la tua chiave di OpenRouter per chiedere all’assistente',
    });
    expect(readReply(402, { ok: false, reason: 'la chiave non ha più credito' })).toEqual({ kind: 'refused', status: 402, reason: 'la chiave non ha più credito' });
    expect(readReply(404, { ok: false, reason: 'non trovato' })).toEqual({ kind: 'absent' });
    expect(readReply(429, undefined)).toEqual({ kind: 'refused', status: 429, reason: 'il server ha risposto 429' });
    expect(readReply(0, undefined)).toEqual({ kind: 'refused', status: 0, reason: 'il server non risponde' });
    expect(readReply(200, 'non JSON')).toEqual({ kind: 'refused', status: 200, reason: 'il server ha risposto 200' });
    expect(readReply(200, { ok: false })).toMatchObject({ kind: 'refused' });
    // Una risposta lunghissima si legge entro i tetti della rotta.
    const long = readReply(200, { ok: true, say: 'x'.repeat(20_000), edits: Array.from({ length: 100 }, () => ({ find: 'a', replace: 'b' })) });
    if (long.kind !== 'answer') throw new Error('non una risposta');
    expect(long.say.length).toBe(8000);
    expect(long.edits.length).toBe(64);
  });
});
