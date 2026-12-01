// The assistant's panel in the editor (T629, A4 of T521, ADR-0322), its pure part: the models it offers, the boxes of the attachments and
// what each is chosen by default, the tokens of the system the server adds, the price of a question before it goes (from the measured
// ratios of src/mj/assistantAttachments.ts and the prices of src/kernel/ai/prices.ts), what the route answered, read by its type, and the
// cost said after. The page (`assistantui.ts`) draws it; here nothing touches the DOM, a key or a provider's door (ADR-0169, point 2).

import { growsByRules, classOf, type SizeTier } from '../../src/mj/classes';
import { ASSISTANT_DEFAULT_MODEL, ASSISTANT_MAX_TOKENS, ASSISTANT_MODELS, type AssistantModel } from '../../src/mj/assistant';
import type { AssistantProvider, AttachmentKey, QuestionTokens } from '../../src/mj/assistantAttachments';
import { priceOf } from '../../src/kernel/ai/prices';

// ---------------------------------------------------------------- the models

export interface ModelChoice {
  id: AssistantModel;
  /** What the select shows. */
  label: string;
  /** What it is for, in a line (its title). */
  hint: string;
}

/** The models of the panel in its order (D/T521 2A): Flash the default, Opus the strong, Sonnet and Haiku beside them. */
export const MODEL_CHOICES: readonly ModelChoice[] = [
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash · predefinito', hint: 'legge bene le immagini e scrive XML: un centesimo o due a domanda' },
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 · il forte', hint: 'le strutture e i programmi lunghi: il più caro' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 · il mezzo', hint: 'metà del prezzo di Opus' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 · il più economico', hint: 'le domande semplici («che fa questa riga?»)' },
];

/** A model the panel offers, or the default (what a page kept may say is not trusted). */
export const modelOr = (v: unknown): AssistantModel => ((ASSISTANT_MODELS as readonly unknown[]).includes(v) ? (v as AssistantModel) : ASSISTANT_DEFAULT_MODEL);

// ---------------------------------------------------------------- the system and the answer, estimated

/**
 * The tokens of the system the server puts before a question (study § 5, the fixed prompts counted on 29/11): the Sculptor's core and the
 * editor's section, then the trade's section, the Architect's for a structure that grows by rules. The page never holds the prompt (it is the
 * server's): these are the counts, the editor's section estimated from its bytes.
 */
export const SYSTEM_TOKENS: Readonly<Record<AssistantProvider, { core: number; section: number; architect: number }>> = {
  gemini: { core: 3395 + 1100, section: 700, architect: 6296 },
  claude: { core: 4631 + 1500, section: 900, architect: 8353 },
};

/** Whether the server will read a question of this class and size as the Architect's (`specialtyOf`: a structure from Large up). */
export const architectFor = (cls: string, size?: SizeTier): boolean => {
  const c = classOf(cls);
  return !!c && growsByRules(c, size);
};

export const systemTokens = (provider: AssistantProvider, cls: string, size?: SizeTier): number =>
  SYSTEM_TOKENS[provider].core + (architectFor(cls, size) ? SYSTEM_TOKENS[provider].architect : SYSTEM_TOKENS[provider].section);

/**
 * The tokens an answer is expected to write, by provider, for a small model and for a structure: measured in the paid trial (T631, study § 15).
 * Gemini 3.8 Flash at low reasoning wrote 80-610 tokens (a few edits and their words), Claude 900-1 650 for edits and up to 3 750 for a long
 * explanation of a structure; the study's 2 000 and 3 000 had the price before sending at twice what Flash cost.
 */
export const EXPECTED_OUTPUT: Readonly<Record<AssistantProvider, { small: number; structure: number }>> = {
  gemini: { small: 600, structure: 600 },
  claude: { small: 1500, structure: 2500 },
};

export const expectedOutput = (provider: AssistantProvider, cls: string, size?: SizeTier): number =>
  architectFor(cls, size) || cls === 'structure' ? EXPECTED_OUTPUT[provider].structure : EXPECTED_OUTPUT[provider].small;

/** Dollars of so many tokens in and out on a model, at the date's price; undefined for a model without a price. */
export function usdOf(model: string, input: number, output: number, date?: string): number | undefined {
  const p = priceOf(model, date);
  if (!p) return undefined;
  return (Math.max(0, input) * p.input + Math.max(0, output) * p.output) / 1e6;
}

/** What the panel says of a question before it goes: its tokens in, the price expected and the most it may cost (the answer at its ceiling). */
export interface QuestionEstimate {
  input: number;
  system: number;
  output: number;
  usd?: number;
  most?: number;
}

export function estimateQuestion(model: AssistantModel, tokens: QuestionTokens, cls: string, size?: SizeTier, date?: string): QuestionEstimate {
  const system = systemTokens(tokens.provider, cls, size);
  const input = tokens.total + system;
  const output = expectedOutput(tokens.provider, cls, size);
  const usd = usdOf(model, input, output, date);
  const most = usdOf(model, input, ASSISTANT_MAX_TOKENS, date);
  return { input, system, output, ...(usd !== undefined ? { usd } : {}), ...(most !== undefined ? { most } : {}) };
}

// ---------------------------------------------------------------- words and numbers

/** Tokens as the panel says them: «1 234». */
export const tokenWords = (n: number): string => String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+$)/g, ' ');

/** Bytes as the panel says them: «640 byte», «12,5 KiB». */
export const bytesWords = (n: number): string => (n < 1024 ? `${Math.max(0, Math.round(n))} byte` : `${(n / 1024).toFixed(1).replace('.', ',')} KiB`);

/** Dollars as the panel says them: three decimals, four under a cent, «< 0,0001 $» for less. */
export function usdWords(v: number | undefined): string {
  if (v === undefined || !Number.isFinite(v)) return '—';
  if (v <= 0) return '0 $';
  if (v < 0.0001) return '< 0,0001 $';
  return `${v.toFixed(v < 0.01 ? 4 : 3).replace('.', ',')} $`;
}

// ---------------------------------------------------------------- the boxes of the attachments

/** What the editor has now for each box: absent, the box is off and says why. */
export interface Availability {
  code?: { bytes: number };
  part?: { from: number; to: number; source: 'selection' | 'node' };
  photo?: { step?: number };
  state?: { step: number };
  voxels?: { step?: number };
  error?: { line?: number };
  previous?: { prompt: string };
}

/** The boxes in the order the panel shows them. */
export const BOXES: readonly AttachmentKey[] = ['code', 'part', 'photo', 'state', 'voxels', 'error', 'previous'];

/** A whole program over this many of the provider's tokens goes as a part when there is one (study § 5: the forge's 26-41 thousand). */
export const WHOLE_CODE_TOKENS = 8000;

/**
 * Which boxes are on when the player did not touch them (study § 5, § 7): the program whole, or its part when the program is large and a part
 * is there (a selection the player made is always on); the photo, the debugger's state while it runs, the error, the question before. The
 * voxels never by default: they are the exact data, for a question on positions, and cost more than the photo.
 */
export function defaultChecks(a: Availability, codeTokens: number): Record<AttachmentKey, boolean> {
  const bigCode = codeTokens > WHOLE_CODE_TOKENS && !!a.part;
  return {
    code: !!a.code && !bigCode,
    part: !!a.part && (a.part.source === 'selection' || bigCode),
    photo: !!a.photo,
    state: !!a.state,
    voxels: false,
    error: !!a.error,
    previous: !!a.previous,
  };
}

/** The boxes on: the player's choice where they touched one, else the default; never a box whose attachment is not there. */
export function checkedBoxes(a: Availability, codeTokens: number, touched: Partial<Record<AttachmentKey, boolean>>): Set<AttachmentKey> {
  const d = defaultChecks(a, codeTokens);
  return new Set(BOXES.filter((k) => a[k] !== undefined && (touched[k] ?? d[k])));
}

/** The label of a box, with what it holds now; `why`, the reason it is off. */
export function boxLabel(k: AttachmentKey, a: Availability): { label: string; why?: string } {
  switch (k) {
    case 'code':
      return a.code ? { label: `Il programma intero (${bytesWords(a.code.bytes)})` } : { label: 'Il programma intero', why: 'il programma è vuoto' };
    case 'part':
      return a.part
        ? { label: `La porzione: ${a.part.from === a.part.to ? `la riga ${a.part.from}` : `le righe ${a.part.from}-${a.part.to}`} (${a.part.source === 'selection' ? 'la selezione' : 'il nodo del passo'})` }
        : { label: 'La porzione', why: 'seleziona delle righe, o fermati a un passo del debugger' };
    case 'photo':
      return a.photo ? { label: `La foto 3/4${a.photo.step !== undefined ? ` al passo ${a.photo.step}` : ''}` } : { label: 'La foto 3/4', why: 'niente da fotografare: fai un render' };
    case 'state':
      return a.state ? { label: `Lo stato del debugger al passo ${a.state.step}` } : { label: 'Lo stato del debugger', why: 'apri il debugger (🐞) e fermati a un passo' };
    case 'voxels':
      return a.voxels ? { label: `I voxel in testo${a.voxels.step !== undefined ? ` al passo ${a.voxels.step}` : ''} (dati esatti)` } : { label: 'I voxel in testo', why: 'niente da descrivere: fai un render' };
    case 'error':
      return a.error ? { label: `L’errore${a.error.line ? ` della riga ${a.error.line}` : ''}` } : { label: 'L’errore', why: 'il programma non ha errori' };
    case 'previous':
      return a.previous ? { label: 'La domanda di prima e la sua spiegazione' } : { label: 'La domanda di prima', why: 'è la prima domanda' };
  }
}

// ---------------------------------------------------------------- the answer of the route

export interface ReplyEdit {
  find: string;
  replace: string;
}

/** What the route said, read by its type: an answer, a request to link the key, a refusal in words, or no route on this server. */
export type AssistantReply =
  | { kind: 'answer'; say: string; edits: ReplyEdit[]; program: string | null; model: string; via: 'own' | 'author'; usd?: number }
  | { kind: 'link'; reason: string }
  | { kind: 'refused'; status: number; reason: string }
  | { kind: 'absent' };

const str = (v: unknown, most: number): string | undefined => (typeof v === 'string' ? v.slice(0, most) : undefined);

/** Reads the route's answer (`assistantHandler`): what does not fit its shape is a refusal, never an exception. */
export function readReply(status: number, body: unknown): AssistantReply {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const reason = str(b.reason, 400) ?? (status ? `il server ha risposto ${status}` : 'il server non risponde');
  if (status === 404) return { kind: 'absent' };
  if (status === 402 && b.link === true) return { kind: 'link', reason };
  if (status !== 200 || b.ok !== true) return { kind: 'refused', status, reason };
  const edits = Array.isArray(b.edits)
    ? b.edits
        .filter((e): e is { find: string; replace: string } => !!e && typeof e === 'object' && typeof (e as ReplyEdit).find === 'string' && typeof (e as ReplyEdit).replace === 'string')
        .slice(0, 64)
        .map((e) => ({ find: e.find, replace: e.replace }))
    : [];
  const usd = typeof b.usd === 'number' && Number.isFinite(b.usd) && b.usd >= 0 ? b.usd : undefined;
  return {
    kind: 'answer',
    say: str(b.say, 8000) ?? '',
    edits,
    program: typeof b.program === 'string' ? b.program : null,
    model: str(b.model, 80) ?? '',
    via: b.via === 'author' ? 'author' : 'own',
    ...(usd !== undefined ? { usd } : {}),
  };
}

/** The cost said after an answer: what the provider said, or that it did not say it; who paid; the estimate beside it. */
export function costWords(r: Extract<AssistantReply, { kind: 'answer' }>, estimate?: number): string {
  const said = r.usd !== undefined ? `Costo: ${usdWords(r.usd)}` : 'Costo non detto dal fornitore';
  const who = r.via === 'author' ? 'sulle chiavi dell’autore, da soli su questo PC' : 'sulla tua chiave di OpenRouter';
  const guess = estimate !== undefined ? ` · stimato prima ${usdWords(estimate)}` : '';
  return `${said} ${who}${guess}.`;
}
