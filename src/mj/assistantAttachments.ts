// The attachments of the editor's assistant and the body of a question (T628, A3 of T521, ADR-0322), pure: what the editor sends to
// `POST /api/assistant` (src/mj/assistant.ts reads it again on the server). Each attachment is made here within the route's ceiling
// (`ASSISTANT_LIMITS`), so that the server never has to refuse what the editor built:
//   - the photo 3/4 of a grid, as the world draws it (`cartoonRender`), at most 1024 px a side (384 for Claude, which counts the area) and
//     1 MiB of PNG; the voxels of a grid in text (`viewsText`), at most 64 KiB. Both are work for a worker (study § 10): the debugger's
//     (`lab/editor/debugworker.ts`, the grid of its step) and the attachments' (`lab/editor/attachworker.ts`, the grid of the run on screen);
//   - the part of the program: a selection or a node, in whole lines, with their numbers;
//   - the debugger's state cut to the nodes that acted (`compactState` of src/mj/debug.ts);
//   - the tokens of each, per provider: `estimateTokens` divided by the ratio measured in the study (§ 5), the images by the providers' rules;
//   - the question before and its explanation, never its attachments (D/T521 5A).
// No adapter, key, price nor provider's door here: the page of the lab holds only a `fetch` (ADR-0169, point 2).

import type { Grid3, PaletteEntry } from './engine';
import type { SizeTier } from './classes';
import { cartoonRender, halved, render, sheet, shrink, type Picture } from './photo';
import { base64, encodePng } from './png';
import { sectionHeights, viewsText } from './views';
import { compactState, type CompactState, type DebugMatches, type DebugState } from './debug';
import { estimateTokens } from './trace';
import {
  ASSISTANT_DEFAULT_MODEL,
  ASSISTANT_LIMITS,
  ASSISTANT_MAX_BODY,
  assistantPrompt,
  assistantRequest,
  pngOf,
  type AssistantModel,
  type AssistantRequest,
  type Semantics,
} from './assistant';

// ---------------------------------------------------------------- the providers and their tokens

/** Who counts the tokens of a model of the editor: Google's tokenizer or Anthropic's. */
export type AssistantProvider = 'gemini' | 'claude';

export const providerOf = (model: AssistantModel): AssistantProvider => (model.startsWith('claude') ? 'claude' : 'gemini');

/** The forms of a text, each with its ratio: the program, the debugger's state, the voxels, words. */
export type TextForm = 'code' | 'json' | 'voxels' | 'prose';

/**
 * How many times `estimateTokens` says more than the provider counts (study § 5, the appendix of 29/11/2026): the program 1.5-2.9 on Gemini
 * (2.9 the forge, its long `union`s) and 1.4-1.9 on Claude, the debugger's state 1.7-2.3 and 1.5-1.7, the voxels 1.8-2.1 and 1.0-1.4, the
 * prompts of the Sculptor 1.8-1.9 and 1.4. A ratio in the middle of each: the estimate within a third of the count, a whole question closer.
 */
export const TOKEN_RATIOS: Readonly<Record<AssistantProvider, Readonly<Record<TextForm, number>>>> = {
  gemini: { code: 2.0, json: 2.0, voxels: 1.95, prose: 1.85 },
  claude: { code: 1.55, json: 1.62, voxels: 1.15, prose: 1.39 },
};

/** An image on Gemini, at the default (high) resolution: the same whatever its size (1 065-1 111 measured). */
export const GEMINI_IMAGE_TOKENS = 1090;
/** An image on Claude: its area, a token every 750 pixels (Anthropic's rule; 58-963 measured). */
export const CLAUDE_PIXELS_PER_TOKEN = 750;

/** The provider's tokens of a text whose `estimateTokens` is `estimate`. */
export const tokensOfEstimate = (estimate: number, form: TextForm, provider: AssistantProvider): number =>
  estimate > 0 ? Math.max(1, Math.round(estimate / TOKEN_RATIOS[provider][form])) : 0;

/** The provider's tokens of a text. */
export const textTokens = (text: string, form: TextForm, provider: AssistantProvider): number => (text ? tokensOfEstimate(estimateTokens(text), form, provider) : 0);

/** The provider's tokens of an image of `w` × `h` pixels. */
export const imageTokens = (w: number, h: number, provider: AssistantProvider): number =>
  provider === 'gemini' ? GEMINI_IMAGE_TOKENS : Math.max(1, Math.ceil((Math.max(0, w) * Math.max(0, h)) / CLAUDE_PIXELS_PER_TOKEN));

const bytes = (s: string): number => new TextEncoder().encode(s).length;

/** The longest beginning of a text within `most` UTF-8 bytes, never half a character. */
function cutBytes(text: string, most: number): string {
  if (bytes(text) <= most) return text;
  let low = 0, high = text.length;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (bytes(text.slice(0, mid)) <= most) low = mid;
    else high = mid - 1;
  }
  // A surrogate pair is not split.
  const c = text.charCodeAt(low - 1);
  return text.slice(0, c >= 0xd800 && c <= 0xdbff ? low - 1 : low);
}

// ---------------------------------------------------------------- the photo and the voxels (for a worker)

/** The longest side of the photo per provider (study § 5, § 10): Gemini counts an image the same at any size, Claude its area. */
export const PHOTO_SIDE: Readonly<Record<AssistantProvider, number>> = { gemini: 1024, claude: 384 };

/** The ground under the photo: the Artist's (`views` of the Sculptor). */
export const PHOTO_GROUND: [number, number, number] = [112, 150, 84];

export interface AssistantPhoto {
  /** A PNG as a data URL, what the body carries. */
  url: string;
  w: number;
  h: number;
  /** The PNG's bytes (the data URL is a third more). */
  bytes: number;
}

const drawn = (p: Picture): boolean => {
  for (let i = 3; i < p.data.length; i += 4) if (p.data[i]) return true;
  return false;
};

/**
 * The photo 3/4 of a grid as the world draws it (study § 5): front view, cartoon, on the Artist's ground, drawn at as many pixels a voxel
 * (1-6) as keep it within `side`; then made smaller until its longest side is within `side` and its PNG within the route's megabyte.
 * Undefined for a grid with nothing to see. Heavy for a large grid: in a worker, never on the page's thread.
 */
export function assistantPhoto(g: Grid3, palette: Record<string, PaletteEntry>, side: number = ASSISTANT_LIMITS.photoSide): AssistantPhoto | undefined {
  const most = Math.max(16, Math.min(ASSISTANT_LIMITS.photoSide, Math.floor(Number.isFinite(side) ? side : ASSISTANT_LIMITS.photoSide)));
  const one = render(g, palette, 0, { ...cartoonRender(1), outline: false });
  if (!drawn(one)) return undefined;
  // The sheet puts 4 pixels a voxel around the picture: (longest side + 8) · px within the side.
  const px = Math.max(1, Math.min(6, Math.floor(most / (Math.max(one.w, one.h) + 8))));
  let pic = sheet([render(g, palette, 0, cartoonRender(px))], 1, 4 * px, PHOTO_GROUND);
  if (Math.max(pic.w, pic.h) > most) pic = shrink(pic, Math.max(1, Math.floor((pic.w * most) / Math.max(pic.w, pic.h))));
  for (;;) {
    const png = encodePng(pic);
    if ((png.length <= ASSISTANT_LIMITS.photoBytes && Math.max(pic.w, pic.h) <= most) || pic.w < 4 || pic.h < 4)
      return { url: `data:image/png;base64,${base64(png)}`, w: pic.w, h: pic.h, bytes: png.length };
    pic = halved(pic);
  }
}

/** The widths the voxels in text try, a character for one or more columns: the largest that stays within the ceiling. */
const VOXEL_WIDTHS = [64, 48, 32, 24, 16];

/**
 * The voxels of a grid in text (study § 5): plan, heights, front and side, cuts at the storeys, as the Sculptor reads them (`viewsText`),
 * the widest within `most` bytes (the route's 64 KiB); fewer cuts, then narrower, then cut with a note. Undefined for an empty grid.
 */
export function assistantVoxels(g: Grid3, palette: Record<string, PaletteEntry>, title: string, most: number = ASSISTANT_LIMITS.voxels): string | undefined {
  if (!g.cells.some((c) => c !== 0)) return undefined;
  const sections = sectionHeights(g);
  let text = '';
  for (const width of VOXEL_WIDTHS)
    for (let k = sections.length; k >= 0; k--) {
      text = viewsText(g, palette, title, { width, sections: sections.slice(0, k) });
      if (bytes(text) <= most) return text;
    }
  const note = '\n… cut: over the ceiling of the voxels.';
  return cutBytes(text, most - bytes(note)) + note;
}

// ---------------------------------------------------------------- the part of the program

/** Some lines of the program, from `from` to `to` (from 1, both in), as the route takes them. */
export interface ProgramPart {
  from: number;
  to: number;
  text: string;
}

/**
 * Lines `from`-`to` of the program, held within `most` bytes (the route's 64 KiB): past it, the lines that fit from `from` (a first line
 * longer than that, its beginning). Undefined for a program without those lines.
 */
export function linesPart(code: string, from: number, to: number, most: number = ASSISTANT_LIMITS.part): ProgramPart | undefined {
  const lines = code.split('\n');
  if (!Number.isFinite(from) || !Number.isFinite(to)) return undefined;
  const a = Math.max(1, Math.trunc(Math.min(from, to)));
  const b = Math.min(lines.length, Math.trunc(Math.max(from, to)));
  if (a > lines.length || b < a) return undefined;
  const kept: string[] = [];
  let size = 0;
  for (let i = a - 1; i < b; i++) {
    const add = bytes(lines[i]) + (kept.length ? 1 : 0);
    if (size + add > most) {
      if (!kept.length) kept.push(cutBytes(lines[i], most));
      break;
    }
    kept.push(lines[i]);
    size += add;
  }
  return { from: a, to: a + kept.length - 1, text: kept.join('\n') };
}

/**
 * The selection of the textarea (`selectionStart`, `selectionEnd`) in whole lines; undefined without a selection. A selection that ends at the
 * start of a line does not take that line.
 */
export function selectionPart(code: string, start: number, end: number, most: number = ASSISTANT_LIMITS.part): ProgramPart | undefined {
  const s = Math.max(0, Math.min(code.length, Math.trunc(Math.min(start, end))));
  const e = Math.max(0, Math.min(code.length, Math.trunc(Math.max(start, end))));
  if (!(e > s)) return undefined;
  const lineAt = (i: number) => code.slice(0, i).split('\n').length;
  const from = lineAt(s);
  const to = code[e - 1] === '\n' ? Math.max(from, lineAt(e) - 1) : lineAt(e);
  return linesPart(code, from, to, most);
}

/** The lines of a node of the debugger (`DebugNode`: its `line` and `end`; an imported node, the line of its `<import>`). */
export const nodePart = (code: string, node: { line: number; end?: number }, most: number = ASSISTANT_LIMITS.part): ProgramPart | undefined =>
  linesPart(code, node.line, node.end ?? node.line, most);

// ---------------------------------------------------------------- the memory and the body

/** The question before as the next one carries it (D/T521 5A): the question and the explanation, within the route's ceilings; nothing else. */
export function previousOf(prompt: string, say: string): { prompt: string; say: string } {
  return { prompt: prompt.trim().slice(0, ASSISTANT_LIMITS.prompt), say: say.trim().slice(0, ASSISTANT_LIMITS.previousSay) };
}

/** What the editor has for a question: the question, the model, and the attachments the player chose. */
export interface AssistantDraft {
  model?: AssistantModel;
  prompt: string;
  class: string;
  size?: SizeTier;
  semantics?: Semantics;
  /** The program now, whole. */
  code?: string;
  part?: ProgramPart;
  photo?: AssistantPhoto | string;
  /** The debugger's state: it goes cut (`compactState`), with `matches` if the player looked at a node. */
  state?: DebugState;
  matches?: DebugMatches;
  voxels?: string;
  error?: string;
  previous?: { prompt: string; say: string };
}

/** The attachments of a question, in the order the editor gives them up when the body is too heavy (the first goes first). */
export const ATTACHMENTS = ['voxels', 'state', 'part', 'photo', 'code', 'error', 'previous'] as const;
export type AttachmentKey = (typeof ATTACHMENTS)[number];

/** The body of `POST /api/assistant`: the fields of `assistantRequest`, by their names. */
export interface AssistantBody {
  model: AssistantModel;
  prompt: string;
  class: string;
  size?: SizeTier;
  semantics?: Semantics;
  code?: string;
  part?: ProgramPart;
  photo?: string;
  state?: CompactState;
  voxels?: string;
  error?: string;
  previous?: { prompt: string; say: string };
}

/** What the editor knows of a body before sending it. */
export interface BuiltBody {
  body: AssistantBody;
  /** Its JSON's bytes (the route takes at most `ASSISTANT_MAX_BODY`). */
  bytes: number;
  /** What was cut or left out, and why, in words for the player. */
  notes: Array<{ field: AttachmentKey | 'prompt'; why: string }>;
  /** The route would take it (`assistantRequest`); if not, its reason. */
  ready: boolean;
  reason?: string;
}

const jsonBytes = (v: unknown): number => bytes(JSON.stringify(v));

/**
 * The body of a question (study § 7, § 11.2): every field by its name and within its ceiling, so that the route takes it as it is. The question
 * cut to 2 000 characters; the program whole only within 200 KiB (past it the player attaches a part); the part held to its lines; the photo
 * only a PNG within its side and megabyte; the debugger's state cut (`compactState`, 64 KiB); the voxels and the error cut with a note; the
 * question before only with its explanation. A body over the route's 2 MiB gives up its attachments in the order of `ATTACHMENTS`.
 */
export function assistantBody(d: AssistantDraft): BuiltBody {
  const notes: BuiltBody['notes'] = [];
  const prompt = d.prompt.trim();
  if (prompt.length > ASSISTANT_LIMITS.prompt) notes.push({ field: 'prompt', why: `la domanda è tagliata a ${ASSISTANT_LIMITS.prompt} caratteri` });
  const body: AssistantBody = {
    model: d.model ?? ASSISTANT_DEFAULT_MODEL,
    prompt: prompt.slice(0, ASSISTANT_LIMITS.prompt),
    class: d.class,
    ...(d.size ? { size: d.size } : {}),
    ...(d.semantics ? { semantics: d.semantics } : {}),
  };
  if (d.code !== undefined && d.code.trim()) {
    if (bytes(d.code) <= ASSISTANT_LIMITS.code) body.code = d.code;
    else notes.push({ field: 'code', why: `il programma supera ${ASSISTANT_LIMITS.code / 1024} KiB: allega una porzione` });
  }
  if (d.part) {
    const lines = d.part.text.split('\n').length;
    const p = linesPart(d.part.text, 1, lines);
    const from = Math.max(1, Math.trunc(Number.isFinite(d.part.from) ? d.part.from : 1));
    if (p && p.text.trim()) {
      if (p.text.length < d.part.text.length) notes.push({ field: 'part', why: `la porzione è tagliata alle righe ${from}-${from + p.to - 1}` });
      body.part = { from, to: from + p.to - 1, text: p.text };
    }
  }
  if (d.photo !== undefined) {
    const url = typeof d.photo === 'string' ? d.photo : d.photo.url;
    const png = pngOf(url);
    if (png && png.width && png.height && png.bytes <= ASSISTANT_LIMITS.photoBytes && Math.max(png.width, png.height) <= ASSISTANT_LIMITS.photoSide) body.photo = url;
    else notes.push({ field: 'photo', why: 'la foto non è un PNG entro 1024 px di lato e un megabyte' });
  }
  if (d.state) {
    const state = compactState(d.state, { ...(d.matches ? { matches: d.matches } : {}), maxBytes: ASSISTANT_LIMITS.state });
    if (jsonBytes(state) <= ASSISTANT_LIMITS.state) {
      body.state = state;
      if (state.nodes.length < d.state.nodes.filter((n) => n.runs).length) notes.push({ field: 'state', why: 'dello stato del debugger restano i nodi che hanno agito per ultimi' });
    } else notes.push({ field: 'state', why: 'lo stato del debugger è troppo grande' });
  }
  if (d.voxels !== undefined && d.voxels.trim()) {
    if (bytes(d.voxels) > ASSISTANT_LIMITS.voxels) notes.push({ field: 'voxels', why: `i voxel sono tagliati a ${ASSISTANT_LIMITS.voxels / 1024} KiB` });
    body.voxels = cutBytes(d.voxels, ASSISTANT_LIMITS.voxels);
  }
  if (d.error !== undefined && d.error.trim()) {
    if (d.error.length > ASSISTANT_LIMITS.error) notes.push({ field: 'error', why: `l’errore è tagliato a ${ASSISTANT_LIMITS.error} caratteri` });
    body.error = d.error.slice(0, ASSISTANT_LIMITS.error);
  }
  if (d.previous && (d.previous.prompt.trim() || d.previous.say.trim())) body.previous = previousOf(d.previous.prompt, d.previous.say);
  let size = jsonBytes(body);
  for (const k of ATTACHMENTS) {
    if (size <= ASSISTANT_MAX_BODY) break;
    if (body[k] === undefined) continue;
    delete body[k];
    notes.push({ field: k, why: 'la domanda pesava più di quanto la rotta prende' });
    size = jsonBytes(body);
  }
  const r = assistantRequest(JSON.parse(JSON.stringify(body)) as unknown);
  return { body, bytes: size, notes, ready: !('status' in r) && size <= ASSISTANT_MAX_BODY, ...('status' in r ? { reason: r.reason } : {}) };
}

/** What the model will read under the system, as the route writes it (`assistantPrompt`, the titles of § 7); undefined if the route refuses it. */
export function assistantPreview(body: AssistantBody): string | undefined {
  const r = assistantRequest(JSON.parse(JSON.stringify(body)) as unknown);
  return 'status' in r ? undefined : assistantPrompt(r);
}

// ---------------------------------------------------------------- the tokens of a question

/** The tokens of each part of a question for a provider, and their sum: what the panel shows beside each box before sending. */
export interface QuestionTokens {
  provider: AssistantProvider;
  /** The question, the program, the part, the photo, the state, the voxels, the error, the question before; the titles; the system, if said. */
  parts: Partial<Record<'prompt' | AttachmentKey | 'titles' | 'system', number>>;
  total: number;
}

/** A title of the route's text (`## Program`, …) and the lines around it. */
const TITLE_TOKENS = 8;

/**
 * The tokens of a body for a provider (study § 5): each text by its form and the provider's ratio, the photo by the provider's rule, the
 * titles the route adds; `system`, the text of the system if the panel has it (the Sculptor's core, its trade, the editor's section: the
 * largest part of a small question).
 */
export function questionTokens(body: AssistantBody, provider: AssistantProvider, system?: string): QuestionTokens {
  const parts: QuestionTokens['parts'] = {};
  const r = assistantRequest(JSON.parse(JSON.stringify(body)) as unknown);
  const q: Partial<AssistantRequest> = 'status' in r ? {} : r;
  let titles = 2;
  parts.prompt = textTokens(q.prompt ?? body.prompt, 'prose', provider);
  if (q.code) parts.code = textTokens(q.code, 'code', provider);
  if (q.part) parts.part = textTokens(q.part.text.split('\n').map((l, i) => `${q.part!.from + i}: ${l}`).join('\n'), 'code', provider);
  if (q.photo) {
    const png = pngOf(q.photo);
    if (png) parts.photo = imageTokens(png.width, png.height, provider);
  }
  if (q.state) parts.state = textTokens(JSON.stringify(q.state), 'json', provider);
  if (q.voxels) parts.voxels = textTokens(q.voxels, 'voxels', provider);
  if (q.error) parts.error = textTokens(q.error, 'prose', provider);
  if (q.previous) {
    parts.previous = textTokens(`${q.previous.prompt}\n${q.previous.say}`, 'prose', provider);
    titles++;
  }
  titles += ['code', 'part', 'photo', 'state', 'voxels', 'error'].filter((k) => parts[k as AttachmentKey] !== undefined).length;
  parts.titles = titles * TITLE_TOKENS;
  if (system) parts.system = textTokens(system, 'prose', provider);
  return { provider, parts, total: Object.values(parts).reduce((s, n) => s + (n ?? 0), 0) };
}
