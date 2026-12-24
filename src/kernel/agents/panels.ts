// A panel as the Engineer writes it (ADR-0028, ADR-0430): the schema of an element, for a mechanic (`mechanic.design`: a system with its tab) and for
// a thing one uses through a screen of its own (`forge.code`: a terminal, a chessboard), and what mends it. The kinds of element are the
// Contract's (`PANEL_ELEMENTS`); what a manifest may hold is `panelErrors`' to say (src/kernel/modulepanel.ts).

import type { Schema } from '../ai/models';
import { LUA_LIMITS, PANEL_ELEMENTS } from '../contract';
import { internalFields, internalName, internalValues } from '../internalNames';
import { elementError, PANEL_FIELD_RE, readElement } from '../modulepanel';
import type { UiElement, UiPanel } from '../types';

const PANELS = LUA_LIMITS.panels;

export const PANEL_ELEMENT: Schema = {
  type: 'OBJECT',
  properties: {
    // An element of a panel as the manifest keeps it (T310): its fields and kinds are internal; cleanPanel still reads the Italian of before.
    type: { type: 'STRING', enum: Object.keys(PANEL_ELEMENTS) },
    id: { type: 'STRING', description: 'slot: its id (e.g. head); button, input, and a list or a grid one can choose in: the action on_ui receives' },
    label: { type: 'STRING', description: 'in the language of the world' },
    accepts: { type: 'ARRAY', items: { type: 'STRING' }, description: `slot: what goes in it (places of the things: ${internalValues('posti').join(', ')}; categories like clothing/weapon; or tags)` },
    field: { type: 'STRING', description: 'bar/text/list/grid: "component.field" of the wanderer (e.g. needs.health, reputation.value)' },
    max: { type: 'NUMBER', description: `bar: a full one; input: the most characters (${PANELS.line.value})` },
    cols: { type: 'INTEGER', description: `grid: its columns, 1-${PANELS.cols.value}` },
    rows: { type: 'INTEGER', description: `grid: its rows, 1-${PANELS.lines.value}` },
    ink: { type: 'STRING', description: 'grid: the field with the colour of each character, optional' },
    paper: { type: 'STRING', description: 'grid: the field with the colour of each cell, optional' },
    palette: { type: 'ARRAY', items: { type: 'STRING' }, description: `grid: up to ${PANELS.palette.value} colours "#rrggbb", optional` },
    tall: { type: 'BOOLEAN', description: 'grid: cells taller than wide, for a text' },
    keys: { type: 'BOOLEAN', description: 'grid: the arrows and two keys go to on_ui' },
  },
  required: ['type', 'label'],
};

/** The panels of a thing, beside its code. */
export const PANELS_SCHEMA: Schema = {
  type: 'ARRAY',
  description: 'only for a thing one uses through a screen of its own (a terminal, a chessboard, a counter one chooses the wares at): its panels, which the code opens with ui.open from on_act or on_interact; leave it out for everything else',
  items: { type: 'OBJECT', properties: { id: { type: 'STRING', description: 'the name ui.open calls it by: lower-case letters, digits and _' }, title: { type: 'STRING', description: 'in the language of the world' }, elements: { type: 'ARRAY', items: PANEL_ELEMENT } }, required: ['id', 'title', 'elements'] },
};

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** An id of plain letters, of what was written for one: the code that names it writes it so. */
const plainId = (v: unknown): string => String(v ?? '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24);

/**
 * An element as the Engineer wrote it, mended where it can be: the Italian of the contracts 0.1 and 0.3 (T307a, T308a; the schema is internal
 * since T310: `barra` is a `bar`, `etichetta` a `label`), an id of plain letters, a label that is short, what a slot accepts by its internal
 * names. Undefined for a kind there is not.
 */
function mendElement(el: unknown): UiElement | undefined {
  const raw = (el && typeof el === 'object' ? internalFields('panelElement', el) : {}) as Record<string, unknown>;
  const kind = typeof raw.type === 'string' ? internalName('pannelli', raw.type) : '';
  if (!Object.hasOwn(PANEL_ELEMENTS, kind)) return undefined;
  const shows = typeof raw.field === 'string' && PANEL_FIELD_RE.test(raw.field);
  // A `text` that shows no field is a text that does not change: a `label` (before T782 there was none).
  const type = (kind === 'text' && !shows ? 'label' : kind) as UiElement['type'];
  const id = plainId(raw.id);
  const out = { ...raw, type, label: String(raw.label ?? raw.id ?? '').slice(0, type === 'label' ? PANELS.text.value : 40) } as UiElement;
  // What is only looked at has no id: the one it was given would be taken from a button.
  if (id && type !== 'bar' && type !== 'text' && type !== 'label') out.id = id;
  else delete out.id;
  if (!shows) delete out.field;
  // What a slot accepts: a place of the things in the Italian of before T310b (`testa`) is the one it means (`head`).
  if (type === 'slot') out.accepts = (Array.isArray(raw.accepts) ? raw.accepts : []).map((a) => internalName('posti', String(a).toLowerCase().trim())).filter(Boolean).slice(0, 8);
  if (type === 'bar') out.max = typeof raw.max === 'number' && raw.max > 0 ? raw.max : 100;
  return out;
}

/**
 * A panel the kernel can draw, of what the Engineer wrote (rule 2): known kinds of element, ids and labels cleaned, at most `elements` of them,
 * each as the game reads it (`readElement`); what cannot be mended is left out, and goes back with its reason.
 */
export function cleanPanel(panel: { title?: string; elements?: unknown[]; titolo?: string; elementi?: unknown[] }, id: string): { panel?: UiPanel; errors: string[] } {
  const errors: string[] = [];
  const elements: UiElement[] = [];
  const seen = new Set<string>();
  for (const el0 of (panel.elements ?? panel.elementi ?? []).slice(0, PANELS.elements.value)) {
    const el = mendElement(el0);
    if (!el) continue;
    const wrong = elementError(el, seen);
    const read = wrong ? undefined : readElement(el);
    if (wrong) errors.push(wrong);
    if (read) elements.push(read);
  }
  if (!elements.length) return { errors: [...errors, 'il pannello non ha elementi validi'] };
  return { panel: { id, title: String(panel.title ?? panel.titolo ?? 'Meccanica').slice(0, 30), elements }, errors };
}

/**
 * The panels the Engineer wrote beside the code of a thing (`CodeSpec.panels`), for its manifest: mended as those of a mechanic; what cannot be is
 * left as it was written, so that the validator (`panelErrors`) tells the Engineer why it is not a panel.
 */
export function saidPanels(raw: unknown): UiPanel[] {
  return (Array.isArray(raw) ? raw : []).filter(isRecord).slice(0, PANELS.panels.value + 1).map((p) => {
    const elements = (Array.isArray(p.elements) ? p.elements : []).slice(0, PANELS.elements.value + 1).map((e) => {
      const el = mendElement(e);
      return (el && readElement(el)) ?? el ?? (e as UiElement);
    });
    return { id: plainId(p.id ?? p.title), title: String(p.title ?? '').slice(0, 30), elements };
  });
}
