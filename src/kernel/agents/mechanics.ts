// The Forge of mechanics (ADR-0028): the Council adds a mechanic to the game — equipment slots, a
// quiver, saddlebags, a reputation sheet — as a system module with an interface panel (drawn by the
// kernel) and Lua logic (on_slot / on_ui / update). The kernel validates both before anything runs. The kinds of element are the
// Contract's (`PANEL_ELEMENTS`, ADR-0430): a list, a line one writes, a grid of characters beside the slots, the bars and the buttons.

import type { Schema } from '../ai/models';
import type { UiElement, UiPanel } from '../types';
import type { Council } from './council';
import type { EngineerRequest } from './engineer';
import { internalComponents, internalFields, internalName, internalValues } from '../internalNames';
import { LUA_LIMITS, PANEL_ELEMENTS, PANEL_KEYS, saidEvents } from '../contract';
import { elementError, PANEL_FIELD_RE, readElement } from '../modulepanel';
import { luaFor0_5, luaFor0_7 } from '../migrations';
import { MAX_MISSING, readMissing, type ReportedGap } from '../shortfalls';
import { MISSING_ITEM_SCHEMA } from './forge';

/** The places of the things (T310b, `posti`) and the bonuses (`bonus`), as the Engineer's schema names them. */
const SLOTS = internalValues('posti');
const BONUSES = internalValues('bonus');
const PANELS = LUA_LIMITS.panels;

const ELEMENT: Schema = {
  type: 'OBJECT',
  properties: {
    // An element of a panel as the manifest keeps it (T310): its fields and kinds are internal; cleanPanel still reads the Italian of before.
    type: { type: 'STRING', enum: Object.keys(PANEL_ELEMENTS) },
    id: { type: 'STRING', description: 'slot: its id (e.g. head); button, input, and a list or a grid one can choose in: the action on_ui receives' },
    label: { type: 'STRING', description: 'in the language of the world' },
    accepts: { type: 'ARRAY', items: { type: 'STRING' }, description: `slot: what goes in it (places of the things: ${SLOTS.join(', ')}; categories like clothing/weapon; or tags)` },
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

/** A case of the bench (T27): a small scene that shows the mechanic working, run with the real code. */
const CASE: Schema = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING', description: 'the case in a few words, in the language of the world (e.g. «Si indossa l’elmo»)' },
    story: { type: 'STRING', description: 'what one sees happen, before and after' },
    wanderer_json: { type: 'STRING', description: 'components of the wanderer before the case, as JSON (e.g. {"needs":{"health":40}}), optional' },
    items: {
      type: 'ARRAY',
      description: 'what the wanderer carries: a thing that exists (by name) or a test one, with its slot and bonuses',
      items: { type: 'OBJECT', properties: { name: { type: 'STRING' }, slot: { type: 'STRING', enum: SLOTS }, category: { type: 'STRING' }, bonus_json: { type: 'STRING', description: `e.g. {"defense":3} (bonuses: ${BONUSES.join(', ')})` } }, required: ['name'] },
    },
    steps: {
      type: 'ARRAY',
      description: 'what happens, in order: a thing into a slot of the panel, taking it out, a button, a row of a list (select), a line written in an input (write), a cell of a grid (cell), a key of a grid (key), some time, the wanderer walking (toward and seconds)',
      items: {
        type: 'OBJECT',
        // The steps and the ways are internal since T310 (cleanCases still reads the Italian of the contract 0.1).
        properties: {
          type: { type: 'STRING', enum: ['slot', 'remove', 'button', 'select', 'write', 'cell', 'key', 'wait', 'walk'] },
          toward: { type: 'STRING', enum: ['up', 'down', 'left', 'right'] },
          slot: { type: 'STRING' },
          item: { type: 'STRING' },
          action: { type: 'STRING', description: 'the id of the element of the panel: of a button, a list, an input, a grid' },
          row: { type: 'INTEGER' },
          col: { type: 'INTEGER' },
          text: { type: 'STRING' },
          key: { type: 'STRING', enum: [...PANEL_KEYS] },
          seconds: { type: 'NUMBER' },
        },
        required: ['type'],
      },
    },
    duration: { type: 'NUMBER', description: 'seconds after the steps (at most 30)' },
    watch: { type: 'ARRAY', items: { type: 'STRING' }, description: 'the fields "component.field" of the wanderer that the case changes (e.g. defense.value)' },
    lines: { type: 'ARRAY', items: { type: 'INTEGER' }, description: 'the lines of logic (from 1) that make the case' },
  },
  required: ['title', 'story', 'duration', 'watch'],
};

const MECHANIC_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING' },
    description: { type: 'STRING', description: 'what it adds to the game and what consequences it has' },
    panel: { type: 'OBJECT', properties: { title: { type: 'STRING' }, elements: { type: 'ARRAY', items: ELEMENT } }, required: ['title', 'elements'] },
    components_json: { type: 'STRING', description: 'initial components of the wanderer, as JSON (e.g. {"reputation":{"value":0}}), optional' },
    logic: { type: 'STRING', description: 'logic.lua of the module (return M), with on_slot(user, slot, item, panel), on_ui(user, action, value, ctx), on_event(name, data) and/or update(dt)' },
    events: { type: 'ARRAY', items: { type: 'STRING' }, description: 'only if the logic has on_event: the events it listens to, those of the kernel by their name (e.g. "entity:broken"), those of other modules as "lua:<name>"' },
    cases: { type: 'ARRAY', items: CASE, description: '1-3 use cases that the bench of the Systems Hall stages with the real code' },
    missing: {
      type: 'ARRAY',
      items: MISSING_ITEM_SCHEMA,
      description: `optional, at most ${MAX_MISSING} items: primitives, panel/manifest fields, tasks or limits that were missing and would have made this mechanic work better; leave empty otherwise`,
    },
  },
  required: ['name', 'description', 'panel', 'logic', 'cases'],
};

export interface MechanicDraft {
  name: string;
  description: string;
  panel: Omit<UiPanel, 'id'>;
  components?: Record<string, unknown>;
  logic: string;
  /** The events its `on_event` listens to (T773, ADR-0421), as the Engineer names them. */
  events: string[];
  /** The cases as the Engineer wrote them (the kernel cleans and runs them, T27). */
  cases: unknown[];
  /** Missing primitives/schemas/tasks/limits reported by the Engineer (at most 3, T776). */
  missing?: ReportedGap[];
}

export async function designMechanic(c: Council, request: string, ctx: { items: string[]; mechanics: string[]; feedback?: string; chi?: string }, engineer?: EngineerRequest): Promise<MechanicDraft> {
  const r = await c.ask<{ name: string; description: string; panel: { title: string; elements: UiElement[] }; components_json?: string; logic: string; events?: unknown; cases?: unknown[]; missing?: unknown }>(
    'engineer',
    'mechanic.design',
    [
      `The Council introduces a mechanic into the game: «${request}».`,
      `Existing things (with the slot where they are worn, if any): ${ctx.items.slice(0, 60).join(', ') || 'none'}.`,
      `Mechanics already there: ${ctx.mechanics.join(', ') || 'none'}.`,
      'Write a system module with a panel (the kernel draws it as a tab of the inventory) and its Lua logic. See your role, section "Mechanics and interfaces", and the elements of a panel under «Panels» of the API (slots, lists, a line one writes, a grid for a board or a small game; ui.slot, items.bonus, states of the wanderer). The mechanic must have real consequences in the game (e.g. armours give defence and weigh, weapons are held, a backpack gives weight).',
      'In "cases" 1-3 use cases, as examples for whoever visits the Systems Hall: the kernel runs them with your code in a miniature world (the wanderer, what they carry, the steps) and checks that the fields of "watch" really change.',
      `If the API or panels are missing a primitive, schema field, task or ceiling you would have needed, list at most ${MAX_MISSING} in "missing" (otherwise leave it empty).`,
      ctx.feedback ? `THE PREVIOUS ATTEMPT DID NOT WORK: ${ctx.feedback}` : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
    MECHANIC_SCHEMA,
    { ...engineer?.call(), data: { request, ...ctx }, temperature: 0.4, chi: ctx.chi },
  );
  let components: Record<string, unknown> | undefined;
  try {
    // The components of 0.4 the Engineer may still write take the names of 0.5 (T308b), and so does its code.
    components = r.components_json ? (internalComponents(JSON.parse(r.components_json)) as Record<string, unknown>) : undefined;
  } catch {
    components = undefined;
  }
  const missing = readMissing(r.missing, MAX_MISSING);
  return {
    name: String(r.name ?? request).slice(0, 40),
    description: String(r.description ?? '').slice(0, 300),
    panel: { title: String(r.panel?.title ?? r.name ?? 'Meccanica').slice(0, 30), elements: Array.isArray(r.panel?.elements) ? r.panel.elements : [] },
    components,
    // The names of the contract 0.5 in its Lua (T308b), and the bonuses of 0.7 (`items.bonus(it, "difesa")` → `"defense"`, T310b).
    logic: luaFor0_7(luaFor0_5(String(r.logic ?? ''))),
    events: saidEvents(r.events),
    cases: Array.isArray(r.cases) ? r.cases : [],
    ...(missing.length ? { missing } : {}),
  };
}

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
  const id = String(raw.id ?? '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24);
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
