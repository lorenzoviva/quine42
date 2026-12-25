// The panels of the modules (ADR-0028; T782, ADR-0430; primitive U of T183, docs/design/confine-kernel-universo.md § 5.4): what a manifest says
// of them read without trusting it, what of a wanderer's components an element shows, and what the use of one gives the module's `on_ui`.
// Pure: no Lua, no world, no page. The kernel opens and closes them (`Kernel.panelAsked`, `openPanel`, `usePanel`), a session takes to each
// client the one open to its own wanderer (src/session/server.ts), src/ui/modulepanel.ts draws it: the same reading everywhere, so that what
// is refused on the server is what the page does not offer. The kinds of element and the ceilings are the Contract's (`PANEL_ELEMENTS`,
// `LUA_LIMITS.panels`).

import { LUA_LIMITS, PANEL_ELEMENTS, PANEL_KEYS } from './contract';
import { listed } from './luatable';
import type { Manifest, UiElement, UiPanel } from './types';

const L = LUA_LIMITS.panels;

/** A field a panel reads (T263): `component.field`, plain names (`__proto__` is none). */
export const PANEL_FIELD_RE = /^(?!__)[A-Za-z_][A-Za-z0-9_]{0,40}\.(?!__)[A-Za-z_][A-Za-z0-9_]{0,40}$/;
const COLOR_RE = /^#[0-9a-f]{6}$/i;
/** How long the names of a panel may be: its id and those of its elements, its title, a label (a `label` element has `L.text`). */
const ID_MAX = 40;
const TITLE_MAX = 60;
/** What `on_ui` receives for a key: no element the Council writes has it for its id, or a press of one would read as the other. */
export const KEY_ACTION = 'key';

/** The colours of a grid that says none: the sixteen of the old terminals, from black (`0`) to white (`f`). */
export const GRID_PALETTE: readonly string[] = [
  '#000000', '#0000aa', '#00aa00', '#00aaaa', '#aa0000', '#aa00aa', '#aa5500', '#aaaaaa',
  '#555555', '#5555ff', '#55ff55', '#55ffff', '#ff5555', '#ff55ff', '#ffff55', '#ffffff',
];

/** A panel of a module as the game uses it: whose it is, and whether it is a tab of the inventory. */
export interface ModulePanel {
  module: string;
  panel: UiPanel;
  tab: boolean;
}

/** What a field of a panel may hold where it is drawn: a value, or the rows of a list. */
export type PanelValue = string | number | boolean | string[];

/** A panel open to a wanderer (T782): one at a time, of this session only. */
export interface OpenPanel {
  module: string;
  panel: string;
  /** The thing it was opened from, if any: it closes when they go away from it, or it is gone. */
  entity?: number;
  /** The module that opened it; undefined: the wanderer, from the inventory. */
  by?: string;
  /** Which opening it is: the numbers only go up. */
  n: number;
}

/**
 * What a session tells a client of the panel open to its wanderer (rule 8f): which one, by the names its manifest has (the client has the
 * manifest), which opening, and the values its elements show. In an update of the same opening only those that changed, `null` for one gone.
 */
export interface PanelView {
  module: string;
  id: string;
  n: number;
  fields: Record<string, PanelValue | null>;
}

/** What a wanderer does on the panel open to them, as the page or the wire says it: nothing in it is trusted (`panelUse`). */
export interface PanelUse {
  op: 'button' | 'select' | 'text' | 'cell' | 'key';
  /** The id of the element; for a key, none. */
  id?: unknown;
  /** The row of a list or the cell of a grid, from 1. */
  index?: unknown;
  text?: unknown;
  key?: unknown;
}

/** What the use of an element gives `on_ui`: the action, the value, what `ctx` says beside the panel. */
export interface PanelGiven {
  action: string;
  value?: string | number;
  ctx: { row?: number; col?: number; text?: string };
}

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (v: unknown, lo: number, hi: number): number | undefined => (typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : undefined);
const cut = (s: string, max: number): string => (s.length <= max ? s : [...s.slice(0, max * 2)].slice(0, max).join(''));
const fieldOf = (v: unknown): string | undefined => (typeof v === 'string' && PANEL_FIELD_RE.test(v) ? v : undefined);
const idOf = (v: unknown): string | undefined => (typeof v === 'string' && v !== '' && v.length <= ID_MAX ? v : undefined);

/**
 * An element as the game draws it, or undefined where nothing can be made of it (a kind nobody knows, a button nobody could press, a grid
 * without its sides): only the fields its kind has, each of its type and within its ceiling.
 */
export function readElement(raw: unknown): UiElement | undefined {
  if (!isRecord(raw) || typeof raw.type !== 'string' || !Object.hasOwn(PANEL_ELEMENTS, raw.type)) return undefined;
  const type = raw.type as UiElement['type'];
  const id = idOf(raw.id);
  const label = typeof raw.label === 'string' || typeof raw.label === 'number' ? cut(String(raw.label), L.text.value) : undefined;
  const out: UiElement = { type, ...(id !== undefined ? { id } : {}), ...(label !== undefined ? { label } : {}) };
  switch (type) {
    case 'slot':
      if (id === undefined) return undefined;
      return { ...out, ...(Array.isArray(raw.accepts) ? { accepts: raw.accepts.filter((a): a is string => typeof a === 'string' && !!a).slice(0, 16) } : {}) };
    case 'button':
      return id === undefined ? undefined : out;
    case 'label':
      return label === undefined ? undefined : { type, label };
    case 'bar': {
      const field = fieldOf(raw.field);
      return { ...out, ...(field ? { field } : {}), ...(typeof raw.max === 'number' && raw.max > 0 && Number.isFinite(raw.max) ? { max: raw.max } : {}) };
    }
    case 'text':
    case 'list': {
      const field = fieldOf(raw.field);
      return { ...out, ...(field ? { field } : {}) };
    }
    case 'input':
      return id === undefined ? undefined : { ...out, max: whole(raw.max, 1, L.line.value) ?? L.line.value };
    case 'grid': {
      const cols = whole(raw.cols, 1, L.cols.value), rows = whole(raw.rows, 1, L.lines.value), field = fieldOf(raw.field);
      if (cols === undefined || rows === undefined || !field) return undefined;
      const ink = fieldOf(raw.ink), paper = fieldOf(raw.paper);
      // A colour that is not one keeps its place, or every digit after it would mean another.
      const palette = Array.isArray(raw.palette) ? raw.palette.slice(0, L.palette.value).map((c) => (typeof c === 'string' && COLOR_RE.test(c) ? c.toLowerCase() : GRID_PALETTE[0])) : [];
      return { ...out, field, cols, rows, ...(ink ? { ink } : {}), ...(paper ? { paper } : {}), ...(palette.length ? { palette } : {}), ...(raw.tall === true ? { tall: true } : {}), ...(raw.keys === true ? { keys: true } : {}) };
    }
  }
}

/** A panel as the game uses it, or undefined: a name, and elements something can be made of. */
function readPanel(raw: unknown): UiPanel | undefined {
  if (!isRecord(raw) || typeof raw.id !== 'string' || !raw.id || raw.id.length > ID_MAX || !Array.isArray(raw.elements)) return undefined;
  const elements = raw.elements.slice(0, L.elements.value).flatMap((e) => readElement(e) ?? []);
  if (!elements.length) return undefined;
  return {
    id: raw.id,
    title: cut(typeof raw.title === 'string' && raw.title ? raw.title : raw.id, TITLE_MAX),
    ...(typeof raw.description === 'string' && raw.description ? { description: cut(raw.description, 400) } : {}),
    elements,
    ...(raw.tab === false ? { tab: false as const } : {}),
  };
}

const NONE: readonly UiPanel[] = [];
/** What was read of each `ui`, for as long as the manifest is the same object: a tick asks it for every wanderer. */
const readings = new WeakMap<object, readonly UiPanel[]>();

/**
 * The panels of a module (T782): its `ui`, one or a list, read without trusting it (a universe of before wrote it, or a master by hand): at most
 * `panels` of `elements` each, what cannot be drawn left out. Whoever reads a panel reads it here.
 */
export function panelsOf(m: Pick<Manifest, 'ui'>): readonly UiPanel[] {
  const ui: unknown = m.ui;
  if (!ui || typeof ui !== 'object') return NONE;
  const known = readings.get(ui);
  if (known) return known;
  const seen = new Set<string>();
  const out = (Array.isArray(ui) ? ui.slice(0, L.panels.value) : [ui]).flatMap((x) => {
    const p = readPanel(x);
    if (!p || seen.has(p.id)) return [];
    seen.add(p.id);
    return [p];
  });
  readings.set(ui, out);
  return out;
}

/** Whether a panel of a module is a tab of the inventory (ADR-0028): not that of a thing, which is opened from it, nor one that says no. */
export const isTab = (m: Pick<Manifest, 'kind'>, panel: UiPanel): boolean => m.kind !== 'entity' && m.kind !== 'item' && panel.tab !== false;

/**
 * What is wrong with an element as it is written (rule 2), the first thing, or undefined: the reason goes back to who wrote it. `seen` are the ids
 * the panel has already; the element's own is added.
 */
export function elementError(raw: unknown, seen: Set<string>): string | undefined {
  if (!isRecord(raw)) return 'un elemento di un pannello è un oggetto';
  if (typeof raw.type !== 'string' || !Object.hasOwn(PANEL_ELEMENTS, raw.type)) return `elemento di tipo sconosciuto «${String(raw.type)}» (i tipi: ${Object.keys(PANEL_ELEMENTS).join(', ')})`;
  const type = raw.type as UiElement['type'];
  const name = `${type} «${String(raw.label ?? raw.id ?? '').slice(0, 40)}»`;
  for (const f of PANEL_ELEMENTS[type].needs) if (raw[f] === undefined || raw[f] === null || raw[f] === '') return `${name}: manca ${f}`;
  if (raw.id !== undefined) {
    if (idOf(raw.id) === undefined || raw.id === KEY_ACTION) return `${name}: id, un testo di al più ${ID_MAX} caratteri che non è «${KEY_ACTION}»`;
    if (seen.has(raw.id as string)) return `${name}: l'id «${String(raw.id)}» c'è già nel pannello`;
    seen.add(raw.id as string);
  }
  for (const f of ['field', 'ink', 'paper'] as const) if (raw[f] !== undefined && fieldOf(raw[f]) === undefined) return `${name}: ${f} è «componente.campo» di un viandante, non «${String(raw[f]).slice(0, 60)}»`;
  if (type === 'grid') {
    if (whole(raw.cols, 1, L.cols.value) === undefined || whole(raw.rows, 1, L.lines.value) === undefined) return `${name}: cols da 1 a ${L.cols.value} e rows da 1 a ${L.lines.value}`;
    if (raw.palette !== undefined && (!Array.isArray(raw.palette) || !raw.palette.length || raw.palette.length > L.palette.value || raw.palette.some((c) => typeof c !== 'string' || !COLOR_RE.test(c)))) return `${name}: palette, da 1 a ${L.palette.value} colori "#rrggbb"`;
  }
  if (type === 'input' && raw.max !== undefined && whole(raw.max, 1, L.line.value) === undefined) return `${name}: max da 1 a ${L.line.value} caratteri`;
  return undefined;
}

/**
 * What is wrong with the `ui` of a manifest the Council wrote (rule 2, `validateForged`): the reasons go back to who wrote it. A universe that
 * exists is only read (`panelsOf`): what it wrote before these rules still opens.
 */
export function panelErrors(ui: unknown): string[] {
  const list = Array.isArray(ui) ? ui : [ui];
  const errors: string[] = [];
  if (!list.length || list.length > L.panels.value) errors.push(`ui: un pannello, o una lista di al più ${L.panels.value}`);
  const ids = new Set<string>();
  for (const p of list.slice(0, L.panels.value)) {
    if (!isRecord(p) || typeof p.id !== 'string' || !p.id || p.id.length > ID_MAX) {
      errors.push(`ui: ogni pannello ha un id di al più ${ID_MAX} caratteri`);
      continue;
    }
    if (ids.has(p.id)) errors.push(`ui: due pannelli si chiamano «${p.id}»`);
    ids.add(p.id);
    if (typeof p.title !== 'string' || !p.title) errors.push(`ui «${p.id}»: title mancante`);
    if (p.tab !== undefined && typeof p.tab !== 'boolean') errors.push(`ui «${p.id}»: tab è false (non è una scheda dell'inventario) o non c'è`);
    const elements = Array.isArray(p.elements) ? p.elements : [];
    if (!elements.length || elements.length > L.elements.value) errors.push(`ui «${p.id}»: da 1 a ${L.elements.value} elementi`);
    const seen = new Set<string>();
    for (const e of elements.slice(0, L.elements.value)) {
      const wrong = elementError(e, seen);
      if (wrong) errors.push(`ui «${p.id}»: ${wrong}`);
    }
  }
  return errors;
}

/** Whether something of a panel gives its module's `on_ui` anything: a module without that function would not hear it. */
export const usesOnUi = (panel: UiPanel): boolean => panel.elements.some((e) => e.type === 'button' || e.type === 'input' || (e.type === 'list' && !!e.id) || (e.type === 'grid' && (!!e.id || !!e.keys)));

// ------------------------------------------------------------------------------------------------------------------- what is shown

/** The rows of a list, as its field holds them: a list of texts and numbers (`listed`: also one a module filled from empty), or one text whose lines they are; within the ceilings. */
export function listRows(v: unknown): string[] {
  const rows = typeof v === 'string' ? (v === '' ? [] : v.slice(0, L.rows.value * L.row.value * 4).split('\n')) : listed(v) ?? [];
  return rows.slice(0, L.rows.value).map((r) => (typeof r === 'string' ? cut(r, L.row.value) : typeof r === 'number' || typeof r === 'boolean' ? String(r) : ''));
}

/** What the elements of a panel show of a wanderer: each field once, with how it is cut (by the first element that names it). */
export function panelReads(panel: UiPanel): Array<{ field: string; shown: (v: unknown) => PanelValue | undefined }> {
  const out: Array<{ field: string; shown: (v: unknown) => PanelValue | undefined }> = [];
  const add = (field: string | undefined, shown: (v: unknown) => PanelValue | undefined) => {
    if (field && !out.some((r) => r.field === field)) out.push({ field, shown });
  };
  for (const e of panel.elements) {
    if (e.type === 'bar' || e.type === 'text') add(e.field, shownText);
    else if (e.type === 'list') add(e.field, (v) => (v === undefined || v === null ? undefined : listRows(v)));
    else if (e.type === 'grid') {
      // Its cells and the breaks between its rows: what is past them is never drawn.
      const cells = (v: unknown) => (typeof v === 'string' ? cut(v, e.cols! * e.rows! + e.rows!) : undefined);
      for (const f of [e.field, e.ink, e.paper]) add(f, cells);
    }
  }
  return out;
}

/** What a `text` or a `bar` shows: a text within its ceiling, a finite number, yes or no; of anything else nothing. */
function shownText(v: unknown): PanelValue | undefined {
  if (typeof v === 'string') return cut(v, L.text.value);
  return typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) ? v : undefined;
}

/**
 * What the panel open to a wanderer shows (rule 8f): the fields its elements name and nothing else, read from their own body (`read`), each cut
 * to what is drawn, all of them within `fields` characters as JSON (rule 8e). `left` are those there was no room for.
 */
export function panelValues(panel: UiPanel, read: (field: string) => unknown): { fields: Record<string, PanelValue>; left: string[] } {
  const fields: Record<string, PanelValue> = {};
  const left: string[] = [];
  let room: number = L.fields.value;
  for (const { field, shown } of panelReads(panel)) {
    const v = shown(read(field));
    if (v === undefined) continue;
    const size = JSON.stringify(v).length + field.length + 4;
    if (size > room) {
      left.push(field);
      continue;
    }
    room -= size;
    fields[field] = v;
  }
  return { fields, left };
}

/** A panel read from the wire (T782): the names and the number of an opening, and the values of plain fields; undefined where it is not one. */
export function readPanelView(raw: unknown): PanelView | undefined {
  if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.module !== 'string' || !Number.isSafeInteger(raw.n) || !isRecord(raw.fields)) return undefined;
  const fields: PanelView['fields'] = {};
  for (const [field, v] of Object.entries(raw.fields)) {
    if (!PANEL_FIELD_RE.test(field)) continue;
    if (v === null || typeof v === 'boolean' || typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))) fields[field] = v;
    else if (Array.isArray(v)) fields[field] = listRows(v);
  }
  return { id: raw.id.slice(0, ID_MAX), module: raw.module.slice(0, 120), n: raw.n as number, fields };
}

/** A character a cell can show: a control or an invisible one is a blank. */
const drawn = (c: string): string => (/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Cs}]/u.test(c) ? ' ' : c);

/**
 * A text laid out on a grid, a character a cell, row after row: the text goes on from a row to the next, or, where it has line breaks, each of
 * its lines is a row. Always `cols × rows` cells, blank where there is nothing.
 */
export function gridCells(text: unknown, cols: number, rows: number): string[] {
  const out = new Array<string>(cols * rows).fill(' ');
  if (typeof text !== 'string') return out;
  const s = text.slice(0, (cols * rows + rows) * 2);
  if (s.includes('\n')) {
    const lines = s.split('\n');
    for (let r = 0; r < rows && r < lines.length; r++) [...lines[r]!].slice(0, cols).forEach((c, i) => (out[r * cols + i] = drawn(c)));
  } else [...s].slice(0, out.length).forEach((c, i) => (out[i] = drawn(c)));
  return out;
}

/** Black or white, whichever reads on a colour (its luminance, as the eye weighs it). */
export function readableOn(color: string): '#000000' | '#ffffff' {
  const n = parseInt(color.slice(1), 16);
  const lin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255) > 0.179 ? '#000000' : '#ffffff';
}

/** A cell of a grid as it is drawn. */
export interface GridCell {
  ch: string;
  ink: string;
  paper: string;
}

/** The cells of a grid with the values its fields have now: a digit that is no colour of its palette says nothing. */
export function gridView(e: UiElement, read: (field: string) => unknown): GridCell[] {
  const cols = e.cols ?? 1, rows = e.rows ?? 1;
  const palette = e.palette ?? GRID_PALETTE;
  const layer = (field: string | undefined) => (field ? gridCells(read(field), cols, rows) : undefined);
  const colour = (c: string | undefined) => (c !== undefined && /^[0-9a-f]$/i.test(c) ? palette[parseInt(c, 16)] : undefined);
  const text = layer(e.field)!, ink = layer(e.ink), paper = layer(e.paper);
  return text.map((ch, i) => {
    const under = colour(paper?.[i]) ?? palette[0]!;
    return { ch, ink: colour(ink?.[i]) ?? readableOn(under), paper: under };
  });
}

// --------------------------------------------------------------------------------------------------------------------- what is done

/** What a wanderer wrote in an `input`, a text and nothing more: one line, no control nor invisible character, at most `max`; undefined if it is no text. */
export function lineWritten(raw: unknown, max: number = L.line.value): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const text = raw.slice(0, max * 8).normalize('NFC').replace(/[\t\r\n\p{Zl}\p{Zp}]+/gu, ' ').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Cs}]/gu, '');
  return cut(text, max);
}

/** The words of a text and nothing else, as two texts are compared: no accents, no capitals, no marks. */
export const bareWords = (s: string): string => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Why a use of a panel goes no further, in the words of the game's interface. */
export const PANEL_WORDS = {
  shut: 'quel pannello non è aperto',
  element: 'nel pannello non c’è niente del genere',
  row: 'quella riga non c’è',
  cell: 'quella casella non c’è',
  key: 'questo pannello non sente quel tasto',
  text: 'serve un testo',
} as const;

/**
 * What the use of an element gives the module (T782), or why it goes no further: the element must be in the panel, of the kind the use says, and
 * what is chosen in it must be there now (`read`: the wanderer's own fields). Whatever the wire says, this is what a module can be told.
 */
export function panelUse(panel: UiPanel, use: PanelUse, read: (field: string) => unknown): PanelGiven | { why: string } {
  const named = (type: UiElement['type']): UiElement | undefined => (typeof use.id === 'string' ? panel.elements.find((e) => e.type === type && e.id !== undefined && e.id === use.id) : undefined);
  switch (use.op) {
    case 'button': {
      const e = named('button');
      return e ? { action: e.id!, ctx: {} } : { why: PANEL_WORDS.element };
    }
    case 'select': {
      const e = named('list');
      if (!e) return { why: PANEL_WORDS.element };
      const rows = listRows(e.field ? read(e.field) : undefined);
      const row = whole(use.index, 1, rows.length);
      return row === undefined ? { why: PANEL_WORDS.row } : { action: e.id!, value: row, ctx: { row, text: rows[row - 1]! } };
    }
    case 'text': {
      const e = named('input');
      if (!e) return { why: PANEL_WORDS.element };
      const text = lineWritten(use.text, e.max);
      return text === undefined ? { why: PANEL_WORDS.text } : { action: e.id!, value: text, ctx: {} };
    }
    case 'cell': {
      const e = named('grid');
      if (!e) return { why: PANEL_WORDS.element };
      const cell = whole(use.index, 1, e.cols! * e.rows!);
      return cell === undefined ? { why: PANEL_WORDS.cell } : { action: e.id!, value: cell, ctx: { row: Math.ceil(cell / e.cols!), col: ((cell - 1) % e.cols!) + 1 } };
    }
    case 'key': {
      if (!panel.elements.some((e) => e.type === 'grid' && e.keys)) return { why: PANEL_WORDS.element };
      const key = PANEL_KEYS.find((k) => k === use.key);
      return key === undefined ? { why: PANEL_WORDS.key } : { action: KEY_ACTION, value: key, ctx: {} };
    }
    default:
      return { why: PANEL_WORDS.element };
  }
}
