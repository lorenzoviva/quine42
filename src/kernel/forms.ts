// Every entity's look is a MarkovJunior program (ADR-0041): the universe keeps a library of programs
// (`models/<id>.xml`, described in `models/index.json`: class, name, who wrote it), one per kind of entity;
// an instance is the same program with another seed. Running a program gives a *form*: the voxel grid,
// where it blocks a body (its footprint), what one stands on (its floors), its actions and animations.
//
// The kernel never draws: it asks a FormRunner for forms (in Node it runs them itself, in the browser a
// pool of workers runs them and also makes the meshes the renderer draws) and uses them for collision
// and for actions. A form that is not ready yet is simply not there: the entity blocks by its radius.

import type { SoundPurpose } from '../mj/sound';
import { areasOf, columnAreasOf, type AreaMap } from '../mj/areas';
import type { HabitableFloor } from '../mj/check';
export type { HabitableFloor };
import { boxOf, classOf, CLASSES, fromMetre, growsByRules, isVessel, scaledTiles, STRUCTURE_VPT, tilesOf, VESSEL_VPT, voxelsOf, type AssetClass } from '../mj/classes';
import { Mj3Error, type Grid3, type PaletteEntry, type Vec3 } from '../mj/engine';
import { colorTable, floors, footprint, surfaces, type Levels, type VoxelGrid } from '../mj/mesh';
import { compileMjx, mjxIncludes, rootVptOf, underOf, type MjxClip } from '../mj/model';

export { rootVptOf, underOf };
import { toLocal } from './frame';
export { toLocal };
import { hexColor } from '../mj/palette';
import { act, FORM_RUN_LIMITS, MAX_FORM_TIME, MAX_FORM_XML, runMjx } from '../mj/run';
import { symbolOf } from '../mj/symbols';
import { hashStr, instanceSeed } from './rng';
import { themeOfText, THEME_SETTINGS } from './themes';
import { internalFields, internalModelInfo } from './internalNames';
import type { FileMap } from './types';
import { furnishForm, furnitureOf, furniturePiece, hasStratumRules, INTERIOR_LIMITS, interiorText, readInterior, type InteriorData, type InteriorRule, type InteriorSpec } from './furnish';
import type { PieceBox } from './interior';
import { withoutPieces } from './fitted';
import { drain, type Steps } from './steps';
import { buildComplexSteps, buildUnderpass, complexBaseId, complexBox, complexMarks, complexModelId, complexModules, complexThings, openRing, COMPLEX_TIME, COMPLEX_VERSION, moduleFiles, readUnderpassId, type ComplexInfo, type ComplexModule, type MassingSpec, type QuarterSpec, type UnderpassInfo } from './complex';
import { placesOf, propStandIn, type PropPiece, type PropVoice } from './complexprops';
import { propModelId, PROPS_LIMITS, propsFor, propsOf, type WorldProp } from './worldprops';
import { OPENING_SEEDS, openingPool, type OpeningEntry, type OpeningPiece, type OpeningTags } from './openings';
import { complexDoors, type DoorLeaf } from './doors';
import { BRICK_VPT } from './bricks';
import { COMPLEX_SEED_AUTHOR, completeUseRules, complexSeedInterior, furnishComplexSteps, onceOnly } from './complexinterior';
import { isKind, SEED_FURNISHING, type Furnishing } from './furniture';
import { furnishingOf } from './settingsdata';
import { CELLAR_RULE, CELLAR_SEED_AUTHOR, cellarSeedRule, houseCellar } from './cellar';
import { readRoleInteriors, roleAuthor } from './roleinteriors';
import { readRole, type Role } from './distributions';
import { PIECE_MARK, readPieceCode, type UnderPiece } from './undernet';
import { OPEN_MARK } from './complex';

export const MODELS_DIR = 'models/';
export const MODELS_INDEX = 'models/index.json';
/** Voxels per tile (ADR-0032): a person is 30 voxels tall, a tile 20. A model may say its own (ADR-0049). */
export const VPT = 20;
/** The half-side of the wanderer's body (`core.player`, physics.radius), in tiles. */
export const BODY_R = 0.22;
/** The prefix of a world's common houses' models (ADR-0134; `commonHouseModel` in modeldirector.ts): here, where the forms read it (T685). */
export const COMMON_HOUSE = 'casa-comune-';

/**
 * Whether an entry of a class and a size is a building one furnishes (T685, ADR-0369; T718, ADR-0377; revised in T719, TM3): only a
 * `structure` one enters — what grows by rules (T410, from Large up) and the Medium from the metre (`fromMetre`, by its role or its own
 * interior); never `building`, which is built landscape nobody enters (no door, no interior).
 */
export const furnishedClass = (cls: AssetClass, size: string | undefined, _model?: string): boolean => growsByRules(cls, size) || fromMetre(cls, size);
/** The half-side of a person of the world whose module says no radius (`spawnModuleEntity`, 0,35), in tiles: what a complex's lanes let pass (T697). */
export const PERSON_R = 0.35;
/** How high a jump clears obstacles and lands (tiles). */
export const JUMP_UP = 1.05;
/** How far a jump reaches (tiles). */
export const JUMP_FAR = 2.6;

/**
 * The density a model's index entry asks for, if it is a sane one (the corona's buildings: 8); else 20, but a structure that grows by
 * rules is at `STRUCTURE_VPT` (T405, ADR-0209: the same voxels, shown a quarter larger), and so the Medium structure from the metre (T718,
 * ADR-0377: one of before says the 20 it was sculpted at), a vessel at `VESSEL_VPT` (T440).
 */
export function vptOf(info: Pick<ModelInfo, 'class' | 'size' | 'vpt'> | undefined): number {
  const v = info?.vpt;
  if (typeof v === 'number' && Number.isInteger(v) && v >= 4 && v <= 40) return v;
  const cls = info && classOf(info.class);
  if (isVessel(cls)) return VESSEL_VPT;
  return cls && (growsByRules(cls, info.size) || fromMetre(cls, info.size)) ? STRUCTURE_VPT : VPT;
}

/**
 * An index entry as the kernel reads it with its program (T494, ADR-0246): the root's `vpt` is its density where it says none (an entry
 * that says one wins); the same object if the program says nothing, so an entry of today is read as ever. Never written back.
 */
export function withRoot<T extends Pick<ModelInfo, 'class' | 'vpt'>>(info: T, xml: string | undefined): T;
export function withRoot<T extends Pick<ModelInfo, 'class' | 'vpt'>>(info: T | undefined, xml: string | undefined): T | undefined;
export function withRoot<T extends Pick<ModelInfo, 'class' | 'vpt'>>(info: T | undefined, xml: string | undefined): T | undefined {
  if (!info || info.vpt !== undefined) return info;
  const vpt = rootVptOf(xml);
  return vpt === undefined ? info : { ...info, vpt };
}

/**
 * The voxels of a model under the ground (T52b): its cellar's tiles at the density its entry says, at 20 if it says none (T405, ADR-0209:
 * a structure at 16 keeps the cellar of 20 voxels a tile its program writes, 1.25 tiles deep). An entry that says no `cellar` takes the
 * program's `under` (T494, ADR-0246), in voxels as it was drawn; one that says `cellar` (0 too: none) wins.
 */
export function cellarVoxels(info: Pick<ModelInfo, 'class' | 'size' | 'vpt' | 'cellar'> | undefined, xml?: string): number {
  if (info?.cellar === undefined && xml) return underOf(xml);
  const e = withRoot(info, xml);
  return cellarOf(e as ModelInfo) * (typeof e?.vpt === 'number' ? vptOf(e) : VPT);
}

/**
 * The voxels of a hull under the water (T439, ADR-0227): `waterline="N"` on the root of its program. Laid that much under the ground of
 * its middle (the water's surface), as a cellar is (`base`), without a soil: the program writes the hull, the kernel only lowers it. 0 if
 * the program says none, or not a whole number from 1 to 40.
 */
export function waterlineOf(xml: string): number {
  const m = /\swaterline="(\d+)"/.exec(rootTag(xml));
  const n = m ? Number(m[1]) : 0;
  return Number.isInteger(n) && n >= 1 && n <= 40 ? n : 0;
}

/**
 * How many tiles of a model stand under the ground (ADR-0091, T52b): its index entry's `cellar`, from 1 to 3 (a cellar, a crypt); 0 for
 * anything else. Without one, the program's `under` at the entry's density, whole tiles up (T494, ADR-0246: 20 voxels at 10 are 2).
 */
export function cellarOf(info: ModelInfo | undefined, xml?: string): number {
  if (info?.cellar === undefined && xml) {
    const under = underOf(xml);
    return under ? Math.min(3, Math.ceil(under / vptOf(withRoot(info ?? { class: 'object' }, xml)))) : 0;
  }
  const n = info?.cellar;
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 3 ? n : 0;
}

export interface ModelInfo {
  /** Asset class (src/mj/classes.ts): its box and how it moves. */
  class: string;
  /** Its size (ADR-0092), if not the class's own: the box grows or shrinks with it (and `vpt` with it). */
  size?: string;
  name?: string;
  /** Who wrote it: "a mano", "sculptor", the Gemini model… */
  author?: string;
  /** The Artist's vote (0-10), if it was judged. */
  score?: number;
  /** A letter of the program that takes the colour of the entity (generic models: one program, many colours). */
  tint?: string;
  /** Voxels per tile, if not the usual 20 (ADR-0049): big models are written coarser. */
  vpt?: number;
  /** Milliseconds the program may run, if not `MODEL_TIME`: slow programs drawn by hand (circuito-3D). */
  time?: number;
  /** Tiles under the ground (ADR-0091): the box of the class grows down by them, the lowest voxels are the cellar. */
  cellar?: number;
  /** Seeds it has in the world, if not its class's few (ADR-0160: a procedural structure, each seed another building); 1 to 8. */
  seeds?: number;
  /** Artist's critique advice and problems (T48a). */
  advice?: string[];
  problems?: string[];
  /** What a sound program is for in the game (ADR-0126). */
  sound?: SoundPurpose;
  /**
   * Where it was brought from before the Genesis (T295, ADR-0170): the universe of its card, or `.handmade` for a handmade card. The
   * Cartographer and the Sculptor are told of these; nothing else of the game reads it.
   */
  brought?: string;
  /**
   * What a structure does (T661, ADR-0345), a tag on a closed axis (`ROLES`), and its weight among the structures of that role (0-10, 1 if
   * not said): how often the composer draws it where a distribution weighs the roles. Read without trusting it (`readRole`, `readWeight`).
   */
  role?: string;
  weight?: number;
  /**
   * A structure there is one of in the world (T663, ADR-0347; § 5.5 of the study): a station, a palace. The composer and the plans dress it in
   * one place only, the one `dressed` says. Absent, as many as the places that wear it.
   */
  unique?: boolean;
  /**
   * The place that wore this type first (T663, `cx,cy`): written by the kernel at its first dressing (`Kernel.dressStructure`), never by the
   * Council. From then on its interior is fixed: the Scenografo no longer writes it (a choice seen does not change).
   */
  dressed?: string;
  /**
   * The concept a structure had before the round of the library gave it a common name (T669, ADR-0354): the plans of before ask it by this one,
   * and `reusableOf` still finds it. Written by the kernel, never by the Council.
   */
  was?: string;
  /**
   * The interior of a building that grows by rules (T410, ADR-0214): the Scenografo's rules over the library's furniture, once for the type;
   * the kernel places them on every seed (`src/kernel/furnish.ts`). Read without trusting it (`readInterior`). With no rules at all
   * (`{ "rules": [] }`, T795) its rooms are its own program's: neither the Scenografo nor its role puts anything in them.
   */
  interior?: InteriorSpec;
  /**
   * The specialties of the Sculptor whose requests offer this part (T471, ADR-0241): only on a part (`models/part-<name>.xml`), one or more of
   * `SculptorSpecialty`; a part without it is the architect's, as every part of the seed was before. Read without trusting it (`partSpecialties`).
   */
  specialty?: string | string[];
  /** A part that makes an ornament of the houses (T836, ADR-0459): offered only where the request of a building names it. */
  ornament?: boolean;
  /**
   * A part of the world (T472, ADR-0243): the Sculptor took it from a good model of this universe (or it came with a card that includes it);
   * only the kernel writes it, with an id `part-<words>-<hash>` (`isWorldPart`). It is never written anew nor taken away while a model includes it.
   */
  part?: boolean;
  /** The model of this universe a part of the world was taken from (T472): the line that offers the part names it. */
  from?: string;
  /**
   * The walkable covered ground-storey floor reached on foot from the door at seed 1, in tiles² and inner width in tiles (T719, TM3): written
   * only by the kernel from `habitableFloor` (pure, never trusted from the Council or another caller), read where the world chooses a structure
   * (`structuresHeld`, `model.reuse`) without running the program again.
   */
  floor?: HabitableFloor;
  /**
   * An opening of the complexes (T725, ADR-0392, class `opening`): its tags on closed axes (the type, the light it closes, how it opens, what
   * it is made of, its setting), the voice of the pool of the doors. Read without trusting it (`readOpening`, openings.ts).
   */
  opening?: OpeningTags;
}

/** What an entity's look is: which program, which seed, which way it faces, what has been done to it. */
export interface FormComp {
  model: string;
  seed: number;
  /** Radians; the model's front (+y in MarkovJunior, towards the camera) turned by this. */
  yaw: number;
  /** Colour for the program's `tinta` letter. */
  tint?: string;
  /** Actions done on this instance, in order (the door opened, then closed): replayed on the form. */
  done?: string[];
  /**
   * Actions it is shown with now, over those done (T835, `world.form_show`): a signal that says go, the boards of a signpost. Only how it is drawn:
   * where one stands is the form's without them, and nothing keeps them.
   */
  show?: string[];
  /**
   * The model it should wear when the library has it (its own, or a structure's), and its class: until
   * then `model` is the generic one of the class; the kernel switches when the program arrives.
   */
  wanted?: string;
  classe?: string;
  /** The stratum this building's cellar is dug into (T479, ADR-0253): only affects forms whose interior has stratum rules. */
  stratum?: string;
  /**
   * The pieces of its interior taken away (T514, ADR-0272): their keys (`pieceKeys`), sorted. The instance's grid is its form's without
   * their voxels (`instanceGrid`), as an open door is its form's with the door's action done; the kernel writes it from `consumed`.
   */
  out?: string[];
  /**
   * The doors of a complex not as the rule says (T726, doors.ts: shut the homes and the rooms, open by day the portoni and the shops), by
   * key, a door of the hour stamped with its half of the day (`withDoor`); read with `readFlips`. Only the kernel writes it; saved by origin.
   */
  doors?: string[];
}

export interface FormRequest {
  xml: string;
  /** The seed the engine runs with: an instance's seed of the game mixed (`instanceSeed`, T570, ADR-0286), as `Forms.request` writes it. */
  seed: number;
  size?: Vec3;
  tint?: { symbol: string; color: string };
  /** Figures: the limbs as separate meshes (browser runners). */
  rig?: boolean;
  /** Vegetation: per-vertex wind weight (browser runners). */
  sway?: boolean;
  vpt: number;
  /** Milliseconds the program may run (`ModelInfo.tempo`, else `MODEL_TIME`). */
  tempo?: number;
  /** Model id for diagnostics and cache key (T64). */
  model?: string;
  /** Voxels under the ground, for a program that marks it (`soil`, ADR-0135) and only then: the others run and are kept as ever. */
  base?: number;
  /** The files of models/ the program reads (`<import>`, rule files; T333, ADR-0171), only if it reads any. */
  files?: Record<string, string>;
  /** Its interior (T410, ADR-0214), for a building whose entry has one: `runForm` places the furniture on the grid it makes. */
  interior?: InteriorData;
  /**
   * A complex (T592, ADR-0297): `runForm` weaves it from its module (src/kernel/complex.ts) instead of running `xml`, which is its massing's
   * program; `files` the module's manifest and programs, all a worker needs.
   */
  complex?: ComplexRequest;
}

/** A thing of the universe a complex may have in its places (T834): what the list says of it, and its model as its program runs (at seed 1). */
export interface PropRequest extends Pick<WorldProp, 'key' | 'places' | 'tiles' | 'class'> {
  weight: number;
  tall?: true;
  request: FormRequest;
}

/**
 * What a form of a complex carries to whoever makes it: the module's folder, the massing, the module's files (`moduleFiles`); the quarter of
 * its region (T595) and the things of the universe's list that stand in its places, those whose model the library has (T834).
 */
export interface ComplexRequest {
  dir: string;
  massing: string;
  files: Record<string, string>;
  quarter?: string;
  props?: PropRequest[];
  /** The piece of the world's networks under the ground it receives (T613, undernet.ts), in its own frame. */
  net?: UnderPiece;
  /** Not a complex but an underpass between two (T635): the network and the bays, woven from the module's set of the underground. */
  underpass?: { net: 'sewer' | 'metro'; bays: number };
  /** `false`: woven as before the plan of its storeys (T724), what a measure of the laboratory compares with; the world never says it. */
  plan?: false;
  /**
   * The pool of the openings of its setting (T725, openings.ts): every voice with its tags, its weight and the requests of its seeds (bare,
   * as the props' models), the leaves of the doors of its plan.
   */
  openings?: Array<{ model: string; tags: OpeningTags; weight: number; requests: FormRequest[] }>;
  /** The sides and the corners of its lot that give on a seat of the nets (T730, `openMask` in its own frame): its edge is not drawn there. */
  open?: number;
}

/** How long a model's program may run, unless its entry in the index says otherwise. */
export const MODEL_TIME = 8_000;
/** How long `Forms.settled` waits at most (ms): the worker of a browser that has a whole place to make, programs one after another (T281). */
export const SETTLE_CAP_MS = 180_000;

export interface FormResult {
  grid: VoxelGrid;
  palette: Record<string, PaletteEntry>;
  actions: Array<{ name: string; label?: string }>;
  animations: string[];
  /** Whatever the runner adds for the renderer (meshes): the kernel does not look at it. */
  meshes?: unknown;
  /** The runner let go of the meshes, to stay within its limit (ADR-0108): the rest is all here, and asked again they come back. */
  meshesGone?: boolean;
  /**
   * A furnished building (T410): every piece of furniture placed, its library id and its box in the grid (T431), so the cursor finds a piece
   * that is voxels of the building, on the storey one stands on; and its voxels (T514), which leave the instance's grid when it is taken away.
   * After them the things of the universe in the places of a complex (T834): `prop` the key of the list, `light` what gives light of it.
   */
  furniture?: Array<{ id: string; box: PieceBox; cells?: number[]; prop?: string; light?: { color: string; high: number } }>;
  /** A complex (T592): its buildings with their typologies, its rooms with their functions, the record of its bays, the proof of its seed. */
  complex?: ComplexInfo;
  /** An underpass between two complexes (T635): its network, its bays, its underground with the floors of its two ends. */
  underpass?: UnderpassInfo;
  /**
   * The real doors of a complex (T726, doors.ts): every leaf out of the grid, in its two states, with the floor it stands on and the rule it
   * follows. The instance says which are open (`FormComp.doors`); the grid has none of them.
   */
  doors?: DoorLeaf[];
  /**
   * What a body stands on in a complex, made where the complex was made (T658: the thread of forms of a world's process, `complexGround`): a
   * block's ground is 0.6 s of work the world's own thread does not do. Taken as it is only for the density and the base the kernel reads it
   * at; never kept on disk.
   */
  ground?: MadeGround;
}

/** The ground of a form as `Forms` reads it, made beforehand (T658): its density, its base, where a body cannot go, its floors. */
export type MadeGround = Ground & { vpt: number; base: number; foot: Uint8Array };

export interface FormRunner {
  run(req: FormRequest): Promise<FormResult>;
  /** The same for who only needs the grid: the meshes may be left where they are (`meshesGone`); a runner without it gives everything. */
  withoutMeshes?(req: FormRequest): Promise<FormResult>;
  /** The same in steps (T650), for who gives each its turn (the world's process, `TurnRunner`); a runner without it runs a form at once. */
  steps?(req: FormRequest): Steps<FormResult>;
}

export interface Form {
  key: string;
  model: string;
  seed: number;
  status: 'pending' | 'ready' | 'failed';
  error?: string;
  result?: FormResult;
  /** Per voxel column: something solid at body height (between a step and a head). */
  foot?: Uint8Array;
  /** Per voxel column: the height (voxels) of the solid that starts at the ground and goes up without a gap. */
  floor?: Uint8Array;
  /** Per voxel column: a body cannot stand on its ground storey (something at body height above it, or out of reach). */
  block?: Uint8Array;
  /** Every floor of every column (T53b). */
  levels?: Levels;
  /** Voxel columns with something under the ground (T52b): the cellar's hole, where the terrain is not. */
  hole?: Uint8Array;
  /**
   * Voxels of the model under the ground (ADR-0091, `sotto · vpt`): it is laid this much lower. Without a cellar that
   * holds (`hole` undefined) they are as if inside the earth: nothing stands there, the terrain is whole.
   */
  base: number;
  cls: AssetClass;
  /** Half the diagonal of the footprint, in tiles: the reach of its collision. */
  reach: number;
  /** Voxels per tile of this model (ADR-0049). */
  vpt: number;
  /** Ready, and nothing of it at body height: a body walks through it (T296: a solid thing that wears it stops nobody). */
  footless?: boolean;
  /** The areas its program marks on its ground, in its own tiles (T346, ADR-0182), read once by `formAreas`. */
  areas?: AreaMap;
  /** The areas its program marks on every layer (T440: a vessel's helm, boarding, hold), read once by `formDeckAreas`. */
  deckAreas?: AreaMap;
  /** A building with its interior (T410, ADR-0214): the furniture its entry's rules place is in its grid. */
  furnished?: boolean;
  /**
   * Asks the runner again for the meshes it let go of (`FormResult.meshesGone`); whoever draws calls it, as often as it likes. `arrived` runs as soon as they
   * are here: the runner may let go of them at the next arrival, before whoever draws comes back.
   */
  remake?: (arrived?: () => void) => void;
}

/**
 * The areas a form's program marks on its ground (T346, ADR-0182): `pasture`, `yard`, `barn`… each with its tiles in the model's own
 * frame (x, y from its corner, before `yaw`; `toLocal` turns a world offset into it), for whoever places people and animals in a
 * structure. Empty until the form is ready, or when the program marks none; read once per form.
 */
export function formAreas(f: Form): AreaMap {
  if (f.areas) return f.areas;
  if (!f.result) return {};
  return (f.areas = areasOf(f.result.grid, f.result.palette, f.vpt, f.base));
}

/**
 * The areas a vessel's program marks on its deck and under it (T440): `helm`, `boarding`, `hold`, each with every tile of the model's own frame
 * where it has a cell, every layer counted (`columnAreasOf`). Empty until the form is ready; read once per form.
 */
export function formDeckAreas(f: Form): AreaMap {
  if (f.deckAreas) return f.deckAreas;
  if (!f.result) return {};
  return (f.deckAreas = columnAreasOf(f.result.grid, f.result.palette, f.vpt));
}

/** How many different seeds a kind of entity has in the world (instances share them: fewer meshes). */
const SEEDS: Record<string, number> = { tree: 4, bush: 3, rock: 4, pebble: 3, cover: 8, arm: 3, person: 8, animal: 4, beast: 4, building: 1, structure: 1, monument: 2 };

/** The seeds a model of a class has in the world, unless its entry says otherwise (`seedsOf`): a handmade card is tried on each (ADR-0161). */
export const classSeeds = (classId: string): number => SEEDS[classId] ?? 2;

/** A step one walks up without noticing (a doorstep, a floor): 0.2 tiles, in voxels of a density. */
export const stepOf = (vpt: number) => Math.round(0.2 * vpt);

/** The first tag of a program, comments skipped (a comment may name a tag, `<markov>`, T113). */
export const rootTag = (xml: string) => /<[a-z]+\b[^>]*>/i.exec(xml.replace(/<!--[\s\S]*?-->/g, ''))?.[0] ?? '';

/**
 * The box of a library entry in voxels: its class's at its size; a structure that grows by rules at the density its entry says
 * (ADR-0179), so an entry sculpted before keeps the box it was sculpted in (`vpt` 16 at Huge, 120 voxels) and a new one has a larger
 * area at every larger size. An entry that says its density was sculpted before the lot of more places too (T370, ADR-0206): its area
 * is the scale of D&D (`scaledTiles`), a Gargantuan one 10 × 10 tiles and not the 25 of then. One that does not say it is at
 * `STRUCTURE_VPT` since T405 (ADR-0209): the box it had at 20 (100, 150, 500 voxels), larger in tiles. The Medium structure the same since
 * T718 (ADR-0377): one that says its density was sculpted at the scale of D&D (2.5 tiles at 20, the migration 0.13 → 0.14 writes it), one that
 * does not is the one-room house from the metre (`MEDIUM_TILES` at 16, 64 voxels).
 */
export function entryBox(cls: AssetClass, info: Pick<ModelInfo, 'size' | 'vpt'> | undefined): Vec3 {
  if (!growsByRules(cls, info?.size) && !fromMetre(cls, info?.size)) return boxOf(cls, info?.size);
  return voxelsOf(typeof info?.vpt === 'number' ? scaledTiles(cls, info.size) : tilesOf(cls, info?.size), vptOf({ class: cls.id, ...info }));
}

/**
 * The box a program runs in: its own `size` if it says one (structures decide on a coarse grid and `map`
 * up), otherwise its entry's box (`entryBox`).
 */
function sizeFor(xml: string, cls: AssetClass, info: ModelInfo | undefined, under = 0): Vec3 | undefined {
  if (/\ssize="/.test(rootTag(xml))) return undefined;
  const [X, Y, Z] = entryBox(cls, info);
  // A model with a cellar (T52b): the box goes down by it, the program writes the cellar in its lowest voxels.
  return [X, Y, Z + under];
}

/** Where a body cannot go: voxel columns solid between a step and a head (above the ground, `base` voxels up the grid). */
export const bodyFoot = (g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt = VPT, base = 0) => footprint(g, palette, base + stepOf(vpt) + 1, base + Math.ceil(0.7 * vpt));

/** Whether a grid has a voxel one sees: a letter with a colour that is not hidden (the program made something, T296). */
export function anyVisible(g: VoxelGrid, palette: Record<string, PaletteEntry>): boolean {
  const colors = colorTable(g.alphabet, palette);
  if (!colors.some(Boolean)) return false;
  const cells = g.cells;
  for (let i = 0; i < cells.length; i++) if (colors[cells[i]]) return true;
  return false;
}

/** The voxel columns of a model with something solid under the ground (its lowest `base` voxels, T52b), if any. */
export function holesOf(g: VoxelGrid, palette: Record<string, PaletteEntry>, base: number): Uint8Array | undefined {
  if (base <= 0) return undefined;
  const colors = colorTable(g.alphabet, palette);
  const XY = g.X * g.Y;
  const out = new Uint8Array(XY);
  let any = false;
  for (let i = 0; i < XY; i++)
    for (let z = 0; z < Math.min(base, g.Z); z++)
      if (colors[g.cells[i + z * XY]]) {
        out[i] = 1;
        any = true;
        break;
      }
  return any ? out : undefined;
}

/** What a body stands on in a model: the ground storey of every column (T53a) and all its floors (T53b). */
export interface Ground {
  /** Per voxel column: the height (voxels) of the solid that starts at the ground and goes up without a gap. */
  floor: Uint8Array;
  /** Per voxel column: a body cannot stand on its ground storey. */
  block: Uint8Array;
  /** Every floor of every column, each with whether a body cannot stand there. */
  levels: Levels;
  /** The columns of the cellar (T52b): there the terrain is not, the floors may be under the ground. */
  hole?: Uint8Array;
}

/**
 * What a body stands on in a model (ADR-0043, T53a, T53b): every floor of every column (the top of each run of
 * solid), and where a body cannot stand — it hits something at body height, or the floor is out of reach. A floor
 * no higher than a step is reached from the ground; a higher one only going to a floor of a neighbouring column at
 * most a step higher or lower: a stair is a ramp, a wall is not, and the stair leads to the floor above.
 */
export function bodyGround(
  g: VoxelGrid,
  palette: Record<string, PaletteEntry>,
  vpt = VPT,
  base = 0,
  hole?: Uint8Array,
  from?: ReadonlyArray<readonly [number, number, number]>,
): Ground & { cellar?: boolean } {
  if (base > 0) return cellarGround(g, palette, vpt, base, hole, from);
  const step = stepOf(vpt);
  const levels = surfaces(g, palette, step + 1, Math.ceil(0.7 * vpt));
  const { start, z, block } = levels;
  const reached = new Uint8Array(z.length);
  const queue: number[] = [];
  for (let i = 0; i < g.X * g.Y; i++) if (z[start[i]] <= step && !block[start[i]]) (reached[start[i]] = 1), queue.push(start[i], i);
  // The floors a walk is given to start from (T611): reached as the bottom's are, so a floor high in the grid (the platform of the metro, six
  // voxels up) is one a body stands on when the walk starts there.
  for (const [x, y, at] of from ?? []) {
    if (x < 0 || y < 0 || x >= g.X || y >= g.Y) continue;
    const i = x + y * g.X;
    const l = levelAt(levels, i, at);
    if (!reached[l] && !block[l]) (reached[l] = 1), queue.push(l, i);
  }
  reach(g, levels, reached, queue, step);
  for (let l = 0; l < block.length; l++) if (!reached[l]) block[l] = 1;
  const floor = floors(g, palette);
  const ground = new Uint8Array(g.X * g.Y);
  for (let i = 0; i < ground.length; i++) ground[i] = block[start[i]];
  return { floor, block: ground, levels };
}

/** From the floors already reached, every floor of a neighbouring column at most a step higher or lower (a ramp). */
function reach(g: VoxelGrid, levels: Levels, reached: Uint8Array, queue: number[], step: number): void {
  const { start, z, block } = levels;
  while (queue.length) {
    const i = queue.pop()!, l = queue.pop()!;
    const x = i % g.X, y = (i - x) / g.X;
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      if (nx < 0 || ny < 0 || nx >= g.X || ny >= g.Y) continue;
      const n = nx + ny * g.X;
      for (let m = start[n]; m < start[n + 1]; m++) {
        if (reached[m] || block[m] || Math.abs(z[m] - z[l]) > step) continue;
        reached[m] = 1;
        queue.push(m, n);
      }
    }
  }
}

/**
 * What a body stands on in a model that goes `base` voxels under the ground (ADR-0091, T52b). Where the model has
 * nothing under the ground the earth is solid up to it (its floor there is `base`, the ground); the columns of the
 * cellar (`hole`) have their own floors, under the ground too. Floors are reached from the ground, the floors around
 * the model; the cellar holds (`cellar`) if a body stands somewhere under the ground and every such floor is reached
 * from the ground storey: by the stair, the only way, since the earth around is more than a step above the cellar.
 * `floor` and `block` are of the ground storey (the floor nearest to the ground), `floor` measured from the ground.
 */
function cellarGround(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number, hole?: Uint8Array, from?: ReadonlyArray<readonly [number, number, number]>): Ground & { cellar: boolean } {
  const step = stepOf(vpt);
  const XY = g.X * g.Y;
  const fill = new Uint16Array(XY);
  for (let i = 0; i < XY; i++) fill[i] = hole?.[i] ? 0 : base;
  const levels = surfaces(g, palette, step + 1, Math.ceil(0.7 * vpt), fill);
  const { start, z, block } = levels;
  const standing = Uint8Array.from(block);
  const reached = new Uint8Array(z.length);
  const queue: number[] = [];
  for (let i = 0; i < XY; i++)
    for (let l = start[i]; l < start[i + 1]; l++) if (Math.abs(z[l] - base) <= step && !block[l]) (reached[l] = 1), queue.push(l, i);
  // A hull (T443, ADR-0230): its deck is reached from where one boards (the area `boarding`, from a pier or a jump), as the Sculptor's
  // checks measure it (`measureVessel`), not a step at a time from the water.
  const boards = new Set(g.alphabet.map((ch, k) => (palette[ch]?.area === 'boarding' ? k : -1)).filter((k) => k >= 0));
  if (boards.size)
    for (let i = 0; i < XY; i++) {
      let here = false;
      for (let k = base; k < g.Z && !here; k++) here = boards.has(g.cells[i + k * XY]);
      if (!here) continue;
      for (let l = start[i]; l < start[i + 1]; l++) if (z[l] >= base && !block[l] && !reached[l]) (reached[l] = 1), queue.push(l, i);
    }
  // The floors the next block reaches (T613, the rule by network): the seams of the underground it feeds, reached as the ground is.
  for (const [x, y, at] of from ?? []) {
    if (!(x >= 0 && y >= 0 && x < g.X && y < g.Y)) continue;
    const i = x + y * g.X;
    const l = levelAt(levels, i, at);
    if (!reached[l] && !block[l]) (reached[l] = 1), queue.push(l, i);
  }
  reach(g, levels, reached, queue, step);
  for (let l = 0; l < block.length; l++) if (!reached[l]) block[l] = 1;
  // The cellar: somewhere under the ground a body stands, and every floor there where it could stand is reached.
  let down = false, lost = false;
  if (hole)
    for (let i = 0; i < XY; i++) {
      if (!hole[i]) continue;
      for (let l = start[i]; l < start[i + 1]; l++) {
        if (z[l] >= base - step || standing[l]) continue;
        if (reached[l]) down = true;
        else lost = true;
      }
    }
  const floor = new Uint8Array(XY);
  const ground = new Uint8Array(XY);
  for (let i = 0; i < XY; i++) {
    const l = levelAt(levels, i, base);
    const v = z[l] - base;
    floor[i] = Math.min(255, Math.max(hole?.[i] ? 1 : 0, v));
    ground[i] = block[l] || Math.abs(v) > step ? 1 : 0;
  }
  return { floor, block: ground, levels, ...(hole ? { hole } : {}), cellar: down && !lost };
}

/**
 * What a body stands on in a model laid `base` voxels under the ground (T52b): with its cellar if the cellar holds
 * (every floor under the ground reached from the ground storey), else as if the earth filled what is under the ground. `from`: floors reached
 * besides the bottom's (`bodyGround`, a model on its ground), or besides the ground storey's (T613: the seams of an underground the next block
 * feeds, the rule by network).
 */
export function groundOfForm(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number, from?: ReadonlyArray<readonly [number, number, number]>): Ground {
  if (base <= 0) return bodyGround(g, palette, vpt, 0, undefined, from);
  const hole = holesOf(g, palette, base);
  const withCellar = hole && bodyGround(g, palette, vpt, base, hole, from);
  if (withCellar?.cellar) return withCellar;
  const without = bodyGround(g, palette, vpt, base);
  return { floor: without.floor, block: without.block, levels: without.levels };
}

/** The base of a complex's form (T612, T635): its underground, as its builder says it. */
const complexBase = (r: FormResult): number => r.complex?.under?.base ?? r.underpass?.base ?? 0;

/** The seams of an underground the next block feeds (T613), if any: reached as the ground is. */
function fedOf(q: FormRequest, r: FormResult, base: number): ReadonlyArray<readonly [number, number, number]> | undefined {
  const fed = q.complex && base ? (r.complex?.under?.fed ?? r.underpass?.fed) : undefined;
  return fed?.length ? fed : undefined;
}

/**
 * The ground of a complex's form as `Forms` reads it (T658), for whoever made the form to make it too: a world's thread of forms, so that a
 * block (36 M voxels, 0.6 s) does not stop the world's own thread when it arrives. Undefined for any other form: its base is its model's
 * entry's, which only `Forms` reads.
 */
export function complexGround(q: FormRequest, r: FormResult): MadeGround | undefined {
  if (!q.complex) return undefined;
  const sunk = complexBase(r);
  const base = sunk < r.grid.Z ? sunk : 0;
  const foot = bodyFoot(r.grid, r.palette, q.vpt, base);
  const g = groundOfForm(r.grid, r.palette, q.vpt, base, fedOf(q, r, base));
  return { vpt: q.vpt, base, foot, floor: g.floor, block: g.block, levels: g.levels, ...(g.hole ? { hole: g.hole } : {}) };
}

/** The floor of a voxel column nearest to a height (voxels): the one a body at that height stands on (T53b). */
export function levelAt(levels: Levels, i: number, at: number): number {
  const { start, z } = levels;
  let best = start[i];
  for (let l = start[i] + 1; l < start[i + 1]; l++) if (Math.abs(z[l] - at) < Math.abs(z[best] - at)) best = l;
  return best;
}

/**
 * Whether a voxel column of a model is solid at its ground (T417): something of it between a step under the ground and the ground, a floor
 * of the ground storey or what stands on it. Over a cellar, a column that is not is the stairwell.
 */
export function solidAtGround(levels: Levels, i: number, ground: number, step: number): boolean {
  for (let l = levels.start[i]; l < levels.start[i + 1]; l++) if (levels.base[l] <= ground && levels.z[l] >= ground - step && levels.z[l] > levels.base[l]) return true;
  return false;
}

/**
 * Whether a body whose box covers a rectangle of the model's own frame (tiles from its centre) and whose feet are
 * at height `at` (voxels above the model's base) is blocked: under it, the floor of a column nearest to its feet
 * is one where it cannot stand, or two neighbouring columns have floors more than a step apart (the edge of a
 * landing, of a stairwell, of a table). Columns outside the model are its ground (floor 0).
 */
export function rampBlocks(f: Form, ground: Ground, x0: number, z0: number, x1: number, z1: number, at = 0, outside?: (vx: number, vy: number) => number | undefined): boolean {
  const g = f.result!.grid;
  const vx0 = Math.max(-1, Math.floor(x0 * f.vpt + g.X / 2)), vx1 = Math.min(g.X, Math.floor(x1 * f.vpt + g.X / 2));
  const vy0 = Math.max(-1, Math.floor(z0 * f.vpt + g.Y / 2)), vy1 = Math.min(g.Y, Math.floor(z1 * f.vpt + g.Y / 2));
  if (vx1 < 0 || vy1 < 0 || vx0 >= g.X || vy0 >= g.Y) return false;
  const step = stepOf(f.vpt);
  const { levels, hole } = ground;
  const w = vx1 - vx0 + 1;
  // Outside the model, its ground: `base` voxels up its grid (T52b).
  const h = new Float64Array(w * (vy1 - vy0 + 1)).fill(f.base);
  for (let y = vy0; y <= vy1; y++)
    for (let x = vx0; x <= vx1; x++) {
      if (x < 0 || y < 0 || x >= g.X || y >= g.Y) {
        // Outside it, where another form has its column dug (T635: a complex and the underpass beside it), that one's floor.
        const o = outside?.(x, y);
        if (o !== undefined && Number.isFinite(o)) h[x - vx0 + (y - vy0) * w] = o;
        continue;
      }
      const i = x + y * g.X;
      const l = levelAt(levels, i, at);
      if (levels.block[l]) return true;
      // Over the cellar, with no floor near the feet, is air (T52b): one does not walk or land over the stairwell. A column over the cellar
      // solid at the ground (the ground storey over the cellar, a stair on it) is not the stairwell (T417): a stair there climbs as elsewhere.
      if (hole?.[i] && Math.abs(levels.z[l] - at) > step && !solidAtGround(levels, i, f.base, step)) return true;
      h[x - vx0 + (y - vy0) * w] = levels.z[l];
    }
  for (let y = 0; y <= vy1 - vy0; y++)
    for (let x = 0; x < w; x++) {
      const v = h[x + y * w];
      if ((x + 1 < w && Math.abs(h[x + 1 + y * w] - v) > step) || (y < vy1 - vy0 && Math.abs(h[x + (y + 1) * w] - v) > step)) return true;
    }
  return false;
}

/**
 * Whether a body on ground lower than a model's (its feet `at` voxels from its base, under it) meets its side (T770): under the rectangle of its box
 * a column solid from the base whose first floor is over a step over the feet, and no more than a body over them.
 */
export function underHull(f: Form, levels: Levels, x0: number, z0: number, x1: number, z1: number, at: number): boolean {
  const g = f.result!.grid;
  if (at + Math.ceil(0.7 * f.vpt) <= 0) return false;
  const vx0 = Math.max(0, Math.floor(x0 * f.vpt + g.X / 2)), vx1 = Math.min(g.X - 1, Math.floor(x1 * f.vpt + g.X / 2));
  const vy0 = Math.max(0, Math.floor(z0 * f.vpt + g.Y / 2)), vy1 = Math.min(g.Y - 1, Math.floor(z1 * f.vpt + g.Y / 2));
  for (let y = vy0; y <= vy1; y++)
    for (let x = vx0; x <= vx1; x++) {
      const l = levels.start[x + y * g.X];
      if (levels.z[l] > levels.base[l] && levels.base[l] === 0 && levels.z[l] - at > stepOf(f.vpt) + 1) return true;
    }
  return false;
}

/**
 * How high a model goes (tiles above its ground) under a rectangle of its own frame (tiles from its centre), for a
 * jump whose feet start `at` voxels above its base and clear `up` voxels: the top of every run of solid that starts
 * below `at + up` (a crate, a wall up to the roof; not the ceiling above, T70), or undefined if none is there (T56b).
 */
export function topUnder(f: Form, levels: Levels, x0: number, z0: number, x1: number, z1: number, at = 0, up = Infinity): number | undefined {
  const g = f.result!.grid;
  const vx0 = Math.max(0, Math.floor(x0 * f.vpt + g.X / 2)), vx1 = Math.min(g.X - 1, Math.floor(x1 * f.vpt + g.X / 2));
  const vy0 = Math.max(0, Math.floor(z0 * f.vpt + g.Y / 2)), vy1 = Math.min(g.Y - 1, Math.floor(z1 * f.vpt + g.Y / 2));
  const { start, z, base } = levels;
  // What is under the ground (a cellar, T52b) is not there for a jump: only what rises above the model's ground.
  let h = f.base;
  for (let y = vy0; y <= vy1; y++)
    for (let x = vx0; x <= vx1; x++) {
      const i = x + y * g.X;
      for (let l = start[i]; l < start[i + 1]; l++) if (base[l] < at + up) h = Math.max(h, z[l]);
    }
  return h > f.base ? (h - f.base) / f.vpt : undefined;
}

/** How far up the first solid above a floor starts, in voxels; undefined under the open sky. */
export function headroomAbove(levels: Levels, i: number, z: number): number | undefined {
  for (let l = levels.start[i]; l < levels.start[i + 1]; l++) if (levels.base[l] > z && levels.z[l] > z) return levels.base[l] - z;
  return undefined;
}

/** The heights with a floor large enough, the largest first, never closer than a body's height. */
function peaks(perZ: Map<number, number>, least: number, apart: number): number[] {
  const out: number[] = [];
  for (const [z] of [...perZ].sort((a, b) => b[1] - a[1])) {
    const area = (perZ.get(z - 1) ?? 0) + perZ.get(z)! + (perZ.get(z + 1) ?? 0);
    if (area < least || out.some((o) => Math.abs(o - z) < apart)) continue;
    out.push(z);
  }
  return out.sort((a, b) => a - b);
}

/**
 * The covered floors reached on foot from the outside ground through the door (ramps/stairs and jumps as the game allows):
 * their heights (voxels from the base), lowest first. A storey needs at least (1.1 tiles)² of covered floor where a body
 * can stand, separated from other storeys by at least 0.7 tiles. A cellar is not a storey (T417, ADR-0162): what stands more than a step
 * under the ground is left out, so a house of one storey with a cellar is a house of one storey (`cellarStoreys` says the floors down there).
 */
export function reachableStoreys(grid: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base = 0, actions: readonly MjxClip[] = [], seed = 1): number[] {
  return aboveGround(storeysOf(walkIn(grid, palette, vpt, base, actions, seed), vpt), base, vpt);
}

/** The storeys over the ground (T417): those no more than a step under it. */
export const aboveGround = (storeys: number[], base: number, vpt: number): number[] => storeys.filter((z) => z >= base - stepOf(vpt));

/**
 * The floors under the ground a body reaches on foot from the door (T417): the heights more than a step under it where the walk stood at
 * least on a body's square of covered floor. A cellar is small, so not a storey's measure (`storeysOf`): a room one goes down to.
 */
export function cellarStoreys(w: Walked, base: number, vpt: number): number[] {
  const body = Math.round(2 * BODY_R * vpt);
  const perZ = new Map<number, number>();
  for (const c of w.celle) if (c.z < base - stepOf(vpt) && headroomAbove(w.levels, c.x + c.y * w.g.X, c.z) !== undefined) perZ.set(c.z, (perZ.get(c.z) ?? 0) + 1);
  return [...perZ].filter(([, n]) => n >= body * body).map(([z]) => z).sort((a, b) => a - b);
}

/** Where a body walks in a model, from the outside ground through the open door: every cell and the height its feet are at. */
export interface Walked {
  /** The grid as the body finds it: the door open. */
  g: VoxelGrid;
  levels: Levels;
  celle: Array<{ x: number; y: number; z: number }>;
  /** The cells the action `open` changed (the door leaves), if the model has one. */
  opened?: number[];
  /** Whether a body standing with its feet `at` voxels up, centred on a column, hits something. */
  blocks: (x: number, y: number, at: number) => boolean;
  /** Whether a body got to a column with its feet `at` voxels up: also the columns just out of the grid, at the height of the ground. */
  reached: (x: number, y: number, at: number) => boolean;
}

/**
 * The covered floor a body enters in a small building (T685, ADR-0369), in tiles²: the centres of the walk from the door (the action `open`
 * taken, as `walkIn` does) on the ground storey, with something over the head, on the model's own floor, solid from the ground (`floors`): the
 * floor the world cuts the building above (`Kernel.structureAt`) and puts what goes inside on (`interiorPoints`). A deck a voxel over the ground
 * is walked but is no floor of the model: nothing there is inside.
 */
export function enteredFloor(w: Walked, palette: Record<string, PaletteEntry>, vpt: number): number {
  const ground = floors(w.g, palette);
  const step = stepOf(vpt);
  const seen = new Set<number>();
  for (const c of w.celle) {
    if (c.x < 0 || c.y < 0 || c.x >= w.g.X || c.y >= w.g.Y) continue;
    const i = c.x + c.y * w.g.X;
    if (c.z > step || !ground[i] || ground[i] > step || headroomAbove(w.levels, i, c.z) === undefined) continue;
    seen.add(i);
  }
  return seen.size / (vpt * vpt);
}

export function storeysOf(w: Walked, vpt: number): number[] {
  const covered = new Map<number, number>();
  for (const c of w.celle) {
    const i = c.x + c.y * w.g.X;
    if (headroomAbove(w.levels, i, c.z) !== undefined) covered.set(c.z, (covered.get(c.z) ?? 0) + 1);
  }
  return peaks(covered, (1.1 * vpt) ** 2, Math.ceil(0.7 * vpt));
}

/** A floor of a model one lives on (T338): its height, and the largest room where one stands. */
export interface RoomMeasure {
  /** The height of its floor, voxels from the base. */
  z: number;
  /** Covered floor where a body stands, in columns of a voxel (where its centre may be). */
  area: number;
  /** The side, in voxels, of the largest square of covered floor with a ceiling at least `clear` above (0: none). */
  room: number;
  /** The highest ceiling over its covered floor, in voxels (how high one could stand). */
  clear: number;
}

/** The parts of a model one lives in, measured (T338, ADR-0179): its storeys, its rooms, its doors. */
export interface HabitableMeasure {
  /** The storeys reached on foot (`reachableStoreys`): over the ground, a cellar is not one (T417). */
  storeys: number[];
  /** The floors under the ground reached on foot from the door (T417): a cellar's, if the model has one. */
  cellar: number[];
  /** Every floor with covered ground where a body stands, at least as large as a storey, reached or not. */
  rooms: RoomMeasure[];
  /** Every door leaf the action `open` takes away: its widest horizontal side and its height, in voxels. */
  doors: Array<{ width: number; height: number }>;
}

/**
 * The storeys, rooms and doors of a model (T338): the storeys as `reachableStoreys` finds them; the rooms on every floor with covered
 * ground where a body stands (the door open), reached or not, so a room too small is said as such even where the way in is shut: the
 * side of the largest square of it under a ceiling at least `clear` voxels up, counting the body's width (the wall the body stands off
 * is the room's edge); the doors from the cells the action `open` changes, each piece measured by its widest side and its height.
 */
export function habitableParts(grid: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, clear: number, base = 0, actions: readonly MjxClip[] = [], seed = 1): HabitableMeasure {
  return habitablePartsOf(walkIn(grid, palette, vpt, base, actions, seed), vpt, clear, base);
}

/** `habitableParts` on a walk already made (T413: the Sculptor's checks measure the parts and a dwelling's floor on one walk), `base` voxels of cellar under it (T417). */
export function habitablePartsOf(w: Walked, vpt: number, clear: number, base = 0): HabitableMeasure {
  const { g } = w;
  const body = Math.round(2 * BODY_R * vpt);
  const { cells, heights } = standingCells(w, vpt);
  const rooms = heights.map((z): RoomMeasure => {
    const mask = new Uint8Array(g.X * g.Y);
    const seen = new Uint8Array(g.X * g.Y);
    let area = 0, top = 0;
    for (const c of cells) {
      if (Math.abs(c.z - z) > 1) continue;
      if (!seen[c.i]) (seen[c.i] = 1), area++;
      top = Math.max(top, c.head);
      if (c.head >= clear) mask[c.i] = 1;
    }
    const side = largestSquare(mask, g.X, g.Y);
    return { z, area, room: side ? side + body : 0, clear: top };
  }).filter((r) => r.room > 0);
  return { storeys: aboveGround(storeysOf(w, vpt), base, vpt), cellar: base > 0 ? cellarStoreys(w, base, vpt) : [], rooms, doors: w.opened ? doorsOf(w.opened, g.X, g.Y) : [] };
}

/**
 * The ground storey's habitable floor a body walks on reached on foot from the door (T700, T717, ADR-0374): on the same walk as
 * `habitablePartsOf` (`walkIn`, through the open door), the covered cells on the lowest storey above ground (`aboveGround(storeysOf)`, or the
 * height with most reached covered cells up to a tile above the ground when no storey reaches a storey's area), each widened by the body's
 * half-width (`BODY_R`, the square `rampBlocks` reads): `floor` is that area in tiles², `side` is how wide it is inside the walls (the shorter
 * side of the box on rows and columns wider than a doorway, so the door's passage does not widen it and partitions, a stair or a hearth inside
 * do not narrow it).
 */
export function habitableFloor(w: Walked, vpt: number, base = 0): HabitableFloor {
  if (!(vpt > 0)) return { floor: 0, side: 0 };
  const { g, levels } = w;
  const X = g.X, Y = g.Y;
  const step = stepOf(vpt);
  const reached = w.celle.filter((c) => c.z >= base - step && headroomAbove(levels, c.x + c.y * X, c.z) !== undefined);
  let zg: number | undefined = aboveGround(storeysOf(w, vpt), base, vpt)[0];
  if (zg === undefined && reached.length) {
    const n = new Map<number, number>();
    for (const c of reached) if (c.z <= base + vpt) n.set(c.z, (n.get(c.z) ?? 0) + 1);
    zg = [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
  }
  if (zg === undefined) return { floor: 0, side: 0 };
  const mask = new Uint8Array(X * Y);
  for (const c of reached) if (Math.abs(c.z - zg) <= 1) mask[c.x + c.y * X] = 1;
  // Every walked centre widened by the body's half-width (`rampBlocks` reads a square around the centre), so a 48-voxel room at 16 is 48 voxels of floor.
  const half = Math.max(0, Math.ceil(BODY_R * vpt - 0.5));
  const floorMask = new Uint8Array(X * Y);
  for (let i = 0; i < X * Y; i++) {
    if (!mask[i]) continue;
    const x0 = i % X, y0 = (i - x0) / X;
    for (let dy = -half; dy <= half; dy++) {
      const y = y0 + dy;
      if (y < 0 || y >= Y) continue;
      const row = y * X;
      for (let dx = -half; dx <= half; dx++) {
        const x = x0 + dx;
        if (x >= 0 && x < X) floorMask[x + row] = 1;
      }
    }
  }
  let x0 = X, x1 = -1, y0 = Y, y1 = -1, count = 0;
  for (let y = 0; y < Y; y++) {
    const row = y * X;
    for (let x = 0; x < X; x++) {
      if (!floorMask[x + row]) continue;
      count++;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (!count) return { floor: 0, side: 0 };
  // Rows and columns wider than a doorway (`minBand`): the door's passage does not widen the box, while partitions, a stair or a hearth inside do not narrow it.
  const minBand = 2 * half + 2 * Math.round(0.3 * vpt);
  let ry0 = Y, ry1 = -1, maxRow = 0;
  for (let y = y0; y <= y1; y++) {
    let n = 0;
    const row = y * X;
    for (let x = x0; x <= x1; x++) n += floorMask[x + row];
    if (n > maxRow) maxRow = n;
    if (n >= minBand) {
      if (y < ry0) ry0 = y;
      ry1 = y;
    }
  }
  let rx0 = X, rx1 = -1, maxCol = 0;
  for (let x = x0; x <= x1; x++) {
    let n = 0;
    for (let y = y0; y <= y1; y++) n += floorMask[x + y * X];
    if (n > maxCol) maxCol = n;
    if (n >= minBand) {
      if (x < rx0) rx0 = x;
      rx1 = x;
    }
  }
  const sideVoxels = rx1 >= rx0 && ry1 >= ry0 ? Math.min(rx1 - rx0 + 1, ry1 - ry0 + 1) : Math.min(maxRow, maxCol);
  return { floor: count / (vpt * vpt), side: sideVoxels / vpt };
}

/** A model's measured ground floor as its index entry keeps it (T719, TM3): two finite non-negative numbers (`floor` and `side`), or undefined. */
export function readFloor(raw: unknown): HabitableFloor | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  if (typeof r.floor !== 'number' || !Number.isFinite(r.floor) || r.floor < 0) return undefined;
  if (typeof r.side !== 'number' || !Number.isFinite(r.side) || r.side < 0) return undefined;
  return { floor: r.floor, side: r.side };
}

const FLOOR_MEMO_LIMIT = 256;
const floorMemo = new Map<string, HabitableFloor>();

/**
 * Measures the walkable covered ground-storey floor of a structure at seed 1 (`habitableFloor` on `walkIn`), pure and deterministic
 * (T719, TM3): runs the program in the same box, density and cellar as the library does (`sizeFor`, `vptOf`, `cellarVoxels`), memoised across
 * calls by its exact inputs so repeated checks over the same library cost nothing. Undefined if the program cannot compile or finish.
 */
export function measureStructureFloor(
  xml: string,
  info: Pick<ModelInfo, 'class' | 'size' | 'vpt' | 'cellar' | 'time'>,
  includes: Record<string, string> = {},
  self?: string,
): HabitableFloor | undefined {
  if (xml.length > MAX_FORM_XML) return undefined;
  const eff = withRoot(info, xml);
  const cls = classOf(eff.class) ?? classOf('structure')!;
  const vpt = vptOf(eff);
  const under = cellarVoxels(eff, xml);
  const size = sizeFor(xml, cls, eff as ModelInfo, under);
  const base = under || underOf(xml);
  const incEntries = Object.entries(includes).sort(([a], [b]) => (a < b ? -1 : 1));
  const incKey = incEntries.length ? JSON.stringify(incEntries) : '';
  const key = `${vpt}|${under}|${size?.join(',') ?? ''}|${incKey}|${xml}`;
  const hit = floorMemo.get(key);
  if (hit) return hit;
  try {
    const m = compileMjx(xml, {
      ...(size ? { size } : {}),
      ...(base ? { base: under } : {}),
      ...(incEntries.length ? { files: includes, ...(self ? { self } : {}) } : {}),
    });
    if (m.sound) return undefined;
    const r = runMjx(m, instanceSeed(1), { deadline: Math.min(info.time ?? MODEL_TIME, MAX_FORM_TIME), limits: FORM_RUN_LIMITS });
    if (!r.finished) return undefined;
    const groundBase = under < r.grid.Z ? under : 0;
    const house = groundBase ? (houseCellar(r.grid, m.program.palette, vpt, groundBase, m.actions, 1)?.grid ?? r.grid) : r.grid;
    const out = habitableFloor(walkIn(house, m.program.palette, vpt, groundBase, m.actions, 1), vpt, groundBase);
    if (floorMemo.size >= FLOOR_MEMO_LIMIT) floorMemo.delete(floorMemo.keys().next().value!);
    floorMemo.set(key, out);
    return out;
  } catch {
    return undefined;
  }
}

/** A covered floor of a column where a body stands (T338): the column, the height of the feet, the ceiling above them. */
export interface StandingCell {
  i: number;
  z: number;
  head: number;
}

/**
 * Every column's covered floors where a body stands, reached or not (the door open), and the heights a room is measured at: those with
 * covered floor, the floors of a voxel more or less with it (a rug, a threshold), at least a body's square, so a room smaller than a
 * storey is measured too and says how small it is. What `habitableParts` measures the rooms on, and what the interior's guard keeps
 * (T409, ADR-0212).
 */
export function standingCells(w: Walked, vpt: number): { cells: StandingCell[]; heights: number[] } {
  const { g, levels } = w;
  const body = Math.round(2 * BODY_R * vpt);
  const cells: StandingCell[] = [];
  const perZ = new Map<number, number>();
  for (let y = 0; y < g.Y; y++)
    for (let x = 0; x < g.X; x++) {
      const i = x + y * g.X;
      for (let l = levels.start[i]; l < levels.start[i + 1]; l++) {
        const z = levels.z[l];
        const head = headroomAbove(levels, i, z);
        if (head === undefined || head <= stepOf(vpt) || w.blocks(x, y, z)) continue;
        cells.push({ i, z, head });
        perZ.set(z, (perZ.get(z) ?? 0) + 1);
      }
    }
  const heights = [...perZ.keys()].filter((z) => (perZ.get(z - 1) ?? 0) + perZ.get(z)! + (perZ.get(z + 1) ?? 0) >= body * body).sort((a, b) => a - b);
  return { cells, heights };
}

/** The side of the largest square of ones in a mask of X × Y. */
export function largestSquare(mask: Uint8Array, X: number, Y: number): number {
  const row = new Uint16Array(X + 1);
  let best = 0;
  for (let y = 0; y < Y; y++) {
    let diag = 0;
    for (let x = 0; x < X; x++) {
      const up = row[x + 1];
      row[x + 1] = mask[x + y * X] ? Math.min(row[x], up, diag) + 1 : 0;
      diag = up;
      if (row[x + 1] > best) best = row[x + 1];
    }
  }
  return best;
}

/** The door leaves among the cells an action changed: each 26-connected piece, its widest horizontal side and its height. */
function doorsOf(cells: number[], X: number, Y: number): Array<{ width: number; height: number }> {
  const set = new Set(cells);
  const out: Array<{ width: number; height: number }> = [];
  const XY = X * Y;
  for (const start of cells) {
    if (!set.has(start)) continue;
    set.delete(start);
    const stack = [start];
    const lo = [Infinity, Infinity, Infinity], hi = [-1, -1, -1];
    while (stack.length) {
      const c = stack.pop()!;
      const p = [c % X, Math.floor(c / X) % Y, Math.floor(c / XY)];
      for (let a = 0; a < 3; a++) (lo[a] = Math.min(lo[a], p[a])), (hi[a] = Math.max(hi[a], p[a]));
      for (let dz = -1; dz <= 1; dz++)
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const nx = p[0] + dx, ny = p[1] + dy;
            if (nx < 0 || ny < 0 || nx >= X || ny >= Y) continue;
            const n = c + dx + dy * X + dz * XY;
            if (!set.has(n)) continue;
            set.delete(n);
            stack.push(n);
          }
    }
    out.push({ width: Math.max(hi[0] - lo[0], hi[1] - lo[1]) + 1, height: hi[2] - lo[2] + 1 });
  }
  return out;
}

/**
 * Where a body walks in a model from the outside ground in front of it (+y), the door walked open (`open`): every step a body takes, and the
 * jumps of the world's jump (`jumps`, the default), over what is no higher than `JUMP_UP`, a tile or more away; without them, on foot only
 * (T513: what the front door and the rooms of a house are measured on). `from` starts it at columns of the grid instead (the feet on the
 * floor nearest to each height given), `closed` keeps it inside the grid (T591: the walk across a brick, from one of its passages);
 * `fromFloors` (T611) makes the floors of `from` reached floors as those at the bottom of the grid are, so a walk may start on a floor high
 * in a brick (the platform of the metro), not only on one within a step of its bottom (a model on its ground only, `base` 0). `ground` (T612)
 * is the grid's `groundOfForm` when the caller has it already (a model with no door to open). `also` (T613) starts it at those columns too,
 * besides the ground in front (the seams of an underground the next block feeds).
 */
export function walkIn(
  grid: VoxelGrid,
  palette: Record<string, PaletteEntry>,
  vpt: number,
  base: number,
  actions: readonly MjxClip[],
  seed: number,
  opts: { jumps?: boolean; from?: ReadonlyArray<readonly [number, number, number]>; closed?: boolean; fromFloors?: boolean; ground?: Ground; also?: ReadonlyArray<readonly [number, number, number]>; radius?: number } = {},
): Walked {
  // The body's half-width (T697): the wanderer's, or a person's of the world (`PERSON_R`), whom a complex's proof walks too.
  const R = opts.radius !== undefined && opts.radius > 0 && opts.radius < 1 ? opts.radius : BODY_R;
  let g = grid;
  let opened: number[] | undefined;
  // The door opens with the action `open` (`apri` before the contract 0.5, T308b): measured open, as a body finds it.
  const clip = actions.find((a) => /^(open|apr)/i.test(a.name));
  if (clip) {
    const copy: Grid3 = { ...grid, cells: new Uint8Array(grid.cells), alphabet: [...grid.alphabet], log: [], epoch: 0 };
    act(copy, clip, seed);
    g = copy;
    opened = [];
    // Compared by letter: the action may add letters to the alphabet.
    for (let i = 0; i < grid.cells.length; i++) if (grid.alphabet[grid.cells[i]] !== copy.alphabet[copy.cells[i]]) opened.push(i);
  }

  // The ground of the grid as the walk's caller already has it (T612: the proof of a complex with its underground reads the cellar rule from it).
  const ground = (!clip && opts.ground) || groundOfForm(g, palette, vpt, base, opts.fromFloors ? opts.from : undefined);
  const f = { result: { grid: g }, vpt, base } as unknown as Form;
  const { levels } = ground;
  const step = stepOf(vpt);
  const m = Math.ceil(R * vpt) + 2;
  const W = g.X + 2 * m;
  const key = (x: number, y: number, at: number) => (x + m + (y + m) * W) * 8192 + (at + 256);
  const blocks = (x: number, y: number, at: number) => {
    const lx = (x + 0.5 - g.X / 2) / vpt, ly = (y + 0.5 - g.Y / 2) / vpt;
    return rampBlocks(f, ground, lx - R, ly - R, lx + R, ly + R, at);
  };
  const piatto = (x: number, y: number, at: number) => {
    const r = Math.ceil(R * vpt);
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const nx = x + dx, ny = y + dy;
        const z = nx >= 0 && ny >= 0 && nx < g.X && ny < g.Y ? levels.z[levelAt(levels, nx + ny * g.X, at)] : base;
        if (Math.abs(z - at) > 1) return false;
      }
    return true;
  };

  const seen = new Set<number>();
  const celle: Array<{ x: number; y: number; z: number }> = [];
  const queue: number[] = [];
  const inGrid = ([x, y]: readonly [number, number, number]) => x >= 0 && y >= 0 && x < g.X && y < g.Y;
  const starts = opts.from?.length ? opts.from.map(([x, y, z]) => [x, y, levels.z[levelAt(levels, x + y * g.X, z)]]) : [[Math.floor(g.X / 2), g.Y + m - 1, base]];
  for (const p of opts.also ?? []) if (inGrid(p)) starts.push([p[0], p[1], levels.z[levelAt(levels, p[0] + p[1] * g.X, p[2])]]);
  for (const [x, y, z] of starts)
    if (!seen.has(key(x, y, z))) {
      seen.add(key(x, y, z));
      queue.push(x, y, z);
    }
  let head = 0;
  while (head < queue.length) {
    const x = queue[head++];
    const y = queue[head++];
    const at = queue[head++];
    if (x >= 0 && y >= 0 && x < g.X && y < g.Y) celle.push({ x, y, z: at });

    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      if (nx < -m || ny < -m || nx >= g.X + m || ny >= g.Y + m) continue;
      const inside = nx >= 0 && ny >= 0 && nx < g.X && ny < g.Y;
      if (opts.closed && !inside) continue;
      const to = inside ? levels.z[levelAt(levels, nx + ny * g.X, at)] : base;
      if (Math.abs(to - at) > step || seen.has(key(nx, ny, to))) continue;
      if (blocks(nx, ny, at) || (to !== at && blocks(nx, ny, to))) continue;
      seen.add(key(nx, ny, to));
      queue.push(nx, ny, to);
    }

    if (opts.jumps !== false && x >= 0 && y >= 0 && x < g.X && y < g.Y && (x % 2 === 0 && y % 2 === 0) && piatto(x, y, at)) {
      const lx0 = (x + 0.5 - g.X / 2) / vpt, ly0 = (y + 0.5 - g.Y / 2) / vpt;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        // Every tenth of a tile on the way, as the world's jump (`Kernel.jump`): what is higher than a jump stops it, a wall thinner than a
        // tile too (T513: before, only where it lands was looked at, and the walk went through the wall between two rooms).
        for (let k = 1; k * 0.1 <= JUMP_FAR + 1e-6; k++) {
          const d = k * 0.1, lx = lx0 + dx * d, ly = ly0 + dy * d;
          const t = topUnder(f, levels, lx - R, ly - R, lx + R, ly + R, at, JUMP_UP * vpt);
          const h0 = (at - base) / vpt;
          if (t !== undefined && t - h0 > JUMP_UP) break;
          const vx = Math.floor(lx * vpt + g.X / 2), vy = Math.floor(ly * vpt + g.Y / 2);
          if (vx < 0 || vy < 0 || vx >= g.X || vy >= g.Y) break;
          if (k < 10) continue;
          const i = vx + vy * g.X;
          const lim = at + JUMP_UP * vpt;
          let h = base;
          for (let l = levels.start[i]; l < levels.start[i + 1]; l++) if (levels.z[l] <= lim) h = Math.max(h, levels.z[l]);
          if (blocks(vx, vy, h)) continue;
          if (!seen.has(key(vx, vy, h)) && piatto(vx, vy, h)) {
            seen.add(key(vx, vy, h));
            queue.push(vx, vy, h);
          }
          break;
        }
      }
    }
  }
  return { g, levels, celle, blocks, reached: (x, y, at) => seen.has(key(x, y, at)), ...(opened ? { opened } : {}) };
}

/** The most forms the process keeps, and the most memory they may take (ADR-0108): a server lives long, and many universes share it. */
export const FORM_CACHE_ENTRIES = 4096;
export const FORM_CACHE_BYTES = 256 * 1024 * 1024;

/**
 * Everything the result of a program depends on, and nothing else (ADR-0108): the whole text of the program, so two programs
 * are never taken for one, the seed, the box and the tint. The model's id, its density, `rig` and `sway` do not change the voxels; `tempo`
 * only says how long to wait for them, and what did not finish in time is not kept. The head is JSON, so where it ends is not in doubt.
 * `base` only where it is said (ADR-0135): the key of every other program stays what it was, and what is kept under it stays good.
 * The files a program reads are part of it (T333): changing one changes the key of whoever reads it; a program that reads none keeps its key.
 */
export function formKey(q: FormRequest): string {
  // A building with its interior (T410) is the furnished entry of T409's key: the bare building keeps its own.
  if (q.interior) {
    const { interior, ...bare } = q;
    return interiorKey(bare, { way: 'data', text: interiorText(interior), seed: interior.seed });
  }
  // A complex (T592): what its builder makes (`COMPLEX_VERSION`), its module's files by their print, two hashes and the length (the text
  // of a set is some hundreds of kilobytes, too long a key for the page's store), its massing's program whole.
  if (q.complex) {
    const text = JSON.stringify(Object.entries(q.complex.files).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
    // The quarter and the props' models (T595) only where said: the key of every other complex stays what it was.
    // The things of the universe (T834): what the list says of each is what the complex does with it.
    const props = q.complex.props?.length ? q.complex.props.map((v) => `${v.key}:${v.request.model}:${v.class}:${v.places.join('+')}:${v.tiles.join('x')}:${v.weight}${v.tall ? ':tall' : ''}:${hashStr(formKey(v.request))}`).join(',') : undefined;
    // The openings' voices (T725), only where the form brings them: the key of a complex without them stays what it was.
    const openings = q.complex.openings?.length ? q.complex.openings.map((o) => `${o.model}:${o.tags.type}:${o.tags.light}:${o.tags.how}:${o.weight}:${o.requests.map((r) => hashStr(formKey(r))).join('/')}`).join(',') : undefined;
    const more = [...(q.complex.quarter ? [`quarter:${q.complex.quarter}`] : []), ...(props ? [`props:${props}`] : []), ...(openings ? [`openings:${openings}`] : []), ...(q.complex.net ? [`net:${JSON.stringify(q.complex.net)}`] : []), ...(q.complex.underpass ? [`underpass:${q.complex.underpass.net}:${q.complex.underpass.bays}`] : []), ...(q.complex.plan === false ? ['plan:false'] : []), ...(q.complex.open ? [`open:${q.complex.open}`] : [])];
    return JSON.stringify(['complex', COMPLEX_VERSION, String(q.seed), q.complex.dir, q.complex.massing, hashStr(text), hashStr(`${text.length}|${text}`), text.length, ...more]) + q.xml;
  }
  const files = q.files && Object.keys(q.files).length ? JSON.stringify(Object.entries(q.files).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : '';
  return JSON.stringify([String(q.seed), q.size?.map(String) ?? null, q.tint?.symbol ?? null, q.tint?.color ?? null, ...(typeof q.base === 'number' ? [String(q.base), ...(q.base > 0 ? [`cellar:${CELLAR_RULE}`] : [])] : [])]) + q.xml + files;
}

/**
 * What an interior is made of (T409, ADR-0212): the way (`program`, a MarkovJunior program of a second stage run on the stage of
 * `interior.ts`; `data`, the choice of furniture that exists), its whole text (the program, or the rules and the catalogue as JSON) and
 * the seed of the furnishing.
 */
export interface InteriorRequest {
  way: 'program' | 'data';
  text: string;
  seed: number;
}

/**
 * The key of a furnished building (T409, ADR-0212): everything the empty building depends on (`formKey`) and everything its interior
 * does, so the same building with another program, other rules or another seed of the furnishing is another entry, and the empty
 * building keeps its own. The head is JSON that a `formKey` never starts with (a seed is a number): the two are never taken for one.
 */
export function interiorKey(q: FormRequest, interior: InteriorRequest): string {
  return JSON.stringify(['interior', interior.way, String(interior.seed), interior.text]) + formKey(q);
}

/** A furnished building from the cache, or made once and kept under its interior's key (T409): the interior is a function of (building, interior). */
export function furnishedResult(cache: FormCache, q: FormRequest, interior: InteriorRequest, make: () => FormResult): FormResult {
  const key = interiorKey(q, interior);
  return cache.get(key) ?? cache.set(key, make());
}

/** Results somewhere slower than memory, under a `formKey`: only the tests have one (`tests/setup/forms-disk.ts`). */
export interface FormBacking {
  read(key: string): FormResult | undefined;
  write(key: string, result: FormResult): void;
}

/** A result nobody can change: every kernel of the process gets this same object. Typed arrays cannot be frozen, their `cells` nobody writes (`instanceGrid` copies). */
function sealed(r: FormResult): FormResult {
  const palette: FormResult['palette'] = {};
  for (const [k, v] of Object.entries(r.palette)) palette[k] = Object.freeze({ ...v });
  const { X, Y, Z, cells, alphabet } = r.grid;
  return Object.freeze({
    grid: Object.freeze({ X, Y, Z, cells, alphabet: Object.freeze([...alphabet]) as string[] }),
    palette: Object.freeze(palette),
    actions: Object.freeze(r.actions.map((a) => Object.freeze({ ...a }))) as FormResult['actions'],
    animations: Object.freeze([...r.animations]) as string[],
    ...(r.furniture ? { furniture: Object.freeze(r.furniture.map((p) => Object.freeze({ id: p.id, box: Object.freeze([...p.box]) as PieceBox, ...(p.cells ? { cells: Object.freeze([...p.cells]) as number[] } : {}), ...(p.prop ? { prop: p.prop } : {}), ...(p.light ? { light: Object.freeze({ ...p.light }) } : {}) }))) as FormResult['furniture'] } : {}),
    ...(r.complex ? { complex: Object.freeze(r.complex) } : {}),
    ...(r.underpass ? { underpass: Object.freeze(r.underpass) } : {}),
    ...(r.doors ? { doors: Object.freeze(r.doors.map((d) => Object.freeze({ ...d, shut: Object.freeze({ ...d.shut }), ...(d.open ? { open: Object.freeze({ ...d.open }) } : {}) }))) as DoorLeaf[] } : {}),
  });
}

/**
 * The results of the programs, least recently used out first (ADR-0108). There is no way to empty it: a program written anew has
 * another key, and one kernel must not take away the forms of the others.
 */
export class FormCache {
  private entries = new Map<string, { result: FormResult; weight: number }>();
  /** About how much memory the results and their keys take. */
  bytes = 0;
  backing?: FormBacking;

  constructor(
    readonly maxEntries = FORM_CACHE_ENTRIES,
    readonly maxBytes = FORM_CACHE_BYTES,
  ) {}

  get size(): number {
    return this.entries.size;
  }

  get(key: string): FormResult | undefined {
    const e = this.entries.get(key);
    if (e) {
      this.entries.delete(key);
      this.entries.set(key, e);
      return e.result;
    }
    const stored = this.backing?.read(key);
    return stored && this.keep(key, stored);
  }

  /** Keeps a finished result and gives back the sealed one, the one to hand out. */
  set(key: string, result: FormResult): FormResult {
    const kept = this.keep(key, result);
    this.backing?.write(key, kept);
    return kept;
  }

  private keep(key: string, result: FormResult): FormResult {
    const kept = sealed(result);
    // Characters take at most two bytes; the rest of a result (palette, names) is small, a kilobyte at most for what is seen. The leaves of a
    // complex's doors (T726) are texts of some hundreds of kilobytes for a block.
    const weight = kept.grid.cells.length + 2 * key.length + 1024 + (kept.doors ?? []).reduce((n, d) => n + 2 * (d.shut.cells.length + (d.open?.cells.length ?? 0)) + 64, 0);
    const old = this.entries.get(key);
    if (old) this.bytes -= old.weight;
    this.entries.delete(key);
    // Bigger than the whole cache: it goes to who asked, and would only push out everything else.
    if (weight > this.maxBytes) return kept;
    this.entries.set(key, { result: kept, weight });
    this.bytes += weight;
    for (const [k, e] of this.entries) {
      if (this.entries.size <= this.maxEntries && this.bytes <= this.maxBytes) break;
      this.entries.delete(k);
      this.bytes -= e.weight;
    }
    return kept;
  }
}

/** The cache of this process: every `InlineRunner` that does not say otherwise, so every kernel in Node (ADR-0108). */
export const sharedForms = new FormCache();

/** Runs programs in this thread (Node, tests): no meshes. A program with a seed runs once in a process, for all its kernels. */
export class InlineRunner implements FormRunner {
  constructor(private cache: FormCache = sharedForms) {}

  async run(q: FormRequest): Promise<FormResult> {
    return drain(this.steps(q));
  }

  *steps(q: FormRequest): Steps<FormResult> {
    const key = formKey(q);
    const hit = this.cache.get(key);
    if (hit) return hit;
    const { model: _compiled, finished, ...result } = yield* runFormSteps(q);
    // Out of time or of steps it is half a model, and how far it got depends on the machine: it goes to who asked and stops there.
    return finished ? this.cache.set(key, result) : result;
  }
}

type RunForm = FormResult & { model: ReturnType<typeof compileMjx>; finished: boolean };

/** `runForm` in steps (T650): a complex's form yields between its seeds and its buildings (`complexFormSteps`), any other runs at once. */
export function* runFormSteps(q: FormRequest): Steps<RunForm> {
  if (q.complex) return yield* complexFormSteps(q);
  return runForm(q);
}

/** The pure part of running a form (the browser's worker does the same, then makes meshes). */
export function runForm(q: FormRequest): RunForm {
  if (q.complex) return drain(complexFormSteps(q));
  if (q.xml.length > MAX_FORM_XML) throw new Mj3Error(`programma troppo lungo (max ${MAX_FORM_XML} caratteri)`);
  const m = compileMjx(q.xml, { ...(q.size ? { size: q.size } : {}), ...(typeof q.base === 'number' ? { base: q.base } : {}), ...(q.files ? { files: q.files, ...(q.model ? { self: q.model } : {}) } : {}) });
  if (q.tint && m.program.palette[q.tint.symbol]) m.program.palette[q.tint.symbol] = { ...m.program.palette[q.tint.symbol], color: q.tint.color };
  // A program with pieces may be larger, and its pieces have their own time besides the model's (T339, ADR-0178).
  const r = runMjx(m, q.seed, { deadline: Math.min(q.tempo ?? MODEL_TIME, MAX_FORM_TIME), limits: FORM_RUN_LIMITS });
  const g = r.grid;
  // The cellar as large as the house (T683, ADR-0368): the kernel digs it under the covered floor of the ground storey, where it holds.
  const wide = r.finished && typeof q.base === 'number' && q.base > 0 ? houseCellar({ X: g.X, Y: g.Y, Z: g.Z, cells: g.cells, alphabet: g.alphabet }, m.program.palette, q.vpt, q.base, m.actions, q.seed) : undefined;
  const out = {
    model: m,
    finished: r.finished,
    grid: wide?.grid ?? ({ X: g.X, Y: g.Y, Z: g.Z, cells: g.cells, alphabet: g.alphabet } as VoxelGrid),
    palette: m.program.palette,
    actions: m.actions.map((a) => ({ name: a.name, label: a.label })),
    animations: m.animations.map((a) => a.name),
  };
  // Its interior (T410): placed on the building only when the building is whole; what cannot be placed leaves it as built.
  const furnished = q.interior && r.finished ? furnishForm(q.interior, out, q.vpt, m.actions) : undefined;
  return furnished ? { ...out, grid: furnished.grid, palette: furnished.palette, furniture: (furnished.items ?? []).map((p) => ({ id: p.id, box: p.box, ...(p.cells ? { cells: p.cells } : {}) })) } : out;
}

/** What a complex's form is besides its voxels for whoever meshes it: no actions, no animations (a compiled program of nothing). */
let complexStub: ReturnType<typeof compileMjx> | undefined;
const stubOf = () => (complexStub ??= compileMjx('<sequence values="B" size="1 1 1"><box at="0 0 0" size="1 1 1" color="B"/></sequence>'));

/**
 * The form of a complex (T592, ADR-0297): woven from its module as `buildComplex` says, its seed the request's (a later one if its wave does
 * not close or the proof of the walk leaves a room out, D8 A, T617); its interior placed building by building with the functions of its rooms
 * (`furnishComplex`). A module that does not read, or no seed that holds, throws: the form fails, the lot keeps the generic structure (rule 7)
 * and the world notes the shortfall. A seed the clock took (`late`) is half a form: it goes to who asked, never kept.
 */
function* complexFormSteps(q: FormRequest): Steps<RunForm> {
  const c = q.complex!;
  const mod = complexModules(c.files).find((m) => m.dir === c.dir);
  if (!mod) throw new Mj3Error(`il modulo del complesso ${c.dir} non si legge`);
  // An underpass between two complexes (T635): the set of the underground of the module, its network along the ring.
  if (c.underpass) {
    const u = buildUnderpass(mod, c.files, c.underpass.net, c.underpass.bays, q.seed);
    return { model: stubOf(), finished: true, grid: { X: u.grid.X, Y: u.grid.Y, Z: u.grid.Z, cells: u.grid.cells, alphabet: u.grid.alphabet } as VoxelGrid, palette: u.palette, actions: [], animations: [], underpass: u.info };
  }
  const props = complexProps(c.props);
  const openings = complexOpenings(c.openings);
  yield;
  const r = yield* buildComplexSteps(mod, c.files, c.massing, q.seed, { deadline: Math.min(q.tempo ?? COMPLEX_TIME, COMPLEX_TIME), ...(c.open ? { open: c.open } : {}), ...(c.quarter ? { quarter: c.quarter } : {}), ...(props.length ? { props } : {}), ...(openings.length ? { openings } : {}), ...(c.net ? { net: c.net } : {}), ...(c.plan === false ? { plan: false } : {}) });
  // Where its lot gives on a seat of the nets (T730) the edge is the street's: the bays of its ring there are not drawn.
  if (c.open) openRing(r.grid, c.open, r.info.under?.base ?? 0);
  // The things of the universe in its places (T834) are things as the pieces of its interior are: found under the cursor, with the menu of every
  // thing, taken away with their voxels. Away while the rooms are furnished: what stands in a yard never changes the furniture of a home.
  const things = r.things?.length ? complexThings(r.grid, r.palette, r.things, r.info.storey, r.info.under?.base ?? 0) : [];
  const painted = things.map((t) => t.cells.map((i) => r.grid.cells[i]));
  for (const t of things) for (const i of t.cells) r.grid.cells[i] = 0;
  const out = { model: stubOf(), finished: !r.info.late, grid: { X: r.grid.X, Y: r.grid.Y, Z: r.grid.Z, cells: r.grid.cells, alphabet: r.grid.alphabet } as VoxelGrid, palette: r.palette, actions: [], animations: [], complex: r.info };
  yield;
  const furnished = q.interior ? yield* furnishComplexSteps(q.interior, out, q.vpt, r.info) : undefined;
  const made: RunForm = furnished ? { ...out, grid: furnished.grid, palette: furnished.palette, furniture: (furnished.items ?? []).map((p) => ({ id: p.id, box: p.box, ...(p.cells ? { cells: p.cells } : {}) })) } : out;
  things.forEach((t, n) => t.cells.forEach((i, k) => (made.grid.cells[i] = painted[n][k])));
  // The real doors (T726): every leaf that is still its door's (the furnishing may have left some bare) leaves the grid, and the form carries
  // it apart in its two states; the instance says which are open.
  const doors = r.leaves?.length && r.pre && r.info.plan ? complexDoors(made.grid, r.pre, r.info.plan.doors, r.leaves, r.info.storey, r.info.under?.base ?? 0) : [];
  return { ...made, ...(things.length ? { furniture: [...(made.furniture ?? []), ...things] } : {}), ...(doors.length ? { doors } : {}) };
}

/**
 * The things of the universe a complex may have (T834): the model of each run as its request says and brought to the set's density and to the
 * measure the list gives it (`propPieceOf`); a model that draws nothing is left out, and its places take another or stay empty (T645).
 */
function complexProps(reqs: ComplexRequest['props']): PropVoice[] {
  return (reqs ?? []).flatMap((v): PropVoice[] => {
    const piece = propPieceOf(v.request, v.tiles);
    // A tree, a post, a fountain stand where they are; the rest has a back.
    return piece ? [{ key: v.key, places: v.places, weight: v.weight, ...(v.tall ? { tall: true } : {}), ...(v.class === 'furniture' || v.class === 'object' ? { back: true } : {}), piece }] : [];
  });
}

/**
 * A model at the measure the list gives its thing (T834; tiles: its long side, its short one, its height): as it was sculpted, or smaller where its box
 * is larger than that (a tree of the library, two tiles wide, in a yard), the same in every place; never larger.
 */
export function propPieceOf(q: FormRequest, tiles: readonly [number, number, number]): PropPiece | undefined {
  const model = q.model;
  const whole = model ? furniturePiece(model, q, BRICK_VPT) : undefined;
  if (!model || !whole) return undefined;
  const long = Math.max(whole.X, whole.Y), short = Math.min(whole.X, whole.Y);
  const k = Math.min(1, (tiles[0] * BRICK_VPT) / long, (PROPS_LIMITS.depth * BRICK_VPT) / short, (tiles[2] * BRICK_VPT) / whole.Z);
  const piece = k < 1 ? furniturePiece(model, q, BRICK_VPT * k) : whole;
  return piece ? { ...piece, model } : undefined;
}

/**
 * The pieces of the openings of a complex (T725): every voice's seeds run as their requests say, at their own density (the kernel brings
 * them to every opening); a voice whose seeds draw nothing is left out.
 */
export function complexOpenings(list: ComplexRequest['openings']): OpeningPiece[] {
  const out: OpeningPiece[] = [];
  for (const o of list ?? []) {
    const pieces = o.requests.flatMap((q) => {
      const piece = furniturePiece(o.model, q, q.vpt);
      return piece ? [piece] : [];
    });
    if (pieces.length) out.push({ model: o.model, tags: o.tags, weight: o.weight, pieces });
  }
  return out;
}

/** A complex of the universe as the forms know it (T592): its module, its massing, the quarter of its region (T595), the files it reads, the print of them. */
interface KnownComplex {
  mod: ComplexModule;
  massing: MassingSpec;
  quarter?: QuarterSpec;
  files: Record<string, string>;
  hash: number;
  /** The things of the universe's list for the places of its set (T834), with the model each wears now. */
  props: Array<{ thing: WorldProp; model: string }>;
  /** The piece of the world's networks it receives (T613): the id says it after `PIECE_MARK`. */
  net?: UnderPiece;
  /** The pool of the openings of its setting (T725): the voices of the library of the class `opening` with their tags. */
  openings: OpeningEntry[];
  /** The sides of its lot that give on a seat of the nets (T730): the id says them after `OPEN_MARK`. */
  open?: number;
}

/**
 * The ghost of a building not made yet (T690, ADR-0366): what waits for its own model of class `structure` or `building` (a structure of a lot,
 * a common house, a thing of the class, a card isolated here) is a block of translucent cyan at the measures it will have, the same in every
 * universe, never the seed's cottage of its class. A program of the kernel (rule 11), as the complexes: its id says its measures in voxels at
 * `GHOST_VPT`, x × y × z (`ghostModelId`), and the forms read it back without trusting it (ids come from the wire). It has no action, no
 * door and no interior: the building opens only when its own model arrives; and it blocks where it stands, as the building will (rule 10).
 */
/**
 * The generic houses of a setting (T712, ADR-0372): what a building that waits for nothing wears (a lot with no structure asked in a world with
 * no common house of its own, a venture's house, a module of the class that names no model) is the seed's house of the world's setting, so a
 * world of today offline does not show the medieval half-timbered house and cottage. One program a class and a setting in the seed
 * (`structure-<setting>`, `building-<setting>`, written by `tools/generici/`), each a house one enters (the least habitable floor of T700);
 * the medieval setting, and a world whose setting is none of these, keep the seed's `structure` and `building` (aurora, ADR-0134).
 */
export const GENERIC_SETTINGS = ['steampunk', 'moderno', 'futuristico', 'western', 'pirates', 'space'] as const;
/** The id of a setting's generic house of a class. */
export const settingGenericId = (classe: string, setting: string): string => `${classe}-${setting}`;
const SETTING_GENERIC = new RegExp(`^(structure|building)-(${GENERIC_SETTINGS.join('|')})$`);
/** Whether a model is the generic house of a setting (T712): a generic as the seed's of its class, never an example nor an option to reuse. */
export const isSettingGeneric = (id: string | undefined): boolean => typeof id === 'string' && SETTING_GENERIC.test(id);

/**
 * The setting whose generic houses a universe wears (T712): its theme of the Genesis, when it is one of the list word for word; else the
 * theme of the structural set it says (`universe.json → setting`, T620: aurora the medieval, neapolis the modern, steampunk); else none.
 */
export function genericSettingOf(files: FileMap): string | undefined {
  let config: { theme?: unknown; setting?: unknown } = {};
  try {
    const read = JSON.parse(files['universe.json'] ?? '{}');
    if (read && typeof read === 'object') config = read;
  } catch {
    // An unreadable universe.json: the seed's generics.
  }
  const theme = themeOfText(files[typeof config.theme === 'string' ? config.theme : 'prompts/theme.md'] ?? '')?.id;
  if (theme) return theme;
  const said = typeof config.setting === 'string' ? config.setting : undefined;
  return said ? Object.entries(THEME_SETTINGS).find(([, s]) => s === said)?.[0] : undefined;
}

export const GHOST_PREFIX = 'ghost-';
/** Voxels a tile of a ghost: a quarter of a tile, a coarse grid (a block of a lot of many places stays small). */
export const GHOST_VPT = 4;
/** The classes whose waiting is a ghost: the buildings. A monument, a vessel, a thing wear the generic of their class as before. */
export const GHOST_CLASSES: ReadonlySet<string> = new Set(['structure', 'building']);
/** The longest side of a ghost, in voxels (64 tiles at `GHOST_VPT`), and the shortest. */
const GHOST_MAX = 256;
/** The colours of a ghost: the block and its edges, translucent (`alpha`), never glowing (what glows in the world are the runes, rule 0). */
const GHOST_BODY = '5fe3f0';
const GHOST_EDGE = 'b4f6ff';

/** The id of the ghost of these measures (tiles: across, deep, tall, as the model looks), each at least a quarter of a tile. */
export function ghostModelId(tiles: readonly number[]): string {
  const q = [0, 1, 2].map((i) => {
    const t = Number(tiles[i]);
    return Math.max(1, Math.min(GHOST_MAX, Math.round((Number.isFinite(t) ? t : 1) * GHOST_VPT)));
  });
  return `${GHOST_PREFIX}${q[0]}-${q[1]}-${q[2]}`;
}

/** The measures in voxels a ghost's id says (`ghostModelId`), or undefined for any other id. */
export function readGhostId(id: string | undefined): Vec3 | undefined {
  const m = typeof id === 'string' ? /^ghost-([1-9]\d{0,2})-([1-9]\d{0,2})-([1-9]\d{0,2})$/.exec(id) : null;
  const v = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : undefined;
  return v && v.every((n) => n <= GHOST_MAX) ? (v as Vec3) : undefined;
}

/** Whether a model is the ghost of a building not made yet (T690). */
export const isGhostModel = (id: string | undefined): boolean => !!readGhostId(id);

/** The program of a ghost: its box filled with the translucent cyan, its twelve edges a little more opaque, so the block reads as one. */
export function ghostProgram([X, Y, Z]: Vec3): string {
  const [x, y, z] = [X - 1, Y - 1, Z - 1];
  const edge = (a: Vec3, b: Vec3) => `  <line at="${a.join(' ')}" to="${b.join(' ')}" r="0" color="E"/>`;
  const edges: string[] = [];
  for (const [a, b] of [[0, 0], [x, 0], [0, y], [x, y]] as const) edges.push(edge([a, b, 0], [a, b, z]));
  for (const h of z > 0 ? [0, z] : [0]) {
    edges.push(edge([0, 0, h], [x, 0, h]), edge([0, y, h], [x, y, h]), edge([0, 0, h], [0, y, h]), edge([x, 0, h], [x, y, h]));
  }
  return [
    `<sequence values="BCE" size="${X} ${Y} ${Z}" name="Fantasma">`,
    `  <color symbol="C" value="${GHOST_BODY}" alpha="0.32" name="ciò che non è ancora fatto"/>`,
    `  <color symbol="E" value="${GHOST_EDGE}" alpha="0.7" name="i suoi spigoli"/>`,
    '  <all in="B" out="C"/>',
    ...edges,
    '</sequence>',
  ].join('\n');
}

/** The entry of a ghost: a building of the kernel at `GHOST_VPT`, one seed. */
const GHOST_ENTRY: ModelInfo = { class: 'building', name: 'fantasma', author: 'kernel', vpt: GHOST_VPT, seeds: 1 };

/** The entry of an underpass (T635): a structure of the kernel at 16 voxels a tile, one seed (the same bays everywhere). */
const UNDERPASS_ENTRY: ModelInfo = { class: 'structure', size: 'large', name: 'passante', author: 'kernel', vpt: STRUCTURE_VPT, seeds: 1 };

export class Forms {
  private forms = new Map<string, Form>();
  /** The complexes the universe's modules make (T592), by the id of the model they wear (`complexModelId`): never a program of `models/`. */
  private complexes = new Map<string, KnownComplex>();
  /** The complexes with a piece of the world's networks (T613), by id, read once from the id of the one without it. */
  private pieced = new Map<string, KnownComplex | null>();
  /** The underpasses between two complexes (T635), by id: the module whose set of the underground weaves them, read once from the id. */
  private underpasses = new Map<string, { mod: ComplexModule; files: Record<string, string>; net: 'sewer' | 'metro'; bays: number; hash: number } | null>();
  private library: Record<string, ModelInfo> = {};
  private files: FileMap = {};
  /** Hash of each program's text and of the files it reads: a form is of a program as it is written now. */
  private hashes = new Map<string, number>();
  /** The files of models/ each program reads (T333), gathered once per load. */
  private includes = new Map<string, Record<string, string>>();
  /** Forms whose meshes were asked for again and have not arrived. */
  private remaking = new Set<Form>();
  /** The run of each pending form: it ends when the form is ready or has failed (`settled`). */
  private running = new Map<Form, Promise<void>>();
  /**
   * The models nobody wears here, by the hash of their program when they were isolated (T296): a brought card that fails in this world. A
   * program written anew is another program, and may be worn again.
   */
  private isolated = new Map<string, number>();
  /** The interiors of the buildings (T410) and the furniture they may hold, read once per load of the files. */
  private interiors = new Map<string, { data: Omit<InteriorData, 'seed'>; hash: number; hasStratum: boolean } | null>();
  private offered?: string[];
  /** The interiors by role of the world (T663, `world/interiors.json`), read without trusting them on every load of the files. */
  private byRole = new Map<Role, InteriorSpec>();
  /**
   * The furniture of this world, its kinds and what every function of a room takes (T778, `world.settings`): what the rules of the rooms read,
   * here and on every client, and what the director of the library asks the Forge for.
   */
  furnishing: Furnishing = SEED_FURNISHING;
  /** Whether the world is of the void (T683, `nature.geography`): the kernel's cellar rule is the storeroom's. */
  private voidWorld = false;
  /** The setting whose generic houses this universe wears (T712, `genericSettingOf`). */
  private genericSetting?: string;
  /** Bumped whenever a form becomes ready (renderers rebuild what used stand-ins). */
  version = 0;
  onReady?: (f: Form) => void;
  /** A form whose program threw, or whose runner gave up on it (a worker that stopped, T296). */
  onFail?: (f: Form) => void;

  constructor(public runner: FormRunner) {}

  /** The universe's files changed: the library is read again; forms of changed programs are dropped. */
  load(files: FileMap): void {
    this.files = files;
    this.hashes.clear();
    this.includes.clear();
    this.interiors.clear();
    this.offered = undefined;
    this.byRole = readRoleInteriors(files);
    this.furnishing = furnishingOf(files);
    try {
      this.voidWorld = (JSON.parse(files['universe.json'] ?? '{}') as { nature?: { geography?: unknown } })?.nature?.geography === 'void';
    } catch {
      this.voidWorld = false;
    }
    this.genericSetting = genericSettingOf(files);
    try {
      // The class and size of a model as the contract 0.1 wrote them are read as the internal ones (T307a), and so are the fields of 0.3
      // (`classe`, `taglia`, T308a): the values first, their repair reads the fields of before.
      this.library = Object.fromEntries(Object.entries(JSON.parse(files[MODELS_INDEX] ?? '{}') as Record<string, ModelInfo>).map(([id, info]) => [id, internalFields('modelInfo', internalModelInfo(info))]));
    } catch {
      this.library = {};
    }
    this.complexes.clear();
    this.pieced.clear();
    this.underpasses.clear();
    for (const mod of complexModules(files)) {
      const mf = moduleFiles(files, mod.dir);
      // The props' models of the library (T595): a model sculpted or worn later is another print, and the complexes are made again with it.
      // A tree or a bush the universe has no model of wears the library's of its class (T645): never the set's voxels.
      const has = (id: string) => this.files[`${MODELS_DIR}${id}.xml`] !== undefined;
      const props = propsFor(propsOf(files, mod.setting), placesOf(mod.spec.bricks)).map((thing) => {
        const own = propModelId(mod.setting, thing.key);
        return { thing, model: has(own) ? own : (propStandIn(thing.class, this.library, has) ?? own) };
      });
      const worn = props.map((p) => `${p.thing.key}/${p.thing.places.join('+')}/${p.thing.tiles.join('x')}/${p.thing.weight ?? 1}/${p.thing.class}${p.thing.tall ? '/tall' : ''}=${p.model}:${this.files[`${MODELS_DIR}${p.model}.xml`] !== undefined ? this.hashOf(p.model) : '-'}`).join(',');
      // The openings of its setting (T725): a voice sculpted later is another print, and the complexes are made again with it.
      const openings = openingPool(this.library, has, mod.setting);
      const doors = openings.length ? `|${openings.map((e) => `${e.model}:${this.hashOf(e.model)}:${JSON.stringify(e.tags)}:${e.weight}`).join(',')}` : '';
      const h = hashStr(`${JSON.stringify(Object.entries(mf))}|${worn}${doors}`);
      for (const m of mod.massings) {
        this.complexes.set(complexModelId(mod.setting, m.name), { mod, massing: m, files: mf, hash: hashStr(`${h}|${m.name}`), props, openings });
        // One for every quarter of the module (T595): the same massing, the typologies drawn by the quarter's weights.
        for (const q of mod.quarters) this.complexes.set(complexModelId(mod.setting, m.name, q.name), { mod, massing: m, quarter: q, files: mf, hash: hashStr(`${h}|${m.name}|${q.name}`), props, openings });
      }
    }
  }

  /**
   * The complex a model's id names (T592): one of the module's, or (T613) one of them with a piece of the world's networks after
   * `PIECE_MARK` (`complexModelId`), its print the one's and the piece's. Undefined for any other id.
   */
  private complexAt(model: string): KnownComplex | undefined {
    const own = this.complexes.get(model);
    if (own) return own;
    if (model.indexOf(PIECE_MARK) < 0 && model.indexOf(OPEN_MARK) < 0) return undefined;
    let c = this.pieced.get(model);
    if (c === undefined) {
      // Its marks (T613, T730): the sides of its lot that give on a seat, the piece of the world's networks; anything else is no complex.
      const marks = complexMarks(model);
      const base = marks ? this.complexes.get(marks.base) : undefined;
      const net = marks?.piece !== undefined ? readPieceCode(marks.piece) : undefined;
      c = marks && base && (marks.piece === undefined || net) ? { ...base, ...(net ? { net } : {}), ...(marks.open ? { open: marks.open } : {}), hash: hashStr(`${base.hash}|${model.slice(marks.base.length)}`) } : null;
      if (this.pieced.size > 512) this.pieced.clear();
      this.pieced.set(model, c);
    }
    return c ?? undefined;
  }

  /**
   * The underpass a model's id names (T635, `underpassModelId`): of a module of the universe with a set of the underground and the network
   * among those it digs. Undefined for any other id.
   */
  private underpassAt(model: string): { mod: ComplexModule; files: Record<string, string>; net: 'sewer' | 'metro'; bays: number; hash: number } | undefined {
    if (!model.startsWith('underpass-')) return undefined;
    let u = this.underpasses.get(model);
    if (u === undefined) {
      const id = readUnderpassId(model);
      const known = id && [...this.complexes.values()].find((c) => c.mod.setting === id.setting && c.mod.under);
      const nets = known ? new Set((known.mod.under?.bricks ?? []).flatMap((b) => Object.values(b.roles ?? {}).flatMap((l) => [...String(l)]))) : undefined;
      const digs = id && nets && (id.net === 'sewer' ? nets.has('W') : nets.has('G'));
      u = id && known && digs ? { mod: known.mod, files: known.files, net: id.net, bays: id.bays, hash: hashStr(`${hashStr(JSON.stringify(Object.entries(known.files)))}|${model}`) } : null;
      if (this.underpasses.size > 64) this.underpasses.clear();
      this.underpasses.set(model, u);
    }
    return u ?? undefined;
  }

  /** Whether a model is an underpass between two complexes (T635). */
  isUnderpass(model: string | undefined): boolean {
    return !!model && !!this.underpassAt(model);
  }

  /** What the list of the universe says of a thing of a complex (T834), by the key its piece says; undefined for a key the list no longer has. */
  propOf(model: string, key: string | undefined): WorldProp | undefined {
    const setting = key === undefined ? undefined : this.complexAt(model)?.mod.setting;
    return setting === undefined ? undefined : propsOf(this.files, setting).find((t) => t.key === key);
  }

  /** The complex a model is, if it is one (T592). */
  complexOf(model: string | undefined): { setting: string; massing: MassingSpec; module: string; quarter?: string } | undefined {
    const c = model ? this.complexAt(model) : undefined;
    return c && { setting: c.mod.setting, massing: c.massing, module: c.mod.id, ...(c.quarter ? { quarter: c.quarter.name } : {}) };
  }

  /** The entry of a complex as the kernel reads it (T592): a structure of the kernel at 16 voxels a tile, its interior the Scenografo's if any. */
  private complexEntry(id: string, c: KnownComplex): ModelInfo {
    const lib = this.library[complexBaseId(id)];
    return { class: 'structure', size: c.massing.ground === 'block' ? 'gargantuan' : 'huge', name: c.massing.concept, author: 'kernel', vpt: STRUCTURE_VPT, seeds: 8, ...(lib?.interior ? { interior: lib.interior } : {}) };
  }

  /** Every model of the library, by id. */
  models(): Record<string, ModelInfo> {
    const out: Record<string, ModelInfo> = {};
    for (const p of Object.keys(this.files)) {
      const m = /^models\/([a-z0-9-]+)\.xml$/i.exec(p);
      if (m) out[m[1]] = this.library[m[1]] ?? { class: 'object' };
    }
    return out;
  }

  /** A file of models/ by its name there (`torre.xml`, `porta.txt`). */
  file(name: string): string | undefined {
    const text = this.files[`${MODELS_DIR}${name}`];
    return typeof text === 'string' ? text : undefined;
  }

  /** The files of models/ a program reads (`<import>`, rule files), with their text: none for almost every program. */
  includesOf(model: string): Record<string, string> {
    let inc = this.includes.get(model);
    if (!inc) this.includes.set(model, (inc = mjxIncludes(this.files[`${MODELS_DIR}${model}.xml`] ?? '', (f) => this.file(f))));
    return inc;
  }

  info(id: string): ModelInfo | undefined {
    if (isGhostModel(id)) return GHOST_ENTRY;
    const c = this.complexAt(id);
    if (c) return this.complexEntry(id, c);
    if (this.underpassAt(id)) return UNDERPASS_ENTRY;
    return this.files[`${MODELS_DIR}${id}.xml`] ? (this.library[id] ?? { class: 'object' }) : undefined;
  }

  /**
   * An entry as the forms read it (T494, ADR-0246): with its program's root `vpt` where it says none (`withRoot`); `info` stays the entry as
   * it is written. Its cellar from the program's `under` is `cellarVoxels(entry, xml)`.
   */
  entry(id: string): ModelInfo | undefined {
    if (isGhostModel(id)) return GHOST_ENTRY;
    const c = this.complexAt(id);
    if (c) return this.complexEntry(id, c);
    if (this.underpassAt(id)) return UNDERPASS_ENTRY;
    return withRoot(this.library[id], this.files[`${MODELS_DIR}${id}.xml`]);
  }

  /** The voxels of a model's cellar as the world runs it (T494): its entry's `cellar`, or its program's `under`. */
  cellarVoxelsOf(id: string): number {
    return cellarVoxels(this.entry(id), this.files[`${MODELS_DIR}${id}.xml`]);
  }

  /** The hash of a program as it is written now, with the files it reads: what a form of it is a form of. Undefined if there is no such program. */
  hashOf(model: string): number | undefined {
    const ghost = readGhostId(model);
    if (ghost) return hashStr(ghostProgram(ghost));
    const c = this.complexAt(model);
    if (c) return c.hash;
    const u = this.underpassAt(model);
    if (u) return u.hash;
    const xml = this.files[`${MODELS_DIR}${model}.xml`];
    if (!xml) return undefined;
    let h = this.hashes.get(model);
    if (h === undefined) {
      const inc = this.includesOf(model);
      this.hashes.set(model, (h = hashStr(Object.keys(inc).length ? xml + JSON.stringify(Object.entries(inc).sort(([a], [b]) => (a < b ? -1 : 1))) : xml)));
    }
    return h;
  }

  /** Whether a form is of its program as it is written now (a program written anew has other forms). */
  current(f: Form): boolean {
    const h = this.hashOf(f.model);
    return h !== undefined && f.key.endsWith(`#${h}`);
  }

  /** Nobody wears this model any more, as it is written now (T296): `resolve` gives the generic of its class instead. */
  isolate(model: string): void {
    const h = this.hashOf(model);
    if (h !== undefined) this.isolated.set(model, h);
    // A piece of furniture nobody wears is not placed either (T410).
    this.interiors.clear();
    this.offered = undefined;
  }

  /**
   * The model is not isolated any more (taken away, or written anew), and its forms go: if it comes back it is run again, and what fails says so
   * again (a form that failed, or that showed nothing, stays as it was in this map and nobody would hear of it twice).
   */
  release(model: string): void {
    this.isolated.delete(model);
    for (const [key, f] of this.forms) if (f.model === model) this.forms.delete(key);
    this.interiors.clear();
    this.offered = undefined;
  }

  /** Whether a model may be worn: the library has it, and it is not isolated as it is written now. */
  usable(model: string): boolean {
    if (!this.info(model)) return false;
    const h = this.isolated.get(model);
    return h === undefined || h !== this.hashOf(model);
  }

  /**
   * The program an entity uses: its own model if the library has it (and it is not isolated, T296); a building that waits for its own, its
   * ghost (T690); otherwise the generic model of its class (the seed has one per class; a building, the house of the world's setting, T712),
   * otherwise the generic entity.
   */
  resolve(model: string | undefined, classe?: string, measure: { tiles?: readonly number[]; size?: string } = {}): string {
    if (model && this.usable(model)) return model;
    const cls = classe && classOf(classe) ? classe : model && classOf(model) ? model : 'object';
    // A building that waits for its own model (T690, ADR-0366) is the ghost of its measures, never the seed's cottage of its class.
    if (model && model !== cls && GHOST_CLASSES.has(cls)) return ghostModelId(measure.tiles ?? this.ghostTiles(model, cls, measure.size));
    // What waits for nothing (T712, ADR-0372): the generic house of the world's setting, where the seed has one; else the seed's of its class.
    const own = GHOST_CLASSES.has(cls) && this.genericSetting ? settingGenericId(cls, this.genericSetting) : undefined;
    if (own && this.usable(own)) return own;
    return this.info(cls) ? cls : 'object';
  }

  /**
   * The measures in tiles of what a model will be, for its ghost (T690): its entry's box if the library has it (a card isolated here, a program
   * written anew), else its class's at its size (the voice of the Sculptor's request: the box it will be sculpted in).
   */
  ghostTiles(model: string, classe: string, size?: string): [number, number, number] {
    const info = this.entry(model);
    const cls = classOf(info?.class) ?? classOf(classe) ?? CLASSES.find((c) => c.id === 'building')!;
    if (info) {
      const xml = this.files[`${MODELS_DIR}${model}.xml`];
      const own = xml && /\ssize="(\d+)\s+(\d+)\s+(\d+)"/.exec(rootTag(xml));
      const box = own ? [Number(own[1]), Number(own[2]), Number(own[3])] : entryBox(cls, info);
      const vpt = vptOf(info);
      return box.map((v) => v / vpt) as [number, number, number];
    }
    return tilesOf(cls, size);
  }

  classOf(model: string): AssetClass {
    return classOf(this.info(model)?.class) ?? classOf(model) ?? CLASSES.find((c) => c.id === 'object')!;
  }

  /** How many seeds a program has in the world: the few of its class (T64: 4 for shelf file models). */
  seedsOf(model: string): number {
    if (model === 'circuito-3D' || model === 'schermo-struttura' || model === 'schermo-scritte') return 4;
    const own = this.info(model)?.seeds;
    if (typeof own === 'number' && Number.isInteger(own) && own >= 1 && own <= 8) return own;
    return classSeeds(this.classOf(model).id);
  }

  /** Preloads forms for a model for the given number of seeds (default: seedsOf(model)). */
  preload(model: string, seeds = this.seedsOf(model), tint?: string): Form[] {
    const out: Form[] = [];
    for (let s = 1; s <= seeds; s++) {
      const f = this.get(model, s, tint);
      if (f) out.push(f);
    }
    return out;
  }

  /**
   * A seed for an instance: stable for who it is, among the few seeds of its kind (1…N). The game keeps this one; the engine runs the program
   * with it mixed (`instanceSeed`, in `request`, T570, ADR-0286).
   */
  seedFor(model: string, who: string): number {
    return 1 + (hashStr(who) % this.seedsOf(model));
  }

  /**
   * What running a program with a seed takes (the site's card pictures run it in a worker of their own). A building whose entry has an
   * interior (T410) carries it, unless `bare` is asked: the building as the Sculptor wrote it.
   */
  request(model: string, seed: number, tint?: string, opts: { bare?: boolean; stratum?: string } = {}): FormRequest | undefined {
    const ghost = readGhostId(model);
    if (ghost) return { xml: ghostProgram(ghost), seed: instanceSeed(seed), vpt: GHOST_VPT, model };
    const u = this.underpassAt(model);
    if (u) return { xml: '', seed: instanceSeed(seed), vpt: STRUCTURE_VPT, model, tempo: COMPLEX_TIME, complex: { dir: u.mod.dir, massing: '', files: u.files, underpass: { net: u.net, bays: u.bays } } };
    const c = this.complexAt(model);
    if (c) {
      const interior = opts.bare ? undefined : this.interiorOf(model, seed, opts.stratum);
      // The props' models the library has (T595), each at its first seed, bare, as the furniture of an interior.
      const props = c.props.flatMap(({ thing: t, model: m }): PropRequest[] => {
        const r = this.usable(m) ? this.request(m, 1, undefined, { bare: true }) : undefined;
        return r ? [{ key: t.key, places: t.places, tiles: t.tiles, class: t.class, weight: t.weight ?? 1, ...(t.tall ? { tall: true as const } : {}), request: r }] : [];
      });
      // The openings of its setting (T725), each at its first seeds, bare.
      const openings = c.openings.flatMap((e) => {
        const requests = this.usable(e.model) ? Array.from({ length: OPENING_SEEDS }, (_v, i) => this.request(e.model, i + 1, undefined, { bare: true })).filter((r): r is FormRequest => !!r) : [];
        return requests.length ? [{ model: e.model, tags: e.tags, weight: e.weight, requests }] : [];
      });
      return { xml: c.files[c.mod.dir + c.massing.program] ?? '', seed: instanceSeed(seed), vpt: STRUCTURE_VPT, model, tempo: COMPLEX_TIME, complex: { dir: c.mod.dir, massing: c.massing.name, files: c.files, ...(c.quarter ? { quarter: c.quarter.name } : {}), ...(props.length ? { props } : {}), ...(openings.length ? { openings } : {}), ...(c.net ? { net: c.net } : {}), ...(c.open ? { open: c.open } : {}) }, ...(interior ? { interior } : {}) };
    }
    const xml = this.files[`${MODELS_DIR}${model}.xml`];
    if (!xml) return undefined;
    const info = this.entry(model);
    const cls = this.classOf(model);
    const vpt = vptOf(info);
    const under = cellarVoxels(info, xml);
    // The tint as the palette reads it (T288): the packs write `hsl(…)`, and a letter with a colour the meshes cannot read vanished.
    const color = info?.tint ? hexColor(tint) : undefined;
    // The letter as the engine holds it: `#12` is one character (T342).
    const symbol = symbolOf(info?.tint);
    const interior = opts.bare ? undefined : this.interiorOf(model, seed, opts.stratum);
    return {
      xml,
      // The game's seed of the instance (1…N) mixed for the engine (T570, ADR-0286): consecutive seeds of SystemRandom are correlated.
      seed: instanceSeed(seed),
      size: sizeFor(xml, cls, info, under),
      tint: symbol && color ? { symbol, color } : undefined,
      rig: cls.animation === 'walk',
      sway: cls.animation === 'wind',
      vpt,
      model,
      ...(info?.time ? { tempo: info.time } : {}),
      ...((under || underOf(xml)) && /\s(?:soil|suolo)="/.test(rootTag(xml)) ? { base: under } : {}),
      ...(Object.keys(this.includesOf(model)).length ? { files: this.includesOf(model) } : {}),
      ...(interior ? { interior } : {}),
    };
  }

  /**
   * The furniture a building may hold (T410): the library's class `furniture`, as it is worn now, never the corona's own (the studio's
   * lamp posts, benches and train are not things of the world, rule 0); in the order of their ids, the same on every machine whatever order the
   * files came in (the rules are read against it), at most `INTERIOR_LIMITS.catalogue`: of a larger library the first of them, but never without the
   * first piece of a kind some function must have (T837, `FurnitureSpec.essential`: a chapel's altar, an armoury's rack), wherever its id falls.
   */
  furniture(): string[] {
    if (this.offered) return this.offered;
    const all = Object.keys(this.models())
      .filter((id) => this.library[id]?.class === 'furniture' && !id.startsWith('corona-') && this.usable(id))
      .sort();
    const most = INTERIOR_LIMITS.catalogue;
    if (all.length <= most) return (this.offered = all);
    const must = new Set(this.furnishing.kinds.flatMap((k) => (k.essential.length ? all.filter((id) => isKind(k, { id, name: this.library[id]?.name ?? id })).slice(0, 1) : [])).slice(0, most));
    const kept = new Set([...must, ...all.filter((id) => !must.has(id)).slice(0, most - must.size)]);
    return (this.offered = all.filter((id) => kept.has(id)));
  }

  /**
   * A building's interior as it is furnished: the one its entry says (`ownInterior`) or, for a complex whose entry has none (T646), the
   * kernel's rules by the functions of its rooms (`complexSeedInterior`, author `kernel`), so that a complex is never entered bare.
   */
  interiorSpec(model: string): InteriorSpec | undefined {
    // The order of T663 (ADR-0347): the type's own choice, its role's, the kernel's for a complex, none.
    return this.ownInterior(model) ?? this.roleInterior(model) ?? this.seedInterior(model);
  }

  /**
   * The role of a building one furnishes, as its entry says it (T661), or undefined: one without, or not a building one furnishes (only
   * `structure`, never `building`, T719). A Medium common house (`fromMetre`, T718) is a dwelling where its entry says no role.
   */
  roleOf(model: string): Role | undefined {
    const info = this.library[complexBaseId(model)];
    const cls = info && classOf(info.class);
    if (!info || !cls || !furnishedClass(cls, info.size, complexBaseId(model))) return undefined;
    return readRole(info.role) ?? (fromMetre(cls, info.size) && model.startsWith(COMMON_HOUSE) ? 'dwelling' : undefined);
  }

  /**
   * The interior of a building's role (T663, ADR-0347): the Scenografo's rules for every building of that role (`world/interiors.json`), over
   * the furniture the library has now, with the author `role:<role>`; undefined without a role, or where the world has none for it.
   */
  roleInterior(model: string): InteriorSpec | undefined {
    const role = this.roleOf(model);
    return role && this.info(model) ? this.interiorOfRole(role) : undefined;
  }

  /** The interior of a role over the furniture the library has now (T663), with the author `role:<role>`; undefined where the world has none. */
  interiorOfRole(role: Role): InteriorSpec | undefined {
    const spec = this.byRole.get(role);
    if (!spec) return undefined;
    const offered = new Set(this.furniture());
    const read = readInterior({ rules: spec.rules }, (id) => offered.has(id));
    return read ? { rules: read.rules, author: roleAuthor(role) } : undefined;
  }

  /** Whether the world has an interior for a role now (T663): what the composer asks of a structure before it draws it. */
  hasRoleInterior(role: Role): boolean {
    return !!this.interiorOfRole(role);
  }

  /** The kernel's interior of a complex without the Scenografo's (T646), from the library's furniture; undefined for any other model. */
  private seedInterior(model: string): InteriorSpec | undefined {
    if (!this.complexAt(model)) return undefined;
    return complexSeedInterior(this.catalogue(), this.furnishing);
  }

  /** The furniture the library offers now with its names (`furniture`), as the kernel's rules read it. */
  catalogue(): Array<{ id: string; name: string }> {
    return this.furniture().map((id) => ({ id, name: this.library[id]?.name ?? id }));
  }

  /**
   * The kernel's rule for the cellar of a building (T683, `cellarSeedRule`): a structure that grows by rules with a cellar, or a complex whose
   * module has a set of the underground; the library's barrels, shelves, racks, crates, tools and pantry (a world of the void: its storeroom).
   * Undefined for any other model, or when the library has none of them.
   */
  private cellarRule(model: string): InteriorRule | undefined {
    const c = this.complexAt(model);
    if (c) {
      if (!c.mod.under) return undefined;
    } else {
      const info = this.library[model];
      const cls = info && classOf(info.class);
      if (!info || !cls || !growsByRules(cls, info.size) || !this.info(model)) return undefined;
      if (!(cellarVoxels(this.entry(model), this.files[`${MODELS_DIR}${model}.xml`]) > 0)) return undefined;
    }
    return cellarSeedRule(this.furniture().map((id) => ({ id, name: this.library[id]?.name ?? id })), this.voidWorld, INTERIOR_LIMITS.furniture);
  }

  /** A building's interior as its entry says it, read without trusting it (`readInterior`), or undefined: only a building one furnishes (T685). */
  ownInterior(model: string): InteriorSpec | undefined {
    // A complex with a piece of the world's networks (T613) has the interior of the complex without it: the rooms are the same.
    const info = this.library[complexBaseId(model)];
    const cls = info && classOf(info.class);
    if (!info?.interior || !cls || !furnishedClass(cls, info.size, complexBaseId(model)) || !this.info(model)) return undefined;
    // An entry with no rules at all (T795): its program makes its rooms itself (the stalls of the stables), and nobody furnishes them, not even its role.
    if (Array.isArray(info.interior.rules) && !info.interior.rules.length) return { rules: [] };
    const offered = new Set(this.furniture());
    return readInterior(info.interior, (id) => offered.has(id));
  }

  /** A building's interior without its seed, and the hash of what it is: read once per load of the files (forms ask at every frame). */
  private interiorBase(model: string): { data: Omit<InteriorData, 'seed'>; hash: number; hasStratum: boolean } | undefined {
    const known = this.interiors.get(model);
    if (known !== undefined) return known ?? undefined;
    let out: { data: Omit<InteriorData, 'seed'>; hash: number; hasStratum: boolean } | undefined;
    // A building with a cellar and no interior (T683) is furnished down there by the kernel's rule alone (author `kernel`): the Scenografo
    // is still asked for its type (`ownInterior` stays undefined), and its rules replace this one.
    const cellar = this.cellarRule(model);
    const spec = this.interiorSpec(model) ?? (cellar && !this.complexAt(model) ? { rules: [], author: CELLAR_SEED_AUTHOR } : undefined);
    if (spec) {
      // A complex furnished by the Scenografo's rules or its role's (T682): a room with a function none of them takes (a bedroom on a storey
      // its rules do not say) takes the kernel's rule for that function after them (`complexSeedInterior`): the first rule that matches decides.
      const fallback = spec.author !== COMPLEX_SEED_AUTHOR ? this.seedInterior(model)?.rules ?? [] : [];
      // The cellar (T683): a cellar no rule of the Scenografo names (or only by a stratum it is not dug into) takes the kernel's after them.
      const below = cellar && !spec.rules.some((r) => r.room === 'cellar' && !r.stratum) ? [cellar] : [];
      // The Scenografo's rules of a complex take what a function must have from the library as it is now (T711, `completeUseRules`): the
      // table and the chairs of a kitchen it chose before the library had them.
      const own = fallback.length && this.complexAt(model) ? completeUseRules(spec.rules, this.catalogue(), fallback, this.furnishing) : spec.rules;
      const rules = onceOnly([...own, ...fallback, ...below], this.catalogue(), this.furnishing);
      const furniture: Record<string, FormRequest> = {};
      for (const id of furnitureOf(rules)) {
        const q = this.request(id, 1, undefined, { bare: true });
        if (q) furniture[id] = { xml: q.xml, seed: q.seed, vpt: q.vpt, model: id, ...(q.size ? { size: q.size } : {}), ...(q.tempo ? { tempo: q.tempo } : {}), ...(q.files ? { files: q.files } : {}) };
      }
      const data = { rules, furniture, base: cellarVoxels(this.entry(model), this.files[`${MODELS_DIR}${model}.xml`]) };
      if (Object.keys(furniture).length) out = { data, hash: hashStr(interiorText({ ...data, seed: 0 })), hasStratum: hasStratumRules(rules) };
    }
    this.interiors.set(model, out ?? null);
    return out;
  }

  /** The stratum key that matters for this model's interior (T479): undefined unless the interior has rules keyed by stratum. */
  private effectiveStratum(model: string, stratum: string | undefined): string | undefined {
    const s = stratum?.trim().toLowerCase();
    return s && this.interiorBase(model)?.hasStratum ? s : undefined;
  }

  /** What a form of a building with an interior carries (T410): its rules, the furniture they name as each runs, the seed, the cellar, and the cellar stratum when rules use it. */
  private interiorOf(model: string, seed: number, stratum?: string): InteriorData | undefined {
    const b = this.interiorBase(model);
    if (!b) return undefined;
    const st = this.effectiveStratum(model, stratum);
    return { ...b.data, seed, ...(st ? { stratum: st } : {}) };
  }

  /** The key of a form: the interior's hash before the program's, so a furnished form is of its program as it is written now (`current`). */
  private keyOf(model: string, seed: number, tint: string | undefined, h: number, furnished: boolean, stratum?: string): string {
    const info = this.library[model];
    const b = furnished ? this.interiorBase(model) : undefined;
    const st = furnished ? this.effectiveStratum(model, stratum) : undefined;
    const ih = b ? (st ? hashStr(interiorText({ ...b.data, seed: 0, stratum: st })) : b.hash) : undefined;
    return `${model}#${seed}#${info?.tint && tint ? tint : ''}${ih !== undefined ? `#~${ih}` : ''}#${h}`;
  }

  /**
   * The form of a program with a seed, if ready; starts running it otherwise. A building with an interior (T410) is its furnished form; if
   * that fails, the bare one (rule 7: an interior never breaks a building).
   */
  get(model: string, seed: number, tint?: string, stratum?: string): Form | undefined {
    const f = this.form(model, seed, tint, false, stratum);
    return f?.furnished && f.status === 'failed' ? this.form(model, seed, tint, true) : f;
  }

  /** The bare building (T410): the form of its program without the interior, for whoever measures what the Sculptor made. */
  bare(model: string, seed: number, tint?: string): Form | undefined {
    return this.form(model, seed, tint, true);
  }

  private form(model: string, seed: number, tint: string | undefined, bare: boolean, stratum?: string): Form | undefined {
    const h = this.hashOf(model);
    if (h === undefined) return undefined;
    const info = this.entry(model);
    const interior = bare ? undefined : this.interiorOf(model, seed, stratum);
    const key = this.keyOf(model, seed, tint, h, !!interior, stratum);
    let f = this.forms.get(key);
    if (f) return f;
    // Asked at every frame: only what is not there yet costs a request.
    const req = this.request(model, seed, tint, { bare: true })!;
    if (interior) req.interior = interior;
    const cls = this.classOf(model);
    const vpt = req.vpt;
    const under = cellarVoxels(info, this.files[`${MODELS_DIR}${model}.xml`]);
    f = { key, model, seed, status: 'pending', cls, reach: 0, vpt, base: 0, ...(interior ? { furnished: true } : {}) };
    this.forms.set(key, f);
    const form = f;
    form.remake = (arrived) => this.remake(form, req, arrived);
    const run = (this.runner.withoutMeshes?.(req) ?? this.runner.run(req))
      .then((result) => {
        form.result = result;
        // Under the ground (T52b): its lowest voxels, if the grid has room for them and for something above.
        // A hull (T439): its waterline, if it has no cellar. A complex (T612): its underground, as its builder says it.
        const sunk = req.complex ? complexBase(result) : under || waterlineOf(req.xml);
        const base = sunk < result.grid.Z ? sunk : 0;
        form.base = base;
        // Made where the complex was made (T658), if it was made for this density and base: the same function, the same arrays.
        const made = result.ground && result.ground.vpt === vpt && result.ground.base === base ? result.ground : undefined;
        form.foot = made?.foot ?? bodyFoot(result.grid, result.palette, vpt, base);
        form.footless = !form.foot.includes(1);
        if (made) Object.assign(form, { floor: made.floor, block: made.block, levels: made.levels, ...(made.hole ? { hole: made.hole } : {}) });
        // The rule by network (T613): an underground's seams the next block feeds are reached as the ground is, as its proof found them.
        else Object.assign(form, groundOfForm(result.grid, result.palette, vpt, base, fedOf(req, result, base)));
        form.reach = Math.hypot(result.grid.X, result.grid.Y) / 2 / vpt;
        form.status = 'ready';
        this.version++;
        this.tell(this.onReady, form);
      })
      .catch((e: unknown) => {
        form.status = 'failed';
        form.error = e instanceof Error ? e.message : String(e);
        this.tell(this.onFail, form);
      });
    this.running.set(form, run);
    void run.finally(() => this.running.delete(form));
    return f;
  }

  /** A hook of whoever listens: never a reason for a form to fail, nor a rejection nobody waits for (rule 7). */
  private tell(hook: ((f: Form) => void) | undefined, f: Form): void {
    try {
      hook?.(f);
    } catch {
      /* the form stays as it is */
    }
  }

  /** One request at a time: the same program and seed give the same grid, so nothing but the drawing changes and the form stays ready. */
  private remake(form: Form, req: FormRequest, arrived?: () => void): void {
    if (this.remaking.has(form)) return;
    this.remaking.add(form);
    void this.runner
      .run(req)
      .then((result) => {
        form.result = result;
        arrived?.();
        this.version++;
      })
      .catch((e: unknown) => {
        form.status = 'failed';
        form.error = e instanceof Error ? e.message : String(e);
        this.tell(this.onFail, form);
      })
      .finally(() => this.remaking.delete(form));
  }

  /**
   * The form if ready. A building whose furniture is not in yet (T410: the Scenografo has just answered) is the bare one meanwhile, if that
   * has run: it never goes back to a stand-in, and the guard says the furniture breaks nothing the bare one has.
   */
  ready(model: string, seed: number, tint?: string, stratum?: string): Form | undefined {
    const f = this.get(model, seed, tint, stratum);
    if (f?.status === 'ready') return f;
    if (!f?.furnished) return undefined;
    const h = this.hashOf(model);
    const bare = h === undefined ? undefined : this.forms.get(this.keyOf(model, seed, tint, h, false));
    return bare?.status === 'ready' ? bare : undefined;
  }

  /**
   * A form once its program has run, ready or failed, however long the runner takes (T281: in the browser a structure comes from a
   * worker in tens of seconds, and `wait` gives up after two to six, as the timers go); at most `cap` ms. Undefined if there is no such program.
   * `bare`: the building without its interior (T410); a furnished one that failed is the bare one, as `get` says.
   */
  async settled(model: string, seed: number, tint?: string, cap = SETTLE_CAP_MS, opts: { bare?: boolean; stratum?: string } = {}): Promise<Form | undefined> {
    const until = Date.now() + cap;
    const run = async (f: Form | undefined) => {
      const r = f && this.running.get(f);
      if (!r) return;
      let timer: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([r, new Promise<void>((done) => (timer = setTimeout(done, Math.max(0, until - Date.now()))))]);
      clearTimeout(timer);
    };
    let f = opts.bare ? this.bare(model, seed, tint) : this.get(model, seed, tint, opts.stratum);
    await run(f);
    if (!opts.bare && f?.furnished && f.status === 'failed') await run((f = this.bare(model, seed, tint)));
    return f;
  }

  /** Waits for a form (tests, the Sculptor's checks). */
  async wait(model: string, seed: number, tint?: string, stratum?: string): Promise<Form | undefined> {
    for (let i = 0; i < 400; i++) {
      const f = this.get(model, seed, tint, stratum);
      if (!f || f.status === 'failed') return f;
      if (f.status === 'ready') return f;
      await new Promise((r) => setTimeout(r, 5));
    }
    return this.get(model, seed, tint, stratum);
  }

  /** The box a large structure's entry runs a program without `size` in (ADR-0160), as the validator must try it; undefined for the other classes. */
  structureBox(model: string): Vec3 | undefined {
    const c = this.complexAt(model);
    if (c) return complexBox(c.mod, c.massing);
    const info = this.entry(model);
    if (!info || info.class !== 'structure') return undefined;
    return [...entryBox(this.classOf(model), info)] as Vec3;
  }

  /**
   * The tiles a structure's entry stands on (T404): its box at its density (`vptOf`), the program's own box if it says one (the author's
   * fort: `size="500 500 150"` at 10 voxels a tile, 50 × 50 × 15 tiles), else its entry's (`entryBox`); undefined for another class.
   */
  entryTiles(model: string): [number, number, number] | undefined {
    const c = this.complexAt(model);
    if (c) return complexBox(c.mod, c.massing).map((v) => v / STRUCTURE_VPT) as [number, number, number];
    const info = this.entry(model);
    if (!info || info.class !== 'structure') return undefined;
    const xml = this.files[`${MODELS_DIR}${model}.xml`];
    const own = xml && /\ssize="(\d+)\s+(\d+)\s+(\d+)"/.exec(rootTag(xml));
    const box = own ? [Number(own[1]), Number(own[2]), Number(own[3])] : entryBox(this.classOf(model), info);
    const vpt = vptOf(info);
    return box.map((v) => v / vpt) as [number, number, number];
  }

  /**
   * The tiles the box of a model takes across, along and up (T738: how long a car of a train is, the same whether its form is ready or not): its
   * program's own box if it says one, else its entry's; undefined for a model the library does not have.
   */
  modelTiles(model: string): [number, number, number] | undefined {
    const info = this.entry(model), xml = this.files[`${MODELS_DIR}${model}.xml`];
    if (!info || !xml) return undefined;
    const cls = this.classOf(model);
    const own = /\ssize="(\d+)\s+(\d+)\s+(\d+)"/.exec(rootTag(xml));
    const vpt = vptOf(info);
    return (own ? [Number(own[1]), Number(own[2]), Number(own[3])] : entryBox(cls, info)).map((v) => v / vpt) as [number, number, number];
  }

  /** The program of a model, compiled (for actions). */
  compiled(model: string) {
    const xml = this.files[`${MODELS_DIR}${model}.xml`];
    // A complex has no actions (T592): its doors are open doorways.
    if (!xml || this.complexes.has(model)) return undefined;
    const info = this.entry(model);
    const size = sizeFor(xml, this.classOf(model), info, cellarVoxels(info, xml));
    const files = this.includesOf(model);
    return compileMjx(xml, { ...(size ? { size } : {}), ...(Object.keys(files).length ? { files, self: model } : {}) });
  }
}

/** A copy of a form's grid with the actions done on an instance replayed on it. */
export function instanceGrid(forms: Forms, f: Form, done: string[], out?: readonly string[]): VoxelGrid & { log: number[]; epoch: number } {
  const g = f.result!.grid;
  const grid = { ...g, cells: new Uint8Array(g.cells), alphabet: [...g.alphabet], log: [] as number[], epoch: 0 };
  // The pieces of its interior taken away (T514) first: the actions are done on the building as it stands now.
  withoutPieces(grid.cells, f.result!.furniture, out);
  if (!done.length) return grid;
  const m = forms.compiled(f.model);
  for (const name of done) {
    const clip = m?.actions.find((a) => a.name === name);
    if (clip) act(grid, clip, f.seed);
  }
  return grid;
}

/** The actions an instance is drawn with (T835): those done on it, then those it is shown with. */
export const drawnActions = (fc: Pick<FormComp, 'done' | 'show'> | undefined): string[] => [...(fc?.done ?? []), ...(fc?.show ?? [])];

/**
 * The grid of an instance with one more action done on it (T775), a copy: what `instanceGrid` gives with `name` after the others, without
 * doing the others again (a house of a million voxels takes some fifty milliseconds an action).
 */
export function withAction(forms: Forms, f: Form, now: ReturnType<typeof instanceGrid>, name: string): ReturnType<typeof instanceGrid> {
  const grid = { ...now, cells: new Uint8Array(now.cells), alphabet: [...now.alphabet], log: [...now.log] };
  const clip = forms.compiled(f.model)?.actions.find((a) => a.name === name);
  if (clip) act(grid, clip, f.seed);
  return grid;
}

/** Whether a point (tile units, relative to the instance's centre, already turned into its frame) is blocked. */
export function footBlocks(f: Form, foot: Uint8Array, lx: number, lz: number): boolean {
  const g = f.result!.grid;
  const vx = Math.floor(lx * f.vpt + g.X / 2), vy = Math.floor(lz * f.vpt + g.Y / 2);
  return vx >= 0 && vy >= 0 && vx < g.X && vy < g.Y && !!foot[vx + vy * g.X];
}

/** The sides of what of each form stops a body, read once (`footSides`). */
const sidesOf = new WeakMap<Form, readonly [number, number, number, number] | null>();
/** The box of what of a form stops a body (T832), in tiles from its middle, in its own frame (x0, y0, x1, y1): undefined where nothing does, or while it is on its way. */
export function footSides(f: Form): readonly [number, number, number, number] | undefined {
  let box = sidesOf.get(f);
  if (box === undefined) {
    const g = f.result?.grid;
    if (!g || !f.foot) return undefined;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let y = 0; y < g.Y; y++) for (let x = 0; x < g.X; x++) if (f.foot[x + y * g.X]) (x0 = Math.min(x0, x)), (y0 = Math.min(y0, y)), (x1 = Math.max(x1, x + 1)), (y1 = Math.max(y1, y + 1));
    box = x1 > x0 ? [(x0 - g.X / 2) / f.vpt, (y0 - g.Y / 2) / f.vpt, (x1 - g.X / 2) / f.vpt, (y1 - g.Y / 2) / f.vpt] : null;
    sidesOf.set(f, box);
  }
  return box ?? undefined;
}

/**
 * Sub-cells per side of a tile where the terrain opens over a cellar (T415): the hole follows the cellar's footprint,
 * not whole tiles, since at 16 voxels a tile a cellar's edges are not on the tiles' edges.
 */
export const HOLE_CELLS = 16;

/** A tile of a place over a cellar (T415): how deep the terrain goes down, and where (`cover`, `HOLE_CELLS`² sub-cells, row by row; none: the whole tile). */
export interface TileHole {
  depth: number;
  cover?: Uint8Array;
}

/**
 * The tiles a cellar's hole covers (T415), `col,row` → which of its sub-cells are over the hole (`true`: all of them).
 * A sub-cell is of the hole if the voxel column under its middle is: the terrain opens on the whole footprint of the cellar,
 * and only there, where the kernel stands on the cellar's floors and not on the ground (`floorAt`).
 */
export function holeCover(f: Pick<Form, 'result' | 'vpt' | 'reach'>, hole: Uint8Array, x: number, y: number, yaw: number): Map<string, Uint8Array | true> {
  const out = new Map<string, Uint8Array | true>();
  const g = f.result?.grid;
  if (!g) return out;
  const N = HOLE_CELLS;
  for (let row = Math.floor(y - f.reach); row <= Math.floor(y + f.reach); row++)
    for (let col = Math.floor(x - f.reach); col <= Math.floor(x + f.reach); col++) {
      const cover = new Uint8Array(N * N);
      let n = 0;
      for (let t = 0; t < N; t++)
        for (let s = 0; s < N; s++) {
          const [lx, lz] = toLocal(col + (s + 0.5) / N - x, row + (t + 0.5) / N - y, yaw);
          const vx = Math.floor(lx * f.vpt + g.X / 2), vy = Math.floor(lz * f.vpt + g.Y / 2);
          if (vx < 0 || vy < 0 || vx >= g.X || vy >= g.Y || !hole[vx + vy * g.X]) continue;
          cover[t * N + s] = 1;
          n++;
        }
      if (n) out.set(`${col},${row}`, n === N * N || cover);
    }
  return out;
}

