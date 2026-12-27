// The quarters of the regions and the typologies that grow with the world (T595, M5 of docs/design/strutture-modulari.md § 11; ADR-0302;
// D2 A and D10 A to T568). The first time a place of a region would be a complex, the Cartographer chooses the region's quarter among the
// module's (`region.quarter`): how often each massing stands there and how often each typology dresses a building («palazzine 60 %,
// popolari 30 %, una villetta ogni tanto»), or writes a new one; a region that wants a kind of building the module has not may ask for a
// typology (the Architect its forms, `typology.forms`; the Artist its palette from its style guide, `typology.palette`) and for a massing
// (the Architect, `massing.write`), within the new structures of the hour (ADR-0247). The kernel holds what comes to its checks
// (`quartersErrors`, `typologyErrors`, `proveTypology`, `proveMassing`): what does not hold goes back once with the reason (rule 2), then
// the region takes a quarter of the module by the kernel's rule.

import type { Schema } from '../ai/models';
import { BUILDING_USES, ROOM_USES, type BuildingUse, type RoomUse } from '../brickfabric';
import { complexSet, COMPLEX_LIMITS, PALETTE_KEYS, PLINTHS, ROOF_SHAPES, proveTypology, quartersErrors, STAIRWELLS, typologiesErrors, WINDOW_KINDS, type ComplexModule, type QuarterSpec, type TypologyPalette, type TypologySpec } from '../complex';
import { BRICK_PROPS, brickSetErrors, loadBricks, propBox, VARIANT_FAMILIES, variantProblems, type Brick, type BrickProp, type BrickSet, type BrickSetSpec, type BrickSpec } from '../bricks';
import { walkBrick } from '../brickproof';
import { propPlace, type PropPlace } from '../complexprops';
import { hashStr } from '../rng';
import type { Council } from './council';
import { likeTypology, writePlan } from './plans';
import type { StoreyPlanSpec, UnitTypeSpec } from '../complexplan';

export const QUARTER_TASK = 'region.quarter';
export const TYPOLOGY_FORMS_TASK = 'typology.forms';
export const TYPOLOGY_PALETTE_TASK = 'typology.palette';
export const MASSING_WRITE_TASK = 'massing.write';
export const BRICK_TASK = 'set.brick';

/** The places a variant of a bay may be asked for (T595). */
const VARIANT_PLACES: readonly PropPlace[] = ['roof', 'yard', 'garden', 'street', 'lane'];

/** What the Cartographer says when it chooses an existing quarter (the schema's value for a new one). */
export const NEW_QUARTER = 'new';

/** A region as the Cartographer is told it. */
export interface QuarterRegion {
  id: string;
  name: string;
  description: string;
  environment?: string;
}

/** A typology a region asks for (the Cartographer's words), and the massing it dresses. */
export interface TypologyWish {
  name: string;
  look: string;
  use: BuildingUse;
  massing: string;
  weight: number;
}

/** A massing a region asks for, on the lot of a place. */
export interface MassingWish {
  concept: string;
  look: string;
  weight: number;
}

/** The Cartographer's choice for a region: a quarter of the module, or a new one with what it asks to grow. */
export interface QuarterChoice {
  quarter: QuarterSpec;
  fresh: boolean;
  typology?: TypologyWish;
  massing?: MassingWish;
  brick?: BrickWish;
}

/** A simple name from words (`quartersErrors`' `NAME_RE`), not among `taken`. */
export function simpleName(words: string, taken: ReadonlySet<string>, fallback = 'quartiere'): string {
  let name = words.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32) || fallback;
  if (!/^[a-z0-9]/.test(name)) name = `q-${name}`.slice(0, 32);
  const base = name;
  for (let n = 2; taken.has(name); n++) name = `${base}-${n}`;
  return name;
}

/**
 * The kernel's rule for a region (rule 7; the local models' answer): a quarter of the module drawn from the region's id (shared seeds: the
 * same region the same quarter on every machine), or none when the module has none (its own weights then).
 */
export function ruleQuarter(mod: Pick<ComplexModule, 'quarters'>, regionId: string): QuarterSpec | undefined {
  return mod.quarters.length ? mod.quarters[hashStr(`quarter|${regionId}`) % mod.quarters.length] : undefined;
}

/** The schema of the choice: an existing quarter by name, or a new one; what may grow only when the hour lets it (`grow`). */
export function quarterSchema(mod: Pick<ComplexModule, 'quarters' | 'massings' | 'typologies'>, grow: boolean): Schema {
  const massings = mod.massings.map((m) => m.name), typologies = mod.typologies.map((t) => t.id);
  return {
    type: 'OBJECT',
    properties: {
      quarter: { type: 'STRING', enum: [...mod.quarters.map((q) => q.name), NEW_QUARTER], description: `the name of a quarter of the list, or "${NEW_QUARTER}" for a quarter of your own` },
      name: { type: 'STRING', description: 'a new quarter: a simple name (lowercase letters, digits and dashes)' },
      concept: { type: 'STRING', description: `a new quarter: what the people of the world call it, in the language of the world, at most ${COMPLEX_LIMITS.concept} characters` },
      massings: { type: 'ARRAY', description: 'a new quarter: how often each massing stands in a place of the region, 0-1', items: { type: 'OBJECT', properties: { massing: { type: 'STRING', enum: massings }, weight: { type: 'NUMBER' } }, required: ['massing', 'weight'] } },
      typologies: { type: 'ARRAY', description: 'a new quarter: how often each typology dresses a building, 0-1', items: { type: 'OBJECT', properties: { typology: { type: 'STRING', enum: typologies }, weight: { type: 'NUMBER' } }, required: ['typology', 'weight'] } },
      ...(grow
        ? {
            typology: {
              type: 'OBJECT',
              description: 'only if no typology of the list suits the region: the kind of building it needs, to be designed',
              properties: { name: { type: 'STRING' }, look: { type: 'STRING' }, use: { type: 'STRING', enum: [...BUILDING_USES] }, massing: { type: 'STRING', enum: massings }, weight: { type: 'NUMBER' } },
              required: ['name', 'look', 'use', 'massing', 'weight'],
            },
            massing: {
              type: 'OBJECT',
              description: 'only if no massing of the list makes the quarters of the region: how its buildings stand, to be designed (on the lot of a place)',
              properties: { concept: { type: 'STRING' }, look: { type: 'STRING' }, weight: { type: 'NUMBER' } },
              required: ['concept', 'look', 'weight'],
            },
            brick: {
              type: 'OBJECT',
              description: 'only if the region has a look of its own in its open bays (a terrace with a water tower, a yard with a pergola): what one of them holds, and on what share of them',
              properties: { place: { type: 'STRING', enum: [...VARIANT_PLACES] }, look: { type: 'STRING' }, weight: { type: 'NUMBER' } },
              required: ['place', 'look', 'weight'],
            },
          }
        : {}),
    },
    required: ['quarter'],
  };
}

const weightOf = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
};
const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');

/** The weights of a list of `{ <key>, weight }`, only of names the module has. */
function weightsOf(raw: unknown, key: 'massing' | 'typology', known: readonly string[]): Record<string, number> {
  const out: Record<string, number> = {};
  if (!Array.isArray(raw)) return out;
  for (const w of raw) {
    const name = w && typeof w === 'object' ? (w as Record<string, unknown>)[key] : undefined;
    if (typeof name === 'string' && known.includes(name)) out[name] = weightOf((w as { weight?: unknown }).weight);
  }
  return out;
}

/** The Cartographer's answer as the kernel reads it, or why not. `grow` false: what it asks to grow is not read. */
export function readQuarter(raw: unknown, mod: Pick<ComplexModule, 'quarters' | 'massings' | 'typologies'>, grow: boolean): QuarterChoice | { error: string } {
  if (!raw || typeof raw !== 'object') return { error: 'la risposta non è un oggetto' };
  const a = raw as Record<string, unknown>;
  const massings = mod.massings.map((m) => m.name), typologies = mod.typologies.map((t) => t.id);
  const existing = mod.quarters.find((q) => q.name === a.quarter);
  if (existing) return { quarter: existing, fresh: false };
  if (a.quarter !== NEW_QUARTER) return { error: `quarter, uno di ${[...mod.quarters.map((q) => q.name), NEW_QUARTER].join(', ')}` };
  const quarter: QuarterSpec = {
    name: simpleName(text(a.name, 40) || text(a.concept, 40), new Set(mod.quarters.map((q) => q.name))),
    concept: text(a.concept, COMPLEX_LIMITS.concept),
    massings: weightsOf(a.massings, 'massing', massings),
    typologies: weightsOf(a.typologies, 'typology', typologies),
  };
  let typology: TypologyWish | undefined;
  let massing: MassingWish | undefined;
  if (grow && a.typology && typeof a.typology === 'object') {
    const t = a.typology as Record<string, unknown>;
    const name = text(t.name, 120), look = text(t.look, 400);
    if (name && (BUILDING_USES as readonly unknown[]).includes(t.use) && typeof t.massing === 'string' && massings.includes(t.massing)) typology = { name, look: look || name, use: t.use as BuildingUse, massing: t.massing, weight: weightOf(t.weight) || 0.5 };
  }
  let brick: BrickWish | undefined;
  if (grow && a.brick && typeof a.brick === 'object') {
    const b = a.brick as Record<string, unknown>;
    const look = text(b.look, 300);
    if (look && (VARIANT_PLACES as readonly unknown[]).includes(b.place)) brick = { place: b.place as PropPlace, look, weight: weightOf(b.weight) || 0.3 };
  }
  if (grow && a.massing && typeof a.massing === 'object') {
    const m = a.massing as Record<string, unknown>;
    const concept = text(m.concept, COMPLEX_LIMITS.concept);
    if (concept) massing = { concept, look: text(m.look, 400) || concept, weight: weightOf(m.weight) || 0.5 };
  }
  // A quarter whose typologies are all to be written holds once its typology comes; the check waits for what grows.
  const errors = quartersErrors([quarter], massings, typologies).filter((e) => !(typology && /typologies, almeno uno/.test(e)) && !(massing && /massings, almeno uno/.test(e)));
  if (errors.length) return { error: errors.slice(0, 3).join('; ') };
  return { quarter, fresh: true, ...(typology ? { typology } : {}), ...(massing ? { massing } : {}), ...(brick ? { brick } : {}) };
}

export interface QuarterRequest {
  mod: ComplexModule;
  region: QuarterRegion;
  /** What the world is, in a few lines. */
  world: string;
  /** Whether a new typology or massing may be asked now (the ceiling of the hour, ADR-0247). */
  grow: boolean;
  /** The quarters the regions already chose (name → how many regions), so the Cartographer varies them. */
  chosen?: Record<string, number>;
}

/**
 * Asks the Cartographer the quarter of a region (`region.quarter`): the region, the world, the module's massings, typologies and quarters; an
 * existing one, or a new one with its weights, and what it asks to grow. What does not read goes back once with the reason; then the kernel's
 * rule (`ruleQuarter`). Undefined if the module has no quarter and the Cartographer wrote none that holds.
 */
export async function chooseQuarter(c: Council, req: QuarterRequest): Promise<QuarterChoice | undefined> {
  const { mod, region } = req;
  const rule = ruleQuarter(mod, region.id);
  const weights = (w: Record<string, number>) => Object.entries(w).filter(([, v]) => v > 0).map(([k, v]) => `${k} ${Math.round(v * 100)}%`).join(', ');
  const prompt = [
    `The world: ${req.world.slice(0, 1000)}`,
    `The region «${region.name}»${region.environment ? ` (${region.environment})` : ''}: ${region.description}`,
    `Its towns are woven of quarters: every building has its typology, every place of the region one massing. Choose the quarter of this region: how often each massing stands in its places and how often each typology dresses its buildings, as this region would build them.`,
    `## The massings (how the buildings of a place stand)\n${mod.massings.map((m) => `- \`${m.name}\` (${m.ground === 'block' ? 'a block of 2 × 2 places' : 'the lot of a place'}): ${m.concept}`).join('\n')}`,
    `## The typologies (how a building looks)\n${mod.typologies.map((t) => `- \`${t.id}\` (${t.use}): ${t.name}`).join('\n')}`,
    mod.quarters.length ? `## The quarters this world already has\n${mod.quarters.map((q) => `- \`${q.name}\` «${q.concept}»${req.chosen?.[q.name] ? ` (in ${req.chosen[q.name]} region${req.chosen[q.name] === 1 ? '' : 's'})` : ''}: massings ${weights(q.massings)}; typologies ${weights(q.typologies)}`).join('\n')}` : '',
    `Write "quarter": the name of one of them when it suits the region, else "${NEW_QUARTER}" with "name", "concept", "massings" and "typologies" of your own (weights 0-1, a typology a massing does not dress is never drawn there).`,
    req.grow
      ? 'Only if no typology suits the region, describe in "typology" the kind of building it needs (name and look in the language of the world, its use, the massing it dresses, its weight): the Architect and the Artist will design it. Likewise "massing", only if no massing makes its quarters, and "brick", only if its terraces, yards, gardens or streets have a look of their own. Most regions need none of them.'
      : 'The world builds no new kind of building now: choose among these.',
  ].filter(Boolean).join('\n\n');
  const schema = quarterSchema(mod, req.grow);
  let ask = prompt;
  for (let calls = 1; calls <= 2; calls++) {
    let answer: unknown;
    try {
      answer = await c.ask<unknown>('cartographer', QUARTER_TASK, ask, schema, { temperature: 0.5, data: { region: region.id, pick: rule?.name ?? NEW_QUARTER, quarters: mod.quarters.map((q) => q.name), massings: mod.massings.map((m) => m.name), typologies: mod.typologies.map((t) => t.id) } });
    } catch (e) {
      c.say('kernel', 'errore', `il quartiere di «${region.name}»: ${(e as Error).message}`, 'cartographer', QUARTER_TASK);
      break;
    }
    const read = readQuarter(answer, mod, req.grow);
    let why: string;
    if ('error' in read) why = read.error;
    else {
      const broken = read.fresh ? await c.fourthWall([read.quarter.concept, read.typology?.name, read.typology?.look, read.massing?.concept, read.brick?.look].filter(Boolean).join(' · ')) : undefined;
      if (!broken) return read;
      why = `rompe la quarta parete: ${broken}`;
    }
    c.say('kernel', 'scarta', `quartiere di «${region.name}»: ${why.slice(0, 300)}`, 'cartographer', QUARTER_TASK);
    ask = `${prompt}\n\nYour answer before does not hold: ${why}. Answer again.`;
  }
  return rule ? { quarter: rule, fresh: false } : undefined;
}

// ---------------------------------------------------------------- a typology the Council writes

/** The forms of a typology, as the Architect writes them (the palette is the Artist's). */
export type TypologyForms = Omit<TypologySpec, 'id' | 'name' | 'use' | 'palette' | 'massings'>;

const ROOM_ENUM = [...ROOM_USES];
/** The windows of a building one lives in: never the slit of what defends (T837). */
const HOUSE_WINDOWS = WINDOW_KINDS.filter((w) => w !== 'slit');
const STRING_PITCH = ['1', '2', '0.5'];

export function formsSchema(): Schema {
  return {
    type: 'OBJECT',
    properties: {
      window: { type: 'STRING', enum: HOUSE_WINDOWS, description: 'the window of every bay: shutters, framed, ribbon (a band across the facade), glazing (a glass wall), small, twin, arched, porthole' },
      pitch: { type: 'STRING', enum: STRING_PITCH, description: 'windows per bay: 1, 2, or 0.5 (one every other bay)' },
      sill: { type: 'INTEGER', description: 'voxels from the floor to the sill (a storey is 32): at least 3' },
      height: { type: 'INTEGER', description: 'the window\'s height in voxels; sill + height at most 30' },
      width: { type: 'INTEGER', description: 'the window\'s width in voxels (a bay is 32 wide; half with pitch 2; 8 voxels less with shutters)' },
      balconies: { type: 'STRING', enum: ['none', 'first', 'all', 'top'], description: 'balconies only with French windows: window shutters or framed' },
      courses: { type: 'BOOLEAN', description: 'string courses between the storeys' },
      cornice: { type: 'STRING', enum: ['cornice', 'plain', 'eaves', 'none'] },
      plinth: { type: 'STRING', enum: [...PLINTHS] },
      ground: { type: 'STRING', enum: ['shops', 'dwelling', 'pilotis'], description: 'the ground storey: shops (a shop wants it), rooms, or pillars' },
      roof: { type: 'STRING', enum: [...ROOF_SHAPES] },
      slope: { type: 'STRING', enum: ['1', '0.5'] },
      dormers: { type: 'BOOLEAN' },
      chimneys: { type: 'INTEGER', description: '0 to 4' },
      timber: { type: 'BOOLEAN', description: 'a timber frame (never on concrete)' },
      texture: { type: 'STRING', enum: ['smooth', 'stone', 'brick', 'concrete'] },
      signs: { type: 'BOOLEAN' },
      panels: { type: 'BOOLEAN', description: 'panels under a ribbon of windows (only with window ribbon)' },
      fins: { type: 'BOOLEAN', description: 'vertical fins between the windows' },
      stairwell: { type: 'STRING', enum: [...STAIRWELLS], description: 'the stair core as seen from outside: windows, a strip of glass at every storey, blind' },
      mezzanine: { type: 'BOOLEAN', description: 'whether its rooms may take a mezzanine' },
      roomsGround: { type: 'ARRAY', items: { type: 'STRING', enum: ROOM_ENUM }, description: 'the functions of the rooms of the ground storey, the largest first' },
      roomsUpper: { type: 'ARRAY', items: { type: 'STRING', enum: ROOM_ENUM }, description: 'the functions of the rooms above, the largest first' },
      // The steampunk's ornaments (T616), only look: what a typology of a Victorian works or tower may have.
      clock: { type: 'BOOLEAN', description: 'a clock dial on the top storey of every facade, in place of its middle window' },
      gears: { type: 'BOOLEAN', description: 'gears and flywheels of the colour of the accent on the wall between the windows' },
      pipes: { type: 'BOOLEAN', description: 'copper pipes that leave a facade, rise a storey and go back into it' },
      stacks: { type: 'INTEGER', description: 'tall iron stacks through a pitched or hipped roof, 0 to 3' },
      lantern: { type: 'BOOLEAN', description: 'a lantern with its pinnacle on top of a dome (only with roof dome)' },
    },
    required: ['window', 'pitch', 'sill', 'height', 'width', 'balconies', 'courses', 'cornice', 'plinth', 'ground', 'roof', 'slope', 'dormers', 'chimneys', 'timber', 'texture', 'signs'],
  };
}

export function paletteSchema(): Schema {
  const descr: Record<string, string> = {
    wall: 'the walls',
    wall2: 'the second material of the walls (the ground storey, the steps, the pillars)',
    trim: 'the cornices and the sills',
    frame: 'the window frames',
    shutter: 'the shutters',
    roof: 'the roof',
    roof2: 'the roof in shade, the ridges',
    terrace: 'the terraces',
    core: 'the walls of the stair core',
    slab: 'the slabs, the floors',
    accent: 'the beams, the panels, the fins, the brass of the clocks and of the gears',
    sign: 'the signs',
  };
  // The glass of the windows (T616): optional, absent the glass every complex shares.
  const glass = { type: 'STRING' as const, description: 'the glass of the windows, their light (optional): rrggbb' };
  return { type: 'OBJECT', properties: { ...Object.fromEntries(PALETTE_KEYS.map((k) => [k, { type: 'STRING', description: `${descr[k]}: rrggbb` }])), glass }, required: [...PALETTE_KEYS] };
}

const bool = (v: unknown, d = false) => (typeof v === 'boolean' ? v : d);
const int = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};
const pick = <T extends string>(v: unknown, list: readonly T[], d: T): T => ((list as readonly unknown[]).includes(v) ? (v as T) : d);
const rooms = (v: unknown): RoomUse[] | undefined => {
  const out = (Array.isArray(v) ? v : []).filter((r): r is RoomUse => (ROOM_USES as readonly unknown[]).includes(r)).slice(0, 8);
  return out.length ? out : undefined;
};

/** The Architect's forms as the kernel reads them (what is out of range brought back into it; the checks say the rest). */
export function readForms(raw: unknown): TypologyForms {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const pitch = Number(a.pitch), slope = Number(a.slope);
  // The rooms as the schema says them, or as a typology of the module keeps them (`rooms`).
  const kept = a.rooms && typeof a.rooms === 'object' ? (a.rooms as Record<string, unknown>) : {};
  const g = rooms(a.roomsGround ?? kept.ground), u = rooms(a.roomsUpper ?? kept.upper);
  return {
    window: pick(a.window, HOUSE_WINDOWS, 'framed'),
    pitch: pitch === 2 ? 2 : pitch === 0.5 ? 0.5 : 1,
    sill: int(a.sill, 0, 24, 8),
    height: int(a.height, 4, 28, 14),
    width: int(a.width, 4, 26, 10),
    balconies: pick(a.balconies, ['none', 'first', 'all', 'top'] as const, 'none'),
    courses: bool(a.courses),
    cornice: pick(a.cornice, ['cornice', 'plain', 'eaves', 'none'] as const, 'plain'),
    plinth: pick(a.plinth, PLINTHS, 'none'),
    ground: pick(a.ground, ['shops', 'dwelling', 'pilotis'] as const, 'dwelling'),
    roof: pick(a.roof, ROOF_SHAPES, 'pitched'),
    slope: slope === 0.5 ? 0.5 : 1,
    dormers: bool(a.dormers),
    chimneys: int(a.chimneys, 0, 4, 1),
    timber: bool(a.timber),
    texture: pick(a.texture, ['smooth', 'stone', 'brick', 'concrete'] as const, 'smooth'),
    signs: bool(a.signs),
    ...(typeof a.panels === 'boolean' ? { panels: a.panels } : {}),
    ...(typeof a.fins === 'boolean' ? { fins: a.fins } : {}),
    ...((STAIRWELLS as readonly unknown[]).includes(a.stairwell) ? { stairwell: a.stairwell as TypologySpec['stairwell'] } : {}),
    ...(typeof a.mezzanine === 'boolean' ? { mezzanine: a.mezzanine } : {}),
    ...(g || u ? { rooms: { ...(g ? { ground: g } : {}), ...(u ? { upper: u } : {}) } } : {}),
    ...(typeof a.clock === 'boolean' ? { clock: a.clock } : {}),
    ...(typeof a.gears === 'boolean' ? { gears: a.gears } : {}),
    ...(typeof a.pipes === 'boolean' ? { pipes: a.pipes } : {}),
    ...(a.stacks !== undefined && Number.isFinite(Number(a.stacks)) ? { stacks: int(a.stacks, 0, 3, 0) } : {}),
    ...(typeof a.lantern === 'boolean' ? { lantern: a.lantern } : {}),
  };
}

/** The Artist's palette as the kernel reads it: twelve colours rrggbb, a colour it did not say the one of `fallback`; the glass if it says one. */
export function readPalette(raw: unknown, fallback: TypologyPalette): TypologyPalette {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out = { ...fallback };
  for (const k of PALETTE_KEYS) {
    const v = typeof a[k] === 'string' ? (a[k] as string).trim().replace(/^#/, '').toLowerCase() : '';
    if (/^[0-9a-f]{6}$/.test(v)) out[k] = v;
  }
  // The glass (T616), if it says one.
  const glass = typeof a.glass === 'string' ? a.glass.trim().replace(/^#/, '').toLowerCase() : '';
  if (/^[0-9a-f]{6}$/.test(glass)) out.glass = glass;
  return out;
}

/** Whether a reason of the checks is the palette's (the Artist's), else the forms' (the Architect's). */
const paletteReason = (e: string) => /palette/.test(e);

export interface TypologyRequest {
  mod: ComplexModule;
  /** The module's files (`moduleFiles`): the probe weaves the set. */
  files: Readonly<Record<string, string>>;
  wish: TypologyWish;
  /** The Artist's style guide of the world. */
  style: string;
  /** The model of the structures' Sculptor (the Architect). */
  model?: string;
  /** The Architect's guide to the plans (`prompts/agents/sculptor/plan.md`, T728). */
  planGuide?: string;
}

/**
 * A typology written for a region, with the calls it took; the plan of its storeys (T728) with what it brings to the module: the kinds of
 * unit and the programs of the storeys the Architect wrote for it, and their programs by their path in the module.
 */
export interface WrittenTypology {
  typology: TypologySpec;
  calls: number;
  units: UnitTypeSpec[];
  plans: StoreyPlanSpec[];
  files: Record<string, string>;
}

/**
 * The Council writes a typology a region asks for (D2 A): the Architect its forms (`typology.forms`), the Artist its palette from its style
 * guide (`typology.palette`); the kernel composes it (an id of its own, the massing it dresses), holds it to its data (`typologyErrors`)
 * and to the probe (`proveTypology`, the coherence of the fifth trial); what does not hold goes back once to whom it is about, with the
 * reasons. Undefined if the second answers do not hold either.
 */
export async function writeTypology(c: Council, req: TypologyRequest): Promise<WrittenTypology | undefined> {
  const { mod, wish } = req;
  const like = mod.typologies.find((t) => t.use === wish.use) ?? mod.typologies[0];
  const id = simpleName(wish.name, new Set(mod.typologies.map((t) => t.id)), 'tipologia');
  const { id: _i, name: _n, use: _u, palette: likePalette, massings: _m, ...likeForms } = like;
  const formsPrompt = [
    `Design the forms of a typology of building of this world: «${wish.name}» (${wish.use}): ${wish.look}.`,
    `It dresses the buildings of the massing \`${wish.massing}\`; the kernel lays its facades out bay by bay (a bay is 32 voxels wide, a storey 32 high) and draws them with these forms: every window of a building the same, aligned storey over storey.`,
    `## The typologies this world has (their forms)\n${mod.typologies.slice(0, 6).map((t) => `- \`${t.id}\` ${t.name}: ${JSON.stringify((({ id: _a, name: _b, palette: _c, massings: _d, ...f }) => f)(t))}`).join('\n')}`,
    'Rules: a window fits its share of the bay (pitch 2: half a bay) and its storey (sill at least 3, sill + height at most 30); balconies only with window shutters or framed; panels only under a ribbon; no timber frame on concrete; a shop has shops on the ground.',
  ].join('\n\n');
  const palettePrompt = (forms: TypologyForms) =>
    [
      `Give the palette of a typology of building of this world: «${wish.name}» (${wish.use}): ${wish.look}. Its forms: ${JSON.stringify(forms)}.`,
      `## The style of the world\n${req.style.slice(0, 1500) || '(none written)'}`,
      `## A palette of this world (${like.name})\n${JSON.stringify(likePalette)}`,
      'Rules: what must read on the wall (the frames, the cornices, the roof, the shutters, the beams and the panels where it has them) stands far from the wall colour (the three channels together at least 64 apart), never a shade of it; the wall is never the colour of the glass (4f7fa8). At most four colours carry the facade.',
    ].join('\n\n');
  let forms: TypologyForms | undefined;
  let palette: TypologyPalette | undefined;
  let formsWhy = '', paletteWhy = '';
  let calls = 0;
  for (let round = 1; round <= 2; round++) {
    if (!forms) {
      calls++;
      const a = await c.ask<unknown>('sculptor', TYPOLOGY_FORMS_TASK, formsWhy ? `${formsPrompt}\n\nYour forms before do not hold: ${formsWhy}. Answer again, all the forms.` : formsPrompt, formsSchema(), { specialty: 'architect', temperature: 0.4, ...(req.model ? { model: req.model } : {}), data: { forms: likeForms } });
      forms = readForms(a);
    }
    if (!palette) {
      calls++;
      const a = await c.ask<unknown>('artist', TYPOLOGY_PALETTE_TASK, paletteWhy ? `${palettePrompt(forms)}\n\nYour palette before does not hold: ${paletteWhy}. Answer again, all twelve colours.` : palettePrompt(forms), paletteSchema(), { temperature: 0.4, data: { palette: likePalette } });
      palette = readPalette(a, likePalette);
    }
    const typology: TypologySpec = { id, name: wish.name.slice(0, 200), use: wish.use, palette, ...forms, massings: [wish.massing] };
    const shape = typologiesErrors([typology]).map((e) => e.replace(/^tipologia [^:]+: /, ''));
    let problems = shape;
    if (!problems.length) {
      const proof = proveTypology(mod, { ...req.files }, typology);
      problems = proof.problems;
    }
    if (!problems.length) {
      c.say('sculptor', 'propone', `tipologia «${typology.name}» (${typology.id}) per la massa ${wish.massing}`, undefined, TYPOLOGY_FORMS_TASK);
      // The plan of its storeys (T728): the Architect's, proved; else the plan of the typology of the module most like it, which holds.
      const planned = mod.units?.length && mod.plans?.length ? await writePlan(c, { mod, files: req.files, typology, look: wish.look, ...(req.planGuide ? { guide: req.planGuide } : {}), ...(req.model ? { model: req.model } : {}) }) : undefined;
      const plan = planned?.plan ?? likeTypology(mod, typology)?.plan;
      return { typology: { ...typology, ...(plan ? { plan } : {}) }, calls: calls + (planned?.calls ?? 0), units: planned?.units ?? [], plans: planned?.plans ?? [], files: planned?.files ?? {} };
    }
    const ofPalette = problems.filter(paletteReason), ofForms = problems.filter((e) => !paletteReason(e));
    c.say('kernel', 'scarta', `tipologia «${wish.name}»: ${problems.slice(0, 4).join('; ').slice(0, 300)}`, ofForms.length ? 'sculptor' : 'artist', ofForms.length ? TYPOLOGY_FORMS_TASK : TYPOLOGY_PALETTE_TASK);
    if (ofForms.length) (forms = undefined), (formsWhy = ofForms.slice(0, 4).join('; '));
    if (ofPalette.length) (palette = undefined), (paletteWhy = ofPalette.slice(0, 4).join('; '));
  }
  return undefined;
}

// ---------------------------------------------------------------- a brick the set grows by

/** A variant of a bay a region asks for (T595): where it stands (a terrace, a yard, a garden, a street, a lane), what it holds, its share. */
export interface BrickWish {
  place: PropPlace;
  look: string;
  weight: number;
}

/** The brick a variant of a place is of: the most woven brick of one bay of that place that is no variant (its look is the quarter's). */
export function variantBase(spec: Pick<BrickSetSpec, 'bricks'>, place: PropPlace): BrickSpec | undefined {
  return spec.bricks
    .filter((b) => b.variantOf === undefined && b.size.every((n) => n === 1) && VARIANT_FAMILIES.includes(b.family) && propPlace(b) === place)
    .sort((a, b) => b.weight - a.weight || a.name.localeCompare(b.name))[0];
}

export function brickSchema(): Schema {
  return {
    type: 'OBJECT',
    properties: {
      name: { type: 'STRING', description: 'a simple name: lowercase letters, digits and dashes' },
      note: { type: 'STRING', description: 'what the bay is, in the language of the world, a few words' },
      program: { type: 'STRING', description: 'the MarkovJunior XML program of the bay, root <sequence values="B…" size="32 32 32">, boxes of the letters of the set' },
      props: { type: 'ARRAY', description: 'the things it holds, each by its kind and its letters', items: { type: 'OBJECT', properties: { kind: { type: 'STRING', enum: [...BRICK_PROPS] }, letters: { type: 'STRING' } }, required: ['kind', 'letters'] } },
    },
    required: ['name', 'note', 'program'],
  };
}

export interface BrickRequest {
  mod: ComplexModule;
  files: Readonly<Record<string, string>>;
  wish: BrickWish;
  model?: string;
}

/**
 * The set grows by a bay (T595, the author's D11 to T568: «possiamo far crescere sia il tileset che…»): the Architect writes a variant of the
 * most woven brick of the place a region asks (`set.brick`), as a program of boxes of the set's letters; the kernel holds it to the set's
 * shape (`brickSetErrors`), runs it (`loadBricks`), wants the brick's faces (`variantProblems`: the wave never changes), the kernel's walk
 * across it from its brick's passages (`walkBrick`) and its props in its voxels. What does not hold goes back once with the reason.
 */
export async function writeBrick(c: Council, req: BrickRequest): Promise<{ spec: BrickSpec; xml: string; calls: number } | undefined> {
  const { mod, files, wish } = req;
  const base = variantBase(mod.spec, wish.place);
  if (!base) return undefined;
  const set = complexSet(mod, { ...files });
  const baseBrick = set.bricks.find((b) => b.name === base.name);
  const example = files[mod.dir + base.program];
  if (!baseBrick || !example) return undefined;
  const letters = Object.entries(mod.spec.letters).map(([ch, l]) => `- \`${ch}\` ${l.name} #${l.color}`).join('\n');
  const where = wish.place === 'roof' ? 'on a terrace' : `in a ${wish.place}`;
  const prompt = [
    `Write a new look for a bay of the quarters of this world: «${wish.look}», ${where}. It stands where the bay \`${base.name}\` (${base.note ?? base.family}) stands, and must be walked through as it is.`,
    `## The bay as it is (its program)\n${example.replace(/<!--[\s\S]*?-->\s*/g, '')}`,
    `## The letters of the set (B is the air)\n${letters}`,
    'Rules: 32 × 32 × 32 voxels (x, y on the ground, z up); keep the floor of the example (its layer z = 0, and z = 1 on a terrace) and keep empty, above the floor, the three outer voxels of every side and the middle of every side to ten voxels in (a door of the neighbours opens there); what it holds stands in the rest, and what stands as high as a body (z under 28) leaves a way round it. Say each thing it holds in "props", by its kind and its letters.',
  ].join('\n\n');
  const taken = new Set(mod.spec.bricks.map((b) => b.name));
  let ask = prompt;
  for (let calls = 1; calls <= 2; calls++) {
    const a = (await c.ask<unknown>('sculptor', BRICK_TASK, ask, brickSchema(), { specialty: 'architect', temperature: 0.4, ...(req.model ? { model: req.model } : {}), data: { example, props: base.props ?? [] } })) as Record<string, unknown> | undefined;
    const name = simpleName(text(a?.name, 40) || text(a?.note, 40), taken, 'variante');
    const xml = typeof a?.program === 'string' ? a.program.trim() : '';
    const said = Array.isArray(a?.props) ? (a!.props as unknown[]) : [];
    const props = said
      .flatMap((p) => {
        const o = (p && typeof p === 'object' ? p : {}) as { kind?: unknown; letters?: unknown };
        return (BRICK_PROPS as readonly unknown[]).includes(o.kind) && typeof o.letters === 'string' ? [{ kind: o.kind as BrickProp, letters: o.letters.replace(/[^A-Za-z]/g, '').slice(0, 8) }] : [];
      })
      .filter((p) => p.letters)
      .slice(0, 4);
    const spec: BrickSpec = { name, family: base.family, size: [1, 1, 1], weight: 1, indoor: base.indoor, covered: base.covered, roles: base.roles, tags: base.tags, ...(props.length ? { props } : {}), note: text(a?.note, 200) || wish.look.slice(0, 200), program: `bricks/${name}.xml`, variantOf: base.name };
    const why = brickProblems(set, baseBrick, { ...mod.spec, bricks: [...mod.spec.bricks, spec] }, spec, xml, mod.dir);
    const broken = why.length ? undefined : await c.fourthWall(spec.note ?? '');
    if (!why.length && !broken) {
      c.say('sculptor', 'propone', `vano «${spec.note}» (${spec.name}), variante di ${base.name}`, undefined, BRICK_TASK);
      return { spec, xml, calls };
    }
    const reason = broken ? `rompe la quarta parete: ${broken}` : why.slice(0, 4).join('; ');
    c.say('kernel', 'scarta', `vano «${wish.look}»: ${reason.slice(0, 300)}`, 'sculptor', BRICK_TASK);
    ask = `${prompt}\n\nYour answer before does not hold: ${reason}. Answer again, the whole program.`;
  }
  return undefined;
}

/** What keeps a variant written from coming into its set: its shape in the grown set, its program, its faces, the walk, its props. */
export function brickProblems(set: BrickSet, base: Brick, grown: BrickSetSpec, spec: BrickSpec, xml: string, dir: string): string[] {
  const shape = brickSetErrors(grown).filter((e) => e.includes(spec.name) || !e.startsWith('tassello'));
  if (shape.length) return shape;
  if (!xml) return ['program, il programma del vano'];
  const loaded = loadBricks({ ...grown, bricks: [spec] }, { [dir + spec.program]: xml }, dir);
  if (loaded.errors.length || !loaded.bricks[0]) return loaded.errors.length ? loaded.errors : ['il programma non si legge'];
  const v = loaded.bricks[0];
  const faces = variantProblems(base, v);
  if (faces.length) return faces;
  const walk = walkBrick(set, { ...base, voxels: v.voxels });
  if (walk.length) return walk.map((w) => w.replace(base.name, spec.name));
  return (spec.props ?? []).flatMap((p) => (propBox(grown, v.voxels, p.letters) ? [] : [`il prop ${p.kind} (${p.letters}) non è nei voxel`]));
}
