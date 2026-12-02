// The paid trial of the editor's assistant (T631, A6 of docs/design/assistente-editor.md): real questions on three models of the seed (a piece of
// furniture, a tree, a structure) and three AI models, made as the editor makes them (`assistantBody`, the photo and the debugger's state of
// the same functions), estimated as the panel estimates them (`questionTokens`, `estimateQuestion`), sent with the bodies of the route
// (`server/assistant.ts`) through the real gates on the author's keys (way B), read as the route reads them (`answerText`,
// `readAssistantAnswer`), and applied as the diff applies them (`propose`, `lineDiff`, each piece compiled with `validateMjx`). Beside them the
// same question on Gemini at low media resolution, and once through OpenRouter, to see what the photo costs there.
// The keys from the .env of --root, never printed. A cap in dollars stops the trial before a question that would cross it (at its most).
// npx vite-node lab/scripts/assistente-prova.ts -- [--root H:/projects/rune] [--json lab/out/assistente-prova.json] [--cap 2] [--only q1,q2] [--dry]

import fs from 'node:fs';
import path from 'node:path';
import { compileMjx, mjxIncludes, type MjxFiles } from '../../src/mj/model';
import { runMjx } from '../../src/mj/run';
import { boxOf, classOf } from '../../src/mj/classes';
import { MjDebugger } from '../../src/mj/debug';
import { assistantBody, assistantPhoto, nodePart, PHOTO_SIDE, providerOf, questionTokens, type AssistantDraft } from '../../src/mj/assistantAttachments';
import { assistantRequest, readAssistantAnswer, type AssistantModel, type AssistantRequest } from '../../src/mj/assistant';
import { estimateQuestion } from '../editor/assistantlogic';
import { applyHunks, lineDiff, propose } from '../editor/assistantdiff';
import { validateMjx } from '../editor/syntax';
import { anthropicAssistantBody, answerText, assistantSystem, geminiAssistantBody, openRouterAssistantBody, seedPromptsFrom } from '../../server/assistant';
import { GeminiGate } from '../../server/geminiProxy';
import { AnthropicGate, anthropicSettings } from '../../server/anthropicProxy';
import { OpenRouterGate } from '../../server/openrouterProxy';

const argv = process.argv.slice(2);
const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
const root = path.resolve(opt('root') ?? '../../..');
const cap = Number(opt('cap') ?? 2);
const dry = argv.includes('--dry');
const only = opt('only')?.split(',');
const envText = fs.readFileSync(path.join(root, '.env'), 'utf8');
const env: Record<string, string> = {};
for (const m of envText.matchAll(/^([A-Z_]+)\s*=\s*"?([^"\r\n]*)"?/gm)) env[m[1]] = m[2].trim();

const gemini = new GeminiGate({ apiKey: env.GEMINI_API_KEY, dailyCap: cap });
const anthropic = new AnthropicGate({ ...anthropicSettings(env), dailyCap: cap });
const openrouter = new OpenRouterGate({ apiKey: env.OPENROUTER_API_KEY, dailyCap: cap });
const prompts = seedPromptsFrom(process.cwd());

const DIR = 'universe/models';
const files = (xml: string): MjxFiles => mjxIncludes(xml, (f) => (fs.existsSync(`${DIR}/${f}`) ? fs.readFileSync(`${DIR}/${f}`, 'utf8') : undefined));
const INDEX = JSON.parse(fs.readFileSync(`${DIR}/index.json`, 'utf8')) as Record<string, { class: string }>;

/** What a question attaches, as the panel's boxes. */
interface Question {
  id: string;
  sample: string;
  model: AssistantModel;
  prompt: string;
  code?: boolean;
  /** The node of the debugger's step as the part. */
  part?: boolean;
  photo?: boolean;
  /** The debugger stopped at this step (`Infinity`: at the end). */
  state?: number;
  /** The program broken before the question (a «Correggi»): what to replace. */
  breakIt?: { find: string; replace: string };
  /** The question before (memory): the id of a question of this trial. */
  after?: string;
  /** Gemini at low media resolution (only the direct way of Google says it). */
  low?: boolean;
  /** Through OpenRouter, on the server's key (way B's third). */
  openrouter?: boolean;
}

const Q: Question[] = [
  { id: 'q1', sample: 'barile', model: 'gemini-3.8-flash', prompt: 'Rendi il barile più alto di due voxel e aggiungi un terzo cerchio di ferro a metà altezza.', code: true, photo: true },
  { id: 'q1-bassa', sample: 'barile', model: 'gemini-3.8-flash', prompt: 'Rendi il barile più alto di due voxel e aggiungi un terzo cerchio di ferro a metà altezza.', code: true, photo: true, low: true },
  { id: 'q1-or', sample: 'barile', model: 'gemini-3.8-flash', prompt: 'Rendi il barile più alto di due voxel e aggiungi un terzo cerchio di ferro a metà altezza.', code: true, photo: true, openrouter: true },
  { id: 'q2', sample: 'barile', model: 'claude-sonnet-5-5', prompt: 'Rendi il barile più alto di due voxel e aggiungi un terzo cerchio di ferro a metà altezza.', code: true, photo: true },
  { id: 'q3', sample: 'barile', model: 'gemini-3.8-flash', prompt: 'Che cosa fa il nodo a cui è fermo il debugger, e perché a questo passo ha cambiato quelle celle?', code: true, part: true, state: 20 },
  { id: 'q4', sample: 'quercia', model: 'gemini-3.8-flash', prompt: 'La chioma è troppo rada e piatta: rendila più folta e più tonda, senza toccare il tronco.', code: true, photo: true, state: Infinity },
  { id: 'q4-bassa', sample: 'quercia', model: 'gemini-3.8-flash', prompt: 'La chioma è troppo rada e piatta: rendila più folta e più tonda, senza toccare il tronco.', code: true, photo: true, state: Infinity, low: true },
  { id: 'q5', sample: 'quercia', model: 'claude-opus-5-5', prompt: 'La chioma è troppo rada e piatta: rendila più folta e più tonda, senza toccare il tronco.', code: true, photo: true, state: Infinity },
  { id: 'q6', sample: 'quercia', model: 'claude-sonnet-5-5', prompt: 'Aggiungi due radici che escono dal tronco alla base, del colore del tronco.', code: true, photo: true, after: 'q5' },
  { id: 'q7', sample: 'barile', model: 'gemini-3.8-flash', prompt: 'Correggi l’errore.', code: true, breakIt: { find: '</sequence>', replace: '</sequenza>' } },
  { id: 'q8', sample: 'struttura-fucina', model: 'gemini-3.8-flash', prompt: 'Il camino della fucina è basso: alzalo di quattro voxel, con la stessa pietra.', code: true, photo: true },
  { id: 'q8-bassa', sample: 'struttura-fucina', model: 'gemini-3.8-flash', prompt: 'Il camino della fucina è basso: alzalo di quattro voxel, con la stessa pietra.', code: true, photo: true, low: true },
  { id: 'q9', sample: 'struttura-fucina', model: 'claude-opus-5-5', prompt: 'Il camino della fucina è basso: alzalo di quattro voxel, con la stessa pietra.', part: true, photo: true, state: 20 },
  { id: 'q10', sample: 'struttura-fucina', model: 'claude-sonnet-5-5', prompt: 'Che cosa costruisce questo nodo, e in che ordine la fucina viene su?', part: true, photo: true, state: 20 },
];

interface Prepared {
  xml: string;
  size: [number, number, number];
  cls: string;
  body: ReturnType<typeof assistantBody>;
  request: AssistantRequest;
}

function prepare(q: Question, previous?: { prompt: string; say: string }): Prepared {
  let xml = fs.readFileSync(`${DIR}/${q.sample}.xml`, 'utf8').replace(/\r\n/g, '\n');
  const cls = INDEX[q.sample].class;
  const c = classOf(cls)!;
  const size = boxOf(c);
  const fs_ = files(xml);
  const model = compileMjx(xml, { size, files: fs_, sources: true });
  const provider = providerOf(q.model);
  const draft: AssistantDraft = { model: q.model, prompt: q.prompt, class: cls };
  if (q.photo) {
    const g = runMjx(model, 1, { deadline: 60_000 }).grid;
    const p = assistantPhoto(g, model.program.palette, PHOTO_SIDE[provider]);
    if (p) draft.photo = p;
  }
  if (q.state !== undefined || q.part) {
    const dbg = new MjDebugger(model, 1, { size, files: fs_ });
    dbg.advance({ kind: 'step', n: q.state === Infinity ? Number.MAX_SAFE_INTEGER : (q.state ?? 20) });
    const s = dbg.state();
    if (q.state !== undefined) draft.state = s;
    if (q.part) {
      const node = s.nodes.find((n) => n.id === s.current) ?? s.nodes.find((n) => n.runs);
      if (node) draft.part = nodePart(xml, node);
    }
  }
  if (q.breakIt) {
    xml = xml.replace(q.breakIt.find, q.breakIt.replace);
    const v = validateMjx(xml, size, files(xml));
    draft.error = v.ok ? '' : `riga ${v.line}: ${v.error}`;
  }
  if (q.code) draft.code = xml;
  if (previous) draft.previous = previous;
  const body = assistantBody(draft);
  const r = assistantRequest(JSON.parse(JSON.stringify(body.body)));
  if ('status' in r) throw new Error(`${q.id}: la rotta rifiuterebbe il corpo: ${r.reason}`);
  return { xml, size, cls, body, request: r };
}

interface Usage {
  input: number;
  output: number;
  thoughts?: number;
  cached?: number;
  image?: number;
}

/** The tokens a provider said, from the answer's text. */
function usageOf(via: 'gemini' | 'anthropic' | 'openrouter', text: string): Usage | undefined {
  try {
    const j = JSON.parse(text);
    if (via === 'gemini') {
      const u = j.usageMetadata;
      const img = (u?.promptTokensDetails as Array<{ modality: string; tokenCount: number }> | undefined)?.find((d) => d.modality === 'IMAGE')?.tokenCount;
      return { input: u.promptTokenCount, output: u.candidatesTokenCount ?? 0, thoughts: u.thoughtsTokenCount ?? 0, cached: u.cachedContentTokenCount ?? 0, ...(img ? { image: img } : {}) };
    }
    if (via === 'anthropic') return { input: (j.usage.input_tokens ?? 0) + (j.usage.cache_read_input_tokens ?? 0) + (j.usage.cache_creation_input_tokens ?? 0), output: j.usage.output_tokens, cached: j.usage.cache_read_input_tokens ?? 0 };
    const u = j.usage;
    return { input: u.prompt_tokens, output: u.completion_tokens, thoughts: u.completion_tokens_details?.reasoning_tokens ?? 0, cached: u.prompt_tokens_details?.cached_tokens ?? 0, ...(u.prompt_tokens_details?.image_tokens ? { image: u.prompt_tokens_details.image_tokens } : {}) };
  } catch {
    return undefined;
  }
}

const results: Record<string, unknown>[] = [];
const said = new Map<string, { prompt: string; say: string }>();
let spent = 0;

for (const q of Q) {
  if (only && !only.includes(q.id)) continue;
  const p = prepare(q, q.after ? said.get(q.after) : undefined);
  const provider = providerOf(q.model);
  const tokens = questionTokens(p.body.body, provider);
  const est = estimateQuestion(q.model, tokens, p.cls);
  const line = { id: q.id, sample: q.sample, model: q.model, via: q.openrouter ? 'openrouter' : provider === 'gemini' ? 'gemini' : 'anthropic', low: !!q.low, bytes: p.body.bytes, notes: p.body.notes.map((n) => n.why), estimate: { tokens: tokens.parts, input: est.input, output: est.output, usd: est.usd, most: est.most } } as Record<string, unknown>;
  if (dry) {
    console.log(q.id, JSON.stringify(line));
    results.push(line);
    continue;
  }
  if (spent + (est.most ?? 0) > cap) {
    console.log(`${q.id}: saltata, supererebbe il tetto (${spent.toFixed(3)} + ${est.most?.toFixed(3)} > ${cap})`);
    results.push({ ...line, skipped: 'tetto' });
    continue;
  }
  const { system } = assistantSystem(prompts, p.request);
  const t0 = Date.now();
  let via: 'gemini' | 'anthropic' | 'openrouter';
  let a: { status: number; text: string };
  if (q.openrouter) {
    via = 'openrouter';
    a = await openrouter.forward('chat', openRouterAssistantBody(p.request, system)!, []);
  } else if (provider === 'gemini') {
    via = 'gemini';
    const b = JSON.parse(geminiAssistantBody(p.request, system));
    if (q.low) b.generationConfig.mediaResolution = 'MEDIA_RESOLUTION_LOW';
    a = await gemini.forward(q.model, JSON.stringify(b));
  } else {
    via = 'anthropic';
    a = await anthropic.forward(anthropicAssistantBody(p.request, system));
  }
  const ms = Date.now() - t0;
  if (a.status < 200 || a.status >= 300) {
    console.log(`${q.id}: rifiutata ${a.status}`);
    results.push({ ...line, status: a.status, error: a.text.slice(0, 300) });
    continue;
  }
  const text = answerText(via, q.model, a.text);
  const usage = usageOf(via, a.text);
  const usd = text?.usd ?? 0;
  spent += usd;
  const answer = readAssistantAnswer(text?.text ?? '', p.request);
  said.set(q.id, { prompt: q.prompt, say: answer.say });
  // The diff as the panel makes it: the edits (or the whole program) on the text the question was asked on.
  const sent = { text: p.request.code ?? '', whole: !!p.request.code };
  const base = p.xml;
  const prop = propose(sent, base, { edits: answer.edits, program: answer.program });
  const hunks = lineDiff(base, prop.target);
  const pieceOk = hunks.map((_, i) => validateMjx(applyHunks(base, hunks, (j) => j === i), p.size, files(base)).ok);
  const all = hunks.length ? validateMjx(prop.target, p.size, files(prop.target)) : undefined;
  const out = {
    ...line,
    ms,
    usage,
    usd,
    ratio: est.usd ? usd / est.usd : undefined,
    say: answer.say,
    edits: prop.edits.map((e) => e.status),
    program: prop.program,
    hunks: hunks.length,
    hunksCompiling: pieceOk.filter(Boolean).length,
    compiles: all ? all.ok : undefined,
    error: all && !all.ok ? all.error : undefined,
    target: prop.target !== base ? prop.target : undefined,
  };
  results.push(out);
  console.log(
    `${q.id} ${q.sample} ${q.model}${q.low ? ' bassa' : ''}${q.openrouter ? ' OR' : ''}: ${ms} ms, ${usage?.input}+${usage?.output}${usage?.thoughts ? `(+${usage.thoughts} pensiero)` : ''} token${usage?.image ? `, immagine ${usage.image}` : ''}, ${usd.toFixed(4)} $ (stima ${est.usd?.toFixed(4)} $, ${est.input} in), modifiche ${out.edits.join(' ') || '—'}, programma ${prop.program}, pezzi ${out.hunksCompiling}/${hunks.length}, compila ${out.compiles ?? '—'}; speso ${spent.toFixed(3)} $`,
  );
}

const json = opt('json');
if (json) {
  fs.mkdirSync(path.dirname(json), { recursive: true });
  fs.writeFileSync(json, JSON.stringify({ when: new Date().toISOString(), spent, results }, null, 2));
}
console.log(`speso in tutto ${spent.toFixed(4)} $`);
