// Chunks. The Cartographer no longer draws grids (models cannot count cells): it chooses the
// environment (a MarkovJunior layout program), names the place and says what lives there, inside or
// outside lots. The kernel runs the program, guarantees paths and places entities.
// At genesis the Cartographer writes the layout programs themselves.

import type { Schema } from '../ai/models';
import type { CardStamp } from '../cards';
import type { EnvironmentDef, ChunkInfo, TerrainDef } from '../types';
import type { MjNode } from '../mj';
import { sizeOf, type SizeTier } from '../../mj/classes';
import { GLANCE_ASK } from '../glance';
import { internalName, internalValues } from '../internalNames';
import { paletteSummary, type Council } from './council';
import { CROSSINGS, DEPTHS, physicsOf, STILL_DAY, TERRAIN_LIMITS, type Geography, type Planet } from '../nature';
import { environmentBand } from '../planets';
import type { Roughness } from '../network';
import { readStreet } from '../streets';
import type { PlacedThing } from '../placedthings';
import { BIOMES, NO_STRUCTURE, OTHER_ROLE, readBiomes, readRole, ROLE_NOTE, ROLES, type CommonsSpec, type DistributionSpec, type Role } from '../distributions';
import { NAME_KIND_NOTE, NAME_KINDS, SIGN_ROLES, type NameKind } from '../names';
import { knownStampShapes, MEDIUM_LOT, STAMP_LIMITS, type StampDef } from '../stamps';
import { readWorldLexicon, worldOrigin } from '../worldlexicon';

/**
 * What the Cartographer is told at the Genesis of an archipelago (T443, ADR-0230): the shores are most of its places, so among its environments
 * those of the coast, with the stamp of the harbour where a ship moors.
 */
export const ARCHIPELAGO_ENVIRONMENTS =
  'This world is an archipelago in the open sea: most places stand on a shore. Among the environments, those of its coasts: a harbour (the stamp "harbour": a pier from the shore out to where the water is deep, where a ship moors, with reefs off it; houses and stores around it), a lighthouse on a cape (a "tower"), a shipyard, a beach with wrecks, a coast of reefs (a terrain of reef: rock just under the water, swum over, where a ship runs aground).';

/**
 * What the Cartographer is told at the Genesis of a world of the void (T450, § 2.9): stations, asteroids and the planets below,
 * without ever writing the void code `~` in any program.
 */
export const VOID_ENVIRONMENTS =
  'This world is in the void among the stars: stations (deck plating "p") and asteroids (dust "s", rock "r", ice "n") float in the void ("~", kept by the kernel: NEVER write "~" in any program), and capsules travel between them and the planets below. Include environments for stations (station modules with corridors and rooms, a hangar or docking bay, a glass greenhouse, a deck market or workshop), for asteroids (an asteroid mine, bare crater rock with "air": false), and for the surfaces of the planets below (settlements, frontier plains, ice or wilderness matching their climates).';

/**
 * Where a thing of a plan stands (T310b, `dove-piano`): inside the lots, outside them, anywhere; `under` (T417, ADR-0091 point 4) in the cellar
 * of a structure the plan asks with one, on its floors under the ground reached from the door; without a cellar, inside; `enclave` (T474,
 * ADR-0250) in a part of the place only a cliff parts from its paths (a ledge, a mesa), where the roughness keeps one; without, anywhere;
 * `underwater` (T480, ADR-0259) on the seabed under swimmable water in a true-relief world (sunken chests, anchors, ruins, reefs); without, outside.
 */
export type Where = 'inside' | 'outside' | 'anywhere' | 'under' | 'enclave' | 'underwater';

export interface PlacedObject {
  module: string;
  where: Where;
  /** The individual the master declared whom this character is (T376): written by the kernel, never by the Cartographer. */
  individual?: string;
  /**
   * The home of an individual in the place (T819, ADR-0444; `PlaceHome`): the lot of their household's house, or, in a complex, which of its
   * dwellings. Written by the kernel with the household; absent (a plan of before, who the master declared), their home is found by their name.
   */
  home?: number;
  /** The name on a shop's sign (T662, ADR-0346): a name of the reserve the kernel gave, read without a call. Written by the kernel, never by the Cartographer. */
  sign?: string;
}

/** The water of a tile that has flowed (T51b): its bed, its water (levels), the tile it was before it became water. */
export type WaterRecord = [number, number] | [number, number, string];

/** A house a venture builds on free ground (T245e): in the plan of its place, so whoever draws the place (a client too) has it. */
export interface PlannedHouse {
  origin: string;
  x: number;
  y: number;
  model: string;
  seed: number;
  yaw: number;
  class: string;
  /** Its size (T718): `medium` for the common house the families build since the metre (the Medium structure); absent, its class's own. */
  size?: 'medium';
  concept: string;
  stage: number;
}

export interface ChunkPlan {
  place: ChunkInfo;
  /** Layout (environment) id. */
  layout: string;
  objects: PlacedObject[];
  /** Names of items lying around. */
  ground: string[];
  /** Entities that do not exist yet: the Forge will create them; `takeable` (T292) if the Cartographer said whether a wanderer can carry it elsewhere. */
  fresh: Array<{ concept: string; where: Where; takeable?: boolean }>;
  /** Rune fragments (lines from the catalogue) to scatter. */
  runes: string[];
  /**
   * Structures the place has (ADR-0043): each becomes a whole model one enters, set on a lot of the
   * environment (the largest first); the Sculptor writes the ones that do not exist yet. Their size (ADR-0092)
   * is a size of D&D, fitted by the kernel to the lot and to the rarity of the two largest.
   */
  structures?: PlanStructure[];
  /** Tiles changed after the layout (by effects, spells, Lua): cell index → tile code. */
  edits?: Record<string, string>;
  /** The day of the world each edit was written (T245b, ADR-0140): what ripens counts from there. An edit without one is of today. */
  days?: Record<string, number>;
  /** The stage of the building of a lot that a venture is putting up again (T245e, ADR-0148): lot origin → 0..1. Absent: standing. */
  stages?: Record<string, number>;
  /** The houses the ventures build on free ground (T245e): where, which model and seed, and their stage. */
  houses?: PlannedHouse[];
  /** When it was last left (T245f, ADR-0149): seconds of the world, only while nobody sees it; at the return the kernel says how long. */
  seen?: number;
  /** The ground dug (negative) or raised after the layout (T51b): cell index → levels. */
  digs?: Record<string, number>;
  /** The water that has flowed (T51b, `water.ts`): cell index → its bed and its water (levels), and the tile it was before it became water. */
  water?: Record<string, WaterRecord>;
  /** Who planned the place and who paid for it (T36). */
  card?: CardStamp;
  /**
   * The block this place is part of (T370, ADR-0206): its top-left place, and its side in places and its lot in tiles when they are not
   * 2 and 25 (T404: 3 × 3 places and a lot of 50 for the author's fort at 10 voxels a tile). All its places carry it, written by the kernel
   * when a place's Gargantuan structure takes the lot; the plan of that place has the structure, the others are the kernel's own, planned
   * at once without a call. The lot's cells are reserved in the layout of each.
   */
  block?: { x: number; y: number; side?: number; lot?: number };
  /**
   * The voxels a tile of the structures its stamps cut their buildings for (T407, ADR-0211): 16 (`STRUCTURE_VPT`), written by the kernel
   * on every plan it makes, so a Large structure stands inside its lot; absent, a plan of before, whose stamps were cut at 20 and stay so
   * (its edits, its things and the forms of its lots are per tile).
   */
  vpt?: number;
  /**
   * The strata under its ground (T418, ADR-0091 point 5): `STRATA_DEPTH` rows of `S × S` codes of the generator's `strata`, the first row the
   * first tile under the ground; written by the kernel from the draft when the place is planned. Absent, a plan of before: the draft says them again.
   */
  strata?: string[];
  /**
   * How its strata are made (T478, ADR-0249): `STRATA_DEPTH` (6) for a new plan, its rows by its environment's program over the draft (or the
   * draft's, without one); absent in a plan of before, whose strata are the draft's 4 (`strataDepthOf`). Written only by the kernel.
   */
  strataDepth?: number;
  /**
   * The mark of the layout that swims (T438, ADR-0224): true, written by the kernel on every plan it makes, the water one swims joins the
   * place and is never dug; absent, a plan of before, whose layout keeps the paths it dug on the water (they are its bridges and piers).
   */
  swim?: boolean;
  /**
   * The mark of the climates (T510, ADR-0261): true, written by the kernel on every plan it makes, its draft has only the climates its world
   * (or its planet) admits; absent, a plan of before, laid again on the draft it was planned on, every climate of the generator.
   */
  climates?: boolean;
  /**
   * The mark of the nature in the draft (T541): true, written by the kernel on every plan it makes, the generator drew its draft with the
   * world's relief and geography (the bare rock of the massifs in a world of true relief, the land inside the islands of an archipelago);
   * absent, a plan of before, laid again on the draft it was planned on, which saw neither (`world.nature()` reached the generator as a
   * userdata its check took for nothing).
   */
  nature?: boolean;
  /**
   * What the modules put in it to stay (T775, ADR-0428; `world.place`, placedthings.ts): each thing with its number, its module, where it stands
   * and its turn, the module that put it there and the wanderer whose doing it was; and the number the next one takes, never given twice.
   */
  placed?: PlacedThing[];
  placedNext?: number;
  /**
   * The mark of the hydrography (T702, ADR-0376): true, written by the kernel on every plan it makes in a world that has one, its draft and
   * its levels have the course of the waters of its sheet (the rivers between their fronts, the lakes in their hollows), which no program of
   * its environment writes on; absent, a plan of before, laid again on the draft it was planned on, with the rivers and the ponds its
   * generator drew.
   */
  hydro?: boolean;
  /**
   * The mark of the wide streets (T548, ADR-0271): true, written by the kernel on every plan it makes, its roads (where the code the layout
   * digs with is a road by its name) are 2-4 tiles wide with the sidewalk at their sides (`widenStreets`); absent, a plan of before, whose
   * roads stay as they were laid (its things and its edits are per tile).
   */
  streets?: boolean;
  /**
   * The mark of the cut of the layout (T550, ADR-0284): true, written by the kernel on every plan it makes, its tiles whose terrain digs
   * (`TerrainDef.cut`) go down one or two levels within the step (`cutLevels`); absent, a plan of before, whose levels stay as they were
   * (its things and its edits stand where they stood).
   */
  cuts?: boolean;
  /**
   * The mark of the buildings from the metre (T718, ADR-0377): true, written by the kernel on every plan it makes; every lot of it is a
   * structure's, the lots under 7 hold the Medium structure of 4 × 4 tiles at 16 (the common house of a small lot the Medium one, `MEDIUM_HOUSE`),
   * a structure is never smaller than Medium, and its stamps draw the huts and the stable of a pen 4 × 4; absent, a plan of before, whose lots
   * keep their classes (`building` under 5) and the houses they wore, until the library has the Medium common house.
   */
  metric?: boolean;
  /**
   * The mark of an environment dug in the rock (T743, ADR-0440): true, written by the kernel on a new plan whose environment lays a stamp that is
   * (`StampDef.dug`: the dungeon, the lair); its halls and corridors are a place one walks, never a lot a structure stands on (a house set over
   * them was shut by the rock left between the halls). Absent, a plan of before: it keeps its houses.
   */
  carved?: boolean;
  /**
   * The mark of the stamps drawn by a program (T780, ADR-0446): true, written by the kernel on every plan it makes; its dungeon and its lair are
   * drawn by the programs of `world.stamps` on the land the place has (stampprogram.ts); absent, a plan of before, drawn again as it was by the two
   * procedures of the kernel (its things and its edits are per tile).
   */
  stampPrograms?: boolean;
  /**
   * Its land is the draft's (T837): no program of its environment runs, for the great work of its land (a castle, `QuarterSpec.role`) stands on it or
   * beside it, and what the environment would draw in tiles is that work. Written by the kernel; absent, the environment lays the place out.
   */
  land?: boolean;
  /**
   * The mark of doors onto the foot network (T810): true, written by the kernel on every new plan it makes; every lot stands only where its
   * door opens onto land reachable on foot (otherwise turned to a walkable side, or left empty). Absent on already-seen plans, whose layout
   * stays as it was, with a footbridge laid only where one suffices to open a door.
   */
  footDoors?: boolean;
  /**
   * The mark of the nets of the world (T730, ADR-0396; `netsign.ts`): written by the kernel on every plan it makes in a world that has
   * kinds of net (on its home band), the texts of the seats of its four sides and of the nodes of its four corners as the place was laid
   * with them, and what the district made of the place (`role`). The place is laid again from these, whatever the graph of the nets says
   * since; the places composed beside it take from them the side and the corners they share. Absent, a plan of before the nets: no seat
   * is laid on it, and none on the borders it has.
   */
  nets?: import('../netsign').PlanNets;
  /**
   * The things on the spots of its seats (T731, ADR-0399; netspots.ts): the furniture of its sidewalks, the signs with the names of its
   * streets, the vehicles of its parking lane, written by the kernel the first time the place is laid with a seat and read without trusting
   * them; each has its origin (`#k<n>`). Absent where the place has no seat or was laid before; empty, a seat with nothing on it.
   */
  spots?: import('../netspots').PlanSpot[];
  /**
   * How rough the place is for the rule 10 of the steps (T474, ADR-0250): written by the kernel when the plan is made in a region of the master
   * that says it (`Region.roughness`); absent, the roughness its relief measures. A region changed later does not move the places it had.
   */
  roughness?: Roughness;
  /**
   * The instances of cover that became things of the world (T545, ADR-0269; `Kernel.uncover`, `readUncovered`): the tile, the program and
   * which instance of it, the module of the thing and its seed. The kernel puts the thing at the instance's point when the place is laid out,
   * and the instance is not drawn as cover any more. Written only by the kernel, at most `MAX_UNCOVERED`.
   */
  uncovered?: import('../cover').Uncovered[];
  /**
   * A place without a proper name (T662, ADR-0346): composed by the kernel when the reserve of the names (`world/names.json`) had none for it, it
   * is called as its region or its environment. The kernel gives it one the first time the reserve has one for it (`Kernel.nameLate`), and the
   * mark goes. Written only by the kernel.
   */
  unnamed?: true;
  /**
   * How many households the place still has room for and the reserve had nobody for (T819, ADR-0444): they come the first time it is loaded with
   * somebody for them, as a name does. 0 once they are all there, or once a wanderer has seen the place: then nobody comes any more. Absent, a
   * plan of before. Written only by the kernel.
   */
  awaits?: number;
  /**
   * The promise bound to this place (T667, ADR-0351; `world/promises.json`): its id, and `shut` while it is not written: the building of its
   * largest lot stands closed, its door barred (the shell), until the library has what was said; then the mark goes and its people come in,
   * the outside as it was. Written only by the kernel.
   */
  promise?: import('../promises').PlanPromise;
  /**
   * What a wanderer has seen of the place (T667, the way B of ADR-0351): the buildings entered, the individuals met, the containers opened. The
   * completion of the unseen never touches them. Written only by the kernel.
   */
  seenParts?: import('../promises').SeenParts;
  /**
   * The precinct this place is one of (T742, ADR-0402; `precinct.ts`): which, its top-left place, the letter its program left on the place,
   * the courses of its inner seat on it, its lot with the level and the turn of what stands on it, the code of its yard. Written only by the
   * kernel when the precinct is composed, all its places together; the place is laid again from it.
   */
  precinct?: import('../precinct').PlanPrecinct;
  /**
   * The revision of the works sites of the nets (T733, ADR-0403; `netsite.ts`): on a place seen before its world had nets, the seats a works
   * site lays on its sides and the nodes at its corners (texts, as `nets` has them), and of each site its stage. The place is not composed
   * again: only the free tiles of the strip change, stage by stage. Written only by the kernel, all the places of a span together.
   */
  works?: import('../netsite').PlanWorks;
  /**
   * The delve under this place (T736, ADR-0406; `delve.ts`): which, its footprint, its block, the levels of its floors, the tiles of its
   * layers (the steps of its mouth, then a floor each), the pits and the tiles kept of its mouth, its shafts, the things of its halls and
   * what stands at its mouth. Written only by the kernel, copied from the registry of the delves (`world/delves.json`) when the place is
   * composed; the place is laid again from it, whatever the library says since.
   */
  delve?: import('../delve').PlanDelve;
}

/**
 * A structure of a plan (ADR-0043): its concept, its size of D&D (ADR-0092), and whether it has a cellar (T417, ADR-0091 point 4): then the
 * `ModelDirector` asks its model with one (1 tile, 2 for the rare sizes), if it grows by rules, and the things `under` go down there.
 */
export interface PlanStructure {
  concept: string;
  size?: SizeTier;
  cellar?: boolean;
  /**
   * The seed of a structure of the world worn again (T495, ADR-0247): written by the kernel when the plan is new and its concept is one the
   * library has (`reuseSeed`, from the place), never by the Cartographer; absent, the seed of its lot (`seedFor`), as ever.
   */
  seed?: number;
  /**
   * A complex (T592, ADR-0297): the name of the massing of the universe's module it is woven from, written by the kernel when the plan is new
   * (until the Cartographer chooses them by region, M5), never by the Cartographer; its concept is the massing's.
   */
  complex?: string;
  /** The quarter of its region (T595), with a complex: the kernel's, from the atlas; its buildings draw their typologies by its weights. */
  quarter?: string;
  /**
   * What a new structure does (T663, ADR-0347), on the closed axis of the roles (ADR-0345), and whether the world has one of it only (a station,
   * a palace): the Cartographer says them of a concept new to the world, and the kernel writes them on the entry of its model the first time a
   * place wears it (`Kernel.dressStructure`). A structure the library has keeps its entry's.
   */
  role?: Role;
  unique?: boolean;
  /**
   * The model of the library it wears by its id (T742, ADR-0402): written by the kernel for the lot of a precinct (the grandstand of a
   * hippodrome), where the library has it; absent, or not in the library, the model its concept names.
   */
  model?: string;
}

export const WHERE: Where[] = ['inside', 'outside', 'anywhere', 'under', 'enclave', 'underwater'];
/** Where a thing stands, as the Cartographer wrote it (or a plan of before T310b, in Italian): one of `WHERE`, `anywhere` otherwise. */
export const whereOf = (w: unknown): Where => {
  const said = internalName('dove-piano', String(w ?? ''));
  return WHERE.includes(said as Where) ? (said as Where) : 'anywhere';
};

/**
 * A structure of a plan, as the Cartographer wrote it or as a saved plan has it: a size of D&D, or `importante`
 * of the plans before ADR-0092 (the castle of then is Huge); its cellar only if said true (T417).
 */
export function readStructure(s: any): PlanStructure {
  // A plan of before the contract 0.4 says `taglia` and `concetto`; a size in the Italian of 0.1 is still the one it means.
  const size = sizeOf(internalName('taglie', String(s?.size ?? s?.taglia ?? '').trim().toLowerCase()))?.id ?? (s?.importante === true ? 'huge' : undefined);
  // The seed of a structure worn again (T495) is the kernel's: a whole number of its span, else none.
  const seed = typeof s?.seed === 'number' && Number.isInteger(s.seed) && s.seed >= 1 && s.seed < 2 ** 31 ? s.seed : undefined;
  // A complex (T592) is named by a simple name of a massing.
  const complex = typeof s?.complex === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(s.complex) ? s.complex : undefined;
  // Its quarter (T595), only with a complex: a simple name of a quarter of the module.
  const quarter = complex && typeof s?.quarter === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(s.quarter) ? s.quarter : undefined;
  // Its role and whether it is unique (T663): a role of the axis, true only if said true.
  const role = readRole(s?.role);
  // The model of a precinct's lot (T742): a simple id of the library.
  const model = typeof s?.model === 'string' && /^[a-z0-9][a-z0-9-]{0,40}$/.test(s.model) ? s.model : undefined;
  return { concept: String(s?.concept ?? s?.concetto ?? '').trim(), ...(size ? { size } : {}), ...(s?.cellar === true ? { cellar: true } : {}), ...(seed !== undefined ? { seed } : {}), ...(complex ? { complex } : {}), ...(quarter ? { quarter } : {}), ...(role ? { role } : {}), ...(s?.unique === true ? { unique: true } : {}), ...(model ? { model } : {}) };
}

/** The types of an environment (T310b, `tipi-ambiente`), as the Cartographer's schemas list them. */
export const ENVIRONMENT_TYPES: Array<EnvironmentDef['environment']> = ['outdoor', 'indoor', 'mixed'];

/** The type of an environment as the Cartographer wrote it (or in the Italian of before T310b): one of the three, `outdoor` otherwise. */
export const environmentTypeOf = (t: unknown): EnvironmentDef['environment'] => {
  const said = internalName('tipi-ambiente', String(t ?? ''));
  return (ENVIRONMENT_TYPES as string[]).includes(said) ? (said as EnvironmentDef['environment']) : 'outdoor';
};

/** Schema of a new stamp shape written by the Cartographer (`new_stamps`, T779): a grid of role letters within `STAMP_LIMITS`. */
const NEW_STAMP_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    id: { type: 'STRING', description: 'short English lower-case id (2-32 chars, letters/digits/-/_), never an existing stamp' },
    description: { type: 'STRING', description: 'one short line describing what the shape draws' },
    rows: {
      type: 'ARRAY',
      items: { type: 'STRING' },
      description: `rectangular grid of 1-${STAMP_LIMITS.maxSide} rows × 1-${STAMP_LIMITS.maxSide} cols of role letters (W wall, F indoor floor, D door, ~ water, B bridge, G ground, R road, K rock, X fence, P pier, E reef, . leave ground as is); every building at least ${MEDIUM_LOT}×${MEDIUM_LOT} walls included, every indoor floor enclosed with a door reachable from outside`,
    },
  },
  required: ['id', 'rows'],
};

/** Parses candidate new stamp shapes from a Cartographer answer without trusting them (validated by `stampShapeErrors`). */
function readNewStamps(raw: unknown, max: number): Array<{ id: string; def: StampDef }> {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, max).map((s: any) => {
    const id = typeof s?.id === 'string' ? s.id.trim().toLowerCase() : '';
    const desc = typeof s?.description === 'string' && s.description.trim() ? s.description.trim().slice(0, STAMP_LIMITS.maxDesc) : undefined;
    const def: StampDef = {
      ...(desc ? { description: desc } : {}),
      ...(s?.rows !== undefined ? { rows: s.rows } : {}),
      ...(s?.house !== undefined ? { house: s.house } : {}),
    };
    return { id, def };
  });
}

/** What the Cartographer is told of a great work by its role (T837), where the role's own note says less than a whole work of it is. */
const GREAT_WORK_NOTE: Partial<Record<Role, string>> = { defense: 'a castle, a citadel, a fortress with its walls and its keep: never a village with a watch tower nor a barracks' };

/** A role an environment may say it is a great work of (T837, T846): what the author's premises say such a work is, where they do. */
export interface WorkRole {
  role: Role;
  about?: string;
}

/** The field of an environment that is one great work, whole (T837), where the world's complexes can build one: of what role. Nothing where they cannot. */
const roleField = (works: readonly WorkRole[]): Record<string, Schema> =>
  works.length ? { role: { type: 'STRING', enum: works.map((w) => w.role), description: `only for an environment that is one great work, whole: ${works.map((w) => `"${w.role}" ${GREAT_WORK_NOTE[w.role] ?? w.about ?? ROLE_NOTE[w.role] ?? ''}`).join('; ')}. The kernel builds that work once in its land; leave it out for everything else, whatever its name` } } : {};

/**
 * The schema of the environments of the Genesis; with planets (T713) each says the band of the world its places are on; with `works` (T837, the roles
 * of the great works the world's complexes can build) one that is such a work, whole, says which.
 */
const layoutsSchema = (planets: number, works: readonly WorkRole[] = []): Schema => ({
  type: 'OBJECT',
  properties: {
    new_stamps: {
      type: 'ARRAY',
      items: NEW_STAMP_SCHEMA,
      description: 'optional: up to 3 new stamp shapes when this world needs a recurrent structure none of the existing stamps gives; environments below may then use {"type":"stamp","shape":"<id>"}',
    },
    environments: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          name: { type: 'STRING' },
          description: { type: 'STRING', description: 'what it is, for the Council' },
          glance: PLACE_GLANCE,
          type: { type: 'STRING', enum: ENVIRONMENT_TYPES },
          program_json: { type: 'STRING', description: 'the MarkovJunior program as JSON' },
          air: { type: 'BOOLEAN', description: 'false only for a place with no air to breathe (a flooded shaft, a toxic cavern, the open rock of an airless body); leave it out otherwise' },
          street_width: { type: 'NUMBER', description: 'only where the roads of its places are streets of a town or a city: how many tiles wide, 2-4 (a lane 1); leave it out otherwise' },
          biome: { type: 'ARRAY', items: { type: 'STRING', enum: [...BIOMES] }, description: 'the grounds of the draft its places stand on (a wood on forest, a harbour on water and sand, a village on grassland); outside the regions it is drawn only there' },
          ...(planets > 0 ? { band: { type: 'INTEGER', description: `where its places are: 0 the orbit (stations, asteroids), 1-${planets} the surface of that planet; it is drawn only there` } } : {}),
          ...roleField(works),
        },
        required: ['id', 'name', 'description', 'glance', 'type', 'program_json', 'biome', ...(planets > 0 ? ['band'] : [])],
      },
    },
  },
  required: ['environments'],
});

/** What the Cartographer is told of the air in a world that counts the breath (T446, T450). */
const BREATH_ENVIRONMENTS = 'In this world bodies count their breath: where there is no air it runs out. Say "air": false of an environment whose places have none (the open rock of an airless body, an asteroid mine, a flooded shaft); a station, a dome, a ship hold the air. Most places have air.';

/** How wide the Cartographer said the streets of an environment are (T548, ADR-0271), read without trusting; nothing if it did not say. */
function streetField(width: unknown): { street?: { width: number } } {
  const w = readStreet({ width }).width;
  return w !== undefined ? { street: { width: w } } : {};
}

export interface DesignedEnvironments {
  environments: Array<{ id: string; def: EnvironmentDef } | { id: string; error: string }>;
  stamps: Array<{ id: string; def: StampDef }>;
}

/** Genesis: the Cartographer writes the environments of this world as rewrite programs (and optional new stamp shapes). */
export async function designEnvironments(
  c: Council,
  palette: Record<string, TerrainDef>,
  feedback = '',
  music: Array<{ name: string; environments: string[] }> = [],
  geography?: Geography,
  breath = false,
  planets: readonly Planet[] = [],
  stamps?: Readonly<Record<string, StampDef>>,
  works: readonly WorkRole[] = [],
): Promise<DesignedEnvironments> {
  const planetHint =
    planets.length > 0
      ? `Planets below the orbit (${planets.length}): ${planets.map((p, i) => `planet ${i + 1} (${p.climates?.join('/') || 'all climates'}, gravity ${p.gravity}×)`).join('; ')}. Say the band of each environment: 0 for the orbit's stations and asteroids, the planet's number for its surface; every planet needs some of its own, and the orbit never has a planet's.`
      : '';
  const availableStamps = knownStampShapes(stamps);
  const raw = await c.ask<{ new_stamps?: unknown; environments: Array<{ id: string; name: string; description: string; glance?: unknown; type: string; program_json: string; air?: unknown; street_width?: unknown; biome?: unknown; band?: unknown; role?: unknown }> }>(
    'cartographer',
    'genesis.layouts',
    [
      'Write 10-14 environments for the places of this world, each as a MarkovJunior rewrite program (see your role for the syntax) that transforms the procedural draft.',
      'Variety, in the age of the bible! Needed: where people live (more than one kind: from the stone village to the quarter of blocks of flats, as the world has it), where they work and farm, the nature that remains in this world (woods, jungles, deserts, mountains, lakes and coasts, or what they made of them), and special places with the kernel\'s stamps. Plus one big interior with several rooms. The draft is nature: a densely built environment clears it first.',
      `Available stamps: {"type":"stamp","shape":…} with shape among ${availableStamps.join(', ')} (see the role). A stamp is a shape, not an age: its id stays in the program, the name and description of the environment are yours to decide and "codes" gives it the materials of this world. If this world needs a recurrent structure shape none of them gives (a ziggurat, a frontier block, an amphitheatre), you may define up to 3 new shapes in "new_stamps" (rows of role letters, see the role) and use them here.`,
      // An archipelago (T443, ADR-0230): its shores are most of its places, and what is made on them.
      geography === 'archipelago' && ARCHIPELAGO_ENVIRONMENTS,
      // The void (T450, § 2.9): stations, asteroids and planetary surfaces.
      geography === 'void' && VOID_ENVIRONMENTS,
      planetHint,
      breath && BREATH_ENVIRONMENTS,
      `Usable terrain codes:\n${paletteSummary(palette)}`,
      // The music that came with the cards (T295) plays where an environment's id contains one of its words.
      music.length && `Music is already written for the environments whose id contains: ${music.slice(0, 20).map((m) => `${m.environments.map((e) => `"${e}"`).join(' or ')} (${m.name})`).join('; ')}. When one of yours is that kind of place, put that word in its id.`,
      feedback && `SOME PROGRAMS WERE INVALID, fix them: ${feedback}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
    layoutsSchema(planets.length, works),
    { data: { palette, geography, breath, planets, ...(works.length ? { works } : {}) }, temperature: 0.7 },
  );
  const environments = (raw.environments ?? []).map((a) => {
    const id = String(a.id ?? '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 24) || 'ambiente';
    try {
      const program = JSON.parse(a.program_json) as MjNode;
      const biome = readBiomes(a.biome);
      // The band (T713): only a whole one of this world's; another is left, and the environment stands on every band.
      const band = environmentBand(a.band, planets.length);
      // What it is for, where it is a great work the world can build (T837); anything else is left.
      const role = works.some((w) => w.role === a.role) ? readRole(a.role) : undefined;
      return { id, def: { name: String(a.name), description: String(a.description), ...c.glance(a.glance), environment: environmentTypeOf(a.type), program, ...(a.air === false ? { air: false as const } : {}), ...streetField(a.street_width), ...(biome ? { biome } : {}), ...(band !== undefined ? { band } : {}), ...(role ? { role } : {}) } };
    } catch (e) {
      return { id, error: `${id}: program_json non è JSON valido (${(e as Error).message})` };
    }
  });
  return { environments, stamps: readNewStamps(raw.new_stamps, 3) };
}

/** The directions of the compass as the Cartographer writes them (T310b, `direzioni`): never `here`. */
const DIRECTIONS = internalValues('direzioni').filter((d) => d !== 'here');

/** What one sees arriving in a place (T838, ADR-0458): the line under its name. */
const PLACE_GLANCE: Schema = { type: 'STRING', description: `${GLANCE_ASK}: here, what one sees arriving in one of its places` };

const REGION_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING', description: 'proper name of the region, in the language of the world (e.g. «Rocca di Montenero», «Dune del Sale», «Darsena Vecchia»)' },
    description: { type: 'STRING', description: 'what the region is, for the Council' },
    glance: PLACE_GLANCE,
    environment: { type: 'STRING' },
    direction: { type: 'STRING', enum: DIRECTIONS },
    distance: { type: 'INTEGER', description: 'in places from the starting point (2-12)' },
    radius: { type: 'INTEGER', description: '1 = a place and its neighbours, 2-3 = a wide zone (deserts, jungles, seas)' },
  },
  required: ['name', 'description', 'glance', 'environment', 'direction', 'distance', 'radius'],
};

export interface RegionDraft {
  name: string;
  description: string;
  /** What one sees arriving there (T838). */
  glance?: string;
  environment: string;
  /** A direction of the compass, as an id (`north-east`); one in the Italian of before is read as the same (`directionVector`). */
  direction: string;
  distance: number;
  radius: number;
}

export interface PlanetDraft {
  band: number;
  name: string;
  description?: string;
}

export interface AtlasDraft {
  regions: RegionDraft[];
  planets: PlanetDraft[];
}

const PLANET_NAME_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    band: { type: 'INTEGER', description: 'planet number (1, 2, 3…)' },
    name: { type: 'STRING', description: 'short proper name of the planet in the language of the world (no numbers, inside the fourth wall)' },
    description: { type: 'STRING', description: 'one short line describing the planet' },
  },
  required: ['band', 'name'],
};

/** Genesis: the Cartographer draws the geography — where the castle is, the desert, the elves' wood — and names the planets if the world has them (T450). */
export async function drawAtlas(
  c: Council,
  layouts: Array<{ id: string; name: string; description: string }>,
  planets: readonly Planet[] = [],
): Promise<AtlasDraft> {
  const ids = layouts.map((l) => l.id);
  const planetPrompt = planets.length
    ? [
        `This world also has ${planets.length} planets below the orbit, reached by capsule. Give each one a short, memorable proper name (in the language of the world, consistent with the bible, never a number or a word of our world behind the game) and a one-line description in "planets":`,
        ...planets.map((p, i) => `- band ${i + 1}: ${p.climates?.join(', ') || 'all climates'}, gravity ${p.gravity}× earth, ${p.day === STILL_DAY ? 'still light' : `day ${p.day}s`}${p.sea !== undefined ? `, sea level ${p.sea}` : ''}`),
      ].join('\n')
    : '';
  const baseSchema: Schema = {
    type: 'OBJECT',
    properties: {
      regions: { type: 'ARRAY', items: { ...REGION_SCHEMA, properties: { ...REGION_SCHEMA.properties!, environment: { type: 'STRING', enum: ids } } } },
      ...(planets.length ? { planets: { type: 'ARRAY', items: PLANET_NAME_SCHEMA } } : {}),
    },
    required: planets.length ? ['regions', 'planets'] : ['regions'],
  };
  const raw = await c.ask<{ regions?: RegionDraft[]; planets?: Array<{ band?: unknown; name?: unknown; description?: unknown }> }>(
    'cartographer',
    'genesis.atlas',
    [
      'Draw the geography of the world: 8-14 regions around the starting point (which is at the centre). Each one has a proper name, a sentence, an environment among the available ones, a direction and a distance (in places) from the centre, and a radius.',
      'Make it believable and of its age: the desert far from the lakes, what towers on a hill with a settlement nearby, the mountains to the north, the sea on one side; the farther you go, the stranger things are.',
      planetPrompt,
      `Environments:\n${layouts.map((l) => `- ${l.id}: ${l.name} — ${l.description}`).join('\n')}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
    baseSchema,
    { data: { layouts, ...(planets.length ? { planets: planets.map((p, i) => ({ band: i + 1, ...p })) } : {}) }, temperature: 0.8 },
  );
  const namedPlanets: PlanetDraft[] = (Array.isArray(raw.planets) ? raw.planets : [])
    .filter((p) => p && typeof p.name === 'string' && p.name.trim() && typeof p.band === 'number' && Number.isInteger(p.band) && p.band >= 1 && p.band <= planets.length)
    .map((p) => ({ band: p.band as number, name: String(p.name).trim(), ...(typeof p.description === 'string' && p.description.trim() ? { description: p.description.trim().slice(0, 200) } : {}) }));
  return { regions: (raw.regions ?? []).filter((r) => ids.includes(r.environment)).slice(0, 16).map(({ glance, ...r }) => ({ ...r, ...c.glance(glance) })), planets: namedPlanets };
}

/** A list of weights as the schemas write a map (Gemini takes no free keys): a key of `keys` and its weight. */
const weightList = (keys: readonly string[], key: string, what: string): Schema => ({
  type: 'ARRAY',
  items: { type: 'OBJECT', properties: { [key]: { type: 'STRING', enum: [...keys] }, weight: { type: 'NUMBER', description: `the share of ${what}, 0-100` } }, required: [key, 'weight'] },
});

/** A list of weights back to the map the module keeps: the last weight of a key wins, what is not a number is left to the validator. */
function weightMap(raw: unknown, key: string): Record<string, number> | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: Record<string, number> = {};
  for (const e of raw) if (e && typeof e === 'object' && typeof (e as Record<string, unknown>)[key] === 'string') out[(e as Record<string, string>)[key]] = (e as Record<string, number>).weight;
  return Object.keys(out).length ? out : undefined;
}

/** The task of the distributions at the Genesis (T661, ADR-0345): the Cartographer weighs the regions and the commons, once. */
export const DISTRIBUTIONS_TASK = 'genesis.distributions';

/** What the Cartographer wrote of the distributions, as the module keeps them, and which region takes which. */
export interface DistributionsDraft {
  distributions: DistributionSpec[];
  commons?: CommonsSpec;
  /** Region name → distribution id. */
  regions: Record<string, string>;
}

/**
 * Genesis (T661, ADR-0345; docs/design/mondo-dalla-libreria.md § 9): the Cartographer writes the distributions of the weights, the commons and
 * which region takes which distribution. The roles and the biomes are closed axes; the kernel validates (`distributionsErrors`) and gives back
 * the reasons in `feedback`.
 */
export async function drawDistributions(
  c: Council,
  input: {
    regions: Array<{ name: string; description: string; environment: string }>;
    environments: Array<{ id: string; name: string; description: string; biome?: string[] }>;
    quarters: string[];
    feedback?: string;
  },
): Promise<DistributionsDraft> {
  const free = input.environments.filter((e) => !input.regions.some((r) => r.environment === e.id));
  const schema: Schema = {
    type: 'OBJECT',
    properties: {
      distributions: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            id: { type: 'STRING', description: 'a simple id: lowercase letters, digits, hyphens' },
            name: { type: 'STRING', description: 'what the world calls such a land, in the language of the world' },
            structures: weightList([...ROLES, NO_STRUCTURE, OTHER_ROLE], 'role', 'the places whose largest building is of that role'),
            things: weightList([...ROLES, OTHER_ROLE], 'role', 'the things of that role among the things of a place'),
            ...(input.quarters.length ? { quarter: { type: 'STRING', enum: input.quarters, description: 'the quarter its built-up places are made of' } } : {}),
          },
          required: ['id', 'name', 'structures', 'things'],
        },
      },
      commons: {
        type: 'OBJECT',
        properties: {
          environments: weightList(free.length ? free.map((e) => e.id) : input.environments.map((e) => e.id), 'environment', 'the land outside the regions made of that environment'),
          structures: weightList([...ROLES, NO_STRUCTURE, OTHER_ROLE], 'role', 'the places whose largest building is of that role'),
          things: weightList([...ROLES, OTHER_ROLE], 'role', 'the things of that role'),
        },
        required: ['environments', 'structures', 'things'],
      },
      regions: { type: 'ARRAY', items: { type: 'OBJECT', properties: { region: { type: 'STRING', enum: input.regions.map((r) => r.name) }, distribution: { type: 'STRING' } }, required: ['region', 'distribution'] } },
    },
    required: ['distributions', 'commons', 'regions'],
  };
  const raw = await c.ask<{ distributions?: unknown; commons?: Record<string, unknown>; regions?: unknown }>(
    'cartographer',
    DISTRIBUTIONS_TASK,
    [
      'Weigh what the places of this world are made of, so that the kernel can compose every place from the library in a coherent proportion. Write 3-8 distributions (a kind of land: a market town, a fishing village, a holy hill, the wilds) and give each region of the atlas one of them; then the commons, the land outside the regions: how much of it is each free environment, and what its places have.',
      'Weights are shares, not counts: «dwelling 60, shop 30, worship 10» makes six places in ten have a dwelling as their largest building. "none" is a place whose largest lot keeps a common house; "other" what has no role, or a role you did not weigh. A role the land never has, leave it out.',
      `Roles:\n${ROLES.map((r) => `- ${r}: ${ROLE_NOTE[r]}`).join('\n')}`,
      `Regions:\n${input.regions.map((r) => `- ${r.name} [${r.environment}]: ${r.description}`).join('\n')}`,
      `Free environments (the commons; each drawn only on the grounds it stands on):\n${(free.length ? free : input.environments).map((e) => `- ${e.id}: ${e.name} — ${e.description}${e.biome?.length ? ` (on ${e.biome.join(', ')})` : ''}`).join('\n')}`,
      input.feedback && `SOME DISTRIBUTIONS WERE INVALID, fix them: ${input.feedback}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
    schema,
    { data: { regions: input.regions, environments: input.environments, free: free.map((e) => e.id), quarters: input.quarters }, temperature: 0.5 },
  );
  const distributions = (Array.isArray(raw.distributions) ? raw.distributions : []).map((d) => {
    const o = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>;
    const structures = weightMap(o.structures, 'role');
    const things = weightMap(o.things, 'role');
    return { id: String(o.id ?? '').trim().toLowerCase(), name: String(o.name ?? '').trim(), ...(structures ? { structures } : {}), ...(things ? { things } : {}), ...(typeof o.quarter === 'string' && o.quarter ? { quarter: o.quarter } : {}) } as DistributionSpec;
  });
  const cm = raw.commons && typeof raw.commons === 'object' ? raw.commons : undefined;
  const commons = cm ? ({ environments: weightMap(cm.environments, 'environment') ?? {}, ...(weightMap(cm.structures, 'role') ? { structures: weightMap(cm.structures, 'role') } : {}), ...(weightMap(cm.things, 'role') ? { things: weightMap(cm.things, 'role') } : {}) } as CommonsSpec) : undefined;
  const regions: Record<string, string> = {};
  for (const r of Array.isArray(raw.regions) ? raw.regions : []) if (r && typeof r.region === 'string' && typeof r.distribution === 'string') regions[r.region] = r.distribution.trim().toLowerCase();
  return { distributions, ...(commons ? { commons } : {}), regions };
}

/** The task of the reserve of the names at the Genesis (T662, ADR-0346): the Cartographer writes the proper names the kernel will give out. */
export const NAMES_TASK = 'genesis.names';

/** The commons in the schema of the names: the land outside the regions. */
export const COMMONS_REGION = 'commons';

/** The place names the commons ask at the Genesis, and when the enrichment fills them again (T666). */
export const COMMONS_NAMES = 10;
/** The river and lake names the world asks at the Genesis, and when the enrichment fills them again (T706). */
export const COMMONS_RIVERS = 12;
export const COMMONS_LAKES = 6;
/** The names of streets and of lines the commons ask (T835), at the Genesis and when the enrichment fills them again: a region whose own are spent draws there. */
export const COMMONS_ROADS = 16;
export const COMMONS_LINES = 4;

/**
 * How many names of each kind a region asks (§ 5: a name for every place it has, a few complexes, signs and waters), the commons a few more;
 * the streets of its towns a third of its places, a line (T731: the signs of the nets).
 */
export function namesWanted(radius: number): Record<NameKind, number> {
  const places = (2 * Math.max(1, Math.min(3, Math.round(radius) || 1)) + 1) ** 2;
  return { place: Math.max(4, Math.min(16, Math.round(places / 2))), complex: 2, shop: 4, water: 1, island: 0, river: 1, lake: 1, road: Math.max(3, Math.min(10, Math.round(places / 3))), line: 1 };
}

/**
 * Genesis (T662, ADR-0346; docs/design/mondo-dalla-libreria.md § 5): the Cartographer writes the reserve of the names, whole proper names of the
 * world, each of a kind, of a region (or of the commons) and of what it fits; the kernel gives them out as it composes the places and never
 * makes one up. What is written badly goes back with the reasons in `feedback` (`namesErrors`); `taken` are the names already written,
 * which no new one may be like.
 */
export async function drawNames(
  c: Council,
  input: {
    regions: Array<{ name: string; description: string; environment: string; radius: number }>;
    environments: Array<{ id: string; name: string; description: string }>;
    taken: string[];
    islands?: boolean;
    feedback?: string;
    /** Whether the commons are asked too (the Genesis); the enrichment asks one land at a time (T666). */
    commons?: boolean;
    /** Only rivers and lakes (T706, enrichment `names:waters`). */
    watersOnly?: boolean;
    /** Only streets and lines (T835, enrichment `names:ways`). */
    waysOnly?: boolean;
    /** Whether the world has streets, and lines on rails (T835): where it has none no name of one is asked. */
    ways?: { roads: boolean; lines: boolean };
    /** A world without ground rivers or lakes (the void, T706). */
    noWaters?: boolean;
    /** Hydrography traits for river and lake names (T706: dry beds / salt lakes / frozen rivers). */
    hydro?: { dryBeds?: boolean; frozen?: boolean };
  },
  opts: { task?: string; chi?: string } = {},
): Promise<Array<{ name: string; kind: string; region?: string; fits?: string; description?: string }>> {
  const commons = input.commons !== false;
  const watersOnly = input.watersOnly === true, waysOnly = input.waysOnly === true;
  const { roads, lines } = input.ways ?? { roads: false, lines: false };
  const askWaters = !input.noWaters;
  const kinds: NameKind[] = watersOnly
    ? ['river', 'lake']
    : NAME_KINDS.filter((k) => (k === 'road' ? roads : k === 'line' ? lines : !waysOnly) && (k !== 'island' || input.islands) && ((k !== 'river' && k !== 'lake') || (askWaters && commons)));
  const regionNames = watersOnly || waysOnly ? [] : input.regions.map((r) => r.name);
  const fits = [...new Set([...input.environments.map((e) => e.id), ...ROLES])];
  const schema: Schema = {
    type: 'OBJECT',
    properties: {
      names: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            name: { type: 'STRING', description: 'the whole proper name, in the language of the world, at most 48 characters' },
            kind: { type: 'STRING', enum: kinds },
            region: { type: 'STRING', enum: [...regionNames, ...(commons || watersOnly || waysOnly ? [COMMONS_REGION] : [])], description: `the region it belongs to${commons || watersOnly || waysOnly ? `; "${COMMONS_REGION}" for the land outside the regions (and for rivers and lakes)` : ''}` },
            fits: { type: 'STRING', enum: fits, description: 'a place: the environment it fits; a shop: its role (shop, craft, inn); a complex or a water: the environment; omit for rivers, lakes, streets and lines' },
            description: { type: 'STRING', description: 'only for a place: one line of what one sees there, in the language of the world' },
          },
          required: ['name', 'kind', 'region'],
        },
      },
    },
    required: ['names'],
  };
  const want = (r: { radius: number }) => namesWanted(r.radius);
  const nonEarth = worldOrigin(c.files).nonEarth;
  const worldWords = nonEarth ? readWorldLexicon(c.files) : [];
  const worldLexNote = nonEarth
    ? worldWords.length
      ? `This world is not Earth: when naming places, rivers, lakes or shops after local flora, fauna, food or materials, draw from this world's words (${worldWords.slice(0, 24).map((w) => w.word).join(', ')}) rather than ordinary terrestrial ones.`
      : 'This world is not Earth: avoid naming places, rivers, lakes or shops after ordinary terrestrial crops, fruits or farm animals.'
    : '';
  const hydroNote = askWaters && input.hydro?.dryBeds
    ? 'This is an arid land: rivers are few and dry into arroyos/seasonal streams, and lakes are mostly salt lakes and saline basins — name them accordingly.'
    : askWaters && input.hydro?.frozen
      ? 'This is a frozen land: rivers and lakes are ice-bound — name them accordingly.'
      : '';
  const raw = await c.ask<{ names?: unknown }>(
    'cartographer',
    opts.task ?? NAMES_TASK,
    [
      waysOnly
        ? 'Write proper names for the streets and the lines of this world (reserve of the ways): whole names the kernel writes on the signs at the corners and on the boards of the stops, never combining or inventing one of its own. All different: no name may sound like another, nor like any name already written.'
        : watersOnly
        ? 'Write proper names for the rivers and lakes of this world (reserve of the waters): whole names the kernel gives to rivers and lakes as they are mapped, never combining or inventing one of its own. All different: no name may sound like another, nor like any name already written.'
        : 'Write the reserve of the proper names of this world: whole names the kernel will give to the places, rivers and lakes as wanderers reach them, never combining or inventing one of its own. When the reserve runs out a place is called just as its region, so write many, all different: no name may sound like another, nor like a region, a person or a planet already named.',
      `Kinds:\n${kinds.map((k) => `- ${k}: ${NAME_KIND_NOTE[k]}`).join('\n')}`,
      watersOnly || waysOnly ? '' : `Signs only for the roles ${[...SIGN_ROLES].join(', ')} (say which in "fits").`,
      worldLexNote,
      hydroNote,
      !watersOnly && !waysOnly && input.regions.length ? `Regions (how many names each wants):\n${input.regions.map((r) => { const w = want(r); return `- ${r.name} [${r.environment}]: ${r.description} — ${w.place} places, ${w.complex} complexes, ${w.shop} shops, a water if its land has one${roads ? `, ${w.road} streets` : ''}${lines ? `, ${w.line} line` : ''}`; }).join('\n')}` : '',
      waysOnly
        ? `Write (region "${COMMONS_REGION}") ${[roads && `${COMMONS_ROADS} names of streets and roads (kind "road")`, lines && `${COMMONS_LINES} names of lines (kind "line")`].filter(Boolean).join(' and ')}.`
        : watersOnly
        ? `Write ${COMMONS_RIVERS} river names (kind "river", region "${COMMONS_REGION}") and ${COMMONS_LAKES} lake names (kind "lake", region "${COMMONS_REGION}").`
        : commons
          ? `The commons (region "${COMMONS_REGION}"): ${COMMONS_NAMES} places, each fitting one of these environments${askWaters ? `, ${COMMONS_RIVERS} rivers (kind "river"), ${COMMONS_LAKES} lakes (kind "lake")` : ''}${roads ? `, ${COMMONS_ROADS} streets and roads (kind "road")` : ''}${lines ? `, ${COMMONS_LINES} lines (kind "line")` : ''}, and 2 minor waters (kind "water"):\n${input.environments.map((e) => `- ${e.id}: ${e.name} — ${e.description}`).join('\n')}`
          : '',
      input.taken.length ? `Names already written (none may be like them): ${input.taken.slice(0, 120).join(', ')}` : '',
      input.feedback && `SOME NAMES WERE INVALID, write others in their place: ${input.feedback}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
    schema,
    { data: { regions: input.regions, environments: input.environments, taken: input.taken, kinds, commons, watersOnly, waysOnly, hydro: input.hydro }, temperature: 0.8, ...(opts.chi ? { chi: opts.chi } : {}) },
  );
  const byName = new Map(input.regions.map((r) => [r.name, r]));
  return (Array.isArray(raw.names) ? raw.names : []).flatMap((n) => {
    if (!n || typeof n !== 'object') return [];
    const o = n as Record<string, unknown>;
    const region = typeof o.region === 'string' && o.region !== COMMONS_REGION ? (byName.has(o.region) ? o.region : `?${o.region}`) : undefined;
    return [{ name: String(o.name ?? ''), kind: String(o.kind ?? ''), ...(region ? { region } : {}), ...(typeof o.fits === 'string' && o.fits ? { fits: o.fits } : {}), ...(typeof o.description === 'string' && o.description.trim() ? { description: o.description } : {}) }];
  });
}

/** The tasks of the enrichment the Cartographer writes (T666, ADR-0350): a region and its weights, the names of a land, a structure of a role. */
export const LIBRARY_REGION_TASK = 'library.region';
export const LIBRARY_NAMES_TASK = 'library.names';
export const LIBRARY_STRUCTURE_TASK = 'library.structure';

/** The id the schema offers for a distribution the Cartographer writes new, beside those the world has. */
export const NEW_DISTRIBUTION = 'new';

/** A distribution as the schemas write it (lists of weights: Gemini takes no free keys). */
const distributionSchema = (quarters: readonly string[]): Schema => ({
  type: 'OBJECT',
  properties: {
    id: { type: 'STRING', description: 'a simple id: lowercase letters, digits, hyphens; not one the world has' },
    name: { type: 'STRING', description: 'what the world calls such a land, in the language of the world' },
    structures: weightList([...ROLES, NO_STRUCTURE, OTHER_ROLE], 'role', 'the places whose largest building is of that role'),
    things: weightList([...ROLES, OTHER_ROLE], 'role', 'the things of that role among the things of a place'),
    ...(quarters.length ? { quarter: { type: 'STRING', enum: [...quarters], description: 'the quarter its built-up places are made of' } } : {}),
  },
  required: ['id', 'name', 'structures', 'things'],
});

/** A distribution of the schema back to the module's: the lists of weights as maps. */
function readDistributionDraft(raw: unknown): DistributionSpec | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  const structures = weightMap(o.structures, 'role');
  const things = weightMap(o.things, 'role');
  return { id: String(o.id ?? '').trim().toLowerCase(), name: String(o.name ?? '').trim(), ...(structures ? { structures } : {}), ...(things ? { things } : {}), ...(typeof o.quarter === 'string' && o.quarter ? { quarter: o.quarter } : {}) } as DistributionSpec;
}

/** What the roles are, for the prompts of the weights. */
const rolesText = () => `Roles:\n${ROLES.map((r) => `- ${r}: ${ROLE_NOTE[r]}`).join('\n')}`;
const WEIGHTS_RULE =
  'Weights are shares, not counts: «dwelling 60, shop 30, worship 10» makes six places in ten have a dwelling as their largest building. "none" is a place whose largest lot keeps a common house; "other" what has no role, or a role you did not weigh. A role the land never has, leave it out.';

/**
 * The weights of one land of the world that has none (T666, § 9 and § 11.1 of docs/design/mondo-dalla-libreria.md): a region of the atlas takes
 * one of the distributions the world has (`existing`) or a new one (`distribution`); the commons take the weights of their free environments.
 * The kernel validates (`distributionsErrors`) and gives back the reasons in `feedback`.
 */
export async function weighLand(
  c: Council,
  input: {
    region?: { name: string; description: string; environment: string };
    distributions: Array<{ id: string; name: string }>;
    environments: Array<{ id: string; name: string; description: string; biome?: string[] }>;
    quarters: string[];
    feedback?: string;
  },
  opts: { chi?: string } = {},
): Promise<{ existing?: string; distribution?: DistributionSpec; commons?: CommonsSpec }> {
  const ids = input.distributions.map((d) => d.id);
  const schema: Schema = input.region
    ? {
        type: 'OBJECT',
        properties: {
          existing: { type: 'STRING', enum: [...ids, NEW_DISTRIBUTION], description: `one of the distributions of the world that fits this region, or "${NEW_DISTRIBUTION}" to write one in "distribution"` },
          distribution: distributionSchema(input.quarters),
        },
        required: ['existing'],
      }
    : {
        type: 'OBJECT',
        properties: {
          commons: {
            type: 'OBJECT',
            properties: {
              environments: weightList(input.environments.map((e) => e.id), 'environment', 'the land outside the regions made of that environment'),
              structures: weightList([...ROLES, NO_STRUCTURE, OTHER_ROLE], 'role', 'the places whose largest building is of that role'),
              things: weightList([...ROLES, OTHER_ROLE], 'role', 'the things of that role'),
            },
            required: ['environments', 'structures', 'things'],
          },
        },
        required: ['commons'],
      };
  const raw = await c.ask<{ existing?: unknown; distribution?: unknown; commons?: Record<string, unknown> }>(
    'cartographer',
    LIBRARY_REGION_TASK,
    [
      input.region
        ? `Weigh what the places of the region «${input.region.name}» [${input.region.environment}] are made of — ${input.region.description} — so that the kernel composes every place of it from the library in a coherent proportion. Choose one of the distributions the world has when one fits; else write a new one.`
        : 'Weigh the commons, the land outside the regions: how much of it is each free environment, and what its places have, so that the kernel composes every place of it from the library in a coherent proportion.',
      WEIGHTS_RULE,
      rolesText(),
      input.distributions.length ? `The distributions of the world:\n${input.distributions.map((d) => `- ${d.id}: ${d.name}`).join('\n')}` : '',
      input.region ? '' : `Free environments (each drawn only on the grounds it stands on):\n${input.environments.map((e) => `- ${e.id}: ${e.name} — ${e.description}${e.biome?.length ? ` (on ${e.biome.join(', ')})` : ''}`).join('\n')}`,
      input.feedback && `YOUR ANSWER WAS INVALID, fix it: ${input.feedback}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
    schema,
    { data: { region: input.region, distributions: ids, environments: input.environments.map((e) => e.id), quarters: input.quarters }, temperature: 0.5, ...(opts.chi ? { chi: opts.chi } : {}) },
  );
  if (!input.region) {
    const cm = raw.commons && typeof raw.commons === 'object' ? raw.commons : undefined;
    return cm ? { commons: { environments: weightMap(cm.environments, 'environment') ?? {}, ...(weightMap(cm.structures, 'role') ? { structures: weightMap(cm.structures, 'role') } : {}), ...(weightMap(cm.things, 'role') ? { things: weightMap(cm.things, 'role') } : {}) } as CommonsSpec } : {};
  }
  const existing = typeof raw.existing === 'string' && ids.includes(raw.existing) ? raw.existing : undefined;
  const distribution = existing ? undefined : readDistributionDraft(raw.distribution);
  return { ...(existing ? { existing } : {}), ...(distribution ? { distribution } : {}) };
}

/** A new region as the Cartographer writes it (T666): its name and line, its environment, how wide, its weights by a distribution's id. */
export interface NewRegionDraft {
  name: string;
  description: string;
  /** What one sees arriving there (T838), as the Cartographer wrote it: the kernel says whether it holds. */
  glance?: string;
  environment: string;
  radius: number;
  distribution?: string;
}

/**
 * A new region of the atlas on the commons a wanderer is reaching, where no region is near (T666, § 9.3 and § 11.1): a proper name and a line in
 * the language of the world, an environment the world has, a radius, the distribution of the world it weighs as. The kernel places it on land
 * nobody has seen, the way the wanderer goes, and asks its names after it; what does not hold comes back once with the reasons in `feedback`.
 */
export async function drawRegion(
  c: Council,
  input: {
    here: string;
    direction: string;
    environments: Array<{ id: string; name: string; description: string }>;
    distributions: Array<{ id: string; name: string }>;
    regions: string[];
    taken: string[];
    feedback?: string;
  },
  opts: { chi?: string } = {},
): Promise<NewRegionDraft | undefined> {
  const ids = input.environments.map((e) => e.id);
  const schema: Schema = {
    type: 'OBJECT',
    properties: {
      name: REGION_SCHEMA.properties!.name,
      description: { type: 'STRING', description: 'one line of what one finds there, in the language of the world' },
      glance: PLACE_GLANCE,
      environment: { type: 'STRING', enum: ids },
      radius: { type: 'INTEGER', description: '1 = a place and its neighbours, 2 = a wide zone' },
      ...(input.distributions.length ? { distribution: { type: 'STRING', enum: input.distributions.map((d) => d.id), description: 'the distribution of the world its places are weighed by' } } : {}),
    },
    required: ['name', 'description', 'glance', 'environment', 'radius', ...(input.distributions.length ? ['distribution'] : [])],
  };
  const raw = await c.ask<Record<string, unknown>>(
    'cartographer',
    LIBRARY_REGION_TASK,
    [
      `A wanderer is walking ${input.direction} into land no region of the atlas covers yet (${input.here}). Draw the region they are reaching: a proper name, a line, an environment among those the world has, how wide it is${input.distributions.length ? ', and the distribution of the world its places are weighed by' : ''}. It must belong to this world and to where it lies: what is farther from the start may be stranger.`,
      `Environments:\n${input.environments.map((e) => `- ${e.id}: ${e.name} — ${e.description}`).join('\n')}`,
      input.distributions.length ? `Distributions:\n${input.distributions.map((d) => `- ${d.id}: ${d.name}`).join('\n')}` : '',
      input.regions.length ? `The regions of the atlas (no new one may be like them): ${input.regions.slice(0, 60).join(', ')}` : '',
      input.taken.length ? `Names already written (none may be like them): ${input.taken.slice(0, 120).join(', ')}` : '',
      input.feedback && `YOUR REGION WAS INVALID, write another: ${input.feedback}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
    schema,
    { data: { environments: input.environments, distributions: input.distributions.map((d) => d.id), regions: input.regions, taken: input.taken, direction: input.direction }, temperature: 0.8, ...(opts.chi ? { chi: opts.chi } : {}) },
  );
  if (!raw || typeof raw !== 'object' || typeof raw.environment !== 'string' || !ids.includes(raw.environment)) return undefined;
  const distribution = typeof raw.distribution === 'string' && input.distributions.some((d) => d.id === raw.distribution) ? raw.distribution : undefined;
  return { name: String(raw.name ?? ''), description: String(raw.description ?? ''), ...(typeof raw.glance === 'string' && raw.glance.trim() ? { glance: raw.glance.trim() } : {}), environment: raw.environment, radius: Math.max(1, Math.min(2, Math.round(Number(raw.radius)) || 1)), ...(distribution ? { distribution } : {}) };
}

/** A structure of a role as the Cartographer writes it for the library (T666): a common name, how it looks, its size, unique or not, a cellar. */
export interface StructureConceptDraft {
  concept: string;
  look: string;
  size?: SizeTier;
  unique: boolean;
  cellar: boolean;
}

/**
 * A structure of a role a distribution weighs and the library has none of (T666, § 3.5 point 2, § 5 point 5, § 6.5): its concept as a common
 * name (never a proper one: the kernel names each of its buildings from the reserve), what it looks like, its size among those offered, whether
 * the world has one only, whether it has a cellar. The Sculptor writes its program after; the kernel puts the role on its entry.
 */
export async function drawStructureConcept(
  c: Council,
  input: { role: Role; note: string; known: string[]; sizes: SizeTier[]; lands: string[]; feedback?: string; alone?: string },
  opts: { chi?: string } = {},
): Promise<StructureConceptDraft | undefined> {
  const schema: Schema = {
    type: 'OBJECT',
    properties: {
      concept: { type: 'STRING', description: 'a common name, in the language of the world, as a kind of building (e.g. «un forno di quartiere con la carbonaia in cantina»): never a proper name, a person or a place' },
      look: { type: 'STRING', description: 'what it looks like from outside, in one or two lines, for the Sculptor' },
      size: { type: 'STRING', enum: [...input.sizes] },
      unique: { type: 'BOOLEAN', description: 'true only for what a world has one of (a station, a palace, a cathedral)' },
      cellar: { type: 'BOOLEAN', description: 'whether it has a cellar under it' },
    },
    required: ['concept', 'look', 'size', 'unique'],
  };
  const raw = await c.ask<Record<string, unknown>>(
    'cartographer',
    LIBRARY_STRUCTURE_TASK,
    [
      `The places of ${input.lands.length ? input.lands.join(', ') : 'this world'} call for buildings of the role «${input.role}» (${input.note}), and the world has ${input.alone ? `one kind only, «${input.alone}», the same in every place: write another kind of that role, plainly different from it` : 'none yet'}. Write one kind of such building for the library: the kernel builds it again in many places, each with a seed of its own, and gives each one its proper name.`,
      'Its concept is a common name (what kind of building it is), never a proper name: «a mill on the stream», not «the mill of Berto».',
      input.known.length ? `The structures the world has (write another kind): ${input.known.slice(0, 40).join('; ')}` : '',
      input.feedback && `YOUR ANSWER WAS INVALID, write another: ${input.feedback}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
    schema,
    { data: { role: input.role, known: input.known, sizes: input.sizes, lands: input.lands, ...(input.alone ? { alone: input.alone } : {}) }, temperature: 0.8, ...(opts.chi ? { chi: opts.chi } : {}) },
  );
  if (!raw || typeof raw !== 'object') return undefined;
  const size = typeof raw.size === 'string' ? sizeOf(raw.size)?.id : undefined;
  return { concept: String(raw.concept ?? '').trim(), look: String(raw.look ?? '').trim(), ...(size && input.sizes.includes(size) ? { size } : {}), unique: raw.unique === true, cellar: raw.cellar === true };
}

/** The review of the structures of the library born before their role (T669, the round of the library, ADR-0354). */
export const LIBRARY_REVIEW_TASK = 'library.review';

/** The roles a building of the library may say (`ROLES` without what is not a building). */
export const BUILDING_ROLES: readonly Role[] = ['dwelling', 'shop', 'craft', 'inn', 'worship', 'civic', 'defense', 'farm', 'harbour', 'storage', 'ruin', 'monument'];

/** What the Cartographer says of a structure of the library: its role, its common name, whether the world has one only. */
export interface StructureReview {
  concept: string;
  role?: Role;
  common?: string;
  unique: boolean;
}

/**
 * The round of the library (T669, ADR-0354; docs/design/mondo-dalla-libreria.md § 5 point 5 and § 6, the L11 of § 13): the structures a universe
 * of before has in its library have no role, and many a concept that is a proper name («il forno di mastro Abbondio»), which dressed again in ten
 * places would be ten ovens of the same master. The Cartographer says of each its role, a common name for what kind of building it is, and whether
 * the world has one only (a station, a palace): then it keeps its name and is dressed once. The answer as it comes; the kernel checks it.
 */
export async function reviewStructures(
  c: Council,
  input: { structures: Array<{ concept: string; class: string; sizes: string[] }>; feedback?: string },
  opts: { chi?: string } = {},
): Promise<StructureReview[]> {
  const schema: Schema = {
    type: 'OBJECT',
    properties: {
      structures: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            concept: { type: 'STRING', enum: input.structures.map((s) => s.concept), description: 'the structure, EXACTLY as listed' },
            role: { type: 'STRING', enum: [...BUILDING_ROLES] },
            common: { type: 'STRING', description: 'what kind of building it is, as a common name in the language of the world (e.g. «un forno di quartiere con la carbonaia in cantina»): no proper name of a person or a place; the same words when it is one already' },
            unique: { type: 'BOOLEAN', description: 'true only for what the world has one of (a station, a palace, a cathedral, a named landmark)' },
          },
          required: ['concept', 'role', 'common', 'unique'],
        },
      },
    },
    required: ['structures'],
  };
  const raw = await c.ask<{ structures?: unknown }>(
    'cartographer',
    LIBRARY_REVIEW_TASK,
    [
      'These are structures of the library of the world: the kernel builds each again in many places, each with a seed of its own, and gives each building its proper name. Say of each one what it is for (its role), what kind of building it is as a common name, and whether the world has one only.',
      `The roles: ${BUILDING_ROLES.map((r) => `${r} (${ROLE_NOTE[r]})`).join('; ')}.`,
      input.structures.map((s) => `- «${s.concept}» (${s.class}, ${s.sizes.join('/') || 'any size'})`).join('\n'),
      'A common name keeps what the building is and how it looks, without the person or the place: «the mill of Berto on the stream» becomes «a mill on the stream». A structure that is one of a kind in the world (the station of the city, the palace of the duke) says unique, and keeps its words.',
      input.feedback ? `SOME ANSWERS WERE INVALID, write them again: ${input.feedback}` : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
    schema,
    { data: { structures: input.structures.map((s) => s.concept) }, temperature: 0.4, ...(opts.chi ? { chi: opts.chi } : {}) },
  );
  return (Array.isArray(raw.structures) ? raw.structures : []).flatMap((s) => {
    if (!s || typeof s !== 'object') return [];
    const o = s as Record<string, unknown>;
    const role = typeof o.role === 'string' && (BUILDING_ROLES as readonly string[]).includes(o.role) ? (o.role as Role) : undefined;
    const common = typeof o.common === 'string' && o.common.trim() ? o.common.trim() : undefined;
    return typeof o.concept === 'string' ? [{ concept: o.concept, ...(role ? { role } : {}), ...(common ? { common } : {}), unique: o.unique === true }] : [];
  });
}

const ENV_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    reuse: { type: 'STRING', description: 'if an existing environment already fits, its id (then no program)' },
    id: { type: 'STRING' },
    name: { type: 'STRING' },
    description: { type: 'STRING' },
    glance: PLACE_GLANCE,
    type: { type: 'STRING', enum: ENVIRONMENT_TYPES },
    program_json: { type: 'STRING', description: 'the MarkovJunior program as JSON (it may use the stamps)' },
    new_stamps: {
      type: 'ARRAY',
      items: NEW_STAMP_SCHEMA,
      description: 'optional: up to 2 new stamp shapes if this request needs a shape none of the existing stamps gives; program_json may then use {"type":"stamp","shape":"<id>"}',
    },
    air: { type: 'BOOLEAN', description: 'false only for a place with no air to breathe (a flooded shaft, a toxic cavern, the open rock of an airless body); leave it out otherwise' },
    new_terrains: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          code: { type: 'STRING', description: 'a single character not used yet' },
          name: { type: 'STRING' },
          color: { type: 'STRING', description: '#rrggbb' },
          layer: { type: 'STRING', enum: ['ground', 'floor', 'wall', 'door', 'liquid', 'vegetation', 'rock'] },
          solid: { type: 'BOOLEAN' },
          cross: { type: 'STRING', enum: [...CROSSINGS], description: 'how a body crosses it: walk, swim (only liquid), or none' },
          speed: { type: 'NUMBER', description: `pace multiplier: on foot ${TERRAIN_LIMITS.walkPace.join('-')}, swimming ${TERRAIN_LIMITS.swimPace.join('-')}` },
          fatigue: { type: 'NUMBER', description: `only where one swims: energy multiplier ${TERRAIN_LIMITS.fatigue.join('-')}` },
          depth: { type: 'STRING', enum: [...DEPTHS], description: 'only where one swims: shallow, deep or reef' },
          air: { type: 'BOOLEAN', description: 'false only if nobody can breathe on this terrain; leave it out otherwise' },
          indoor: { type: 'BOOLEAN' },
          description: { type: 'STRING' },
        },
        required: ['code', 'name', 'color', 'layer', 'solid'],
      },
    },
    region: REGION_SCHEMA,
  },
  required: ['name', 'description', 'region'],
};

export interface EnvironmentDraft {
  reuse?: string;
  id: string;
  name: string;
  description: string;
  /** What one sees arriving in one of its places (T838). */
  glance?: string;
  environment: EnvironmentDef['environment'];
  program?: unknown;
  /** False only when the environment has no breathable air (T446, T450). */
  air?: false;
  /** What it is for, where it is one great work the world's complexes can build (T837). */
  role?: Role;
  terrains: Array<{ code: string; terrain: TerrainDef }>;
  /** Optional new stamp shapes proposed for `world.stamps` (T779), validated before writing. */
  stamps: Array<{ id: string; def: StampDef }>;
  region: RegionDraft;
}

/** On request: a new environment (program + new terrains/stamps if needed), placed on the map. */
export async function designEnvironment(
  c: Council,
  request: string,
  ctx: { palette: Record<string, TerrainDef>; layouts: Array<{ id: string; name: string; description: string }>; here: string; stamps: readonly string[]; works?: readonly WorkRole[]; feedback?: string },
): Promise<EnvironmentDraft> {
  const raw = await c.ask<any>(
    'cartographer',
    'cartographer.environment',
    [
      `You are asked: «${request}». The wanderer is at «${ctx.here}».`,
      `Existing environments:\n${ctx.layouts.map((l) => `- ${l.id}: ${l.name} — ${l.description}`).join('\n')}`,
      `Terrains:\n${paletteSummary(ctx.palette)}`,
      `If needed, write a new environment as a program (you may use the stamps: ${ctx.stamps.join(', ')}; or define a new stamp shape in "new_stamps" as rows of role letters, see your role) and add new terrains (one character each, never one already used, with their physics: cross walk/swim/none, speed, fatigue/depth if swum, air false if unbreathable). Set "air": false on the environment itself only if its places have no breathable air. Then place it in the atlas: a region with a proper name, a direction and a distance in places from where the wanderer is (in a zone not explored yet, 3-8 places).`,
      ctx.feedback ? `THE PREVIOUS ATTEMPT DID NOT WORK: ${ctx.feedback}` : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
    ctx.works?.length ? { ...ENV_SCHEMA, properties: { ...ENV_SCHEMA.properties, ...roleField(ctx.works) } } : ENV_SCHEMA,
    { data: { request, ...ctx }, temperature: 0.7 },
  );
  let program: unknown;
  try {
    program = raw.program_json ? JSON.parse(raw.program_json) : undefined;
  } catch {
    program = undefined;
  }
  const terrains = (Array.isArray(raw.new_terrains) ? raw.new_terrains : []).slice(0, 4).map((t: any) => {
    const layer = (['ground', 'floor', 'wall', 'door', 'liquid', 'vegetation', 'rock'].includes(t?.layer) ? t.layer : t?.solid ? 'rock' : 'ground') as TerrainDef['layer'];
    const physics = physicsOf(layer, t ?? {});
    return {
      code: String(t?.code ?? '').slice(0, 1),
      terrain: {
        name: String(t?.name ?? 'terreno').slice(0, 30),
        color: /^#[0-9a-f]{6}$/i.test(t?.color) ? t.color : '#888888',
        ...physics,
        layer,
        ...(t?.indoor ? { indoor: true } : {}),
        ...(t?.air === false ? { air: false } : {}),
        ...(t?.description ? { description: String(t.description).slice(0, 120) } : {}),
      } as TerrainDef,
    };
  });
  const r = raw.region ?? {};
  return {
    reuse: raw.reuse && ctx.layouts.some((l) => l.id === raw.reuse) ? String(raw.reuse) : undefined,
    id: String(raw.id ?? raw.name ?? 'ambiente').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24) || 'ambiente',
    name: String(raw.name ?? request).slice(0, 40),
    description: String(raw.description ?? '').slice(0, 200),
    ...c.glance(raw.glance),
    environment: environmentTypeOf(raw.type),
    program,
    ...(raw.air === false ? { air: false as const } : {}),
    ...(ctx.works?.some((w) => w.role === raw.role) ? { role: readRole(raw.role)! } : {}),
    terrains,
    stamps: readNewStamps(raw.new_stamps, 2),
    region: { name: String(r.name ?? raw.name ?? request).slice(0, 40), description: String(r.description ?? raw.description ?? '').slice(0, 200), ...c.glance(r.glance ?? raw.glance), environment: '', direction: internalName('direzioni', String(r.direction ?? 'north')), distance: Math.max(2, Math.min(12, Math.round(Number(r.distance) || 4))), radius: Math.max(1, Math.min(3, Math.round(Number(r.radius) || 1))) },
  };
}

/** The task of an environment cut again for the structures at 16 (T422): only in the regeneration of the models (`npm run genera --rigenera modelli`). */
export const RECUT_TASK = 'environment.recut';

/** A place on an environment cut again, as the Cartographer is told it: its name, its structures and what each needs, the lots it has now, its draft. */
export interface RecutPlace {
  name: string;
  structures: Array<{ concept: string; size?: SizeTier; need: number }>;
  /** The lots its buildings make now, `w×h`, largest first. */
  lots: string[];
  /** The terrains of its draft, the most common first, with their share (`t 40%`). */
  draft: string;
  /** Its whole draft, a row of codes a line: only for a place with structures. */
  rows?: string[];
}

/** What the Cartographer is told when an environment's buildings are too small for the structures at 16 (T422). */
export interface RecutContext {
  id: string;
  def: EnvironmentDef;
  palette: Record<string, TerrainDef>;
  /** The least side, walls included, of a building that holds the largest structure of its places (7 a Large at 16, 10 a Huge). */
  need: number;
  /**
   * The least side of every building that is not a small house (7: a Large, a common house at 16), when it is under `need` (T436): only the
   * structure that needs more needs a building of `need`. Absent: `need`.
   */
  least?: number;
  /** The longer side under which a building is a small house that holds no structure (`STRUCTURE_LOT`: 5, so at most 4 × 4). */
  small: number;
  places: RecutPlace[];
  feedback?: string;
}

const RECUT_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    program_json: { type: 'STRING', description: 'the whole MarkovJunior program of the environment, as JSON' },
    note: { type: 'STRING', description: 'one sentence: what changed' },
  },
  required: ['program_json'],
};

/**
 * T422: an environment of before whose buildings are too small for the structures at 16 voxels a tile (ADR-0209), which the kernel could not grow
 * by itself (`stretchBoxes`): the Cartographer writes its program again, the same environment with buildings that hold them. The program only:
 * its name, description, type and terrains stay; the kernel checks it on the real drafts of its places (`regenerate.ts`).
 */
export async function recutEnvironment(c: Council, ctx: RecutContext): Promise<{ program?: MjNode; note: string; error?: string }> {
  const n = ctx.need;
  // T436: a Huge on one place of the environment asks for one building that large, not for every building of every place.
  const least = Math.min(n, ctx.least ?? n);
  const walled = (m: number) => `at least ${m} × ${m}, walls included (inner floor closed by walls, a door, a ring of free ground around: the input one tile larger on every side, \`*\` there in the output)`;
  const clear = `- A rule is placed only where its whole input matches the draft: clear first what would stop a big building (vegetation, rocks, the scrub of the draft) with a "prl" at p 1 where needed, and let the input take every walkable terrain of the draft and those your own rules draw before it (a paving, a quay).\n- A "one" rule lands anywhere its input matches: where the draft has streets (a row or column of one code across the place), a building whose input begins with that street row and column sits in its block and leaves room for the next.`;
  const sizes =
    least < n
      ? [
          `- Every building of ${ctx.small} tiles or more on its longer side must be ${walled(least)}; smaller buildings stay at most ${ctx.small - 1} × ${ctx.small - 1}.`,
          `- Only a structure that says so needs a larger building (the largest ${n} × ${n}): draw that one first and at most one per place ("steps" 1), then the buildings of ${least} × ${least}, so that a place still gets them beside it.`,
          `- Each place below must get, for each structure it lists, its own building at least as large as that structure needs.`,
          clear,
          `- The place is 18 × 18 tiles and its border does not change (its outer rows and columns keep the terrain of the draft even under a rule that writes there, so an input that covers the border must take the draft's terrains there: sand stays sand): two buildings of ${least} × ${least} with their ring fit; one of ${n} × ${n} and one of ${least} × ${least} fit only in opposite corners, so keep the large one off the middle.`,
        ]
      : [
          `- Every building of ${ctx.small} tiles or more on its longer side must be ${walled(n)}; smaller buildings stay at most ${ctx.small - 1} × ${ctx.small - 1}.`,
          `- Each place below must get at least as many buildings of ${n} × ${n} as the structures it lists: put the big buildings first, with enough "steps", then the small ones.`,
          clear,
          `- The place is 18 × 18 tiles and its border does not change (its outer rows and columns keep the terrain of the draft even under a rule that writes there, so an input that covers the border must take the draft's terrains there: sand stays sand): two buildings of ${n} × ${n} with their ring fit, three only on open ground.`,
        ];
  const raw = await c.ask<{ program_json?: string; note?: string }>(
    'cartographer',
    RECUT_TASK,
    [
      `The environment «${ctx.id}» (${ctx.def.name}, ${ctx.def.environment}: ${ctx.def.description}) was written when buildings were smaller. Its buildings no longer hold the structures of its places: a structure now needs a building at least ${least < n ? `${least} × ${least} tiles, walls included, the largest ${n} × ${n}` : `${n} × ${n} tiles, walls included`}.`,
      `Its program now:\n${JSON.stringify(ctx.def.program)}`,
      `Write the program again: the same environment (its character, its terrains, its streets and details), with buildings that hold the structures.\n${sizes.join('\n')}`,
      `The places on this environment (the kernel runs your program on their drafts):\n${ctx.places.map((p) => `- «${p.name}»: ${p.structures.length ? `structures ${p.structures.map((s) => `${s.concept}${s.size ? ` (${s.size})` : ''}, ${s.need} × ${s.need}`).join('; ')}` : 'no structures (common houses on its big buildings)'}; buildings now ${p.lots.join(', ') || 'none'}; draft ${p.draft}${p.rows ? `:\n${p.rows.map((r) => `    ${r}`).join('\n')}` : ''}`).join('\n')}`,
      `Terrains:\n${paletteSummary(ctx.palette)}`,
      ctx.feedback ? `THE PREVIOUS PROGRAM DID NOT HOLD THEM: ${ctx.feedback}. Fix it.` : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
    RECUT_SCHEMA,
    { data: { ...ctx, palette: undefined, codes: recutCodes(ctx.palette) }, temperature: 0.4 },
  );
  const note = String(raw?.note ?? '').slice(0, 200);
  if (typeof raw?.program_json !== 'string' || !raw.program_json.trim()) return { note, error: 'program_json mancante' };
  try {
    return { program: JSON.parse(raw.program_json) as MjNode, note };
  } catch (e) {
    return { note, error: `program_json non è JSON valido (${(e as Error).message})` };
  }
}

/** The codes of a palette by role, for the local models' answer to `environment.recut`: walls, inner floor, doors, the ground one walks on, the rest. */
export function recutCodes(palette: Record<string, TerrainDef>): { wall: string[]; floor: string[]; door: string[]; ground: string[]; clear: string[] } {
  const all = Object.entries(palette).filter(([c]) => c !== '?');
  const of = (f: (t: TerrainDef) => boolean) => all.filter(([, t]) => f(t)).map(([c]) => c);
  return {
    wall: of((t) => t.layer === 'wall'),
    floor: of((t) => t.layer === 'floor' && !t.solid),
    door: of((t) => t.layer === 'door'),
    ground: of((t) => (t.layer ?? 'ground') === 'ground' && !t.solid),
    clear: of((t) => t.layer === 'vegetation' || t.layer === 'rock'),
  };
}
