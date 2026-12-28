// The Contract between the kernel and the universes (T771, ADR-0417; docs/architettura/contratto.md): the one registry of what a universe may
// use of the kernel. Its four faces were written by hand in a dozen places that drifted apart (docs/design/confine-kernel-universo.md § 2);
// here each is written once:
//
//   1. the Lua API (`LUA_PRIMITIVES`), what the sandbox gives beside it (`LUA_GLOBALS`), the hooks the kernel calls (`LUA_HOOKS`), the events
//      that cross (`LUA_EVENTS`), the fields of the registries Lua reads (`LUA_REGISTRY_FIELDS`), what a module may ask the Council
//      (`LUA_ASKS`), the elements of a panel (`PANEL_ELEMENTS`), the components the kernel knows (`LUA_COMPONENTS`), the effects (`EFFECTS`);
//   2. the fields of a manifest (`MANIFEST_FIELDS`);
//   3. the tags of the MarkovJunior of the game (`MJ_TAGS`);
//   4. the tasks of the Council: `CENSUS` (coefficients.ts), each with its shape and the lanes it writes in.
//
// From it are made the validator's list (`LUA_API`), the reference of the API the kernel puts after the Engineer's role at every call
// (`engineerReference`), the guard of the components (`GUARDED_COMPONENTS`), the events a module may listen to (`eventErrors`), the ceilings
// (`LUA_LIMITS`) and the tables of the document (`npm run contratto`). What cannot
// be made is checked: tests/contratto.test.ts holds every face to the code, and a row taken away, or a primitive given without its row, fails
// `npm test`. A row says from which contract of the kernel it exists (`since`, the `X.Y` of version.ts): adding a row is an increment, taking
// one away or changing what it means is a new contract.
//
// A leaf: it imports types only, so the validator, the Council and the tools all read it.

import type { CoefficientKey } from './coefficients';
import type { Host } from './sandbox';
import type { EffectType, Manifest, UiElement } from './types';

// ---------------------------------------------------------------------------------------------------------------- 1. The Lua API

/** The tables of the API, in the order the validator names them. */
export const LUA_TABLES = ['ecs', 'world', 'inventory', 'input', 'bus', 'items', 'ui', 'council', 'lib'] as const;
export type LuaTable = (typeof LUA_TABLES)[number];

/**
 * Who a row is for: `engineer`, the modules the Council writes (and so anybody's); `core`, the modules of the seed the kernel calls by name
 * (`core.*`); `generator`, the module of the terrain; `runes`, the lines written on the carpet.
 */
export type Audience = 'engineer' | 'core' | 'generator' | 'runes';

/** The sections of the reference, in the order the Engineer reads them; `intro` is said once, before the functions of the section. */
export const LUA_SECTIONS = [
  { id: 'entities', title: 'Entities and components' },
  { id: 'world', title: 'The world around' },
  { id: 'things', title: 'Containers, inventories, items' },
  {
    id: 'placed',
    title: 'Things that stay, and their forms',
    intro:
      'What `world.spawn` and `ecs.spawn` make is gone when the world opens again. A thing put down with `world.place` stays: it is written in the place it stands in, goes and comes back with it, keeps what its container holds and the form it was given. Its id changes at every opening, `world.origin(id)` never does.',
  },
  { id: 'store', title: 'What lasts' },
  { id: 'land', title: 'The land: nature, the hour, regions, strata, waters, cover, fields, wind, ambience' },
  {
    id: 'nets',
    title: 'The nets of the world',
    intro: 'The high roads, the streets, the railways, a riverside walk: what crosses many places on the borders between them. Read only, and only of the loaded places.',
  },
  {
    id: 'vehicles',
    title: 'Vehicles',
    intro:
      'A vehicle is a thing whose module says `vehicle`: a boat, a cart, a capsule of the void. Its `medium` is `water`, `land`, `void`, or `rail` for what runs on the rails of the world (a tram, a train: the kernel keeps it on its track and turns it, `thrust` is ahead or astern, `steer` chooses the branch at the next switch, above 0 the left one and below 0 the right one; one whose `run` is set, `"open"` at a stop or `"shut"` on its way, is a train of a line: the kernel runs it by the hour, it takes no order). The kernel puts a capsule at the landing of every land of the void, you never make one. The kernel moves the vehicles, carries whoever stands on the deck and lets whoever holds the helm steer with the keys; you never move a vehicle nor whoever is aboard (`pos` of a vehicle is a copy, writing it does nothing).',
  },
  {
    id: 'carrying',
    title: 'Carrying',
    intro:
      'Anything may carry anything: a drone one hangs from, a beast one rides, a pocket, the wagons of a train. You ask, the kernel checks and carries. A wanderer is carried only by their own doing: call `world.carry` from their action (`on_act(id, user, action)` with `user`), never on another wanderer; they always get off from the menu, and their keys still reach you (`input.held(action, user)`) to steer what carries them.',
  },
  {
    id: 'postures',
    title: 'Sitting, lying, riding',
    intro:
      'A body stands, sits (`"sit"`), rides astride (`"straddle"`), is at the controls of a vehicle (`"drive"`) or lies (`"lie"`). The kernel knows the places of a thing: the ones its model marks with its letters, else those its shape and its name show (a chair, a bench, a bed, the benches of a carriage), and that a place is of one body. The menu of such a thing already offers «Siediti», «Sdraiati», «Alzati»: write no action for them. An action that is more than that (a sleep that rests, a meal at the table) puts the body there with the effect `{"type":"posture","posture":"lie"}` or with `world.posture`, and `ecs.get(user, "posture")` says how they are. They get up from the menu, by walking, or when you say so.',
  },
  { id: 'people', title: 'People and their work' },
  { id: 'input', title: 'Keys and events' },
  {
    id: 'council',
    title: 'Asking the Council',
    intro:
      'A module may ask the Council for a choice, a line or a short text while the world goes on. It costs somebody money, so the master may turn it off and the kernel rations it: write every module so that it does well without an answer. You never wait: `council.ask` gives a ticket at once, and the answer comes later as the event `"council:answer"`, to your module alone.',
  },
  {
    id: 'panels',
    title: 'Panels',
    intro:
      'A module brings panels in the `ui` of its manifest: `{"id":"desk","title":"Lo scrittoio","elements":[…]}`, or a list of them. A panel of a system is a tab of the inventory (with `"tab": false` it is not); `ui.open` opens one from anything one uses. What an element shows (its `field`, `"component.field"`) is read from a component of the wanderer who looks, never from a shared entity: write to each wanderer their own, and a change shows by itself.',
  },
  {
    id: 'lib',
    title: 'Small functions, and the libraries of the world',
    intro:
      'What every module writes for itself is here already: do not write it again. Beside these, a world may have libraries (`lib.<name>`, a table of functions, read only): those of this world are listed in the request; call them by their full name (`lib.<name>.<function>(…)`) and the kernel gives them to your module. A library never touches the world: it takes values and gives values back.',
  },
] as const;
export type LuaSectionId = (typeof LUA_SECTIONS)[number]['id'];

/** A function of the Lua API. */
export interface LuaPrimitive {
  /** The table it is in and its name there. */
  name: `${LuaTable}.${string}`;
  /** The contract of the kernel it exists from. */
  since: string;
  /** Its arguments, as a module writes them. */
  args: string;
  /** What comes back, in a few words; empty when nothing does. */
  returns: string;
  for: Audience;
  section: LuaSectionId;
  /** What the Engineer is taught of it, in English. */
  doc: string;
  /** Its ceilings, where the kernel keeps any. */
  limits?: string;
  /** The functions of the Host it crosses the sandbox with. */
  host: readonly (keyof Host)[];
}

/**
 * What Lua reads of the registries of the world (T785, ADR-0422), field by field: a place written, an individual, a venture. Lists of what
 * goes, as those of src/session/files.ts (rule 8f): a field of a registry that is not named here stays home, whatever the registry holds.
 * **Never** here the memories of an individual, their sheet, their bonds, what they said: they hold words of the wanderers (rule 9).
 */
export const LUA_REGISTRY_FIELDS = {
  places: {
    key: 'the key of the place, `"cx,cy"`, as the events and `on_return` name it',
    cx: 'the place counted from the first, eastward',
    cy: 'the same, southward',
    name: 'its name',
    region: 'the name of the region of the atlas it is in, when it is in one',
    environment: 'the id of its environment (`"village"`)',
    loaded: 'whether it has its things now: only a loaded place has entities',
  },
  people: {
    name: 'the name, which nobody else has',
    kind: 'the module of their body',
    job: 'the trade, in the words of the world',
    home: 'the key of the place they belong to',
    stage: '`"child"`, `"adult"` or `"old"`',
    alive: 'false for the dead, whom the registry keeps',
  },
  precincts: {
    id: 'its id, as the names of the nets of its way say it (`precinct.<id>.<n>`)',
    name: 'what the world calls it',
    x: 'its middle, a tile of the world',
    y: 'the same',
    width: 'how many places it takes, eastward',
    height: 'the same, southward',
    ring: 'the net of its way, when it is one closed ring one walks (`world.net_route`)',
    lane: 'how wide that way is, in tiles',
    runs: 'what is made to run on it, a module or the name of a spot, when something is',
    count: 'how many of them',
    speed: 'how fast, in tiles a second',
    laps: 'how many rounds',
  },
  rides: {
    id: 'its module, for `world.spawn`',
    name: 'what the world calls it',
    medium: '`"land"`, `"water"`, `"void"` or `"rail"`',
    kind: 'on land, which kind it is: `"bicycle"`, `"motorbike"`, `"handcart"`, `"cart"`, `"carriage"`, `"car"`, `"van"` or `"bus"`',
    length: 'how long it is, in tiles',
    width: 'how wide it is',
    speed: 'how fast it goes at most, in tiles a second',
    line: 'true for what carries people along the main roads of this world by the hour',
  },
  ventures: {
    id: 'its id',
    title: 'its title',
    type: '`"construction"`, `"harvest"`, `"feast"`, `"research"`, `"reclamation"`, `"journey"` or `"election"`',
    state: '`"active"`, `"waiting"` (something is missing), `"stopped"` or `"finished"`',
    place: 'the key of its place',
    phase: 'the name of the phase it is at, none when it is finished',
    progress: 'how far along it is, 0 to 1',
    x: 'where one works at it, a tile of the world',
    y: 'the same',
  },
} as const;
export type LuaRegistry = keyof typeof LUA_REGISTRY_FIELDS;

/** A row of a registry as the reference spells it (`{name=, kind=, …}`), and what each field says. */
const rowOf = (r: LuaRegistry): string => `{${Object.keys(LUA_REGISTRY_FIELDS[r]).map((f) => `${f}=`).join(', ')}}`;
const fieldsOf = (r: LuaRegistry): string => Object.entries(LUA_REGISTRY_FIELDS[r]).map(([f, doc]) => `\`${f}\` ${doc}`).join('; ');

/** Why `world.place` puts nothing down (T775, ADR-0428): what it gives back beside `nil`, a closed list in English. */
export const LUA_PLACE_REASONS = {
  module: 'only a module puts things in the world',
  often: 'asked too many times just now, whatever came of it: ask again later',
  thing: 'no entity of the universe is called so, or it is a person, a vehicle, an item',
  unique: 'there is one already, and only one there may be',
  nowhere: 'the place is not loaded, or it has nothing to lean on',
  ground: 'the water, the void',
  taken: 'a wall, another thing, the works of a street',
  lying: 'an item lies there',
  rune: 'a rune is there',
  someone: 'somebody stands there',
  door: 'before a door',
  split: 'it would close a way',
  state: 'the state is not plain data, it is too much, or the module of the thing has no code to read it',
  full: 'the place has as many as it may',
  hour: 'the module has put as many as it may in this hour of the world',
  world: 'the world has as many as it may',
} as const;
export type PlaceReason = keyof typeof LUA_PLACE_REASONS;
const placeReasons = (): string => Object.entries(LUA_PLACE_REASONS).map(([k, doc]) => `\`"${k}"\` (${doc})`).join(', ');

/**
 * The knobs of the lobby Lua reads (`world.knob`, T785), each a number from 0 to 1: how often the Council is asked for something, fixed while
 * the game goes on (ADR-0133). A knob added to the census does not compile until it is said here whether Lua reads it.
 */
export const LUA_KNOBS = ['sessions', 'dialogues', 'plots', 'reviews', 'models', 'people', 'inhabitants', 'packs', 'entities', 'pieces', 'chunks', 'words', 'looks', 'actions', 'magic', 'death', 'repairs', 'studio', 'lives', 'interiors', 'scripts'] as const satisfies readonly CoefficientKey[];
const KNOBS_WHOLE: [Exclude<CoefficientKey, (typeof LUA_KNOBS)[number]>] extends [never] ? true : { notSaid: Exclude<CoefficientKey, (typeof LUA_KNOBS)[number]> } = true;
void KNOBS_WHOLE;

/**
 * The actions Lua reads of whoever plays (`input.held`, `input.pressed`; T783, ADR-0433): the four ways of the world, the use of what is held (F)
 * and the other use (B). A closed list: nothing else of a keyboard ever leaves a client.
 */
export const INPUT_ACTIONS = ['up', 'down', 'left', 'right', 'use', 'alt'] as const;
export type InputAction = (typeof INPUT_ACTIONS)[number];
const actionNames = (of: readonly string[]): string => `${of.slice(0, -1).map((a) => `\`"${a}"\``).join(', ')} or \`"${of.at(-1)}"\``;

/** The keys a `grid` with `keys` gives its module (T782, ADR-0430): the actions of `input`. */
export const PANEL_KEYS = INPUT_ACTIONS;
export type PanelKey = InputAction;

/** What stops a line of sight (`world.cast`, T783): what it gives in `hit`, a closed list in English. */
export const SIGHT_HITS = {
  ground: 'the terrain: a wall, a wood, a rock, a rise',
  thing: 'a thing, `id` which',
  edge: 'the end of the places that are loaded',
} as const;
export type SightHit = keyof typeof SIGHT_HITS;
const sightHits = (): string => Object.entries(SIGHT_HITS).map(([k, doc]) => `\`"${k}"\` (${doc})`).join(', ');

/** Why `ui.open` opens nothing (T782): what it gives back beside `false`, a closed list in English. */
export const PANEL_REASONS = {
  user: 'not the wanderer your code is running for: they neither act now nor caused the event being heard',
  panel: 'no module has a panel with that id',
  entity: 'it is not there, or it is too far from them',
  often: 'too many were opened to them lately outside what they do',
} as const;
export type PanelReason = keyof typeof PANEL_REASONS;
const panelReasons = (): string => Object.entries(PANEL_REASONS).map(([k, doc]) => `\`"${k}"\` (${doc})`).join(', ');

/** The skies `world.ambient_set("sky", …)` knows (T774, ADR-0427): `clear` is the sky as the hour makes it. */
export const LUA_SKIES = ['clear', 'overcast', 'storm', 'dusk'] as const;
/** What falls or blows with `world.ambient_set("precip", …)` (T774): `none` keeps a region dry under the weather of the whole world. */
export const LUA_PRECIPS = ['none', 'rain', 'snow', 'ash', 'dust'] as const;

/** A key of the ambience: the values it takes, how strong it may be (`unsaid` and at most; none where the value says it), what one sees. */
export interface AmbientKind {
  value: string;
  amount?: { unsaid: number; most: number };
  doc: string;
}

const listed = (values: readonly string[]): string => values.map((v) => `\`"${v}"\``).join(', ');

/**
 * What a module may ask of the ambience of a region (T774, ADR-0427): the closed list of the keys of `world.ambient_set`. Only looks: no tile
 * changes and nobody is slowed down (that is the physics of a terrain, the Physicist's).
 */
export const LUA_AMBIENT = {
  tint: { value: '`"#rrggbb"`', amount: { unsaid: 0.25, most: 0.5 }, doc: 'a colour over the light, the sky and the air' },
  fog: { value: '0 to 1', doc: 'how near the mist closes in' },
  sky: { value: listed(LUA_SKIES), doc: 'the sky and the light under it' },
  precip: { value: listed(LUA_PRECIPS), amount: { unsaid: 0.6, most: 1 }, doc: 'what falls, or what the wind drives (`"dust"`)' },
  ground: {
    value: '`"#rrggbb"`',
    amount: { unsaid: 0.7, most: 1 },
    doc: 'the colour that settles on the ground of the terrains in `tiles` (their codes in one text, `"gm"`; unsaid, all the land) without changing a tile: snow on the meadow, ash on the fields',
  },
} as const satisfies Record<string, AmbientKind>;
export type AmbientKey = keyof typeof LUA_AMBIENT;

/** The keys as the reference says them: `"tint"` (its values; its amount) what one sees. */
const ambientKeys = (): string =>
  (Object.entries(LUA_AMBIENT) as Array<[string, AmbientKind]>)
    .map(([k, a]) => `\`"${k}"\` (${a.value}${a.amount ? `; \`amount\` 0 to ${a.amount.most}, ${a.amount.unsaid} unsaid` : ''}) ${a.doc}`)
    .join('; ');

/** An effect of `world.flash` (T784, ADR-0439): its size (tiles) and how long it lasts, unsaid and at most; its colour unsaid, where it has one. */
export interface FlashKind {
  size: { unsaid: number; most: number };
  seconds: { unsaid: number; most: number };
  color?: string;
  doc: string;
}

/**
 * The effects a module may show at a point (T784, ADR-0439; primitive `X` of T183): a closed list, those the renderer knows
 * (src/render/flashes.ts). Only looks, and only for a moment: nothing of one is in the simulation, nor in a file.
 */
export const LUA_FLASHES = {
  spark: { size: { unsaid: 0.6, most: 3 }, seconds: { unsaid: 0.5, most: 1.5 }, color: '#ffc860', doc: 'sparks that fly and fall' },
  smoke: { size: { unsaid: 1, most: 4 }, seconds: { unsaid: 2.5, most: 3 }, color: '#c8c8c8', doc: 'puffs that rise, and go with the wind' },
  dust: { size: { unsaid: 1, most: 4 }, seconds: { unsaid: 1, most: 3 }, color: '#c8b48c', doc: 'dust that spreads low' },
  splash: { size: { unsaid: 0.8, most: 3 }, seconds: { unsaid: 0.7, most: 1.5 }, color: '#bfe2f0', doc: 'drops thrown up' },
  glow: { size: { unsaid: 1, most: 4 }, seconds: { unsaid: 0.6, most: 3 }, color: '#ffe0a0', doc: 'a light that flares and dies' },
  shake: { size: { unsaid: 1, most: 4 }, seconds: { unsaid: 0.4, most: 1 }, doc: 'the view shakes, less the farther one is; `size` how strongly' },
} as const satisfies Record<string, FlashKind>;
export type FlashName = keyof typeof LUA_FLASHES;
const flashKinds = (): string => (Object.entries(LUA_FLASHES) as Array<[string, FlashKind]>).map(([k, f]) => `\`"${k}"\` (${f.doc}; ${f.size.unsaid}, ${f.seconds.unsaid} s)`).join(', ');

/** Why `world.sound` and `world.flash` give nothing (T784): what comes back beside `false`, a closed list in English. */
/** Why `items.pay` does not (T855, ADR-0463); nothing has moved then. */
export const PAY_REASONS = {
  poor: 'they do not have enough',
  full: 'the change or the thing does not fit in what they carry',
  price: 'not a whole number of units, or one the coins cannot make',
  thing: 'what is bought is no item of the world, or is money itself',
  who: 'who carries nothing at all',
  barter: 'nobody uses money here: ask for a thing instead',
  none: 'the world says nothing of its money',
} as const;
export type PayReason = keyof typeof PAY_REASONS;
const payReasons = (): string => Object.entries(PAY_REASONS).map(([k, doc]) => `\`"${k}"\` (${doc})`).join(', ');

/** Why `inventory.set_data` writes nothing (T856, ADR-0467): what comes back beside `false`, a closed list in English. */
export const DATA_REASONS = {
  module: 'only a module writes them',
  gone: 'there is nothing in that place',
  other: 'the item is of another module: only its own writes its data',
  stack: 'the item stacks: two of it are one thing with a count',
  data: 'no table of plain data, or too much of it',
  often: 'too many just now',
} as const;
export type DataReason = keyof typeof DATA_REASONS;
const dataReasons = (): string => Object.entries(DATA_REASONS).map(([k, doc]) => `\`"${k}"\` (${doc})`).join(', ');

export const CUE_REASONS = {
  module: 'only a module asks for them',
  often: 'too many just now',
  name: 'the world has no sound, or there is no effect, with that name',
  where: 'x, y are no point of the world',
  value: 'the color is no `"#rrggbb"`, or the size, the seconds or z no number',
} as const;
export type CueReason = keyof typeof CUE_REASONS;
const cueReasons = (): string => Object.entries(CUE_REASONS).map(([k, doc]) => `\`"${k}"\` (${doc})`).join(', ');

/** Why `world.after` gives no ticket (T854, ADR-0465): what comes back beside `nil`, a closed list in English. */
export const AFTER_REASONS = {
  module: 'only a module asks',
  listen: 'the module does not listen to `"timer"`',
  seconds: 'no number, or too far',
  name: 'no simple name',
  data: 'no plain data, or too much',
  often: 'asked too many times just now',
  open: 'the module has as many waiting as it may',
  full: 'the world has',
} as const;
export type AfterReason = keyof typeof AFTER_REASONS;
const afterReasons = (): string => Object.entries(AFTER_REASONS).map(([k, doc]) => `\`"${k}"\` (${doc})`).join(', ');

/** Why `world.posture` leaves a body as it was (T832, ADR-0451): what comes back beside `false`, a closed list in English. */
export const POSTURE_REASONS = {
  gone: 'no such body, or no such thing',
  none: 'the thing has no place of that kind, or the posture needs a thing',
  taken: 'somebody is there',
  far: 'too far from it, or on another storey',
  blocked: 'a wall, a hedge, a counter is between: one does not walk to it',
  moving: 'the vehicle is on its way and the body is not on it',
  busy: 'something else carries them, they are in the air, on a climb, under the water; a wanderer who is not the one acting',
  often: 'asked too many times just now',
} as const;
export type PostureReason = keyof typeof POSTURE_REASONS;
/** Why a vehicle is not sent along a road (`world.net_drive`; T839, ADR-0461): a closed list in English, what it gives back beside `false`. */
export const DRIVE_REASONS = {
  made: 'it is no land vehicle your module made with `world.spawn`',
  driven: 'somebody holds its helm, or something carries it',
  way: 'the way or an option is not one',
  road: 'the way leaves the roads of the loaded places, there where it keeps',
  moving: 'it still goes: say `after`, or wait until it stands',
  many: 'it has enough ways ahead, or the world has enough of them',
  taken: 'something or somebody stands where it would begin (`start`)',
} as const;
export type DriveReason = keyof typeof DRIVE_REASONS;

const driveReasons = (): string => Object.entries(DRIVE_REASONS).map(([k, doc]) => `\`"${k}"\` (${doc})`).join(', ');

const postureReasons = (): string => Object.entries(POSTURE_REASONS).map(([k, doc]) => `\`"${k}"\` (${doc})`).join(', ');

/** The numbers of `LUA_LIMITS` (`input`, `sight`, `cues`) the rows say: the table is further down, and is made of these. */
const PRESSES_KEPT = 4;
const AIM_REACH = 12;
const AIM_AHEAD = 3;
const SIGHT_REACH = 32;
const SIGHT_TILES = 1024;
const CUE_REACH = 24;
const CUES_A_TICK = 4;
/** The data of a thing carried (T856): said in the rows and in `LUA_LIMITS.carried`. */
const CARRIED_DATA = 256;
const CARRIED_WORD = 24;
const CARRIED_WRITES = 32;
const CUES_A_SECOND = 12;

export const LUA_PRIMITIVES = [
  // --- entities
  { name: 'ecs.get', since: '0.1', args: 'id, name', returns: 'the component, a table you can change, or `nil`', for: 'engineer', section: 'entities', host: ['get'], doc: 'The state lives here: `local w = ecs.get(id, "wander"); w.speed = 2` changes it, and a list in it grows by one at a time (`table.insert(w.path, p)`). It is a table like yours for `type`, `#`, `ipairs`, `pairs` and the functions of `table`. What only the kernel writes comes as a copy (see the components), and so does all that any other function gives you: change it as you like, it is yours alone.' },
  { name: 'ecs.set', since: '0.1', args: 'id, name, table', returns: '`true`, or `false` when the kernel keeps that component', for: 'engineer', section: 'entities', host: ['set'], doc: 'Creates or replaces a component.' },
  { name: 'ecs.spawn', since: '0.1', args: 'table_of_components', returns: 'the id of the new entity, or `nil`', for: 'engineer', section: 'entities', host: ['spawn'], limits: '256 alive of a module, with those of `world.spawn`', doc: 'A bare entity from its components; a `pos` must have finite `x` and `y`.' },
  { name: 'ecs.destroy', since: '0.1', args: 'id', returns: '', for: 'engineer', section: 'entities', host: ['destroy'], doc: 'Removes an entity; never a wanderer nor what the kernel made for itself.' },
  { name: 'ecs.each', since: '0.1', args: '"a, b", function(id, a, b) ... end', returns: '', for: 'engineer', section: 'entities', host: ['query', 'get'], doc: 'Calls the function for every entity that has all those components.' },
  { name: 'ecs.first', since: '0.1', args: 'name', returns: 'the id of the first entity with that component, or `nil`', for: 'engineer', section: 'entities', host: ['first'], doc: '' },
  // --- the world around
  { name: 'world.spawn', since: '0.1', args: 'module, x, y', returns: 'the id of the new entity, or `nil`', for: 'engineer', section: 'world', host: ['spawn_module'], limits: '256 alive of a module, with those of `ecs.spawn`', doc: 'Creates an entity of a module (carpet coordinates), gone when the world opens again (`world.place` puts one that stays); the id of an item of a pack makes the thing one picks up. The name of a spot (`"race.runner"`) makes the thing of the world made for it, its own before the example world of the seed: it does only what you say, it has no mind and no way of its own.' },
  { name: 'world.player', since: '0.1', args: '', returns: 'the id of the wanderer who acts now', for: 'engineer', section: 'world', host: ['player_id'], doc: '' },
  { name: 'world.player_pos', since: '0.1', args: '', returns: '`{x=, y=}`', for: 'engineer', section: 'world', host: ['player_pos'], doc: 'Where that wanderer stands.' },
  { name: 'world.wanderers', since: '0.1', args: '', returns: 'a list of `{id=, chi=, x=, y=}`', for: 'engineer', section: 'world', host: ['wanderers'], doc: 'Each wanderer with their body and where they stand: in a game of many there is more than one, and a system runs once only, for all.' },
  { name: 'world.nearest', since: '0.1', args: 'x, y, radius, tag', returns: 'the id of the nearest entity, or `nil`', for: 'engineer', section: 'world', host: ['nearest'], doc: '`tag` is optional.' },
  { name: 'world.has_tag', since: '0.1', args: 'id, tag', returns: '`true` or `false`', for: 'engineer', section: 'world', host: ['has_tag'], doc: '' },
  { name: 'world.break_entity', since: '0.1', args: 'id', returns: '', for: 'engineer', section: 'world', host: ['break_entity'], doc: 'Destroys it and drops its `drops`.' },
  { name: 'world.tile', since: '0.1', args: 'x, y', returns: 'the code of the terrain at that tile', for: 'engineer', section: 'world', host: ['tile'], doc: '' },
  { name: 'world.speed_at', since: '0.1', args: 'x, y', returns: 'the pace of the terrain there (1 on plain ground)', for: 'engineer', section: 'world', host: ['speed_at'], doc: '' },
  { name: 'world.free', since: '0.1', args: 'x, y, r, z', returns: '`true` or `false`', for: 'engineer', section: 'world', host: ['free'], doc: 'Whether a body of half-size `r` can stand there. `z` is optional: `p.z`, the height of the feet, for whoever stands on a high floor.' },
  { name: 'world.free_real', since: '0.1', args: 'x, y, r, z', returns: '`true` or `false`', for: 'core', section: 'world', host: ['free_real'], doc: 'The walk of the wanderer itself (`core.movement`): where their body can stand, measured where they really are and not where the carpet shows them. Every other module asks `world.free`.' },
  { name: 'world.set_tile', since: '0.1', args: 'x, y, code', returns: '`true` or `false`', for: 'engineer', section: 'world', host: ['set_tile'], doc: 'Changes the terrain of a tile; it stays changed.' },
  { name: 'world.find_tile', since: '0.1', args: 'code, x, y, radius', returns: 'the centre `{x=, y=}` of the nearest tile with that code, or `nil`', for: 'engineer', section: 'world', host: ['find_tile'], doc: '' },
  { name: 'world.path', since: '0.1', args: 'x, y, tx, ty, r', returns: 'the next point `{x=, y=}` of the way, or `nil`', for: 'engineer', section: 'world', host: ['path'], limits: 'the searches of a tick share 1 500 tests of the ground: a long one goes on at the next ticks', doc: 'The way toward (tx, ty) that goes round what blocks, for a body of radius `r` (optional: an inhabitant\'s; pass `ecs.get(id, "body").r`). The point is reachable in a straight line from where one is; a goal inside something solid is reached as close as possible; while a long way is still being looked for it is the point one stands on (stay, and ask again at the next tick); `nil` if there is no way (then whoever walks gives up, does not push against the wall).' },
  { name: 'world.los', since: '0.14', args: 'x0, y0, x1, y1, z0, z1', returns: '`true` or `false`', for: 'engineer', section: 'world', host: ['los'], limits: `${SIGHT_REACH} tiles; the lines of a module cross at most ${SIGHT_TILES} tiles a tick`, doc: 'Whether one point sees the other: nothing solid stands between them at the height of the eyes (a wall, a wood, a rock, a rise of the ground, a thing; one sees over water, over what is low, through an open door). A thing exactly at one of the two points (its own `pos`) does not hide itself. `z0`, `z1` are optional, the heights of the feet at the two ends, as in `world.free`; unsaid, the storey of the wanderer who stands at the first, else the ground.' },
  { name: 'world.cast', since: '0.14', args: 'x, y, dx, dy, max, {tag=, z=}', returns: '`{x=, y=, z=, d=, hit=, id=}` or `nil`', for: 'engineer', section: 'world', host: ['cast'], limits: 'as `world.los`', doc: `A straight line from a point toward (\`dx\`, \`dy\`), at most \`max\` tiles: where it stops, after \`d\` tiles, and at what: \`hit\` is ${sightHits()}, or \`nil\` when nothing stopped it. What hides from \`world.los\` stops it; with \`tag\` so does the first thing with that tag it meets, solid or not (never a wanderer: see \`world.wanderers\`). For a shot, a beam, a throw: start from the middle of the body, a point ahead of it may be past a wall. What flies asks it once a tick for the stretch of that tick, and passes back as \`z\` the one it got, so it stays on its storey.` },
  { name: 'world.say', since: '0.1', args: 'text', returns: '', for: 'engineer', section: 'world', host: ['say'], limits: '300 characters', doc: 'A message to the wanderer who acts now.' },
  { name: 'world.speak', since: '0.1', args: 'id, text', returns: '', for: 'engineer', section: 'world', host: ['speak'], doc: 'A speech bubble over an entity.' },
  { name: 'world.sound', since: '0.14', args: 'name, x, y', returns: '`true`, or `false, why`', for: 'engineer', section: 'world', host: ['sound'], limits: `${CUES_A_TICK} a tick and ${CUES_A_SECOND} a second for a module`, doc: `Plays a sound of the world once at a point (a blow, a door, a bell): who is within ${CUE_REACH} tiles hears it, fainter the farther. \`name\` is one of the sounds of the world, never invented. Nothing of it stays. \`why\` is one of ${cueReasons()}. Do it when something happens, never at every tick.` },
  { name: 'world.flash', since: '0.14', args: 'kind, x, y, {color=, size=, seconds=, z=}', returns: '`true`, or `false, why`', for: 'engineer', section: 'world', host: ['flash'], limits: `${CUES_A_TICK} a tick and ${CUES_A_SECOND} a second for a module, apart from its sounds`, doc: `Shows an effect at a point for a moment, to who is within ${CUE_REACH} tiles. \`kind\` (its size in tiles and its seconds when unsaid): ${flashKinds()}. \`color\` is \`"#rrggbb"\`; \`z\` is the height of the feet, as \`world.cast\` gives it (unsaid, the ground). It only looks: what it does to anybody is yours to write. \`why\` as for \`world.sound\`. Nobody is shown more than three strong glows or shakes a second, so nothing must hang on one being seen.` },
  { name: 'world.draw', since: '0.14', args: 'key, a, b', returns: 'a number, 0 to 1 (1 never)', for: 'engineer', section: 'world', host: ['draw'], doc: 'A draw of this universe: the same for the same `key` (a text) and the same whole numbers `a` and `b` (optional: a day, a place), whenever it is asked and on every machine, and another in another universe. For what must not change by asking again: whether it rains on that day (`world.draw("rain", day) < 0.3`), which song an inn sings. `math.random` draws anew each time.' },
  { name: 'world.knob', since: '0.14', args: 'name', returns: 'a number, 0 to 1, or `nil` for a name that is no knob', for: 'engineer', section: 'world', host: ['knob'], doc: `A knob of the settings of the game, read only: how much of something the master wants (0: none). The knobs: ${LUA_KNOBS.map((k) => `\`"${k}"\``).join(', ')}. \`"lives"\` is how much the people live by themselves: a module that adds to their life does less where it is low; \`"scripts"\` how much of what the modules ask the Council a model answers (0: none).` },
  // --- containers, inventories, items
  { name: 'world.open', since: '0.1', args: 'id', returns: '`true` or `false`', for: 'engineer', section: 'things', host: ['open'], doc: 'Opens a container to the wanderer; `false` for one that is locked.' },
  { name: 'world.make_container', since: '0.1', args: 'id, capacity, loot', returns: '`true` or `false`', for: 'engineer', section: 'things', host: ['make_container'], limits: 'capacity 1-16', doc: 'Gives an entity an empty container, filled from the loot table `loot` the first time it is opened.' },
  { name: 'world.lock', since: '0.14', args: 'id, shut', returns: '`true`, or `false` when it is no container, or another module\'s', for: 'engineer', section: 'things', host: ['lock'], doc: 'Shuts a container of your module (`shut` true, or unsaid) or lets it open again (`false`): a padlock, tight straps, a till. While it is locked nobody opens it, takes from it or puts in it, not from the menu nor with `world.open`, and who had it open before them sees it shut. It stays so when the world opens again. Lock a new one in `on_spawn`; a key is an action of yours that says `world.lock(id, false)` and then `world.open(id)`.' },
  { name: 'world.locked', since: '0.14', args: 'id', returns: '`true` or `false`', for: 'engineer', section: 'things', host: ['locked'], doc: 'Whether a container is locked: keep no copy of it.' },
  { name: 'inventory.add', since: '0.1', args: 'id, item, n', returns: 'how many went in', for: 'engineer', section: 'things', host: ['inv_add'], doc: 'Items are ids like `"item.corda"`. In all of `inventory` `id` is who carries, or a container (a chest, a till), which takes what it has room for.' },
  { name: 'inventory.remove', since: '0.1', args: 'id, item, n', returns: 'how many came out', for: 'engineer', section: 'things', host: ['inv_remove'], doc: '' },
  { name: 'inventory.count', since: '0.1', args: 'id, item', returns: 'how many there are', for: 'engineer', section: 'things', host: ['inv_count'], doc: '' },
  { name: 'inventory.list', since: '0.14', args: 'id', returns: 'a list of `{slot=, item=, count=, data=, held=, bag=}`', for: 'engineer', section: 'things', host: ['inv_list'], doc: 'What somebody carries or a container holds, place by place, only the full ones: `slot` the place, `data` what that thing knows of itself (below), `held` true for what is in hand, `bag` the place of the bag it is in, for what is inside one. A copy. An empty list is an empty chest.' },
  { name: 'inventory.data', since: '0.14', args: 'id, slot', returns: 'a table, or `nil`', for: 'engineer', section: 'things', host: ['inv_data'], doc: 'What one single thing knows of itself, as its module wrote it: the thing in the place `slot` of `id`, or without `slot` the thing `id` lying on the ground. A copy; any module reads it.' },
  { name: 'inventory.set_data', since: '0.14', args: 'id, slot, data, {bar=, word=}', returns: '`true`, or `false, why`', for: 'engineer', section: 'things', host: ['inv_set_data'], limits: `${CARRIED_DATA} characters written as JSON, ${CARRIED_WRITES} a tick for a module`, doc: `Writes what one single thing knows of itself: the oil in this lantern, the units left on this card, who wrote this letter. Only the module of the item, and only an item that does not stack. It stays with the thing when it is put down, given, stored, kept from one game to the next: never keep it by wanderer in the store. \`bar\` (0 to 1) and \`word\` (at most ${CARRIED_WORD} characters, in the language of the world) are what the bag shows of it, and all a player sees; say them at every write. \`nil\` data makes it as new. \`why\` is one of ${dataReasons()}. A lantern: \`local d = inventory.data(user, slot) or { oil = 300 }\`, change \`d\`, \`inventory.set_data(user, slot, d, { bar = d.oil / 300, word = d.lit and "accesa" or "spenta" })\`. While it burns ask \`world.after(10, "burn", { thing = user })\` and at the \`timer\` look in \`inventory.list(data.data.thing)\` for your item with \`data.lit\`: it may have changed place, or hands (\`item:moved\`).` },
  { name: 'inventory.move', since: '0.14', args: 'from, slot, to, n', returns: 'how many moved', for: 'engineer', section: 'things', host: ['inv_move'], doc: 'Takes what is in the place `slot` of `from` (`n` of it, or all) and gives it to `to`, somebody or a container: the thing itself, with its data and what is in it. To hand something over always this, never `add` and `remove`.' },
  { name: 'inventory.equipped', since: '0.1', args: 'id', returns: 'the id of the item held, or `nil`', for: 'engineer', section: 'things', host: ['inv_equipped'], doc: '' },
  { name: 'items.find', since: '0.1', args: 'name', returns: 'the id of the item with that name, or `nil`', for: 'engineer', section: 'things', host: ['item_find'], doc: '' },
  { name: 'items.def', since: '0.1', args: 'id', returns: '`{id=, name=, description=, glance=, category=, weight=, tags=, slot=, effects=}` or `nil`', for: 'engineer', section: 'things', host: ['item_def'], doc: 'A copy of what the world says of an item; `glance` is what one sees of it, the text to show; `tags` is one text, the tags between commas.' },
  { name: 'items.currency', since: '0.14', args: '', returns: '`{barter=, unit=, one=, coins={{item=, name=, value=}}}` or `nil`', for: 'engineer', section: 'things', host: ['currency'], doc: 'The money of this world: the name of its unit after a number (`unit`) and of a single one (`one`), and the items one pays with, the smallest first, each worth `value` units. Where people barter only `barter` is there, `true`; `nil` where the world does not say. Never look for a coin by its name.' },
  { name: 'items.pay', since: '0.14', args: 'user, price, item, n', returns: '`true`, or `false, why`', for: 'engineer', section: 'things', host: ['pay'], limits: 'a price up to 1 000 000 units, at most 99 of a thing', doc: `Sells: takes \`price\` units from what somebody carries, gives them the change and, when \`item\` is said, \`n\` (1) of it; all of it or nothing. \`price\` is a whole multiple of the smallest coin. \`why\` is one of ${payReasons()}: say it in the world. Do not count the coins first: any of them pays, and the change is given. What is done some other way than by an item (a ride, a meal eaten there) has no \`item\`: pay first, then do it.` },
  // --- things that stay, and their forms
  { name: 'world.place', since: '0.14', args: 'module, x, y, {yaw=, state=}', returns: 'the id of the thing, or `nil, why`', for: 'engineer', section: 'placed', host: ['place'], limits: '8 asks a tick and 120 a minute of the world for a module, refused or not; 60 things an hour of the world for a module, 48 in a place, 4 000 in the world; `state` at most 1 KB', doc: `Puts down a thing to stay (a bench, a fence, a stall): \`module\` is an entity of the universe, (x, y) a point of a loaded place, \`yaw\` its turn in radians (0 faces south; left out, as it falls). The world remembers which module put it there and which wanderer was acting. The kernel puts it only where it stands free and closes no way, so be ready for \`nil\` and say something in the world: \`why\` is one of ${placeReasons()}. \`state\` (plain data) goes in the store of the module of the thing, whose code reads it with \`world.store_get(world.origin(id))\` from \`on_spawn\` on, and it goes away with the thing; what you want to know of a thing yourself keep in your own store under that same key. Do it when something happens, never in \`update\` nor in \`on_spawn\` (a thing is born again each time its place comes back).` },
  { name: 'world.unplace', since: '0.14', args: 'id', returns: '`true`, or `false` when it is not one your module put there', for: 'engineer', section: 'placed', host: ['unplace'], doc: 'Takes away for good a thing your module put down with `world.place`; what its container held stays on the ground. Not one a wanderer has carried elsewhere since. (`world.break_entity` is for good too, and leaves its `drops`; after `ecs.destroy` it comes back with its place.)' },
  { name: 'world.origin', since: '0.14', args: 'id', returns: 'a text, or `nil`', for: 'engineer', section: 'placed', host: ['origin'], doc: 'Who a thing is, the same at every opening of the world: the key to keep something of it under, `world.store_set(world.origin(id), { owner = "Berta" })`. `nil` for what does not stay (an entity of `world.spawn`, a wanderer).' },
  { name: 'world.form_do', since: '0.14', args: 'id, action', returns: '`true`, or `false` when nothing changes', for: 'engineer', section: 'placed', host: ['form_do'], limits: '8 a tick for a module, 240 a minute of the world for all of them; a building counts for more', doc: 'Does one of the actions of the program of a thing, as a wanderer does from its menu: the door opens, the sail is furled. A thing that stays keeps the form it was given. Whoever stood where the form is solid now is put on the nearest free floor. `false` when the thing has no such action, when it would change nothing (opening what is open), when its form is not ready yet, and for what is not changed so (a wanderer, a piece of the furniture of a building, a train on its line).' },
  { name: 'world.form_actions', since: '0.14', args: 'id', returns: 'a list of names', for: 'engineer', section: 'placed', host: ['form_actions'], limits: '16 a tick for a module; a building counts for more', doc: 'The actions of the program of a thing that would change it now (`"open"` when it is shut, `"close"` when it is open), for `world.form_do`; empty when there are none, or its form is not ready yet.' },
  { name: 'world.form_reset', since: '0.14', args: 'id', returns: '`true`, or `false` when nothing changes', for: 'engineer', section: 'placed', host: ['form_reset'], limits: 'as `world.form_do`', doc: 'Puts the form of a thing back as its program makes it, as if no action had ever been done on it, from Lua or from the menu.' },
  { name: 'world.form_show', since: '0.14', args: 'id, actions', returns: '`true`, or `false` when nothing changes', for: 'engineer', section: 'placed', host: ['form_show'], limits: '64 a tick for a module', doc: 'Draws a thing with some of the actions of its program done, one name or a list, until you say others; `nil` puts it back. Only how it looks: a signal that says go, a lamp that is lit, a board turned over. Nothing is kept, where one walks does not change, the menu does not offer them; ask again in `on_spawn`. For a door that opens use `world.form_do`.' },
  // --- what lasts
  { name: 'world.store_get', since: '0.1', args: 'key', returns: 'the value kept, or `nil`', for: 'engineer', section: 'store', host: ['store_get'], doc: 'The module\'s store, which lasts from one game to the next (prices, counters, boards, agreements: what is not a tile). What you get is a copy: change it and put it back with `world.store_set`. Each module sees only its own; components and `singleton`s instead come back as they were at the start when the world opens again.' },
  { name: 'world.store_set', since: '0.1', args: 'key, value', returns: '`false` if the key, the value or the room say no', for: 'engineer', section: 'store', host: ['store_set'], limits: '64 KB and 256 keys a module, 1 MB a universe', doc: 'Simple keys (letters, digits, `_ - . :`, or a `world.origin`), values made of data (numbers, texts, tables); `nil` removes the key.' },
  // --- the land
  { name: 'world.nature', since: '0.10', args: '', returns: '`{geography=, sky=, day=, gravity=, oxygen=, theme=}`', for: 'engineer', section: 'land', host: ['nature'], doc: 'The nature of the world, chosen when it was born and never changed (`day` the seconds of a day, `gravity` 1 as on the earth, `oxygen` whether bodies count their breath, `theme` the id of its setting, `"medievale"`, `"moderno"`, and `"own"` for one written by hand). Read it to fit what you write to this world (a jump to its gravity, a timer to its day); it cannot be changed, and the physics of the terrains (who walks, who swims, how fast) is the kernel\'s.' },
  { name: 'world.day', since: '0.14', args: '', returns: '`{day=, phase=, seconds=, length=}`', for: 'engineer', section: 'land', host: ['day'], doc: 'The hour of the world, a copy: `day` which day it is (0 the first), `phase` `"morning"`, `"day"`, `"evening"` or `"night"`, `seconds` how far into the day (0 is dawn, the light at its half), `length` the seconds of a day. Never work the hour out from `time`. To be told when the phase changes, listen to `day:phase`.' },
  { name: 'world.daylight', since: '0.14', args: 'x, y', returns: 'a number, 0 (deep night) to 1 (full day)', for: 'engineer', section: 'land', host: ['daylight'], doc: 'The light of the hour at that point now (a planet has a day of its own; without a point, the light of the world): for what works or grows by the sun, or comes out in the dark. Neither a roof nor `world.ambient_set` changes it.' },
  { name: 'world.region_at', since: '0.10', args: 'x, y', returns: '`{name=, description=, glance=, island=}` or `nil`', for: 'engineer', section: 'land', host: ['region_at'], doc: 'The region of the atlas the place of that tile belongs to (`glance`: what one sees arriving there, the text to show), and the id of the island under the tile in a world of islands. Read only.' },
  { name: 'world.places', since: '0.14', args: 'x, y, r', returns: `a list of \`${rowOf('places')}\``, for: 'engineer', section: 'land', host: ['places'], limits: 'r at most 5 places, so 121 places; 8 readings of the registries a tick for a module', doc: `The places of the world written within \`r\` tiles of (x, y), the place of that point first and then the nearest, loaded or not: also where nobody is now (what somebody has seen, or a place ready to be seen). \`r\` left out: the place of that point. Of each: ${fieldsOf('places')}. The answer is the same whoever is looking, but for \`loaded\`. Read only, a copy.` },
  { name: 'world.precincts', since: '0.14', args: '', returns: `a list of \`${rowOf('precincts')}\``, for: 'engineer', section: 'land', host: ['precincts'], limits: '8 readings of the registries a tick for a module', doc: `The precincts of the world, loaded or not: its great grounds (a shopping centre, a racecourse), each once. Of each: ${fieldsOf('precincts')}. A module that runs something on a ring asks here which and how, and never by its name. Read only, a copy.` },
  { name: 'world.rides', since: '0.14', args: '', returns: `a list of \`${rowOf('rides')}\``, for: 'engineer', section: 'land', host: ['rides'], limits: '8 readings of the registries a tick for a module', doc: `The vehicles of the world's library, each once, wherever they stand. Of each: ${fieldsOf('rides')}. A module that makes them go (\`world.net_drive\`) asks here which, and never by its name. Read only, a copy.` },
  { name: 'world.islands', since: '0.10', args: 'x, y, r', returns: 'a list of `{id=, name=, x=, y=, radius=, islet=, body=}`', for: 'engineer', section: 'land', host: ['islands'], limits: 'r at most 720', doc: 'The islands within `r` tiles, the nearest first (`name` nil until the island is named; `islet` a cay between two far islands; in a world of the void the lands among the stars, `body` "station" or "asteroid"); empty where the world is not a world of islands nor of the void. Read only: a compass, a chart table, a lookout can point to a real island.' },
  { name: 'world.air_at', since: '0.10', args: 'x, y', returns: '`true` or `false`', for: 'engineer', section: 'land', host: ['air_at'], doc: 'Whether a body breathes at that tile (the terrain, the deck of a closed vehicle, the region, the environment; the void and an asteroid have none). Read only. Where the world counts the breath (`world.nature().oxygen`) the kernel drains `needs.oxygen` out of the air and gives it back in it: never write it yourself; an air tank is an item with `effects = { oxygen = N }`, a suit a worn item with `bonus = { breath = 10 }`. Elsewhere use it for what needs air (a flame that will not light, a bellows that does nothing).' },
  { name: 'world.stratum_at', since: '0.10', args: 'x, y, depth', returns: '`{code=, id=, name=, description=, color=}` or `nil`', for: 'engineer', section: 'land', host: ['stratum_at'], limits: 'depth 0-5', doc: 'The stratum under that tile at `depth` tiles below the ground (default `0`; `id` when it has one, e.g. `"topsoil"`, `"clay"`, `"sandbed"`, `"mud"`, `"bedrock"`, `"aquifer"`, `"ore"`, `"roots"`, `name` in the language of the world; `nil` off loaded places). Read only: use it for a well seeking an aquifer, a quarry digging clay or stone, a mine finding an ore vein, roots under a wood.' },
  { name: 'world.hydro_at', since: '0.13', args: 'x, y', returns: '`{kind=, level=, frozen=}` or `nil`', for: 'engineer', section: 'land', host: ['hydro_at'], doc: 'The water the hydrography of the world has on that tile: `kind` is `"river"`, `"lake"`, `"delta"` (a branch at the mouth of a river), `"spring"` (where a river is born) or `"dry"` (the bed of a river that dried: land, no water); `level` the level of its water (a quarter of a tile each: it never rises downstream), `frozen` true where the rivers are ice. `nil` on any other tile, off loaded places, and in a world whose waters are not a hydrography. Read only: use it for a mill or a washing place that wants a river, a fisher who looks for a lake, a spring one drinks at.' },
  { name: 'world.cover_at', since: '0.10', args: 'x, y', returns: 'a list of `{model=, n=, x=, y=}`', for: 'engineer', section: 'land', host: ['cover_at'], doc: 'The cover drawn on that tile (tufts, small stones, a low shrub, wheat), each instance with its program, its number on the tile and its point; an empty list where there is none. Read only: the cover is how the terrain looks, not things.' },
  { name: 'world.uncover', since: '0.10', args: 'x, y, module, model, n', returns: 'the id of a new entity, or `nil`', for: 'engineer', section: 'land', host: ['uncover'], limits: '24 in a place', doc: 'The instance of cover of that tile nearest to (x, y) (or the one `model` and `n` say) becomes a thing of the world, an entity of `module` at its point with its look, kept in the place for ever and never drawn as cover again. For what hides something: «look under the stones» turns the stone into a thing whose `on_act` gives the key. Never in `update`: once, when something happens.' },
  { name: 'world.field', since: '0.10', args: 'id, x, y', returns: 'a sample, or `nil`', for: 'engineer', section: 'land', host: ['field'], doc: 'A sample of a cellular automaton declared in this world (a fresh copy: `{depth=, surface=, vx=, vy=}` for `flow`, `{vx=, vy=}` for `wind`, a number for `diffuse`, `table` or `rules`; `nil` if absent or outside loaded places). Never step or loop over the cells of a field in Lua: the kernel steps the automata.' },
  { name: 'world.field_add', since: '0.10', args: 'id, x, y, amount, amount_y?', returns: '`true` or `false`', for: 'engineer', section: 'land', host: ['field_add'], limits: 'bounded per call and per tick; `NaN` ignored', doc: 'Places a source or a sink (or sets a discrete state index for `table`/`rules`, or adds a gust for `wind`) at `(x, y)` on an event (a spell, a spring, a fire, a mill).' },
  { name: 'world.wind', since: '0.10', args: 'x, y', returns: '`{vx=, vy=, speed=}` or `nil`', for: 'engineer', section: 'land', host: ['wind'], doc: 'The wind of the world there, a fresh copy (where it blows; a full prevailing wind is 1, a gust up to 1.5), or `nil` in a world without wind: a mill turns with `speed`, a flag points along `vx, vy`.' },
  { name: 'world.ambient_set', since: '0.14', args: 'key, value, {x=, y=, seconds=, amount=, tiles=}', returns: '`true`, or `false, why`', for: 'engineer', section: 'land', host: ['ambient_set'], limits: '8 asks a tick for a module; 24 standing for a module, 64 in the world; at most 7 days of the world', doc: `The weather and the season as one sees them, over the whole region of the atlas (x, y) is in (\`world.region_at\`), or over all the land between the regions where the atlas has none there; without x, y over the whole world, only from a system. The keys: ${ambientKeys()}. It stands for \`seconds\` of the world (unsaid, a day of the world), then it is gone: ask again to keep it. The same module asking the same key there again changes what it asked, \`nil\` as the value takes it back. A region wins over the world, the last asked over the one before. It comes and goes slowly, and it only looks: whether it slows a body or ripens the wheat is yours to write. Ask when something changes (\`on_event\` of \`day:phase\`), never at every tick.` },
  // --- the nets
  { name: 'world.net_at', since: '0.14', args: 'x, y', returns: 'a list of `{net=, name=, strip=, level=, work=, node=, layer=, walk=}`', for: 'engineer', section: 'nets', host: ['net_at'], doc: 'The nets at that tile (`strip` is `"roadway"`, `"sidewalk"`, `"track"`, `"platform"`, `"verge"`, `"parking"`, `"channel"`, `"path"` or `"conduit"`; `layer` `"ground"`, `"above"`, `"under"` or `"deep"`; `walk` whether a body walks it).' },
  { name: 'world.net_near', since: '0.14', args: 'net, x, y, r', returns: '`{x=, y=, level=}` or `nil`', for: 'engineer', section: 'nets', host: ['net_near'], limits: 'r at most 24', doc: 'The nearest tile of that net one walks, within `r`.' },
  { name: 'world.net_route', since: '0.14', args: 'net, x0, y0, x1, y1', returns: 'a list of `{x=, y=}`, or `nil`', for: 'engineer', section: 'nets', host: ['net_route'], doc: 'The way along that net from one of its tiles to another, every step one a body walks.' },
  { name: 'world.net_spots', since: '0.14', args: 'x, y, r, spot', returns: 'a list of `{x=, y=, spot=, name=, net=, facing=}`', for: 'engineer', section: 'nets', host: ['net_spots'], limits: 'r at most 24', doc: 'Where the things of a net stand (a lamp, a sign, a parked vehicle on a sidewalk; a mill, a washhouse, a jetty by a river), within `r`; `spot` (optional) one kind only.' },
  { name: 'world.border', since: '0.14', args: 'x, y, axis', returns: '`{x=, y=, axis=, size=, decided=, held=, free=, seats=}` or `nil`', for: 'engineer', section: 'nets', host: ['net_border'], doc: 'The border between two places, as a copy (`x`, `y` the place, in places: a place is `size` tiles a side; `axis` 0 the border above it, 1 the one at its west); `seats` what runs on it (`{net=, name=, level=, section=, levels=, works=}`); `nil` off the loaded places.' },
  { name: 'world.net_ask', since: '0.14', args: 'net, from, to', returns: 'the id of the request, or `nil, why`', for: 'engineer', section: 'nets', host: ['net_ask'], limits: '4 an hour of the world for a module; the nodes at most 16 places apart', doc: 'Asks for a span of a net of the world between two nodes (`from`, `to` as `{x=, y=}`, in places); the kernel keeps the request and traces it when it can.' },
  { name: 'world.net_ride', since: '0.14', args: 'who, via, {speed=, laps=, lane=}', returns: '`true` or `false`', for: 'engineer', section: 'nets', host: ['net_ride'], limits: 'speed up to 12 tiles a second, laps 1-12 (closed ways only beyond 1), lane within 3 tiles of the way, 32 riders at once', doc: 'Carries a body along a way of `world.net_route`, optionally with `speed` (tiles a second, default 6), `laps` (whole rounds on a closed way whose ends touch, default 1) and `lane` (lateral offset in tiles, keeping every point on the net, default 0); who rides may always get off (walking away, or `world.release(who)`). Never move a body along a net yourself.' },
  { name: 'world.net_roads', since: '0.14', args: 'x, y, r', returns: 'a list of `{id=, net=, points=, half=, verge=, wide=, laid=, served=, from=, to=}`', for: 'engineer', section: 'nets', host: ['net_roads'], limits: 'r at most 54, 96 stretches', doc: 'The stretches of the roads of the loaded places within `r`, as wheels find them, copies: `points` the middle of one, `half` how many tiles of carriageway lie on either side of it (`verge`: with the verge beside it; `wide`: with its sidewalks, how far a crossing with it reaches), `laid` whether it is all in places that are here, `served` whether trains run along it. `from` and `to` are its ends, `{key=, x=, y=, here=, ways=, main=}`: ends with the same `key` are one, `here` whether the places around it are here, `ways` how many roads meet there (one: it ends there), `main` where the main roads of a ward meet.' },
  { name: 'world.net_drive', since: '0.14', args: 'id, via, {speed=, lane=, after=, wait=, stand=, gate=, across=, near=, patience=, turn=, start=, driver=, service=}', returns: '`true`, or `false, why`', for: 'engineer', section: 'nets', host: ['net_drive'], limits: 'speed never over that of the vehicle, lane within 3 tiles, a way of at most 64 points and 256 tiles, 4 ways ahead, 16 vehicles at once', doc: `A land vehicle your module made with \`world.spawn\` goes by itself along a road, \`via\` the points of its middle (\`{x=, y=}\`, as \`world.net_roads\` gives them), and the kernel drives it as whoever sits there would: \`lane\` tiles to the right of the middle, on curves its wheels take, round what stands there, behind who is before it, before who crosses and before a train; never onto anybody. Say where, not how: never move it yourself. \`after=true\` adds a way after those it has (it does not slow down between the two), \`wait\` how many seconds of the world from now it does not take it before, \`stand\` how many it stands where it begins at least, from when it is there (a stop), \`gate={from=, open=, every=}\` when it may take it at all, where that comes and goes: it is open so many seconds from now, for so many, every so many, before then too (a light, a bridge that opens): you count none of them; \`across\` how many tiles from its beginning are over a crossing: it goes in only when it gets out of it, and does not wait there; \`near\` how many tiles before its end \`"net:near"\` comes, \`patience\` how many seconds it waits behind something before it looks for a way round it and says \`"net:held"\` (default 5), \`turn=true\` it comes about as near the end as there is room and goes back in the other lane, \`start=true\` it is put at the beginning of the way as soon as its form is there, \`driver\` a body you made with \`world.spawn\` sits at its controls from then on, \`service=true\` its doors open where it stands at the end, and wanderers get on and off. Meanwhile nobody takes its helm. It stays there when its way ends, until \`world.release(id)\` leaves it to the world as any other vehicle, or \`ecs.destroy(id)\`. Why not: ${driveReasons()}.` },
  // --- vehicles
  { name: 'world.vehicle', since: '0.10', args: 'id', returns: '`{heading=, speed=, turn=, thrust=, steer=, power=, anchored=, bumped=, medium=, max=, hull=, helm=, aboard={...}}` or `nil`', for: 'engineer', section: 'vehicles', host: ['vehicle'], doc: 'A vehicle now, a copy: `bumped` true when the shore stopped it, `hull` what is left of it (0-100), `helm` and `aboard` the bodies of the wanderers.' },
  { name: 'world.vehicle_set', since: '0.10', args: 'id, {power=, thrust=, steer=, anchored=, helm=}', returns: '`false` if `id` is not a vehicle', for: 'engineer', section: 'vehicles', host: ['vehicle_set'], doc: '`power` 0..1 is yours (the wind in the sail, the oars, the steam), `thrust` and `steer` -1..1 only while nobody holds the helm (an autopilot, a ferry), `anchored` true or false, `helm` the body of a wanderer on the deck (or `false` to let it go).' },
  { name: 'world.vehicle_of', since: '0.10', args: 'id', returns: 'the vehicle a body or a thing stands on, or `nil`', for: 'engineer', section: 'vehicles', host: ['vehicle_of'], doc: '' },
  { name: 'world.vehicle_damage', since: '0.13', args: 'id, amount', returns: 'what is left of the hull (0-100), or `nil` when the blow is not taken', for: 'engineer', section: 'vehicles', host: ['vehicle_damage'], limits: 'amount up to 100', doc: 'Strikes the hull (`amount` divided by how sturdy the hull is; negative mends it). The blow is not taken on a vehicle another wanderer is on, in a game where they may not harm one another. At 0 the vehicle goes down and leaves a wreck with its cargo; a bump never strikes it, a cannon ball or a sea monster of yours may.' },
  // --- carrying
  { name: 'world.carry', since: '0.12', args: 'id, by, {lx=, ly=, lz=, yaw=, leave=, trail=}', returns: '`false` when the kernel refuses', for: 'engineer', section: 'carrying', host: ['carry'], limits: 'within 4 tiles, 0-4 over the feet, a chain of 8', doc: 'Anchors the motion of `id` to `by`: from then on the kernel puts `id` at that point of the frame of `by` (`lx`, `ly` tiles from its middle, +y where it faces; `lz` tiles over its feet; `yaw` its turn; what you leave out: where `id` is now) wherever `by` goes, as long as a body can be there, and lets it go when something stops it or `by` is gone; `leave` is the menu entry to get off a wanderer is given, in the language of the world (e.g. «Scendi dal carro»). Refused when too far, in a circle, in a chain too long, with no room. You move `by` as you move any thing, never `id` (its `pos` is a copy while it is carried); move and turn it a little at every tick: a jump of more than 2 tiles in a tick, or a sudden turn with something far on it, lets go of what it carries. The cars of a train on rails: `world.carry(car, ahead, {trail=true})` couples `car` to the vehicle `ahead` standing beside it on the same track (`trail=4`: its middle 4 tiles behind along the rails, 0.5-12), and it follows it through every curve on its own rails.' },
  { name: 'world.release', since: '0.12', args: 'id', returns: '`false` if nothing carried it', for: 'engineer', section: 'carrying', host: ['release'], doc: 'Lets go of what carries `id`: it stays where it is.' },
  { name: 'world.carrier', since: '0.12', args: 'id', returns: '`{by=, lx=, ly=, lz=, yaw=, leave=}` or `nil`', for: 'engineer', section: 'carrying', host: ['carrier'], doc: 'What carries `id`, a copy.' },
  { name: 'world.carrying', since: '0.12', args: 'id', returns: 'the ids `id` carries', for: 'engineer', section: 'carrying', host: ['carrying'], doc: '' },
  // --- postures
  { name: 'world.posture', since: '0.14', args: 'id, posture, {on=, seat=}', returns: '`true`, or `false, why`', for: 'engineer', section: 'postures', host: ['posture'], limits: '16 calls a tick for a module; a place within two tiles', doc: `Puts a body in a posture: on the nearest free place of the thing \`on\` that is made for it (or on the place number \`seat\` of \`world.seats\`), or, without \`on\`, where it is: sitting or lying on the ground, astride of what carries it. \`"stand"\` gets it up, beside the place. A wanderer only by their own doing, from their action (\`on_act(id, user, action)\`), as for \`world.carry\`. Why not: ${postureReasons()}.` },
  { name: 'world.seats', since: '0.14', args: 'id', returns: 'a list of `{n=, posture=, x=, y=, z=, yaw=, taken=}`', for: 'engineer', section: 'postures', host: ['seats'], doc: 'The places of a thing where they are now, a copy: `posture` what one does there, `yaw` where one faces (0 toward greater `y`; lying, where the feet point), `taken` the body that is there or in the way of it; empty for a thing that has none.' },
  // --- people
  { name: 'world.act', since: '0.1', args: 'who, thing, action', returns: 'the text, or `nil`', for: 'engineer', section: 'people', host: ['act'], limits: 'within two and a half tiles', doc: 'An individual uses a thing as the wanderer does with "Usa" (its `on_act`, with `who` as `user`): only actions without effects.' },
  { name: 'world.venture', since: '0.5', args: 'id', returns: '`{does="carry"|"work"|"gather", x=, y=, …}` or `nil`', for: 'engineer', section: 'people', host: ['venture'], doc: 'The next step of the venture an individual works on. Only the kernel writes the file of the ventures.' },
  { name: 'world.venture_bring', since: '0.5', args: 'id, item', returns: 'how many were taken', for: 'engineer', section: 'people', host: ['venture_bring'], doc: 'Brings to the nearby venture what `id` has in the component `load` (or, for a wanderer, in the bag) and what it needs.' },
  { name: 'world.people', since: '0.14', args: 'place', returns: `a list of \`${rowOf('people')}\``, for: 'engineer', section: 'people', host: ['people'], limits: '64 individuals; 8 readings of the registries a tick for a module', doc: `The individuals who belong to a place, by its key (\`"3,-2"\`; left out: of all the world), the living first, wherever they are now and whether their place is loaded or not. Of each: ${fieldsOf('people')}. Read only, a copy.` },
  { name: 'world.person', since: '0.14', args: 'name', returns: `\`${rowOf('people')}\` or \`nil\``, for: 'engineer', section: 'people', host: ['person'], limits: '8 readings of the registries a tick for a module', doc: 'One individual by their whole name, as `world.people` gives them; `nil` when the registry has nobody with that name.' },
  { name: 'world.ventures', since: '0.14', args: 'place', returns: `a list of \`${rowOf('ventures')}\``, for: 'engineer', section: 'people', host: ['ventures'], limits: '40 ventures; 8 readings of the registries a tick for a module', doc: `The works of many of a place, by its key (left out: of all the world), loaded or not. Of each: ${fieldsOf('ventures')}. Read only, a copy.` },
  { name: 'world.chronicle', since: '0.14', args: 'name, text', returns: '`true`, or `false, why`', for: 'engineer', section: 'people', host: ['chronicle'], limits: '4 lines an hour of the world for a module; 160 characters', doc: 'A line in the chronicle of an individual, by their name: what they did today, in the language of the world and without the subject («ha vinto la gara dei remi»). They remember it, and may think it over. Only for what matters, never at every tick, and never a word a wanderer wrote; nothing of the game, of its code or of its makers.' },
  { name: 'world.choose', since: '0.14', args: 'offer, choice', returns: '`true`, or `false, why`', for: 'engineer', section: 'people', host: ['choose'], limits: '16 calls a tick for a module; only an open offer of an event the module listens to, and only choices valid for that offer', doc: 'Answers a policy offer from `"life:day"`, `"ventures:day"`, `"people:fork"` or `"people:dress"` with its single-use `offer` token and `choice`: for `"life:day"`, one candidate `id` from `data.candidates` or `"none"`/`false`; for `"ventures:day"`, a list of candidate `id`s (or one `id`, or `{}`/`"none"`/`false` for none); for `"people:fork"`, one option from `data.options`; for `"people:dress"`, a table `{head=, torso=, back=}` of garment ids from `data.zones` (or `{}`/`"none"`/`false`). Anything outside the offer, an unknown or closed offer, or a module that does not listen to the event is refused with `false, why` (`"offer"`, `"choice"`, `"listen"`, `"rate"`, `"module"`, `"mirror"`, `"readonly"`). Leaving an offer unanswered lets the kernel apply its own default.' },
  // --- keys and events
  { name: 'input.held', since: '0.1', args: 'action, id', returns: '`true` or `false`', for: 'engineer', section: 'input', host: ['held'], doc: `Whether the wanderer with that body holds an action: ${actionNames(INPUT_ACTIONS)}, the four ways of the world, the key F (the use of what they hold) and the key B (its other use). Without \`id\`, whoever acts now.` },
  { name: 'input.pressed', since: '0.14', args: 'action, id', returns: '`true` or `false`', for: 'engineer', section: 'input', host: ['pressed'], limits: `${PRESSES_KEPT} presses of an action wait their tick`, doc: 'Whether they pressed it now: true for one tick a press, however short, so ask it in `update`. F also calls `M.on_action` of the tool held.' },
  { name: 'input.aim', since: '0.14', args: 'id', returns: '`{x=, y=, dx=, dy=}`, or `nil` when that is no wanderer', for: 'engineer', section: 'input', host: ['aim'], limits: `${AIM_REACH} tiles from the body`, doc: `Where they point: \`x\`, \`y\` the point of the ground under their cursor, \`dx\`, \`dy\` the direction from their body, one tile long. Without a cursor, or while no module that reads it is in their hands, has a panel open to them or is the vehicle they steer, ${AIM_AHEAD} tiles where they face. They may say what they like: whether a wall is in between, ask \`world.los\`.` },
  { name: 'bus.emit', since: '0.1', args: 'name, data', returns: '`true`, or `false` when the kernel does not take it', for: 'engineer', section: 'input', host: ['emit'], limits: '32 events said or caused by a module in a tick; `data` at most 2 KB and 4 tables deep, its numbers finite', doc: 'Says an event: the kernel hears the ones it knows at once (see the events), and the modules that listen to `"lua:<name>"` hear it at the next tick, in the order the events were said, never inside this call. `data` (optional) is a table of plain data, which reaches them as a copy.' },
  { name: 'world.after', since: '0.14', args: 'seconds, name, data', returns: 'a ticket (a text), or `nil, why`', for: 'engineer', section: 'input', host: ['after'], limits: '64 waiting for a module, 512 in the world; 8 asks a tick and 120 a minute of the world for a module; from one second (less is taken as that) to 7 days of the world; `data` at most 512 characters', doc: `Calls your module back once, when so many seconds of the world have passed: it hears the event \`"timer"\`, to it alone, with that \`name\` and \`data\`. Any module may (a thing, a tool, somebody), without \`update\`: a stove goes out, a dog stops following, a float goes under. It lasts when the world closes and opens again, and stands still while it is closed. Of what it speaks say \`thing = id\` in \`data\`: the kernel finds it again, also after an opening, and any other id you keep in \`data\` then names something else. Asking again adds one, it does not move the one before: take that back with \`world.after_cancel\`, or compare the hour when it rings. \`why\` is one of ${afterReasons()}.` },
  { name: 'world.after_cancel', since: '0.14', args: 'ticket', returns: '`true`, or `false` when it was heard already or is not yours', for: 'engineer', section: 'input', host: ['after_cancel'], doc: 'Takes back what `world.after` was asked: it is never heard. Keep the ticket where you keep what it is about.' },
  // --- asking the Council
  { name: 'council.ask', since: '0.14', args: 'kind, data', returns: 'a ticket (a text), or `nil, why`', for: 'engineer', section: 'council', host: ['ask'], limits: '2 tickets open and 6 questions an hour of the world for a module; `data` at most 1 KB; one question may follow an answer, none after it', doc: 'Asks the Council one of the kinds of question below, with `data` a table of the fields of that kind. The module must name `"council:answer"` in its `events`: the answer comes there, at a later tick, with the ticket. `nil, why` when the question is not taken: `"kind"`, `"data"` (a field missing, unknown or too long: your fault says which), `"listen"` (the module does not listen to the answer), `"ref"` (a reference names nothing the world has now), `"open"` and `"hour"` (too many questions), `"hop"` (asked from the answer of a question that was itself asked from an answer). Who pays is the wanderer whose action or event your code is running for, else the world: you never say who. Never in `update` at every tick: ask when something happens, keep the ticket in the store or in a component, and do what you would have done without the Council when the answer says so.' },
  // --- panels
  { name: 'ui.slot', since: '0.1', args: 'panel, slot', returns: 'the item in that slot, or `nil`', for: 'engineer', section: 'panels', host: ['slot_get'], doc: 'What sits in the slots of a panel is the wanderer\'s, the same whatever thing the panel is opened from.' },
  { name: 'ui.open', since: '0.14', args: 'user, panel, {entity=}', returns: '`true`, or `false, why`', for: 'engineer', section: 'panels', host: ['panel_open'], limits: '6 a minute of the world to a wanderer outside their own action', doc: `Opens a panel to the wanderer who acts: from \`on_act(id, user, action)\` of a thing (a terminal, a chessboard, a counter) with \`entity = id\`, or while your module hears an event they caused, with \`data.who\`; to them and to nobody else. \`panel\` is the id of a panel of this module, or else of another. It takes the place of the one before them; it closes when they close it, when they go away from \`entity\`, when that is gone. \`why\` is one of ${panelReasons()}.` },
  { name: 'ui.close', since: '0.14', args: 'user', returns: '`true`, or `false` when they have none of yours open', for: 'engineer', section: 'panels', host: ['panel_close'], doc: 'Closes the panel open to a wanderer, if it is of this module or this module opened it (a game that is over).' },
  { name: 'items.bonus', since: '0.1', args: 'id, name', returns: 'a number, 0 if none', for: 'engineer', section: 'panels', host: ['item_bonus'], doc: 'A number of the item\'s bonus (`defense`, `attack`, `speed`, `weight`, `light`, `warmth`); `climb` is the kernel\'s: the levels of a cliff a rope or a pick lets one climb, never climb in Lua.' },
  // --- pure functions, made in the prelude: nothing of them crosses (T789)
  { name: 'lib.clamp', since: '0.14', args: 'v, lo, hi', returns: '`v`, never under `lo` nor over `hi`', for: 'engineer', section: 'lib', host: [], doc: '' },
  { name: 'lib.lerp', since: '0.14', args: 'a, b, t', returns: 'from `a` (t 0) to `b` (t 1)', for: 'engineer', section: 'lib', host: [], doc: '' },
  { name: 'lib.dist', since: '0.14', args: 'x0, y0, x1, y1', returns: 'the tiles between two points', for: 'engineer', section: 'lib', host: [], doc: '' },
  { name: 'lib.dir8', since: '0.14', args: 'dx, dy', returns: '`"n"`, `"ne"`, `"e"`, `"se"`, `"s"`, `"sw"`, `"w"`, `"nw"`, or `nil` for 0, 0', for: 'engineer', section: 'lib', host: [], doc: 'The way of the compass of a direction (`y` grows to the south).' },
  { name: 'lib.pick', since: '0.14', args: 'list, r', returns: 'one of the list, `nil` when it is empty', for: 'engineer', section: 'lib', host: [], doc: 'By `r`, from 0 to 1 (`hash`, `world.draw`: the same every time), or by chance without it.' },
  { name: 'lib.contents', since: '0.14', args: 'bag', returns: 'a list of `{item=, count=}`', for: 'engineer', section: 'lib', host: [], doc: 'All that somebody carries, `lib.contents(ecs.get(user, "inventory"))`, each item once, with what is in the bags inside; place by place, or of a container, `inventory.list`. To find any food: go through it and look at `items.def(e.item).category`.' },
] as const satisfies readonly LuaPrimitive[];

/**
 * What the prelude keeps of the Host for itself: no function of the API is made of it. With the `host` of the rows above it is the whole Host:
 * a function of the Host that is in neither does not compile, nor a row that names one the Host does not have.
 */
export const HOST_INTERNAL = {
  time: 'the symbol `time`',
  log: '`log` and `print`',
  describe: 'how `log` writes a table of the kernel',
  fault: 'the fault of a module whose function fails',
  player_get: 'the symbols `x`, `y`, `speed` of the runes',
  player_set: 'the symbols `x`, `y`, `speed` of the runes',
  carpet: 'the symbol `carpet` of the runes',
} as const satisfies Partial<Record<keyof Host, string>>;

type HostCrossed = (typeof LUA_PRIMITIVES)[number]['host'][number] | keyof typeof HOST_INTERNAL;
const HOST_WHOLE: [Exclude<keyof Host, HostCrossed>] extends [never] ? true : { withoutARow: Exclude<keyof Host, HostCrossed> } = true;
void HOST_WHOLE;

/** What a module sees beside the tables of the API: the rest of its environment (`base` and the bindings of prelude.lua). */
export interface LuaGlobal {
  name: string;
  for: Audience;
  doc: string;
}

export const LUA_GLOBALS: readonly LuaGlobal[] = [
  { name: 'log', for: 'engineer', doc: '`log(...)` writes a line in the log of the kernel (`print` is the same).' },
  { name: 'print', for: 'engineer', doc: '' },
  { name: 'hash', for: 'engineer', doc: '`hash(a, b, c, d)`: deterministic, 0..1.' },
  { name: 'hash_str', for: 'engineer', doc: '`hash_str(text)`: a whole number from 0 to 4294967295, always the same for the same text and in every universe (`list[1 + hash_str(name) % #list]`); `world.draw` is the one that changes with the universe.' },
  { name: 'time', for: 'engineer', doc: 'The seconds of the world, a number (a symbol, not a function).' },
  { name: 'math', for: 'engineer', doc: '`math.random` is fine: the kernel seeds it, the same in every kernel.' },
  { name: 'string', for: 'engineer', doc: '' },
  { name: 'table', for: 'engineer', doc: '' },
  { name: 'utf8', for: 'engineer', doc: '' },
  { name: 'pairs', for: 'engineer', doc: '' },
  { name: 'ipairs', for: 'engineer', doc: '' },
  { name: 'next', for: 'engineer', doc: '' },
  { name: 'select', for: 'engineer', doc: '' },
  { name: 'type', for: 'engineer', doc: '' },
  { name: 'tostring', for: 'engineer', doc: '' },
  { name: 'tonumber', for: 'engineer', doc: '' },
  { name: 'pcall', for: 'engineer', doc: '' },
  { name: 'error', for: 'engineer', doc: '' },
  { name: 'assert', for: 'engineer', doc: '' },
  { name: 'unpack', for: 'engineer', doc: '' },
  { name: 'x', for: 'runes', doc: 'Where the wanderer is, a symbol of the lines written on the carpet.' },
  { name: 'y', for: 'runes', doc: '' },
  { name: 'speed', for: 'runes', doc: 'How fast the wanderer walks.' },
  { name: 'carpet', for: 'runes', doc: 'The carpet: `strength`, `rate`, `active`.' },
];

/** What the sandbox never gives (rule 1): the names the validator refuses in generated code, and no module finds. */
export const LUA_FORBIDDEN = ['os', 'io', 'debug', 'package', 'require', 'load', 'loadstring', 'dofile', 'setfenv', 'getmetatable'] as const;

/** A function of a module the kernel calls, if the module has it. */
export interface LuaHook {
  name: string;
  since: string;
  args: string;
  for: Audience;
  /** The modules that may have it, when it is not for every module. */
  of?: string;
  /** When the kernel calls it and what it does with what comes back, in English. */
  doc: string;
}

/** How many arguments a hook receives at most: what the kernel passes beyond them never arrives. */
export const HOOK_ARGS = 5;

export const LUA_HOOKS: readonly LuaHook[] = [
  { name: 'on_spawn', since: '0.1', args: 'id', for: 'engineer', doc: 'When the entity is born.' },
  { name: 'on_act', since: '0.1', args: 'id, user, action', for: 'engineer', doc: 'When the wanderer chooses one of the "actions" of the thing from the menu (E): `action` is the id of the action. Return the text to show. Example: sleeping → `local n = ecs.get(user, "needs"); n.energy = 100`.' },
  { name: 'on_interact', since: '0.1', args: 'id, user', for: 'engineer', doc: 'For things with a single interaction: return the text to show.' },
  { name: 'on_use', since: '0.1', args: 'user, item, slot', for: 'engineer', doc: 'When the wanderer uses the tool from the inventory: return the text. `slot` is its place, for `inventory.data(user, slot)`. To consume it: `inventory.remove(user, item, 1)`.' },
  { name: 'on_action', since: '0.1', args: 'user, target, item, slot', for: 'engineer', doc: 'When the tool is held and the wanderer presses F; `target` is the entity in front of them or `nil`, `slot` the place of the tool. Return the text. Where they point is `input.aim(user)`.' },
  { name: 'on_slot', since: '0.1', args: 'user, slot, item, panel', for: 'engineer', of: 'a module with a panel', doc: 'When an item goes into a slot of the module\'s panel, or out of it (`item` is nil then).' },
  { name: 'on_ui', since: '0.1', args: 'user, action, value, ctx', for: 'engineer', of: 'a module with a panel', doc: 'When the wanderer uses an element of a panel of the module: `action` is the id of the element, `value` what they chose or wrote (see the elements of a panel; nil for a button), `ctx` a table of its own, `{panel=, entity=, row=, col=, text=}`: the panel, the thing it was opened from, where the cell is, what the row says, each only where there is one. Return a text to say, or nothing.' },
  { name: 'on_return', since: '0.1', args: 'place, elapsed', for: 'engineer', doc: 'When a place nobody was seeing is seen again, with the seconds passed (there, meanwhile, Lua was not running).' },
  { name: 'on_event', since: '0.14', args: 'name, data', for: 'engineer', of: 'a module that says `events`', doc: 'When something the module listens to happened: `name` is the event as its manifest names it, `data` a table of its own (a copy: read it, keep it, change it). It is called at the tick after, never while the thing happens; an event a wanderer caused is heard as that wanderer (`world.player()` is their body, `world.say` reaches them). Keep nothing in Lua variables between two events: what must last goes in a component or in the store.' },
  { name: 'update', since: '0.1', args: 'dt', for: 'engineer', of: 'a system', doc: 'At every tick, only for systems.' },
  { name: 'generate_chunk', since: '0.1', args: 'cx, cy, seed, size', for: 'generator', of: 'the module of the terrain', doc: 'The draft of a place: its rows of terrain codes.' },
  { name: 'generate_relief', since: '0.10', args: 'cx, cy, seed, size', for: 'generator', of: 'the module of the terrain', doc: 'The relief of a place where the world has a true one: its levels.' },
  { name: 'sample_relief', since: '0.13', args: 'x0, y0, packed, seed', for: 'generator', of: 'the module of the terrain', doc: 'A row of the relief sampled far apart, for the sheets of the hydrography: `packed` holds the step and how many.' },
  { name: 'sample_climate', since: '0.13', args: 'x0, y0, packed, seed', for: 'generator', of: 'the module of the terrain', doc: 'A row of the climate sampled far apart, for the sheets of the hydrography.' },
  { name: 'apply', since: '0.1', args: 'target, user, effect, x, y', for: 'core', of: '`core.effects`', doc: 'Applies an effect of the closed set; `x`, `y` where it happens when there is no target. Returns a sentence, or nil.' },
  { name: 'handles', since: '0.1', args: 'type', for: 'core', of: '`core.effects`', doc: 'Whether the module applies an effect of that type: the kernel asks before applying, and an effect nobody applies is a fault.' },
  { name: 'use', since: '0.1', args: 'user, item, slot', for: 'core', of: '`core.items`', doc: 'The use of an item that has no code of its own: its effects as data.' },
];

/**
 * The ceilings of what Lua asks of the kernel (T773, ADR-0421; rule 8e), in one table: a primitive writes its own here, each with its
 * test in tests/sicurezza/. Those of the functions of before T773 are still said in words in their rows (`limits`).
 */
export interface LuaLimit {
  value: number;
  /** What it bounds, in English. */
  doc: string;
}

const limit = (value: number, doc: string): LuaLimit => ({ value, doc });

export const LUA_LIMITS = {
  events: {
    subscriptions: limit(32, 'the events a module listens to (`events` of its manifest)'),
    name: limit(40, 'the characters of the name of an event of a module, after `lua:`'),
    emits: limit(32, 'the events a module says or causes in a tick: beyond, they are dropped and the module has the fault `module:<id>:emit`'),
    pending: limit(256, 'the events waiting to be heard, in the whole universe: beyond, an event is dropped and the fault is `events:flood`'),
    fromModules: limit(192, 'of the events waiting, those the modules said: the rest of the room is kept for what the kernel says'),
    deliveries: limit(64, 'the deliveries of a tick (an event to a module): what is left waits for the next tick, in order'),
    dataSize: limit(2048, 'the characters of the `data` of an event written as JSON'),
    dataDepth: limit(4, 'how deep the tables of the `data` of an event go'),
  },
  // What the modules put in the world, to stay or not (T775, ADR-0428).
  things: {
    asks: limit(8, 'the `world.place` of a module in a tick, those refused too: beyond, `nil, "often"` and the module has the fault `module:<id>:place`'),
    minute: limit(120, 'the same in a minute of the world: to find that no way is closed is work also when the answer is no'),
    hour: limit(60, 'the things a module puts down with `world.place` in an hour of the world (3600 seconds)'),
    place: limit(48, 'the things the modules have put in one place'),
    universe: limit(4000, 'the things the modules have put in the whole universe'),
    state: limit(1024, 'the characters of the `state` of a thing written as JSON'),
    alive: limit(256, 'the entities a module has made with `world.spawn` and `ecs.spawn` and that are still there: beyond, nothing is made and the module has the fault `module:<id>:spawn`'),
  },
  // The data of a thing carried (T856, ADR-0467).
  carried: {
    size: limit(CARRIED_DATA, 'the characters of the data of one thing written as JSON: they go with it and are kept with the game'),
    word: limit(CARRIED_WORD, 'the characters of the `word` the bag shows of it'),
    writes: limit(CARRIED_WRITES, 'the `inventory.set_data` of a module in a tick, those refused too: beyond, `false, "often"` and the module has the fault `module:<id>:data`'),
  },
  // The forms of the things changed from Lua (T775).
  forms: {
    changes: limit(8, 'the `world.form_do` and `world.form_reset` of a module in a tick: beyond, nothing changes and the module has the fault `module:<id>:form`'),
    reads: limit(16, 'the `world.form_actions` of a module in a tick'),
    shows: limit(64, 'the `world.form_show` of a module in a tick'),
    minute: limit(240, 'the changes of form the modules make in a minute of the world, in the whole universe'),
    voxels: limit(128_000, 'the voxels a change of form counts one for: a building, or a thing changed many times since it was made, counts for more (the first of a tick is always done)'),
  },
  // What Lua reads and writes of the registries of the world (T785, ADR-0422).
  registries: {
    reads: limit(8, 'the readings of the registries (`world.places`, `people`, `person`, `ventures`, `precincts`, `rides`) of a module in a tick: beyond, nothing comes back and the module has the fault `module:<id>:registries`'),
    reach: limit(5, 'how far `world.places` looks from the place of its point, in places'),
    places: limit(121, 'the places `world.places` gives'),
    people: limit(64, 'the individuals `world.people` gives'),
    ventures: limit(40, 'the ventures `world.ventures` gives'),
    precincts: limit(32, 'the precincts `world.precincts` gives'),
    rides: limit(48, 'the vehicles `world.rides` gives'),
    lines: limit(4, 'the lines `world.chronicle` writes for a module in an hour of the world (3600 seconds)'),
    text: limit(160, 'the characters of a line of `world.chronicle`'),
  },
  // What a module asks the Council (T786, ADR-0426): the one primitive that spends without a wanderer writing anything.
  council: {
    open: limit(2, 'the tickets of a module still waiting for their answer: beyond, `council.ask` gives `nil, "open"`'),
    hourly: limit(6, 'the questions of a module in an hour of the world (3600 seconds): beyond, `nil, "hour"`'),
    hops: limit(1, 'the questions that may follow one another through their answers: one asked while an answer is heard, none from the answer of that one (`nil, "hop"`)'),
    payerHourly: limit(12, 'the questions a wanderer pays for in an hour of the world, whatever module asks them: beyond, no model is asked (`why = "budget"`)'),
    payerCents: limit(5, 'the cents of a dollar the questions a wanderer pays for may cost in an hour of the world: beyond, no model is asked'),
    running: limit(2, 'the questions of one payer the Council works at together: the others wait their turn'),
    waiting: limit(8, 'the questions of one payer waiting their turn: beyond, no model is asked'),
    dataSize: limit(1024, 'the characters of the `data` of a question written as JSON'),
    options: limit(6, 'the options of a `choose` (at least 2)'),
    key: limit(24, 'the characters of the key of an option'),
    option: limit(120, 'the characters of what an option means'),
    question: limit(300, 'the characters of the `question` of a `choose`'),
    about: limit(400, 'the characters of `about`'),
    line: limit(280, 'the characters of the line a `say` gives'),
    title: limit(80, 'the characters of the title a `write` gives'),
    text: limit(600, 'the characters of the text a `write` gives'),
    same: limit(600, 'the seconds of the world the same question of a module takes the answer it had before, without a call'),
  },
  // What a module asks to be called back for (T854, ADR-0465).
  timers: {
    asks: limit(8, 'the `world.after` of a module in a tick, those refused too: beyond, `nil, "often"` and the module has the fault `module:<id>:after`'),
    minute: limit(120, 'the same in a minute of the world: one that asks for the next each time it is heard is no hidden `update`'),
    open: limit(64, 'the timers of a module still waiting: beyond, `nil, "open"`'),
    universe: limit(512, 'the timers waiting in the whole universe: beyond, `nil, "full"`'),
    near: limit(1, 'the seconds of the world the nearest may be away: less is taken as this'),
    days: limit(7, 'how far one may be at most, in days of the world: beyond, `nil, "seconds"`'),
    dataSize: limit(512, 'the characters of the `data` of a timer written as JSON: they are kept with the game'),
    rings: limit(16, 'the timers said in a tick, in the order they are due: the others at the next'),
    back: limit(10, 'the seconds of the world a timer of before an opening waits for its `thing` to be back with its place'),
  },
  // What the modules ask of the ambience, and what a client draws of it (T774, ADR-0427).
  ambient: {
    asks: limit(8, 'the `world.ambient_set` of a module in a tick: beyond, they are refused and the module has the fault `module:<id>:ambient`'),
    entries: limit(64, 'what stands asked of the ambience in the whole universe, each a key of a region, of the land between them or of the world'),
    module: limit(24, 'of it, what one module may have standing'),
    days: limit(7, 'how long one stands at most, in days of the world: past them it is asked again'),
    tiles: limit(16, 'the codes of terrains in the `tiles` of a `"ground"`'),
    fade: limit(2, 'the seconds a change of the light or of the ground takes on screen, at least: no module makes a screen flash'),
    falling: limit(1400, 'the particles of what falls that a client draws at once'),
  },
  // What the policy offer events give and accept (T792, ADR-0429; widened in T791, ADR-0431).
  offers: {
    candidates: limit(10, 'the candidates carried in a `"life:day"` or `"ventures:day"` event (the kernel\'s default is always included)'),
    garments: limit(48, 'the garment ids offered across the three zones in a `"people:dress"` event (card garments and trade matches are always included)'),
    calls: limit(16, 'the `world.choose` calls of a module in a tick: beyond, they are refused and the module has the fault `module:<id>:choose`'),
    timeout: limit(15, 'the seconds of the world an open offer waits for a pending `council.ask` before the kernel falls back to its default'),
  },
  // What Lua reads of whoever plays (T783, ADR-0433).
  input: {
    presses: limit(PRESSES_KEPT, 'the presses of an action of a wanderer that wait to be heard, one a tick: those beyond are lost'),
    reach: limit(AIM_REACH, 'how far from their body a wanderer points, in tiles: the server cuts what is said farther'),
    ahead: limit(AIM_AHEAD, 'how far ahead of who has no cursor `input.aim` is, in tiles'),
    aims: limit(10, 'how often a second a client says where its wanderer points, and once more with each press; the server hears twice as many'),
  },
  // The postures a module puts the bodies in (T832, ADR-0451).
  posture: {
    calls: limit(16, 'the `world.posture` of a module in a tick: beyond, they are refused (`"often"`) and the module has the fault `module:<id>:posture`'),
  },
  // The lines of sight (T783).
  sight: {
    reach: limit(SIGHT_REACH, 'how long a line of `world.los` and `world.cast` is at most, in tiles: farther, one does not see'),
    tiles: limit(SIGHT_TILES, 'the tiles the lines of a module cross in a tick: beyond, one sees nothing, a line stops where it starts and the module has the fault `module:<id>:sight`'),
  },
  // The sounds and the effects a module makes one hear and see (T784, ADR-0439).
  cues: {
    asks: limit(CUES_A_TICK, 'the `world.sound` of a module in a tick, and as many `world.flash`: beyond, they are refused and the module has the fault `module:<id>:cue`'),
    module: limit(CUES_A_SECOND, 'the same in a second of the world, of those somebody is near enough to hear or see'),
    universe: limit(30, 'the sounds of all the modules in a second of the world, and as many effects, of those somebody is near enough to hear or see'),
    reach: limit(CUE_REACH, 'how far from a sound or an effect one hears or sees it, in tiles'),
    update: limit(16, 'the sounds and the effects an update brings a client: those beyond are lost'),
    voices: limit(6, 'the sounds of the modules a client plays at once, of the 8 it mixes: the others are the game\'s own'),
    length: limit(8, 'the seconds a sound of a module is heard at most: past them it fades'),
    strong: limit(3, 'the strong glows and the shakes a client is shown in a second, together: a glow under a tile counts for its size. The others are not shown: no module makes a screen flash'),
    glows: limit(6, 'the glows a client draws at once'),
    pieces: limit(400, 'the sparks, the puffs and the drops a client draws at once'),
  },
  // What goes along the roads by itself (T839, ADR-0461).
  roads: {
    vehicles: limit(16, 'the vehicles `world.net_drive` has on the roads at once, in the whole universe'),
    ahead: limit(4, 'the ways a vehicle has ahead of it, the one it is on among them'),
    points: limit(64, 'the points of the middle of a way of `world.net_drive`'),
    way: limit(256, 'how long such a way is, in tiles'),
    near: limit(24, 'how many tiles before the end of its way a vehicle is said to be near it'),
    across: limit(32, 'how many tiles of a way, from its beginning, may be over a crossing'),
    patience: limit(60, 'the seconds a vehicle may be asked to wait behind something'),
    wait: limit(900, 'the seconds of the world a vehicle may be asked to wait before it takes a way'),
    reach: limit(54, 'how far `world.net_roads` looks, in tiles'),
    stretches: limit(96, 'the stretches of road `world.net_roads` gives'),
  },
  // The libraries (T789, ADR-0457).
  libraries: {
    uses: limit(8, 'the libraries a module uses (`uses` of its manifest)'),
    exports: limit(24, 'the functions a library gives (`exports`)'),
    doc: limit(200, 'the characters of what a library says of a function: `args`, `returns`, `doc`, each'),
  },
  // The panels of the modules (T782, ADR-0430).
  panels: {
    panels: limit(4, 'the panels of a module'),
    elements: limit(24, 'the elements of a panel'),
    rows: limit(32, 'the rows of a `list`'),
    row: limit(120, 'the characters of a row of a `list`'),
    text: limit(200, 'the characters of a `label` and of what a `text` shows'),
    line: limit(80, 'the characters of a line written in an `input`'),
    cols: limit(32, 'the columns of a `grid`'),
    lines: limit(24, 'the rows of a `grid`'),
    palette: limit(16, 'the colours of a `grid`'),
    fields: limit(4096, 'the characters, written as JSON, of all that the panel open to a wanderer shows: a field with no room left is not shown'),
    reach: limit(6, 'how far from the thing a panel was opened from one may go, in tiles: beyond, it closes'),
    unasked: limit(6, 'the panels and the containers opened to a wanderer outside their own action (in an event they caused, by a line on the carpet) in a minute of the world: beyond, they are refused'),
    uses: limit(10, 'what a wanderer does on a panel in a second (a press, a row, a cell, a key): beyond, it goes no further than the server\'s door'),
    written: limit(4, 'the lines a wanderer writes in an `input` in a second: the same'),
  },
} as const satisfies Record<string, Record<string, LuaLimit>>;

/** A kind of element of a panel: what its use gives the module, what one sees, and one as a manifest writes it. */
export interface PanelElementKind {
  /** The fields it must have, beside `type`. */
  needs: readonly (keyof UiElement)[];
  /** The other fields it may have (`label` may stand on any). */
  may: readonly (keyof UiElement)[];
  /** What `on_ui(user, action, value, ctx)` receives, when its use gives the module something. */
  gives?: string;
  doc: string;
  example: string;
}

const PANEL = LUA_LIMITS.panels;

/**
 * The elements of a panel (ADR-0028; T782, ADR-0430): a closed list. A kind the type does not have does not compile, nor one without its row:
 * the reader of the manifests (`panelsOf`), what the Engineer may write (`mechanic.design`), the reference and the document are made of it.
 */
export const PANEL_ELEMENTS = {
  slot: { needs: ['id'], may: ['accepts'], doc: 'one puts in it an item of the inventory whose place (`slot`: head, torso, legs, feet, hands, weapon, shield, ring, neck, back), category or tag is among those accepted; the kernel moves the item and calls `M.on_slot`', example: '{"type":"slot","id":"head","label":"Testa","accepts":["head"]}' },
  bar: { needs: ['field'], may: ['max'], doc: 'a number of the wanderer as a bar, full at `max` (100 unsaid)', example: '{"type":"bar","label":"Salute","field":"needs.health","max":100}' },
  text: { needs: ['field'], may: [], doc: 'a value of the wanderer beside its label', example: '{"type":"text","label":"Difesa","field":"defense.value"}' },
  button: { needs: ['id'], may: [], gives: '`on_ui(user, "rest", nil, ctx)`', doc: 'a button', example: '{"type":"button","id":"rest","label":"Riposa"}' },
  label: { needs: ['label'], may: [], doc: 'a text that does not change', example: '{"type":"label","label":"Si gioca a soldi veri."}' },
  list: { needs: ['field'], may: ['id'], gives: '`on_ui(user, "goods", 3, ctx)`: the row counted from 1, `ctx.text` what it says', doc: `up to ${PANEL.rows.value} rows of ${PANEL.row.value} characters; the field holds a list of texts. With an \`id\` a row can be chosen`, example: '{"type":"list","id":"goods","label":"In vendita","field":"shop.goods"}' },
  input: { needs: ['id'], may: ['max'], gives: '`on_ui(user, "line", "their words", ctx)`', doc: `a line one writes, sent with Enter: a text of at most ${PANEL.line.value} characters (or \`max\`), as the wanderer wrote it`, example: '{"type":"input","id":"line","label":"Comando"}' },
  grid: {
    needs: ['cols', 'rows', 'field'],
    may: ['id', 'ink', 'paper', 'palette', 'tall', 'keys'],
    gives: `with an \`id\`, a cell pressed: \`on_ui(user, "board", 12, ctx)\`, counted from 1 row after row, with \`ctx.row\` and \`ctx.col\`; with \`"keys": true\`, a key: \`on_ui(user, "key", "up", ctx)\`, one of ${PANEL_KEYS.map((k) => `\`"${k}"\``).join(', ')}, said again while it is held, at most ${PANEL.uses.value} times a second`,
    doc: `a screen of characters, at most ${PANEL.cols.value} \`cols\` by ${PANEL.lines.value} \`rows\`: a board, a terminal, a small game. The field holds one text, a character a cell, row after row, or the rows parted by line breaks (what is missing is blank). \`ink\` and \`paper\` are two more fields laid out the same, the colour of each character and of each cell: a digit \`0\` to \`f\` of the \`palette\` (up to ${PANEL.palette.value} \`"#rrggbb"\`; without one, the sixteen of the old terminals, \`0\` black, \`f\` white). Where they say nothing the paper is the first colour, and the ink black or white, whichever reads on it. \`"tall": true\`: cells taller than wide, for a text`,
    example: '{"type":"grid","id":"board","cols":8,"rows":8,"field":"chess.board","paper":"chess.squares","palette":["#e8d8b8","#8a6a4a","#c8b040"]}',
  },
} as const satisfies Record<UiElement['type'], PanelElementKind>;

/** The moods a line or a text may be asked in (`mood`): a closed list, so that it is no free text. */
export const ASK_MOODS = ['plain', 'glad', 'sad', 'angry', 'afraid', 'solemn', 'mocking', 'urgent'] as const;
/** What a `write` may be (`what`): a closed list. */
export const ASK_FORMS = ['notice', 'letter', 'news', 'sign', 'tale'] as const;

/** A field of the `data` of a question to the Council. */
export interface LuaAskField {
  /**
   * `text`: a text of the module's own, which the kernel treats as words a wanderer may have written (rule 9); `ref`: something of the world
   * the kernel looks up and names itself; `enum`: one of a closed list; `options` and `key`: the options of a `choose` and one of their keys.
   */
  type: 'text' | 'ref' | 'enum' | 'options' | 'key';
  required?: true;
  /** The closed list of an `enum`. */
  of?: readonly string[];
  /** The most characters of a `text`. */
  max?: number;
  /** What it says, in English, for the Engineer. */
  doc: string;
}

/** A kind of question a module may ask the Council (`council.ask(kind, data)`). */
export interface LuaAsk {
  /** The task of the census it is: its agent, its knob, its row in the usage log. */
  task: string;
  /** What comes back in `answer`. */
  answer: string;
  /** What it is for, in English. */
  doc: string;
  fields: Readonly<Record<string, LuaAskField>>;
}

const ASK = LUA_LIMITS.council;
const REF_WHO = "an entity's id, or the whole name of an individual";
const ASK_MOOD: LuaAskField = { type: 'enum', of: ASK_MOODS, doc: 'the mood of it' };
const ASK_ABOUT: LuaAskField = { type: 'text', max: ASK.about.value, doc: 'what happened or what it is about, in a sentence of your own, in the language of the world: only for what the other fields cannot say' };
const ASK_ON: LuaAskField = { type: 'ref', doc: 'what it is about: the id of an entity, the id of an item or of a module, the key of a place (`"3,-2"`), the name of an individual' };

/**
 * What a module may ask the Council (T786, ADR-0426; primitive R of T183): three kinds, a closed list, each a task of the census with its
 * schema. The prompt is the kernel's; the module gives data only. A field of type `text` is free text: the kernel cannot know whether a
 * wanderer wrote it (a panel, the history of a conversation), so it is treated as theirs. Asking for a module is not here on purpose: a
 * module that asks for modules is a loop without a floor.
 */
export const LUA_ASKS = {
  choose: {
    task: 'lua.choose',
    answer: 'the key of one of the options',
    doc: 'A decision among options you give: what an individual, a shop, a faction does. The answer is always one of your keys.',
    fields: {
      question: { type: 'text', required: true, max: ASK.question.value, doc: 'what is to be decided, in a sentence' },
      options: { type: 'options', required: true, doc: `2 to ${ASK.options.value} options, each a short key (lower-case letters, digits, \`_\`) and what it means in a sentence: \`{ sell = "…", keep = "…" }\`` },
      rule: { type: 'key', required: true, doc: 'the key the module would choose by itself: it is the answer whenever no model is asked' },
      about: { ...ASK_ABOUT, doc: 'what the choice depends on, in a sentence or two of your own' },
    },
  },
  say: {
    task: 'lua.say',
    answer: `a line, at most ${ASK.line.value} characters`,
    doc: 'A line somebody of the world says: who comments on what happened, a crier, a sign that is read aloud.',
    fields: {
      who: { type: 'ref', required: true, doc: `who speaks: ${REF_WHO}` },
      to: { type: 'ref', doc: `whom they speak to: ${REF_WHO} (the body of a wanderer too)` },
      on: ASK_ON,
      mood: ASK_MOOD,
      about: ASK_ABOUT,
    },
  },
  write: {
    task: 'lua.write',
    answer: `\`{title=, text=}\`, at most ${ASK.title.value} and ${ASK.text.value} characters`,
    doc: 'A short text of the world: a notice, a letter, the news of the day.',
    fields: {
      what: { type: 'enum', required: true, of: ASK_FORMS, doc: 'what is written' },
      by: { type: 'ref', doc: `who writes it: ${REF_WHO}` },
      to: { type: 'ref', doc: `whom it is for: ${REF_WHO}` },
      on: ASK_ON,
      mood: ASK_MOOD,
      about: ASK_ABOUT,
    },
  },
} as const satisfies Record<string, LuaAsk>;
export type AskKind = keyof typeof LUA_ASKS;
export const ASK_KINDS = Object.keys(LUA_ASKS) as AskKind[];

/**
 * Why a question got no answer of a model, as the event says it (`why`): a closed list in English. `off`: the master's knob; `absent`: the
 * Council is not there for it (no key, no credits, a universe read only, a world the local models do not write); `budget`: the hour of who
 * pays is spent; `route`: its free text could leave only along a way that keeps it; `guard`: the guard stopped its free text; `wall`: the
 * answer broke the fourth wall and was withdrawn; `failed`: the model did not answer; `lost`: the world closed before the answer.
 */
export const ASK_REASONS = ['off', 'absent', 'budget', 'route', 'guard', 'wall', 'failed', 'lost'] as const;
export type AskReason = (typeof ASK_REASONS)[number];

/** An event that crosses between a module and the kernel. */
export interface LuaEvent {
  name: string;
  since: string;
  /** Who says it: a module with `bus.emit` (and the kernel hears it), or the kernel (and the modules that listen hear it). */
  from: 'module' | 'kernel';
  /** What its `data` holds. */
  data: string;
  doc: string;
  /** Heard by one module a tick and not by all at once: what many modules do work at (the part of the day), so that it is no jolt. */
  spread?: true;
  /** Heard by one module only, the one it is for, of those that listen to it (the answer to a question it asked). */
  own?: true;
}

/**
 * The events (T773, ADR-0421). Those `from: 'kernel'` are the closed list a module may name in the `events` of its manifest; what a
 * module says with `bus.emit("alarm", data)` another hears as `"lua:alarm"`. Those `from: 'module'` are the ones the kernel itself hears.
 * In the data of an event of the kernel `who` is the body that did it, `chi` the wanderer it is of, `target` what it was done to, `x` and
 * `y` where (tiles of the world), `place` the key of the place, `time` the second of the world it happened at: each only where it is known.
 */
export const LUA_EVENTS = [
  { name: 'death', since: '0.1', from: 'module', data: '{hunger=, thirst=}', doc: 'The death of the wanderer: the kernel hears it and closes their life. `sys.needs` says it; `morte`, its name before the contract 0.5, is still heard.' },
  { name: 'death', since: '0.14', from: 'kernel', data: '{who=, chi=, cause=, x=, y=, time=}', doc: 'A wanderer died: `cause` is `"thirst"`, `"hunger"`, `"wounds"`, `"drowned"` or `"asphyxiated"`. They may come back to life in the same world.' },
  { name: 'entity:broken', since: '0.14', from: 'kernel', data: '{target=, module=, item=, name=, tags=, x=, y=, place=, who=, chi=, time=}', doc: 'A thing of the world was broken and is gone: `target` the id it had (no entity any more), `module` the module it was of (or `item`, for an item lying there), `name` its name, `tags` those of its manifest (a list); `who` and `chi` only when a wanderer did it.' },
  { name: 'item:taken', since: '0.14', from: 'kernel', data: '{who=, chi=, item=, count=, x=, y=, time=}', doc: 'A wanderer picked up an item, or lifted a thing of the world that can be carried (`item` is then `thing:<module>`).' },
  { name: 'item:dropped', since: '0.14', from: 'kernel', data: '{who=, chi=, item=, count=, target=, on=, x=, y=, time=}', doc: 'A wanderer put down an item, or a thing of the world they carried: `target` is the thing lying there now, `on` the furniture it was put on, when it was.' },
  { name: 'item:used', since: '0.14', from: 'kernel', data: '{who=, chi=, item=, time=}', doc: 'A wanderer used an item from the inventory.' },
  { name: 'item:moved', since: '0.14', from: 'kernel', own: true, data: '{who=, chi=, item=, from=, to=, slot=, bag=, time=}', doc: 'A thing of an item of the module, one with data of its own (`inventory.set_data`), went elsewhere: picked up, put down, given, stored, taken out. `from` and `to` are what had it and what has it now: a body, a container, the thing lying on the ground (then no `slot`). `inventory.data(data.to, data.slot)` reads it there; in a bag `bag` is the place of the bag. A lantern that is lit takes its light from one to the other here.' },
  { name: 'item:given', since: '0.14', from: 'kernel', data: '{who=, chi=, target=, to=, item=, count=, time=}', doc: 'A wanderer gave an item to another: `target` is the body of who received it, `to` who they are.' },
  { name: 'container:opened', since: '0.14', from: 'kernel', data: '{who=, chi=, target=, x=, y=, time=}', doc: 'A wanderer opened a container (`target`).' },
  { name: 'panel:opened', since: '0.14', from: 'kernel', own: true, data: '{who=, chi=, panel=, target=, time=}', doc: 'A wanderer has a panel of the module before them, from its tab or from `ui.open`: `panel` is its id, `target` the thing it was opened from. Write now what it shows in their components.' },
  { name: 'panel:closed', since: '0.14', from: 'kernel', own: true, data: '{who=, chi=, panel=, target=, time=}', doc: 'That panel is before them no more: they closed it or went away, or another took its place. What moves by itself in it (a game) can stop.' },
  { name: 'action:done', since: '0.14', from: 'kernel', data: '{who=, chi=, target=, action=, x=, y=, time=}', doc: 'A wanderer did an action of the menu of a thing: `action` is its id, `target` the thing (gone already, if the action took it away).' },
  { name: 'spell:cast', since: '0.14', from: 'kernel', data: '{who=, chi=, name=, target=, x=, y=, time=}', doc: 'A wanderer cast a spell: `name` is its name in the world, `x`, `y` where it fell, `target` what stood there.' },
  { name: 'place:loaded', since: '0.14', from: 'kernel', data: '{place=, x=, y=, away=, time=}', doc: 'A place has its things and is seen: `place` is its key (as in `on_return`), `x`, `y` its middle tile, `away` the seconds nobody saw it (only when it had been left).' },
  { name: 'place:left', since: '0.14', from: 'kernel', data: '{place=, x=, y=, time=}', doc: 'A place nobody sees any more went away with its things: what stood there is no entity any more.' },
  { name: 'day:phase', since: '0.14', from: 'kernel', data: '{phase=, day=, time=}', spread: true, doc: 'The part of the day changed, or the world opened in it: `phase` is `"morning"`, `"day"`, `"evening"` or `"night"`, `day` counts the days of the world.' },
  { name: 'wanderer:joined', since: '0.14', from: 'kernel', data: '{who=, chi=, time=}', doc: 'A wanderer has a body in the world: at its opening, when they come in, when their body is made again (`who` is the new one).' },
  { name: 'wanderer:left', since: '0.14', from: 'kernel', data: '{chi=, time=}', doc: 'A wanderer left the world: their body is gone.' },
  { name: 'vehicle:boarded', since: '0.14', from: 'kernel', data: '{who=, chi=, target=, time=}', doc: 'A wanderer stepped on the deck of a vehicle (`target`): any of the world, not only yours. A thing that hears it commands only the vehicles of its own module from here: look at `ecs.get(data.target, "module").id` first.' },
  { name: 'vehicle:left', since: '0.14', from: 'kernel', data: '{who=, chi=, target=, time=}', doc: 'A wanderer stepped off the deck of a vehicle (`target`): any of the world, as `vehicle:boarded`.' },
  { name: 'net:arrived', since: '0.14', from: 'kernel', data: '{who=, chi=, x=, y=, on=, time=}', doc: 'A body carried along a net (`world.net_ride`) reached the end of its way; `chi` when it is a wanderer. Or a vehicle sent along a road (`world.net_drive`), said to the module that sent it: `on` when it goes on along another way it has.' },
  { name: 'net:left', since: '0.14', from: 'kernel', data: '{who=, chi=, x=, y=, why=, time=}', doc: 'A body carried along a net got off before the end; `chi` when it is a wanderer. Or a vehicle sent along a road cannot take a way, said to its module: `why` is `"way"` (it does not pass there: it goes to the end of the ways it had before, and stands) or `"taken"` (something or somebody stands where it would begin).' },
  { name: 'net:near', since: '0.14', from: 'kernel', data: '{who=, x=, y=, left=, time=}', doc: 'A vehicle sent along a road (`world.net_drive`) is as near the end of its way as its module asked to hear of (`near`): `left` tiles. Said to that module.' },
  { name: 'net:held', since: '0.14', from: 'kernel', data: '{who=, x=, y=, by=, still=, tied=, time=}', doc: 'A vehicle sent along a road has stood behind something for as long as its `patience` and found no way round it: `by` the body or the vehicle before it, when it is one, `still` the seconds it has stood, `tied` when it and those before it wait for each other. It goes on waiting, and says it again. Said to its module.' },
  { name: 'life:day', since: '0.14', from: 'kernel', data: '{offer=, day=, candidates=, default=, time=}', doc: 'The people\'s calendar computed the unwatched, valid candidates of `day`: `offer` is a single-use token for `world.choose(offer, id|"none")`, `candidates` a list of `{id=, kind=, who=, to=, place=, chunk=, chance=, draw=, pass=}`, `default` the `id` the kernel would choose by itself (omitted when none passes). Leave it unanswered to keep the kernel\'s choice, or ask `council.ask("choose", …)` and answer when `"council:answer"` arrives.' },
  { name: 'ventures:day', since: '0.14', from: 'kernel', data: '{offer=, day=, candidates=, defaults=, time=}', doc: 'The venture rules computed the candidates of `day` on the loaded places: `offer` is a single-use token for `world.choose(offer, ids)`, `candidates` a list of `{id=, kind="house"|"harvest", place=, name=, default=, …}` (`house`: `households`, `houses`, `excess`; `harvest`: `cells`, `season_day`, `year_days`, `in_season`), `defaults` the `id`s the kernel\'s rules would start. Leave it unanswered to start `defaults`.' },
  { name: 'people:fork', since: '0.14', from: 'kernel', data: '{offer=, who=, job=, kind=, item=, day=, phase=, step=, options=, traits=, draw=, time=}', doc: 'An individual hit a fork at work: `offer` is a single-use token for `world.choose(offer, option)`, `options` the feasible options here and now, `traits` their eight axes (`-1..1`), `draw` the kernel\'s deterministic number in `[0, 1)`. The chosen option runs when no model chooses, and is the floor of `npc.decide`/`npc.choose` when one does. Leave it unanswered to keep the kernel\'s seed choice.' },
  { name: 'people:dress', since: '0.14', from: 'kernel', data: '{offer=, who=, job=, wears=, zones=, time=}', doc: 'An individual is being dressed: `offer` is a single-use token for `world.choose(offer, outfit)` where `outfit` is `{head=, torso=, back=}` (or `{}`/`"none"`/`false`), `wears` the garment ids named by the Narrator\'s card, `zones` the world\'s garment ids by zone (`head`, `torso`, `back`; inspect each with `items.def(id)`). Every chosen id must be in `zones[zone]`. Leave it unanswered to keep the kernel\'s choice.' },
  { name: 'timer', since: '0.14', from: 'kernel', own: true, data: '{ticket=, name=, data=, who=, chi=, time=}', doc: 'What the module asked with `world.after` is due: `name` and `data` are what it said there (so `data.data.thing` is the thing it spoke of, by the id it has now: absent when it is gone, or its place is not here, and then there is nothing to do for it). `who` and `chi` when it was asked for a wanderer who acted and is still here: `world.say` reaches them.' },
  { name: 'council:answer', since: '0.14', from: 'kernel', own: true, data: '{ticket=, kind=, ok=, answer=, by=, why=, chi=, time=}', doc: 'The answer to a question the module asked with `council.ask`: `ticket` the one it was given, `kind` the kind of question. `ok` true: `answer` is there (see the kinds), and `by` says who gave it, `"council"` or `"rule"` (the rule of a `choose`). `ok` false: no answer, and `why` is `"off"` (the master turned the questions off), `"absent"` (no Council for it now), `"budget"` (the hour of who pays is spent), `"route"` (your free text could not leave: ask without `about`), `"guard"` (your free text was not of the world), `"wall"` (the answer was not of the world), `"failed"`, or `"lost"` (the world closed before the answer: it is never asked again by itself). `chi` when a wanderer pays. A ticket you do not know: ignore it.' },
] as const satisfies readonly LuaEvent[];

/** An event the kernel says: only these may be raised (`Kernel.happened`), and only these named bare in the `events` of a manifest. */
export type KernelEvent = Extract<(typeof LUA_EVENTS)[number], { from: 'kernel' }>['name'];

export const KERNEL_EVENTS: ReadonlySet<string> = new Set(LUA_EVENTS.filter((e) => e.from === 'kernel').map((e) => e.name));
export const SPREAD_EVENTS: ReadonlySet<string> = new Set((LUA_EVENTS as readonly LuaEvent[]).filter((e) => e.spread).map((e) => e.name));
/** The events only the module they are for hears (`own`): saying one without saying for whom reaches nobody. */
export const OWN_EVENTS: ReadonlySet<string> = new Set((LUA_EVENTS as readonly LuaEvent[]).filter((e) => e.own).map((e) => e.name));

/** How an event of a module is named where one listens to it, and what its own name is made of. */
export const MODULE_EVENT = 'lua:';
const EVENT_NAME_RE = /^[a-z0-9][a-z0-9_.:-]*$/;

/**
 * The events a module listens to as the Engineer said them (`forge.code`, `mechanic.design`): the texts of a list, each once. Whether
 * they are events at all is the validator's to say (`eventErrors`), with the reason back to who wrote them.
 */
export function saidEvents(raw: unknown): string[] {
  return Array.isArray(raw) ? [...new Set(raw.filter((e): e is string => typeof e === 'string').map((e) => e.trim()).filter(Boolean))] : [];
}

/** Whether `name` may be the name of an event of a module (what `bus.emit` is given): simple, within the ceiling. */
export const moduleEventName = (name: string): boolean => name.length <= LUA_LIMITS.events.name.value && EVENT_NAME_RE.test(name);

/**
 * What is wrong with the `events` of a manifest (rule 2): a list of names within the ceiling, each an event of the kernel or `lua:<name>` for
 * what a module says. The reasons go back to who wrote the manifest.
 */
export function eventErrors(events: unknown): string[] {
  if (!Array.isArray(events)) return ['events deve essere una lista di nomi di eventi'];
  const max = LUA_LIMITS.events.subscriptions.value;
  const errors: string[] = [];
  if (events.length > max) errors.push(`events: al più ${max} eventi per modulo (sono ${events.length})`);
  const seen = new Set<string>();
  for (const e of events.slice(0, max)) {
    if (typeof e !== 'string') errors.push('events: ogni voce è il nome di un evento');
    else if (seen.has(e)) errors.push(`events: «${e}» è scritto due volte`);
    else if (e.startsWith(MODULE_EVENT) ? !moduleEventName(e.slice(MODULE_EVENT.length)) : !KERNEL_EVENTS.has(e))
      errors.push(`events: «${e}» non è un evento del kernel (${[...KERNEL_EVENTS].join(', ')}); ciò che dice un modulo con bus.emit("nome") si ascolta come "${MODULE_EVENT}nome"`);
    if (typeof e === 'string') seen.add(e);
  }
  return errors;
}

/** A component the kernel knows: its fields, who writes it, whether `ecs.set` may replace it. */
export interface LuaComponent {
  name: string;
  fields: string;
  /** `kernel`: only the kernel writes it, a module reads it (a copy where the row says so). */
  owner: 'module' | 'kernel';
  /** Whether `ecs.set` replaces it: `no`, never; `others`, on anybody but a wanderer; `yes`. */
  set: 'yes' | 'others' | 'no';
  doc: string;
}

export const LUA_COMPONENTS: readonly LuaComponent[] = [
  { name: 'pos', fields: '{x, y, z}', owner: 'module', set: 'no', doc: 'Where an entity is: change `x` and `y` to move a thing; `z`, the height of the feet, is the kernel\'s. A copy for a vehicle and for what is carried.' },
  { name: 'body', fields: '{r}', owner: 'module', set: 'yes', doc: 'The half-size of a body.' },
  { name: 'needs', fields: '{hunger, thirst, energy, health, mana, oxygen}', owner: 'module', set: 'others', doc: 'From 0 to 100, changeable field by field (`ecs.get(user, "needs")`); `oxygen` only where the world counts the breath, and the kernel writes it.' },
  { name: 'states', fields: 'name → {speed, weight, light, climb, expires}', owner: 'module', set: 'yes', doc: 'The states of the wanderer (on horseback, with a backpack): the kernel applies speed and carrying weight; `climb` the levels a state lets one climb; `expires` 0 until taken off.' },
  { name: 'light', fields: '{radius, lit, color, high, night}', owner: 'module', set: 'yes', doc: '`high`, how many tiles over its floor it hangs (0.9 where it says none); `night: true`, the kernel writes `lit` by itself, at dusk and at dawn.' },
  { name: 'fire', fields: '{radius}', owner: 'module', set: 'yes', doc: '' },
  { name: 'ephemeral', fields: '{expires}', owner: 'module', set: 'yes', doc: 'The entity disappears at that time.' },
  { name: 'shield', fields: '{expires, off}', owner: 'module', set: 'yes', doc: '' },
  { name: 'goal', fields: '{x, y}', owner: 'module', set: 'yes', doc: 'Where an inhabitant goes.' },
  { name: 'activity', fields: '{kind, still}', owner: 'module', set: 'yes', doc: 'What an inhabitant is doing.' },
  { name: 'mind', fields: '{mode, mood}', owner: 'module', set: 'yes', doc: 'How an inhabitant moves (`"wander"`, `"follow"`, `"stay"`) and their mood.' },
  { name: 'job', fields: '{id, phase, day, chunk, tasks, forks, home, square, work, venture, venture_spot, spot}', owner: 'module', set: 'yes', doc: 'The trade of an inhabitant, set by the kernel each phase for `sys.work`.' },
  { name: 'work', fields: '{phase, day, venture, step, reason, fork}', owner: 'module', set: 'yes', doc: 'Where an inhabitant is in the day of their trade.' },
  { name: 'load', fields: 'item → count', owner: 'module', set: 'yes', doc: 'What an inhabitant carries for their work.' },
  { name: 'structure', fields: '{concept, class, size, stage}', owner: 'module', set: 'yes', doc: 'A building as a thing of the world.' },
  { name: 'player', fields: '{facing, load, step}', owner: 'kernel', set: 'others', doc: 'A wanderer.' },
  { name: 'hand', fields: '', owner: 'kernel', set: 'others', doc: 'What a wanderer holds.' },
  { name: 'inventory', fields: '{slots, equipped}', owner: 'kernel', set: 'others', doc: 'What somebody carries: read it with `lib.contents` (a place of `slots` is `{item, count}`, or `nil` when empty), change it with the functions of `inventory`. What one single thing knows of itself is not here: `inventory.data`.' },
  { name: 'slots', fields: '', owner: 'kernel', set: 'others', doc: 'What sits in the panels of a wanderer: read with `ui.slot`.' },
  { name: 'module', fields: '{id}', owner: 'kernel', set: 'no', doc: 'The module an entity is of.' },
  { name: 'chunk', fields: '', owner: 'kernel', set: 'no', doc: 'The place an entity belongs to.' },
  { name: 'carpet', fields: '{strength, rate, active}', owner: 'kernel', set: 'no', doc: 'The carpet.' },
  { name: 'container', fields: '{inv, loot, filled}', owner: 'kernel', set: 'no', doc: 'Made with `world.make_container` or by the `container` of the manifest, opened with `world.open`, shut with `world.lock`, read and filled with the functions of `inventory` (`inventory.list(id)`).' },
  { name: 'vehicle', fields: '{heading, speed, turn, thrust, steer, power, anchored, helm, bumped}', owner: 'kernel', set: 'no', doc: 'A copy: ask with `world.vehicle_set`.' },
  { name: 'carrier', fields: '{by, lx, ly, lz, yaw, leave, trail, seat}', owner: 'kernel', set: 'no', doc: 'What carries an entity and where on it; a copy: ask with `world.carry`. With `seat` it is on a place of `by` (a chair, a bed): `world.posture`.' },
  { name: 'signal', fields: '{x, y, expires}', owner: 'module', set: 'yes', doc: 'A signal at a crossing, as `sys.signals` keeps it: what it says to who goes along `x` (east and west) and along `y` (north and south), `"go"`, `"wait"` (about to change) or `"stop"`, and `expires`, the second of the world it changes at. Who drives reads it on the nearest post: `world.net_spots(x, y, 9, "road.signal")`, `world.nearest(x, y, 9, "signal")`.' },
  { name: 'spot', fields: '{name, about}', owner: 'kernel', set: 'yes', doc: 'A thing that stands along a street: its name and what one reads of it, as the list of the universe says.' },
  { name: 'status', fields: '{text}', owner: 'module', set: 'yes', doc: 'What a thing is doing now, a short line under its name for who looks at it (at most 80 characters, in the language of the world): "green for who goes north", "open until evening".' },
  { name: 'posture', fields: '{kind, up, long, yaw}', owner: 'kernel', set: 'no', doc: 'How a body is when it does not just stand: `kind` is `"sit"`, `"straddle"`, `"drive"` or `"lie"`, `up` how high over the floor what it rests on is; a copy, none for who stands: ask with `world.posture`.' },
  { name: 'fitted', fields: '{of, key, model, name, yaw, hx, hy, z, top}', owner: 'kernel', set: 'no', doc: 'A piece of furniture of an interior.' },
  { name: 'wreck', fields: '{of, vessel, water, sink, left}', owner: 'kernel', set: 'no', doc: 'A wreck; a copy.' },
  { name: 'climb', fields: '', owner: 'kernel', set: 'yes', doc: 'A climb in progress.' },
  { name: 'dive', fields: '{depth, up}', owner: 'kernel', set: 'yes', doc: 'A dive in progress.' },
  { name: 'drift', fields: '{vx, vy}', owner: 'kernel', set: 'yes', doc: 'The way of a thing the wind carries.' },
  { name: 'worksite', fields: '{title, phase, state, missing, team}', owner: 'kernel', set: 'yes', doc: 'The venture nearest to a wanderer, for the worksite panel.' },
];

/** The components `ecs.set` never replaces, and those it does not replace on a wanderer (rule 7: what keeps the universe navigable). */
export const GUARDED_COMPONENTS: ReadonlySet<string> = new Set(LUA_COMPONENTS.filter((c) => c.set === 'no').map((c) => c.name));
export const WANDERER_COMPONENTS: ReadonlySet<string> = new Set(LUA_COMPONENTS.filter((c) => c.set === 'others').map((c) => c.name));

/** Who applies an effect of the closed set: the seed's `core.effects` in Lua, or the kernel. A type without its row does not compile. */
export const EFFECTS = {
  message: { by: 'core.effects', doc: 'a sentence' },
  needs: { by: 'core.effects', doc: 'hunger, thirst, energy, health, oxygen of who acts' },
  create_item: { by: 'core.effects', doc: 'items appear' },
  consume: { by: 'core.effects', doc: 'items leave the bag' },
  destroy: { by: 'core.effects', doc: 'the target is gone' },
  open: { by: 'core.effects', doc: 'the container of the target opens' },
  container: { by: 'core.effects', doc: 'the target becomes a container' },
  terrain: { by: 'core.effects', doc: 'tiles change code' },
  relief: { by: 'kernel', doc: 'the ground is dug or raised' },
  fire: { by: 'core.effects', doc: 'a fire for a while' },
  light: { by: 'core.effects', doc: 'a light for a while' },
  shield: { by: 'core.effects', doc: 'a shield for a while' },
  push: { by: 'core.effects', doc: 'the target is pushed away' },
  summon: { by: 'core.effects', doc: 'an entity of a module appears' },
  bond: { by: 'kernel', doc: 'what someone becomes to the wanderer' },
  memory: { by: 'kernel', doc: 'what someone will remember' },
  birth: { by: 'kernel', doc: 'a birth' },
  state: { by: 'core.effects', doc: 'a state of the wanderer' },
  remove_state: { by: 'core.effects', doc: 'a state taken off' },
  carry: { by: 'kernel', doc: 'the wanderer goes with what they act on' },
  posture: { by: 'kernel', doc: 'the wanderer sits, lies, rides or gets up, on what they act on' },
  venture: { by: 'kernel', doc: 'a work of many starts, stops or resumes' },
} as const satisfies Record<EffectType, { by: 'core.effects' | 'kernel'; doc: string }>;

// ---------------------------------------------------------------------------------------------------------------- 2. The manifest

/** Who writes a field of a manifest: a task of the census, the kernel when it assembles or repairs, the author of a seed or a master by hand. */
export type FieldWriter = 'kernel' | 'author' | (string & {});

export interface ManifestField {
  /** The kinds of module that have it. */
  kinds: string;
  /** Who checks it (rule 2), by the name of the function; empty when only its type is read. */
  checks: string;
  writes: readonly FieldWriter[];
  /** One line of what it is, in English. */
  doc: string;
  /** Why no task of the Council writes it, when the seed uses it and none does. */
  why?: string;
}

/** The name of a bundle (T788, ADR-0447), as the manifests of its modules say it (`bundle`): the name of its system without the family. */
export const BUNDLE_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;

/** Every field of `Manifest`: a field without its row does not compile, nor a row for a field the type does not have. */
export const MANIFEST_FIELDS = {
  id: { kinds: 'all', checks: 'parseManifest', writes: ['kernel'], doc: 'The id of the module: its family, a dot, its name (`npc.fabbro`). The kernel makes it from the name a task gave.' },
  name: { kinds: 'all', checks: 'parseManifest', writes: ['forge.concept', 'mechanic.design', 'genesis.nets', 'library.net', 'net.design', 'kernel'], doc: 'Its name, in the language of the world.' },
  kind: { kinds: 'all', checks: 'parseManifest', writes: ['kernel'], doc: '`system | entity | item | player | generator | data | library`; a `library` is Lua without the world, functions other modules call.' },
  version: { kinds: 'all', checks: '', writes: ['kernel'], doc: 'A text nobody reads yet.' },
  description: { kinds: 'all', checks: '', writes: ['forge.concept', 'mechanic.design', 'kernel'], doc: 'What it is, in the language of the world, for the Council: of a thing or somebody nobody reads it in the world (`glance`).' },
  glance: { kinds: 'entity, item, player', checks: 'glanceFault, mendGlance', writes: ['forge.concept', 'mechanic.design', 'library.glance', 'author'], doc: 'What one sees of it in passing: one or two short sentences, at most 240 characters, the text of the label and of the bag. Not its past nor how it is used, no word of how it is drawn. Unsaid, the first sentence of the description.' },
  logic: { kinds: 'all', checks: 'validateForged', writes: ['kernel'], doc: 'The file of its Lua beside the manifest; the code itself is `forge.code`, `mechanic.design` or `forge.fix`.' },
  uses: { kinds: 'system, entity, item, player, generator, data', checks: 'usesErrors, validateForged', writes: ['kernel', 'author'], doc: 'The libraries its code calls, at most 8 ids (`["lib.text"]`): each is `lib.<name>` in its code, read only and a copy of its own. The kernel writes it when the code of the Council calls one; a library that came in a bundle is for the modules of that bundle.' },
  exports: { kinds: 'library', checks: 'libraryErrors, validateForged', writes: ['mechanic.design', 'author'], doc: 'The functions a library gives, at most 24: `name`, `args`, `returns`, `doc` (English), the same its code has; the Engineer reads them beside the request.' },
  order: { kinds: 'system', checks: '', writes: ['kernel', 'author'], doc: 'Systems run in ascending order each tick.' },
  events: { kinds: 'system, entity, item, player, data', checks: 'eventErrors', writes: ['forge.code', 'mechanic.design', 'author'], doc: 'The events its `on_event` listens to, at most 32: events of the kernel by their name, those of the modules as `lua:<name>`.' },
  appearance: { kinds: 'entity, item, player', checks: 'parseManifest', writes: ['forge.concept', 'genesis.style', 'kernel'], doc: '`glyph`, `color`, `look`, `model`, `class` (including `railcar` on rails, `landcraft` on wheels), `size`.' },
  physics: { kinds: 'entity, item, player', checks: 'parseManifest', writes: ['forge.physics', 'kernel'], doc: '`solid` (never of who walks by itself, a `persona` or a `wander`: it stops nobody, whatever it says), `radius` (of a person at most that of the wanderer), `pushable`, `mass`, `friction`, `speed`, `drift` (0-1, how the wind carries it).' },
  components: { kinds: 'entity, item, player, system', checks: '', writes: ['forge.code', 'kernel'], doc: 'The components an entity of the module is born with.' },
  singleton: { kinds: 'system', checks: '', writes: ['author'], doc: 'The components of the one entity the kernel makes at boot (the carpet).', why: 'only the modules the kernel calls by name have one' },
  persist: { kinds: 'system, player', checks: '', writes: ['author'], doc: '"component.field" entries kept across a rollback.', why: 'what lasts for a generated module is its store (`world.store_set`): the rollback of the seed\'s own state is not the Council\'s to say' },
  interaction: { kinds: 'entity', checks: 'parseManifest', writes: ['forge.concept'], doc: '`talk | read | lua`.' },
  spawn: { kinds: 'entity', checks: 'parseManifest', writes: ['forge.concept'], doc: 'Where and how often it appears in the places.' },
  unique: { kinds: 'entity', checks: '', writes: ['forge.concept'], doc: 'At most one in the loaded world.' },
  takeable: { kinds: 'entity', checks: 'parseManifest', writes: ['forge.concept', 'kernel'], doc: 'A thing one takes and puts down elsewhere.' },
  vehicle: { kinds: 'entity', checks: 'vehicleSpecErrors', writes: ['forge.concept', 'forge.physics', 'kernel'], doc: '`medium` (`water | land | void | rail`), `speed`, `accel`, `turn`, `draught`, `sail`, `toughness`, `sink`; on land `kind` (`bicycle | motorbike | handcart | cart | carriage | car | van | bus`), which says how large it is and how who drives it is on it.' },
  ladder: { kinds: 'entity', checks: 'ladderErrors', writes: ['author'], doc: 'A rung ladder: `true` or `{ reach }`.', why: 'the kernel leans it on a face of the terrain: a thing of the seed, one kind is enough' },
  persona: { kinds: 'entity', checks: 'parseManifest', writes: ['forge.concept'], doc: 'The character sheet of an inhabitant.' },
  inventory: { kinds: 'entity', checks: '', writes: ['forge.concept', 'content.define'], doc: 'The ids of the items an inhabitant carries.' },
  item: { kinds: 'item', checks: 'parseManifest', writes: ['forge.physics', 'forge.concept'], doc: 'How it stands in a bag: `stackable`, `max_stack`, `weight`, `equippable`.' },
  context: { kinds: 'entity, item', checks: '', writes: ['forge.concept'], doc: 'Where and when it belongs in the world.' },
  lore: { kinds: 'entity, item', checks: '', writes: ['forge.concept'], doc: 'Its story.' },
  tags: { kinds: 'entity, item', checks: '', writes: ['forge.concept'], doc: 'Free tags.' },
  role: { kinds: 'entity', checks: 'voiceErrors', writes: ['kernel', 'author'], doc: 'What the thing does, on a closed axis; with `weight`, how often the composer draws it.' },
  weight: { kinds: 'entity', checks: 'voiceErrors', writes: ['kernel', 'author'], doc: 'Its weight among the things of its role (0-10).' },
  spot: { kinds: 'entity', checks: 'spotNamesErrors', writes: ['author'], doc: 'The spots it is made for: of the nets (`road.lamp`), of the halls under the ground (`delve.torch`), of a race (`race.runner`).', why: 'the furniture of the nets is the seed\'s; a kind of net of the Council names the spots, not the things' },
  drops: { kinds: 'entity', checks: '', writes: ['author'], doc: 'The items it leaves when an item action destroys it.', why: 'a generated thing leaves what its code says' },
  origin: { kinds: 'all', checks: '', writes: ['kernel'], doc: 'Who made it: `genesi | agente | cartografo | combinazione | disco`, a task, `esempio` in the seed.' },
  bundle: { kinds: 'system, entity, item, data, library', checks: 'parseManifest', writes: ['kernel'], doc: 'The bundle it was written in (`mechanic.design`): the modules that say the same name entered in one commit and are withdrawn together.' },
  tiles: { kinds: 'generator', checks: 'parseManifest, terrainErrors', writes: ['genesis.terrain', 'genesis.physics', 'genesis.cover', 'cartographer.environment', 'terrain.cover', 'physics.reshape', 'action.judge'], doc: 'The terrains: code → `id`, `name`, `color`, `solid`, `layer`, `speed`, `cross`, `depth`, `cover`, `grain`, `inset`, `align`, `cut`, `windborne`, `actions`…' },
  strata: { kinds: 'generator', checks: 'strataErrors', writes: ['genesis.strata'], doc: 'The terrains under the ground.' },
  roof: { kinds: 'generator', checks: '', writes: ['genesis.terrain'], doc: 'The colour of the roofs.' },
  commonHouse: { kinds: 'generator', checks: '', writes: ['genesis.style'], doc: 'What the common houses of this world are like.' },
  coverByName: { kinds: 'generator', checks: 'parseManifest', writes: ['kernel', 'author'], doc: 'The master\'s switch: no cover from the name of a terrain.' },
  fragments: { kinds: 'data', checks: 'parseManifest', writes: ['author'], doc: 'The lines of runes found in the ground.', why: 'the canon of the runes is the kernel\'s language: the Council invents runes of magic (`rune.invent`), not lines of code' },
  items: { kinds: 'data', checks: 'validateItems', writes: ['content.items', 'content.physics', 'content.define', 'library.renameItems', 'kernel'], doc: 'A pack of items.' },
  currency: { kinds: 'data (`world.currency`, or a pack of items)', checks: 'currencyErrors', writes: ['content.items', 'library.currency', 'author'], doc: 'The money of the universe, one for all of it: `unit` (its name after a number) and `one` (of a single one), `coins` (at most 8: `item` and how many units it is worth, `value`; every value a multiple of the smallest); or `barter: true` and nothing else. The Narrator writes it at the Genesis with the things of the world; the seed\'s stands beside its items.' },
  recipes: { kinds: 'data', checks: '', writes: ['content.recipes', 'content.define', 'craft.free', 'craft.judge'], doc: 'The recipes.' },
  loot: { kinds: 'data', checks: '', writes: ['content.recipes', 'rune.invent'], doc: 'The loot tables.' },
  layouts: { kinds: 'data', checks: 'validateEnvironment', writes: ['genesis.layouts', 'genesis.strata', 'cartographer.environment', 'environment.recut'], doc: 'The environments: each its program and, where it has them, `strata`, `street`, `biome`, `band`, `grid`, `air`, `role` (it is one great work, whole: `defense` a castle; the complexes build it once in its land, where a quarter has that role); in the seed `setting`, the settings it is for: a Genesis of another world does not take it.' },
  stamps: { kinds: 'data', checks: 'stampsErrors', writes: ['author', 'genesis.layouts', 'cartographer.environment'], doc: 'The stamp shapes of the environments, a letter a role: fixed grids (`rows`), parametric houses (`house`), with the earlier generations (`at20`, `at16`) read from the bundled seed, or a drawing that follows the land of its place (`program`, the lines of a MarkovJunior program; `dug`, what one walks of it is dug in the rock; `least`, the box it has where the land is open). Of these the Cartographer writes `rows` only; a program is written by the author.' },
  themes: { kinds: 'data (`world.settings`)', checks: 'themesErrors', writes: ['author'], doc: 'The themes of the Genesis by id: `name`, `text` (its lines), `nature`, `hydro`. The first is the seed\'s own.', why: 'the kernel reads them from the seed it is made of, before a universe exists; the theme of a world is its `prompts/theme.md`' },
  timeless: { kinds: 'data (`world.settings`)', checks: 'timelessErrors', writes: ['author'], doc: 'The environments of the seed that belong to no age.', why: 'only a Genesis reads them, from the seed the kernel is made of' },
  rides: { kinds: 'data (`world.settings`)', checks: 'ridesErrors', writes: ['genesis.style', 'library.props', 'author'], doc: 'What the people of a setting ride, by the id of its theme (`own`: a theme written by hand), the most common first: `key`, `medium`, `request` (what the Forge is asked), `words` (whole words and stems by language that recognise one by its name), `line` (`true` for the one that carries people along the main roads by the hour, at most one). The Artist writes those of its universe, whole.' },
  props: { kinds: 'data (`world.settings`)', checks: 'propsByThemeErrors', writes: ['author'], doc: 'The outdoor things a universe\'s own list starts from, by the id of its theme (`own`: a theme written by hand). A thing, here as in `world/props.json`: `key`, `name` and `description` (the language of the world), `look` (the Sculptor\'s), `class`, `places` (`roof`, `yard`, `garden`, `lane`, `street`), `tiles` (`[width, depth, height]`, never made smaller), `weight` (1-5), `tall`, `light`.', why: 'a universe has its own list, `world/props.json`, which the Artist writes at the Genesis (`genesis.style`) and after (`library.props`); this is the example in the request, and what a world without one has' },
  ornaments: { kinds: 'data (`world.settings`)', checks: 'ornamentsByThemeErrors', writes: ['author'], doc: 'The signs of the houses a universe\'s own list starts from, by the id of its theme (`own`: a theme written by hand). A sign, here as in `world/ornaments.json`: `key`, `name` (the language of the world), `look` (the Sculptor\'s, with its size), `places` (`roof`, `front`, `wall`, `corner`, `foot`), `on` (`dwelling`, `public`), `weight` (1-5), `large` (only from the Large size up), `part` (the part of the library that makes it).', why: 'a universe has its own list, `world/ornaments.json`, which the Artist writes at the Genesis (`genesis.style`) and after (`library.props`); this is the example in the request, and what a world without one has' },
  landcraft: { kinds: 'data (`world.settings`)', checks: 'landcraftSaidErrors', writes: ['author'], doc: 'The kinds of what goes by land (`vehicle.kind`): `words` (whole words and stems by language, by which the name of a vehicle says its kind) and `model`, the one of the library it wears until the Sculptor has made its own.', why: 'the kinds are measures of the kernel, a closed list; which words a world has for them is for its author to say, and a vehicle of the Council says its kind itself (`forge.concept`)' },
  furniture: { kinds: 'data (`world.settings`)', checks: 'furnitureErrors', writes: ['genesis.style', 'library.props', 'author'], doc: 'The kinds of furniture by key, the most needed first: `uses`, `essential`, `home`, `used`, `once` (one of it in a room), `request` (without it, only recognised), `seat` (what a body does on it, what it is for first: `sit`, `lie`), `words`. The Artist writes those of its universe, whole.' },
  rooms: { kinds: 'data (`world.settings`)', checks: 'roomsErrors', writes: ['genesis.style', 'library.props', 'author'], doc: 'What a function of a room (`use`) or a zone (`zone`) of a complex takes: `things` (kinds of `furniture`, or words; one said twice is drawn twice as often), `count`. It is what the kernel puts where the Scenografo has not (`interior.design`); the Artist writes those of its universe with its furniture, whole.' },
  whole: { kinds: 'data (`world.settings`)', checks: 'wholeErrors', writes: ['genesis.style', 'library.props', 'author'], doc: 'Which of `rides`, `furniture`, `rooms` are this universe\'s own list, whole: nothing of the seed\'s is added to them, neither when they are read nor when the universe is opened. Without it a copy is read over the seed\'s, entry by entry.' },
  distributions: { kinds: 'data', checks: 'distributionsErrors', writes: ['genesis.distributions', 'library.region'], doc: 'The weights of the roles of a region.' },
  commons: { kinds: 'data', checks: 'distributionsErrors', writes: ['genesis.distributions', 'library.region'], doc: 'The commons: the free environments outside the regions.' },
  bricks: { kinds: 'data', checks: 'brickSetErrors', writes: ['author', 'set.brick'], doc: 'A structural set: the bricks a complex is woven of, each its program in `bricks/`; its `roles` are letters of a massing: beside the rooms, the core and the open ground, a stair that winds in one bay (`i` on the ground, `I` above, `W` its top) and the passage of a gate through a building (`p`, `o` over it).' },
  under: { kinds: 'data', checks: 'underSetErrors', writes: ['author'], doc: 'The structural set of the underground beside it; bricks with the tag `cell` (the cells of a dungeon) only under a typology whose `cellar` asks them.', why: 'the Architect writes the underground of a massing (`genesis.under`), inside the set the author gave' },
  massings: { kinds: 'data', checks: 'complexErrors, proveMassing, proveWorkSteps', writes: ['author', 'genesis.massing', 'genesis.under', 'massing.write', 'genesis.works', 'library.work'], doc: 'The massings of the complexes, each its program in `massings/`. Those of a great work also: `landmark` (what the houses of its universe are not: its own premises in place of those of the module), `typologies` (the ids its symbols name), `wings` (a typology → the one whose building it is a part of), `props` (`bare` the share of the places outdoors left empty, `most` how many of the same thing).' },
  typologies: { kinds: 'data', checks: 'complexErrors, proveTypology', writes: ['author', 'typology.forms', 'typology.palette', 'typology.plan', 'genesis.works', 'library.work'], doc: 'What a building chooses once, before the wave: its forms, its palette, the functions and the `plan` of its storeys (`ground`, `first`, `upper`, `top`). For what encloses and defends, in a great work: `walk` (its terraces are one way, from stair to stair), `entry` (`court`: one enters from inside the gate), `parapet` (`merlons`), `relief` (voxels its walls stand out), `window` `slit`, `cellar` (the tag of the bricks under it).' },
  premises: { kinds: 'data', checks: 'complexErrors', writes: ['author'], doc: 'What every massing of the module keeps.', why: 'the premises are the author\'s: the Council writes within them (ADR-0301)' },
  underPremises: { kinds: 'data', checks: 'complexErrors', writes: ['author'], doc: 'The networks the undergrounds may dig.', why: 'the premises are the author\'s: the Council writes within them (ADR-0317)' },
  units: { kinds: 'data', checks: 'planErrors, delveModuleErrors', writes: ['author', 'typology.plan', 'genesis.delves', 'library.delve', 'genesis.works', 'library.work'], doc: 'The kinds of unit of the plans.' },
  plans: { kinds: 'data', checks: 'planErrors, provePlan, judgeDelve, proveWorkSteps', writes: ['author', 'typology.plan', 'genesis.delves', 'library.delve', 'genesis.works', 'library.work'], doc: 'The programs of the storeys, in `plans/`.' },
  quarters: { kinds: 'data', checks: 'quartersErrors, proveWorkSteps', writes: ['author', 'region.quarter', 'genesis.works', 'library.work'], doc: 'The quarters of the regions: the weights of the massings, of the typologies and of the variants. One with a `role` is no quarter of houses: the great work of a land that asks that role (an environment that says it, a distribution led by it), once in it; `beside`, it stands beside what that land draws, not in its place; `land`, no promise of that role is one.' },
  workPremises: { kinds: 'data', checks: 'complexErrors', writes: ['author'], doc: 'The roles a land of this setting may ask a great work of: `role`, `about` (what such a work is, for the Architect), `beside` and `land` as its quarter will say them.', why: 'the premises are the author\'s: the Council writes within them (ADR-0462)' },
  jobs: { kinds: 'data', checks: 'validateJobProgram', writes: ['author', 'job.program'], doc: 'The trades: the program of a day, or another name of one.' },
  net: { kinds: 'data', checks: 'netErrors, proveNet', writes: ['genesis.nets', 'library.net', 'net.design', 'kernel'], doc: 'A kind of net of the world. `service`: the trains of a line of rails between the wards, on the ground or in the galleries under it (`under`, `deep`: there it says its `station` too): one every `every` seconds, `cars`, `stop`; `ride` names what runs there, `vehicle`/`coach` its modules.' },
  netPremises: { kinds: 'data', checks: 'netPremisesFieldErrors', writes: ['author'], doc: 'What the nets of every setting keep.', why: 'the premises are the author\'s: the Council writes within them (ADR-0398)' },
  precincts: { kinds: 'data', checks: 'precinctErrors, provePrecinct, judgePrecinct', writes: ['genesis.precincts', 'library.precinct', 'author'], doc: 'The precincts of the library: the large and special buildings of a setting. The Council\'s is a module `precinct.<name>` with one voice; `service` says what runs on a ring, for the module of the seed that runs it (`world.precincts`).' },
  precinctPremises: { kinds: 'data (`world.precincts`)', checks: 'precinctPremisesErrors', writes: ['author'], doc: 'By setting, the kinds of precinct its worlds bear and how many of its own a world has (`own`): of a kind `key`, `names` (the words a region says it with), `about`, `like` (a voice of the seed), `service`.', why: 'the premises are the author\'s: the Council writes within them (ADR-0454)' },
  delves: { kinds: 'data', checks: 'delveModuleErrors, judgeDelve', writes: ['genesis.delves', 'library.delve', 'author'], doc: 'The delves of the library: the mines and the dungeons of a setting. The Council\'s is a module `delve.<name>` with one voice, its kinds of unit and the program of its floors.' },
  delvePremises: { kinds: 'data (`world.delves`)', checks: 'delvePremisesErrors', writes: ['author'], doc: 'By setting, the kinds of delve its worlds bear, as `precinctPremises`.', why: 'the premises are the author\'s: the Council writes within them (ADR-0454)' },
  society: { kinds: 'data', checks: 'societyErrors', writes: ['author'], doc: 'The tables of the people of the world: words by language, life constants, house phases and roles, fork defaults and leanings, default routines.', why: 'the base module of the seed gives the tables of the society per language (ADR-0425); the Council writes the people and their trades, not the tables' },
  aim: { kinds: 'system, entity, item', checks: 'parseManifest', writes: ['kernel', 'author'], doc: '`true`: the module reads where a wanderer points (`input.aim`), who has it in hand, before one of its panels or at its helm says it to the server. The kernel writes it when the code reads it.' },
  ui: { kinds: 'system, entity, item', checks: 'cleanPanel, panelErrors', writes: ['mechanic.design', 'forge.code', 'author'], doc: 'The panels of the module, one or a list of at most 4: `id`, `title`, `description`, `elements` (at most 24, of the kinds of the panels), `tab` (`false`: a system\'s that is no tab of the inventory).' },
  runes: { kinds: 'data', checks: 'validateNewRune', writes: ['rune.invent'], doc: 'The runes of magic, by token.' },
  spells: { kinds: 'data', checks: 'validateEffects', writes: ['spell.name'], doc: 'The incantations, by sequence of tokens.' },
  container: { kinds: 'entity', checks: 'parseManifest', writes: ['forge.concept', 'kernel'], doc: '`size` and `loot`: filled the first time it is opened.' },
  actions: { kinds: 'entity', checks: 'parseManifest, validateEffects', writes: ['forge.concept', 'action.judge'], doc: 'What one can do to it from the menu: `id`, `label`, `requires`, `effects`.' },
  cases: { kinds: 'system', checks: 'cleanCases', writes: ['mechanic.design'], doc: 'The cases of a system: small scenes the bench runs with the real code.' },
} as const satisfies Record<keyof Required<Manifest>, ManifestField>;

// ------------------------------------------------------------------------------------------------ 2b. The texts, and who reads them

/** The four texts the world has of something (T838, ADR-0458), each with its reader: only `glance` is shown for what a thing is. */
export const WORLD_TEXTS = {
  look: { reader: 'the Sculptor and the Artist', shown: 'never', doc: 'How it is made: shape, proportions, materials, colours.' },
  story: { reader: 'whoever speaks, and «Esamina»', shown: 'when one finds it out', doc: 'What happened to it, what is told of it.' },
  description: { reader: 'the Council', shown: 'never', doc: 'What it is and what it is for.' },
  glance: { reader: 'whoever passes by', shown: 'the label, the bag, the line under the name of a place', doc: 'What the eye catches: one or two short sentences.' },
} as const;
export type WorldText = keyof typeof WORLD_TEXTS;

/** What has those texts: where they are kept, the field of each (none: it has none), who writes its glance. */
export interface TextSubject {
  file: string;
  fields: Partial<Record<WorldText, string>>;
  writes: readonly FieldWriter[];
}

export const TEXT_SUBJECTS: Readonly<Record<string, TextSubject>> = {
  'an individual': { file: 'world/people.json', fields: { look: 'look', story: 'story', description: 'persona', glance: 'glance' }, writes: ['npc.individuate', 'genesis.people', 'library.people', 'library.glance'] },
  'a kind of inhabitant': { file: 'modules/npc.*/manifest.json', fields: { look: 'appearance.look', story: 'lore', description: 'description', glance: 'glance' }, writes: ['forge.concept', 'library.glance', 'author'] },
  'a thing': { file: 'modules/obj.*/manifest.json', fields: { look: 'appearance.look', story: 'lore', description: 'description', glance: 'glance' }, writes: ['forge.concept', 'mechanic.design', 'library.glance', 'author'] },
  'an item': { file: 'modules/items.*/manifest.json', fields: { look: 'look', description: 'description', glance: 'glance' }, writes: ['content.items', 'content.define', 'library.renameItems', 'library.glance', 'author'] },
  'a region': { file: 'world/atlas.json', fields: { description: 'description', glance: 'glance' }, writes: ['genesis.atlas', 'library.region', 'cartographer.environment', 'library.glance'] },
  'an environment': { file: 'modules/world.layouts/manifest.json', fields: { description: 'description', glance: 'glance' }, writes: ['genesis.layouts', 'cartographer.environment', 'library.glance'] },
  // Its description was written for whoever passes by from the start (ADR-0450), and its look apart, in English.
  'an outdoor thing': { file: 'world/props.json', fields: { look: 'look', glance: 'description' }, writes: ['genesis.style', 'library.props', 'author'] },
};

// ---------------------------------------------------------------------------------------------------------------- 3. MarkovJunior

export interface MjTag {
  /** What reads it: a node of a program, what stands beside the program, a tileset, a sound. */
  kind: 'node' | 'rule' | 'aside' | 'tileset' | 'sound';
  /** The prompts of the seed that teach it (under `prompts/agents/`); empty with `reserved`. */
  taught: readonly string[];
  /** Why no prompt teaches it. */
  reserved?: string;
}

const TILESETS = 'the Council uses the tilesets of `models/` (`<wfc tileset>`), it writes none';

/** Every tag the parser of the game reads (src/mj/model.ts): taught by a prompt, or reserved with its reason. */
export const MJ_TAGS: Readonly<Record<string, MjTag>> = {
  sequence: { kind: 'node', taught: ['sculptor.md', 'musician.md', 'sculptor/plan.md'] },
  markov: { kind: 'node', taught: ['sculptor.md', 'musician.md'] },
  one: { kind: 'node', taught: ['sculptor.md', 'musician.md', 'sculptor/plan.md'] },
  all: { kind: 'node', taught: ['sculptor.md', 'musician.md', 'sculptor/plan.md'] },
  prl: { kind: 'node', taught: ['sculptor.md', 'musician.md'] },
  convolution: { kind: 'node', taught: ['sculptor.md'] },
  path: { kind: 'node', taught: ['sculptor.md', 'sculptor/landscaper.md'] },
  map: { kind: 'node', taught: ['sculptor.md', 'sculptor/architect.md'] },
  wfc: { kind: 'node', taught: ['sculptor.md', 'sculptor/architect.md'] },
  convchain: { kind: 'node', taught: ['sculptor.md', 'sculptor/architect.md'] },
  pieces: { kind: 'node', taught: ['sculptor/architect.md'] },
  import: { kind: 'node', taught: ['sculptor.md', 'sculptor/architect.md'] },
  box: { kind: 'node', taught: ['sculptor.md'] },
  ellipsoid: { kind: 'node', taught: ['sculptor.md', 'sculptor/landscaper.md'] },
  cylinder: { kind: 'node', taught: ['sculptor.md'] },
  cone: { kind: 'node', taught: ['sculptor.md', 'sculptor/landscaper.md'] },
  line: { kind: 'node', taught: ['sculptor.md', 'musician.md'] },
  rule: { kind: 'rule', taught: ['sculptor.md', 'musician.md', 'sculptor/plan.md'] },
  in: { kind: 'rule', taught: ['sculptor.md'] },
  out: { kind: 'rule', taught: ['sculptor.md'] },
  field: { kind: 'rule', taught: ['sculptor.md', 'sculptor/architect.md'] },
  observe: { kind: 'rule', taught: ['sculptor.md'] },
  sample: { kind: 'rule', taught: ['sculptor/architect.md'] },
  union: { kind: 'aside', taught: ['sculptor.md', 'sculptor/plan.md'] },
  color: { kind: 'aside', taught: ['sculptor.md', 'musician.md'] },
  animation: { kind: 'aside', taught: ['sculptor.md'] },
  action: { kind: 'aside', taught: ['sculptor.md', 'sculptor/joiner.md'] },
  worn: { kind: 'aside', taught: ['sculptor/tailor.md'] },
  sound: { kind: 'sound', taught: ['musician.md'] },
  tileset: { kind: 'tileset', taught: [], reserved: TILESETS },
  tiles: { kind: 'tileset', taught: [], reserved: TILESETS },
  tile: { kind: 'tileset', taught: [], reserved: TILESETS },
  neighbors: { kind: 'tileset', taught: [], reserved: TILESETS },
  neighbor: { kind: 'tileset', taught: [], reserved: TILESETS },
};

/** An area a model marks with a letter of its palette (`<color symbol="C" area="seat" …/>`) and the kernel reads. */
export interface ModelArea {
  since: string;
  /** What models may have it. */
  of: string;
  doc: string;
  /** The prompts of the seed that teach it (under `prompts/agents/`). */
  taught: readonly string[];
}

/**
 * The areas the kernel reads of a model (T440, T448, T832): where somebody goes on it. The other names of an area are the author's own (a stable, a hall): the
 * furniture and the animals of a building go by them.
 */
export const MODEL_AREAS: Readonly<Record<string, ModelArea>> = {
  helm: { since: '0.10', of: 'a vehicle', doc: 'Where one stands to hold the helm: the wheel, the levers; on land the bar, the wheel or the reins of who drives, the handles of what one pushes.', taught: ['sculptor/coachbuilder.md'] },
  boarding: { since: '0.10', of: 'a vehicle', doc: 'Where one climbs aboard: the ladder, the platform, the hatch.', taught: ['sculptor/coachbuilder.md'] },
  hold: { since: '0.10', of: 'a vehicle', doc: 'Where what it carries is kept.', taught: ['sculptor/coachbuilder.md'] },
  seat: { since: '0.14', of: 'furniture, a vehicle, a thing', doc: 'The cushion one sits on, one body for every two thirds of a tile of it; what rises behind it is its back.', taught: ['sculptor/joiner.md', 'sculptor/coachbuilder.md'] },
  bed: { since: '0.14', of: 'furniture, a vehicle, a thing', doc: 'The mattress one lies on; the head is where it is lighter (the pillow) or where something rises (the headboard).', taught: ['sculptor/joiner.md', 'sculptor/coachbuilder.md'] },
  saddle: { since: '0.14', of: 'a vehicle, a thing', doc: 'What one is astride of, looking at the bow.', taught: ['sculptor/coachbuilder.md'] },
  driver: { since: '0.14', of: 'a vehicle', doc: 'The seat of who holds the controls, looking at the bow.', taught: ['sculptor/coachbuilder.md'] },
};

// ---------------------------------------------------------------------------------------------------------------- what is made of it

/** The Lua API as the validator reads it: generated code may only call these. */
export function luaApi(): Record<LuaTable, string[]> {
  const out = Object.fromEntries(LUA_TABLES.map((t) => [t, [] as string[]])) as Record<LuaTable, string[]>;
  for (const p of LUA_PRIMITIVES) {
    const [table, fn] = p.name.split('.') as [LuaTable, string];
    out[table].push(fn);
  }
  return out;
}

/** The title that opens the reference of the API in the Engineer's role: a universe that wrote its own prompt gets it all the same. */
export const REFERENCE_TITLE = '## The API of the kernel';

const call = (p: Pick<LuaPrimitive, 'name' | 'args'>): string => `\`${p.name}(${p.args})\``;
const line = (head: string, returns: string, doc: string, limits?: string): string => `- ${head}${returns ? ` → ${returns}` : ''}${doc || limits ? `: ${[doc, limits ? `Limit: ${limits}.` : ''].filter(Boolean).join(' ')}` : ''}`;

/** How a field of a question is written in the reference: its type, what it may be, what it says. */
function askField(name: string, f: LuaAskField): string {
  const kind = f.type === 'text' ? `a text of your own, at most ${f.max} characters` : f.type === 'enum' ? (f.of ?? []).map((v) => `\`"${v}"\``).join(', ') : f.type === 'ref' ? 'a reference' : f.type === 'key' ? 'a key of `options`' : 'a table';
  return `\`${name}\`${f.required ? '' : ' (optional)'}, ${kind}: ${f.doc}`;
}

/** The kinds of question of `council.ask` for the Engineer, made from `LUA_ASKS`: each with its fields, what comes back, and what holds for all. */
export function askReference(): string[] {
  const L = LUA_LIMITS.council;
  const kinds = Object.entries(LUA_ASKS) as Array<[AskKind, LuaAsk]>;
  // A field that is the same in more than one kind is said once, after them: the reference goes with every call of the Engineer.
  const same = new Map<string, number>();
  for (const [, a] of kinds) for (const [n, f] of Object.entries(a.fields)) same.set(`${n}\n${JSON.stringify(f)}`, (same.get(`${n}\n${JSON.stringify(f)}`) ?? 0) + 1);
  const shared = (n: string, f: LuaAskField): boolean => (same.get(`${n}\n${JSON.stringify(f)}`) ?? 0) > 1;
  const out = ['The kinds of question:'];
  const common = new Map<string, LuaAskField>();
  for (const [kind, a] of kinds) {
    const own = Object.entries(a.fields).filter(([n, f]) => !shared(n, f));
    for (const [n, f] of Object.entries(a.fields)) if (shared(n, f)) common.set(n, f);
    out.push(`- \`council.ask("${kind}", {${Object.keys(a.fields).map((f) => `${f}=`).join(', ')}})\` → \`answer\` is ${a.answer}. ${a.doc} ${own.map(([n, f]) => askField(n, f)).join('; ')}.`);
  }
  if (common.size) out.push(`The fields more than one kind has, the same in each: ${[...common].map(([n, f]) => askField(n, f)).join('; ')}.`);
  out.push(
    `A reference (\`who\`, \`to\`, \`on\`, \`by\`) names something the world has: the kernel looks it up and tells the Council what it is, so you never describe it. A text of your own (\`question\`, the options, \`about\`) is treated as words a wanderer may have written: it is checked, and it leaves only where nothing of it is kept. Where that way is not there a \`choose\` is answered by its \`rule\` and a \`say\` or a \`write\` with \`ok = false, why = "route"\`: so a \`say\` or a \`write\` made of references and of a \`mood\` alone is answered in more worlds than one with \`about\`.`,
    `The same question of a module within ${L.same.value / 60} minutes of the world takes the answer it had, at no cost. A wanderer pays for at most ${L.payerHourly.value} questions an hour of the world.`,
    'Example, a thing that greets who touches it: in `on_act`, `local t = council.ask("say", { who = id, to = user, mood = "glad" }); if t then world.store_set("greeting", { ticket = t, who = id }) end`; and in `on_event`, `local g = world.store_get("greeting"); if name == "council:answer" and g and data.ticket == g.ticket then world.store_set("greeting", nil); if data.ok then world.speak(g.who, data.answer) end end`.',
  );
  return out;
}

/** The elements of a panel for the Engineer, made from `PANEL_ELEMENTS`: each with an example, what one sees, what its use gives `on_ui`. */
export function panelReference(): string[] {
  return [
    `The elements of a panel, at most ${PANEL.elements.value} (the labels in the language of the world, each \`id\` once, in lower-case letters, digits and \`_\`, never \`"key"\`):`,
    ...(Object.entries(PANEL_ELEMENTS) as Array<[UiElement['type'], PanelElementKind]>).map(([, e]) => `- \`${e.example}\`: ${e.doc}${e.gives ? ` → ${e.gives}` : ''}.`),
  ];
}

/**
 * The reference of the API for the Engineer (T771, ADR-0417): the functions the kernel calls, every function for the Engineer section by
 * section, the components, the events, what else the sandbox gives. Made from the registry, so it is right in a universe that rewrote
 * `prompts/agents/engineer.md` and in a universe of a year ago; the same text at every call, so the cache serves it.
 */
export function engineerReference(): string {
  const out: string[] = [REFERENCE_TITLE, 'What follows is the whole API, written by the kernel itself: there are no other functions, and using a function not listed here is an error the validator refuses.'];
  out.push('### Functions the kernel calls, if the module has them');
  for (const h of LUA_HOOKS) if (h.for === 'engineer') out.push(line(`\`M.${h.name}(${h.args})\`${h.of ? ` (${h.of})` : ''}`, '', h.doc));
  out.push(`A function receives at most ${HOOK_ARGS} arguments.`);
  for (const s of LUA_SECTIONS) {
    const rows = LUA_PRIMITIVES.filter((p) => p.section === s.id && p.for === 'engineer');
    if (!rows.length) continue;
    out.push(`### ${s.title}`);
    if ('intro' in s) out.push(s.intro);
    for (const p of rows) out.push(line(call(p), p.returns, p.doc, 'limits' in p ? p.limits : undefined));
    if (s.id === 'council') out.push(...askReference());
    if (s.id === 'panels') out.push(...panelReference());
  }
  out.push('### Components');
  out.push('The names of the components and of their fields are English. A module may have components of its own; these the kernel knows:');
  for (const c of LUA_COMPONENTS) out.push(`- \`${c.name}${c.fields ? ` ${c.fields}` : ''}\`${c.owner === 'kernel' ? ' (only the kernel writes it)' : ''}${c.doc ? `: ${c.doc}` : ''}`);
  out.push(`\`ecs.set\` never replaces ${[...GUARDED_COMPONENTS].map((n) => `\`${n}\``).join(', ')}, and on a wanderer ${[...WANDERER_COMPONENTS].map((n) => `\`${n}\``).join(', ')}.`);
  out.push('### Effects');
  out.push(`Ready effects: the module \`core.effects\` applies \`{ type = "fire" | "light" | "shield" | "terrain" | ... }\`. The types: ${(Object.keys(EFFECTS) as EffectType[]).map((t) => `\`${t}\``).join(', ')}.`);
  out.push('### Events');
  out.push(
    `A module hears what happens instead of looking for it at every tick: it names the events in "events" (at most ${LUA_LIMITS.events.subscriptions.value}) and has the function \`on_event(name, data)\` (see above). An event first; \`world.after\` for what happens a while later; \`update\`, of a system, only for what moves at every tick. An event is heard at the tick after it happened, in order; \`data\` is a table of your own. In it \`who\` is the body that did it, \`chi\` the wanderer it is of (a text), \`target\` what it was done to, \`x\`, \`y\` where, \`time\` when: each only where it is known. The events of the kernel:`,
  );
  for (const e of LUA_EVENTS) if (e.from === 'kernel') out.push(`- \`"${e.name}"\` \`${e.data}\`: ${e.doc}${'spread' in e ? ' Heard by one module a tick.' : ''}${'own' in e ? ' Heard only by the module it is for.' : ''}`);
  out.push(
    'Example, a lamp that goes out by itself: in `on_act(id, user, action)`, `ecs.get(id, "light").lit = true; world.after(60, "out", { thing = id })`; and in `on_event`, `if name == "timer" and data.name == "out" and data.data.thing then ecs.get(data.data.thing, "light").lit = false end`. What must also be right for who comes back later (a fire that burnt down meanwhile) keep in the store with its hour, and look at it in `on_spawn`.',
  );
  out.push(
    `What a module says with \`bus.emit("alarm", { x = 3 })\` another hears as \`"${MODULE_EVENT}alarm"\`, with a copy of that table: say with it what the listener needs (\`who = user\`), in at most ${LUA_LIMITS.events.dataSize.value} characters and ${LUA_LIMITS.events.dataDepth.value} tables deep, numbers finite. A module says or causes at most ${LUA_LIMITS.events.emits.value} events a tick: never one at every tick for each entity. The events the kernel itself hears:`,
  );
  for (const e of LUA_EVENTS) if (e.from === 'module') out.push(`- \`bus.emit("${e.name}", ${e.data})\`: ${e.doc}`);
  out.push('### What else a module sees');
  const said = LUA_GLOBALS.filter((g) => g.for === 'engineer' && g.doc);
  for (const g of said) out.push(`- \`${g.name}\`: ${g.doc}`);
  out.push(`- ${LUA_GLOBALS.filter((g) => g.for === 'engineer' && !g.doc && g.name !== 'print').map((g) => `\`${g.name}\``).join(', ')}`);
  out.push(`The sandbox has no ${LUA_FORBIDDEN.map((n) => `\`${n}\``).join(', ')}.`);
  out.push('### What has tripped who wrote before you');
  out.push(
    '- A component of a wanderer, those of "components_json" too, is gone when the world opens again, and a wanderer who comes later never had it. What must last goes in `world.store_set`, under a key with the `chi` of the wanderer if it is theirs; and in `update` give the component the panel shows to every wanderer of `world.wanderers()` who has none, filled from the store.',
  );
  out.push(
    '- The id of your panel, for `ui.slot(panel, slot)`, is the `id` you gave it in "panels", or for a mechanic the name of the mechanic in lower case, without accents, with `-` in place of what is not a letter or a digit.',
  );
  out.push(
    '- `world.say` reaches the wanderer who acts now: in `on_ui` it is `user`, in `update` it is nobody you can choose. To tell something to one of them later use `world.speak(id, text)` or a field of their panel.',
  );
  return out.join('\n');
}
