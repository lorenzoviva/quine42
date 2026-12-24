// The panel of a module on the page (ADR-0028; T782, ADR-0430): its elements built once and then only changed, so that a line half written, a
// finger on a cell and a hand on the keys are never lost while what it shows goes on. What it shows is read from the wanderer's own components
// (`Kernel.uiValue`: in a game of many, what the server said of them); what is done on it goes to `Kernel.usePanel`, alone and in a game of many.
// Whatever a module or a wanderer wrote is put on the page as text (`textContent`), a colour only if it is one (`readElement`): never as HTML.
// The window around it is the inventory's (src/ui/inventory.ts).

import type { Kernel } from '../kernel/kernel';
import { LUA_LIMITS, type PanelKey } from '../kernel/contract';
import { gridView, listRows, type GridCell, type ModulePanel, type PanelUse } from '../kernel/modulepanel';
import type { UiElement } from '../kernel/types';
import { el } from './dom';

/** What a key of the keyboard is to a grid with `keys` (by its place, as everywhere: src/kernel/input.ts). */
const KEY_OF: Readonly<Record<string, PanelKey>> = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Enter: 'use', NumpadEnter: 'use', Space: 'use', KeyF: 'use',
  Backspace: 'alt', KeyX: 'alt', KeyB: 'alt',
};
/** The keys as a finger presses them, under the grid. */
const PAD: ReadonlyArray<[PanelKey, string, string]> = [
  ['up', '▲', 'su'],
  ['left', '◀', 'sinistra'],
  ['down', '▼', 'giù'],
  ['right', '▶', 'destra'],
  ['use', '●', 'usa'],
  ['alt', '○', 'altro'],
];

/** The milliseconds between two uses said to a module: the Contract's `uses` a second. */
const GAP = 1000 / LUA_LIMITS.panels.uses.value;
/** How long a key is held before it is said again, in ms; and how many presses wait their turn. */
const HELD_AFTER = 280;
const WAITING = 3;

/**
 * The keys of a grid as its module hears them: a press at once, or in its turn when others have just been said (a quick double press is two),
 * and one that is held again and again; never more often than the Contract lets (`uses` a second).
 */
export class KeyPresses {
  private waiting: PanelKey[] = [];
  private held?: { key: PanelKey; since: number };
  private last = -Infinity;

  constructor(private say: (key: PanelKey) => void) {}

  down(key: PanelKey, now: number): void {
    if (this.held?.key === key) return;
    this.held = { key, since: now };
    if (this.waiting.length < WAITING) this.waiting.push(key);
    this.step(now);
  }

  up(key: PanelKey): void {
    if (this.held?.key === key) this.held = undefined;
  }

  release(): void {
    this.held = undefined;
    this.waiting = [];
  }

  step(now: number): void {
    if (now - this.last < GAP) return;
    const next = this.waiting.shift() ?? (this.held && now - this.held.since >= HELD_AFTER ? this.held.key : undefined);
    if (next === undefined) return;
    this.last = now;
    this.say(next);
  }
}

/** What the window gives its panel: how an item looks, which one is chosen in the bag, and that what is carried has changed. */
export interface PanelWindow {
  icon: (item: string) => HTMLElement;
  chosen: () => number | undefined;
  moved: () => void;
}

/** How often what a panel shows is read again, in ms. */
const READ_EVERY = 50;

/** How wide a cell of a grid may be, in px: of a board, of a text (whose cells are `TALL` times taller); and the least that still reads. */
const CELL = { square: { most: 47, least: 12 }, tall: { most: 13, least: 8 } };
const TALL = 1.9;
/**
 * How much of the height of the page a grid may take: the rest is the window's, and what is above and below it. More on a short page (a phone on
 * its side: `max-height: 520px` in src/style.css), where a finger wants large cells, unless there is a line to write under it.
 */
const TALLEST = { usual: 0.62, short: 0.72 };
const SHORT = 520;
/** How wide a window with this panel alone is, in px: what its largest grid takes and the frame around it, never less than `least`; `plain` without a grid. */
const WIDE = { least: 377, plain: 521, frame: 47 };

export class PanelBody {
  readonly root = el('div', { class: 'panel-ui' });
  /** Whether its keys go to it while the window is open, and nothing else hears them. */
  readonly hearsKeys: boolean;
  readonly keys: KeyPresses;
  /** How wide a window is with this alone in it, in px (`WIDE`): the grid of a board is not lost in the middle of a large one. */
  readonly wide: number;
  private refresh: Array<() => void> = [];
  private lines: HTMLInputElement[] = [];
  private readAt = -Infinity;

  constructor(
    private k: Kernel,
    readonly shown: ModulePanel,
    private win: PanelWindow,
  ) {
    const grids = shown.panel.elements.filter((e) => e.type === 'grid');
    this.hearsKeys = grids.some((e) => !!e.keys);
    this.wide = grids.length ? Math.max(WIDE.least, ...grids.map((e) => e.cols! * (e.tall ? CELL.tall : CELL.square).most + WIDE.frame)) : WIDE.plain;
    this.keys = new KeyPresses((key) => this.use({ op: 'key', key }));
    if (this.hearsKeys) this.root.classList.add('keyed');
    let padded = false;
    for (const e of shown.panel.elements) {
      const at = this.element(e);
      this.root.append(at);
      // The keys for a finger stand by the grid that hears them, before whatever comes after it.
      if (padded || e.type !== 'grid' || !e.keys) continue;
      padded = true;
      at.classList.add('play');
      this.root.append(this.pad());
    }
    this.update(-Infinity);
  }

  /** Every frame: the keys in their turn; and what it shows, when it changed. */
  update(now: number): void {
    if (this.hearsKeys) this.keys.step(now);
    if (now - this.readAt < READ_EVERY) return;
    this.readAt = now;
    for (const f of this.refresh) f();
  }

  /**
   * A key of the page, before anything else hears it: whether it was the panel's. A field one writes in, here or elsewhere, keeps its own; a
   * button reached with Tab keeps the ones that press it.
   */
  key(e: KeyboardEvent, down: boolean): boolean {
    const at = e.target as HTMLElement | null;
    const key = this.hearsKeys && !(at instanceof HTMLInputElement || at instanceof HTMLTextAreaElement) ? KEY_OF[e.code] : undefined;
    if (!key || e.ctrlKey || e.metaKey || e.altKey) return false;
    if (key === 'use' && at?.tagName?.toLowerCase() === 'button') return false;
    if (!down) this.keys.up(key);
    else if (!e.repeat) this.keys.down(key, performance.now());
    return true;
  }

  /** The line one writes in, ready: not where a finger plays (the keyboard would cover the panel), nor where the keys are the grid's. */
  focus(): void {
    if (!this.hearsKeys && !document.documentElement.classList.contains('touch')) this.lines[0]?.focus();
  }

  /** What one was writing in, to be given back to them once the window has been built again around the panel. */
  hold(): () => void {
    const line = this.lines.find((l) => l === document.activeElement);
    if (!line) return () => undefined;
    const { selectionStart: from, selectionEnd: to } = line;
    return () => {
      line.focus();
      line.setSelectionRange(from, to);
    };
  }

  private use(what: PanelUse): void {
    this.k.usePanel(this.shown.panel.id, what);
    this.readAt = -Infinity;
  }

  /** Something one presses, which does not take the focus where the keys are a grid's: Enter must not press it again. */
  private press<T extends HTMLElement>(b: T, fn: (e: MouseEvent) => void): T {
    if (this.hearsKeys) b.addEventListener('pointerdown', (e) => e.preventDefault());
    b.addEventListener('click', fn);
    return b;
  }

  private element(e: UiElement): HTMLElement {
    switch (e.type) {
      case 'slot':
        return this.slot(e);
      case 'bar': {
        const fill = el('span', { class: 'fill' }), value = el('span', { class: 'v' });
        const max = e.max ?? 100;
        this.refresh.push(() => {
          const v = Number(this.k.uiValue(e.field)) || 0;
          const width = `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
          if (fill.style.width !== width) fill.style.width = width;
          text(value, `${Math.round(v)}/${max}`);
        });
        return el('div', { class: 'uirow' }, el('span', { class: 'l' }, e.label ?? ''), el('span', { class: 'bar' }, fill), value);
      }
      case 'text': {
        const value = el('span', { class: 'v' });
        this.refresh.push(() => {
          const v = this.k.uiValue(e.field);
          text(value, v === undefined || v === null || typeof v === 'object' ? '' : String(typeof v === 'number' ? Math.round(v * 100) / 100 : v));
        });
        return el('div', { class: 'uirow' }, el('span', { class: 'l' }, e.label ?? ''), value);
      }
      case 'button':
        return this.press(el('button', { class: 'primary', type: 'button' }, e.label ?? e.id ?? ''), () => this.use({ op: 'button', id: e.id }));
      case 'label':
        return el('div', { class: 'uilabel' }, e.label ?? '');
      case 'list':
        return this.list(e);
      case 'input':
        return this.line(e);
      case 'grid':
        return this.grid(e);
    }
  }

  /** A slot (click with an item chosen in the bag, or drag one onto it; a click on a full one takes it back). */
  private slot(e: UiElement): HTMLElement {
    const k = this.k, panel = this.shown.panel.id;
    const cell = el('div', { class: 'uislot', title: e.accepts?.length ? `ci va: ${e.accepts.join(', ')}` : '' });
    const name = el('span', { class: 'v' });
    const held = () => k.slots()[panel]?.[e.id!]?.item;
    let was: string | undefined | null = null;
    this.refresh.push(() => {
      const item = held();
      if (item === was) return;
      was = item;
      cell.classList.toggle('full', !!item);
      cell.replaceChildren(item ? this.win.icon(item) : el('span', { class: 'hint' }, '+'));
      text(name, item ? k.itemInfo(item).name : '—');
    });
    const put = (slot: number) => {
      k.equip(panel, e.id!, slot);
      this.win.moved();
    };
    cell.addEventListener('click', () => {
      const chosen = this.win.chosen();
      if (held()) {
        k.unequip(panel, e.id!);
        this.win.moved();
      } else if (chosen !== undefined) put(chosen);
      else k.message("Seleziona un oggetto dell'inventario, poi clicca lo slot (o trascinalo qui).");
    });
    cell.addEventListener('dragover', (ev) => ev.preventDefault());
    cell.addEventListener('drop', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const raw = ev.dataTransfer?.getData('slot');
      if (raw) put(Number(raw));
    });
    return el('div', { class: 'uirow' }, el('span', { class: 'l' }, e.label ?? e.id ?? ''), cell, name);
  }

  /** A list: a row for each text its field holds now, one chosen with a click where it has an id. */
  private list(e: UiElement): HTMLElement {
    const box = el('div', { class: 'uilist' });
    const rows: HTMLElement[] = [];
    this.refresh.push(() => {
      const now = listRows(this.k.uiValue(e.field));
      now.forEach((row, i) => {
        if (!rows[i]) {
          rows[i] = e.id ? this.press(el('button', { class: 'uiitem', type: 'button' }), () => this.use({ op: 'select', id: e.id, index: i + 1 })) : el('div', { class: 'uiitem' });
          box.append(rows[i]!);
        }
        text(rows[i]!, row);
      });
      for (const gone of rows.splice(now.length)) gone.remove();
    });
    return el('div', { class: 'uiblock' }, ...(e.label ? [el('div', { class: 'l' }, e.label)] : []), box);
  }

  /** A line one writes: sent with Enter (or its button, for a finger), then empty for the next. */
  private line(e: UiElement): HTMLElement {
    const input = el('input', { type: 'text', class: 'uiline', maxlength: String(e.max ?? LUA_LIMITS.panels.line.value), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': e.label ?? e.id ?? '' });
    this.lines.push(input);
    const send = () => {
      this.use({ op: 'text', id: e.id, text: input.value });
      input.value = '';
    };
    input.addEventListener('keydown', (ev) => {
      // What is written is not the game's keys; Esc still closes the window.
      if (ev.key !== 'Escape') ev.stopPropagation();
      if (ev.key !== 'Enter' || ev.isComposing) return;
      ev.preventDefault();
      send();
    });
    const go = el('button', { class: 'uisend', type: 'button', 'aria-label': 'invia' }, '↵');
    // The keyboard of a phone stays up: the line goes on from there.
    go.addEventListener('pointerdown', (ev) => ev.preventDefault());
    go.addEventListener('click', send);
    return el('div', { class: 'uiwrite' }, ...(e.label ? [el('span', { class: 'l' }, e.label)] : []), input, go);
  }

  /** A grid: a cell for each character, its colours from the palette; clicked, the cell under the pointer where it has an id. */
  private grid(e: UiElement): HTMLElement {
    const cols = e.cols!, rows = e.rows!;
    const kind = e.tall ? CELL.tall : CELL.square;
    const ratio = e.tall ? TALL : 1;
    const box = el('div', { class: `uigrid${e.tall ? ' tall' : ''}${e.id ? ' pick' : ''}`, ...(e.label ? { 'aria-label': e.label } : {}) });
    box.style.setProperty('--cols', String(cols));
    const cells = Array.from({ length: cols * rows }, (_, i) => el('span', { 'data-i': String(i + 1) }));
    box.append(...cells);
    if (e.id)
      this.press(box, (ev) => {
        const i = Number((ev.target as HTMLElement | null)?.dataset?.i);
        if (Number.isInteger(i)) this.use({ op: 'cell', id: e.id, index: i });
      });
    const holder = el('div', { class: 'uiblock' }, ...(e.label ? [el('div', { class: 'l' }, e.label)] : []), box);
    const drawn: GridCell[] = [];
    const read = (f: string) => this.k.uiValue(f);
    let seen = '', width = 0, height = 0;
    this.refresh.push(() => {
      // As large as the window lets it, whole pixels a cell: no line of the background between them.
      if (holder.clientWidth && (holder.clientWidth !== width || window.innerHeight !== height)) {
        width = holder.clientWidth;
        height = window.innerHeight;
        const share = height > SHORT || this.lines.length ? TALLEST.usual : TALLEST.short;
        const tallest = Math.max(kind.least, (height * share) / (rows * ratio));
        const w = Math.max(4, Math.floor(Math.min(kind.most, width / cols, tallest)));
        box.style.setProperty('--cw', `${w}px`);
        box.style.setProperty('--ch', `${Math.round(w * ratio)}px`);
      }
      const now = [e.field, e.ink, e.paper].map((f) => (f ? String(read(f) ?? '') : '')).join('\0');
      if (now === seen && drawn.length) return;
      seen = now;
      gridView(e, read).forEach((c, i) => {
        const was = drawn[i], at = cells[i]!;
        if (was?.ch !== c.ch) at.textContent = c.ch;
        if (was?.ink !== c.ink) at.style.color = c.ink;
        if (was?.paper !== c.paper) at.style.background = c.paper;
        drawn[i] = c;
      });
    });
    return holder;
  }

  /** The keys of a grid for a finger: shown only when one plays (\`.touch\`, src/style.css), said again while the finger stays. */
  private pad(): HTMLElement {
    return el(
      'div',
      { class: 'uikeys' },
      ...PAD.map(([key, glyph, name]) => {
        const b = el('button', { type: 'button', class: `key-${key}`, 'aria-label': name }, glyph);
        b.tabIndex = -1;
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          this.keys.down(key, performance.now());
        });
        for (const end of ['pointerup', 'pointercancel', 'pointerleave'] as const) b.addEventListener(end, () => this.keys.up(key));
        return b;
      }),
    );
  }
}

/** A text on the page, written only when it changed. */
function text(at: HTMLElement, s: string): void {
  if (at.textContent !== s) at.textContent = s;
}
