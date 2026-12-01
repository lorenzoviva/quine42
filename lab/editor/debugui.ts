// The editor's debugger on screen (T520): the bar of commands over the code, the line of the node that made the last step lit as a
// debugger lights the paused line (its containers fainter), breakpoints in the gutter, the tooltip over a node with what it did and, for a
// rule node, how many times it matches now and what it would replace. The run is in its own worker (`debugworker.ts`); here only what the
// page does with it. Its data are those of `src/mj/debug.ts`.

import { nodeTip, stateLine, type DebugGoal, type DebugMatches, type DebugNode, type DebugState } from '../../src/mj/debug';
import type { Vec3 } from '../../src/mj/engine';
import type { MeshData } from '../../src/mj/mesh';
import type { AssistantPhoto } from '../../src/mj/assistantAttachments';
import { escapeHtml } from './syntax';
import type { DebugRequest, DebugResponse } from './debugworker';

/** What the page gives the debugger: the request of the text of now, and how to show a grid. */
export interface DebugDeps {
  codeInput: HTMLTextAreaElement;
  gutter: HTMLElement;
  /** The request of a run of the text of now, as the render makes it (seed, voxels a tile, the box, the files it imports). */
  request(): { xml: string; seed: number; vpt: number; size?: Vec3; files?: Record<string, string> };
  /** Shows the grid of the debugger; `box`, the cells the last step changed (voxels), `size` the grid. */
  show(mesh: MeshData, info: string, box: { min: Vec3; max: Vec3 } | undefined, size: Vec3): void;
  /** Back to what the playback shows. */
  restore(): void;
  /** The debugger stopped at a step, or closed (T629: the assistant's boxes follow it). */
  changed?(): void;
}

export interface DebugUi {
  /** A click on a line of the gutter: a breakpoint on or off. */
  gutterClick(line: number): void;
  /** The classes of the gutter's lines (after the gutter is made again). */
  decorateGutter(): void;
  /** The text changed: the run in the debugger is no longer of this text. */
  edited(): void;
  /** The textarea scrolled. */
  scrolled(): void;
  active(): boolean;
  /** The state of the step the run is at (T629: the assistant's attachment); null outside the debugger. */
  state(): DebugState | null;
  /** What a node matches at that step, if the tooltip counted it already. */
  matchesOf(node: number): DebugMatches | undefined;
  /** The assistant's photo and voxels of the step's grid, made in the debugger's worker; undefined outside the debugger or while it goes. */
  attach(photo?: number, voxels?: boolean): Promise<{ step: number; photo?: AssistantPhoto; voxels?: string } | undefined>;
}

const LINE_PX = 20;
const PAD_PX = 12;

type Pending = (r: DebugResponse) => void;
type DebugAsk = DebugRequest extends infer Q ? (Q extends { id: number } ? Omit<Q, 'id'> : never) : never;

/** The worker of the debugger: one run at a time; closing it ends the run. */
class DebugClient {
  private worker: Worker | null = null;
  private pending = new Map<number, Pending>();
  private next = 1;
  onProgress?: (step: number, actions: number) => void;

  private spawn(): Worker {
    const w = new Worker(new URL('./debugworker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (ev: MessageEvent<DebugResponse>) => {
      const r = ev.data;
      if (r.kind === 'progress') {
        this.onProgress?.(r.step, r.actions);
        return;
      }
      const done = this.pending.get(r.id);
      if (done) {
        this.pending.delete(r.id);
        done(r);
      }
    };
    w.onerror = (ev) => {
      ev.preventDefault();
      const waiting = [...this.pending.entries()];
      this.close();
      for (const [id, done] of waiting) done({ id, kind: 'error', error: 'il debugger si è fermato senza una risposta (memoria esaurita?)', errorLine: 1 });
    };
    return w;
  }

  ask(q: DebugAsk): Promise<DebugResponse> {
    this.worker ??= this.spawn();
    const id = this.next++;
    const w = this.worker;
    return new Promise((resolve) => {
      this.pending.set(id, resolve);
      w.postMessage({ ...q, id } as DebugRequest);
    });
  }

  pause(): void {
    this.worker?.postMessage({ id: 0, kind: 'pause' } satisfies DebugRequest);
  }

  /** Ends the run: whoever waits gets nothing. */
  close(): void {
    this.worker?.terminate();
    this.worker = null;
    this.pending.clear();
  }

  get open(): boolean {
    return this.worker !== null;
  }
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** The nodes whose element holds the line, the deepest first (as `MjDebugger.nodesAt`). */
function nodesAt(state: DebugState, line: number): DebugNode[] {
  return state.nodes.filter((n) => n.line <= line && line <= n.end).sort((a, b) => b.depth - a.depth || b.id - a.id);
}

export function startDebugger(deps: DebugDeps): DebugUi {
  const { codeInput, gutter } = deps;
  const bar = $('debug-bar');
  const controls = $('debug-controls');
  const status = $('debug-status');
  const btnDebug = $<HTMLButtonElement>('btn-debug');
  const btnStep = $<HTMLButtonElement>('btn-dbg-step');
  const btnNode = $<HTMLButtonElement>('btn-dbg-node');
  const btnSteps = $<HTMLButtonElement>('btn-dbg-steps');
  const inputN = $<HTMLInputElement>('dbg-n');
  const btnContinue = $<HTMLButtonElement>('btn-dbg-continue');
  const btnPause = $<HTMLButtonElement>('btn-dbg-pause');
  const btnRestart = $<HTMLButtonElement>('btn-dbg-restart');
  const btnExit = $<HTMLButtonElement>('btn-dbg-exit');
  const lines = $('debug-lines');
  const linesInner = $('debug-lines-inner');
  const tip = $('debug-tip');

  const client = new DebugClient();
  let on = false;
  let state: DebugState | null = null;
  let breakable = new Set<number>();
  /** The text the run in the worker is of. */
  let sessionXml: string | null = null;
  let busy = false;
  const breakpoints = new Set<number>();
  const matches = new Map<string, DebugMatches>();
  const matchKey = (s: DebugState, id: number) => `${s.step}:${s.actions}:${id}`;

  const setStatus = (text: string, kind: 'info' | 'error' | 'busy' = 'info') => {
    status.textContent = text;
    status.dataset.kind = kind;
  };

  function setBusy(b: boolean) {
    busy = b;
    for (const btn of [btnStep, btnNode, btnSteps, btnContinue, btnRestart]) btn.disabled = b;
    btnPause.classList.toggle('hidden', !b);
    btnContinue.classList.toggle('hidden', b);
  }

  function setOn(v: boolean) {
    on = v;
    bar.classList.toggle('active', v);
    controls.classList.toggle('hidden', !v);
    btnDebug.classList.toggle('active', v);
    lines.classList.toggle('hidden', !v);
    if (!v) hideTip();
  }

  /** The lines lit in the code: the last step's node, the containers it is in. */
  function drawLines() {
    linesInner.innerHTML = '';
    if (!on || !state) return;
    const frag = document.createDocumentFragment();
    const mark = (line: number, cls: string, title?: string) => {
      const el = document.createElement('div');
      el.className = `debug-line ${cls}`;
      el.style.top = `${(line - 1) * LINE_PX}px`;
      if (title) el.title = title;
      frag.appendChild(el);
    };
    const lit = new Set<number>();
    for (const id of [...state.chain].reverse()) {
      const n = state.nodes[id - 1];
      if (!n || lit.has(n.line)) continue;
      lit.add(n.line);
      mark(n.line, id === state.current ? 'current' : 'chain');
    }
    // A rule applied in the last step: its own line too, when it has one.
    const cur = state.current !== undefined ? state.nodes[state.current - 1] : undefined;
    for (const r of state.last?.rules ?? []) {
      const at = cur?.rules?.[r];
      if (at !== undefined && !lit.has(at)) mark(at, 'rule');
    }
    linesInner.appendChild(frag);
    scrolled();
  }

  function decorateGutter() {
    const ran = new Set<number>();
    const chain = new Set<number>();
    let current = -1;
    if (on && state) {
      for (const n of state.nodes) if (n.runs) ran.add(n.line);
      for (const id of state.chain) chain.add(state.nodes[id - 1]?.line ?? -1);
      if (state.current !== undefined) current = state.nodes[state.current - 1]?.line ?? -1;
    }
    const kids = gutter.children;
    for (let i = 0; i < kids.length; i++) {
      const el = kids[i] as HTMLElement;
      const line = i + 1;
      el.classList.toggle('bp', breakpoints.has(line));
      el.classList.toggle('bp-off', breakpoints.has(line) && state !== null && !breakable.has(line));
      el.classList.toggle('ran', ran.has(line));
      el.classList.toggle('chain', chain.has(line) && line !== current);
      el.classList.toggle('current', line === current);
      el.title = breakpoints.has(line) ? "Punto d'interruzione: clicca per toglierlo" : "Clicca per un punto d'interruzione";
    }
  }

  function scrolled() {
    linesInner.style.transform = `translateY(${-codeInput.scrollTop}px)`;
  }

  /** The line of the last step in view, as a debugger brings the paused line. */
  function reveal(line: number) {
    const top = (line - 1) * LINE_PX + PAD_PX;
    const view = codeInput.clientHeight;
    if (top < codeInput.scrollTop + LINE_PX || top > codeInput.scrollTop + view - 3 * LINE_PX) {
      codeInput.scrollTop = Math.max(0, top - view / 3);
      codeInput.dispatchEvent(new Event('scroll'));
    }
  }

  function apply(r: Extract<DebugResponse, { kind: 'state' }>) {
    state = r.state;
    breakable = new Set(r.breakable);
    const s = r.state;
    const box = s.last?.box;
    const info = `Debug · ${stateLine(s)} · ${r.solidCount.toLocaleString('it')} voxel`;
    deps.show(r.mesh, info, box ? { min: [box.x0, box.y0, box.z0], max: [box.x1 + 1, box.y1 + 1, box.z1 + 1] } : undefined, s.size);
    setStatus(stateLine(s) + (s.over ? (s.finished ? ' · ⟲ per ricominciare' : ' · non finita') : ''));
    drawLines();
    decorateGutter();
    const cur = s.current !== undefined ? s.nodes[s.current - 1] : undefined;
    if (cur) reveal(cur.line);
    deps.changed?.();
  }

  function failed(r: Extract<DebugResponse, { kind: 'error' }>) {
    setStatus(`Errore${r.errorLine > 1 ? ` (riga ${r.errorLine})` : ''}: ${r.error}`, 'error');
    sessionXml = null;
    state = null;
    client.close();
    drawLines();
    decorateGutter();
    deps.changed?.();
  }

  /** The run of the text of now in the worker, at its start if it was not open. */
  async function ensureOpen(): Promise<boolean> {
    const q = deps.request();
    if (client.open && sessionXml === q.xml && state) return true;
    client.close();
    matches.clear();
    setStatus('Apro la corsa nel debugger…', 'busy');
    sessionXml = q.xml;
    const r = await client.ask({ kind: 'open', ...q });
    if (r.kind === 'error') {
      failed(r);
      return false;
    }
    if (r.kind === 'state') apply(r);
    return r.kind === 'state';
  }

  /** Towards a goal, the run opened first if it is not of the text of now; `openOnly`, only that (the grid before the first step). */
  async function goTo(goal: DebugGoal, openOnly = false) {
    if (busy) return;
    setOn(true);
    setBusy(true);
    try {
      if (!(await ensureOpen()) || openOnly) return;
      if (state?.over) {
        setStatus(`${stateLine(state)} · ⟲ per ricominciare`);
        return;
      }
      setStatus(goal.kind === 'break' ? "Avanti fino a un punto d'interruzione…" : 'Avanti…', 'busy');
      const r = await client.ask({ kind: 'go', goal });
      if (r.kind === 'state') apply(r);
      else if (r.kind === 'error') failed(r);
    } finally {
      setBusy(false);
    }
  }

  client.onProgress = (step, actions) => setStatus(`passo ${step.toLocaleString('it')} · ${actions.toLocaleString('it')} azioni… (⏸ per fermare)`, 'busy');

  function close(note = '') {
    client.close();
    sessionXml = null;
    state = null;
    matches.clear();
    setBusy(false);
    drawLines();
    decorateGutter();
    hideTip();
    if (note) setStatus(note);
    deps.changed?.();
  }

  btnDebug.addEventListener('click', () => {
    if (on && state) return;
    void goTo({ kind: 'step', n: 1 }, true);
  });
  btnStep.addEventListener('click', () => void goTo({ kind: 'step', n: 1 }));
  btnNode.addEventListener('click', () => void goTo({ kind: 'node' }));
  btnSteps.addEventListener('click', () => void goTo({ kind: 'step', n: Math.max(1, Math.floor(Number(inputN.value) || 1)) }));
  btnContinue.addEventListener('click', () => void goTo({ kind: 'break', lines: [...breakpoints] }));
  btnPause.addEventListener('click', () => client.pause());
  btnRestart.addEventListener('click', () => {
    close();
    void goTo({ kind: 'step', n: 1 }, true);
  });
  btnExit.addEventListener('click', () => {
    close();
    setOn(false);
    setStatus('');
    deps.restore();
  });

  window.addEventListener('keydown', (e) => {
    if (!on) return;
    if (e.key === 'F8') {
      e.preventDefault();
      if (busy) client.pause();
      else void goTo({ kind: 'break', lines: [...breakpoints] });
    } else if (e.key === 'F10') {
      e.preventDefault();
      void goTo({ kind: 'node' });
    } else if (e.key === 'F11') {
      e.preventDefault();
      void goTo({ kind: 'step', n: 1 });
    }
  });

  // ---------------------------------------------------------------- the tooltip

  let hoverLine = -1;
  let hoverTimer: ReturnType<typeof setTimeout> | null = null;
  let lastPointer = { x: 0, y: 0 };

  function hideTip() {
    tip.classList.add('hidden');
    hoverLine = -1;
  }

  function placeTip(x: number, y: number) {
    const w = tip.offsetWidth, h = tip.offsetHeight;
    const left = Math.min(window.innerWidth - w - 8, x + 14);
    const top = y + 18 + h > window.innerHeight ? Math.max(8, y - h - 10) : y + 18;
    tip.style.left = `${Math.max(8, left)}px`;
    tip.style.top = `${top}px`;
  }

  function showTipText(text: string[], x: number, y: number) {
    tip.innerHTML = text.map((l, i) => (i === 0 ? `<b>${escapeHtml(l)}</b>` : `<div>${escapeHtml(l)}</div>`)).join('');
    tip.classList.remove('hidden');
    placeTip(x, y);
  }

  async function tipFor(line: number, x: number, y: number) {
    if (!on || !state) return;
    const at = nodesAt(state, line)[0];
    if (!at) return hideTip();
    const s = state;
    const rule = at.line !== line && at.rules ? at.rules.indexOf(line) : -1;
    const ruleNode = at.type === 'one' || at.type === 'all' || at.type === 'prl';
    const key = matchKey(s, at.id);
    const known = matches.get(key);
    showTipText([...nodeTip(s, at.id, known, rule >= 0 ? rule : undefined), ...(ruleNode && !known && !busy ? ['conto le corrispondenze…'] : [])], x, y);
    if (!ruleNode || known || busy) return;
    const r = await client.ask({ kind: 'matches', nodes: [at.id] });
    if (r.kind !== 'matches' || state !== s) return;
    for (const m of r.matches) matches.set(matchKey(s, m.node), m);
    if (hoverLine === line) showTipText(nodeTip(s, at.id, matches.get(key), rule >= 0 ? rule : undefined), lastPointer.x, lastPointer.y);
  }

  const lineAt = (clientY: number) => {
    const rect = codeInput.getBoundingClientRect();
    return Math.floor((clientY - rect.top - PAD_PX + codeInput.scrollTop) / LINE_PX) + 1;
  };

  codeInput.addEventListener('mousemove', (e) => {
    if (!on || !state) return;
    lastPointer = { x: e.clientX, y: e.clientY };
    const line = lineAt(e.clientY);
    if (line === hoverLine) {
      if (!tip.classList.contains('hidden')) placeTip(e.clientX, e.clientY);
      return;
    }
    hoverLine = line;
    tip.classList.add('hidden');
    if (hoverTimer) clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => void tipFor(line, lastPointer.x, lastPointer.y), 150);
  });
  codeInput.addEventListener('mouseleave', () => {
    if (hoverTimer) clearTimeout(hoverTimer);
    hideTip();
  });
  // On a touch screen there is no hover: a tap on a line shows its node for a while.
  codeInput.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'touch' || !on || !state) return;
    const line = lineAt(e.clientY);
    hoverLine = line;
    lastPointer = { x: e.clientX, y: e.clientY };
    void tipFor(line, e.clientX, e.clientY);
    if (hoverTimer) clearTimeout(hoverTimer);
    hoverTimer = setTimeout(hideTip, 5000);
  });

  return {
    gutterClick(line: number) {
      if (breakpoints.has(line)) breakpoints.delete(line);
      else breakpoints.add(line);
      decorateGutter();
    },
    decorateGutter,
    edited() {
      if (!on) return;
      if (sessionXml !== null && sessionXml !== codeInput.value) close('Il testo è cambiato: il debug riparte da capo al prossimo passo');
    },
    scrolled,
    active: () => on,
    state: () => (on ? state : null),
    matchesOf: (node: number) => (on && state ? matches.get(matchKey(state, node)) : undefined),
    async attach(photo?: number, voxels?: boolean) {
      if (!on || !state || busy || !client.open) return undefined;
      const r = await client.ask({ kind: 'attach', ...(photo !== undefined ? { photo } : {}), ...(voxels ? { voxels } : {}) });
      return r.kind === 'attach' ? { step: r.step, ...(r.photo ? { photo: r.photo } : {}), ...(r.voxels ? { voxels: r.voxels } : {}) } : undefined;
    },
  };
}
