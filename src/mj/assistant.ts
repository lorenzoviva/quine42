// The assistant of the MarkovJunior editor (T626, A1 of T521, ADR-0322): what a question to it may carry, made again field by field, and what
// comes back, read the same way. Pure and without an adapter: the editor (A3-A5) builds its body with these names and caps, the server's route
// (`server/assistant.ts`) reads it again here, builds the prompt itself and sends it with the asker's key. Nothing here knows a key, a provider or
// a price: the page of the lab never holds a model's adapter (ADR-0169, point 2).
//
// The fields (study § 11.2): `model` (on ASSISTANT_MODELS), `prompt` (the question), `class` and `size` (which trade of the Sculptor reads it),
// `semantics` (what a match is), `code` (the whole program), `part` (some lines of it), `photo` (a PNG 3/4, read from its header), `state` (the
// debugger's `DebugState`, with its `matches`), `voxels` (the grid in text), `error` (what the compiler or the card's check said), `previous`
// (the question and the explanation of the time before, never its attachments). Any other field is dropped; each has its ceiling.

import { classOf, sizeOf, type SizeTier } from './classes';
import { estimateTokens } from './trace';

/** The route of the server. */
export const ASSISTANT_ROUTE = '/api/assistant';

/** The models the editor offers (D/T521 2A): Flash the default, Opus the strong, Sonnet and Haiku beside them. */
export const ASSISTANT_MODELS = ['gemini-3.8-flash', 'claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'] as const;
export type AssistantModel = (typeof ASSISTANT_MODELS)[number];
export const ASSISTANT_DEFAULT_MODEL: AssistantModel = 'gemini-3.8-flash';

/** The ceiling of an answer's tokens, written by the server whatever the body says: edits, not whole structures (D/T521 4A). */
export const ASSISTANT_MAX_TOKENS = 8192;

/** The ceilings of the fields (study § 11.2): characters for the texts, bytes for the program and the attachments. */
export const ASSISTANT_LIMITS = {
  /** The question, and the question of the time before. */
  prompt: 2000,
  /** The program, in UTF-8 bytes. */
  code: 200 * 1024,
  /** Some lines of it, in UTF-8 bytes. */
  part: 64 * 1024,
  /** The photo: a PNG, its bytes and its longest side. */
  photoBytes: 1024 * 1024,
  photoSide: 1024,
  /** The debugger's state, as JSON once made again. */
  state: 64 * 1024,
  /** The voxels in text. */
  voxels: 64 * 1024,
  /** What the compiler or the card's check said. */
  error: 4000,
  /** The explanation of the time before. */
  previousSay: 8000,
} as const;

/** The most a body may weigh: the photo in base64 and every field at its ceiling, written in JSON. */
export const ASSISTANT_MAX_BODY = 2 * 1024 * 1024;

/** A whole program is asked back only when it is this small (study § 8): past it, the answer is edits. */
export const WHOLE_PROGRAM_TOKENS = 4000;

/** What an answer may hold: the most edits, the longest explanation, the longest `find` or `replace`. */
export const ANSWER_LIMITS = { edits: 64, say: 8000, edit: 32 * 1024 } as const;

export type Semantics = 'ours' | 'mj';

/** The debugger's state as the server takes it: `DebugState`'s fields (src/mj/debug.ts), each read by its type, and `DebugMatches` beside it. */
export interface AssistantState {
  seed: number;
  size: [number, number, number];
  step: number;
  actions: number;
  over: boolean;
  finished: boolean;
  why: string;
  current?: number;
  chain: number[];
  last?: { step: number; node: number; cells: number; box?: AssistantBox; changes: Record<string, number>; rules: number[] };
  nodes: AssistantNode[];
  breakpoints?: number[];
  semantics: Semantics;
  matches?: { node: number; step: number; fits: number[]; changes: number[]; matches: number; perRule: number[]; expected: number; ceiling: boolean; spent: boolean };
}

export interface AssistantBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

/** A node of the state: the fields of `DebugNode`, or those of `CompactNode` (T628: what is not said stays unsaid, never a default). */
export interface AssistantNode {
  id: number;
  parent?: number;
  depth?: number;
  type?: string;
  name: string;
  line: number;
  end?: number;
  file?: string;
  fileLine?: number;
  rules?: number[];
  limit?: number;
  inPieces?: boolean;
  runs?: number;
  cells?: number;
  first?: number;
  last?: number;
  fired?: number[];
  changes?: Record<string, number>;
  box?: AssistantBox;
  count?: number;
  entries?: number;
  note?: string;
}

/** A question, made again: only these fields, each within its ceiling. */
export interface AssistantRequest {
  model: AssistantModel;
  prompt: string;
  class: string;
  size?: SizeTier;
  semantics?: Semantics;
  code?: string;
  part?: { from: number; to: number; text: string };
  photo?: string;
  state?: AssistantState;
  voxels?: string;
  error?: string;
  previous?: { prompt: string; say: string };
}

/** One edit the assistant proposes: this exact text, once in the program, becomes that one. */
export interface AssistantEdit {
  find: string;
  replace: string;
}

/** What the assistant answers, read: an explanation, the edits, the whole program only where it was asked whole and small. */
export interface AssistantAnswer {
  say: string;
  edits: AssistantEdit[];
  program: string | null;
}

/** The answer's schema, in the Council's form (`Schema` of src/kernel/ai/models.ts): each adapter's door writes it its own way. */
export const ASSISTANT_ANSWER_SCHEMA = {
  type: 'OBJECT',
  properties: {
    say: { type: 'STRING', description: 'The explanation, in the language of the question.' },
    edits: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { find: { type: 'STRING', description: 'Exact text of the program, found once.' }, replace: { type: 'STRING' } },
        required: ['find', 'replace'],
      },
    },
    program: { type: 'STRING', nullable: true, description: 'The whole program, only if it was attached whole and is short; else null.' },
  },
  required: ['say', 'edits', 'program'],
} as const;

type Refused = { status: number; reason: string };

const bytes = (s: string): number => new TextEncoder().encode(s).length;
/** The control characters a text never needs (tabs and new lines stay). */
const CONTROLS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? Math.trunc(v) : undefined);
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const ints = (v: unknown, most: number): number[] => (Array.isArray(v) ? v.slice(0, most).map(int).filter((n): n is number => n !== undefined) : []);
const words = (v: unknown, most: number): string | undefined => (typeof v === 'string' ? v.replace(CONTROLS, '').slice(0, most) : undefined);
const DEBUG_STOPS = new Set(['start', 'step', 'node', 'steps', 'breakpoint', 'end', 'budget', 'pause']);

function box(v: unknown): AssistantBox | undefined {
  if (!isObject(v)) return undefined;
  const k = ['x0', 'x1', 'y0', 'y1', 'z0', 'z1'] as const;
  const out = Object.fromEntries(k.map((n) => [n, int(v[n])]));
  return k.every((n) => out[n] !== undefined) ? (out as unknown as AssistantBox) : undefined;
}

/** «from→to» → cells, at most 64, the letters short. */
function changes(v: unknown): Record<string, number> {
  if (!isObject(v)) return {};
  const out: Record<string, number> = {};
  for (const [k, n] of Object.entries(v).slice(0, 64)) {
    const c = int(n);
    const key = words(k, 40);
    if (c !== undefined && key) out[key] = c;
  }
  return out;
}

function node(v: unknown): AssistantNode | undefined {
  if (!isObject(v)) return undefined;
  const id = int(v.id);
  if (id === undefined) return undefined;
  const type = typeof v.type === 'string' && /^[a-z]{1,16}$/.test(v.type) ? v.type : undefined;
  const opt = <T>(k: string, val: T | undefined) => (val !== undefined ? { [k]: val } : {});
  return {
    id,
    ...opt('parent', int(v.parent)),
    ...opt('depth', int(v.depth)),
    ...opt('type', type),
    name: words(v.name, 200) ?? '',
    line: int(v.line) ?? 0,
    ...opt('end', int(v.end)),
    ...opt('file', words(v.file, 200)),
    ...opt('fileLine', int(v.fileLine)),
    ...(Array.isArray(v.rules) ? { rules: ints(v.rules, 256) } : {}),
    ...opt('limit', int(v.limit)),
    ...(v.inPieces === true ? { inPieces: true } : {}),
    ...opt('runs', int(v.runs)),
    ...opt('cells', int(v.cells)),
    ...opt('first', int(v.first)),
    ...opt('last', int(v.last)),
    ...(Array.isArray(v.fired) ? { fired: ints(v.fired, 256) } : {}),
    ...(isObject(v.changes) ? { changes: changes(v.changes) } : {}),
    ...opt('box', box(v.box)),
    ...opt('count', int(v.count)),
    ...opt('entries', int(v.entries)),
    ...opt('note', words(v.note, 300)),
  };
}

/**
 * The debugger's state made again from its fields (`DebugState`, `DebugMatches`): anything else in it is dropped. A field of a node that is
 * not said stays unsaid (the editor sends `compactState`, T628: a node that never acted is only its line and its name).
 */
export function cleanState(v: unknown): AssistantState | undefined {
  if (!isObject(v)) return undefined;
  const size = Array.isArray(v.size) && v.size.length === 3 ? ints(v.size, 3) : [];
  const last = isObject(v.last)
    ? { step: int(v.last.step) ?? 0, node: int(v.last.node) ?? 0, cells: int(v.last.cells) ?? 0, ...(box(v.last.box) ? { box: box(v.last.box) } : {}), changes: changes(v.last.changes), rules: ints(v.last.rules, 256) }
    : undefined;
  const m = isObject(v.matches) ? v.matches : undefined;
  const matches = m
    ? { node: int(m.node) ?? 0, step: int(m.step) ?? 0, fits: ints(m.fits, 256), changes: ints(m.changes, 256), matches: int(m.matches) ?? 0, perRule: ints(m.perRule, 256), expected: num(m.expected) ?? 0, ceiling: m.ceiling === true, spent: m.spent === true }
    : undefined;
  const current = int(v.current);
  return {
    seed: int(v.seed) ?? 0,
    size: (size.length === 3 ? size : [0, 0, 0]) as [number, number, number],
    step: int(v.step) ?? 0,
    actions: int(v.actions) ?? 0,
    over: v.over === true,
    finished: v.finished === true,
    why: typeof v.why === 'string' && DEBUG_STOPS.has(v.why) ? v.why : 'step',
    ...(current !== undefined ? { current } : {}),
    chain: ints(v.chain, 64),
    ...(last ? { last } : {}),
    nodes: (Array.isArray(v.nodes) ? v.nodes.slice(0, 4096) : []).map(node).filter((n): n is AssistantNode => !!n),
    ...(Array.isArray(v.breakpoints) ? { breakpoints: ints(v.breakpoints, 256) } : {}),
    semantics: v.semantics === 'mj' ? 'mj' : 'ours',
    ...(matches ? { matches } : {}),
  };
}

/** The width and height a PNG says in its header, and its bytes; undefined if it is not a PNG in a data URL. */
export function pngOf(dataUrl: string): { width: number; height: number; bytes: number } | undefined {
  const m = /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!m) return undefined;
  const b64 = m[1];
  if (b64.length < 32) return undefined;
  let head: string;
  try {
    head = atob(b64.slice(0, 32));
  } catch {
    return undefined;
  }
  const at = (i: number) => head.charCodeAt(i);
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (signature.some((b, i) => at(i) !== b) || head.slice(12, 16) !== 'IHDR') return undefined;
  const u32 = (i: number) => ((at(i) << 24) | (at(i + 1) << 16) | (at(i + 2) << 8) | at(i + 3)) >>> 0;
  const pad = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return { width: u32(16), height: u32(20), bytes: (b64.length / 4) * 3 - pad };
}

/**
 * A question as the server takes it (study § 11.2), or why not: the model on the list, the question said, every field read by its type and held
 * to its ceiling (a field past it is refused, not cut: the editor knows the ceilings and never sends more), the rest dropped.
 */
export function assistantRequest(raw: unknown): AssistantRequest | Refused {
  if (!isObject(raw)) return { status: 400, reason: 'richiesta non valida' };
  const model = raw.model === undefined ? ASSISTANT_DEFAULT_MODEL : raw.model;
  if (typeof model !== 'string' || !(ASSISTANT_MODELS as readonly string[]).includes(model)) return { status: 403, reason: 'modello non ammesso' };
  if (typeof raw.prompt !== 'string' || !raw.prompt.trim()) return { status: 400, reason: 'manca la domanda' };
  if (raw.prompt.length > ASSISTANT_LIMITS.prompt) return { status: 413, reason: `domanda troppo lunga: al più ${ASSISTANT_LIMITS.prompt} caratteri` };
  const cls = typeof raw.class === 'string' && classOf(raw.class) ? raw.class : 'object';
  const size = typeof raw.size === 'string' ? sizeOf(raw.size)?.id : undefined;
  const out: AssistantRequest = { model: model as AssistantModel, prompt: raw.prompt.replace(CONTROLS, '').trim(), class: cls, ...(size ? { size } : {}) };
  if (raw.semantics === 'ours' || raw.semantics === 'mj') out.semantics = raw.semantics;
  if (raw.code !== undefined) {
    if (typeof raw.code !== 'string') return { status: 400, reason: 'il programma non è testo' };
    if (bytes(raw.code) > ASSISTANT_LIMITS.code) return { status: 413, reason: 'programma troppo lungo' };
    if (raw.code.trim()) out.code = raw.code.replace(CONTROLS, '');
  }
  if (raw.part !== undefined) {
    const p = isObject(raw.part) ? raw.part : undefined;
    const from = int(p?.from);
    const to = int(p?.to);
    if (!p || typeof p.text !== 'string' || from === undefined || to === undefined || from < 1 || to < from) return { status: 400, reason: 'la porzione del programma non va' };
    if (bytes(p.text) > ASSISTANT_LIMITS.part) return { status: 413, reason: 'porzione troppo lunga' };
    out.part = { from, to, text: p.text.replace(CONTROLS, '') };
  }
  if (raw.photo !== undefined) {
    const png = typeof raw.photo === 'string' ? pngOf(raw.photo) : undefined;
    if (!png) return { status: 400, reason: 'la foto non è un PNG' };
    if (png.bytes > ASSISTANT_LIMITS.photoBytes) return { status: 413, reason: 'foto troppo pesante' };
    if (!png.width || !png.height || Math.max(png.width, png.height) > ASSISTANT_LIMITS.photoSide) return { status: 413, reason: `foto troppo grande: al più ${ASSISTANT_LIMITS.photoSide} px di lato` };
    out.photo = raw.photo as string;
  }
  if (raw.state !== undefined) {
    const state = cleanState(raw.state);
    if (!state) return { status: 400, reason: 'lo stato del debugger non va' };
    if (bytes(JSON.stringify(state)) > ASSISTANT_LIMITS.state) return { status: 413, reason: 'stato del debugger troppo grande' };
    out.state = state;
  }
  if (raw.voxels !== undefined) {
    if (typeof raw.voxels !== 'string') return { status: 400, reason: 'i voxel non sono testo' };
    if (bytes(raw.voxels) > ASSISTANT_LIMITS.voxels) return { status: 413, reason: 'voxel troppo pesanti' };
    if (raw.voxels.trim()) out.voxels = raw.voxels.replace(CONTROLS, '');
  }
  if (raw.error !== undefined) {
    if (typeof raw.error !== 'string') return { status: 400, reason: 'l’errore non è testo' };
    if (raw.error.length > ASSISTANT_LIMITS.error) return { status: 413, reason: 'errore troppo lungo' };
    if (raw.error.trim()) out.error = raw.error.replace(CONTROLS, '');
  }
  if (raw.previous !== undefined) {
    const p = isObject(raw.previous) ? raw.previous : undefined;
    if (!p || typeof p.prompt !== 'string' || typeof p.say !== 'string') return { status: 400, reason: 'la domanda di prima non va' };
    if (p.prompt.length > ASSISTANT_LIMITS.prompt || p.say.length > ASSISTANT_LIMITS.previousSay) return { status: 413, reason: 'la domanda di prima è troppo lunga' };
    out.previous = { prompt: p.prompt.replace(CONTROLS, ''), say: p.say.replace(CONTROLS, '') };
  }
  return out;
}

const numbered = (text: string, from: number): string =>
  text
    .split('\n')
    .map((l, i) => `${from + i}: ${l}`)
    .join('\n');

/**
 * What the model reads after the system (study § 7): the question, then each attachment under its title. The program as it is (the lines of the
 * debugger are its lines), a part with its line numbers; the photo goes beside this text, in a part of its own.
 */
export function assistantPrompt(r: AssistantRequest): string {
  const out: string[] = [];
  if (r.previous) out.push(`## The question before\n${r.previous.prompt}\n\n## Your explanation before\n${r.previous.say}`);
  out.push(`## Question\n${r.prompt}`);
  out.push(`## The model\nclass: ${r.class}${r.size ? `, size: ${r.size}` : ''}${r.semantics ? `, semantics: ${r.semantics}` : ''}`);
  if (r.code) out.push(`## Program\n\`\`\`xml\n${r.code}\n\`\`\``);
  if (r.part) out.push(`## Lines ${r.part.from}-${r.part.to} of the program\n\`\`\`xml\n${numbered(r.part.text, r.part.from)}\n\`\`\``);
  if (r.state) out.push(`## Debugger state at step ${r.state.step}\n\`\`\`json\n${JSON.stringify(r.state)}\n\`\`\``);
  if (r.voxels) out.push(`## Voxels\n${r.voxels}`);
  if (r.error) out.push(`## Error\n${r.error}`);
  if (r.photo) out.push('## Photo\nThe photo of the model, three quarters from above, is attached.');
  out.push(r.code && estimateTokens(r.code) <= WHOLE_PROGRAM_TOKENS ? '## Answer\nEdits, or the whole program if that is clearer.' : '## Answer\nEdits only: `program` is null.');
  return out.join('\n\n');
}

/** The JSON of an answer, also inside a fence of code (a model that wrote one anyway). */
function parsed(text: string): unknown {
  const t = text.trim();
  const fenced = /^```(?:json)?\s*\n([\s\S]*?)\n```$/.exec(t);
  try {
    return JSON.parse(fenced ? fenced[1] : t);
  } catch {
    return undefined;
  }
}

/**
 * An answer read (study § 8): the text of the model is not trusted. The explanation as text, within its ceiling; at most `ANSWER_LIMITS.edits`
 * edits, each with a `find` that is not empty; the whole program only if it was attached whole and small. What is not JSON is an explanation
 * without edits.
 */
export function readAssistantAnswer(text: string, r: Pick<AssistantRequest, 'code'>): AssistantAnswer {
  const j = parsed(text);
  if (!isObject(j)) return { say: text.replace(CONTROLS, '').trim().slice(0, ANSWER_LIMITS.say), edits: [], program: null };
  const say = typeof j.say === 'string' ? j.say.replace(CONTROLS, '').slice(0, ANSWER_LIMITS.say) : '';
  const edits = (Array.isArray(j.edits) ? j.edits : [])
    .filter((e): e is { find: string; replace: string } => isObject(e) && typeof e.find === 'string' && !!e.find && typeof e.replace === 'string')
    .filter((e) => e.find.length <= ANSWER_LIMITS.edit && e.replace.length <= ANSWER_LIMITS.edit)
    .slice(0, ANSWER_LIMITS.edits)
    .map((e) => ({ find: e.find, replace: e.replace }));
  const whole = !!r.code && estimateTokens(r.code) <= WHOLE_PROGRAM_TOKENS;
  const program = whole && typeof j.program === 'string' && j.program.trim() && bytes(j.program) <= ASSISTANT_LIMITS.code ? j.program : null;
  return { say, edits, program };
}
