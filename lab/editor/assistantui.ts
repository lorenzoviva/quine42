// The assistant's panel in the editor (T629, A4 of T521, ADR-0322; study § 4-10): under the code, opened from the debugger's bar. The question,
// the boxes of the attachments with their tokens and price, the model, the link of the player's key of OpenRouter when it is missing, the
// answer as text (never `innerHTML`: what a model writes is not trusted, V-054), the cost said. The edits are shown, not applied: the diff
// that applies them is A5. The photo and the voxels are made in a worker (the debugger's for a step, `attachworker.ts` for the run on screen),
// never on the page's thread (§ 10). The page holds a `fetch` and nothing of a model's door (ADR-0169, point 2).

import { ASSISTANT_ROUTE, type AssistantModel } from '../../src/mj/assistant';
import {
  assistantBody,
  nodePart,
  PHOTO_SIDE,
  previousOf,
  providerOf,
  questionTokens,
  selectionPart,
  textTokens,
  type AssistantDraft,
  type AssistantPhoto,
  type AttachmentKey,
  type ProgramPart,
} from '../../src/mj/assistantAttachments';
import type { PaletteEntry } from '../../src/mj/engine';
import type { SizeTier } from '../../src/mj/classes';
import { OpenRouterLink, openRouterBox } from '../../src/ui/openrouter';
import { SOLO } from '../../src/kernel/wandererIds';
import { LOCAL_WANDERER_HEADER } from '../handmade/client';
import {
  BOXES,
  MODEL_CHOICES,
  boxLabel,
  checkedBoxes,
  costWords,
  editsWords,
  estimateQuestion,
  modelOr,
  readReply,
  tokenWords,
  usdOf,
  usdWords,
  type Availability,
  type AssistantReply,
} from './assistantlogic';
import type { DebugUi } from './debugui';
import type { AttachRequest, AttachResponse } from './attachworker';

/** What the page gives the panel. */
export interface AssistantDeps {
  codeInput: HTMLTextAreaElement;
  debug(): DebugUi | null;
  /** Who asks (the cards' bar: an account's token, or this machine's id); empty before the bar is up. */
  who(): Promise<Record<string, string>>;
  /** The class and the size of the model (the card's, or the object's). */
  meta(): { class: string; size?: SizeTier };
  /** The grid of the run on screen and its palette; `key` changes with every run. Undefined before a run. */
  grid(): { key: number; grid: AttachRequest['grid']; palette: Record<string, PaletteEntry>; seed: number } | undefined;
  /** What the compiler said of the text of now, if it did not compile. */
  error(): { line?: number; text: string } | undefined;
}

export interface AssistantUi {
  /** The text, the run or the debugger changed: the boxes and the price again. */
  refresh(): void;
  open(): void;
}

const MODEL_KEY = 'quine.editor.assistantModel';
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: Array<Node | string>): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids);
  return e;
}

/** The worker of the attachments of the run on screen: one at a time, the newest wins. */
class AttachClient {
  private worker: Worker | null = null;
  private next = 1;
  private pending = new Map<number, (r: AttachResponse) => void>();

  ask(q: Omit<AttachRequest, 'id'>): Promise<AttachResponse> {
    if (!this.worker) {
      const w = new Worker(new URL('./attachworker.ts', import.meta.url), { type: 'module' });
      w.onmessage = (ev: MessageEvent<AttachResponse>) => {
        const done = this.pending.get(ev.data.id);
        this.pending.delete(ev.data.id);
        done?.(ev.data);
      };
      w.onerror = (ev) => {
        ev.preventDefault();
        const waiting = [...this.pending.entries()];
        this.worker?.terminate();
        this.worker = null;
        this.pending.clear();
        for (const [id, done] of waiting) done({ id, ok: false, error: 'il worker degli allegati si è fermato' });
      };
      this.worker = w;
    }
    const id = this.next++;
    return new Promise((resolve) => {
      this.pending.set(id, resolve);
      // A copy of the cells: the page keeps its own.
      this.worker!.postMessage({ ...q, id, grid: { ...q.grid, cells: q.grid.cells.slice() } } satisfies AttachRequest);
    });
  }
}

export function startAssistant(deps: AssistantDeps): AssistantUi {
  const panel = $('assistant-panel');
  const toggle = $<HTMLButtonElement>('btn-assistant');
  const attacher = new AttachClient();

  // ---------------------------------------------------------------- the panel's parts
  const model = el('select', { class: 'as-model', 'aria-label': 'Il modello che risponde' });
  for (const c of MODEL_CHOICES) {
    const o = new Option(c.label, c.id);
    o.title = c.hint;
    model.append(o);
  }
  try {
    model.value = modelOr(localStorage.getItem(MODEL_KEY));
  } catch {
    model.value = modelOr(undefined);
  }
  const close = el('button', { type: 'button', class: 'as-close', title: 'Chiudi l’assistente' }, '✕');
  const head = el('div', { class: 'as-head' }, el('span', { class: 'as-title' }, '✦ Assistente'), model, close);
  const question = el('textarea', {
    class: 'as-question',
    rows: '3',
    maxlength: '2000',
    placeholder: 'Chiedi del tuo programma: «perché la riga 12 non trova mai il legno?» (Ctrl+Invio per mandare)',
    'aria-label': 'La domanda all’assistente',
  });
  const boxes = el('fieldset', { class: 'as-boxes' }, el('legend', {}, 'Allega'));
  const rows = new Map<AttachmentKey, { input: HTMLInputElement; label: HTMLElement; cost: HTMLElement; row: HTMLElement }>();
  for (const k of BOXES) {
    const input = el('input', { type: 'checkbox', 'data-box': k });
    const label = el('span', { class: 'as-box-label' });
    const cost = el('span', { class: 'as-box-cost' });
    const row = el('label', { class: 'as-box' }, input, label, cost);
    rows.set(k, { input, label, cost, row });
    boxes.append(row);
  }
  const summary = el('div', { class: 'as-summary', 'aria-live': 'polite' });
  const send = el('button', { type: 'button', class: 'as-send btn-primary', title: 'Manda la domanda (Ctrl+Invio)' }, 'Chiedi');
  const foot = el('div', { class: 'as-foot' }, summary, send);
  const link = el('div', { class: 'as-link', hidden: '' });
  const status = el('div', { class: 'as-status', role: 'status' });
  const answer = el('div', { class: 'as-answer', hidden: '' });
  panel.replaceChildren(head, question, boxes, foot, link, status, answer);

  // ---------------------------------------------------------------- what the panel holds
  let isOpen = false;
  /** The boxes the player touched, and how. */
  const touched: Partial<Record<AttachmentKey, boolean>> = {};
  let previous: { prompt: string; say: string } | undefined;
  /** The photo and the voxels made, for the grid (`run:<key>` or `step:<n>`) and the side they are of. */
  const made = new Map<string, { photo?: AssistantPhoto | null; voxels?: string | null }>();
  let asking: AbortController | null = null;
  let lastEstimate: number | undefined;
  let linkShown = false;

  const provider = () => providerOf(model.value as AssistantModel);
  const side = () => PHOTO_SIDE[provider()];

  /** The grid the photo and the voxels are of: the debugger's step, or the run on screen. */
  function source(): { key: string; step?: number } | undefined {
    const s = deps.debug()?.state();
    if (s) return { key: `step:${s.step}:${s.actions}:${s.seed}`, step: s.step };
    const g = deps.grid();
    return g ? { key: `run:${g.key}` } : undefined;
  }

  const madeKey = (src: { key: string }, what: 'photo' | 'voxels') => `${src.key}:${what === 'photo' ? side() : 'v'}`;

  /** The part: the selection the player made, else the node of the debugger's step. */
  function part(code: string): (ProgramPart & { source: 'selection' | 'node' }) | undefined {
    const ci = deps.codeInput;
    const sel = selectionPart(code, ci.selectionStart, ci.selectionEnd);
    if (sel) return { ...sel, source: 'selection' };
    const s = deps.debug()?.state();
    const node = s?.current !== undefined ? s.nodes[s.current - 1] : undefined;
    const p = node ? nodePart(code, node) : undefined;
    return p ? { ...p, source: 'node' } : undefined;
  }

  function availability(code: string, p: ReturnType<typeof part>): Availability {
    const src = source();
    const s = deps.debug()?.state();
    const err = deps.error();
    return {
      ...(code.trim() ? { code: { bytes: new TextEncoder().encode(code).length } } : {}),
      ...(p ? { part: { from: p.from, to: p.to, source: p.source } } : {}),
      ...(src ? { photo: src.step !== undefined ? { step: src.step } : {}, voxels: src.step !== undefined ? { step: src.step } : {} } : {}),
      ...(s ? { state: { step: s.step } } : {}),
      ...(err ? { error: err.line ? { line: err.line } : {} } : {}),
      ...(previous ? { previous: { prompt: previous.prompt } } : {}),
    };
  }

  /** The draft of a question with these boxes. */
  function draft(code: string, p: ReturnType<typeof part>, on: Set<AttachmentKey>, prompt = question.value): AssistantDraft {
    const meta = deps.meta();
    const s = deps.debug()?.state() ?? undefined;
    const src = source();
    const photo = src ? made.get(madeKey(src, 'photo'))?.photo : undefined;
    const voxels = src ? made.get(madeKey(src, 'voxels'))?.voxels : undefined;
    const err = deps.error();
    const current = s?.current;
    const matches = current !== undefined ? deps.debug()?.matchesOf(current) : undefined;
    return {
      model: model.value as AssistantModel,
      prompt,
      class: meta.class,
      ...(meta.size ? { size: meta.size } : {}),
      ...(s ? { semantics: s.semantics } : {}),
      ...(on.has('code') ? { code } : {}),
      ...(on.has('part') && p ? { part: { from: p.from, to: p.to, text: p.text } } : {}),
      ...(on.has('photo') && photo ? { photo } : {}),
      ...(on.has('state') && s ? { state: s, ...(matches ? { matches } : {}) } : {}),
      ...(on.has('voxels') && voxels ? { voxels } : {}),
      ...(on.has('error') && err ? { error: err.line ? `Line ${err.line}: ${err.text}` : err.text } : {}),
      ...(on.has('previous') && previous ? { previous } : {}),
    };
  }

  /** The photo and the voxels of the grid of now, from its worker, once per grid and side. */
  async function prepare(): Promise<void> {
    const src = source();
    if (!src) return;
    const pk = madeKey(src, 'photo');
    const vk = madeKey(src, 'voxels');
    const wantPhoto = !made.has(pk);
    const wantVoxels = !made.has(vk);
    if (!wantPhoto && !wantVoxels) return;
    if (wantPhoto) made.set(pk, {});
    if (wantVoxels) made.set(vk, {});
    const px = side();
    let photo: AssistantPhoto | undefined;
    let voxels: string | undefined;
    if (src.step !== undefined) {
      const r = await deps.debug()?.attach(wantPhoto ? px : undefined, wantVoxels);
      if (!r) {
        made.delete(pk);
        made.delete(vk);
        return;
      }
      photo = r.photo;
      voxels = r.voxels;
    } else {
      const g = deps.grid();
      if (!g) return;
      const r = await attacher.ask({ grid: g.grid, palette: g.palette, title: `Seed ${g.seed}`, ...(wantPhoto ? { photo: px } : {}), voxels: wantVoxels });
      if (!r.ok) {
        status.textContent = `Gli allegati non si preparano: ${r.error}`;
        made.delete(pk);
        made.delete(vk);
        return;
      }
      photo = r.photo;
      voxels = r.voxels;
    }
    if (wantPhoto) made.set(pk, { photo: photo ?? null });
    if (wantVoxels) made.set(vk, { voxels: voxels ?? null });
    // Only what the grids of now still are: a few kept for going back and forth between steps.
    while (made.size > 12) made.delete(made.keys().next().value as string);
    draw();
  }

  /** The boxes, their tokens and price, the total: from the text of now. */
  function draw(): void {
    if (!isOpen) return;
    const code = deps.codeInput.value;
    const p = part(code);
    const a = availability(code, p);
    const prov = provider();
    const m = model.value as AssistantModel;
    const on = checkedBoxes(a, textTokens(code, 'code', prov), touched);
    // Every box as if on, for the tokens beside it; the question only with those on.
    // Before a question is written the route would refuse the body: the tokens are counted as if it had one.
    const asked = question.value.trim() || '?';
    const all = assistantBody(draft(code, p, new Set(BOXES.filter((k) => a[k] !== undefined)), asked));
    const each = questionTokens(all.body, prov).parts;
    const src = source();
    const photoMade = src ? made.get(madeKey(src, 'photo')) : undefined;
    const voxelsMade = src ? made.get(madeKey(src, 'voxels')) : undefined;
    for (const k of BOXES) {
      const r = rows.get(k)!;
      const l = boxLabel(k, a);
      r.label.textContent = l.label;
      r.row.title = l.why ?? '';
      r.input.disabled = a[k] === undefined;
      r.input.checked = on.has(k);
      r.row.classList.toggle('off', a[k] === undefined);
      const pending = (k === 'photo' && photoMade && !('photo' in photoMade)) || (k === 'voxels' && voxelsMade && !('voxels' in voxelsMade));
      const none = (k === 'photo' && photoMade?.photo === null) || (k === 'voxels' && voxelsMade?.voxels === null);
      const n = each[k];
      r.cost.textContent =
        a[k] === undefined ? l.why ?? '' : pending ? 'preparo…' : none ? 'niente da mostrare' : n !== undefined ? `${tokenWords(n)} token · ${usdWords(usdOf(m, n, 0))}` : '';
    }
    const built = assistantBody(draft(code, p, on));
    const tokens = questionTokens(assistantBody(draft(code, p, on, asked)).body, prov);
    const meta = deps.meta();
    const est = estimateQuestion(m, tokens, meta.class, meta.size);
    lastEstimate = est.usd;
    const notes = built.notes.map((n) => n.why);
    summary.replaceChildren(
      el('b', {}, `≈ ${tokenWords(est.input)} token`),
      ` (il sistema ${tokenWords(est.system)}) · ≈ ${usdWords(est.usd)} con una risposta di ${tokenWords(est.output)} token · al più ${usdWords(est.most)}`,
      ...(notes.length ? [el('div', { class: 'as-notes' }, notes.join(' · '))] : []),
    );
    send.disabled = !asking && (!question.value.trim() || !built.ready);
    send.title = built.ready || !question.value.trim() ? 'Manda la domanda (Ctrl+Invio)' : `Non si può mandare: ${built.reason ?? ''}`;
  }

  // ---------------------------------------------------------------- the key of OpenRouter

  // Alone on this machine without an id the route answers for who plays alone (`SOLO`, as the game's link does): the key is linked for them.
  const orLink = new OpenRouterLink(async () => {
    const h = await deps.who();
    return Object.keys(h).length ? h : { [LOCAL_WANDERER_HEADER]: SOLO };
  });
  function showLink(why?: string) {
    link.hidden = false;
    if (!linkShown) {
      linkShown = true;
      link.replaceChildren(
        el('div', { class: 'as-link-why' }),
        openRouterBox(orLink, {
          onChange: (k) => {
            if (k.linked) link.querySelector('.as-link-why')!.textContent = 'Chiave collegata: l’assistente risponde a tuo carico.';
          },
        }),
      );
    }
    link.querySelector('.as-link-why')!.textContent =
      why ?? 'L’assistente risponde con la tua chiave di OpenRouter, a consumo: collegala qui. Da soli su questo PC rispondono anche le chiavi dell’autore.';
  }

  /** Whether the player has a key linked: without one, the link (on a server that has the route of the keys). */
  async function checkKey(): Promise<void> {
    if (linkShown) return;
    const k = await orLink.key();
    if (k && !k.linked) showLink();
  }

  // ---------------------------------------------------------------- the question and the answer

  function showAnswer(r: AssistantReply, asked: string): void {
    answer.hidden = false;
    if (r.kind !== 'answer') return;
    const say = el('div', { class: 'as-say' });
    say.textContent = r.say || '(nessuna spiegazione)';
    const parts: Node[] = [el('div', { class: 'as-asked' }, `«${asked.length > 160 ? `${asked.slice(0, 160)}…` : asked}»`), say];
    parts.push(el('div', { class: 'as-edits-words' }, editsWords(r)));
    if (r.edits.length) {
      const list = el('details', { class: 'as-edits' }, el('summary', {}, `Le sostituzioni (${r.edits.length})`));
      for (const [i, e] of r.edits.entries()) {
        const find = el('pre', { class: 'as-find' });
        find.textContent = e.find;
        const repl = el('pre', { class: 'as-replace' });
        repl.textContent = e.replace;
        list.append(el('div', { class: 'as-edit' }, el('div', { class: 'as-edit-n' }, `${i + 1}.`), find, el('div', { class: 'as-arrow' }, '↓'), repl));
      }
      parts.push(list);
    }
    if (r.program !== null) {
      const pre = el('pre', { class: 'as-program' });
      pre.textContent = r.program;
      parts.push(el('details', { class: 'as-edits' }, el('summary', {}, 'Il programma intero proposto'), pre));
    }
    parts.push(el('div', { class: 'as-cost' }, costWords(r, lastEstimate)));
    answer.replaceChildren(...parts);
  }

  async function ask(): Promise<void> {
    if (asking) {
      asking.abort();
      return;
    }
    const code = deps.codeInput.value;
    const p = part(code);
    const a = availability(code, p);
    const on = checkedBoxes(a, textTokens(code, 'code', provider()), touched);
    const built = assistantBody(draft(code, p, on));
    if (!built.body.prompt) return;
    if (!built.ready) {
      status.textContent = `La domanda non parte: ${built.reason ?? 'non è nella forma che la rotta prende'}.`;
      return;
    }
    const estimate = lastEstimate;
    asking = new AbortController();
    send.textContent = 'Ferma';
    send.disabled = false;
    send.classList.add('busy');
    status.textContent = `Chiedo a ${MODEL_CHOICES.find((c) => c.id === built.body.model)?.label.split(' · ')[0] ?? built.body.model}…`;
    let reply: AssistantReply;
    try {
      const who = await deps.who();
      const res = await fetch(ASSISTANT_ROUTE, {
        method: 'POST',
        cache: 'no-store',
        headers: { ...who, 'Content-Type': 'application/json' },
        body: JSON.stringify(built.body),
        signal: asking.signal,
      });
      reply = readReply(res.status, await res.json().catch(() => undefined));
    } catch (e) {
      reply = (e as Error)?.name === 'AbortError' ? { kind: 'refused', status: 0, reason: 'domanda fermata: se il modello aveva già cominciato, la risposta si paga lo stesso' } : readReply(0, undefined);
    } finally {
      asking = null;
      send.textContent = 'Chiedi';
      send.classList.remove('busy');
    }
    if (reply.kind === 'answer') {
      status.textContent = '';
      lastEstimate = estimate;
      showAnswer(reply, built.body.prompt);
      // Answered on the author's keys, alone on this machine: the link is not what the player needs now.
      if (reply.via === 'author') link.hidden = true;
      previous = previousOf(built.body.prompt, reply.say);
      question.value = '';
    } else if (reply.kind === 'link') {
      status.textContent = reply.reason.charAt(0).toUpperCase() + reply.reason.slice(1) + '.';
      showLink('Per chiedere all’assistente serve la tua chiave di OpenRouter: la domanda si paga col tuo credito, a consumo.');
    } else if (reply.kind === 'absent') {
      status.textContent = 'L’assistente non c’è su questo server: i laboratori sono chiusi.';
    } else status.textContent = `Nessuna risposta: ${reply.reason}.`;
    draw();
  }

  // ---------------------------------------------------------------- events

  function setOpen(v: boolean) {
    isOpen = v;
    panel.classList.toggle('hidden', !v);
    toggle.classList.toggle('active', v);
    toggle.setAttribute('aria-expanded', String(v));
    if (v) {
      draw();
      void prepare();
      void checkKey();
      question.focus({ preventScroll: true });
    }
  }

  toggle.addEventListener('click', () => setOpen(!isOpen));
  close.addEventListener('click', () => setOpen(false));
  model.addEventListener('change', () => {
    try {
      localStorage.setItem(MODEL_KEY, model.value);
    } catch {
      /* a browser that keeps nothing */
    }
    draw();
    void prepare();
  });
  for (const [k, r] of rows)
    r.input.addEventListener('change', () => {
      touched[k] = r.input.checked;
      draw();
    });
  question.addEventListener('input', () => draw());
  send.addEventListener('click', () => void ask());
  // The panel's keys are not the editor's (the CAD's letters, F8…), nor the page's: Ctrl+Enter asks.
  panel.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void ask();
    }
  });
  // A selection in the code is a part: its box follows it.
  let selTimer: ReturnType<typeof setTimeout> | null = null;
  const selection = () => {
    if (!isOpen) return;
    if (selTimer) clearTimeout(selTimer);
    selTimer = setTimeout(draw, 150);
  };
  deps.codeInput.addEventListener('select', selection);
  deps.codeInput.addEventListener('keyup', selection);
  deps.codeInput.addEventListener('mouseup', selection);

  // The way back of the link begun here (OpenRouter returns to this page): the panel opens and the link's box finishes it.
  if (OpenRouterLink.returning()) {
    setOpen(true);
    showLink('Ritorno da OpenRouter…');
  }

  // The text changes at every key: the boxes follow it after a pause (the tokens of a structure's program are a pass over 88 KB).
  let refreshTimer: ReturnType<typeof setTimeout> | null = null;
  return {
    refresh() {
      if (!isOpen) return;
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        refreshTimer = null;
        draw();
        void prepare();
      }, 200);
    },
    open: () => setOpen(true),
  };
}
