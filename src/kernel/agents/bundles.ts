// The bundle (T788, ADR-0447; docs/design/confine-kernel-universo.md § 5.6): a mechanic the Engineer writes with what it needs to work. Its
// system and, beside it, things that stand in the world, tools with their code and a pack of plain items: up to six modules written, checked
// and accepted together, in one commit or not at all. Every manifest says its bundle (`bundle`), so they are withdrawn together.
// The kernel, not the Engineer, makes every manifest (rule 5: the shape is guaranteed); what the Engineer writes is their content. Nothing here
// touches a universe: what is checked is handed to the kernel, which writes it inside the lanes of the task (rule 8f).

import type { Schema } from '../ai/models';
import { readsAim } from '../aim';
import { BUNDLE_RE, saidEvents } from '../contract';
import { GLANCE_FIELD } from '../glance';
import { internalComponents, internalValues } from '../internalNames';
import { luaFor0_5, luaFor0_7 } from '../migrations';
import { panelsOf } from '../modulepanel';
import { eventsOf } from '../timers';
import { knownLibrary, librariesIn, LIBRARY_PREFIX, type KnownLibrary } from '../libraries';
import type { ReportedGap } from '../shortfalls';
import { ITEM_CATEGORIES, type FileMap, type ItemDef, type LibraryExport, type Manifest, type UiPanel } from '../types';
import { toItemDef } from './content';
import { assembleManifest, CONTROLS, moduleId, slug, type Concept, type PhysicsSpec } from './forge';
import { cleanPanel } from './panels';

/** The ceilings of a bundle (§ 5.6): what is over one goes back to the Engineer with the reason, never cut in silence. */
export const BUNDLE_LIMITS = {
  /** Its modules, the system among them. */
  modules: 6,
  /** The things that stand in the world. */
  things: 3,
  /** The tools with their code. */
  tools: 3,
  /** The plain items of its pack. */
  goods: 8,
  /** The lines of Lua of all its modules together. */
  lines: 600,
  /** The cases the bench stages of it (three for a mechanic alone, as ever). */
  cases: 5,
} as const;

const ACTION: Schema = { type: 'OBJECT', properties: { id: { type: 'STRING' }, label: { type: 'STRING' }, requires: { type: 'STRING', description: 'the name of an item one needs for it, if any' } }, required: ['id', 'label'] };
const PANELS_JSON: Schema = {
  type: 'STRING',
  description: 'only for what one uses through a screen of its own (a terminal, a board, a counter one chooses the wares at): its panels as a JSON list, [{"id":"counter","title":"…","elements":[…]}], the elements as under «Panels» of the API; its code opens one with ui.open(user, "counter", {entity = id})',
};

/** A thing of a bundle, as the Engineer writes it: what stands in the world for the mechanic (a stall, a board, a terminal, a lever). */
export const BUNDLE_THING: Schema = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING', description: 'in the language of the world' },
    description: { type: 'STRING', description: 'what it is, as who lives in the world would say it' },
    glance: GLANCE_FIELD,
    look: { type: 'STRING', description: 'what it is made like: shape, proportions, materials, colours (the Sculptor makes a model of it); no writing on it' },
    solid: { type: 'BOOLEAN', description: 'whether it stops who walks' },
    takeable: { type: 'BOOLEAN', description: 'true if a wanderer could lift it and set it down elsewhere' },
    actions: { type: 'ARRAY', items: ACTION, description: 'what one does with it from the menu (E), at most 4: the id in English, the label in the language of the world; M.on_act(id, user, action) hears them. With none, M.on_interact(id, user) if its code has it, else it is only looked at' },
    components_json: { type: 'STRING', description: 'the components it is born with, as JSON, optional' },
    logic: { type: 'STRING', description: 'its logic.lua (return M)' },
    events: { type: 'ARRAY', items: { type: 'STRING' }, description: 'only if its logic has on_event: the events it listens to' },
    panels_json: PANELS_JSON,
  },
  required: ['name', 'description', 'look', 'logic'],
};

/** A tool of a bundle: what a wanderer carries and uses, with its code. */
export const BUNDLE_TOOL: Schema = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING', description: 'in the language of the world' },
    description: { type: 'STRING' },
    glance: GLANCE_FIELD,
    look: { type: 'STRING', description: 'what it is made like (the Sculptor makes a model of it); no writing on it' },
    weight: { type: 'NUMBER', description: 'in inventory units (the wanderer carries 20 without slowing down)' },
    stackable: { type: 'BOOLEAN' },
    controls: {
      type: 'ARRAY',
      description: 'one or two: "use" is M.on_use(user, item), from the inventory; "action" is M.on_action(user, target, item), held, on what is in front',
      items: { type: 'OBJECT', properties: { action: { type: 'STRING', enum: [...CONTROLS] }, description: { type: 'STRING', description: 'what it does, in the language of the world' } }, required: ['action', 'description'] },
    },
    components_json: { type: 'STRING', description: 'its components, as JSON, optional' },
    logic: { type: 'STRING', description: 'its logic.lua (return M)' },
    events: { type: 'ARRAY', items: { type: 'STRING' }, description: 'only if its logic has on_event: the events it listens to' },
    panels_json: PANELS_JSON,
  },
  required: ['name', 'description', 'look', 'controls', 'logic'],
};

/** A plain item of the pack of a bundle: no code of its own (a token, a ticket, a ware, a piece of a game). */
export const BUNDLE_GOOD: Schema = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING', description: 'in the language of the world: its id is item.<name in lower case, - for what is not a letter or a digit>' },
    description: { type: 'STRING', description: 'what one sees of it, one sentence, and what it is for' },
    category: { type: 'STRING', enum: internalValues('categorie') },
    weight: { type: 'NUMBER' },
    stack: { type: 'INTEGER', description: 'how many go in one place of the bag (1: one)' },
    tags: { type: 'ARRAY', items: { type: 'STRING' } },
    look: { type: 'STRING' },
  },
  required: ['name', 'description', 'category'],
};

/** The library of a bundle (T789, ADR-0457): the rules its modules share, written once. */
export const BUNDLE_LIBRARY: Schema = {
  type: 'OBJECT',
  description: 'only if two or more of your modules need the same rules (what a hand is worth, whether a move is allowed): their functions, written once; your modules call them as lib.<name>.<function>(…). Pure: they take values and give values back, no ecs, world, items nor any other table of the API but lib',
  properties: {
    name: { type: 'STRING', description: 'one word, lower-case English letters and digits (e.g. "draughts")' },
    description: { type: 'STRING', description: 'what it is for, in English' },
    functions: {
      type: 'ARRAY',
      description: 'every function of its M',
      items: { type: 'OBJECT', properties: { name: { type: 'STRING' }, args: { type: 'STRING', description: 'e.g. "board, from, to"' }, returns: { type: 'STRING' }, doc: { type: 'STRING' } }, required: ['name', 'args', 'returns', 'doc'] },
    },
    logic: { type: 'STRING', description: 'its logic.lua (return M), with no state of its own' },
  },
  required: ['name', 'functions', 'logic'],
};

/** The fields a bundle adds to the answer of a mechanic (`MECHANIC_SCHEMA`): all of them optional, a mechanic alone gives none. */
export const BUNDLE_FIELDS: Record<string, Schema> = {
  things: { type: 'ARRAY', items: BUNDLE_THING, description: `only if the mechanic needs things that stand in the world, at most ${BUNDLE_LIMITS.things}: each a module of its own, obj.<its name in lower case, - for what is not a letter or a digit>, which your code may put down with world.place` },
  tools: { type: 'ARRAY', items: BUNDLE_TOOL, description: `only if the mechanic needs tools with a code of their own, at most ${BUNDLE_LIMITS.tools}: each a module item.<its name>` },
  library: BUNDLE_LIBRARY,
  pack: { type: 'ARRAY', items: BUNDLE_GOOD, description: `only if the mechanic needs plain items the world does not have (a token, a ticket, a ware), at most ${BUNDLE_LIMITS.goods}: each item.<its name>, for inventory.add and inventory.count` },
};

/** What the Engineer is told of a bundle, in the changing part of the request. */
export const BUNDLE_NOTE = `A mechanic may come with what it needs to work, written here and accepted together, all or nothing: "things" that stand in the world (a stall, a board, a terminal), "tools" with their code, a "pack" of plain items, a "library" of the rules two of them share. At most ${BUNDLE_LIMITS.modules} modules in all with the system, ${BUNDLE_LIMITS.lines} lines of Lua together. Only what the mechanic cannot do without, and nothing the world has already (use its ids). An id you name in your code must be of the world or of this answer. A mechanic one uses only through a thing of its own may have a panel with no elements: then it has no tab.`;

export interface ThingDraft {
  name: string;
  description: string;
  /** What one sees of it in passing (T838). */
  glance?: string;
  look: string;
  solid: boolean;
  takeable: boolean;
  actions: Array<{ id: string; label: string; requires?: string }>;
  components?: Record<string, unknown>;
  logic: string;
  events: string[];
  panels: unknown;
}

export interface ToolDraft {
  name: string;
  description: string;
  glance?: string;
  look: string;
  weight: number;
  stackable: boolean;
  controls: Array<{ action: string; description: string }>;
  components?: Record<string, unknown>;
  logic: string;
  events: string[];
  panels: unknown;
}

export interface LibraryDraft {
  name: string;
  description: string;
  functions: LibraryExport[];
  logic: string;
}

/** What a bundle has beside its system, as the Engineer wrote it. */
export interface BundleParts {
  things: ThingDraft[];
  tools: ToolDraft[];
  library?: LibraryDraft;
  goods: unknown[];
}

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const said = (v: unknown, most: number): string => String(v ?? '').trim().slice(0, most);
/** The Engineer's Lua with the names of today (the ports of the contracts 0.5 and 0.7, as for every code it writes). */
const lua = (v: unknown): string => luaFor0_7(luaFor0_5(String(v ?? '')));

function json(v: unknown): unknown {
  if (typeof v !== 'string') return v;
  try {
    return JSON.parse(v);
  } catch {
    return undefined;
  }
}

function components(v: unknown): Record<string, unknown> | undefined {
  const c = json(v);
  return isRecord(c) && Object.keys(c).length ? (internalComponents(c) as Record<string, unknown>) : undefined;
}

/** The parts of a bundle of an answer: one more than each ceiling is kept, so that what is over is said and not cut. */
export function readBundleParts(r: { things?: unknown; tools?: unknown; pack?: unknown; library?: unknown }): BundleParts {
  const list = (v: unknown, most: number): Record<string, unknown>[] => (Array.isArray(v) ? v : []).filter(isRecord).slice(0, most + 1);
  return {
    things: list(r.things, BUNDLE_LIMITS.things).map((t) => ({
      name: said(t.name, 40),
      description: said(t.description, 300),
      ...(said(t.glance, 600) ? { glance: said(t.glance, 600) } : {}),
      look: said(t.look ?? t.description, 300),
      solid: t.solid === true,
      takeable: t.takeable === true,
      actions: (Array.isArray(t.actions) ? t.actions : []).filter(isRecord).slice(0, 4).map((a) => ({ id: said(a.id ?? a.label, 40), label: said(a.label ?? a.id, 40), ...(said(a.requires, 40) ? { requires: said(a.requires, 40) } : {}) })),
      components: components(t.components_json ?? t.components),
      logic: lua(t.logic),
      events: saidEvents(t.events),
      panels: json(t.panels_json ?? t.panels),
    })),
    tools: list(r.tools, BUNDLE_LIMITS.tools).map((t) => ({
      name: said(t.name, 40),
      description: said(t.description, 300),
      ...(said(t.glance, 600) ? { glance: said(t.glance, 600) } : {}),
      look: said(t.look ?? t.description, 300),
      weight: typeof t.weight === 'number' && Number.isFinite(t.weight) ? t.weight : 1,
      stackable: t.stackable === true,
      controls: (Array.isArray(t.controls) ? t.controls : []).filter(isRecord).slice(0, 2).map((c) => ({ action: said(c.action, 12), description: said(c.description, 120) })),
      components: components(t.components_json ?? t.components),
      logic: lua(t.logic),
      events: saidEvents(t.events),
      panels: json(t.panels_json ?? t.panels),
    })),
    goods: list(r.pack, BUNDLE_LIMITS.goods),
    ...libraryOf(r.library),
  };
}

/** The library of an answer (T789); an empty one, which a model may give for a field it does not need, is none. */
function libraryOf(raw: unknown): { library?: LibraryDraft } {
  if (!isRecord(raw) || !said(raw.logic, 1)) return {};
  const functions = (Array.isArray(raw.functions) ? raw.functions : []).filter(isRecord).map((f) => ({ name: said(f.name, 40), args: said(f.args, 200), returns: said(f.returns, 200), doc: said(f.doc, 200) }));
  return { library: { name: said(raw.name, 40).replace(/^lib\./, ''), description: said(raw.description, 300), functions, logic: lua(raw.logic) } };
}

/** A module of a bundle as the kernel made it. */
export interface BundleModule {
  id: string;
  part: 'system' | 'thing' | 'tool' | 'pack' | 'library';
  manifest: Manifest;
  /** Its `logic.lua`; a pack has none. */
  logic?: string;
}

/** A mechanic as the kernel reads it (`designMechanic`), with the parts of its bundle. */
export interface BundleDraft extends BundleParts {
  name: string;
  description: string;
  panel: { title?: string; elements?: unknown[] };
  components?: Record<string, unknown>;
  logic: string;
  events: string[];
  cases: unknown[];
  missing?: ReportedGap[];
}

/** A bundle the kernel made of a draft: its modules, the system first, and why it would not enter (none: it would). */
export interface CheckedBundle {
  /** Its name, the one every manifest of it says. */
  id: string;
  draft: BundleDraft;
  modules: BundleModule[];
  errors: string[];
}

/** What the kernel knows of the universe a bundle would enter. */
export interface BundleWorld {
  /** The ids of its modules. */
  ids: ReadonlySet<string>;
  /** The things, the people and the items a code may name: the ids of its entity and item modules and of its items. */
  named: ReadonlySet<string>;
  /** What a slot may accept that some item of the world answers to: the places, the categories and the tags of its items. */
  fits: ReadonlySet<string>;
  /** The validator on a forged module (`Validator.validateForged`); `bare`: a system whose way in is another module of its bundle. */
  validate(manifest: Manifest, logic: string, opts: { system?: boolean; bare?: boolean; library?: boolean; libraries?: readonly KnownLibrary[] }): string[];
  /** The validator on a manifest alone (`Validator.parseManifest`). */
  manifestErrors(manifest: Manifest): string[];
  /** What a text of the world says that breaks the fourth wall, by the words the kernel knows (`metaBreak`), or undefined. */
  wall(text: string): string | undefined;
  /** What one sees of a thing (T838), as it may be read in this world (`mendGlance`): a turn of the Engineer is not worth a word of it. */
  glance?(text: unknown): { glance?: string };
}

/** The system of a mechanic: the same manifest `Kernel.forgeMechanic` always made, with its bundle. */
function systemManifest(id: string, bundle: string, d: BundleDraft, logic: string, panel: UiPanel | undefined): Manifest {
  return {
    id,
    name: d.name,
    kind: 'system',
    version: '0.1.0',
    origin: 'agente',
    description: d.description,
    logic: 'logic.lua',
    order: 60,
    bundle,
    ...(eventsOf(d.events, logic).length ? { events: eventsOf(d.events, logic) } : {}),
    ...(readsAim(logic) ? { aim: true } : {}),
    ...(librariesIn(logic).length ? { uses: librariesIn(logic) } : {}),
    ...(panel ? { ui: panel } : {}),
  };
}

const STILL: PhysicsSpec = { solid: false, pushable: false, mass: 20, friction: 0.6, radius: 0.4, speed: 0, weight: 1, stackable: false, max_stack: 1, equippable: false };

/** A manifest of the Forge as a part of a bundle: it is where it is put, never where the places would draw it; and it says its bundle. */
function ofBundle(m: Manifest, bundle: string): Manifest {
  const { spawn: _spawn, ...rest } = m;
  return { ...rest, bundle };
}

/** The code of a part as the Forge's own (`CodeSpec`): its panels are mended and put in the manifest by `assembleManifest`. */
const codeOf = (t: ThingDraft | ToolDraft) => ({ logic: t.logic, ...(t.components ? { components_json: JSON.stringify(t.components) } : {}), events: t.events, panels: t.panels });

function thingManifest(id: string, bundle: string, t: ThingDraft): Manifest {
  const interacts = /function\s+M\.on_interact\b|M\.on_interact\s*=\s*function/.test(t.logic);
  const concept: Concept = {
    name: t.name,
    type: 'object',
    description: t.description,
    ...(t.glance ? { glance: t.glance } : {}),
    lore: '',
    look: t.look,
    context: { terrains: [], places: '', rarity: 0 },
    interaction: !t.actions.length && interacts ? 'use' : 'none',
    controls: [],
    actions: t.actions,
    tags: [],
    takeable: t.takeable,
    vehicle: 'none',
  };
  return ofBundle(assembleManifest(id, concept, { ...STILL, solid: t.solid }, codeOf(t), [], 'agente'), bundle);
}

function toolManifest(id: string, bundle: string, t: ToolDraft): Manifest {
  const concept: Concept = { name: t.name, type: 'item', description: t.description, ...(t.glance ? { glance: t.glance } : {}), lore: '', look: t.look, context: { terrains: [], places: '', rarity: 0 }, interaction: 'none', controls: t.controls, tags: [] };
  return ofBundle(assembleManifest(id, concept, { ...STILL, weight: t.weight, stackable: t.stackable, max_stack: t.stackable ? 20 : 1 }, codeOf(t), [], 'agente'), bundle);
}

const defines = (logic: string, hook: string): boolean => new RegExp(`function\\s+M\\.${hook}\\b|M\\.${hook}\\s*=\\s*function`).test(logic);

/** The Lua of a module without its comments: what is left of the text is what runs. */
const uncommented = (logic: string): string => logic.replace(/--\[\[[\s\S]*?\]\]|--[^\n]*/g, '');

/**
 * The ids a code names that neither the universe nor its bundle has (§ 5.6: the references among the modules are checked): the texts between
 * quotes that are written as an id of a thing, a person or an item (`item.gettone`, `obj.banco`), of the families the world has. The first
 * rows of the Engineer's bench guessed the id of a coin, and the button answered for ever that one had none.
 */
export function unknownIds(logic: string, known: ReadonlySet<string>): string[] {
  const families = new Set(['item', 'obj', 'npc', ...[...known].map((id) => id.split('.')[0])]);
  const out = new Set<string>();
  for (const m of uncommented(logic).matchAll(/(["'])([a-z]+\.[a-z0-9][a-z0-9_-]*)\1/g)) if (families.has(m[2].split('.')[0]) && !known.has(m[2])) out.add(m[2]);
  return [...out];
}

/**
 * A bundle of a draft: the kernel names its modules and makes their manifests, then checks them one by one and together. Why it would not
 * enter, each reason for the Engineer to read: the ceilings, the validator on every module, what a code names that is nowhere, a slot nothing
 * fits, a function a thing promises and does not have, a word that is not of the world.
 */
export function checkBundle(d: BundleDraft, world: BundleWorld): CheckedBundle {
  const errors: string[] = [];
  const seen = <T extends { glance?: string }>({ glance, ...t }: T): T => ({ ...t, ...(world.glance ? world.glance(glance) : glance ? { glance } : {}) }) as T;
  const taken = new Set(world.ids);
  let id = `mech.${slug(d.name)}`;
  while (taken.has(id)) id += '-2';
  taken.add(id);
  const bundle = id.slice('mech.'.length);
  const others = d.things.length + d.tools.length;

  // The system: with its tab, or without one where what one uses is a thing or a tool of its bundle.
  const given = Array.isArray(d.panel?.elements) && d.panel.elements.length > 0;
  const cleaned = given ? cleanPanel(d.panel, slug(d.name)) : { errors: [] as string[] };
  errors.push(...cleaned.errors);
  const panel = 'panel' in cleaned ? cleaned.panel : undefined;
  if (!panel && !others) errors.push('nessun pannello');
  const logic = d.logic.endsWith('\n') ? d.logic : `${d.logic}\n`;
  const modules: BundleModule[] = [{ id, part: 'system', manifest: systemManifest(id, bundle, d, logic, panel), logic }];

  if (d.things.length > BUNDLE_LIMITS.things) errors.push(`al più ${BUNDLE_LIMITS.things} cose in un pacchetto`);
  if (d.tools.length > BUNDLE_LIMITS.tools) errors.push(`al più ${BUNDLE_LIMITS.tools} strumenti in un pacchetto`);
  if (d.goods.length > BUNDLE_LIMITS.goods) errors.push(`al più ${BUNDLE_LIMITS.goods} oggetti nel pacchetto di dati`);
  for (const t of d.things.slice(0, BUNDLE_LIMITS.things)) {
    if (!t.name) {
      errors.push('una cosa del pacchetto non ha nome');
      continue;
    }
    const tid = moduleId({ name: t.name, type: 'object' } as Concept, [...taken]);
    // The id its code names is the one of its name: where the world has it already the Engineer gives another name, the kernel never another id.
    if (tid !== `obj.${slug(t.name)}`) errors.push(`il mondo ha già «obj.${slug(t.name)}»: dai alla cosa «${t.name}» un altro nome`);
    taken.add(tid);
    modules.push({ id: tid, part: 'thing', manifest: thingManifest(tid, bundle, seen(t)), logic: t.logic.endsWith('\n') ? t.logic : `${t.logic}\n` });
    // What a thing promises, its code has.
    if (t.actions.length && !defines(t.logic, 'on_act')) errors.push(`${tid}: ha "actions" ma manca la funzione M.on_act(id, user, action)`);
  }
  for (const t of d.tools.slice(0, BUNDLE_LIMITS.tools)) {
    if (!t.name) {
      errors.push('uno strumento del pacchetto non ha nome');
      continue;
    }
    const tid = moduleId({ name: t.name, type: 'item' } as Concept, [...taken, ...world.named]);
    if (tid !== `item.${slug(t.name)}`) errors.push(`il mondo ha già «item.${slug(t.name)}»: dai allo strumento «${t.name}» un altro nome`);
    taken.add(tid);
    modules.push({ id: tid, part: 'tool', manifest: toolManifest(tid, bundle, seen(t)), logic: t.logic.endsWith('\n') ? t.logic : `${t.logic}\n` });
    if (!t.controls.length) errors.push(`${tid}: uno strumento dice in "controls" come si usa (use o action)`);
    for (const c of t.controls) if (!defines(t.logic, c.action === 'use' ? 'on_use' : 'on_action')) errors.push(`${tid}: manca la funzione M.${c.action === 'use' ? 'on_use' : 'on_action'}`);
  }
  // The pack: plain items, named as the Narrator's are (`toItemDef`), never one the world or the bundle has already.
  const goods: ItemDef[] = [];
  const itemIds = new Set([...taken, ...world.named]);
  for (const g of d.goods.slice(0, BUNDLE_LIMITS.goods)) {
    const raw = g as Record<string, unknown>;
    const def = toItemDef({ name: said(raw.name, 40), description: said(raw.description, 240), category: said(raw.category, 24), weight: raw.weight as number, stack: raw.stack as number, tags: Array.isArray(raw.tags) ? (raw.tags as string[]) : [], look: said(raw.look ?? raw.name, 200) }, itemIds);
    if (!def) errors.push('un oggetto del pacchetto di dati non ha nome');
    else {
      goods.push(def);
      if (def.id !== `item.${slug(def.name)}`) errors.push(`il mondo ha già «item.${slug(def.name)}»: usa quello, o dai all'oggetto «${def.name}» un altro nome`);
    }
  }
  if (goods.length) {
    let pid = `items.${bundle}`;
    while (taken.has(pid)) pid += '-2';
    taken.add(pid);
    modules.push({ id: pid, part: 'pack', manifest: { id: pid, name: d.name, kind: 'data', version: '0.1.0', origin: 'agente', description: d.description, bundle, items: goods } });
  }

  // The library (T789): its id is the name its modules call it by, so one the world has already goes back too.
  const libraries: KnownLibrary[] = [];
  if (d.library) {
    const l = d.library;
    const lid = LIBRARY_PREFIX + l.name;
    if (taken.has(lid)) errors.push(`il mondo ha già «${lid}»: dai alla libreria un altro nome`);
    else {
      taken.add(lid);
      const code = l.logic.endsWith('\n') ? l.logic : `${l.logic}\n`;
      const manifest: Manifest = { id: lid, name: l.name, kind: 'library', version: '0.1.0', origin: 'agente', description: l.description || d.description, logic: 'logic.lua', bundle, exports: l.functions };
      modules.push({ id: lid, part: 'library', manifest, logic: code });
      libraries.push(knownLibrary(manifest, code, `modules/${lid}/logic.lua`));
      if (!modules.some((m) => m.manifest.uses?.includes(lid))) errors.push(`nessun modulo del pacchetto usa la libreria «${lid}»`);
    }
  }

  if (modules.length > BUNDLE_LIMITS.modules) errors.push(`un pacchetto ha al più ${BUNDLE_LIMITS.modules} moduli, questo ne ha ${modules.length}`);
  const lines = modules.reduce((n, m) => n + (m.logic ? m.logic.trimEnd().split('\n').length : 0), 0);
  if (lines > BUNDLE_LIMITS.lines) errors.push(`un pacchetto ha al più ${BUNDLE_LIMITS.lines} righe di Lua in tutto, questo ne ha ${lines}`);

  // The validator on each (rule 2), as on every module the Forge makes.
  for (const m of modules) {
    if (m.part === 'pack') errors.push(...world.manifestErrors(m.manifest));
    else errors.push(...world.validate(m.manifest, m.logic!, m.part === 'system' ? { system: true, bare: others > 0, libraries } : m.part === 'library' ? { library: true } : { libraries }));
  }
  // The references among them (§ 5.6): an id a code names is of the universe or of the bundle.
  const known = new Set([...world.named, ...modules.filter((m) => m.part !== 'pack').map((m) => m.id), ...goods.map((g) => g.id)]);
  for (const m of modules) {
    if (!m.logic) continue;
    const missing = unknownIds(m.logic, known);
    if (missing.length) errors.push(`${m.id}: ${missing.map((x) => `«${x}»`).join(', ')} non ${missing.length > 1 ? 'esistono' : 'esiste'}, né nel mondo né in questo pacchetto${goods.length || others ? ` (il pacchetto ha: ${[...known].filter((k) => !world.named.has(k)).join(', ')})` : ''}`);
  }
  // A slot something can go in: a place, a category or a tag an item of the world or of the pack answers to.
  const fits = new Set([...world.fits, ...goods.flatMap((g) => [g.category, ...g.tags, ...(g.slot ? [g.slot] : [])])]);
  for (const m of modules)
    for (const p of panelsOf(m.manifest))
      for (const e of p.elements) if (e.type === 'slot' && e.accepts?.length && !e.accepts.some((a) => fits.has(a))) errors.push(`${m.id}: nello slot «${e.id}» non entra niente: nessun oggetto del mondo né del pacchetto è ${e.accepts.map((a) => `«${a}»`).join(' o ')}`);
  // Inside the world nothing knows of the other table (rule 0): the words the kernel knows, on what the world will read of it.
  const meta = world.wall(bundleTexts({ id: bundle, draft: d, modules, errors: [] }));
  if (meta) errors.push(`rompe la quarta parete («${meta}»): dentro il mondo nessuno sa di codice, simulazioni o del Concilio`);
  return { id: bundle, draft: d, modules, errors: [...new Set(errors)] };
}

/** What the world will read of a bundle: the names, the descriptions, the labels of its panels and of its actions. */
export function bundleTexts(b: CheckedBundle): string {
  const out: string[] = [];
  for (const m of b.modules) {
    // A library is code: nobody in the world reads its name.
    if (m.part === 'library') continue;
    out.push(m.manifest.name, m.manifest.description ?? '');
    for (const p of panelsOf(m.manifest)) out.push(p.title, ...p.elements.map((e) => e.label ?? ''));
    for (const a of m.manifest.actions ?? []) out.push(a.label);
    for (const it of m.manifest.items ?? []) out.push(it.name, it.description);
  }
  return out.filter(Boolean).join(' · ');
}

/** The files of a bundle, as the kernel writes them: for each module its manifest and, where it has one, its logic. Nothing else, nowhere else. */
export function bundleFiles(b: CheckedBundle): FileMap {
  const out: FileMap = {};
  for (const m of b.modules) {
    out[`modules/${m.id}/manifest.json`] = JSON.stringify(m.manifest, null, 2) + '\n';
    if (m.logic !== undefined) out[`modules/${m.id}/logic.lua`] = m.logic;
  }
  return out;
}

/** The panels a case of a bundle may act on: those of every module of it, the system's first. */
export const bundlePanels = (b: CheckedBundle): UiPanel[] => b.modules.flatMap((m) => [...panelsOf(m.manifest)]);

/** The bundle a manifest belongs to: the one it says, or, for a mechanic written before the bundles, the one of its name alone. */
export function bundleOf(m: Pick<Manifest, 'id' | 'bundle' | 'kind' | 'origin'>): string | undefined {
  if (typeof m.bundle === 'string' && BUNDLE_RE.test(m.bundle)) return m.bundle;
  return m.kind === 'system' && m.origin === 'agente' && m.id.startsWith('mech.') ? m.id.slice('mech.'.length) : undefined;
}

/** What may go in a slot, of the items a world has: their places, their categories, their tags. */
export function slotFits(items: Iterable<Pick<ItemDef, 'category' | 'tags' | 'slot'>>): Set<string> {
  const out = new Set<string>([...internalValues('posti'), ...ITEM_CATEGORIES]);
  for (const it of items) {
    for (const t of it.tags ?? []) out.add(t);
    if (it.slot) out.add(it.slot);
  }
  return out;
}
