// The Forge: how a new entity enters the universe as a module.
//   Narrator  → concept (what it is, where it belongs, how it looks, how it is used, who it is)
//   Physicist → physics (solid, pushable, mass, friction, weight, stacking…)
//   Engineer  → Lua logic and extra components
//   Arbiter   → reviews the whole bundle; sends issues back to the responsible agent (1 round)
//   Kernel    → validator + dry load in the sandbox; errors go back to the Engineer (2 rounds)
//   (the Sculptor then gives it a model)
// Nothing reaches the universe unless it passes the validator.

import type { Schema } from '../ai/models';
import { GLANCE_FIELD } from '../glance';
import { hashStr } from '../rng';
import { normName } from '../content';
import type { Manifest } from '../types';
import { CLASSES, classOf, guessClass, LAND_KINDS, LANDCRAFT, landmarkClassOf, RARE_SIZES, sizeOf, SIZE_TIERS, thingClass } from '../../mj/classes';
import { internalComponents, internalName, internalValues } from '../internalNames';
import { readsAim } from '../aim';
import { librariesIn, stripLuaText } from '../libraries';
import { eventsOf } from '../timers';
import { saidEvents } from '../contract';
import { PANELS_SCHEMA, saidPanels } from './panels';
import { luaFor0_5, luaFor0_7 } from '../migrations';
import { ownModelId } from '../modeldirector';
import { AGENTS, type AgentId, type Council } from './council';
import type { EngineerRequest } from './engineer';
import { VEHICLE_LIMITS, VEHICLE_MEDIA, type VehicleMedium } from '../vehicle';
import { vehicleClassFor, vehicleFor, vehicleMediumIn } from '../vehicleclaim';
import type { ServedNet } from '../rides';
import type { LandcraftSaid } from '../landcraft';
import { DRIFT, readDrift } from '../windborne';
import { MAX_MISSING, NEED_KINDS, readMissing, type ReportedGap } from '../shortfalls';

export type ForgeOrigin = 'genesi' | 'agente' | 'cartografo' | 'combinazione';

/** The kinds of what the Forge creates (T310b, `tipi-fucina`): a person, a thing that stands in the world, a tool that goes in the inventory. */
export const FORGE_KINDS = ['npc', 'object', 'item'] as const;
export type ForgeKind = (typeof FORGE_KINDS)[number];

/** A kind as the Narrator wrote it (or in the Italian of before T310b, `strumento`): one of the three, `object` otherwise. */
export const forgeKindOf = (v: unknown): ForgeKind => {
  const said = internalName('tipi-fucina', String(v ?? ''));
  return (FORGE_KINDS as readonly string[]).includes(said) ? (said as ForgeKind) : 'object';
};

export interface ForgeRequest {
  prompt: string;
  origin: ForgeOrigin;
  existingIds: string[];
  paletteCodes: string[];
  /** Their names, in the same order (T743): the Narrator chooses where a thing stands, and a code alone says nothing. */
  paletteNames?: string[];
  /** Restrict the kind (e.g. combinations always produce items). */
  kind?: ForgeKind;
  /** Asked by the wanderer who transcended (in the corona): the Council goes along with it. */
  permissive?: boolean;
  /** Names of the modules that exist: no duplicates. */
  existingNames?: string[];
  /** Who pays (T36): the world (`comune`) for the Genesis and the Council's sessions; default the Council's policy. */
  chi?: string;
  /** Whether the thing can be taken and put down elsewhere (T292), when who asks for it decided (the Cartographer, for what a place calls for). */
  takeable?: boolean;
  /** What a vehicle of this world may move on (T487, `worldMedia`): the water and the land, the void only in a world of the void. */
  media?: VehicleMedium[];
  /** The words of the kinds of its land vehicles (T833, `landcraftIn`): by them the name of one says its kind, where the Narrator does not. */
  landcraft?: LandcraftSaid;
  /**
   * A piece of furniture for the rooms the kernel asked for (T711, the director's `furniture`): its class, its role and its weight are the
   * kernel's, it is never a vehicle and has no rule of appearance in the places (the rooms' rules put it, not the composer).
   */
  piece?: ForgePiece;
  /** Called with any missing primitives/schemas/tasks/limits the Engineer reported (at most 3, T776). */
  onMissing?: (gaps: ReportedGap[], module?: string) => void;
  /** A car for a line of the world's rails the kernel asked for (T770, the director's `rides`): what it runs on, its class and its size are the kernel's. */
  line?: ForgeLine;
  /** The Engineer's model for this request and what it has spent (T777, the lobby's tier); without it, the Council's model. */
  engineer?: EngineerRequest;
  /** World items (exact ids) and placeable modules (`world.place`) selected by the kernel within the ceiling, kept in the prompt. */
  worldContext?: string;
}

/** What the kernel knows of a car it asks the Forge for (T770, ADR-0420): the line it runs on, and the first car of its train where it follows one. */
export interface ForgeLine {
  net: ServedNet;
  behind?: { name: string; look?: string };
}

/**
 * The concept of a car of a line as the kernel keeps it (T770): a vehicle on rails of the class of the railcars at its own size, whatever the
 * Narrator said; nothing one opens, takes or does with it but ride it (its gates are the kernel's, at the stops).
 */
export function lineConcept(x: Concept, line: ForgeLine | undefined): Concept {
  if (!line) return x;
  const { container: _c, size: _s, persona: _p, carries: _i, unique: _u, ...rest } = x;
  return { ...rest, type: 'object', vehicle: 'rail', class: vehicleClassFor('rail', undefined), interaction: 'none', controls: [], actions: [], takeable: false };
}

/** The manifest of a car of a line (T770): no rule of appearance, since no place parks it (the runs of its line bring it). */
export function lineManifest(m: Manifest, line: ForgeLine | undefined): Manifest {
  if (!line) return m;
  const { spawn: _spawn, ...rest } = m;
  return rest;
}

/** What the Narrator is told of a car of a line (T770): from what its kind of net says, and what the kernel wants of a car; never what it is called. */
function lineLine({ net, behind }: ForgeLine): string {
  const train = net.cars > 1 ? `trains of ${net.cars} cars` : 'cars that run alone';
  return [
    `It runs on the rails of «${net.name}»${net.about ? ` (${net.about})` : ''}, a line that carries the people of this world from town to town${net.under ? ', in galleries under the ground' : net.street ? ', its rails laid in the streets' : ', on a way of its own'}: ${train}, one every ${Math.round(net.every / 60) || 1} minutes, that stop beside the platforms.`,
    net.ride ? `What runs there, as its people say it: ${net.ride}.` : 'What runs there is what the age of this world has on its rails.',
    behind
      ? `This is the car that follows «${behind.name}» in its train${behind.look ? ` («${behind.look}»)` : ''}: of the same make, materials and colours, for the people only, with no engine and no controls; its name says it is a car of that train.`
      : `This is ${net.cars > 1 ? 'the first car of the train, that draws the others: its engine, if it has one, is in it,' : 'the whole of it: its engine, if it has one, is in it,'} the controls at the bow, room for the people behind them; its name is what its people call it.`,
    `"vehicle" is "rail". One car, not the whole train nor the rails nor a station: about 3.5 metres long, 1.5 wide and ${net.under ? 'little more than 1 tall, since the vault is low' : '2 tall'}; its floor at the height of the platforms, a gate in the middle of each long side, places to sit and to stand, low sides, ${net.under ? 'no roof and nothing over the heads' : 'at most a roof over one end'}: the world is seen from above, and who rides it must be seen. Say all of this in "look". "actions" empty: one gets on and off when it stops, and the gates open by themselves.`,
  ].join(' ');
}

/** What the kernel decides of a piece of furniture it asks the Forge for (T711). */
export interface ForgePiece {
  class: string;
  role: string;
  weight: number;
}

/** A forged manifest as a piece of furniture for the rooms (T711): the kernel's class, role and weight, no vehicle, no rule of appearance. */
export function pieceManifest(m: Manifest, piece: ForgePiece | undefined): Manifest {
  if (!piece || m.kind !== 'entity') return m;
  const { spawn: _spawn, vehicle: _vehicle, ...rest } = m;
  return { ...rest, appearance: { ...m.appearance!, class: piece.class }, role: piece.role, weight: piece.weight };
}

/**
 * The size a forged entity may have (ADR-0092): any but the two rare ones, which are the world's (one per zone, one
 * per realm) and only for structures.
 */
export const forgedSize = (t: string | undefined): { taglia?: string } => {
  const s = sizeOf(internalName('taglie', t?.trim().toLowerCase() ?? ''));
  return s && !RARE_SIZES.includes(s.id) ? { taglia: s.id } : {};
};

/** How a thing of the world is used (T310b, `interazioni`): someone talks, something is read, something is used, nothing. */
export const INTERACTIONS = ['talk', 'read', 'use', 'none'] as const;
export type Interaction = (typeof INTERACTIONS)[number];

/** The controls of a tool (T310b, `comandi`): `use` acts on whoever uses it, `action` on what is in front of the wanderer. */
export const CONTROLS = ['use', 'action'] as const;

export interface Concept {
  name: string;
  type: ForgeKind;
  description: string;
  /** What one sees of it in passing (T838, ADR-0458): what the label and the bag show. */
  glance?: string;
  lore: string;
  look: string;
  class?: string;
  /** Its size of D&D (ADR-0092), if not its class's own: a wolf is a Medium beast, a dragon a Large one. */
  size?: string;
  context: { terrains: string[]; places: string; rarity: number };
  interaction: Interaction;
  controls: Array<{ action: string; description: string }>;
  persona?: string;
  unique?: boolean;
  actions?: Array<{ id: string; label: string; requires?: string }>;
  container?: { capacity: number; loot: string };
  carries?: string[];
  tags: string[];
  /** For an object: a wanderer can lift it and put it down elsewhere (T292, ADR-0168), a cupboard yes, a well no. */
  takeable?: boolean;
  /**
   * For an object one rides and steers (T487, ADR-0244): what it moves on (a boat on the water, a cart on the land, a capsule in the void);
   * `none`, or nothing, for everything else and for what only looks like one (a wreck, a model).
   */
  vehicle?: VehicleMedium | 'none';
  /** On the land, which kind of vehicle it is (T833, ADR-0453): how large it is and how who drives it is on it. */
  vehicle_kind?: string;
}

/**
 * The classes of what can be taken (T292): furniture and small things, not what is built or grows in place (a well is a building, a
 * statue a monument), not someone; and not of a large size.
 */
export const TAKEABLE_CLASSES: ReadonlySet<string> = new Set(['furniture', 'object', 'pebble']);

export interface PhysicsSpec {
  /** Whether it stops who walks; not asked of someone (T807, ADR-0434): who moves by themselves stops nobody (`stopsWalkers`). */
  solid?: boolean;
  pushable: boolean;
  mass: number;
  friction: number;
  radius: number;
  speed: number;
  weight: number;
  stackable: boolean;
  max_stack: number;
  equippable: boolean;
  /** Of a vehicle (T487, T450): top speed, accel, turn rate, draught on water, sail share on water (0-1), airtight cabin (air). */
  vehicle_speed?: number;
  vehicle_accel?: number;
  vehicle_turn?: number;
  draught?: string;
  vehicle_sail?: number;
  vehicle_air?: boolean;
  /** Of a vehicle (T444, ADR-0333): how sturdy its hull is (a blow takes off its damage divided by this) and how many seconds it takes to go down. */
  vehicle_toughness?: number;
  vehicle_sink?: number;
  /** How much the world's wind carries it (T551, ADR-0294), 0-1: only a light, dry thing (a tumbleweed); 0 or nothing for the rest. */
  drift?: number;
  note?: string;
}

export interface CodeSpec {
  logic: string;
  components_json?: string;
  /** The events its `on_event` listens to (T773, ADR-0421), as the Engineer names them: the kernel puts them in the manifest, the validator checks them. */
  events?: string[];
  /** The panels its code opens (T782, ADR-0430), as the Engineer wrote them (`saidPanels`): the kernel puts them in the manifest, the validator checks them. */
  panels?: unknown;
  note?: string;
  /** At most 3 missing capabilities self-reported by the Engineer (T776). */
  missing?: ReportedGap[];
}

export interface ForgeResult {
  id: string;
  manifest: Manifest;
  logic: string;
  summary: string;
  concept: Concept;
  /** Missing capabilities reported by the Engineer during the forge (at most 3, T776). */
  missing?: ReportedGap[];
}

export type ModuleValidator = (manifest: Manifest, logic: string) => string[];

/**
 * The classes the Narrator chooses among for a thing of the Forge (T515): all but `structure`, the building one enters with its storeys, which is
 * the Cartographer's (its lots). A fountain asked for in the run of 26/11 became a structure, and its model failed on the storeys.
 */
// A cover (T545) is the terrain's, never a thing the Forge makes: a thing of the world it becomes keeps the instance's look (`Kernel.uncover`).
// Nor what rolls on rails or by land (T770, T833): the medium and the kind say it, and the kernel writes the class.
export const FORGE_CLASSES: string[] = internalValues('classi').filter((id) => id !== 'structure' && id !== 'cover' && id !== 'arm' && id !== 'railcar' && id !== 'landcraft');

/**
 * Whether a concept stands where it is built (T515): its name says the built landscape (a fountain, a well, a statue) or its class is a building
 * or a monument. Never a tool that goes in the bag: asked as an `item` (the Referente took a fountain for one), it is an `object`.
 */
export function standsInPlace(concept: Pick<Concept, 'name' | 'class'>): boolean {
  const cls = classOf(internalName('classi', String(concept.class ?? '')))?.id;
  return landmarkClassOf(String(concept.name ?? '')) !== undefined || cls === 'structure' || cls === 'building' || cls === 'monument';
}

const CONCEPT_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING' },
    type: { type: 'STRING', enum: [...FORGE_KINDS] },
    description: { type: 'STRING', description: 'what it is and what it does, for the Council' },
    glance: GLANCE_FIELD,
    lore: { type: 'STRING', description: 'its story, which one finds out by looking closely or by talking' },
    look: { type: 'STRING', description: 'what it is made like: shape, proportions, materials, colours (the Sculptor makes a 3D model of it)' },
    // Classes and sizes are internal since T310 (the prompts are English); the Forge still makes an Italian one of the contract 0.1 internal.
    // Never `structure` (T515): a building one enters is the Cartographer's; a fountain, a well, a statue are a building or a monument.
    class: { type: 'STRING', enum: FORGE_CLASSES, description: `its class of size: ${CLASSES.filter((k) => FORGE_CLASSES.includes(k.id)).map((k) => `${k.id} (${k.hint})`).join('; ')}` },
    size: { type: 'STRING', enum: SIZE_TIERS.filter((t) => !RARE_SIZES.includes(t.id)).map((t) => t.id), description: 'the size of D&D, only if different from the usual one of its class (a giant: large)' },
    context: {
      type: 'OBJECT',
      properties: { terrains: { type: 'ARRAY', items: { type: 'STRING' } }, places: { type: 'STRING' }, rarity: { type: 'NUMBER' } },
      required: ['terrains', 'places', 'rarity'],
    },
    interaction: { type: 'STRING', enum: [...INTERACTIONS] },
    controls: { type: 'ARRAY', items: { type: 'OBJECT', properties: { action: { type: 'STRING', enum: [...CONTROLS] }, description: { type: 'STRING' } }, required: ['action', 'description'] } },
    persona: { type: 'STRING' },
    unique: { type: 'BOOLEAN', description: 'true for an individual with a name (exists only once in the world), false for animals, common things, things that repeat' },
    actions: {
      type: 'ARRAY',
      description: 'for an object: what can be done with it (menu entries), the id in English and the label in the language of the world, e.g. {id:"draw_water", label:"Attingi acqua", requires:"secchio"}',
      items: { type: 'OBJECT', properties: { id: { type: 'STRING' }, label: { type: 'STRING' }, requires: { type: 'STRING' } }, required: ['id', 'label'] },
    },
    container: {
      type: 'OBJECT',
      description: 'for furniture and chests: how many places and which loot table (in Italian: cucina, cassa, bottega, comune…)',
      properties: { capacity: { type: 'INTEGER' }, loot: { type: 'STRING' } },
      required: ['capacity', 'loot'],
    },
    carries: { type: 'ARRAY', items: { type: 'STRING' }, description: 'for an npc: things they carry' },
    tags: { type: 'ARRAY', items: { type: 'STRING' } },
    takeable: { type: 'BOOLEAN', description: 'for an object: true if a wanderer could lift it and set it down elsewhere (a cupboard, a chest, a stool, a crate), false if it is fixed or built in place (a well, an oven, a statue, an altar of stone)' },
    vehicle: { type: 'STRING', enum: [...VEHICLE_MEDIA, 'none'], description: 'for an object a wanderer rides and steers: what it moves on (water: a boat, a barge, a raft; land: a cart, a wagon, a sledge; void: a capsule; rail: a tram, a train, a mine cart, only in a world that has rails); none for everything else, and for what only looks like one (a wreck, a model, a toy)' },
    vehicle_kind: { type: 'STRING', enum: [...LAND_KINDS], description: `only with vehicle "land": which kind it is, the nearest by how one is on it and how large it is, in tiles of about a metre across × long × high: ${LAND_KINDS.map((k) => `${k} (${LANDCRAFT[k].hint}; ${LANDCRAFT[k].tiles.join(' × ')})`).join('; ')}` },
  },
  required: ['name', 'type', 'description', 'glance', 'lore', 'look', 'context', 'interaction', 'controls', 'tags'],
};

const PHYSICS_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    solid: { type: 'BOOLEAN' },
    pushable: { type: 'BOOLEAN' },
    mass: { type: 'NUMBER' },
    friction: { type: 'NUMBER' },
    radius: { type: 'NUMBER' },
    speed: { type: 'NUMBER' },
    weight: { type: 'NUMBER' },
    stackable: { type: 'BOOLEAN' },
    max_stack: { type: 'INTEGER' },
    equippable: { type: 'BOOLEAN' },
    vehicle_speed: { type: 'NUMBER', description: `only for a vehicle: its top speed in tiles a second (${VEHICLE_LIMITS.speed.join('-')})` },
    vehicle_accel: { type: 'NUMBER', description: `only for a vehicle: how fast it gathers way, tiles a second squared (${VEHICLE_LIMITS.accel.join('-')})` },
    vehicle_turn: { type: 'NUMBER', description: `only for a vehicle: how fast its bow turns at full way, radians a second (${VEHICLE_LIMITS.turn.join('-')})` },
    draught: { type: 'STRING', enum: ['shallow', 'deep'], description: 'only for a vehicle on the water: shallow floats on every water, deep only on the sea' },
    vehicle_sail: { type: 'NUMBER', description: 'only for a sailing vessel on the water: 0-1 share of thrust from the world wind (0.75 a sailboat, 0 oars/engine); leave it out otherwise' },
    vehicle_air: { type: 'BOOLEAN', description: 'only for a vehicle with an airtight cabin that holds breathable air (a pressurized rover, a diving bell; void capsules hold air by default): true; leave it out otherwise' },
    vehicle_toughness: { type: 'NUMBER', description: `only for a vehicle: how sturdy its hull is, a blow takes off its damage divided by this (${VEHICLE_LIMITS.toughness.join('-')})` },
    vehicle_sink: { type: 'NUMBER', description: `only for a vehicle: how many seconds it takes to go down once its hull gives way (${VEHICLE_LIMITS.sink.join('-')})` },
    drift: { type: 'NUMBER', description: `only for a light, dry thing the world's wind rolls or carries over the ground (a tumbleweed 0.8, a heap of dry leaves 0.4), at most ${DRIFT.maxMass} of mass: how much the wind carries it, 0-1; 0 or nothing for everything else` },
    note: { type: 'STRING' },
  },
  required: ['solid', 'pushable', 'mass', 'friction', 'radius', 'speed', 'weight', 'stackable', 'max_stack', 'equippable'],
};

/** The physics of someone (T807, ADR-0434): the same, without `solid`. Asked, the real models said `true` of 61 people out of 63, and nobody took a step. */
const { solid: _solid, ...LIVING_PHYSICS } = PHYSICS_SCHEMA.properties!;
const LIVING_PHYSICS_SCHEMA: Schema = { ...PHYSICS_SCHEMA, properties: LIVING_PHYSICS, required: PHYSICS_SCHEMA.required!.filter((f) => f !== 'solid') };

/** How the physics is told at the Council's table: what stops who walks, what does not, or somebody, who never does (T807). */
const firmness = (concept: Concept, physics: PhysicsSpec): string => (concept.type === 'npc' ? 'cammina e non ferma nessuno' : physics.solid ? 'solido' : 'attraversabile');

/** Schema of one missing capability reported by the Engineer (T776, ADR-0419). */
export const MISSING_ITEM_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    kind: { type: 'STRING', enum: [...NEED_KINDS], description: 'primitive (missing Lua API function/hook/event), schema (missing manifest/panel field), task (missing Council capability), or limit (kernel ceiling that got in the way)' },
    name: { type: 'STRING', description: 'short identifier (Contract name if any, e.g. world.place, otherwise a short word)' },
    reason: { type: 'STRING', description: 'why it was needed, in a few words (optional)' },
  },
  required: ['kind', 'name'],
};

const CODE_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    logic: { type: 'STRING' },
    components_json: { type: 'STRING' },
    events: { type: 'ARRAY', items: { type: 'STRING' }, description: 'only if the code has M.on_event(name, data): the events it listens to, those of the kernel by their name (e.g. "entity:broken"), those of other modules as "lua:<name>"' },
    panels: PANELS_SCHEMA,
    note: { type: 'STRING' },
    missing: {
      type: 'ARRAY',
      items: MISSING_ITEM_SCHEMA,
      description: `optional, at most ${MAX_MISSING} items: primitives, schema fields, tasks or limits that were missing from the API and would have made this module work better; leave empty if the existing API was enough`,
    },
  },
  required: ['logic'],
};

const REVIEW_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    approved: { type: 'BOOLEAN' },
    problems: {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { agent: { type: 'STRING', enum: ['narrator', 'physicist', 'engineer'] }, problem: { type: 'STRING' } }, required: ['agent', 'problem'] },
    },
  },
  required: ['approved', 'problems'],
};

/** A concept as the other agents are told it: what one sees of it (T838) is who looks at it's, and says nothing more of what it is. */
const told = ({ glance: _glance, ...concept }: Concept): Concept => concept;

const clamp = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

export function slug(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 24) || 'cosa'
  );
}

/**
 * The id of an action as the module's code will compare it (T854): what the Narrator wrote where it is simple (`warm_up`), else made so. Said the same to
 * the Engineer and in the manifest: a `warm-up` beside a code that asks for `"warm_up"` was a menu that did nothing.
 */
const actionId = (raw: string): string => (/^[a-z0-9]+(?:[_-][a-z0-9]+)*$/.test(raw) && raw.length <= 40 ? raw : slug(raw));

export function moduleId(concept: Concept, existing: string[]): string {
  const prefix = concept.type === 'npc' ? 'npc' : concept.type === 'item' ? 'item' : 'obj';
  let id = `${prefix}.${slug(concept.name)}`;
  for (let i = 2; existing.includes(id); i++) id = `${prefix}.${slug(concept.name)}-${i}`;
  return id;
}

// What the name of a concept says of it, when the schema's fields do not: a building (the Cartographer's, never a one-tile object),
// furniture that holds things (the frontier's, the harbour's and the colony's too, T184). In the Italian of today and in English (the words a model may slip into); the other languages are T239's.
const STRUCTURES = /^(?:(?:la|il|lo|l'|una|un|uno|le|i|gli|the|an?|old|vecchi[oa]|antic[oa]|piccol[oa]|grande|modesta?|small|big|great|little)\s+)*(casa|case|casetta|capanna|casupola|baracca|edificio|torre|mulino|fienile|stalla|chiesa|cappella|tempio|castello|taverna|locanda|osteria|bottega|negozio|ponte|muro|mura|recinto|palizzata|villaggio|borgo|piazza|strada|sentiero|fattoria|palazzo|condominio|grattacielo|stazione|fabbrica|officina|capannone|centrale|deposito|hangar|saloon|ranch|faro|molo|pontile|cantiere navale|fortino|fortezza|serra|house|houses|cottage|hut|shack|building|tower|mill|barn|stable|church|chapel|temple|castle|tavern|inn|shop|bridge|wall|walls|fence|palisade|village|town|square|street|road|path|farm|palace|skyscraper|station|factory|workshop|warehouse|depot|lighthouse|pier|wharf|dock|shipyard|fort|fortress|greenhouse)\b/i;
const FURNITURE = /cass|baule|forziere|scrigno|credenz|armadi|cesta|cesto|madia|cassett|dispens|scaffal|librer|comò|como\b|banco|chest|trunk|coffer|cupboard|wardrobe|basket|drawer|pantry|shelf|shelves|bookcase|dresser|counter/i;

export function isStructure(concept: Pick<Concept, 'name' | 'type'>): boolean {
  return concept.type !== 'npc' && STRUCTURES.test(concept.name.trim());
}

/** Hooks a module must define, given what the concept promises. */
export function requiredHooks(concept: Concept): string[] {
  const hooks = new Set<string>();
  if (concept.type === 'object' && concept.actions?.length) hooks.add('on_act');
  else if (concept.type === 'object' && concept.interaction === 'use') hooks.add('on_interact');
  if (concept.type === 'item') {
    for (const c of concept.controls) hooks.add(c.action === 'use' ? 'on_use' : 'on_action');
  }
  return [...hooks];
}

/**
 * The medium a concept rides on (T487, ADR-0244): an object only; what the Narrator said, if the world has it, else what its name says (the
 * kernel's floor: a barge the Narrator forgot is still a barge); none if the Narrator said none, or nothing says one.
 */
export function conceptMedium(concept: Pick<Concept, 'type' | 'name' | 'tags' | 'vehicle'>, media: readonly VehicleMedium[] = ['water', 'land']): VehicleMedium | undefined {
  if (concept.type !== 'object') return undefined;
  const said = String(concept.vehicle ?? '').trim().toLowerCase();
  if ((media as readonly string[]).includes(said)) return said as VehicleMedium;
  if (said === 'none') return undefined;
  return vehicleMediumIn(concept.name, concept.tags ?? [], media);
}

/**
 * Why a concept goes back to the Narrator (T487, «ciò che sembra si comporta»): its name says a vehicle and the Narrator said it is none. A
 * boat that never moves deceives as a wall one walks through: a medium, or a name that says what it is (a wreck, a model).
 */
export function vehicleRefusal(concept: Pick<Concept, 'type' | 'name' | 'tags' | 'vehicle'>, media: readonly VehicleMedium[] = ['water', 'land']): string | undefined {
  if (concept.type !== 'object' || conceptMedium(concept, media)) return undefined;
  const named = vehicleMediumIn(concept.name, concept.tags ?? [], media);
  if (!named) return undefined;
  return `«${concept.name}» si presenta come un mezzo che si guida, ma "vehicle" dice none: un mezzo che non si guida inganna come un muro che si attraversa. Scrivi "vehicle": "${named}", o fanne ciò che è davvero e dillo nel nome (un relitto, un modellino, una cosa ormeggiata per sempre).`;
}

/** A concept as the Narrator wrote it, with its closed values internal (T310b): a kind, an interaction or a control in the Italian of before is the one it means. */
export function internalConcept(raw: Concept): Concept {
  const interaction = internalName('interazioni', String(raw.interaction ?? ''));
  return {
    ...raw,
    ...(Array.isArray(raw.actions) ? { actions: raw.actions.map((a) => ({ ...a, id: actionId(String(a?.id || a?.label || '')) })) } : {}),
    type: forgeKindOf(raw.type),
    interaction: (INTERACTIONS as readonly string[]).includes(interaction) ? (interaction as Interaction) : 'none',
    controls: (Array.isArray(raw.controls) ? raw.controls : []).map((c) => ({ ...c, action: internalName('comandi', String(c?.action ?? '')) })),
  };
}

/** The kernel, not an agent, writes the manifest: agents provide its content, the shape is guaranteed. */
export function assembleManifest(id: string, concept: Concept, physics: PhysicsSpec, code: CodeSpec, paletteCodes: string[], origin: ForgeOrigin, media?: readonly VehicleMedium[], landcraft?: LandcraftSaid): Manifest {
  let extra: Record<string, any> = {};
  try {
    const parsed = code.components_json ? JSON.parse(code.components_json) : {};
    // The components of 0.4 the Engineer may still write (`luce`, T308b) take the names of 0.5.
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) extra = internalComponents(parsed) as Record<string, any>;
  } catch {
    extra = {};
  }
  const hue = hashStr(id) % 360;
  const tiles = (concept.context?.terrains ?? []).filter((t) => paletteCodes.includes(t));
  const npc = concept.type === 'npc';
  const item = concept.type === 'item';
  const glyph = [...(concept.name.trim() || '?')][0].toUpperCase();
  const m: Manifest = {
    id,
    name: concept.name.trim(),
    kind: item ? 'item' : 'entity',
    version: '0.1.0',
    description: concept.description,
    ...(concept.glance ? { glance: concept.glance } : {}),
    lore: concept.lore,
    context: concept.context?.places ?? '',
    tags: concept.tags ?? [],
    origin,
    logic: 'logic.lua',
    appearance: { glyph, color: `hsl(${hue} 65% 68%)`, look: concept.look, model: ownModelId(id), class: thingClass(internalName('classi', concept.class ?? ''), concept.name, () => guessClass(`${concept.name} ${concept.look}`, npc ? 'figure' : undefined)).id, ...forgedSize(concept.size) },
    physics: {
      // Someone is never an obstacle (T807): neither to the others nor to their own steps.
      solid: item || npc ? false : !!physics.solid,
      radius: clamp(physics.radius, 0.2, 0.5, 0.35),
      pushable: !item && !!physics.pushable,
      mass: clamp(physics.mass, 0.1, 100, 1),
      friction: clamp(physics.friction, 0, 1, 0.6),
      speed: clamp(physics.speed, 0, 4, npc ? 1.2 : 0),
    },
    components: { ...extra },
    spawn: { tiles: tiles.length ? tiles : [paletteCodes[0] ?? 'g'], chance: clamp(concept.context?.rarity, 0.02, 0.5, 0.15), max: 1 },
  };
  // The events its code listens to (T773): said by the Engineer beside the code, checked by the validator; the timer it asks for, by the kernel (T854).
  const events = eventsOf(saidEvents(code.events), code.logic);
  if (events.length) m.events = events;
  // It reads where a wanderer points (T783): what the code does, the kernel says.
  if (readsAim(code.logic)) m.aim = true;
  // The libraries it calls (T789): the same.
  const uses = librariesIn(code.logic);
  if (uses.length) m.uses = uses;
  // The panels its code opens (T782), one or more: the same.
  const panels = npc ? [] : saidPanels(code.panels);
  if (panels.length) m.ui = panels.length === 1 ? panels[0] : panels;
  if (concept.unique) m.unique = true;
  if (npc) {
    m.interaction = { type: 'talk' };
    m.persona = concept.persona || `${concept.name}: ${concept.description}`;
    m.components!.wander = { dx: 0, dy: 0, t: 0, speed: m.physics!.speed };
    m.components!.mind = { mode: 'wander', mood: 'tranquillo' };
  } else if (item) {
    m.item = {
      stackable: !!physics.stackable,
      maxStack: physics.stackable ? Math.round(clamp(physics.max_stack, 1, 99, 10)) : 1,
      weight: clamp(physics.weight, 0, 50, 1),
      equippable: !!physics.equippable,
      controls: Object.fromEntries((concept.controls ?? []).map((c) => [c.action, c.description])),
    };
  } else if (concept.interaction === 'read') m.interaction = { type: 'read' };
  else if (concept.interaction === 'use' && !concept.actions?.length) m.interaction = { type: 'lua' };
  if (concept.type === 'object' && concept.actions?.length)
    m.actions = concept.actions.slice(0, 6).map((a) => ({ id: actionId(a.id || a.label), label: String(a.label).slice(0, 40), ...(a.requires ? { requires: String(a.requires) } : {}) }));
  if (concept.type === 'object' && concept.container) m.container = { size: Math.round(clamp(concept.container.capacity, 2, 16, 6)), loot: slug(concept.container.loot || 'comune') };
  // A chest that cannot be opened is incoherent: furniture that holds things always does.
  else if (concept.type === 'object' && FURNITURE.test(concept.name)) m.container = { size: 8, loot: /credenz|madia|dispens|cucin|cupboard|pantry|kitchen/i.test(concept.name) ? 'cucina' : /banco|bottega|attrezz|counter|workshop|tool/i.test(concept.name) ? 'bottega' : 'cassa' };
  // What the wind carries (T551, ADR-0294): a light thing of the world, never someone nor an item; pushed, so a wanderer walks it aside.
  const drift = readDrift(physics.drift);
  if (drift && concept.type === 'object' && m.physics!.mass! <= DRIFT.maxMass) m.physics = { ...m.physics!, drift, pushable: true };
  if (m.physics!.pushable) m.components!.vel = { x: 0, y: 0 };
  // What a wanderer can carry elsewhere (T292): an object the Narrator (or who asked for it) says so of, of a class one lifts.
  const size = m.appearance!.size ?? (m.appearance as { taglia?: string }).taglia;
  if (concept.type === 'object' && concept.takeable === true && TAKEABLE_CLASSES.has(m.appearance!.class!) && size !== 'large') m.takeable = true;
  // A vehicle (T487, ADR-0244): what looks like one behaves as one. Its medium and the Physicist's numbers within the kernel's limits; solid
  // (its deck is its form's floors), never pushed nor taken; on the water a vessel, so the Sculptor makes it float (ADR-0228).
  const medium = conceptMedium(concept, media);
  if (medium) {
    m.vehicle = vehicleFor(medium, { speed: physics.vehicle_speed, accel: physics.vehicle_accel, turn: physics.vehicle_turn, draught: physics.draught, sail: physics.vehicle_sail, air: physics.vehicle_air, toughness: physics.vehicle_toughness, sink: physics.vehicle_sink, kind: concept.vehicle_kind }, concept.name, landcraft);
    m.physics = { ...m.physics!, solid: true, pushable: false, speed: 0 };
    delete m.physics.drift;
    delete m.takeable;
    delete m.components!.vel;
    // Drawn as what it is (T573): on the water a vessel, elsewhere never a building one enters.
    m.appearance!.class = vehicleClassFor(medium, m.appearance!.class);
    // By land its kind is its size (T833).
    const look = m.appearance as { size?: string; taglia?: string };
    if (medium === 'land') delete look.size, delete look.taglia;
  }
  return m;
}

/** The last attempt did not pass the kernel's checks: `agent` is whose it was, as on an error of `Council.ask`. */
export class ForgeRejected extends Error {
  constructor(message: string, readonly agent: AgentId) {
    super(message);
  }
}

export async function forge(c: Council, req: ForgeRequest, validate: ModuleValidator): Promise<ForgeResult> {
  const data = { request: req };
  const codes = req.paletteCodes.map((code, i) => (req.paletteNames?.[i] ? `${code} ${req.paletteNames[i]}` : code)).join(', ');

  const askConcept = (feedback = '') =>
    c.ask<Concept>(
      'narrator',
      'forge.concept',
      [
        `Request (${req.origin}): ${req.prompt}`,
        req.permissive ? 'The wanderer has transcended: they are a member of the Council. Take their request as they want it; refuse only what would destroy the universe, themselves or the laws of the game. Stay faithful to their request, even if it is unusual.' : '',
        req.kind ? `It must be of type "${req.kind}".` : 'Choose the type: npc (a simulated person), object (stands in the world, inert or interactive), item (it is picked up and goes into the inventory).',
        `Valid terrains for "context.terrains" (only the code goes in the answer): ${codes}. Choose the ground of the places you say it stands in. "rarity" between 0.02 and 0.5.`,
        'The "look" is a figure of voxels: no writing, letters, numbers nor symbols on it (a sign, a label, a dial, a screen is a clean patch of colour; what is written there is said in the texts), and nothing of it shines by itself but a lamp or a fire.',
        'For an npc: a concrete trade or role of the world (baker, guard, shepherd, healer, brigand, merchant…), never abstract roles; in "persona" the sheet of the kind of character (every individual will then have a name and a story of their own), in the language of the world: how they speak, what they want, what they know and believe of their world; in "carries" 3-6 common things of their trade.',
        req.existingNames?.length ? `They exist already (no doubles, neither of name nor of role): ${req.existingNames.slice(0, 80).join(', ')}.` : '',
        'For an object: in "actions" 1-4 concrete things one can do with it (open, draw water, sleep, light, pray…; not sitting, lying down nor getting up: the world offers them by itself on what has a seat or a bed), with "requires" if a tool is needed; if it is a piece of furniture that holds things, "container" with capacity and loot table (in Italian: cucina, cassa, bottega, comune, contadino); "takeable" true if a wanderer could lift it and set it down elsewhere (a cupboard, a chest, a stool), false if it is fixed or built in place (a well, an oven, a statue).',
        `For an object a wanderer rides and steers (a boat, a barge, a raft, a cart, a wagon, a sledge${(req.media ?? []).includes('void') ? ', a capsule' : ''}${(req.media ?? []).includes('rail') ? ', and on the rails of this world a tram, a train, a mine cart' : ''}): "vehicle" says what it moves on, and it is really ridden: a deck one stands on, a helm one steers by; on the land it is as large as it is in the world and one sits at its controls, so "vehicle_kind" says which it is, and its "look" says its seats, its bar, wheel or reins, and what draws it, if something does. "vehicle": "none" for everything else, and for what only looks like one: then say it in the name (a wreck, a model, a boat hauled out for good).`,
        req.piece ? `It is a piece of furniture one puts in a room of a house (class "${req.piece.class}", "vehicle": "none"): of this world's age, materials and craftsmen; its name begins with what it is.` : '',
        req.line ? lineLine(req.line) : '',
        req.takeable !== undefined ? `Who asked for it decided: ${req.takeable ? 'a wanderer can lift it and set it down elsewhere ("takeable": true)' : 'it stays where it is built ("takeable": false)'}.` : '',
        'For an item list in "controls" at most two entries: "use" = effect on whoever uses it, or consumption (eat, drink, read, light); "action" = effect on what the wanderer has in front of them (cut, hit, open, dig).',
        'Do not create modules for elements of the terrain (paths, rivers, bridges, walls, meadows): those are the Cartographer\'s map. Create concrete things that stand on the terrain.',
        feedback && `The Arbiter objected: ${feedback}`,
      ]
        .filter(Boolean)
        .join('\n'),
      CONCEPT_SCHEMA,
      { data, chi: req.chi },
    ).then(internalConcept);
  const askPhysics = (concept: Concept, feedback = '') =>
    c.ask<PhysicsSpec>(
      'physicist',
      'forge.physics',
      [
        `Define the physics of this element consistently with what it is and with the look described:\n${JSON.stringify(told(concept), null, 1)}`,
        'Units: "radius" in tiles (0.2-0.5), "speed" in tiles/s (0 if it does not move by itself), "mass" in kg, "friction" 0-1 (how fast it stops if pushed), "weight" in inventory units (the wanderer carries 20 without slowing down).',
        vehicleLine(conceptMedium(concept, req.media)),
        feedback && `The Arbiter objected: ${feedback}`,
      ]
        .filter(Boolean)
        .join('\n'),
      concept.type === 'npc' ? LIVING_PHYSICS_SCHEMA : PHYSICS_SCHEMA,
      { chi: req.chi, data: { ...data, concept } },
    ).then((said) => {
      // Said anyway of someone (a model that adds it of its own): it goes no further, nor to the Engineer nor to the Arbiter.
      if (concept.type === 'npc') delete said.solid;
      return said;
    });
  const askCode = (concept: Concept, physics: PhysicsSpec, feedback = '') =>
    c.ask<CodeSpec>(
      'engineer',
      'forge.code',
      [
        `Write logic.lua for this module.\nConcept:\n${JSON.stringify(told(concept), null, 1)}\nPhysics:\n${JSON.stringify(physics)}`,
        req.worldContext ?? '',
        `Required functions: ${requiredHooks(concept).join(', ') || 'none (return a table M anyway)'}.`,
        'In "components_json" any extra components as a JSON object (a string), e.g. {"light":{"lit":false}}. No state in Lua variables.',
        `If the API is missing a primitive, schema field, task or ceiling you would have needed, list at most ${MAX_MISSING} in "missing" (otherwise leave it empty).`,
        req.line ? 'It is a car of a line: the kernel brings it, drives it, couples it to its train and opens its gates at the stops. The module does none of it: M with no function, unless the car itself makes something happen.' : '',
        feedback && `TO FIX: ${feedback}`,
      ]
        .filter(Boolean)
        .join('\n'),
      CODE_SCHEMA,
      { ...req.engineer?.call(), chi: req.chi, data: { ...data, concept, physics }, temperature: 0.3 },
    ).then(internalCode);

  // Who asked for it decided whether it can be taken (T292): the concept says what they said.
  const decided = (x: Concept): Concept => (req.takeable === undefined ? x : { ...x, takeable: req.takeable });
  // The kind who asked for it said, but what stands where it is built is never a tool in the bag (T515): a fountain asked as an item is a thing of the world.
  const kindOf = (x: Concept): Concept => {
    // A car of a line is one whatever the answer says (T770).
    if (req.line) return lineConcept(x, req.line);
    if (!req.kind) return x;
    if (req.kind === 'item' && standsInPlace(x)) {
      c.say('kernel', 'corregge', `«${x.name}» sta dove è costruito: è una cosa del mondo, non uno strumento da portare`, 'narrator');
      return { ...x, type: 'object', takeable: false };
    }
    return { ...x, type: req.kind };
  };
  let concept = kindOf(decided(await askConcept()));
  c.say('narrator', 'propone', `«${concept.name}» (${concept.type}): ${concept.description}`);
  // Inside the world nothing knows of the Council's table; nor is anything made twice.
  // The words metaBreak knows, then the four questions of `text.fourthwall` (T350): what breaks goes back to the Narrator with the reason.
  // What one sees of it (T838) is held apart: long, or in the words of the sculptor's bench, it goes back once; the second time the local rule mends it.
  const breaks = (x: Concept) => c.fourthWall(`${x.name} ${x.description} ${x.persona ?? ''} ${x.lore ?? ''}`, req.chi);
  for (let tries = 0; tries < 2; tries++) {
    const meta = await breaks(concept);
    const dup = req.existingNames?.find((n) => normName(n) === normName(concept.name));
    const unseen = tries === 0 ? c.glanceFault(concept.glance) : undefined;
    if (!meta && !dup && !unseen) break;
    const why = !meta && !dup ? `«${concept.name}»: ${unseen}. Il resto resta com'è.` : meta ? `«${concept.name}» rompe la quarta parete («${meta}»): dentro il mondo nessuno sa di codice, simulazioni o del Concilio. Crea una persona o una cosa vera del mondo.` : `«${concept.name}» esiste già: crea qualcosa di diverso.`;
    c.say('kernel', 'scarta', why, 'narrator');
    concept = kindOf(decided(await askConcept(why)));
    if (tries === 1 && ((await breaks(concept)) || req.existingNames?.some((n) => normName(n) === normName(concept.name)))) throw new ForgeRejected(`ancora fuori dal mondo o doppione: ${concept.name}`, 'narrator');
  }
  const seen = (x: Concept): Concept => {
    const { glance, ...rest } = x;
    return { ...rest, ...c.glance(glance) };
  };
  // Buildings are environments (the Cartographer's layouts), never one-tile objects.
  if (isStructure(concept)) {
    const why = `«${concept.name}» è un edificio o una struttura: quelli sono ambienti del Cartografo, non oggetti. Crea invece qualcosa che sta dentro o fuori un edificio (un mobile, un attrezzo, una persona).`;
    c.say('kernel', 'scarta', why, 'narrator');
    concept = kindOf(decided(await askConcept(why)));
    if (isStructure(concept)) throw new ForgeRejected(`ancora una struttura: ${concept.name}`, 'narrator');
    c.say('narrator', 'corregge', `«${concept.name}» (${concept.type}): ${concept.description}`);
  }
  // What looks like a vehicle behaves as one (T487, ADR-0244): a name that says a boat while the Narrator said none goes back to them once.
  const refused = vehicleRefusal(concept, req.media);
  if (refused) {
    c.say('kernel', 'scarta', refused, 'narrator');
    concept = kindOf(decided(await askConcept(refused)));
    const still = vehicleRefusal(concept, req.media);
    if (still || isStructure(concept)) throw new ForgeRejected(still ?? `ancora una struttura: ${concept.name}`, 'narrator');
    c.say('narrator', 'corregge', `«${concept.name}» (${concept.type}): ${concept.description}`);
  }
  let physics = await askPhysics(concept);
  c.say('physicist', 'propone', `${firmness(concept, physics)}${physics.pushable ? ', spingibile' : ''}, ${physics.mass} kg, peso ${physics.weight}${physics.note ? ` — ${physics.note}` : ''}`);
  const reportedMissing: ReportedGap[] = [];
  const collectMissing = (items: ReportedGap[] | undefined) => {
    for (const g of items ?? []) {
      if (reportedMissing.length >= MAX_MISSING) break;
      if (!reportedMissing.some((x) => x.kind === g.kind && x.name.toLowerCase() === g.name.toLowerCase())) reportedMissing.push(g);
    }
  };
  let code = await askCode(concept, physics);
  collectMissing(code.missing);
  // The module it was missing to (T854): said once it is one.
  let made: string | undefined;
  c.say('engineer', 'propone', `logic.lua, ${code.logic.split('\n').length} righe${code.note ? ` — ${code.note}` : ''}`);

  // The Arbiter checks that narrative, physics and code tell the same story.
  try {
    const review = await c.ask<{ approved: boolean; problems: Array<{ agent: AgentId; problem: string }> }>(
      'arbiter',
      'forge.review',
      `${req.permissive ? 'The wanderer has transcended: they are a member of the Council. Take their request as they want it; refuse only what would destroy the universe, themselves or the laws of the game. Do not object to the idea itself: only to technical inconsistencies that would break the game.\n' : ''}Check that the narrative, the look, the physics and the code of this module agree. Point out only concrete inconsistencies, naming the agent responsible.\nConcept:\n${JSON.stringify(told(concept), null, 1)}\nPhysics:\n${JSON.stringify(physics)}\nlogic.lua:\n${code.logic}`,
      REVIEW_SCHEMA,
      { chi: req.chi, data: { ...data, concept, physics, code }, temperature: 0.2 },
    );
    if (review.approved || !review.problems?.length) c.say('arbiter', 'approva', `«${concept.name}» è coerente.`);
    else {
      for (const p of review.problems.slice(0, 3)) c.say('arbiter', 'obietta', p.problem, p.agent);
      const issues = (agent: AgentId) => review.problems.filter((p) => p.agent === agent).map((p) => p.problem).join('; ');
      if (issues('narrator')) {
        concept = kindOf(decided(await askConcept(issues('narrator'))));
        // What the Arbiter's round gave back still behaves as it looks (T487): else the kernel's word, as for a name nobody gave a medium.
        if (vehicleRefusal(concept, req.media)) concept = { ...concept, vehicle: undefined };
        c.say('narrator', 'corregge', `«${concept.name}»: ${concept.description}`);
      }
      if (issues('physicist') || issues('narrator')) {
        physics = await askPhysics(concept, issues('physicist'));
        c.say('physicist', 'corregge', `${firmness(concept, physics)}, ${physics.mass} kg, peso ${physics.weight}`);
      }
      if (issues('engineer') || issues('narrator') || issues('physicist')) {
        code = await askCode(concept, physics, issues('engineer'));
        collectMissing(code.missing);
        c.say('engineer', 'corregge', `logic.lua riscritto (${code.logic.split('\n').length} righe)`);
      }
    }

    // The kernel's validator has the last word; its errors go back to the Engineer.
    const id = moduleId(concept, req.existingIds);
    const assemble = () => lineManifest(pieceManifest(assembleManifest(id, seen(concept), physics, code, req.paletteCodes, req.origin, req.media, req.landcraft), req.piece), req.line);
    let manifest = assemble();
    for (let round = 0; ; round++) {
      const missing = requiredHooks(concept).filter((h) => !new RegExp(`function\\s+M\\.${h}\\b|M\\.${h}\\s*=\\s*function`).test(code.logic));
      const errors = [...validate(manifest, code.logic), ...missing.map((h) => `manca la funzione M.${h}`)];
      if (!errors.length) break;
      c.say('kernel', 'scarta', errors.join('; '), 'engineer');
      if (round >= 2) throw new ForgeRejected(`modulo non valido: ${errors.join('; ')}`, 'engineer');
      code = await askCode(concept, physics, errors.join('; '));
      collectMissing(code.missing);
      c.say('engineer', 'corregge', 'logic.lua corretto');
      manifest = assemble();
    }

    made = id;
    return {
      id,
      manifest,
      logic: code.logic,
      concept,
      ...(reportedMissing.length ? { missing: reportedMissing } : {}),
      summary: `${concept.type === 'npc' ? 'Nuovo abitante' : concept.type === 'item' ? 'Nuovo strumento' : manifest.vehicle ? 'Nuovo mezzo' : 'Nuovo oggetto'} «${concept.name}» (${id})${manifest.takeable ? ', si può spostare' : ''}${manifest.vehicle ? `, si guida (${MEDIUM_SAID[manifest.vehicle.medium as VehicleMedium]})` : ''}`,
    };
  } finally {
    if (reportedMissing.length) req.onMissing?.(reportedMissing, made);
  }
}

/** How the summary of a forge says where a vehicle goes (T487). */
const MEDIUM_SAID: Record<VehicleMedium, string> = { water: "sull'acqua", land: 'su terra', void: 'nel vuoto', rail: 'su rotaia' };

/** What the Physicist is told of a vehicle (T487, T450): the numbers of the kernel's limits, with things of the world to measure them by. */
function vehicleLine(m: VehicleMedium | undefined): string {
  if (!m) return '';
  const on = m === 'water' ? 'on the water' : m === 'land' ? 'on the land' : m === 'rail' ? 'on the rails of the world: its track turns it, "vehicle_turn" does not count' : 'in the void';
  return `It is a vehicle a wanderer rides and steers (${on}): "vehicle_speed" its top speed in tiles/s (${VEHICLE_LIMITS.speed.join('-')}; a body walks 6 and swims 2.4: a raft 1.5, a rowing boat or a barge 2-3, a sailing ship 3-5, a cart 3, a tram 4, a train 6, a capsule 6), "vehicle_accel" how fast it gathers way (${VEHICLE_LIMITS.accel.join('-')}), "vehicle_turn" how fast its bow turns in radians/s (${VEHICLE_LIMITS.turn.join('-')}: a barge 0.5, a canoe 1.2)${m === 'land' ? '; by its kind, on the land: a handcart 2.5 and 0.8, a cart 2 and 0.5, a carriage 4 and 0.6, a bus 6 and 0.8, a van 7 and 0.9, a car 8 and 1.1, a bicycle 6 and 1.6, a motorbike 8 and 1.5' : ''}${m === 'water' ? ', "draught" deep only for a ship that sails the open sea, shallow for what floats on every water (a barge, a raft, a rowing boat), "vehicle_sail" 0-1 if driven by wind' : ''}${m !== 'void' ? ', "vehicle_air" true only if it has a sealed cabin holding breathable air (a pressurized rover or submersible)' : ''}, "vehicle_toughness" how sturdy its hull is (${VEHICLE_LIMITS.toughness.join('-')}: a raft 0.5, planks 1, an ironclad 3)${m === 'water' ? `, "vehicle_sink" how many seconds it takes to go down once its hull gives way (${VEHICLE_LIMITS.sink.join('-')}: a raft 3, a rowing boat 5, a galleon 20)` : ''}.`;
}

/** A generated module failed at runtime: the Engineer gets the code and the error, and fixes it. */
export async function repairLogic(c: Council, manifest: Manifest, logic: string, error: string, feedback = '', onMissing?: (gaps: ReportedGap[]) => void, engineer?: EngineerRequest, worldContext?: string): Promise<string> {
  const code = await c.ask<CodeSpec>(
    'engineer',
    'forge.fix',
    [
      `The module ${manifest.id} («${manifest.name}», ${manifest.description ?? ''}) entered the universe but fails during play.`,
      `Runtime error: ${error}`,
      `Current logic.lua:\n${logic}`,
      worldContext ?? '',
      'Fix it keeping the same intended behaviour. Use only the documented API.',
      `If fixing it properly requires a missing API primitive, schema field, task or ceiling, list at most ${MAX_MISSING} in "missing" (otherwise leave it empty).`,
      feedback && `The validator refused the previous fix: ${feedback}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
    CODE_SCHEMA,
    { ...engineer?.call(), data: { manifest, logic, error }, temperature: 0.2 },
  );
  const cleaned = internalCode(code);
  if (cleaned.missing?.length) onMissing?.(cleaned.missing);
  return cleaned.logic;
}

/** The functions the wanderer reaches a module by: a code written again still has those it had. */
const REACHED = ['on_act', 'on_interact', 'on_use', 'on_action', 'on_slot', 'on_ui'] as const;
const hasHook = (logic: string, h: string): boolean => new RegExp(`function\\s+M[.:]${h}\\b|M\\.${h}\\s*=`).test(stripLuaText(logic));
export const lostHooks = (before: string, after: string): string[] => REACHED.filter((h) => hasHook(before, h) && !hasHook(after, h));

/** The manifest of a module whose code was written again (T854): what the code says of itself (its events, its libraries, its aim), its components and panels where the answer has some; all the rest is as it was. */
export function rewrittenManifest(m: Manifest, code: CodeSpec): Manifest {
  const out: Manifest = { ...m };
  const heard = hasHook(code.logic, 'on_event');
  const events = eventsOf(heard ? (code.events === undefined ? (m.events ?? []) : saidEvents(code.events)) : [], code.logic);
  if (events.length) out.events = events;
  else delete out.events;
  if (readsAim(stripLuaText(code.logic))) out.aim = true;
  const uses = librariesIn(code.logic);
  if (uses.length) out.uses = uses;
  else delete out.uses;
  try {
    const more = code.components_json ? JSON.parse(code.components_json) : undefined;
    if (more && typeof more === 'object' && !Array.isArray(more)) out.components = { ...(internalComponents(more) as Record<string, any>), ...m.components };
  } catch {
    /* no components to add */
  }
  const panels = code.panels === undefined || m.persona !== undefined ? [] : saidPanels(code.panels);
  if (panels.length) out.ui = panels.length === 1 ? panels[0] : panels;
  return out;
}

/** The code of a module that is there and works, asked again with the API of today (T854): `gaps` is what its Engineer said was missing. */
export async function rewriteCode(c: Council, manifest: Manifest, logic: string, gaps: ReadonlyArray<{ name: string; reason: string }>, o: { feedback?: string; engineer?: EngineerRequest; worldContext?: string; onMissing?: (gaps: ReportedGap[]) => void } = {}): Promise<CodeSpec> {
  const { id, name, description, tags, components, actions, item, events, ui, vehicle, container } = manifest;
  const code = internalCode(
    await c.ask<CodeSpec>(
      'engineer',
      'forge.code',
      [
        `The module ${id} is in the universe and works. It was written when the API of the kernel had less than it has now: write its logic.lua again, as you would today.`,
        gaps.length ? `What was missing then, in the words of who wrote it:\n${gaps.map((g) => `- ${g.name}: ${g.reason}`).join('\n')}\nWhere the API has it now, use it and take away what went round it. What it still does not have, leave as it is.` : 'Look for what it does in a roundabout way (it looks for a coin by its name, it counts the time at another occasion) and the API now does.',
        `Its manifest, which stays:\n${JSON.stringify({ name, description, tags, components, actions, item, events, ui, vehicle, container }, null, 1)}`,
        `Its logic.lua:\n${logic}`,
        o.worldContext ?? '',
        'Keep all the rest: what it does, the texts it says, the ids of its actions, its components, the keys of its store and what is under them (the world has some already, and they must still read). Change nothing for its own sake: if the API has nothing better for it, give it back as it is.',
        '"events" is the whole list of what it listens to from now on. "components_json" only for components it did not have. "panels" only if they change.',
        `If the API is still missing a primitive, schema field, task or ceiling, list at most ${MAX_MISSING} in "missing" (otherwise leave it empty).`,
        o.feedback && `TO FIX: ${o.feedback}`,
      ]
        .filter(Boolean)
        .join('\n\n'),
      CODE_SCHEMA,
      { ...o.engineer?.call(), data: { manifest, logic, rewrite: gaps }, temperature: 0.2 },
    ),
  );
  if (code.missing?.length) o.onMissing?.(code.missing);
  return code;
}

/**
 * The Engineer's code with the names of the contract 0.5 (T308b) and the values of 0.7 (T310b): what it may still write with those of
 * before (`ecs.get(u, "luce")`, `world.impresa`, `mind.mode == "vaga"`, `items.bonus(it, "difesa")`) is ported as a universe of before
 * is (`luaFor0_5`, `luaFor0_7`): its prompts are English since T310, the port stays a contract more.
 */
function internalCode(code: CodeSpec): CodeSpec {
  const missing = readMissing(code.missing, MAX_MISSING);
  return { ...code, logic: luaFor0_7(luaFor0_5(String(code.logic ?? ''))), ...(missing.length ? { missing } : {}) };
}


const JUDGE_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    possible: { type: 'BOOLEAN' },
    result: { type: 'STRING', description: 'name of the resulting tool; if it exists already, use exactly that name' },
    description: { type: 'STRING' },
    reason: { type: 'STRING' },
  },
  required: ['possible', 'reason'],
};

/** Narrator and Physicist decide together whether two things can be combined, and into what. */
export async function judgeCombination(
  c: Council,
  a: { name: string; description: string },
  b: { name: string; description: string },
  knownItems: string[],
  focus?: string[],
): Promise<{ possible: boolean; result?: string; description?: string; reason: string }> {
  const r = await c.ask<{ possible: boolean; result?: string; description?: string; reason: string }>(
    'narrator',
    'craft.judge',
    `The wanderer tries to combine «${a.name}» (${a.description}) with «${b.name}» (${b.description}). Does it make sense in the world and physically? If so, what comes out of it (a tool)? Tools that already exist: ${knownItems.join(', ') || 'none'}. Be strict: most combinations produce nothing.`,
    JUDGE_SCHEMA,
    { data: { a, b, knownItems }, temperature: 0.4, focus },
  );
  c.say('narrator', r.possible ? 'propone' : 'obietta', r.possible ? `«${a.name}» + «${b.name}» → «${r.result}». ${r.reason}` : r.reason);
  return { possible: !!r.possible && !!r.result, result: r.result, description: r.description, reason: r.reason };
}

export const agentName = (id: AgentId | 'kernel') => (id === 'kernel' ? 'Kernel' : AGENTS[id].name);
