// The attachments of the editor's assistant (T628, A3 of T521, ADR-0322): the debugger's state cut to the nodes that acted, the photo 3/4 and
// the voxels within their ceilings, the part of the program, the tokens per provider against the counts of the study (§ 5, the appendix of
// 29/11/2026), the body of a question that the route takes as it is, and the question before without its attachments. Offline.

import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ASSISTANT_LIMITS, ASSISTANT_MAX_BODY, assistantRequest, cleanState, pngOf } from '../src/mj/assistant';
import {
  assistantBody,
  assistantPhoto,
  assistantPreview,
  assistantVoxels,
  GEMINI_IMAGE_TOKENS,
  imageTokens,
  linesPart,
  nodePart,
  PHOTO_SIDE,
  previousOf,
  providerOf,
  questionTokens,
  selectionPart,
  tokensOfEstimate,
  type AssistantProvider,
  type TextForm,
} from '../src/mj/assistantAttachments';
import { compactState, MjDebugger, type DebugState } from '../src/mj/debug';
import { boxOf, classOf } from '../src/mj/classes';
import { compileMjx, mjxIncludes } from '../src/mj/model';
import type { Grid3, PaletteEntry } from '../src/mj/engine';
import { png } from './sicurezza/fixtures/assistente';

const DIR = 'universe/models';
const INDEX = JSON.parse(fs.readFileSync(`${DIR}/index.json`, 'utf8')) as Record<string, { class: string }>;

/** A model of the seed in the debugger, as the editor opens it (seed 1, the size of its class). */
function opened(id: string): { xml: string; cls: string; d: MjDebugger } {
  const xml = fs.readFileSync(`${DIR}/${id}.xml`, 'utf8');
  const cls = INDEX[id].class;
  const size = boxOf(classOf(cls)!);
  const files = mjxIncludes(xml, (f) => (fs.existsSync(`${DIR}/${f}`) ? fs.readFileSync(`${DIR}/${f}`, 'utf8') : undefined));
  return { xml, cls, d: new MjDebugger(compileMjx(xml, { size, files, sources: true }), 1, { size, files }) };
}

/** A state of 4 000 nodes, every other one acted, each with a dozen changes: far over the route's 64 KiB. */
function bigState(): DebugState {
  const node = (id: number, runs: number) => ({ id, depth: 1, type: 'one' as const, name: `one ${'A'.repeat(39)} → B`, line: id, end: id, runs, cells: runs, first: runs ? 1 : 0, last: runs, changes: runs ? Object.fromEntries(Array.from({ length: 12 }, (_, k) => [`L${k}→M${k}`, k + 1])) : {}, entries: runs ? 1 : 0 });
  return {
    seed: 1, size: [10, 10, 10], step: 4000, actions: 4000, over: false, finished: false, why: 'step', current: 3, chain: [1, 3],
    nodes: [{ ...node(1, 4000), type: 'markov' }, ...Array.from({ length: 3999 }, (_, i) => node(i + 2, i % 2 ? i : 0))],
    breakpoints: [7], semantics: 'ours',
  };
}

const jsonBytes = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).length;
const SMALL = '<sequence values="BWR" size="8 1 1">\n  <one in="B" out="W" steps="3"/>\n  <one in="R" out="B"/>\n  <all in="W" out="R"/>\n</sequence>';

describe('lo stato del debugger ridotto ai nodi che hanno agito (compactState)', () => {
  it('chi non ha agito è la sua riga e il suo nome; chi ha agito i suoi numeri; niente campi vuoti; il server lo prende così com’è', () => {
    const d = MjDebugger.fromXml(SMALL, 1);
    d.advance({ kind: 'step', n: 2 });
    const full = d.state();
    const c = compactState(full, { matches: d.matches(2)! });
    expect(c.nodes.map((n) => n.id)).toEqual(full.nodes.map((n) => n.id));
    const one = c.nodes.find((n) => n.id === 2)!;
    expect(one).toMatchObject({ line: 2, runs: 2, cells: 2, first: 1, last: 2, changes: { 'B→W': 2 }, fired: [2], limit: 3, count: 2 });
    expect(c.nodes.find((n) => n.id === 3)).toEqual({ id: 3, line: 3, name: full.nodes[2].name });
    for (const n of c.nodes) for (const k of ['depth', 'type', 'end', 'entries', 'box', 'rules', 'parent']) expect(n).not.toHaveProperty(k);
    expect(c).not.toHaveProperty('breakpoints');
    expect(c.matches).toMatchObject({ node: 2, step: 2 });
    // The route makes it again from its fields: a compact state goes through unchanged, never filled with defaults.
    expect(cleanState(JSON.parse(JSON.stringify(c)))).toEqual(JSON.parse(JSON.stringify(c)));
  });

  it('sui modelli del seme è circa metà dell’intero (studio § 5) ed entro i 64 KiB della rotta', () => {
    for (const id of ['barile', 'quercia', 'struttura-fucina']) {
      const { d } = opened(id);
      d.advance({ kind: 'step', n: 20 });
      const early = d.state();
      d.advance({ kind: 'step', n: Number.MAX_SAFE_INTEGER });
      const end = d.state();
      for (const s of [early, end]) {
        const c = compactState(s);
        expect(jsonBytes(c) / jsonBytes(s), id).toBeLessThan(0.65);
        expect(jsonBytes(c)).toBeLessThanOrEqual(ASSISTANT_LIMITS.state);
        expect(assistantRequest({ prompt: 'x', state: c })).not.toHaveProperty('status');
      }
    }
  });

  it('oltre il tetto restano la catena e i nodi che hanno agito per ultimi, entro il tetto', () => {
    const big = bigState();
    for (const most of [ASSISTANT_LIMITS.state, 8 * 1024]) {
      const c = compactState(big, { maxBytes: most });
      expect(jsonBytes(c)).toBeLessThanOrEqual(most);
      const ids = c.nodes.map((n) => n.id);
      expect(ids).toEqual(expect.arrayContaining([1, 3]));
      expect(c.nodes.every((n) => n.runs || [1, 3].includes(n.id) || n.line === 7)).toBe(true);
      // The order of the program stays.
      expect([...ids].sort((a, b) => a - b)).toEqual(ids);
    }
  });
});

/** A grid of noise: every voxel its own colour of 60, what a PNG compresses worst. */
function noise(X: number, Y: number, Z: number): { g: Grid3; palette: Record<string, PaletteEntry> } {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz01234567'.split('');
  const palette: Record<string, PaletteEntry> = Object.fromEntries(letters.map((c, i) => [c, { color: `#${((i * 2654435761) >>> 8).toString(16).padStart(6, '0').slice(0, 6)}` }]));
  const cells = new Uint8Array(X * Y * Z);
  let r = 12345;
  for (let i = 0; i < cells.length; i++) {
    r = (r * 1103515245 + 12345) >>> 0;
    cells[i] = 1 + ((r >>> 16) % letters.length);
  }
  return { g: { X, Y, Z, cells, alphabet: ['.', ...letters], log: [], epoch: 0 }, palette };
}

describe('la foto 3/4 e i voxel di un passo', () => {
  it('la foto: al più 1024 px di lato (384 per Claude) e un megabyte, un PNG che la rotta prende', () => {
    for (const id of ['barile', 'struttura-fucina']) {
      const { d } = opened(id);
      d.advance({ kind: 'step', n: Number.MAX_SAFE_INTEGER });
      const pal = d.model.program.palette;
      for (const provider of ['gemini', 'claude'] as AssistantProvider[]) {
        const p = assistantPhoto(d.grid, pal, PHOTO_SIDE[provider])!;
        expect(Math.max(p.w, p.h), `${id} ${provider}`).toBeLessThanOrEqual(PHOTO_SIDE[provider]);
        expect(p.bytes).toBeLessThanOrEqual(ASSISTANT_LIMITS.photoBytes);
        expect(pngOf(p.url)).toEqual({ width: p.w, height: p.h, bytes: p.bytes });
        expect(assistantRequest({ prompt: 'x', photo: p.url })).not.toHaveProperty('status');
      }
    }
    // The forge as the study measured it: 849 × 856 to 1024, 285 × 288 to 384.
    const { d } = opened('struttura-fucina');
    d.advance({ kind: 'step', n: Number.MAX_SAFE_INTEGER });
    expect(assistantPhoto(d.grid, d.model.program.palette, 384)).toMatchObject({ w: 285, h: 288 });
  });

  it('una griglia di rumore si rimpicciolisce finché il PNG non sta nel megabyte; una vuota non ha foto né voxel', () => {
    const { g, palette } = noise(96, 96, 72);
    const p = assistantPhoto(g, palette)!;
    expect(Math.max(p.w, p.h)).toBeLessThanOrEqual(1024);
    expect(p.bytes).toBeLessThanOrEqual(ASSISTANT_LIMITS.photoBytes);
    const empty: Grid3 = { X: 4, Y: 4, Z: 4, cells: new Uint8Array(64), alphabet: ['.', 'A'], log: [], epoch: 0 };
    expect(assistantPhoto(empty, { A: { color: '#ff0000' } })).toBeUndefined();
    expect(assistantVoxels(empty, { A: { color: '#ff0000' } }, 'Seed 1')).toBeUndefined();
  });

  it('i voxel in testo: pianta, alzati e sezioni entro i 64 KiB; oltre, più stretti e poi tagliati con una nota', () => {
    const { d } = opened('struttura-fucina');
    d.advance({ kind: 'step', n: Number.MAX_SAFE_INTEGER });
    const text = assistantVoxels(d.grid, d.model.program.palette, 'Step 618')!;
    expect(text).toContain('Plan');
    expect(text).toContain('Cut at z=');
    expect(new TextEncoder().encode(text).length).toBeLessThanOrEqual(ASSISTANT_LIMITS.voxels);
    const { g, palette } = noise(96, 96, 72);
    for (const most of [4000, 600]) {
      const t = assistantVoxels(g, palette, 'Seed 1', most)!;
      expect(new TextEncoder().encode(t).length).toBeLessThanOrEqual(most);
      if (most === 600) expect(t).toContain('cut: over the ceiling');
    }
  });
});

describe('la porzione del programma: una selezione o un nodo, a righe intere', () => {
  const CODE = 'a1\nb2\nc3\nd4\ne5';
  it('le righe dette, coi loro numeri; una selezione a righe intere; il nodo dalla sua riga alla fine del suo elemento', () => {
    expect(linesPart(CODE, 2, 3)).toEqual({ from: 2, to: 3, text: 'b2\nc3' });
    expect(linesPart(CODE, 4, 99)).toEqual({ from: 4, to: 5, text: 'd4\ne5' });
    expect(linesPart(CODE, 9, 12)).toBeUndefined();
    // «2» of b2 to «c» of c3: lines 2-3; a selection that ends at the start of line 4 does not take it.
    expect(selectionPart(CODE, 4, 7)).toMatchObject({ from: 2, to: 3 });
    expect(selectionPart(CODE, 3, 9)).toMatchObject({ from: 2, to: 3 });
    expect(selectionPart(CODE, 5, 5)).toBeUndefined();
    const d = MjDebugger.fromXml(SMALL, 1);
    const node = d.state().nodes[1];
    expect(nodePart(SMALL, node)).toEqual({ from: 2, to: 2, text: '  <one in="B" out="W" steps="3"/>' });
    expect(nodePart(SMALL, d.state().nodes[0])).toMatchObject({ from: 1, to: 5 });
  });

  it('entro i 64 KiB della rotta: le righe che stanno, e di una riga sola più lunga il suo inizio', () => {
    const line = `<union symbol="X" values="${'A'.repeat(1000)}"/>`;
    const code = Array.from({ length: 200 }, () => line).join('\n');
    const p = linesPart(code, 1, 200)!;
    expect(new TextEncoder().encode(p.text).length).toBeLessThanOrEqual(ASSISTANT_LIMITS.part);
    expect(p.to).toBeLessThan(200);
    expect(p.text.split('\n')).toHaveLength(p.to - p.from + 1);
    const one = linesPart('x'.repeat(100_000), 1, 1)!;
    expect(one).toMatchObject({ from: 1, to: 1 });
    expect(one.text.length).toBe(ASSISTANT_LIMITS.part);
  });
});

/** The appendix of the study (§ 5, 29/11/2026): the estimate of a text, then Gemini's and Claude's counts. */
const MEASURED: Array<[string, TextForm, number, number, number]> = [
  ['barile, codice intero', 'code', 2233, 1295, 1617],
  ['barile, stato al passo 20', 'json', 5999, 2919, 3601],
  ['barile, stato al passo 20 ridotto', 'json', 2338, 1303, 1505],
  ['barile, stato alla fine', 'json', 7292, 3668, 4382],
  ['barile, stato alla fine ridotto', 'json', 3528, 1892, 2190],
  ['barile, voxel', 'voxels', 1426, 740, 1221],
  ['person, codice intero', 'code', 2002, 1314, 1469],
  ['person, stato al passo 20', 'json', 6666, 3448, 4147],
  ['person, stato al passo 20 ridotto', 'json', 3127, 1824, 2099],
  ['person, stato alla fine', 'json', 7156, 3720, 4444],
  ['person, stato alla fine ridotto', 'json', 3507, 2007, 2321],
  ['person, voxel', 'voxels', 1675, 949, 1581],
  ['quercia, codice intero', 'code', 3114, 1774, 2177],
  ['quercia, stato al passo 20', 'json', 5747, 2796, 3464],
  ['quercia, stato al passo 20 ridotto', 'json', 1871, 1027, 1226],
  ['quercia, stato alla fine', 'json', 8158, 4319, 4927],
  ['quercia, stato alla fine ridotto', 'json', 4203, 2314, 2588],
  ['quercia, DebugMatches', 'json', 97, 42, 60],
  ['quercia, voxel', 'voxels', 5724, 2680, 4265],
  ['fucina, codice intero', 'code', 75242, 25899, 40585],
  ['fucina, stato al passo 20', 'json', 20230, 8980, 11975],
  ['fucina, stato al passo 20 ridotto', 'json', 8864, 4066, 5492],
  ['fucina, stato alla fine', 'json', 28073, 13919, 16761],
  ['fucina, stato alla fine ridotto', 'json', 16687, 8419, 10071],
  ['fucina, DebugMatches', 'json', 96, 41, 59],
  ['fucina, voxel', 'voxels', 9191, 4798, 8820],
  ['prompt, sculptor.md', 'prose', 6338, 3395, 4631],
  ['prompt, sculptor/joiner.md', 'prose', 1228, 672, 888],
  ['prompt, sculptor/architect.md', 'prose', 11814, 6296, 8353],
];
/** The node of the step: a few tens of tokens, where a ratio says less. */
const PARTS: Array<[string, number, number, number]> = [
  ['barile, nodo #12', 41, 33, 29],
  ['person, nodo #21', 34, 27, 25],
  ['quercia, nodo #5', 20, 12, 15],
  ['fucina, nodo #7', 698, 181, 342],
];
/** The images: width, height, Gemini (high resolution), Claude. */
const IMAGES: Array<[string, number, number, number, number]> = [
  ['barile, foto', 171, 214, 1074, 58],
  ['person, foto', 219, 268, 1111, 82],
  ['quercia, foto', 357, 436, 1081, 210],
  ['fucina, foto', 849, 856, 1090, 963],
  ['fucina, foto stretta', 285, 288, 1090, 123],
  ['fucina, quattro lati', 1034, 354, 1084, 483],
  ['schermo 1280×800', 1280, 800, 1093, 1336],
  ['telefono 1170×2532', 1170, 2532, 1079, 3824],
];

describe('i token stimati per fornitore, contro le misure dello studio (§ 5)', () => {
  const near = (est: number, real: number) => est / real;
  it('ogni allegato di testo entro un terzo in giù e metà in su del conto del fornitore (prima, da 1,04 a 2,9 volte)', () => {
    for (const [what, form, est, gemini, claude] of MEASURED) {
      expect(near(tokensOfEstimate(est, form, 'gemini'), gemini), `${what} su Gemini`).toBeGreaterThanOrEqual(0.7);
      expect(near(tokensOfEstimate(est, form, 'gemini'), gemini), `${what} su Gemini`).toBeLessThanOrEqual(1.5);
      expect(near(tokensOfEstimate(est, form, 'claude'), claude), `${what} su Claude`).toBeGreaterThanOrEqual(0.7);
      expect(near(tokensOfEstimate(est, form, 'claude'), claude), `${what} su Claude`).toBeLessThanOrEqual(1.5);
    }
    for (const [what, est, gemini, claude] of PARTS) {
      expect(near(tokensOfEstimate(est, 'code', 'gemini'), gemini), what).toBeGreaterThan(0.5);
      expect(near(tokensOfEstimate(est, 'code', 'gemini'), gemini), what).toBeLessThan(2);
      expect(near(tokensOfEstimate(est, 'code', 'claude'), claude), what).toBeGreaterThan(0.5);
      expect(near(tokensOfEstimate(est, 'code', 'claude'), claude), what).toBeLessThan(2);
    }
  });

  it('le immagini: su Gemini sempre lo stesso, su Claude l’area', () => {
    for (const [what, w, h, gemini, claude] of IMAGES) {
      expect(near(imageTokens(w, h, 'gemini'), gemini), what).toBeCloseTo(1, 1);
      expect(near(imageTokens(w, h, 'claude'), claude), what).toBeGreaterThan(0.8);
      expect(near(imageTokens(w, h, 'claude'), claude), what).toBeLessThan(1.1);
    }
    expect(imageTokens(10, 10, 'gemini')).toBe(GEMINI_IMAGE_TOKENS);
  });

  it('una domanda del § 6 (codice intero, foto, stato ridotto alla fine) entro un quinto in giù e un terzo in su', () => {
    const row = (name: string) => MEASURED.find((m) => m[0] === name)!;
    const img = (name: string) => IMAGES.find((m) => m[0] === name)!;
    for (const [who, foto] of [['barile', 'barile, foto'], ['fucina', 'fucina, foto stretta']] as const) {
      const code = row(`${who}, codice intero`), state = row(`${who}, stato alla fine ridotto`), photo = img(foto);
      for (const p of ['gemini', 'claude'] as const) {
        const real = p === 'gemini' ? code[3] + state[3] + photo[3] : code[4] + state[4] + photo[4];
        const est = tokensOfEstimate(code[2], 'code', p) + tokensOfEstimate(state[2], 'json', p) + imageTokens(photo[1], photo[2], p);
        expect(near(est, real), `${who} su ${p}`).toBeGreaterThan(0.8);
        expect(near(est, real), `${who} su ${p}`).toBeLessThan(1.35);
      }
    }
  });

  it('il fornitore dal modello', () => {
    expect(providerOf('gemini-3.8-flash')).toBe('gemini');
    expect(providerOf('claude-opus-5-5')).toBe('claude');
    expect(providerOf('claude-haiku-5-5')).toBe('claude');
  });
});

describe('il corpo della richiesta e la domanda di prima', () => {
  it('un corpo coi campi della rotta, che lei prende così com’è; i titoli del § 7 nel testo per il modello; i token per allegato', () => {
    const { xml, cls, d } = opened('barile');
    d.advance({ kind: 'step', n: 20 });
    const state = d.state();
    const node = state.nodes.find((n) => n.id === state.current)!;
    const ruled = state.nodes.find((n) => (n.type === 'one' || n.type === 'all' || n.type === 'prl') && n.runs)!;
    const photo = assistantPhoto(d.grid, d.model.program.palette, PHOTO_SIDE.claude)!;
    const built = assistantBody({
      model: 'claude-sonnet-5-5',
      prompt: '  Perché il coperchio resta aperto?  ',
      class: cls,
      semantics: state.semantics,
      code: xml,
      part: nodePart(xml, node),
      photo,
      state,
      matches: d.matches(ruled.id),
      voxels: assistantVoxels(d.grid, d.model.program.palette, `Step ${state.step}`),
      error: '',
      previous: { prompt: 'Che cosa fa la riga 3?', say: 'Riempie il barile di legno.' },
    });
    expect(built.ready).toBe(true);
    expect(built.notes).toEqual([]);
    expect(Object.keys(built.body).sort()).toEqual(['class', 'code', 'model', 'part', 'photo', 'previous', 'prompt', 'semantics', 'state', 'voxels']);
    expect(built.body.prompt).toBe('Perché il coperchio resta aperto?');
    expect(built.body.state!.matches).toMatchObject({ node: ruled.id });
    expect(built.bytes).toBe(new TextEncoder().encode(JSON.stringify(built.body)).length);
    const r = assistantRequest(JSON.parse(JSON.stringify(built.body)));
    expect(r).not.toHaveProperty('status');
    expect((r as { state: unknown }).state).toEqual(JSON.parse(JSON.stringify(built.body.state)));
    const text = assistantPreview(built.body)!;
    for (const title of ['## The question before', '## Question', '## Program', `## Lines ${node.line}-${node.end}`, `## Debugger state at step ${state.step}`, '## Voxels', '## Photo']) expect(text).toContain(title);
    const gemini = questionTokens(built.body, 'gemini');
    const claude = questionTokens(built.body, 'claude', 'You are the Sculptor.');
    expect(gemini.parts.photo).toBe(GEMINI_IMAGE_TOKENS);
    expect(claude.parts.photo).toBe(imageTokens(photo.w, photo.h, 'claude'));
    expect(claude.parts.system).toBeGreaterThan(0);
    for (const t of [gemini, claude]) {
      for (const k of ['prompt', 'code', 'part', 'state', 'voxels', 'previous', 'titles'] as const) expect(t.parts[k], `${t.provider} ${k}`).toBeGreaterThan(0);
      expect(t.total).toBe(Object.values(t.parts).reduce((s, n) => s + (n ?? 0), 0));
    }
  });

  it('i tetti: la domanda tagliata, il programma troppo lungo lasciato con una nota, i voxel e l’errore tagliati, la foto che non va scartata', () => {
    const built = assistantBody({
      prompt: 'p'.repeat(3000),
      class: 'non-una-classe',
      code: 'x'.repeat(ASSISTANT_LIMITS.code + 1),
      voxels: 'v'.repeat(ASSISTANT_LIMITS.voxels + 10),
      error: 'e'.repeat(5000),
      photo: png(2048, 10),
    });
    expect(built.ready).toBe(true);
    expect(built.body.prompt).toHaveLength(ASSISTANT_LIMITS.prompt);
    expect(built.body.code).toBeUndefined();
    expect(built.body.photo).toBeUndefined();
    expect(built.body.voxels).toHaveLength(ASSISTANT_LIMITS.voxels);
    expect(built.body.error).toHaveLength(ASSISTANT_LIMITS.error);
    expect(built.notes.map((n) => n.field).sort()).toEqual(['code', 'error', 'photo', 'prompt', 'voxels']);
    expect(assistantBody({ prompt: '   ', class: 'object' })).toMatchObject({ ready: false, reason: 'manca la domanda' });
  });

  it('un corpo oltre i 2 MiB della rotta lascia prima i voxel, poi lo stato e la porzione', () => {
    // Quotes weigh double in JSON: a program, a part and voxels of quotes, and a photo of a megabyte.
    const q = (n: number) => '"'.repeat(n);
    const built = assistantBody({
      prompt: 'x',
      class: 'object',
      code: q(ASSISTANT_LIMITS.code),
      part: { from: 1, to: 1, text: q(ASSISTANT_LIMITS.part) },
      photo: png(1024, 1024, ASSISTANT_LIMITS.photoBytes - 64),
      voxels: q(ASSISTANT_LIMITS.voxels),
      state: bigState(),
    });
    expect(built.bytes).toBeLessThanOrEqual(ASSISTANT_MAX_BODY);
    expect(built.body.voxels).toBeUndefined();
    expect(built.body.photo).toBeDefined();
    expect(built.body.code).toBeDefined();
    expect(built.notes.map((n) => n.field)).toContain('voxels');
    // The first attachment given up for the weight is the voxels.
    expect(built.notes.find((n) => n.why.includes('pesava'))?.field).toBe('voxels');
    expect(built.ready).toBe(true);
  });

  it('la domanda di prima porta la domanda e la spiegazione, entro i tetti, e nient’altro', () => {
    const prev = previousOf(`  ${'d'.repeat(2500)}`, 's'.repeat(9000));
    expect(prev).toEqual({ prompt: 'd'.repeat(ASSISTANT_LIMITS.prompt), say: 's'.repeat(ASSISTANT_LIMITS.previousSay) });
    const answer = { say: 'Riempie il barile.', edits: [{ find: 'a', replace: 'b' }], program: null };
    const built = assistantBody({ prompt: 'E adesso?', class: 'furniture', code: SMALL, previous: previousOf('Che cosa fa?', answer.say) });
    expect(built.body.previous).toEqual({ prompt: 'Che cosa fa?', say: 'Riempie il barile.' });
    expect(JSON.stringify(built.body)).not.toContain('replace');
    expect(assistantPreview(built.body)).toContain('## Your explanation before\nRiempie il barile.');
  });
});
