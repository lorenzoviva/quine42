// The Forge of mechanics (ADR-0028): the Council adds a mechanic to the game — equipment slots, a
// quiver, saddlebags, a reputation sheet — as a system module with an interface panel (drawn by the
// kernel) and Lua logic (on_slot / on_ui / update). The kernel validates both before anything runs. The kinds of element are the
// Contract's (`PANEL_ELEMENTS`, ADR-0430): a list, a line one writes, a grid of characters beside the slots, the bars and the buttons.

import type { Schema } from '../ai/models';
import type { UiElement, UiPanel } from '../types';
import type { Council } from './council';
import type { EngineerRequest } from './engineer';
import { BENCH } from '../bench';
import { internalComponents, internalValues } from '../internalNames';
import { PANEL_KEYS, saidEvents } from '../contract';
import { PANEL_ELEMENT } from './panels';
import { luaFor0_5, luaFor0_7 } from '../migrations';
import { MAX_MISSING, readMissing, type ReportedGap } from '../shortfalls';
import { MISSING_ITEM_SCHEMA } from './forge';

/** The places of the things (T310b, `posti`) and the bonuses (`bonus`), as the Engineer's schema names them. */
const SLOTS = internalValues('posti');
const BONUSES = internalValues('bonus');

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
    // The scene (T804): what `cleanCases` always read and nobody told the Engineer, so that a pond, a wall or a guard had no case.
    terrain: { type: 'ARRAY', items: { type: 'STRING' }, description: `the scene, only when the case needs a ground of its own: ${BENCH} rows of ${BENCH} terrain codes each, the wanderer on the middle one (e.g. ["ggggg","gwwwg","ggggg","ggggg","ggggg"]); without it, all of it plain ground` },
    entities: {
      type: 'ARRAY',
      description: 'the things and the people of the scene, at most 6, only when the case needs them: each a module of the world',
      items: {
        type: 'OBJECT',
        properties: {
          module: { type: 'STRING', description: 'the id of its module (e.g. "object.bush")' },
          x: { type: 'INTEGER', description: 'tiles from the wanderer, -2 to 2 (positive: right)' },
          y: { type: 'INTEGER', description: 'tiles from the wanderer, -2 to 2 (positive: down)' },
          components_json: { type: 'STRING', description: 'components it starts the case with, as JSON (e.g. {"needs":{"health":40}}), optional' },
        },
        required: ['module', 'x', 'y'],
      },
    },
    steps: {
      type: 'ARRAY',
      description: 'what happens, in order: a thing into a slot of the panel, taking it out, a button, a row of a list (select), a line written in an input (write), a cell of a grid (cell), a key of a grid (key), some time, the wanderer walking (toward and seconds), the key F or B held (press, key use or alt, seconds), where they point (aim, x and y in tiles from them)',
      items: {
        type: 'OBJECT',
        // The steps and the ways are internal since T310 (cleanCases still reads the Italian of the contract 0.1).
        properties: {
          type: { type: 'STRING', enum: ['slot', 'remove', 'button', 'select', 'write', 'cell', 'key', 'wait', 'walk', 'press', 'aim'] },
          toward: { type: 'STRING', enum: ['up', 'down', 'left', 'right'] },
          slot: { type: 'STRING' },
          item: { type: 'STRING' },
          action: { type: 'STRING', description: 'the id of the element of the panel: of a button, a list, an input, a grid' },
          row: { type: 'INTEGER' },
          col: { type: 'INTEGER' },
          text: { type: 'STRING' },
          key: { type: 'STRING', enum: [...PANEL_KEYS] },
          seconds: { type: 'NUMBER' },
          x: { type: 'NUMBER' },
          y: { type: 'NUMBER' },
        },
        required: ['type'],
      },
    },
    duration: { type: 'NUMBER', description: 'seconds after the steps (at most 30)' },
    watch: { type: 'ARRAY', items: { type: 'STRING' }, description: 'the fields "component.field" of the wanderer that the case changes (e.g. defense.value); of a thing of "entities", with its place in the list first, from 0 (e.g. 0:needs.health)' },
    lines: { type: 'ARRAY', items: { type: 'INTEGER' }, description: 'the lines of logic (from 1) that make the case' },
  },
  required: ['title', 'story', 'duration', 'watch'],
};

const MECHANIC_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING' },
    description: { type: 'STRING', description: 'what it adds to the game and what consequences it has' },
    panel: { type: 'OBJECT', properties: { title: { type: 'STRING' }, elements: { type: 'ARRAY', items: PANEL_ELEMENT } }, required: ['title', 'elements'] },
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

/** What a case may put in its scene (T804): the terrain codes with their names, the modules of the things and the people. */
export interface CaseScene {
  terrains: string[];
  things: string[];
}

export async function designMechanic(c: Council, request: string, ctx: { items: string[]; mechanics: string[]; worldContext?: string; scene?: CaseScene; feedback?: string; chi?: string }, engineer?: EngineerRequest): Promise<MechanicDraft> {
  const r = await c.ask<{ name: string; description: string; panel: { title: string; elements: UiElement[] }; components_json?: string; logic: string; events?: unknown; cases?: unknown[]; missing?: unknown }>(
    'engineer',
    'mechanic.design',
    [
      `The Council introduces a mechanic into the game: «${request}».`,
      ctx.worldContext
        ? ctx.worldContext
        : `Existing things (with the slot where they are worn, if any): ${ctx.items.slice(0, 60).join(', ') || 'none'}.`,
      `Mechanics already there: ${ctx.mechanics.join(', ') || 'none'}.`,
      'Write a system module with a panel (the kernel draws it as a tab of the inventory) and its Lua logic. See your role, section "Mechanics and interfaces", and the elements of a panel under «Panels» of the API (slots, lists, a line one writes, a grid for a board or a small game; ui.slot, items.bonus, states of the wanderer). The mechanic must have real consequences in the game (e.g. armours give defence and weigh, weapons are held, a backpack gives weight).',
      'In "cases" 1-3 use cases, as examples for whoever visits the Systems Hall: the kernel runs them with your code in a miniature world (the wanderer, what they carry, the steps) and checks that the fields of "watch" really change.',
      ctx.scene ? `The scene of a case is the wanderer on plain ground, alone. Give it a "terrain" when the mechanic needs one (codes: ${ctx.scene.terrains.join(', ')}), and "entities" when it acts on something or someone (modules: ${ctx.scene.things.join(', ')}).` : '',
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
