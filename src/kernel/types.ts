import type { Posture } from '../mj/posture';
import type { CardStamp } from './cards';
import type { VehicleSaid } from './vehicle';
import type { BrickSetSpec } from './bricks';
import type { MassingPremises, MassingSpec, TypologySpec, UnderPremises } from './complex';

export type FileMap = Record<string, string>;

export interface Rule {
  key: string;
  text: string;
  possible: boolean;
  story: string;
  effects?: string[];
  /** Who judged it and who paid (T36): only the Council's judgements are cards. */
  card?: CardStamp;
}

/** entity = NPCs and objects in the world; item = things that go in the inventory. */
export type ModuleKind = 'system' | 'entity' | 'item' | 'player' | 'generator' | 'data' | 'library';

/** A function of a library (T789): what one writes to call it, what comes back, what it does, in English. */
export interface LibraryExport {
  name: string;
  args: string;
  returns: string;
  doc: string;
}

export interface Appearance {
  /** A sign for lists and the atlas, and the colour of its stand-in while it has no model. */
  glyph: string;
  color: string;
  /** How it looks, in words: what the Sculptor sculpts. */
  look?: string;
  /** Its look: a program of the library (`models/<id>.xml`); without one, the generic model of its class. */
  model?: string;
  /** Asset class (src/mj/classes.ts): person, animal, tree, furniture, building… */
  class?: string;
  /** Its size of D&D (ADR-0092: minuscola … gargantuesca), if not its class's own: the model's box scales with it. */
  size?: string;
}

export interface Physics {
  solid?: boolean;
  radius?: number;
  /** Can be shoved by walking into it. */
  pushable?: boolean;
  mass?: number;
  /** Fraction of velocity lost per second when sliding (0..1). */
  friction?: number;
  /** Own walking speed (NPCs), cells per second. */
  speed?: number;
  /**
   * How much the world's wind carries it (T551, ADR-0294), 0-1: a tumbleweed rolls with it, a heap of dry leaves goes a little; only a
   * light thing (`DRIFT.maxMass`), never someone, an item nor a vehicle. The kernel steps it (`driftTick`); unsaid, what its name says.
   */
  drift?: number;
}

export interface SpawnRule {
  /** Tile codes this entity may spawn on. */
  tiles: string[];
  /** Probability per attempt. */
  chance: number;
  /** Attempts (and maximum count) per chunk. */
  max: number;
}

export interface Interaction {
  /** talk → LLM-simulated character (persona); read → narrated text; lua → module's on_interact(id). */
  type: 'talk' | 'read' | 'lua';
}

export interface ItemSpec {
  stackable: boolean;
  maxStack: number;
  /** Weight units; the player carries up to CARRY_CAPACITY before slowing down. */
  weight: number;
  equippable: boolean;
  /** Controls the item adds, shown in the inventory: { usa: "…", azione: "…" }. */
  controls?: Record<string, string>;
}

/**
 * How a terrain is drawn; `stratum` (T418) only for the strata under the ground, a generator's `strata`, never a tile of a map; `void` (T445,
 * ADR-0233) only the kernel's void (`voidTerrain`), never a manifest's.
 */
export type TerrainLayer = 'ground' | 'floor' | 'wall' | 'door' | 'liquid' | 'vegetation' | 'rock' | 'stratum' | 'void';

export interface TerrainDef {
  /**
   * The terrain's internal id (T307a, ADR-0153): what the code and Lua name it by (`world.find_tile`, `matura.in`, effects), the same in
   * every language; `name` is its word in the language of the world. A terrain of the Genesis may have none: the name then stands for it.
   */
  id?: string;
  name: string;
  /** Colour of the ground. */
  color: string;
  solid: boolean;
  /** Walking speed multiplier on this tile (mud 0.6, road 1.1…). Default 1. */
  speed?: number;
  description?: string;
  /** How it is drawn and how paths are carved through it. Default ground (walkable) / rock (solid). */
  layer?: TerrainLayer;
  /** Indoor floor: lots are indoor floor enclosed by walls; their roof hides them from outside. */
  indoor?: boolean;
  /** What stands on tiles of this terrain (trees on woods, boulders on rock): a program of `models/`. */
  model?: string;
  /** Actions learned on this kind of terrain ("Altro…" on a tile): effects at that place. */
  actions?: ActionDef[];
  /** What it becomes by itself (T245b, ADR-0140): after `dopo` days of the world from when the tile was written, the tile `in`. */
  ripens?: { after: number; in: string };
  /**
   * How a body crosses it (T437, ADR-0224; `crossingOf`, `src/kernel/nature.ts`): `walk`, `swim` (a liquid: the water codes `w` and `o` of
   * every universe from the contract 0.10), `none`. `solid` stays what is not walked; a terrain without `cross` is of before (solid: none).
   */
  cross?: import('./nature').Crossing;
  /** Only where one swims: how deep the water is, `shallow` or `deep` (deep if not said). */
  depth?: import('./nature').WaterDepth;
  /** Only where one swims: how many times the energy a second costs against walking, 1-6 (3 if not said; the kernel spends it from T438). */
  fatigue?: number;
  /** Whether a body breathes on it (true if not said; read from T446). */
  air?: boolean;
  /**
   * The grain of its ground (T547, ADR-0267; `src/kernel/grain.ts`): specks of one voxel of `color` on `density` of the cells of its top
   * (0-0.75; 0 none), drawn by the shader, only how it looks. Unsaid, the one its name says (gravel, ballast, dry leaves) or none.
   */
  grain?: import('./grain').Grain;
  /**
   * Its cover (T545, ADR-0269; `src/kernel/cover.ts`): what grows or lies on its tiles, at most three programs of the class `cover`, each
   * `density` instances a tile (0-4), scattered by a hash; only on the ground one walks, only how it looks. The Council changes it with the
   * world on (`Kernel.setCover`, one commit). The Genesis chooses it from its name and description (T546, ADR-0275); a kind the library
   * does not have yet says its `name` and `look`, and the Landscaper sculpts it. Unsaid (no field), the seed's cover its name says
   * (`coverByName`), unless the terrains' manifest says `coverByName: false`.
   */
  cover?: import('./cover').CoverKind[];
  /**
   * The inset of its top (T548, ADR-0271; `src/kernel/inset.ts`): how much lower (negative) or higher its tiles are drawn, in tiles, within
   * -0.2..0.2 (under a level), with what stands on them; where it meets a higher terrain, the curb. Only how it looks: the kernel never reads
   * it. Unsaid, the one its name says (a road -0.12, a ditch -0.18, the ballast of a railway +0.06) or none; never of the base ground `g`.
   */
  inset?: number;
  /**
   * Its alignment (T549, ADR-0280; `src/kernel/align.ts`): `line`, its tiles drawn as arms toward the neighbours of the same code (rails, a
   * fence, a railing, a hedge, a pipe), `model` the arm, a program of the class `arm`; `none`, the turn at random of before. Only how it
   * looks on the ground, a wall or the vegetation: a fence stays solid. Unsaid, the line its name says with the seed's arm (`alignByName`).
   */
  align?: import('./align').Align;
  /**
   * Its cut (T550, ADR-0284; `src/kernel/cut.ts`): how many levels (1 or 2, a quarter of a tile each) its tiles go down where the layout of a
   * new place writes it, a ditch, the trench of a railway, a sunken lane; a true difference of levels the body, the network and the water
   * feel, never more than a step below an open neighbour (`cutLevels`). Only of the ground one walks, never of the base ground `g`; only on
   * the plans with the mark (`ChunkPlan.cuts`). Unsaid, none (and the name says no cut). A terrain that digs takes no inset by its name.
   */
  cut?: number;
  /**
   * What the wind takes from it (T551, ADR-0294; `src/kernel/windborne.ts`): at most three entries, particles of a `kind` (leaves, petals,
   * pollen, fluff, chaff, dust, sand, snow; on a liquid the `spray` where the waves break on its shore), only how it looks and never on the
   * wire nor in the state, or a thing of the world (`module`, with its `physics.drift`) the kernel puts on its places from the seed; `rate`
   * 0-1. Unsaid, what its name says (`windborneByName`); an empty list, none. Nothing of it moves without the world's wind.
   */
  windborne?: import('./windborne').Windborne[];
}

export const ITEM_CATEGORIES = ['food', 'drink', 'medicine', 'tool', 'weapon', 'material', 'light', 'clothing', 'container', 'magic', 'misc'] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

/** A thing that can be carried. Mostly data (cheap text), generated in packs; custom logic is optional. */
export interface ItemDef {
  id: string;
  name: string;
  /** What it is and what it is for, for the Council; what the bag shows is `glance`. */
  description: string;
  /** What one sees of it (T838, ADR-0458; `src/kernel/glance.ts`): the text of the bag and of the label. Unsaid, what the local rule takes from the description. */
  glance?: string;
  category: ItemCategory;
  weight: number;
  /** Max stack size (1 = not stackable). */
  stack: number;
  tags: string[];
  glyph: string;
  color: string;
  /** How it looks, in words: what the Sculptor sculpts. */
  look?: string;
  /** Its look (a program of `models/`); items of a kind can share one, tinted with `color`. */
  model?: string;
  equippable?: boolean;
  /** Applied by core.items when the item is used (eaten, drunk, applied, absorbed). */
  effects?: { hunger?: number; thirst?: number; energy?: number; health?: number; mana?: number; oxygen?: number };
  /** Bags, pouches, baskets: an inventory inside the item (only things with tag `accepts`, if set). */
  container?: { size: number; accepts?: string };
  /** Learned uses ("Altro…" in the inventory): effects applied without asking the Council again. */
  actions?: ActionDef[];
  /** Module with custom logic (on_use / on_action), if any. */
  module?: string;
  /** What wearing or wielding it gives (defense, attack, speed, weight, light, warmth…; ids since T310b, `bonus`): mechanics read it. */
  bonus?: Record<string, number>;
  /** Where it is worn or held (head, torso, legs, feet, hands, weapon, shield, ring…; ids since T310b, `posti`), for slots. */
  slot?: string;
  /**
   * Kept for itself (T489, ADR-0251): an ornament, a keepsake, something to look at, not a thing to work with. The Narrator declares it
   * (`use: decoration`), the kernel writes it on the things of before that have no use (`markDecorations`); a use found later wins.
   */
  decoration?: boolean;
}

/**
 * An element of a panel (ADR-0028, ADR-0430): what each kind is, which of these fields it has and what its use gives the module is said once
 * in the Contract (`PANEL_ELEMENTS`, contract.ts). What it shows is always a field of a component of the wanderer who looks.
 */
export interface UiElement {
  type: 'slot' | 'bar' | 'text' | 'button' | 'label' | 'list' | 'input' | 'grid';
  /** Slot: its id. Button, list, input, grid: the `action` on_ui receives; a list or a grid without one is only looked at. */
  id?: string;
  label?: string;
  /** Slot: what fits (places of the things, categories or tags: "head", "clothing", "weapon"). */
  accepts?: string[];
  /** Bar, text, list, grid: a field of a player component, "component.field" (e.g. "needs.health"). */
  field?: string;
  /** Bar: what a full one is. Input: the most characters of a line. */
  max?: number;
  color?: string;
  /** Grid: its columns and its rows. */
  cols?: number;
  rows?: number;
  /** Grid: cells taller than wide, for a text; else square, for a board. */
  tall?: boolean;
  /** Grid: the fields with the colour of each character and of each cell, one hexadecimal digit a cell, an index of the palette. */
  ink?: string;
  paper?: string;
  /** Grid: its colours, `#rrggbb`; without them the sixteen of the old terminals (`GRID_PALETTE`). */
  palette?: string[];
  /** Grid: while the panel is open the arrows and two keys go to the module (`on_ui(user, "key", "up")`). */
  keys?: boolean;
}

/**
 * An interface a module brings into the game (ADR-0028): the kernel draws it, the module's Lua reacts (`on_slot`, `on_ui`). A system's is a
 * tab of the inventory; any module opens one to the wanderer who acts with `ui.open` (ADR-0430), a thing of the world too: a terminal, a
 * chessboard. The Council writes these to add mechanics: equipment, a quiver, a horse's saddlebags, a reputation sheet.
 */
export interface UiPanel {
  id: string;
  title: string;
  description?: string;
  elements: UiElement[];
  /** Only `false` says: a system's panel that is no tab of the inventory, shown only by `ui.open`. */
  tab?: false;
}

export interface Recipe {
  id: string;
  name: string;
  inputs: Array<{ item: string; count: number }>;
  /** Items needed but not consumed. */
  tools?: string[];
  output: { item: string; count: number };
}

export interface LootEntry {
  item?: string;
  /** Any item with this tag (categories count as tags). */
  tag?: string;
  weight: number;
  min?: number;
  max?: number;
}

export interface LootTable {
  rolls: [number, number];
  entries: LootEntry[];
}

/** An environment: a MarkovJunior program that shapes a chunk (written by the Cartographer). */
export interface EnvironmentDef {
  name: string;
  description: string;
  /** What one sees arriving in one of its places (T838): shown where no region says it. Unsaid, what the local rule takes from the description. */
  glance?: string;
  /** Outdoor, indoor or mixed (ids since T310b, `tipi-ambiente`). */
  environment: 'outdoor' | 'indoor' | 'mixed';
  program: import('./mj').MjNode;
  /**
   * The program of its strata (T478, ADR-0249): a MarkovJunior program in 3D (XML) that says what lies under what in its places, run by the
   * kernel when a place of it is planned over the draft (`programStrata`, strata.ts); without it, or where it decides nothing, the draft's.
   */
  strata?: string;
  /**
   * Only false says (T446, ADR-0238): its places have no air to breathe (a flooded shaft, the bare rock of an airless moon). Read only where
   * the world counts the breath (`nature.oxygen`); a terrain without air, a vehicle's deck and the master's region say before it.
   */
  air?: false;
  /**
   * Its streets (T548, ADR-0271; `src/kernel/streets.ts`), read without trusting: how wide its roads are in its new places (`width`, 1-4
   * tiles; 3 if not said, 1 as before) and the code of the sidewalk at their sides (the terrain named so if not said). Only where the code
   * the layout digs with is a road by its name, only on the plans with the mark (`ChunkPlan.streets`).
   */
  street?: { width?: number; sidewalk?: string };
  /**
   * The biomes of the draft its places stand on (T661, ADR-0345): one or more of `BIOMES` (distributions.ts). Outside the regions a ward
   * draws it only on them; absent, on every one.
   */
  biome?: string | string[];
  /**
   * The band of the world its places are on (T713, ADR-0384), only in a world with planets: 0 the orbit (its stations and asteroids), 1… the
   * planet whose surface it is. Offered to the places of that band only, its regions and its commons; absent, on every band.
   */
  band?: number;
  /**
   * How dense the grid of the streets is where it stands (T730, ADR-0396; `gridOf`, district.ts), in a world whose nets have a grid:
   * `every` (a street on every border between its places: it is written for the block the streets leave, ten tiles by ten, and the
   * validator tries it with the strip of the streets on its four sides), `sparse` (on one line of the lattice in two), `none` (a borgo:
   * only the highroad that touches it). Absent: `sparse` where it is a settlement, none elsewhere. The quarter of a region says before it.
   */
  grid?: 'every' | 'sparse' | 'none';
  /**
   * The settings it is for (T780, ADR-0446), as a precinct and a delve say theirs: one or more names of `universe.json → setting` (`aurora`,
   * `steampunk`, `neapolis`). Only of an environment of the seed: a Genesis that wrote too few takes it where the world is of one of them, and no
   * load brings it into a world of another (`environmentFor`, themes.ts). Absent, and not of the `timeless`, it is of the seed's own age.
   */
  setting?: string | string[];
  /**
   * What the whole place is for, where it is one great work (T837): a role of the axis of the distributions (`ROLES`; `defense` a castle, a citadel).
   * Where the world's complexes have a quarter of that role (`QuarterSpec.role`) its land has that work once, on a block of its places, and the rest of
   * it is the land around it. Absent, a place like the others, whatever its name says: a village with a watch tower, a barracks, a shrine.
   */
  role?: import('./distributions').Role;
}

/**
 * What can happen in the world, from a closed set: the Council chooses, the kernel validates,
 * core.effects (Lua) applies. Used by free actions ("Altro…"), learned actions and spells.
 */
export type Effect =
  | { type: 'message'; text: string }
  | { type: 'needs'; hunger?: number; thirst?: number; energy?: number; health?: number; oxygen?: number }
  | { type: 'create_item'; item: string; quantity?: number }
  | { type: 'consume'; item: string; quantity?: number }
  | { type: 'destroy' }
  | { type: 'open' }
  | { type: 'container'; capacity?: number; loot?: string }
  // A terrain: `to` and `from` are tile codes of the palette (the validator resolves ids and names to them).
  | { type: 'terrain'; to: string; from?: string; radius?: number }
  | { type: 'relief'; delta: number; radius?: number }
  | { type: 'fire'; radius?: number; duration?: number }
  | { type: 'light'; radius?: number; duration?: number }
  | { type: 'shield'; duration?: number }
  | { type: 'push'; force?: number }
  | { type: 'summon'; module: string }
  // Between people (only on someone): what they become to the wanderer (`bond`, a word of the world), what they will remember, a birth.
  | { type: 'bond'; bond: string }
  | { type: 'memory'; text: string; weight?: number }
  | { type: 'birth'; name?: string }
  // New mechanics: a state of the wanderer (on horseback, rowing, wearing a backpack…) that changes how
  // fast they go, how much they carry, how far they see, how high they climb (T477: levels, at most `CLIMB`); duration 0 = until taken off.
  | { type: 'state'; name: string; speed?: number; weight?: number; light?: number; climb?: number; duration?: number }
  | { type: 'remove_state'; name: string }
  // Carried (T511, ADR-0298): the wanderer acting goes with what they act on (they climb on it, hang from it, ride it) until they get off;
  // `height` over its feet (tiles, 0-4, 1 if not said), `leave` the words of the world to get off (the menu; «Scendi» if not said). In a vehicle
  // with a floor they are inside it (T832), on its roof only with `top`.
  | { type: 'carry'; height?: number; leave?: string; top?: boolean }
  // How the wanderer acting is from now on (T832, ADR-0451): they sit or lie on what they act on (its nearest place, its top if it has none), ride it,
  // take its controls, or get up. The kernel's: it knows the places of a thing, and that one is of one body.
  | { type: 'posture'; posture: Posture }
  // A work of many (T245g): `start` asks the Narrator for one where the wanderer is (what for, in `text`), `stop` and `resume` the nearest
  // one. The kernel's, never core.effects': the venture is a file of the world only the kernel writes (rule 8b).
  | { type: 'venture'; action: 'start' | 'stop' | 'resume'; text?: string };

export const EFFECT_TYPES = ['message', 'needs', 'create_item', 'consume', 'destroy', 'open', 'container', 'terrain', 'relief', 'fire', 'light', 'shield', 'push', 'summon', 'bond', 'memory', 'birth', 'state', 'remove_state', 'carry', 'posture', 'venture'] as const;
export type EffectType = (typeof EFFECT_TYPES)[number];

/**
 * Something you can do to an object (E opens the menu). Either handled by the module's
 * on_act(id, user, action), or, for learned actions, by its `effects`.
 */
export interface ActionDef {
  id: string;
  label: string;
  /** Item id or tag the player must carry. */
  requires?: string;
  /** Learned through "Altro…": what the action does, applied without asking the Council again. */
  effects?: Effect[];
}

/** A magic rune: its token is what it means as code; as magic it has an element and a glyph. */
export interface MagicRune {
  name: string;
  glyph: string;
  color: string;
  element: string;
  description: string;
}

/** An incantation: an ordered sequence of runes the Council has named and given effects to. */
export interface Spell {
  name: string;
  description: string;
  /** Energy it costs to cast. */
  cost: number;
  effects: Effect[];
}

export interface RuneFragment {
  line: string;
  weight: number;
}

export interface Manifest {
  id: string;
  name: string;
  kind: ModuleKind;
  version?: string;
  /** What it is, for the Council: nobody reads it in the world (`glance`). */
  description?: string;
  /** What one sees of it in passing (T838, ADR-0458; `src/kernel/glance.ts`): the text of the label. Unsaid, what the local rule takes from the description. */
  glance?: string;
  logic?: string;
  /** Systems run in ascending order each tick. */
  order?: number;
  /**
   * The events its `on_event(name, data)` listens to (T773, ADR-0421), at most 24: those of the kernel by their name (`item:taken`), what
   * a module says with `bus.emit` as `lua:<name>`. Said here and not in a call: the kernel knows whom to call without running anything.
   */
  events?: string[];
  /**
   * The module reads where a wanderer points (`input.aim`, T783, ADR-0433): while they have it in hand, one of its panels open or its helm, their
   * client says it to the server. The kernel writes it when the code reads it (`readsAim`); by hand, where the code that reads it is another's.
   */
  aim?: boolean;
  /**
   * The libraries its code calls (T789, ADR-0457; `src/kernel/libraries.ts`): ids of modules of kind `library`, each found as `lib.<name>`. The
   * kernel writes it when the Council's code calls one (`librariesIn`); one that is not there is why the module does not load.
   */
  uses?: string[];
  /** Of a library (T789): the functions it gives, as who writes code reads them. */
  exports?: LibraryExport[];
  appearance?: Appearance;
  physics?: Physics;
  components?: Record<string, any>;
  /** Components of a single entity the kernel creates at boot (e.g. the carpet). */
  singleton?: Record<string, any>;
  /** "component.field" entries kept across rollback (everything else is reset to manifest defaults). */
  persist?: string[];
  interaction?: Interaction;
  spawn?: SpawnRule;
  /** An individual: at most one in the loaded world (a named character, a unique relic). */
  unique?: boolean;
  /**
   * A thing of the world one can take and put down elsewhere (T292, ADR-0168): a cupboard yes, a well no; absent is no. Only an
   * entity that is not someone: taken, it is the item `thing:<id>` with who it is and its state.
   */
  takeable?: boolean;
  /**
   * A vehicle (T439, ADR-0227): what it moves on (`water`, `land`), its top speed, its way, its turn, its draught, within `VEHICLE_LIMITS`.
   * Who stands on its deck goes with it, who holds its helm steers it; only an entity that is not someone nor a thing one takes.
   */
  vehicle?: VehicleSaid;
  /**
   * A rung ladder (T610, ADR-0305): a thing of the world the kernel leans on a face of the terrain, which gives whoever uses it the climb up and
   * down that face (`reach` levels, within `CLIMB`; `true` is three tiles) without a means of their own. Only an entity that is not someone, not
   * taken, not a vehicle, not carried by the wind.
   */
  ladder?: true | { reach?: number };
  /** Character sheet for NPCs: the LLM plays this individual. */
  persona?: string;
  /** Module ids an NPC carries (can give them away). */
  inventory?: string[];
  item?: ItemSpec;
  /** Where/when this belongs in the world, for the Cartographer. */
  context?: string;
  lore?: string;
  tags?: string[];
  /**
   * What the thing does (T661, ADR-0345), a tag on a closed axis (`ROLES` of distributions.ts), and its weight among the things of that role
   * (0-10, 1 if not said): how often the composer draws it where a distribution weighs the roles. Free tags stay in `tags`.
   */
  role?: string;
  weight?: number;
  /**
   * The spots of the nets it is made for (T731, ADR-0399; `SpotRule.name` of worldnet.ts, `road.lamp`, `road.hydrant`): the kernel puts it on
   * the furniture's spots of a street with that name, drawn by its `weight` among the things made for them, nothing always among them.
   */
  spot?: string[];
  /** Item module ids this entity leaves behind when destroyed by an item action. */
  drops?: string[];
  /** Who generated it: genesi | agente | cartografo | combinazione | disco. */
  origin?: string;
  /**
   * The bundle it was written in (T788, ADR-0447; `src/kernel/agents/bundles.ts`): the modules the Engineer wrote for one mechanic, its system,
   * its things, its tools and its pack of items, say the same name; they entered in one commit and the master withdraws them together.
   */
  bundle?: string;
  tiles?: Record<string, TerrainDef>;
  /** The strata under the ground (generator modules, T418, ADR-0091): code → terrain of layer `stratum`; the seed's where it lacks them. */
  strata?: Record<string, TerrainDef>;
  /** Roof of buildings (generator modules). */
  roof?: { color: string };
  /** What this world's common houses are like, when not the seed's cottages (ADR-0134). */
  commonHouse?: string;
  /**
   * The repair of the cover by the name (generator modules, T546, ADR-0275): a terrain that says no cover takes the seed's its name says
   * (a meadow, a wood, wheat, sand); `false`, the master's switch, none. Absent: on.
   */
  coverByName?: boolean;
  fragments?: RuneFragment[];
  /** Content packs (data modules). */
  items?: ItemDef[];
  /** The money of the universe (T855, ADR-0463; `src/kernel/currency.ts`): of the module `world.currency`, or beside the items of a pack. */
  currency?: import('./currency').WorldCurrency;
  recipes?: Recipe[];
  loot?: Record<string, LootTable>;
  layouts?: Record<string, EnvironmentDef>;
  /**
   * The stamp shapes of the environments (data modules, T779; `src/kernel/stamps.ts`): ten shapes of the seed in their three generations
   * (earlier generations `at20` and `at16` read from the bundled seed, K4) and custom shapes written by the Cartographer.
   */
  stamps?: Record<string, import('./stamps').StampDef>;
  /**
   * The catalogues of the settings (the data module `world.settings` alone, T778, ADR-0443; `src/kernel/settingsdata.ts`): the themes of the Genesis
   * by id and the environments of no age, both read from the bundled seed only; the vehicles by theme (`own`: a theme written by hand), the kinds of
   * furniture by key and what every function of a room takes, a universe's own over the seed's.
   */
  themes?: Record<string, import('./themes').ThemeSpec>;
  timeless?: string[];
  rides?: Record<string, import('./rides').SettingRide[]>;
  /** Of `world.settings` (T833, ADR-0453): the words that say which kind of land vehicle one is, and the model that stands for it until it has its own. */
  landcraft?: import('./landcraft').LandcraftSaid;
  furniture?: Record<string, import('./furniture').FurnitureSpec>;
  props?: Record<string, import('./worldprops').WorldProp[]>;
  rooms?: Record<string, import('./furniture').RoomSpec>;
  /** Of `world.settings` (T836, ADR-0459): by theme, the signs of the houses a universe's own list starts from (`world/ornaments.json`). */
  ornaments?: Record<string, import('./ornaments').WorldOrnament[]>;
  /** Of `world.settings` (T823, ADR-0460): which of `rides`, `furniture`, `rooms` are this universe's own list, whole: nothing of the seed's is added to it. */
  whole?: import('./settingsdata').WholeField[];
  /**
   * The distributions of the weights (data modules, T661, ADR-0345; `src/kernel/distributions.ts`): each one the weights of the roles of the
   * structures and of the things of a region, by its id (`region.distribution`); never changed once written.
   */
  distributions?: import('./distributions').DistributionSpec[];
  /** The commons (T661): the weights of the free environments outside the regions, divided into wards, and of their roles. */
  commons?: import('./distributions').CommonsSpec;
  /**
   * A structural set (data modules, T591, ADR-0295): the bricks a complex is woven of, each with its MarkovJunior program in the module's
   * folder (`bricks/<name>.xml`), its tags and its props; the kernel reads the faces from the voxels (`src/kernel/bricks.ts`).
   */
  bricks?: BrickSetSpec;
  /**
   * The structural set of the underground beside it (T611, U1 of docs/design/sottosuolo-a-blocchi.md): the same format with `layer: "under"`,
   * the letters of `UNDER_ROLES` and the tags of `UNDER_TAGS`, its programs in `under/<name>.xml`: the earth, the cellars, the sewers, the metro.
   */
  under?: BrickSetSpec;
  /**
   * The massings of the complexes woven of the module's set (T592, ADR-0297): MarkovJunior programs in the module's folder
   * (`massings/<name>.xml`), each on a ground (the lot of one place, the lot of a block), with the layer of the buildings (`src/kernel/complex.ts`).
   */
  massings?: MassingSpec[];
  /** The typologies a massing's buildings draw among (T592, ADR-0297): what a building chooses once, before the wave; M3 adds the checks. */
  typologies?: TypologySpec[];
  /** The author's premises for the universe's massings (T594, M4): what every massing of the module keeps (`proveMassing`). */
  premises?: MassingPremises;
  /** The author's premises for the undergrounds of its massings (T614, U4): the networks they may dig, the share of the cores with a cellar (`proveUnder`). */
  underPremises?: UnderPremises;
  /** The author's premises for its great works (T846, ADR-0462): the roles a land may ask a whole work of, for the Architect who writes it (`library.work`). */
  workPremises?: import('./complex').WorkPremise[];
  /**
   * The kinds of unit of the plans of its complexes (T723, ADR-0386; `src/kernel/complexplan.ts`): a dwelling, a whole house, a room to let,
   * a shop, a garage, the common hall…, each with the program of its rooms in the module's folder (`plans/<name>.xml`) and its minimums.
   */
  units?: import('./complexplan').UnitTypeSpec[];
  /** The programs of the storeys (T723): each divides a storey of a building into units of `units`; a typology names them (`plan`). */
  plans?: import('./complexplan').StoreyPlanSpec[];
  /**
   * The quarters of the regions (T595, ADR-0302; `src/kernel/complex.ts`): each the weights of the massings, of the typologies and of the
   * variants of the rooms a region builds with. Read without trusting (`quartersErrors`).
   */
  quarters?: import('./complex').QuarterSpec[];
  /**
   * The trades (data modules `job.<id>`, ADR-0140, ADR-0339; `src/kernel/npc/jobs.ts`): the program of a day of work, or a trade that is
   * another name of one (`same_as`). Read without trusting (`validateJobProgram`, `readJobAlias`), so each entry is whatever the file says.
   */
  jobs?: unknown[];
  /**
   * A kind of net of the world (T729, ADR-0390; `src/kernel/worldnet.ts`), in a data module `net.<name>`: a road, a railway, a sewer, a
   * tube. Its level, its rank, its section with its strips, its slope, its radius, the works it builds, its route (one of the kernel's
   * three, or a program of the module in `routes/<name>.xml` on the sheet of the district), what it runs on (`support`).
   */
  net?: import('./worldnet').NetSpec;
  /** The author's premises for the nets of every setting (T732, ADR-0398): setting → levels, routes, strips, how many kinds, the seed's kinds. */
  netPremises?: Record<string, import('./netgenesis').NetPremises>;
  /**
   * The precincts of the library (T742, ADR-0402; `src/kernel/precinct.ts`), in a data module: the large and special buildings of a setting,
   * each its footprint in places, its program on the sheet of its places (`precincts/<name>.xml`), its parts, its inner seat, its premises,
   * its service.
   */
  precincts?: import('./precinct').PrecinctSpec[];
  /** The author's premises for the precincts and the delves of every setting (T795, ADR-0454; `src/kernel/groundasks.ts`): the kinds its worlds bear, how many of its own a world has. */
  precinctPremises?: Record<string, import('./groundasks').GroundPremises>;
  delvePremises?: Record<string, import('./groundasks').GroundPremises>;
  /**
   * The delves of the library (T736, ADR-0406; `src/kernel/delve.ts`), in a data module beside the kinds of unit of their halls (`units`, with
   * their spots) and the programs of their floors (`plans`): the mines and the dungeons of a setting, each its blocks in places, its floors,
   * its mouth.
   */
  delves?: import('./delve').DelveSpec[];
  /**
   * The tables of the people of the world (T790, ADR-0425; `src/kernel/societydata.ts`), in a base data module (`world.society`): words by
   * language, life constants, house phases and roles, fork defaults and leanings, routines for individuals without a job program.
   */
  society?: import('./societydata').SocietySpec;
  /** An interface panel drawn by the kernel, or more than one (ADR-0430, at most `LUA_LIMITS.panels.panels`); the module's Lua reacts. Read with `panelsOf`. */
  ui?: UiPanel | UiPanel[];
  /** Magic (data modules): runes by token, incantations by sequence of tokens. */
  runes?: Record<string, MagicRune>;
  spells?: Record<string, Spell>;
  /** Furniture and chests: a container filled from a loot table the first time it is opened. */
  container?: { size: number; loot: string };
  actions?: ActionDef[];
  /** Cases of a system (T27): small scenes the bench of the Sala sistemi runs with the real code. */
  cases?: BenchCase[];
}

/**
 * A case of a system (T27): a scene of 5 × 5 tiles around the wanderer, what happens in it, and what to watch.
 * The bench runs it in a kernel in miniature (only `core.*`, the content and this system): before, the rule, after.
 */
export interface BenchCase {
  title: string;
  /** The case in words: what the visitor sees happen. */
  story: string;
  /** Five rows of five terrain codes, the wanderer in the middle (default: the first walkable terrain). */
  terrain?: string[];
  /** The wanderer: components set before the case (e.g. {"needs": {"health": 50}}), what they carry. */
  wanderer?: { components?: Record<string, Record<string, unknown>>; items?: BenchItem[] };
  /** Entities of the scene, by module, in tiles from the wanderer. */
  entities?: Array<{ module: string; x: number; y: number; components?: Record<string, Record<string, unknown>> }>;
  /** What happens, in order: an object into a slot of a panel, out of it, a button, a row, a line, a cell, a key of a panel, some time, a walk. */
  steps?: BenchStep[];
  /** Seconds the case lasts after its steps (at most 30). */
  duration: number;
  /** What changes: "component.field" of the wanderer, "<n>:component.field" of the n-th entity (from 0), or "tile:x,y", the terrain of a tile of the scene (T788). */
  watch: string[];
  /** The lines of logic.lua that matter (from 1), lit on the screen above the bench. */
  lines?: number[];
}

/** An object of a case: one of the universe (by name or id) or a trial one, only for the bench. */
export interface BenchItem {
  name: string;
  slot?: string;
  category?: string;
  bonus?: Record<string, number>;
}

export type BenchStep =
  | { type: 'slot'; slot: string; item: string }
  | { type: 'remove'; slot: string }
  | { type: 'button'; action: string }
  // On the other elements of a panel (T782, ADR-0430), by the id of the element: a row of a list and a cell of a grid from 1, a line written, a key.
  | { type: 'select'; action: string; row: number }
  | { type: 'write'; action: string; text: string }
  | { type: 'cell'; action: string; row: number; col: number }
  | { type: 'key'; key: string }
  | { type: 'wait'; seconds: number }
  | { type: 'walk'; toward: BenchWay; seconds: number }
  // What Lua reads of whoever plays (T783, ADR-0433): the key of the use or of the other use held so long, the cursor so many tiles from the body.
  | { type: 'press'; key: string; seconds: number }
  | { type: 'aim'; x: number; y: number }
  // The wanderer uses a thing of the scene (T788): the n-th of `entities`, one of its actions by its id, or its one interaction.
  | { type: 'act'; entity: number; action?: string };

/** Where the wanderer walks in a case (T27b): the world's directions, held like the keys. */
export type BenchWay = 'up' | 'down' | 'left' | 'right';

export interface ModuleEntry {
  manifest: Manifest;
  dir: string;
  manifestPath: string;
  logicPath?: string;
}

export interface AiConfig {
  textModel: string;
  /** Per-session call budget. */
  maxText: number;
  /** New modules the world may forge by itself per session (cartographer, combinations). */
  maxForges: number;
  /** New item packs the world writes by itself per session, as it is explored. */
  maxPacks?: number;
  /** New kinds of inhabitants the world forges by itself per session, so the same face is not everywhere. */
  maxCast?: number;
  /** The Sculptor's model per class and the Artist's (agents/sculptor.ts → DEFAULT_SCULPTORS). */
  sculptors?: Partial<import('./agents/sculptor').SculptorAiModels>;
  /** The structures' Sculptor (T398, D57): `standard` (absent), `strong` (Opus 5.5) or `max` (Fable 5.1), on OpenRouter; on Google's route Argon, Neon from 1/12 (T590). */
  sculptorTier?: import('./agents/sculptor').SculptorTier;
  /** The Engineer's model for the code (T777, ADR-0424): `standard` (absent: `textModel`), `strong` or `max`, each with its ceiling a request (`agents/engineer.ts`). */
  engineerTier?: import('./agents/engineer').EngineerTier;
  /** New models the Sculptor writes by itself per session. */
  maxModels?: number;
  /** Pieces the Musician writes by themselves in a session (T225; default 8). */
  maxPieces?: number;
  /** Reasoning effort of every call (default `low`: see docs/reports/costi-step8.2B.md). */
  thinking?: 'low' | 'medium' | 'high' | 'off';
  /** Seconds before a request is given up (and not repeated). */
  timeout?: number;
  /** Of before T668 (ADR-0352): the new places a multiplayer universe planned per minute (T40). Read and repaired as ever; it rules nothing. */
  placesPerMinute?: number;
  /**
   * New programs of the structures a plan asks for, an hour of the world, for the whole world (T495, ADR-0247; default 2,
   * `NEW_STRUCTURES_PER_HOUR`): over it the Cartographer wears again the structures the world has, with another seed. The lobby, fixed on entering.
   */
  newStructuresPerHour?: number;
  /**
   * New contents the enrichment of the library asks for, an hour of the world, for the whole world (T666, ADR-0350; default 12,
   * `NEW_CONTENTS_PER_HOUR`): regions, names, individuals, interiors, structures of a role, and the packs, kinds and sessions of before. The
   * knob of the new places (`chunks`) is its rhythm. The lobby, fixed on entering.
   */
  newContentsPerHour?: number;
  /** Where the slow tasks of every agent run (T68, ADR-0077): `api` (default) or a subscription's CLI, `claude` (ADR-0106). */
  provider?: import('./ai/subscription').Provider;
  /** Agent id → provider, the exceptions to `provider`. Only in single play and development, never on the multiplayer server. */
  agents?: Record<string, import('./ai/subscription').Provider>;
  /** How often every agent asks the model, 0-1 (T45b, ADR-0085): an object or a preset's name (`low detail`); repaired by the validator. */
  coefficients?: Partial<import('./coefficients').Coefficients> | string;
  /** Quality and spending minimums set by the master for multiplayer (T45d). */
  minimums?: AiMinimums;
  /** The Actor (T157, ADR-0116): who plays the people with the Narrator's sheets; off by default. A boolean, a model's name or an object; repaired by the validator. */
  actor?: Partial<import('./coefficients').ActorConfig> | boolean | string;
}

/** What the master sets before entering (T247, ADR-0133): every knob of the consumption, none of the providers'. */
export type AiSettings = Partial<Pick<AiConfig, 'textModel' | 'sculptors' | 'sculptorTier' | 'engineerTier' | 'coefficients' | 'actor' | 'minimums' | 'maxText' | 'maxForges' | 'maxPacks' | 'maxCast' | 'maxModels' | 'maxPieces' | 'placesPerMinute' | 'newStructuresPerHour' | 'newContentsPerHour' | 'thinking'>>;

/** Quality and spending minimums of an universe (T45d). */
export interface AiMinimums {
  /** Minimum text model (e.g. 'gemini-3.1-flash-lite'). */
  textModel?: string;
  /** Minimum sculptor models per class (e.g. { struttura: 'gemini-3.8-flash' }). */
  sculptors?: Partial<import('./agents/sculptor').SculptorAiModels>;
  /** Minimum credit spending ceiling (USD) to enter the world. */
  cap?: number;
  /** Minimum coefficient values. */
  coefficients?: Partial<import('./coefficients').Coefficients>;
}

export interface UniverseConfig {
  name: string;
  seed: number;
  theme: string;
  circleRadius: number;
  chunkSize: number;
  ai: AiConfig;
  /** Chosen before the Genesis, never changed after (ADR-0053). */
  game: GameSetup;
  /** The nature of the world (T437, ADR-0224): from the theme at the Genesis, never changed after; absent, the world of today (`DEFAULT_NATURE`). */
  nature: import('./nature').WorldNature;
  /** The premises of the waters of the world (T706, ADR-0373): written at the Genesis beside `nature`, fixed after; absent, derived from `nature` and theme. */
  hydro?: import('./hydro').HydroPremises;
  /** The relief (ADR-0048): `mare` is the sea's level (T51a); without it, the one the relief gives. */
  relief?: { sea?: number };
  /** The heritage of clones (T45c, ADR-0084): what of every use of a cloned card goes back to who held it before. */
  heritage?: import('./heritage').HeritageConfig;
  /** The kernel that wrote it (T260, ADR-0136): `X.Y.Z`; a universe of another `X.Y` does not open here. */
  kernel?: string;
  /** The range of the kernels it runs on (T302, ADR-0152): `{ from: "X.Y", to?: "X.Y" }`, written by the kernel; without it, from `kernel`. */
  kernels?: { from: string; to?: string };
  /**
   * The choice of the cards to bring (T295, ADR-0170), open since the universe was born: `seed` (from the seed, until its Genesis) or
   * `clone` (until the first wanderer enters). Absent: closed, as in every universe made before it. The kernel closes it, the store opens it.
   */
  cardChoice?: CardChoice;
  /**
   * The world builds complexes (T592, ADR-0297): its new places that have houses are woven, now and then, from the module of its setting's
   * structural set (`src/kernel/complex.ts`). The Genesis writes it for a world whose theme has a set; a universe of before does not say it.
   */
  complexes?: boolean;
  /**
   * The setting of the world (T620, ADR-0310): the `setting` of the structural set its complexes are woven of (`aurora`, `steampunk`,
   * `neapolis`), said once and never guessed again. The Genesis writes it with `complexes` for a theme of the list; for a universe of
   * before the migration 0.12 → 0.13 reads it from its name or its theme's title; the master may choose it (`Kernel.setSetting`).
   * Absent: the kernel reads the setting from the theme's text (T676c: never from the universe's name).
   */
  setting?: string;
}

/** Where a universe that may still bring cards was born (T295). */
export type CardChoice = 'seed' | 'clone';

/** How the game is played in this universe: chosen before the Genesis, then fixed (ADR-0053). */
export interface GameSetup {
  mode: 'single' | 'multiplayer';
  /** How punishing death is: 0 (nothing is lost) to 4 (merciless). */
  death: number;
  /** Players may hurt each other (multiplayer). */
  pvp: boolean;
  /** «Altro…» on another player (multiplayer). */
  freeActionsBetweenPlayers: boolean;
  /** The master of a multiplayer game (T37): the wanderer who created it, `io` until accounts exist (T44). Never changes. */
  master?: string;
  /**
   * Who is charged for the match's calls (T372, ADR-0188), multiplayer only: absent (`shared`) each wanderer their own and the common
   * ones split among the connected (ADR-0081); `master` every call, of the world and of the wanderers, to the master. Unlike the rest of
   * the game it is the lobby's: the master sets it before entering, and it is fixed while a match is under way (ADR-0133).
   */
  expenses?: GameExpenses;
}

/** The expenses of the match (T372, ADR-0188): `shared` is what is absent, as before the choice existed. */
export type GameExpenses = 'shared' | 'master';

/** What the master sets in the lobby (T247, T372): the knobs of `universe.json → ai`, and of the game the expenses only. */
export type LobbySettings = AiSettings & { game?: { expenses?: GameExpenses } };

export interface ChunkInfo {
  name: string;
  description: string;
  /** What one sees arriving there (T838), as the kernel says it of a loaded place (`Kernel.chunkHere`); never in a plan: it is its region's or its environment's. */
  glance?: string;
  /** The name of the water of the place (T662, ADR-0346): of its region, from the reserve of the names; absent, the water has none. */
  water?: string;
}

export interface GeneratedRune {
  line: string;
  col: number;
  row: number;
}
