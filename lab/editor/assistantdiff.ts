// The assistant's edits in the editor (T630, A5 of T521, ADR-0322; study § 8), their pure part: the replacements the answer proposes,
// applied to the text the question was asked on and again to the text of now (those whose `find` is not there once are said not
// applicable), the whole program only where it was sent whole and small, the diff in pieces (hunks of lines) between the text of now and
// what the answer makes of it, a piece accepted or discarded, the pieces carried over a text the player changed meanwhile, and the
// question of «Correggi». Nothing here touches the page, the textarea or a provider: the panel (`assistantui.ts`) writes the program, and
// only on the player's click (V-054).

import { WHOLE_PROGRAM_TOKENS } from '../../src/mj/assistant';
import { linesPart, type ProgramPart } from '../../src/mj/assistantAttachments';
import { estimateTokens } from '../../src/mj/trace';

// ---------------------------------------------------------------- the replacements

export interface Edit {
  find: string;
  replace: string;
}

/** What became of a replacement: done, its `find` not in the text, or in it more than once (which one is not said, so none). */
export type EditStatus = 'applied' | 'missing' | 'ambiguous';

/** How many times `find` is in `text`, counting up to `most` (overlapping ones too: «aa» twice in «aaa», so not once). */
export function occurrences(text: string, find: string, most = 2): number {
  if (!find) return 0;
  let n = 0;
  for (let i = text.indexOf(find); i >= 0 && n < most; i = text.indexOf(find, i + 1)) n++;
  return n;
}

/**
 * The replacements in their order, as an agent's edit tool makes them (study § 8): each `find` must be once in the text as the ones before
 * left it, else it is not applied and the text stays as it was for it. Exact text, never line numbers (they move at the first edit).
 */
export function applyEdits(text: string, edits: readonly Edit[]): { text: string; results: EditStatus[] } {
  let t = text;
  const results: EditStatus[] = [];
  for (const e of edits) {
    const n = occurrences(t, e.find);
    if (n === 0) results.push('missing');
    else if (n > 1) results.push('ambiguous');
    else {
      const at = t.indexOf(e.find);
      t = t.slice(0, at) + e.replace + t.slice(at + e.find.length);
      results.push('applied');
    }
  }
  return { text: t, results };
}

// ---------------------------------------------------------------- the diff in pieces

/** A piece of the diff: lines `from`..`to` (0-based, `to` excluded) of the text it is of become `added`. */
export interface Hunk {
  from: number;
  to: number;
  removed: string[];
  added: string[];
}

/** Past this many cells of the table (lines of one middle × lines of the other) the middle is one piece: a program changed whole. */
export const DIFF_CELLS = 4_000_000;

/**
 * The pieces that turn `a` into `b`, line by line: the lines in common at the head and at the tail stay out, the middle is the longest
 * common sequence of lines (a table of at most `DIFF_CELLS`), each run of changed lines a piece. Lines are split on «\n» and joined back
 * the same way, so a piece applied gives back `b` exactly.
 */
export function lineDiff(a: string, b: string): Hunk[] {
  if (a === b) return [];
  const la = a.split('\n');
  const lb = b.split('\n');
  let head = 0;
  while (head < la.length && head < lb.length && la[head] === lb[head]) head++;
  let tail = 0;
  while (tail < la.length - head && tail < lb.length - head && la[la.length - 1 - tail] === lb[lb.length - 1 - tail]) tail++;
  const A = la.slice(head, la.length - tail);
  const B = lb.slice(head, lb.length - tail);
  const n = A.length;
  const m = B.length;
  if (!n || !m || n * m > DIFF_CELLS) return [{ from: head, to: head + n, removed: A, added: B }];
  // The table of the longest common sequence from the end: lcs[i][j] of A[i..] and B[j..].
  const w = m + 1;
  const lcs = new Uint32Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) lcs[i * w + j] = A[i] === B[j] ? lcs[(i + 1) * w + j + 1] + 1 : Math.max(lcs[(i + 1) * w + j], lcs[i * w + j + 1]);
  const hunks: Hunk[] = [];
  let cur: Hunk | null = null;
  const open = (i: number) => (cur ??= { from: head + i, to: head + i, removed: [], added: [] });
  const shut = () => {
    if (cur) hunks.push(cur);
    cur = null;
  };
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) {
      shut();
      i++;
      j++;
    } else if (j < m && (i >= n || lcs[i * w + j + 1] >= lcs[(i + 1) * w + j])) {
      open(i).added.push(B[j++]);
    } else {
      const h = open(i);
      h.removed.push(A[i++]);
      h.to = head + i;
    }
  }
  shut();
  return hunks;
}

/** `a` with the pieces `keep` says yes to (pieces of `lineDiff(a, …)`, in their order and apart). */
export function applyHunks(a: string, hunks: readonly Hunk[], keep: (i: number) => boolean = () => true): string {
  const la = a.split('\n');
  const out: string[] = [];
  let at = 0;
  hunks.forEach((h, i) => {
    if (!keep(i)) return;
    out.push(...la.slice(at, h.from), ...h.added);
    at = h.to;
  });
  out.push(...la.slice(at));
  return out.join('\n');
}

/**
 * The pieces of `lineDiff(a, b)` as replacements that can find their place in another text: each takes the lines around it until its
 * `find` is once in `a` (a piece that only adds lines takes at least one), so it lands where it was even after the player moved things.
 */
export function hunkEdits(a: string, b: string): Edit[] {
  const la = a.split('\n');
  return lineDiff(a, b).map((h) => {
    for (let c = h.from === h.to ? 1 : 0; ; c++) {
      const s = Math.max(0, h.from - c);
      const e = Math.min(la.length, h.to + c);
      const find = la.slice(s, e).join('\n');
      const whole = s === 0 && e === la.length;
      if ((find && occurrences(a, find) === 1) || whole) {
        const replace = [...la.slice(s, h.from), ...h.added, ...la.slice(h.to, e)].join('\n');
        return { find, replace };
      }
    }
  });
}

/**
 * The text `target` was to make of `base`, made of `now` instead (the player changed the text since): each piece of the diff found again by
 * the lines around it. `lost`, the pieces that no longer find their place (the player changed those very lines).
 */
export function rebase(base: string, target: string, now: string): { target: string; lost: number } {
  if (now === base) return { target, lost: 0 };
  const r = applyEdits(now, hunkEdits(base, target));
  return { target: r.text, lost: r.results.filter((s) => s !== 'applied').length };
}

// ---------------------------------------------------------------- the proposal of an answer

/** The question as it left: the text of the program then, and whether it went whole (the box of the program on). */
export interface Sent {
  text: string;
  whole: boolean;
}

/** Whether the whole program of an answer may be taken (study § 8): the program went whole and is small (`WHOLE_PROGRAM_TOKENS`). */
export const wholeAllowed = (sent: Sent): boolean => sent.whole && !!sent.text.trim() && estimateTokens(sent.text) <= WHOLE_PROGRAM_TOKENS;

export interface EditOutcome extends Edit {
  status: EditStatus;
  /** It applied to the text the question was asked on, and no longer to the text of now: the player changed those lines meanwhile. */
  changed: boolean;
}

/** What an answer proposes for the text of now: the text it would become, and what became of each replacement or of the whole program. */
export interface Proposal {
  /** The text the diff is of (the text of now). */
  base: string;
  /** What it becomes with every piece accepted. */
  target: string;
  edits: EditOutcome[];
  /**
   * The whole program: `none` not proposed; `used` taken (the replacements, if any, are left: the program has them); `dropped` proposed
   * though the program did not go whole and small, so not taken (the route drops it too: this is the editor's own check).
   */
  program: 'none' | 'used' | 'dropped';
  /** Pieces of the whole program that no longer find their place in the text of now. */
  lost: number;
}

export function propose(sent: Sent, now: string, answer: { edits: readonly Edit[]; program: string | null }): Proposal {
  if (answer.program !== null && answer.program.trim() && wholeAllowed(sent)) {
    const r = rebase(sent.text, answer.program, now);
    return { base: now, target: r.target, edits: [], program: 'used', lost: r.lost };
  }
  const program = answer.program !== null && answer.program.trim() ? 'dropped' : 'none';
  const then = now === sent.text ? undefined : applyEdits(sent.text, answer.edits).results;
  const r = applyEdits(now, answer.edits);
  const edits = answer.edits.map((e, i) => ({
    find: e.find,
    replace: e.replace,
    status: r.results[i],
    changed: r.results[i] !== 'applied' && (then ? then[i] === 'applied' : false),
  }));
  return { base: now, target: r.text, edits, program, lost: 0 };
}

/** What the panel says of a proposal, in a line. */
export function proposalWords(p: Proposal): string {
  const parts: string[] = [];
  if (p.program === 'used') parts.push(p.lost ? `Il programma intero: ${p.lost === 1 ? 'un pezzo non trova' : `${p.lost} pezzi non trovano`} più il suo posto nel testo che hai cambiato` : 'Il programma intero, a pezzi');
  if (p.program === 'dropped') parts.push('il programma intero proposto non si prende (il programma non era allegato intero e piccolo)');
  const n = p.edits.length;
  if (n) {
    const ok = p.edits.filter((e) => e.status === 'applied').length;
    const head = n === 1 ? 'Una sostituzione' : `${n} sostituzioni`;
    parts.push(ok === n ? `${head}: ${n === 1 ? 'si applica' : 'si applicano tutte'}` : `${head}: ${ok === 1 ? 'una si applica' : `${ok} si applicano`}, ${n - ok === 1 ? 'una no' : `${n - ok} no`}`);
  }
  if (!parts.length) return 'Nessuna modifica proposta.';
  const s = parts.join('; ');
  return `${s.charAt(0).toUpperCase()}${s.slice(1)}.`;
}

/** Why a replacement is not applicable, in words. */
export function editWhy(e: EditOutcome): string {
  if (e.status === 'applied') return '';
  if (e.changed) return 'non si applica più: hai cambiato quelle righe dopo la domanda';
  return e.status === 'missing' ? 'non si applica: il testo da trovare non c’è' : 'non si applica: il testo da trovare c’è più volte';
}

// ---------------------------------------------------------------- the pieces, compiled

/** What compiling a text said (the editor's `validateMjx`, which is `compileMjx` with the lab's files). */
export type Verdict = { ok: true } | { ok: false; line?: number; error: string };

/** A verdict in words, short. */
export function verdictWords(v: Verdict | undefined): string {
  if (!v) return 'compilo…';
  if (v.ok) return '✓ compila';
  const first = v.error.split('\n')[0].slice(0, 200);
  return `✗ non compila${v.line ? ` (riga ${v.line})` : ''}: ${first}`;
}

/** The lines a piece speaks of, for the person who reads it (1-based, as the gutter numbers them). */
export function hunkWhere(h: Hunk): string {
  if (h.from === h.to) return `dopo la riga ${h.from}`;
  return h.to - h.from === 1 ? `riga ${h.from + 1}` : `righe ${h.from + 1}-${h.to}`;
}

/** A whole-text replacement as the smallest span that differs (the undo of an accept, back to the text before it). */
export function changedSpan(from: string, to: string): { start: number; end: number; text: string } {
  let s = 0;
  while (s < from.length && s < to.length && from[s] === to[s]) s++;
  let e = 0;
  while (e < from.length - s && e < to.length - s && from[from.length - 1 - e] === to[to.length - 1 - e]) e++;
  return { start: s, end: from.length - e, text: to.slice(s, to.length - e) };
}

// ---------------------------------------------------------------- «Correggi»

/** The lines around an error that go with «Correggi»: ten before and ten after the line it says. */
export const FIX_CONTEXT = 10;

/**
 * The question «Correggi» asks (study § 8): the error, or the reasons of the card's check, and the lines around it. A question like any
 * other, paid like any other: the panel sends it only on the player's click, never by itself.
 */
export function fixQuestion(text: string, problem: { line?: number; text: string } | { reasons: readonly string[] }): { prompt: string; error: string; part?: ProgramPart } {
  if ('reasons' in problem) {
    const error = problem.reasons.join('\n').slice(0, 3900);
    return { prompt: 'The card check refuses the program for these reasons. Fix it with edits.', error };
  }
  const error = (problem.line ? `Line ${problem.line}: ${problem.text}` : problem.text).slice(0, 3900);
  const part = problem.line ? linesPart(text, problem.line - FIX_CONTEXT, problem.line + FIX_CONTEXT) : undefined;
  return { prompt: 'It does not compile. Fix it with edits.', error, ...(part ? { part } : {}) };
}
