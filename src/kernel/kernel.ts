// The kernel: the floor of the universe. Owns the ECS state, the chunks, the sandbox, versioning,
// the assets, the content registry and the Council of agents. Everything above this floor is
// generated (by the Council) or written in Lua, and can break; the floor cannot.

import { World, type Id } from './ecs';
import { EventBus } from './events';
import { Faults } from './faults';
import { Sandbox, type Host } from './sandbox';
import { apiErrors, describeEffect, repairGameSetup, validateEffects, Validator } from './validator';
import { deathLevel, deathRule, fallbackDeath, type DeathVerdict } from './gameSetup';
import { keptNature, crossingChanged, reshapedGravity, reshapedTerrain, reshapedWords, MAX_RESHAPED } from './reshape';
import { askCover, COVER_TASK, namedKinds } from './agents/cover';
import { withAlignByName } from './align';
import { COVER_PREFIX, coverErrors, coverInstance, coverOf, coverOnTile, coversGround, MAX_UNCOVERED, readCover, readUncovered, uncoveredKey, withCoverByName, type CoverInstance, type CoverKind, type Uncovered } from './cover';
import { rolledBy, TERRAIN_REPAIR_FIELDS } from './terrainrepair';
import { askAutomaton, askReshape, AUTOMATON_TASK, RESHAPE_TASK } from './agents/physicist';
import { AutomataEngine, automatonWords, cloneAutomata, FLOW_BLOCK, FlowField, SHUT, validateAutomaton, type AutomatonSpec, type FieldSample, type FlowCell } from './automata';
import { CURRENT, currentHere, tileWater, waterSays, waterSpecOf, type CurrentHere } from './currents';
import { readWindView, relativeWind, sailPush, viewBytes, viewCorner, WIND_VIEW, windHere, windInView, windSpecOf, windViewOf, type WindHere, type WindView } from './wind';
import { DRIFT, driftOf, driftWay, sheddingOf, thingsOnPlace, type Shedding } from './windborne';
import { climatesOf, clockDay, crossingOf, DEFAULT_NATURE, gaitOf, gravityOf, isVoid, leapOf, offClimate, PLANET_ACCEPTS, repairNature, sameNature, stillLight, terrainPhysics, VOID_CODE, voidTerrain, type WorldNature } from './nature';
import { DOCK_NEAR, dockOf, islandAtTile, islandOf, islandDraft, islandOfPlace, islandPlaces, islandRelief, islandsNear, ISLANDS_REACH, MAX_ISLANDS_SEEN, OPEN_SEA, OPEN_VOID, voidDraft, voidGates, type Dock, type Island, type Lattice } from './islands';
import { DROWNED, SWIM_FEET, swimTick, TOO_LOADED, TOO_LOADED_EVERY, tooLoadedToSwim, WATERLINE } from './swim';
import { DIVE_ACTION, DIVE_MIN_ENERGY, DIVE_MIN_OXYGEN, DIVE_WORDS, diveGrain, divesAt, diveStep, roomUnder, saneDive, SURFACE_ACTION, type DiveRefusal } from './dive';
import { AIR_AGAIN, airOf, ASPHYXIATED, breathOf, breathTick, FULL_OXYGEN, NO_AIR } from './air';
import { themeOfText } from './themes';
import { GROUND_BAYS, underpassModelId, bandQuarterRule, complexBaseId, COMPLEX_DRAW, COMPLEX_LIMITS, complexDrawn, complexErrors, complexModelId, isComplexModel, complexModuleOf, complexModules, complexSeed, groundTiles, massingFor, moduleFiles, quarterOf, quartersOfBand, settles, type ComplexInfo, type ComplexModule, type MassingSpec, type QuarterSpec } from './complex';
import { MASSING_GUIDE_PATH, MASSING_TASK, writeMassing } from './agents/architect';
import { UNDER_GUIDE_PATH, UNDER_TASK, writeUnder } from './agents/undermassing';
import { BRICK_TASK, chooseQuarter, MASSING_WRITE_TASK, QUARTER_TASK, ruleQuarter, simpleName, TYPOLOGY_FORMS_TASK, TYPOLOGY_PALETTE_TASK, writeBrick, writeTypology, type QuarterChoice } from './agents/quarters';
import { BAY, BRICK_LIMITS, type BrickSpec } from './bricks';
import { Repo, memoryStore, type Commit, type KeyValueStore } from './repo';
import { councilMayWrite } from './paths';
import { Corona, campusModel, coronaNearby, coronaShown, tileNear, FOCUSED_RULES, folderOf, TABLETS_MAX, type CoronaTile, type Exhibit, type ShowcaseSource, type StudioItem } from './corona';
import { Archive } from './archive';
import { bibleBreaks, cleanBible, metaBreak } from './fourthwall';
import { CAMPAIGN_FILE, directiveDay, directiveText, sectionOf, sectionTitle, withDirective, type CampaignSection } from './campaign';
import { languageOf } from './language';
import { cleanText } from './cleantext';
import { biblePages, touchingNodes, type BibleShown } from './bible';
import { latheExecute, latheModels, type LatheModelEntry, type LatheShown } from './lathe';
import type { Rule } from './types';
import { ATLAS_FILE, defaultAtlas, direction, directionsFrom, directionWord, islandRegion, MASTER_REGION_LIMITS, masterRegion, placeRegion, readAtlas, REGION_KIND_NAME, regionAir, regionAt, regionGravity, regionKind, regionRoughness, withoutMasterRegion, writeAtlas, type Atlas, type Region, type RegionAnswer } from './atlas';
import { defaultCodes, STAMP_SHAPES } from './stamps';
import { repairProgram, writtenCodes, type MjNode } from './mj';
import { upgradeFromSeed, type PastCommit, type UniverseBackend } from './universes';
import { dayPhase, declaredFor, housePhases, masterPlot, plotText, PLOTS_FILE, readPeople, readPlots, VENTURES_FILE, writePlots, type DeclaredPlace, type Individual, type JobProgram, type Mind, type Plot, type Species, type Venture } from './npc/model';
import { Npc, type NpcHost } from './npc';
import { buildGraph, GRAPH_FILE, graphHash, mergeChunks, chunksOf, readGraph, slug as nodeSlug, type GraphChunk, type WorldGraph } from './graph';
import { situation as buildSituation, type PlayerSpot, type Situation } from './situation';
import { ChainMeter, chainOf, type Chain } from './chain';
import { alertOf, clampFrame, costBoard, liveFeed, SCREEN_NAME, timeline, type Budget, type ScreenField, type Screens } from './screens';
import { Input } from './input';
import { discoverModules, readConfig, repairAiSettings } from './universe';
import { askedRunes, BINDINGS, carpetLine, CARPET_TOKENS, lex, tileIndex, COUNCIL_RUNE, extractLines, tokenize, type RuneComp, type RuneLine } from './runes';
import { hash32, hashStr, hex, Rng } from './rng';
import { knobOfTask, MAX_SESSIONS, onBeat, Rationing, rationedKnob, repairActor, repairCoefficients, type ActorConfig, type Coefficients } from './coefficients';
import { BudgetError, type AiModels } from './ai/models';
import type { DecisionModels } from './ai/decisions';
import { billedModel } from './ai/prices';
import { callCost, hourlyPace, readSpend, USAGE_FILE, UsageLog, type CallRecord, type SpendView } from './ai/usage';
import { SHORTFALLS_FILE, ShortfallLog, type ShortfallNote } from './shortfalls';
import { addBudgetFromCap, costWithFee, DEFAULT_GRANT_CAP, DEFAULT_PLATFORM_FEE, MemoryLedger, splitCost, type KeyHolders, type KeyPolicy, type Ledger, type PaymentRecord } from './credits';
import { MemoryChunks, SealedChunks, type ChunkStore } from './chunks';
import { anyVisible, BODY_R, bodyFoot, bodyGround, formDeckAreas, Forms, holeCover, holesOf, InlineRunner, instanceGrid, JUMP_FAR, JUMP_UP, levelAt, rampBlocks, solidAtGround, stepOf, toLocal, topUnder, type Form, type FormComp, type FormRunner, type Ground, type TileHole } from './forms';
import { boxOf, classOf, groundJoined, guessClass, RARE_SIZES, sizeOf, sizeRank, SIZE_TIERS, STRUCTURE_VPT, thingClass, TILE, tilesOf, type AssetClass, type SizeTier } from '../mj/classes';
import { footprint, stageGrid } from '../mj/mesh';
import { cellarFor, commonHouseModel, GENERIC, hasCellar, ModelDirector, ownModelId, structureModel } from './modeldirector';
import { ScoreDirector } from './scoredirector';
import { InteriorDirector, MAX_INTERIORS } from './interiordirector';
import { INTERIOR_TASK } from './agents/scenographer';
import type { InteriorSpec } from './furnish';
import { categoryOf, repairSculptorTier, sculptAction, sculptorsOn, shareableProgram, SPECIALTY_NAMES, worldPartsOf, type AiRoute, type SculptorAiModels, type SculptorSpecialty } from './agents/sculptor';
import { PART_SEEDS, PART_TASK, sameGridErrors, type PartTaken } from './agents/parts';
import { isWorldPart, partsInUse, partUsers, WORLD_PART_RE, WORLD_PARTS, type ComposedPart } from './worldparts';
import { cellarOf, cellarVoxels, entryBox, MODELS_INDEX, withRoot, type ModelInfo } from './forms';
import { Content, isCategory, normName, specOf } from './content';
import { gates, layout, type Lot, type LayoutResult, articulationPoints } from './layout';
import { PIECE_MARK, UNDER_NET_TASK, localSide, underPiece, underpassesBetween, type UnderPiece, type Underpass, type WorldFed } from './undernet';
import { askWithin, underNetsOf } from './complexunder';
import { blockGates, blockKey, blockLevel, blockPlaces, blockRecord, blockShapeFor, blocksAround, complexShapeFor, inBlock, lotIn, markOf, readBlockMark, readBlocks, reservedCells, sideOf, type Block, type BlockMark } from './block';
import { AGENTS, bibleHead, Council, readBible, wordsOf, type AgentId, type CatalogEntry, type FeedEntry } from './agents/council';
import { designEnvironment, drawAtlas, drawDistributions, DISTRIBUTIONS_TASK, planChunk, readStructure, type ChunkPlan, type PlanContext, type PlannedHouse, type WaterRecord, type Where } from './agents/cartography';
import { FRESH_EVERY, NEW_STRUCTURES_PER_HOUR, nearestSize, newSeedFor, reusableEntry, reusableOf, reusableStructures, reuseSeed, StructureHour, type ReusableStructure } from './reuse';
import { composePlace, type ComposeInput, type ComposeLaid, type ComposeStructure } from './compose';
import { DISTRIBUTIONS_MODULE, distributionsErrors, placeBiome, readBiomes, readDistributions, readRole, readWeight, wardOf, type BiomeId, type Distributions } from './distributions';
import { DEEP, WaterFlow, WET, type WaterChange } from './water';
import { forge, ForgeRejected, judgeCombination, repairLogic, slug, type ForgeKind, type ForgeOrigin } from './agents/forge';
import { agentReply, examine, narrate, NARRATOR_PLAYS, liaisonReply, type Interpreter, type NpcReply, type Turn } from './agents/minds';
import { planGenesis, type GenesisBrought } from './agents/genesis';
import { broughtModels, CAST_CLASSES, sameName, withCardChoice, type BringAnswer, type BringRef, type KinView } from './bring';
import { breakReason, brokenFault, broughtCardsOf, cardFamily, CARD_ID_RE, reasonText, withoutCards, type BreakKind, type BrokenCard, type BroughtCardView, type RemoveCardAnswer } from './brokencards';
import { COMPOSE_TASK } from './agents/composer';
import { soundPrograms, SOUND_CLASS } from '../mj/sound';
import { councilSession, inventRune, judgeAction, judgeCraft, judgeDeath, nameSpell } from './agents/effects';
import { canonWithRune, MAX_MAGIC_RUNES, validateNewRune } from './magic';
import { cleanPanel, designMechanic } from './agents/mechanics';
import { BENCH, cleanCases, runCase, textKey, type BenchEntry, type BenchRun, type BenchScene, type BenchShown } from './bench';
import { assemblePack, defineItems, itemPack, type Identity, type Pack } from './agents/content';
import { markedPacks, useWords, usesOf, type DeclaredUse, type UseWorld } from './itemuse';
import { addItem, CARRY_CAPACITY, countItem, HOTBAR, emptied, equippedItem, isWorn, moveSlot, newInventory, putSlot, readInventory, removeItem, takeFromSlot, takeOff, thingOf, totalWeight, type Inventory, type Slot } from './inventory';
import { keepWornMarks, wornItems, wornZoneOf, ZONE_WORDS, type WornZone } from './wearing';
import { isWornZone, wornSections } from '../mj/worn';
import { facingYaw, isThing, MAX_MOVED, PUT_DOWN, putRefusal, readMoved, readParts, splitBetween, takeRefusal, thingItem, thingModule, walkGroups, type MovedRecord, type PutFailure, type TakeFailure, type ThingParts, type TileArea, type Walk } from './moving';
import { BandedRelief, chunkLevels, flatRelief, HILLS, LEVEL, parseRelief, Relief, RELIEF_DEPTH, RELIEF_PATH, TrueRelief, worldLevels, type ChunkReliefData, type LotBox } from './relief';
import { CardCosts, CardUses, CARDS_FILE, readServer, COMUNE, allCards, collectionOf, moduleCardId, receivedBy, type Received, payerOf, chunkCardId, stampFiles, cardHolderOf, type Card, type CardStamp } from './cards';
import { playerFile, PLAYERS_DIR, readWandererState, repairProfile, SOLO, validWandererId, WANDERER_NAME, wandererColor, wandererOf, wanderersIn, type Profile, type ProfileRepair, type Wanderer, type WandererState, PER_WANDERER } from './wanderers';
import { readPlaces, type WandererPlace } from './wandererIds';
import type { ActionDef, AiSettings, BenchCase, Effect, FileMap, Spell, UiPanel, ItemDef, ItemSpec, Manifest, ModuleEntry, GameSetup, GameExpenses, ChunkInfo, Recipe, RuneFragment, TerrainDef, UniverseConfig } from './types';
import { checkKernelVersion, KERNEL_VERSION, stampKernel } from './version';
import { migratePlanRecord, migrateUniverse } from './migrations';
import { internalComponent, internalEvent, internalFields, internalName, internalSculptors, internalValues, italianName, italianValues as italianFieldsOf } from './internalNames';
import { ModuleStores } from './store';
import { cameraCutAt, UNDER_STEP, undergroundAt, underwaterAt, type CameraLine, type Cut, type Underground } from './underground';
import { bedStratum, dominantCellarStratum, draftStrata, programStrata, readStrata, sampleLotStrata, STRATA_DEPTH, strataDepthOf, strataPalette, stratumRow, summarizePlaceStrata, type LotStratum } from './strata';
import { addMoved, CLIMB, FLAT_SPAN, keptPass, meansOf, placeNetwork, readRoughness, roughnessOf, STEP, steepOf, type Network, type PlaceGround } from './network';
import { cutOf } from './cut';
import { CLIMB_ACTION, CLIMB_LOAD, CLIMB_MIN_ENERGY, CLIMB_WORDS, climbable, climbDuration, climbLine, climbOf, climbPoint, fallPoint, LADDER_FATIGUE, LADDER_SEAT, LADDER_WORDS, ladderOf, ladderPoint, ladderSeated, ladderSide, ladderYaw, MANHOLE_WORDS, manholeWay, onFace, saneClimb, startClimb, type ClimbComp, type ClimbRefusal, type LadderSpec, type ManholeLine } from './climb';
import { inReach, KERNEL_REACH, nearestCentre, nextPace, squareDistance, type Reach, type Walker } from './reach';
import { NORMAL_PACE, PACE_NAME, paceGap, placesPerMinute, readPace, samePace, type PaceAnswer, type WorldPace } from './worldPace';
import { blockShape, cellsOf, discCells, findSpot, itemShape, turnsBetween, type ItemShape, type PlacedRecord, type SpotFailure, type Support } from './placing';
import { outList, overPiece, PIECE_SEED, PIECE_STORE, pieceFrame, pieceKeys, pieceLevels, pieceModule, pieceOrigin, storeNamed, type FittedComp, type PlacedPiece } from './fitted';
import { bandOfPlace, bandOfTile, destinations, natureOfBand, padTiles, planetDock, planetLocal, planetName, planetPlace, planetSeed, TRAVEL_JUMP, TRAVEL_SECONDS, TRAVEL_WORDS, type Transit } from './planets';
import { MAX_WRECK_SLOTS, MAX_WRECKS, readWrecks, WRECK, WRECK_SHOWS, wreckHeight, wreckOrigin, type WreckComp, type WreckRecord } from './wreck';
import { COUNCIL_ORIGINS, repairVehicleClaims, vehicleClassFor, vehicleSpot, vehicleWears, worldMedia, type VehicleSpot } from './vehicleclaim';
import { BOARD_REACH, carried, carries, discPoints, facingOf, HELM_REACH, HULL, hullAfter, hullPace, helmOrders, hullPoints, LEAVE_REACH, MAX_VEHICLES, newVehicle, onDeck, PUSH_REACH, PUSH_STEP, readVehicles, saneVehicle, toWorld, turnBetween, underKeel, VEHICLE_WORDS, vehicleSpecOf, vehicleStep, type VehicleMedium, type VehiclePose, type VehicleRecord, type VehicleSpec, type VehicleState, type VehicleView } from './vehicle';
import { askedOffset, CARRY_LIFT, CARRY_STEP, CARRY_WORDS, carriedAt, carrierChain, headingOfFacing, heightUnder, HOLD_REACH, leaveWords, MAX_CARRIED, MAX_CHAIN, MAX_LEAP, offsetOf, saneCarrier, type Carrier, type CarrierPose, type CarrierView } from './carrier';

/** A solid entity with a model, as collision sees it: where it is, its form, where it blocks and its floors. */
/** What a body walks in and around a structure (`Kernel.insideWalk`, T513): its cells, their groups, how a cell is walked again. */
interface InsideWalk {
  area: TileArea;
  /** The side of a cell, tiles; the corner of the window, carpet space. */
  d: number;
  x0: number;
  y0: number;
  before: Walk;
  /** Whether a body's middle stands in a cell now (the world as it is at the moment). */
  at: (c: number, r: number) => boolean;
  groups: Int32Array;
}

interface SolidForm extends Ground {
  id: Id;
  x: number;
  y: number;
  yaw: number;
  form: Form;
  foot: Uint8Array;
  /**
   * Where the model's ground is (tiles) when it is not the ground under its middle (T417): a thing that stands in a cellar, its height.
   * Every other model stands on the ground under its middle (`standOf`).
   */
  stand?: number;
  /** A vehicle's (T439): its hull meets another's with all of itself, not only with what stops a body. */
  vehicle?: true;
}

/** A vehicle's deck (T439), as the solids are made: its form's floors, or the disc of its body while its form is not ready (or it is not solid). */
interface Deck {
  id: Id;
  x: number;
  y: number;
  r: number;
  s?: SolidForm;
}

/** Where a vehicle is (T439): its middle (carpet space) and where its bow points. */
interface Pose {
  x: number;
  y: number;
  heading: number;
}

/** A vehicle that moved this tick (T439): from where to where, the wanderers on its deck and the things lying on it. */
interface VehicleMove {
  id: Id;
  from: Pose;
  to: Pose;
  aboard: string[];
  things: Id[];
}

/** How near the feet must be to a deck's floor to stand on it (tiles, T439): the kernel puts them on it, so a little. */
const DECK_SLACK = 0.05;
/**
 * How far over or under the feet a deck a foot goes onto is (T448): a step. Where the tile under a foot does not carry a body (the void
 * beside a land, the deep water for who carries too much) the deck there does, if it is within a step: from the edge into a capsule.
 */
const DECK_STEP = UNDER_STEP;
/** How far a tile of the ring over an underpass may lie from the level of its two complexes (T635, tiles): half the step, one level. */
const UNDERPASS_RISE = 0.25;
/** How far from the middle of a vehicle's form its saddle is looked for (tiles, T512): the top of what is there is where one sits. */
const SADDLE_SPAN = 0.15;
/** The synthetic rise of the tests and of the console (T474, `syntheticRise`): levels over the land, by the world's coordinates. */
interface Rise {
  fn: (col: number, row: number) => number;
}
/** The system that walks a wanderer (T439): it does not run for who holds a helm. */
const HELM_STILLS = 'core.movement';
/** The bump of a hull pressing against the shore is said again only after this many seconds without one (T439). */
const BUMP_EVERY = 2;
/** The capsule of the seed (T448, ADR-0234): the kernel puts one at the landing of every land of the void (`dockOf`). */
export const CAPSULE = 'vehicle.capsule';

/** What is never cargo of a vehicle (T439): someone (people, animals, wanderers), a building, another vehicle, a rune. */
const NOT_CARGO = ['vehicle', 'mind', 'identity', 'wander', 'structure', 'remote', 'player', 'rune'];

/** What is never carried by another nor carries (T511, ADR-0298): a building, a rune, a piece of an interior (the kernel's), the carpet. */
const NOT_CARRIED = ['structure', 'rune', 'fitted', 'carpet'];

/** The bays of a complex's grid (x + y × bays a side) that belong to one of its buildings (T644), from its record; undefined without one. */
const builtBaysOf = new WeakMap<Form, Uint8Array | undefined>();
function builtBays(f: Form): Uint8Array | undefined {
  if (builtBaysOf.has(f)) return builtBaysOf.get(f);
  const rec = f.result?.complex?.record;
  const side = Math.ceil((f.result?.grid.X ?? 0) / BAY);
  let out: Uint8Array | undefined;
  if (rec && Array.isArray(rec.bays) && side > 0) {
    out = new Uint8Array(side * Math.ceil((f.result?.grid.Y ?? 0) / BAY));
    for (const b of rec.bays) {
      const x = b?.at?.[0], y = b?.at?.[1];
      if (b.building !== undefined && x !== undefined && y !== undefined && Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < side && x + y * side < out.length) out[x + y * side] = 1;
    }
  }
  builtBaysOf.set(f, out);
  return out;
}

/** Why something carried is let go (T511): a word (the menu, Lua), what stops it, who carried it gone. */
type ReleaseWhy = 'command' | 'lua' | 'blocked' | 'gone' | 'off';

/** A jump under way (T56b), on the wanderer: from and to in carpet space, the floors there, how high it goes, its clock. */
export interface JumpComp {
  from: { x: number; y: number };
  to: { x: number; y: number };
  h0: number;
  h1: number;
  peak: number;
  t: number;
  dur: number;
}

/** How high a jump clears (tiles above where it starts) and how far it can land (tiles). */
export { JUMP_UP, JUMP_FAR, BODY_R };
/** The water (T51b): steps of the automaton every so many ticks (100 steps a second at 60 Hz); a dig moves at most so many levels. */
const WATER_EVERY = 6;
const WATER_STEPS = 10;
const MAX_DIG = 8;
/** How long the facts of an individual the master declares may be (T376), in characters: a line of a player. */
const DECLARED_FACTS = 600;
/** The end of what the seed's `core.items` says of a thing it does not use (T489): then the kernel says what one does with it. */
const USE_FALLBACK = 'Prova a impugnarlo (F) o a combinarlo.';
/** What the fault `universe:kernel` says first (T312): the panel of the faults, which shows the head of a reason, says the world is read-only. */
export const READ_ONLY_WORDS = 'sola lettura: niente si salva, il Concilio usa i modelli locali';

export interface Chunk {
  cx: number;
  cy: number;
  key: string;
  /** The continuous procedural draft (kept to rebuild the layout). */
  draft: string;
  /** size² tile codes: what is drawn and what blocks, the same grid. */
  tiles: string;
  /** Bumped whenever tiles change (renderer cache key). */
  version: number;
  /** Bumped when its levels change and its tiles do not (T51a: water found beyond it); renderer cache key too. */
  levels?: number;
  stage: 'draft' | 'planned';
  place?: ChunkInfo;
  plan?: ChunkPlan;
  lots: Lot[];
  /**
   * The part of the lot of its block (T370, ADR-0206) in its cells, flat at the block's level: its ground lies there (`chunkLevels`), a
   * structure stands on it only for the place whose plan has the Gargantuan structure (`structureLots`).
   */
  blockLot?: LotBox;
  developing?: boolean;
  /** The wanderer who first wanted it (T40): a place new to the universe is planned at their expense. */
  chi?: string;
  /** Known to have no saved plan, and waiting for the universe's quota of new places (T40). */
  held?: boolean;
  /**
   * Looked up and found to need the Cartographer, out of every wanderer's reach (T488, ADR-0245): a draft until someone can reach it soon;
   * not looked up again while it is loaded.
   */
  far?: boolean;
  /** What its plan asks the Council for (the things named on its ground, the new ones it wants; T488): asked when it is in reach, once a load. */
  asks?: () => void;
  /** In a thin client (T51b): the ground dug and the water that has flowed, as the server's plan has them. */
  digs?: Record<string, number>;
  water?: Record<string, WaterRecord>;
  /** The strata under its ground (T418): from its plan or its draft (`Kernel.strataOf`), from the server's place in a thin client. */
  strata?: string[];
  /**
   * Its ramps (T474, ADR-0250): the earth the kernel moved so that what the world gives as reachable is joined on the steps, tile → levels
   * (up or down), added to its levels as the digs are; derived when its plan is laid out (`networkOf`), the server's in a thin client
   * (`ChunkView.ramps`). None with the relief of today.
   */
  ramps?: Record<string, number>;
  /** Its network (T474): what is joined to its first gate on the steps, its enclaves, its roughness; derived with its plan, never saved. */
  network?: Network;
  /** In a thin client of a true-relief world (T475): base relief levels as the server computed them (`ChunkView.relief`). */
  relief?: Int16Array;
  /** In a thin client of a true-relief world (T480): seabed levels as the server computed them (`ChunkView.bed`). */
  bed?: Int16Array;
  /** In a thin client (T545): the instances of cover of the place that are things of the world, as the server's plan has them (`uncoveredKey`). */
  uncovered?: string[];
}

export interface LineState {
  line: RuneLine;
  src: string;
  compiled: boolean;
  /** Expression without calls: no effects, so it is re-evaluated only every few ticks. */
  pure: boolean;
  result: string | null;
  error: string | null;
}

export interface LogEntry {
  time: number;
  source: string;
  message: string;
}

export type HoverInfo =
  | { kind: 'rune'; token: string; doc?: string; symbol: string | null; line: LineState | undefined; source: 'gen' | 'player' }
  | { kind: 'entity'; name: string; description: string; extra?: string }
  | { kind: 'tile'; name: string }
  | { kind: 'code'; tile: CoronaTile; folder?: string }
  | { kind: 'studio'; item: StudioItem; building: string; recent?: string }
  | { kind: 'door'; building: string; teams: string[] }
  | { kind: 'agent'; agent: AgentId; name: string; doing?: string }
  | { kind: 'player' };

export interface PlinthSculpture {
  model: string;
  seed: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
  arrivalTick: number;
}

export interface ItemInfo {
  id: string;
  name: string;
  description: string;
  glyph: string;
  color: string;
  sprite?: string;
  category: string;
  spec: ItemSpec;
  effects?: ItemDef['effects'];
  tags: string[];
}

/** The mind of a character (`npc/model.ts`), said here too for who reads it from the kernel. */
export type { Mind };

export interface Container {
  inv: Inventory;
  loot: string;
  filled: boolean;
}

export interface ActionOption {
  id: string;
  label: string;
  enabled: boolean;
  reason?: string;
}

/** A decision of the Council, kept as a rule of the world. */
/** One thing a showcase of the studio can show (T21): its model, its file, what is known of it. */
export interface ShowcaseEntry {
  id: string;
  label: string;
  model?: string;
  /** The instance of the model (T23: an individual is a seed of its type's program). */
  seed?: number;
  tint?: string;
  color?: string;
  /** Runes on show (a magic rune, or the sequence of a spell). */
  runes?: string[];
  path?: string;
  /** A planned place (T26): the model of places shows it in miniature (`Kernel.chunkMiniature`). */
  chunk?: { cx: number; cy: number };
  /** What the panel says of it, in order: [what, value]. */
  facts: Array<[string, string]>;
}

/** Where a plan puts its runes and entities (tiles of the chunk; runes in world columns and rows). */
interface Placements {
  runes: Array<{ token: string; line: number; col: number; row: number; origin: string }>;
  /** `side` (T610): a ladder's, the side of its tile the face it leans on is. */
  objects: Array<{ index: number; tile?: number; side?: { dx: number; dy: number } }>;
  ground: Array<{ index: number; item?: string; tile?: number }>;
  loot: Array<{ index: number; item: string; count: number; tile?: number }>;
  pick: (where: Where, solid?: boolean) => number | undefined;
}

/** A lot of a planned place and the structure that stands on it (ADR-0043). */
interface ChunkLot {
  index: number;
  origin: string;
  x: number;
  y: number;
  form: FormComp;
  /**
   * `cellar` (T417): tiles of cellar the Cartographer asked for, which the `ModelDirector` asks the Sculptor for. `seed` (T495): the seed of a
   * structure of the world worn again, from its place (the plan's), once it wears its own model.
   */
  structure: { concept: string; class: string; size?: SizeTier; model?: string; stage?: number; cellar?: number; seed?: number };
}

/** A planned place in miniature (T26): positions in tiles from the place's top-left corner, levels in `LEVEL`s. */
export interface ChunkMiniature {
  cx: number;
  cy: number;
  size: number;
  tiles: string;
  levels: number[];
  /** The structures in the middle of their lots (w × h tiles). */
  structures: Array<{ x: number; y: number; w: number; h: number; model: string; seed: number; yaw: number; done?: string[] }>;
  entities: Array<{ x: number; y: number; model: string; seed: number; yaw: number; tint?: string; color?: string }>;
  /** Each rune with the line (of the plan) it belongs to. */
  runes: Array<{ x: number; y: number; token: string; line: number; color?: string }>;
  /**
   * The Cartographer's work in phases (`CHUNK_PHASES`), each the place as it is then: its tiles, their levels, the cells
   * that phase adds (`lit`). The last is the place as above; structures from the fifth on, entities and runes in the sixth.
   */
  phases: Array<{ tiles: string; levels: number[]; lit: number[] }>;
}

/** The phases of a place's making (T26), as the model of places shows them: a name and what happens, in one line. */
export const CHUNK_PHASES: ReadonlyArray<{ name: string; what: string }> = [
  { name: 'bozza', what: 'Il terreno prima di tutto: una bozza continua, che non si ferma ai bordi del luogo.' },
  { name: 'varchi', what: 'Un varco per lato, lo stesso per i due luoghi che lo condividono: da lì si entra e si esce.' },
  { name: 'ambiente', what: "Il programma dell'ambiente riscrive l'interno con le sue regole; il bordo resta com'era." },
  { name: 'sentieri', what: 'Ciò che resterebbe isolato viene collegato dal sentiero più breve: ogni angolo si raggiunge.' },
  { name: 'lotti e strutture', what: 'Ogni edificio diventa un lotto in piano con la sua struttura, girata verso la porta.' },
  { name: 'cose e rune', what: 'Gli individui, le cose e le rune, ciascuna su una casella che si raggiunge.' },
];

/**
 * An environment in the sample room (T26d): its program run on a trial draft as the validator tries it (`layout()` on
 * one of `sampleDrafts`, the one it changes most), shown in miniature like a place. `error` if it does not run.
 */
export interface LayoutSample {
  id: string;
  name: string;
  description: string;
  environment: string;
  path: string;
  /** Which of the trial drafts, and how many of its tiles the environment changed. */
  draft: number;
  changed: number;
  mini: ChunkMiniature;
  error?: string;
}

export type { Rule };

export interface RuleShown {
  rule: Rule;
  index: number;
  count: number;
  marked: boolean;
}

export type { LatheModelEntry, LatheShown };

export interface Needs {
  hunger: number;
  thirst: number;
  energy: number;
  health: number;
  /** Magic strength: spells cost it, it slowly comes back, magic crystals restore it. */
  mana: number;
  /** The breath (T446, ADR-0238): 0-100, in a world that counts it (`nature.oxygen`) and, in any world, for a dive (T481); the kernel drains it out of the air (`air.ts`). */
  oxygen?: number;
}

export interface KernelOptions {
  files: FileMap;
  /** Balances and payments (ADR-0104): on the server the archive outside the universe; otherwise in memory. */
  ledger?: Ledger;
  /** Dollars a day the master may give by hand (ADR-0104). */
  grantCap?: number;
  /** The platform fee on every call charged (ADR-0132): only the server says it, never the universe, Lua or the Council. */
  platformFee?: number;
  /** The origin of the server that runs this world (T365, ADR-0195): only the server says it; the cards stamped here name it. */
  server?: string;
  store: KeyValueStore;
  ai: AiModels;
  /** Who takes the closed decisions (ADR-0157): Jev through its gate; without, the local models answer with today's rule. */
  decisions?: DecisionModels;
  chunks?: ChunkStore;
  /** Who runs the MarkovJunior programs of the models (default: this thread; the browser uses workers). */
  forms?: FormRunner;
  wasmUri?: string;
  /** The universe repository on disk (ADR-0021), and its history from earlier sessions. */
  backend?: UniverseBackend;
  past?: PastCommit[];
  /** A kernel in miniature for the bench of the Sala sistemi (T27): a fixed scene, nothing generated, nothing saved. */
  bench?: { terreno?: string[] };
  /**
   * The world of a thin client (T39, ADR-0059): the server's world as it tells it. Nothing is generated, saved or
   * judged here, no system runs but those that walk this client's wanderer: places and entities are put in by the client.
   */
  mirror?: boolean;
}

/** Documentation of the live symbols runes can bind to. */
export const SYMBOL_DOCS: Record<string, string> = {
  x: 'posizione X globale del giocatore (non quella del tappeto)',
  y: 'posizione Y globale del giocatore (non quella del tappeto)',
  speed: 'velocità del giocatore, in caselle al secondo',
  carpet: 'il tappeto che ti riporta al centro',
  time: 'secondi trascorsi dalla nascita del mondo',
  strength: 'campo del tappeto: quanto ti riporta indietro (1 = tutto)',
  rate: 'campo del tappeto: quanto in fretta ti riporta indietro',
  active: 'campo del tappeto: se sta girando',
  ox: 'campo del tappeto: scorrimento orizzontale accumulato',
  oy: 'campo del tappeto: scorrimento verticale accumulato',
};

/** Draft codes of the biomes and the base terrain each falls back to, if a world lacks them. */
const DRAFT_FALLBACK: Record<string, string> = { s: 'g', n: 'g', j: 't', o: 'w', k: 'r' };

const VOID_TERRAIN: TerrainDef = { name: 'vuoto', color: '#2a0612', solid: false, layer: 'ground' };
const DEFAULT_ITEM: ItemSpec = { stackable: false, maxStack: 1, weight: 1, equippable: false };
const FALLBACK_PLAYER = {
  player: { speed: 6, facing: 'down', load: 0 },
  hand: { tokens: [] as string[], sel: 0 },
  needs: { hunger: 85, thirst: 85, energy: 90, health: 100, mana: 60 },
};
const STARTER_RUNES = ['x', 'speed = speed', 'lux'];
/** Chunks from the origin (in carpet space) before runes that touch the carpet can appear. */
const CARPET_RUNE_DISTANCE = 3;
/**
 * Side, in chunks, of a zone of the world that has at most one Huge structure (ADR-0043, 0092): 56 chunks
 * of 18 tiles, about 1000 × 1000 tiles (a million). Walking straight (6 tiles/s) one crosses a zone in
 * about three minutes; exploring, much more. Zones are centred on the start.
 */
export const IMPORTANT_ZONE = 56;
export const zoneOf = (cx: number, cy: number) => `${Math.floor((cx + IMPORTANT_ZONE / 2) / IMPORTANT_ZONE)},${Math.floor((cy + IMPORTANT_ZONE / 2) / IMPORTANT_ZONE)}`;
/**
 * Side, in zones, of a realm (ADR-0092): 4 × 4 zones, 224 × 224 chunks (about 4000 tiles a side), with at most one
 * Gargantuan structure. Not a region of the atlas (3-4 places).
 */
export const REALM = 4;
export const realmOf = (cx: number, cy: number) => {
  const [zx, zy] = zoneOf(cx, cy).split(',').map(Number);
  return `${Math.floor((zx + REALM / 2) / REALM)},${Math.floor((zy + REALM / 2) / REALM)}`;
};
/** The area of the world where a rare size is unique (ADR-0092): Huge per zone, Gargantuan per realm. */
export const rareAreaOf = (t: SizeTier, cx: number, cy: number) => (t === 'gargantuan' ? realmOf(cx, cy) : zoneOf(cx, cy));

const clone = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

export { PER_WANDERER };
/** Between wanderers (T43a): how far words are heard, how near one gives something, how long words are. */
export const HEAR = 8;
export const GIVE_REACH = 3;
export const SAY_MAX = 140;
/** Putting things down on furniture (T291): how far from where one stands, how high above and below one's feet (tiles). */
export const PLACE_REACH = 2;
export const PLACE_UP = 1.5;
export const PLACE_DOWN = 1;
/** The things lying on furniture that a save keeps, the most recent ones. */
export const MAX_PLACED = 4000;
/**
 * What goes indoors (T281): the points of a structure's floor are the middles of windows this many voxels each way of
 * ground storey (a body of 0.3 tiles at 20 voxels a tile), and a thing put there needs a box this large (tiles) that
 * `Kernel.free` finds free of what already stands there.
 */
export const INDOOR_REACH = 6;
export const INDOOR_R = 0.15;
/** How far (tiles) the middle of what goes indoors stays from the cellar's stairwell (T417), and a solid thing from a door and from it (T429). */
const WELL_KEEP = 0.75;
const DOOR_KEEP = 1.2;
/**
 * The walk in and around a structure that a solid thing put inside must not shut (T513): an eighth of a tile (a door is less than a tile wide,
 * and a body's middle passes it in a band of half a tile), and at most this many cells a side (a Gargantuan one is walked coarser).
 */
const INSIDE_STEP = 0.125;
const INSIDE_CELLS = 120;
/**
 * What `E`, the right button and the cursor find is on the storey one stands on (T431): its height from this much under the feet (tiles)
 * to less than `FLOOR_ABOVE` over them, a table's top and a high shelf with it; the storey under and the one over (a storey is
 * `PARTS.storey.clear` high, 1.9 tiles) not.
 */
const FLOOR_UNDER = 0.5;
const FLOOR_ABOVE = 1.5;
/** How high (tiles over the floor) the first treads of a stair go, that nothing solid put indoors stands at the foot of (T431). */
const TREAD_TOP = 1;
/** How far above its height (tiles) a thing lying on furniture still finds its shelf: the rounding of a save, far less than a voxel. */
const REST_SLACK = 0.01;
/** The option of a tile's menu that puts down what is carried (T292): in `moving.ts`, so that the server reads it without the kernel. */
export { PUT_DOWN };
/**
 * Taking things of the world and putting them down elsewhere (T292): how far from the middle of a thing one takes it, how far the
 * tile it goes down on may be, how far ahead of the wanderer «in front» is (a little more than a tile: what goes down there does
 * not go into them), the half-side of the area around it whose ways it must not cut (tiles), the body those ways are for (a
 * villager's, as `world.path` measures them).
 */
export const TAKE_REACH = 2.6;
export const PUT_REACH = 2.6;
const PUT_AHEAD = 1.2;
export const MOVE_AREA = 10;
const MOVE_BODY = 0.35;

/** Why something does not go on a piece of furniture, as the world says it (T291): no word of the game in it. */
export function placeRefusal(why: SpotFailure, name: string, what: string): string {
  switch (why) {
    case 'high':
      return `Non arrivi al piano di ${name}.`;
    case 'far':
      return `Avvicinati a ${name} per posarci ${what}.`;
    case 'full':
      return `Su ${name} non c'è più posto per ${what}.`;
    case 'taken':
      return `Sopra ${name} c'è già qualcuno.`;
    default:
      return `${name} non ha un piano dove stia ${what}.`;
  }
}

/** The effects the kernel applies itself (T260): the relief, and the social ones of a judgement. */
/**
 * The fields of world/state.json and of a wanderer's file that this kernel reads and writes, those of before it migrates included (T245a):
 * any other field is a kernel of tomorrow's, and the save keeps it as it was. Credits are not data of the universe (ADR-0104): never kept.
 */
// Also known, so never kept as a field of tomorrow: the names they had until the contract 0.3 (T308a), and the balance of before the
// ledger (`crediti`, ADR-0104).
const STATE_FIELDS: ReadonlySet<string> = new Set(['consumed', 'containers', 'forms', 'rares', 'blocks', 'time', 'important', 'wanderer', 'placed', 'moved', 'vehicles', 'wrecks', ...italianFieldsOf('campi-stato')]);
const WANDERER_FIELDS: ReadonlySet<string> = new Set(['name', 'profile', 'pos', 'inventory', 'needs', 'hand', 'states', 'slots', 'transcended', 'anonymous', 'credits', ...italianFieldsOf('campi-viandante')]);

/** The fields of a saved JSON object that are not in `known`. */
function unknownFields(src: string | undefined, known: ReadonlySet<string>): Record<string, unknown> {
  if (!src) return {};
  try {
    const v = JSON.parse(src);
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    return Object.fromEntries(Object.entries(v).filter(([k]) => !known.has(k) && k !== '__proto__'));
  } catch {
    return {};
  }
}

/** A field a panel reads (T263): `componente.campo`, plain names. */
const PANEL_FIELD_RE = /^[A-Za-z_][A-Za-z0-9_]{0,40}\.[A-Za-z_][A-Za-z0-9_]{0,40}$/;
/** Components of the wanderer that the kernel keeps itself: a panel's field from the server never writes them on a mirror. */
const KERNEL_COMPONENTS = new Set(['pos', 'player', 'carpet', 'hand', 'inventory', 'slots', 'needs', 'states', 'module', 'chunk', 'container', 'remote', 'body', 'form']);
/** What a client may say it holds (T263): the four directions, in the world's terms. */
const HELD_ACTIONS = new Set(['up', 'down', 'left', 'right']);

const KERNEL_EFFECTS = new Set(['relief', 'bond', 'memory', 'birth', 'carry', 'venture']);
/**
 * The effects a core.effects without `handles` is trusted with (T260): none since the contract 0.2 (T307a), whose effects have English
 * names that only a core.effects with `handles` knows; one of 0.1 applied the Italian ones, and would miss them all.
 */
const CORE_EFFECTS_WITHOUT_HANDLES = new Set<string>();

/** A plot that still does not hold after the Narrator's second answer. */

export class Kernel {
  readonly ecs = new World();
  readonly bus = new EventBus();
  readonly faults = new Faults();
  readonly input = new Input();
  readonly content = new Content();
  readonly ai: AiModels;
  /** What the models cost, per day, model and task (world/usage.json). */
  readonly usage = new UsageLog();
  private usageWritten = -1;
  /** What the Council could not do (T238): world/shortfalls.json, written before every commit; it survives rollbacks. */
  readonly shortfalls = new ShortfallLog();
  /** A kernel on the master's branch keeps nothing of its own: what it could not do goes to the world's. */
  private onShortfall?: (n: ShortfallNote) => void;
  /** The cards' uses and the places' cards (T36): world/cards.json, written before every commit. */
  readonly cards = new CardUses();
  private cardsWritten = -1;
  /** The dollars of the calls not yet in a card (T365, ADR-0195); a kernel on the master's branch shares its world's. */
  private cardCosts = new CardCosts();
  /** The origin of the server whose world this is (T365, ADR-0195): only the server says it; the cards it stamps name it. */
  private readonly server?: string;
  private cardIdsOf?: { files: FileMap; ids: Set<string> };
  /** The cards of the parts of the world each model's card stands for (T472), read once per load of the files. */
  private partCardsOf?: { files: FileMap; byModel: Map<string, string[]> };
  /** The places the graph of the world knows (ADR-0045): planned chunks, by key. */
  private graphChunks = new Map<string, GraphChunk>();
  private graphCache?: { files: FileMap; chunks: number; graph: WorldGraph };
  private graphChunksVersion = 0;
  readonly chunkStore: ChunkStore;
  /** The models of entities (ADR-0041): the library of programs and the forms they make. */
  readonly forms: Forms;
  /** The Sculptor at work on the models the world lacks. */
  readonly sculpting = new ModelDirector(this);
  /**
   * The new concepts of structure the plans of this session brought, in the hour of the world (T495, ADR-0247): under the ceiling
   * (`ai.newStructuresPerHour`) the Cartographer may ask one more, over it only the structures the world has.
   */
  readonly structureHour = new StructureHour();
  /** The plans since one brought a concept of structure new to the world (T495): at `FRESH_EVERY` the Cartographer is invited to give one. */
  plansSinceFresh = 0;
  private reusableCache?: { files: FileMap; broken: number; list: ReusableStructure[] };
  /** The Musician at work on the music the world lacks. */
  readonly composing = new ScoreDirector(this);
  /** The Scenografo at work on the interiors the buildings lack (T410, ADR-0214). */
  readonly furnishing = new InteriorDirector(this);
  private lastSculptPump = 0;
  council!: Council;
  sandbox!: Sandbox;
  validator!: Validator;
  repo!: Repo;
  corona!: Corona;
  /** The Council's figures walking the corona. */
  readonly archive = new Archive(() => this.corona);
  private agentTalks = new Map<AgentId, Turn[]>();

  config!: UniverseConfig;
  files: FileMap = {};
  modules = new Map<string, ModuleEntry>();
  systems: ModuleEntry[] = [];
  terrain?: ModuleEntry;
  palette: Record<string, TerrainDef> = {};
  /** The terrains of the strata under the ground (T418): the generator's `strata` over the seed's (`strataPalette`). */
  strata: Record<string, TerrainDef> = strataPalette(undefined);
  /** The environments whose program of the strata the kernel found not to run (T478): said once, their places have the draft's. */
  private strataFaults = new Set<string>();
  fragments: RuneFragment[] = [];

  readonly chunks = new Map<string, Chunk>();
  readonly lines = new Map<string, LineState>();
  runeTiles = new Map<string, Id>();
  /** Speech bubbles shown above entities. */
  readonly bubbles = new Map<Id, { text: string; until: number }>();
  /** Items people talked about: they turn up more often, where coherent. */
  readonly wanted = new Set<string>();
  /** Entity cells blocked by solid bodies, rebuilt every tick. */
  private solidTiles = new Set<string>();
  /** The shore stopped the wanderer acting this tick because they are too loaded to swim (T438); when the world last said so, by wanderer. */
  private loadStopped = new Set<string>();
  private loadSaid = new Map<string, number>();
  /** Solid entities with a model, by the cells their footprint reaches (they block by their voxels). */
  private reliefCache?: { key: string; xml: string; genSrc: string; planets: WorldNature['planets']; relief: Relief };
  /** The level of every tile, per chunk (flat water, flat lots), while its tiles, lots and the world's levels stay the same. */
  private levelCache = new WeakMap<Chunk, { tiles: string; lots: Lot[]; block?: LotBox; field: Int16Array; ramps?: Record<string, number>; rise?: Rise; levels: Int16Array; steep: boolean }>();
  /** The levels of the loaded world before the lots (T51a), while its places, their tiles, the relief and the sea stay the same. */
  private worldField?: { relief: Relief; sea: number; ground: number; flowing: boolean; tiles: Map<Chunk, string>; levels: Map<Chunk, Int16Array>; drawn?: Map<Chunk, Int16Array> };
  /** Bumped when the ground is dug or the water flows (T51b): the world's levels are made again. */
  private groundVersion = 0;
  /** The water that flows (T51b, ADR-0094): the kernel's cellular automaton on the loaded places. */
  readonly water = new WaterFlow({
    loaded: (c, r) => this.chunkAt(c, r)?.stage === 'planned' && !isVoid(this.palette[this.tileAt(c, r) ?? '']),
    wet: (c, r) => this.palette[this.tileAt(c, r) ?? '']?.layer === 'liquid',
    surface: (c, r) => this.fieldAt(c, r),
    ground: (c, r) => this.cutGround(c, r) ?? Math.max(this.seaLevel, this.relief.level(c, r) + this.digAt(c, r)),
    record: (c, r) => this.waterAt(c, r),
    sea: () => this.seaLevel,
    bed: (c, r) => (this.relief.hasCliffs(c) ? this.bedLevelAt(c, r) : this.fieldAt(c, r) - DEEP),
    joined: (c, r, tc, tr) => !this.fallBetween(c, r, tc, tr),
  });
  /** The cellular automata of the world (T482, ADR-0254): parametric fields + MarkovJunior rules on the loaded window. */
  readonly automata = (() => {
    const k = this;
    return new AutomataEngine({
      get seed() {
        return k.config.seed;
      },
      get chunkSize() {
        return k.config.chunkSize;
      },
      loadedChunks: () => [...k.chunks.values()].map((c) => [c.cx, c.cy] as [number, number]),
      tileAt: (c, r) => k.tileAt(c, r) ?? '',
      groundAt: (c, r) => Math.max(k.seaLevel, k.relief.level(c, r) + k.digAt(c, r)) * 0.25,
      seaLevel: () => k.seaLevel * 0.25,
      // The world's time in days (T484): what turns the prevailing wind, as it moves the light.
      days: () => k.time / k.daySeconds(),
      // The world's water (T483): its cells from the places' plans, the levels of a place read once while a window binds.
      flowCell: (id, c, r) => (id === k.waterId() ? k.waterCellOf(c, r) : undefined),
      flowBinding: (on) => {
        k.flowMemo = on ? new Map() : undefined;
      },
    });
  })();
  /** What the world's water writes into the plans now (T483): its own tiles are not bound again when they change. */
  private flowWriting = false;
  /** While a window of the world's water binds (T483): the levels of each place, read once (nothing changes meanwhile). */
  private flowMemo?: Map<Chunk, { levels: Int16Array; field: Int16Array; drawn?: Int16Array }>;
  /** The places in the window changed (T483): the levels the springs keep are read again from the plans at the next water tick. */
  private flowRestStale = false;
  private solidForms = new Map<string, Array<SolidForm>>();
  /**
   * The seams the next blocks feed (T635, U3b; the rule by network), by the origin of a complex's lot, in the world's sides: the kernel's, from
   * the underpasses whose other end its own stairs reach (`knitUnderground`). Not saved: a load finds them again as the forms are ready.
   */
  private fedOf = new Map<string, WorldFed>();
  /** How many times the fed seams of a lot changed in this run (T635): a program that would turn them forever stops at `FED_TURNS`. */
  private fedTurns = new Map<string, number>();
  /** The underpasses standing between two complexes (T635), by their key: their entity. */
  private underpasses = new Map<string, Id>();
  /**
   * Where each solid stands in the index of solids (T511): its model's entry, or the tile of one without a model; and who blocks each such
   * tile. What a chain of carriers carries is checked without its own solids (`withoutSolids`): they go together.
   */
  private solidOwners = new Map<Id, SolidForm | string>();
  private tileOwners = new Map<string, Id[]>();
  /** The solid entities whose model has a cellar (T52b): where the terrain has a hole. */
  private cellars: SolidForm[] = [];
  /** Footprints of instances whose model was changed by an action (the door is open). */
  private instanceFeet = new Map<Id, Ground & { key: string; foot: Uint8Array }>();
  /**
   * The brought cards that do not work in this world (T296, ADR-0172), by id: isolated (`Forms.isolate`), shown to the master until they are
   * taken away or their program changes. Not saved: a world that opens finds them again as it runs them; a mirror takes the world's too.
   */
  private broken = new Map<string, BrokenCard>();
  /** What was done to models of entities, by stable origin (saved with the game). */
  private savedForms = new Map<string, string[]>();
  /** Zones of the world that already have their important structure: zone → the chunk that has it (saved with the game). */
  /** The places that have the rare structures (ADR-0092): size → area (zone, realm) → chunk key. */
  private rari = new Map<SizeTier, Map<string, string>>(RARE_SIZES.map((t) => [t, new Map()]));
  /**
   * The blocks of the world (T370, ADR-0206): 2 × 2 places (or 3 × 3, T404) with the lot of a Gargantuan structure in the middle, by their
   * top-left place («x,y»), with the place whose plan has the structure (saved with the game, and marked in the plans of all its places).
   */
  private blocks = new Map<string, Block>();
  private runesDirty = true;
  private consumed = new Set<string>();
  private loaded = new Map<string, string>();
  private singletons = new Map<string, Id>();
  private faultFlag: string | null = null;
  private lastGood = { px: 0, py: 0, ox: 0, oy: 0 };
  private forgesUsed = 0;
  private packsUsed = 0;
  private castUsed = 0;
  /** At most this many of the same kind of character in the loaded world (individuals: one). */
  static NPC_CAP = 2;
  private plannedCount = 0;
  /** Places come in reach of a wanderer with their plan (T488): the rhythms of the world (packs, kinds, sessions) beat on these. */
  private exploredCount = 0;
  /**
   * What is made for a place, only when a wanderer can reach it soon (T488, ADR-0245, `src/kernel/reach.ts`): the game's `REACH`. The tests of
   * something else widen `near` to every place loaded (Infinity), as the kernel planned before (tests/setup/reach-wide.ts).
   */
  static get REACH(): Reach {
    return KERNEL_REACH.current;
  }
  static set REACH(r: Reach) {
    KERNEL_REACH.current = r;
  }
  /** The places planned at a time (T40), and one more for the place under a wanderer's feet (T488). */
  static DEVELOPERS = 3;
  /** Seconds of the world over which a wanderer's pace is measured (T488). */
  static PACE_WINDOW = 0.25;
  /** Where each wanderer was when their pace was last measured and how fast they go (T488): the way ahead of the reach. */
  private paces = new Map<string, { x: number; y: number; t: number; vx: number; vy: number }>();
  private growing = false;
  private forging = new Set<string>();
  private developers = 0;
  private repaired = new Set<string>();
  private examined = new Map<string, string>();
  /** While true no chunk is planned and nothing is painted (e.g. during genesis). */
  generationHeld = false;
  /** Terrain generation is Lua and costs a few ms: at most this many new chunks per tick. */
  static CHUNKS_PER_TICK = 1;
  /** How far beyond the circle (tiles) the world stays loaded as it is inside: a second's walk, for who comes back (T226). */
  static WORLD_BEYOND_EDGE = 6;
  /** New places a multiplayer universe plans per minute of the world, at most (T40; `ai.placesPerMinute`). */
  static CHUNKS_PER_MINUTE = 20;
  /** When (world time) the last new places were planned: the quota of a multiplayer universe. */
  private chunksMade: number[] = [];
  /** Seconds of the world the new places wait after the budget stopped the Cartographer (T457, ADR-0231): then one asks again. */
  static BUDGET_RETRY = 60;
  /** Until when (world time) the new places stay drafts because the budget stopped the Cartographer (T457). */
  private budgetHeldUntil = -Infinity;
  private genBudget = 64;
  private tickCount = 0;
  /** Ticks since this kernel started (the clock of a session, T38). */
  get ticks(): number {
    return this.tickCount;
  }
  /** Calls into Lua with the same key in this tick: each gets its own draws (T35). */
  private luaCalls = new Map<number, number>();

  /** The entity of the wanderer acting now (the one the input moves, or another one inside `as`). */
  wandererEntity: Id = 0;
  /** The wanderers of this kernel by id (T34): `io` is the one of a game alone; others join with `addWanderer`. */
  /** Balances and payments, outside the files and their history (ADR-0104). */
  readonly ledger: Ledger;
  private readonly grantCap: number;
  private fee: number;
  private wanderersById = new Map<string, Wanderer & { entity: Id; tappeto?: { ox: number; oy: number }; profilo?: Profile; anonimo?: boolean }>();
  /** Spending ceiling for this session per wanderer (T45d: lobby). */
  private sessionCap = new Map<string, number>();
  /** How deep in `as` this moment is: someone is acting (V-022). */
  private acting = 0;
  /** What the whole world asks goes to the local models when none of those connected can pay (V-023): a public server's key is not free. */
  commonNeedsPayer = false;
  /**
   * Whether this universe is private, on invitation (ADR-0188 §2): where the master pays, an anonymous guest was invited and the master
   * answers for them, so they play with the models too. The server says it by value (the private universe is T366); false, as everywhere today.
   */
  privateWorld = false;
  /**
   * How the calls of this world are paid (T363, ADR-0197): with the wanderers' own keys of OpenRouter (`players`: the open beta, where nothing
   * is prepaid and the ledger is the register of what each spent) and/or the key of who hosts (`server`: the commons). Undefined: the ledger's
   * credits, as with a key of Gemini. The server says it by value when the world opens; the keys themselves never come here (rule 8g).
   */
  private keyPolicy?: KeyPolicy;
  /** Who holds a key of OpenRouter now (ids, by value from the server), and whose key said 402 (out of the turn until a new key). */
  private keyHolders = new Set<string>();
  private keysExhausted = new Set<string>();
  /**
   * The pace of the world (T373, ADR-0188 §3): the master's knob that only goes down. On a server it comes by value from `.campaign` when the
   * world starts and from the route; here it is what the world does, never written in the universe.
   */
  private pace: WorldPace = NORMAL_PACE;
  /** The highest ceiling each wanderer brought: entering again does not add the same budget twice. */
  private capBudgeted = new Map<string, number>();
  /** Credits spent in this session per wanderer (T45d). */
  private sessionSpent = new Map<string, number>();
  /** Every wanderer has a carpet of their own (T38): the carpet entity holds this one's offset, the others keep theirs in `tappeto`. */
  private carpetHolder = SOLO;
  /** The wanderers a session's client moves (T38): the kernel checks their steps and does not move them itself. */
  private remote = new Set<string>();
  /** The wanderer the keyboard of this kernel moves. */
  inputFor = SOLO;
  /** Connected wanderers query, set by the multiplayer server (T45a). */
  connectedWanderers?: () => string[];
  time = 0;
  zone: 'sim' | 'corona' | 'studio' = 'sim';
  /** What each showcase of the studio shows: building → index in its entries (not saved). */
  private showcaseIndex = new Map<string, number>();
  /** The phase each model of places shows (T26, an index of `CHUNK_PHASES`): the finished place until it is moved. */
  private showcasePhase = new Map<string, number>();
  /** The bench of the Systems Room (T27b): the case it shows, the runs it has (by case and code), those under way. */
  private benchIndex = 0;
  private benchRuns = new Map<string, BenchRun>();
  private benchRunning = new Set<string>();
  /** The Library's lectern (T47a): which page of the bible it shows. */
  private bibleIndex = 0;
  /** The Library's rules wall (T47b): which window of rules it shows. */
  private rulesOffset = 0;
  /** The Sculptor's lathe (T48a): which model of the library it shows. */
  private latheIndex = 0;
  private latheCache = new Map<string, LatheShown>();
  /** The model on the plinth in the piazza of the Galleria (T48b). */
  plinthSculpture?: PlinthSculpture;
  /** The commit the Direction's timeline shows (T46b); none: the newest. */
  private filmAt?: string;
  /** What each system costs in the tick (T27a): the chain of the Systems Room shows it. */
  private meter = new ChainMeter();
  /** The entities the running system touches through the Host, while it runs. */
  private touching?: Set<number>;
  /** The system running now (the carpet lets go of whoever is off it, T37). */
  private runningSystem?: string;
  /** A rune line whose writes to the bindings are ignored is running (T37): the Host hands out copies. */
  private lockedLine = false;
  /** The wanderers no carpet holds (T37): the master gone to the Council's hall by his rune, until back in the world. */
  private offCarpet = new Set<Id>();
  /** The library's version when the campus last looked for its buildings' models (T20). */
  private campusVersion = -1;
  private showcaseCache = new Map<ShowcaseSource, { files: FileMap; stamp: string; entries: ShowcaseEntry[] }>();
  /** The places in miniature (T26), by chunk key, made once per state of the files. */
  private miniatures = new Map<string, { files: FileMap; mini?: ChunkMiniature }>();
  /** The environments of the sample room on their trial drafts (T26d), made once per state of the files. */
  private layoutSamples = new Map<string, { files: FileMap; sample?: LayoutSample }>();
  /** The drafts layout programs are tried on (`sampleDrafts`), per state of the files. */
  private trialDrafts?: { files: FileMap; drafts: string[][] };
  /** Grows when a miniature read from a saved plan is ready (the renderer's cache key). */
  miniatureVersion = 0;
  exitedOnce = false;
  /** The wanderer died: the session is over until they continue or start again. */
  dead = false;
  /** What death costs this time: the Narrator's verdict per wanderer, asked as soon as they die. */
  private deathVerdicts = new Map<string, Promise<DeathVerdict>>();
  /** The wanderers of a session whose death verdict is under way on the server (T43c). */
  private dying = new Map<string, Promise<void>>();
  /** The game chosen at the Genesis (ADR-0053): universe.json follows it, nothing else changes it. */
  private game?: GameSetup;
  /** The nature of the world chosen at the Genesis (T437, ADR-0224): universe.json follows it, as the game, but the gravity (T452, `keptNature`). */
  private worldNature?: WorldNature;
  /** The world a kernel of the master's branch stands for (T452): its places are those the Physicist must not cut (`crossingBreaks`). */
  private branchOf?: Kernel;
  /** Files the kernel or the master wrote and no commit has brought yet: `fenceCouncil` leaves them be. */
  private commanded = new Map<string, string>();
  /** Size of the visible area in cells, set by the renderer. */
  view = { w: 32, h: 20 };
  readonly logs: LogEntry[] = [];

  /** The scene of a kernel in miniature (T27), if this is one. */
  readonly bench?: { terreno?: string[] };
  readonly mirror: boolean;
  /**
   * In a multiplayer game, the master's mirror (T42b): the files of their branch that the world does not have yet, and the
   * gesture that publishes them. The editor and the console show it; alone there is none (every save is the world).
   */
  publisher?: { branch(): string[]; publish(): Promise<{ ok: boolean; reason?: string; text?: string }> };
  /**
   * In a multiplayer game, the master's mirror (T42c): the players connected as the server tells them, and the view that
   * follows one of them (their id; the camera goes above them, the master stays where they are). Alone there is none.
   */
  connected?: PlayerSpot[];
  watching?: string;
  /** Follows a player (or stops, without an id): the server sends the world around them. */
  follow?: (id?: string) => void;
  private wasmUri?: string;

  private constructor(opts: KernelOptions) {
    this.ai = opts.ai;
    this.bench = opts.bench;
    this.mirror = !!opts.mirror;
    this.ledger = opts.ledger ?? new MemoryLedger();
    this.grantCap = opts.grantCap ?? DEFAULT_GRANT_CAP;
    this.fee = opts.platformFee ?? DEFAULT_PLATFORM_FEE;
    this.server = readServer(opts.server);
    this.wasmUri = opts.wasmUri;
    // Every plan read is ported to this contract (T307a): the plans of a universe of before stay on disk as they were until written again.
    const chunks = opts.chunks ?? new MemoryChunks();
    const ported: ChunkStore = { load: async (key) => { const rec = await chunks.load(key); return rec && migratePlanRecord(rec); }, save: (key, rec) => chunks.save(key, rec), clear: () => chunks.clear() };
    // A new plan of a read-only universe stays in this session (T312, ADR-0156).
    this.chunkStore = new SealedChunks(ported, () => this.readOnly() !== undefined);
    this.forms = new Forms(opts.forms ?? new InlineRunner());
  }

  static async boot(opts: KernelOptions): Promise<Kernel> {
    const k = new Kernel(opts);
    k.sandbox = await Sandbox.create(k.makeHost(), opts.wasmUri);
    k.validator = new Validator(k.sandbox);
    k.validator.modelTime = (id) => k.forms.info(id)?.time;
    k.validator.modelBox = (id) => k.forms.structureBox(id);
    k.validator.modelGrows = (id) => !!k.forms.info(id) && groundJoined(k.forms.classOf(id), k.forms.info(id)?.size);
    k.validator.modelBase = (id) => k.forms.cellarVoxelsOf(id);
    k.validator.modelFile = (name) => k.forms.file(name);
    k.validator.modelPart = (id) => isWorldPart(id, k.forms.info(id));
    // A brought card that fails here is isolated (T296): a program that throws or stops its worker, a form with nothing to see.
    k.forms.onReady = (f) => k.formReady(f);
    k.forms.onFail = (f) => k.formFailed(f);
    k.council = new Council(opts.ai, () => ({ files: k.files, palette: k.palette, strata: k.strata, catalog: k.catalog(), graph: () => k.graph() }));
    k.council.onFeed = (e) => {
      k.archive.onFeed(e, (x) => k.pathForFeed(x));
      k.bus.emit('council', e);
    };
    const name = readConfig(opts.files).config.name;
    const { repo, synced } = Repo.open(name, opts.files, opts.store);
    k.repo = repo;
    if (opts.backend) repo.attach(opts.backend, opts.past ?? []);
    // The one place where a universe of an older contract is ported, if nobody did before (T302, ADR-0152; prepareUniverse, T307a).
    const ported = migrateUniverse(repo.working);
    if (ported.applied.length) {
      for (const p of new Set([...Object.keys(repo.working), ...Object.keys(ported.files)])) if (repo.working[p] !== ported.files[p]) repo.write(p, ported.files[p] ?? null);
      // Committed at once, by the kernel: left in the working files, the first commit of the Council would fence most of it back to HEAD.
      repo.commit(`migrazione ${ported.applied.map((a) => a.split(':')[0]).join(', ')}`, 'kernel');
      k.log('kernel', `universo portato a questo kernel: ${ported.applied.join('; ')}`);
    }
    k.bus.on('lua:death', (d: { hunger?: boolean; thirst?: boolean }) => k.mortalDies(d?.thirst ? 'sete' : d?.hunger ? 'fame' : 'ferite'));
    k.faults.onRaise = (f, isNew) => {
      if (isNew) k.log('fault', `${f.key}: ${f.message}`);
      // Where it happened (T46a): the code that runs in the world, where the wanderer was; not loading nor manifests.
      if (isNew && !f.at && k.zone === 'sim' && /^(module|rune):/.test(f.key) && !/:load$/.test(f.key)) f.at = { ...k.wandererCarpet() };
      k.bus.emit('fault', { fault: f, isNew });
      if (isNew && !k.bench && !k.mirror) void k.repairGenerated(f.key, f.message);
    };
    // The usage log: every call is counted; the file is written before every commit (it survives rollbacks).
    k.usage.load(repo.working[USAGE_FILE]);
    k.shortfalls.load(repo.working[SHORTFALLS_FILE]);
    k.ai.onCall = (r) => k.called(r);
    // The closed decisions (ADR-0157): in the same usage log, and paid as every call.
    if (opts.decisions) {
      k.council.decisions = opts.decisions;
      opts.decisions.onCall = (r) => k.called(r);
    }
    k.usage.onChange = () => k.bus.emit('usage', k.usage);
    // The cards (T36): who pays for every call (cards.ts), and how often every card goes into a prompt.
    k.cards.load(repo.working);
    k.council.payer = (task) => payerOf(task, k.payerNow());
    k.council.hasCredits = (chi) => k.hasCredits(chi);
    k.council.rationed = (task) => k.rationed(task);
    k.council.thinking = () => k.config.ai.thinking;
    k.council.readOnly = () => k.readOnly();
    k.council.onFocus = (ids) => k.cards.use(k.withParts(ids), 'prompt', (id) => k.isCard(id));
    // A mirror saves nothing of its own: its commits hold only the files it was told and the master's edits (T42b). The Council
    // is fenced in on a mirror too: a kernel on the master's branch is one (T42e).
    // The code written without a commit is not a valid state (T262): every commit takes it as HEAD has it.
    repo.withheld = () => k.unsaved;
    // A universe out of the range of the kernels is read-only (T312): nothing reaches its repository. A mirror's commits are its own bookkeeping.
    repo.readOnly = () => k.readOnly();
    repo.beforeCommit = (author) => {
      if (author === 'agent') k.fenceCouncil();
      k.commanded.clear();
      if (k.mirror) return;
      k.stampKernel();
      k.writeUsage();
      k.writeShortfalls();
      k.writeCards();
      k.writeGraph();
    };
    k.applyFiles(repo.working, { reset: true });
    if (k.bench || k.mirror) {
      k.generationHeld = true;
      return k;
    }
    k.repairVehicleClaims();
    k.loadState();
    k.ensureAtlas();
    k.npc.reviewSociety();
    k.npc.reviewPlots();
    k.markDecorations();
    void k.seedGraphChunks();
    void k.reviewFourthWall();
    k.ai.limits = { text: k.config.ai.maxText };
    k.log('kernel', `universo «${name}» avviato su commit ${repo.head().id} (${repo.head().message}) — modelli: ${opts.ai.name}${synced ? ' — sincronizzato dal disco' : ''}`);
    return k;
  }

  /** True when the universe was never generated by the Council (only the bundled example content). */
  needsGenesis(): boolean {
    return !this.repo.log().some((c) => c.message.startsWith('genesi:'));
  }

  // --- Host: the only surface Lua can touch ---------------------------------------------------

  private makeHost(): Host {
    const inv = (id: number): Inventory | undefined => this.ecs.get(id, 'inventory');
    return {
      query: (names) => {
        let ids = this.ecs.query(...names.split(',').map((s) => s.trim()).filter(Boolean));
        // A system that moves one wanderer sees only the one acting (T38); the carpet lets go of whoever is off it.
        if (this.runningSystem && PER_WANDERER.has(this.runningSystem)) ids = ids.filter((id) => id === this.wandererEntity || !this.ecs.has(id, 'player'));
        return (this.runningSystem === 'core.carpet' && this.offCarpet.size ? ids.filter((id) => !this.offCarpet.has(id)) : ids).join(',');
      },
      get: (id, name) => {
        this.touching?.add(id);
        const c = this.ecs.get(id, name) ?? undefined;
        // A line that may not move anyone reads the carpet and the positions, it does not hold them (T37). A vehicle (T439) is read,
        // never held: where it is and what it is now only the kernel writes (`world.vehicle_set` asks). So what carries an entity (T511),
        // and where a carried thing or someone of the world is (`world.carry` asks): the systems that walk the people do not move it.
        if (c && (name === 'vehicle' || name === 'carrier' || name === 'wreck' || (name === 'pos' && (this.ecs.has(id, 'vehicle') || (this.ecs.has(id, 'carrier') && !this.ecs.has(id, 'player')))))) return clone(c);
        return this.lockedLine && c && (name === 'carpet' || name === 'pos') ? clone(c) : c;
      },
      set: (id, name, data) => {
        this.touching?.add(id);
        // The floor protects what keeps the universe navigable: position, the player, the carpet.
        if (!this.ecs.alive.has(id) || ['pos', 'module', 'chunk', 'carpet', 'container', 'vehicle', 'fitted', 'carrier', 'wreck'].includes(name) || (id === this.wandererEntity && ['player', 'hand', 'inventory', 'needs', 'slots'].includes(name))) return false;
        if (data === null || typeof data !== 'object') return false;
        this.ecs.set(id, name, data);
        return true;
      },
      spawn: (c) => {
        const id = this.spawnFromLua(c);
        if (id !== undefined) this.touching?.add(id);
        return id;
      },
      destroy: (id) => {
        this.touching?.add(id);
        if (id === this.wandererEntity || [...this.singletons.values()].includes(id)) return;
        this.ecs.destroy(id);
        this.runesDirty = true;
      },
      first: (name) => this.ecs.query(name)[0],
      held: (a, id) => this.heldBy(typeof id === 'number' ? this.wandererOf(id) : this.wanderer().id, a),
      wanderers: () => this.wanderersInWorld(),
      // Within the tests of the tick (T658, `ROUTE_PROBES`): a long search goes on at the next ticks, and who asked stands meanwhile.
      path: (x, y, tx, ty, r) => this.npc.routeStep(x, y, tx, ty, r, true),
      find_tile: (code, x, y, r) => this.npc.findTile(code, x, y, r),
      act: (user, target, action) => this.npc.actAs(user, target, action),
      venture: (id) => (this.mirror ? undefined : this.npc.ventureStep(id)),
      venture_bring: (id, item) => (this.mirror ? 0 : this.npc.ventureBring(id, item)),
      // The lasting store (T245a, ADR-0138): the module running is the only one whose data a call sees. A rune, a mirror: nothing.
      store_get: (key) => (this.luaModule && !this.mirror ? this.stores.get(this.luaModule, key) : undefined),
      store_set: (key, value) => !!this.luaModule && !this.mirror && this.stores.set(this.luaModule, key, value),
      free: (x, y, r, z) => this.free(x, y, r, typeof z === 'number' ? z : undefined),
      free_real: (x, y, r, z) => this.freeReal(x, y, r, typeof z === 'number' ? z : undefined),
      tile: (x, y) => this.tileAt(Math.floor(x), Math.floor(y)) ?? '',
      speed_at: (x, y) => {
        const t = this.tileAt(Math.floor(x), Math.floor(y));
        const def = t ? this.palette[t] : undefined;
        // In the water one swims, the swimming pace within the kernel's limits (T438), but on a vehicle's deck over it one walks (T442);
        // elsewhere the tile's, as always.
        if (crossingOf(def) === 'swim') return this.onAnyDeck(x, y) ? 1 : terrainPhysics(def).pace;
        return (t && def?.speed) || 1;
      },
      player_get: (key) => (key === 'x' || key === 'y' ? this.wandererPos()[key] : (this.wandererComp() as any)[key]),
      player_set: (key, v) => {
        if (typeof v !== 'number' || !Number.isFinite(v)) return `${key} deve essere un numero finito (ricevuto ${v === null ? 'nil' : typeof v})`;
        if (key === 'x' || key === 'y') this.wandererPos()[key] = v;
        else (this.wandererComp() as any)[key] = v;
        return undefined;
      },
      carpet: () => (this.lockedLine && this.carpet() ? clone(this.carpet()) : this.carpet()),
      // A copy each time (T437, ADR-0224): what Lua changes of it is its own, the world's nature stays (rule 1, rule 7).
      nature: () => this.nature(),
      // The atlas and the islands (T441, ADR-0229): copies, read only.
      region_at: (x, y) => this.regionInfoAt(x, y),
      // The air (T446): whether a body breathes there, a boolean.
      air_at: (x, y) => (typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y) ? this.airAt(x, y) : true),
      // The strata under the ground (T479, ADR-0253): read only, fresh copy per call.
      stratum_at: (x, y, depth) => this.stratumInfoAt(x, y, depth),
      // The cover of the terrains (T545, ADR-0269): the instances of a tile (copies), and one of them made a thing of the world.
      cover_at: (x, y) => this.coverSeen(x, y),
      uncover: (x, y, module, model, n) => this.uncover(x, y, module, model === undefined ? undefined : { model, n }),
      // Cellular automata fields (T482, ADR-0254, V-048): read a sample copy or add a bounded source/sink.
      field: (id, x, y) => this.automatonField(id, x, y),
      field_add: (id, x, y, amount, amountY) => this.fieldAdd(id, x, y, amount, amountY),
      // The world's wind (T484, ADR-0255): a copy, in the world's units; nil in a world without wind.
      wind: (x, y) => this.worldWind(x, y),
      islands: (x, y, r) => this.islandsSeen(x, y, r),
      // The vehicle (T439, ADR-0227): read, asked, never moved by Lua.
      vehicle: (id) => this.vehicleView(id),
      vehicle_set: (id, thrust, steer, power, anchored, helm) => this.askVehicle(id, { thrust, steer, power, anchored, helm }),
      vehicle_of: (id) => this.vehicleUnder(id),
      // A blow to a hull (T444, ADR-0333): what is left of it, or nil when it is not taken (no vehicle, a wanderer's without pvp).
      vehicle_damage: (id, amount) => this.damageVehicle(id, amount),
      // Carried by (T511, ADR-0298): asked of the kernel, never written; the kernel carries and lets go.
      carry: (id, by, lx, ly, lz, yaw, leave) => this.carryAsked(id, by, lx, ly, lz, yaw, leave),
      release: (id) => !this.mirror && typeof id === 'number' && this.release(id, 'lua'),
      carrier: (id) => this.carrierSeenByLua(id),
      carrying: (id) => (typeof id === 'number' && Number.isInteger(id) ? this.carriedBy(id) : []),
      time: () => this.time,
      log: (msg) => this.log('lua', msg),
      emit: (name, data) => this.bus.emit(`lua:${internalEvent(name)}`, data),
      describe: (v) => this.describe(v),
      fault: (key, msg) => {
        this.faultFlag = key;
        this.faults.raise(key, msg);
      },
      spawn_module: (module, x, y) => {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined;
        if (this.content.get(module) && !this.modules.has(module)) return this.spawnItem(module, x, y, 1);
        const m = this.modules.get(module);
        if (!m || (m.manifest.kind !== 'entity' && m.manifest.kind !== 'item')) return undefined;
        // A rung ladder (T610) only where a face is near to lean it on (rule 10: what looks like a ladder is climbed).
        const ladder = ladderOf(m.manifest);
        if (ladder && !this.ladderSeat(x, y, ladder.reach)) return undefined;
        return this.spawnModuleEntity(m, x, y);
      },
      player_id: () => this.wandererEntity,
      player_pos: () => this.wandererCarpet(),
      nearest: (x, y, r, tag) => this.nearest(x, y, r, tag ?? undefined) ?? undefined,
      has_tag: (id, tag) => this.hasTag(id, tag),
      break_entity: (id) => this.breakEntity(id),
      say: (text) => this.message(String(text).slice(0, 300)),
      speak: (id, text) => this.speak(id, String(text)),
      inv_add: (id, item, n) => this.invAdd(id, item, n),
      inv_remove: (id, item, n) => {
        const i = inv(id);
        return i && Number.isFinite(n) ? removeItem(i, item, n) : 0;
      },
      inv_count: (id, item) => {
        const i = inv(id);
        return i ? countItem(i, item) : 0;
      },
      inv_equipped: (id) => {
        const i = inv(id);
        return (i && equippedItem(i)) ?? undefined;
      },
      item_find: (name) => this.content.byName(name)?.id,
      item_def: (id) => {
        const d = this.content.get(id);
        return d ? { id: d.id, name: d.name, category: d.category, weight: d.weight, tags: d.tags.join(','), slot: d.slot ?? '', effects: { ...(d.effects ?? {}) } } : undefined;
      },
      item_bonus: (id, name) => {
        // A bonus asked by its name of before T310b (`difesa`) is the one it means (`defense`); a pack not yet ported answers to the name of today too.
        const bonus = this.content.get(id)?.bonus;
        const v = bonus?.[name] ?? bonus?.[internalName('bonus', name)] ?? bonus?.[italianName('bonus', name)];
        return typeof v === 'number' && Number.isFinite(v) ? v : 0;
      },
      slot_get: (panel, slot) => this.slots()[panel]?.[slot]?.item ?? undefined,
      set_tile: (x, y, code) => this.setTile(Math.floor(x), Math.floor(y), code),
      open: (id) => !!this.openContainer(id),
      make_container: (id, size, loot) => {
        if (!this.ecs.alive.has(id) || id === this.wandererEntity || this.ecs.has(id, 'container') || this.ecs.has(id, 'pickup') || !this.content.loot[loot]) return false;
        this.ecs.set(id, 'container', { inv: newInventory(Math.max(1, Math.min(16, Math.floor(size) || 6))), loot, filled: false } satisfies Container);
        return true;
      },
    };
  }

  private describe(v: unknown): string {
    if (v === this.carpet()) {
      const c = this.carpet()!;
      return `carpet{strength=${c.strength}, rate=${c.rate}, active=${c.active}}`;
    }
    if (v && typeof v === 'object') {
      const parts = Object.entries(v)
        .filter(([, x]) => typeof x !== 'object')
        .slice(0, 5)
        .map(([k, x]) => `${k}=${typeof x === 'number' ? Math.round(x * 100) / 100 : x}`);
      return `{${parts.join(', ')}}`;
    }
    return String(v);
  }

  private spawnFromLua(c: unknown): Id | undefined {
    if (!c || typeof c !== 'object') return undefined;
    const comps = c as Record<string, any>;
    if (comps.pos && !(Number.isFinite(comps.pos.x) && Number.isFinite(comps.pos.y))) return undefined;
    if (comps.rune) this.runesDirty = true;
    // A vehicle comes only from a module that says one (T439): what Lua makes is not one; nor a piece of an interior (T514), the kernel's;
    // nor something carried (T511): `world.carry` asks the kernel.
    if ('vehicle' in comps || 'fitted' in comps || 'carrier' in comps) {
      const { vehicle: _, fitted: __, carrier: ___, ...rest } = comps;
      return this.ecs.spawn(rest);
    }
    return this.ecs.spawn(comps);
  }

  /** Runs a module function; faults raised during the call are kept, otherwise cleared. */
  runModule(id: string, fn: string, ...args: unknown[]): { value: unknown; failed: boolean } {
    const key = `module:${id}:${fn}`;
    this.faultFlag = null;
    this.seedLua(key, typeof args[0] === 'number' ? args[0] : 0);
    const outer = this.luaModule;
    this.luaModule = id;
    let value: unknown;
    try {
      value = this.sandbox.run(id, fn, ...args);
    } finally {
      this.luaModule = outer;
    }
    const failed = this.faultFlag === key;
    if (!failed) this.faults.clear(key);
    return { value, failed };
  }

  /**
   * Shared seeds (T35, ADR-0055): math.random of universe code draws from (universe seed, tick, who calls, entity),
   * never from the clock, so two kernels with the same universe and the same input draw the same numbers.
   */
  private seedLua(key: string, entity: number): void {
    const k = hash32(hashStr(key), Number.isFinite(entity) ? entity : 0);
    const n = this.luaCalls.get(k) ?? 0;
    this.luaCalls.set(k, n + 1);
    this.sandbox.seed(hash32(this.config?.seed ?? 0, this.tickCount, k, n));
  }

  /** A generator for one draw of the kernel at this tick (T35): the same in every kernel of the universe. */
  rngFor(...salt: number[]): Rng {
    return new Rng(hash32(this.config?.seed ?? 0, this.tickCount, ...salt));
  }

  private lastStamp = '';
  private stampN = 0;

  /** A name unique in this universe from the time of the world, not of the machine (T35): the same in every kernel. */
  worldStamp(): string {
    const base = Math.round(this.time * 1000).toString(36);
    this.stampN = base === this.lastStamp ? this.stampN + 1 : 0;
    this.lastStamp = base;
    return this.stampN ? `${base}-${this.stampN}` : base;
  }

  // --- Accessors -----------------------------------------------------------------------------

  carpet(): { strength: number; rate: number; active: boolean; ox: number; oy: number } | undefined {
    const id = this.singletons.get('core.carpet') ?? this.ecs.query('carpet')[0];
    return id ? this.ecs.get(id, 'carpet') : undefined;
  }

  offset(): { ox: number; oy: number } {
    const c = this.carpet();
    const ox = Number(c?.ox);
    const oy = Number(c?.oy);
    return { ox: Number.isFinite(ox) ? ox : this.lastGood.ox, oy: Number.isFinite(oy) ? oy : this.lastGood.oy };
  }

  wandererPos(): { x: number; y: number; z?: number } {
    return this.ecs.get(this.wandererEntity, 'pos');
  }

  /** A wanderer's entity, with what they start with (e.g. a rune pouch). */
  private spawnWanderer(x: number, y: number): Id {
    const wandererModule = [...this.modules.values()].find((m) => m.manifest.kind === 'player');
    const defaults: Record<string, any> = clone(wandererModule?.manifest.components ?? FALLBACK_PLAYER);
    for (const [k, v] of Object.entries(FALLBACK_PLAYER)) if (!defaults[k]) defaults[k] = clone(v);
    if (!defaults.inventory) defaults.inventory = newInventory();
    const glyph = this.glyphOf(wandererModule?.manifest.appearance ?? { glyph: '@', color: '#ffffff' });
    const body = { r: wandererModule?.manifest.physics?.radius ?? 0.3, solid: false };
    const id = this.ecs.spawn({ ...defaults, pos: { x, y }, glyph, body, form: this.formFor(wandererModule?.manifest, 'viandante'), module: { id: wandererModule?.manifest.id ?? 'kernel.player' } });
    const was = this.wandererEntity;
    this.wandererEntity = id;
    try {
      for (const it of wandererModule?.manifest.inventory ?? []) if (this.content.get(it)) this.give(it, 1);
    } finally {
      this.wandererEntity = was || id;
    }
    return id;
  }

  /** The wanderer acting now: the one whose entity is `wandererEntity`. */
  wanderer(): Wanderer {
    for (const w of this.wanderersById.values()) if (w.entity === this.wandererEntity) return { id: w.id, name: w.name };
    return { id: SOLO, name: WANDERER_NAME };
  }

  /** The keys a wanderer's client holds (T263): world directions, set by the server from what the client says. */
  private heldKeys = new Map<string, Set<string>>();

  /** What a client holds, said by its server (T263): only the four directions, never more. */
  setHeldOf(id: string, actions: unknown): void {
    if (!this.wanderersById.has(id)) return;
    const list = Array.isArray(actions) ? actions.filter((a): a is string => typeof a === 'string' && HELD_ACTIONS.has(a)) : [];
    if (list.length) this.heldKeys.set(id, new Set(list));
    else this.heldKeys.delete(id);
  }

  /** Whether a wanderer holds an action: what their client said, or this kernel's keyboard for the one it belongs to. */
  heldBy(id: string | undefined, action: string): boolean {
    if (!id) return false;
    const said = this.heldKeys.get(id);
    if (said) return said.has(action);
    return id === this.inputFor && this.input.isHeld(action);
  }

  /** Every wanderer of this kernel with a body: what `world.wanderers()` gives Lua (T263). Who they are and where, nothing else. */
  private wanderersInWorld(): Array<{ id: number; chi: string; x: number; y: number }> {
    const out: Array<{ id: number; chi: string; x: number; y: number }> = [];
    for (const w of this.wanderersById.keys()) {
      const at = this.wandererAt(w);
      if (at && Number.isFinite(at.x) && Number.isFinite(at.y)) out.push({ id: at.entity, chi: w, x: at.x, y: at.y });
    }
    return out;
  }

  wanderers(): Wanderer[] {
    return [...this.wanderersById.values()].map((w) => ({ id: w.id, name: w.name, ...(w.anonymous ? { anonymous: true } : {}) }));
  }

  /**
   * The other wanderers in the world now and where they are (T42c): in the master's mirror what the server says, in a
   * kernel that holds them (the server's) its registry, but for the one acting and those out of the world.
   */
  players(): PlayerSpot[] {
    if (this.connected) return this.connected;
    const me = this.wanderer().id;
    const out: PlayerSpot[] = [];
    for (const w of this.wanderers()) {
      const at = w.id !== me && this.inWorld(w.id) ? this.wandererAt(w.id) : undefined;
      if (at) out.push({ id: w.id, name: w.name, x: at.x, y: at.y });
    }
    return out;
  }

  /** Where the player followed is (T42c), in the world: their entity in the mirror, or the wanderer; undefined if not followed. */
  watched(): { x: number; y: number; z?: number } | undefined {
    const id = this.watching;
    if (!id) return undefined;
    for (const e of this.ecs.query('remote', 'pos')) {
      if (this.ecs.get(e, 'remote')?.id !== id) continue;
      const p = this.ecs.get(e, 'pos');
      if (Number.isFinite(p?.x) && Number.isFinite(p?.y)) return { x: p.x, y: p.y, z: p.z };
    }
    const p = this.connected?.find((x) => x.id === id) ?? (this.wanderersById.has(id) && id !== this.wanderer().id ? this.wandererAt(id) : undefined);
    return p ? { x: p.x, y: p.y } : undefined;
  }

  /**
   * Runs `fn` as another wanderer: what it does to «the player» (inventory, needs, hand, memories, bonds,
   * quests) is theirs. Synchronous on purpose: the swap never spans an await.
   */
  as<T>(id: string, fn: () => T): T {
    this.acting++;
    try {
      return this.asWanderer(id, fn);
    } finally {
      this.acting--;
    }
  }

  /**
   * Who pays for what is asked now (V-022). `as` never spans an await, so in a multiplayer game, out of an `as`, nobody is acting: `wanderer()` would say
   * whoever holds the default body (the master `io`), who asked for nothing. What a wanderer's request asks after an await passes its `chi`; the rest is the world's.
   */
  payerNow(): string {
    return this.manyPlayers() && !this.mirror && !this.acting ? COMUNE : this.wanderer().id;
  }

  private asWanderer<T>(id: string, fn: () => T): T {
    const w = this.wanderersById.get(id);
    if (!w || w.entity === this.wandererEntity) return fn();
    if (!this.ecs.alive.has(w.entity)) {
      // Never someone else in their place: they come back with what was saved of them.
      this.wanderersById.delete(id);
      this.addWanderer(id, w.name);
      return this.asWanderer(id, fn);
    }
    const was = this.wandererEntity;
    const holder = this.carpetHolder;
    this.wandererEntity = w.entity;
    this.holdCarpet(id);
    try {
      return fn();
    } finally {
      this.holdCarpet(holder);
      this.wandererEntity = was;
    }
  }

  /** The carpet entity takes the offset of this wanderer's carpet, and the one it held goes back to its owner. */
  private holdCarpet(id: string): void {
    if (id === this.carpetHolder) return;
    const c = this.carpet();
    const from = this.wanderersById.get(this.carpetHolder);
    const to = this.wanderersById.get(id);
    if (c && from) from.tappeto = { ox: c.ox, oy: c.oy };
    if (c && to?.tappeto) Object.assign(c, to.tappeto);
    this.carpetHolder = id;
  }

  /**
   * Another wanderer in this world (T34; the server of T38 will add one per player): an entity of their own
   * beside the first, with the state saved for them, if any. Returns their entity.
   */
  addWanderer(id: string, nome?: string, anonimo?: boolean): Id | undefined {
    if (!validWandererId(id)) return undefined;
    const known = this.wanderersById.get(id);
    if (known && this.ecs.alive.has(known.entity)) return known.entity;
    const p = this.wandererPos() ?? { x: 0, y: 0 };
    const entity = this.spawnWanderer(p.x + 1, p.y);
    let saved = readWandererState(this.files, id);
    // Where they were when the world's process died (T650), newer than the last save: given back once.
    const kept = this.placesKept.get(id);
    if (kept) {
      this.placesKept.delete(id);
      saved = { ...(saved ?? {}), pos: { ...kept } };
    }
    const isAnon = anonimo !== undefined ? !!anonimo : !!saved?.anonymous;
    // Their carpet starts where the carpet of the one acting is: they appear beside them.
    this.wanderersById.set(id, { id, name: String(nome ?? saved?.name ?? '').trim().slice(0, 40) || WANDERER_NAME, entity, tappeto: { ...this.offset() }, anonymous: isAnon });
    if (saved?.anonymous && anonimo === false) {
      delete saved.anonymous;
      this.setAnonymous(id, false);
    }
    // The profile they had (T44a), checked again: the world may have someone of that name by now.
    if (saved?.profile) this.setProfile(id, nome ? { ...saved.profile, nome } : saved.profile);
    else this.dressWanderer(id);
    if (saved) this.as(id, () => this.applyWandererState(saved));
    return entity;
  }

  /**
   * A wanderer's look (T39, T44a): the seed and the cloak of their profile, or, for those who chose none, a seed and a
   * colour of their id: those who meet tell each other apart.
   */
  private dressWanderer(id: string): void {
    const w = this.wanderersById.get(id);
    const form: FormComp | undefined = w && this.ecs.get(w.entity, 'form');
    if (!w || !form) return;
    const pr = w.profilo;
    const seed = pr?.seed ?? (id !== SOLO ? this.forms.seedFor(form.model, `viandante:${id}`) : form.seed);
    const tint = pr?.tint ?? wandererColor(id) ?? form.tint;
    Object.assign(form, { seed, tint });
    if (!tint) delete form.tint;
  }

  /** The names a wanderer's must not be like (T44a): the people of the world, and every other wanderer, here or saved. */
  private namesTaken(id: string): string[] {
    const out = readPeople(this.files).people.map((p) => p.name);
    for (const w of [...wanderersIn(this.files), ...this.wanderersById.values()]) if (w.id !== id) out.push(w.name);
    return out;
  }

  /** A wanderer's profile (T44a), if they chose one. */
  profileOf(id: string): Profile | undefined {
    const pr = this.wanderersById.get(id)?.profilo;
    return pr ? { ...pr } : undefined;
  }

  /**
   * A wanderer chooses who they are (T44a): the profile is repaired (`repairProfile`: the name unlike everyone else's, seed
   * and colour within the limits), it becomes their name and their look, and it is saved with them.
   */
  setProfile(id: string, raw: unknown): ProfileRepair | undefined {
    const w = this.wanderersById.get(id);
    if (!w) return undefined;
    const model: string = this.ecs.get(w.entity, 'form')?.model ?? 'viandante';
    const r = repairProfile(raw, id, this.namesTaken(id), this.forms.seedsOf(model));
    w.profilo = r.profilo;
    w.name = r.profilo.name;
    this.dressWanderer(id);
    return r;
  }

  /**
   * A profile chosen outside the world (the site, T102): to the wanderer if they are here, otherwise repaired the same way
   * and written in their saved state, which they wear when they come in (a saved profile wins over the one a client brings).
   */
  keepProfile(id: string, raw: unknown): ProfileRepair | undefined {
    if (!validWandererId(id)) return undefined;
    if (this.wanderersById.has(id)) return this.setProfile(id, raw);
    if (this.mirror) return undefined;
    const r = repairProfile(raw, id, this.namesTaken(id), this.forms.seedsOf('viandante'));
    const file = playerFile(id);
    const saved: WandererState = readWandererState(this.files, id) ?? {};
    saved.profile = r.profilo;
    saved.name = r.profilo.name;
    const text = JSON.stringify(saved, null, 1) + '\n';
    this.files[file] = text;
    this.repo.write(file, text);
    return r;
  }

  /**
   * Where every wanderer of this world stands, as the state of play saves it (T650): the world's process tells the server at every beat, so
   * that a world started again after a death (the watcher's SIGKILL, ADR-0110) does not put them back where the last save had them.
   */
  wandererPlaces(): Record<string, WandererPlace> {
    const out: Record<string, WandererPlace> = {};
    for (const w of this.wanderersById.values()) {
      const at = this.as(w.id, () => this.placeToSave());
      if (Number.isFinite(at.x) && Number.isFinite(at.y)) out[w.id] = at;
    }
    return out;
  }

  /**
   * The places a world that died told the server (T650, `wandererPlaces`): who comes in again stands there rather than where the last save had
   * them, once. Only valid ids and finite numbers (`readPlaces`); what comes in is checked as a saved state is (`applyWandererState`).
   */
  keepPlaces(raw: unknown): void {
    for (const [id, p] of Object.entries(readPlaces(raw))) this.placesKept.set(id, p);
  }

  private placesKept = new Map<string, WandererPlace>();

  /** Where the wanderer acting now is saved: in the studio, the last place of the world (T650: one rule for the save and the beat). */
  private placeToSave(): WandererPlace {
    const at = this.corona.isInterior(this.wandererPos().x) ? this.lastWorld : this.wandererCarpet();
    return { x: Math.round(at.x * 1000) / 1000, y: Math.round(at.y * 1000) / 1000 };
  }

  /**
   * A wanderer leaves this world (T38: their client went away): what they carry is saved with the state of play,
   * their entity goes. `io` stays, it is the one every universe has.
   */
  removeWanderer(id: string): boolean {
    const w = this.wanderersById.get(id);
    if (!w || id === SOLO) return false;
    this.saveState();
    this.ecs.destroy(w.entity);
    this.wanderersById.delete(id);
    this.remote.delete(id);
    this.heldKeys.delete(id);
    return true;
  }

  /** Whether a session's client moves this wanderer (T38): the kernel then neither walks nor carries them, it checks their steps. */
  setRemote(id: string, on: boolean): void {
    if (on && this.wanderersById.has(id)) this.remote.add(id);
    else this.remote.delete(id);
  }

  /** A wanderer's entity and where they are in the world (carpet space), if they are in it. */
  /**
   * Whether a wanderer is in the world the others see: inside the circle, on their carpet. The master in the corona
   * or in the studio is not (T42a): for the others their body disappears until they walk back.
   */
  inWorld(id: string): boolean {
    const w = this.wanderersById.get(id);
    if (!w || !this.ecs.alive.has(w.entity) || this.offCarpet.has(w.entity)) return false;
    const p = this.ecs.get(w.entity, 'pos');
    return !!p && !this.corona.isInterior(p.x) && Math.hypot(p.x, p.y) < this.config.circleRadius;
  }

  wandererAt(id: string): { entity: Id; x: number; y: number; facing: string } | undefined {
    const w = this.wanderersById.get(id);
    if (!w || !this.ecs.alive.has(w.entity)) return undefined;
    return this.as(id, () => ({ entity: w.entity, ...this.wandererCarpet(), facing: String(this.wandererComp()?.facing ?? 'down') }));
  }

  /** How far a wanderer may walk in a second: their speed and states, on the fastest terrain around them. */
  paceOf(id: string): number {
    return this.as(id, () => {
      const pl: any = this.wandererComp();
      const { x, y } = this.wandererCarpet();
      let terrain = 1;
      // Swimming (T438): where all that is crossed around is water, the fastest swimming pace of it; at the shore the walk's.
      let swum = 0, walked = false;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const t = this.tileAt(Math.floor(x) + dx, Math.floor(y) + dy);
          const def = t ? this.palette[t] : undefined;
          const cross = crossingOf(def);
          if (cross === 'swim') swum = Math.max(swum, terrainPhysics(def).pace);
          else if (cross === 'walk') walked = true;
          terrain = Math.max(terrain, (cross !== 'swim' && t && Number(def?.speed)) || 1);
        }
      // On a vehicle's deck (T442) one walks, whatever water is under it.
      if (swum && !walked && this.aboard() === undefined) terrain = swum;
      const speed = Math.max(0, Math.min(60, Number(pl?.speed) || 0));
      const passo = Math.max(0.2, Math.min(4, Number(pl?.step) || 1));
      return speed * passo * Math.min(4, terrain);
    });
  }

  /**
   * The step a client claims for its wanderer (T38, rule 10): from where they are toward `to` (carpet space), at
   * most `max` tiles, through the collision of the walk (`core.movement`: axis by axis, a box of the body's
   * radius, and whoever the world grew around may always get out). Their carpet carries them there; where they
   * end up is returned.
   */
  stepWanderer(id: string, to: { x: number; y: number }, max: number): { x: number; y: number } | undefined {
    if (!this.wanderersById.has(id) || this.dying.has(id)) return undefined;
    return this.as(id, () => {
      const here = this.wandererCarpet();
      let { x, y } = here;
      let dx = Number(to?.x) - x;
      let dy = Number(to?.y) - y;
      const d = Math.hypot(dx, dy);
      if (!Number.isFinite(d) || d < 1e-6) return here;
      const k = d > max ? Math.max(0, max) / d : 1;
      dx *= k;
      dy *= k;
      const r = Number(this.ecs.get(this.wandererEntity, 'body')?.r) || 0.3;
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.1));
      // The floor they walk on goes with them (T53b): up a stair, on the floor above. Under the surface (T481) the dive keeps the feet's height.
      let z = this.wandererPos().z;
      const under = this.ecs.has(this.wandererEntity, 'dive');
      for (let i = 0; i < n; i++) {
        // The wanderer's body (T438): in the water one swims, not in the deep one too loaded; never on the water as on ground.
        const stuck = !this.bodyFree(x, y, r, z);
        if (stuck || this.bodyFree(x + dx / n, y, r, z)) x += dx / n;
        if (stuck || this.bodyFree(x, y + dy / n, r, z)) y += dy / n;
        if (!under) z = this.floorAt(x, y, z);
      }
      const pl = this.wandererComp();
      if (pl && (Math.abs(dx) > 1e-6 || Math.abs(dy) > 1e-6)) pl.facing = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      // The wanderer stays where they are on their circle: the carpet under them moves.
      const c = this.carpet();
      const p = this.wandererPos();
      if (c) Object.assign(c, { ox: x - p.x, oy: y - p.y });
      p.z = z;
      return { x, y };
    });
  }

  wandererComp(): { speed: number; facing: string; load: number } {
    return this.ecs.get(this.wandererEntity, 'player');
  }

  /** The rune hand (ordered tokens to inscribe). */
  phrase(): { tokens: string[]; sel: number } {
    return this.ecs.get(this.wandererEntity, 'hand');
  }

  inventory(): Inventory {
    return this.ecs.get(this.wandererEntity, 'inventory');
  }

  needs(): Needs | undefined {
    return this.ecs.get(this.wandererEntity, 'needs');
  }

  /** Player position on the carpet (where the simulation thinks you are). */
  wandererCarpet(): { x: number; y: number } {
    const p = this.wandererPos();
    const { ox, oy } = this.offset();
    return { x: p.x + ox, y: p.y + oy };
  }

  /**
   * The one place that decides whether the corona is drawn (T226, ADR-0124): only for whoever stands out of the circle
   * or in the studio, and never while following a player. Inside the circle nothing of it is drawn or hovered for anybody,
   * with any camera: the simulation simply continues.
   */
  coronaRevealed(): boolean {
    const p = this.wandererPos();
    return !!p && !this.watched() && coronaShown(p.x, p.y, this.config.circleRadius);
  }

  /** Whether the ring should be ready, still out of sight (T226): the wanderer is getting near the edge. */
  coronaNear(): boolean {
    const p = this.wandererPos();
    return !!p && !this.watched() && coronaNearby(p.x, p.y, this.config.circleRadius);
  }

  log(source: string, message: string): void {
    const e = { time: Date.now(), source, message };
    this.logs.push(e);
    if (this.logs.length > 500) this.logs.shift();
    this.bus.emit('log', e);
  }

  message(text: string, tone: 'info' | 'warn' | 'good' = 'info'): void {
    this.bus.emit('ui:message', { text, tone });
  }

  speak(id: Id, text: string): void {
    if (!this.ecs.alive.has(id)) return;
    this.bubbles.set(id, { text: text.slice(0, 140), until: this.time + 4 + text.length / 25 });
  }

  /**
   * Placeable world modules (people, animals, furniture, things), for the Cartographer. Not a vehicle (T439): a place would put a boat on its
   * ground; who makes them is Lua, and the ports (T443). What the wind carries (T551) only in a world with wind: elsewhere it would lie still.
   */
  catalog(): CatalogEntry[] {
    const windy = !!this.windId();
    return [...this.modules.values()]
      .filter((m) => m.manifest.kind === 'entity' && m.manifest.id !== WRECK && !this.vehicleSpecFor(m.manifest) && (windy || !(driftOf(m.manifest) > 0)))
      .map((m) => ({ id: m.manifest.id, name: m.manifest.name, kind: m.manifest.persona ? 'npc' : m.manifest.container ? 'furniture' : ladderOf(m.manifest) ? 'ladder' : 'object', tiles: m.manifest.spawn?.tiles ?? [], context: m.manifest.context ?? m.manifest.description ?? '' }));
  }

  /**
   * The catalogue of a place's plan (T487, ADR-0244): the placeable modules and, kind `vehicle`, the vehicles of the Council that can move in
   * this place (its draft has room where their hull floats or rolls, `vehicleSpot`), while the world has fewer than it keeps; never the seed's
   * capsule, which the landings have (T448). One a place, and the kernel puts it where it moves.
   */
  catalogFor(ch: Pick<Chunk, 'cx' | 'cy' | 'draft'>): CatalogEntry[] {
    const out = this.catalog();
    if (this.vehicleCount() >= MAX_VEHICLES) return out;
    for (const m of this.modules.values()) {
      // The Council's (a module it forged says its origin): what is written by hand, and the seed's capsule, the plans do not place.
      const spec = m.manifest.id === CAPSULE || !COUNCIL_ORIGINS.has(m.manifest.origin ?? '') ? undefined : this.vehicleSpecFor(m.manifest);
      if (!spec || !this.vehicleSpotIn(ch, m.manifest, spec, undefined, ch.draft)) continue;
      const on = spec.medium === 'water' ? "si guida sull'acqua" : spec.medium === 'land' ? 'si guida su terra' : 'si guida nel vuoto';
      out.push({ id: m.manifest.id, name: m.manifest.name, kind: 'vehicle', tiles: [], context: `${m.manifest.context ?? m.manifest.description ?? ''} (${on})` });
    }
    return out;
  }

  itemInfo(id: string): ItemInfo {
    const d = this.content.get(id);
    return {
      id,
      name: d?.name ?? id,
      description: d?.description ?? 'Qualcosa che non esiste più nel codice del mondo.',
      glyph: d?.glyph ?? '?',
      color: d?.color ?? '#888',
      category: d?.category ?? 'misc',
      spec: specOf(d) ?? DEFAULT_ITEM,
      effects: d?.effects,
      tags: d?.tags ?? [],
    };
  }

  private itemSpec = (id: string): ItemSpec | undefined => specOf(this.content.get(id));

  /** Name of an entity as the player knows it: an individual's name, or its kind. */
  nameOf(id: Id): string {
    const identity: Identity | undefined = this.ecs.get(id, 'identity');
    if (identity) return identity.name;
    const pk = this.ecs.get(id, 'pickup');
    if (pk) return this.itemInfo(pk.item).name;
    // A piece of an interior no module wears (T514): its name in the library.
    return this.modules.get(this.ecs.get(id, 'module')?.id)?.manifest.name ?? this.ecs.get(id, 'fitted')?.name ?? 'qualcosa';
  }

  // --- Universe loading & hot reload ----------------------------------------------------------

  /** What makes chunks different: codes, solidity, layers, layouts (not textures or sprites). */
  /**
   * Which world a cached place belongs to. Only a new genesis (a new bible) makes places obsolete:
   * new environments, tiles or regions must not regenerate what was already explored.
   */
  private worldSignature(): string {
    return hex(hashStr(readBible(this.files)?.title ?? ''));
  }

  /**
   * Loads a set of universe files. Without reset this is a hot reload: only changed modules are
   * recompiled, the ECS world is untouched and the next tick runs the new logic.
   */
  applyFiles(files: FileMap, opts: { reset?: boolean } = {}): void {
    const read = readConfig(files);
    const { error } = read;
    // A copy: without a universe.json this is the shared default, and what the kernel keeps goes into it.
    const config = { ...read.config };
    if (error) this.faults.raise('universe:config', error);
    else this.faults.clear('universe:config');
    // A universe of another contract does not open as if it were ours (T260): the world stands, nothing of it is committed.
    const version = error ? { ok: true } : checkKernelVersion(config.kernel, KERNEL_VERSION, config.kernels);
    if (!version.ok) {
      if (!this.faults.has('universe:kernel')) this.message(`Questo universo non è di questo kernel: ${version.motivo}. Si legge soltanto: niente si salva.`, 'warn');
      this.faults.raise('universe:kernel', `${READ_ONLY_WORDS} — ${version.motivo}`);
    } else this.faults.clear('universe:kernel');
    this.keepGame(config, files);
    this.keepSettings(config, files);
    const radiusChanged = !this.config || this.config.circleRadius !== config.circleRadius;
    const sizeChanged = !this.config || this.config.chunkSize !== config.chunkSize || this.config.seed !== config.seed;
    this.config = config;
    this.automata.configure(config.nature.automata ?? []);
    if (this.ai?.textModel !== undefined && config.ai.textModel) this.ai.textModel = config.ai.textModel;
    this.forms.load(files);
    if (radiusChanged) this.corona = new Corona(config.circleRadius);

    if (opts.reset) {
      this.automata.reset();
      this.stores.load(files);
      this.npc.reset(files);
      this.sandbox.reset();
      this.loaded.clear();
      this.lines.clear();
      this.runesDirty = true;
    }

    const { modules, errors } = discoverModules(files, this.validator);
    this.faults.clearPrefix('manifest:');
    for (const e of errors) this.faults.raise(`manifest:${e.path}`, e.message);

    const ids = new Set(modules.map((m) => m.manifest.id));
    for (const id of this.loaded.keys()) {
      if (ids.has(id)) continue;
      this.sandbox.unloadModule(id);
      this.faults.clearPrefix(`module:${id}:`);
      this.loaded.delete(id);
      this.log('kernel', `modulo rimosso: ${id}`);
    }

    const changed = new Set<string>();
    for (const m of modules) {
      const id = m.manifest.id;
      const src = m.logicPath ? files[m.logicPath] : undefined;
      const sig = `${files[m.manifestPath]}\0${src ?? ''}`;
      if (this.loaded.get(id) === sig) continue;
      changed.add(id);
      this.loaded.set(id, sig);
      this.faults.clearPrefix(`module:${id}:`);
      if (src === undefined) {
        this.sandbox.unloadModule(id);
        continue;
      }
      const err = this.sandbox.loadModule(id, src, m.logicPath);
      if (err) this.faults.raise(`module:${id}:load`, err);
      if (!opts.reset) this.log('kernel', `ricaricato a caldo: ${id}${err ? ' (con errori)' : ''}`);
    }

    const before = this.palette && this.files ? this.worldSignature() : '';
    this.files = files;
    this.modules = new Map(modules.map((m) => [m.manifest.id, m]));
    this.systems = modules.filter((m) => m.manifest.kind === 'system').sort((a, b) => (a.manifest.order ?? 50) - (b.manifest.order ?? 50));
    this.terrain = modules.find((m) => m.manifest.kind === 'generator');
    this.palette = this.paletteOf(this.terrain?.manifest.tiles);
    this.strata = strataPalette(this.terrain?.manifest.strata);
    this.fragments = modules.flatMap((m) => m.manifest.fragments ?? []);
    this.content.rebuild(modules);

    this.ensureCoreEntities(opts.reset ?? false);
    for (const id of this.ecs.query('module', 'glyph')) {
      const modId = this.ecs.get(id, 'module').id;
      const app = this.modules.get(modId)?.manifest.appearance;
      if (app && changed.has(modId)) this.ecs.set(id, 'glyph', this.glyphOf(app));
    }

    if (sizeChanged || (before && before !== this.worldSignature())) this.clearChunks();
    else if (!this.terrain || changed.has(this.terrain.manifest.id) || opts.reset) for (const ch of this.chunks.values()) if (ch.stage === 'draft') this.regenerateDraft(ch);

    this.corona.build(files, this.exhibits(files), this.terrainExhibits(), this.layoutExhibits(), this.systems.map((m) => ({ id: m.manifest.id, name: m.manifest.name || m.manifest.id })));
    this.rulesOffset = this.corona.rulesOffset;
    this.placeCampus();
    // A broken card whose program is gone or written anew is not broken any more (T296): taken away, or mended by hand; it is tried again.
    this.forgetMended();
    // Entities that wait for a model of their own wear it as soon as the library has it (and it is not a card isolated here, T296).
    for (const id of this.ecs.query('form')) {
      const fc: FormComp = this.ecs.get(id, 'form');
      if (!fc.wanted || !this.forms.usable(fc.wanted)) continue;
      // A vehicle waits for a model of its class (T573), not the house the library still has under its id.
      if (!this.wears(this.modules.get(this.ecs.get(id, 'module')?.id ?? '')?.manifest, fc.wanted)) continue;
      fc.model = fc.wanted;
      // A structure of the world worn again (T495) has the seed of its place, the rest their own.
      const placed = this.ecs.get(id, 'structure') as { model?: string; seed?: number; cellar?: number } | undefined;
      fc.seed = placed?.seed !== undefined && placed.model === fc.wanted ? placed.seed : this.forms.seedFor(fc.wanted, this.ecs.get(id, 'origin')?.key ?? String(id));
      // A structure with a cellar remembers the stratum under its lot (T479, ADR-0253) for per-stratum interiors.
      if (!fc.stratum) {
        const cellarTiles = placed?.cellar ?? cellarOf(this.forms.info(fc.model), this.files[`models/${fc.model}.xml`]);
        const p = cellarTiles > 0 ? this.ecs.get(id, 'pos') : undefined;
        const stratum = p ? this.cellarStratumAt(p.x, p.y, cellarTiles) : undefined;
        if (stratum) fc.stratum = stratum;
      }
      delete fc.wanted;
      this.instanceFeet.delete(id);
    }
    this.archive.reset();
    this.bus.emit('universe:reloaded', { changed: [...changed] });
  }

  /**
   * Whether a module may wear a model of the library (T573): a vehicle of the Council only one of the class of its medium (`vehicleWears`: on
   * the water a vessel, whose hull the Sculptor checked; never a building one enters), everything else, and what is written by hand, what its
   * manifest names (as the repair, which leaves it as it is).
   */
  wears(man: Manifest | undefined, model: string): boolean {
    const ride = vehicleSpecOf(man?.vehicle)?.medium;
    return !ride || !COUNCIL_ORIGINS.has(String(man?.origin)) || vehicleWears(ride, this.forms.info(model)?.class);
  }

  /**
   * The look of a module's instance: its program (or the generic one of its class), a seed for who it is
   * (instances of a kind differ, a few seeds per kind), the way it faces.
   */
  private formFor(man: Manifest | undefined, who: string): FormComp {
    const app = man?.appearance;
    const ride = man && COUNCIL_ORIGINS.has(String(man.origin)) ? vehicleSpecOf(man.vehicle)?.medium : undefined;
    const said = app?.class ?? (man?.kind === 'player' ? 'person' : man ? guessClass(`${man.name} ${man.description ?? ''} ${app?.look ?? ''}`, man.persona ? 'figure' : undefined).id : 'object');
    // A vehicle wears only a model of its class (T573): the generic of its class until the Sculptor makes its own anew.
    const classe = ride ? vehicleClassFor(ride, said) : said;
    const model = app?.model && !this.wears(man, app.model) ? this.forms.resolve(undefined, classe) : this.forms.resolve(app?.model, classe);
    return { model, seed: this.forms.seedFor(model, who), yaw: man?.persona || man?.kind === 'player' ? 0 : (hashStr(who) % 628) / 100, ...(app?.model && app.model !== model ? { wanted: app.model, classe } : {}) };
  }

  /**
   * The look of an item: its own model, or the generic entity in its colour. A thing of the world carried (T292) looks as its
   * module makes it, with `seed` the one it had standing (its slot says it), else one for its module.
   */
  itemLook(item: string, seed?: number): FormComp {
    const module = thingModule(item);
    const man = module !== undefined ? this.modules.get(module)?.manifest : undefined;
    if (man) {
      const look = this.formFor(man, item);
      return { ...look, yaw: 0, ...(typeof seed === 'number' && Number.isInteger(seed) ? { seed } : {}) };
    }
    const d = this.content.get(item);
    const model = this.forms.resolve(d?.model, 'object');
    // An item that says no colour has one of its own all the same (T430): the star of what has no model is in it.
    const tint = d?.color || (d ? `hsl(${hashStr(item) % 360}, 55%, 58%)` : undefined);
    return { model, seed: 1, yaw: 0, tint,...(d?.model && d.model !== model ? { wanted: d.model, classe: 'object' } : {}) };
  }

  /** The actions of an entity's model that would change it now (open when closed, close when open). */
  modelActions(id: Id): Array<{ name: string; label: string }> {
    // A piece of an interior (T514) is voxels of its building: an action on its own model would change nothing one sees.
    if (this.ecs.has(id, 'fitted')) return [];
    const fc: FormComp | undefined = this.ecs.get(id, 'form');
    const f = fc && this.forms.ready(fc.model, fc.seed, fc.tint, fc.stratum);
    if (!fc || !f?.result?.actions.length) return [];
    const m = this.forms.compiled(fc.model);
    const now = instanceGrid(this.forms, f, fc.done ?? [], fc.out);
    const out: Array<{ name: string; label: string }> = [];
    for (const a of f.result.actions) {
      const after = instanceGrid(this.forms, f, [...(fc.done ?? []), a.name], fc.out);
      if (m && after.cells.some((c, i) => c !== now.cells[i])) out.push({ name: a.name, label: a.label ?? a.name });
    }
    return out;
  }

  /** Does an action of an entity's model: the rule runs on its voxels (the door opens), and it is remembered. */
  doModelAction(id: Id, name: string): boolean {
    const fc: FormComp | undefined = this.ecs.get(id, 'form');
    if (!fc || !this.modelActions(id).some((a) => a.name === name)) return false;
    const f = this.forms.ready(fc.model, fc.seed, fc.tint, fc.stratum)!;
    const done = [...(fc.done ?? []), name];
    // Back to how it was made: nothing to remember. A long history keeps its last steps. Its pieces taken away (T514) stay away.
    const base = fc.out?.length ? instanceGrid(this.forms, f, [], fc.out).cells : f.result!.grid.cells;
    const g = instanceGrid(this.forms, f, done, fc.out);
    fc.done = g.cells.every((c, i) => c === base[i]) ? [] : done.slice(-32);
    const origin = this.ecs.get(id, 'origin')?.key;
    if (origin) this.savedForms.set(origin, [...fc.done]);
    this.instanceFeet.delete(id);
    this.bus.emit('form:changed', { id });
    return true;
  }

  /**
   * The model whose shape an action may change: an entity's own program in the library (not the generic one
   * of a class, which many kinds share), and not a figure (people and animals change by other means).
   */
  shapeModel(id: Id): string | undefined {
    if (this.ecs.has(id, 'fitted')) return undefined;
    const fc: FormComp | undefined = this.ecs.get(id, 'form');
    if (!fc || GENERIC.has(fc.model) || !this.forms.info(fc.model) || this.modules.get(this.ecs.get(id, 'module')?.id)?.manifest.persona) return undefined;
    return categoryOf(this.forms.classOf(fc.model)) === 'figure' ? undefined : fc.model;
  }

  /**
   * An action that changes an entity's shape becomes a rule of its model (ADR-0044): the Sculptor writes an
   * `<action>`, the kernel tries it on the model (it finishes, changes something, does not empty it), the
   * program enters the library with it (commit) and every entity of the kind has it in its menu. This one
   * does it now. Returns the action's name, or undefined (then only the effects happen).
   */
  async learnShape(id: Id, label: string, text: string, change: string): Promise<string | undefined> {
    const model = this.shapeModel(id);
    const xml = model && this.files[`models/${model}.xml`];
    if (!model || !xml) return undefined;
    const cls = this.forms.classOf(model);
    const taken = new Set(this.forms.compiled(model)?.actions.map((a) => a.name) ?? []);
    let name = slug(label);
    for (let i = 2; taken.has(name); i++) name = `${slug(label)}-${i}`;
    const nome = this.forms.info(model)?.name ?? this.nameOf(id);
    this.council.say('narrator', 'propone', `«${text}» cambia ${nome}: ${change}`, 'sculptor', 'model.action');
    // Its size says whose trade the model is (T468): the action reads that trade's section.
    const taglia = sizeOf(this.forms.info(model)?.size)?.id;
    let r;
    try {
      r = await sculptAction(this.council, { nome, xml, classe: cls.id, azione: name, etichetta: label, testo: text, cambia: change, ...(taglia ? { taglia } : {}) }, this.sculptors()[categoryOf(cls)]);
    } catch (e) {
      this.council.say('sculptor', 'errore', `azione «${label}»: ${(e as Error).message}`, undefined, 'model.action');
      return undefined;
    }
    if (!r || !this.addModel(model, r.xml, this.forms.info(model) ?? { class: cls.id }, `azione imparata: ${label} (${model})`)) return undefined;
    // The program changed (a new form is on its way): this instance remembers what was done to it.
    const fc: FormComp | undefined = this.ecs.get(id, 'form');
    if (fc) {
      fc.done = [...(fc.done ?? []), name].slice(-32);
      const origin = this.ecs.get(id, 'origin')?.key;
      if (origin) this.savedForms.set(origin, [...fc.done]);
      this.instanceFeet.delete(id);
      this.bus.emit('form:changed', { id });
    }
    return name;
  }

  /** Where a solid entity blocks and what one stands on in it: its model's, or the changed ones of this instance. */
  private groundOf(id: Id, fc: FormComp, f: Form): Ground & { foot: Uint8Array } {
    // A building that rises (T245e): what a body meets is the grid of its stage, without the site around it.
    const st = this.ecs.get(id, 'structure')?.stage;
    const staged = typeof st === 'number' && Number.isFinite(st) && st < 1;
    // The pieces of its interior taken away (T514) leave it as an action does: a grid of its own.
    const gone = staged ? undefined : fc.out;
    if (!fc.done?.length && !gone?.length && !staged) return { foot: f.foot!, floor: f.floor!, block: f.block!, levels: f.levels!, hole: f.hole };
    const key = `${f.key}|${fc.done?.join(',') ?? ''}|${staged ? st : ''}|${gone?.join(',') ?? ''}`;
    const c = this.instanceFeet.get(id);
    if (c?.key === key) return c;
    const r = f.result!;
    const acted = fc.done?.length || gone?.length ? instanceGrid(this.forms, f, fc.done ?? [], gone) : r.grid;
    const g = staged ? stageGrid(acted, r.palette, st, { base: f.base }).grid : acted;
    // A cellar that held stays one (T52b); its hole as the actions left it. Under way there is no cellar yet.
    const cellar = f.hole && !staged;
    const ground = cellar ? bodyGround(g, r.palette, f.vpt, f.base, holesOf(g, r.palette, f.base)) : bodyGround(g, r.palette, f.vpt, f.base);
    const out = { key, foot: bodyFoot(g, r.palette, f.vpt, f.base), floor: ground.floor, block: ground.block, levels: ground.levels, hole: cellar ? ground.hole : undefined };
    this.instanceFeet.set(id, out);
    return out;
  }

  /**
   * Carpet-space box (half-size r) blocked by the voxels of a solid entity (T53a): something at body height over
   * a column under it, or a rise of more than a step between two columns under it. A stair is a ramp. With the
   * height of the feet (`z`, tiles) the floors are those nearest to it (T53b): one walks under the floor above,
   * and on it; without, the ground storey.
   */
  private formBlocks(x: number, y: number, r: number, z?: number): boolean {
    // The box in the model's own frame (exact for quarter turns, a little larger otherwise). A model wholly under the
    // feet (a sign on the ground under the floor above, T70; its voxels, not its box: a chest in a cellar under its stair, T417) does not
    // stop who walks over it; nor one wholly over the head (T417: a chest on the floor over a cellar, for who walks in the cellar).
    const under = this.formsUnder(x, y, r);
    return under.some(({ s, box }) => {
      const at = this.levelIn(s, z);
      const beside = under.length > 1 ? (vx: number, vy: number) => this.floorBeside(s, vx, vy, z, under) : undefined;
      return at <= this.topOf(s.levels) + stepOf(s.form.vpt) && at + Math.ceil(0.7 * s.form.vpt) > 0 && rampBlocks(s.form, s, ...box, at, beside);
    });
  }

  /**
   * The floor (voxels up the grid of `s`) of a voxel column just out of `s` where another of the forms under a body has its column dug (T635:
   * the sewer of a complex goes on into the underpass beside it, and the earth of the place is not there): the floor nearest the feet there.
   * Undefined where no such form is (the place's earth, as before).
   */
  private floorBeside(s: SolidForm, vx: number, vy: number, z: number | undefined, others: ReadonlyArray<{ s: SolidForm }>): number | undefined {
    const g = s.form.result!.grid;
    const [dx, dy] = toLocal((vx + 0.5 - g.X / 2) / s.form.vpt, (vy + 0.5 - g.Y / 2) / s.form.vpt, -s.yaw);
    const wx = s.x + dx, wy = s.y + dy;
    for (const { s: o } of others) {
      if (o === s || !o.hole) continue;
      const og = o.form.result!.grid;
      const [lx, lz] = toLocal(wx - o.x, wy - o.y, o.yaw);
      const ox = Math.floor(lx * o.form.vpt + og.X / 2), oy = Math.floor(lz * o.form.vpt + og.Y / 2);
      if (ox < 0 || oy < 0 || ox >= og.X || oy >= og.Y) continue;
      const i = ox + oy * og.X;
      if (!o.hole[i]) continue;
      const f = o.levels.z[levelAt(o.levels, i, this.levelIn(o, z))];
      return (this.standOf(o) + (f - o.form.base) / o.form.vpt - this.standOf(s)) * s.form.vpt + s.form.base;
    }
    return undefined;
  }

  /** The highest floor of a model (voxels up its grid), its top: kept per form's floors, which change only with the form (T417). */
  private tops = new WeakMap<Ground['levels'], number>();
  private topOf(levels: Ground['levels']): number {
    let top = this.tops.get(levels);
    if (top === undefined) {
      top = 0;
      for (let l = 0; l < levels.z.length; l++) if (levels.z[l] > top) top = levels.z[l];
      this.tops.set(levels, top);
    }
    return top;
  }

  private glyphOf(app: NonNullable<Manifest['appearance']>) {
    return { ch: app.glyph, color: app.color };
  }

  private ensureCoreEntities(reset: boolean): void {
    const wandererModule = [...this.modules.values()].find((m) => m.manifest.kind === 'player');
    const defaults: Record<string, any> = clone(wandererModule?.manifest.components ?? FALLBACK_PLAYER);
    for (const [k, v] of Object.entries(FALLBACK_PLAYER)) if (!defaults[k]) defaults[k] = clone(v);
    if (!defaults.inventory) defaults.inventory = newInventory();
    const app = wandererModule?.manifest.appearance ?? { glyph: '@', color: '#ffffff' };
    const glyph = this.glyphOf(app);

    if (!this.wandererEntity || !this.ecs.alive.has(this.wandererEntity)) {
      this.wandererEntity = this.spawnWanderer(0, 0);
      this.wanderersById.set(SOLO, { id: SOLO, name: this.wanderersById.get(SOLO)?.name ?? WANDERER_NAME, entity: this.wandererEntity });
    } else {
      this.ecs.set(this.wandererEntity, 'glyph', glyph);
      this.ecs.set(this.wandererEntity, 'form', this.formFor(wandererModule?.manifest, 'viandante'));
      // The look a profile chose stays (T44a).
      const me = [...this.wanderersById.values()].find((w) => w.entity === this.wandererEntity);
      if (me?.profilo) this.dressWanderer(me.id);
      if (reset) this.resetComponents(this.wandererEntity, defaults, [...(wandererModule?.manifest.persist ?? []), 'inventory.slots', 'inventory.equipped']);
    }

    for (const m of this.modules.values()) {
      if (!m.manifest.singleton) continue;
      const existing = this.singletons.get(m.manifest.id);
      if (existing && this.ecs.alive.has(existing)) {
        if (reset) this.resetComponents(existing, clone(m.manifest.singleton), m.manifest.persist ?? []);
        else for (const [name, data] of Object.entries(m.manifest.singleton)) if (!this.ecs.has(existing, name)) this.ecs.set(existing, name, clone(data));
      } else {
        this.singletons.set(m.manifest.id, this.ecs.spawn({ ...clone(m.manifest.singleton), module: { id: m.manifest.id } }));
      }
    }
  }

  /** Restores components to manifest defaults, keeping the fields listed in `persist`. */
  private resetComponents(id: Id, defaults: Record<string, any>, persist: string[]): void {
    for (const [name, data] of Object.entries(defaults)) {
      const current = this.ecs.get(id, name);
      const next = clone(data);
      for (const p of persist) {
        const [c, field] = p.split('.');
        if (c === name && current && field in current) next[field] = current[field];
      }
      if (current && typeof current === 'object') {
        for (const k of Object.keys(current)) delete current[k];
        Object.assign(current, next);
      } else this.ecs.set(id, name, next);
    }
  }

  // --- Chunks: draft → plan (Cartographer) → layout (rules + guaranteed paths) → entities ----------

  private chunkKey(cx: number, cy: number): string {
    return `${cx},${cy}`;
  }

  private recordKey(ch: Chunk): string {
    return `${this.config.name}:${this.config.seed}:${this.worldSignature()}:${ch.key}`;
  }

/**
   * The palette of the world: the generator's terrains, the missing tile, and in a world of the void (T445, ADR-0233) the void, the kernel's
   * (`VOID_CODE`), whatever a terrain of the generator says of that code.
   */
  private paletteOf(tiles: Record<string, TerrainDef> | undefined): Record<string, TerrainDef> {
    // A terrain of before that says no cover takes the seed's its name says (T546, ADR-0275), among the covers the library has, unless the
    // master turned it off: in memory only, never written to the manifest.
    const covered = withCoverByName(tiles ?? {}, (m) => this.isCoverModel(m), this.terrain?.manifest.coverByName !== false);
    // A terrain of before whose name says a line (rails, a fence, a railing, a hedge, a pipe) is drawn as one with the seed's arm (T549,
    // ADR-0280), among the arms the library has: in memory only, as the cover.
    const own = withAlignByName(covered, (m) => this.isArmModel(m));
    return { '?': VOID_TERRAIN, ...own, ...(this.config.nature.geography === 'void' ? { [VOID_CODE]: voidTerrain(languageOf(this.files)) } : {}) };
  }

  /** Whether the library has a program of the class `arm` with this id (T549): an arm of a line. */
  isArmModel(model: string): boolean {
    return !!this.forms.info(model) && this.forms.classOf(model).id === 'arm';
  }

  /** Whether the library has a program of the class `cover` with this id (T546). */
  isCoverModel(model: string): boolean {
    return !!this.forms.info(model) && this.forms.classOf(model).id === 'cover';
  }

  /**
   * What the kernel's lattice makes of this world (T441, T445): the islands of an archipelago, the lands of the void; none on a continent.
   * A place of a planet (T449) has none: its land and its seas are its generator's. `cx` the place's column, or the band 0's if not said.
   */
  private lattice(cx?: number): Lattice | undefined {
    if (cx !== undefined && this.bandOf(cx) > 0) return undefined;
    const g = this.config.nature.geography;
    return g === 'archipelago' || g === 'void' ? g : undefined;
  }

  // --- The planets (T449, ADR-0236): far bands of the same plane ------------------------------------------------------------------

  /** The planets of this world (the nature's, only around the void). */
  planets(): NonNullable<WorldNature['planets']> {
    return this.config.nature.planets ?? [];
  }

  /** The band of a place's column: a planet's (1…), or 0, the orbit and every world without planets. */
  bandOf(cx: number): number {
    return bandOfPlace(cx, this.config.chunkSize, this.config.nature.planets?.length ?? 0);
  }

  /** The band of a point of the carpet. */
  bandAt(x: number): number {
    return bandOfTile(x, this.config.chunkSize, this.config.nature.planets?.length ?? 0);
  }

  /** The nature where a point of the carpet is: its planet's sky, day and gravity, or the world's (never with the planets). */
  natureAt(x: number): WorldNature {
    return natureOfBand(this.config.nature, this.bandAt(x));
  }

  /** The seed of a band's ground: the world's for the orbit, the planet's own. */
  private bandSeed(k: number): number {
    return k > 0 ? planetSeed(this.config.seed, k, this.planets()[k - 1]) : this.config.seed;
  }

  /** The band whose draft the generator is making now (T449): what `world.nature()` says during `generate_chunk`. */
  private draftBand?: number;

  /**
   * The marks the plan whose draft is being made lacks (T510, T541): without `climates`, `world.nature()` says none, all of them are drawn;
   * without `nature`, it says neither the true relief nor the archipelago, as the generator saw them before (a userdata it took for nothing).
   */
  private draftBefore: { climates?: boolean; nature?: boolean } = {};

  /**
   * The generator at a tile of a planet (T449: the levels of detail its globe is drawn with), in the planet's own coordinates: what its draft
   * has there, as `generate_chunk` of one tile, with the planet's seed; `?` where it fails. It neither counts nor raises anything (the draws
   * of the world stay the same, `seedLua` untouched) and is never a place: nothing is kept.
   */
  planetTile(k: number, x: number, y: number): string {
    if (!this.terrain || k < 1 || k > this.planets().length || !Number.isFinite(x) || !Number.isFinite(y)) return '?';
    const id = this.terrain.manifest.id;
    const was = this.draftBand;
    this.draftBand = k;
    this.sandbox.seed(hash32(this.bandSeed(k), Math.floor(x), Math.floor(y), 4049));
    const outer = this.luaModule;
    this.luaModule = id;
    let value: unknown;
    try {
      value = this.sandbox.run(id, 'generate_chunk', Math.floor(x), Math.floor(y), this.bandSeed(k), 1);
    } catch {
      value = undefined;
    } finally {
      this.luaModule = outer;
      this.draftBand = was;
    }
    const drawn = typeof value === 'string' && value.length === 1 ? value : '?';
    // A climate the planet does not admit (T510): what the kernel makes of it, whatever its generator says.
    const c = offClimate(natureOfBand(this.config.nature, k)).get(drawn) ?? drawn;
    return this.palette[c] ? c : this.palette[DRAFT_FALLBACK[c]] ? DRAFT_FALLBACK[c] : '?';
  }

  /** What identifies a planet's levels of detail (T449): the generator, the planet's seed, the palette's colours; another is computed again. */
  planetSignature(k: number): string {
    const src = this.terrain ? (this.files[`modules/${this.terrain.manifest.id}/logic.lua`] ?? '') : '';
    const colours = Object.entries(this.palette).map(([c, t]) => `${c}${t.color}${t.layer ?? ''}`).join('');
    return `${this.config.name}|${k}|${this.bandSeed(k)}|${hashStr(src)}|${hashStr(colours)}`;
  }

  /**
   * A place's draft. `plan`, the plan it has, if known: a plan of before the climates (T510, ADR-0261: it does not say `climates`) keeps the
   * draft it was laid on, every climate of the generator (the snow of a Far West born before stays where its places were planned on it);
   * a new place, or a plan that says them, has only the climates its world (or its planet) admits, and the kernel's floor on what is left.
   */
  private genDraft(cx: number, cy: number, plan?: Pick<ChunkPlan, 'climates' | 'nature'>): string {
    const S = this.config.chunkSize;
    const n = S * S;
    if (this.bench) return this.benchDraft(cx, cy);
    if (this.terrain) {
      const id = this.terrain.manifest.id;
      // A planet's place (T449): its generator around its own centre, with its own seed, under its own nature.
      const band = this.bandOf(cx);
      const before = !!plan && plan.climates !== true;
      const off = before ? undefined : offClimate(natureOfBand(this.config.nature, band));
      this.draftBand = band;
      this.draftBefore = { climates: before, nature: !!plan && plan.nature !== true };
      let got: { value: unknown; failed: boolean };
      try {
        got = this.runModule(id, 'generate_chunk', band ? planetLocal(cx, band, S) : cx, cy, this.bandSeed(band), S);
      } finally {
        this.draftBand = undefined;
        this.draftBefore = {};
      }
      const { value, failed } = got;
      if (!failed) {
        // In an archipelago (T441, ADR-0229) the kernel's islands decide where the land is: the sea, the shallows and the beach around them;
        // in the void (T445, ADR-0233) its stations and asteroids, and the void around them.
        const lattice = this.lattice(cx);
        const drawn = typeof value === 'string' && value.length === n && lattice ? (lattice === 'void' ? voidDraft : islandDraft)(value, this.config.seed, cx, cy, S) : value;
        // A code the palette lacks becomes the nearest base terrain (sand → grass, sea → water…), never the void; a code of a climate the
        // world does not admit (T510) what the kernel makes of it (snow → grass, jungle → trees), whatever the generator says.
        if (typeof drawn === 'string' && drawn.length === n)
          return [...drawn]
            .map((d) => {
              const c = off?.get(d) ?? d;
              return this.palette[c] ? c : this.palette[DRAFT_FALLBACK[c]] ? DRAFT_FALLBACK[c] : '?';
            })
            .join('');
        this.faults.raise(`module:${id}:generate_chunk`, `generate_chunk deve restituire una stringa di ${n} caratteri`);
      }
    }
    return '?'.repeat(n);
  }

  /**
   * True relief levels (and bed under water) of a place from the terrain generator's `generate_relief` (T475, ADR-0256): parsed without
   * trusting Lua (`parseRelief`), with the kernel's islands imposed in an archipelago (`islandRelief`). Returns undefined if the generator
   * lacks `generate_relief` or returns invalid data (raising a fault), so `TrueRelief` falls back cleanly (rule 7).
   */
  private genRelief(cx: number, cy: number, band = 0): ChunkReliefData | undefined {
    const S = this.config.chunkSize;
    if (this.bench) return { levels: new Int16Array(S * S), bed: new Int16Array(S * S) };
    if (!this.terrain) return undefined;
    const id = this.terrain.manifest.id;
    if (!this.sandbox.has(id, 'generate_relief')) return undefined;
    this.draftBand = band;
    let got: { value: unknown; failed: boolean };
    try {
      got = this.runModule(id, 'generate_relief', cx, cy, this.bandSeed(band), S);
    } finally {
      this.draftBand = undefined;
    }
    if (got.failed) return undefined;
    const parsed = parseRelief(got.value, S);
    if (!parsed) {
      this.faults.raise(`module:${id}:generate_relief`, `generate_relief deve restituire ${S * S} livelli interi`);
      return undefined;
    }
    this.faults.clear(`module:${id}:generate_relief`);
    if (band === 0 && this.config.nature.geography === 'archipelago') return islandRelief(parsed.levels, parsed.bed, this.config.seed, cx, cy, S);
    return parsed;
  }

  /** Whether a plan's draft is not the one a new place has here (T510, T541): it lacks a mark whose draft its world changes. */
  private draftOfBefore(cx: number, plan: Pick<ChunkPlan, 'climates' | 'nature'>): boolean {
    const nature = natureOfBand(this.config.nature, this.bandOf(cx));
    return (plan.climates !== true && !!nature.climates) || (plan.nature !== true && (nature.relief === 'true' || nature.geography === 'archipelago'));
  }

  /** The scene of the bench (5 × 5 around the cell of the wanderer, (0, 0)); the first walkable terrain around it. */
  private benchDraft(cx: number, cy: number): string {
    const S = this.config.chunkSize;
    const base = this.benchBase();
    const scene = this.bench?.terreno;
    const h = Math.floor(BENCH / 2);
    let out = '';
    for (let r = 0; r < S; r++)
      for (let c = 0; c < S; c++) {
        const code = [...(scene?.[cy * S + r + h] ?? '')][cx * S + c + h];
        out += code && this.palette[code] ? code : base;
      }
    return out;
  }

  /** The terrain of the bench's scene where its case says nothing: the first one that is walked on. */
  private benchBase(): string {
    return Object.keys(this.palette).find((c) => c !== '?' && !this.palette[c].solid && !this.palette[c].layer?.match(/liquid|wall|door/)) ?? '?';
  }

  private regenerateDraft(ch: Chunk): void {
    ch.draft = ch.tiles = this.genDraft(ch.cx, ch.cy);
    ch.strata = undefined;
    ch.version++;
  }

  private rows(tiles: string): string[] {
    const S = this.config.chunkSize;
    return Array.from({ length: S }, (_, r) => tiles.slice(r * S, (r + 1) * S));
  }

  private ensureChunk(cx: number, cy: number): Chunk | undefined {
    const key = this.chunkKey(cx, cy);
    const existing = this.chunks.get(key);
    if (existing) return existing;
    // A thin client has only the places the server sent.
    if (this.genBudget <= 0 || this.mirror) return undefined;
    this.genBudget--;
    const draft = this.genDraft(cx, cy);
    const ch: Chunk = { cx, cy, key, draft, tiles: draft, version: 0, stage: 'draft', lots: [], chi: this.wanderer().id };
    this.chunks.set(key, ch);
    this.flowRestStale = true;
    return ch;
  }

  private alive(ch: Chunk): boolean {
    return this.chunks.get(ch.key) === ch;
  }

  /**
   * The wanderers in the world (not in the studio, T40) as the reach sees them (T488): where they are and how fast they go, measured here from
   * where they were at least `PACE_WINDOW` seconds of the world ago (`nextPace`: a page may run several ticks in a frame, and a client's steps
   * come in bursts, so a tick alone would see jumps and stops). Called once a tick; who left the world loses their pace.
   */
  private measurePaces(): Walker[] {
    const out: Walker[] = [];
    const now = this.time;
    const kept = new Set<string>();
    for (const w of this.wanderersById.keys())
      this.as(w, () => {
        if (this.corona.isInterior(this.wandererPos().x)) return;
        const pc = this.wandererCarpet();
        let was = this.paces.get(w);
        if (!was || now - was.t >= Kernel.PACE_WINDOW || now < was.t) {
          const v = was && now > was.t ? nextPace(was, was, pc, now - was.t) : { vx: 0, vy: 0 };
          was = { x: pc.x, y: pc.y, t: now, ...v };
          this.paces.set(w, was);
        }
        kept.add(w);
        out.push({ x: pc.x, y: pc.y, vx: was.vx, vy: was.vy });
      });
    for (const w of [...this.paces.keys()]) if (!kept.has(w)) this.paces.delete(w);
    this.walkersNow = out;
    return out;
  }

  /** The wanderers as the reach saw them this tick (T488). */
  private walkersNow: Walker[] = [];

  /**
   * Whether the place of a point of the world is in reach of a wanderer (T488, ADR-0245): near one, or on the way one is going. What the Council
   * makes for a place (its plan, the things named on its ground, the new ones it asks for, the model of its structure) waits for this.
   */
  inReach(x: number, y: number): boolean {
    const S = this.config.chunkSize;
    return inReach(this.walkersNow, Math.floor(x / S), Math.floor(y / S), S, Kernel.REACH);
  }

  /** Whether the place (cx, cy) is in reach of a wanderer (T488). */
  placeInReach(cx: number, cy: number): boolean {
    return inReach(this.walkersNow, cx, cy, this.config.chunkSize, Kernel.REACH);
  }

  /** Tiles from a point of the world to the nearest wanderer in it (T488; Infinity with nobody): what is in reach is made nearest first. */
  wandererDistance(p: { x: number; y: number }): number {
    let best = Infinity;
    for (const w of this.walkersNow) best = Math.min(best, Math.hypot(w.x - p.x, w.y - p.y));
    return Number.isFinite(best) ? best : Infinity;
  }

  /**
   * Plans the drafts in reach of a wanderer (T488, ADR-0245), the nearest first, a few at a time; the drafts out of reach are only looked up, for
   * what costs nothing (a plan the universe has, the open sea, a filler, a place of a block): what would need the Cartographer waits there.
   */
  private pumpDevelopment(): void {
    const walkers = this.measurePaces();
    this.pumpAsks();
    // Three at a time; one more only for the place under a wanderer's feet, which never waits for the others (T488).
    if (this.generationHeld || this.developers > Kernel.DEVELOPERS || !walkers.length) return;
    const S = this.config.chunkSize;
    // A place the budget stopped a moment ago (T457) is not asked again: asked again when `BUDGET_RETRY` has passed.
    const quota = this.chunkQuota() && !this.budgetHeld();
    // Where the kernel composes the places (T660: the local models over a world not theirs, a universe read only, the knob at zero, who pays
    // without credits) nothing waits, neither the quota nor the reach: every place loaded is composed, the nearest first.
    const composing = new Map<string, boolean>();
    const composed = (c: Chunk) => {
      const chi = c.chi ?? COMUNE;
      let v = composing.get(chi);
      if (v === undefined) composing.set(chi, (v = this.composesPlaces(c)));
      return v;
    };
    // A region of the master (T375): what it holds is not asked again until it is let go; a filler place costs nothing, so neither the quota nor
    // the pace keeps it a draft.
    const drafts = [...this.chunks.values()].filter((c) => {
      if (c.stage !== 'draft' || c.developing) return false;
      const kind = regionKind(this.masterRegionOf(c));
      return kind === 'filler' || (kind !== 'held' && (quota || !c.held || composed(c)));
    });
    const dist = (c: Chunk) => nearestCentre(walkers, c.cx, c.cy, S);
    const soon = drafts.filter((c) => inReach(walkers, c.cx, c.cy, S, Kernel.REACH));
    const looked = drafts.filter((c) => (!c.far || composed(c)) && !soon.includes(c));
    soon.sort((a, b) => dist(a) - dist(b));
    looked.sort((a, b) => dist(a) - dist(b));
    const feet = soon.find((c) => walkers.some((w) => squareDistance(w.x, w.y, c.cx, c.cy, S) === 0));
    const picked = this.developers < Kernel.DEVELOPERS ? [...soon, ...looked].slice(0, Kernel.DEVELOPERS - this.developers) : feet ? [feet] : [];
    for (const ch of picked) {
      const far = !soon.includes(ch);
      ch.developing = true;
      this.developers++;
      void this.develop(ch, false, far).finally(() => {
        ch.developing = false;
        this.developers--;
      });
    }
  }

  /** What the loaded places ask the Council for, asked now for those in reach (T488): a place asks once a load. */
  private pumpAsks(): void {
    if (!this.asking.size) return;
    for (const key of [...this.asking]) {
      const ch = this.chunks.get(key);
      if (!ch?.asks || ch.stage !== 'planned') {
        this.asking.delete(key);
        continue;
      }
      if (!this.placeInReach(ch.cx, ch.cy) || this.paceHeld()) continue;
      const asks = ch.asks;
      ch.asks = undefined;
      this.asking.delete(key);
      asks();
    }
  }

  /** The loaded places with something to ask the Council for (T488). */
  private asking = new Set<string>();

  /**
   * The deferred generation (T207, ADR-0143): the place (cx, cy) planned now, with nobody near it and outside the quota of new places per
   * minute (the world's time does not run there). `nuovo` if the Council planned it now, `noto` if the universe had its plan, `no` otherwise.
   */
  async planAhead(cx: number, cy: number): Promise<'nuovo' | 'noto' | 'no'> {
    if (this.mirror || !Number.isInteger(cx) || !Number.isInteger(cy)) return 'no';
    this.genBudget = Math.max(this.genBudget, 1);
    const ch = this.ensureChunk(cx, cy);
    if (!ch || ch.developing) return 'no';
    if (ch.stage === 'planned') return 'noto';
    const known = !!(await this.chunkStore.load(this.recordKey(ch)));
    ch.developing = true;
    this.developers++;
    try {
      await this.develop(ch, true);
    } finally {
      ch.developing = false;
      this.developers--;
    }
    const stage = ch.stage as Chunk['stage']; // develop() changed it
    // Planned ahead on purpose (the deferred generation): what it asks the Council for is asked now, with nobody near (T488).
    if (stage === 'planned' && ch.asks && !this.paceHeld()) {
      const asks = ch.asks;
      ch.asks = undefined;
      this.asking.delete(ch.key);
      asks();
    }
    return stage !== 'planned' ? 'no' : known ? 'noto' : 'nuovo';
  }

  /**
   * The deferred generation taken up again (T640): a place the universe already has the plan of, loaded from it at no cost, so that what the
   * world asks for from its lots (the structures' models, the complexes' props, the interiors) is seen by a process that did not plan it. It
   * asks the Council nothing (the process that planned it asked already) and never plans a place anew: true if the place is planned now.
   */
  async reloadPlanned(cx: number, cy: number): Promise<boolean> {
    if (this.mirror || !Number.isInteger(cx) || !Number.isInteger(cy)) return false;
    const loaded = this.chunks.get(this.chunkKey(cx, cy));
    if (loaded?.stage === 'planned') return true;
    if (loaded?.developing) return false;
    const rec = await this.chunkStore.load(this.recordKey({ cx, cy, key: this.chunkKey(cx, cy) } as Chunk)).catch(() => undefined);
    // Only a plan `develop` lays as it is: one whose environment is gone would be planned anew, and that costs.
    if (!rec?.plan || (rec.plan.layout && !this.content.layouts[rec.plan.layout])) return false;
    this.genBudget = Math.max(this.genBudget, 1);
    const ch = this.ensureChunk(cx, cy);
    if (!ch || ch.developing) return false;
    ch.developing = true;
    this.developers++;
    try {
      await this.develop(ch, true);
    } finally {
      ch.developing = false;
      this.developers--;
    }
    ch.asks = undefined;
    this.asking.delete(ch.key);
    return (ch.stage as Chunk['stage']) === 'planned';
  }

  /** The characters of a planned place: each gets the individual behind it (deferred generation). How many have one. */
  async peopleOf(cx: number, cy: number): Promise<number> {
    const ch = this.chunks.get(this.chunkKey(cx, cy));
    if (!ch || ch.stage !== 'planned') return 0;
    const S = this.config.chunkSize;
    const inside = (id: Id) => {
      const p = this.ecs.get(id, 'pos') as { x: number; y: number } | undefined;
      return !!p && Math.floor(p.x / S) === cx && Math.floor(p.y / S) === cy;
    };
    let n = 0;
    for (const id of this.ecs.query('module')) {
      const m = this.modules.get(this.ecs.get(id, 'module')?.id)?.manifest;
      if (!m?.persona || !inside(id)) continue;
      if (await this.npc.ensureIdentity(id)) n++;
    }
    return n;
  }

  // --- The regeneration of the models (T411, ADR-0216): what `src/kernel/regenerate.ts` asks of the world, without loading a place ---

  /** Every place of this world the universe has a plan of: from its maps (`listMaps`), each read (ported) through the store of plans. */
  async plannedChunks(): Promise<Array<{ cx: number; cy: number; plan: ChunkPlan }>> {
    const prefix = this.recordKey({ cx: 0, cy: 0, key: '' } as Chunk).replace(/[:,]/g, '_');
    const out: Array<{ cx: number; cy: number; plan: ChunkPlan }> = [];
    const seen = new Set<string>();
    for (const m of (await this.repo.backend?.listMaps?.().catch(() => [])) ?? []) {
      if (!m.file.startsWith(prefix)) continue;
      const parts = m.file.slice(prefix.length).split('_').map(Number);
      if (parts.length !== 2 || !parts.every(Number.isInteger)) continue;
      const [cx, cy] = parts;
      const key = this.chunkKey(cx, cy);
      if (seen.has(key)) continue;
      seen.add(key);
      const rec = await this.chunkStore.load(this.recordKey({ cx, cy, key } as Chunk)).catch(() => undefined);
      if (rec?.plan) out.push({ cx, cy, plan: rec.plan });
    }
    return out.sort((a, b) => a.cy - b.cy || a.cx - b.cx);
  }

  /** A place's plan written again through the store of plans (a place this kernel has not loaded: the one loaded keeps its own until reloaded). */
  async savePlan(cx: number, cy: number, plan: ChunkPlan): Promise<void> {
    await this.chunkStore.save(this.recordKey({ cx, cy, key: this.chunkKey(cx, cy) } as Chunk), { plan });
  }

  /**
   * The lots a plan's structures would stand on, largest first as `claimSizes` gives them out: the place laid out as `applyPlan` lays it, with
   * another program of its environment if given, without loading it.
   */
  structureLotSizes(cx: number, cy: number, plan: ChunkPlan, program?: MjNode): Array<{ w: number; h: number }> {
    const draft = this.genDraft(cx, cy, plan);
    const { result } = this.layoutOf({ cx, cy, draft }, plan, this.pathCode(), true, program ?? this.content.layouts[plan.layout]?.program);
    return this.structureLots({ cx, cy, lots: result.lots }, plan)
      .map((b, i) => ({ i, w: b.x1 - b.x0 + 1, h: b.y1 - b.y0 + 1 }))
      .sort((a, b) => b.w * b.h - a.w * a.h || a.i - b.i)
      .map(({ w, h }) => ({ w, h }));
  }

  /**
   * A place laid out by a program of its environment, as `structureLotSizes` lays it (T436: what the Cartographer is shown of a program of his
   * that did not hold a place's structures): the grid after the program, before the paths.
   */
  placeLaidOut(cx: number, cy: number, plan: ChunkPlan, program?: MjNode): string[] {
    const { result } = this.layoutOf({ cx, cy, draft: this.genDraft(cx, cy, plan) }, plan, this.pathCode(), true, program ?? this.content.layouts[plan.layout]?.program);
    return result.stages?.programmed ?? result.grid;
  }

  /** A place's draft, the terrain before its environment (T422: what the Cartographer is told of the places of an environment it cuts again). */
  placeDraft(cx: number, cy: number): string[] {
    return this.rows(this.genDraft(cx, cy));
  }

  /** The entry a structure of a plan wears (ADR-0160): its concept at its size, as the lots give it out. */
  structureModelOf(concept: string, size?: SizeTier): string {
    return this.structureModelFor(concept, size);
  }

  /** The description of this world's common houses (ADR-0134), if it has its own. */
  commonHouse(): string | undefined {
    return this.terrain?.manifest.commonHouse;
  }

  /** The models the wanderers wear (the bodies of the modules of kind `player`): the kernel's, never regenerated. */
  wandererModels(): string[] {
    const out = new Set(['viandante']);
    for (const m of this.modules.values()) if (m.manifest.kind === 'player' && m.manifest.appearance?.model) out.add(m.manifest.appearance.model);
    return [...out];
  }

  /**
   * An environment's program changed by the kernel (T411: a universe of before cut again for the structures at 16): tried as the Cartographer's
   * (`validateEnvironment` on real drafts), written in the manifest that has it, committed by the kernel. Why not, or undefined if it is written.
   */
  setEnvironmentProgram(id: string, program: MjNode, message: string): string | undefined {
    const m = [...this.modules.values()].find((x) => x.manifest.layouts?.[id]);
    if (!m) return `ambiente sconosciuto: ${id}`;
    const errs = this.validator.validateEnvironment(id, { ...m.manifest.layouts![id], program }, this.palette, this.sampleDrafts(), this.strata);
    if (errs.length) return errs.join('; ');
    let man: { layouts?: Record<string, Record<string, unknown>> };
    try {
      man = JSON.parse(this.repo.working[m.manifestPath] ?? '');
    } catch {
      return `${m.manifestPath} non si legge`;
    }
    if (!man.layouts?.[id]) return `${m.manifestPath} non ha l'ambiente ${id}`;
    man.layouts[id] = { ...man.layouts[id], program };
    this.repo.write(m.manifestPath, JSON.stringify(man, null, 2) + '\n');
    this.applyFiles({ ...this.repo.working });
    this.repo.commit(message, 'kernel');
    return undefined;
  }

  /**
   * Brings a chunk from draft to planned, reusing the cached plan when possible. `far` (T488): out of every wanderer's reach, only what costs
   * nothing; a place that would need the Cartographer stays a draft, marked `far`, until someone can reach it soon.
   */
  private async develop(ch: Chunk, noQuota = false, far = false): Promise<void> {
    const rec = await this.chunkStore.load(this.recordKey(ch));
    if (!this.alive(ch)) return;
    // A plan whose environment is gone belongs to another world (a Genesis under the same title, ADR-0134): planned again.
    if (rec && (!rec.plan.layout || this.content.layouts[rec.plan.layout])) {
      // A plan of before the climates (T510) is laid on the draft it was planned on, where the world restricts them; and one of before T541
      // where the world has true relief or is an archipelago.
      if (this.draftOfBefore(ch.cx, rec.plan)) ch.draft = ch.tiles = this.genDraft(ch.cx, ch.cy, rec.plan);
      return this.applyPlan(ch, rec.plan);
    }
    // A place of a block whose plan is not saved yet (T370): the kernel's own, from the plan of the place with the structure, without a call.
    const block = this.blockOfPlace(ch.cx, ch.cy);
    if (block && block.anchor !== ch.key) {
      const anchor = await this.anchorPlan(block);
      if (!this.alive(ch)) return;
      if (anchor) {
        ch.held = false;
        const plan = this.withStrata(ch, this.blockPlan(block, anchor));
        await this.chunkStore.save(this.recordKey(ch), { plan });
        if (this.alive(ch)) this.applyPlan(ch, plan);
        return;
      }
    }
    // A region of the master (T375): held, the place stays a draft until it is let go; filler, the kernel lays out the environment the master chose,
    // without a call, outside the quota and the pace (it costs nothing).
    const region = this.masterRegionOf(ch);
    const kind = regionKind(region);
    if (kind === 'held') {
      if (!ch.held) this.council.say('kernel', 'info', `luogo ${ch.key}: nella regione trattenuta «${region!.name}», resta abbozzato`, 'cartographer', 'chunk.plan');
      ch.held = true;
      return;
    }
    if (kind === 'filler' && this.content.layouts[region!.environment]) {
      ch.held = false;
      const plan = this.withStrata(ch, this.fillerPlan(region!));
      await this.chunkStore.save(this.recordKey(ch), { plan });
      this.council.say('kernel', 'info', `luogo ${ch.key}: riempitivo «${region!.name}» (${this.content.layouts[plan.layout]?.name ?? plan.layout}), senza chiamate`, 'cartographer', 'chunk.plan');
      if (this.alive(ch)) this.applyPlan(ch, plan);
      return;
    }
    // The open sea (T441, ADR-0229): a place whose draft is all deep water one swims has nothing the Council would put there (nothing stands
    // on the water) and costs nothing: the kernel plans it, without a call, outside the quota and the pace, as a filler.
    // The void (T445, ADR-0233) the same: a place all void has nothing on it and costs nothing.
    if (this.openSea(ch.draft) || this.allVoid(ch.draft)) {
      ch.held = false;
      const plan = this.withStrata(ch, this.seaPlan(this.allVoid(ch.draft)));
      await this.chunkStore.save(this.recordKey(ch), { plan });
      if (this.alive(ch)) this.applyPlan(ch, plan);
      return;
    }
    // Without the Cartographer (T660, ADR-0344): the local models over a world that is not theirs (T433: they would plan a place of Valmora),
    // a universe read only, who pays without credits, the knob of the new places at zero. The kernel composes the place from the library,
    // without a call, outside the reach, the quota and the pace (it costs nothing): every place it loads, none stays a draft.
    if (this.composesPlaces(ch)) return this.compose(ch, block);
    // Out of reach (T488): the Cartographer is asked only for a place someone can reach soon.
    if (far) {
      ch.far = true;
      return;
    }
    ch.far = false;
    // New to the universe: planned once, here, at the expense of who wanted it first (T40), within the quota.
    if (!noQuota && (!this.chunkQuota() || this.budgetHeld())) {
      if (!ch.held) this.council.say('kernel', 'info', this.paceHeld() ? `luogo ${ch.key}: il mondo è in pausa, resta abbozzato` : this.budgetHeld() ? `luogo ${ch.key}: il Concilio non ha budget, resta abbozzato` : `luogo ${ch.key}: troppi luoghi nuovi in un minuto, aspetta`, 'cartographer', 'chunk.plan');
      ch.held = true;
      return;
    }
    // The part of the new places the master's knob does not let through (T247): the kernel composes it (T660), where the local models planned it
    // before. The kernel rations the plans itself, here, once a place: the Council does not ration `chunk.plan` again (`rationed`).
    if (this.planRationed()) return this.compose(ch, block);
    ch.held = false;
    const made = this.time;
    this.chunksMade.push(made);
    // Places are planned several at once: the card of each takes its part of what planning them cost (T365).
    const end = this.cardCosts.begin('chunk.plan');
    let plan: ChunkPlan | undefined;
    try {
      const answer = await this.makePlan(ch);
      // Nothing in the library to compose it with, where the Cartographer did not answer (T660): a draft, held, nothing saved.
      if (answer === null) {
        const i = this.chunksMade.indexOf(made);
        if (i >= 0) this.chunksMade.splice(i, 1);
        ch.held = true;
        return;
      }
      plan = answer;
      // Stopped by the budget (T457, ADR-0231): a draft, held, nothing saved and no place of the quota spent; the new places wait a while
      // before asking again.
      if (!plan) {
        const i = this.chunksMade.indexOf(made);
        if (i >= 0) this.chunksMade.splice(i, 1);
        this.budgetHeldUntil = this.time + Kernel.BUDGET_RETRY;
        ch.held = true;
        return;
      }
      // The structures of the world it asks again wear them with a seed of their own; a new concept counts in the hour (T495).
      await this.finishPlan(ch, plan, true);
      this.cardChunk(ch, plan, ch.chi);
    } finally {
      end();
    }
    // A Gargantuan structure takes the lot of a block of places (T370; its side the structure's, T404), if the places beside it are still
    // free; a place of a block whose structure's plan is lost is planned by the Cartographer as any, and keeps the block's lot.
    if (block) plan.block = markOf(block);
    else if (this.alive(ch)) await this.claimBlock(ch, plan);
    await this.chunkStore.save(this.recordKey(ch), { plan });
    if (this.alive(ch)) this.applyPlan(ch, plan);
  }

  /**
   * What the kernel adds to every new plan, the Cartographer's or its own (T660): the structures of the world worn again with a seed of their
   * own (T495), now and then a complex (T592) of the quarter of its region (T595; not `ask`, a place composed, only the quarter the region
   * has already, never a call), the marks of a new plan, its roughness and its strata.
   */
  private async finishPlan(ch: Chunk, plan: ChunkPlan, ask: boolean): Promise<void> {
    this.wearAgain(ch, plan, ask);
    // A place with houses in a world that builds complexes is now and then one (T592), of the quarter of its region (T595).
    await this.askComplex(ch, plan, ask);
    // A new plan's stamps cut their buildings for the structures at 16 (T407); a plan of before does not say it, and keeps its stamps.
    plan.vpt = STRUCTURE_VPT;
    // And it swims (T438, ADR-0224): its layout joins it through the water one swims and never digs it; a plan of before does not say it.
    plan.swim = true;
    // And its climates (T510): its draft has only those its world admits; a plan of before does not say it, and keeps its draft.
    plan.climates = true;
    // And its nature (T541): its draft has the relief and the geography of its world; a plan of before does not say it, and keeps its draft.
    plan.nature = true;
    // And its streets (T548): where the world's path is a road, it is wide with its sidewalk; a plan of before does not say it, and keeps its roads.
    plan.streets = true;
    // And its cut (T550): where the layout writes a terrain that digs, the ground goes down; a plan of before does not say it, and keeps its levels.
    plan.cuts = true;
    // And its strata (T418), by its environment's program over the draft (T478): the plan keeps them, and says how they are made.
    plan.strataDepth = STRATA_DEPTH;
    // And how rough it is, where a region of the master says it (T474): a region changed later does not move the place.
    const roughness = regionRoughness(this.masterRegionOf(ch));
    if (roughness) plan.roughness = roughness;
    this.withStrata(ch, plan);
  }

  /**
   * Whether the kernel composes a new place instead of asking the Cartographer (T660, ADR-0344): where the call would reach no model of the
   * world whatever comes. The local models over a world that is not theirs (T433), a universe read only (ADR-0156), the master's knob of the
   * new places at zero (T247), who would pay for it without credits (T45a): as the Council routes the call (`Council.write`), through its own
   * hooks (the deferred generation takes the credits away from it, ADR-0143). Then it composes every place it loads, in reach or not. A mirror
   * never: its server plans.
   */
  private composesPlaces(ch: Pick<Chunk, 'chi'>): boolean {
    if (this.mirror) return false;
    const c = this.council;
    const chi = ch.chi ?? c.payer?.('chunk.plan') ?? COMUNE;
    return this.localModelsAbroad() || c.readOnly?.() !== undefined || this.coefficients().chunks <= 0 || (!!c.hasCredits && !c.hasCredits(chi));
  }

  /**
   * Whether the master's knob keeps this new place from the Cartographer (T247): the share it lets through, always in the same order
   * (`Rationing`); the rest the kernel composes (T660). Asked once a place, where the plan would be asked.
   */
  private planRationed(): boolean {
    const c = this.coefficients().chunks;
    return c <= 0 || !this.rationing.allows('chunks', c);
  }

  /**
   * A place composed by the kernel (T660, ADR-0344): its plan from the library (`composedPlan`), the lot of a block if its complex asks one,
   * saved once as every plan (the library grows, and what was composed stays), laid out. No card: nobody wrote it, as a filler. Nothing in the
   * library to compose it with: a draft, held.
   */
  private async compose(ch: Chunk, block?: Block): Promise<void> {
    ch.far = false;
    const plan = await this.composedPlan(ch);
    if (!this.alive(ch)) return;
    if (!plan) {
      if (!ch.held) this.council.say('kernel', 'info', `luogo ${ch.key}: la libreria non ha di che comporlo, resta abbozzato`, 'cartographer', 'chunk.plan');
      ch.held = true;
      return;
    }
    ch.held = false;
    if (block) plan.block = markOf(block);
    else await this.claimBlock(ch, plan);
    await this.chunkStore.save(this.recordKey(ch), { plan });
    this.council.say('kernel', 'info', `luogo ${ch.key}: «${plan.place.name}» (${this.content.layouts[plan.layout]?.name ?? plan.layout}) composto dalla libreria, senza chiamate`, 'cartographer', 'chunk.plan');
    if (this.alive(ch)) this.applyPlan(ch, plan);
  }

  /**
   * The plan the kernel composes for a place (T660): the composer's (`composedRaw`) with what every new plan has (`finishPlan`, never a call).
   * A complex drawn there is the place: the structure the composer chose for its largest lot stood where the complex's lot is now.
   */
  private async composedPlan(ch: Chunk): Promise<ChunkPlan | undefined> {
    const plan = this.composedRaw(ch);
    if (!plan) return undefined;
    await this.finishPlan(ch, plan, false);
    if (plan.structures?.some((s) => s.complex !== undefined)) plan.structures = plan.structures.filter((s) => s.complex !== undefined);
    return plan;
  }

  /**
   * The composer's plan of a place (T660, `composePlace` in compose.ts), validated as the Cartographer's (rule 2): among the environments the
   * Cartographer would be offered (`environmentsFor`: the region's, or the free ones its climate admits), the things of the catalogue with their
   * rule of appearance (never a person: nobody is born of a place composed), the structures of the library its largest lot holds whole
   * (`laidFor`), the fragments of the world. Undefined when there is nothing to compose it with.
   */
  private composedRaw(ch: Chunk): ChunkPlan | undefined {
    const { environments, region } = this.environmentsFor(ch);
    const catalog = this.catalogFor(ch);
    const placeable = new Set(catalog.map((c) => c.id));
    const rides = new Set(catalog.filter((c) => c.kind === 'vehicle').map((c) => c.id));
    const things = catalog.flatMap((c) => {
      const m = this.modules.get(c.id)?.manifest;
      const rule = m?.spawn;
      if (!m || m.persona || c.kind === 'vehicle' || !rule || !Array.isArray(rule.tiles)) return [];
      const role = readRole(m.role);
      return [{ id: c.id, tiles: rule.tiles.filter((t): t is string => typeof t === 'string'), chance: Number(rule.chance), max: Number(rule.max), ...(role ? { role } : {}), weight: readWeight(m.weight) }];
    });
    const raw = composePlace({
      seed: this.config.seed,
      cx: ch.cx,
      cy: ch.cy,
      start: ch.cx === 0 && ch.cy === 0,
      ...(region ? { region: { name: region.name, description: region.description ?? '' } } : {}),
      environments: environments.map((l) => {
        const biomes = readBiomes(this.content.layouts[l.id]?.biome);
        return { id: l.id, name: l.name, description: l.description, settles: settles(this.content.layouts[l.id]), ...(biomes ? { biomes } : {}) };
      }),
      things,
      indoor: new Set(Object.keys(this.palette).filter((code) => this.palette[code]?.indoor)),
      // In a game of many no line that touches the carpet or carries one of its bindings (T37): a lone `speed` is half of `speed = speed`.
      fragments: this.manyPlayers() ? this.fragments.filter((f) => !carpetLine(f.line) && !lex(f.line).some((t) => BINDINGS.has(t))) : this.fragments,
      laid: (layout) => this.laidFor(ch, layout),
      ...this.placeWeights(ch, region),
    });
    if (!raw) return undefined;
    const verdict = this.validator.validatePlan(raw, new Set(environments.map((l) => l.id)), placeable, rides);
    if (verdict.errors.length) {
      this.council.say('kernel', 'scarta', `luogo ${ch.key}: il piano composto non passa: ${verdict.errors.join('; ')}`, 'cartographer', 'chunk.plan');
      return undefined;
    }
    return verdict.plan;
  }

  /**
   * The distributions of the world (T661, ADR-0345): its modules', read without trusting them, once for every set of modules.
   */
  distributions(): Distributions {
    if (this.distributionsRead?.modules !== this.modules) this.distributionsRead = { modules: this.modules, read: readDistributions([...this.modules.values()].map((m) => m.manifest)) };
    return this.distributionsRead.read;
  }
  private distributionsRead?: { modules: Map<string, ModuleEntry>; read: Distributions };

  /**
   * The weights the composer draws a place with (T661, § 9): its region's distribution where it says one the world has; outside the regions the
   * commons, with the ward of the place and the biome of the ward's centre and of its own draft. Nothing where the world has none (L1).
   */
  private placeWeights(ch: Pick<Chunk, 'cx' | 'cy' | 'draft'>, region: Region | undefined): Pick<ComposeInput, 'weights' | 'commons'> {
    const d = this.distributions();
    if (region) {
      const own = region.distribution ? d.byId.get(region.distribution) : undefined;
      return own ? { weights: own.weights } : {};
    }
    if (!d.commons) return {};
    const ward = wardOf(this.config.seed, ch.cx, ch.cy);
    const key = `${ward.i},${ward.j}`;
    let wardBiome = this.wardBiomes.get(key);
    if (!wardBiome) {
      // Always the generator's draft of the centre, never a loaded place's (planned under the climates of before, T510): the same on every order.
      wardBiome = placeBiome(this.genDraft(ward.cx, ward.cy), this.palette);
      this.wardBiomes.set(key, wardBiome);
    }
    return { weights: d.commons.weights, commons: { environments: d.commons.environments, ward, wardBiome, biome: placeBiome(ch.draft, this.palette) } };
  }
  /** The biome of the centre of each ward met (T661): a function of the seed and the generator, kept until the places are cleared (`clearChunks`). */
  private wardBiomes = new Map<string, BiomeId>();

  /**
   * What an environment lays out on a place (T660), as the plan will be laid: the codes its program leaves, and the structures of the library
   * the largest lot holds whole (`structuresHeld`).
   */
  private laidFor(ch: Chunk, layout: string): ComposeLaid {
    const probe: ChunkPlan = { place: { name: '', description: '' }, layout, objects: [], ground: [], fresh: [], runes: [], vpt: STRUCTURE_VPT, swim: true, climates: true, nature: true, streets: true, cuts: true };
    const { result } = this.layoutOf(ch, probe, this.pathCode());
    const codes = new Set<string>();
    for (const row of result.grid) for (const c of row) codes.add(c);
    const largest = result.lots
      .map((b, i) => ({ i, area: (b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1), side: Math.max(b.x1 - b.x0 + 1, b.y1 - b.y0 + 1) }))
      .sort((a, b) => b.area - a.area || a.i - b.i)[0];
    return { codes, structures: largest ? this.structuresHeld(ch, largest.side) : [] };
  }

  /**
   * The structures of the library a lot of this side holds whole (T660), as `claimSizes` would fit them: each at the largest of its sizes the
   * lot takes, never under its class's own size where the lot holds that (T572), of the rare sizes only those the place may still have
   * (ADR-0092). What is chosen is worn as it is: never a size the library does not have, never a call to the Sculptor.
   */
  private structuresHeld(ch: Pick<Chunk, 'cx' | 'cy' | 'key'>, side: number): ComposeStructure[] {
    const cls = classOf(side >= 5 ? 'structure' : 'building')!;
    const allowed = this.rareAllowed(ch);
    const out: ComposeStructure[] = [];
    for (const r of this.reusable()) {
      const fits = (t: SizeTier) => Math.max(...this.lotTiles(cls, t, r.concept).slice(0, 2)) <= side && (!RARE_SIZES.includes(t) || allowed.includes(t));
      const least = cls.id === 'structure' && fits(cls.taglia) ? sizeRank(cls.taglia) : -1;
      const size = r.sizes.filter((t) => sizeRank(t) >= least && fits(t)).sort((a, b) => sizeRank(b) - sizeRank(a))[0];
      if (size) out.push({ concept: r.concept, size, ...(r.cellar ? { cellar: true } : {}), ...(r.role ? { role: r.role } : {}), weight: r.weight ?? 1 });
    }
    return out;
  }

  /**
   * The plan the kernel would compose for a place now (T660), without loading, saving or laying it out: the same twice, and on every kernel
   * over the same library and the same atlas. For the console and the tests; a planned place keeps its plan.
   */
  async composeAt(cx: number, cy: number): Promise<ChunkPlan | undefined> {
    if (!Number.isInteger(cx) || !Number.isInteger(cy)) return undefined;
    const key = this.chunkKey(cx, cy);
    const loaded = this.chunks.get(key);
    const draft = loaded?.draft ?? this.genDraft(cx, cy);
    const ch: Chunk = { cx, cy, key, draft, tiles: draft, version: 0, stage: 'draft', lots: [] };
    return this.composedPlan(ch);
  }

  /** The block a place is part of (T370), if any: blocks are few (one Gargantuan structure a realm) and of any side (T404). */
  blockOfPlace(cx: number, cy: number): Block | undefined {
    for (const b of this.blocks.values()) if (inBlock(b, cx, cy)) return b;
    return undefined;
  }

  /** The block of a planned place: its plan's mark if it is one of the block's places, else what the world knows (T370). */
  private blockFor(ch: Pick<Chunk, 'cx' | 'cy'>, plan: ChunkPlan): BlockMark | undefined {
    const mark = readBlockMark(plan.block);
    return mark && inBlock(mark, ch.cx, ch.cy) ? mark : this.blockOfPlace(ch.cx, ch.cy);
  }

  /** The plans of the places with a block's structure, by block, from the claim on (T370): the other places are planned from it. */
  private blockAnchors = new Map<string, ChunkPlan>();

  /** The plan of the place with a block's structure: known since the claim, the loaded place's, or the saved one. */
  private async anchorPlan(b: Block): Promise<ChunkPlan | undefined> {
    const known = this.blockAnchors.get(blockKey(b)) ?? this.chunks.get(b.anchor)?.plan;
    if (known) return known;
    const [cx, cy] = b.anchor.split(',').map(Number);
    if (!Number.isInteger(cx) || !Number.isInteger(cy)) return undefined;
    return (await this.chunkStore.load(this.recordKey({ cx, cy, key: b.anchor } as Chunk)).catch(() => undefined))?.plan;
  }

  /** Whether a plan has a structure that asks to be Gargantuan (the one that takes a block, T370). */
  private static asksGargantuan(plan: ChunkPlan): boolean {
    return (plan.structures ?? []).some((s) => readStructure(s).size === 'gargantuan');
  }

  /** Whether a plan has a structure that stands on the lot of a block (T370): a Gargantuan one, or a complex (T592: a block of 1 × 1 or 2 × 2). */
  private static asksBlock(plan: ChunkPlan): boolean {
    return (plan.structures ?? []).some((s) => {
      const r = readStructure(s);
      return r.size === 'gargantuan' || r.complex !== undefined;
    });
  }

  /**
   * The module of complexes of this universe (T592): of the setting it says (T620, `universe.json → setting`), else its theme's setting's,
   * or the one named as it; read again when the files change.
   */
  complexModule(): ComplexModule | undefined {
    const c = this.complexModuleRead;
    if (c?.files === this.files && c.setting === this.config.setting) return c.mod;
    const mod = complexModuleOf(this.files, themeOfText(this.files[this.config.theme] ?? '')?.id, this.config.name, this.config.setting);
    this.complexModuleRead = { files: this.files, setting: this.config.setting, mod };
    return mod;
  }
  private complexModuleRead?: { files: FileMap; setting?: string; mod?: ComplexModule };

  /** How often a new place with houses is a complex (T592), from how far from the start, how many of them are of a block of 2 × 2. */
  static COMPLEX_CHANCE: number = COMPLEX_DRAW.chance;
  static COMPLEX_FROM: number = COMPLEX_DRAW.from;
  static COMPLEX_BLOCKS: number = COMPLEX_DRAW.blocks;
  /** How many times the fed seams of a lot may change in one run (T635): fed, then back, then fed again at most; past it the lot stays as it is. */
  static FED_TURNS = 3;

  /**
   * A new plan in a world that builds complexes (T592, ADR-0297; `universe.json → complexes`): a place far enough from the start whose environment
   * is a settlement (`settles`: houses, a village, a quarter) is, now and then (`COMPLEX_CHANCE`, from the world's seed and the place), a complex of its setting's module:
   * of the quarter of its region (T595, `quarterFor`: the Cartographer chose it, the first time), its massing drawn by the quarter's weights
   * (the module's, for a place in no region), of a block of 2 × 2 places now and then (`COMPLEX_BLOCKS`), on the lot of the place otherwise;
   * its seed from the place, among many (`complexSeed`: never the same complex twice). It goes first among the plan's structures: the lot of
   * its block is the largest. The Cartographer never writes one in a plan: what it may have said is dropped. Never where a Gargantuan
   * structure is asked, in a region of the master, nor at the start.
   */
  private async askComplex(ch: Chunk, plan: ChunkPlan, ask = true): Promise<void> {
    if (plan.structures?.some((s) => s.complex !== undefined || s.quarter !== undefined)) plan.structures = plan.structures.map((s) => readStructure({ ...s, complex: undefined, quarter: undefined }));
    if (this.mirror || this.config.complexes !== true) return;
    if (!this.complexModule() || !this.complexFar(ch) || this.masterRegionOf(ch) || Kernel.asksGargantuan(plan)) return;
    const seed = this.config.seed;
    const drawn = complexDrawn(seed, ch.cx, ch.cy, Kernel.COMPLEX_CHANCE, Kernel.COMPLEX_BLOCKS);
    if (!drawn) return;
    const first = (m: MassingSpec | undefined, quarter?: QuarterSpec) => {
      if (m) plan.structures = [{ concept: m.concept, complex: m.name, ...(quarter ? { quarter: quarter.name } : {}), seed: complexSeed(seed, ch.cx, ch.cy) }, ...(plan.structures ?? []).map(readStructure)];
    };
    // A station of the void (T597, M7): a place all of its floor is a hall of the station, whatever the Cartographer made of it; its massing
    // the station's (never a town's), on the lot of the place. An asteroid, and the void between, never.
    if (this.config.nature.geography === 'void' && this.bandOf(ch.cx) === 0) {
      const under = this.islandUnder(ch);
      if (under?.island.body !== 'station' || !ch.draft || [...new Set(ch.draft)].some((c) => isVoid(this.palette[c]))) return;
      const mod = this.complexModule();
      if (mod) first(massingFor(mod, 'lot', drawn.pick, undefined, 'station'));
      return;
    }
    // A settlement: its environment says houses, a village, a quarter (never a castle, a temple, a tower, an interior).
    if (!settles(this.content.layouts[plan.layout])) return;
    const quarter = await this.quarterFor(ch, ask);
    // Composed by the kernel (T660): a place of a world with planets whose quarter nobody chose has none (never one of the land's or of
    // another planet).
    if (!ask && !quarter && this.quarterBand(ch.cx) !== undefined) return;
    // The module as the quarter left it (it may have grown).
    const mod = this.complexModule();
    if (!mod) return;
    first((drawn.block ? massingFor(mod, 'block', drawn.pick, quarter) : undefined) ?? massingFor(mod, 'lot', drawn.pick, quarter), quarter);
  }

  /**
   * Whether a place is far enough for a complex (T592, T597): from the start of the world, and on a planet from its landing (the spaceport and
   * the places around it stay the kernel's and the Cartographer's).
   */
  private complexFar(ch: Pick<Chunk, 'cx' | 'cy'>): boolean {
    if (Math.max(Math.abs(ch.cx), Math.abs(ch.cy)) < Kernel.COMPLEX_FROM) return false;
    const band = this.bandOf(ch.cx);
    return !band || Math.max(Math.abs(ch.cx - planetPlace(band, this.config.chunkSize)), Math.abs(ch.cy)) >= Kernel.COMPLEX_FROM;
  }

  /** The band whose quarters a place draws (T597): its planet's, the orbit's (0), or none in a world without planets. */
  private quarterBand(cx: number): number | undefined {
    return this.planets().length ? this.bandOf(cx) : undefined;
  }

  /** The share of the places the seed draws a complex at that the globe of a planet guesses settled, until they are planned (T597). */
  static GLOBE_SETTLED = 0.4;

  /**
   * What the globe of a planet paints at a tile of it (T597, M7; the study's § 9: the massing is a function of the seed and of the place, so
   * the coarse levels of the globe paint the complexes without weaving anything), in the planet's own coordinates as `planetTile`: the
   * massing a place there has or would have (the plan of a place planned and loaded; else the seed's draw, `complexDrawn`, on a share
   * `GLOBE_SETTLED` of the places, as the planet's quarter would weigh it), how many storeys and the colour of its walls. Undefined where no
   * complex stands. Rendering only: it neither counts nor writes anything.
   */
  planetComplexAt(k: number, x: number, y: number): { storeys: number; storey: number; color: string } | undefined {
    const mod = this.config.complexes === true ? this.complexModule() : undefined;
    if (!mod || k < 1 || k > this.planets().length || !Number.isFinite(x) || !Number.isFinite(y)) return undefined;
    const S = this.config.chunkSize;
    const ch = { cx: planetPlace(k, S) + Math.floor(x / S), cy: Math.floor(y / S) };
    if (!this.complexFar(ch)) return undefined;
    const quarter = quartersOfBand(mod, k)[0];
    const planned = this.chunks.get(`${ch.cx},${ch.cy}`)?.plan;
    let m: MassingSpec | undefined;
    let wear: string | undefined;
    if (planned) {
      const s = (planned.structures ?? []).map(readStructure).find((r) => r.complex !== undefined);
      m = s && mod.massings.find((x) => x.name === s.complex);
      wear = s?.quarter;
    } else {
      const drawn = complexDrawn(this.config.seed, ch.cx, ch.cy, Kernel.COMPLEX_CHANCE, Kernel.COMPLEX_BLOCKS);
      if (!drawn || (hash32(this.config.seed, ch.cx, ch.cy, 5973) % 1000) / 1000 >= Kernel.GLOBE_SETTLED) return undefined;
      m = (drawn.block ? massingFor(mod, 'block', drawn.pick, quarter) : undefined) ?? massingFor(mod, 'lot', drawn.pick, quarter);
    }
    if (!m) return undefined;
    // The walls of the typology the quarter weighs most (the module's first if none): what a complex looks like from far.
    const weights = quarterOf(mod, wear)?.typologies ?? quarter?.typologies ?? {};
    const t = [...mod.typologies].sort((a, b) => (weights[b.id] ?? 0) - (weights[a.id] ?? 0))[0];
    return { storeys: Math.max(1, m.layers - 1), storey: mod.storey, color: `#${t?.palette.wall ?? '9a948a'}` };
  }

  /** The choices of a quarter under way, by region (T595): the places of a region planned together wait for one choice. */
  private quarterAsks = new Map<string, Promise<QuarterSpec | undefined>>();

  /**
   * The quarter of the region of a place (T595, ADR-0302; D10 A to T568): the one the atlas says the region has, if the module has it; else the
   * Cartographer chooses it now, once for the region (`chooseRegionQuarter`); where the region has none, its distribution's (T661). None for a place in no region (the module's own weights). Not
   * `ask` (T660, a place the kernel composes): only the quarter the region or the planet already has, never a call; none otherwise.
   */
  private async quarterFor(ch: Pick<Chunk, 'cx' | 'cy'>, ask = true): Promise<QuarterSpec | undefined> {
    const mod = this.complexModule();
    if (!mod) return undefined;
    // On a planet (T597, M7; D11 A to T568) its own quarters: a region's of its band, else the planet's first; never one of the land or of
    // another planet.
    const band = this.quarterBand(ch.cx);
    const region = regionAt(this.atlasNow(), ch.cx, ch.cy);
    if (!region && band === undefined) return undefined;
    // The region's, else the one its distribution says (T661, ADR-0345): a distribution of a quarter the module does not have is no choice.
    const said = region?.distribution ? this.distributions().byId.get(region.distribution)?.quarter : undefined;
    const known = region ? (quarterOf(mod, region.quarter) ?? quarterOf(mod, said)) : quartersOfBand(mod, band)[0];
    if (known && known.band === band) return known;
    if (!ask) return undefined;
    const asker: Region = region ?? this.bandRegion(band!);
    let asked = this.quarterAsks.get(asker.id);
    if (!asked) {
      asked = this.chooseRegionQuarter(asker, band).finally(() => this.quarterAsks.delete(asker.id));
      this.quarterAsks.set(asker.id, asked);
    }
    return asked;
  }

  /** A planet as the Cartographer is told it when it chooses the planet's quarter (T597): no region of the atlas, the planet itself. */
  private bandRegion(band: number): Region {
    const n = natureOfBand(this.config.nature, band);
    const name = destinations(this.config.nature, this.config.seed, languageOf(this.files)).find((d) => d.band === band)?.name ?? `${band}`;
    return { id: `band:${band}`, name, description: `un pianeta (${n.geography}, cielo ${n.sky}): la colonia e le sue città`, environment: '', center: [planetPlace(band, this.config.chunkSize), 0], radius: 0 } as Region;
  }

  /**
   * The Cartographer chooses the quarter of a region (`region.quarter`, `chooseQuarter`): one of the module's, or one of its own; what it asks
   * to grow comes first, within the new structures of the hour (ADR-0247): a typology (the Architect's forms and the Artist's palette,
   * `writeTypology`, proved) and a massing (`writeMassing` with the world on, proved with the wave). What does not come leaves the quarter
   * without it (a quarter left with nothing to draw is not written: the kernel's rule then). The quarter, what grew and the region's choice
   * (`Region.quarter` in the atlas) are one commit of the Council; a quarter written is never changed.
   */
  private async chooseRegionQuarter(region: Region, band?: number): Promise<QuarterSpec | undefined> {
    const mod = this.complexModule();
    if (!mod) return undefined;
    const chosen: Record<string, number> = {};
    for (const r of this.atlasNow().regions) if (r?.quarter) chosen[r.quarter] = (chosen[r.quarter] ?? 0) + 1;
    const world = bibleHead(readBible(this.repo.working)) || (this.repo.working[this.config.theme] ?? '');
    const env = this.content.layouts[region.environment];
    // What the Cartographer chooses among (T597): the quarters of the band (a planet's own, or the land's in a world without planets), the
    // massings of the towns (a station's is the kernel's).
    const view: ComplexModule = { ...mod, quarters: quartersOfBand(mod, band), massings: mod.massings.filter((m) => !m.body) };
    let choice: QuarterChoice | undefined;
    try {
      choice = await chooseQuarter(this.council, { mod: view, region: { id: region.id, name: region.name, description: region.description, ...(env?.name ? { environment: env.name } : {}) }, world, grow: this.newStructureAllowed(), chosen });
    } catch (e) {
      this.council.say('kernel', 'errore', `il quartiere di «${region.name}»: ${(e as Error).message}`, 'cartographer', QUARTER_TASK);
    }
    // A planet without a quarter of its own and no answer that holds (the local models): the kernel's, a quarter of the land drawn again for it.
    if (!choice && band !== undefined) {
      const rule = bandQuarterRule(mod, band, this.bandSeed(band), band ? `le città di ${region.name}` : undefined);
      if (rule) choice = { quarter: rule, fresh: true };
    }
    if (!choice) return undefined;
    // A new quarter is of its band, its name never one the module has.
    if (choice.fresh) {
      const taken = new Set(mod.quarters.map((q) => q.name));
      choice = { ...choice, quarter: { ...choice.quarter, name: taken.has(choice.quarter.name) ? simpleName(choice.quarter.name, taken) : choice.quarter.name, ...(band !== undefined ? { band } : {}) } };
    }
    const path = `${mod.dir}manifest.json`;
    let quarter = choice.quarter;
    let written = false;
    if (choice.fresh) {
      const grown = await this.growForQuarter(mod, region, choice);
      quarter = grown.quarter;
      let man: Record<string, unknown>;
      try {
        man = JSON.parse(this.repo.working[path] ?? '{}');
      } catch {
        return undefined;
      }
      const listOf = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
      const bricks = man.bricks && typeof man.bricks === 'object' ? (man.bricks as Record<string, unknown>) : {};
      const next = { ...man, ...(grown.bricks.length ? { bricks: { ...bricks, bricks: [...listOf(bricks.bricks), ...grown.bricks.map((b) => b.spec)] } } : {}), typologies: [...listOf(man.typologies), ...grown.typologies], massings: [...listOf(man.massings), ...grown.massings.map((m) => m.spec)], quarters: [...listOf(man.quarters), quarter] };
      const errors = listOf(man.quarters).length >= COMPLEX_LIMITS.quarters ? [`al più ${COMPLEX_LIMITS.quarters} quartieri`] : complexErrors(next);
      if (errors.length) {
        this.council.say('kernel', 'scarta', `quartiere «${quarter.concept}» di «${region.name}»: ${errors.slice(0, 3).join('; ')}`, 'cartographer', QUARTER_TASK);
        this.noteShortfall({ request: `il quartiere di «${region.name}»`, agent: 'cartographer', task: QUARTER_TASK, outcome: 'invalid', reason: errors.slice(0, 3).join('; ') });
        const rule = band !== undefined ? quartersOfBand(mod, band)[0] : ruleQuarter(view, region.id);
        if (!rule) return undefined;
        quarter = rule;
      } else {
        for (const m of grown.massings) this.repo.write(`${mod.dir}${m.spec.program}`, `<!-- Massing "${m.spec.name}" of the complexes of ${mod.setting}, written by the Architect for the region «${region.name}» (T595), the choice of the typologies the kernel's. -->\n${m.xml}`);
        for (const b of grown.bricks) this.repo.write(`${mod.dir}${b.spec.program}`, `<!-- Brick "${b.spec.name}" of the structural set of ${mod.setting}, a variant of ${b.spec.variantOf} written by the Architect for the region «${region.name}» (T595). -->\n${b.xml}`);
        this.repo.write(path, JSON.stringify(next, null, 2) + '\n');
        written = true;
      }
    }
    // The region's choice in the atlas: the next places of the region read it.
    const atlas = readAtlas(this.repo.working);
    const there = atlas.regions.find((r) => r?.id === region.id);
    if (there) {
      there.quarter = quarter.name;
      this.repo.write(ATLAS_FILE, writeAtlas(atlas));
    }
    this.applyFiles({ ...this.repo.working });
    const c = this.commitContent(`cartografo: il quartiere «${quarter.concept}» di «${region.name}»`, QUARTER_TASK, 'cartographer');
    this.council.say('cartographer', 'approva', `«${region.name}» è «${quarter.concept}» (${quarter.name}${written ? ', nuovo' : ''}), commit ${c.id}`, undefined, QUARTER_TASK);
    return quarterOf(this.complexModule() ?? mod, quarter.name) ?? quarter;
  }

  /**
   * What a new quarter asked to grow (T595), within the new structures of the hour: the typology the region needs (into the quarter with its
   * weight) and the massing (likewise). What does not come is a shortfall; the quarter keeps what it had.
   */
  private async growForQuarter(mod: ComplexModule, region: Region, choice: QuarterChoice): Promise<{ quarter: QuarterSpec; typologies: ComplexModule['typologies']; massings: Array<{ spec: MassingSpec; xml: string }>; bricks: Array<{ spec: BrickSpec; xml: string }> }> {
    const quarter: QuarterSpec = { ...choice.quarter, massings: { ...choice.quarter.massings }, typologies: { ...choice.quarter.typologies } };
    const typologies: ComplexModule['typologies'] = [];
    const massings: Array<{ spec: MassingSpec; xml: string }> = [];
    const bricks: Array<{ spec: BrickSpec; xml: string }> = [];
    const files = moduleFiles(this.repo.working, mod.dir);
    const lacking = (what: string, task: string, reason: string) => this.noteShortfall({ request: `${what} per «${region.name}»`, agent: 'sculptor', task, outcome: 'invalid', reason });
    if (choice.typology && mod.typologies.length < COMPLEX_LIMITS.typologies && this.newStructureAllowed()) {
      this.structureHour.note(this.time);
      try {
        const t = await writeTypology(this.council, { mod, files, wish: choice.typology, style: this.repo.working['world/style.md'] ?? '', model: this.sculptors().structure });
        if (t) {
          typologies.push(t.typology);
          quarter.typologies[t.typology.id] = choice.typology.weight;
        } else lacking(`la tipologia «${choice.typology.name}»`, TYPOLOGY_FORMS_TASK, 'due risposte che non reggono i controlli');
      } catch (e) {
        lacking(`la tipologia «${choice.typology.name}»`, TYPOLOGY_FORMS_TASK, (e as Error).message);
      }
    }
    if (choice.massing && mod.massings.length < COMPLEX_LIMITS.massings && this.newStructureAllowed()) {
      this.structureHour.note(this.time);
      try {
        const grownMod: ComplexModule = { ...mod, typologies: [...mod.typologies, ...typologies] };
        const r = await writeMassing(this.council, { mod: grownMod, files, world: `${region.name}: ${region.description}`, guide: this.repo.working[MASSING_GUIDE_PATH], model: this.sculptors().structure, task: MASSING_WRITE_TASK, wish: { region: region.name, concept: choice.massing.concept, look: choice.massing.look } });
        if (r) {
          massings.push({ spec: r.spec, xml: r.xml });
          quarter.massings[r.spec.name] = choice.massing.weight;
        } else lacking(`la massa «${choice.massing.concept}»`, MASSING_WRITE_TASK, 'due risposte che non reggono le premesse o il set');
      } catch (e) {
        lacking(`la massa «${choice.massing.concept}»`, MASSING_WRITE_TASK, (e as Error).message);
      }
    }
    // A look of its own for the open bays of the region (the set grows, its wave never changes): a variant the quarter's complexes wear.
    if (choice.brick && mod.spec.bricks.length < BRICK_LIMITS.bricks && this.newStructureAllowed()) {
      this.structureHour.note(this.time);
      try {
        const b = await writeBrick(this.council, { mod, files, wish: choice.brick, model: this.sculptors().structure });
        if (b) {
          bricks.push({ spec: b.spec, xml: b.xml });
          quarter.variants = { ...(quarter.variants ?? {}), [b.spec.name]: choice.brick.weight };
        } else lacking(`il vano «${choice.brick.look}»`, BRICK_TASK, 'due risposte che non reggono le facce o il cammino');
      } catch (e) {
        lacking(`il vano «${choice.brick.look}»`, BRICK_TASK, (e as Error).message);
      }
    }
    return { quarter, typologies, massings, bricks };
  }

  /**
   * The massing of the universe (T594, M4, ADR-0301; D2 A and D9 A to T568): at the Genesis of a world that builds complexes, the Architect
   * writes one for the lot of a place, from the world, within the author's premises for its setting (`writeMassing`, proved with the wave of
   * the set); the kernel keeps it in the universe's module of complexes, beside the seed's, its program in `massings/`. The local models write
   * the sample (houses of two storeys apart). What goes wrong is said and noted; the seed's massings stay. Where the module has the set of the
   * underground (T614, U4; D5 A to T598), the Architect writes the underground of that massing too, within the author's premises for the
   * universe's undergrounds (`writeUnder`, proved on the complex woven whole); one that does not hold leaves the massing without it, noted.
   */
  private async genesisMassing(): Promise<void> {
    if (this.config.complexes !== true) return;
    const mod = this.complexModule();
    if (!mod || mod.massings.length >= COMPLEX_LIMITS.massings) return;
    const path = `${mod.dir}manifest.json`;
    const lacking = (outcome: 'invalid' | 'error', reason: string) => this.noteShortfall({ request: 'la massa dei quartieri', agent: 'sculptor', task: MASSING_TASK, outcome, reason });
    try {
      const world = bibleHead(readBible(this.repo.working)) || (this.repo.working[this.config.theme] ?? '');
      const r = await writeMassing(this.council, { mod, files: moduleFiles(this.repo.working, mod.dir), world, guide: this.repo.working[MASSING_GUIDE_PATH], model: this.sculptors().structure });
      if (!r) return lacking('invalid', 'due risposte che non reggono le premesse o il set');
      const under = mod.under ? await this.genesisUnder(mod, r.spec, r.xml, world) : undefined;
      if (under) r.spec.under = under.path;
      const man = JSON.parse(this.repo.working[path] ?? '{}') as { massings?: unknown[] };
      man.massings = [...(Array.isArray(man.massings) ? man.massings : []), r.spec];
      this.repo.write(`${mod.dir}${r.spec.program}`, `<!-- Massing "${r.spec.name}" of the complexes of ${mod.setting}, written by the Architect at the Genesis (T594), the choice of the typologies the kernel's. -->\n${r.xml}`);
      if (under) this.repo.write(`${mod.dir}${under.path}`, `<!-- The underground of the massing "${r.spec.name}" of the complexes of ${mod.setting}, written by the Architect at the Genesis (T614). -->\n${under.xml}`);
      this.repo.write(path, JSON.stringify(man, null, 2) + '\n');
      this.applyFiles({ ...this.repo.working });
    } catch (e) {
      this.council.say('kernel', 'errore', `la massa dei quartieri: ${(e as Error).message}`, undefined, MASSING_TASK);
      lacking('error', (e as Error).message);
    }
  }

  /**
   * The underground of the massing the Architect has just written (T614, U4; ADR-0317): `writeUnder`, the module's files with the massing's
   * program, proved; undefined (and noted) where it does not hold.
   */
  private async genesisUnder(mod: ComplexModule, spec: MassingSpec, xml: string, world: string): Promise<{ path: string; xml: string } | undefined> {
    const lacking = (outcome: 'invalid' | 'error', reason: string) => this.noteShortfall({ request: `il sottosuolo di «${spec.concept}»`, agent: 'sculptor', task: UNDER_TASK, outcome, reason });
    try {
      const u = await writeUnder(this.council, { mod, spec, xml, files: moduleFiles(this.repo.working, mod.dir), world, guide: this.repo.working[UNDER_GUIDE_PATH], model: this.sculptors().structure });
      if (!u) lacking('invalid', 'due risposte che non reggono le premesse del sottosuolo o il cammino');
      return u;
    } catch (e) {
      this.council.say('kernel', 'errore', `il sottosuolo: ${(e as Error).message}`, undefined, UNDER_TASK);
      lacking('error', (e as Error).message);
      return undefined;
    }
  }

  /**
   * The model a plan's complex wears (T592), if the universe's module has its massing, of its region's quarter (T595) if the module has it;
   * else none (the lot keeps the generic structure).
   */
  private complexModelFor(massing: string, quarter?: string, piece?: UnderPiece): string | undefined {
    const mod = this.complexModule();
    const m = mod?.massings.find((x) => x.name === massing);
    // The piece only for a massing with an underground (T613): every other complex keeps the one model of before.
    const id = mod && m ? complexModelId(mod.setting, massing, quarterOf(mod, quarter)?.name, m.under && mod.under ? piece : undefined) : undefined;
    return id && this.forms.info(id) ? id : undefined;
  }

  /**
   * The piece of the world's networks under the ground the complex of a place receives (T613, U3; ADR-0316): of its block (the lot of one place
   * is a block of 1 × 1), its massing's ground, turned by the yaw its form looks with (`underPiece`). Pure: the world, a mirror and the tests
   * agree. No seam is fed yet: the stitches between two blocks (U3b) are what would feed one.
   */
  private complexPiece(ch: Pick<Chunk, 'cx' | 'cy'>, plan: ChunkPlan, massing: string, yaw: number, origin?: string): UnderPiece | undefined {
    const mod = this.complexModule();
    const m = mod?.massings.find((x) => x.name === massing);
    if (!m) return undefined;
    const mark = this.blockFor(ch, plan) ?? { x: ch.cx, y: ch.cy, side: 1 };
    // Within the networks the universe's set of the underground has (T614): aurora's cellars receive no sewer, no metro. The row of the
    // metro's line fixed for the line and the seams the next blocks feed (T635): the kernel's, from the underpasses.
    return askWithin(underPiece(this.config.seed, mark, m.ground, yaw, this.config.chunkSize, origin !== undefined ? this.fedOf.get(origin) : undefined), underNetsOf(mod?.under));
  }

  /**
   * The underground of the world knitted (T635, U3b; ADR-0321): between two complexes side by side whose pieces have a network's seams on the
   * sides that face (`underpassesBetween`), both ready, at one level with the ring between them: a seam is fed where the other block's own
   * stairs reach its seam (never one only fed in turn: one block further, never a ring of blocks with no stair among them), the lot's form
   * made again with its new piece where that changes (and back without it where the other end does not reach it any more); the underpass
   * stands where both ends have the network at their seams, and goes where they do not, or where one of them is gone. On the server and alone,
   * never on a mirror (it receives the forms and the underpasses as entities).
   */
  private knitUnderground(): void {
    if (this.mirror) return;
    const mod = this.complexModule();
    if (!mod?.under) {
      for (const id of this.underpasses.values()) this.ecs.destroy(id);
      this.underpasses.clear();
      return;
    }
    const S = this.config.chunkSize, seed = this.config.seed;
    const nets = underNetsOf(mod.under);
    interface End {
      id: Id;
      origin: string;
      mark: BlockMark;
      ground: 'lot' | 'block';
      yaw: number;
      level: number;
      fc: FormComp;
      edges?: NonNullable<NonNullable<ComplexInfo['under']>['edges']>;
      ready: boolean;
    }
    const ends = new Map<string, End>();
    for (const id of this.ecs.query('structure', 'form', 'origin', 'chunk', 'pos')) {
      const fc: FormComp = this.ecs.get(id, 'form');
      const known = fc.model.includes(PIECE_MARK) ? this.forms.complexOf(fc.model) : undefined;
      const ch = known ? this.chunks.get(this.ecs.get(id, 'chunk').key) : undefined;
      if (!known || !ch?.plan) continue;
      const mark = this.blockFor(ch, ch.plan) ?? { x: ch.cx, y: ch.cy, side: 1 };
      const f = this.forms.get(fc.model, fc.seed, fc.tint, fc.stratum);
      const ready = f?.status === 'ready' && this.forms.current(f);
      const p = this.ecs.get(id, 'pos');
      ends.set(blockKey(mark), { id, origin: this.ecs.get(id, 'origin').key, mark, ground: known.massing.ground, yaw: Number.isFinite(fc.yaw) ? fc.yaw : 0, level: this.groundAt(p.x, p.y), fc, ready, ...(ready ? { edges: f!.result?.complex?.under?.edges ?? [] } : {}) });
    }
    // The seam of an end toward a side of the world: its edge in the form's frame, on the bay the piece says (the line's row, the middle).
    const edgeOf = (e: End, u: Underpass, worldSide: number) => {
      const side = localSide(worldSide, e.yaw);
      const piece = underPiece(seed, e.mark, e.ground, e.yaw, S);
      const across = (at: [number, number, number]) => (side % 2 === 0 ? at[1] : at[0]);
      const mid = Math.floor(GROUND_BAYS[e.ground] / 2);
      return e.edges?.find((x) => x.net === u.net && x.side === side && across(x.at) === (u.net === 'metro' ? piece.row : mid));
    };
    const want = new Map<string, WorldFed>();
    for (const e of ends.values()) want.set(e.origin, { sewer: [...(this.fedOf.get(e.origin)?.sewer ?? [])], metro: [...(this.fedOf.get(e.origin)?.metro ?? [])] });
    const setFed = (e: End, net: 'sewer' | 'metro', side: number, on: boolean) => {
      const w = want.get(e.origin)!;
      const list = (w[net] ?? []).filter((d) => d !== side);
      w[net] = on ? [...list, side].sort((a, b) => a - b) : list;
    };
    const standing = new Map<string, { u: Underpass; a: End; b: End }>();
    for (const a of ends.values())
      for (const dir of [0, 1] as const) {
        const n = sideOf(a.mark);
        const b = ends.get(blockKey({ x: a.mark.x + (dir === 0 ? n : 0), y: a.mark.y + (dir === 1 ? n : 0) }));
        if (!b) continue;
        for (const u of underpassesBetween(seed, a, b, S, nets)) {
          // Nothing is decided while an end is still being woven: what it had stays.
          if (!a.ready || !b.ready) continue;
          const level = Math.abs(a.level - b.level) < 1e-6 && this.ringLevel(u.rect, a.level);
          const ea = level ? edgeOf(a, u, u.side) : undefined, eb = level ? edgeOf(b, u, u.side + 2) : undefined;
          // Fed by the other end only where its own stairs reach its seam (never by a seam only fed in turn).
          setFed(a, u.net, u.side, !!eb?.own);
          setFed(b, u.net, u.side + 2, !!ea?.own);
          if (ea && eb) standing.set(`${u.net}:${u.rect.x0},${u.rect.y0}`, { u, a, b });
        }
      }
    // The lots whose fed seams changed wear their new piece: their form is made again.
    let changed = false;
    for (const e of ends.values()) {
      const w = want.get(e.origin)!;
      const clean: WorldFed = { ...(w.sewer?.length ? { sewer: w.sewer } : {}), ...(w.metro?.length ? { metro: w.metro } : {}) };
      const was = this.fedOf.get(e.origin) ?? {};
      if (JSON.stringify(clean) === JSON.stringify({ ...(was.sewer?.length ? { sewer: was.sewer } : {}), ...(was.metro?.length ? { metro: was.metro } : {}) })) continue;
      const turns = this.fedTurns.get(e.origin) ?? 0;
      if (turns >= Kernel.FED_TURNS) continue;
      this.fedTurns.set(e.origin, turns + 1);
      if (clean.sewer || clean.metro) this.fedOf.set(e.origin, clean);
      else this.fedOf.delete(e.origin);
      changed = this.rewearComplex(e.id, e.origin) || changed;
    }
    // The underpasses: those that stand stay, the new ones come, the others go.
    for (const [key, id] of [...this.underpasses]) {
      if (standing.has(key) && this.ecs.alive.has(id)) continue;
      if (this.ecs.alive.has(id)) this.ecs.destroy(id);
      this.underpasses.delete(key);
      changed = true;
    }
    for (const [key, { u, a }] of standing) {
      if (this.underpasses.has(key)) continue;
      const model = underpassModelId(mod.setting, u.net, u.bays);
      if (!this.forms.info(model)) continue;
      const id = this.ecs.spawn({
        pos: { x: (u.rect.x0 + u.rect.x1 + 1) / 2, y: (u.rect.y0 + u.rect.y1 + 1) / 2 },
        body: { r: 0.5, solid: true },
        // Woven along x: along y it turns a quarter (`toLocal`).
        form: { model, seed: 1, yaw: u.side === 0 ? 0 : -Math.PI / 2 },
        chunk: { key: this.ecs.get(a.id, 'chunk').key },
      });
      this.underpasses.set(key, id);
      changed = true;
    }
    if (changed) this.rebuildSolids();
  }

  /**
   * Whether the ring over an underpass lies at the level of its two complexes (T635): every tile loaded, within `UNDERPASS_RISE` of it (the
   * slab over the underpass is at the lots' level: a body steps on and off it), none of water (a thicket over it stays one: `free` under the
   * ground does not look at the tiles).
   */
  private ringLevel(r: { x0: number; y0: number; x1: number; y1: number }, level: number): boolean {
    for (let y = r.y0; y <= r.y1; y++)
      for (let x = r.x0; x <= r.x1; x++) {
        const t = this.tileAt(x, y);
        if (t === undefined || this.palette[t]?.layer === 'liquid' || Math.abs(this.groundAt(x + 0.5, y + 0.5) - level) > UNDERPASS_RISE + 1e-6) return false;
      }
    return true;
  }

  /**
   * A complex wears again the model of its lot as its place lays it now (T635): with the piece its fed seams give. False if nothing changed.
   */
  private rewearComplex(id: Id, origin: string): boolean {
    const key = this.ecs.get(id, 'chunk')?.key;
    const ch = key ? this.chunks.get(key) : undefined;
    if (!ch?.plan || ch.stage !== 'planned') return false;
    const lot = this.lotsOf(ch, ch.plan, this.pathCode()).lots.find((l) => l.origin === origin);
    const fc: FormComp | undefined = this.ecs.get(id, 'form');
    if (!lot || !fc || lot.form.model === fc.model) return false;
    Object.assign(fc, { model: lot.form.model, seed: lot.form.seed });
    if (lot.form.wanted) Object.assign(fc, { wanted: lot.form.wanted, classe: lot.form.classe });
    else delete fc.wanted;
    const st = this.ecs.get(id, 'structure');
    if (st && lot.structure.model) st.model = lot.structure.model;
    this.instanceFeet.delete(id);
    return true;
  }

  /**
   * The plan of a place of a block that is not the one with the structure (T370): the same place (its name, its environment), nothing
   * else of its own (no thing, rune or structure asked: it is the ring of the structure), the block's mark. The kernel's, without a call.
   */
  private blockPlan(b: BlockMark, anchor: ChunkPlan): ChunkPlan {
    return { place: { name: anchor.place.name, description: anchor.place.description }, layout: anchor.layout, objects: [], ground: [], fresh: [], runes: [], block: markOf(b), vpt: STRUCTURE_VPT, swim: true, climates: true, nature: true, streets: true, cuts: true, strataDepth: STRATA_DEPTH };
  }

  /**
   * Whether the places of a block other than `ch` may be its (T370): drafts nobody is planning, in no block, not the start, in no region
   * of the master and in the same region of the atlas as `ch` (one environment for all), and the lot mostly on land (a quarter of water at
   * most, the sea included).
   */
  private blockFree(b: BlockMark, ch: Chunk): boolean {
    const S = this.config.chunkSize;
    const atlas = this.atlasNow();
    const regionOf = (cx: number, cy: number) => regionAt(atlas, cx, cy)?.id;
    let wet = 0, tiles = 0;
    for (const [cx, cy] of blockPlaces(b)) {
      if (cx === 0 && cy === 0) return false;
      if (this.blockOfPlace(cx, cy)) return false;
      const key = this.chunkKey(cx, cy);
      const there = this.chunks.get(key);
      if (key !== ch.key) {
        if (there && (there.stage !== 'draft' || there.developing)) return false;
        if (this.masterRegionOf({ cx, cy }) || regionOf(cx, cy) !== regionOf(ch.cx, ch.cy)) return false;
      }
      const draft = there?.draft ?? this.genDraft(cx, cy);
      for (const i of reservedCells(b, S, cx, cy)) {
        tiles++;
        if (this.palette[draft[i]]?.layer === 'liquid') wet++;
        // No lot over the void (T445): nothing stands on it.
        if (isVoid(this.palette[draft[i]])) return false;
      }
    }
    return tiles > 0 && wet * 4 <= tiles;
  }

  /**
   * A Gargantuan structure asked by a new plan (T370, ADR-0206): it takes the lot of a block of places, the first of the blocks around the
   * place (`blocksAround`) whose other places are free (`blockFree`) and have no saved plan. The block is as large as the structure (T404,
   * `blockShapeFor`): 2 × 2 places for one of 25 tiles, 3 × 3 for the author's fort at 10 voxels a tile (50 tiles); the place that asks keeps
   * ground of its own (never the middle place of 3 × 3, all under the lot). The plan is marked, its Gargantuan structure goes first (it is the
   * one on the largest lot), the realm's Gargantuan is this place's; the other places get the kernel's plan, saved now. Without a free block,
   * or for a structure larger than the largest block, nothing changes: it goes down to the size its own lots take (`claimSizes`).
   */
  private async claimBlock(ch: Chunk, plan: ChunkPlan): Promise<void> {
    if (!this.mirror && !this.blockOfPlace(ch.cx, ch.cy) && (plan.structures ?? []).some((s) => readStructure(s).complex !== undefined)) return this.claimComplexBlock(ch, plan);
    if (this.mirror || !Kernel.asksGargantuan(plan) || this.blockOfPlace(ch.cx, ch.cy)) return;
    const S = this.config.chunkSize;
    const concept = (plan.structures ?? []).map(readStructure).find((s) => s.size === 'gargantuan')!.concept;
    const shape = blockShapeFor(Math.max(...this.lotTiles(classOf('structure')!, 'gargantuan', concept).slice(0, 2)), S);
    if (!shape) {
      this.council.say('kernel', 'info', `luogo ${ch.key}: «${concept}» è più grande del blocco più grande (${this.lotTiles(classOf('structure')!, 'gargantuan', concept).slice(0, 2).join(' × ')} caselle), scende di taglia`, 'cartographer', 'chunk.plan');
      return;
    }
    for (const b of blocksAround(ch.cx, ch.cy, shape)) {
      if (reservedCells(b, S, ch.cx, ch.cy).size === S * S) continue;
      if (!this.rareAllowed(ch).includes('gargantuan') || !this.blockFree(b, ch)) continue;
      const others = blockPlaces(b).filter(([cx, cy]) => cx !== ch.cx || cy !== ch.cy);
      const saved = await Promise.all(others.map(([cx, cy]) => this.chunkStore.load(this.recordKey({ cx, cy, key: this.chunkKey(cx, cy) } as Chunk)).catch(() => undefined)));
      // Checked again after the wait: another place may have been taken meanwhile.
      if (saved.some(Boolean) || !this.alive(ch) || !this.rareAllowed(ch).includes('gargantuan') || !this.blockFree(b, ch)) continue;
      const block: Block = { ...markOf(b), anchor: ch.key };
      this.blocks.set(blockKey(block), block);
      this.blockAnchors.set(blockKey(block), plan);
      this.rari.get('gargantuan')!.set(rareAreaOf('gargantuan', ch.cx, ch.cy), ch.key);
      plan.block = markOf(b);
      const all = (plan.structures ?? []).map(readStructure);
      const first = all.findIndex((s) => s.size === 'gargantuan');
      plan.structures = [all[first], ...all.filter((_, i) => i !== first)];
      for (const [cx, cy] of others) {
        const there = this.chunks.get(this.chunkKey(cx, cy));
        if (there) there.held = false;
      }
      this.council.say('kernel', 'info', `luogo ${ch.key}: «${plan.structures[0].concept}» prende il lotto di ${sideOf(b)} × ${sideOf(b)} luoghi da ${b.x},${b.y}`, 'cartographer', 'chunk.plan');
      await Promise.all(others.map(([cx, cy]) => this.chunkStore.save(this.recordKey({ cx, cy, key: this.chunkKey(cx, cy) } as Chunk), { plan: this.blockPlan(b, plan) }).catch(() => undefined)));
      return;
    }
  }

  /**
   * A complex asked by a new plan (T592, ADR-0297): it takes the lot of a block as large as its ground (`complexShapeFor`): the place's own
   * (1 × 1, the lot of 14 tiles in its ring of two) or one of 2 × 2 places around it whose other places are free (`blockFree`), as a
   * Gargantuan structure does (`claimBlock`), never counted among the rare sizes (a city has many). A complex of a block without a free one
   * becomes one of the place's lot; without either, the plan keeps none.
   */
  private async claimComplexBlock(ch: Chunk, plan: ChunkPlan): Promise<void> {
    const S = this.config.chunkSize;
    const all = (plan.structures ?? []).map(readStructure);
    const at = all.findIndex((s) => s.complex !== undefined);
    const asked = all[at];
    const mod = this.complexModule();
    const first = mod?.massings.find((m) => m.name === asked.complex);
    const lot = mod && first?.ground === 'block' ? massingFor(mod, 'lot', hash32(this.config.seed, ch.cx, ch.cy, 5921), quarterOf(mod, asked.quarter)) : undefined;
    for (const m of [first, lot]) {
      if (!m) continue;
      const shape = complexShapeFor(groundTiles(m.ground), m.ground, S);
      if (!shape) continue;
      for (const b of blocksAround(ch.cx, ch.cy, shape)) {
        if (reservedCells(b, S, ch.cx, ch.cy).size === S * S || !this.blockFree(b, ch)) continue;
        const others = blockPlaces(b).filter(([cx, cy]) => cx !== ch.cx || cy !== ch.cy);
        const saved = await Promise.all(others.map(([cx, cy]) => this.chunkStore.load(this.recordKey({ cx, cy, key: this.chunkKey(cx, cy) } as Chunk)).catch(() => undefined)));
        // Checked again after the wait: another place may have been taken meanwhile.
        if (saved.some(Boolean) || !this.alive(ch) || !this.blockFree(b, ch)) continue;
        const block: Block = { ...markOf(b), anchor: ch.key };
        this.blocks.set(blockKey(block), block);
        this.blockAnchors.set(blockKey(block), plan);
        plan.block = markOf(b);
        plan.structures = [{ ...asked, concept: m.concept, complex: m.name }, ...all.filter((_, i) => i !== at)];
        for (const [cx, cy] of others) {
          const there = this.chunks.get(this.chunkKey(cx, cy));
          if (there) there.held = false;
        }
        this.council.say('kernel', 'info', `luogo ${ch.key}: «${m.concept}», un complesso, prende il lotto di ${sideOf(b)} × ${sideOf(b)} luoghi da ${b.x},${b.y}`, 'cartographer', 'chunk.plan');
        await Promise.all(others.map(([cx, cy]) => this.chunkStore.save(this.recordKey({ cx, cy, key: this.chunkKey(cx, cy) } as Chunk), { plan: this.blockPlan(b, plan) }).catch(() => undefined)));
        return;
      }
    }
    plan.structures = all.filter((_, i) => i !== at);
  }

  /**
   * Whether one more new place may be planned now: alone always; in a multiplayer universe at most
   * `ai.placesPerMinute` in a minute of the world, for everyone together (T40, costs).
   */
  private chunkQuota(): boolean {
    // Alone the lobby's quota does not apply; the master's pace still does (T373): slower, or none at all.
    const most = placesPerMinute(this.pace, this.manyPlayers() ? (this.config.ai.placesPerMinute ?? Kernel.CHUNKS_PER_MINUTE) : Infinity);
    if (most === Infinity) return true;
    this.chunksMade = this.chunksMade.filter((t) => this.time - t < 60);
    return this.chunksMade.length < most;
  }

  private terrainSummary(draft: string): string {
    const counts: Record<string, number> = {};
    for (const c of draft) counts[c] = (counts[c] ?? 0) + 1;
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([c, n]) => `${this.palette[c]?.name ?? c} ${Math.round((n / draft.length) * 100)}%`)
      .join(', ');
  }

  /** The atlas of the world's files, read once for every text it has (the pump asks of it at every tick, T375). */
  private atlasNow(): Atlas {
    const text = this.files[ATLAS_FILE];
    if (!this.atlasRead || this.atlasRead.text !== text) this.atlasRead = { text, atlas: readAtlas(this.files) };
    return this.atlasRead.atlas;
  }
  private atlasRead?: { text: string | undefined; atlas: Atlas };

  /** The region of the master a place falls in (T375), if any: the first place is nobody's. */
  private masterRegionOf(ch: Pick<Chunk, 'cx' | 'cy'>): Region | undefined {
    if (ch.cx === 0 && ch.cy === 0) return undefined;
    const r = regionAt(this.atlasNow(), ch.cx, ch.cy);
    return r?.master ? r : undefined;
  }

  /**
   * The plan of a place in a filler region (T375, D54.6): the environment the master chose, laid out from its program with the place's seed
   * (`layoutOf`, as every plan: the gates and the paths the kernel digs keep it connected, rule 10), the region's name; no thing, person, rune
   * or structure asked, no card: nothing was written for it.
   */
  private fillerPlan(region: Region): ChunkPlan {
    const description = region.description || this.content.layouts[region.environment]?.description || '';
    // The roughness the master said for the region (T474) is the plan's, as for a place the Cartographer plans there.
    const roughness = regionRoughness(region);
    return { place: { name: region.name, description }, layout: region.environment, objects: [], ground: [], fresh: [], runes: [], vpt: STRUCTURE_VPT, swim: true, climates: true, nature: true, streets: true, cuts: true, strataDepth: STRATA_DEPTH, ...(roughness ? { roughness } : {}) };
  }

  /** Whether a draft is all open sea (T441): every tile deep water one swims. */
  private openSea(draft: string): boolean {
    if (!draft.length) return false;
    for (const c of new Set(draft)) {
      const p = terrainPhysics(this.palette[c]);
      if (p.cross !== 'swim' || p.depth !== 'deep') return false;
    }
    return true;
  }

  /** Whether a draft is all the void (T445): nothing but stars. */
  private allVoid(draft: string): boolean {
    return draft.length > 0 && [...new Set(draft)].every((c) => isVoid(this.palette[c]));
  }

  /** The plan of a place of open sea (T441), or of the void (T445): its name in the language of the world, no environment, nothing in it; the kernel's. */
  private seaPlan(empty = false): ChunkPlan {
    return { place: { ...(empty ? OPEN_VOID : OPEN_SEA)[languageOf(this.files)] }, layout: '', objects: [], ground: [], fresh: [], runes: [], vpt: STRUCTURE_VPT, swim: true, climates: true, nature: true, streets: true, cuts: true, strataDepth: STRATA_DEPTH };
  }

  /** The island a place stands on in an archipelago (T441), or its station or asteroid in the void (T445), with its region of the atlas if the Cartographer has named it. */
  private islandUnder(ch: Pick<Chunk, 'cx' | 'cy'>): { island: Island; region?: Region } | undefined {
    const lattice = this.lattice(ch.cx);
    if (!lattice) return undefined;
    const island = islandOfPlace(this.config.seed, ch.cx, ch.cy, this.config.chunkSize, lattice);
    return island && { island, region: islandRegion(this.atlasNow(), island.id) };
  }

  /**
   * The Cartographer names an island (T441, ADR-0229) when it plans the first place on it: a region of the atlas that says the island (`island`),
   * its centre and its reach in places, the environment of that first place; never its shape, which is the kernel's. A name out of the world
   * (`metaBreak`) or not a line of text is left, and the next place on the island asks again. Once named, an island is never named again.
   */
  private nameIsland(island: Island, said: unknown, environment: string): void {
    const atlas = readAtlas(this.repo.working);
    if (islandRegion(atlas, island.id) || !said || typeof said !== 'object') return;
    const s = said as { name?: unknown; description?: unknown };
    const name = cleanText(s.name, MASTER_REGION_LIMITS.name, 'il nome');
    const description = s.description === undefined || s.description === '' ? { text: '' } : cleanText(s.description, MASTER_REGION_LIMITS.description, 'la descrizione');
    const words = wordsOf(this.files);
    const lang = languageOf(this.files);
    const out = 'error' in name ? name.error : 'error' in description ? description.error : metaBreak(name.text, words, lang) ?? (description.text ? metaBreak(description.text, words, lang) : undefined);
    if (out || 'error' in name || 'error' in description) {
      this.council.say('kernel', 'scarta', `isola ${island.id}: ${out ?? 'nome non valido'}`, 'cartographer', 'chunk.plan');
      return;
    }
    const { center, radius } = islandPlaces(island, this.config.chunkSize);
    atlas.regions.push({ id: `island-${island.id}`, name: name.text, description: description.text, environment, center, radius, island: island.id });
    this.repo.write(ATLAS_FILE, writeAtlas(atlas));
    this.applyFiles({ ...this.repo.working });
    this.repo.commit(`cartografo: ${island.islet ? 'isolotto' : 'isola'} «${name.text}»`, 'agent');
    this.council.say('cartographer', 'propone', `${island.islet ? 'isolotto' : 'isola'} «${name.text}» (${center.join(',')})`, undefined, 'chunk.plan');
  }

  /**
   * What the Cartographer is told of a place's relief (T474, ADR-0250; T475, ADR-0256): from its draft as if alone (its levels and the rise
   * of the tests), laid out bare, the enclaves its network keeps with the roughness of the master's region or of its relief, plus (in
   * true-relief worlds) its elevation range, cliffs and buildable terraces. Undefined for a plain hills place without enclaves, or a flat
   * place/open sea in true relief: nothing is said, and `enclave` enters the schema only when `enclaves >= 1`.
   */
  private draftRelief(ch: Chunk): PlanContext['relief'] {
    const S = this.config.chunkSize;
    const liquid = (code: string) => this.palette[code]?.layer === 'liquid';
    const relief = this.relief;
    const keepCliffs = relief.hasCliffs(ch.cx * S);
    const field = worldLevels([{ cx: ch.cx, cy: ch.cy, tiles: ch.draft, draft: ch.draft }], S, liquid, (c, r) => relief.level(c, r), this.seaLevel, undefined, keepCliffs)[0];
    const levels = Int16Array.from(field);
    this.riseOn(ch, levels, ch.draft, []);
    const steep = steepOf(levels, S, (i) => liquid(ch.draft[i]));
    if (!keepCliffs && !steep) return undefined;
    let bare: LayoutResult;
    try {
      bare = layout(this.rows(ch.draft), this.palette, { cx: ch.cx, cy: ch.cy, seed: this.config.seed, pathCode: this.pathCode(), swim: true, ...(keepCliffs ? { levels } : {}) });
    } catch {
      return undefined;
    }
    const tiles = bare.grid.join('');
    const ground = this.groundOfPlace(tiles, levels, [], true);
    const roughness = regionRoughness(this.masterRegionOf(ch)) ?? roughnessOf(ground);
    const kept = keptPass(roughness, true) >= 0 ? placeNetwork(ground, bare.start, bare.mustReach, { roughness, climb: true }).enclaves.filter((e) => e.kept) : [];
    if (!keepCliffs) {
      if (!kept.length) return undefined;
      let walked = 0;
      for (let i = 0; i < S * S; i++) if (ground.walked(i)) walked++;
      const share = kept.reduce((a, e) => a + e.walked, 0) / Math.max(1, walked);
      return { roughness, enclaves: kept.length, share, means: meansOf(Math.max(...kept.map((e) => e.pass))) };
    }
    let walked = 0, lo = Infinity, hi = -Infinity, cliffs = 0;
    for (let i = 0; i < S * S; i++) {
      const w = ground.walked(i);
      const sw = ground.swum(i);
      if (w) {
        walked++;
        if (levels[i] < lo) lo = levels[i];
        if (levels[i] > hi) hi = levels[i];
      }
      if (!w && !sw) continue;
      const c = i % S;
      for (const n of [c + 1 < S ? i + 1 : -1, i + S < S * S ? i + S : -1]) {
        if (n < 0 || (!ground.walked(n) && !ground.swum(n)) || (sw && ground.swum(n))) continue;
        if (Math.abs(levels[i] - levels[n]) > STEP) cliffs++;
      }
    }
    if (!kept.length && cliffs === 0 && (!Number.isFinite(lo) || hi - lo <= FLAT_SPAN)) return undefined;
    // Count distinct walkable terraces (step-connected plateaus of at least 9 tiles, large enough for a building).
    const seen = new Uint8Array(S * S);
    let terraces = 0;
    for (let i = 0; i < S * S; i++) {
      if (seen[i] || !ground.walked(i)) continue;
      const q = [i];
      seen[i] = 1;
      for (let h = 0; h < q.length; h++) {
        const u = q[h], c = u % S, r = (u - c) / S;
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nc = c + dc, nr = r + dr;
          if (nc < 0 || nr < 0 || nc >= S || nr >= S) continue;
          const v = nr * S + nc;
          if (seen[v] || !ground.walked(v) || Math.abs(levels[u] - levels[v]) > STEP) continue;
          seen[v] = 1;
          q.push(v);
        }
      }
      if (q.length >= 9) terraces++;
    }
    const share = kept.reduce((a, e) => a + e.walked, 0) / Math.max(1, walked);
    const means = kept.length ? meansOf(Math.max(...kept.map((e) => e.pass))) : 'jump';
    return { roughness, enclaves: kept.length, share, means, ...(Number.isFinite(lo) ? { low: lo - this.seaLevel, high: hi - this.seaLevel } : {}), cliffs, terraces };
  }

  /**
   * Summarizes the seabed of a draft place in a true-relief world (T480, ADR-0259) for the Cartographer's `PlanContext.seabed`:
   * only when the place lies in a true-relief band and has at least 4 interior swimmable water tiles; undefined otherwise.
   */
  private draftSeabed(ch: Chunk): PlanContext['seabed'] {
    const S = this.config.chunkSize;
    if (!this.relief.hasCliffs(ch.cx * S)) return undefined;
    let tiles = 0, deep = 0, reef = 0, maxDepth = 0;
    const strataNames = new Set<string>();
    const topRow = this.strataOf(ch)[0] ?? '';
    for (let r = 1; r < S - 1; r++) {
      for (let c = 1; c < S - 1; c++) {
        const i = r * S + c;
        const code = ch.draft[i] ?? '';
        const t = this.palette[code];
        if (t?.layer !== 'liquid' || crossingOf(t) !== 'swim') continue;
        tiles++;
        const col = ch.cx * S + c, row = ch.cy * S + r;
        const rawLv = this.relief.level(col, row);
        const rawBed = this.relief.bed(col, row);
        const surf = Math.max(this.seaLevel, rawLv);
        const b = t.depth === 'reef' ? surf - 1 : rawLv < this.seaLevel ? rawBed : rawBed < rawLv ? surf - (rawLv - rawBed) : surf - (t.depth === 'deep' ? 8 : DEEP);
        const d = Math.max(1, surf - Math.max(-RELIEF_DEPTH, Math.min(surf - 1, b)));
        if (d > maxDepth) maxDepth = d;
        if (t.depth === 'reef' || d <= 1) reef++;
        else if (d >= 6 || t.depth === 'deep') deep++;
        const topDef = topRow[i] ? this.strata[topRow[i]!] : undefined;
        const bs = bedStratum(t, d, topDef, this.strata);
        if (bs?.name) strataNames.add(bs.name);
      }
    }
    if (tiles < 4) return undefined;
    return { tiles, deep, reef, maxDepth, strata: [...strataNames].slice(0, 4) };
  }

  /**
   * The codes of the climates a world (or the planet of a band) does not admit that a program of an environment writes (T510, ADR-0261): the
   * snow of the «Alture della Brina» in the Far West. Such an environment is not offered for a new place, and a new one is not taken.
   */
  offClimateWrites(program: MjNode | undefined, band = 0): string[] {
    const off = offClimate(natureOfBand(this.config.nature, band));
    if (!off.size || !program) return [];
    let written: Set<string>;
    try {
      written = writtenCodes(program);
    } catch {
      return [];
    }
    return [...off.keys()].filter((c) => written.has(c));
  }

  /** Why the kernel does not take a new environment of this world (T510): it writes a code of a climate the world does not admit. */
  private climateErrors(id: string, program: MjNode | undefined, palette: Record<string, TerrainDef> = this.palette): string[] {
    const off = this.offClimateWrites(program);
    return off.length ? [`${id}: scrive ${off.map((c) => `«${palette[c]?.name ?? c}» (${c})`).join(', ')}, che in questo mondo non c'è: usa altri terreni`] : [];
  }

  /**
   * Environments that belong to a region of the atlas are used only there; the rest anywhere. An environment that writes a climate the world
   * does not admit (T510) is offered to no new place, its region's places included: they take the others.
   */
  private environmentsFor(ch: Chunk): { environments: Array<{ id: string; name: string; description: string; environment: string }>; region?: Region } {
    const band = this.bandOf(ch.cx);
    const every = Object.entries(this.content.layouts).map(([id, l]) => ({ id, name: l.name, description: l.description, environment: l.environment }));
    const fit = every.filter((l) => !this.offClimateWrites(this.content.layouts[l.id]?.program, band).length);
    const all = fit.length ? fit : every;
    const atlas = this.atlasNow();
    const region = ch.cx === 0 && ch.cy === 0 ? undefined : regionAt(atlas, ch.cx, ch.cy);
    if (region && all.some((l) => l.id === region.environment)) return { environments: all.filter((l) => l.id === region.environment), region };
    // The master's regions do not take their environment away from the rest of the world (T375): nor the islands' (T441): only the Cartographer's regions are regional.
    const regional = new Set(atlas.regions.filter((r) => !r.master && r.island === undefined).map((r) => r.environment));
    const free = all.filter((l) => !regional.has(l.id));
    return { environments: free.length ? free : all };
  }

  /**
   * The Cartographer's plan of a new place, or, when it fails (three invalid answers, an error), the place composed by the kernel from the
   * library (T660, `composedRaw`). Undefined when the budget stopped it (T457, ADR-0231: the session's text, the day's cap of the gate, a key
   * without credit): the place stays a draft and is asked again when there is budget. Null when it failed and the library has nothing to
   * compose it with: a draft too.
   */
  private async makePlan(ch: Chunk): Promise<ChunkPlan | undefined | null> {
    const start = ch.cx === 0 && ch.cy === 0;
    const { environments, region } = this.environmentsFor(ch);
    const neighbors = [[0, -1], [0, 1], [-1, 0], [1, 0]]
      .map(([dx, dy]) => this.chunks.get(this.chunkKey(ch.cx + dx, ch.cy + dy)))
      .filter((n): n is Chunk => !!n?.place)
      .map((n) => ({ place: n.place!.name, layout: n.plan?.layout ?? '' }));
    const catalog = this.catalogFor(ch);
    const placeable = new Set(catalog.map((c) => c.id));
    const rides = new Set(catalog.filter((c) => c.kind === 'vehicle').map((c) => c.id));
    // On an island of an archipelago (T441): its name, or the Cartographer names it with the first place on it.
    const under = this.islandUnder(ch);
    const body = under?.island.body ? { body: under.island.body } : {};
    const island = under && (under.region ? { name: under.region.name, description: under.region.description, ...body } : { islet: !!under.island.islet, across: Math.max(1, Math.round((2 * under.island.radius) / this.config.chunkSize)), ...body });
    // On a planet of a void world (T450): its name and traits, so the Cartographer designs a surface place, not a station.
    const band = this.bandOf(ch.cx);
    const pDef = band >= 1 ? this.planets()[band - 1] : undefined;
    const planet = pDef
      ? {
          name: pDef.name || planetName(planetSeed(this.config.seed, band, pDef)),
          gravity: pDef.gravity,
          sky: pDef.sky,
          day: pDef.day,
          ...(pDef.climates?.length ? { climates: [...pDef.climates] } : {}),
        }
      : undefined;
    let feedback = '';
    for (let attempt = 0; attempt < 3 && environments.length; attempt++) {
      try {
        const raw = await planChunk(this.council, {
          cx: ch.cx, cy: ch.cy, terrain: this.terrainSummary(ch.draft), neighbors, layouts: environments, catalog,
          fragments: this.fragments.map((f) => f.line), wanted: [...this.wanted].map((id) => this.itemInfo(id).name).slice(0, 8), start, attempt, feedback,
          region: region ? { name: region.name, description: region.description } : undefined,
          ...(island ? { island } : {}),
          ...(planet ? { planet } : {}),
          rari: this.rareAllowed(ch),
          // The structures the world has, the brought ones among them (T495): asked again by their concept; a new one only under the hour's ceiling.
          known: this.knownStructures(this.rareAllowed(ch)),
          // Where its draft keeps enclaves (T474) or has a seabed in true relief (T480): offered only then.
          ...(() => {
            const relief = this.draftRelief(ch);
            const seabed = this.draftSeabed(ch);
            return { ...(relief ? { relief } : {}), ...(seabed ? { seabed } : {}) };
          })(),
          newStructures: this.newStructureAllowed(),
          freshWanted: this.newStructureAllowed() && this.plansSinceFresh >= FRESH_EVERY - 1,
          chi: ch.chi,
        });
        const verdict = this.validator.validatePlan(raw, new Set(environments.map((l) => l.id)), placeable, rides);
        if (verdict.errors.length) {
          feedback = verdict.errors.join('; ');
          this.council.say('kernel', 'scarta', `luogo ${ch.key}: ${feedback} → rigenero`, 'cartographer', 'chunk.plan');
          continue;
        }
        if (verdict.dropped.length) this.council.say('kernel', 'scarta', `(${ch.key}) ${verdict.dropped[0]}${verdict.dropped.length > 1 ? ` (+${verdict.dropped.length - 1})` : ''}`, 'cartographer', 'chunk.plan');
        const plan = verdict.plan;
        if (under && !under.region) this.nameIsland(under.island, (raw as { island?: unknown }).island, plan.layout);
        this.council.say('cartographer', 'propone', `(${ch.key}) «${plan.place.name}» — ${this.content.layouts[plan.layout]?.name}: ${plan.objects.length} cose, ${plan.ground.length} a terra, ${plan.runes.length} rune${plan.fresh.length ? `, chiede «${plan.fresh[0].concept}»` : ''}`, undefined, 'chunk.plan');
        return plan;
      } catch (e) {
        this.council.say('cartographer', 'errore', `(${ch.key}) ${(e as Error).message}`, undefined, 'chunk.plan');
        if (e instanceof BudgetError) return undefined;
      }
    }
    if (feedback) this.noteShortfall({ request: 'il piano di un luogo', who: ch.chi, agent: 'cartographer', task: 'chunk.plan', outcome: 'invalid', reason: feedback });
    return this.composedRaw(ch) ?? null;
  }

  /** A universe without a geography gets one (the Cartographer may redraw it); explored places stay. */
  ensureAtlas(): void {
    if (this.files[ATLAS_FILE] || !Object.keys(this.content.layouts).length) return;
    const explored = new Set([...this.chunks.values()].filter((c) => c.stage === 'planned').map((c) => c.key));
    const atlas = defaultAtlas(this.content.layouts, explored, this.config.seed);
    this.repo.write(ATLAS_FILE, writeAtlas(atlas));
    this.applyFiles({ ...this.repo.working });
    this.repo.commit(`atlante: ${atlas.regions.length} regioni`, 'agent');
    this.council.say('cartographer', 'propone', `atlante del mondo: ${atlas.regions.map((r) => `${r.name} (${r.center.join(',')})`).join(', ')}`, undefined, 'atlas');
  }

  private explored(): Set<string> {
    return new Set([...this.chunks.values()].filter((c) => c.stage === 'planned').map((c) => c.key));
  }

  /** Genesis: the Cartographer draws the geography of the new world (and names its planets, T450). */
  async drawGenesisAtlas(): Promise<void> {
    const layouts = Object.entries(this.content.layouts).map(([id, l]) => ({ id, name: l.name, description: l.description }));
    const planets = this.planets();
    let atlasDraft: Awaited<ReturnType<typeof drawAtlas>>;
    try {
      atlasDraft = await drawAtlas(this.council, layouts, planets);
    } catch (e) {
      this.council.say('cartographer', 'errore', `atlante: ${(e as Error).message}`, undefined, 'genesis.atlas');
      atlasDraft = { regions: [], planets: [] };
    }
    const drafts = atlasDraft.regions;
    // Planet names (T450, ADR-0236): validated for clean text and fourth wall before writing into universe.json → nature.planets.
    if (planets.length && atlasDraft.planets.length) {
      const words = wordsOf(this.repo.working);
      const lang = languageOf(this.repo.working);
      const nextPlanets = planets.map((p) => ({ ...p }));
      let changed = false;
      for (const p of atlasDraft.planets) {
        if (p.band < 1 || p.band > nextPlanets.length) continue;
        const clean = cleanText(p.name, PLANET_ACCEPTS.name, 'il nome');
        if (!('text' in clean) || !clean.text || metaBreak(clean.text, words, lang)) continue;
        nextPlanets[p.band - 1] = { ...nextPlanets[p.band - 1]!, name: clean.text };
        changed = true;
      }
      if (changed) {
        const nextNature = repairNature({ ...this.config.nature, planets: nextPlanets });
        this.worldNature = nextNature;
        this.config = { ...this.config, nature: nextNature };
        let raw: Record<string, unknown> = {};
        try {
          raw = internalFields('config', JSON.parse(this.repo.working['universe.json'] ?? '{}'));
        } catch {
          raw = {};
        }
        this.writeCommanded('universe.json', JSON.stringify({ ...raw, nature: nextNature }, null, 2) + '\n');
        this.council.say('cartographer', 'propone', `pianeti: ${(nextNature.planets ?? []).map((p, i) => p.name || planetName(planetSeed(this.config.seed, i + 1, p))).join(', ')}`, undefined, 'genesis.atlas');
      }
    }
    const atlas = { regions: [] as Region[] };
    for (const d of drafts) {
      const raggio = Math.max(1, Math.min(3, Math.round(d.radius) || 1));
      const centro = placeRegion(atlas, [0, 0], d.direction, Math.max(2, Math.min(14, Math.round(d.distance) || 4)), raggio, new Set());
      atlas.regions.push({ id: `${d.environment}-${atlas.regions.length}`, name: String(d.name).slice(0, 40), description: String(d.description).slice(0, 200), environment: d.environment, center: centro, radius: raggio });
    }
    const final = atlas.regions.length >= 3 ? atlas : defaultAtlas(this.content.layouts, new Set(), this.config.seed);
    this.repo.write(ATLAS_FILE, writeAtlas(final));
    this.applyFiles({ ...this.repo.working });
    this.council.say('cartographer', 'propone', `geografia: ${final.regions.map((r) => `${r.name} (${directionWord(direction(r.center[0], r.center[1]))})`).join(', ')}`, undefined, 'genesis.atlas');
  }

  /**
   * Genesis (T661, ADR-0345): the Cartographer writes the distributions of the weights (`drawDistributions`) for the regions it has just drawn
   * and the commons. What is written badly goes back to it once with the reasons (`distributionsErrors`, rule 2); then what holds is kept, one
   * distribution at a time, and the regions take only a distribution the module has. Nothing holds: no module, the fallback weights (L1).
   */
  async drawGenesisDistributions(): Promise<void> {
    const path = `modules/${DISTRIBUTIONS_MODULE}/manifest.json`;
    const atlas = this.atlasNow();
    const regions = atlas.regions.filter((r) => !r.master && r.island === undefined);
    const environments = Object.entries(this.content.layouts).map(([id, l]) => ({ id, name: l.name, description: l.description, ...(readBiomes(l.biome) ? { biome: readBiomes(l.biome) } : {}) }));
    const quarters = this.complexModule()?.quarters.filter((q) => q.band === undefined).map((q) => q.name) ?? [];
    const ctx = { environments: new Set(environments.map((e) => e.id)), quarters: new Set(quarters) };
    let feedback = '';
    let best: { distributions: unknown[]; commons?: unknown; regions: Record<string, string> } | undefined;
    for (let attempt = 0; attempt < 2 && environments.length; attempt++) {
      let draft: Awaited<ReturnType<typeof drawDistributions>>;
      try {
        draft = await drawDistributions(this.council, { regions: regions.map((r) => ({ name: r.name, description: r.description, environment: r.environment })), environments, quarters, feedback });
      } catch (e) {
        this.council.say('cartographer', 'errore', `distribuzioni: ${(e as Error).message}`, undefined, DISTRIBUTIONS_TASK);
        break;
      }
      const errors = distributionsErrors(draft, ctx);
      const ids = new Set(draft.distributions.map((d) => d.id));
      for (const [region, id] of Object.entries(draft.regions)) if (!ids.has(id)) errors.push(`regions: «${region}» prende «${id}», che non è fra le distribuzioni`);
      // What holds, one distribution at a time: the commons whole or not at all.
      const held = draft.distributions.filter((d) => !distributionsErrors({ distributions: [d] }, ctx).length);
      const unique = held.filter((d, i) => held.findIndex((x) => x.id === d.id) === i);
      const commons = draft.commons && !distributionsErrors({ commons: draft.commons }, ctx).length ? draft.commons : undefined;
      best = { distributions: unique, ...(commons ? { commons } : {}), regions: draft.regions };
      if (!errors.length) break;
      feedback = errors.slice(0, 12).join('; ');
      this.council.say('kernel', 'scarta', `distribuzioni: ${feedback}`, 'cartographer', DISTRIBUTIONS_TASK);
    }
    if (!best || (!best.distributions.length && !best.commons)) {
      if (this.repo.working[path] !== undefined) this.repo.write(path, null);
      this.applyFiles({ ...this.repo.working });
      this.council.say('cartographer', 'errore', 'distribuzioni: nessuna regge, i luoghi si compongono coi pesi di ripiego', undefined, DISTRIBUTIONS_TASK);
      return;
    }
    const manifest = { id: DISTRIBUTIONS_MODULE, name: 'Distribuzioni dei pesi', kind: 'data', origin: 'genesi', distributions: best.distributions, ...(best.commons ? { commons: best.commons } : {}) };
    const parsed = this.validator.parseManifest(path, JSON.stringify(manifest));
    if (parsed.errors.length) {
      this.council.say('kernel', 'scarta', `distribuzioni: ${parsed.errors.join('; ')}`, 'cartographer', DISTRIBUTIONS_TASK);
      return;
    }
    this.repo.write(path, JSON.stringify(manifest, null, 2) + '\n');
    const kept = new Set(best.distributions.map((d) => (d as { id: string }).id));
    const next: Atlas = { regions: atlas.regions.map((r): Region => {
      const { distribution: _, ...rest } = r;
      const id = !r.master && r.island === undefined ? best!.regions[r.name] : undefined;
      return id && kept.has(id) ? { ...rest, distribution: id } : rest;
    }) };
    this.repo.write(ATLAS_FILE, writeAtlas(next));
    this.applyFiles({ ...this.repo.working });
    const named = next.regions.filter((r) => r.distribution).length;
    this.council.say('cartographer', 'propone', `distribuzioni: ${best.distributions.map((d) => (d as { name: string }).name).join(', ')}${best.commons ? '; le terre comuni' : ''}; ${named} regioni pesate`, undefined, DISTRIBUTIONS_TASK);
  }

  /**
   * "Un bosco degli elfi": the Cartographer writes the environment (rules, stamps, new terrains if
   * needed), the validator test-runs it, and it is placed on the atlas in an unexplored direction.
   */
  async createEnvironment(request: string): Promise<{ ok: boolean; summary: string }> {
    const chi = this.payerNow();
    const pc = this.wandererCarpet();
    const S = this.config.chunkSize;
    const here: [number, number] = [Math.floor(pc.x / S), Math.floor(pc.y / S)];
    const layouts = Object.entries(this.content.layouts).map(([id, l]) => ({ id, name: l.name, description: l.description }));
    let feedback = '';
    for (let attempt = 0; attempt < 2; attempt++) {
      let d;
      try {
        d = await designEnvironment(this.council, request, { palette: this.palette, layouts, here: this.chunkHere()?.name ?? 'qui', stamps: STAMP_SHAPES, feedback });
      } catch (e) {
        this.noteShortfall({ request: request, who: chi, agent: 'cartographer', task: 'cartographer.environment', outcome: 'error', reason: (e as Error).message });
        return { ok: false, summary: `Il Cartografo non riesce: ${(e as Error).message}` };
      }
      // New terrains: one free character each, a known layer.
      const palette = { ...this.palette };
      const added: Record<string, TerrainDef> = {};
      const free = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'].filter((c) => !palette[c]);
      for (const t of d.terrains) {
        if (!['ground', 'floor', 'wall', 'door', 'liquid', 'vegetation', 'rock'].includes(t.terrain.layer ?? '')) continue;
        const code = t.code && !palette[t.code] && t.code !== '?' && t.code !== VOID_CODE && /\S/.test(t.code) ? t.code : free.shift();
        if (!code) break;
        palette[code] = added[code] = t.terrain;
        // A model's own code for the terrain may appear in its program: map it to the one assigned.
        if (t.code && t.code !== code && d.program) d.program = JSON.parse(JSON.stringify(d.program).split(`"${t.code}"`).join(`"${code}"`));
      }
      let layoutId = d.reuse;
      if (!layoutId) {
        const notes: string[] = [];
        const program = repairProgram(d.program, notes);
        let id = d.id;
        while (this.content.layouts[id]) id += '_';
        const def = program ? { name: d.name, description: d.description, environment: d.environment, program, ...(d.air === false ? { air: false as const } : {}) } : undefined;
        const errs = def ? [...this.climateErrors(id, def.program, palette), ...this.validator.validateEnvironment(id, def, palette, this.sampleDrafts(), this.strata)] : ['programma mancante o incomprensibile'];
        if (errs.length) {
          feedback = errs.join('; ');
          this.council.say('kernel', 'scarta', `ambiente «${d.name}»: ${feedback}`, 'cartographer', 'cartographer.environment');
          continue;
        }
        layoutId = id;
        const tp = this.terrain?.manifestPath;
        if (tp && Object.keys(added).length) {
          const tm = JSON.parse(this.repo.working[tp]);
          tm.tiles = { ...tm.tiles, ...added };
          this.repo.write(tp, JSON.stringify(tm, null, 2) + '\n');
        }
        const lp = [...this.modules.values()].find((m) => m.manifest.layouts)?.manifestPath ?? 'modules/world.layouts/manifest.json';
        const lm = JSON.parse(this.repo.working[lp] ?? '{"id":"world.layouts","name":"Ambienti","kind":"data","layouts":{}}');
        lm.layouts = { ...(lm.layouts ?? {}), [id]: def };
        this.repo.write(lp, JSON.stringify(lm, null, 2) + '\n');
      }
      const atlas = readAtlas(this.repo.working);
      const centro = placeRegion(atlas, here, d.region.direction, d.region.distance, d.region.radius, this.explored());
      const region: Region = { id: `${layoutId}-${atlas.regions.length}`, name: d.region.name, description: d.region.description || d.description, environment: layoutId, center: centro, radius: d.region.radius };
      atlas.regions.push(region);
      this.repo.write(ATLAS_FILE, writeAtlas(atlas));
      this.applyFiles({ ...this.repo.working });
      const dist = Math.max(Math.abs(centro[0] - here[0]), Math.abs(centro[1] - here[1]));
      const where = `${directionWord(direction(centro[0] - here[0], centro[1] - here[1]))}, a ${dist} luoghi da qui`;
      const c = this.commitContent(`cartografo: ${region.name} (${where})`, 'cartographer.environment', 'cartographer');
      const summary = `«${region.name}» — ${region.description.replace(/\.$/, '')}. Si trova a ${where}.${Object.keys(added).length ? ` Terreni nuovi: ${Object.values(added).map((t) => t.name).join(', ')}.` : ''}`;
      this.council.say('cartographer', 'approva', `${summary} (commit ${c.id})`, undefined, 'cartographer.environment');
      return { ok: true, summary };
    }
    this.noteShortfall({ request: request, who: chi, agent: 'cartographer', task: 'cartographer.environment', outcome: 'invalid', reason: feedback });
    return { ok: false, summary: `Il Cartografo non è riuscito a scrivere un ambiente valido: ${feedback}` };
  }

  /**
   * What the Cartographer's atlas shows, without generating anything: places planned (ever, from the
   * universe's maps, and now), places only sketched (drafts loaded, not yet planned), the regions, you.
   */
  async atlasView(): Promise<{ planned: Array<{ cx: number; cy: number; name: string; layout: string }>; drafts: Array<{ cx: number; cy: number }>; regions: Region[]; here: { cx: number; cy: number }; players: Array<PlayerSpot & { cx: number; cy: number }> }> {
    const S = this.config.chunkSize;
    const planned = new Map<string, { cx: number; cy: number; name: string; layout: string }>();
    const prefix = this.recordKey({ cx: 0, cy: 0, key: '' } as Chunk).replace(/[:,]/g, '_');
    for (const m of (await this.repo.backend?.listMaps?.().catch(() => [])) ?? []) {
      if (!m.file.startsWith(prefix)) continue;
      const parts = m.file.slice(prefix.length).split('_').map(Number);
      if (parts.length >= 2 && parts.every(Number.isFinite)) planned.set(`${parts[0]},${parts[1]}`, { cx: parts[0], cy: parts[1], name: m.name, layout: internalName('ambienti', m.layout) });
    }
    for (const ch of this.chunks.values()) if (ch.stage === 'planned' && ch.place) planned.set(ch.key, { cx: ch.cx, cy: ch.cy, name: ch.place.name, layout: ch.plan?.layout ?? '' });
    const drafts = [...this.chunks.values()].filter((c) => c.stage === 'draft' && !planned.has(c.key)).map((c) => ({ cx: c.cx, cy: c.cy }));
    // Seen from the studio, "here" is where the wanderer last stood in the world.
    const pc = this.corona.isInterior(this.wandererPos().x) ? this.lastWorld : this.wandererCarpet();
    // The players connected (T42c), each on their chunk.
    const players = this.players().map((p) => ({ ...p, cx: Math.floor(p.x / S), cy: Math.floor(p.y / S) }));
    return { planned: [...planned.values()], drafts, regions: readAtlas(this.files).regions, here: { cx: Math.floor(pc.x / S), cy: Math.floor(pc.y / S) }, players };
  }

  /** Where things are, seen from a carpet point: places nearby and regions of the atlas. */
  directionsAt(x: number, y: number): string[] {
    const S = this.config.chunkSize;
    const cx = Math.floor(x / S);
    const cy = Math.floor(y / S);
    const chunks = [...this.chunks.values()].filter((c) => c.place).map((c) => ({ name: c.place!.name, cx: c.cx, cy: c.cy }));
    return directionsFrom(readAtlas(this.files), chunks, cx, cy);
  }

  /** The tile the kernel digs paths with (and lays on lots). */
  private pathCode(): string {
    return this.palette.p ? 'p' : (Object.keys(this.palette).find((c) => c !== '?' && !this.palette[c].solid) ?? 'g');
  }

  /**
   * A plan laid out on its draft (deterministic): the environment's program, the guaranteed paths, the lots,
   * the Cartographer's edits. `quiet` for the model of places (T26): a program that fails there is not news.
   */
  private layoutOf(ch: Pick<Chunk, 'cx' | 'cy' | 'draft'>, plan: ChunkPlan, pathCode: string, quiet = false, program: MjNode | undefined = this.content.layouts[plan.layout]?.program): { result: LayoutResult; tiles: string; block?: BlockMark } {
    const S = this.config.chunkSize;
    let result: LayoutResult;
    // A place of a block (T370): the lot's cells reserved, the gates inside the block in the ring, the edge of the lot walked (`blockLayout`).
    const block = this.blockFor(ch, plan);
    // Quiet is the model of places: it shows the phases too.
    // The stamps of a plan of before (no `vpt`) are the ones it was drawn with (T407): its edits are per tile.
    // In the void the gates stand where the land goes on (T445, `voidGates`).
    const voidAt = this.config.nature.geography === 'void' && !this.bandOf(ch.cx) ? { gates: voidGates(this.config.seed, ch.cx, ch.cy, S) } : {};
    const blockAt = block ? this.blockLayout(block, ch) : undefined;
    // The land at the hatch of a landing (T448) is walked and reached from the gates, with the edge of a block's lot if there is one.
    const docked = this.dockApron(ch);
    const apron = docked.length ? { apron: new Set([...(blockAt?.apron ?? []), ...docked]) } : {};
    // In a true-relief world (T475), pass the place's base levels so stamps and building rules land on terraces and never straddle cliffs.
    const relief = this.relief;
    const trueLv = relief.hasCliffs(ch.cx * S)
      ? { levels: worldLevels([{ cx: ch.cx, cy: ch.cy, tiles: ch.draft, draft: ch.draft }], S, (code) => this.palette[code]?.layer === 'liquid', (c, r) => relief.level(c, r), this.seaLevel, undefined, true)[0] }
      : {};
    const opts = { cx: ch.cx, cy: ch.cy, seed: this.config.seed, pathCode, stages: quiet, vpt: plan.vpt === STRUCTURE_VPT ? STRUCTURE_VPT : TILE, swim: plan.swim === true, ...(plan.streets === true ? { street: this.content.layouts[plan.layout] ?? {} } : {}), ...voidAt, ...(blockAt ?? {}), ...apron, ...trueLv };
    try {
      result = layout(this.rows(ch.draft), this.palette, { ...opts, program });
    } catch (e) {
      if (!quiet) this.council.say('kernel', 'errore', `ambiente ${plan.layout} non eseguibile: ${(e as Error).message}`);
      result = layout(this.rows(ch.draft), this.palette, opts);
    }
    let tiles = result.grid.join('');
    for (const [tile, code] of Object.entries(plan.edits ?? {})) {
      const i = Number(tile);
      // Never on the void nor the void (T445): it is the kernel's.
      if (Number.isInteger(i) && i >= 0 && i < S * S && this.palette[code] && !isVoid(this.palette[code]) && !isVoid(this.palette[tiles[i]])) tiles = tiles.slice(0, i) + code + tiles.slice(i + 1);
    }
    // The lot of the block is ground, as every lot (ADR-0043): its structure is the wall.
    if (block) {
      const codes = [...tiles];
      for (const i of opts.reserved!) codes[i] = this.lotGround(ch.draft[i], pathCode);
      tiles = codes.join('');
    }
    return { result, tiles, ...(block ? { block } : {}) };
  }

  /** What a tile of a lot becomes (ADR-0043): its draft if that is ground one walks on, else the path. */
  private lotGround(draft: string, pathCode: string): string {
    const d = this.palette[draft];
    return d && !d.solid && (d.layer ?? 'ground') === 'ground' ? draft : pathCode;
  }

  /**
   * How a place of a block is laid out (T370, ADR-0206): the cells under the lot reserved, the gates of the edges inside the block in the
   * ring (`blockGates`), and the edge of the lot (the ring's tiles beside it, the place's border too) walked: whatever side the structure's
   * doors are on, they open on a path the place's gates reach (rule 10).
   */
  private blockLayout(b: BlockMark, ch: Pick<Chunk, 'cx' | 'cy'>): { reserved: Set<number>; gates: number[]; apron: Set<number> } {
    const S = this.config.chunkSize, seed = this.config.seed;
    const reserved = reservedCells(b, S, ch.cx, ch.cy);
    const l = lotIn(b, S, ch.cx, ch.cy);
    const apron = new Set<number>();
    for (let r = Math.max(0, l.y0 - 1); r <= Math.min(S - 1, l.y1 + 1); r++)
      for (let c = Math.max(0, l.x0 - 1); c <= Math.min(S - 1, l.x1 + 1); c++) if (!reserved.has(r * S + c)) apron.add(r * S + c);
    return { reserved, gates: blockGates(gates(ch.cx, ch.cy, S, seed), b, S, seed, ch.cx, ch.cy), apron };
  }

  /** The lot of a block in a place's cells, flat at the block's level (T370): for `chunkLevels` and the thin clients. */
  private blockLotBox(b: BlockMark, ch: Pick<Chunk, 'cx' | 'cy'>): LotBox {
    const S = this.config.chunkSize;
    const key = blockKey(b);
    let level = this.blockLevels.get(key);
    if (level?.relief !== this.relief || level.sea !== this.seaLevel) {
      const keepCliffs = this.relief.hasCliffs(b.x * S);
      level = { relief: this.relief, sea: this.seaLevel, level: blockLevel(b, S, (c, r) => this.relief.level(c, r), this.seaLevel, keepCliffs) };
      this.blockLevels.set(key, level);
    }
    return { ...lotIn(b, S, ch.cx, ch.cy), level: level.level };
  }
  private blockLevels = new Map<string, { relief: Relief; sea: number; level: number }>();

  /** Whether a module entity represents a solid obstacle when placed in the world. */
  isSolidModule(m?: ModuleEntry): boolean {
    if (!m || m.manifest.kind === 'item') return false;
    return !!m.manifest.physics?.solid && !m.manifest.physics?.pushable;
  }

  /**
   * Where a plan puts its runes and entities: reachable cells, inside or outside lots, never on gates or doors.
   * Deterministic, the same for the world and for the model of places (T26): what was already taken keeps its tile,
   * so the rest does not move. `pick` goes on for what comes later (entities forged for the place, items introduced).
   * With the network of the steps (T474, ADR-0250) reachable is what it joins: nothing the world gives as reachable stands in an enclave,
   * and what the Cartographer puts `enclave` stands in one the roughness kept (none: anywhere). With the relief of today the two are the same.
   */
  private placementsOf(ch: Pick<Chunk, 'cx' | 'cy' | 'key'>, plan: ChunkPlan, result: LayoutResult, net?: Network): Placements {
    const S = this.config.chunkSize;
    const rng = new Rng(hash32(this.config.seed, ch.cx, ch.cy, 991));
    const occupied = new Set<number>(result.gates);
    for (const b of result.lots) for (const d of b.doors) occupied.add(d);
    // The edge of the lot of a block stays clear (T370): the structure's doors open on it, whatever side they are on, and the ring goes round.
    const block = this.blockFor(ch, plan);
    if (block) for (const a of this.blockLayout(block, ch).apron) occupied.add(a);
    // A planet's pad (T449) stays clear: its capsule stands there.
    if (this.bandOf(ch.cx)) for (const a of this.dockApron(ch)) occupied.add(a);
    const indoorSet = new Set(result.lots.flatMap((b) => b.floor));
    // Only what a rise parts from the network leaves the cells of before (`apart`): with the relief of today, none.
    const reachable = net ? new Set([...result.reachable].filter((i) => net.apart[i] !== 1)) : result.reachable;
    const enclave = net ? net.enclaves.filter((e) => e.kept).flatMap((e) => e.cells).filter((i) => result.reachable.has(i) && !indoorSet.has(i)) : [];
    const reach = [...reachable];
    const indoor = reach.filter((i) => indoorSet.has(i));
    // What goes under (T417): on the floor of a lot whose structure has a cellar; else inside, as without one.
    const cellars = this.cellarLots({ ...ch, lots: result.lots }, plan);
    const belowSet = new Set(result.lots.flatMap((b, i) => (cellars.has(i) ? b.floor : [])));
    const below = indoor.filter((i) => belowSet.has(i));
    const outdoor = reach.filter((i) => !indoorSet.has(i) && this.palette[result.grid[Math.floor(i / S)][i % S]]?.layer !== 'door');
    // Interior swimmable water tiles for `where: 'underwater'` in true-relief worlds (T480, ADR-0259): prefer depth >= 2 levels.
    const hasBed = this.relief.hasCliffs(ch.cx * S);
    const underwaterAll: number[] = [];
    const underwaterDeep: number[] = [];
    if (hasBed) {
      for (let r = 1; r < S - 1; r++) {
        for (let c = 1; c < S - 1; c++) {
          const i = r * S + c;
          if (indoorSet.has(i)) continue;
          const code = result.grid[r][c];
          if (!this.isClearWater(code)) continue;
          underwaterAll.push(i);
          const col = ch.cx * S + c, row = ch.cy * S + r;
          const surf = Math.round(this.groundAt(col, row) / LEVEL);
          if (surf - this.bedLevelAt(col, row) >= 2) underwaterDeep.push(i);
        }
      }
    }
    const freeTiles = new Set<number>([...reachable, ...enclave]);
    const piers = result.piers;
    let arts = articulationPoints(freeTiles, S);
    const pick = (where: Where, solid = false): number | undefined => {
      if (where === 'underwater') {
        const deep = underwaterDeep.filter((i) => !occupied.has(i) && !piers.has(i));
        const wet = deep.length ? deep : underwaterAll.filter((i) => !occupied.has(i) && !piers.has(i));
        if (wet.length) {
          const tile = wet[rng.int(wet.length)];
          occupied.add(tile);
          return tile;
        }
      }
      const kept = where === 'enclave' ? enclave.filter((i) => !occupied.has(i)) : [];
      let pool = (kept.length ? kept : where === 'under' && below.length ? below : (where === 'inside' || where === 'under') && indoor.length ? indoor : (where === 'outside' || where === 'underwater') && outdoor.length ? outdoor : reach).filter((i) => !occupied.has(i));
      // Rule 10 (ADR-0064, ADR-0230, T505): no solid obstacle on articulation points nor on any tile of a pier (including its head, a leaf of `freeTiles`).
      if (solid) pool = pool.filter((i) => !arts.has(i) && !piers.has(i));
      if (!pool.length) return undefined;
      const tile = pool[rng.int(pool.length)];
      occupied.add(tile);
      if (solid) {
        freeTiles.delete(tile);
        arts = articulationPoints(freeTiles, S);
      }
      return tile;
    };

    // Runes: rare and precious, on a free reachable stretch of a row, anywhere in the chunk. Those that
    // touch the carpet only far from the start (you learn the logic before you can leave); sometimes a magic rune.
    const far = Math.max(Math.abs(ch.cx), Math.abs(ch.cy)) >= CARPET_RUNE_DISTANCE;
    const start = ch.cx === 0 && ch.cy === 0;
    // In a multiplayer game none of the runes that touch the carpet or write a binding are generated (T37).
    const many = this.manyPlayers();
    const lines = start ? STARTER_RUNES.filter((l) => !many || !carpetLine(l)) : plan.runes.filter((l) => (many ? !carpetLine(l) : !tokenize(l).some((t) => CARPET_TOKENS.has(t)) || (far && rng.chance(0.5)))).slice(0, far ? 2 : 1);
    const magic = Object.keys(this.content.runes);
    if (!start && magic.length && rng.chance(0.3)) lines.push(magic[rng.int(magic.length)]);
    const runes: Placements['runes'] = [];
    lines.forEach((line, i) => {
      const toks = tokenize(line);
      const w = toks.length;
      for (let tries = 0; tries < 200; tries++) {
        const row = 1 + rng.int(S - 2);
        const col = 1 + rng.int(Math.max(1, S - 1 - w));
        let ok = col + w <= S - 1;
        for (let k = -1; k <= w && ok; k++) if (occupied.has(row * S + col + k)) ok = false;
        for (let k = 0; k < w && ok; k++) if (!reachable.has(row * S + col + k) || indoorSet.has(row * S + col + k)) ok = false;
        if (!ok) continue;
        for (let k = 0; k < w; k++) occupied.add(row * S + col + k);
        toks.forEach((token, j) => runes.push({ token, line: i, col: ch.cx * S + col + j, row: ch.cy * S + row, origin: `${ch.key}#r${i}.${j}` }));
        break;
      }
    });
    // A rung ladder (T610, ADR-0305): at the foot of a face of this place within its reach, outside, the ledge an enclave if there is one
    // (what only a climb reaches); none where the place has no face (rule 10: what looks like a ladder is climbed).
    const SIDES = [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }];
    const enclaveSet = new Set(enclave);
    const pickLadder = (levels: number): { tile: number; side: { dx: number; dy: number } } | undefined => {
      const found: Array<{ tile: number; side: { dx: number; dy: number }; ledge: boolean }> = [];
      for (const i of reach) {
        if (occupied.has(i) || indoorSet.has(i) || piers.has(i)) continue;
        const c = i % S, r = Math.floor(i / S);
        for (const side of SIDES) {
          const nc = c + side.dx, nr = r + side.dy;
          if (nc < 1 || nc > S - 2 || nr < 1 || nr > S - 2 || indoorSet.has(nr * S + nc)) continue;
          const col = ch.cx * S + c, row = ch.cy * S + r;
          if (!this.ladderGround(col, row) || !this.ladderGround(col + side.dx, row + side.dy)) continue;
          const rise = this.levelAtTile(col + side.dx, row + side.dy) - this.levelAtTile(col, row);
          if (rise > STEP && rise <= Math.min(levels, CLIMB)) found.push({ tile: i, side, ledge: enclaveSet.has(nr * S + nc) });
        }
      }
      const pool = found.some((f) => f.ledge) ? found.filter((f) => f.ledge) : found;
      if (!pool.length) return undefined;
      const f = pool[rng.int(pool.length)];
      occupied.add(f.tile);
      return { tile: f.tile, side: f.side };
    };
    const objects = plan.objects.map((o, index) => {
      const m = this.modules.get(o.module);
      const w = o.where === 'underwater' && m?.manifest.persona ? 'outside' : o.where;
      const ladder = m ? ladderOf(m.manifest) : undefined;
      if (ladder) return { index, ...(pickLadder(ladder.reach) ?? {}) };
      return { index, tile: m ? pick(w, this.isSolidModule(m)) : undefined };
    });
    // Things lying around: named by the Cartographer (those not known yet are introduced later), plus what the ground loot table yields.
    const ground = plan.ground.map((name, index) => {
      const item = this.content.byName(name)?.id;
      return { index, item, tile: item ? pick('outside', false) : undefined };
    });
    const loot = this.content.roll('terreno', rng, [...this.wanted]).map((l, index) => ({ index, item: l.item, count: l.count, tile: pick('anywhere', false) }));
    return { runes, objects, ground, loot, pick };
  }

  /** Runs the layout and puts entities in the world: deterministic, so a cached plan rebuilds the same place. */
  private applyPlan(ch: Chunk, plan: ChunkPlan): void {
    const S = this.config.chunkSize;
    // The individuals the master declared for this place come in as characters of its plan (T376).
    this.settleDeclared(ch, plan);
    const pathCode = this.pathCode();
    const { result, tiles, block } = this.layoutOf(ch, plan, pathCode);
    ch.plan = plan;
    ch.place = plan.place;
    // Its strata (T418): the plan's, or, where it has none that are good, made again as it says (`strataOf`): a plan of before the draft's.
    ch.strata = readStrata(plan.strata, S, this.strata, strataDepthOf(plan));
    // A place of a block (T370): the world knows its block from its plan too, and its ground lies flat on the lot.
    if (block) this.knowBlock(block, ch, plan);
    ch.blockLot = block ? this.blockLotBox(block, ch) : undefined;
    const placeStrata = summarizePlaceStrata(this.strataOf(ch), this.strata);
    this.graphChunks.set(ch.key, { cx: ch.cx, cy: ch.cy, nome: plan.place.name, descrizione: plan.place.description, ambiente: plan.layout, cose: plan.objects.map((o) => o.module), a_terra: plan.ground, strutture: plan.structures?.map((x) => x.concept), ...(placeStrata.length ? { strata: placeStrata } : {}) });
    this.graphChunksVersion++;
    ch.tiles = tiles;
    ch.lots = result.lots;
    ch.stage = 'planned';
    ch.version++;
    this.plannedCount++;
    // The ways found over it when it was not there went through what is there now (T299).
    this.npc.forgetWays();
    for (const id of this.ecs.query('chunk')) if (this.ecs.get(id, 'chunk').key === ch.key) this.ecs.destroy(id);
    // Back where nobody looked (T245f): what ripened ripens, the buildings are at the stage their ventures reached.
    const away = this.npc.returnToPlace(ch, plan);
    this.claimSizes(ch, plan);
    const structures = this.settleLots(ch, plan, pathCode);
    // The underpasses to the complexes around (T635): a new one, or one that went, changes them.
    if (this.underpasses.size || this.fedOf.size || structures.length) this.knitUnderground();
    // Its network of the steps (T474): what the world gives as reachable joined to its first gate, its ramps, its enclaves.
    this.knowNetwork(ch, this.networkOf(ch, plan, result, ch.tiles, ch.blockLot ? [ch.blockLot, ...ch.lots] : ch.lots));
    // The water flows into its ditches (T550); where the world's water is an automaton (T483) the place is bound again from its plan, and
    // the ditches fill as it steps.
    if (this.flowing()) {
      this.automata.refreshArea(ch.cx * S, ch.cy * S, S, S);
      this.flowRestStale = true;
    } else this.fillCut(ch);
    const place = this.placementsOf(ch, plan, result, ch.network);
    const at = (tile: number) => ({ x: ch.cx * S + (tile % S) + 0.5, y: ch.cy * S + Math.floor(tile / S) + 0.5 });
    // On a lot: on the floor of its structure (once its form is ready), not inside its walls.
    const inLot = (tile: number) => {
      const lot = ch.lots.findIndex((b) => b.floor.includes(tile));
      return lot >= 0 ? structures[lot] : undefined;
    };

    for (const r of place.runes) if (!this.consumed.has(r.origin)) this.ecs.spawn({ rune: { token: r.token, col: r.col, row: r.row, source: 'gen', origin: r.origin } satisfies RuneComp, chunk: { key: ch.key } });

    const coef = this.coefficients();
    const loadedOf = (id: string) => this.ecs.query('module').filter((e) => this.ecs.get(e, 'module').id === id).length;
    for (const { index, tile, side } of place.objects) {
      const m = this.modules.get(plan.objects[index].module);
      const origin = `${ch.key}#o${index}`;
      if (!m || tile === undefined || this.consumed.has(origin) || this.uniqueTaken(m)) continue;
      // Someone the master declared (T376) is there whatever the variety and the knob of the people say.
      const declared = !!plan.objects[index].individual;
      // Variety: not the same kind of individual in every place.
      if (m.manifest.persona && !declared && loadedOf(m.manifest.id) >= Kernel.NPC_CAP) continue;
      // Fewer people per place (T45b): fewer individuals, words and dialogues.
      if (m.manifest.persona && !declared && !this.kept(origin, coef.people)) continue;
      // A vehicle (T487): where it can move, not on the tile drawn for it; nowhere in a place without what carries it.
      const ride = this.vehicleSpecFor(m.manifest);
      if (ride) {
        this.placeVehicle(ch, m, ride, origin, tile);
        continue;
      }
      // A ladder (T610): by the edge of the face it leans on; the kernel turns it there as it spawns it.
      const p = side ? ladderPoint(ch.cx * S + (tile % S), ch.cy * S + Math.floor(tile / S), side.dx, side.dy) : at(tile);
      const sid = side ? undefined : inLot(tile);
      if (sid !== undefined) void this.placeInside(ch, sid, p, (x, y) => this.spawnModuleEntity(m, x, y, ch.key, origin), this.isSolidModule(m), (x, y) => !this.spotFailure(m.manifest, this.formFor(m.manifest, origin), x, y), plan.objects[index].where === 'under', this.formFor(m.manifest, origin));
      else {
        const eid = this.spawnModuleEntity(m, p.x, p.y, ch.key, origin);
        // Sunken/underwater object (T480): rests on the seabed below the water surface, never NPCs.
        if (plan.objects[index].where === 'underwater' && !m.manifest.persona && this.hasBedAt(Math.floor(p.x)) && this.isClearWater(this.tileAt(Math.floor(p.x), Math.floor(p.y)))) {
          const bedZ = this.bedAt(p.x, p.y);
          const pos = this.ecs.get(eid, 'pos');
          if (pos) pos.z = bedZ;
          this.ecs.set(eid, 'below', { z: bedZ });
        }
      }
    }

    for (const g of place.ground) {
      const origin = `${ch.key}#g${g.index}`;
      if (g.item && g.tile !== undefined && !this.consumed.has(origin)) this.spawnItem(g.item, at(g.tile).x, at(g.tile).y, 1, ch.key, origin);
    }
    for (const l of place.loot) {
      const origin = `${ch.key}#l${l.index}`;
      if (l.tile === undefined || this.consumed.has(origin)) continue;
      const sid = inLot(l.tile);
      if (sid !== undefined) void this.placeInside(ch, sid, at(l.tile), (x, y) => this.spawnItem(l.item, x, y, l.count, ch.key, origin));
      else this.spawnItem(l.item, at(l.tile).x, at(l.tile).y, l.count, ch.key, origin);
    }
    // The instances of cover that became things of the world (T545, ADR-0269): at their point, with their look.
    for (const u of readUncovered(plan.uncovered, S)) this.spawnUncovered(ch, u);
    const unknown = place.ground.filter((g) => !g.item && this.kept(`${ch.key}#g${g.index}`, coef.entities)).map((g) => plan.ground[g.index]);
    this.runesDirty = true;
    if (away !== undefined) this.npc.onReturn(ch.key, away);
    // The capsules of its landings (T448).
    this.dockCapsules(ch);
    // The things the wind rolls over its terrains (T551).
    this.scatterWindborne(ch);
    this.bus.emit('chunk:planned', { key: ch.key });
    // A place of a filler region (T375) asks nothing, not even the rhythms its exploring would beat: the master filled it so as not to pay for it.
    ch.asks = undefined;
    this.asking.delete(ch.key);
    if (regionKind(this.masterRegionOf(ch)) === 'filler') return;
    // The local models over a world that is not theirs (T433, ADR-0222) ask nothing of a place the Council planned either (T501): its new
    // things, the things on the ground, the packs, inhabitants and sessions its exploring would beat would be theirs, and saved.
    if (this.localModelsAbroad()) return;
    // What it asks the Council for, asked when it is in reach of a wanderer (T488, ADR-0245: a place loaded at the edge of the view asks nothing),
    // once a load. Held (T373): it waits while the world is held.
    ch.asks = () => {
      if (unknown.length) void this.introduceItems(unknown, `trovati a terra in «${plan.place.name}»`).then((defs) => {
        if (!this.alive(ch)) return;
        defs.forEach((d, i) => {
          const tile = place.pick('outside');
          if (tile !== undefined) this.spawnItem(d.id, at(tile).x, at(tile).y, 1, ch.key, `${ch.key}#n${i}`);
        });
      });
      for (const f of plan.fresh ?? []) if (this.kept(`${ch.key}:${f.concept}`, coef.entities)) void this.forgeForChunk(ch, f, place.pick, at);
      // The rhythms of the world (T45b): stretched by the coefficients of generation, on the places that came in reach (T488).
      this.exploredCount++;
      if (onBeat(this.exploredCount, 10, coef.packs)) void this.growContent('esplorazione');
      if (onBeat(this.exploredCount, 7, coef.inhabitants)) void this.growCast(plan.place);
      if ((this.exploredCount === 3 && coef.sessions > 0) || onBeat(this.exploredCount, 12, coef.sessions)) void this.holdSession();
    };
    this.asking.add(ch.key);
    this.pumpAsks();
  }

  /** How often every agent asks the model (T45b): universe.json → ai.coefficienti, repaired. */
  coefficients(): Coefficients {
    return repairCoefficients(this.config.ai.coefficients);
  }

  /** The Actor's option (T157, ADR-0116): universe.json → ai.attore, repaired; off unless the master turned it on. */
  actor(): ActorConfig {
    return repairActor(this.config.ai.actor);
  }

  /** Who plays the people now: the Actor with its model when the option is on, else the Narrator as always. */
  interpreter(): Interpreter {
    const a = this.actor();
    return a.on ? { agent: 'actor', model: a.model } : NARRATOR_PLAYS;
  }

  /** Whether an entity of a place stays with a coefficient: a draw of the universe for that origin, the same at every load. */
  private kept(origin: string, c: number): boolean {
    return c >= 1 || (c > 0 && hash32(this.config.seed, hashStr(origin), 4545) / 4294967296 < c);
  }

  /** The rare sizes a place may still have (ADR-0092): its area has none of that size, or this place is the one that has it. */
  rareAllowed(ch: { cx: number; cy: number; key: string }): SizeTier[] {
    return RARE_SIZES.filter((t) => {
      const owner = this.rari.get(t)!.get(rareAreaOf(t, ch.cx, ch.cy));
      return !owner || owner === ch.key;
    });
  }

  /**
   * The sizes of a plan's structures (ADR-0092), fitted as the lots will take them (the largest lot first): a
   * size whose box does not fit its lot goes down to the largest that does, and one under Large on a lot that holds Large goes up to it (T572); a rare one (Huge per zone,
   * Gargantuan per realm, one per place) is kept by the first place of its area, the others' go down to the
   * next size allowed. The plan is changed, so it is saved as it is applied.
   */
  private claimSizes(ch: Chunk, plan: ChunkPlan): void {
    if (!plan.structures?.length) return;
    plan.structures = plan.structures.map(readStructure);
    const sides = this.structureLots(ch, plan).map((b, i) => ({ i, area: (b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1), side: Math.max(b.x1 - b.x0 + 1, b.y1 - b.y0 + 1) })).sort((a, b) => b.area - a.area || a.i - b.i).map((b) => b.side);
    let rare = false;
    plan.structures.forEach((s, n) => {
      if (!s.size) return;
      const side = sides[n];
      const cls = classOf(side !== undefined && side >= 5 ? 'structure' : 'building')!;
      const fits = (t: SizeTier) => side !== undefined && Math.max(...this.lotTiles(cls, t, s.concept).slice(0, 2)) <= side;
      const allowed = this.rareAllowed(ch);
      const ok = (t: SizeTier) => fits(t) && (!RARE_SIZES.includes(t) || (!rare && allowed.includes(t)));
      // A structure the world has (T495) takes the largest of its sizes the lot holds, up to the one asked: worn again, not a program of a new
      // size; only if none fits, the size the lot holds, as any.
      const known = reusableOf(this.reusable(), s.concept);
      // On a lot that holds its class's own size a structure is never smaller (T572): a Medium one, 2.5 tiles, stood as a toy house on a lot of
      // 7 × 8 among the Large common houses (neapolis, run 3); it goes up to Large, worn again at a size of the world's from there if it has one.
      const least = cls.id === 'structure' && sizeRank(s.size) < sizeRank(cls.taglia) && ok(cls.taglia) ? cls.taglia : undefined;
      const asked = least ?? s.size;
      let t: SizeTier | undefined = known ? [...known.sizes].reverse().find((x) => sizeRank(x) <= sizeRank(asked) && (!least || sizeRank(x) >= sizeRank(least)) && ok(x)) : undefined;
      if (!t) {
        t = asked;
        while (t && !ok(t)) t = sizeRank(t) > 0 ? SIZE_TIERS[sizeRank(t) - 1].id : undefined;
      }
      if (!t) delete s.size;
      else s.size = t;
      if (t && RARE_SIZES.includes(t)) {
        this.rari.get(t)!.set(rareAreaOf(t, ch.cx, ch.cy), ch.key);
        rare = true;
      }
    });
  }

  /**
   * Lots (ADR-0043): every lot of the plan becomes a structure — a whole model one enters, set on its
   * lot and turned towards its door. The Cartographer's structures go to the largest lots (the Sculptor
   * writes the ones that do not exist yet); the others are common houses. The lot's tiles become ground,
   * the path goes on from its door towards the house. Pure: the world and the model of places (T26) build the same.
   */
  /**
   * The entry a structure the Cartographer asked for wears (ADR-0160): the one of its size if the library has it; else an entry of before,
   * named without the size, as it was worn before the suffix (nothing already sculpted changes or waits for a copy), unless it is a
   * program that scales and is of another size: then its size has an entry of its own, which the `ModelDirector` gives the same program.
   */
  private structureModelFor(concept: string, size?: SizeTier): string {
    // A structure that came with the cards (T295): the concept it is named by, at its size, wears it, whatever its id (a handmade card's too).
    const brought = this.broughtStructures().find((b) => sameName(b.concept, concept) && (size === undefined ? b.size === undefined : (b.size ?? classOf(b.class)?.taglia) === size));
    if (brought) return brought.id;
    const sized = structureModel(concept, size), plain = structureModel(concept);
    if (this.forms.info(sized)) return sized;
    // A structure the world has at that size (T495), whatever its id: the seed's of a world of its age, one of the catalogue a universe was
    // given; after the id its concept names, as before (`reusableStructures` offers no concept whose id is another structure's).
    const known = reusableOf(this.reusable(), concept);
    const own = known?.entries.find((e) => e.size === (size ?? classOf(known.class)?.taglia));
    if (own) return own.id;
    if (sized === plain) return sized;
    const old = this.forms.info(plain), xml = this.files[`models/${plain}.xml`];
    if (!old || !xml) return sized;
    const same = (sizeOf(old.size)?.id ?? classOf(old.class)?.taglia) === size;
    return !same && old.class === 'structure' && shareableProgram(xml) ? sized : plain;
  }

  /**
   * The structures the world has, which a plan asks again by their concept (T495, ADR-0247): the Sculptor's and the brought ones, those the
   * world wears (not an isolated card), by concept; how many places wear each is `knownStructures`'s.
   */
  reusable(): ReusableStructure[] {
    const c = this.reusableCache;
    if (c && c.files === this.files && c.broken === this.broken.size) return c.list;
    const list = reusableStructures(this.files, (id) => this.forms.usable(id));
    this.reusableCache = { files: this.files, broken: this.broken.size, list };
    return list;
  }

  /**
   * The structures of the world as the Cartographer is told them (T495): with the places that wear each (the card uses), the least
   * worn first; of the rare sizes only those the place may still have (`rari`, ADR-0092), and a structure with no other size not at all.
   */
  knownStructures(rari: readonly SizeTier[] = []): Array<{ concept: string; sizes: SizeTier[]; uses: number; cellar: boolean }> {
    return this.reusable()
      .map((s) => ({ concept: s.concept, sizes: s.sizes.filter((t) => !RARE_SIZES.includes(t) || rari.includes(t)), cellar: s.cellar, uses: s.entries.reduce((n, e) => n + this.cards.uses(`model:${nodeSlug(e.id)}`).chunks, 0) }))
      .filter((s) => s.sizes.length)
      .sort((a, b) => a.uses - b.uses || a.concept.localeCompare(b.concept));
  }

  /** The new programs of the structures an hour of the world, for the whole world (T495): the lobby's `ai.newStructuresPerHour`, fixed on entering. */
  newStructuresPerHour(): number {
    const n = this.config.ai.newStructuresPerHour;
    return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.round(n) : NEW_STRUCTURES_PER_HOUR;
  }

  /**
   * Whether a plan may ask a new concept of structure now (T495): fewer than the ceiling began in the hour of the world before now. The deferred
   * generation (ADR-0143) has no ceiling: the master's subscription pays for it, and the world is made before anyone plays.
   */
  newStructureAllowed(): boolean {
    return this.ai.name === 'differita' || this.structureHour.allows(this.time, this.newStructuresPerHour());
  }

  /**
   * A new plan's structures (T495, ADR-0247): one the world has is worn again, by its concept as the library names it, at the size of it nearest
   * to the one asked, with a seed of its own from the place (`reuseSeed`; one with a cellar or a brought card at the seed of its lot); a cellar
   * asked of one that has none is not asked. A concept new to the world counts in the hour. Before the place is saved: on every load the same.
   * The composed plans too (T660): their structures are all of the library, and they are not counted among the plans (`counted`).
   */
  private wearAgain(ch: Pick<Chunk, 'cx' | 'cy'>, plan: ChunkPlan, counted = true): void {
    if (counted) this.plansSinceFresh++;
    if (!plan.structures?.length) return;
    const known = this.reusable();
    plan.structures = plan.structures.map(readStructure).map((s, slot) => {
      const { seed: _said, ...asked } = s;
      const r = reusableOf(known, s.concept);
      const size = r && nearestSize(r.sizes, s.size ?? classOf(r.class)!.taglia);
      const entry = r && size && reusableEntry(r, size);
      if (!r || !size || !entry) {
        if (asked.concept) {
          this.structureHour.note(this.time);
          this.plansSinceFresh = 0;
        }
        return asked;
      }
      const { cellar: _c, ...rest } = asked;
      return { ...rest, concept: r.concept, size, ...(s.cellar && entry.cellar ? { cellar: true } : {}), ...(newSeedFor(entry) ? { seed: reuseSeed(this.config.seed, ch.cx, ch.cy, slot) } : {}) };
    });
  }

  /**
   * The tiles a structure of a concept takes at a size (ADR-0092): its class's (`tilesOf`), but a structure takes the tiles of the entry
   * it would wear, at that entry's density (T404, `Forms.entryTiles`): a Gargantuan one sculpted before the lot of more places (its entry
   * says `vpt` 20, T370) the 10 × 10 tiles it was sculpted for, the author's fort (500 voxels at 10 a tile) 50 × 50; since T405 every
   * size, so an entry of before (at 20, ADR-0209) fits the lot it fitted and a new one (at 16) the lot its tiles ask for.
   */
  private lotTiles(cls: AssetClass, t: SizeTier, concept: string): [number, number, number] {
    if (cls.id !== 'structure') return tilesOf(cls, t);
    const id = this.structureModelFor(concept, t);
    return (this.forms.info(id)?.class === 'structure' && this.forms.entryTiles(id)) || tilesOf(cls, t);
  }

  /**
   * The lots a place's structures stand on (ADR-0043): its own, and after them, for the place of a block that has its Gargantuan structure
   * (T370: the one the world knows, else the one whose plan asks for it), the block's lot, the largest, which goes past the place (`lotIn`),
   * with no cell of its own listed.
   */
  private structureLots(ch: Pick<Chunk, 'cx' | 'cy' | 'lots'>, plan: ChunkPlan): Lot[] {
    const block = this.blockFor(ch, plan);
    if (!block || !Kernel.asksBlock(plan)) return ch.lots;
    const anchor = this.blocks.get(blockKey(block))?.anchor;
    if (anchor && anchor !== this.chunkKey(ch.cx, ch.cy)) return ch.lots;
    return [...ch.lots, { ...lotIn(block, this.config.chunkSize, ch.cx, ch.cy), floor: [], walls: [], doors: [] }];
  }

  /**
   * The world knows a block from a plan of its places (T370): a block not known yet (its state was not saved) is known now, the place
   * whose plan has the Gargantuan structure as the one that has it.
   */
  private knowBlock(b: BlockMark, ch: Pick<Chunk, 'key'>, plan: ChunkPlan): void {
    const key = blockKey(b);
    const known = this.blocks.get(key);
    // The place the world knows keeps it; one not known yet is the place whose plan asks for the Gargantuan structure.
    const anchor = known?.anchor || (Kernel.asksBlock(plan) ? ch.key : '');
    if (!known || known.anchor !== anchor) this.blocks.set(key, { ...markOf(b), anchor });
    if (anchor === ch.key) this.blockAnchors.set(key, plan);
  }

  /**
   * The lots of a place whose structure the plan asks with a cellar it can have (T417): by the order `lotsOf` gives the lots their structures
   * (the largest first), only a structure that grows by rules. Where the things `under` go.
   */
  private cellarLots(ch: Pick<Chunk, 'cx' | 'cy' | 'lots'>, plan: ChunkPlan): Set<number> {
    const wanted = (plan.structures ?? []).map(readStructure);
    const out = new Set<number>();
    if (!wanted.some((s) => s.cellar)) return out;
    const order = this.structureLots(ch, plan).map((b, i) => ({ b, i, area: (b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1) })).sort((a, b) => b.area - a.area || a.i - b.i);
    order.forEach(({ b, i }, n) => {
      const req = wanted[n];
      if (req?.cellar && hasCellar(Math.max(b.x1 - b.x0 + 1, b.y1 - b.y0 + 1) >= 5 ? 'structure' : 'building', req.size)) out.add(i);
    });
    return out;
  }

  private lotsOf(ch: Pick<Chunk, 'cx' | 'cy' | 'key' | 'draft' | 'tiles' | 'lots'>, plan: ChunkPlan, pathCode: string): { tiles: string; lots: ChunkLot[] } {
    const S = this.config.chunkSize;
    const tiles = [...ch.tiles];
    const wanted = (plan.structures ?? []).map(readStructure);
    const lots: ChunkLot[] = [];
    const order = this.structureLots(ch, plan).map((b, i) => ({ b, i, area: (b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1) })).sort((a, b) => b.area - a.area || a.i - b.i);
    const edited = (c: number) => !!plan.edits && Object.hasOwn(plan.edits, String(c));
    for (const { b, i } of order) {
      const w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1;
      const classe = Math.max(w, h) >= 5 ? 'structure' : 'building';
      const req = wanted.shift();
      // A world whose common houses are not the seed's cottages has its own (ADR-0134), one per class of lot, however many lots.
      const house = req ? undefined : this.terrain?.manifest.commonHouse;
      for (const c of [...b.walls, ...b.floor, ...b.doors]) {
        // A tile changed after the layout (an edit of the plan: a building site, a spell) stays as it was changed (T407): before, a lot
        // laid again on a load made it ground.
        if (edited(c)) continue;
        const d = this.palette[ch.draft[c]];
        tiles[c] = d && !d.solid && (d.layer ?? 'ground') === 'ground' ? ch.draft[c] : pathCode;
      }
      // The front of the model looks towards the door; the path goes on from the door into the lot. The lot of a block has no door of
      // tiles (T370): the structure looks one of four ways, by the place's hash, and the ring around it is walked on every side.
      const door = b.doors[0];
      let yaw = door === undefined && i >= ch.lots.length ? (hash32(this.config.seed, ch.cx, ch.cy, 707) % 4) * (Math.PI / 2) - Math.PI : 0;
      if (door !== undefined) {
        const dc = door % S, dr = Math.floor(door / S);
        const [dx, dy] = dr === b.y1 ? [0, -1] : dr === b.y0 ? [0, 1] : dc === b.x0 ? [1, 0] : [-1, 0];
        yaw = dr === b.y1 ? 0 : dr === b.y0 ? Math.PI : dc === b.x0 ? -Math.PI / 2 : Math.PI / 2;
        for (let s = 0, c = dc, r = dr; s < 2 && c > b.x0 - 1 && c < b.x1 + 1 && r > b.y0 - 1 && r < b.y1 + 1; s++, c += dx, r += dy) if (!edited(r * S + c)) tiles[r * S + c] = pathCode;
      }
      // A complex (T592) wears its massing's model, with the piece of the world's networks under the ground its block receives turned as it
      // looks (T613, undernet.ts); one the universe does not have any more, the generic structure (never one to sculpt).
      const origin = `${ch.key}#s${i}`;
      const own = req?.complex !== undefined ? this.complexModelFor(req.complex, req.quarter, this.complexPiece(ch, plan, req.complex, yaw, origin)) : req ? this.structureModelFor(req.concept, req.size) : house ? commonHouseModel(house, classe) : undefined;
      const model = this.forms.resolve(own, classe);
      // A structure of the world worn again has the seed of its place (T495), once it wears its own model; the generic of before, its lot's.
      const form: FormComp = { model, seed: req?.seed !== undefined && model === own ? req.seed : this.forms.seedFor(model, origin), yaw, ...(own && own !== model ? { wanted: own, classe } : {}) };
      const done = this.savedForms.get(origin);
      if (done?.length) form.done = [...done];
      lots.push({
        index: i,
        origin,
        x: ch.cx * S + (b.x0 + b.x1 + 1) / 2,
        y: ch.cy * S + (b.y0 + b.y1 + 1) / 2,
        form,
        structure: { concept: req?.concept ?? house ?? (classe === 'structure' ? 'una casa' : 'una casetta'), class: classe, ...(req?.size ? { size: req.size } : {}), ...(own ? { model: own } : {}), ...(req?.cellar && hasCellar(classe, req.size) ? { cellar: cellarFor(req.size) } : {}), ...(req?.seed !== undefined ? { seed: req.seed } : {}) },
      });
    }
    return { tiles: tiles.join(''), lots };
  }

  /** The lots of a planned chunk become structures in the world. Returns them, by lot index. */
  private settleLots(ch: Chunk, plan: ChunkPlan, pathCode: string): Id[] {
    const { tiles, lots } = this.lotsOf(ch, plan, pathCode);
    const out: Id[] = [];
    // A lot being built again shows its building at the stage of its venture (T245e): the plan says it, for every kernel that draws it.
    const stadi = plan.stages ?? {};
    for (const l of lots) {
      const st = stadi[l.origin];
      if (st !== undefined && Number.isFinite(st) && st < 1) l.structure = { ...l.structure, stage: Math.max(0, st) };
      const cellarTiles = l.structure.cellar ?? cellarOf(this.forms.info(l.form.model), this.files[`models/${l.form.model}.xml`]);
      if (cellarTiles > 0) {
        const stratum = this.cellarStratumAt(l.x, l.y, cellarTiles, ch);
        if (stratum) l.form = { ...l.form, stratum };
      }
      out[l.index] = this.ecs.spawn({
        pos: { x: l.x, y: l.y },
        glyph: { ch: '⌂', color: this.terrain?.manifest.roof?.color ?? '#9a4632' },
        body: { r: 0.5, solid: true },
        form: l.form,
        structure: l.structure,
        chunk: { key: ch.key },
        origin: { key: l.origin },
      });
    }
    ch.tiles = tiles;
    // The houses the ventures build on free ground stand like the others, at their stage (T245d, T245e).
    for (const h of plan.houses ?? []) this.spawnPlannedHouse(ch, h);
    return out;
  }

  /**
   * A planned place in miniature (T26), for the model of places in the Office of places: its tiles with their levels,
   * the structures on its lots, its entities and runes where the plan puts them (what was taken is not there). From the
   * chunk if it is loaded, else from its saved plan: then `undefined` the first time, and `miniatureVersion` grows when
   * it is ready. Looking does not generate anything: a place never planned has no miniature.
   */
  chunkMiniature(cx: number, cy: number): ChunkMiniature | undefined {
    const key = this.chunkKey(cx, cy);
    const hit = this.miniatures.get(key);
    if (hit?.files === this.files) return hit.mini;
    const entry: { files: FileMap; mini?: ChunkMiniature } = { files: this.files };
    this.miniatures.set(key, entry);
    const ch = this.chunks.get(key);
    if (ch?.stage === 'planned' && ch.plan) return (entry.mini = this.miniatureOf(ch, ch.plan));
    void this.chunkStore
      .load(this.recordKey({ cx, cy, key } as Chunk))
      .then((rec) => {
        if (!rec?.plan || this.miniatures.get(key) !== entry) return;
        entry.mini = this.miniatureOf({ cx, cy, key, draft: this.genDraft(cx, cy, rec.plan) }, rec.plan);
        this.miniatureVersion++;
      })
      .catch(() => undefined);
    return undefined;
  }

  private miniatureOf(ch: Pick<Chunk, 'cx' | 'cy' | 'key' | 'draft'>, plan: ChunkPlan): ChunkMiniature {
    const S = this.config.chunkSize;
    const pathCode = this.pathCode();
    const { result, tiles: laid, block } = this.layoutOf(ch, plan, pathCode, true);
    const { tiles, lots } = this.lotsOf({ ...ch, tiles: laid, lots: result.lots }, plan, pathCode);
    const boxes = this.structureLots({ ...ch, lots: result.lots }, plan);
    // The lot of a block lies at the block's level (T370).
    const lotBoxes = block ? [this.blockLotBox(block, ch), ...result.lots] : result.lots;
    // Its network of the steps (T474), as the world's: the same things where they are, the same ramps.
    const net = this.networkOf(ch, plan, result, tiles, lotBoxes);
    const place = this.placementsOf(ch, plan, result, net);
    const liquid = (code: string) => this.palette[code]?.layer === 'liquid';
    // Its own levels, as if alone (T51a): the same miniature whether or not the places around are loaded.
    const relief = this.relief;
    const keepCliffs = relief.hasCliffs(ch.cx * S);
    const field = worldLevels([{ ...ch, tiles }], S, liquid, (c, r) => relief.level(c, r), this.seaLevel, undefined, keepCliffs)[0];
    const height = (c: number, r: number) => field[r * S + c];
    const levels = chunkLevels(tiles, S, liquid, height, lotBoxes, keepCliffs);
    this.riseOn(ch, levels, tiles, lotBoxes);
    addMoved(levels, net.moved);
    const local = (tile: number) => ({ x: (tile % S) + 0.5, y: Math.floor(tile / S) + 0.5 });
    const entities: ChunkMiniature['entities'] = [];
    for (const { index, tile } of place.objects) {
      const m = this.modules.get(plan.objects[index].module);
      const origin = `${ch.key}#o${index}`;
      if (!m || tile === undefined || this.consumed.has(origin)) continue;
      const f = this.formFor(m.manifest, origin);
      entities.push({ ...local(tile), model: f.model, seed: f.seed, yaw: f.yaw, color: m.manifest.appearance?.color });
    }
    const items = [...place.ground.map((g) => ({ ...g, origin: `${ch.key}#g${g.index}` })), ...place.loot.map((l) => ({ ...l, origin: `${ch.key}#l${l.index}` }))];
    for (const it of items) {
      if (!it.item || it.tile === undefined || this.consumed.has(it.origin)) continue;
      const f = this.itemLook(it.item);
      entities.push({ ...local(it.tile), model: f.model, seed: f.seed, tint: f.tint, yaw: 0, color: f.tint });
    }
    const runes = place.runes.filter((r) => !this.consumed.has(r.origin)).map((r) => ({ x: r.col - ch.cx * S + 0.5, y: r.row - ch.cy * S + 0.5, token: r.token, line: r.line, color: this.content.runes[r.token]?.color }));
    // The phases (T26): what changes from one to the next is lit; before the lots, the ground is not levelled for them.
    const changed = (a: string, b: string) => [...b].flatMap((c, i) => (c !== a[i] ? [i] : []));
    const phase = (t: string, lit: number[], lv?: Int16Array) => ({ tiles: t, levels: [...(lv ?? chunkLevels(t, S, liquid, height, [], keepCliffs))], lit: [...new Set(lit)].sort((a, b) => a - b) });
    const gated = result.stages!.gated.join(''), programmed = result.stages!.programmed.join('');
    const tileOf = (p: { x: number; y: number }) => Math.floor(p.y) * S + Math.floor(p.x);
    const phases = [
      phase(ch.draft, []),
      phase(gated, result.gates),
      phase(programmed, changed(gated, programmed)),
      phase(laid, changed(programmed, laid)),
      phase(tiles, [...result.lots.flatMap((b) => [...b.walls, ...b.floor, ...b.doors]), ...changed(laid, tiles)], levels),
      phase(tiles, [...entities, ...runes].map(tileOf), levels),
    ];
    return {
      cx: ch.cx,
      cy: ch.cy,
      size: S,
      tiles,
      levels: [...levels],
      structures: lots.map((l) => ({ x: l.x - ch.cx * S, y: l.y - ch.cy * S, w: boxes[l.index].x1 - boxes[l.index].x0 + 1, h: boxes[l.index].y1 - boxes[l.index].y0 + 1, model: l.form.model, seed: l.form.seed, yaw: l.form.yaw, done: l.form.done })),
      entities,
      runes,
      phases,
    };
  }

  /**
   * Points of a structure's floor, inside its walls (world, carpet space), for what goes indoors: the middle of a window of
   * INDOOR_REACH voxels each way where every column is ground storey one stands on, and where `Kernel.free` finds the structure
   * no obstacle (T281: the same `rampBlocks`, on every column of the window, not one in two). `wellKeep` is how far (tiles) a point's middle
   * stays from the cellar's stairwell: three quarters of a tile, more for a solid thing (T429).
   */
  /** `stairKeep` (T431, tiles): how far a middle stays from the first treads of a stair up; 0 (people, what does not stop a body) not at all. */
  private interiorPoints(sid: Id, wellKeep = WELL_KEEP, stairKeep = 0): Array<{ x: number; y: number }> {
    const fc: FormComp | undefined = this.ecs.get(sid, 'form');
    const f = fc && this.forms.ready(fc.model, fc.seed, fc.tint, fc.stratum);
    const p = this.ecs.get(sid, 'pos');
    // A house under way has no rooms yet: one lives there from its roof (T245e).
    if (!fc || !f?.floor || !p || (this.ecs.get(sid, 'structure')?.stage ?? 1) < 0.9) return [];
    const g = f.result!.grid;
    const X = g.X, Y = g.Y, W = INDOOR_REACH;
    const ground = this.groundOf(sid, fc, f);
    const { foot, floor, block, hole, levels } = ground;
    const step = stepOf(f.vpt);
    // The cellar's stairwell (T417): the columns over the cellar not solid at the ground. Nothing stands on its top tread nor beside it, where
    // it would hang over the way down: a thing's middle stays three quarters of a tile from it (`wellKeep`), a solid thing more (`DOOR_KEEP`).
    const well: number[] = [];
    if (hole) for (let i = 0; i < X * Y; i++) if (hole[i] && !solidAtGround(levels, i, f.base, step)) well.push(i);
    // And, for a solid thing (`stairKeep`), the first treads of a stair up (T431): a floor a body reaches more than a step over the ground
    // floor and no more than `TREAD_TOP`. A thing at the foot of the stair, a counter turned across it, closed the way from the door to the
    // storey above. Not for people: where they stand and work stops nobody for long.
    const treads: number[] = [];
    const treadTop = TREAD_TOP * f.vpt;
    if (stairKeep > 0)
      for (let i = 0; i < X * Y; i++)
        for (let l = levels.start[i]; l < levels.start[i + 1]; l++) {
          const up = levels.z[l] - f.base;
          if (!levels.block[l] && up > step && up <= treadTop) {
            treads.push(i);
            break;
          }
        }
    // The columns a middle is too near them for: marked once, a stair has hundreds of columns and a large building thousands of windows.
    const nearWell = new Uint8Array(X * Y);
    const mark = (cols: number[], keep: number) => {
      const K = Math.ceil(keep);
      for (const i of cols) {
        const wx = i % X, wy = Math.floor(i / X);
        for (let dy = -K; dy <= K; dy++)
          for (let dx = -K; dx <= K; dx++) {
            const x = wx + dx, y = wy + dy;
            if (x >= 0 && y >= 0 && x < X && y < Y && Math.hypot(dx, dy) < keep) nearWell[x + y * X] = 1;
          }
      }
    };
    mark(well, wellKeep * f.vpt);
    mark(treads, stairKeep * f.vpt);
    // A column where nothing goes: something at body height, no floor of the model, a floor higher than a step (what goes
    // indoors does not go up the stairs), a floor where a body does not stand (a ceiling too low, out of reach; over a cellar
    // the stairwell, T52b). Counted in a summed table, so a window is clear when it has none.
    const W1 = X + 1;
    const sum = new Int32Array(W1 * (Y + 1));
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const i = x + y * X;
        const bad = foot[i] || !floor[i] || floor[i] > step || block[i] || (hole?.[i] && !solidAtGround(levels, i, f.base, step)) ? 1 : 0;
        sum[x + 1 + (y + 1) * W1] = bad + sum[x + (y + 1) * W1] + sum[x + 1 + y * W1] - sum[x + y * W1];
      }
    const badIn = (x0: number, y0: number, x1: number, y1: number) => sum[x1 + 1 + (y1 + 1) * W1] - sum[x0 + (y1 + 1) * W1] - sum[x1 + 1 + y0 * W1] + sum[x0 + y0 * W1];
    const local = (v: number, n: number) => (v + 0.5 - n / 2) / f.vpt;
    const out: Array<{ x: number; y: number }> = [];
    const c = Math.cos(fc.yaw), s = Math.sin(fc.yaw);
    for (let vy = W; vy < Y - W; vy += 4)
      for (let vx = W; vx < X - W; vx += 4) {
        if (badIn(vx - W, vy - W, vx + W, vy + W)) continue;
        if (nearWell[vx + vy * X]) continue;
        // And what `free` asks besides: no two neighbouring floors more than a step apart, measured as it measures (at the ground).
        if (rampBlocks(f, ground, local(vx - W, X), local(vy - W, Y), local(vx + W, X), local(vy + W, Y), f.base)) continue;
        const lx = local(vx, X), lz = local(vy, Y);
        out.push({ x: p.x + lx * c + lz * s, y: p.y - lx * s + lz * c });
      }
    return out;
  }

  /**
   * Points of a structure's cellar (T417, ADR-0091 point 4), for what goes under: the middle of a window of INDOOR_REACH voxels each way
   * where every column is the cellar's floor (the most common floor under the ground a body stands on, reached from the ground storey, its
   * stair, ADR-0064), not nearer than 1.2 tiles to the foot of its stair (the columns a step above the floor), as nothing solid stands
   * before a door, nor than three quarters of a tile to the rest of it, over which a thing as tall as a body would hang: the way up stays
   * free. With the height of that floor (tiles). Empty without a cellar that holds.
   */
  private cellarPoints(sid: Id): Array<{ x: number; y: number; z: number }> {
    const fc: FormComp | undefined = this.ecs.get(sid, 'form');
    const f = fc && this.forms.ready(fc.model, fc.seed, fc.tint, fc.stratum);
    const p = this.ecs.get(sid, 'pos');
    if (!fc || !f?.floor || !p || f.base <= 0 || (this.ecs.get(sid, 'structure')?.stage ?? 1) < 0.9) return [];
    const ground = this.groundOf(sid, fc, f);
    const { levels, hole } = ground;
    if (!hole) return [];
    const g = f.result!.grid;
    const X = g.X, Y = g.Y, W = INDOOR_REACH, step = stepOf(f.vpt);
    // Every column's floor under the ground where a body stands (the lowest), and the cellar's floor: the most common of them.
    const low = new Int32Array(X * Y).fill(-1);
    const count = new Map<number, number>();
    for (let i = 0; i < X * Y; i++) {
      if (!hole[i]) continue;
      for (let l = levels.start[i]; l < levels.start[i + 1]; l++)
        if (levels.z[l] < f.base - step && !levels.block[l] && (low[i] < 0 || levels.z[l] < low[i])) low[i] = levels.z[l];
      if (low[i] >= 0) count.set(low[i], (count.get(low[i]) ?? 0) + 1);
    }
    if (!count.size) return [];
    const floorZ = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
    // The stair: the columns down there above the cellar's floor; its foot, those a step above it.
    const stair: number[] = [];
    const foot: number[] = [];
    for (let i = 0; i < X * Y; i++) if (low[i] > floorZ + 1) (low[i] <= floorZ + step + 1 ? foot : stair).push(i);
    const keep = 1.2 * f.vpt, beside = 0.75 * f.vpt;
    const W1 = X + 1;
    const sum = new Int32Array(W1 * (Y + 1));
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const i = x + y * X;
        const bad = low[i] < 0 || Math.abs(low[i] - floorZ) > 1 ? 1 : 0;
        sum[x + 1 + (y + 1) * W1] = bad + sum[x + (y + 1) * W1] + sum[x + 1 + y * W1] - sum[x + y * W1];
      }
    const badIn = (x0: number, y0: number, x1: number, y1: number) => sum[x1 + 1 + (y1 + 1) * W1] - sum[x0 + (y1 + 1) * W1] - sum[x1 + 1 + y0 * W1] + sum[x0 + y0 * W1];
    const local = (v: number, n: number) => (v + 0.5 - n / 2) / f.vpt;
    const z = this.groundAt(p.x, p.y) + (floorZ - f.base) / f.vpt;
    const out: Array<{ x: number; y: number; z: number }> = [];
    const c = Math.cos(fc.yaw), s = Math.sin(fc.yaw);
    for (let vy = W; vy < Y - W; vy += 4)
      for (let vx = W; vx < X - W; vx += 4) {
        if (badIn(vx - W, vy - W, vx + W, vy + W)) continue;
        if (foot.some((i) => Math.hypot((i % X) - vx, Math.floor(i / X) - vy) < keep)) continue;
        // Nor beside it: a thing as tall as a body would hang over the treads one climbs.
        if (stair.some((i) => Math.hypot((i % X) - vx, Math.floor(i / X) - vy) < beside)) continue;
        if (rampBlocks(f, ground, local(vx - W, X), local(vy - W, Y), local(vx + W, X), local(vy + W, Y), floorZ)) continue;
        const lx = local(vx, X), lz = local(vy, Y);
        out.push({ x: p.x + lx * c + lz * s, y: p.y - lx * s + lz * c, z });
      }
    return out;
  }

  /**
   * Puts something inside a structure, on its floor, when its form is ready (or where the plan said, if it never is). A solid thing with
   * no room in any structure of the place stands beside its own, outside the lots, where `beside` lets it (T407: the rule of putting down).
   * `under` (T417): in the structure's cellar, on its floor (`cellarPoints`), with its height; without room down there, inside as the rest.
   */
  private async placeInside(ch: Chunk, sid: Id, fallback: { x: number; y: number }, spawn: (x: number, y: number) => Id | void, solid = false, beside?: (x: number, y: number) => boolean, under = false, thing?: FormComp): Promise<void> {
    const fc: FormComp | undefined = this.ecs.get(sid, 'form');
    // As long as its program runs (T281): in the browser a structure comes from a worker in tens of seconds, and what goes in
    // would otherwise go where the plan said, inside its walls.
    if (fc) await this.forms.settled(fc.model, fc.seed, fc.tint, undefined, { stratum: fc.stratum });
    // The solid thing's own form (T513): what it stops a body with, tried where it would stand.
    if (thing && solid) await this.forms.settled(thing.model, thing.seed, thing.tint);
    if (!this.alive(ch) || !this.ecs.alive.has(sid)) return;
    this.rebuildSolids();
    // Not where something already stands (`free`: a chest, a counter put there before, T281), and away from what is
    // there (not the structure itself: its position is the middle of its floor); a crowded floor is still better than
    // the lot, which may be inside the walls.
    const taken = this.ecs.query('pos').filter((id) => id !== sid).map((id) => this.ecs.get(id, 'pos'));
    const S = this.config.chunkSize;
    const doorPositions = solid ? ch.lots.flatMap((b) => b.doors).map((d) => ({ x: ch.cx * S + (d % S) + 0.5, y: ch.cy * S + Math.floor(d / S) + 0.5 })) : [];
    // Down in the cellar (T417): a point of its floor where nothing stands, away from what is there, at the height of that floor.
    if (under) {
      const down = this.cellarPoints(sid).filter((q) => !this.formBlocks(q.x, q.y, INDOOR_R, q.z) && taken.every((t) => Math.hypot(t.x - q.x, t.y - q.y) > 0.9 || Math.abs((t.z ?? this.floorAt(t.x, t.y)) - q.z) > 0.5));
      if (down.length) {
        const q = down[hash32(sid, down.length, this.ecs.query('pos').length) % down.length];
        const id = spawn(q.x, q.y);
        if (solid && id !== undefined) this.squareIndoors(id);
        const pos = id !== undefined ? this.ecs.get(id, 'pos') : undefined;
        if (pos) pos.z = q.z;
        // Its floor's height goes with it to the clients, whose mirror has no plan (ENTITY_PARTS): there it stands down there too.
        if (id !== undefined && pos) this.ecs.set(id, 'below', { z: q.z });
        return;
      }
    }
    // A solid thing (a counter, a chest) stays away from the cellar's stairwell as from a door (T429): with its middle three quarters of a
    // tile from it, a thing a tile long could still close the way off the top tread.
    const keep = solid ? DOOR_KEEP : WELL_KEEP;
    const inside = this.interiorPoints(sid, keep, solid ? DOOR_KEEP : 0);
    // A solid thing never shuts what a body reached in the structure (T513, rule 10): its door, the room behind it, the foot of a stair.
    const shape = solid && thing ? this.forms.ready(thing.model, thing.seed, thing.tint) : undefined;
    const ways = new Map<Id, InsideWalk | undefined>();
    const keepsWay = (house: Id, q: { x: number; y: number }) => {
      if (!shape?.result) return true;
      if (!ways.has(house)) ways.set(house, this.insideWalk(house));
      const w = ways.get(house);
      return !w || !this.shutsInside(w, { ...thing!, yaw: Math.round(thing!.yaw / (Math.PI / 2)) * (Math.PI / 2), f: shape }, q.x, q.y);
    };
    const roomyOf = (points: Array<{ x: number; y: number }>, near = taken, house = sid) =>
      points.filter((q) => this.free(q.x, q.y, INDOOR_R) && near.every((t) => Math.hypot(t.x - q.x, t.y - q.y) > 0.9) && (!solid || doorPositions.every((dp) => Math.hypot(dp.x - q.x, dp.y - q.y) > DOOR_KEEP)) && (!solid || keepsWay(house, q)));
    const open = inside.filter((q) => this.free(q.x, q.y, INDOOR_R));
    let roomy = roomyOf(inside);
    // A solid thing with no room in its structure goes into another of the place that has some (T407), never where the plan said:
    // that tile may be inside the walls, or under the roof.
    if (!roomy.length && solid) {
      const others = this.ecs.query('structure', 'chunk').filter((id) => id !== sid && this.ecs.get(id, 'chunk').key === ch.key).sort((a, b) => a - b);
      for (const id of others) {
        const other: FormComp | undefined = this.ecs.get(id, 'form');
        if (other) await this.forms.settled(other.model, other.seed, other.tint, undefined, { stratum: other.stratum });
        if (!this.alive(ch) || !this.ecs.alive.has(sid)) return;
        if (!this.ecs.alive.has(id)) continue;
        this.rebuildSolids();
        const now = this.ecs.query('pos').filter((e) => e !== id).map((e) => this.ecs.get(e, 'pos'));
        if ((roomy = roomyOf(this.interiorPoints(id, keep, solid ? DOOR_KEEP : 0), now, id)).length) break;
      }
    }
    const pool = roomy.length ? roomy : solid ? [] : open.length ? open : inside;
    let p = pool.length ? pool[hash32(sid, pool.length, this.ecs.query('pos').length) % pool.length] : undefined;
    if (!p && solid && beside) {
      // The nearest tiles of the place outside every lot, by distance from the structure, then by index: the first where it may stand.
      const at = this.ecs.get(sid, 'pos');
      const lots = new Set(ch.lots.flatMap((b) => [...b.floor, ...b.walls, ...b.doors]));
      const tiles = Array.from({ length: S * S }, (_, i) => i)
        .filter((i) => !lots.has(i))
        .map((i) => ({ x: ch.cx * S + (i % S) + 0.5, y: ch.cy * S + Math.floor(i / S) + 0.5 }))
        .map((q, i) => ({ q, i, d: Math.hypot(q.x - at.x, q.y - at.y) }))
        .sort((a, b) => a.d - b.d || a.i - b.i)
        .slice(0, 40);
      const now = this.ecs.query('pos').filter((e) => e !== sid).map((e) => this.ecs.get(e, 'pos'));
      p = tiles.find(({ q }) => now.every((t) => Math.hypot(t.x - q.x, t.y - q.y) > 0.9) && beside(q.x, q.y))?.q;
    }
    p ??= fallback;
    const id = spawn(p.x, p.y);
    if (solid && roomy.length && id !== undefined) this.squareIndoors(id);
  }

  /**
   * A solid thing put inside a structure stands square to its walls (T431): its turn to the nearest quarter, as the structures' own. Turned any
   * other way its box is larger than the thing (`formsUnder`), and a counter across the room closed the way between two others.
   */
  /**
   * What a body walks in and around a structure (T513), on a grid finer than a tile (`INSIDE_STEP`, a door is narrower than a tile): the
   * window of its form and a tile more each way, every cell where the world's collision lets a body's middle stand on the ground storey
   * (`free`, `BODY_R`), in groups (`walkGroups`). Undefined while its form is not ready.
   */
  private insideWalk(sid: Id): InsideWalk | undefined {
    const fc: FormComp | undefined = this.ecs.get(sid, 'form');
    const f = fc && this.forms.ready(fc.model, fc.seed, fc.tint, fc.stratum);
    const p = this.ecs.get(sid, 'pos');
    if (!f?.result || !p) return undefined;
    const half = f.reach + 1;
    const d = Math.max(INSIDE_STEP, (2 * half) / INSIDE_CELLS);
    const n = Math.ceil((2 * half) / d);
    const x0 = p.x - half, y0 = p.y - half;
    const area: TileArea = { col: 0, row: 0, cols: n, rows: n };
    const passes = new Map<number, boolean>();
    const at = (c: number, r: number) => this.free(x0 + (c + 0.5) * d, y0 + (r + 0.5) * d, BODY_R);
    const before: Walk = {
      passable: (c, r) => {
        let v = passes.get(c + r * n);
        if (v === undefined) passes.set(c + r * n, (v = at(c, r)));
        return v;
      },
      step: () => true,
    };
    return { area, d, x0, y0, before, at, groups: walkGroups(area, before) };
  }

  /**
   * Whether a solid thing standing at (x, y) shuts what a body walks in a structure (T513, rule 10): two cells of `insideWalk` a body went
   * between, both still free with the thing there, that it goes between no more (a counter in the doorway, a locker before the only way to
   * the stair). What the thing covers is gone; only the cells it may reach are walked again.
   */
  private shutsInside(w: InsideWalk, thing: FormComp & { f: Form }, x: number, y: number): boolean {
    const reach = thing.f.reach + BODY_R + w.d;
    const near = (c: number, r: number) => Math.abs(w.x0 + (c + 0.5) * w.d - x) <= reach && Math.abs(w.y0 + (r + 0.5) * w.d - y) <= reach;
    return this.withSolid(thing, x, y, () => splitBetween(w.groups, walkGroups(w.area, { passable: (c, r) => (near(c, r) ? w.at(c, r) : w.before.passable(c, r)), step: () => true })));
  }

  private squareIndoors(id: Id): void {
    const fc: FormComp | undefined = this.ecs.get(id, 'form');
    if (!fc || !Number.isFinite(fc.yaw)) return;
    const q = Math.PI / 2;
    fc.yaw = Math.round(fc.yaw / q) * q;
  }

  /**
   * The relief of the simulation (ADR-0048; true relief T475, ADR-0256), made the first time it is asked for, again if the seed, generator
   * or program change. A world of the void is flat (T448, ADR-0234): a capsule docked at any edge has its deck a step over the land.
   */
  get relief(): Relief {
    const xml = this.files[RELIEF_PATH] ?? HILLS;
    const flat = this.config.nature.geography === 'void';
    const trueRelief = !flat && this.config.nature.relief === 'true';
    const planetsRef = this.config.nature.planets;
    const genSrc = this.terrain ? (this.files[`modules/${this.terrain.manifest.id}/logic.lua`] ?? '') : '';
    const baseKey = `${this.config.seed}|${flat ? 'flat' : trueRelief ? `true:${this.config.nature.geography}:${this.mirror ? 'm' : 's'}` : 'hills'}|${this.config.chunkSize}`;
    const hit = this.reliefCache;
    if (hit && hit.key === baseKey && hit.xml === xml && hit.genSrc === genSrc && hit.planets === planetsRef) return hit.relief;
    const planets = this.planets();
    const S = this.config.chunkSize;
    const makeHills = (seed: number) => {
      try {
        const r = new Relief(seed, xml);
        this.faults.clear('universe:relief');
        return r;
      } catch (e) {
        this.faults.raise('universe:relief', `${RELIEF_PATH}: ${(e as Error).message}`);
        return new Relief(seed);
      }
    };
    let relief: Relief;
    if (flat) relief = flatRelief();
    else if (trueRelief) {
      relief = this.mirror
        ? new TrueRelief(
            this.config.seed,
            S,
            (cx, cy) => {
              const ch = this.chunks.get(this.chunkKey(cx, cy));
              const lv = ch?.relief;
              return lv ? { levels: lv, bed: ch?.bed ?? lv } : undefined;
            },
            () => flatRelief(),
            false,
            false,
          )
        : new TrueRelief(this.config.seed, S, (cx, cy) => this.genRelief(cx, cy, 0), () => makeHills(this.config.seed));
    } else relief = makeHills(this.config.seed);
    // The planets (T449): each band its own hills (or true relief, T475) and its sea, at the world's sea level.
    if (planets.length) {
      const home = relief;
      const homeSea = this.config.relief?.sea ?? home.sea;
      relief = new BandedRelief(
        home,
        (col) => this.bandAt(col),
        planets.map((p, i) => ({
          x0: planetPlace(i + 1, S) * S,
          trueRelief: p.relief === 'true',
          make: () => {
            const band = i + 1;
            const seed = this.bandSeed(band);
            let r: Relief;
            if (p.relief === 'true') {
              r = this.mirror
                ? new TrueRelief(
                    seed,
                    S,
                    (cx, cy) => {
                      const ch = this.chunks.get(this.chunkKey(cx + planetPlace(band, S), cy));
                      const lv = ch?.relief;
                      return lv ? { levels: lv, bed: ch?.bed ?? lv } : undefined;
                    },
                    () => flatRelief(),
                    false,
                    false,
                  )
                : new TrueRelief(seed, S, (cx, cy) => this.genRelief(cx, cy, band), () => makeHills(seed));
            } else {
              try {
                r = new Relief(seed, this.files[RELIEF_PATH] ?? HILLS);
              } catch {
                r = new Relief(seed);
              }
            }
            return { relief: r, shift: homeSea - (p.sea ?? r.sea) };
          },
        })),
      );
    }
    this.reliefCache = { key: baseKey, xml, genSrc, planets: planetsRef, relief };
    return relief;
  }

  /** Base relief levels of a place for the session wire (T475): only in true-relief worlds; undefined otherwise. */
  chunkReliefOf(ch: Pick<Chunk, 'cx' | 'cy'>): Int16Array | undefined {
    const S = this.config.chunkSize;
    if (!this.relief.hasCliffs(ch.cx * S)) return undefined;
    return this.relief.chunkLevelsAt(ch.cx, ch.cy, S);
  }

  /** Seabed levels of a place for the session wire (T480): only in true-relief worlds; undefined otherwise. */
  chunkBedOf(ch: Pick<Chunk, 'cx' | 'cy'>): Int16Array | undefined {
    const S = this.config.chunkSize;
    if (!this.relief.hasCliffs(ch.cx * S)) return undefined;
    return this.relief.chunkBedAt(ch.cx, ch.cy, S);
  }

  /** Whether the column lies in a true-relief band where swimmable water renders a visible seabed (T480, ADR-0259). */
  hasBedAt(col: number): boolean {
    return this.relief.hasCliffs(col);
  }

  /** Whether a terrain code is swimmable clear water (translucent over the seabed in true relief, T480; lava stays opaque). */
  isClearWater(code: string | undefined): boolean {
    const t = code ? this.palette[code] : undefined;
    return t?.layer === 'liquid' && crossingOf(t) === 'swim';
  }

  /**
   * The level of the solid bed at integer tile (col, row) (T480, ADR-0259): ground level on land; under liquid tiles the
   * seabed level (from `WaterFlow` if flowed, `surf - 1` on a reef, the true-relief bed on sea/rivers/lakes, or `surf - 8`/`DEEP`
   * when painted on flat ground), clamped to `[-RELIEF_DEPTH, surf - 1]`.
   */
  bedLevelAt(col: number, row: number): number {
    const code = this.tileAt(col, row);
    const t = code ? this.palette[code] : undefined;
    const surf = Math.round(this.groundAt(col, row) / LEVEL);
    if (t?.layer !== 'liquid') return surf;
    return this.bedLevelOf(col, row, surf, t, this.waterAt(col, row));
  }

  /** `bedLevelAt` of a tile of liquid `t` whose surface is `surf` and whose water that has flowed is `rec` (T483: read once by the caller). */
  private bedLevelOf(col: number, row: number, surf: number, t: TerrainDef, rec: WaterRecord | undefined): number {
    if (rec && Number.isFinite(rec[0])) return Math.max(-RELIEF_DEPTH, Math.min(surf - 1, rec[0]));
    if (t.depth === 'reef') return Math.max(-RELIEF_DEPTH, surf - 1);
    if (this.relief.hasCliffs(col)) {
      const rawLv = this.relief.level(col, row);
      const rawBed = this.relief.bed(col, row);
      const dig = this.digAt(col, row);
      let b: number;
      if (rawLv < this.seaLevel) b = rawBed + dig;
      else if (rawBed < rawLv) b = surf - (rawLv - rawBed) + dig;
      else b = surf - (t.depth === 'deep' ? 8 : DEEP) + dig;
      return Math.max(-RELIEF_DEPTH, Math.min(surf - 1, b));
    }
    return Math.max(-RELIEF_DEPTH, surf - DEEP);
  }

  /** The height (tiles) of the solid bed at (x, y) (T480, ADR-0259): ground height on land, seabed height under liquid. */
  bedAt(x: number, y: number): number {
    return this.bedLevelAt(Math.floor(x), Math.floor(y)) * LEVEL;
  }

  /** The top stratum of the seabed at (col, row) (T480, ADR-0259): reef rock on reefs/1-level shoals, row 0 of strata elsewhere. */
  bedStratumAt(col: number, row: number): TerrainDef | undefined {
    const code = this.tileAt(col, row);
    const t = code ? this.palette[code] : undefined;
    const surf = Math.round(this.groundAt(col, row) / LEVEL);
    const depth = Math.max(1, surf - this.bedLevelAt(col, row));
    return bedStratum(t, depth, this.stratumAt(col, row, 0), this.strata);
  }

  /** The sea's level (T51a): `universe.json → rilievo.mare`, or the one the relief gives. */
  get seaLevel(): number {
    const m = this.config.relief?.sea;
    return typeof m === 'number' && Number.isFinite(m) ? Math.round(m) : this.relief.sea;
  }

  /**
   * The levels of a loaded place before its lots (T51a): one field for the whole loaded world (`worldLevels`:
   * the sea at its level, each body of water flat as a whole, the banks), made again when a place comes, goes
   * or changes its tiles. A place whose levels change while its tiles do not is drawn again (`Chunk.levels`).
   * A place of the true relief is levelled alone (T504, ADR-0258): its water is the one its network reads (`networkOf`), so that the
   * network's levels and those of the feet are the same tile by tile; only its digs and the water that has flowed are its own over them.
   */
  private levelsOf(ch: Chunk): Int16Array {
    const relief = this.relief, sea = this.seaLevel;
    const f = this.worldField;
    // The water a place draws lies where it draws it wherever the world's water is an automaton (T483): on the server and in a mirror alike.
    const flowing = !!this.waterId();
    let fresh = !!f && f.relief === relief && f.sea === sea && f.ground === this.groundVersion && f.flowing === flowing && f.tiles.size === this.chunks.size;
    if (fresh) for (const c of this.chunks.values()) if (f!.tiles.get(c) !== c.tiles) { fresh = false; break; }
    if (!fresh) {
      const all = [...this.chunks.values()];
      const S = this.config.chunkSize;
      const levels = new Map<Chunk, Int16Array>();
      // The places of the true relief each alone, as their network (T504); those of the hills in one field, as ever (a band apart, T449).
      const drawnOf = flowing ? new Map<Chunk, Int16Array>() : undefined;
      for (const keepCliffs of [false, true]) {
        const list = all.filter((c) => relief.hasCliffs(c.cx * S) === keepCliffs);
        if (!list.length) continue;
        // Where the world's water is an automaton (T483) the water a place draws lies where it draws it: neither a dig nor the water that has
        // flowed lowers it (the hills level a body by its lowest tile, a bank included), as the springs keep it.
        const drawn = flowing ? this.drawnLevels(list, S, keepCliffs) : undefined;
        if (drawn) list.forEach((c, i) => drawnOf!.set(c, drawn[i]));
        const out = worldLevels(
          list,
          S,
          (code) => this.palette[code]?.layer === 'liquid',
          (c, r) => relief.level(c, r) + this.digAt(c, r),
          sea,
          (k, i) => {
            const w = this.waterOf(list[k])?.[i];
            if (w && w[1] > WET) return w[0] + w[1];
            return drawn && !(w && w[2] !== undefined) ? drawn[k][i] : undefined;
          },
          keepCliffs,
        );
        list.forEach((c, i) => levels.set(c, out[i]));
      }
      if (f) for (const c of all) {
        const old = f.levels.get(c);
        if (old && f.tiles.get(c) === c.tiles && old.some((v, i) => v !== levels.get(c)![i])) c.levels = (c.levels ?? 0) + 1;
      }
      this.worldField = { relief, sea, ground: this.groundVersion, flowing, tiles: new Map(all.map((c) => [c, c.tiles])), levels, ...(drawnOf ? { drawn: drawnOf } : {}) };
    }
    return this.worldField!.levels.get(ch)!;
  }

  /** The levels the places draw their water at (T483), by their tiles as drawn, while they stay the same. */
  private drawnField?: { sea: number; relief: Relief; keepCliffs: boolean; tiles: Map<Chunk, string>; levels: Int16Array[] }[];

  /**
   * The levels of the water the places draw (T483): the world's field (`worldLevels`) over their tiles as they were before the water flowed
   * (a tile the water reached is what it was), on the relief without the digs. What the springs of the world's water keep, and where the
   * plans lay that water; the same for the same places, whatever is dug or flows.
   */
  private drawnLevels(list: Chunk[], S: number, keepCliffs: boolean): Int16Array[] {
    const relief = this.relief, sea = this.seaLevel;
    const tiles = new Map<Chunk, string>();
    for (const c of list) {
      const w = this.waterOf(c);
      let t = c.tiles;
      if (w)
        for (const [i, rec] of Object.entries(w))
          if (rec[2] !== undefined && this.palette[rec[2]]) {
            const n = Number(i);
            t = t.slice(0, n) + rec[2] + t.slice(n + 1);
          }
      tiles.set(c, t);
    }
    const cache = (this.drawnField ??= []);
    const hit = cache.find((d) => d.sea === sea && d.relief === relief && d.keepCliffs === keepCliffs && d.tiles.size === tiles.size && [...tiles].every(([c, t]) => d.tiles.get(c) === t));
    if (hit) return list.map((c) => hit.levels[[...hit.tiles.keys()].indexOf(c)]);
    const chunks = list.map((c) => ({ cx: c.cx, cy: c.cy, draft: c.draft, tiles: tiles.get(c)! }));
    const levels = worldLevels(chunks, S, (code) => this.palette[code]?.layer === 'liquid', (c, r) => relief.level(c, r), sea, undefined, keepCliffs);
    const kept = cache.filter((d) => d.keepCliffs !== keepCliffs);
    kept.push({ sea, relief, keepCliffs, tiles, levels });
    this.drawnField = kept;
    return levels;
  }

  /** The ground dug or raised and the water that has flowed of a place (T51b): its plan's, or what the server said. */
  private digsOf(ch: Chunk): Record<string, number> | undefined {
    return ch.plan?.digs ?? ch.digs;
  }
  private waterOf(ch: Chunk): Record<string, WaterRecord> | undefined {
    return ch.plan?.water ?? ch.water;
  }
  private tileOf(col: number, row: number): { ch: Chunk; tile: number } | undefined {
    const ch = this.chunkAt(col, row);
    if (!ch) return undefined;
    const S = this.config.chunkSize;
    return { ch, tile: (Math.floor(row) - ch.cy * S) * S + (Math.floor(col) - ch.cx * S) };
  }
  /** Levels the ground of a tile was dug (negative) or raised (T51b). */
  private digAt(col: number, row: number): number {
    const at = this.tileOf(col, row);
    const d = at && this.digsOf(at.ch)?.[at.tile];
    return typeof d === 'number' && Number.isFinite(d) ? d : 0;
  }
  private waterAt(col: number, row: number): WaterRecord | undefined {
    const at = this.tileOf(col, row);
    return at && this.waterOf(at.ch)?.[at.tile];
  }
  /**
   * The ground of a tile the cut of the layout dug (T550, ADR-0284), for the water that flows: as low as its place has it (its levels, the
   * earth moved), so a ditch that goes under the water beside it fills; undefined for a tile the cut did not dig.
   */
  private cutGround(col: number, row: number): number | undefined {
    const at = this.tileOf(col, row);
    if (!at || at.ch.stage !== 'planned' || at.ch.network?.cut?.[at.tile] === undefined) return undefined;
    return this.placeLevels(at.ch).levels[at.tile];
  }
  /**
   * The water flows into the ditches of a place laid out (T550): every tile the cut dug that lies under the surface of the water beside it
   * (the water one swims) wakes the flow there, which fills it as a dig (`water.ts`); not on a mirror, whose water is the world's, nor for a
   * place that is not in the world (nothing dug: `Network.cut` empty, nothing to do).
   */
  private fillCut(ch: Chunk): void {
    const cut = ch.network?.cut;
    if (this.mirror || !cut || !Object.keys(cut).length || this.chunks.get(ch.key) !== ch) return;
    const S = this.config.chunkSize;
    const levels = this.placeLevels(ch).levels;
    for (const k of Object.keys(cut)) {
      const i = Number(k), c = i % S, r = (i - c) / S;
      const col = ch.cx * S + c, row = ch.cy * S + r;
      const under = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => {
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= S || nr >= S) return false;
        const def = this.palette[ch.tiles[nr * S + nc]];
        return def?.layer === 'liquid' && crossingOf(def) === 'swim' && this.fieldAt(col + dc, row + dr) > levels[i];
      });
      if (under) this.water.wake(col, row);
    }
  }
  /**
   * Whether two tiles beside each other are across a fall (T504): on the border of two places of the true relief, each levelled alone
   * (`levelsOf`), more than a step apart in the world's field. The water that flows does not pour over it (`WaterWorld.joined`): the lake of
   * a massif stays where it is when the ground beside it is dug.
   */
  private fallBetween(col: number, row: number, toCol: number, toRow: number): boolean {
    const S = this.config.chunkSize;
    if (Math.floor(col / S) === Math.floor(toCol / S) && Math.floor(row / S) === Math.floor(toRow / S)) return false;
    if (!this.relief.hasCliffs(col) || !this.relief.hasCliffs(toCol)) return false;
    return Math.abs(this.fieldAt(col, row) - this.fieldAt(toCol, toRow)) > STEP;
  }

  /** The level of a tile in the world's field before the lots (T51a): the water's surface for water. */
  private fieldAt(col: number, row: number): number {
    const at = this.tileOf(col, row);
    if (!at) return Math.max(this.seaLevel, this.relief.level(Math.floor(col), Math.floor(row)));
    return this.levelsOf(at.ch)[at.tile];
  }

  /**
   * Digs (negative) or raises the ground of a tile by whole levels (T51b, ADR-0094): persisted in the place's plan
   * (`scavi`), never below the sea; the water around flows into the hollow (or out of what rose) in the next ticks,
   * as the kernel's cellular automaton (`water.ts`) has it. Only a planned place of the simulation; false otherwise.
   */
  dig(col: number, row: number, delta: number): boolean {
    if (this.mirror || !Number.isFinite(col) || !Number.isFinite(row) || !Number.isFinite(delta)) return false;
    const d = Math.max(-MAX_DIG, Math.min(MAX_DIG, Math.round(delta)));
    const at = this.tileOf(col, row);
    if (!d || !at || at.ch.stage !== 'planned' || !at.ch.plan) return false;
    const { ch, tile } = at;
    const plan = ch.plan!;
    const c = Math.floor(col), r = Math.floor(row);
    // The flow takes the tile as it is before the dig: its bed moves by what the ground moves. Where the world's water is an automaton
    // (T483) the dig goes into it: the bed of the tile's cells moves, their water stays on it.
    const id = this.flowing() ? this.waterId() : undefined;
    if (id) this.automata.syncWindow();
    const held = id ? this.automata.gridsOf(id).map((f) => (f instanceof FlowField ? tileWater(f, c, r) : undefined)).find((t) => t) : undefined;
    if (!id) this.water.wake(c, r);
    const before = this.relief.level(c, r) + this.digAt(c, r);
    const scavi = (plan.digs ??= {});
    const next = Math.max(-2 * MAX_DIG, Math.min(2 * MAX_DIG, (scavi[tile] ?? 0) + d));
    if (next) scavi[tile] = next;
    else delete scavi[tile];
    const moved = this.relief.level(c, r) + next - before;
    const rec = plan.water?.[tile];
    if (rec) rec[0] += moved;
    // Under water the bed moves as it is dug; land never goes below the sea.
    const wet = !!rec || this.palette[ch.tiles[tile]]?.layer === 'liquid';
    const shift = wet ? moved : Math.max(this.seaLevel, before + moved) - Math.max(this.seaLevel, before);
    if (id) {
      // The water a place draws (T483) is pinned where its springs keep it, over its new bed: the hills level a body of water by its lowest
      // tile, and a dig there would lower all of it in the plan.
      const r3 = (v: number) => Math.round(v * 1000) / 1000;
      if (wet && !rec && held?.rest !== undefined) (plan.water ??= {})[tile] = [r3(held.bed / LEVEL + shift), r3(Math.max(0, (held.rest - held.bed) / LEVEL - shift))];
      this.automata.moveBed(id, c, r, shift * LEVEL);
    } else this.water.dig(c, r, shift);
    this.automata.refreshTile(c, r, id);
    this.groundVersion++;
    ch.version++;
    this.saveChunkSoon(ch);
    return true;
  }

  // --- The cover of the terrains (T545, ADR-0269) ----------------------------------------------------------------------------------

  /** What the cover of each place depends on of the solid things and the runes on it (T545): a sum of a hash of each, made with the solids. */
  private solidStamps = new Map<string, number>();

  /** A solid thing that does not walk about (T545): not a person, an animal, a vehicle nor another wanderer; what the cover keeps away from. */
  private stillThing(id: Id): boolean {
    return !this.ecs.has(id, 'mind') && !this.ecs.has(id, 'vehicle') && !this.ecs.has(id, 'remote') && !this.ecs.has(id, 'wander') && !this.ecs.has(id, 'vel');
  }

  /** A still solid thing in the stamps of the places its footprint may reach (`rebuildSolids`). */
  private stampSolid(id: Id, p: { x: number; y: number }, f: Form | undefined): void {
    const S = this.config.chunkSize;
    const reach = f?.reach ?? 0.5;
    const h = hash32(id, Math.round(p.x * 8), Math.round(p.y * 8), f ? hashStr(f.key) : 0);
    for (let cy = Math.floor((p.y - reach) / S); cy <= Math.floor((p.y + reach) / S); cy++)
      for (let cx = Math.floor((p.x - reach) / S); cx <= Math.floor((p.x + reach) / S); cx++) {
        const key = this.chunkKey(cx, cy);
        this.solidStamps.set(key, ((this.solidStamps.get(key) ?? 0) + h) >>> 0);
      }
  }

  /**
   * What a place's cover depends on besides its tiles, its lots and its plan (T545): the still solid things on it, where they stand and
   * whether their forms are ready. In the signature of its mesh (`chunkSig`), cheap: made with the solids at every tick.
   */
  coverStamp(ch: Pick<Chunk, 'key'>): number {
    return this.solidStamps.get(ch.key) ?? 0;
  }

  /** Whether a still solid thing stands on a point (T545): its tile without a form, or its footprint's column there. */
  private stillSolidAt(x: number, y: number): boolean {
    const key = `${Math.floor(x)},${Math.floor(y)}`;
    if (this.solidTiles.has(key)) return true;
    for (const s of this.solidForms.get(key) ?? []) {
      if (s.vehicle || !this.stillThing(s.id)) continue;
      const [lx, lz] = toLocal(x - s.x, y - s.y, s.yaw);
      const g = s.form.result!.grid;
      const vx = Math.floor(lx * s.form.vpt + g.X / 2), vy = Math.floor(lz * s.form.vpt + g.Y / 2);
      if (vx >= 0 && vy >= 0 && vx < g.X && vy < g.Y && s.foot[vx + vy * g.X]) return true;
    }
    return false;
  }

  /**
   * The tiles of a place where no cover grows (T545, ADR-0269), 1 a tile: what is not ground one walks, the paths the kernel digs (and the
   * gates, which are paths), the lots of its structures and of its block (their doors, their floors), the holes over a cellar, a rune on the
   * ground, and where a still solid thing stands (the middle of the tile or one of its quarters under its footprint). The renderer scatters the cover elsewhere;
   * `coverAt` says the same.
   */
  coverMask(ch: Chunk): Uint8Array {
    const S = this.config.chunkSize;
    const out = new Uint8Array(S * S);
    const path = this.pathCode();
    const holes = this.holesIn(ch);
    for (let i = 0; i < S * S; i++) if (this.coverBare(ch, i, path, holes)) out[i] = 1;
    return out;
  }

  /** Whether no cover grows on a tile of a place (`coverMask`, one tile: what `coverAt` asks). */
  private coverBare(ch: Chunk, i: number, path = this.pathCode(), holes = this.holesIn(ch)): boolean {
    const S = this.config.chunkSize;
    if (ch.tiles[i] === path || !coversGround(this.palette[ch.tiles[i]!]) || holes.has(i)) return true;
    const c = i % S, r = Math.floor(i / S);
    const inBox = (b: { x0: number; y0: number; x1: number; y1: number }) => c >= b.x0 && c <= b.x1 && r >= b.y0 && r <= b.y1;
    if (ch.lots.some(inBox) || (ch.blockLot && inBox(ch.blockLot))) return true;
    const x = ch.cx * S + c, y = ch.cy * S + r;
    // A rune on the ground is read, never hidden.
    if (this.runeTiles.has(`${x},${y}`)) return true;
    if (!this.solidForms.has(`${x},${y}`) && !this.solidTiles.has(`${x},${y}`)) return false;
    for (const [dx, dy] of [[0.5, 0.5], [0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]] as const) if (this.stillSolidAt(x + dx, y + dy)) return true;
    return false;
  }

  /** The instances of cover of a place that are things of the world (T545): its plan's, or the server's in a thin client, as keys. */
  uncoveredIn(ch: Chunk): Set<string> {
    if (ch.uncovered) return new Set(ch.uncovered);
    return new Set(readUncovered(ch.plan?.uncovered, this.config.chunkSize).map((u) => uncoveredKey(u.tile, u.model, u.n)));
  }

  /** The cover of a terrain as the kernel reads it (T545): its kinds, only on the ground one walks. */
  coverKinds(code: string): CoverKind[] | undefined {
    return coverOf(this.palette[code]);
  }

  /**
   * The instances of cover on a tile (T545, ADR-0269), as the renderer scatters them: the kinds of its terrain whose programs the library
   * has, never where `coverMask` says none, without those that became things of the world. Fresh copies; none off the loaded places.
   */
  coverAt(col: number, row: number): CoverInstance[] {
    if (!Number.isFinite(col) || !Number.isFinite(row)) return [];
    const c = Math.floor(col), r = Math.floor(row);
    const at = this.tileOf(c, r);
    if (!at) return [];
    const kinds = this.coverKinds(at.ch.tiles[at.tile] ?? '')?.filter((k) => this.forms.usable(k.model));
    if (!kinds?.length || this.coverBare(at.ch, at.tile)) return [];
    const taken = this.uncoveredIn(at.ch);
    return coverOnTile(kinds, c, r, (m) => this.forms.seedsOf(m)).filter((i) => !taken.has(uncoveredKey(at.tile, i.model, i.n)));
  }

  /** The cover of a tile for Lua (`world.cover_at`, T545): `{model, n, x, y}` of each instance, copies. */
  coverSeen(x: unknown, y: unknown): Array<{ model: string; n: number; x: number; y: number }> {
    if (typeof x !== 'number' || typeof y !== 'number') return [];
    return this.coverAt(x, y).map((i) => ({ model: i.model, n: i.n, x: i.x, y: i.y }));
  }

  /**
   * An instance of cover becomes a thing of the world (T545, ADR-0269, D1 of T509): the stone the key lies under. Of the instances of the tile
   * at (x, y) (`coverAt`), the one said (`which`: its program and number) or the nearest to the point; the thing is `module`, an entity of
   * the library, put by the kernel at the instance's point with its look (the program, the seed and the turn the cover had there), and written
   * in its place's plan (`ChunkPlan.uncovered`), so that it is there at every load and the instance is never drawn as cover again. The id of
   * the thing, or undefined: no such instance, a place not planned, a module that is not a thing, `MAX_UNCOVERED` already, a mirror.
   */
  uncover(x: unknown, y: unknown, module: unknown, which?: { model?: unknown; n?: unknown }): Id | undefined {
    if (this.mirror || typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y) || typeof module !== 'string') return undefined;
    const at = this.tileOf(x, y);
    if (!at || at.ch.stage !== 'planned' || !at.ch.plan) return undefined;
    const m = this.modules.get(module);
    if (!this.coverThing(m)) return undefined;
    const list = this.coverAt(x, y);
    // From Lua a nil is null: only a program's name says which.
    const model = typeof which?.model === 'string' ? which.model : undefined;
    const pick = model !== undefined
      ? list.find((i) => i.model === model && i.n === which!.n)
      : which?.model == null
        ? [...list].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]
        : undefined;
    if (!pick) return undefined;
    const { ch, tile } = at;
    const S = this.config.chunkSize;
    const kept = readUncovered(ch.plan!.uncovered, S);
    if (kept.length >= MAX_UNCOVERED) return undefined;
    const u: Uncovered = { tile, model: pick.model, n: pick.n, module, seed: pick.seed };
    ch.plan!.uncovered = [...kept, u];
    const id = this.spawnUncovered(ch, u);
    ch.version++;
    this.saveChunkSoon(ch);
    return id;
  }

  /** What an instance of cover may become (T545): a thing of the world, an entity that is neither a person nor a vehicle. */
  private coverThing(m: ModuleEntry | undefined): m is ModuleEntry {
    return !!m && m.manifest.kind === 'entity' && !m.manifest.persona && !this.vehicleSpecFor(m.manifest);
  }

  /** The thing an instance of cover became (T545), at the instance's point with its look; undefined if its module is not a thing any more. */
  private spawnUncovered(ch: Chunk, u: Uncovered): Id | undefined {
    const m = this.modules.get(u.module);
    if (!this.coverThing(m)) return undefined;
    const S = this.config.chunkSize;
    const origin = `${ch.key}#u${u.tile}.${u.model}.${u.n}`;
    if (this.consumed.has(origin)) return undefined;
    // Where it stood and how it was turned depend on the tile, the program and the number only, never on the seeds the program has.
    const i = coverInstance(u.model, ch.cx * S + (u.tile % S), ch.cy * S + Math.floor(u.tile / S), u.n, 1);
    const id = this.spawnModuleEntity(m, i.x, i.y, ch.key, origin);
    const form: FormComp | undefined = this.ecs.get(id, 'form');
    // It wears the instance's look: never the model of its module, which would show another thing where the stone was.
    if (form) {
      Object.assign(form, { model: u.model, seed: u.seed, yaw: i.yaw });
      delete form.wanted;
      delete form.classe;
    }
    this.ecs.set(id, 'cover', { model: u.model, n: u.n });
    return id;
  }

  /**
   * The cover of a terrain changed with the world on (T545, ADR-0269, D1 of T509): a kind more, another density, one less, within the kernel's
   * limits (`COVER_LIMITS`, `coverErrors`): only on the ground one walks, every program one the library has, of the class `cover`, or a kind
   * still to sculpt (T546, ADR-0275: an id `cover-…` the library does not have, with its `name` and `look`), which the `ModelDirector` puts in
   * the Landscaper's queue and which is drawn when the library has it. One commit of the Council on the terrains' manifest (`councilMayWrite`):
   * every place is drawn again with it. Only the master in a multiplayer game, never from Lua (the cover is not in the state: it is how the
   * terrain looks). The line of what changed, or why nothing did.
   */
  setCover(code: unknown, kinds: unknown, agent: AgentId = 'cartographer'): { ok: true; text: string } | { ok: false; reason: string } {
    if (this.mirror) return { ok: false, reason: 'solo il mondo cambia i suoi terreni' };
    if (this.readOnly() !== undefined) return { ok: false, reason: 'questo universo si legge soltanto' };
    if (this.manyPlayers() && !this.isMaster()) return { ok: false, reason: 'solo il master cambia la copertura dei terreni' };
    const path = this.terrain?.manifestPath;
    if (!path || !this.repo.working[path]) return { ok: false, reason: 'il mondo non ha i suoi terreni' };
    let man: { tiles?: Record<string, TerrainDef> };
    try {
      man = JSON.parse(this.repo.working[path]!);
    } catch {
      return { ok: false, reason: 'i terreni del mondo non si leggono' };
    }
    const tile = typeof code === 'string' && man.tiles && Object.hasOwn(man.tiles, code) ? man.tiles[code] : undefined;
    if (!tile || typeof tile !== 'object') return { ok: false, reason: `nessun terreno «${String(code)}»` };
    if (!coversGround(tile)) return { ok: false, reason: `su «${tile.name}» non cresce niente: non è terra che si cammina` };
    const errors = coverErrors(code as string, kinds);
    if (errors.length) return { ok: false, reason: errors.join('; ') };
    // A program of the library says its name itself: only a kind still to sculpt keeps the one it was given (T546).
    const next = (readCover(kinds) ?? []).map((k) => (this.forms.info(k.model) ? { model: k.model, density: k.density } : k));
    for (const k of next) {
      if (!this.forms.info(k.model)) {
        // A kind still to sculpt (T546): the Landscaper writes it; without its name and look nobody knows what it is.
        if (!k.model.startsWith(COVER_PREFIX) || !k.name || !k.look) return { ok: false, reason: `la libreria non ha «${k.model}» e non si sa che cosa scolpire (un tipo nuovo dice name e look)` };
        continue;
      }
      if (this.forms.classOf(k.model).id !== 'cover') return { ok: false, reason: `«${k.model}» non è della classe cover` };
    }
    const before = coverOf(tile) ?? [];
    if (JSON.stringify(before) === JSON.stringify(next)) return { ok: false, reason: 'niente cambia' };
    // None is said as an empty list.
    tile.cover = next;
    const text = JSON.stringify(man, null, 2) + '\n';
    const invalid = this.validator.validateFile(path, text);
    if (invalid.length) return { ok: false, reason: invalid.join(' · ') };
    const prev = this.repo.working[path] ?? null;
    this.repo.write(path, text);
    this.applyFiles({ ...this.repo.working });
    if (this.faults.list().some((f) => f.key === `manifest:${path}`)) {
      this.repo.write(path, prev);
      this.applyFiles({ ...this.repo.working });
      return { ok: false, reason: 'il mondo si romperebbe' };
    }
    const said = next.length ? next.map((k) => `${this.forms.info(k.model)?.name ?? k.name ?? k.model} ${String(k.density).replace('.', ',')} a casella${this.forms.info(k.model) ? '' : ' (da scolpire)'}`).join(', ') : 'nessuna';
    const c = this.repo.commit(`copertura di «${tile.name}»: ${said}`, 'agent');
    this.council.say(agent, 'propone', `la copertura di «${tile.name}»: ${said} (commit ${c.id})`);
    return { ok: true, text: `Su «${tile.name}» ora: ${said}.` };
  }

  /**
   * The cover of a terrain on the Referente's request (T545, ADR-0269): the Cartographer chooses it among the programs of the class `cover`
   * the library has (`askCover`), the kernel writes it within its limits (`setCover`, one commit); what it refuses goes back once with the
   * reason, and what is still refused does not go in (a shortfall).
   */
  async coverTerrain(request: string, chi: string = this.payerNow()): Promise<{ ok: true; text: string } | { ok: false; reason: string }> {
    const lacking = (outcome: 'refusal' | 'invalid' | 'error', reason: string) => {
      this.noteShortfall({ request, who: chi, agent: 'cartographer', task: COVER_TASK, outcome, reason });
      return { ok: false as const, reason };
    };
    if (this.readOnly() !== undefined) return { ok: false, reason: 'questo universo si legge soltanto' };
    if (this.manyPlayers() && !this.isMaster()) return { ok: false, reason: 'solo il master cambia la copertura dei terreni' };
    const library = Object.entries(this.forms.models())
      .filter(([id]) => this.forms.classOf(id).id === 'cover' && this.forms.usable(id))
      .map(([id, info]) => ({ id, name: info.name ?? id }));
    if (!library.length) return lacking('invalid', 'il mondo non ha ancora coperture da dare ai terreni');
    let sentBack: string | undefined;
    const refused: string[] = [];
    for (let round = 0; round < 2; round++) {
      let a;
      try {
        a = await askCover(this.council, request, this.palette, library, { chi, sentBack });
      } catch (e) {
        return lacking('error', `il Cartografo non risponde: ${(e as Error).message}`);
      }
      if (a.refusal && !a.code) return lacking('refusal', [...refused, a.refusal].join('; '));
      // A new cover takes its id from its name (T546): the Landscaper sculpts it.
      const r = this.setCover(a.code, this.namedCover(a.cover), 'cartographer');
      if (r.ok) return r;
      sentBack = r.reason;
      if (!refused.includes(r.reason)) refused.push(r.reason);
      this.council.say('kernel', 'scarta', sentBack, 'cartographer', COVER_TASK);
    }
    return lacking('invalid', refused.join('; ') || 'niente cambia');
  }

  /**
   * The kinds of a cover the Council said, with their programs (T546, `namedKinds`): the library's as they are, a new one named from its
   * name with an id no other model has, its texts within the fourth wall.
   */
  namedCover(raw: unknown): unknown[] {
    const words = wordsOf(this.files);
    const world = languageOf(this.files);
    return namedKinds(raw, (id) => this.isCoverModel(id), (id) => !!this.forms.info(id) && !this.isCoverModel(id), (text) => metaBreak(text, words, world) !== undefined);
  }

  /** Whether a terrain of before that says no cover takes the seed's its name says (T546, ADR-0275): the terrains' manifest's switch. */
  coverByNameOn(): boolean {
    return this.terrain?.manifest.coverByName !== false;
  }

  /**
   * The master turns the repair of the cover by the name on or off (T546, ADR-0275, D6 A of T509): `coverByName: false` in the terrains'
   * manifest (on, the field goes), one commit; the places are drawn again. Only the master, never on a mirror (in a multiplayer game the master's
   * branch carries it, like every file) nor on a universe that is only read. The line of what changed, or why nothing did.
   */
  setCoverByName(on: boolean): { ok: true; text: string } | { ok: false; reason: string } {
    if (this.mirror) return { ok: false, reason: 'lo decide il mondo: in una partita di molti dal ramo del master (modules/world.terrain/manifest.json → coverByName)' };
    if (this.readOnly() !== undefined) return { ok: false, reason: 'questo universo si legge soltanto' };
    if (!this.isMaster()) return { ok: false, reason: 'solo il master decide la copertura dal nome' };
    const path = this.terrain?.manifestPath;
    if (!path || !this.repo.working[path]) return { ok: false, reason: 'il mondo non ha i suoi terreni' };
    if (this.coverByNameOn() === on) return { ok: false, reason: 'niente cambia' };
    let man: Record<string, unknown>;
    try {
      man = JSON.parse(this.repo.working[path]!);
    } catch {
      return { ok: false, reason: 'i terreni del mondo non si leggono' };
    }
    if (on) delete man.coverByName;
    else man.coverByName = false;
    const text = JSON.stringify(man, null, 2) + '\n';
    const invalid = this.validator.validateFile(path, text);
    if (invalid.length) return { ok: false, reason: invalid.join(' · ') };
    this.repo.write(path, text);
    this.applyFiles({ ...this.repo.working });
    const said = on ? 'accesa: i terreni che non dicono una copertura prendono quella del seme che dice il loro nome' : 'spenta: un terreno che non dice una copertura resta nudo';
    this.repo.commit(`copertura dal nome ${on ? 'accesa' : 'spenta'}`, 'player');
    return { ok: true, text: `Copertura dal nome ${said}.` };
  }

  /** The settings this universe's modules of complexes are for (T620): those the master may choose among. */
  complexSettings(): string[] {
    return [...new Set(complexModules(this.files).map((m) => m.setting))].sort();
  }

  /**
   * The master chooses the setting of the world (T620, ADR-0310): `universe.json → setting`, the structural set its complexes are woven of,
   * one of its modules' (`complexSettings`), or none (`null`: the kernel reads it from the name and the theme, as before). One commit; the complexes
   * still stand only where `complexes` says so. Only the master, never on a mirror nor on a universe that is only read.
   */
  setSetting(setting: string | null): { ok: true; text: string } | { ok: false; reason: string } {
    if (this.mirror) return { ok: false, reason: 'lo decide il mondo: in una partita di molti dal ramo del master (universe.json → setting)' };
    if (this.readOnly() !== undefined) return { ok: false, reason: 'questo universo si legge soltanto' };
    if (!this.isMaster()) return { ok: false, reason: "solo il master sceglie l'ambientazione del mondo" };
    if (setting !== null && !this.complexSettings().includes(setting)) return { ok: false, reason: `nessun set strutturale del mondo è dell'ambientazione «${String(setting)}»` };
    if ((this.config.setting ?? null) === setting) return { ok: false, reason: 'niente cambia' };
    let raw: Record<string, unknown>;
    try {
      raw = JSON.parse(this.repo.working['universe.json'] ?? '');
    } catch {
      return { ok: false, reason: 'universe.json non si legge' };
    }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, reason: 'universe.json non si legge' };
    if (setting === null) delete raw.setting;
    else raw.setting = setting;
    this.repo.write('universe.json', JSON.stringify(raw, null, 2) + '\n');
    this.applyFiles({ ...this.repo.working });
    this.repo.commit(setting === null ? 'ambientazione tolta' : `ambientazione ${setting}`, 'player');
    return { ok: true, text: setting === null ? "Ambientazione tolta: il mondo la ricava dal suo nome e dal suo tema." : `Ambientazione: ${setting}.` };
  }

  /**
   * The repair of the terrains of a universe of before (T553, ADR-0296, D6 B of T509): what the Council said of some terrains (their cover,
   * what the wind lifts from them, their line and its arm) written into the terrains' manifest, only the fields `TERRAIN_REPAIR_FIELDS`, one
   * commit of the Council after the validator; nothing on a mirror nor on a universe that is only read, nor where the world would break. Only
   * the deferred regeneration (`npm run genera -- <u> --rigenera terreno`) calls it, never Lua nor a client.
   */
  repairTerrains(patch: Record<string, Partial<TerrainDef>>, message: string): { ok: true; codes: string[] } | { ok: false; reason: string } {
    if (this.mirror) return { ok: false, reason: 'solo il mondo cambia i suoi terreni' };
    if (this.readOnly() !== undefined) return { ok: false, reason: 'questo universo si legge soltanto' };
    const path = this.terrain?.manifestPath;
    if (!path || !this.repo.working[path]) return { ok: false, reason: 'il mondo non ha i suoi terreni' };
    let man: { tiles?: Record<string, TerrainDef> };
    try {
      man = JSON.parse(this.repo.working[path]!);
    } catch {
      return { ok: false, reason: 'i terreni del mondo non si leggono' };
    }
    const codes: string[] = [];
    for (const [code, fields] of Object.entries(patch)) {
      const tile = man.tiles && Object.hasOwn(man.tiles, code) ? man.tiles[code] : undefined;
      if (!tile || typeof tile !== 'object') continue;
      let changed = false;
      for (const f of TERRAIN_REPAIR_FIELDS) {
        if (!Object.hasOwn(fields, f) || JSON.stringify(tile[f]) === JSON.stringify(fields[f])) continue;
        (tile as unknown as Record<string, unknown>)[f] = fields[f];
        changed = true;
      }
      if (changed) codes.push(code);
    }
    if (!codes.length) return { ok: false, reason: 'niente cambia' };
    const text = JSON.stringify(man, null, 2) + '\n';
    const invalid = this.validator.validateFile(path, text);
    if (invalid.length) return { ok: false, reason: invalid.join(' · ') };
    const prev = this.repo.working[path] ?? null;
    this.repo.write(path, text);
    this.applyFiles({ ...this.repo.working });
    if (this.faults.list().some((f) => f.key === `manifest:${path}`)) {
      this.repo.write(path, prev);
      this.applyFiles({ ...this.repo.working });
      return { ok: false, reason: 'il mondo si romperebbe' };
    }
    this.repo.commit(message, 'agent');
    return { ok: true, codes };
  }

  /**
   * The water's steps (T51b): `WATER_STEPS` every `WATER_EVERY` ticks while it moves; what one sees changes in the plans. Where the world
   * declares its water as an automaton (T483) that one steps it, and here what it changed goes into the plans (`flowTick`).
   */
  private waterTick(): void {
    if (this.flowing()) return this.flowTick();
    if (!this.water.moving || this.tickCount % WATER_EVERY !== 0) return;
    for (let i = 0; i < WATER_STEPS && this.water.step(); i++);
    this.applyWater(this.water.changed(!this.water.moving));
    this.water.rest();
  }

  /** The id of the world's water (T483): its first `flow` automaton, or none (then `water.ts`); read once for each list of automata. */
  waterId(): string | undefined {
    const list = this.config.nature.automata;
    if (this.waterOfList?.list !== list) this.waterOfList = { list, id: waterSpecOf(list)?.id };
    return this.waterOfList?.id;
  }
  private waterOfList?: { list: AutomatonSpec[] | undefined; id: string | undefined };

  /** Whether the world's water is its automaton (T483): a `flow` declared, the engine on, not a mirror (whose water is the server's). */
  flowing(): boolean {
    return !this.mirror && this.automata.active && !!this.waterId();
  }

  /**
   * A tile of the world's water as the places' plans have it (T483), in tiles: a wall where nothing flows (a place not planned, the void,
   * lava, a wall or a rock of the terrain); the sea (deep water at the sea's level) a source at its level; the water a place draws over its
   * bed (`bedLevelAt`) at its level, which its springs keep; the water that has flowed (`plan.water`, land that became water) as it was
   * left, and so the land it wets; the rest of the land at its level (`placeLevels`: the lots flat, the ramps, the cut). The sides of
   * the tile that are a cascade to another place of the true relief are shut (`cascadeSides`).
   */
  waterCellOf(col: number, row: number): FlowCell {
    const wall: FlowCell = { bed: 0, depth: 0, wall: true };
    const at = this.tileOf(col, row);
    if (!at || at.ch.stage !== 'planned' || !at.ch.plan) return wall;
    const code = at.ch.tiles[at.tile];
    const def = this.palette[code];
    if (!def || isVoid(def)) return wall;
    const shut = this.cascadeSides(col, row);
    const m = this.placeMemo(at.ch);
    const lv = m.levels[at.tile];
    const rec = this.waterOf(at.ch)?.[at.tile];
    if (def.layer === 'liquid') {
      if (crossingOf(def) !== 'swim') return wall;
      const bed = this.bedLevelOf(col, row, lv, def, rec);
      const depth = Math.max(0, lv - bed) * LEVEL;
      if (lv <= this.seaLevel && def.depth === 'deep') return { bed: bed * LEVEL, depth, source: true, shut, code };
      // What its springs keep is the level its place draws (`drawnLevels`), not the one of now: a place lays its water flat at its lowest
      // tile, and while a hollow beside it fills that is lower.
      const drawn = !rec || rec[2] === undefined;
      return { bed: bed * LEVEL, depth, ...(drawn ? { rest: (m.drawn?.[at.tile] ?? lv) * LEVEL } : {}), shut, code };
    }
    if (def.solid && (def.layer === 'wall' || def.layer === 'rock')) return wall;
    if (rec && Number.isFinite(rec[0]) && Number.isFinite(rec[1])) return { bed: rec[0] * LEVEL, depth: Math.max(0, rec[1]) * LEVEL, shut, code };
    return { bed: lv * LEVEL, depth: 0, shut, code };
  }

  /**
   * The sides of a tile that are a cascade (T483; T504, ADR-0258): to a planned place of the true relief more than a step apart
   * (`fallBetween`), bits of `SHUT`. The world's water does not cross them, as `water.ts` did not (`WaterWorld.joined`): measured, a
   * cascade the water crosses empties the brink of the place above by three levels and a half and floods the banks of the one below.
   */
  private cascadeSides(col: number, row: number): number {
    if (!this.relief.hasCliffs(col)) return 0;
    const S = this.config.chunkSize;
    const here = this.tileOf(col, row);
    if (!here) return 0;
    const level = this.placeMemo(here.ch).field[here.tile];
    let bits = 0;
    for (const [dc, dr, bit] of [[1, 0, SHUT.e], [0, 1, SHUT.s], [-1, 0, SHUT.w], [0, -1, SHUT.n]] as const) {
      const nc = col + dc, nr = row + dr;
      // `fallBetween`: on the border of two places of the true relief, more than a step apart in the world's field.
      if (Math.floor(nc / S) === Math.floor(col / S) && Math.floor(nr / S) === Math.floor(row / S)) continue;
      const there = this.tileOf(nc, nr);
      if (!there || there.ch.stage !== 'planned' || !this.relief.hasCliffs(nc)) continue;
      if (Math.abs(level - this.placeMemo(there.ch).field[there.tile]) > STEP) bits |= bit;
    }
    return bits;
  }

  /** The levels of a place for the world's water (T483): from the memo of a binding pass, or read now. */
  private placeMemo(ch: Chunk): { levels: Int16Array; field: Int16Array; drawn?: Int16Array } {
    const hit = this.flowMemo?.get(ch);
    if (hit) return hit;
    const levels = this.placeLevels(ch).levels;
    const m = { levels, field: this.levelsOf(ch), drawn: this.worldField?.drawn?.get(ch) };
    this.flowMemo?.set(ch, m);
    return m;
  }

  /**
   * The world's water into the places (T483), every `WATER_EVERY` ticks: of the tiles of the blocks that moved, what one sees (land the
   * water reaches, water that dries, the surface of the water that has flowed, rounded to a level: `waterSays`), and once a block is still
   * their exact amounts, as `water.ts` wrote them at rest. The water a place draws is its springs': its plan keeps it and it is never
   * written, so the levels its network reads stay (T504). When the places in the window change, the levels the springs keep are read again.
   */
  private flowTick(): void {
    if (this.tickCount % WATER_EVERY !== 0) return;
    const id = this.waterId()!;
    if (this.flowRestStale) {
      this.flowRestStale = false;
      this.automata.refreshRest(id);
    }
    const list: WaterChange[] = [];
    for (const f of this.automata.gridsOf(id)) {
      if (!(f instanceof FlowField)) continue;
      for (let b = 0; b < f.dirty.length; b++) {
        if (!f.dirty[b]) continue;
        const still = !f.awake[b];
        if (still) f.dirty[b] = 0;
        const bx = b % f.bw, by = (b - bx) / f.bw;
        const per = Math.max(1, Math.round(1 / f.cell));
        const x0 = f.ox + bx * FLOW_BLOCK, y0 = f.oy + by * FLOW_BLOCK;
        const x1 = Math.min(f.ox + f.W, x0 + FLOW_BLOCK), y1 = Math.min(f.oy + f.H, y0 + FLOW_BLOCK);
        for (let row = Math.floor(y0 / per); row <= Math.floor((y1 - 1) / per); row++)
          for (let col = Math.floor(x0 / per); col <= Math.floor((x1 - 1) / per); col++) {
            const x = this.flowChange(f, col, row, still);
            if (x) list.push(x);
          }
      }
    }
    this.applyFlow(list);
  }

  /**
   * What a tile of the world's water changed of its plan (T483), or nothing: the sea and the water a place draws never; the rest when what one
   * sees of it changed, or, `exact`, when its amounts did.
   */
  private flowChange(f: FlowField, col: number, row: number, exact: boolean): WaterChange | undefined {
    const t = tileWater(f, col, row);
    if (!t || t.source || t.rest !== undefined) return undefined;
    const at = this.tileOf(col, row);
    if (!at?.ch.plan || at.ch.stage !== 'planned') return undefined;
    const liquid = this.palette[at.ch.tiles[at.tile]]?.layer === 'liquid';
    const rec = at.ch.plan.water?.[at.tile];
    const bed = t.bed / LEVEL, water = t.depth / LEVEL;
    if (exact) {
      const same = rec ? Math.abs(rec[0] - bed) < 0.001 && Math.abs(rec[1] - water) < 0.001 : !liquid && water < 0.001;
      if (same) return undefined;
    } else {
      const said = rec ? waterSays(rec[0], rec[1], WET) : liquid ? `w${this.placeLevels(at.ch).levels[at.tile]}` : 'l';
      if (said === waterSays(bed, water, WET)) return undefined;
    }
    return { col, row, bed, water, wet: water > WET };
  }

  /** Writes what the world's water changed (T483) as `water.ts`'s changes are written; the tiles it changes are not bound again. */
  private applyFlow(list: WaterChange[]): void {
    if (!list.length) return;
    this.flowWriting = true;
    try {
      this.applyWater(list);
    } finally {
      this.flowWriting = false;
    }
  }

  /** A place leaves the world (T483): what the water did on it goes into its plan, exact, before it goes. */
  private flushFlow(ch: Chunk): void {
    if (!this.flowing()) return;
    const S = this.config.chunkSize;
    const list: WaterChange[] = [];
    for (const f of this.automata.gridsOf(this.waterId()!)) {
      if (!(f instanceof FlowField)) continue;
      for (let row = ch.cy * S; row < (ch.cy + 1) * S; row++)
        for (let col = ch.cx * S; col < (ch.cx + 1) * S; col++) {
          const x = this.flowChange(f, col, row, true);
          if (x) list.push(x);
        }
    }
    this.applyFlow(list);
  }

  /**
   * The current of the world's water at a point (T483): where it goes and how fast, in tiles a second, a copy within `cap`; undefined in a
   * world whose water is not an automaton, out of its window, where the water is shallower than `CURRENT.depth`, and in a mirror (the
   * server's water is not on the wire).
   */
  currentAt(x: unknown, y: unknown, cap: number = Infinity): CurrentHere | undefined {
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y) || !this.flowing()) return undefined;
    this.automata.syncWindow();
    const s = this.automata.sample(this.waterId()!, x, y);
    if (!s || typeof s !== 'object' || !('depth' in s) || !(s.depth >= CURRENT.depth)) return undefined;
    return currentHere(s.vx, s.vy, cap);
  }

  /**
   * The current carries the wanderer acting who swims (T483), at most `CURRENT.swimmer` tiles a second: below the slowest swimming, so one
   * always gets out of it (rule 10). Not who is on a deck, climbs, jumps or is carried; axis by axis where the body is free, as a step. Only
   * where this kernel moves them: a client moves its own and does not know the water.
   */
  private currentTick(dt: number): void {
    const id = this.wanderer().id;
    if (!this.flowing() || this.remote.has(id) || this.dying.has(id) || !(dt > 0)) return;
    const e = this.wandererEntity;
    if (this.ecs.has(e, 'carrier') || this.aboard() !== undefined || !this.swimming()) return;
    const c = this.wandererCarpet();
    const cur = this.currentAt(c.x, c.y, CURRENT.swimmer);
    if (!cur || !(cur.speed > 1e-4)) return;
    const r = Number(this.ecs.get(e, 'body')?.r) || BODY_R;
    const z = this.wandererPos().z;
    let { x, y } = c;
    if (this.bodyFree(x + cur.vx * dt, y, r, z)) x += cur.vx * dt;
    if (this.bodyFree(x, y + cur.vy * dt, r, z)) y += cur.vy * dt;
    if (x !== c.x || y !== c.y) this.shiftWanderer(x - c.x, y - c.y);
  }

  /** Writes what the flow changed into the places: the water of each tile, and the tiles that became water or land. */
  private applyWater(list: WaterChange[]): void {
    if (!list.length) return;
    const touched = new Set<Chunk>();
    const isWet = (code?: string) => this.palette[code ?? '']?.layer === 'liquid';
    for (const x of list) {
      const at = this.tileOf(x.col, x.row);
      if (!at?.ch.plan || at.ch.stage !== 'planned') continue;
      const { ch, tile } = at;
      const acqua = (at.ch.plan.water ??= {});
      const old = acqua[tile];
      const code = ch.tiles[tile];
      const round = (v: number) => Math.round(v * 1000) / 1000;
      let prima = old?.[2];
      if (x.wet && !isWet(code)) {
        // Land that became water: the kind of water it came from, or of a neighbour, or the first of the palette.
        const near = [x.from, [x.col + 1, x.row], [x.col - 1, x.row], [x.col, x.row + 1], [x.col, x.row - 1]].map((p) => p && this.tileAt(p[0], p[1]));
        const wetCode = near.find((t) => isWet(t)) ?? Object.keys(this.palette).find((t) => isWet(t));
        if (!wetCode) continue;
        prima = code;
        this.setTile(x.col, x.row, wetCode);
      } else if (!x.wet && isWet(code)) {
        // Water that dried: what it was, or the land beside it that does not block.
        const near = [[x.col + 1, x.row], [x.col - 1, x.row], [x.col, x.row + 1], [x.col, x.row - 1]].map(([a, b]) => this.tileAt(a, b));
        const land = prima && this.palette[prima] ? prima : (near.find((t) => t && !isWet(t) && !this.palette[t]?.solid) ?? this.pathCode());
        this.setTile(x.col, x.row, land);
        prima = undefined;
      }
      if (x.water < 0.001 && !isWet(ch.tiles[tile])) delete acqua[tile];
      else acqua[tile] = prima ? [round(x.bed), round(x.water), prima] : [round(x.bed), round(x.water)];
      touched.add(ch);
    }
    for (const ch of touched) {
      ch.version++;
      this.saveChunkSoon(ch);
    }
    this.groundVersion++;
  }

  /** The height (tiles) of the ground at a point of the simulation: the world's levels (T51a); lots lie flat; the earth of the ramps (T474). */
  groundAt(x: number, y: number): number {
    const col = Math.floor(x), row = Math.floor(y);
    const S = this.config.chunkSize;
    const cx = Math.floor(col / S), cy = Math.floor(row / S);
    const ch = this.chunks.get(this.chunkKey(cx, cy));
    if (!ch) return Math.max(this.seaLevel, this.relief.level(col, row)) * LEVEL;
    return this.placeLevels(ch).levels[(row - cy * S) * S + (col - cx * S)] * LEVEL;
  }

  /**
   * The levels of a loaded place (T51a, T474): the world's field, its lots flat (the lot of a block at the block's level, T370), the rise of
   * the tests where one is set (`syntheticRise`), the earth of its ramps; with whether two of its tiles beside each other are more than a step apart
   * (`steep`: never with the relief of today, and then the collision asks no more).
   */
  private placeLevels(ch: Chunk): { levels: Int16Array; steep: boolean } {
    const S = this.config.chunkSize;
    const field = this.levelsOf(ch);
    let l = this.levelCache.get(ch);
    if (l?.tiles !== ch.tiles || l.lots !== ch.lots || l.field !== field || l.block !== ch.blockLot || l.ramps !== ch.ramps || l.rise !== this.rise) {
      const lots = ch.blockLot ? [ch.blockLot, ...ch.lots] : ch.lots;
      const liquid = (code: string) => this.palette[code]?.layer === 'liquid';
      const levels = chunkLevels(ch.tiles, S, liquid, (c, r) => field[r * S + c], lots, this.relief.hasCliffs(ch.cx * S));
      this.riseOn(ch, levels, ch.tiles, lots);
      // The earth of the ramps and of the cut (T550), never on the water: a ditch the water filled lies at its surface.
      addMoved(levels, ch.ramps, (i) => !liquid(ch.tiles[i]));
      l = { tiles: ch.tiles, lots: ch.lots, block: ch.blockLot, field, ramps: ch.ramps, rise: this.rise, levels, steep: steepOf(levels, S, (i) => liquid(ch.tiles[i])) };
      this.levelCache.set(ch, l);
    }
    return l;
  }

  /**
   * The synthetic rise (T474): levels a test or the console adds to the land of the loaded places (never to their water nor their lots), so
   * that the rule 10 of the steps is seen at work on cliffs the relief of today never has. Never saved, never from Lua, never on the wire.
   */
  private rise?: Rise;

  /**
   * Sets (or, without a function, takes away) the synthetic rise of the tests and of the console (T474): `fn(col, row)` levels (a quarter of a
   * tile each, at most 64 either way) over the ground of the simulation. The loaded places lay out their network again with it (their ramps
   * and enclaves; what stands on them stays where it is) and are drawn again. Only on the kernel that sets it: a thin client is its own.
   */
  syntheticRise(fn?: (col: number, row: number) => number): void {
    this.rise = typeof fn === 'function' ? { fn } : undefined;
    for (const ch of this.chunks.values()) {
      if (!this.mirror && ch.stage === 'planned' && ch.plan) {
        const { result } = this.layoutOf(ch, ch.plan, this.pathCode(), true);
        this.knowNetwork(ch, this.networkOf(ch, ch.plan, result, ch.tiles, ch.blockLot ? [ch.blockLot, ...ch.lots] : ch.lots));
      }
      ch.levels = (ch.levels ?? 0) + 1;
    }
    this.groundVersion++;
    this.npc.forgetWays();
  }

  /** The rise of the tests on the land of a place's levels (T474): a function that throws or says no number adds nothing. */
  private riseOn(ch: Pick<Chunk, 'cx' | 'cy'>, levels: Int16Array, tiles: string, lots: readonly LotBox[]): void {
    const rise = this.rise?.fn;
    if (!rise) return;
    const S = this.config.chunkSize;
    for (let i = 0; i < S * S; i++) {
      if (this.palette[tiles[i]]?.layer === 'liquid') continue;
      const c = i % S, r = (i - c) / S;
      if (lots.some((b) => c >= b.x0 && c <= b.x1 && r >= b.y0 && r <= b.y1)) continue;
      let v = 0;
      try {
        v = Number(rise(ch.cx * S + c, ch.cy * S + r));
      } catch {
        v = 0;
      }
      if (Number.isFinite(v)) levels[i] += Math.max(-64, Math.min(64, Math.round(v)));
    }
  }

  /**
   * The network of a planned place (T474, ADR-0250): its levels as if alone (the miniature's: its own water and banks, its lots flat, no dig,
   * the rise of the tests), what a body walks and swims on its tiles, and what the world gives as reachable joined to the layout's start on
   * the steps (`placeNetwork`): the other gates, the doors and the edge of a block's lot or a landing (`mustReach`), its paths and piers, the
   * start of the world. Kept apart only the enclaves the roughness concedes: the plan's (`roughness`, a region of the master) or the relief's.
   * First the cut of the layout where the plan has the mark (T550, ADR-0284, `ChunkPlan.cuts`): the tiles whose terrain digs go down within the
   * step, and their earth goes with the ramps'.
   */
  private networkOf(ch: Pick<Chunk, 'cx' | 'cy' | 'draft'>, plan: ChunkPlan, result: LayoutResult, tiles: string, lots: readonly LotBox[]): Network {
    const S = this.config.chunkSize;
    const liquid = (code: string) => this.palette[code]?.layer === 'liquid';
    const relief = this.relief;
    const keepCliffs = relief.hasCliffs(ch.cx * S);
    const field = worldLevels([{ cx: ch.cx, cy: ch.cy, tiles, draft: ch.draft }], S, liquid, (c, r) => relief.level(c, r), this.seaLevel, undefined, keepCliffs)[0];
    const levels = chunkLevels(tiles, S, liquid, (c, r) => field[r * S + c], [...lots], keepCliffs);
    this.riseOn(ch, levels, tiles, lots);
    const ground: PlaceGround = { ...this.groundOfPlace(tiles, levels, lots, plan.swim === true), ...(plan.cuts === true ? { cut: (i: number) => cutOf(this.palette[tiles[i]], tiles[i]) } : {}) };
    const codes = defaultCodes(this.palette, this.pathCode());
    const ways: number[] = [];
    // Border gates are already in `result.mustReach`; only interior road/pier tiles are added here so a draft road touching a border cliff is not an immovable non-gate target.
    for (let r = 1; r < S - 1; r++)
      for (let c = 1; c < S - 1; c++) {
        const i = r * S + c;
        // The wide streets (T548) are no ways of their own: the network joins the roads as they were laid (`LayoutResult.widened` are not ways), and is the same.
        if ((tiles[i] === codes.road || tiles[i] === codes.pier) && !result.widened?.has(i)) ways.push(i);
      }
    // The start of the world (0, 0) is the corner of the four places around it.
    const corner = ch.cx === 0 && ch.cy === 0 ? 0 : ch.cx === -1 && ch.cy === 0 ? S - 1 : ch.cx === 0 && ch.cy === -1 ? (S - 1) * S : ch.cx === -1 && ch.cy === -1 ? S * S - 1 : -1;
    const targets = [...result.mustReach, ...ways, ...(corner >= 0 ? [corner] : [])];
    const roughness = readRoughness(plan.roughness) ?? roughnessOf(ground);
    // Every world climbs (T477, R3): a mountainous place keeps the enclaves a climb reaches.
    return placeNetwork(ground, result.start, targets, { roughness, climb: true });
  }

  /** A place's tiles as the network reads them (T474): walked, swum where the plan swims (T438), fixed on the border, the lots and the water. */
  private groundOfPlace(tiles: string, levels: ArrayLike<number>, lots: readonly LotBox[], swim: boolean): PlaceGround {
    const S = this.config.chunkSize;
    const lot = new Uint8Array(S * S);
    for (const b of lots) for (let r = Math.max(0, b.y0); r <= Math.min(S - 1, b.y1); r++) for (let c = Math.max(0, b.x0); c <= Math.min(S - 1, b.x1); c++) lot[r * S + c] = 1;
    const def = (i: number) => this.palette[tiles[i]];
    return {
      size: S,
      levels,
      walked: (i) => def(i)?.solid === false,
      swum: (i) => swim && crossingOf(def(i)) === 'swim',
      fixed: (i) => {
        const c = i % S, r = (i - c) / S;
        return c === 0 || r === 0 || c === S - 1 || r === S - 1 || lot[i] === 1 || def(i)?.layer === 'liquid';
      },
    };
  }

  /** A place's network becomes its (T474): its ramps for the levels, and a word when something the world gives as reachable stays apart. */
  private knowNetwork(ch: Chunk, net: Network): void {
    ch.network = net;
    ch.ramps = Object.keys(net.moved).length ? net.moved : undefined;
    if (net.stranded.length && !this.mirror) this.council.say('kernel', 'info', `luogo ${ch.key}: ${net.stranded.length} caselle che il mondo dà per raggiungibili restano oltre un dirupo che nessuna rampa scavalca`, 'cartographer', 'chunk.plan');
  }

  /** Where a solid entity's model stands (tiles): the ground under its middle, or, for a thing in a cellar, its height (T417). */
  private standOf(s: SolidForm): number {
    return s.stand ?? this.groundAt(s.x, s.y);
  }

  /**
   * A height of the world (tiles) as voxels up the grid of a solid entity (it stands on the ground under its middle,
   * its lowest `base` voxels under it, T52b); none is its ground storey.
   */
  private levelIn(s: SolidForm, z: number | undefined): number {
    return z === undefined || !Number.isFinite(z) ? s.form.base : (z - this.standOf(s)) * s.form.vpt + s.form.base;
  }

  /**
   * The height (tiles) of what one stands on at a point of the simulation (the ground, a structure's floor, a step
   * of a stair): with the height of the feet (`z`), the floor nearest to it (T53b: the floor above, the roof), else
   * the ground storey. Over a cellar (T52b) the terrain is not there: its floors may be under the ground.
   */
  floorAt(x: number, y: number, z?: number): number {
    let h = -Infinity, cellar = false, above = Infinity;
    for (const s of this.solidForms.get(`${Math.floor(x)},${Math.floor(y)}`) ?? []) {
      const [lx, lz] = toLocal(x - s.x, y - s.y, s.yaw);
      const g = s.form.result!.grid;
      const vx = Math.floor(lx * s.form.vpt + g.X / 2), vy = Math.floor(lz * s.form.vpt + g.Y / 2);
      if (vx < 0 || vy < 0 || vx >= g.X || vy >= g.Y) continue;
      const i = vx + vy * g.X;
      const at = this.levelIn(s, z);
      const f = s.levels.z[levelAt(s.levels, i, at)];
      const hole = !!s.hole?.[i];
      cellar ||= hole;
      // A floor more than a step over the feet is not under them (T417): the top of a chest on the floor over a cellar, for who stands in it.
      if (z !== undefined && Number.isFinite(z) && f - at > stepOf(s.form.vpt) + 1) {
        if (hole) above = Math.min(above, this.standOf(s) + (f - s.form.base) / s.form.vpt);
        continue;
      }
      // A model stands on the ground under its middle.
      if (hole || f > s.form.base) h = Math.max(h, this.standOf(s) + (f - s.form.base) / s.form.vpt);
    }
    // Over a cellar with no floor under the feet (T612: from a terrain lower than the edge of a complex onto a column dug under its lane, the
    // feet in its slab) the nearest floor over them, as the ground is elsewhere: never no floor at all (rule 7).
    if (cellar && h === -Infinity) return Number.isFinite(above) ? above : this.groundAt(x, y);
    return cellar ? h : Math.max(h, this.groundAt(x, y));
  }

  /**
   * Whether one stands under the ground (T416, ADR-0091 point 6): the floor more than a step under the ground, in a cellar. Then the
   * renderer cuts what stands over `cut` in a disc of tiles around `tile` (`cutDisc`) and dims the sun and the sky with `depth`.
   * At a point of the simulation with the height of the feet; without one, the wanderer, only in the simulation.
   */
  underground(at?: { x: number; y: number; z?: number }): Underground | undefined {
    if (!at && this.zone !== 'sim') return undefined;
    // Under the water (T481): the wanderer who dives, once the head is under the surface; the depth in levels, so the disc's caps change
    // a few times a second, not at every frame.
    const d = at ? undefined : this.diving();
    if (d) {
      const c = this.wandererCarpet();
      return underwaterAt(c.x, c.y, this.swimFeetAt(c.x, c.y) - diveGrain(d.depth), this.groundAt(c.x, c.y) - WATERLINE);
    }
    const p = at ?? { ...this.wandererCarpet(), z: this.wandererPos().z };
    return undergroundAt(p.x, p.y, this.floorAt(p.x, p.y, p.z), this.groundAt(p.x, p.y));
  }

  /**
   * Whether the ground in front hides one from the camera (T476, ADR-0257, the true relief of ADR-0256): then the renderer cuts what stands
   * over `cut` (the height of the head) in the disc on the camera's side (`around` false). The camera is the renderer's (`line`: its quarter,
   * its rise, how far it stands); the ground is the kernel's, the columns of `groundAt`. At a point of the simulation with the height of the
   * feet; without one, the wanderer, only in the simulation. With the relief of today (`Hills`) nothing ever hides.
   */
  cameraCut(line: CameraLine, at?: { x: number; y: number; z?: number }): Cut | undefined {
    if (!at && this.zone !== 'sim') return undefined;
    const p = at ?? { ...this.wandererCarpet(), z: this.wandererPos().z };
    return cameraCutAt(p.x, p.y, this.floorAt(p.x, p.y, p.z), (x, y) => this.groundAt(x + 0.5, y + 0.5), line);
  }

  /**
   * The height (tiles) of a thing that stands in a cellar (T417) or on the seabed under water (T480): its `pos.z` (or `below.z` in a
   * mirror), if it is under the ground/water surface there; undefined for anything else, and for a structure.
   */
  private cellarHeight(id: Id, p: { x: number; y: number; z?: number } | undefined): number | undefined {
    if (!p || this.ecs.has(id, 'structure')) return undefined;
    const below = this.ecs.get(id, 'below');
    const z = Number.isFinite(p.z) ? p.z! : below && Number.isFinite(below.z) ? below.z : undefined;
    if (z === undefined) return undefined;
    const g = this.groundAt(p.x, p.y);
    if (z < g - UNDER_STEP) return z;
    if (below && Number.isFinite(below.z) && this.isClearWater(this.tileAt(Math.floor(p.x), Math.floor(p.y))) && z < g - 0.1) return z;
    return undefined;
  }

  /** The height a solid carried stands at when it is off the ground under it (T511): its feet, where what carries it holds them. */
  private liftedHeight(id: Id, p: { x: number; y: number; z?: number } | undefined): number | undefined {
    if (!p || !Number.isFinite(p.z) || !this.ecs.has(id, 'carrier')) return undefined;
    return Math.abs(p.z! - this.groundAt(p.x, p.y)) > 0.01 ? p.z : undefined;
  }

  /** Where an entity's model is laid (tiles): on the ground under its middle, its cellar under it (T52b); a thing in a cellar on its floor (T417). */
  restsAt(id: Id): number {
    const p = this.ecs.get(id, 'pos');
    if (!p) return 0;
    // What is carried (T511) stands where what carries it holds it.
    if (Number.isFinite(p.z) && this.ecs.has(id, 'carrier')) return p.z - this.sunk(id);
    // A thing on a vehicle's deck (T439) stands on it.
    if (this.decks.length && Number.isFinite(p.z) && !this.ecs.has(id, 'vehicle') && this.deckAt(p.x, p.y, p.z) !== undefined) return p.z - this.sunk(id);
    const lies = this.cellarHeight(id, p) ?? this.groundAt(p.x, p.y) - this.sunk(id);
    // A wreck going down (T444): from where its vehicle floated to where it lies.
    const w: WreckComp | undefined = this.ecs.get(id, 'wreck');
    return w?.water && w.left > 0 ? wreckHeight(w, this.groundAt(p.x, p.y) - this.formBase(id), lies) : lies;
  }

  /** How far under the ground (tiles) an entity's model goes (T52b): the renderer lays it this much lower. */
  sunk(id: Id): number {
    const fc: FormComp | undefined = this.ecs.get(id, 'form');
    const f = fc && this.forms.ready(fc.model, fc.seed, fc.tint, fc.stratum);
    if (!f) return 0;
    // A wreck in the water where the world has no seabed (T444): under the surface, the tips of what stood highest out of it.
    const w: WreckComp | undefined = this.ecs.get(id, 'wreck');
    if (w?.water && !this.ecs.has(id, 'below')) return f.base / f.vpt + Math.max(0, (f.result!.grid.Z - f.base) / f.vpt - WRECK_SHOWS);
    return f.base / f.vpt;
  }

  /** How far under its ground a model's base is (tiles, ADR-0091): what `sunk` is for anything that is not a wreck. */
  private formBase(id: Id): number {
    const fc: FormComp | undefined = this.ecs.get(id, 'form');
    const f = fc && this.forms.ready(fc.model, fc.seed, fc.tint, fc.stratum);
    return f ? f.base / f.vpt : 0;
  }

  /**
   * The tiles of a place over which a model has its cellar (T52b), with how deep the terrain goes down there (tiles
   * under the ground) and where: the renderer lowers the terrain to the cellar's bottom, the hole. The hole covers the
   * cellar's whole footprint (T415, `holeCover`): a tile only partly over it has the sub-cells that are (`cover`).
   */
  holesIn(ch: Chunk): Map<number, TileHole> {
    const S = this.config.chunkSize;
    const out = new Map<number, TileHole>();
    for (const s of this.cellars) {
      const { x, y, form: f, hole } = s;
      if (!hole || x + f.reach < ch.cx * S || y + f.reach < ch.cy * S || x - f.reach >= (ch.cx + 1) * S || y - f.reach >= (ch.cy + 1) * S) continue;
      const bottom = this.groundAt(x, y) - f.base / f.vpt;
      for (const [at, cover] of this.coverOf(s)) {
        const [col, row] = at.split(',').map(Number) as [number, number];
        const c = col - ch.cx * S, r = row - ch.cy * S;
        if (c < 0 || r < 0 || c >= S || r >= S) continue;
        const i = r * S + c, depth = this.groundAt(col + 0.5, row + 0.5) - bottom, was = out.get(i);
        if (!was) out.set(i, cover === true ? { depth } : { depth, cover });
        else {
          // Two cellars on one tile: the deeper bottom, the sub-cells of both.
          const both = !was.cover || cover === true ? undefined : was.cover.map((v, j) => v | cover[j]!);
          out.set(i, { depth: Math.max(was.depth, depth), ...(both ? { cover: both } : {}) });
        }
      }
    }
    return out;
  }

  /** Where a cellar's hole is, tile by tile (T415): kept while the model, its place and its hole stay (the renderer asks every frame). */
  private holeCovers = new WeakMap<Uint8Array, { at: string; cover: Map<string, Uint8Array | true> }>();
  private coverOf(s: SolidForm): Map<string, Uint8Array | true> {
    const at = `${s.x},${s.y},${s.yaw},${s.form.key}`;
    const c = this.holeCovers.get(s.hole!);
    if (c?.at === at) return c.cover;
    const cover = holeCover(s.form, s.hole!, s.x, s.y, s.yaw);
    this.holeCovers.set(s.hole!, { at, cover });
    return cover;
  }

  /** The highest floor (tiles) at a point of the simulation no higher than `top`: where a jump that clears it lands (T70). */
  private floorBelow(x: number, y: number, top: number): number {
    let h = this.groundAt(x, y);
    for (const s of this.solidForms.get(`${Math.floor(x)},${Math.floor(y)}`) ?? []) {
      const [lx, lz] = toLocal(x - s.x, y - s.y, s.yaw);
      const g = s.form.result!.grid;
      const vx = Math.floor(lx * s.form.vpt + g.X / 2), vy = Math.floor(lz * s.form.vpt + g.Y / 2);
      if (vx < 0 || vy < 0 || vx >= g.X || vy >= g.Y) continue;
      const { start, z } = s.levels, i = vx + vy * g.X, lim = this.levelIn(s, top), B = s.form.base;
      // Never into a cellar (T52b): over the hole only floors no lower than a step under the ground.
      const low = s.hole?.[i] ? B - stepOf(s.form.vpt) : B + 1;
      for (let l = start[i]; l < start[i + 1]; l++) if (z[l] >= low && z[l] <= lim) h = Math.max(h, this.standOf(s) + (z[l] - B) / s.form.vpt);
    }
    return h;
  }

  /**
   * The structure whose floor is under a point of the simulation (the wanderer is inside it), if any: what the renderer cuts above the head
   * (T53b). A complex (T644) only where something of it is over the floor nearest the feet (`z`, tiles; none is its ground storey): in a
   * covered bay, on a stair under the next flight, in its underground; never on its streets, its courts or a terrace in the open, whose
   * grid has a floor too (the slab of its underground).
   */
  structureAt(x: number, y: number, z?: number): Id | undefined {
    for (const s of this.solidForms.get(`${Math.floor(x)},${Math.floor(y)}`) ?? []) {
      if (!this.buildingForm(s.id)) continue;
      const [lx, lz] = toLocal(x - s.x, y - s.y, s.yaw);
      const g = s.form.result!.grid;
      const vx = Math.floor(lx * s.form.vpt + g.X / 2), vy = Math.floor(lz * s.form.vpt + g.Y / 2);
      if (vx < 0 || vy < 0 || vx >= g.X || vy >= g.Y) continue;
      const i = vx + vy * g.X;
      if (!isComplexModel(this.ecs.get(s.id, 'form')?.model)) {
        if (s.floor[i]) return s.id;
        continue;
      }
      const { start, z: tops, base } = s.levels;
      const floor = tops[levelAt(s.levels, i, this.levelIn(s, z))];
      // In a bay of one of its buildings (its record), or under the ground: a well, a tree or the washing over a court is not a roof.
      const built = builtBays(s.form);
      if (built && floor >= s.form.base && !built[Math.floor(vx / BAY) + Math.floor(vy / BAY) * Math.ceil(g.X / BAY)]) continue;
      for (let l = start[i]; l < start[i + 1]; l++) if (base[l] > floor) return s.id;
    }
    return undefined;
  }

  /**
   * Whether a solid entity is a building (T644): a structure, or, in a mirror, where a finished one comes without its `structure` (the server
   * sends only the stage of one under way, T245e), the model it wears: a complex, or one of the classes of the buildings.
   */
  private buildingForm(id: Id): boolean {
    if (this.ecs.has(id, 'structure')) return true;
    const model = this.ecs.get(id, 'form')?.model;
    if (typeof model !== 'string') return false;
    if (isComplexModel(model)) return true;
    const cls = this.forms.info(model)?.class;
    return cls === 'structure' || cls === 'building';
  }

  /**
   * The world needs new faces: as it is explored, the Forge creates a new kind of inhabitant, different
   * from those already known and fitting where the player is (it then turns up in the next places).
   */
  private sessions = 0;

  /**
   * The Council meets: it reads the rules born from play, the people met, the places seen, and may
   * intervene (items, a new inhabitant, a new entity). The base logic is theirs; so are its changes.
   */
  async holdSession(force = false): Promise<string> {
    if (!force && (this.sessions >= MAX_SESSIONS || this.generationHeld || this.paceHeld() || this.ai.name === 'offline')) return 'none';
    this.sessions++;
    // The summary goes to the Arbiter's prompt (English since T310); the rules, people and places are the world's words.
    const rules = this.rules().slice(-12).map((r) => `- ${r.text}: ${r.possible ? 'possible' : 'not possible'}`).join('\n');
    const people = readPeople(this.files).people.slice(-10).map((p) => `- ${p.name}, ${p.job}`).join('\n');
    const chunks = [...this.chunks.values()].filter((c) => c.place).slice(-8).map((c) => `- ${c.place!.name}`).join('\n');
    const wearable = [...this.content.items.values()].filter((d) => d.equippable || d.slot || ['weapon', 'clothing'].includes(d.category)).length;
    const panels = this.uiPanels().map((p) => p.panel.title);
    const mech = `Mechanics with an interface: ${panels.join(', ') || 'none'}.${wearable && !this.uiPanels().some((p) => p.panel.elements.some((e) => e.type === 'slot')) ? ` MANCA: there are ${wearable} things to wear or hold but no slot to do it.` : ''}`;
    const summary = `${mech}\nRules born from play:\n${rules || '(none)'}\nPeople met:\n${people || '(none)'}\nPlaces seen:\n${chunks || '(none)'}\nExisting things: ${this.content.items.size}; kinds of inhabitants: ${[...this.modules.values()].filter((m) => m.manifest.persona).length}.`;
    let s;
    try {
      s = await councilSession(this.council, summary);
    } catch (e) {
      this.council.say('arbiter', 'errore', `sessione del Concilio: ${(e as Error).message}`);
      return 'none';
    }
    this.council.say('arbiter', 'info', `Sessione del Concilio: ${s.assessment}${s.action !== 'none' ? ` → interviene: ${s.action}${s.request ? ` («${s.request}»)` : ''}` : ''}`, undefined, 'council.session');
    if (s.action === 'items') await this.growContent(`sessione del Concilio: ${s.request ?? ''}`, 12, true);
    else if (s.action === 'inhabitant') await this.forgeModule(s.request ?? 'un nuovo abitante del mondo', 'agente', 'npc', false, COMUNE);
    else if (s.action === 'thing' && s.request) await this.forgeModule(s.request, 'agente', 'object', false, COMUNE);
    else if (s.action === 'mechanic') await this.forgeMechanic(s.request ?? 'equipaggiamento: slot per indossare e impugnare', COMUNE);
    else if (s.action === 'rune') await this.inventRune(`the session of the Council asks for it: ${s.request ?? 'an element no rune has'}`, COMUNE);
    return s.action;
  }

  async growCast(chunk?: ChunkInfo, force = false): Promise<boolean> {
    const max = this.config.ai.maxCast ?? 3;
    if (!force && (this.castUsed >= max || this.generationHeld || this.paceHeld() || this.ai.name === 'offline')) return false;
    const people = [...this.modules.values()].filter((m) => m.manifest.persona);
    if (people.length >= 14) return false;
    this.castUsed++;
    const known = people.map((m) => m.manifest.name).join(', ') || 'nessuno';
    this.council.say('narrator', 'propone', `il mondo ha bisogno di volti nuovi (finora: ${known})`, undefined, 'forge.concept');
    const r = await this.forgeModule(`un nuovo abitante del mondo${chunk ? ` che si incontra in posti come «${chunk.name}» (${chunk.description})` : ''}: un mestiere, un'età e un carattere diversi da tutti quelli già noti (${known})`, 'cartografo', 'npc');
    return r.ok;
  }

  /**
   * A thing of the world the wanderer asked the Referente for (T515) goes in a place: the planned one they named (`target`), else the one under
   * where they stand. In its plan as the Cartographer's things are (`objects`, `outside`), saved, so it is there at every return; and now, if the
   * place is loaded, where the placements put it (on what is reached, never on a gate or a door). The place's name, or undefined: a person or a
   * tool is not placed, nor in a mirror (the world's kernel does it), nor where no planned place is.
   */
  private placeAsked(id: string, target?: string): string | undefined {
    const m = this.modules.get(id);
    if (this.mirror || !m || m.manifest.kind !== 'entity' || m.manifest.persona || this.vehicleSpecFor(m.manifest)) return undefined;
    const named = target ? normName(target) : '';
    const planned = [...this.chunks.values()].filter((c) => c.stage === 'planned' && c.plan);
    const here = this.chunkAt(this.wandererCarpet().x, this.wandererCarpet().y);
    const ch = (named && planned.find((c) => normName(c.plan!.place.name) === named || normName(c.plan!.place.name).includes(named))) || (here?.stage === 'planned' && here.plan ? here : undefined);
    if (!ch?.plan) return undefined;
    const plan = ch.plan;
    plan.objects.push({ module: id, where: 'outside' });
    const i = plan.objects.length - 1;
    void this.chunkStore.save(this.recordKey(ch), { plan }).catch(() => undefined);
    if (this.alive(ch) && !this.uniqueTaken(m)) {
      const S = this.config.chunkSize;
      const { result } = this.layoutOf(ch, plan, this.pathCode(), true);
      const tile = this.placementsOf(ch, plan, result, ch.network).objects.find((o) => o.index === i)?.tile;
      if (tile !== undefined) this.spawnModuleEntity(m, ch.cx * S + (tile % S) + 0.5, ch.cy * S + Math.floor(tile / S) + 0.5, ch.key, `${ch.key}#o${i}`);
    }
    this.council.say('kernel', 'info', `«${m.manifest.name}» è a «${plan.place.name}», come ha chiesto il viandante`, 'cartographer', 'referente.coordinate');
    return plan.place.name;
  }

  /** The Cartographer asked for something that does not exist yet: the Forge makes it, then it appears. */
  private async forgeForChunk(ch: Chunk, f: { concept: string; where: Where; takeable?: boolean }, pick: (w: Where, solid?: boolean) => number | undefined, at: (c: number) => { x: number; y: number }): Promise<void> {
    const tag = `${ch.key}:${f.concept}`;
    if (this.forging.has(tag) || this.forgesUsed >= this.config.ai.maxForges) return;
    this.forging.add(tag);
    this.forgesUsed++;
    const r = await this.forgeModule(`${f.concept} (per il luogo «${ch.place?.name}»: ${ch.place?.description})`, 'cartografo', undefined, false, ch.chi, f.takeable);
    this.forging.delete(tag);
    if (!r.ok || !r.id || !ch.plan) return;
    ch.plan.objects.push({ module: r.id, where: f.where });
    ch.plan.fresh = ch.plan.fresh.filter((x) => x !== f);
    await this.chunkStore.save(this.recordKey(ch), { plan: ch.plan });
    const m = this.modules.get(r.id);
    const origin = `${ch.key}#o${ch.plan.objects.length - 1}`;
    // A vehicle the place asked for (T487): where it moves, or not here (the catalogue offers it where it can).
    const ride = this.vehicleSpecFor(m?.manifest);
    if (m && ride) {
      if (this.alive(ch)) this.placeVehicle(ch, m, ride, origin);
      return;
    }
    const w = f.where === 'underwater' && m?.manifest.persona ? 'outside' : f.where;
    const tile = pick(w, this.isSolidModule(m));
    if (m && this.alive(ch) && tile !== undefined) {
      const p = at(tile);
      const eid = this.spawnModuleEntity(m, p.x, p.y, ch.key, origin);
      if (w === 'underwater' && !m.manifest.persona && this.hasBedAt(Math.floor(p.x)) && this.isClearWater(this.tileAt(Math.floor(p.x), Math.floor(p.y)))) {
        const bedZ = this.bedAt(p.x, p.y);
        const pos = this.ecs.get(eid, 'pos');
        if (pos) pos.z = bedZ;
        this.ecs.set(eid, 'below', { z: bedZ });
      }
    }
  }

  private unloadChunk(ch: Chunk): void {
    // When it was left (T245f): at the return the kernel says how long it was away.
    if (ch.stage === 'planned' && ch.plan && !this.mirror) {
      ch.plan.seen = Math.round(this.time);
      this.saveChunkSoon(ch);
    }
    for (const id of this.ecs.query('chunk')) {
      if (this.ecs.get(id, 'chunk').key !== ch.key) continue;
      if (this.ecs.has(id, 'rune')) this.runesDirty = true;
      // What its containers hold stays by their origin (T514): the place makes them again as they were left, a chest and a piece alike.
      const box: Container | undefined = this.ecs.get(id, 'container');
      const origin = this.ecs.get(id, 'origin')?.key;
      if (box?.filled && typeof origin === 'string' && !this.mirror) this.savedContainers.set(origin, { inv: clone(box.inv), filled: true });
      this.ecs.destroy(id);
    }
    // A vehicle still at the berth its plan gave it (T487) goes with its place, which makes it again when it comes back.
    for (const [id, b] of [...this.berths]) {
      if (b.key !== ch.key) continue;
      if (this.atBerth(id)) this.ecs.destroy(id);
      if (!this.ecs.alive.has(id) || this.ecs.get(id, 'origin')?.key !== b.origin) this.berths.delete(id);
    }
    // A capsule left idle in it (T448) goes back to its landing: the place of the landing makes it again when it comes.
    if (!this.mirror && this.config.nature.geography === 'void') {
      const S = this.config.chunkSize;
      for (const id of this.ecs.query('vehicle', 'pos')) {
        const p = this.ecs.get(id, 'pos');
        if (Math.floor(p.x / S) === ch.cx && Math.floor(p.y / S) === ch.cy && this.idleCapsule(id)) this.ecs.destroy(id);
      }
    }
    // The world's water on it into its plan (T483), before it goes.
    this.flushFlow(ch);
    this.chunks.delete(ch.key);
    this.flowRestStale = true;
    this.npc.forgetWays();
    this.water.forget();
    // An underpass to a complex of this place goes with it (T635): the other end stays as it was fed.
    if (this.underpasses.size) this.knitUnderground();
  }

  private clearChunks(): void {
    for (const ch of [...this.chunks.values()]) this.unloadChunk(ch);
    this.wardBiomes.clear();
  }

  /** Loads the chunks needed to draw the visible area of every wanderer (T38); unloads the far ones. */
  private updateChunks(): void {
    const want = new Set<string>();
    let any = false;
    for (const w of this.wanderersById.keys()) any = this.as(w, () => this.wantChunks(want)) || any;
    // The places of a block come and go together (T370): its structure stands on all of them (four, or nine, T404), and lives with one.
    for (const key of [...want]) {
      const [cx, cy] = key.split(',').map(Number);
      const b = this.blocks.size ? this.blockOfPlace(cx, cy) : undefined;
      if (b) for (const [x, y] of blockPlaces(b)) if (!want.has(this.chunkKey(x, y))) {
        want.add(this.chunkKey(x, y));
        this.genBudget = Math.max(this.genBudget, 1);
        this.ensureChunk(x, y);
      }
    }
    this.genBudget = Kernel.CHUNKS_PER_TICK;
    if (any && this.chunks.size > want.size + 16) {
      for (const ch of [...this.chunks.values()]) if (!want.has(ch.key)) this.unloadChunk(ch);
    }
  }

  /** The chunks the wanderer acting sees, loaded and added to `want`; false inside the studio (nothing to load). */
  private wantChunks(want: Set<string>): boolean {
    // Inside the studio there is no world to load (interiors are far away in real space on purpose).
    if (this.corona.isInterior(this.wandererPos().x)) return false;
    const S = this.config.chunkSize;
    const R = this.config.circleRadius;
    const p = this.wandererPos();
    const { ox, oy } = this.offset();
    // Inside the circle the simulation has no visible edge: the carpet fills the view. A little beyond the circle it
    // still does, though cut away, so that who walks back in finds it there (T226).
    const clamp = Math.hypot(p.x, p.y) >= R + Kernel.WORLD_BEYOND_EDGE ? R : Infinity;
    const x0 = Math.max(p.x - this.view.w / 2, -clamp) + ox;
    const x1 = Math.min(p.x + this.view.w / 2, clamp) + ox;
    const y0 = Math.max(p.y - this.view.h / 2, -clamp) + oy;
    const y1 = Math.min(p.y + this.view.h / 2, clamp) + oy;
    const pc = this.wandererCarpet();
    const pcx = Math.floor(pc.x / S);
    const pcy = Math.floor(pc.y / S);
    this.genBudget = Math.max(this.genBudget, 1);
    this.ensureChunk(pcx, pcy);
    want.add(this.chunkKey(pcx, pcy));
    if (x0 <= x1 && y0 <= y1) {
      const around: Array<[number, number]> = [];
      for (let cy = Math.floor(y0 / S) - 1; cy <= Math.floor(y1 / S) + 1; cy++)
        for (let cx = Math.floor(x0 / S) - 1; cx <= Math.floor(x1 / S) + 1; cx++) around.push([cx, cy]);
      around.sort((a, b) => Math.hypot(a[0] - pcx, a[1] - pcy) - Math.hypot(b[0] - pcx, b[1] - pcy));
      for (const [cx, cy] of around) {
        want.add(this.chunkKey(cx, cy));
        this.ensureChunk(cx, cy);
      }
    }
    return true;
  }

  // --- Entities --------------------------------------------------------------------------------

  /** `parts`: the state a thing brings back into the world (T292), over its manifest's components and under the kernel's. */
  /**
   * `piece` (T514): a piece of a building's interior, which the building draws and whose voxels stop who walks: the thing has no glyph (it
   * is not drawn), its body stops nobody, it stands on its storey and its look is the piece's model at the seed it has in the building.
   */
  spawnModuleEntity(m: ModuleEntry, x: number, y: number, chunkKey?: string, origin?: string, parts?: ThingParts, piece?: FittedComp): Id {
    const man = m.manifest;
    if (man.kind === 'item') return this.spawnItem(man.id, x, y, 1, chunkKey, origin);
    // A vehicle (T439): of no place (its place does not make it again, nor takes it away), with an origin that says who it is; at most
    // `MAX_VEHICLES`, beyond which a place's is a thing of its place.
    const vehicle = !piece && !!this.vehicleSpecFor(man) && this.ecs.query('vehicle').length < MAX_VEHICLES;
    if (vehicle) {
      origin ??= this.freshOrigin(man.id, { x, y });
      chunkKey = undefined;
      this.consumed.add(origin);
    }
    const comps: Record<string, any> = {
      ...clone(man.components ?? {}),
      ...clone(readParts(parts) ?? {}),
      pos: { x, y },
      module: { id: man.id },
      body: piece ? this.pieceBody(piece, man) : { r: man.physics?.radius ?? 0.35, solid: !!man.physics?.solid && !man.physics?.pushable, pushable: !!man.physics?.pushable, mass: man.physics?.mass ?? 1, friction: man.physics?.friction ?? 0.6 },
    };
    if (man.appearance && !piece) comps.glyph = this.glyphOf(man.appearance);
    comps.form = piece ? { model: piece.model, seed: PIECE_SEED, yaw: piece.yaw } : this.formFor(man, origin ?? `${man.id}@${x.toFixed(2)},${y.toFixed(2)}`);
    if (piece) {
      comps.fitted = piece;
      comps.pos.z = piece.z;
      // A piece stays where its building has it: nothing walks it about.
      delete comps.wander;
      delete comps.goal;
    }
    // A rung ladder (T610, ADR-0305): leaned on the face nearest where it is put, turned toward it.
    const ladder = piece ? undefined : ladderOf(man);
    const seat = ladder && this.ladderSeat(x, y, ladder.reach);
    if (seat) {
      Object.assign(comps.pos, { x: seat.x, y: seat.y });
      comps.form.yaw = seat.yaw;
    }
    const done = origin ? this.savedForms.get(origin) : undefined;
    if (done?.length) comps.form.done = [...done];
    if (man.interaction) comps.interact = { type: man.interaction.type };
    if (man.persona) comps.mind = { mode: 'wander', mood: 'tranquillo', history: [], ...(comps.mind ?? {}) } satisfies Mind;
    if (man.container) {
      const saved = origin ? this.savedContainers.get(origin) : undefined;
      comps.container = saved ? { inv: clone(saved.inv), loot: man.container.loot, filled: saved.filled } : ({ inv: newInventory(man.container.size), loot: man.container.loot, filled: false } satisfies Container);
    }
    if (man.inventory?.length) {
      const inv = newInventory(8);
      for (const it of man.inventory) if (this.content.get(it)) addItem(inv, it, 1, this.itemSpec(it));
      comps.inventory = inv;
    }
    if (man.physics?.pushable && !comps.vel && !piece) comps.vel = { x: 0, y: 0 };
    // A thing the wind carries (T551, ADR-0294): its drift in its body (the clients roll it), its way in `drift`, which only the kernel
    // writes and steps (`driftTick`); without `vel`, so the pushes of Lua (sys.physics) leave it to the kernel, which pushes it too.
    delete comps.drift;
    const drift = piece || vehicle ? 0 : driftOf(man);
    if (drift > 0) {
      comps.body.drift = drift;
      comps.drift = { vx: 0, vy: 0 };
      delete comps.vel;
    }
    if (man.physics?.speed && comps.wander) comps.wander.speed = man.physics.speed;
    if (chunkKey) comps.chunk = { key: chunkKey };
    if (origin) comps.origin = { key: origin };
    // Still and at anchor, heading where its form faces; only the kernel makes and writes it (a manifest's components do not).
    delete comps.vehicle;
    if (vehicle) comps.vehicle = newVehicle(comps.form.yaw);
    const id = this.ecs.spawn(comps);
    // Its deck from now, the disc of its body until the solids are made again.
    if (vehicle) this.decks.push({ id, x, y, r: comps.body.r });
    if (this.sandbox.has(man.id, 'on_spawn')) this.runModule(man.id, 'on_spawn', id);
    return id;
  }

  /** An item lying on the ground. */
  spawnItem(item: string, x: number, y: number, count = 1, chunkKey?: string, origin?: string): Id {
    const d = this.content.get(item);
    const comps: Record<string, any> = {
      pos: { x, y },
      pickup: { item, count },
      glyph: { ch: d?.glyph ?? '?', color: d?.color ?? '#aaa' },
      body: { r: 0.2, solid: false },
      form: { ...this.itemLook(item), yaw: (hash32(Math.round(x * 100), Math.round(y * 100)) % 628) / 100 } satisfies FormComp,
    };
    if (chunkKey) comps.chunk = { key: chunkKey };
    if (origin) comps.origin = { key: origin };
    return this.ecs.spawn(comps);
  }

  /** `feet` (T431): only what is on the storey of feet that high (tiles), `onFloor`. */
  private nearest(x: number, y: number, r: number, tag?: string, exclude: Id[] = [], feet?: number): Id | undefined {
    let best: Id | undefined;
    let bestD = r;
    for (const id of this.ecs.query('pos')) {
      if (id === this.wandererEntity || exclude.includes(id) || (!this.ecs.has(id, 'module') && !this.ecs.has(id, 'pickup') && !this.ecs.has(id, 'remote') && !this.ecs.has(id, 'fitted'))) continue;
      if (tag && !this.hasTag(id, tag)) continue;
      if (feet !== undefined && !this.onFloor(id, feet)) continue;
      const p = this.ecs.get(id, 'pos');
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) [best, bestD] = [id, d];
    }
    return best;
  }

  /** The height (tiles) of the feet of the wanderer acting (T431): the floor they stand on, else the ground under them. */
  private feetNow(): number {
    const z = this.wandererPos()?.z;
    if (typeof z === 'number' && Number.isFinite(z)) return z;
    const c = this.wandererCarpet();
    return this.groundAt(c.x, c.y);
  }

  /**
   * Whether a thing is on the storey of feet `feet` high (tiles, T431): its height (`pos.z`, which the kernel keeps where models stand; else
   * the ground storey there) from half a tile under the feet to less than `FLOOR_ABOVE` over them, a table's top and a high shelf with it, the
   * storey under or over (a storey is `PARTS.storey.clear`, 1.9 tiles, high) not. A structure is on every storey of itself; another wanderer
   * whose height is not known, on the wanderer's own.
   */
  private onFloor(id: Id, feet: number): boolean {
    if (this.ecs.has(id, 'structure')) return true;
    const p = this.ecs.get(id, 'pos');
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return false;
    const h = typeof p.z === 'number' && Number.isFinite(p.z) ? p.z : this.ecs.has(id, 'remote') ? feet : this.floorAt(p.x, p.y);
    return h - feet > -FLOOR_UNDER && h - feet < FLOOR_ABOVE;
  }

  /** Whether a thing lies on the seabed under the water (T480): the thing of a `below` under the surface of the clear water it stands in. */
  private lyingUnderwater(id: Id): boolean {
    const p = this.ecs.get(id, 'pos');
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || !this.ecs.has(id, 'below')) return false;
    return this.isClearWater(this.tileAt(Math.floor(p.x), Math.floor(p.y))) && this.cellarHeight(id, p) !== undefined;
  }

  /**
   * Whether the water's surface stands between the wanderer acting and a thing (T481): it lies on the seabed and they have not dived down to it,
   * or they dive and it is not where they are under the water (`onFloor` at their feet). What lies on the bed is reached only by diving, from
   * the menu as from a client's message (`SessionServer.outOfReach`).
   */
  acrossTheSurface(id: Id): boolean {
    if (!this.lyingUnderwater(id) && !this.ecs.has(this.wandererEntity, 'dive')) return false;
    return !this.onFloor(id, this.feetNow());
  }

  /**
   * The solid thing whose voxels stand in a square of the simulation (centre x, y, half side `half`, tiles): a structure is found where
   * its walls and its door are, not by its middle (T426), which for a Large one at 16 voxels a tile is more than three tiles away. Its
   * columns over the ground as it was made (a door open is still its door); of two, the one more of the square meets. With `feet` (T431)
   * a thing that is not a structure only on that storey (`onFloor`).
   */
  private builtAt(x: number, y: number, half: number, feet?: number): Id | undefined {
    const n = 8;
    const hits = new Map<Id, number>();
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const px = x - half + (2 * half * i) / n, py = y - half + (2 * half * j) / n;
        for (const s of this.solidForms.get(`${Math.floor(px)},${Math.floor(py)}`) ?? []) {
          if (s.id < 0 || s.id === this.wandererEntity || !this.ecs.alive.has(s.id) || this.otherWanderer(s.id) !== undefined) continue;
          if (feet !== undefined && !this.onFloor(s.id, feet)) continue;
          const [lx, lz] = toLocal(px - s.x, py - s.y, s.yaw);
          const g = s.form.result!.grid;
          const vx = Math.floor(lx * s.form.vpt + g.X / 2), vy = Math.floor(lz * s.form.vpt + g.Y / 2);
          if (vx < 0 || vy < 0 || vx >= g.X || vy >= g.Y || !this.builtColumns(s.form)[vx + vy * g.X]) continue;
          hits.set(s.id, (hits.get(s.id) ?? 0) + 1);
        }
      }
    let best: Id | undefined;
    for (const [id, c] of hits) if (best === undefined || c > hits.get(best)!) best = id;
    return best;
  }

  /**
   * The piece of furniture of a furnished building at a point of the simulation (T431): its box (`FormResult.furniture`) over the point's voxel
   * column, standing on the storey of feet `feet` high (tiles): its foot within half a tile of them. Its name, and the building's concept.
   */
  private furnitureAt(x: number, y: number, feet: number): { name: string; in?: string } | undefined {
    for (const s of this.solidForms.get(`${Math.floor(x)},${Math.floor(y)}`) ?? []) {
      const list = s.form.result?.furniture;
      if (!list?.length || s.id < 0 || !this.ecs.alive.has(s.id)) continue;
      const [lx, lz] = toLocal(x - s.x, y - s.y, s.yaw);
      const g = s.form.result!.grid;
      const vx = Math.floor(lx * s.form.vpt + g.X / 2), vy = Math.floor(lz * s.form.vpt + g.Y / 2);
      const at = this.levelIn(s, feet);
      const near = 0.5 * s.form.vpt;
      // A piece taken away from this building (T514) is not there any more.
      const out = (this.ecs.get(s.id, 'form') as FormComp | undefined)?.out;
      const keys = out?.length ? pieceKeys(list) : [];
      const piece = list.find(({ box: b }, n) => vx >= b[0] && vx <= b[3] && vy >= b[1] && vy <= b[4] && Math.abs(b[2] - at) <= near && !out?.includes(keys[n]));
      if (!piece) continue;
      const concept = this.ecs.get(s.id, 'structure')?.concept;
      return { name: this.forms.info(piece.id)?.name ?? piece.id, ...(typeof concept === 'string' && concept ? { in: concept } : {}) };
    }
    return undefined;
  }

  /** The voxel columns of a model with something over the ground (its `base` voxels up), kept per form. */
  private built = new WeakMap<Form, Uint8Array>();
  private builtColumns(f: Form): Uint8Array {
    let c = this.built.get(f);
    if (!c) this.built.set(f, (c = footprint(f.result!.grid, f.result!.palette, f.base, f.result!.grid.Z)));
    return c;
  }

  private hasTag(id: Id, tag: string): boolean {
    const pk = this.ecs.get(id, 'pickup');
    if (pk) return this.itemInfo(pk.item).tags.includes(tag);
    const m = this.modules.get(this.ecs.get(id, 'module')?.id)?.manifest;
    return !!m?.tags?.includes(tag);
  }

  /** Destroys an entity (never the player) and leaves its drops (and its container's contents) on the ground. */
  private breakEntity(id: Id): void {
    if (id === this.wandererEntity || !this.ecs.alive.has(id) || this.ecs.has(id, 'carpet')) return;
    // A vehicle (T444, ADR-0333) is not taken away: its hull gives way and it leaves its wreck, if a blow may reach it.
    if (this.vehicleOf(id)) return void this.damageVehicle(id, HULL, true);
    const m = this.modules.get(this.ecs.get(id, 'module')?.id)?.manifest;
    const p = this.ecs.get(id, 'pos');
    const origin = this.ecs.get(id, 'origin')?.key;
    const box: Container | undefined = this.ecs.get(id, 'container');
    if (origin) this.consumed.add(origin);
    // A thing moved that breaks is gone for good, wherever it stood (T292).
    if (origin) this.moved.delete(origin);
    // A building that falls is rebuilt (T245d): its lot becomes a venture of its place, once the building is gone.
    const ruin = this.ecs.get(id, 'structure');
    const ruinForm: FormComp | undefined = this.ecs.get(id, 'form');
    // A piece of an interior that breaks (T514) is gone from its building too.
    this.pieceGone(id);
    this.ecs.destroy(id);
    if (ruin && origin && p) this.npc.buildingFell(origin, ruin, ruinForm, p);
    if (!p) return;
    for (const d of m?.drops ?? []) {
      if (this.content.get(d)) this.spawnItem(d, p.x, p.y);
      else if (this.modules.get(d)) this.spawnModuleEntity(this.modules.get(d)!, p.x, p.y);
    }
    const rng = this.rngFor(id, 77);
    for (const s of box?.inv.slots ?? []) if (s) this.spawnItem(s.item, p.x + (rng.next() - 0.5) * 0.6, p.y + (rng.next() - 0.5) * 0.6, s.count);
  }

  private invAdd(id: Id, item: string, n: number): number {
    const inv: Inventory | undefined = this.ecs.get(id, 'inventory');
    if (!inv || !this.content.get(item) || !Number.isFinite(n)) return 0;
    return addItem(inv, item, n, this.itemSpec(item));
  }

  /** An individual already walks the loaded world. */
  private uniqueTaken(m: ModuleEntry): boolean {
    return !!m.manifest.unique && this.ecs.query('module').some((id) => this.ecs.get(id, 'module').id === m.manifest.id);
  }

  // --- Space & collisions ----------------------------------------------------------------------

  /**
   * The strata under a place (T418, ADR-0091 point 5): its plan's, or made again as its plan says they are made (`strataFor`, deterministic:
   * a plan of before and a place still a draft have them from there, not saved). Kept on the place until its draft or its plan changes.
   */
  strataOf(ch: Chunk): string[] {
    // What is kept was read (`readStrata`) or made here: whole, with codes of the strata.
    return (ch.strata ??= this.strataFor(ch, ch.plan));
  }

  /**
   * How the strata of a place are made (T478, ADR-0249): a plan that says `strataDepth` (a new one) has them by its environment's program over
   * the draft, the draft's in every cell the program decides nothing (`programStrata`), or the draft's where its environment has none; a plan of
   * before the draft's 4 rows (T418); a place still a draft the draft's, as deep as a new plan. A program that does not run gives the draft's, and
   * the kernel says it once.
   */
  private strataFor(ch: Chunk, plan: ChunkPlan | undefined): string[] {
    const S = this.config.chunkSize;
    const depth = plan ? strataDepthOf(plan) : STRATA_DEPTH;
    const program = plan?.strataDepth === STRATA_DEPTH && plan.layout ? this.content.layouts[plan.layout]?.strata : undefined;
    if (program === undefined) return draftStrata(ch.draft, ch.cx, ch.cy, S, this.config.seed, this.palette, this.strata, depth);
    const made = programStrata(program, ch.draft, ch.cx, ch.cy, S, this.config.seed, this.palette, this.strata, depth);
    if (made.error && !this.strataFaults.has(plan!.layout)) {
      this.strataFaults.add(plan!.layout);
      this.council.say('kernel', 'info', `gli strati di «${this.content.layouts[plan!.layout]?.name ?? plan!.layout}»: ${made.error}; valgono quelli della bozza`, 'cartographer', 'chunk.plan');
    }
    return made.rows;
  }

  /** A plan the kernel saves, with its strata as it says they are made (T478): a new plan says `strataDepth`. */
  private withStrata(ch: Chunk, plan: ChunkPlan): ChunkPlan {
    plan.strata = this.strataFor(ch, plan);
    return plan;
  }

  /** The code and definition of the stratum at integer column (col, row) and depth (tiles below ground), or undefined off loaded places. */
  private stratumEntryAt(col: number, row: number, depth: number, hint?: Chunk): { code: string; def: TerrainDef } | undefined {
    const S = this.config.chunkSize;
    const cx = Math.floor(col / S), cy = Math.floor(row / S);
    const ch = hint && hint.cx === cx && hint.cy === cy ? hint : this.chunks.get(this.chunkKey(cx, cy));
    if (!ch) return undefined;
    const rows = this.strataOf(ch);
    const code = rows[stratumRow(depth, rows.length)]?.[(row - cy * S) * S + (col - cx * S)];
    const def = code ? this.strata[code] : undefined;
    return code && def ? { code, def } : undefined;
  }

  /** The stratum of a column at a depth under its ground (tiles, T418): the row it falls in (the last one deeper down), or undefined off the places. */
  stratumAt(col: number, row: number, depth: number): TerrainDef | undefined {
    return this.stratumEntryAt(col, row, depth)?.def;
  }

  /**
   * The stratum under a tile at `depth` tiles below the ground (default 0) for Lua (`world.stratum_at`, T479, ADR-0253): a fresh read-only
   * copy `{code, id, name, description, color}`, or undefined if the coordinates are not finite numbers or the place is not loaded.
   */
  stratumInfoAt(x: unknown, y: unknown, depth?: unknown): { code: string; id?: string; name: string; description?: string; color: string } | undefined {
    if (typeof x !== 'number' || !Number.isFinite(x) || typeof y !== 'number' || !Number.isFinite(y)) return undefined;
    if (depth !== undefined && depth !== null && (typeof depth !== 'number' || !Number.isFinite(depth))) return undefined;
    const hit = this.stratumEntryAt(Math.floor(x), Math.floor(y), typeof depth === 'number' ? depth : 0);
    if (!hit) return undefined;
    const { code, def } = hit;
    return { code, ...(def.id ? { id: def.id } : {}), name: def.name, ...(def.description ? { description: def.description } : {}), color: def.color };
  }

  /** The integer tile box of the lot containing (x, y) in `ch`, or a box of `side` tiles centred on (x, y). */
  private lotBoxAt(x: number, y: number, side: number, hint?: Chunk): { x0: number; y0: number; x1: number; y1: number } {
    const S = this.config.chunkSize;
    const col = Math.floor(x), row = Math.floor(y);
    const cx = Math.floor(col / S), cy = Math.floor(row / S);
    const ch = hint && hint.cx === cx && hint.cy === cy ? hint : this.chunks.get(this.chunkKey(cx, cy));
    if (ch) {
      const lc = col - cx * S, lr = row - cy * S;
      const box = [ch.blockLot, ...ch.lots].find((b) => b && lc >= b.x0 && lc <= b.x1 && lr >= b.y0 && lr <= b.y1);
      if (box) return { x0: cx * S + box.x0, y0: cy * S + box.y0, x1: cx * S + box.x1, y1: cy * S + box.y1 };
    }
    const half = Math.max(0, Math.floor((Math.max(1, side) - 1) / 2));
    return { x0: col - half, y0: row - half, x1: col + half, y1: row + half };
  }

  /**
   * The strata under a structure's lot at (x, y) (T479, ADR-0253), from row 0 down, for the Sculptor Architect's request (`SculptRequest.strata`).
   */
  lotStrataAt(x: number, y: number, classe: string, size?: SizeTier, cellar?: number): LotStratum[] {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return [];
    const ch = this.chunkAt(x, y);
    if (!ch) return [];
    const cls = classOf(classe);
    const tiles = cls ? tilesOf(cls, size) : [3, 3, 3];
    const side = Math.max(tiles[0], tiles[1]);
    const box = this.lotBoxAt(x, y, side, ch);
    const maxDepth = Math.min(this.strataOf(ch).length, Math.max(3, (cellar ?? 0) + 2));
    return sampleLotStrata((c, r, d) => this.stratumEntryAt(c, r, d, ch), box, maxDepth);
  }

  /**
   * The dominant stratum key a cellar at (x, y) is dug into (T479, ADR-0253), for the Scenografo's per-stratum cellar rules (`FormComp.stratum`).
   */
  cellarStratumAt(x: number, y: number, cellarTiles: number, hint?: Chunk): string | undefined {
    if (!Number.isFinite(x) || !Number.isFinite(y) || cellarTiles <= 0) return undefined;
    const ch = hint ?? this.chunkAt(x, y);
    if (!ch) return undefined;
    const box = this.lotBoxAt(x, y, 3, ch);
    return dominantCellarStratum((c, r, d) => this.stratumEntryAt(c, r, d, ch), box, cellarTiles)?.key;
  }

  /** How many rows of strata the place of a column has (T478: 6 in a new plan, 4 in one of before), or those of a new plan off the places. */
  strataRowsAt(col: number, row: number): number {
    const S = this.config.chunkSize;
    const ch = this.chunks.get(this.chunkKey(Math.floor(col / S), Math.floor(row / S)));
    return ch ? this.strataOf(ch).length : STRATA_DEPTH;
  }

  /** Tile at a carpet cell, or undefined if its chunk is not loaded (never generates: may be called from Lua). */
  tileAt(col: number, row: number): string | undefined {
    const S = this.config.chunkSize;
    const cx = Math.floor(col / S);
    const cy = Math.floor(row / S);
    const ch = this.chunks.get(this.chunkKey(cx, cy));
    return ch?.tiles[(row - cy * S) * S + (col - cx * S)];
  }

  /**
   * Changes one tile of a planned chunk (effects, spells, Lua). Persisted with the place's plan, so
   * a changed world stays changed. The floor refuses a solid tile under the player.
   */
  setTile(col: number, row: number, code: string): boolean {
    const S = this.config.chunkSize;
    const ch = this.chunkAt(col, row);
    const def = this.palette[code];
    if (!ch || ch.stage !== 'planned' || !ch.plan || !def || code === '?') return false;
    // The void is the kernel's (T445): no effect, spell or Lua builds on it or opens it.
    const S0 = (row - ch.cy * S) * S + (col - ch.cx * S);
    if (isVoid(def) || isVoid(this.palette[ch.tiles[S0]])) return false;
    if (def.solid) {
      const pc = this.wandererCarpet();
      if (Math.abs(pc.x - (col + 0.5)) < 1 && Math.abs(pc.y - (row + 0.5)) < 1) return false;
    }
    const tile = (row - ch.cy * S) * S + (col - ch.cx * S);
    if (ch.tiles[tile] === code) return true;
    ch.tiles = ch.tiles.slice(0, tile) + code + ch.tiles.slice(tile + 1);
    ch.version++;
    (ch.plan.edits ??= {})[String(tile)] = code;
    // The day it was written (T245b): what ripens counts from here.
    (ch.plan.days ??= {})[String(tile)] = this.day();
    this.npc.forgetWays();
    // What the world's water changed itself (T483) it does not bind again.
    this.automata.refreshTile(col, row, this.flowWriting ? this.waterId() : undefined);
    this.saveChunkSoon(ch);
    return true;
  }

  private saving = new Set<string>();
  private saveChunkSoon(ch: Chunk): void {
    if (this.saving.has(ch.key)) return;
    this.saving.add(ch.key);
    setTimeout(() => {
      this.saving.delete(ch.key);
      if (ch.plan) void this.chunkStore.save(this.recordKey(ch), { plan: ch.plan });
    }, 500);
  }

  chunkAt(x: number, y: number): Chunk | undefined {
    const S = this.config.chunkSize;
    return this.chunks.get(this.chunkKey(Math.floor(x / S), Math.floor(y / S)));
  }

  /** The lot whose floor contains this carpet point (for roofs and interiors). */
  lotAt(x: number, y: number): { chunk: Chunk; lot: Lot } | undefined {
    const S = this.config.chunkSize;
    const ch = this.chunkAt(x, y);
    if (!ch) return undefined;
    const tile = (Math.floor(y) - ch.cy * S) * S + (Math.floor(x) - ch.cx * S);
    const lot = ch.lots.find((b) => b.floor.includes(tile) || b.doors.includes(tile));
    return lot ? { chunk: ch, lot } : undefined;
  }

  private freeTile(col: number, row: number): boolean {
    const t = this.tileAt(col, row);
    if (t && this.palette[t]?.solid) return false;
    return !this.solidTiles.has(`${col},${row}`);
  }

  /**
   * Carpet-space collision test of a box of half-size r, whose feet are at height z (tiles; none: the ground storey): its tiles, a rise of the
   * ground under it that a body does not walk (T474: two tiles beside each other more than a step apart), the models.
   */
  free(x: number, y: number, r: number, z?: number): boolean {
    if (![x, y, r].every(Number.isFinite)) return false;
    // Under the ground (T635: the feet more than a step under the terrain, in the hole of a form: an underpass under the ring) what stands on
    // the tiles over it, a thicket, a wall of tiles, does not stop a body: the voxels of the form do.
    const under = z !== undefined && Number.isFinite(z) && z < this.groundAt(x, y) - UNDER_STEP;
    if (!under) for (const [dx, dy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) if (!this.freeTile(Math.floor(x + dx), Math.floor(y + dy))) return false;
    if (this.acrossRise(x, y, r)) return false;
    return !this.formBlocks(x, y, r, z);
  }

  /**
   * Whether a box (carpet space, half-size r) stands across a rise of the ground no body walks (T474, ADR-0250, rule 10): two tiles beside each
   * other under it, not both swum, more than `STEP` levels apart. A body walking from one to the other meets it, as it meets a solid tile:
   * up and down alike. Inside one place with no such rise (every place of the relief of today) it asks nothing more.
   */
  private acrossRise(x: number, y: number, r: number): boolean {
    const c0 = Math.floor(x - r), c1 = Math.floor(x + r), r0 = Math.floor(y - r), r1 = Math.floor(y + r);
    if (c0 === c1 && r0 === r1) return false;
    const ch = this.chunkAt(c0, r0);
    if (ch && ch === this.chunkAt(c1, r1) && !this.quickLevels(ch).steep) return false;
    for (let row = r0; row <= r1; row++)
      for (let col = c0; col <= c1; col++) {
        if (col < c1 && this.riseBetween(col, row, col + 1, row)) return true;
        if (row < r1 && this.riseBetween(col, row, col, row + 1)) return true;
      }
    return false;
  }

  /** Whether two tiles beside each other are more than a step apart (T474): not when both are swum (the water joins the water). */
  private riseBetween(col: number, row: number, toCol: number, toRow: number): boolean {
    const swum = (c: number, r: number) => crossingOf(this.palette[this.tileAt(c, r) ?? '']) === 'swim';
    if (swum(col, row) && swum(toCol, toRow)) return false;
    return Math.abs(this.levelAtTile(col, row) - this.levelAtTile(toCol, toRow)) > STEP;
  }

  /** The level of a tile of the simulation (T474): its place's, the ramps evened; the relief's where no place is loaded. */
  private levelAtTile(col: number, row: number): number {
    const S = this.config.chunkSize;
    const ch = this.chunkAt(col, row);
    if (!ch) return Math.max(this.seaLevel, this.relief.level(col, row));
    return this.quickLevels(ch).levels[(row - ch.cy * S) * S + (col - ch.cx * S)];
  }

  /**
   * The levels of a place for the collision (T474): the last made, while its own tiles, lots, ramps and the rise are those they were made with;
   * else made again (`placeLevels`). The field of the loaded world they come from is not asked again at every box (`levelsOf` goes through
   * every place loaded, T459 § 1.6): it changes with the water of the places around, which keeps the land within a step of it, and `groundAt`
   * (the feet, the frame) makes them again as soon as it changes.
   */
  private quickLevels(ch: Chunk): { levels: Int16Array; steep: boolean } {
    const l = this.levelCache.get(ch);
    if (l && l.tiles === ch.tiles && l.lots === ch.lots && l.block === ch.blockLot && l.ramps === ch.ramps && l.rise === this.rise) return l;
    return this.placeLevels(ch);
  }

  /**
   * Whether a step between two tiles (beside each other or across a corner) meets a rise of the ground (T474): for a step across a corner, any
   * of the four edges between its four tiles, as the box of a body crossing the corner stands on all four.
   */
  riseOnStep(col: number, row: number, toCol: number, toRow: number): boolean {
    if (col === toCol || row === toRow) return this.riseBetween(col, row, toCol, toRow);
    return this.riseBetween(col, row, toCol, row) || this.riseBetween(toCol, row, toCol, toRow) || this.riseBetween(col, row, col, toRow) || this.riseBetween(col, toRow, toCol, toRow);
  }

  /**
   * A tile for the wanderer's body (T438, ADR-0224): what `freeTile` lets through, and the water one swims, but the deep one not for who is
   * too loaded to swim (`heavy`: then the shore stops them, and the world says why once in a while). Under the surface (`under`, T481) only
   * the water: a diver comes up before stepping ashore.
   */
  private bodyTile(col: number, row: number, heavy: boolean, under = false): boolean {
    const t = this.tileAt(col, row);
    const def = t ? this.palette[t] : undefined;
    if (under && crossingOf(def) !== 'swim') return false;
    if (def?.solid) {
      const p = terrainPhysics(def);
      if (p.cross !== 'swim') return false;
      if (heavy && p.depth === 'deep') {
        this.loadStopped.add(this.wanderer().id);
        return false;
      }
    }
    return !this.solidTiles.has(`${col},${row}`);
  }

  /** The wanderer acting is too loaded for the deep water (T438): more than half of what they carry without slowing down, or a thing over the head. */
  private tooLoaded(): boolean {
    const inv = this.inventory();
    if (!inv?.slots) return false;
    return tooLoadedToSwim(totalWeight(inv, this.itemSpec) / this.carryCapacity(), inv.slots.some((s) => !!s && isThing(s.item)));
  }

  /**
   * Carpet-space collision of the wanderer acting (T438): as `free`, but they swim where the water is swum (NPCs and things do not); a rise of
   * the ground a body does not walk stops them too (T474), but on a vehicle's deck, which carries them over what is under it.
   */
  bodyFree(x: number, y: number, r: number, z?: number): boolean {
    if (![x, y, r].every(Number.isFinite)) return false;
    const heavy = this.tooLoaded();
    const under = this.ecs.has(this.wandererEntity, 'dive');
    let decked = false;
    // On a vehicle's deck (T439) the water under it does not count: the hull carries the body.
    for (const [dx, dy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      if (!under && this.deckAt(x + dx, y + dy, z, DECK_STEP) !== undefined) decked = true;
      else if (!this.bodyTile(Math.floor(x + dx), Math.floor(y + dy), heavy, under)) return false;
    }
    if (!decked && this.acrossRise(x, y, r)) return false;
    return !this.formBlocks(x, y, r, z);
  }

  /** Real-space collision of the wanderer (`world.free_real`): carpet inside the circle (where they swim, T438), corona walkable, nothing beyond it. */
  freeReal(x: number, y: number, r: number, z?: number): boolean {
    if (![x, y, r].every(Number.isFinite)) return false;
    const R = this.config.circleRadius;
    const { ox, oy } = this.offset();
    // Inside the studio's buildings: rooms with walls, shelves and desks.
    if (this.corona.isInterior(x)) return [[-r, -r], [r, -r], [-r, r], [r, r]].every(([dx, dy]) => this.corona.free(x + dx, y + dy));
    let sim = 0, decked = false;
    let heavy: boolean | undefined;
    // Under the surface (T481): only the water, never a deck over it.
    const under = this.ecs.has(this.wandererEntity, 'dive');
    for (const [dx, dy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      const px = x + dx;
      const py = y + dy;
      const d = Math.hypot(px, py);
      if (d >= this.corona.outer) return false;
      if (d >= R) {
        if (under || !this.corona.free(px, py)) return false;
        continue;
      }
      sim++;
      if (!under && this.deckAt(px + ox, py + oy, z, DECK_STEP) !== undefined) decked = true;
      else if (!this.bodyTile(Math.floor(px + ox), Math.floor(py + oy), (heavy ??= this.tooLoaded()), under)) return false;
    }
    // A rise of the ground the body does not walk (T474): where the box is all in the simulation and on no deck.
    if (sim === 4 && !decked && this.acrossRise(x + ox, y + oy, r)) return false;
    return !sim || !this.formBlocks(x + ox, y + oy, r, z);
  }

  /** The models under a box (carpet space, half-size r), each with the box in its own frame. */
  private formsUnder(x: number, y: number, r: number): Array<{ s: SolidForm; box: [number, number, number, number] }> {
    const corners = [[-r, -r], [r, -r], [-r, r], [r, r]];
    const seen = new Set<SolidForm>();
    const out: Array<{ s: SolidForm; box: [number, number, number, number] }> = [];
    for (const [dx, dy] of corners)
      for (const s of this.solidForms.get(`${Math.floor(x + dx)},${Math.floor(y + dy)}`) ?? []) {
        if (seen.has(s)) continue;
        seen.add(s);
        let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
        for (const [ex, ey] of corners) {
          const [lx, lz] = toLocal(x + ex - s.x, y + ey - s.y, s.yaw);
          x0 = Math.min(x0, lx), z0 = Math.min(z0, lz), x1 = Math.max(x1, lx), z1 = Math.max(z1, lz);
        }
        out.push({ s, box: [x0, z0, x1, z1] });
      }
    return out;
  }

  /**
   * How high the tallest entity under a box goes (carpet space, tiles) for a jump from a floor `base` high: what
   * starts below base + JUMP_UP (on a floor above, the ceiling over it does not count, T70); the ground if nothing is there.
   */
  private heightOver(x: number, y: number, r: number, base: number): number {
    const up = this.jumpUp();
    let h = this.groundAt(x, y);
    for (const { s, box } of this.formsUnder(x, y, r)) {
      const t = topUnder(s.form, s.levels, ...box, this.levelIn(s, base), up * s.form.vpt);
      if (t !== undefined) h = Math.max(h, this.standOf(s) + t);
    }
    return h;
  }

  /**
   * Whether a box (carpet space, half-size r) can be flown over by a jump that starts on a floor `base` high (T56b):
   * water and entities no higher than JUMP_UP above it can, walls and rocks of the terrain and taller models cannot.
   */
  private airFree(x: number, y: number, r: number, base: number): boolean {
    for (const [dx, dy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      const t = this.tileAt(Math.floor(x + dx), Math.floor(y + dy));
      const def = t ? this.palette[t] : undefined;
      if (!t || (def?.solid && def.layer !== 'liquid')) return false;
    }
    return this.heightOver(x, y, r, base) - base <= this.jumpUp();
  }

  /**
   * The gravity where the wanderer acting is (T447, ADR-0226): in the world, that of the place they stand on (`gravityAt`); in the corona
   * and in the studio the earth's, as everything there is of the studio and not of the world.
   */
  gravity(): number {
    const p = this.wandererPos();
    if (!p || this.corona.isInterior(p.x) || Math.hypot(p.x, p.y) >= this.config.circleRadius) return 1;
    const { x, y } = this.wandererCarpet();
    return this.gravityAt(x, y);
  }

  /**
   * The gravity of a point of the world (carpet space): that of the master's region the place falls in, if it says one and is the world's
   * (`regionGravity`: not a region held, not the first place), else the world's nature (`gravityOf`). Always within the kernel's range.
   */
  gravityAt(x: number, y: number): number {
    const S = this.config.chunkSize;
    const cx = Math.floor(x / S), cy = Math.floor(y / S);
    const region = cx === 0 && cy === 0 ? undefined : regionAt(this.atlasNow(), cx, cy);
    return regionGravity(region) ?? gravityOf(this.natureAt(x));
  }

  /** How high a jump clears and lands in this world (tiles): JUMP_UP under the earth's gravity, more under a lighter one (T447). */
  jumpUp(): number {
    return JUMP_UP * leapOf(this.gravity()).reach;
  }

  /** How far a jump reaches in this world (tiles): JUMP_FAR under the earth's gravity, farther under a lighter one (T447). */
  jumpFar(): number {
    return JUMP_FAR * leapOf(this.gravity()).reach;
  }

  /** Whether the wanderer acting stands in the simulation (T477): inside the circle, not in the studio; their own, whoever the kernel's zone is of. */
  private inSim(): boolean {
    const p = this.wandererPos();
    return !!p && Number.isFinite(p.x) && Number.isFinite(p.y) && !this.corona.isInterior(p.x) && Math.hypot(p.x, p.y) < this.config.circleRadius;
  }

  /** Where a jump of the wanderer acting goes (T477): where the keys of this kernel walk them, else where they face; a unit vector. */
  jumpDirection(): { x: number; y: number } {
    let dx = 0, dy = 0;
    if (this.wanderer().id === this.inputFor) {
      dx = (this.input.isHeld('right') ? 1 : 0) - (this.input.isHeld('left') ? 1 : 0);
      dy = (this.input.isHeld('down') ? 1 : 0) - (this.input.isHeld('up') ? 1 : 0);
    }
    if (!dx && !dy) [dx, dy] = ({ left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as Record<string, number[]>)[this.wandererComp()?.facing] ?? [0, 1];
    const n = Math.hypot(dx, dy);
    return { x: dx / n, y: dy / n };
  }

  /**
   * A jump (T56b, Space): towards where the wanderer walks (or faces; `dir`, a direction a client said, T477), over what is no higher than JUMP_UP, to the
   * nearest place a tile or more away and within JUMP_FAR where the feet can rest or the body swims (T438: into the water and out of it; not a floor out of
   * reach); with none, a jump on the spot. Under a lighter gravity higher, farther and slower (T447, `leapOf`). Only in the simulation: false in the corona and the studio (nothing
   * changes there), while already in the air, climbing or under the water (T481: there Space comes up). A thin client jumps as alone and tells the server, which jumps the same on its world (T477):
   * the server's jump is the one that counts.
   */
  jump(dir?: { x: number; y: number }): boolean {
    // At the helm (T439) Space is the vehicle's menu, as E: who steers does not jump; nor who is carried (T511): Space is the menu of what carries them.
    if (!this.inSim() || this.ecs.has(this.wandererEntity, 'jump') || this.ecs.has(this.wandererEntity, 'climb') || this.ecs.has(this.wandererEntity, 'dive') || this.ecs.has(this.wandererEntity, 'carrier') || this.atHelm() !== undefined) return false;
    const pl = this.wandererComp();
    const r = Number(this.ecs.get(this.wandererEntity, 'body')?.r) || 0.3;
    const said = dir && Number.isFinite(dir.x) && Number.isFinite(dir.y) && Math.hypot(dir.x, dir.y) > 1e-6 ? dir : undefined;
    const d0 = said ?? this.jumpDirection();
    const n = Math.hypot(d0.x, d0.y);
    const dx = d0.x / n, dy = d0.y / n;
    const from = this.wandererCarpet();
    const real = this.wandererPos();
    // From the floor one stands on (T70): the ground storey, the floor above, the roof.
    const h0 = this.floorAt(from.x, from.y, real.z);
    let land: { d: number; h: number } | undefined;
    // The water it may fall in (T438): the first place it swims, if no ground is within reach (a stream is jumped over, a lake jumped into).
    let wet: { d: number; h: number; clear: number } | undefined;
    let clear = 0;
    const leap = leapOf(this.gravity());
    const up = JUMP_UP * leap.reach, far = JUMP_FAR * leap.reach;
    for (let i = 1; i * 0.1 <= far + 1e-6 && !land; i++) {
      const d = i * 0.1, x = from.x + dx * d, y = from.y + dy * d;
      // Never out of the circle: what lies beyond is not jumped into.
      if (Math.hypot(real.x + dx * d, real.y + dy * d) > this.config.circleRadius - r - 0.5) break;
      if (!this.airFree(x, y, r, h0)) break;
      clear = Math.max(clear, this.heightOver(x, y, r, h0) - h0);
      if (i < 10) continue;
      // It lands on the highest floor it clears, if the body stands there.
      const h = this.floorBelow(x, y, h0 + up);
      // A vehicle's deck is somewhere to land (T439), over the water too.
      if (this.free(x, y, r, h) || (this.deckAt(x, y, h) !== undefined && this.bodyFree(x, y, r, h))) land = { d, h };
      else if (!wet && this.swimsAt(x, y) && this.bodyFree(x, y, r, h)) wet = { d, h, clear };
    }
    if (!land && wet) {
      land = { d: wet.d, h: wet.h };
      clear = wet.clear;
    }
    const to = land ? { x: from.x + dx * land.d, y: from.y + dy * land.d } : from;
    // The same push under another gravity (T447): the arc of the earth's jump is 0.32 s and 0.08 s a tile; the time of the leap scales
    // with 1/g, the pace along the line does not.
    const jc: JumpComp = { from, to, h0, h1: land?.h ?? h0, peak: Math.min(up + 0.25, Math.max(0.45 * leap.time, clear + 0.25)), t: 0, dur: 0.32 * leap.time + 0.08 * (land?.d ?? 0) };
    this.ecs.set(this.wandererEntity, 'jump', jc);
    if (pl && land) pl.facing = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    this.bus.emit('wanderer:jumped', { id: this.wanderer().id, far: land?.d ?? 0 });
    return true;
  }

  /**
   * Whether a body at (x, y) of the carpet, its feet at `z`, swims (T438): on a tile one swims, not on a floor over it (a bridge, a deck).
   * The renderer asks it of every figure: who swims is seen without a field on the wire, the mirror has the tiles.
   */
  swimsAt(x: number, y: number, z?: number): boolean {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const t = this.tileAt(Math.floor(x), Math.floor(y));
    if (!t || crossingOf(this.palette[t]) !== 'swim') return false;
    // On a vehicle's deck one does not swim (T439).
    if (this.deckAt(x, y, z) !== undefined) return false;
    return !(typeof z === 'number' && Number.isFinite(z) && z > this.groundAt(x, y) + 0.3);
  }

  /** Whether the wanderer acting swims now (T438): in the simulation (not in the corona, not in the studio), not in the air of a jump nor on a climb (T477). */
  swimming(): boolean {
    const p = this.wandererPos();
    if (!p || this.corona.isInterior(p.x) || !(Math.hypot(p.x, p.y) < this.config.circleRadius) || this.ecs.has(this.wandererEntity, 'jump') || this.ecs.has(this.wandererEntity, 'climb')) return false;
    const c = this.wandererCarpet();
    return this.swimsAt(c.x, c.y, p.z);
  }

  /** The tile's physics under the wanderer acting, when they swim. */
  private swimTile(): ReturnType<typeof terrainPhysics> | undefined {
    if (!this.swimming()) return undefined;
    const c = this.wandererCarpet();
    const t = this.tileAt(Math.floor(c.x), Math.floor(c.y));
    return terrainPhysics(t ? this.palette[t] : undefined);
  }

  /**
   * The water for the wanderer acting (T438, ADR-0224 § 4): swimming costs energy, `fatigue − 1` times a walk's more (the walk's own is
   * `sys.needs`'s), and out of energy the health; drowned, they die of it (`player.death`, with the level of death of the game). Gods,
   * who reached the corona alone and who is already dying do not drown. Then the shore that stopped them, said.
   */
  private swimmingTick(dt: number): void {
    const id = this.wanderer().id;
    const tile = this.swimTile();
    const n = this.needs() as (Needs & { dead?: boolean }) | undefined;
    if (tile && n && !this.dying.has(id) && !this.deathVerdicts.has(id) && !(this.manyPlayers() && this.godMode(id)) && !(id === SOLO && this.exitedOnce)) {
      if (swimTick(n, tile.fatigue, dt)) this.die(DROWNED);
    }
    this.sayTooLoaded();
  }

  /** «Too loaded to swim», once in a while, when the shore stopped the wanderer acting (not to who is already in the water). */
  private sayTooLoaded(): void {
    const id = this.wanderer().id;
    if (!this.loadStopped.delete(id) || this.swimming()) return;
    const last = this.loadSaid.get(id);
    if (last !== undefined && this.time - last < TOO_LOADED_EVERY) return;
    this.loadSaid.set(id, this.time);
    this.message(TOO_LOADED, 'warn');
  }

  /**
   * Whether a body breathes at a point of the world (carpet space, T446, ADR-0238; `air.ts` for the order): on the deck of a vehicle that
   * holds air, yes; else the terrain of the tile (the void never), the master's region, the environment of the place, the body of the void
   * (an asteroid has none). It says the air whether or not the world counts the breath: `world.air_at` reads it.
   */
  airAt(x: number, y: number, z?: number): boolean {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return true;
    const deck = this.deckAt(x, y, z);
    const t = this.tileAt(Math.floor(x), Math.floor(y));
    const S = this.config.chunkSize;
    const cx = Math.floor(x / S), cy = Math.floor(y / S);
    const lattice = this.lattice();
    const layout = this.chunkAt(x, y)?.plan?.layout;
    return airOf({
      deck: deck !== undefined && this.vehicleSpec(deck)?.air === true,
      terrain: terrainPhysics(t ? this.palette[t] : undefined).air,
      region: cx === 0 && cy === 0 ? undefined : regionAir(regionAt(this.atlasNow(), cx, cy)),
      environment: layout ? this.content.layouts[layout]?.air : undefined,
      body: lattice === 'void' ? islandAtTile(this.config.seed, x, y, lattice)?.body : undefined,
    });
  }

  /**
   * Whether the wanderer acting breathes now (T446): in the corona and in the studio always (they are of the studio, not of the world), and
   * in the air of a jump the air of the tile under them; under the surface of the water (T481) never: the breath is held.
   */
  breathing(): boolean {
    const p = this.wandererPos();
    if (!p || this.corona.isInterior(p.x) || !(Math.hypot(p.x, p.y) < this.config.circleRadius)) return true;
    if (this.ecs.has(this.wandererEntity, 'dive')) return false;
    const c = this.wandererCarpet();
    return this.airAt(c.x, c.y, p.z);
  }

  /** How many times slower the breath of the wanderer acting runs out, by what they wear (`bonus.breath`: a suit 10). */
  private breathWorn(): number {
    return breathOf(Object.values(this.outfit()).map((item) => (item ? this.content.get(item)?.bonus : undefined)));
  }

  /**
   * The breath of the wanderer acting (T446, ADR-0238), in a world that counts it: the need `oxygen` is the kernel's (a needs without it gets
   * it full), it comes back in the air and goes out of it, slower with a suit; out of it the health, and they die of it (`player.death`,
   * with the level of death of the game). Gods, who reached the corona alone and who is already dying do not choke. The world says once
   * when the air runs out and when it comes back. Under the water (T481) the breath is held in every world: where the world does not count
   * it the need is there only for the dive, and goes once it is full again; who dies of it under the water has drowned, and the dive says
   * its own words.
   */
  private breathingTick(dt: number): void {
    const id = this.wanderer().id;
    const n = this.needs() as (Needs & { dead?: boolean }) | undefined;
    if (!n) return;
    const counts = !!this.config.nature.oxygen;
    const held = this.ecs.has(this.wandererEntity, 'dive');
    if (!counts && !held && typeof n.oxygen !== 'number') return;
    const air = this.breathing();
    const spared = this.dying.has(id) || this.deathVerdicts.has(id) || (this.manyPlayers() && this.godMode(id)) || (id === SOLO && this.exitedOnce);
    if (breathTick(n, air || spared, this.breathWorn(), dt)) this.die(held ? DROWNED : ASPHYXIATED);
    if (!counts && !held && !(Number(n.oxygen) < FULL_OXYGEN)) delete n.oxygen;
    if (held || !counts) return;
    const was = this.breathSaid.get(id);
    if (was === undefined ? !air : was !== air) {
      this.breathSaid.set(id, air);
      this.message(air ? AIR_AGAIN : NO_AIR, air ? 'good' : 'warn');
    }
  }
  /** Whether the air was there the last time the world said it, by wanderer (said once at each change). */
  private breathSaid = new Map<string, boolean>();

  // --- The dive (T481, ADR-0323, `dive.ts`) -------------------------------------------------------------------------------------------

  /** The height (tiles) of the feet of a swimmer at a point of the carpet: under the level of the water's tile by `SWIM_FEET`. */
  swimFeetAt(x: number, y: number): number {
    return this.groundAt(x, y) - SWIM_FEET;
  }

  /** The dive under way of the wanderer acting (T481), if any: how far under the swimming feet the feet are (tiles) and whether it comes up. */
  diving(): { depth: number; up: boolean } | undefined {
    const d = saneDive(this.ecs.get(this.wandererEntity, 'dive'));
    return d ? { depth: d.depth, up: d.up === true } : undefined;
  }

  /** How far under the swimming feet an entity dives (T481): the wanderer acting, or another wanderer in a mirror (as the server said); 0 if not. */
  diveDepthOf(id: Id): number {
    return saneDive(this.ecs.get(id, 'dive'))?.depth ?? 0;
  }

  /**
   * The dive of the wanderer acting from where they swim (T481): undefined where there is none to offer (not swimming, already under, a world
   * or a water with no seabed: the relief of today has none); else what stops it, if anything (the water too shallow over the bed, busy, out
   * of breath, too tired).
   */
  diveOffer(): { refusal?: DiveRefusal } | undefined {
    if (!this.inSim() || this.ecs.has(this.wandererEntity, 'dive') || !this.swimming()) return undefined;
    const c = this.wandererCarpet();
    if (!this.hasBedAt(Math.floor(c.x)) || !this.isClearWater(this.tileAt(Math.floor(c.x), Math.floor(c.y)))) return undefined;
    if (this.ecs.has(this.wandererEntity, 'carrier') || this.atHelm() !== undefined || this.aboard() !== undefined || this.dying.has(this.wanderer().id)) return { refusal: 'busy' };
    if (!divesAt(this.groundAt(c.x, c.y), this.bedAt(c.x, c.y))) return { refusal: 'shallow' };
    const n = this.needs();
    if (n && Number.isFinite(n.oxygen) && n.oxygen! < DIVE_MIN_OXYGEN) return { refusal: 'breath' };
    if (n && Number.isFinite(n.energy) && n.energy < DIVE_MIN_ENERGY) return { refusal: 'tired' };
    return {};
  }

  /**
   * «Immergiti» (T481): the wanderer acting goes under the surface, down to the bed, holding the breath; false, said, when they do not. A thin
   * client dives as alone and asks the server, which dives the same on its world: the server's depth is the one that counts (the reach, the breath).
   */
  dive(): boolean {
    const o = this.diveOffer();
    if (!o) return false;
    if (o.refusal) {
      this.message(DIVE_WORDS.refusal[o.refusal], 'warn');
      return false;
    }
    this.ecs.set(this.wandererEntity, 'dive', { depth: 0 });
    const c = this.wandererCarpet();
    this.wandererPos().z = this.swimFeetAt(c.x, c.y);
    this.message(DIVE_WORDS.under);
    this.bus.emit('wanderer:dived', { id: this.wanderer().id });
    return true;
  }

  /** «Risali» (T481, Space under the water): the wanderer acting comes up to the surface. False when they are not under it. */
  surface(): boolean {
    const raw = this.ecs.get(this.wandererEntity, 'dive');
    const d = saneDive(raw);
    if (!d) return false;
    this.ecs.set(this.wandererEntity, 'dive', { ...d, up: true });
    return true;
  }

  /**
   * The dive carries the body of the wanderer acting up and down (T481), whatever the walking did this tick: down to the bed under them (which
   * lifts them where it rises), up to the surface; the breath over, up by itself. Over at the surface, where the water has no room under the
   * body any more, out of the water, out of the simulation, dying. The world decides it: a thin client carries its own dive as the server will.
   */
  private diveTick(dt: number): void {
    const raw = this.ecs.get(this.wandererEntity, 'dive');
    if (raw === undefined) return;
    const d = saneDive(raw);
    const p = this.wandererPos();
    const end = () => {
      this.ecs.remove(this.wandererEntity, 'dive');
      if (p) delete p.z;
    };
    if (!d || !p || !this.inSim() || this.dying.has(this.wanderer().id) || this.ecs.has(this.wandererEntity, 'carrier')) return end();
    const c = this.wandererCarpet();
    // Out of the water (a push ashore, the corona): the dive is over. The tile, not `swimsAt`, which reads the feet the dive keeps.
    if (!this.isClearWater(this.tileAt(Math.floor(c.x), Math.floor(c.y)))) return end();
    const n = this.needs();
    if (!d.up && n && Number.isFinite(n.oxygen) && n.oxygen! <= 0) {
      d.up = true;
      this.message(DIVE_WORDS.breathless, 'warn');
    }
    const feet = this.swimFeetAt(c.x, c.y);
    if (diveStep(d, roomUnder(this.groundAt(c.x, c.y), this.bedAt(c.x, c.y)), dt)) {
      end();
      this.bus.emit('wanderer:surfaced', { id: this.wanderer().id });
      return;
    }
    this.ecs.set(this.wandererEntity, 'dive', d);
    p.z = feet - d.depth;
  }

  /** The jump under way, if any: how far along it is (0-1) and the height of the feet (tiles), for the renderer. */
  jumping(): { s: number; y: number } | undefined {
    const j: JumpComp | undefined = this.ecs.get(this.wandererEntity, 'jump');
    if (!j) return undefined;
    const s = Math.max(0, Math.min(1, j.t / j.dur));
    return { s, y: j.h0 + (j.h1 - j.h0) * s + 4 * j.peak * s * (1 - s) };
  }

  /**
   * Puts the body of the wanderer acting at a point of the carpet (T477), its feet at `z`: who walks on this kernel (alone, a thin client's own)
   * moves on their circle and the carpet brings them back; who walks from a client of their own (`remote`) stays where they are on it and the
   * carpet under them moves, as `stepWanderer` does, so that a jump or a climb the server carries never takes them toward the corona.
   */
  private carryBody(x: number, y: number, z: number): void {
    const p = this.wandererPos();
    if (this.remote.has(this.wanderer().id)) {
      const c = this.carpet();
      if (c) Object.assign(c, { ox: x - p.x, oy: y - p.y });
      p.z = z;
      return;
    }
    const { ox, oy } = this.offset();
    Object.assign(p, { x: x - ox, y: y - oy, z });
  }

  /**
   * How high the wanderer acting climbs now (T477, ADR-0252), in levels: the largest `bonus.climb` of what they wear or hold (a rope, a climbing
   * pick) and `climb` of their states (what «Altro…» gives for a while), within `CLIMB`; 0 without a means.
   */
  climbReach(): number {
    const held = equippedItem(this.inventory());
    const bonuses = [...Object.values(this.outfit()), held].map((item) => (item ? this.content.get(item)?.bonus : undefined));
    return climbOf(bonuses, Object.values(this.states()) as unknown as Array<Record<string, unknown>>);
  }

  /**
   * The climb of the wanderer acting to a tile beside theirs (T477): undefined where there is none (not beside them, a rise a body walks, a
   * tile one does not stand on, out of the simulation, on a floor or a deck); else its rise (levels, up > 0), the reach of their means and,
   * if it is not made, why. Where it is made, the line the body goes along and the heights of its feet. A rung ladder leaned on that face
   * (T610, ADR-0305) is a means of the place: its reach for whoever stands there, with less fatigue, along it (`ladder` its entity).
   */
  climbOffer(col: number, row: number): { rise: number; reach: number; refusal?: ClimbRefusal; climb?: ClimbComp; ladder?: Id; manhole?: Id } | undefined {
    if (!Number.isInteger(col) || !Number.isInteger(row) || !this.inSim()) return undefined;
    // A manhole of a complex (T612): its ladder, from the street over its cover or from the walkway at its foot, before the cliffs of the terrain.
    const hole = this.manholeOffer(col, row);
    if (hole) return hole;
    const at = this.wandererCarpet();
    const fc = Math.floor(at.x), fr = Math.floor(at.y);
    if (Math.abs(col - fc) + Math.abs(row - fr) !== 1) return undefined;
    // The ground it starts from: not a floor of a model, not a deck (the climb is of the terrain's cliffs).
    const feet = this.wandererPos().z;
    if (this.aboard() !== undefined || (typeof feet === 'number' && Number.isFinite(feet) && Math.abs(feet - this.groundAt(at.x, at.y)) > 0.3)) return undefined;
    const t = this.tileAt(col, row);
    const def = t ? this.palette[t] : undefined;
    if (!def || def.solid || crossingOf(def) !== 'walk' || this.solidTiles.has(`${col},${row}`)) return undefined;
    const rise = this.levelAtTile(col, row) - this.levelAtTile(fc, fr);
    if (Math.abs(rise) <= STEP) return undefined;
    // The ladder leaned on this face, if one reaches it: the reach of the place, whatever the wanderer holds.
    const ladder = this.ladderBetween(fc, fr, col, row, Math.abs(rise));
    const reach = Math.max(this.climbReach(), ladder?.reach ?? 0);
    const say = (refusal: ClimbRefusal) => ({ rise, reach, refusal, ...(ladder ? { ladder: ladder.id } : {}) });
    if (!climbable(rise)) return say('high');
    if (this.ecs.has(this.wandererEntity, 'jump') || this.ecs.has(this.wandererEntity, 'climb') || this.ecs.has(this.wandererEntity, 'dive') || this.ecs.has(this.wandererEntity, 'carrier') || this.atHelm() !== undefined) return say('busy');
    const inv = this.inventory();
    if (inv?.slots?.some((x) => !!x && isThing(x.item)) || totalWeight(inv, this.itemSpec) / this.carryCapacity() > CLIMB_LOAD) return say('load');
    if (reach < Math.abs(rise)) return say('means');
    const energy = Number(this.needs()?.energy);
    if (Number.isFinite(energy) && energy < CLIMB_MIN_ENERGY) return say('tired');
    const r = Number(this.ecs.get(this.wandererEntity, 'body')?.r) || 0.3;
    // On a ladder the body goes up and down along it: the face where the ladder stands on its edge.
    const along = ladder ? (col !== fc ? { x: at.x, y: ladder.at.y } : { x: ladder.at.x, y: at.y }) : at;
    const line = climbLine(along, r, fc, fr, col, row, rise > 0);
    if (!line) return undefined;
    const h1 = this.groundAt(line.to.x, line.to.y);
    if (!this.bodyFree(line.to.x, line.to.y, r, h1)) return say('room');
    const h0 = this.groundAt(at.x, at.y);
    const climb = startClimb(at, line, h0, h1, rise, this.gravity(), Number(this.needs()?.health), ladder ? LADDER_FATIGUE : 1);
    return { rise, reach, climb, ...(ladder ? { ladder: ladder.id } : {}) };
  }

  /**
   * The manholes of the complexes around a point (T612, ADR-0314): the climb of each in the space of the carpet, read from its form's
   * underground (`ComplexInfo.under.manholes`, voxels of its grid), turned and laid as the form is (`formPoint`, `formHeight`).
   */
  manholesAround(x: number, y: number): Array<ManholeLine & { id: Id }> {
    const out: Array<ManholeLine & { id: Id }> = [];
    if (!Number.isFinite(x) || !Number.isFinite(y)) return out;
    const seen = new Set<SolidForm>();
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        for (const s of this.solidForms.get(`${Math.floor(x) + dx},${Math.floor(y) + dy}`) ?? []) {
          if (seen.has(s)) continue;
          seen.add(s);
          const climbs = s.form.result?.complex?.under?.manholes;
          if (!climbs?.length || !s.hole) continue;
          for (const m of climbs) {
            const pt = (v: readonly [number, number]) => this.formPoint(s, v[0], v[1]);
            out.push({ id: s.id, face: pt(m.face), out: pt(m.out), down: pt(m.down), foot: this.formHeight(s, m.foot), top: this.formHeight(s, m.top) });
          }
        }
    return out;
  }

  /** A point of a solid's grid (voxels along x and y) in the space of the carpet: the grid's middle at the entity, turned by its yaw (the inverse of `toLocal`). */
  private formPoint(s: SolidForm, vx: number, vy: number): { x: number; y: number } {
    const g = s.form.result!.grid;
    const lx = (vx - g.X / 2) / s.form.vpt, lz = (vy - g.Y / 2) / s.form.vpt;
    const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
    return { x: s.x + lx * c + lz * sn, y: s.y - lx * sn + lz * c };
  }

  /** A height of a solid's grid (voxels from its bottom) as a height of the world (tiles), as `floorAt` reads its floors. */
  private formHeight(s: SolidForm, z: number): number {
    return this.standOf(s) + (z - s.form.base) / s.form.vpt;
  }

  /**
   * The climb of a manhole for the wanderer acting (T612, ADR-0314): T610's rung ladder on the voxels of a complex. From the walkway at its foot up
   * to the street, or from the street over its cover down to the walkway, for whoever stands within `MANHOLE_REACH` of its rungs at either
   * height and asks it on the tile of the rungs or beside it: a means of the place (its reach whatever one holds, half the fatigue), refused as a
   * climb is (busy, the hands full, tired, no room where it ends). The climb opens the cover (the menu says it). Undefined where none is.
   */
  private manholeOffer(col: number, row: number): { rise: number; reach: number; refusal?: ClimbRefusal; climb?: ClimbComp; manhole: Id } | undefined {
    const at = this.wandererCarpet();
    const feet = Number(this.wandererPos().z);
    const z = Number.isFinite(feet) ? feet : this.floorAt(at.x, at.y);
    let best: { m: ManholeLine & { id: Id }; way: 'up' | 'down'; d: number } | undefined;
    for (const m of this.manholesAround(at.x, at.y)) {
      if (Math.abs(Math.floor(m.face.x) - col) > 1 || Math.abs(Math.floor(m.face.y) - row) > 1) continue;
      const way = manholeWay(m, at, z);
      const d = Math.hypot(m.face.x - at.x, m.face.y - at.y);
      if (way && (!best || d < best.d)) best = { m, way, d };
    }
    if (!best || this.aboard() !== undefined) return undefined;
    const { m, way } = best;
    const up = way === 'up';
    const rise = ((up ? 1 : -1) * (m.top - m.foot)) / LEVEL;
    const say = (refusal: ClimbRefusal) => ({ rise, reach: CLIMB, refusal, manhole: m.id });
    if (!climbable(rise)) return say('high');
    if (this.ecs.has(this.wandererEntity, 'jump') || this.ecs.has(this.wandererEntity, 'climb') || this.ecs.has(this.wandererEntity, 'dive') || this.ecs.has(this.wandererEntity, 'carrier') || this.atHelm() !== undefined) return say('busy');
    const inv = this.inventory();
    if (inv?.slots?.some((x) => !!x && isThing(x.item)) || totalWeight(inv, this.itemSpec) / this.carryCapacity() > CLIMB_LOAD) return say('load');
    const energy = Number(this.needs()?.energy);
    if (Number.isFinite(energy) && energy < CLIMB_MIN_ENERGY) return say('tired');
    const r = Number(this.ecs.get(this.wandererEntity, 'body')?.r) || 0.3;
    const to = up ? m.out : m.down;
    const [h0, h1] = up ? [m.foot, m.top] : [m.top, m.foot];
    if (!this.bodyFree(to.x, to.y, r, h1)) return say('room');
    const climb = startClimb(at, { face: m.face, to }, h0, h1, rise, this.gravity(), Number(this.needs()?.health), LADDER_FATIGUE);
    return { rise, reach: CLIMB, climb, manhole: m.id };
  }

  /** The ladder of a module (T610), if its entity is one: what its manifest says it reaches. */
  private ladderSpecOf(id: Id): LadderSpec | undefined {
    const mid = this.ecs.get(id, 'module')?.id;
    return typeof mid === 'string' ? ladderOf(this.modules.get(mid)?.manifest) : undefined;
  }

  /**
   * The face a rung ladder is leaned on (T610, ADR-0305): the tile at its foot, the tile beside it that the face goes up to, the levels between
   * them now and how many the ladder reaches. Undefined for what is not a ladder, or one the kernel did not lean (not by the edge of its tile,
   * not turned toward it). The mirror reads it as the server does: from the module, where the ladder stands and where it is turned.
   */
  ladderFace(id: Id): { col: number; row: number; toCol: number; toRow: number; rise: number; reach: number } | undefined {
    const spec = this.ladderSpecOf(id);
    if (!spec) return undefined;
    const p = this.ecs.get(id, 'pos');
    const side = ladderSide(this.ecs.get(id, 'form')?.yaw);
    if (!p || !side || !ladderSeated(p, side)) return undefined;
    const col = Math.floor(p.x), row = Math.floor(p.y);
    const toCol = col + side.dx, toRow = row + side.dy;
    return { col, row, toCol, toRow, rise: this.levelAtTile(toCol, toRow) - this.levelAtTile(col, row), reach: spec.reach };
  }

  /** The ladder leaned on the face between two tiles beside each other (T610), from either side, that reaches `rise` levels: the first found. */
  private ladderBetween(ac: number, ar: number, bc: number, br: number, rise: number): { id: Id; reach: number; at: { x: number; y: number } } | undefined {
    for (const id of this.ecs.query('module', 'pos')) {
      const f = this.ladderFace(id);
      if (!f || f.reach < rise) continue;
      const same = (f.col === ac && f.row === ar && f.toCol === bc && f.toRow === br) || (f.col === bc && f.row === br && f.toCol === ac && f.toRow === ar);
      if (same) return { id, reach: f.reach, at: this.ecs.get(id, 'pos') };
    }
    return undefined;
  }

  /** Whether a tile is ground a ladder stands on or goes up to (T610): of the simulation, walked, not solid, not a door. */
  private ladderGround(col: number, row: number): boolean {
    const t = this.tileAt(col, row);
    const def = t ? this.palette[t] : undefined;
    return !!def && !def.solid && crossingOf(def) === 'walk' && def.layer !== 'door' && !this.solidTiles.has(`${col},${row}`);
  }

  /**
   * Where a rung ladder put at (x, y) leans (T610, ADR-0305): on the face nearest to it, within `LADDER_SEAT`, from a tile at its foot around
   * that point to the tile beside it more than a step and at most `reach` levels (never beyond `CLIMB`) higher; by the edge, turned toward it.
   * Undefined where no face is near: there the kernel puts no ladder (rule 10).
   */
  private ladderSeat(x: number, y: number, reach: number): { x: number; y: number; yaw: number } | undefined {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined;
    const fc = Math.floor(x), fr = Math.floor(y);
    let best: { x: number; y: number; yaw: number } | undefined;
    let bestD = LADDER_SEAT;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const col = fc + i, row = fr + j;
        if (!this.ladderGround(col, row)) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (!this.ladderGround(col + dx, row + dy)) continue;
          const rise = this.levelAtTile(col + dx, row + dy) - this.levelAtTile(col, row);
          if (rise <= STEP || rise > Math.min(reach, CLIMB)) continue;
          const pt = ladderPoint(col, row, dx, dy);
          const d = Math.hypot(pt.x - x, pt.y - y);
          if (d < bestD - 1e-9) [best, bestD] = [{ ...pt, yaw: ladderYaw(dx, dy) }, d];
        }
      }
    return best;
  }

  /**
   * The tile a climb from a menu goes to (T610): a ladder's other end when the menu is of a ladder whose foot or top the wanderer stands on
   * (they click the ladder, on their own tile), else the tile of the menu. A thin client asks the server for that tile.
   */
  climbTarget(col: number, row: number, entity?: Id): { col: number; row: number } {
    const f = entity !== undefined && entity >= 0 ? this.ladderFace(entity) : undefined;
    if (!f) return { col, row };
    const at = this.wandererCarpet();
    const fc = Math.floor(at.x), fr = Math.floor(at.y);
    if (fc === f.col && fr === f.row) return { col: f.toCol, row: f.toRow };
    if (fc === f.toCol && fr === f.toRow) return { col: f.col, row: f.row };
    return { col, row };
  }

  /**
   * «Arrampicati», «Calati giù» (T477): the wanderer acting climbs to a tile beside theirs, across a cliff within the reach of their means; the
   * kernel carries the body (`climbTick`). False, said, when it is not made. A thin client climbs as alone and the server climbs the same on its
   * world, whose climb is the one that counts.
   */
  climbTo(col: number, row: number): boolean {
    const o = this.climbOffer(col, row);
    if (!o) return false;
    if (!o.climb) {
      this.message(CLIMB_WORDS.refusal[o.refusal ?? 'busy'], 'warn');
      return false;
    }
    const pl = this.wandererComp();
    const at = this.wandererCarpet();
    const ex = col - Math.floor(at.x), ey = row - Math.floor(at.y);
    if (pl) pl.facing = ex > 0 ? 'right' : ex < 0 ? 'left' : ey > 0 ? 'down' : 'up';
    this.ecs.set(this.wandererEntity, 'climb', o.climb);
    this.bus.emit('wanderer:climbed', { id: this.wanderer().id, rise: o.rise });
    return true;
  }

  /** The climb under way, if any (T477): how far along it is (0-1), the height of the feet (tiles) and whether the body is on the face, for the renderer. */
  climbing(): { s: number; y: number; face: boolean } | undefined {
    const c = saneClimb(this.ecs.get(this.wandererEntity, 'climb'));
    if (!c) return undefined;
    const p = climbPoint(c);
    return { s: p.s, y: p.z, face: onFace(c) };
  }

  /** Whether the kernel carries a wanderer's body now (T477): in a jump or on a climb. The server takes no step of theirs meanwhile. */
  carriedBody(id: string): boolean {
    if (!this.wanderersById.has(id)) return false;
    // Carried (T511) too: what carries them takes the body, no step counts until it is let go.
    return this.as(id, () => this.ecs.has(this.wandererEntity, 'jump') || this.ecs.has(this.wandererEntity, 'climb') || this.ecs.has(this.wandererEntity, 'carrier'));
  }

  /**
   * The climb carries the wanderer along its line, whatever the walking did this tick (T477): to the foot of the face, up or down it, onto the
   * ground beyond; there it ends. On the face the energy goes; a blow (the health less than last seen) or the energy at zero and the body falls
   * back to the foot (`fallFromClimb`). The world decides it: a thin client carries its own climb as the server will, and the server says the
   * fall (`wanderer:pushed`).
   */
  private climbTick(dt: number): void {
    const raw = this.ecs.get(this.wandererEntity, 'climb');
    if (raw === undefined) return;
    const c = saneClimb(raw);
    if (!c || !this.inSim()) return void this.ecs.remove(this.wandererEntity, 'climb');
    if (!this.mirror) {
      const n = this.needs();
      const health = Number(n?.health);
      const blow = Number.isFinite(health) && c.health !== undefined && health < c.health - 1e-6;
      if (Number.isFinite(health)) c.health = health;
      if (n && onFace(c) && Number.isFinite(n.energy)) n.energy = Math.max(0, n.energy - c.cost * dt);
      if (blow || (n && onFace(c) && Number.isFinite(n.energy) && n.energy <= 0)) return void this.fallFromClimb();
    }
    c.t = Math.min(climbDuration(c), c.t + dt);
    const p = climbPoint(c);
    this.carryBody(p.x, p.y, p.z);
    if (c.t >= climbDuration(c)) this.ecs.remove(this.wandererEntity, 'climb');
  }

  /** The wanderer acting falls off their climb (T477): back to its foot, on the low side, and the world says it. False when they are not climbing. */
  fallFromClimb(): boolean {
    const c = saneClimb(this.ecs.get(this.wandererEntity, 'climb'));
    this.ecs.remove(this.wandererEntity, 'climb');
    if (!c) return false;
    const p = fallPoint(c);
    this.carryBody(p.x, p.y, p.z);
    const id = this.wanderer().id;
    this.tell(id, CLIMB_WORDS.fell, 'warn');
    this.bus.emit('wanderer:pushed', { id });
    return true;
  }

  /** The jump carries the wanderer along its line, whatever the walking did this tick; landed, it ends. */
  private jumpTick(dt: number): void {
    const j: JumpComp | undefined = this.ecs.get(this.wandererEntity, 'jump');
    if (!j) return;
    const ok = [j.from?.x, j.from?.y, j.to?.x, j.to?.y, j.t, j.dur, j.h0, j.h1, j.peak].every(Number.isFinite) && j.dur > 0;
    if (!ok || !this.inSim()) return void this.ecs.remove(this.wandererEntity, 'jump');
    j.t += dt;
    const s = Math.min(1, j.t / j.dur);
    // The feet go from one floor to the other (T70): landed, they stand on the floor of the landing.
    this.carryBody(j.from.x + (j.to.x - j.from.x) * s, j.from.y + (j.to.y - j.from.y) * s, j.h0 + (j.h1 - j.h0) * s);
    if (s >= 1) this.ecs.remove(this.wandererEntity, 'jump');
  }

  // --- Runes ---------------------------------------------------------------------------------

  private runeList(): Array<{ id: Id; rune: RuneComp }> {
    return this.ecs.query('rune').map((id) => ({ id, rune: this.ecs.get(id, 'rune') }));
  }

  /** Recompiles the lines whose text changed since last tick. */
  private syncRunes(): void {
    if (!this.runesDirty) return;
    this.runesDirty = false;
    const runes = this.runeList();
    this.runeTiles = tileIndex(runes);
    const next = new Map<string, LineState>();
    for (const line of extractLines(runes)) {
      const prev = this.lines.get(line.key);
      if (prev && prev.src === line.src) {
        prev.line = line;
        next.set(line.key, prev);
        continue;
      }
      const err = this.sandbox.setLine(line.key, line.src);
      if (err) this.faults.raise(`rune:${line.key}`, `«${line.src}» — ${err}`);
      else this.faults.clear(`rune:${line.key}`);
      const kind = err ? null : this.sandbox.runeKind(line.src);
      const pure = !!kind && 'kind' in kind && kind.kind === 'expr' && !line.tokens.includes('(');
      next.set(line.key, { line, src: line.src, compiled: !err, pure, result: null, error: err });
    }
    for (const key of this.lines.keys()) {
      if (next.has(key)) continue;
      this.sandbox.removeLine(key);
      this.faults.clear(`rune:${key}`);
    }
    this.lines.clear();
    for (const [k, v] of next) this.lines.set(k, v);
  }

  /** What is written on the carpet runs. Every tick. */
  private runRunes(): void {
    const refresh = this.tickCount % 10 === 0;
    for (const st of this.lines.values()) {
      if (!st.compiled || (st.pure && !refresh && st.result !== null)) continue;
      const key = `rune:${st.line.key}`;
      // A line runs as who wrote it (T37); in a multiplayer game, only the master's may write the bindings.
      const by = st.line.ids.map((id) => (this.ecs.get(id, 'rune') as RuneComp | undefined)?.by).find(Boolean);
      this.faultFlag = null;
      this.seedLua(key, 0);
      this.lockedLine = !this.isMaster(by);
      let r: string | null;
      try {
        r = by ? this.as(by, () => this.sandbox.runLine(st.line.key, this.lockedLine)) : this.sandbox.runLine(st.line.key, this.lockedLine);
      } finally {
        this.lockedLine = false;
      }
      if (this.faultFlag === key) {
        st.error = this.faults.get(key)?.message ?? 'errore';
      } else {
        this.faults.clear(key);
        st.result = r;
        st.error = null;
      }
    }
  }

  lineOfRune(id: Id): LineState | undefined {
    for (const st of this.lines.values()) if (st.line.ids.includes(id)) return st;
    return undefined;
  }

  private wandererTile(): { col: number; row: number } {
    const pc = this.wandererCarpet();
    return { col: Math.floor(pc.x), row: Math.floor(pc.y) };
  }

  private facingDelta(): [number, number] {
    switch (this.wandererComp()?.facing) {
      case 'left': return [-1, 0];
      case 'right': return [1, 0];
      case 'up': return [0, -1];
      default: return [0, 1];
    }
  }

  private inCircle(col: number, row: number): boolean {
    const { ox, oy } = this.offset();
    return Math.hypot(col + 0.5 - ox, row + 0.5 - oy) < this.config.circleRadius - 0.5;
  }

  /** E on a rune: the one under the wanderer or in front of them, or the rune `which` (a client of a session names it). */
  pickUpRune(which?: Id): boolean {
    const { col, row } = this.wandererTile();
    const [dx, dy] = this.facingDelta();
    const id = which !== undefined ? (this.ecs.has(which, 'rune') ? which : undefined) : (this.runeTiles.get(`${col},${row}`) ?? this.runeTiles.get(`${col + dx},${row + dy}`));
    if (id === undefined) return false;
    const rune: RuneComp = this.ecs.get(id, 'rune');
    // A rune is a thing: it goes into the rune pouch (or the slots), and onto the phrase being composed.
    if (!this.give(`rune:${rune.token}`, 1)) {
      this.message("Non hai più posto per altre rune.", 'warn');
      return true;
    }
    if (rune.origin) this.consumed.add(rune.origin);
    this.ecs.destroy(id);
    const hand = this.phrase();
    hand.tokens.push(rune.token);
    hand.sel = hand.tokens.length - 1;
    this.runesDirty = true;
    this.bus.emit('rune:picked', { token: rune.token });
    this.message(`Raccolta la runa «${rune.token}»`);
    return true;
  }

  /** Writes tokens on the carpet in front of the player, as one touching row. */
  inscribe(tokens: string[]): boolean {
    if (!tokens.length) {
      this.message('Non hai rune in mano.', 'warn');
      return false;
    }
    if (this.manyPlayers() && tokens.includes(COUNCIL_RUNE)) return this.councilRune();
    if (this.zone !== 'sim') {
      this.message("Qui non c'è tappeto su cui scrivere.", 'warn');
      return false;
    }
    const missing = this.missingRunes(tokens);
    if (missing) {
      this.message(`Non hai la runa «${missing}».`, 'warn');
      return false;
    }
    const width = tokens.length;
    const { col, row } = this.wandererTile();
    const facing = this.wandererComp()?.facing;
    const start = facing === 'left' ? { col: col - width, row } : facing === 'right' ? { col: col + 1, row } : { col, row: row + (facing === 'up' ? -1 : 1) };
    for (let i = 0; i < width; i++) {
      const c = start.col + i;
      if (this.runeTiles.has(`${c},${start.row}`) || !this.freeTile(c, start.row) || !this.inCircle(c, start.row)) {
        this.message("Non c'è spazio per scrivere qui.", 'warn');
        return false;
      }
    }
    let c = start.col;
    for (const token of tokens) {
      removeItem(this.inventory(), `rune:${token}`, 1);
      this.ecs.spawn({ rune: { token, col: c, row: start.row, source: 'player', by: this.wanderer().id } satisfies RuneComp });
      c += 1;
    }
    this.runesDirty = true;
    this.bus.emit('rune:inscribed', { tokens });
    this.message(`Hai inciso: ${tokens.join(' ')}`);
    return true;
  }

  /**
   * The master's rune (T37): spoken or written, it takes them to the Council's hall and is never spent.
   * The carpet lets them go until they walk back into the world. For anyone else it does not exist.
   */
  councilRune(): boolean {
    const hand = this.phrase();
    hand.tokens = hand.tokens.filter((t) => t !== COUNCIL_RUNE);
    hand.sel = Math.max(0, Math.min(hand.sel, hand.tokens.length - 1));
    const hall = this.corona.building('concilio');
    if (!this.isMaster() || !hall) {
      this.message('La runa resta muta.', 'warn');
      return false;
    }
    this.offCarpet.add(this.wandererEntity);
    Object.assign(this.wandererPos(), this.corona.entrance(hall));
    this.updateZone();
    this.bus.emit('studio:teleport', {});
    this.message(hall.name, 'good');
    return true;
  }

  /**
   * Runes the Council gives the wanderer who acts (T42f: the master asked the Referente): into the rune pouch, onto the
   * phrase. Returns those that fit.
   */
  grantRunes(tokens: string[]): string[] {
    const given: string[] = [];
    for (const t of askedRunes(tokens)) if (this.give(`rune:${t}`, 1)) given.push(t);
    if (!given.length) return given;
    const hand = this.phrase();
    hand.tokens.push(...given);
    hand.sel = hand.tokens.length - 1;
    this.message(`Il Concilio ti dà: ${given.map((t) => `«${t}»`).join(' ')}`, 'good');
    return given;
  }

  /** In a multiplayer game the master always carries the Council's rune, and nobody else does (T37). */
  private councilStock(): void {
    if (!this.manyPlayers()) return;
    const item = `rune:${COUNCIL_RUNE}`;
    for (const w of this.wanderersById.values())
      this.as(w.id, () => {
        const n = countItem(this.inventory(), item);
        if (this.isMaster(w.id)) {
          if (n < 1) this.give(item, 1);
        } else if (n) removeItem(this.inventory(), item, n);
      });
  }

  /** The first token of a phrase the player does not carry enough runes for, if any. */
  missingRunes(tokens: string[]): string | undefined {
    const need = new Map<string, number>();
    for (const t of tokens) need.set(t, (need.get(t) ?? 0) + 1);
    for (const [t, n] of need) if (countItem(this.inventory(), `rune:${t}`) < n) return t;
    return undefined;
  }

  /** Adds a carried rune to the phrase being composed (if there is one left that is not already in it). */
  composeRune(token: string): boolean {
    const hand = this.phrase();
    if (this.missingRunes([...hand.tokens, token])) {
      this.message(`Non hai altre rune «${token}».`, 'warn');
      return false;
    }
    hand.tokens.push(token);
    hand.sel = hand.tokens.length - 1;
    return true;
  }

  /** Takes a rune out of the phrase (it stays in the pouch). */
  uncompose(index: number): void {
    const hand = this.phrase();
    if (index < 0 || index >= hand.tokens.length) return;
    hand.tokens.splice(index, 1);
    hand.sel = Math.max(0, Math.min(hand.sel, hand.tokens.length - 1));
  }

  /** The phrase never uses runes the player no longer has (dropped, stored away, spent). */
  syncPhrase(): void {
    const hand = this.phrase();
    if (!hand?.tokens?.length) return;
    const left = new Map<string, number>();
    const keep: string[] = [];
    for (const t of hand.tokens) {
      if (!left.has(t)) left.set(t, countItem(this.inventory(), `rune:${t}`));
      if (left.get(t)! > 0) {
        keep.push(t);
        left.set(t, left.get(t)! - 1);
      }
    }
    if (keep.length !== hand.tokens.length) {
      hand.tokens = keep;
      hand.sel = Math.max(0, Math.min(hand.sel, keep.length - 1));
    }
  }

  inscribePhrase(): void {
    const hand = this.phrase();
    if (this.inscribe(hand.tokens)) {
      hand.tokens = [];
      hand.sel = 0;
    }
  }

  dropSelected(): void {
    const hand = this.phrase();
    const token = hand.tokens[hand.sel];
    if (token === undefined) {
      this.message('Non hai rune in mano.', 'warn');
      return;
    }
    if (this.inscribe([token])) {
      hand.tokens.splice(hand.sel, 1);
      hand.sel = Math.max(0, Math.min(hand.sel, hand.tokens.length - 1));
    }
  }

  select(delta: number, move = false): void {
    const hand = this.phrase();
    const n = hand.tokens.length;
    if (!n) return;
    const to = (hand.sel + delta + n) % n;
    if (move) [hand.tokens[hand.sel], hand.tokens[to]] = [hand.tokens[to], hand.tokens[hand.sel]];
    hand.sel = to;
  }

  /** Reorders the rune hand (drag and drop in the inventory). */
  moveRune(from: number, to: number): void {
    const t = this.phrase().tokens;
    if (from < 0 || from >= t.length || to < 0 || to >= t.length) return;
    const [tok] = t.splice(from, 1);
    t.splice(to, 0, tok);
    this.phrase().sel = to;
  }

  // --- Inventory, containers, crafting ---------------------------------------------------------

  private pickUpEntity(id: Id): boolean {
    const pk = this.ecs.get(id, 'pickup');
    if (!pk) return false;
    const info = this.itemInfo(pk.item);
    const added = pk.inv ? putSlot(this.inventory(), { item: pk.item, count: 1, inv: pk.inv }, info.spec) : this.give(pk.item, pk.count);
    if (!added) {
      this.message("L'inventario è pieno.", 'warn');
      return true;
    }
    pk.count -= added;
    if (pk.count <= 0) {
      const origin = this.ecs.get(id, 'origin')?.key;
      if (origin) this.consumed.add(origin);
      this.ecs.destroy(id);
    }
    this.bus.emit('item:picked', { item: pk.item });
    this.message(`Raccolto: ${info.name}${added > 1 ? ` ×${added}` : ''}`);
    this.hintRecipes(pk.item);
    return true;
  }

  useSlot(index: number): void {
    const slot = this.inventory().slots[index];
    if (!slot) return;
    const def = this.content.get(slot.item);
    if (def?.container) return void this.bus.emit('ui:bag', { slot: index });
    if (slot.item.startsWith('rune:')) return void this.composeRune(slot.item.slice(5));
    const custom = def?.module && this.sandbox.has(def.module, 'on_use') ? def.module : null;
    // A garment is put on or taken off (T290): what it is worn for is its own module's to say.
    if (!custom && !def?.effects && this.wornZone(slot.item)) return this.wearSlot(index);
    if (!custom && def?.equippable && !def.effects && !['light', 'clothing'].includes(def.category)) return this.equipSlot(index);
    const { value, failed } = this.runModule(custom ?? 'core.items', custom ? 'on_use' : 'use', this.wandererEntity, slot.item);
    // What the seed's `core.items` says of a thing it does not use (T489): what one does with it, in the world's words.
    const notSo = !custom && typeof value === 'string' && value.endsWith(USE_FALLBACK);
    if (!failed && typeof value === 'string' && value) this.message(notSo ? `${this.itemInfo(slot.item).name}: ${this.itemUseWords(slot.item).join(' ')}` : value);
    this.bus.emit('item:used', { item: slot.item });
  }

  equipSlot(index: number): void {
    const inv = this.inventory();
    const slot = inv.slots[index];
    if (!slot) {
      inv.equipped = null;
      return;
    }
    const info = this.itemInfo(slot.item);
    if (!info.spec.equippable) {
      this.message(`${info.name} non si può impugnare.`, 'warn');
      return;
    }
    inv.equipped = inv.equipped === index ? null : index;
    // What is held is not worn (T290): taken in hand, it comes off the body.
    if (inv.equipped === index && isWorn(inv, index)) takeOff(inv, index);
    // A thing of the world goes over the head (T292), and F puts it down.
    const held = isThing(slot.item) ? `Porti ${info.name} sopra la testa (F per posare davanti a te).` : `Impugni ${info.name}. F per usarlo su ciò che hai davanti.`;
    this.message(inv.equipped === null ? `Riponi ${info.name}.` : held);
  }

  /** The zone of the body a thing goes on (T290, ADR-0180), or undefined: its place, or the words of a garment without one. */
  wornZone(item: string): WornZone | undefined {
    if (isThing(item)) return undefined;
    const def = this.content.get(item);
    if (!def) return undefined;
    // Asked at every frame for what every figure wears: read once per definition (a pack read again makes new ones).
    let zone = this.wornZones.get(def);
    if (zone === undefined) this.wornZones.set(def, (zone = wornZoneOf(def) ?? null));
    return zone ?? undefined;
  }
  private wornZones = new WeakMap<object, WornZone | null>();

  /** What the wanderer acting now wears (T290): zone → the thing's id, only what holds (`wornSlots`). */
  outfit(): Partial<Record<WornZone, string>> {
    return wornItems(this.inventory(), (item) => this.wornZone(item));
  }

  /**
   * Puts on, or takes off, the thing of a slot (T290, ADR-0180): on its zone of the body, in place of what was there (which stays in
   * the inventory); worn already, it comes off. What is held in hand is let go of: one does not wear what one wields.
   */
  wearSlot(index: number): void {
    const inv = this.inventory();
    const slot = inv.slots[index];
    if (!slot) return;
    const info = this.itemInfo(slot.item);
    const zone = this.wornZone(slot.item);
    if (!zone) {
      this.message(`${info.name} non si indossa.`, 'warn');
      return;
    }
    keepWornMarks(inv, (item) => this.wornZone(item));
    if (inv.worn?.[zone] === index) {
      takeOff(inv, index);
      this.message(`Ti togli ${info.name}.`);
    } else {
      const before = inv.worn?.[zone];
      const was = before !== undefined ? inv.slots[before] : null;
      inv.worn = { ...inv.worn, [zone]: index };
      if (inv.equipped === index) inv.equipped = null;
      this.message(was ? `Ti togli ${this.itemInfo(was.item).name} e indossi ${info.name}.` : `Indossi ${info.name} ${ZONE_WORDS[zone]}.`);
    }
    this.bus.emit('item:worn', { item: slot.item, zone, worn: inv.worn?.[zone] === index });
    this.bus.emit('inventory:changed', {});
  }

  /** Hotbar keys 1–6: equip what can be held, use the rest. */
  hotbar(index: number): void {
    const slot = this.inventory().slots[index];
    if (!slot) return;
    if (this.itemInfo(slot.item).spec.equippable) this.equipSlot(index);
    else this.useSlot(index);
  }

  /** F: the held item acts on what is in front of you. */
  action(target?: Id): void {
    const item = equippedItem(this.inventory());
    if (!item) {
      this.message('Non impugni nulla (1–6 o inventario).', 'warn');
      return;
    }
    // A thing of the world carried goes down in front (T292).
    if (isThing(item)) return void this.placeCarried(this.inventory().equipped!);
    const pc = this.wandererCarpet();
    const [dx, dy] = this.facingDelta();
    const t = target ?? this.nearest(pc.x + dx * 0.9, pc.y + dy * 0.9, 1.1, undefined, [], this.feetNow()) ?? null;
    const def = this.content.get(item);
    if (def?.module && this.sandbox.has(def.module, 'on_action')) {
      const { value, failed } = this.runModule(def.module, 'on_action', this.wandererEntity, t, item);
      if (!failed && typeof value === 'string' && value) this.message(value);
    } else if (t !== null && def?.tags.includes('taglio') && this.hasTag(t, 'tagliabile')) {
      this.breakEntity(t);
      this.message(`Con ${def.name} abbatti ciò che hai davanti.`);
    } else this.message(`${this.itemInfo(item).name} non fa nulla così.`, 'warn');
    this.bus.emit('item:action', { item, target: t });
  }

  dropSlot(index: number, count?: number): void {
    if (this.zone !== 'sim') return;
    // A thing of the world goes down whole, in front, where the place lets it (T292); else it stays carried.
    if (isThing(this.inventory().slots[index]?.item)) return void this.placeCarried(index);
    const taken = takeFromSlot(this.inventory(), index, count);
    if (!taken) return;
    const pc = this.wandererCarpet();
    const [dx, dy] = this.facingDelta();
    const id = this.spawnItem(taken.item, pc.x + dx * 0.8, pc.y + dy * 0.8, taken.count);
    if (taken.inv && this.ecs.alive.has(id)) this.ecs.get(id, 'pickup').inv = taken.inv;
    this.syncPhrase();
    this.message(`Posi: ${this.itemInfo(taken.item).name}${taken.count > 1 ? ` ×${taken.count}` : ''}`);
  }

  // --- The furniture of the interiors as things of the world (T514, ADR-0272) ----------------------

  /**
   * The pieces of every furnished building of the world (T514): by building, what its pieces were made for (`fp`: its look, the pieces it
   * left out, its stage; `ver`: the forms then) and the thing of each piece, by key. A mirror has none: its pieces come from the world.
   */
  private fittings = new Map<Id, { fp: string; ver: number; pieces: Map<string, Id> }>();

  /** The body of a piece (T514): it stops nobody (the building's voxels do), as wide as the narrower side of its box, for who finds it by its middle. */
  private pieceBody(f: FittedComp, man?: Manifest): { r: number; solid: false; pushable: false; mass: number; friction: number } {
    return { r: Math.max(0.2, Math.min(0.6, Math.min(f.hx, f.hy))), solid: false, pushable: false, mass: man?.physics?.mass ?? 1, friction: man?.physics?.friction ?? 0.6 };
  }

  /**
   * The thing of a piece of a building's interior (T514, ADR-0272): of the module that wears its model (`pieceModule`: its actions, its
   * container, `takeable`), or, if none does, a thing with the menu of every thing; where the piece stands, on its storey; of the building's
   * place. Undefined when the building stands nowhere one can say.
   */
  private spawnPiece(sid: Id, f: Form, piece: PlacedPiece, key: string, origin: string): Id | undefined {
    const p = this.ecs.get(sid, 'pos');
    const sfc: FormComp | undefined = this.ecs.get(sid, 'form');
    const building = this.ecs.get(sid, 'origin')?.key;
    if (!p || !sfc || !f.result || typeof building !== 'string' || ![p.x, p.y, sfc.yaw].every(Number.isFinite)) return undefined;
    const stand = this.cellarHeight(sid, p) ?? this.groundAt(p.x, p.y);
    const at = pieceFrame(piece.box, f.result.grid, f.vpt, f.base, { x: p.x, y: p.y, yaw: sfc.yaw, stand });
    if (![at.x, at.y, at.z, at.top, at.hx, at.hy].every(Number.isFinite)) return undefined;
    const fitted: FittedComp = { of: building, key, model: piece.id, name: this.forms.info(piece.id)?.name ?? piece.id, yaw: sfc.yaw, hx: at.hx, hy: at.hy, z: at.z, top: at.top };
    const chunk: string | undefined = this.ecs.get(sid, 'chunk')?.key;
    const man = pieceModule([...this.modules.values()].map((m) => m.manifest), piece.id);
    const entry = man && this.modules.get(man.id);
    if (entry) return this.spawnModuleEntity(entry, at.x, at.y, chunk, origin, undefined, fitted);
    // No module wears it: a thing with the menu of every thing, and, if its name says it holds things, a container of the kernel's (the
    // world's common loot, what was left in it by its origin).
    const saved = this.savedContainers.get(origin);
    const box: Container | undefined = storeNamed(fitted.name) ? (saved ? { inv: clone(saved.inv), loot: '', filled: saved.filled } : { inv: newInventory(PIECE_STORE), loot: '', filled: false }) : undefined;
    return this.ecs.spawn({
      pos: { x: at.x, y: at.y, z: at.z },
      body: this.pieceBody(fitted),
      form: { model: piece.id, seed: PIECE_SEED, yaw: sfc.yaw } satisfies FormComp,
      fitted,
      origin: { key: origin },
      ...(box ? { container: box } : {}),
      ...(chunk ? { chunk: { key: chunk } } : {}),
    });
  }

  /** A piece's thing leaves the world (T514): what its container holds stays by its origin, as the save keeps it. */
  private dropPiece(id: Id): void {
    if (!this.ecs.alive.has(id)) return;
    const box: Container | undefined = this.ecs.get(id, 'container');
    const origin = this.ecs.get(id, 'origin')?.key;
    if (box?.filled && typeof origin === 'string') this.savedContainers.set(origin, { inv: clone(box.inv), filled: true });
    this.ecs.destroy(id);
  }

  /** A piece's thing that leaves the world for good (T514: taken, broken): the piece leaves its building at once. */
  private pieceGone(id: Id): void {
    if (!this.ecs.has(id, 'fitted')) return;
    for (const [sid, r] of this.fittings)
      for (const [key, pid] of r.pieces)
        if (pid === id) {
          r.pieces.delete(key);
          return this.takeOut(sid, key);
        }
  }

  /** A piece taken away from its building (T514): its voxels leave the building's instance, for who walks, who sees it and the save. */
  private takeOut(sid: Id, key: string): void {
    const fc: FormComp | undefined = this.ecs.get(sid, 'form');
    if (!fc || fc.out?.includes(key)) return;
    fc.out = outList([...(fc.out ?? []), key], Infinity);
    this.instanceFeet.delete(sid);
    this.npc.forgetWays();
    this.bus.emit('form:changed', { id: sid });
  }

  /**
   * The things of the pieces of the furnished buildings in the world (T514, ADR-0272), every tick, cheap: a building is looked at again only
   * when its look, its pieces left out or its stage changed, or a form got ready. A piece the world took away (taken, broken: its origin
   * `consumed`) leaves its building (`takeOut`); one whose thing is there stays as it is (its state, what its container holds); one that is
   * no longer in the building (another interior) leaves the world, what its container holds kept by its origin.
   */
  private syncFitted(): void {
    for (const [sid, r] of this.fittings) {
      if (this.ecs.alive.has(sid) && this.ecs.has(sid, 'structure')) continue;
      for (const id of r.pieces.values()) this.dropPiece(id);
      this.fittings.delete(sid);
    }
    for (const sid of this.ecs.query('structure', 'form', 'pos')) {
      const fc: FormComp = this.ecs.get(sid, 'form');
      const building = this.ecs.get(sid, 'origin')?.key;
      if (typeof building !== 'string') continue;
      let r = this.fittings.get(sid);
      // A piece whose thing is gone: taken away or broken, it leaves the building; gone otherwise (Lua), it comes back with its place.
      if (r) for (const [key, id] of [...r.pieces]) {
        if (this.ecs.alive.has(id)) continue;
        r.pieces.delete(key);
        if (this.consumed.has(pieceOrigin(building, key))) this.takeOut(sid, key);
      }
      const stage = this.ecs.get(sid, 'structure')?.stage;
      const fp = `${fc.model}#${fc.seed}#${fc.tint ?? ''}#${fc.stratum ?? ''}#${fc.out?.join(',') ?? ''}#${stage ?? ''}`;
      if (r && r.fp === fp && r.ver === this.forms.version) continue;
      const want = this.forms.get(fc.model, fc.seed, fc.tint, fc.stratum);
      // Its form on its way: what it has stays until it is here.
      if (want?.status === 'pending') continue;
      if (!r) this.fittings.set(sid, (r = { fp, ver: this.forms.version, pieces: new Map() }));
      r.fp = fp;
      r.ver = this.forms.version;
      // A building under way has no furniture yet; a form that failed, nor does it.
      const list: readonly PlacedPiece[] = want?.status === 'ready' && !(typeof stage === 'number' && stage < 1) ? (want.result?.furniture ?? []) : [];
      const keys = pieceKeys(list);
      const wanted = new Set<string>();
      list.forEach((piece, n) => {
        const key = keys[n];
        if (fc.out?.includes(key)) return;
        const origin = pieceOrigin(building, key);
        if (this.consumed.has(origin)) return this.takeOut(sid, key);
        wanted.add(key);
        const had = r!.pieces.get(key);
        if (had !== undefined && this.ecs.alive.has(had)) return;
        const id = this.spawnPiece(sid, want!, piece, key, origin);
        if (id !== undefined) r!.pieces.set(key, id);
      });
      for (const [key, id] of [...r.pieces]) {
        if (wanted.has(key)) continue;
        this.dropPiece(id);
        r.pieces.delete(key);
      }
    }
  }

  /**
   * The piece of an interior over a point of the world (T514), on the storey of feet `feet` high (`onFloor`): the thing whose box, turned
   * as its building, has the point; of two, the nearer middle. A mirror finds the pieces the world sent it, by what they are and where.
   */
  private pieceAt(x: number, y: number, feet?: number, slack = 0): Id | undefined {
    let best: Id | undefined, bestD = Infinity;
    for (const id of this.ecs.query('fitted', 'pos')) {
      const f: FittedComp = this.ecs.get(id, 'fitted');
      const p = this.ecs.get(id, 'pos');
      if (!f || !overPiece(f, p, x, y, slack) || (feet !== undefined && !this.onFloor(id, feet))) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) [best, bestD] = [id, d];
    }
    return best;
  }

  /** A piece of furniture standing in the world as a support (T291): its own form's floors; `moves` when nothing would stay on it. */
  private furnitureSupport(id: Id): { support: Support; x: number; y: number; yaw: number; floor: number; base: number; vpt: number; reach: number } | 'moves' | undefined {
    const body = this.ecs.get(id, 'body');
    if (!body?.solid || body.pushable) return 'moves';
    const fc: FormComp = this.ecs.get(id, 'form');
    const f = this.forms.ready(fc.model, fc.seed, fc.tint);
    const sp = this.ecs.get(id, 'pos');
    if (!f?.result || !sp || !Number.isFinite(sp.x) || !Number.isFinite(sp.y)) return undefined;
    const g = f.result.grid;
    return { support: { levels: this.groundOf(id, fc, f).levels, X: g.X, Y: g.Y, vpt: f.vpt, base: f.base }, x: sp.x, y: sp.y, yaw: fc.yaw, floor: this.groundAt(sp.x, sp.y), base: f.base, vpt: f.vpt, reach: f.reach };
  }

  /**
   * A piece of an interior as a support for what is put down on it (T514, ADR-0150): the floors of its building over its box alone, between
   * its bottom and its top (`pieceLevels`), in a frame whose middle is the piece's, turned as the building; heights of the building's grid.
   */
  private pieceSupport(id: Id): { support: Support; x: number; y: number; yaw: number; floor: number; base: number; vpt: number; reach: number } | undefined {
    const fu: FittedComp | undefined = this.ecs.get(id, 'fitted');
    const p = this.ecs.get(id, 'pos');
    if (!fu || !p) return undefined;
    for (const s of this.solidForms.get(`${Math.floor(p.x)},${Math.floor(p.y)}`) ?? []) {
      const list = s.form.result?.furniture;
      if (!list?.length || !this.ecs.has(s.id, 'structure')) continue;
      const fc: FormComp | undefined = this.ecs.get(s.id, 'form');
      const keys = pieceKeys(list);
      const n = list.findIndex((q, i) => q.id === fu.model && !fc?.out?.includes(keys[i]) && Math.abs(this.standOf(s) + (q.box[2] - s.form.base) / s.form.vpt - fu.z) < 1e-3 && overPiece(fu, p, ...this.boxMiddle(s, q.box)));
      if (n < 0) continue;
      const box = list[n].box;
      const W = box[3] - box[0] + 1, H = box[4] - box[1] + 1;
      const support: Support = { levels: pieceLevels(s.levels, s.form.result!.grid.X, box), X: W, Y: H, vpt: s.form.vpt, base: box[2], top: box[5] + 1 };
      return { support, x: p.x, y: p.y, yaw: s.yaw, floor: this.standOf(s), base: s.form.base, vpt: s.form.vpt, reach: Math.hypot(W, H) / 2 / s.form.vpt };
    }
    return undefined;
  }

  /** The middle of a box of a solid's grid in the world (T514). */
  private boxMiddle(s: SolidForm, box: readonly number[]): [number, number] {
    const g = s.form.result!.grid;
    const lx = ((box[0] + box[3] + 1) / 2 - g.X / 2) / s.form.vpt, lz = ((box[1] + box[4] + 1) / 2 - g.Y / 2) / s.form.vpt;
    const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
    return [s.x + lx * c + lz * sn, s.y - lx * sn + lz * c];
  }

  // --- Putting things down on furniture (T291, ADR-0150) ------------------------------------------

  /** A piece of furniture (T291): a thing of the world whose model is of the class `mobile` (a chest, a table, a bed, a barrel), not someone. */
  private isFurniture(id: Id): boolean {
    // A piece of an interior (T514) is furniture of the library, whatever module wears it (or none).
    if (this.ecs.has(id, 'fitted')) return true;
    const fc: FormComp | undefined = this.ecs.get(id, 'form');
    const m = this.modules.get(this.ecs.get(id, 'module')?.id)?.manifest;
    return !!fc && !!m && !m.persona && !this.ecs.has(id, 'structure') && this.forms.classOf(fc.model).id === 'furniture';
  }

  /** Whether the menu of a thing offers to put down on it what is held (T291): something with a body that is not someone nor a building, or what lies on furniture. */
  private offersPlace(id: Id): boolean {
    if (this.ecs.has(id, 'placed') || this.ecs.has(id, 'fitted')) return true;
    const m = this.modules.get(this.ecs.get(id, 'module')?.id)?.manifest;
    return !!m && !m.persona && this.ecs.has(id, 'form') && this.ecs.has(id, 'body') && !this.ecs.has(id, 'structure') && !this.ecs.has(id, 'pickup');
  }

  /** The furniture a thing lying on furniture lies on (T291): the solid thing under it with a shelf at its height, while it is there. */
  supportOf(id: Id): Id | undefined {
    const p = this.ecs.get(id, 'pos');
    const placed = this.ecs.get(id, 'placed');
    if (!p || !placed || !Number.isFinite(placed.z) || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return undefined;
    for (const s of this.solidForms.get(`${Math.floor(p.x)},${Math.floor(p.y)}`) ?? []) {
      if (s.id === id || !this.isFurniture(s.id)) continue;
      if (this.restsOn(s, p.x, p.y, placed.z)) return s.id;
    }
    // On a piece of an interior (T514): the piece whose box is under it, between its bottom and its top, on a floor of its building.
    const building = (this.solidForms.get(`${Math.floor(p.x)},${Math.floor(p.y)}`) ?? []).find((s) => this.ecs.has(s.id, 'structure') && this.restsOn(s, p.x, p.y, placed.z));
    if (!building) return undefined;
    for (const piece of this.ecs.query('fitted', 'pos')) {
      const fu: FittedComp = this.ecs.get(piece, 'fitted');
      if (fu && placed.z > fu.z + 1e-6 && placed.z <= fu.top + 0.05 && overPiece(fu, this.ecs.get(piece, 'pos'), p.x, p.y)) return piece;
    }
    return undefined;
  }

  /** Whether a point of the simulation at height z (tiles) is on a floor of a solid model: a shelf, its top. */
  private restsOn(s: SolidForm, x: number, y: number, z: number): boolean {
    const [lx, lz] = toLocal(x - s.x, y - s.y, s.yaw);
    const g = s.form.result!.grid;
    const vx = Math.floor(lx * s.form.vpt + g.X / 2), vy = Math.floor(lz * s.form.vpt + g.Y / 2);
    if (vx < 0 || vy < 0 || vx >= g.X || vy >= g.Y) return false;
    const i = vx + vy * g.X;
    const h = this.levelIn(s, z);
    for (let l = s.levels.start[i]; l < s.levels.start[i + 1]; l++) if (Math.abs(s.levels.z[l] - h) < 0.5) return true;
    return false;
  }

  /** The shape of an item on a shelf (T291): its model's, or a small block while its model is not there. */
  private shapeOfItem(item: string, fc?: FormComp): ItemShape {
    const look = fc ?? this.itemLook(item);
    const f = this.forms.ready(look.model, look.seed, look.tint);
    return (f?.result && itemShape(f.result.grid, f.result.palette, f.vpt)) || blockShape();
  }

  /** Who stands somewhere now (T291): every wanderer in the world and every figure, with the height of their feet (none on the ground). */
  private standing(): Array<{ x: number; y: number; z?: number; r: number }> {
    const out: Array<{ x: number; y: number; z?: number; r: number }> = [];
    for (const w of this.wanderersById.keys()) {
      if (!this.inWorld(w)) continue;
      this.as(w, () => {
        const c = this.wandererCarpet();
        out.push({ x: c.x, y: c.y, z: this.wandererPos().z, r: Number(this.ecs.get(this.wandererEntity, 'body')?.r) || 0.3 });
      });
    }
    for (const id of this.ecs.query('pos', 'body')) {
      if (this.ecs.has(id, 'player') || this.ecs.has(id, 'pickup') || !(this.ecs.has(id, 'mind') || this.ecs.has(id, 'wander') || this.ecs.has(id, 'identity'))) continue;
      const p = this.ecs.get(id, 'pos');
      out.push({ x: p.x, y: p.y, z: p.z, r: Number(this.ecs.get(id, 'body').r) || 0.3 });
    }
    return out;
  }

  /**
   * Puts what the wanderer holds onto a piece of furniture (T291): `target` is the furniture, or something lying on it (then the same
   * furniture). Where it goes the shapes of both decide (`findSpot`); it leaves the hand and lies there, at the shelf's height, for every
   * wanderer, until someone takes it; the save keeps it. False, with a sentence of the world, when it does not go.
   */
  async placeOn(target: Id): Promise<string | false> {
    const who = this.wanderer().id;
    // The shapes of what is put down and of where, the first time they are seen: a program runs in a worker, or in a promise.
    const held = equippedItem(this.inventory());
    const look = held ? this.itemLook(held) : undefined;
    const under = this.ecs.has(target, 'placed') ? this.supportOf(target) : target;
    // A piece of an interior (T514) is its building's floors, whose form is there: its own model is not waited for.
    const fc: FormComp | undefined = under !== undefined && this.ecs.alive.has(under) && !this.ecs.has(under, 'fitted') ? this.ecs.get(under, 'form') : undefined;
    const waits: Array<Promise<unknown>> = [];
    if (look && !this.forms.ready(look.model, look.seed, look.tint)) waits.push(this.forms.wait(look.model, look.seed, look.tint));
    if (fc && !this.forms.ready(fc.model, fc.seed, fc.tint)) waits.push(this.forms.wait(fc.model, fc.seed, fc.tint));
    if (waits.length) {
      await Promise.all(waits);
      // Who asked may have gone meanwhile: nobody does it in their place.
      if (!this.wanderersById.has(who)) return false;
    }
    return this.as(who, () => this.putOn(target));
  }

  private putOn(target: Id): string | false {
    const refuse = (text: string): false => (this.message(text, 'warn'), false);
    const inv = this.inventory();
    const at = inv.equipped;
    const held = at !== null ? inv.slots[at] : null;
    if (at === null || !held) return refuse('Non impugni nulla da posare (1–6 o inventario).');
    if (this.zone !== 'sim' || !this.ecs.alive.has(target)) return false;
    const what = this.itemInfo(held.item).name;
    // A thing of the world carried goes down on the ground, as itself (T292), never on a shelf as a thing lying there.
    if (isThing(held.item)) return refuse(putRefusal('taken', what));
    const id = this.ecs.has(target, 'placed') ? this.supportOf(target) : target;
    if (id === undefined) return refuse(`${this.nameOf(target)} non sta su un mobile.`);
    const name = this.nameOf(id);
    if (!this.isFurniture(id)) return refuse(`${name} non è un mobile: lì sopra non si posa niente.`);
    const frame = this.ecs.has(id, 'fitted') ? this.pieceSupport(id) : this.furnitureSupport(id);
    if (frame === 'moves') return refuse(`${name} si muove: lì sopra non resterebbe fermo niente.`);
    if (!frame) return refuse(`${name} non ha un piano dove stia ${what}.`);
    const { support, vpt, base } = frame;
    const sp = { x: frame.x, y: frame.y };
    // Heights of the world (tiles) as heights of its grid (voxels), points of the world in its own frame.
    const floor = frame.floor;
    const toShelf = (z: number) => (z - floor) * vpt + base;
    const local = (x: number, y: number) => toLocal(x - sp.x, y - sp.y, frame.yaw);
    const things = new Map<number, Set<number>>();
    const bodies = new Map<number, Set<number>>();
    const take = (to: Map<number, Set<number>>, h: number, cells: number[]) => {
      if (!cells.length) return;
      let s = to.get(h);
      if (!s) to.set(h, (s = new Set()));
      for (const c of cells) s.add(c);
    };
    // What lies there already takes the rectangle of its footprint; who stands there, the disc of their body.
    const near = frame.reach + 1;
    for (const other of this.ecs.query('placed', 'pickup', 'pos')) {
      const p = this.ecs.get(other, 'pos');
      const z = this.ecs.get(other, 'placed').z;
      if (!(Math.hypot(p.x - sp.x, p.y - sp.y) <= near) || !Number.isFinite(z)) continue;
      const ofc: FormComp | undefined = this.ecs.get(other, 'form');
      const [lx, ly] = local(p.x, p.y);
      take(things, Math.round(toShelf(z)), cellsOf(support, this.shapeOfItem(this.ecs.get(other, 'pickup').item, ofc), lx, ly, turnsBetween(ofc?.yaw ?? 0, frame.yaw)));
    }
    for (const b of this.standing()) {
      if (b.z === undefined || !Number.isFinite(b.z) || !(Math.hypot(b.x - sp.x, b.y - sp.y) <= near)) continue;
      const [lx, ly] = local(b.x, b.y);
      take(bodies, Math.round(toShelf(b.z)), discCells(support, lx, ly, b.r));
    }
    const wc = this.wandererCarpet();
    const feet = this.floorAt(wc.x, wc.y, this.wandererPos().z);
    const [fx, fy] = local(wc.x, wc.y);
    const r = findSpot(support, this.shapeOfItem(held.item), { things, bodies, from: { x: fx, y: fy }, reach: PLACE_REACH, top: toShelf(feet + PLACE_UP), bottom: toShelf(feet - PLACE_DOWN) });
    if ('fail' in r) return refuse(placeRefusal(r.fail, name, what));
    const taken = takeFromSlot(inv, at, 1)!;
    const c = Math.cos(frame.yaw), s = Math.sin(frame.yaw);
    const z = floor + (r.spot.h - base) / vpt;
    const item = this.spawnItem(taken.item, sp.x + r.spot.x * c + r.spot.y * s, sp.y - r.spot.x * s + r.spot.y * c, 1);
    const turn = frame.yaw + (r.spot.turns * Math.PI) / 2;
    this.ecs.get(item, 'form').yaw = ((turn % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    this.ecs.set(item, 'placed', { z });
    this.ecs.get(item, 'pos').z = z;
    if (taken.inv) this.ecs.get(item, 'pickup').inv = taken.inv;
    this.syncPhrase();
    this.bus.emit('item:placed', { item: taken.item, on: id });
    const said = `Posi ${what} su ${name}.`;
    this.message(said);
    return said;
  }

  // --- Taking things of the world and putting them down elsewhere (T292, ADR-0168) -----------------------------------------------

  /** The things moved from where their place made them (T292), by origin: where they stand; the save keeps them (`moved`). */
  private moved = new Map<string, MovedRecord>();
  /** The decks of the vehicles (T439), made with the solids: who stands on one goes with it. */
  private decks: Deck[] = [];
  /** The vehicles of a save whose module is not here, or not a vehicle any more (T439): they wait in it, nothing comes into the world. */
  private waitingVehicles: VehicleRecord[] = [];
  /**
   * The vehicles a place's plan put at their berth (T487) and nobody has moved yet: of their place until then (they leave the world with it,
   * are not saved, come back with it), so a harbour has its barge without filling the vehicles a world keeps. Moved, they are of no place.
   */
  private berths = new Map<Id, { key: string; origin: string; x: number; y: number; heading: number }>();
  /** The points of each hull (T439), by form. */
  private hulls = new WeakMap<Form, Float64Array>();
  /** When each wanderer was last pushed aside by a hull (T442): said again only after a while. */
  private pushSaid = new Map<string, number>();
  /** When each vehicle last pressed against what stops it (T439): the bump is said again only after a while. */
  private bumpSaid = new Map<Id, number>();

  /** The manifest of a thing one can take (T292): an entity of a module that says `takeable`, not someone, not a building, not an item. */
  private takeableOf(id: Id): Manifest | undefined {
    if (!this.ecs.alive.has(id) || ['structure', 'pickup', 'player', 'remote', 'identity', 'mind', 'rune', 'carpet'].some((c) => this.ecs.has(id, c))) return undefined;
    const m = this.modules.get(this.ecs.get(id, 'module')?.id)?.manifest;
    return m && m.kind === 'entity' && m.takeable === true && !m.persona ? m : undefined;
  }

  /** A container as its first opening fills it: taking a thing fills it the same way (T292), to know whether it is empty. */
  private fillContainer(id: Id): Container | undefined {
    const box = this.container(id);
    if (!box) return undefined;
    if (!box.filled) {
      box.filled = true;
      const origin = this.ecs.get(id, 'origin')?.key ?? `e${id}`;
      const rng = new Rng(hash32(this.config.seed, hashStr(origin), 7));
      for (const l of this.content.roll(box.loot, rng, [...this.wanted])) addItem(box.inv, l.item, l.count, this.itemSpec(l.item));
    }
    return box;
  }

  /** Why the wanderer acting does not take a thing now, or undefined (T292). A container never opened is filled as opening it would. */
  private takeFailure(id: Id): TakeFailure | undefined {
    if (this.zone !== 'sim') return 'nowhere';
    const p = this.ecs.get(id, 'pos');
    const c = this.wandererCarpet();
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || Math.hypot(p.x - c.x, p.y - c.y) > TAKE_REACH || this.acrossTheSurface(id)) return 'far';
    // Emptied first, so that no bag goes inside a bag: a chest with something in it, a thing that carries things.
    if (this.ecs.has(id, 'container') && this.fillContainer(id)!.inv.slots.some(Boolean)) return 'full';
    const own: Inventory | undefined = this.ecs.get(id, 'inventory');
    if (own?.slots?.some(Boolean)) return 'full';
    if (this.ecs.query('placed', 'pickup').some((o) => this.supportOf(o) === id)) return 'on-top';
    if (this.standsOn(id)) return 'someone';
    if (!this.inventory().slots.includes(null)) return 'no-room';
    return undefined;
  }

  /** Whether someone stands on a solid thing (on its top, on its shelf): a wanderer or a figure whose feet are on a floor of its form. */
  private standsOn(id: Id): boolean {
    const p = this.ecs.get(id, 'pos');
    // On a piece of an interior (T514): someone whose feet are over its box, above its bottom and not over its top.
    const fu: FittedComp | undefined = this.ecs.get(id, 'fitted');
    if (fu) return this.standing().some((b) => b.z !== undefined && Number.isFinite(b.z) && b.z > fu.z + 0.1 && b.z <= fu.top + 0.1 && overPiece(fu, p, b.x, b.y, b.r));
    const s = (this.solidForms.get(`${Math.floor(p.x)},${Math.floor(p.y)}`) ?? []).find((x) => x.id === id);
    if (!s) return false;
    return this.standing().some((b) => b.z !== undefined && Number.isFinite(b.z) && b.z > this.groundAt(b.x, b.y) + 1e-6 && Math.hypot(b.x - s.x, b.y - s.y) <= s.form.reach + b.r && this.restsOn(s, b.x, b.y, b.z));
  }

  /** An origin for a thing that has none (made by code, left by something broken): the one its look was seeded with, made unique. */
  private freshOrigin(module: string, p: { x: number; y: number }): string {
    const base = `${module}@${p.x.toFixed(2)},${p.y.toFixed(2)}`;
    const used = (o: string) => this.consumed.has(o) || this.moved.has(o) || this.ecs.query('origin').some((e) => this.ecs.get(e, 'origin').key === o);
    let o = base;
    for (let i = 2; used(o); i++) o = `${base}#${i}`;
    return o;
  }

  /**
   * Takes a thing of the world (T292): it leaves the world and is the item `thing:<module>` in the first free slot, in hand, with who
   * it is (its origin, the seed of its look) and its state (its components that are not the kernel's). The place it was born in no
   * longer makes it (`consumed`); its container stays as it was left, empty; the actions done on its model stay. False, with a
   * sentence of the world, when it is not taken: it is not a thing one takes, something is in it or on it, someone stands on it, no room.
   */
  takeThing(id: Id): string | false {
    const refuse = (text: string): false => (this.message(text, 'warn'), false);
    if (!this.ecs.alive.has(id)) return false;
    const name = this.nameOf(id);
    const m = this.takeableOf(id);
    if (!m) return refuse(takeRefusal('fixed', name));
    const why = this.takeFailure(id);
    if (why) return refuse(takeRefusal(why, name));
    const p = this.ecs.get(id, 'pos');
    const fc: FormComp | undefined = this.ecs.get(id, 'form');
    const origin: string = this.ecs.get(id, 'origin')?.key ?? this.freshOrigin(m.id, p);
    const parts = readParts(this.ecs.componentsOf(id));
    const box: Container | undefined = this.ecs.get(id, 'container');
    if (box) this.savedContainers.set(origin, { inv: clone(box.inv), filled: true });
    if (fc?.done?.length) this.savedForms.set(origin, [...fc.done]);
    this.consumed.add(origin);
    this.moved.delete(origin);
    const inv = this.inventory();
    const at = inv.slots.indexOf(null);
    const item = thingItem(m.id);
    inv.slots[at] = { item, count: 1, thing: { origin, ...(fc && Number.isInteger(fc.seed) ? { seed: fc.seed } : {}), ...(parts ? { parts } : {}) } };
    inv.equipped = at;
    // A piece of an interior (T514) leaves its building's voxels too.
    this.pieceGone(id);
    this.ecs.destroy(id);
    this.instanceFeet.delete(id);
    this.rebuildSolids();
    this.npc.forgetWays();
    this.bus.emit('item:picked', { item });
    this.bus.emit('inventory:changed', {});
    const said = `Prendi ${name}.`;
    this.message(said);
    return said;
  }

  /** The tile in front of the wanderer acting where a thing they carry goes down: a little more than a tile ahead (T292). */
  private tileInFront(): { col: number; row: number } {
    const c = this.wandererCarpet();
    const [dx, dy] = this.facingDelta();
    return { col: Math.floor(c.x + dx * PUT_AHEAD), row: Math.floor(c.y + dy * PUT_AHEAD) };
  }

  /**
   * Puts down a thing carried (T292): `slot` holds it, `at` is the tile (none: the one in front). Its form first, as a program runs in
   * a worker or a promise; then `putCarried` decides, at once. It stays in hand when it does not go, with a sentence of the world.
   */
  async placeCarried(slot: number, at?: { col: number; row: number }): Promise<string | false> {
    const who = this.wanderer().id;
    const s = this.inventory().slots[slot];
    const module = thingModule(s?.item);
    const man = module !== undefined ? this.modules.get(module)?.manifest : undefined;
    if (man) {
      const fc = this.formFor(man, thingOf(s)?.origin ?? thingItem(man.id));
      if (!this.forms.ready(fc.model, fc.seed, fc.tint)) {
        await this.forms.wait(fc.model, fc.seed, fc.tint);
        // Who asked may have gone meanwhile: nobody does it in their place.
        if (!this.wanderersById.has(who)) return false;
      }
    }
    return this.as(who, () => this.putCarried(slot, at));
  }

  private putCarried(slot: number, at?: { col: number; row: number }): string | false {
    const inv = this.inventory();
    const s = inv.slots[slot];
    const module = thingModule(s?.item);
    const name = s ? this.itemInfo(s.item).name : '';
    const refuse = (why: PutFailure): false => (this.message(putRefusal(why, name), 'warn'), false);
    if (!s || module === undefined) return refuse('nothing');
    const entry = this.modules.get(module);
    // Its module gone, or no longer a thing of the world: it stays carried, nothing is lost.
    if (!entry || entry.manifest.kind !== 'entity' || entry.manifest.persona || this.zone !== 'sim') return refuse('nowhere');
    const c = this.wandererCarpet();
    // Down on the ground storey: a thing goes where the feet stand, not onto the floor above or a roof.
    const feet = this.wandererPos().z;
    if (typeof feet === 'number' && Number.isFinite(feet) && feet - this.groundAt(c.x, c.y) > 0.2) return refuse('down');
    const tile = at ?? this.tileInFront();
    if (![tile.col, tile.row].every(Number.isInteger)) return refuse('nowhere');
    const x = tile.col + 0.5, y = tile.row + 0.5;
    if (Math.hypot(x - c.x, y - c.y) > PUT_REACH) return refuse('far');
    const thing = thingOf(s);
    const origin = thing?.origin ?? this.freshOrigin(module, { x, y });
    const yaw = facingYaw(c.x - x, c.y - y);
    const fc: FormComp = { ...this.formFor(entry.manifest, origin), yaw };
    // It looks as it did when it was taken (T514: a piece of an interior has the seed it had in its building).
    const seed = this.carriedSeed(fc, thing?.seed);
    if (seed !== undefined) fc.seed = seed;
    const done = this.savedForms.get(origin);
    if (done?.length) fc.done = [...done];
    const why = this.spotFailure(entry.manifest, fc, x, y);
    if (why) return refuse(why);
    // It goes: out of the hand, into the world as itself, where it was put; the save keeps it there.
    takeFromSlot(inv, slot);
    const id = this.spawnModuleEntity(entry, x, y, undefined, origin, thing?.parts);
    this.ecs.get(id, 'form').yaw = yaw;
    if (seed !== undefined) this.ecs.get(id, 'form').seed = seed;
    this.consumed.add(origin);
    this.moved.set(origin, { module, origin, x, y, yaw, ...(seed !== undefined ? { seed } : {}), ...(thing?.parts ? { parts: thing.parts } : {}) });
    this.rebuildSolids();
    this.npc.forgetWays();
    this.bus.emit('item:placed', { item: s.item });
    this.bus.emit('inventory:changed', {});
    const said = `Posi ${name}.`;
    this.message(said);
    return said;
  }

  /**
   * Why a thing of the world does not go down at (x, y) as `fc` (T292), or undefined. Rule 10: the ground holds it, nothing is there
   * (terrain, a model, someone, something lying, a rune), and, if it is solid, it is not in front of a door and the place stays whole:
   * every tile a body walked to from another, around it, it still walks to (ADR-0064).
   */
  private spotFailure(man: Manifest, fc: FormComp, x: number, y: number): PutFailure | undefined {
    const f = this.forms.ready(fc.model, fc.seed, fc.tint);
    const solid = !!man.physics?.solid && !man.physics?.pushable;
    // Where it stands: the middle of every column of its model seen from above (its tile, without a model), and how tall it is.
    const shape = f?.result ? itemShape(f.result.grid, f.result.palette, f.vpt) : undefined;
    const points: Array<{ x: number; y: number }> = [];
    let height = 1;
    if (f?.result && shape) {
      const g = f.result.grid;
      const cos = Math.cos(fc.yaw), sin = Math.sin(fc.yaw);
      for (let vy = 0; vy < g.Y; vy++)
        for (let vx = 0; vx < g.X; vx++) {
          if (!shape.mask[vx + vy * g.X]) continue;
          const lx = (vx + 0.5 - g.X / 2) / f.vpt, ly = (vy + 0.5 - g.Y / 2) / f.vpt;
          points.push({ x: x + lx * cos + ly * sin, y: y - lx * sin + ly * cos });
        }
      height = Math.max(0.1, (shape.height - f.base) / f.vpt);
    } else points.push({ x, y });
    const ground = this.groundAt(x, y);
    const tiles = new Map<string, [number, number]>();
    for (const p of points) {
      const col = Math.floor(p.x), row = Math.floor(p.y);
      const key = `${col},${row}`;
      if (!tiles.has(key)) {
        tiles.set(key, [col, row]);
        const code = this.tileAt(col, row);
        if (code === undefined || this.chunkAt(col, row)?.stage !== 'planned') return 'nowhere';
        const def = this.palette[code];
        // Water does not hold it up; a wall, a rock, a wood leave it no room.
        if (def?.solid) return def.layer === 'liquid' ? 'ground' : 'taken';
        if (def?.layer === 'door') return 'door';
        if (this.solidTiles.has(key)) return 'taken';
        if (this.runeTiles.has(key)) return 'rune';
      }
      if (this.formFills(p.x, p.y, ground, height)) return 'taken';
    }
    // Who and what is there now: the wanderer acting, the others, the figures, what lies on the ground, what moves.
    const half = f ? 0.5 / f.vpt : 0.5;
    const covers = (bx: number, by: number, r: number) => points.some((p) => Math.abs(p.x - bx) < r + half && Math.abs(p.y - by) < r + half);
    const me = this.wanderer().id;
    for (const w of this.wanderersById.keys()) {
      if (!this.inWorld(w)) continue;
      const b = this.as(w, () => ({ c: this.wandererCarpet(), z: this.wandererPos().z, r: Number(this.ecs.get(this.wandererEntity, 'body')?.r) || 0.3 }));
      if (typeof b.z === 'number' && Number.isFinite(b.z) && b.z >= ground + height) continue;
      if (covers(b.c.x, b.c.y, b.r)) return w === me ? 'you' : 'someone';
    }
    for (const id of this.ecs.query('pos', 'body')) {
      if (this.ecs.has(id, 'player') || this.ecs.has(id, 'remote')) continue;
      const p = this.ecs.get(id, 'pos');
      const b = this.ecs.get(id, 'body');
      if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y) || Math.hypot(p.x - x, p.y - y) > (f?.reach ?? 1) + 1.5) continue;
      if (typeof p.z === 'number' && Number.isFinite(p.z) && p.z >= ground + height) continue;
      const figure = this.ecs.has(id, 'mind') || this.ecs.has(id, 'wander') || this.ecs.has(id, 'identity');
      if (this.ecs.has(id, 'pickup')) {
        if (covers(p.x, p.y, 0.15)) return 'lying';
      } else if (figure) {
        if (covers(p.x, p.y, Number(b?.r) || 0.3)) return 'someone';
      } else if (!b?.solid && covers(p.x, p.y, Number(b?.r) || 0.3)) return 'taken';
    }
    if (!solid) return undefined;
    for (const [col, row] of tiles.values()) for (const [dc, dr] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.isDoor(col + dc, row + dr)) return 'door';
    return this.wouldSplit(f?.result ? { ...fc, f } : undefined, x, y) ? 'split' : undefined;
  }

  /** Whether a model of the world fills a point of the simulation from a step above the ground at `ground` to `height` over it (tiles). */
  private formFills(x: number, y: number, ground: number, height: number): boolean {
    for (const s of this.solidForms.get(`${Math.floor(x)},${Math.floor(y)}`) ?? []) {
      const [lx, lz] = toLocal(x - s.x, y - s.y, s.yaw);
      const g = s.form.result!.grid;
      const vx = Math.floor(lx * s.form.vpt + g.X / 2), vy = Math.floor(lz * s.form.vpt + g.Y / 2);
      if (vx < 0 || vy < 0 || vx >= g.X || vy >= g.Y) continue;
      const i = vx + vy * g.X;
      // Over a cellar there is no ground to stand on.
      if (s.hole?.[i]) return true;
      // The thing's heights in the model's voxels: it stands on the ground under its middle, the model on the ground under its own.
      const at = (z: number) => (z - this.standOf(s)) * s.form.vpt + s.form.base;
      const lo = at(ground) + stepOf(s.form.vpt), hi = at(ground + height);
      for (let l = s.levels.start[i]; l < s.levels.start[i + 1]; l++) if (s.levels.base[l] < hi && s.levels.z[l] > lo) return true;
    }
    return false;
  }

  /** Whether a tile is a door: of the terrain, or of a lot of its place. */
  private isDoor(col: number, row: number): boolean {
    const code = this.tileAt(col, row);
    if (code && this.palette[code]?.layer === 'door') return true;
    const ch = this.chunkAt(col, row);
    if (!ch) return false;
    const S = this.config.chunkSize;
    const t = (row - ch.cy * S) * S + (col - ch.cx * S);
    return ch.lots.some((b) => b.doors.includes(t));
  }

  /**
   * Whether a body of half-size r steps from the middle of a tile to the middle of the next (both passable), as a walk sees it: the
   * tiles say it all where no model stands; else free halfway and at the end, from the floor under the start (the boxes of the three
   * points cover the way, so an edge or a rise anywhere on it is in one of them).
   */
  private stepsBetween(c: number, r: number, nc: number, nr: number, body: number): boolean {
    // Where no model stands the tiles and the rise of the ground between them say it (T474).
    if (!this.solidForms.has(`${c},${r}`) && !this.solidForms.has(`${nc},${nr}`)) return !this.riseOnStep(c, r, nc, nr);
    const x0 = c + 0.5, y0 = r + 0.5;
    let z = this.floorAt(x0, y0);
    for (const t of [0.5, 1]) {
      const x = x0 + (nc - c) * t, y = y0 + (nr - r) * t;
      if (!this.free(x, y, body, z)) return false;
      z = this.floorAt(x, y, z);
    }
    return true;
  }

  /**
   * Whether a solid thing standing at (x, y) splits the place around it (rule 10, ADR-0064): the groups of tiles a body walks
   * between in `MOVE_AREA` tiles each way, before and with the thing there (its model in the index of solids for a moment, or its
   * tile while it has none). Only around it the tiles are walked again; elsewhere the first answer stands.
   */
  private wouldSplit(thing: (FormComp & { f: Form }) | undefined, x: number, y: number): boolean {
    const col = Math.floor(x), row = Math.floor(y);
    const area: TileArea = { col: col - MOVE_AREA, row: row - MOVE_AREA, cols: 2 * MOVE_AREA + 1, rows: 2 * MOVE_AREA + 1 };
    const memo = <K>(m: Map<K, boolean>, k: K, fn: () => boolean) => {
      let v = m.get(k);
      if (v === undefined) m.set(k, (v = fn()));
      return v;
    };
    const passes = new Map<string, boolean>(), steps = new Map<string, boolean>();
    const passable = (c: number, r: number) => this.tileAt(c, r) !== undefined && this.free(c + 0.5, r + 0.5, MOVE_BODY);
    const before: Walk = {
      passable: (c, r) => memo(passes, `${c},${r}`, () => passable(c, r)),
      step: (c, r, nc, nr) => memo(steps, `${c},${r},${nc},${nr}`, () => this.stepsBetween(c, r, nc, nr, MOVE_BODY)),
    };
    const a = walkGroups(area, before);
    const reach = thing ? thing.f.reach : 0;
    const c0 = Math.floor(x - reach), c1 = Math.floor(x + reach), r0 = Math.floor(y - reach), r1 = Math.floor(y + reach);
    return this.withSolid(thing, x, y, () => {
      const near = (c: number, r: number) => c >= c0 - 1 && c <= c1 + 1 && r >= r0 - 1 && r <= r1 + 1;
      const after: Walk = {
        passable: (c, r) => (near(c, r) ? passable(c, r) : before.passable(c, r)),
        step: (c, r, nc, nr) => (near(c, r) || near(nc, nr) ? this.stepsBetween(c, r, nc, nr, MOVE_BODY) : before.step(c, r, nc, nr)),
      };
      return splitBetween(a, walkGroups(area, after));
    });
  }

  /**
   * Runs `fn` with a solid thing standing at (x, y) for a moment (ADR-0168, T513): its model in the index of solids, in every tile its collision
   * may reach, or its tile while it has none; taken away after, whatever `fn` does.
   */
  private withSolid<T>(thing: (FormComp & { f: Form }) | undefined, x: number, y: number, fn: () => T): T {
    const col = Math.floor(x), row = Math.floor(y);
    const reach = thing ? thing.f.reach : 0;
    const c0 = Math.floor(x - reach), c1 = Math.floor(x + reach), r0 = Math.floor(y - reach), r1 = Math.floor(y + reach);
    const added: Array<[string, SolidForm]> = [];
    const tileKey = `${col},${row}`;
    const hadTile = this.solidTiles.has(tileKey);
    if (thing) {
      const s: SolidForm = { id: -1, x, y, yaw: thing.yaw, form: thing.f, ...this.groundOf(-1, thing, thing.f) };
      for (let cy = r0; cy <= r1; cy++)
        for (let cx = c0; cx <= c1; cx++) {
          const key = `${cx},${cy}`;
          (this.solidForms.get(key) ?? this.solidForms.set(key, []).get(key)!).push(s);
          added.push([key, s]);
        }
    } else this.solidTiles.add(tileKey);
    try {
      return fn();
    } finally {
      for (const [key, s] of added) {
        const list = this.solidForms.get(key)!;
        list.splice(list.indexOf(s), 1);
        if (!list.length) this.solidForms.delete(key);
      }
      if (!thing && !hadTile) this.solidTiles.delete(tileKey);
      this.instanceFeet.delete(-1);
    }
  }

  /**
   * The blocks as the state keeps them (T370): top-left place → the place with the structure (with the side and the lot of a block that is
   * not 2 × 2 with the lot of 25, T404, `blockRecord`); those whose structure is not known stay in the plans only.
   */
  private blocksToSave(): Record<string, ReturnType<typeof blockRecord>> {
    return Object.fromEntries([...this.blocks.values()].filter((b) => b.anchor).sort((a, b) => a.y - b.y || a.x - b.x).map((b) => [blockKey(b), blockRecord(b)]));
  }

  /** The things moved as the save keeps them (T292): from the world where they stand now, the rest as they were last seen. */
  private movedToSave(): MovedRecord[] {
    const r4 = (v: number) => Math.round(v * 10000) / 10000;
    const live = new Map<string, Id>();
    for (const id of this.ecs.query('origin', 'module')) {
      const o = this.ecs.get(id, 'origin').key;
      if (this.moved.has(o)) live.set(o, id);
    }
    const out: MovedRecord[] = [];
    for (const r of [...this.moved.values()]) {
      const id = live.get(r.origin);
      if (id === undefined) {
        // Its module is there and it is not in the world: something destroyed it (Lua). A module gone: it waits in the save.
        const m = this.modules.get(r.module)?.manifest;
        if (m && m.kind === 'entity' && !m.persona) this.moved.delete(r.origin);
        else out.push(r);
        continue;
      }
      const p = this.ecs.get(id, 'pos');
      const yaw = this.ecs.get(id, 'form')?.yaw ?? r.yaw;
      if (![p?.x, p?.y, yaw].every(Number.isFinite)) continue;
      const parts = readParts(this.ecs.componentsOf(id));
      const fc: FormComp | undefined = this.ecs.get(id, 'form');
      const seed = fc ? this.carriedSeed(this.formFor(this.modules.get(r.module)?.manifest, r.origin), fc.seed) : undefined;
      const now: MovedRecord = { module: r.module, origin: r.origin, x: r4(p.x), y: r4(p.y), yaw: r4(yaw), ...(seed !== undefined ? { seed } : {}), ...(parts ? { parts } : {}) };
      this.moved.set(r.origin, now);
      out.push(now);
    }
    return out.slice(-MAX_MOVED);
  }

  /**
   * Puts back the things moved when the game was saved (T292), where they were put, as themselves; and keeps the places from making
   * again what was taken or moved, including what a wanderer carries (`consumed` keeps only the most recent).
   */
  private restoreMoved(list: unknown): void {
    for (const r of readMoved(list)) {
      this.consumed.add(r.origin);
      this.moved.set(r.origin, r);
      const entry = this.modules.get(r.module);
      // A module gone, or not a thing any more: the record waits in the save, nothing comes into the world.
      if (!entry || entry.manifest.kind !== 'entity' || entry.manifest.persona) continue;
      if (this.ecs.query('origin').some((e) => this.ecs.get(e, 'origin').key === r.origin)) continue;
      const id = this.spawnModuleEntity(entry, r.x, r.y, undefined, r.origin, r.parts);
      const fc: FormComp = this.ecs.get(id, 'form');
      fc.yaw = r.yaw;
      const seed = this.carriedSeed(fc, r.seed);
      if (seed !== undefined) fc.seed = seed;
    }
  }

  /**
   * The seed a thing put down keeps (T514): the one it was carried with, if its model has it and it is not the one its origin gives anyway
   * (a piece of an interior looks as it did in its building); undefined otherwise.
   */
  private carriedSeed(fc: FormComp, seed: number | undefined): number | undefined {
    if (seed === undefined || !Number.isInteger(seed) || fc.wanted || seed === fc.seed) return undefined;
    return seed >= 1 && seed <= this.forms.seedsOf(fc.model) ? seed : undefined;
  }

  /** What the wanderer acting carries of the world (T292): the places do not make it again, whatever `consumed` still remembers. */
  private keepCarried(): void {
    for (const s of this.inventory()?.slots ?? []) {
      const t = isThing(s?.item) ? thingOf(s) : undefined;
      if (t) this.consumed.add(t.origin);
    }
  }

  // --- Vehicles (T439, ADR-0227) -------------------------------------------------------------------------------------------------

  /** The vehicle an entity's module makes (T439): a thing of the world, not someone nor a thing one takes, whose `vehicle` the kernel knows. */
  private vehicleSpec(id: Id): VehicleSpec | undefined {
    return this.vehicleSpecFor(this.modules.get(this.ecs.get(id, 'module')?.id)?.manifest);
  }

  private vehicleSpecFor(m: Manifest | undefined): VehicleSpec | undefined {
    return m && m.kind === 'entity' && m.persona === undefined && m.takeable !== true ? vehicleSpecOf(m.vehicle) : undefined;
  }

  /** A vehicle's state made sane (rule 7) and what its module says of it; undefined if `id` is not a vehicle. */
  private vehicleOf(id: Id): { v: VehicleState; spec: VehicleSpec } | undefined {
    if (!this.ecs.alive.has(id)) return undefined;
    const raw = this.ecs.get(id, 'vehicle');
    const spec = raw && typeof raw === 'object' ? this.vehicleSpec(id) : undefined;
    return spec ? { v: saneVehicle(raw, spec, this.planets().length), spec } : undefined;
  }

  /**
   * The vehicle whose deck the feet at (x, y) carpet space, `z` high, stand on (T439): a floor of its form there, at their height (the kernel
   * puts the feet on it, `settleHeights`); a vehicle whose form is not ready, or that is not solid, its disc, at any height.
   */
  deckAt(x: number, y: number, z?: number, slack = DECK_SLACK): Id | undefined {
    if (!this.decks.length || !Number.isFinite(x) || !Number.isFinite(y)) return undefined;
    for (const d of this.decks) {
      const s = d.s;
      if (!s) {
        if (Math.hypot(x - d.x, y - d.y) <= d.r) return d.id;
        continue;
      }
      if (typeof z !== 'number' || !Number.isFinite(z) || Math.abs(x - s.x) > s.form.reach || Math.abs(y - s.y) > s.form.reach) continue;
      const [lx, lz] = toLocal(x - s.x, y - s.y, s.yaw);
      const g = s.form.result!.grid;
      const vx = Math.floor(lx * s.form.vpt + g.X / 2), vy = Math.floor(lz * s.form.vpt + g.Y / 2);
      if (vx < 0 || vy < 0 || vx >= g.X || vy >= g.Y) continue;
      const f = s.levels.z[levelAt(s.levels, vx + vy * g.X, this.levelIn(s, z))];
      // Nothing of the hull over its waterline here: the water, not the deck.
      if (f <= s.form.base) continue;
      if (Math.abs(this.standOf(s) + (f - s.form.base) / s.form.vpt - z) <= slack) return d.id;
    }
    return undefined;
  }

  /** Whether a point (carpet space) is on a vehicle's deck (T442): whoever stands there walks on it, the water under it does not count. */
  private onAnyDeck(x: number, y: number): boolean {
    return this.decks.length > 0 && this.deckAt(x, y, this.floorAt(x, y)) !== undefined;
  }

  /** The vehicle under the feet of the wanderer acting (T439), in the simulation; or the one whose saddle carries them (T512, `saddleOf`). */
  aboard(): Id | undefined {
    const p = this.wandererPos();
    if (!p || this.corona.isInterior(p.x) || !(Math.hypot(p.x, p.y) < this.config.circleRadius)) return undefined;
    const by = this.carrierOf(this.wandererEntity)?.by;
    if (by !== undefined && this.vehicleOf(by)) return by;
    const c = this.wandererCarpet();
    return this.deckAt(c.x, c.y, p.z);
  }

  /** The vehicle whose helm the wanderer acting holds (T439): their keys steer it, the camera goes further. */
  atHelm(): Id | undefined {
    const me = this.wanderer().id;
    for (const d of this.decks) if (this.ecs.get(d.id, 'vehicle')?.helm === me) return d.id;
    return undefined;
  }

  /** Who holds a helm now (T439): they do not walk. */
  private helmsmen(): Set<string> {
    const out = new Set<string>();
    for (const d of this.decks) {
      const h = this.ecs.get(d.id, 'vehicle')?.helm;
      if (typeof h === 'string') out.add(h);
    }
    return out;
  }

  /**
   * The wanderers who stand on a vehicle's deck (T439), in the simulation: those this kernel walks and, in a multiplayer game (T442), those who
   * play from a client of their own, whose steps come in the deck's frame (the session's `step.on`).
   */
  private wanderersAboard(id: Id): string[] {
    const out: string[] = [];
    for (const w of this.wanderersById.keys()) {
      if (!this.inWorld(w)) continue;
      if (this.as(w, () => this.aboard()) === id) out.push(w);
    }
    return out;
  }

  /** What lies or stands on a vehicle's deck (T439): things, not someone (people, animals, wanderers), not a building, not another vehicle. */
  private thingsAboard(id: Id, at: Pose): Id[] {
    const d = this.decks.find((x) => x.id === id);
    const reach = (d?.s ? d.s.form.reach : (d?.r ?? 0.5)) + 0.5;
    const bodies = new Set([...this.wanderersById.values()].map((w) => w.entity));
    const out: Id[] = [];
    for (const e of this.ecs.query('pos')) {
      // What something carries (T511) goes with it, not with the deck under it.
      if (e === id || bodies.has(e) || NOT_CARGO.some((c) => this.ecs.has(e, c)) || this.ecs.has(e, 'carrier')) continue;
      const p = this.ecs.get(e, 'pos');
      if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y) || Math.abs(p.x - at.x) > reach || Math.abs(p.y - at.y) > reach) continue;
      if (this.deckAt(p.x, p.y, p.z) === id) out.push(e);
    }
    return out;
  }

  /** The points of a vehicle's hull, in its own frame (T439): its form's columns, or the disc of its body. */
  private hullOf(id: Id): Float64Array {
    const d = this.decks.find((x) => x.id === id);
    const f = d?.s?.form;
    if (!f?.result) return discPoints(d?.r ?? (Number(this.ecs.get(id, 'body')?.r) || 0.35));
    let h = this.hulls.get(f);
    if (!h) {
      const g = f.result.grid;
      this.hulls.set(f, (h = hullPoints(footprint(g, f.result.palette, 0, g.Z), g.X, g.Y, f.vpt)));
    }
    return h;
  }

  /**
   * Whether a vehicle's hull stands at a pose (T439): every point of it on what carries it (the water it floats on, the ground it rolls on),
   * none in what is solid (another hull with all of itself, anything else with what stops a body); `ignore` what goes with it.
   */
  /** Whether a point of a vehicle's hull at a pose is over a reef (T443, ADR-0230): rock just under the water, where a hull runs aground. */
  private onReef(id: Id, pose: Pose): boolean {
    const pts = this.hullOf(id);
    for (let i = 0; i < pts.length; i += 2) {
      const [wx, wy] = toWorld(pts[i], pts[i + 1], pose.heading);
      const t = this.tileAt(Math.floor(pose.x + wx), Math.floor(pose.y + wy));
      if (t && terrainPhysics(this.palette[t]).depth === 'reef') return true;
    }
    return false;
  }

  private hullFits(id: Id, spec: VehicleSpec, pose: Pose, ignore: ReadonlySet<Id>): boolean {
    const pts = this.hullOf(id);
    const own = this.ecs.get(id, 'pos');
    const ownTile = `${Math.floor(own.x)},${Math.floor(own.y)}`;
    for (let i = 0; i < pts.length; i += 2) {
      const [wx, wy] = toWorld(pts[i], pts[i + 1], pose.heading);
      const x = pose.x + wx, y = pose.y + wy;
      const col = Math.floor(x), row = Math.floor(y);
      const t = this.tileAt(col, row);
      if (!carries(spec, t ? this.palette[t] : undefined)) return false;
      const key = `${col},${row}`;
      if (key !== ownTile && this.solidTiles.has(key)) return false;
      for (const s of this.solidForms.get(key) ?? []) {
        if (ignore.has(s.id)) continue;
        const g = s.form.result!.grid;
        // What stands under the surface (T540: a chest sunk on the seabed) passes under the keel: the hull goes over it, as a swimmer does.
        if (!s.vehicle && s.stand !== undefined && underKeel(spec, s.stand + g.Z / s.form.vpt, this.groundAt(s.x, s.y))) continue;
        const [lx, lz] = toLocal(x - s.x, y - s.y, s.yaw);
        const vx = Math.floor(lx * s.form.vpt + g.X / 2), vy = Math.floor(lz * s.form.vpt + g.Y / 2);
        if (vx < 0 || vy < 0 || vx >= g.X || vy >= g.Y) continue;
        if ((s.vehicle ? this.builtColumns(s.form) : s.foot)[vx + vy * g.X]) return false;
      }
    }
    return true;
  }

  /**
   * The vehicles move (T439, ADR-0227), before the solids are made again: what the helm or Lua asks, the way gathered within the limits, the
   * hull where what carries it lets it (the shore and what is solid stop it: turning, if it can, or nothing); then who stands on the deck and
   * what lies on it go and turn with it, where a body may stand. A vehicle nobody is aboard of drops anchor: it never drifts unseen.
   */
  private vehicleTick(dt: number): void {
    if (!(dt > 0) || !Number.isFinite(dt)) return;
    if (this.planets().length) this.transitTick(dt);
    if (!this.decks.length) return;
    const moves: VehicleMove[] = [];
    for (const d of this.decks) {
      const m = this.driveVehicle(d.id, dt);
      if (m) moves.push(m);
    }
    if (!moves.length) return;
    // Moved off its berth (T487): of no place from now on, kept by the save, its place does not make it again.
    for (const m of moves) if (this.berths.has(m.id)) this.leaveBerth(m.id);
    // The decks where they are now: who is carried is put on them, and checked against them.
    this.reindexVehicles(new Set(moves.map((m) => m.id)));
    for (const m of moves) this.carryAboard(m);
    // Who swims (or stands) where the hull came is pushed aside, never crushed (T442).
    for (const m of moves) this.pushAside(m);
  }

  /** The solids and the decks of the vehicles that moved, where they are now (T439): the rest stays as the last `rebuildSolids` made it. */
  private reindexVehicles(moved: ReadonlySet<Id>): void {
    const cells = (s: SolidForm, fn: (key: string) => void) => {
      for (let cy = Math.floor(s.y - s.form.reach); cy <= Math.floor(s.y + s.form.reach); cy++)
        for (let cx = Math.floor(s.x - s.form.reach); cx <= Math.floor(s.x + s.form.reach); cx++) fn(`${cx},${cy}`);
    };
    for (const d of this.decks) {
      if (!moved.has(d.id)) continue;
      const old = d.s;
      if (old)
        cells(old, (key) => {
          const list = this.solidForms.get(key);
          const i = list ? list.indexOf(old) : -1;
          if (i >= 0) list!.splice(i, 1);
        });
      const p = this.ecs.get(d.id, 'pos');
      d.x = p.x;
      d.y = p.y;
      if (!old) continue;
      const s: SolidForm = { ...old, x: p.x, y: p.y, yaw: Number(this.ecs.get(d.id, 'form')?.yaw) || 0 };
      d.s = s;
      this.solidOwners.set(d.id, s);
      cells(s, (key) => (this.solidForms.get(key) ?? this.solidForms.set(key, []).get(key)!).push(s));
    }
  }

  private driveVehicle(id: Id, dt: number): VehicleMove | undefined {
    const got = this.vehicleOf(id);
    const p = this.ecs.get(id, 'pos');
    if (!got || !Number.isFinite(p?.x) || !Number.isFinite(p?.y)) return undefined;
    const { v, spec } = got;
    // Under way (T449) it does not drive: the voyage moves it, once. Carried (T511, a wagon): what carries it moves it.
    if (v.transit || this.ecs.has(id, 'carrier')) return undefined;
    const aboard = this.wanderersAboard(id);
    // The helm, held by a wanderer on the deck, alive, not in the air: else it is let go.
    const h = v.helm;
    if (h !== undefined && (!aboard.includes(h) || this.dying.has(h) || this.ecs.has(this.wanderersById.get(h)!.entity, 'jump'))) this.letGoHelm(id, v, spec);
    if (v.helm !== undefined) {
      const who = v.helm;
      Object.assign(v, helmOrders((a) => this.heldBy(who, a)));
      const pl = this.as(who, () => this.wandererComp());
      if (pl) pl.facing = facingOf(v.heading);
    }
    // Nobody aboard: it drops anchor, nothing pushes it.
    if (v.helm === undefined && !aboard.length) Object.assign(v, { anchored: true, thrust: 0, steer: 0 });
    // A sail (T484): the share of its way the world's wind gives it where it is, as the polar says.
    // A damaged hull takes in water (T444): it makes less of its way.
    const step = vehicleStep(v, spec, dt, (spec.sail ? sailPush(spec.sail, v.heading, this.worldWind(p.x, p.y)) : 1) * hullPace(v.hull));
    v.speed = step.speed;
    v.turn = step.turn;
    const moving = Math.abs(step.dx) + Math.abs(step.dy) > 1e-9;
    // The current of the world's water (T483) carries a hull not at anchor, at most `CURRENT.hull` tiles a second: tried first, and the way
    // without it where it would not fit (a bank, a reef), so a current never makes a hull bump.
    const cur = spec.medium === 'water' && !v.anchored ? this.currentAt(p.x, p.y, CURRENT.hull) : undefined;
    const drift = cur && cur.speed > 1e-4 ? { dx: cur.vx * dt, dy: cur.vy * dt } : undefined;
    if (!moving && !drift && Math.abs(step.dyaw) < 1e-9) return undefined;
    const from: Pose = { x: p.x, y: p.y, heading: v.heading };
    const things = this.thingsAboard(id, from);
    const ignore = new Set<Id>([id, ...things]);
    const tries: Pose[] = [{ x: p.x + step.dx, y: p.y + step.dy, heading: v.heading + step.dyaw }];
    if (step.dyaw && moving) tries.push({ x: p.x, y: p.y, heading: v.heading + step.dyaw }, { x: p.x + step.dx, y: p.y + step.dy, heading: v.heading });
    if (drift) tries.unshift({ x: p.x + step.dx + drift.dx, y: p.y + step.dy + drift.dy, heading: v.heading + step.dyaw });
    // Where it is already is no way (only the drift, and it does not fit: nothing moves, nor leaves its berth).
    const to = tries.find((t) => (t.x !== p.x || t.y !== p.y || t.heading !== v.heading) && this.hullFits(id, spec, t, ignore));
    // The way stopped: the hull stays (it may still turn), its way is lost; the helmsman feels it, once while it presses there.
    if (moving && (!to || (to.x === p.x && to.y === p.y))) {
      v.speed = 0;
      v.bumped = true;
      const last = this.bumpSaid.get(id);
      if (last === undefined || this.time - last > BUMP_EVERY) {
        // On a reef (T443) the hull runs aground: the water goes on, the rock under it does not let it.
        const aground = this.onReef(id, tries[0]);
        if (v.helm !== undefined) this.tell(v.helm, VEHICLE_WORDS[spec.medium][aground ? 'aground' : 'bumped'], 'warn');
        this.bus.emit('vehicle:bumped', aground ? { id, reef: true } : { id });
      }
      this.bumpSaid.set(id, this.time);
    } else if (moving) delete v.bumped;
    if (!to) {
      v.turn = 0;
      return undefined;
    }
    if (to.heading === v.heading) v.turn = 0;
    const turned = ((to.heading % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    p.x = to.x;
    p.y = to.y;
    v.heading = turned;
    const fc: FormComp | undefined = this.ecs.get(id, 'form');
    if (fc) fc.yaw = turned;
    return { id, from, to, aboard, things };
  }

  /** Who is on a vehicle that moved goes with it (T439): to the same place of its deck, if a body may stand there; else it stays (and falls in). */
  private carryAboard(m: VehicleMove): void {
    for (const w of m.aboard)
      this.as(w, () => {
        // Who is carried by something (T511) goes with it, not with the deck under them.
        if (this.ecs.has(this.wandererEntity, 'carrier')) return;
        const c = this.wandererCarpet(), p = this.wandererPos();
        const [x, y] = carried(c.x, c.y, m.from, m.to);
        const r = Number(this.ecs.get(this.wandererEntity, 'body')?.r) || BODY_R;
        if (!this.bodyFree(x, y, r, p.z)) return;
        this.shiftWanderer(x - c.x, y - c.y);
        // A jump on the deck goes with it too.
        const j: JumpComp | undefined = this.ecs.get(this.wandererEntity, 'jump');
        if (j?.from && j.to) {
          j.from = { x: j.from.x + x - c.x, y: j.from.y + y - c.y };
          j.to = { x: j.to.x + x - c.x, y: j.to.y + y - c.y };
        }
      });
    const S = this.config.chunkSize;
    for (const e of m.things) {
      const p = this.ecs.get(e, 'pos');
      if (!p) continue;
      [p.x, p.y] = carried(p.x, p.y, m.from, m.to);
      const fc: FormComp | undefined = this.ecs.get(e, 'form');
      if (fc && Number.isFinite(fc.yaw)) fc.yaw = (fc.yaw + m.to.heading - m.from.heading) % (2 * Math.PI);
      // It belongs to where it is now, as what lies there: it goes when that place goes.
      const ch = this.ecs.get(e, 'chunk');
      if (ch) ch.key = this.chunkKey(Math.floor(p.x / S), Math.floor(p.y / S));
    }
  }

  /**
   * The wanderer acting moves by (dx, dy) in the world without walking (T442): carried by a deck, pushed by a hull, over the side. Who plays
   * from a client of their own on their carpet (as `stepWanderer`: nobody brings them back to the middle of their circle here); who this kernel
   * walks on their circle, which their carpet brings back (T439).
   */
  private shiftWanderer(dx: number, dy: number): void {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    const c = this.carpet();
    if (this.remote.has(this.wanderer().id) && c) Object.assign(c, { ox: c.ox + dx, oy: c.oy + dy });
    else {
      const p = this.wandererPos();
      p.x += dx;
      p.y += dy;
    }
  }

  /**
   * Who is where a hull came is pushed aside (T442, rule 7: never crushed): a wanderer not on its deck whose body is now over it (`overHull`),
   * in the water or on the ground, goes the way that point of the hull went (or away from its middle, if it only turned) as far as the body is free, at most
   * `PUSH_REACH` tiles; with no room it stays (whoever the world grew around may always move out). Who is pushed hears it now and then, and a
   * client's steps start again from there (`wanderer:pushed`).
   */
  private pushAside(m: VehicleMove): void {
    const s = this.decks.find((d) => d.id === m.id)?.s;
    if (!s) return;
    const reach = s.form.reach + 1;
    for (const w of this.wanderersById.keys()) {
      if (m.aboard.includes(w) || this.dying.has(w) || !this.inWorld(w)) continue;
      this.as(w, () => {
        // Who is carried (T511) is held by what carries them: it lets go of them if the hull leaves no room (`carryTick`).
        if (this.ecs.has(this.wandererEntity, 'carrier')) return;
        const c = this.wandererCarpet(), p = this.wandererPos();
        if (Math.abs(c.x - m.to.x) > reach || Math.abs(c.y - m.to.y) > reach) return;
        const r = Number(this.ecs.get(this.wandererEntity, 'body')?.r) || BODY_R;
        if (!this.overHull(m.id, c.x, c.y, r)) return;
        const [hx, hy] = carried(c.x, c.y, m.from, m.to);
        let dx = hx - c.x, dy = hy - c.y;
        if (Math.hypot(dx, dy) < 1e-6) [dx, dy] = [c.x - m.to.x, c.y - m.to.y];
        const n = Math.hypot(dx, dy);
        if (n < 1e-6) return;
        for (let d = PUSH_STEP; d <= PUSH_REACH + 1e-9; d += PUSH_STEP) {
          const x = c.x + (dx / n) * d, y = c.y + (dy / n) * d;
          if (this.overHull(m.id, x, y, r) || !this.bodyFree(x, y, r, p.z)) continue;
          this.shiftWanderer(x - c.x, y - c.y);
          const last = this.pushSaid.get(w);
          if (last === undefined || this.time - last > BUMP_EVERY) this.tell(w, VEHICLE_WORDS[this.vehicleOf(m.id)?.spec.medium ?? 'water'].pushed, 'warn');
          this.pushSaid.set(w, this.time);
          this.bus.emit('wanderer:pushed', { id: w });
          return;
        }
      });
    }
  }

  /**
   * Whether a body (carpet space, half-size r) is over a vehicle's hull (T442): a column of its form with something over its waterline under
   * the body's middle or a corner of it; the disc of its body while it has no form. Not the collision of a body (`formBlocks`): from the water a
   * low deck is a step, and who is where a hull came, or goes over its side, must be off it.
   */
  private overHull(id: Id, x: number, y: number, r: number): boolean {
    const d = this.decks.find((e) => e.id === id);
    if (!d) return false;
    const s = d.s;
    if (!s?.form.result) return Math.hypot(x - d.x, y - d.y) < d.r + r;
    const g = s.form.result.grid, cols = this.builtColumns(s.form);
    for (const [ox, oy] of [[0, 0], [-r, -r], [r, -r], [-r, r], [r, r]]) {
      const [lx, lz] = toLocal(x + ox - s.x, y + oy - s.y, s.yaw);
      const vx = Math.floor(lx * s.form.vpt + g.X / 2), vy = Math.floor(lz * s.form.vpt + g.Y / 2);
      if (vx >= 0 && vy >= 0 && vx < g.X && vy < g.Y && cols[vx + vy * g.X]) return true;
    }
    return false;
  }

  /**
   * «Tuffati», «Scendi» (T442): the wanderer acting goes over the side of the vehicle they stand on, to the nearest place off its deck where
   * the body is free, within `LEAVE_REACH` tiles: the water beside the hull, the ground beside the cart. Always, whoever steers it (in a multiplayer
   * game nobody is carried where they do not want to go: a client does not jump); the helm, if theirs, let go. False, said, with no room.
   */
  leaveDeck(id: Id): boolean {
    const got = this.vehicleOf(id);
    if (!got || this.mirror) return false;
    const words = VEHICLE_WORDS[got.spec.medium];
    if (this.aboard() !== id) return void this.message(words.aboard, 'warn'), false;
    // Under way (T449) there is nothing outside: the void between two bodies.
    if (got.v.transit) return void this.message(TRAVEL_WORDS.still, 'warn'), false;
    const c = this.wandererCarpet(), p = this.wandererPos();
    const r = Number(this.ecs.get(this.wandererEntity, 'body')?.r) || BODY_R;
    let spot: { x: number; y: number; z: number } | undefined;
    for (let d = 0.5; d <= LEAVE_REACH + 1e-9 && !spot; d += 0.25)
      for (let i = 0; i < 16 && !spot; i++) {
        const x = c.x + Math.cos((i * Math.PI) / 8) * d, y = c.y + Math.sin((i * Math.PI) / 8) * d;
        const z = this.groundAt(x, y);
        if (this.deckAt(x, y, z) === undefined && !this.overHull(id, x, y, r) && this.bodyFree(x, y, r, z)) spot = { x, y, z };
      }
    // In the saddle (T512): off it, always (nobody is carried where they do not want to go), beside it if there is room, else where they are.
    const seated = this.carrierOf(this.wandererEntity)?.by === id;
    if (!spot && seated) {
      if (got.v.helm === this.wanderer().id) this.letGoHelm(id, got.v, got.spec);
      return this.release(this.wandererEntity, 'command');
    }
    if (!spot) return void this.message(words.noRoom, 'warn'), false;
    if (got.v.helm === this.wanderer().id) this.letGoHelm(id, got.v, got.spec);
    if (seated) this.release(this.wandererEntity, 'off');
    this.ecs.remove(this.wandererEntity, 'jump');
    this.shiftWanderer(spot.x - c.x, spot.y - c.y);
    p.z = spot.z;
    this.message(words.went);
    this.bus.emit('wanderer:pushed', { id: this.wanderer().id });
    return true;
  }

  /**
   * Where on a vehicle's deck the wanderer acting climbs aboard (T448): its boarding area (`area="boarding"`, the hatch of a capsule) if a
   * place of it is within `BOARD_REACH` tiles, else the place of the deck nearest them; a place of this deck where the body is free. The
   * disc of a vehicle with no form yet is its middle.
   */
  private boardingSpot(id: Id, reach = BOARD_REACH): { x: number; y: number; z: number } | undefined {
    const d = this.decks.find((e) => e.id === id);
    const at = this.wandererPos();
    if (!d || !at || this.corona.isInterior(at.x)) return undefined;
    const c = this.wandererCarpet();
    const r = Number(this.ecs.get(this.wandererEntity, 'body')?.r) || BODY_R;
    const s = d.s;
    const ranks: Array<Array<[number, number]>> = [[], []];
    const g = s?.form.result?.grid;
    if (!s || !g) ranks[1].push([d.x, d.y]);
    else {
      const vpt = s.form.vpt, W = g.X / vpt, L = g.Y / vpt;
      const put = (rank: number, lx: number, ly: number) => {
        const [wx, wy] = toWorld(lx, ly, s.yaw);
        ranks[rank].push([s.x + wx, s.y + wy]);
      };
      for (const [i, j] of formDeckAreas(s.form).boarding ?? []) put(0, i + 0.5 - W / 2, j + 0.5 - L / 2);
      for (let a = 0.25; a < W; a += 0.5) for (let b = 0.25; b < L; b += 0.5) put(1, a - W / 2, b - L / 2);
    }
    for (const list of ranks) {
      let best: { x: number; y: number; z: number } | undefined, far = Infinity;
      for (const [x, y] of list) {
        const dist = Math.hypot(x - c.x, y - c.y);
        if (dist > reach + 1e-9 || dist >= far) continue;
        const z = this.floorAt(x, y);
        if (this.deckAt(x, y, z) !== id || !this.bodyFree(x, y, r, z)) continue;
        [best, far] = [{ x, y, z }, dist];
      }
      if (best) return best;
    }
    return undefined;
  }

  /** Whether the wanderer acting, on no deck, climbs aboard a vehicle from where they are (T448): a place of its deck within `BOARD_REACH`, or its saddle (T512). */
  canBoard(id: Id): boolean {
    return !!this.vehicleOf(id) && this.aboard() === undefined && (this.boardingSpot(id) !== undefined || this.saddleNear(id) !== undefined);
  }

  /**
   * The saddle of a vehicle (T512, ADR-0300): a vehicle whose deck holds no body anywhere (a scooter, a bicycle, a canoe: nowhere on its form
   * may one stand) carries who rides it with the primitive of T511, at the top of its form over its middle, facing its bow. The point in its
   * frame; undefined if its deck holds someone (then one climbs onto it, `boardingSpot`), or its form is not ready (its disc is the deck).
   */
  private saddleOf(id: Id): Pick<Carrier, 'lx' | 'ly' | 'lz' | 'yaw'> | undefined {
    const s = this.decks.find((e) => e.id === id)?.s;
    if (!s?.form.result || this.boardingSpot(id, Infinity) !== undefined) return undefined;
    // One body in a saddle: taken while it carries a wanderer (in a mirror another's avatar, `remote`).
    if ((this.carriedIndex().get(id) ?? []).some((e) => this.wandererOf(e) !== undefined || this.ecs.has(e, 'remote'))) return undefined;
    const top = topUnder(s.form, s.levels, -SADDLE_SPAN, -SADDLE_SPAN, SADDLE_SPAN, SADDLE_SPAN) ?? 0;
    return { lx: 0, ly: 0, lz: Math.min(CARRY_LIFT, Math.max(0, top)), yaw: 0 };
  }

  /** The saddle of a vehicle within `BOARD_REACH` of the wanderer acting (T512), on no deck and carried by nothing. */
  private saddleNear(id: Id): Pick<Carrier, 'lx' | 'ly' | 'lz' | 'yaw'> | undefined {
    const pose = this.vehiclePose(id);
    const at = this.wandererPos();
    if (!pose || !at || this.corona.isInterior(at.x) || this.ecs.has(this.wandererEntity, 'carrier')) return undefined;
    const c = this.wandererCarpet();
    if (Math.hypot(c.x - pose.x, c.y - pose.y) > BOARD_REACH + 1e-9) return undefined;
    return this.saddleOf(id);
  }

  /**
   * «Sali a bordo», «Entra» (T448): the wanderer acting, beside a vehicle and on no deck, climbs aboard at its `boardingSpot`: from the head of a
   * pier onto a boat whose deck is a jump over it, from the edge of a land into a capsule. False, said, with no room.
   */
  boardDeck(id: Id): boolean {
    const got = this.vehicleOf(id);
    if (!got || this.mirror || this.aboard() !== undefined || got.v.transit) return false;
    const words = VEHICLE_WORDS[got.spec.medium];
    const spot = this.boardingSpot(id);
    // Its saddle (T512): carried by it, and at its helm (the one who rides it steers it).
    const seat = spot ? undefined : this.saddleNear(id);
    if (seat) {
      if (!this.carry(this.wandererEntity, id, { ...seat, leave: words.over }, true)) return false;
      this.message(words.boarded);
      this.takeHelm(id);
      return true;
    }
    if (!spot) return void this.message(words.noDeck, 'warn'), false;
    const c = this.wandererCarpet(), p = this.wandererPos();
    this.ecs.remove(this.wandererEntity, 'jump');
    this.shiftWanderer(spot.x - c.x, spot.y - c.y);
    p.z = spot.z;
    this.message(words.boarded);
    this.bus.emit('wanderer:pushed', { id: this.wanderer().id });
    return true;
  }

  // --- The voyage between the bodies of the world (T449, ADR-0236) --------------------------------------------------------------

  /** The name of a band as a destination: the planet's, or the orbit's. */
  private destinationName(band: number): string {
    return destinations(this.config.nature, this.config.seed, languageOf(this.files))[band]?.name ?? '';
  }

  /** Where a voyage to a band lands: a planet's pad, or the landing of the start's station in the orbit. */
  landingOf(band: number): Dock | undefined {
    if (band > 0) return band <= this.planets().length ? planetDock(band, this.config.chunkSize) : undefined;
    return this.config.nature.geography === 'void' ? this.dockOfLand(islandOf(this.config.seed, 0, 0, 'void')) : undefined;
  }

  /** Whether a landing has another vehicle at it that is not an idle capsule (which gives its berth). */
  private berthTaken(dock: Dock, id: Id): boolean {
    return this.ecs.query('vehicle', 'pos').some((e) => {
      if (e === id) return false;
      const q = this.ecs.get(e, 'pos');
      return Math.hypot(q.x - dock.x, q.y - dock.y) < DOCK_NEAR && !this.idleCapsule(e);
    });
  }

  /** A voyage under way of a vehicle (T449), a copy: for the renderer and the tests. */
  transitOf(id: Id): Transit | undefined {
    const tr = this.vehicleOf(id)?.v.transit;
    return tr && { ...tr };
  }

  /**
   * «Rotta per …» (T449, ADR-0236): the wanderer acting, at the controls of a vehicle of the void in a world with planets, sets its course for
   * another body (a planet, or the orbit). The voyage lasts `TRAVEL_SECONDS`; halfway the kernel moves the vehicle to the landing of the
   * destination, and whoever is aboard with it (`jumpVehicle`). False, said, if the landing is taken by a vehicle that is not an idle capsule.
   */
  travelTo(id: Id, band: number): boolean {
    const got = this.vehicleOf(id);
    if (!got || this.mirror) return false;
    const { v, spec } = got;
    const n = this.planets().length;
    if (spec.medium !== 'void' || !n || !Number.isInteger(band) || band < 0 || band > n || v.transit) return false;
    if (v.helm !== this.wanderer().id) return void this.message(TRAVEL_WORDS.helm, 'warn'), false;
    const from = this.bandAt(this.ecs.get(id, 'pos').x);
    const dock = this.landingOf(band);
    if (from === band || !dock) return false;
    if (this.berthTaken(dock, id)) return void this.message(TRAVEL_WORDS.busy, 'warn'), false;
    v.transit = { from, to: band, t: 0, total: TRAVEL_SECONDS };
    Object.assign(v, { anchored: false, thrust: 0, steer: 0, speed: 0, turn: 0 });
    delete v.bumped;
    for (const w of this.wanderersAboard(id)) this.tell(w, TRAVEL_WORDS.left(this.destinationName(band)), 'info');
    this.bus.emit('vehicle:travel', { id, from, to: band });
    return true;
  }

  /** The voyages go on (T449): halfway the jump, at the end the landing, at anchor. Not in a mirror: the world moves its vehicles. */
  private transitTick(dt: number): void {
    if (this.mirror) return;
    for (const id of this.ecs.query('vehicle', 'pos')) {
      const got = this.vehicleOf(id);
      const tr = got?.v.transit;
      if (!got || !tr) continue;
      tr.t = Math.min(tr.total, tr.t + dt);
      if (!tr.jumped && tr.t >= tr.total * TRAVEL_JUMP) this.jumpVehicle(id, got.v, tr);
      if (tr.t < tr.total) continue;
      delete got.v.transit;
      Object.assign(got.v, { anchored: true, speed: 0, turn: 0, thrust: 0, steer: 0 });
      for (const w of this.wanderersAboard(id)) this.tell(w, TRAVEL_WORDS.arrived(this.destinationName(tr.to)), 'good');
      this.bus.emit('vehicle:arrived', { id, band: tr.to });
    }
  }

  /**
   * The jump of a voyage (T449, `docs/design/acqua-spazio.md` § 2.7): the vehicle to the landing of the destination, its bow as the landing's;
   * whoever is aboard to the same place of its deck, by the scroll of their carpet and never where they stand in their circle (rule 8: the
   * corona does not notice; ADR-0004), their feet as high over the ground as they were; what lies on the deck with it. Unconditional: the
   * places there come around them as they come around anyone. An idle capsule at the landing gives its berth.
   */
  private jumpVehicle(id: Id, v: VehicleState, tr: Transit): void {
    tr.jumped = true;
    const dock = this.landingOf(tr.to);
    const p = this.ecs.get(id, 'pos');
    if (!dock || !p) return;
    for (const e of this.ecs.query('vehicle', 'pos')) {
      if (e === id) continue;
      const q = this.ecs.get(e, 'pos');
      if (Math.hypot(q.x - dock.x, q.y - dock.y) < DOCK_NEAR && this.idleCapsule(e)) this.ecs.destroy(e);
    }
    const from: Pose = { x: p.x, y: p.y, heading: v.heading };
    const to: Pose = { x: dock.x, y: dock.y, heading: dock.heading };
    const aboard = this.wanderersAboard(id);
    const things = this.thingsAboard(id, from);
    const lift = this.groundAt(to.x, to.y) - this.groundAt(from.x, from.y);
    p.x = to.x;
    p.y = to.y;
    v.heading = to.heading;
    const fc: FormComp | undefined = this.ecs.get(id, 'form');
    if (fc) fc.yaw = to.heading;
    if (this.decks.some((d) => d.id === id)) this.reindexVehicles(new Set([id]));
    for (const w of aboard)
      this.as(w, () => {
        const c = this.wandererCarpet();
        const [x, y] = carried(c.x, c.y, from, to);
        const carpet = this.carpet();
        if (carpet) Object.assign(carpet, { ox: carpet.ox + x - c.x, oy: carpet.oy + y - c.y });
        const wp = this.wandererPos();
        if (Number.isFinite(wp.z)) wp.z = wp.z! + lift;
        this.ecs.remove(this.wandererEntity, 'jump');
        this.bus.emit('wanderer:pushed', { id: w });
      });
    const S = this.config.chunkSize;
    for (const e of things) {
      const q = this.ecs.get(e, 'pos');
      if (!q) continue;
      [q.x, q.y] = carried(q.x, q.y, from, to);
      if (Number.isFinite(q.z)) q.z += lift;
      const tf: FormComp | undefined = this.ecs.get(e, 'form');
      if (tf && Number.isFinite(tf.yaw)) tf.yaw = (tf.yaw + to.heading - from.heading) % (2 * Math.PI);
      const ch = this.ecs.get(e, 'chunk');
      if (ch) ch.key = this.chunkKey(Math.floor(q.x / S), Math.floor(q.y / S));
    }
    this.bus.emit('vehicle:jumped', { id, from: tr.from, to: tr.to });
  }

  // --- The capsules of the void (T448, ADR-0234) ---------------------------------------------------------------------------------

  /** The landings of the lands of the void (T448), a function of the seed: made once each. */
  private dockCache = new Map<string, Dock | null>();

  private dockOfLand(f: Island): Dock | undefined {
    const key = `${this.config.seed}|${f.id}`;
    let d = this.dockCache.get(key);
    if (d === undefined) this.dockCache.set(key, (d = dockOf(this.config.seed, f) ?? null));
    return d ?? undefined;
  }

  /** The landings of a place of a world of the void (T448): those whose capsule's middle, or whose land at the hatch, is in it. */
  docksOf(cx: number, cy: number): Dock[] {
    if (this.config.nature.geography !== 'void') return [];
    const S = this.config.chunkSize;
    const inside = (x: number, y: number) => Math.floor(x / S) === cx && Math.floor(y / S) === cy;
    // A planet (T449, ADR-0236): its spaceport's pad, in its first place.
    const band = this.bandOf(cx);
    if (band) {
      const d = planetDock(band, S);
      return inside(d.x, d.y) || inside(d.land[0] + 0.5, d.land[1] + 0.5) ? [d] : [];
    }
    const out: Dock[] = [];
    for (const f of islandsNear(this.config.seed, cx * S + S / 2, cy * S + S / 2, S + 8, 'void')) {
      const d = this.dockOfLand(f);
      if (d && (inside(d.x, d.y) || inside(d.land[0] + 0.5, d.land[1] + 0.5))) out.push(d);
    }
    return out;
  }

  /** The tiles of a place the landings of its lands keep walked and reached from its gates (T448, rule 10): the land at each hatch. */
  private dockApron(ch: Pick<Chunk, 'cx' | 'cy'>): number[] {
    const S = this.config.chunkSize;
    const out: number[] = [];
    for (const d of this.docksOf(ch.cx, ch.cy)) {
      const c = d.land[0] - ch.cx * S, r = d.land[1] - ch.cy * S;
      if (c >= 0 && r >= 0 && c < S && r < S) out.push(r * S + c);
    }
    // A planet's pad (T449): every tile under its capsule too, walked and kept clear.
    const band = this.bandOf(ch.cx);
    if (band)
      for (const [x, y] of padTiles(band, S)) {
        const c = x - ch.cx * S, r = y - ch.cy * S;
        if (c >= 0 && r >= 0 && c < S && r < S && !out.includes(r * S + c)) out.push(r * S + c);
      }
    return out;
  }

  /** Whether a vehicle is a capsule of a landing left idle (T448): at anchor, nobody at its controls nor aboard. It goes back to its landing. */
  private idleCapsule(id: Id): boolean {
    const o = this.ecs.get(id, 'origin')?.key;
    if (typeof o !== 'string' || !o.startsWith('dock:')) return false;
    const got = this.vehicleOf(id);
    return !!got && got.v.anchored && got.v.helm === undefined && !this.wanderersAboard(id).length;
  }

  /** What this world's vehicles move on (T487): the water and the land, the void only in a world of the void. */
  private media(): VehicleMedium[] {
    return worldMedia(this.config.nature.geography);
  }

  /** The vehicles of the world (T487): in it, and waiting in the save for their module. */
  private vehicleCount(): number {
    return this.ecs.query('vehicle').length + this.waitingVehicles.length;
  }

  /** The box of a vehicle's form in tiles, across and along its bow (T487): its class at its size. */
  private vehicleBox(man: Manifest): [number, number] {
    const app = man.appearance as (Manifest['appearance'] & { taglia?: string }) | undefined;
    const [w, l] = tilesOf(classOf(app?.class ?? '') ?? classOf('object')!, app?.size ?? app?.taglia);
    return [w, l];
  }

  /**
   * Where in a place a vehicle comes in (T487, `vehicleSpot`): its whole box on what carries it, near a shore one boards from, nearest to the
   * tile `near`; on the place's tiles, or on its draft (`draft`, the catalogue of a place not planned yet).
   */
  private vehicleSpotIn(ch: Pick<Chunk, 'cx' | 'cy'>, man: Manifest, spec: VehicleSpec, near?: number, draft?: string): VehicleSpot | undefined {
    const S = this.config.chunkSize;
    const at = (c: number, r: number) => this.palette[(draft ? draft[c + r * S] : this.tileAt(ch.cx * S + c, ch.cy * S + r)) ?? ''];
    const ground = { side: S, carries: (c: number, r: number) => carries(spec, at(c, r)), walks: (c: number, r: number) => ((t) => !!t && crossingOf(t) === 'walk')(at(c, r)) };
    return vehicleSpot(ground, this.vehicleBox(man), near === undefined ? undefined : [near % S, Math.floor(near / S)]);
  }

  /**
   * A vehicle of a place's plan comes into the world (T487, ADR-0244): where it can move (`vehicleSpotIn`), its bow along a side of the place;
   * never on a tile that stops it nor in a place without what carries it, and, beyond the vehicles a world keeps, not at all (it would be a
   * thing that looks like one and does not move, what rule 10 forbids). Of no place from then on, as every vehicle. Not in a mirror.
   */
  private placeVehicle(ch: Chunk, m: ModuleEntry, spec: VehicleSpec, origin: string, near?: number): Id | undefined {
    if (this.mirror || this.consumed.has(origin) || this.vehicleCount() >= MAX_VEHICLES) return undefined;
    if (this.ecs.query('origin').some((e) => this.ecs.get(e, 'origin').key === origin)) return undefined;
    const spot = this.vehicleSpotIn(ch, m.manifest, spec, near);
    if (!spot) return undefined;
    const S = this.config.chunkSize;
    const id = this.spawnModuleEntity(m, ch.cx * S + spot.x, ch.cy * S + spot.y, ch.key, origin);
    const v: VehicleState | undefined = this.ecs.get(id, 'vehicle');
    if (!v) {
      this.ecs.destroy(id);
      return undefined;
    }
    v.heading = spot.heading;
    const fc: FormComp | undefined = this.ecs.get(id, 'form');
    if (fc) fc.yaw = spot.heading;
    // At its berth: of its place until someone moves it (not consumed, not saved).
    this.consumed.delete(origin);
    this.berths.set(id, { key: ch.key, origin, x: ch.cx * S + spot.x, y: ch.cy * S + spot.y, heading: spot.heading });
    this.bus.emit('vehicle:placed', { id, place: ch.key });
    return id;
  }

  /** Whether a vehicle is at the berth its place gave it (T487): where it was put, as it was put, at anchor, nobody at its helm nor aboard. */
  private atBerth(id: Id): boolean {
    const b = this.berths.get(id);
    const got = b && this.ecs.get(id, 'origin')?.key === b.origin ? this.vehicleOf(id) : undefined;
    const p = got ? this.ecs.get(id, 'pos') : undefined;
    if (!got || !p || Math.hypot(p.x - b!.x, p.y - b!.y) > 0.05 || Math.abs(got.v.heading - b!.heading) > 0.01) return false;
    return got.v.anchored && got.v.helm === undefined && !this.wanderersAboard(id).length;
  }

  /** A vehicle leaves its berth (T487): of no place, its origin consumed, the save keeps it where it goes. */
  private leaveBerth(id: Id): void {
    const b = this.berths.get(id);
    this.berths.delete(id);
    if (b && this.ecs.get(id, 'origin')?.key === b.origin) this.consumed.add(b.origin);
  }

  /**
   * The vehicles of the Council made before T487 (ADR-0244): the modules it forged that present themselves as vehicles and have no `vehicle`
   * (the barge of `orichalcum`) take it from the kernel (`repairVehicleClaims`), and every vehicle of the Council the class of its medium
   * (T573: the «gozzo» of `neapolis` was a structure), in a commit of the kernel. Not in a mirror nor a universe that is only read.
   */
  private repairVehicleClaims(): void {
    if (this.mirror || this.bench || this.readOnly()) return;
    const { changes, repaired, reclassed } = repairVehicleClaims(this.repo.working);
    if (!repaired.length && !reclassed.length) return;
    for (const [p, content] of Object.entries(changes)) this.repo.write(p, content);
    this.applyFiles({ ...this.repo.working });
    const said = [repaired.length ? `si guidano ${repaired.join(', ')}` : '', reclassed.length ? `si disegnano come mezzi ${reclassed.join(', ')}` : ''].filter(Boolean).join('; ');
    this.repo.commit(`riparazione: ${said}`, 'kernel');
    this.log('kernel', `veicoli riparati (ciò che sembra si comporta): ${said}`);
  }

  /**
   * The capsule at every landing of a place that has just come into the world (T448, rule 10: between two lands of the void one goes only by
   * capsule): the seed's (`CAPSULE`), docked, where no vehicle is near the landing. The same guarantee as the gates: the kernel writes it,
   * nobody asks for it, no call. Not in a mirror: the world makes it, the clients see it.
   */
  private dockCapsules(ch: Chunk): void {
    if (this.mirror || this.config.nature.geography !== 'void') return;
    const m = this.modules.get(CAPSULE);
    if (!m || !this.vehicleSpecFor(m.manifest)) return;
    const S = this.config.chunkSize;
    for (const d of this.docksOf(ch.cx, ch.cy)) {
      if (Math.floor(d.x / S) !== ch.cx || Math.floor(d.y / S) !== ch.cy) continue;
      const near = this.ecs.query('vehicle', 'pos').some((e) => {
        const p = this.ecs.get(e, 'pos');
        return Math.hypot(p.x - d.x, p.y - d.y) < DOCK_NEAR;
      });
      if (near) continue;
      const taken = (o: string) => this.waitingVehicles.some((r) => r.origin === o) || this.ecs.query('origin').some((e) => this.ecs.get(e, 'origin').key === o);
      let origin = `dock:${d.island}`;
      for (let n = 2; taken(origin); n++) origin = `dock:${d.island}/${n}`;
      const id = this.spawnModuleEntity(m, d.x, d.y, undefined, origin);
      this.consumed.delete(origin);
      const v: VehicleState | undefined = this.ecs.get(id, 'vehicle');
      // Beyond the vehicles a world keeps (`MAX_VEHICLES`) it would be a thing of no place that never goes: none.
      if (!v) {
        this.ecs.destroy(id);
        this.faults.raise('kernel:capsule', `l'approdo di ${d.island} non ha la sua capsula: il mondo ha già ${MAX_VEHICLES} veicoli`);
        continue;
      }
      v.heading = d.heading;
      const fc: FormComp | undefined = this.ecs.get(id, 'form');
      if (fc) fc.yaw = d.heading;
      this.bus.emit('vehicle:docked', { id, island: d.island });
    }
  }

  /** The helm let go (T439): whoever held it is told, the vehicle keeps its anchor as it was, its course is nobody's. */
  private letGoHelm(id: Id, v: VehicleState, spec: VehicleSpec, said: 'left' | 'seized' | 'sank' = 'left'): void {
    const who = v.helm;
    delete v.helm;
    v.thrust = 0;
    v.steer = 0;
    if (who !== undefined && this.wanderersById.has(who)) this.tell(who, VEHICLE_WORDS[spec.medium][said], said === 'left' ? 'info' : 'warn');
    this.bus.emit('vehicle:helm', { id, wanderer: who, held: false });
  }

  /**
   * Words of the world to a wanderer, whoever is acting (T442): this kernel shows them as it shows every message; a session takes them to that
   * wanderer's own client (`wanderer:told`), when they come outside what the wanderer is doing (the tick: a hull that bumps, a helm let go).
   */
  private tell(who: string, text: string, tone: 'info' | 'warn' | 'good' = 'info'): void {
    this.as(who, () => this.message(text, tone));
    this.bus.emit('wanderer:told', { id: who, text, tone });
  }

  /**
   * Whether `who` may take a helm another holds (T442): in a multiplayer game the master (who frees it, as they free everything), and anyone when
   * the game says that wanderers may harm one another (`pvp`: a mutiny); else nobody. A mirror knows it is the master's by its branch.
   */
  private seizesHelm(who: string): boolean {
    if (this.gameSetup()?.pvp === true) return true;
    if (!this.manyPlayers()) return false;
    return this.mirror ? !!this.publisher : this.isMaster(who);
  }

  /**
   * «Prendi il timone» (T439): `who` (the wanderer acting), on the deck, takes the helm if it is free (theirs of another vehicle is let go) and
   * the anchor comes up. False, said in the world's words when `quiet` is not (Lua asks it at every tick), when not. In a multiplayer game (T442)
   * anyone with a body takes it, whoever moves them; one held by another only who `seizesHelm`, from the menu (never Lua).
   */
  takeHelm(id: Id, who = this.wanderer().id, quiet = false): boolean {
    const got = this.vehicleOf(id);
    // A wagon (T511) has no helm of its own: what carries it steers it.
    if (!got || this.mirror || !this.wanderersById.has(who) || this.ecs.has(id, 'carrier')) return false;
    const { v, spec } = got;
    const words = VEHICLE_WORDS[spec.medium];
    return this.as(who, () => {
      if (this.aboard() !== id) return void (quiet || this.message(words.aboard, 'warn')), false;
      if (v.helm !== undefined && v.helm !== who && (quiet || !this.seizesHelm(who))) return void (quiet || this.message(words.taken, 'warn')), false;
      if (!this.nearHelm(id)) return void (quiet || this.message(words.far, 'warn')), false;
      if (v.helm !== undefined && v.helm !== who) this.letGoHelm(id, v, spec, 'seized');
      const other = this.atHelm();
      if (other !== undefined && other !== id) this.leaveHelm(other);
      v.helm = who;
      v.anchored = false;
      delete v.bumped;
      this.message(words.took);
      this.bus.emit('vehicle:helm', { id, wanderer: who, held: true });
      return true;
    });
  }

  /**
   * Whether the wanderer acting stands at the helm of a vehicle (T440): within `HELM_REACH` tiles of a tile of the `helm` area its form marks
   * (`formDeckAreas`), in the form's own frame; a vehicle whose form marks none, or is not ready, is steered from anywhere on its deck (T439).
   */
  private nearHelm(id: Id): boolean {
    const s = this.decks.find((d) => d.id === id)?.s;
    const g = s?.form.result?.grid;
    if (!s || !g) return true;
    const helm = formDeckAreas(s.form).helm;
    if (!helm?.length) return true;
    const c = this.wandererCarpet();
    const [lx, ly] = toLocal(c.x - s.x, c.y - s.y, s.yaw);
    const tx = lx + g.X / 2 / s.form.vpt, ty = ly + g.Y / 2 / s.form.vpt;
    return helm.some(([i, j]) => Math.hypot(i + 0.5 - tx, j + 0.5 - ty) <= HELM_REACH);
  }

  /** «Lascia il timone» (T439): the wanderer acting lets go the helm they hold. */
  leaveHelm(id: Id): boolean {
    const got = this.vehicleOf(id);
    if (!got || got.v.helm !== this.wanderer().id) return false;
    this.letGoHelm(id, got.v, got.spec);
    return true;
  }

  /** «Getta l'ancora», «Leva l'ancora» (T439): who stands on the deck holds it or lets it go (the brake, on land). */
  setAnchor(id: Id, anchored: boolean): boolean {
    const got = this.vehicleOf(id);
    if (!got || this.mirror) return false;
    const words = VEHICLE_WORDS[got.spec.medium];
    if (this.aboard() !== id) return void this.message(words.aboard, 'warn'), false;
    got.v.anchored = anchored;
    this.message(anchored ? words.anchored : words.weighed);
    return true;
  }

  /**
   * What a vehicle's menu offers the wanderer acting on its deck (T439): the helm, taken or let go, the anchor, and going over the side (T442).
   * The same in a mirror (T442), from the vehicle the server sends (`EntityView.vehicle`): the server does what is chosen, and checks it.
   */
  private vehicleActions(id: Id): ActionOption[] {
    const got = this.vehicleOf(id);
    const me = this.wanderer().id;
    if (!got) return [];
    const { v, spec } = got;
    const w = VEHICLE_WORDS[spec.medium];
    // Beside it (T448): climbing aboard, from the head of a pier, the edge of a land, the ground beside a cart.
    if (this.aboard() !== id) return this.canBoard(id) ? [{ id: 'board', label: w.board, enabled: true }] : [];
    const out: ActionOption[] = [];
    // Under way (T449): where it goes, and nothing else but the controls let go.
    if (v.transit) {
      const to = this.destinationName(v.transit.to);
      out.push({ id: 'transit', label: TRAVEL_WORDS.under(to), enabled: false, reason: TRAVEL_WORDS.under(to) });
      if (v.helm === me) out.push({ id: 'unhelm', label: w.leave, enabled: true });
      return out;
    }
    // The courses of the voyage (T449): at the controls of a vehicle of the void, every body but the one it is at.
    if (v.helm === me && spec.medium === 'void' && this.planets().length) {
      const here = this.bandAt(this.ecs.get(id, 'pos').x);
      for (const d of destinations(this.config.nature, this.config.seed, languageOf(this.files))) if (d.band !== here) out.push({ id: `travel:${d.band}`, label: TRAVEL_WORDS.course(d.name), enabled: true });
    }
    // A wagon (T511): what carries it steers it; from its deck only over the side.
    if (this.ecs.has(id, 'carrier')) return [{ id: 'over', label: w.over, enabled: true }];
    if (v.helm === me) out.push({ id: 'unhelm', label: w.leave, enabled: true });
    else {
      // Its helm where its form marks one (T440): from elsewhere on the deck the menu says where it is.
      const reason = v.helm !== undefined && !this.seizesHelm(me) ? w.taken : !this.nearHelm(id) ? w.far : undefined;
      out.push({ id: 'helm', label: w.take, enabled: reason === undefined, ...(reason ? { reason } : {}) });
    }
    out.push(v.anchored ? { id: 'weigh', label: w.weigh, enabled: true } : { id: 'anchor', label: w.anchor, enabled: true });
    out.push({ id: 'over', label: w.over, enabled: true });
    return out;
  }

  /** A vehicle for Lua (T439, `world.vehicle`): a copy of what it is now; the helmsman and who is aboard as their bodies. */
  private vehicleView(id: number): unknown {
    const got = this.vehicleOf(id);
    if (!got) return undefined;
    const { v, spec } = got;
    const body = (w: string) => this.wanderersById.get(w)?.entity;
    const helm = v.helm !== undefined ? body(v.helm) : undefined;
    return {
      heading: v.heading,
      speed: v.speed,
      turn: v.turn,
      thrust: v.thrust,
      steer: v.steer,
      power: v.power,
      anchored: v.anchored,
      bumped: !!v.bumped,
      medium: spec.medium,
      max: spec.speed,
      hull: v.hull,
      aboard: this.wanderersAboard(id).map(body).filter((e): e is Id => e !== undefined),
      ...(helm !== undefined ? { helm } : {}),
    };
  }

  /**
   * What Lua asks of a vehicle (T439, `world.vehicle_set`): thrust and steer −1…1 while nobody holds the helm (the helmsman's keys win), the
   * power 0…1 (the wind in the sail, the oars), the anchor, the helm for a wanderer of this kernel on its deck or `false` to let it go. Never
   * where it is (rule 1): the kernel moves it. What is not a value is ignored; false if `id` is not a vehicle, or in a mirror.
   */
  private askVehicle(id: number, ask: { thrust?: unknown; steer?: unknown; power?: unknown; anchored?: unknown; helm?: unknown }): boolean {
    if (this.mirror) return false;
    const got = this.vehicleOf(id);
    if (!got) return false;
    const { v, spec } = got;
    const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
    const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
    if (v.helm === undefined) {
      if (num(ask.thrust)) v.thrust = clamp(ask.thrust, -1, 1);
      if (num(ask.steer)) v.steer = clamp(ask.steer, -1, 1);
    }
    if (num(ask.power)) v.power = clamp(ask.power, 0, 1);
    if (typeof ask.anchored === 'boolean') v.anchored = ask.anchored;
    if (ask.helm === false && v.helm !== undefined) this.letGoHelm(id, v, spec);
    else if (num(ask.helm)) {
      const who = this.wandererOf(ask.helm);
      if (who === undefined) return false;
      if (v.helm !== who && !this.takeHelm(id, who, true)) return false;
    }
    return true;
  }

  // --- Hulls and wrecks (T444, ADR-0333) -----------------------------------------------------------------------------------------

  /** The wrecks of a save whose module is not here (T444): they wait in it, their containers by their origin. */
  private waitingWrecks: WreckRecord[] = [];
  /** When a vehicle's blow was last said (T444), by vehicle and what was said: said again only after a while. */
  private hitSaid = new Map<string, number>();

  /** Says a vehicle's word to who acts, or to a wanderer (T444), once in a while: a module that strikes at every tick does not fill the log. */
  private sayOnce(key: string, say: () => void): void {
    const last = this.hitSaid.get(key);
    if (last !== undefined && this.time - last <= BUMP_EVERY) return;
    this.hitSaid.set(key, this.time);
    say();
  }

  /**
   * Whether a blow may reach a vehicle (T444, § 5 of `docs/design/acqua-spazio.md`): alone, always; in a multiplayer game where wanderers may not
   * harm one another (no `pvp`), never one that another wanderer stands on, rides or steers: who acts may break only their own, or nobody's.
   */
  private mayHarmVehicle(id: Id): boolean {
    if (!this.manyPlayers() || this.gameSetup()?.pvp === true) return true;
    const me = this.wanderer().id;
    const riders = new Set(this.wanderersAboard(id));
    const helm = this.vehicleOf(id)?.v.helm;
    if (helm !== undefined) riders.add(helm);
    return [...riders].every((w) => w === me);
  }

  /**
   * A blow to a vehicle's hull (T444, `world.vehicle_damage`; the effect `destroy` with `whole`, all of it whatever its toughness): `amount`
   * (at most `MAX_BLOW`) divided by its toughness, a negative one mends it; a bump never strikes. At 0 it leaves its wreck (`wreckVehicle`).
   * What is left of the hull; undefined when the blow is not taken: not a vehicle, a mirror, not a number, or a vehicle another wanderer is on
   * without `pvp` (said to who acts).
   */
  private damageVehicle(id: number, amount: unknown, whole = false): number | undefined {
    if (this.mirror) return undefined;
    const got = this.vehicleOf(id);
    if (!got || typeof amount !== 'number' || !Number.isFinite(amount)) return undefined;
    const { v, spec } = got;
    const words = VEHICLE_WORDS[spec.medium];
    if (amount > 0 && !this.mayHarmVehicle(id)) {
      const me = this.wanderer().id;
      this.sayOnce(`${id}:spared:${me}`, () => this.message(words.spared, 'warn'));
      return undefined;
    }
    const before = v.hull;
    v.hull = whole && amount > 0 ? 0 : hullAfter(v.hull, amount, spec.toughness);
    if (v.hull < before) {
      this.bus.emit('vehicle:damaged', { id, hull: v.hull });
      if (v.hull > 0) for (const w of this.wanderersAboard(id)) this.sayOnce(`${id}:hit:${w}`, () => this.tell(w, words.hit, 'warn'));
    }
    if (v.hull <= 0) this.wreckVehicle(id);
    return v.hull;
  }

  /**
   * A vehicle whose hull is gone (T444, ADR-0333): whoever holds its helm lets it go and whoever rides it comes off, whoever is aboard hears it
   * and is in the water (or on the ground) where they stood, its deck gone from under them; what it carried (its hold, what lay on its deck) goes
   * into its wreck, which takes its place with its look and, on the water, goes down in `sink` seconds. Its origin stays consumed: no place
   * makes it again. Not in a mirror.
   */
  private wreckVehicle(id: Id): void {
    const got = this.vehicleOf(id);
    const p = this.ecs.get(id, 'pos');
    if (!got || this.mirror || !Number.isFinite(p?.x) || !Number.isFinite(p?.y)) return;
    const { v, spec } = got;
    const module = String(this.ecs.get(id, 'module')?.id);
    const vessel: string = this.ecs.get(id, 'origin')?.key ?? this.freshOrigin(module, p);
    const aboard = this.wanderersAboard(id);
    const helm = v.helm;
    if (helm !== undefined) this.letGoHelm(id, v, spec, 'sank');
    for (const w of aboard) if (w !== helm) this.tell(w, VEHICLE_WORDS[spec.medium].sank, 'warn');
    for (const e of this.ecs.query('carrier')) if (this.ecs.get(e, 'carrier')?.by === id) this.release(e, 'gone');
    // What it carried: its hold, then what lay on its deck.
    const cargo: Slot[] = [];
    for (const s of this.fillContainer(id)?.inv.slots ?? []) if (s) cargo.push(s);
    for (const e of this.thingsAboard(id, { x: p.x, y: p.y, heading: v.heading })) cargo.push(...this.cargoOf(e));
    const heading = v.heading;
    this.consumed.add(vessel);
    this.berths.delete(id);
    this.savedContainers.delete(vessel);
    this.ecs.destroy(id);
    const water = spec.medium === 'water';
    const col = Math.floor(p.x), row = Math.floor(p.y);
    const bed = water && this.hasBedAt(col) && this.isClearWater(this.tileAt(col, row)) ? this.bedAt(p.x, p.y) : undefined;
    const base = this.modules.get(WRECK)?.manifest.container?.size ?? 12;
    const inv = newInventory(Math.max(1, Math.min(MAX_WRECK_SLOTS, Math.max(base, cargo.length))));
    for (const s of cargo) putSlot(inv, s, this.itemSpec(s.item));
    this.savedContainers.set(wreckOrigin(vessel), { inv, filled: true });
    const wreck = this.spawnWreck({ module, vessel, x: p.x, y: p.y, heading, water, ...(bed !== undefined ? { bed } : {}) }, water ? spec.sink : 0);
    this.rebuildSolids();
    this.npc.forgetWays();
    this.bus.emit('vehicle:sunk', { id, ...(wreck !== undefined ? { wreck } : {}) });
  }

  /**
   * What a thing that lay on a deck leaves to its wreck (T444), and it goes with the vehicle: an item as it lay; a thing one takes as itself, its
   * container with it (as taking it, T292); anything else what its container held.
   */
  private cargoOf(e: Id): Slot[] {
    const out: Slot[] = [];
    const pk = this.ecs.get(e, 'pickup');
    const origin: string | undefined = this.ecs.get(e, 'origin')?.key;
    const box = pk ? undefined : this.fillContainer(e);
    const m = pk ? undefined : this.takeableOf(e);
    if (pk && typeof pk.item === 'string') out.push({ item: pk.item, count: Math.max(1, Math.floor(Number(pk.count) || 1)), ...(pk.inv ? { inv: pk.inv } : {}) });
    else if (m) {
      const at = origin ?? this.freshOrigin(m.id, this.ecs.get(e, 'pos'));
      const fc: FormComp | undefined = this.ecs.get(e, 'form');
      const parts = readParts(this.ecs.componentsOf(e));
      if (box) this.savedContainers.set(at, { inv: clone(box.inv), filled: true });
      out.push({ item: thingItem(m.id), count: 1, thing: { origin: at, ...(fc && Number.isInteger(fc.seed) ? { seed: fc.seed } : {}), ...(parts ? { parts } : {}) } });
    } else for (const s of box?.inv.slots ?? []) if (s) out.push(s);
    if (origin) {
      this.consumed.add(origin);
      this.moved.delete(origin);
    }
    this.ecs.destroy(e);
    return out;
  }

  /**
   * A wreck comes into the world (T444): the seed's `object.wreck` wearing the look of the vehicle it was (the generic wreck's own if that
   * module is gone), turned as it headed, on the seabed under it where it has one; `sink` seconds to go down. Its container is kept by its
   * origin. Without the module it waits in the save. Undefined if it does not come.
   */
  private spawnWreck(r: WreckRecord, sink = 0): Id | undefined {
    const origin = wreckOrigin(r.vessel);
    this.consumed.add(origin);
    this.consumed.add(r.vessel);
    const entry = this.modules.get(WRECK);
    if (!entry || entry.manifest.kind !== 'entity') {
      this.waitingWrecks = [...this.waitingWrecks.filter((w) => w.vessel !== r.vessel), r].slice(-MAX_WRECKS);
      return undefined;
    }
    if (this.ecs.query('wreck').some((e) => this.ecs.get(e, 'wreck')?.vessel === r.vessel)) return undefined;
    const id = this.spawnModuleEntity(entry, r.x, r.y, undefined, origin);
    const was = this.modules.get(r.module)?.manifest;
    const fc: FormComp = { ...(was ? this.formFor(was, r.vessel) : this.ecs.get(id, 'form')), yaw: r.heading };
    this.ecs.set(id, 'form', fc);
    const s = Number.isFinite(sink) && sink > 0 ? sink : 0;
    this.ecs.set(id, 'wreck', { of: r.module, vessel: r.vessel, water: r.water, sink: s, left: s } satisfies WreckComp);
    if (r.bed !== undefined) {
      this.ecs.get(id, 'pos').z = r.bed;
      this.ecs.set(id, 'below', { z: r.bed });
    }
    return id;
  }

  /** The wrecks go down (T444): what is left of their sinking, in the world and in a mirror between two words of the server. */
  private wreckTick(dt: number): void {
    if (!(dt > 0) || !Number.isFinite(dt)) return;
    for (const id of this.ecs.query('wreck')) {
      const w: WreckComp | undefined = this.ecs.get(id, 'wreck');
      if (w && w.left > 0) w.left = Math.max(0, (Number.isFinite(w.left) ? w.left : 0) - dt);
    }
  }

  /** The wrecks as the save keeps them (T444): those waiting for their module, then those in the world where they lie. */
  private wrecksToSave(): WreckRecord[] {
    const r4 = (v: number) => Math.round(v * 10000) / 10000;
    const out: WreckRecord[] = [];
    for (const id of this.ecs.query('wreck', 'pos')) {
      const w: WreckComp | undefined = this.ecs.get(id, 'wreck');
      const p = this.ecs.get(id, 'pos');
      if (!w || typeof w.of !== 'string' || typeof w.vessel !== 'string' || !Number.isFinite(p?.x) || !Number.isFinite(p?.y)) continue;
      const yaw = Number(this.ecs.get(id, 'form')?.yaw);
      const bed = this.ecs.get(id, 'below')?.z;
      out.push({ module: w.of, vessel: w.vessel, x: r4(p.x), y: r4(p.y), heading: Number.isFinite(yaw) ? r4(yaw) : 0, water: w.water === true, ...(Number.isFinite(bed) ? { bed: r4(bed) } : {}) });
    }
    return [...this.waitingWrecks, ...out].slice(-MAX_WRECKS);
  }

  /** The wrecks of the save (T444) lie where they lay, gone down; a module gone: the record waits. */
  private restoreWrecks(list: unknown): void {
    this.waitingWrecks = [];
    for (const r of readWrecks(list)) this.spawnWreck(r);
  }

  /** What is left of a vehicle's hull (T444), 0…100; undefined if `id` is not a vehicle. */
  hullLeft(id: Id): number | undefined {
    return this.vehicleOf(id)?.v.hull;
  }

  // --- Vehicles in a multiplayer game (T442) ---------------------------------------------------------------------------------------

  /** Where a vehicle is (T442): its middle (carpet space) and its heading; undefined if `id` is not one. A client's steps on a deck are in its frame. */
  vehiclePose(id: Id): VehiclePose | undefined {
    const got = this.vehicleOf(id);
    const p = got ? this.ecs.get(id, 'pos') : undefined;
    return got && Number.isFinite(p?.x) && Number.isFinite(p?.y) ? { x: p.x, y: p.y, heading: got.v.heading } : undefined;
  }

  /**
   * A vehicle as the clients see it (T442, `EntityView.vehicle`, a list as rule 8f wants): its heading, its way and its turn, which their mirror
   * carries it on with between two updates, the anchor and who holds the helm, which make its menu there. Undefined if `id` is not one.
   */
  vehicleSeen(id: Id): VehicleView | undefined {
    const got = this.vehicleOf(id);
    if (!got) return undefined;
    const r = (n: number, d: number) => Math.round(n * d) / d;
    const { v } = got;
    const tr = v.transit;
    return {
      heading: r(v.heading, 1e5),
      speed: r(v.speed, 1e3),
      turn: r(v.turn, 1e4),
      anchored: v.anchored,
      ...(v.helm !== undefined ? { helm: v.helm } : {}),
      // A voyage (T449): where from and to, how far it has gone; the client shows it, the server moves it.
      ...(tr ? { transit: { from: tr.from, to: tr.to, t: r(tr.t, 1e2), total: tr.total, ...(tr.jumped ? { jumped: true } : {}) } } : {}),
    };
  }

  /**
   * The deck an entity is carried on (T442), and where on it (its frame): a wanderer's body where its wanderer stands, a thing where it lies,
   * as `vehicleTick` carries them (never someone of the world, a building, a vehicle). What a client draws relative to the vehicle its mirror
   * carries on itself, so that what stands on a deck does not tremble on it.
   */
  carriedOn(entity: Id): { vehicle: Id; lx: number; ly: number } | undefined {
    // What something carries (T511) goes to a client where its carrier holds it (`carrierSeen`), not on a deck.
    if (!this.decks.length || !this.ecs.alive.has(entity) || this.ecs.has(entity, 'vehicle') || this.ecs.has(entity, 'carrier')) return undefined;
    const who = this.wandererOf(entity);
    let vehicle: Id | undefined;
    let at: { x: number; y: number } | undefined;
    if (who !== undefined) {
      if (!this.inWorld(who)) return undefined;
      vehicle = this.as(who, () => this.aboard());
      at = this.wandererAt(who);
    } else {
      if (NOT_CARGO.some((c) => this.ecs.has(entity, c))) return undefined;
      const p = this.ecs.get(entity, 'pos');
      if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y)) return undefined;
      vehicle = this.deckAt(p.x, p.y, p.z);
      at = p;
    }
    const pose = vehicle !== undefined ? this.vehiclePose(vehicle) : undefined;
    if (!pose || !at) return undefined;
    const [lx, ly] = onDeck(pose, at.x, at.y);
    return { vehicle: vehicle!, lx, ly };
  }

  /**
   * A mirror's vehicle goes where its client carries it (T442: the thin client carries on what the server said, `coast`): its middle and its
   * heading; the wanderer of this mirror who stands on its deck goes and turns with it, as the server carries them, and at its helm looks where
   * its bow points. Only in a mirror: in the world the kernel moves its vehicles (`vehicleTick`).
   */
  carryMirrored(id: Id, to: VehiclePose): void {
    if (!this.mirror || ![to.x, to.y, to.heading].every(Number.isFinite)) return;
    const got = this.vehicleOf(id);
    const p = got ? this.ecs.get(id, 'pos') : undefined;
    if (!got || !Number.isFinite(p?.x) || !Number.isFinite(p?.y)) return;
    const heading = ((to.heading % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const from: Pose = { x: p.x, y: p.y, heading: got.v.heading };
    const aboard = this.wanderersAboard(id);
    p.x = to.x;
    p.y = to.y;
    got.v.heading = heading;
    const fc: FormComp | undefined = this.ecs.get(id, 'form');
    if (fc) fc.yaw = heading;
    if (!this.decks.some((d) => d.id === id)) return;
    this.reindexVehicles(new Set([id]));
    this.carryAboard({ id, from, to: { x: to.x, y: to.y, heading }, aboard, things: [] });
    if (got.v.helm === this.wanderer().id) {
      const pl = this.wandererComp();
      if (pl) pl.facing = facingOf(heading);
    }
  }

  /** The vehicle an entity stands on (T439, `world.vehicle_of`): a wanderer's body where its wanderer is, a thing where it lies. */
  private vehicleUnder(id: number): Id | undefined {
    if (!this.ecs.alive.has(id) || this.ecs.has(id, 'vehicle')) return undefined;
    const who = this.wandererOf(id);
    if (who !== undefined) return this.inWorld(who) ? this.as(who, () => this.aboard()) : undefined;
    const p = this.ecs.get(id, 'pos');
    return p ? this.deckAt(p.x, p.y, p.z) : undefined;
  }

  // --- Carried by (T511, ADR-0298): an entity anchors its motion to another's -------------------------------------------------------

  /** What carries an entity now and where on it (T511): the component read without trusting it; undefined if nothing does. */
  carrierOf(id: Id): Carrier | undefined {
    const raw = this.ecs.alive.has(id) ? this.ecs.get(id, 'carrier') : undefined;
    return raw ? saneCarrier(raw) : undefined;
  }

  /** What an entity carries now (T511), directly: the entities whose carrier it is. */
  carriedBy(by: Id): Id[] {
    return this.ecs.query('carrier').filter((e) => this.ecs.get(e, 'carrier')?.by === by);
  }

  /** Who carries whom now (T511): by carrier, the entities it carries. */
  private carriedIndex(): Map<Id, Id[]> {
    const out = new Map<Id, Id[]>();
    for (const e of this.ecs.query('carrier')) {
      const by = this.ecs.get(e, 'carrier')?.by;
      if (Number.isInteger(by)) (out.get(by) ?? out.set(by, []).get(by)!).push(e);
    }
    return out;
  }

  /** The wanderers whose body something carries now (T511): they do not walk, their keys are the world's code's to read. */
  private carriedWanderers(): Set<string> {
    const out = new Set<string>();
    if (!this.ecs.query('carrier').length) return out;
    for (const w of this.wanderersById.values()) if (this.ecs.has(w.entity, 'carrier')) out.add(w.id);
    return out;
  }

  /**
   * Where an entity is for what it carries (T511): its middle (carpet space), the height of its feet, where it faces. A wanderer by their carpet,
   * their feet where the renderer draws them (in the air of a jump, on a climb), facing their quarter; a vehicle by its heading; in a mirror
   * another wanderer by the quarter the server says; anything else by the yaw of its form. Undefined for what is not in the world.
   */
  carrierPose(id: Id): CarrierPose | undefined {
    if (!this.ecs.alive.has(id)) return undefined;
    const who = this.wandererOf(id);
    if (who !== undefined) {
      const at = this.wandererAt(who);
      if (!at || !Number.isFinite(at.x) || !Number.isFinite(at.y)) return undefined;
      return this.as(who, () => {
        const p = this.wandererPos();
        const z = this.climbing()?.y ?? this.jumping()?.y ?? (Number.isFinite(p.z) ? p.z! : this.groundAt(at.x, at.y));
        return { x: at.x, y: at.y, z, heading: headingOfFacing(at.facing) };
      });
    }
    const p = this.ecs.get(id, 'pos');
    if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y)) return undefined;
    const v = this.ecs.get(id, 'vehicle');
    const facing = this.ecs.get(id, 'remote')?.facing;
    const yaw = Number.isFinite(v?.heading) ? v.heading : facing ? headingOfFacing(facing) : Number(this.ecs.get(id, 'form')?.yaw);
    return { x: p.x, y: p.y, z: Number.isFinite(p.z) ? p.z : this.groundAt(p.x, p.y), heading: Number.isFinite(yaw) ? yaw : 0 };
  }

  /**
   * The chain an entity is in (T511): its root (who carries it, and who carries that one, up to who is carried by nobody) and all the root
   * carries, all the way down. They go together: none of them stops another.
   */
  private carryGroup(id: Id): Set<Id> {
    const up = carrierChain(id, (e) => this.carrierOf(e)?.by) ?? [];
    const root = up.length ? up[up.length - 1] : id;
    const under = this.carriedIndex();
    const out = new Set<Id>([root, id]);
    const queue = [root];
    while (queue.length)
      for (const e of under.get(queue.shift()!) ?? [])
        if (!out.has(e)) {
          out.add(e);
          queue.push(e);
        }
    return out;
  }

  /** Runs `fn` with the solids of `ids` out of the index of solids (T511), put back after whatever `fn` does: what goes together does not stop itself. */
  private withoutSolids<T>(ids: ReadonlySet<Id>, fn: () => T): T {
    const forms: Array<[string, SolidForm]> = [];
    const tiles: string[] = [];
    for (const id of ids) {
      const o = this.solidOwners.get(id);
      if (o === undefined) continue;
      if (typeof o === 'string') {
        if ((this.tileOwners.get(o) ?? []).every((e) => ids.has(e)) && this.solidTiles.delete(o)) tiles.push(o);
        continue;
      }
      for (let cy = Math.floor(o.y - o.form.reach); cy <= Math.floor(o.y + o.form.reach); cy++)
        for (let cx = Math.floor(o.x - o.form.reach); cx <= Math.floor(o.x + o.form.reach); cx++) {
          const key = `${cx},${cy}`;
          const list = this.solidForms.get(key);
          const i = list ? list.indexOf(o) : -1;
          if (i < 0) continue;
          list!.splice(i, 1);
          forms.push([key, o]);
        }
    }
    try {
      return fn();
    } finally {
      for (const t of tiles) this.solidTiles.add(t);
      for (const [key, s] of forms) (this.solidForms.get(key) ?? this.solidForms.set(key, []).get(key)!).push(s);
    }
  }

  /** Whether the body of someone of the world, or a solid thing, is free at a point (T511): as `free` (they do not swim), but a deck under it carries it. */
  private bodyFreeOf(x: number, y: number, r: number, z?: number): boolean {
    if (![x, y, r].every(Number.isFinite)) return false;
    let decked = false;
    for (const [dx, dy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      if (this.decks.length && this.deckAt(x + dx, y + dy, z, DECK_STEP) !== undefined) decked = true;
      else if (!this.freeTile(Math.floor(x + dx), Math.floor(y + dy))) return false;
    }
    if (!decked && this.acrossRise(x, y, r)) return false;
    return !this.formBlocks(x, y, r, z);
  }

  /**
   * Whether an entity carried may be at a point (T511, rule 10): where a body of its kind may stand. A wanderer as their body (`bodyFree`: the
   * water they swim, a rise beyond the step, the models at the height of the feet, a deck); a vehicle with its hull (`hullFits`); someone of the
   * world or a solid thing with its body, as the people walk (they do not swim; a deck carries them); a thing without a body where no wall is.
   */
  private carriedFits(id: Id, at: CarrierPose, group: ReadonlySet<Id>): boolean {
    const r = Number(this.ecs.get(id, 'body')?.r);
    const who = this.wandererOf(id);
    if (who !== undefined) return this.as(who, () => this.bodyFree(at.x, at.y, r > 0 ? r : BODY_R, at.z));
    const spec = this.ecs.has(id, 'vehicle') ? this.vehicleSpec(id) : undefined;
    if (spec) return this.hullFits(id, spec, { x: at.x, y: at.y, heading: at.heading }, group);
    if (this.ecs.has(id, 'body')) return this.bodyFreeOf(at.x, at.y, r > 0 ? r : 0.25, at.z);
    const col = Math.floor(at.x), row = Math.floor(at.y);
    const t = this.tileAt(col, row);
    const def = t ? this.palette[t] : undefined;
    return !!def && !(def.solid && def.layer !== 'liquid') && !this.solidTiles.has(`${col},${row}`);
  }

  /** Whether the way from where an entity carried is to where it goes is free (T511): every `CARRY_STEP` of it, and its end. */
  private carriedWay(id: Id, from: CarrierPose, to: CarrierPose, group: ReadonlySet<Id>): boolean {
    const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / CARRY_STEP));
    const dh = turnBetween(from.heading, to.heading);
    for (let i = 1; i <= n; i++) {
      const s = i / n;
      if (!this.carriedFits(id, { x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * s, z: from.z + (to.z - from.z) * s, heading: from.heading + dh * s }, group)) return false;
    }
    return true;
  }

  /**
   * An entity carried goes to its point (T511): a wanderer on their carpet (`shiftWanderer`), their feet there, facing where it faces; a vehicle
   * with who stands on its deck and what lies on it, as when it moves (`carryAboard`, `pushAside`); anything else with its height, its turn and
   * its place (what lies there goes when that place goes).
   */
  private moveCarried(id: Id, to: CarrierPose): void {
    const who = this.wandererOf(id);
    if (who !== undefined)
      return this.as(who, () => {
        const c = this.wandererCarpet();
        this.shiftWanderer(to.x - c.x, to.y - c.y);
        this.wandererPos().z = to.z;
        const pl = this.wandererComp();
        if (pl) pl.facing = facingOf(to.heading);
      });
    const p = this.ecs.get(id, 'pos');
    if (!p) return;
    const fc: FormComp | undefined = this.ecs.get(id, 'form');
    const got = this.ecs.has(id, 'vehicle') ? this.vehicleOf(id) : undefined;
    if (got) {
      // A wagon (T511): who stands on it, and what lies on it, where they were before it went.
      const from: Pose = { x: p.x, y: p.y, heading: got.v.heading };
      const aboard = this.wanderersAboard(id);
      const things = this.thingsAboard(id, from);
      Object.assign(p, { x: to.x, y: to.y, z: to.z });
      got.v.heading = to.heading;
      if (fc) fc.yaw = to.heading;
      if (this.berths.has(id)) this.leaveBerth(id);
      if (!this.decks.some((d) => d.id === id)) return;
      const m: VehicleMove = { id, from, to: { x: to.x, y: to.y, heading: to.heading }, aboard, things };
      this.reindexVehicles(new Set([id]));
      this.carryAboard(m);
      this.pushAside(m);
      return;
    }
    Object.assign(p, { x: to.x, y: to.y, z: to.z });
    if (fc) fc.yaw = to.heading;
    const ch = this.ecs.get(id, 'chunk');
    const S = this.config.chunkSize;
    if (ch) ch.key = this.chunkKey(Math.floor(p.x / S), Math.floor(p.y / S));
  }

  /**
   * `id` is carried by `by` from now on (T511, ADR-0298): at a point of its frame (`at`; what it does not say: where `id` is now, as it stands),
   * within `CARRY_REACH` of its middle and `CARRY_LIFT` over its feet. Never a building, a rune, a piece of an interior, the carpet; never itself,
   * in a circle (`by` carried, all the way up, by `id`), in a chain longer than `MAX_CHAIN`, beyond `MAX_CARRIED` in the world, farther than
   * `HOLD_REACH`. A wanderer only by their own doing: in a multiplayer game the body of the one acting (an action of theirs), never another's
   * (nobody is carried where they do not want to go); alone, any (the world's code is theirs to break); never in a jump, on a climb, dying, out of
   * the world. Where it goes, and the way there, a place its body may be (rule 10). A vehicle carried is nobody's to steer. False (said when
   * `say`) when not; in a mirror always: the server carries.
   */
  carry(id: Id, by: Id, at: Partial<Pick<Carrier, 'lx' | 'ly' | 'lz' | 'yaw'>> & { leave?: unknown } = {}, say = false): boolean {
    const no = (why: keyof typeof CARRY_WORDS) => {
      if (say) this.message(CARRY_WORDS[why], 'warn');
      return false;
    };
    if (this.mirror || id === by || !this.ecs.alive.has(id) || !this.ecs.alive.has(by)) return false;
    if (NOT_CARRIED.some((c) => this.ecs.has(id, c) || this.ecs.has(by, c)) || [...this.singletons.values()].some((s) => s === id || s === by)) return false;
    const who = this.wandererOf(id);
    if (who !== undefined) {
      if (this.manyPlayers() && !(this.acting > 0 && this.wanderer().id === who)) return false;
      if (!this.inWorld(who) || this.dying.has(who) || this.ecs.has(id, 'jump') || this.ecs.has(id, 'climb') || this.ecs.has(id, 'dive')) return no('busy');
    }
    const bearer = this.wandererOf(by);
    if (bearer !== undefined && !this.inWorld(bearer)) return false;
    // No circle and no chain beyond the kernel's: `by` and its carriers up, and the longest chain `id` carries down.
    const up = carrierChain(by, (e) => this.carrierOf(e)?.by);
    if (!up || up.includes(id) || up.length + 1 + heightUnder(id, this.carriedIndex()) > MAX_CHAIN) return false;
    if (!this.ecs.has(id, 'carrier') && this.ecs.query('carrier').length >= MAX_CARRIED) return false;
    const pose = this.carrierPose(by), from = this.carrierPose(id);
    if (!pose || !from) return false;
    if (Math.hypot(from.x - pose.x, from.y - pose.y) > HOLD_REACH) return no('far');
    const here = offsetOf(pose, from);
    const c = saneCarrier({ by, lx: at.lx ?? here.lx, ly: at.ly ?? here.ly, lz: at.lz ?? here.lz, yaw: at.yaw ?? here.yaw, leave: leaveWords(at.leave) });
    if (!c) return false;
    const had = this.ecs.get(id, 'carrier');
    this.ecs.set(id, 'carrier', c);
    const group = this.carryGroup(id);
    const to = carriedAt(pose, c);
    if (!this.withoutSolids(group, () => this.carriedWay(id, from, to, group))) {
      if (had) this.ecs.set(id, 'carrier', had);
      else this.ecs.remove(id, 'carrier');
      return no('blocked');
    }
    // A wagon (T511): what carries it steers it, nobody at its helm.
    const got = this.ecs.has(id, 'vehicle') ? this.vehicleOf(id) : undefined;
    if (got) {
      if (got.v.helm !== undefined) this.letGoHelm(id, got.v, got.spec);
      Object.assign(got.v, { speed: 0, turn: 0, thrust: 0, steer: 0, anchored: true });
    }
    this.moveCarried(id, to);
    this.bus.emit('carrier:carried', { id, by });
    return true;
  }

  /**
   * `id` is carried no more (T511): it stays where it is and comes down onto what is under it (`settleHeights`). A wanderer hears why (their word,
   * what stopped them, who carried them gone; nothing when the world's code lets them go: it says what it says), and their client where the server
   * has them (`wanderer:pushed`). False if nothing carried it.
   */
  release(id: Id, why: ReleaseWhy = 'command'): boolean {
    const raw = this.ecs.get(id, 'carrier');
    if (!raw) return false;
    this.ecs.remove(id, 'carrier');
    const who = this.wandererOf(id);
    if (who !== undefined) {
      const words = why === 'command' ? `${leaveWords(raw.leave) ?? CARRY_WORDS.leave}.` : why === 'blocked' ? CARRY_WORDS.slipped : why === 'gone' ? CARRY_WORDS.dropped : undefined;
      if (words) this.tell(who, words, why === 'command' ? 'info' : 'warn');
      this.bus.emit('wanderer:pushed', { id: who });
    }
    this.bus.emit('carrier:released', { id, by: raw.by, why });
    return true;
  }

  /** «Scendi» (T511): the wanderer acting lets go of what carries them, always: nobody is carried where they do not want to go. */
  releaseMe(): boolean {
    return !this.mirror && this.release(this.wandererEntity, 'command');
  }

  /** What the menu of `id` offers the wanderer acting about being carried (T511): getting off, when `id` carries them; always there. */
  private carryActions(id: Id): ActionOption[] {
    const c = this.carrierOf(this.wandererEntity);
    // The saddle of a vehicle (T512): its menu says getting off, beside it (`leaveDeck`).
    if (c?.by === id && this.vehicleOf(id)) return [];
    return c?.by === id ? [{ id: 'release', label: c.leave ?? CARRY_WORDS.leave, enabled: true }] : [];
  }

  /**
   * What is carried goes with who carries it (T511, ADR-0298), once everything else has moved this tick (the vehicles, the systems, the jumps
   * and the climbs): from the roots of the chains down, each to its point of its carrier, where a body of its kind may be and by a way it may go
   * (rule 10); else it stays where it was, let go. Who carries gone or out of the world, what it carried stays; a chain that closes or is longer
   * than the kernel's is broken (rule 7). Never in a mirror: the server carries, its mirror shows it (`showCarried`).
   */
  private carryTick(): void {
    const all = this.ecs.query('carrier');
    if (!all.length || this.mirror) return;
    const depth = new Map<Id, number>();
    for (const e of all) {
      const up = carrierChain(e, (x) => this.carrierOf(x)?.by);
      if (up) depth.set(e, up.length);
      else this.release(e, 'gone');
    }
    for (const e of [...depth.keys()].sort((a, b) => depth.get(a)! - depth.get(b)!)) if (this.ecs.has(e, 'carrier')) this.carryOne(e);
  }

  /** One entity carried, at its turn of `carryTick` (T511): to its point, or let go. */
  private carryOne(id: Id): void {
    const c = this.carrierOf(id);
    if (!c) return void this.ecs.remove(id, 'carrier');
    const who = this.wandererOf(id), bearer = this.wandererOf(c.by);
    const pose = bearer !== undefined && !this.inWorld(bearer) ? undefined : this.carrierPose(c.by);
    if (!pose || NOT_CARRIED.some((x) => this.ecs.has(c.by, x)) || (who !== undefined && (!this.inWorld(who) || this.dying.has(who)))) return void this.release(id, 'gone');
    const from = this.carrierPose(id);
    if (!from) return void this.release(id, 'gone');
    const to = carriedAt(pose, c);
    if (Math.abs(to.x - from.x) < 1e-9 && Math.abs(to.y - from.y) < 1e-9 && Math.abs(to.z - from.z) < 1e-9 && Math.abs(turnBetween(from.heading, to.heading)) < 1e-9) return;
    // Farther than a tick may carry (a door, a voyage, Lua putting who carries elsewhere): what it carried stays.
    if (Math.hypot(to.x - from.x, to.y - from.y) > MAX_LEAP) return void this.release(id, 'blocked');
    const group = this.carryGroup(id);
    if (!this.withoutSolids(group, () => this.carriedWay(id, from, to, group))) return void this.release(id, 'blocked');
    this.moveCarried(id, to);
  }

  /**
   * A mirror shows what is carried where its carrier is here (T511): the thin client says who carries what (`carrier`, by the entities of this
   * mirror) and this puts each, from the roots down, at its point of its carrier as the mirror has it, so that it does not tremble on it; a
   * vehicle with who stands on its deck (`carryMirrored`), this mirror's own wanderer on their carpet. Nothing is let go here: the server decides.
   */
  showCarried(): void {
    if (!this.mirror) return;
    const all = this.ecs.query('carrier');
    if (!all.length) return;
    const depth = new Map<Id, number>();
    for (const e of all) {
      const up = carrierChain(e, (x) => this.carrierOf(x)?.by);
      if (up) depth.set(e, up.length);
    }
    for (const e of [...depth.keys()].sort((a, b) => depth.get(a)! - depth.get(b)!)) {
      const c = this.carrierOf(e);
      const pose = c ? this.carrierPose(c.by) : undefined;
      if (!c || !pose) continue;
      const to = carriedAt(pose, c);
      if (e === this.wandererEntity) {
        const at = this.wandererCarpet(), p = this.wandererPos(), carpet = this.carpet();
        if (carpet && Number.isFinite(to.x) && Number.isFinite(to.y)) Object.assign(carpet, { ox: carpet.ox + to.x - at.x, oy: carpet.oy + to.y - at.y });
        p.z = to.z;
        const pl = this.wandererComp();
        if (pl) pl.facing = facingOf(to.heading);
        continue;
      }
      if (this.ecs.has(e, 'vehicle') && this.vehicleOf(e)) {
        this.carryMirrored(e, to);
        const p = this.ecs.get(e, 'pos');
        if (p) p.z = to.z;
        continue;
      }
      const p = this.ecs.get(e, 'pos');
      if (!p) continue;
      Object.assign(p, { x: to.x, y: to.y, z: to.z });
      const fc = this.ecs.get(e, 'form');
      if (fc) fc.yaw = to.heading;
    }
  }

  /** What Lua asks (T511, `world.carry`): ids, the point within the kernel's limits (or nothing), the words to get off; false when not. */
  private carryAsked(id: unknown, by: unknown, lx: unknown, ly: unknown, lz: unknown, yaw: unknown, leave: unknown): boolean {
    if (typeof id !== 'number' || typeof by !== 'number' || !Number.isInteger(id) || !Number.isInteger(by)) return false;
    const at = askedOffset(lx, ly, lz, yaw);
    return at !== false && this.carry(id, by, { ...at, leave });
  }

  /** What carries an entity, for Lua (T511, `world.carrier`): a copy `{by, lx, ly, lz, yaw, leave}`, or nothing. */
  private carrierSeenByLua(id: unknown): unknown {
    const c = typeof id === 'number' && Number.isInteger(id) ? this.carrierOf(id) : undefined;
    return c ? { ...c } : undefined;
  }

  /**
   * What carries an entity as a client sees it (T511, `carrier` in `EntityView`, `OtherView`, `Me`): who (the entity's id, or the wanderer's id
   * when a wanderer carries), the point, the height and the turn; the words to get off only to the wanderer carried (`mine`). Undefined if
   * nothing carries it.
   */
  carrierSeen(id: Id, mine = false): CarrierView | undefined {
    const c = this.carrierOf(id);
    if (!c) return undefined;
    const r = (n: number, d: number) => Math.round(n * d) / d;
    const bearer = this.wandererOf(c.by);
    return { by: bearer ?? c.by, lx: r(c.lx, 1e3), ly: r(c.ly, 1e3), lz: r(c.lz, 1e3), yaw: r(c.yaw, 1e4), ...(mine && c.leave ? { leave: c.leave } : {}) };
  }

  /** The vehicles as the save keeps them (T439): those in the world where they are, then those whose module is not here. */
  private vehiclesToSave(): VehicleRecord[] {
    const r4 = (v: number) => Math.round(v * 10000) / 10000;
    const out: VehicleRecord[] = [];
    for (const id of this.ecs.query('vehicle', 'origin', 'module')) {
      const got = this.vehicleOf(id);
      const p = this.ecs.get(id, 'pos');
      if (!got || !Number.isFinite(p?.x) || !Number.isFinite(p?.y)) continue;
      // A capsule left idle (T448) is not kept: its landing makes it again when its place comes back. Nor a vehicle at its berth (T487).
      if (this.idleCapsule(id) || this.berths.has(id)) continue;
      out.push({ module: this.ecs.get(id, 'module').id, origin: this.ecs.get(id, 'origin').key, x: r4(p.x), y: r4(p.y), heading: r4(got.v.heading), anchored: got.v.anchored, ...(got.v.hull < HULL ? { hull: r4(got.v.hull) } : {}) });
    }
    return [...out, ...this.waitingVehicles].slice(0, MAX_VEHICLES);
  }

  /**
   * The vehicles of the save (T439) come back where they were, heading as they did, at anchor or not; their places do not make them again.
   * A module gone, or not a vehicle any more: the record waits in the save.
   */
  private restoreVehicles(list: unknown): void {
    this.waitingVehicles = [];
    for (const r of readVehicles(list)) {
      this.consumed.add(r.origin);
      const entry = this.modules.get(r.module);
      if (!entry || !this.vehicleSpecFor(entry.manifest)) {
        this.waitingVehicles.push(r);
        continue;
      }
      if (this.ecs.query('origin').some((e) => this.ecs.get(e, 'origin').key === r.origin)) continue;
      const id = this.spawnModuleEntity(entry, r.x, r.y, undefined, r.origin);
      const v = this.ecs.get(id, 'vehicle');
      if (!v) continue;
      Object.assign(v, { heading: r.heading, anchored: r.anchored, hull: r.hull ?? HULL });
      const fc: FormComp | undefined = this.ecs.get(id, 'form');
      if (fc) fc.yaw = r.heading;
    }
  }

  moveSlot(from: number, to: number): void {
    moveSlot(this.inventory(), from, to, this.itemSpec);
  }

  container(id: Id): Container | undefined {
    return this.ecs.get(id, 'container');
  }

  /** First opening fills the container from its loot table (things people talked about turn up more). */
  openContainer(id: Id): Container | undefined {
    const box = this.fillContainer(id);
    if (!box) return undefined;
    this.bus.emit('ui:container', { id, name: this.nameOf(id) });
    return box;
  }

  takeFromContainer(id: Id, slot: number): void {
    const box = this.container(id);
    const s = box?.inv.slots[slot];
    if (!box || !s) return;
    const moved = s.inv || s.thing ? putSlot(this.inventory(), s, this.itemSpec(s.item)) : this.give(s.item, s.count);
    if (!moved) return this.message("L'inventario è pieno.", 'warn');
    takeFromSlot(box.inv, slot, moved);
    this.message(`Prendi: ${this.itemInfo(s.item).name}${moved > 1 ? ` ×${moved}` : ''}`);
    this.hintRecipes(s.item);
  }

  putIntoContainer(id: Id, slot: number): void {
    const box = this.container(id);
    const s = this.inventory().slots[slot];
    if (!box || !s) return;
    // A chest holds no furniture (T292).
    if (isThing(s.item)) return this.message(`${this.itemInfo(s.item).name} non ci va, in ${this.nameOf(id)}.`, 'warn');
    const moved = putSlot(box.inv, s, this.itemSpec(s.item));
    if (moved) takeFromSlot(this.inventory(), slot, moved);
    this.syncPhrase();
  }

  /** The inventory inside a bag the player carries (created the first time it is opened). */
  bag(slot: number): Inventory | undefined {
    const s = this.inventory().slots[slot];
    const def = s ? this.content.get(s.item) : undefined;
    if (!s || !def?.container) return undefined;
    s.inv ??= newInventory(Math.max(1, Math.min(24, def.container.size)));
    return s.inv;
  }

  /** Can this item go into that bag? (A rune pouch takes only runes; no bag inside a bag.) */
  bagAccepts(slot: number, item: string): boolean {
    const s = this.inventory().slots[slot];
    const def = s ? this.content.get(s.item) : undefined;
    const it = this.content.get(item);
    // No bag inside a bag, no thing of the world in a bag (T292).
    if (!def?.container || !it || it.container || isThing(item)) return false;
    return !def.container.accepts || it.tags.includes(def.container.accepts) || isCategory(it, def.container.accepts);
  }

  takeFromBag(bagSlot: number, i: number): void {
    const b = this.bag(bagSlot);
    const s = b?.slots[i];
    if (!b || !s) return;
    const moved = addItem(this.inventory(), s.item, s.count, this.itemSpec(s.item));
    if (!moved) return this.message("L'inventario è pieno.", 'warn');
    takeFromSlot(b, i, moved);
  }

  putIntoBag(bagSlot: number, i: number): void {
    const s = this.inventory().slots[i];
    const b = this.bag(bagSlot);
    if (!b || !s || i === bagSlot) return;
    if (!this.bagAccepts(bagSlot, s.item)) return this.message(`${this.itemInfo(s.item).name} non ci va, in ${this.itemInfo(this.inventory().slots[bagSlot]!.item).name}.`, 'warn');
    const moved = addItem(b, s.item, s.count, this.itemSpec(s.item));
    if (moved) takeFromSlot(this.inventory(), i, moved);
  }

  /**
   * Gives the player something: first into a bag made for it (runes into the rune pouch), then the
   * slots, then any bag with room. Returns how many fit.
   */
  give(item: string, n: number): number {
    const inv = this.inventory();
    const spec = this.itemSpec(item);
    let left = Math.max(0, Math.floor(n));
    const bags = inv.slots.map((s, i) => ({ s, i })).filter(({ s }) => s && this.content.get(s.item)?.container);
    for (const { i } of bags) if (left && this.content.get(inv.slots[i]!.item)!.container!.accepts && this.bagAccepts(i, item)) left -= addItem(this.bag(i)!, item, left, spec);
    if (left) left -= addItem(inv, item, left, spec);
    for (const { i } of bags) if (left && !this.content.get(inv.slots[i]!.item)!.container!.accepts && this.bagAccepts(i, item)) left -= addItem(this.bag(i)!, item, left, spec);
    return Math.floor(n) - left;
  }

  /**
   * Recipes the player can make now, all those of the world, and those what they carry opens (T489, ADR-0251: the «Crea» tab shows only
   * these, a thing held tells what it makes, never the list of the world): with what is still missing, ready first.
   */
  recipes(): { available: Set<string>; all: Recipe[]; opened: Array<{ recipe: Recipe; missing: Array<{ item: string; count: number }> }> } {
    const inv = this.inventory();
    const has = (item: string) => countItem(inv, item);
    const ok = this.content.craftable(has);
    const opened = this.content.recipes
      .filter((r) => [...r.inputs.map((i) => i.item), ...(r.tools ?? [])].some((id) => has(id) > 0))
      .map((recipe) => ({ recipe, missing: [...recipe.inputs.map((i) => ({ item: i.item, count: Math.max(0, i.count - has(i.item)) })), ...(recipe.tools ?? []).map((t) => ({ item: t, count: has(t) > 0 ? 0 : 1 }))].filter((x) => x.count > 0) }))
      .sort((a, b) => a.missing.length - b.missing.length);
    return { available: new Set(ok.map((r) => r.id)), all: this.content.recipes, opened };
  }

  /** Recipes already told to a wanderer (T489), `<wanderer>|<recipe>`: a thought comes once a session. */
  private hinted = new Set<string>();

  /**
   * A thing just taken that completes a recipe (T489, ADR-0251): the wanderer thinks of what they could make with what they carry, once
   * for each recipe, in the world's words («Con X e Y potresti fare Z.»), never a list.
   */
  private hintRecipes(item: string): void {
    const inv = this.inventory();
    const ready = this.content.craftable((x) => countItem(inv, x)).filter((r) => r.inputs.some((i) => i.item === item) || (r.tools ?? []).includes(item));
    const me = this.wanderer().id;
    for (const r of ready) {
      if (this.hinted.has(`${me}|${r.id}`)) continue;
      this.hinted.add(`${me}|${r.id}`);
      const parts = [...new Set([...r.inputs.map((i) => i.item), ...(r.tools ?? [])])].map((id) => this.itemInfo(id).name);
      this.message(`Con ${parts.length > 1 ? `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}` : parts[0]} potresti fare: ${this.itemInfo(r.output.item).name}.`, 'good');
      return;
    }
  }

  craft(recipeId: string): boolean {
    const r = this.content.recipes.find((x) => x.id === recipeId);
    const inv = this.inventory();
    if (!r || !this.content.craftable((item) => countItem(inv, item)).includes(r)) {
      this.message('Ti manca qualcosa per farlo.', 'warn');
      return false;
    }
    for (const i of r.inputs) removeItem(inv, i.item, i.count);
    const added = this.give(r.output.item, r.output.count);
    if (added < r.output.count) {
      const pc = this.wandererCarpet();
      this.spawnItem(r.output.item, pc.x, pc.y, r.output.count - added);
    }
    this.message(`Hai fatto: ${this.itemInfo(r.output.item).name}${r.output.count > 1 ? ` ×${r.output.count}` : ''}`, 'good');
    this.bus.emit('item:crafted', { recipe: r.id });
    return true;
  }

  /** A carried item whose name matches what a model said (exact first, then partial). */
  private carriedByName(name: string): string | undefined {
    const n = normName(name);
    const ids = new Set<string>();
    const walk = (inv: Inventory) => inv.slots.forEach((s) => s && (ids.add(s.item), s.inv && walk(s.inv)));
    walk(this.inventory());
    const list = [...ids];
    return list.find((id) => normName(this.itemInfo(id).name) === n) ?? list.find((id) => {
      const m = normName(this.itemInfo(id).name);
      return Math.min(m.length, n.length) >= 4 && (m.includes(n) || n.includes(m));
    });
  }

  /**
   * "Altro…" in crafting: the player says what to make. The Council decides from what (only things
   * carried); the kernel checks it; a possible recipe becomes a known recipe of the world, then is made.
   */
  async freeCraft(rawText: string): Promise<{ ok: boolean; story: string }> {
    const text = rawText.trim().slice(0, 120);
    if (!text) return { ok: false, story: '' };
    // Who asks: `as` never spans an await.
    const me = this.payerNow();
    const lacking = (esito: 'refusal' | 'error', motivo: string) => this.noteShortfall({ request: `fabbricare «${text}»`, who: me, agent: 'narrator', task: 'craft.free', outcome: esito, reason: motivo });
    const key = `craft|${normName(text)}`;
    const ruled = this.rules().find((r) => r.key === key && !r.possible);
    if (ruled) {
      lacking('refusal', ruled.story);
      return { ok: false, story: ruled.story };
    }
    let j;
    try {
      j = await judgeCraft(this.council, text, this.carriedNames(), [...this.content.items.values()].map((d) => d.name), this.focusOn([]));
    } catch (e) {
      lacking('error', (e as Error).message);
      return { ok: false, story: `(il Concilio tace: ${(e as Error).message})` };
    }
    const refuse = (why: string) => {
      lacking('refusal', why);
      this.council.say('narrator', 'obietta', `fabbricare «${text}»: ${why}`, undefined, 'craft.free');
      this.recordRule({ key: key, text: `fabbricare «${text}»`, possible: false, story: why }, true, { task: 'craft.free', author: 'narrator' });
      return { ok: false, story: why };
    };
    if (!j.possible) return refuse(j.story || 'Non si può fare.');
    const inputs: Array<{ item: string; count: number }> = [];
    for (const i of j.inputs) {
      const id = this.carriedByName(i.item);
      if (!id) return { ok: false, story: `${j.story} Ma non hai «${i.item}».` };
      if (countItem(this.inventory(), id) < i.count) return { ok: false, story: `${j.story} Ma ti servono ${i.count} «${this.itemInfo(id).name}».` };
      inputs.push({ item: id, count: i.count });
    }
    if (!inputs.length) return refuse('Dal nulla non si fabbrica niente.');
    const tools: string[] = [];
    for (const t of j.tools) {
      const id = this.carriedByName(t);
      if (!id) return { ok: false, story: `${j.story} Ma non hai «${t}».` };
      if (!inputs.some((i) => i.item === id)) tools.push(id);
    }
    const result = this.content.byName(j.result!) ?? (await this.introduceItems([j.result!], `fabbricato dal viandante: ${j.description ?? text}`, me, { keep: true }))[0];
    if (!result) return { ok: false, story: `${j.story} (ma il Concilio non riesce a dire cosa ne esca)` };
    let id = `ricetta.${slug(result.name)}`;
    while (this.content.recipes.some((r) => r.id === id)) id += '-2';
    const recipe: Recipe = { id, name: result.name, inputs, ...(tools.length ? { tools } : {}), output: { item: result.id, count: j.count } };
    this.recordRule({ key: key, text: `fabbricare «${result.name}»`, possible: true, story: j.story, effects: [`ricetta: ${inputs.map((i) => `${this.itemInfo(i.item).name} ×${i.count}`).join(' + ')}`] }, false, { task: 'craft.free', author: 'narrator' });
    this.writePack('modules/items.scoperte/manifest.json', { id: 'items.scoperte', name: 'Ricette scoperte', description: 'Ricette che il viandante ha inventato e che il Concilio ha giudicato possibili: ora sono regole del mondo.' }, { items: [], recipes: [recipe], loot: {} });
    this.applyFiles({ ...this.repo.working });
    const c = this.commitContent(`ricetta scoperta: ${result.name}`, 'craft.free', 'narrator');
    this.council.say('narrator', 'approva', `nuova ricetta «${result.name}»: ${inputs.map((i) => `${this.itemInfo(i.item).name} ×${i.count}`).join(' + ')}${tools.length ? ` con ${tools.map((t) => this.itemInfo(t).name).join(', ')}` : ''} (commit ${c.id})`, undefined, 'craft.free');
    this.craft(id);
    return { ok: true, story: j.story };
  }

  /** Drag one item onto another: the Council decides if they combine, forging the result if needed. */
  async combine(a: number, b: number): Promise<string> {
    const inv = this.inventory();
    const sa = inv.slots[a];
    const sb = inv.slots[b];
    if (!sa || !sb || a === b) return '';
    const ia = this.itemInfo(sa.item);
    const ib = this.itemInfo(sb.item);
    const known = [...this.content.items.values()];
    const me = this.payerNow();
    let verdict;
    try {
      verdict = await judgeCombination(this.council, ia, ib, known.map((d) => d.name).slice(-150), this.focusOn([ia.name, ib.name]));
    } catch (e) {
      this.noteShortfall({ request: `combinare «${ia.name}» e «${ib.name}»`, who: me, agent: 'narrator', task: 'craft.judge', outcome: 'error', reason: (e as Error).message });
      return `Il Concilio non risponde: ${(e as Error).message}`;
    }
    if (!verdict.possible || !verdict.result) return verdict.reason;
    let result = this.content.byName(verdict.result)?.id;
    if (!result) {
      const defs = await this.introduceItems([verdict.result], `ottenuto combinando ${ia.name} e ${ib.name}: ${verdict.description ?? ''}`, me, { keep: true });
      result = defs[0]?.id;
      if (!result) return 'Il Concilio non riesce a dare forma al risultato.';
    }
    removeItem(inv, sa.item, 1);
    removeItem(inv, sb.item, 1);
    this.give(result, 1);
    const name = this.itemInfo(result).name;
    this.message(`${ia.name} + ${ib.name} → ${name}`, 'good');
    return `${verdict.reason} Ottieni: ${name}.`;
  }

  // --- Interaction ----------------------------------------------------------------------------

  /** What can be done to an entity: generic actions, its own actions, the held tool. */
  actionsFor(id: Id): ActionOption[] {
    // What carries the wanderer acting (T511): getting off first, always.
    const out: ActionOption[] = this.carryActions(id);
    // Another wanderer (T43a): one talks to them and gives them what is at hand (the hotbar); «Altro…» if the game allows it (T43b).
    if (this.otherWanderer(id) !== undefined) {
      out.push({ id: 'parla', label: 'Parla', enabled: true });
      if (this.introOf(id)) out.push({ id: 'chi', label: 'Chi è', enabled: true });
      this.inventory().slots.slice(0, HOTBAR).forEach((s, i) => s && out.push({ id: `dai:${i}`, label: `Dai ${this.itemInfo(s.item).name}${s.count > 1 ? ` ×${s.count}` : ''}`, enabled: true }));
      if (this.gameSetup()?.freeActionsBetweenPlayers !== false) out.push({ id: 'altro', label: 'Altro…', enabled: true });
      return out;
    }
    const m = this.modules.get(this.ecs.get(id, 'module')?.id)?.manifest;
    const inv = this.inventory();
    const has = (req: string) => countItem(inv, req) > 0 || inv.slots.some((s) => s && this.itemInfo(s.item).tags.includes(req));
    // A vehicle one stands on (T439): its helm and its anchor first.
    out.push(...this.vehicleActions(id));
    if (this.ecs.has(id, 'pickup')) out.push({ id: 'raccogli', label: 'Raccogli', enabled: true });
    // A thing of the world one can carry elsewhere (T292); the kernel says why when it does not go.
    if (this.takeableOf(id)) out.push({ id: 'prendi', label: 'Prendi', enabled: true });
    const it = this.ecs.get(id, 'interact');
    if (it?.type === 'talk') out.push({ id: 'parla', label: 'Parla', enabled: true });
    if (it?.type === 'read') out.push({ id: 'leggi', label: 'Leggi', enabled: true });
    if (it?.type === 'lua') out.push({ id: 'usa', label: 'Usa', enabled: true });
    if (this.ecs.has(id, 'container')) out.push({ id: 'apri', label: this.ecs.has(id, 'wreck') ? 'Fruga' : 'Apri', enabled: true });
    // What its model can do: rules on its voxels (a door that opens, a lid that lifts). Not a wreck's (T444): its sails are gone with it.
    if (!this.ecs.has(id, 'wreck')) for (const a of this.modelActions(id)) out.push({ id: `modello:${a.name}`, label: a.label, enabled: true });
    const pickupItem = this.ecs.get(id, 'pickup')?.item;
    for (const a of [...(m?.actions ?? []), ...(pickupItem ? (this.content.get(pickupItem)?.actions ?? []) : [])]) {
      const ok = !a.requires || has(a.requires);
      out.push({ id: `act:${a.id}`, label: a.label, enabled: ok, reason: ok ? undefined : `serve: ${this.content.get(a.requires!)?.name ?? a.requires}` });
    }
    const held = equippedItem(inv);
    // What is held goes down on furniture (T291), or beside what already lies on it; the kernel says why when it does not. A thing
    // of the world carried goes on the ground only (T292): the tile's own menu has it.
    const carrying = isThing(held);
    if (held && !carrying && this.offersPlace(id)) out.push({ id: 'posa', label: `Posa ${this.itemInfo(held).name} ${this.ecs.has(id, 'placed') ? 'accanto' : 'qui sopra'}`, enabled: true });
    if (held && !carrying) out.push({ id: 'strumento', label: `Usa ${this.itemInfo(held).name}`, enabled: true });
    out.push({ id: 'esamina', label: 'Esamina', enabled: true });
    out.push({ id: 'altro', label: 'Altro…', enabled: true });
    return out;
  }

  /** Another wanderer in the world, near enough to the one acting (T43a): where both are, or why not. */
  private besideWanderer(to: string, reach: number, far: string): { nome: string } | undefined {
    const me = this.wanderer().id;
    const a = to !== me && this.inWorld(me) ? this.wandererAt(me) : undefined;
    const b = a && this.inWorld(to) ? this.wandererAt(to) : undefined;
    if (!a || !b) return void this.message('Non c’è nessuno qui con questo nome.', 'warn');
    if (Math.hypot(a.x - b.x, a.y - b.y) > reach) return void this.message(far, 'warn');
    return { nome: this.wanderersById.get(to)!.name };
  }

  /**
   * Words to another wanderer nearby (T43a): a bubble above who speaks, which every wanderer near sees; who is spoken to
   * hears them (`wanderer:said`). No filter of the fourth wall: they are people, not the Council.
   */
  sayTo(to: string, text: string): string | false {
    const said = String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, SAY_MAX);
    if (!said || !this.besideWanderer(to, HEAR, 'È troppo lontano per sentirti.')) return false;
    this.speak(this.wandererEntity, said);
    this.bus.emit('wanderer:said', { da: this.wanderer().id, a: to, testo: said });
    return said;
  }

  /**
   * Something carried, to another wanderer beside them (T43a): `count` of the slot (all of it by default), where it would
   * go if they picked it up; a bag goes whole, with what is in it, into an empty slot. A trade is two gifts.
   */
  giveTo(to: string, slot: number, count?: number): string | false {
    const inv = this.inventory();
    const s = Number.isInteger(slot) ? inv.slots[slot] : undefined;
    if (!s) return void this.message('Non porti niente lì.', 'warn'), false;
    const n = Math.min(s.count, count === undefined ? s.count : Math.floor(Number(count)));
    if (!(n >= 1)) return false;
    const other = this.besideWanderer(to, GIVE_REACH, 'Avvicinati per dargli qualcosa.');
    if (!other) return false;
    const name = this.itemInfo(s.item).name;
    // A bag goes whole with what is in it, a thing of the world with who it is (T292): a slot of their own, a copy of this one.
    const whole = !!(s.inv || s.thing);
    const moved = this.as(to, () => {
      if (!whole) return this.give(s.item, n);
      const theirs = this.inventory();
      const free = theirs.slots.findIndex((x) => !x);
      if (free < 0) return 0;
      theirs.slots[free] = { ...s };
      return s.count;
    });
    if (!moved) return void this.message(`${other.nome} non ha posto per ${name}.`, 'warn'), false;
    s.count -= moved;
    if (s.count <= 0 || whole) {
      inv.slots[slot] = null;
      emptied(inv, slot);
    }
    // A rune given is no longer in the phrase.
    this.syncPhrase();
    const what = `${name}${moved > 1 ? ` ×${moved}` : ''}`;
    this.bus.emit('inventory:changed', {});
    this.bus.emit('wanderer:gave', { da: this.wanderer().id, a: to, oggetto: s.item, quanti: moved, testo: what });
    this.message(`Dai ${what} a ${other.nome}.`, 'good');
    return what;
  }

  /** E: corona → edit code; rune → pick; otherwise the menu of the nearest entity (or a pickup directly). */
  async interact(): Promise<void> {
    if (this.zone === 'corona' || this.zone === 'studio') return this.interactStudio();
    // On a climb (T477) the hands are on the rock.
    if (this.ecs.has(this.wandererEntity, 'climb')) return;
    if (this.pickUpRune()) return;
    const { id: target, col, row } = this.inFront();
    // Carried (T511): the menu of what carries them, whatever is in front; getting off is there, always.
    const by = this.carrierOf(this.wandererEntity)?.by;
    if (by !== undefined && this.ecs.alive.has(by)) return this.openTileMenu(col, row, by);
    // At the helm, or on a deck with nothing else in front (T439): the vehicle's menu.
    const deck = this.aboard();
    if (deck !== undefined && (target === undefined || target === deck || this.atHelm() === deck)) return this.openTileMenu(col, row, deck);
    if (target !== undefined && this.ecs.has(target, 'pickup')) {
      this.pickUpEntity(target);
      return;
    }
    // The menu of the tile in front, with what stands on it.
    this.openTileMenu(col, row, target);
  }

  /**
   * Every tile has a context menu: what stands on it (an object, an individual) with its actions, then the
   * actions learned on this kind of terrain, then "Altro…" for the tile itself.
   */
  tileMenu(col: number, row: number, entity?: Id): { title: string; options: ActionOption[]; entity?: Id } {
    const code = this.tileAt(col, row);
    const t = code ? this.palette[code] : undefined;
    // What stands on it, else the structure whose walls or door are there (T426).
    // Only on the storey one stands on (T431): upstairs, not the chest on the floor under it.
    const feet = this.feetNow();
    const on = entity ?? this.nearest(col + 0.5, row + 0.5, 0.75, undefined, [], feet) ?? this.pieceAt(col + 0.5, row + 0.5, feet) ?? this.builtAt(col + 0.5, row + 0.5, 0.5, feet);
    const options: ActionOption[] = [];
    if (on !== undefined) for (const o of this.actionsFor(on)) options.push({ ...o, id: `e:${o.id}`, label: o.id === 'altro' ? `Altro… (${this.nameOf(on)})` : o.label });
    // A thing of the world carried goes down here (T292); the kernel says why when it does not.
    const held = equippedItem(this.inventory());
    if (t && this.zone === 'sim' && isThing(held)) options.push({ id: `t:${PUT_DOWN}`, label: `Posa ${this.itemInfo(held!).name} qui`, enabled: true });
    // A cliff beside the wanderer (T477): up it or down it, with the means they have; the kernel says what is missing.
    // A rung ladder (T610): from its foot or its top, up or down it, whatever tile it was clicked on.
    const aim = this.climbTarget(col, row, on);
    const cliff = t || aim.col !== col || aim.row !== row ? this.climbOffer(aim.col, aim.row) : undefined;
    const words = cliff?.manhole !== undefined ? MANHOLE_WORDS : cliff?.ladder !== undefined ? LADDER_WORDS : CLIMB_WORDS;
    if (cliff) options.push({ id: `t:${CLIMB_ACTION}`, label: cliff.rise > 0 ? words.up : words.down, enabled: !!cliff.climb, reason: cliff.climb ? undefined : CLIMB_WORDS.refusal[cliff.refusal ?? 'busy'] });
    // Under the water (T481): «Risali» whatever tile was clicked; where one swims over a seabed, «Immergiti» on the water's menu.
    const under = this.diving();
    if (under) options.push({ id: `t:${SURFACE_ACTION}`, label: DIVE_WORDS.up, enabled: !under.up, reason: under.up ? DIVE_WORDS.rising : undefined });
    else if (t && this.isClearWater(code)) {
      const o = this.diveOffer();
      if (o) options.push({ id: `t:${DIVE_ACTION}`, label: DIVE_WORDS.down, enabled: !o.refusal, reason: o.refusal ? DIVE_WORDS.refusal[o.refusal] : undefined });
    }
    if (t) {
      for (const a of t.actions ?? []) if (a.effects?.length) options.push({ id: `t:${a.id}`, label: `${a.label} (${t.name})`, enabled: !a.requires || countItem(this.inventory(), a.requires) > 0, reason: a.requires && countItem(this.inventory(), a.requires) <= 0 ? `serve: ${this.itemInfo(a.requires).name}` : undefined });
      options.push({ id: 't:altro', label: `Altro… (${t.name})`, enabled: true });
    }
    const title = [on !== undefined ? this.nameOf(on) : '', t?.name ?? ''].filter(Boolean).join(' — ');
    return { title, options, entity: on };
  }

  openTileMenu(col: number, row: number, entity?: Id): void {
    const m = this.tileMenu(col, row, entity);
    if (!m.options.length) return;
    this.bus.emit('ui:actions', { id: m.entity ?? -1, col, row, name: m.title, options: m.options });
  }

  /** Right click: the menu of a tile near the wanderer (real-space point → carpet tile). */
  contextAt(rx: number, ry: number): boolean {
    if (this.zone !== 'sim' || this.ecs.has(this.wandererEntity, 'climb')) return false;
    const { ox, oy } = this.offset();
    const col = Math.floor(rx + ox);
    const row = Math.floor(ry + oy);
    const pc = this.wandererCarpet();
    if (Math.hypot(col + 0.5 - pc.x, row + 0.5 - pc.y) > 2.6) {
      this.message('Troppo lontano: avvicinati.');
      return false;
    }
    // What is under the pointer, as the hover says (T44c): of two wanderers side by side, the one clicked.
    // A piece of an interior under it (T514), by its box: its middle may be elsewhere.
    const feet = this.feetNow();
    this.openTileMenu(col, row, this.nearest(rx + ox, ry + oy, 0.6, undefined, [], feet) ?? this.pieceAt(rx + ox, ry + oy, feet));
    return true;
  }

  /** A choice of a tile menu: the entity's action, a learned terrain action, or "Altro…" on the tile. */
  async performMenu(option: string, entity: Id, col: number, row: number): Promise<void> {
    if (option.startsWith('e:') && entity >= 0) return this.perform(entity, option.slice(2));
    if (option === 't:altro') return void this.bus.emit('ui:freeaction', { id: -1, col, row, name: this.palette[this.tileAt(col, row) ?? '']?.name ?? 'qui' });
    if (option === `t:${CLIMB_ACTION}`) {
      const aim = this.climbTarget(col, row, entity);
      return void this.climbTo(aim.col, aim.row);
    }
    // The dive (T481): of the body, wherever on the water the menu was opened.
    if (option === `t:${DIVE_ACTION}`) return void this.dive();
    if (option === `t:${SURFACE_ACTION}`) return void this.surface();
    if (option === `t:${PUT_DOWN}`) {
      const at = this.inventory().equipped;
      if (at === null || !isThing(this.inventory().slots[at]?.item)) return this.message(putRefusal('nothing', ''), 'warn');
      await this.placeCarried(at, { col, row });
      return;
    }
    if (option.startsWith('t:')) {
      const code = this.tileAt(col, row);
      const a = code ? this.palette[code]?.actions?.find((x) => x.id === option.slice(2)) : undefined;
      if (!a?.effects) return;
      if (a.requires && countItem(this.inventory(), a.requires) <= 0) return this.message(`Ti serve ${this.itemInfo(a.requires).name}.`, 'warn');
      const out = this.applyOn({ tile: { col, row }, key: `tile:${code}` }, a.effects);
      this.bus.emit('ui:dialog', { speaker: this.palette[code!].name, text: out.join(' ') || `${a.label}: fatto.` });
    }
  }

  /** "Altro…" on a tile: what the wanderer does there (dig, draw water, cut the tree…). */
  async freeTileAction(col: number, row: number, text: string): Promise<string> {
    const code = this.tileAt(col, row);
    const t = code ? this.palette[code] : undefined;
    if (!t || !code) return '';
    // «Altro…: mi arrampico» on a cliff (T477): the Narrator gives a state that climbs; if it reaches now, the climb begins.
    const who = this.wanderer().id;
    const before = this.climbReach();
    const told = await this.judgeFree({ tile: { col, row }, key: `tile:${code}`, name: t.name, description: t.description ?? t.name, tags: [t.layer ?? 'ground'], container: false, kind: 'terreno (una casella del mondo)', learnTile: code }, text);
    // After the wait the wanderer acting is said again (V-022): `as` never spans an await. Who walks from a client of their own climbs when
    // the client asks, as from the menu (it carries the climb as the server does): their client knows of the state with the next update.
    if (this.wanderersById.has(who) && !this.remote.has(who)) this.as(who, () => this.climbReach() > before && this.climbOffer(col, row)?.climb && this.climbTo(col, row));
    return told;
  }

  /** The entity you are facing (or standing next to). */
  targetInFront(): Id | undefined {
    return this.inFront().id;
  }

  /**
   * What the wanderer faces and the tile of its menu: a thing by its middle, as before; else a structure whose walls or door are just
   * ahead (T426: its middle is far), with the tile in front; else a thing beside; else the tile in front.
   */
  private inFront(): { id?: Id; col: number; row: number } {
    const pc = this.wandererCarpet();
    const [dx, dy] = this.facingDelta();
    const tileOf = (id: Id) => ({ id, col: Math.floor(this.ecs.get(id, 'pos').x), row: Math.floor(this.ecs.get(id, 'pos').y) });
    // Only what is on the storey one stands on (T431): upstairs, not the chest on the floor under it.
    const feet = this.feetNow();
    const ahead = this.nearest(pc.x + dx * 0.6, pc.y + dy * 0.6, 1.4, undefined, [], feet);
    if (ahead !== undefined) return tileOf(ahead);
    const col = Math.floor(pc.x + dx), row = Math.floor(pc.y + dy);
    // A piece of an interior just ahead (T514), by its box: its middle may be far (a bed); it is voxels of the building found next.
    const piece = this.pieceAt(pc.x + dx * 0.75, pc.y + dy * 0.75, feet, 0.2);
    if (piece !== undefined) return tileOf(piece);
    // From just ahead of the body to a tile beyond: a door one stands against may be in one's own tile.
    const built = this.builtAt(pc.x + dx * 0.75, pc.y + dy * 0.75, 0.45, feet);
    if (built !== undefined) return { id: built, col, row };
    const beside = this.nearest(pc.x, pc.y, 1.2, undefined, [], feet);
    return beside !== undefined ? tileOf(beside) : { col, row };
  }

  async perform(id: Id, action: string): Promise<void> {
    // Getting off what carries them (T511): the wanderer's own, whatever carries them (a thing, someone, another wanderer).
    if (action === 'release') return void this.releaseMe();
    if (!this.ecs.alive.has(id)) return;
    // The water's surface between them (T481): what lies on the bed only by diving, and from under the water nothing above it.
    if (this.acrossTheSurface(id)) return void this.message(this.ecs.has(this.wandererEntity, 'dive') ? DIVE_WORDS.above : DIVE_WORDS.beneath, 'warn');
    const other = this.otherWanderer(id);
    if (other !== undefined) {
      if (action === 'parla') this.bus.emit('ui:chat', { id, name: this.nameOf(id) });
      if (action === 'chi') this.bus.emit('ui:dialog', { speaker: this.nameOf(id), text: this.introOf(id) ?? '' });
      if (action.startsWith('dai:')) this.giveTo(other, Number(action.slice(4)));
      if (action === 'altro' && this.gameSetup()?.freeActionsBetweenPlayers !== false) this.bus.emit('ui:freeaction', { id, name: this.nameOf(id) });
      return;
    }
    const modId: string | undefined = this.ecs.get(id, 'module')?.id;
    const m = modId ? this.modules.get(modId)?.manifest : undefined;
    const speaker = this.nameOf(id);
    const say = (text: string) => this.bus.emit('ui:dialog', { speaker, text });
    if (action.startsWith('travel:')) {
      this.travelTo(id, Number(action.slice(7)));
      return;
    }
    switch (action) {
      case 'raccogli':
        this.pickUpEntity(id);
        return;
      case 'parla':
        await this.npc.ensureIdentity(id);
        this.bus.emit('ui:chat', { id, name: this.nameOf(id) });
        return;
      case 'apri':
        this.openContainer(id);
        return;
      case 'strumento':
        this.action(id);
        return;
      case 'posa':
        await this.placeOn(id);
        return;
      case 'prendi':
        this.takeThing(id);
        return;
      // The vehicle (T439).
      case 'helm':
        this.takeHelm(id);
        return;
      case 'unhelm':
        this.leaveHelm(id);
        return;
      case 'anchor':
      case 'weigh':
        this.setAnchor(id, action === 'anchor');
        return;
      // Over the side (T442), and aboard (T448).
      case 'over':
        this.leaveDeck(id);
        return;
      case 'board':
        this.boardDeck(id);
        return;
      // The voyage (T449).
      case 'transit':
        return;
      case 'altro':
        this.bus.emit('ui:freeaction', { id, name: speaker });
        return;
      case 'usa': {
        const { value, failed } = this.runModule(modId!, 'on_interact', id, this.wandererEntity);
        if (!failed && typeof value === 'string') say(value);
        return;
      }
      case 'leggi':
        try {
          say(await narrate(this.council, { name: speaker, description: m?.description ?? '', lore: m?.lore }, this.worldFacts(), this.focusOn([speaker, modId && `kind:${nodeSlug(modId)}`], this.ecs.get(id, 'pos'))));
        } catch (e) {
          say(`(le parole si confondono: ${(e as Error).message})`);
        }
        return;
      case 'esamina': {
        const identity: Identity | undefined = this.ecs.get(id, 'identity');
        // A piece of an interior no module wears (T514) is seen as its furniture of the library.
        const fu: FittedComp | undefined = modId ? undefined : this.ecs.get(id, 'fitted');
        const key = `${modId ?? this.ecs.get(id, 'pickup')?.item ?? (fu ? `piece:${fu.model}` : '')}|${identity?.name ?? ''}`;
        let text = this.examined.get(key);
        // A thing lying there (T489): what one does with it, in the world's words, after what the Narrator sees, and to the Narrator too.
        const pk = this.ecs.get(id, 'pickup');
        const use = pk ? this.itemUseWords(pk.item) : [];
        if (!text) {
          const what = pk ? this.itemInfo(pk.item) : { name: speaker, description: fu ? `un mobile: ${fu.name}` : `${m?.description ?? ''}${identity ? ` ${identity.look}` : ''}`, lore: m?.lore };
          try {
            text = await examine(this.council, { name: what.name, description: what.description, lore: (what as { lore?: string }).lore, ...(use.length ? { use: use.join(' ') } : {}) }, this.worldFacts(), this.focusOn([what.name, modId && `kind:${nodeSlug(modId)}`], this.ecs.get(id, 'pos')));
            this.examined.set(key, text);
          } catch (e) {
            text = `${what.description} (${(e as Error).message})`;
          }
        }
        say([text, ...use].filter(Boolean).join(' '));
        return;
      }
      default:
        if (action.startsWith('modello:')) {
          const a = this.modelActions(id).find((x) => `modello:${x.name}` === action);
          if (a && this.doModelAction(id, a.name)) this.message(`${a.label}.`);
          return;
        }
        if (action.startsWith('act:')) {
          const pickupItem = this.ecs.get(id, 'pickup')?.item;
          const a = [...(m?.actions ?? []), ...(pickupItem ? (this.content.get(pickupItem)?.actions ?? []) : [])].find((x) => `act:${x.id}` === action);
          const opt = this.actionsFor(id).find((o) => o.id === action);
          if (!a || !opt?.enabled) return say(opt?.reason ?? 'Non puoi farlo.');
          if (a.effects?.length) {
            const out = this.applyEffects(a.effects, id);
            return say(out.join(' ') || `${a.label}: fatto.`);
          }
          if (!modId) return;
          const { value, failed } = this.runModule(modId, 'on_act', id, this.wandererEntity, a.id);
          if (!failed) say(typeof value === 'string' && value ? value : `${a.label}: fatto.`);
        }
    }
  }

  /**
   * "Altro…": the player writes what they do to an entity in the world. Actions the entity already learned
   * run directly, judgements already given are remembered (rules); otherwise the Narrator judges, the
   * validator keeps only known effects, core.effects applies them, and the entity learns the action.
   */
  async freeAction(id: Id, text: string): Promise<string> {
    if (!this.ecs.alive.has(id)) return '';
    const other = this.otherWanderer(id);
    if (other !== undefined) return this.freeOnWanderer(other, text);
    const modId: string | undefined = this.ecs.get(id, 'module')?.id;
    const entry = modId ? this.modules.get(modId) : undefined;
    const m = entry?.manifest;
    const pk = this.ecs.get(id, 'pickup');
    const info = pk ? this.itemInfo(pk.item) : undefined;
    const identity: Identity | undefined = this.ecs.get(id, 'identity');
    return this.judgeFree(
      {
        entity: id,
        key: pk ? pk.item : (modId ?? (this.ecs.has(id, 'fitted') ? `piece:${this.ecs.get(id, 'fitted').model}` : this.nameOf(id))),
        name: this.nameOf(id),
        description: info?.description ?? (m ? `${m.description ?? ''}${identity ? ` ${identity.look}` : ''}` : this.ecs.has(id, 'fitted') ? `un mobile: ${this.nameOf(id)}` : ''),
        tags: info?.tags ?? m?.tags ?? [],
        container: this.ecs.has(id, 'container'),
        // What the target is, for the Narrator's prompt (English since T310b; the offline Council reads it too).
        kind: pk ? (this.ecs.has(id, 'placed') ? 'a thing placed on furniture' : 'a thing on the ground') : m?.persona ? 'person' : this.ecs.has(id, 'container') || this.ecs.has(id, 'fitted') ? 'furniture' : 'thing',
        learnModule: !pk && !m?.persona ? entry : undefined,
        learnItem: pk?.item,
      },
      text,
    );
  }

  /**
   * «Altro…» on another wanderer beside them (T43b), only if the game allows it (`partita.altroTraGiocatori`): judged as on
   * an individual; the server applies the effects to the other's body (`touchWanderer`). Nothing is learned: they are not a thing.
   */
  async freeOnWanderer(to: string, text: string): Promise<string> {
    if (this.gameSetup()?.freeActionsBetweenPlayers === false) {
      this.message('In questo mondo non si fa «Altro…» su un altro viandante.', 'warn');
      return '';
    }
    const other = this.besideWanderer(to, GIVE_REACH, 'Avvicinati per farlo.');
    if (!other) return '';
    const entity = this.wanderersById.get(to)!.entity;
    return this.judgeFree({ entity, wanderer: to, key: 'viandante', name: other.nome, description: `un altro viandante come te, una persona vera: ${other.nome}`, tags: ['viandante'], container: false, kind: 'another wanderer' }, text);
  }

  /** "Altro…" on something the player carries: a fanciful use, judged like any other action. */
  async freeItemAction(slot: number, text: string): Promise<string> {
    const s = this.inventory().slots[slot];
    if (!s) return '';
    const info = this.itemInfo(s.item);
    return this.judgeFree(
      { slot, key: s.item, name: info.name, description: info.description, tags: info.tags, container: !!this.content.get(s.item)?.container, kind: 'oggetto che porti con te', learnItem: s.item },
      text,
    );
  }

  /** Actions an entity has learned (its module's, or its item definition's). */
  learnedActions(sub: { learnModule?: ModuleEntry; learnItem?: string; learnTile?: string }): ActionDef[] {
    return [...(sub.learnModule?.manifest.actions ?? []), ...(sub.learnItem ? (this.content.get(sub.learnItem)?.actions ?? []) : []), ...(sub.learnTile ? (this.palette[sub.learnTile]?.actions ?? []) : [])].filter((a) => a.effects?.length);
  }

  /** Runs a learned action of something carried (inventory buttons). */
  itemAct(slot: number, actionId: string): void {
    const s = this.inventory().slots[slot];
    const a = s ? this.content.get(s.item)?.actions?.find((x) => x.id === actionId) : undefined;
    if (!s || !a?.effects) return;
    if (a.requires && countItem(this.inventory(), a.requires) <= 0) return this.message(`Ti serve ${this.itemInfo(a.requires).name}.`, 'warn');
    const out = this.applyOn({ slot, key: s.item }, a.effects);
    this.message(out.join(' ') || `${a.label}: fatto.`);
  }

  /**
   * The effects of «Altro…» on another wanderer (T43b), by the one acting: on a god only words (ADR-0065); what harms only
   * if the game has PvP (`harms`), otherwise the kernel takes it away. Needs, shield and states are the other's body's; a
   * push moves them on their carpet; the rest happens where they stand. Bonds, memories, births, breaking, opening: not on people.
   */
  touchWanderer(to: string, all: Effect[], text = ''): string[] {
    const b = this.wandererAt(to);
    const me = this.wandererAt(this.wanderer().id);
    if (!b || !me || to === this.wanderer().id) return [];
    // Carried (T511) only onto what one acts on, never onto another wanderer by «Altro…».
    let effects = all.filter((e) => !['bond', 'memory', 'birth', 'destroy', 'open', 'container', 'carry', 'venture'].includes(e.type));
    const dropped: string[] = [];
    if (this.godMode(to)) {
      dropped.push(...effects.filter((e) => e.type !== 'message').map((e) => e.type));
      effects = effects.filter((e) => e.type === 'message');
    } else if (!this.gameSetup()?.pvp) {
      effects = effects.flatMap((e) => {
        const kept = unharmed(e);
        if (!kept) dropped.push(e.type);
        return kept ? [kept] : [];
      });
    }
    if (dropped.length) this.council.say('kernel', 'scarta', `azione «${text}» su ${this.wanderersById.get(to)?.name ?? to}: ${dropped.join(', ')} (${this.godMode(to) ? 'nessuno tocca il master' : 'tra viandanti non ci si ferisce'})`, 'narrator', 'action.judge');
    const body: Effect[] = effects.filter((e) => e.type === 'needs' || e.type === 'shield' || e.type === 'state' || e.type === 'remove_state');
    const out: string[] = [];
    for (const e of effects) {
      if (e.type === 'push') {
        const dx = b.x - me.x;
        const dy = b.y - me.y;
        const d = Math.hypot(dx, dy) || 1;
        const force = Math.max(0, Math.min(6, Number(e.force ?? 3) || 0));
        // A push throws who climbs off the rock (T477).
        this.as(to, () => this.fallFromClimb());
        this.stepWanderer(to, { x: b.x + (dx / d) * force, y: b.y + (dy / d) * force }, force);
        this.bus.emit('wanderer:pushed', { id: to });
      } else if (!body.includes(e)) out.push(...this.applyEffects([e], undefined, { x: b.x, y: b.y }));
    }
    if (body.length) out.push(...this.as(to, () => this.applyEffects(body)));
    if (dropped.length) out.push(this.godMode(to) ? 'Non succede niente.' : 'Ma tra viandanti non ci si ferisce.');
    return out;
  }

  /** Applies effects to the subject of an action: an entity in the world, or something carried. */
  private applyOn(sub: { entity?: Id; slot?: number; tile?: { col: number; row: number }; key: string }, all: Effect[]): string[] {
    // Acting on something never spends it by accident: only "destroy" breaks or uses it up.
    let effects = all.filter((e) => !(e.type === 'consume' && e.item === sub.key));
    // Between people: bonds, memories, births are the society's, not the Lua effects'.
    const social = effects.filter((e) => e.type === 'bond' || e.type === 'memory' || e.type === 'birth');
    effects = effects.filter((e) => !(social as Effect[]).includes(e));
    const who: Identity | undefined = sub.entity !== undefined ? this.ecs.get(sub.entity, 'identity') : undefined;
    if (who) {
      for (const e of social) {
        if (e.type === 'bond') this.npc.setBond(who.name, e.bond);
        else if (e.type === 'memory') this.npc.rememberWanderer(who.name, e.text, e.weight ?? 2);
        else if (e.type === 'birth') void this.npc.birth(sub.entity!, e.name);
      }
    }
    if (sub.entity !== undefined) return this.applyEffects(effects, sub.entity);
    // On a tile: everything happens there (destroying a tile turns it into the ground around).
    if (sub.tile) return this.applyEffects(effects.filter((e) => e.type !== 'destroy' && e.type !== 'open' && e.type !== 'container'), undefined, { x: sub.tile.col + 0.5, y: sub.tile.row + 0.5 });
    const out: string[] = [];
    const rest: Effect[] = [];
    for (const e of effects) {
      if (e.type === 'destroy' && sub.slot !== undefined) removeItem(this.inventory(), sub.key, 1);
      else if (e.type === 'open' && sub.slot !== undefined && this.content.get(sub.key)?.container) this.bus.emit('ui:bag', { slot: sub.slot });
      else if (e.type !== 'container' && e.type !== 'push') rest.push(e);
    }
    const pc = this.wandererCarpet();
    const [dx, dy] = this.facingDelta();
    out.push(...this.applyEffects(rest, undefined, { x: pc.x + dx, y: pc.y + dy }));
    this.syncPhrase();
    return out;
  }

  private async judgeFree(
    sub: { entity?: Id; wanderer?: string; slot?: number; tile?: { col: number; row: number }; key: string; name: string; description: string; tags: string[]; container: boolean; kind: string; learnModule?: ModuleEntry; learnItem?: string; learnTile?: string },
    rawText: string,
  ): Promise<string> {
    const text = rawText.trim().slice(0, 200);
    if (!text) return '';
    // Who asks: after the await what happens is theirs (`as` never spans an await).
    const me = this.wanderer().id;
    const say = (t: string) => this.bus.emit('ui:dialog', { speaker: sub.name, text: t });
    const lacking = (esito: 'refusal' | 'invalid' | 'error', motivo: string, agente: AgentId = 'narrator', compito = 'action.judge') => this.noteShortfall({ request: `«${text}» su ${sub.name}`, who: me, agent: agente, task: compito, outcome: esito, reason: motivo });
    // What its model already knows how to do (an action of the program) happens without asking.
    const own = sub.entity !== undefined && !sub.wanderer ? this.modelActions(sub.entity).find((a) => normName(a.label) === normName(text) || normName(a.name) === normName(text)) : undefined;
    if (own && this.doModelAction(sub.entity!, own.name)) {
      say(`${own.label}.`);
      return own.label;
    }
    const learned = this.learnedActions(sub).find((a) => normName(a.label) === normName(text));
    if (learned) {
      if (learned.requires && countItem(this.inventory(), learned.requires) <= 0) {
        say(`Ti serve ${this.itemInfo(learned.requires).name}.`);
        return learned.label;
      }
      say(this.applyOn(sub, learned.effects!).join(' ') || `${learned.label}: fatto.`);
      return learned.label;
    }
    // What the Council already ruled impossible stays impossible: no need to ask again.
    const ruleKey = `${sub.key}|${normName(text)}`;
    const ruled = this.rules().find((r) => r.key === ruleKey && !r.possible);
    if (ruled) {
      lacking('refusal', ruled.story);
      say(ruled.story);
      return ruled.story;
    }
    const p = sub.wanderer ? this.wandererAt(sub.wanderer) : sub.entity !== undefined ? this.ecs.get(sub.entity, 'pos') : sub.tile ? { x: sub.tile.col + 0.5, y: sub.tile.row + 0.5 } : this.wandererCarpet();
    const tile = p ? (this.palette[this.tileAt(Math.floor(p.x), Math.floor(p.y)) ?? '']?.name ?? '?') : '?';
    const inv = this.inventory();
    const held = equippedItem(inv);
    const summonable = [...this.modules.values()].filter((e) => e.manifest.kind === 'entity' && !e.manifest.unique);
    this.council.say('kernel', 'info', `il viandante prova: «${text}» su ${sub.name}`, 'narrator', 'action.judge');
    let j;
    try {
      j = await judgeAction(this.council, {
        text,
        target: { name: sub.name, description: sub.description, tags: sub.tags, container: sub.container, kind: sub.kind },
        carrying: this.carriedNames(),
        holding: held ? this.itemInfo(held).name : 'niente',
        tile,
        terrains: Object.entries(this.palette).filter(([c]) => c !== '?').map(([, t]) => t.name),
        summonable: summonable.map((e) => e.manifest.name),
        loot: Object.keys(this.content.loot),
        place: this.chunkHere()?.name ?? '',
        transcended: this.exitedOnce,
        shape: sub.entity !== undefined && !sub.wanderer && !!this.shapeModel(sub.entity),
        between: sub.wanderer ? { pvp: !!this.gameSetup()?.pvp, god: this.godMode(sub.wanderer) } : undefined,
      }, this.focusOn([sub.name, sub.learnModule && `kind:${nodeSlug(sub.learnModule.manifest.id)}`, sub.learnItem && `item:${nodeSlug(sub.learnItem)}`], p));
    } catch (e) {
      const msg = `(il Concilio tace: ${(e as Error).message})`;
      lacking('error', (e as Error).message);
      say(msg);
      return msg;
    }
    // What it needs must really be in the slots.
    const need = j.requires ? this.content.byName(j.requires) : undefined;
    if (j.possible && need && countItem(inv, need.id) <= 0) {
      say(`${j.story} Ma ti serve ${need.name}.`.trim());
      return j.story;
    }
    const ectx = {
      palette: this.palette,
      item: (n: string) => this.content.byName(n)?.id,
      module: (n: string) => summonable.find((e) => e.manifest.id === n || normName(e.manifest.name) === normName(n))?.manifest.id,
      loot: new Set(Object.keys(this.content.loot)),
    };
    let v = validateEffects(j.possible ? j.effects : [], ectx);
    if (v.unknownItems.length) {
      await this.introduceItems(v.unknownItems, `nati dall'azione «${text}» su ${sub.name}`, me, { keep: true });
      v = validateEffects(j.possible ? j.effects : [], ectx);
    }
    v.effects = v.effects.filter((e) => !(e.type === 'consume' && e.item === sub.key));
    // What changes the entity's look becomes a rule of its model (ADR-0044): the entity stays, changed.
    const shaped = j.possible && j.shape && sub.entity !== undefined ? await this.learnShape(sub.entity, j.label || text, text, j.shape) : undefined;
    if (j.possible && j.shape && sub.entity !== undefined && !shaped) lacking('invalid', this.lastDiscard('sculptor', 'model.action'), 'sculptor', 'model.action');
    if (!j.possible) lacking('refusal', j.story);
    else if (v.dropped.length) lacking('invalid', v.dropped.join('; '));
    if (shaped) v.effects = v.effects.filter((e) => e.type !== 'destroy');
    if (v.dropped.length) this.council.say('kernel', 'scarta', `azione «${text}»: ${v.dropped.join('; ')}`, 'narrator', 'action.judge');
    this.council.say('narrator', j.possible ? 'approva' : 'obietta', `«${text}» su ${sub.name}: ${j.story}${v.effects.length ? ` [${v.effects.map((e) => e.type).join(', ')}]` : ''}`, undefined, 'action.judge');
    const out = j.possible ? this.as(me, () => (sub.wanderer ? this.touchWanderer(sub.wanderer, v.effects, text) : this.applyOn(sub, v.effects))) : [];
    if (sub.wanderer && j.possible) this.bus.emit('wanderer:acted', { da: me, a: sub.wanderer, testo: [j.story, ...out].filter(Boolean).join(' ') });
    say([j.story, ...out].filter(Boolean).join(' ') || 'Non succede niente.');
    // The decision becomes a rule of the world; a possible action stays in the entity's menu.
    const lasting = v.effects.some((e) => e.type !== 'message');
    const creates = v.effects.some((e) => e.type === 'create_item' || e.type === 'summon');
    const pays = v.effects.some((e) => e.type === 'consume') || !!need;
    // A rule of the model is already in every menu of the kind: the rest happened this once.
    const learn = j.possible && !shaped && lasting && (!creates || pays);
    this.recordRule({ key: ruleKey, text: `«${text}» su ${sub.name}`, possible: j.possible && (v.effects.length > 0 || !!shaped), story: j.story, effects: [...(shaped ? ['forma'] : []), ...v.effects.map((e) => e.type)] }, !learn, { task: 'action.judge', author: 'narrator' });
    if (learn) this.learnAction(sub, { id: '', label: j.label || text, requires: need?.id, effects: v.effects });
    return j.story;
  }

  /** Names of what the player carries, bags included. */
  carriedNames(): string[] {
    const out: string[] = [];
    const walk = (inv: Inventory) => {
      for (const s of inv.slots) {
        if (!s) continue;
        out.push(`${this.itemInfo(s.item).name}${s.count > 1 ? ` ×${s.count}` : ''}`);
        if (s.inv) walk(s.inv);
      }
    };
    walk(this.inventory());
    return out;
  }

  /** The rules the Council established while the world was played (world/rules.json). */
  rules(): Rule[] {
    try {
      return (internalFields('rules', JSON.parse(this.files['world/rules.json'] ?? '{}')).rules ?? []) as Rule[];
    } catch {
      return [];
    }
  }

  /** A judgement becomes a rule: written in the universe, shown to the Council in every later judgement. */
  recordRule(r: Rule, commit = true, card?: { task: string; author: string }): void {
    // A judgement of the Council is a card (T36); the facts the kernel notes (a death, a bond, a quest) are not.
    if (card) r.card = this.priceCards([this.sign(`rule:${nodeSlug(r.key)}`, card.task, card.author)], card.task)[0];
    const all = this.rules().filter((x) => x.key !== r.key);
    all.push(r);
    this.repo.write('world/rules.json', JSON.stringify({ rules: all.slice(-300) }, null, 2) + '\n');
    this.files = { ...this.files, 'world/rules.json': this.repo.working['world/rules.json']! };
    if (commit) {
      this.applyFiles({ ...this.repo.working });
      this.repo.commit(`regola: ${r.text} → ${r.possible ? 'si può' : 'non si può'}`, 'agent');
    }
  }

  /**
   * A directive of the master into `world/campaign.md` (T374, ADR-0188 §4, ADR-0191): only the master (alone, always), a text of a player
   * (`cleanText`, one line, at most `DIRECTIVE_CHARS`), the local filter of the fourth wall (`metaBreak`: the master's words never go to Jev,
   * D54.5; `wall` when it refuses), the caps of its section and of the file, dated with the day of the world, then a commit of the kernel. A
   * section nobody reads is «for everyone». It is not a card: the file says how the world is made, the graph says what is in it.
   */
  addDirective(section: unknown, text: unknown): { ok: true; section: CampaignSection; line: string } | { ok: false; reason: string; wall?: true } {
    if (!this.isMaster()) return { ok: false, reason: 'solo il master scrive le direttive della campagna' };
    const lang = languageOf(this.files);
    const d = directiveText(text, { words: wordsOf(this.files), lang });
    if ('error' in d) return { ok: false, reason: d.error, ...(d.wall ? { wall: true as const } : {}) };
    const s = sectionOf(section) ?? 'all';
    const next = withDirective(this.files[CAMPAIGN_FILE], s, `(${directiveDay(this.day(), lang)}) ${d.text}`, lang);
    if ('error' in next) return { ok: false, reason: next.error };
    this.repo.write(CAMPAIGN_FILE, next.text);
    this.applyFiles({ ...this.repo.working });
    this.repo.commit(`direttiva (${sectionTitle(s, lang)}): ${d.text.slice(0, 60)}`, 'agent');
    this.council.say('liaison', 'info', `direttiva per «${sectionTitle(s, lang)}»: ${d.text}`, s === 'all' ? undefined : s === 'sculptor-artist' ? 'sculptor' : s === 'engineer-physicist' ? 'engineer' : s, 'referente.coordinate');
    return { ok: true, section: s, line: d.text };
  }

  /**
   * An individual the master declares (T376, ADR-0188 §5.2): only the master; the facts a text of a player (`cleanText`, one line, at most
   * `DECLARED_FACTS` characters) that the local filter of the fourth wall lets through (D54.5: never Jev); the place a place planned or a
   * region of the atlas, by name; the kind of inhabitant the one of the world whose words the facts share most. The Narrator writes them
   * (`npc.individuate`, one call, paid by `chi`); a place loaded and planned takes them in at once, the others when they are planned.
   */
  async declareIndividual(d: { facts: unknown; name?: unknown; where?: unknown }, chi = this.payerNow()): Promise<{ ok: true; text: string; name: string; awaited: boolean } | { ok: false; reason: string }> {
    if (!this.isMaster()) return { ok: false, reason: 'solo il master dichiara gli individui del mondo' };
    const facts = cleanText(d.facts, DECLARED_FACTS, 'i fatti');
    if ('error' in facts) return { ok: false, reason: facts.error };
    const wall = metaBreak(facts.text, wordsOf(this.files));
    if (wall) return { ok: false, reason: `nel mondo non si dice «${wall}»` };
    let name: string | undefined;
    if (typeof d.name === 'string' && d.name.trim()) {
      const n = cleanText(d.name, 40, 'il nome');
      if ('error' in n) return { ok: false, reason: n.error };
      name = n.text;
    }
    const place = this.declaredPlace(d.where);
    if (!place) {
      const known = mergeChunks(this.files, [...this.graphChunks.values()]).map((p) => p.nome).concat(readAtlas(this.files).regions.map((r) => r.name));
      return { ok: false, reason: `${typeof d.where === 'string' && d.where.trim() ? `non conosco «${d.where.trim().slice(0, 60)}»` : 'non so dove sta'}: dimmi un luogo già fatto o una regione dell'atlante${known.length ? ` (${[...new Set(known)].slice(0, 8).join(', ')})` : ''}` };
    }
    const kind = this.declaredKind(facts.text);
    if (!kind) return { ok: false, reason: 'il mondo non ha ancora un tipo di abitante: chiedi prima un personaggio' };
    const made = await this.npc.declare({ facts: facts.text, name, kind, place, chi });
    if (!made.ok) return made;
    const settled = this.settleLoaded();
    const p = made.individual;
    const awaited = !settled.includes(p.name);
    return { ok: true, name: p.name, awaited, text: `Nel registro delle persone: ${p.name}, ${p.job}, a «${place.place}»${awaited ? ' (atteso: arriva quando il luogo è pronto)' : ''}.` };
  }

  /** Where a declared individual is (T376): a place planned, by its name, or else a region of the atlas; undefined when nothing is called so. */
  private declaredPlace(where: unknown): DeclaredPlace | undefined {
    const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const w = typeof where === 'string' ? norm(where.slice(0, 80)) : '';
    if (w.length < 2) return undefined;
    const like = (n: string) => norm(n) === w;
    const near = (n: string) => w.length >= 3 && norm(n).length >= 3 && (norm(n).includes(w) || w.includes(norm(n)));
    const chunks = mergeChunks(this.files, [...this.graphChunks.values()]).filter((p) => p.nome);
    const regions = readAtlas(this.files).regions;
    const p = chunks.find((x) => like(x.nome)) ?? chunks.find((x) => near(x.nome));
    const r = p ? undefined : (regions.find((x) => like(x.name)) ?? regions.find((x) => near(x.name)));
    if (p) return { place: p.nome, at: [p.cx, p.cy] };
    if (r) return { place: r.name, region: r.id };
    return undefined;
  }

  /** The kind of inhabitant a declared individual is (T376): the one whose name and description share most words with the facts, people first. */
  private declaredKind(facts: string): string | undefined {
    const words = (s: string) => new Set(s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}]+/u).filter((x) => x.length >= 4));
    const said = words(facts);
    const kinds = [...this.modules.values()].map((m) => m.manifest).filter((m) => m.kind === 'entity' && m.persona).sort((a, b) => a.id.localeCompare(b.id));
    const score = (m: (typeof kinds)[number]) => [...words(`${m.name} ${m.description ?? ''} ${m.id}`)].filter((x) => said.has(x)).length * 2 + (this.npc.speciesOf(m.id) === 'animal' ? 0 : 1);
    return kinds.reduce<(typeof kinds)[number] | undefined>((best, m) => (!best || score(m) > score(best) ? m : best), undefined)?.id;
  }

  /**
   * The declared individuals a place takes in (T376): each awaited one whose place or region this is becomes a character of its plan (an
   * object marked with their name, so a plan read again does not add them twice), with the origin that brings them back as themselves.
   * The plan is saved again; the indexes of the objects added. Not in a mirror: the world's kernel does it.
   */
  private settleDeclared(ch: Chunk, plan: ChunkPlan): number[] {
    if (this.mirror) return [];
    const region = ch.cx === 0 && ch.cy === 0 ? undefined : regionAt(readAtlas(this.files), ch.cx, ch.cy)?.id;
    const due = declaredFor(readPeople(this.files), ch.cx, ch.cy, region);
    const added: number[] = [];
    for (const p of due) {
      if (!this.modules.get(p.kind)?.manifest.persona) continue;
      let i = plan.objects.findIndex((o) => o.individual === p.name);
      if (i < 0) {
        plan.objects.push({ module: p.kind, where: 'outside', individual: p.name });
        i = plan.objects.length - 1;
        added.push(i);
      }
      this.npc.placeDeclared(p.name, `${ch.key}#o${i}`, plan.place.name);
      this.council.say('kernel', 'info', p.declared?.why === 'birth' ? `${p.name} è a «${plan.place.name}», dove è ${p.gender === 'female' ? 'nata' : 'nato'}` : p.declared?.why === 'move' ? `${p.name} ora vive a «${plan.place.name}»` : `${p.name} è a «${plan.place.name}», come ha detto il master`, 'narrator', 'npc.individuate');
    }
    if (added.length) void this.chunkStore.save(this.recordKey(ch), { plan }).catch(() => undefined);
    return added;
  }

  /** The places loaded and planned take in their declared individuals now (T376): they appear where the plan puts them. Who came in. */
  private settleLoaded(): string[] {
    const came: string[] = [];
    const S = this.config.chunkSize;
    for (const ch of this.chunks.values()) {
      if (ch.stage !== 'planned' || !ch.plan) continue;
      const added = this.settleDeclared(ch, ch.plan);
      if (!added.length) continue;
      const { result } = this.layoutOf(ch, ch.plan, this.pathCode(), true);
      const place = this.placementsOf(ch, ch.plan, result, ch.network);
      for (const i of added) {
        const o = ch.plan.objects[i];
        const m = this.modules.get(o.module);
        const tile = place.objects[i]?.tile;
        if (!m || tile === undefined) continue;
        this.spawnModuleEntity(m, ch.cx * S + (tile % S) + 0.5, ch.cy * S + Math.floor(tile / S) + 0.5, ch.key, `${ch.key}#o${i}`);
        came.push(o.individual!);
      }
    }
    return came;
  }

  /**
   * A plot the master writes in the Direction (T376, ADR-0188 §5.3): only the master; the validator of the plots (`masterPlot`: texts of a
   * player, days, moments and places of the world, `reviewPlot`), no call to the models; it goes in `world/plots.json` as a file the master
   * writes (`saveFile`: a commit alone, their branch in a multiplayer world), and the beats play as the Narrator's do.
   */
  writePlot(raw: unknown): { ok: true; plot: Plot } | { ok: false; reasons: string[] } {
    if (!this.isMaster()) return { ok: false, reasons: ['solo il master scrive le trame'] };
    const r = masterPlot(raw, readPeople(this.files), this.day(), `trama-master-${this.worldStamp()}`, wordsOf(this.files));
    if ('errors' in r) return { ok: false, reasons: r.errors };
    const saved = this.saveFile(PLOTS_FILE, writePlots([...readPlots(this.files), r.plot]));
    if (!saved.written) return { ok: false, reasons: saved.errors };
    this.council.say('narrator', 'info', `trama del master «${r.plot.title}» tra ${r.plot.involved.join(', ')}`, undefined, 'plot.weave');
    return { ok: true, plot: r.plot };
  }

  /** What the gallery shows: every thing of this universe that has (or will have) a model. */
  private exhibits(files: FileMap): Exhibit[] {
    const out: Exhibit[] = [];
    for (const path of Object.keys(files)) {
      if (!/^modules\/[^/]+\/manifest\.json$/.test(path)) continue;
      let man: Manifest;
      try {
        man = JSON.parse(files[path]);
      } catch {
        continue;
      }
      if (man.appearance) out.push({ label: man.name, color: man.appearance.color, path, target: `module:${man.id}`, model: this.formFor(man, man.id).model });
      for (const it of man.items ?? []) out.push({ label: it.name, color: it.color, path, target: `item:${it.id}`, model: this.forms.resolve(it.model, 'object'), tint: it.color });
    }
    return out;
  }

  /** What the map room shows: every kind of terrain. */
  private terrainExhibits(): Exhibit[] {
    const path = this.terrain?.manifestPath ?? 'modules/world.terrain/manifest.json';
    const out: Exhibit[] = [];
    for (const [code, t] of Object.entries(this.palette)) {
      if (code === '?') continue;
      out.push({ label: `${t.name} («${code}»)`, color: t.color, path, target: `tile:${code}` });
    }
    return out;
  }

  /** What the sample room shows after the terrains (T26d): every environment, in the order of its module. */
  private layoutExhibits(): Exhibit[] {
    const out: Exhibit[] = [];
    for (const m of this.modules.values())
      for (const [id, def] of Object.entries(m.manifest.layouts ?? {})) if (this.content.layouts[id] === def) out.push({ label: def.name, path: m.manifestPath, target: `layout:${id}` });
    return out;
  }

  /**
   * An environment run on a trial draft (T26d), as the validator tries it: each of `sampleDrafts` laid out with its
   * program, the one it changes most kept. Deterministic, made once per state of the files; it does not plan anything.
   */
  layoutSample(id: string): LayoutSample | undefined {
    const hit = this.layoutSamples.get(id);
    if (hit?.files === this.files) return hit.sample;
    const def = this.content.layouts[id];
    const entry: { files: FileMap; sample?: LayoutSample } = { files: this.files };
    this.layoutSamples.set(id, entry);
    if (!def) return undefined;
    const S = this.config.chunkSize;
    const path = [...this.modules.values()].find((m) => m.manifest.layouts?.[id] === def)?.manifestPath ?? '';
    const drafts = this.sampleDrafts();
    let best: { draft: number; changed: number; tiles: string } | undefined;
    let error: string | undefined;
    drafts.forEach((draft, i) => {
      try {
        const r = layout(draft, this.palette, { cx: 100 + i, cy: -100, seed: 1, program: def.program, pathCode: this.pathCode(), swim: true });
        const before = draft.join(''), tiles = r.grid.join('');
        const changed = [...tiles].filter((c, j) => c !== before[j]).length;
        if (!best || changed > best.changed) best = { draft: i, changed, tiles };
      } catch (e) {
        error ??= (e as Error).message;
      }
    });
    const tiles = best?.tiles ?? drafts[0].join('');
    const mini: ChunkMiniature = { cx: 0, cy: 0, size: S, tiles, levels: Array<number>(S * S).fill(0), structures: [], entities: [], runes: [], phases: [] };
    return (entry.sample = { id, name: def.name, description: def.description, environment: def.environment, path, draft: best?.draft ?? 0, changed: best?.changed ?? 0, mini, ...(best ? {} : { error }) });
  }

  /** Files changed by the latest commits of this session: the studio shows them glowing. */
  recentChanges(): Map<string, { author: string; message: string; time: number }> {
    return this.repo.recentChanges(24);
  }

  /** E in the corona and in the studio: doors, stairs, shelves, frames, the notice board, people. */
  private interactStudio(): void {
    const p = this.wandererPos();
    // Standing on a teleport, the stairs or the exit: that, before whoever stands near.
    const under = this.zone === 'studio' ? this.corona.itemNear(p.x, p.y) : undefined;
    const onPad = under && ['portal', 'up', 'down', 'exit', 'less', 'more'].includes(under.kind) && Math.hypot(under.x + 0.5 - p.x, under.y + 0.5 - p.y) < 0.75;
    const a = onPad ? undefined : this.archive.nearest(p.x, p.y);
    if (a) return void this.bus.emit('ui:agentchat', { agent: a.agent, name: a.name });
    if (this.zone === 'corona') {
      const b = this.corona.doorNear(p.x, p.y);
      if (b) {
        Object.assign(p, this.corona.entrance(b));
        this.message(`${b.name}${b.storeys.length > 1 ? ` — ${b.storeys.length} piani` : ''}`);
        this.updateZone();
        return;
      }
      this.message('Avvicinati alla porta di un edificio, o a qualcuno del Concilio.');
      return;
    }
    const it = this.corona.itemNear(p.x, p.y);
    const room = this.corona.roomAt(p.x, p.y);
    if (!it || !room) return this.message('Avvicinati a uno scaffale, a un quadro, alla bacheca o alle scale.');
    switch (it.kind) {
      case 'file':
        this.bus.emit('ui:edit', { path: it.path, line: 1 });
        return;
      case 'sprite':
      case 'tile':
        this.bus.emit('ui:exhibit', { item: it, building: room.building.name });
        return;
      case 'layout':
        this.openLayout(it, room.building.name);
        return;
      case 'screen':
        this.bus.emit('ui:board', { building: room.building.id, name: room.building.name });
        return;
      case 'atlas':
        this.bus.emit('ui:atlas', {});
        return;
      case 'graph':
        this.bus.emit('ui:graph', {});
        return;
      case 'situation':
        this.bus.emit('ui:situation', { situation: this.situation() });
        return;
      case 'wall':
        this.openScreen(it.target as ScreenField);
        return;
      case 'console':
        this.openScreen('feed');
        return;
      case 'station':
        this.openStation(it.target!);
        return;
      case 'bench':
        this.openBench();
        return;
      case 'lectern':
        this.openBible();
        return;
      case 'slab':
        this.openRule(it.target ?? '');
        return;
      case 'lathe':
        this.openLathe();
        return;
      case 'showcase':
        this.openShowcase(it.target!);
        return;
      case 'prev':
      case 'next':
        if (it.target === 'time') this.stepTimeline(it.kind === 'prev' ? 1 : -1);
        else if (it.target === 'bench') this.stepBench(it.kind === 'prev' ? -1 : 1);
        else if (it.target === 'lectern') this.stepBible(it.kind === 'prev' ? -1 : 1);
        else if (it.target === 'regole') this.stepRules(it.kind === 'prev' ? -1 : 1);
        else if (it.target === 'lathe') this.stepLathe(it.kind === 'prev' ? -1 : 1);
        else this.stepShowcase(it.target!, it.kind === 'prev' ? -1 : 1);
        return;
      case 'less':
      case 'more':
        this.stepPhase(it.target!, it.kind === 'less' ? -1 : 1);
        return;
      case 'table':
        this.message("Al centro del tavolo, sullo schermo rotondo, l'universo gira. Ognuno del Concilio ha alle spalle il teletrasporto per la sua sala.");
        return;
      case 'portal': {
        const to = this.corona.building(it.target);
        if (to) {
          Object.assign(p, this.corona.entrance(to));
          this.message(to.name);
        } else {
          Object.assign(p, this.corona.exitPoint(room.building));
          this.updateZone();
        }
        this.bus.emit('studio:teleport', {});
        return;
      }
      case 'up':
      case 'down': {
        const next = room.storey.index + (it.kind === 'up' ? 1 : -1);
        Object.assign(p, this.corona.entrance(room.building, next, it.kind === 'up' ? 'up' : 'down'));
        this.message(`${room.building.name}, piano ${next + 1}`);
        return;
      }
      case 'exit':
        Object.assign(p, this.corona.exitPoint(room.building));
        this.updateZone();
        return;
    }
  }

  /**
   * A left click in the studio (T21): on a showcase or its arrows (or the phases of the model of places, T26), or on the Nucleus's graph (T28), within reach, the same as E there.
   * The click falls on the ground, often behind something tall: the nearest of them to that point counts.
   * Returns whether it did something.
   */
  /** An environment of the sample room (T26d): its panel, with the program on its trial draft. */
  private openLayout(it: StudioItem, building: string): void {
    const sample = it.target ? this.layoutSample(it.target.replace(/^layout:/, '')) : undefined;
    if (sample) this.bus.emit('ui:layout', { sample, building });
  }

  clickStudio(rx: number, ry: number): boolean {
    if (this.zone !== 'studio') return false;
    const it = this.corona.itemNear(rx, ry, 1.6, ['showcase', 'prev', 'next', 'less', 'more', 'graph', 'situation', 'wall', 'console', 'station', 'bench', 'lectern', 'layout', 'slab', 'lathe']);
    if (!it) return false;
    const p = this.wandererPos();
    const c = tileNear(it, p.x, p.y);
    if (Math.hypot(c.x + 0.5 - p.x, c.y + 0.5 - p.y) > 4) {
      this.message('Troppo lontano: avvicinati.');
      return false;
    }
    if (it.kind === 'graph') this.bus.emit('ui:graph', {});
    else if (it.kind === 'situation') this.bus.emit('ui:situation', { situation: this.situation() });
    else if (it.kind === 'wall') this.openScreen(it.target as ScreenField);
    else if (it.kind === 'console') this.openScreen('feed');
    else if (it.kind === 'station') this.openStation(it.target!);
    else if (it.kind === 'bench') this.openBench();
    else if (it.kind === 'lectern') this.openBible();
    else if (it.kind === 'slab') this.openRule(it.target ?? '');
    else if (it.kind === 'lathe') this.openLathe();
    else if (it.target === 'time') this.stepTimeline(it.kind === 'prev' ? 1 : -1);
    else if (it.target === 'bench') this.stepBench(it.kind === 'prev' ? -1 : 1);
    else if (it.target === 'lectern') this.stepBible(it.kind === 'prev' ? -1 : 1);
    else if (it.target === 'regole') this.stepRules(it.kind === 'prev' ? -1 : 1);
    else if (it.target === 'lathe') this.stepLathe(it.kind === 'prev' ? -1 : 1);
    else if (it.kind === 'layout') this.openLayout(it, this.corona.roomAt(it.x, it.y)?.building.name ?? '');
    else if (it.kind === 'showcase') this.openShowcase(it.target!);
    else if (it.kind === 'less' || it.kind === 'more') this.stepPhase(it.target!, it.kind === 'less' ? -1 : 1);
    else this.stepShowcase(it.target!, it.kind === 'prev' ? -1 : 1);
    return true;
  }

  /**
   * The buildings of the campus that have a model in the library (`models/corona-<id>.xml`) wear it as soon as it
   * has run (T20, ADR-0049): its voxels block, its door is where one goes in; the others stay plain blocks.
   */
  placeCampus(): void {
    this.campusVersion = this.forms.version;
    for (const b of this.corona.buildings) {
      const model = campusModel(b.id);
      if (b.structure || !this.forms.info(model)) continue;
      const f = this.forms.ready(model, 1);
      if (f) this.corona.placeStructure(b.id, model, f);
    }
    const extra = [
      'corona-albero-luce', 'corona-lampione', 'corona-panchina', 'corona-totem',
      'corona-drone', 'corona-treno',
      'corona-gerboa', 'corona-gerboa-narrator', 'corona-gerboa-cartographer',
      'corona-gerboa-artist', 'corona-gerboa-sculptor', 'corona-gerboa-physicist',
      'corona-gerboa-engineer', 'corona-gerboa-arbiter', 'corona-gerboa-liaison', 'corona-gerboa-musician', 'corona-gerboa-actor', 'corona-gerboa-scenographer',
      'schermo-scritte', 'schermo-struttura', 'circuito-3D'
    ];
    for (const m of extra) {
      if (this.forms.info(m)) this.forms.preload(m);
    }
    if (this.plinthSculpture) this.updatePlinth();
    else if (this.zone === 'corona') this.visitCorona(this.tickCount);
  }

  /** What a source of showcases has to show, in a stable order. */
  showcaseEntries(source: ShowcaseSource): ShowcaseEntry[] {
    // The places change as they are planned, loaded (what is known of them) and visited (their order).
    const here = this.lastChunk();
    const stamp = source === 'chunks' ? `${this.graphChunksVersion}|${this.plannedCount}|${this.chunks.size}|${here.cx},${here.cy}` : '';
    const hit = this.showcaseCache.get(source);
    if (hit?.files === this.files && hit.stamp === stamp) return hit.entries;
    const entries = this.listShowcase(source);
    this.showcaseCache.set(source, { files: this.files, stamp, entries });
    return entries;
  }

  /** The place where the wanderer stands, or (from the studio) last stood in the world. */
  private lastChunk(): { cx: number; cy: number } {
    const S = this.config.chunkSize;
    const p = this.corona.isInterior(this.wandererPos().x) ? this.lastWorld : this.wandererCarpet();
    return { cx: Math.floor(p.x / S), cy: Math.floor(p.y / S) };
  }

  private listShowcase(source: ShowcaseSource): ShowcaseEntry[] {
    const out: ShowcaseEntry[] = [];
    if (source === 'runes') {
      // T22: every magic rune on its own, then every known combination; each with what it does when spoken.
      const runes = this.content.runes;
      let discovered: Record<string, unknown> = {};
      try {
        discovered = JSON.parse(this.files['modules/magic.spells/manifest.json'] ?? '{}').spells ?? {};
      } catch {
        // A broken file of discovered spells: they are still in the content, only not pointed at.
      }
      const names = {
        tile: (c: string) => this.palette[c]?.name,
        item: (id: string) => this.content.get(id)?.name,
        module: (id: string) => this.modules.get(id)?.manifest.name,
      };
      const combos = [...Object.keys(runes), ...Object.keys(this.content.spells).filter((s) => !runes[s] && s.split(' ').every((t) => runes[t])).sort((a, b) => a.split(' ').length - b.split(' ').length || a.localeCompare(b))];
      for (const seq of combos) {
        const tokens = seq.split(' ');
        const sp = this.content.spells[seq];
        const one = tokens.length === 1 ? runes[seq] : undefined;
        const facts: Array<[string, string]> = [['Rune', tokens.map((t) => `${runes[t].glyph} ${runes[t].name} («${t}», ${italianName('elementi', runes[t].element)})`).join(' · ')]];
        if (one) facts.push(['Significato', one.description]);
        if (sp) {
          // What casting it really does: the effects as the kernel would apply them.
          const does = validateEffects(sp.effects, { palette: this.palette, item: (x) => this.content.byName(x)?.id ?? (this.content.get(x) ? x : undefined), module: (x) => (this.modules.get(x)?.manifest.kind === 'entity' ? x : undefined), loot: new Set(Object.keys(this.content.loot)) }).effects.map((e) => describeEffect(e, names)).filter(Boolean);
          facts.push(['Incantesimo', sp.name], ['Effetto', sp.description]);
          if (does.length) facts.push(['Cosa fa', does.join('; ')]);
          facts.push(['Mana', String(sp.cost)]);
        } else facts.push(['Effetto', 'Nessuno ancora: la prima volta che qualcuno la pronuncia, il Narratore le dà un nome e un effetto.']);
        if (tokens.length >= Kernel.CRYSTAL_RUNES) facts.push(['Cristallo', 'ne consuma uno']);
        facts.push(['Si pronuncia', `con ${tokens.length > 1 ? 'queste rune in mano, in quest’ordine' : 'la runa in mano'}, premendo T; le rune si consumano`]);
        out.push({
          id: one ? `rune:${seq}` : `spell:${seq}`,
          label: sp ? (one ? `${one.name} · ${sp.name}` : sp.name) : `${one?.name ?? seq}`,
          color: runes[tokens[0]].color,
          runes: tokens,
          path: discovered[seq] ? 'modules/magic.spells/manifest.json' : 'modules/magic.runes/manifest.json',
          facts,
        });
      }
      return out;
    }
    if (source === 'chunks') return this.listChunks();
    if (source === 'items') {
      for (const d of [...this.content.items.values()].sort((a, b) => a.id.localeCompare(b.id))) {
        const path = `modules/${this.content.itemSource.get(d.id) ?? d.module ?? ''}/manifest.json`;
        out.push({ id: `item:${d.id}`, label: d.name, model: this.forms.resolve(d.model, 'object'), tint: d.color, color: d.color, path: this.files[path] ? path : undefined, facts: [['Oggetto', d.id], ['Categoria', d.category], ['Descrizione', d.description], ...(d.look ? [['Aspetto', d.look] as [string, string]] : []), ['Peso', String(d.weight)]] });
      }
      return out;
    }
    // People and things: the modules of their building that have a look.
    const people = readPeople(this.files).people;
    for (const path of Object.keys(this.files).sort()) {
      // The building of the source: the studio's room, `persone` or `cose` (T307b: the sources are internal, the rooms are not).
      if (!/^modules\/[^/]+\/manifest\.json$/.test(path) || folderOf(path) !== (source === 'people' ? 'persone' : 'cose')) continue;
      let man: Manifest;
      try {
        man = JSON.parse(this.files[path]);
      } catch {
        continue;
      }
      if (!man.appearance) continue;
      const facts: Array<[string, string]> = [['Modulo', man.id]];
      if (man.description) facts.push(['Descrizione', man.description]);
      if (man.appearance.look) facts.push(['Aspetto', man.appearance.look]);
      if (man.context) facts.push(['Contesto', man.context]);
      if (man.lore) facts.push(['Storia', man.lore]);
      if (man.persona) facts.push(['Carattere', man.persona]);
      const model = this.formFor(man, man.id).model;
      const who = source === 'people' ? people.filter((x) => x.kind === man.id) : [];
      if (who.length) facts.push(['Individui', who.map((x) => `${x.name} (${x.job})`).join(', ')]);
      out.push({ id: `module:${man.id}`, label: man.name, model, color: man.appearance.color, path, facts });
      // T23: after its type, each individual, with the look it has in the world (its seed) and the module under it.
      for (const p of who)
        out.push({ id: `individual:${p.name}`, label: `${p.name} · ${p.job}${p.declared && !p.origin ? ' · atteso' : ''}`, model, seed: this.forms.seedFor(model, p.origin ?? p.name), color: man.appearance.color, path, facts: [...individualFacts(p, man.name), ...facts.filter(([w]) => w !== 'Individui').map(([w, t]): [string, string] => [w === 'Aspetto' || w === 'Carattere' ? `${w} del tipo` : w, t])] });
    }
    return out;
  }

  /**
   * The places planned in this universe (T26), the one where the wanderer last stood first, then the others by distance;
   * what is known of each: where, the region, the environment (its module: «Apri il file»), what is inside and outside,
   * the structures, the runes, the file of its plan.
   */
  private listChunks(): ShowcaseEntry[] {
    const here = this.lastChunk();
    const far = (p: { cx: number; cy: number }) => Math.hypot(p.cx - here.cx, p.cy - here.cy);
    const chunks = mergeChunks(this.files, [...this.graphChunks.values()]).sort((a, b) => far(a) - far(b) || a.cx - b.cx || a.cy - b.cy);
    const atlas = readAtlas(this.files);
    const nameOf = (id: string) => this.modules.get(id)?.manifest.name ?? id;
    const list = (xs: string[]) => [...new Set(xs)].join(', ');
    return chunks.map((p): ShowcaseEntry => {
      const key = this.chunkKey(p.cx, p.cy);
      const plan = this.chunks.get(key)?.plan;
      const region = p.cx === 0 && p.cy === 0 ? undefined : regionAt(atlas, p.cx, p.cy);
      const env = p.ambiente ? this.content.layouts[p.ambiente] : undefined;
      const envModule = p.ambiente ? [...this.modules.values()].find((m) => m.manifest.layouts?.[p.ambiente!]) : undefined;
      const path = envModule ? `modules/${envModule.manifest.id}/manifest.json` : undefined;
      const facts: Array<[string, string]> = [['Dove', `luogo ${p.cx}, ${p.cy}${p.cx === here.cx && p.cy === here.cy ? ' (qui sei stato per ultimo)' : ''}`]];
      if (region) facts.push(['Regione', `${region.name}: ${region.description}`]);
      if (p.descrizione) facts.push(['Descrizione', p.descrizione]);
      if (p.ambiente) facts.push(['Ambiente', env ? `${env.name} (${p.ambiente}): ${env.description}` : p.ambiente]);
      if (plan) {
        const by = (w: Where) => list(plan.objects.filter((o) => o.where === w).map((o) => nameOf(o.module)));
        if (by('inside')) facts.push(['Dentro', by('inside')]);
        if (by('outside')) facts.push(['Fuori', by('outside')]);
        if (by('anywhere')) facts.push(['Ovunque', by('anywhere')]);
      } else if (p.cose?.length) facts.push(['Cose', list(p.cose.map(nameOf))]);
      if (p.a_terra?.length) facts.push(['A terra', list(p.a_terra)]);
      if (p.strutture?.length) facts.push(['Strutture', list(p.strutture)]);
      // The runes as they lie there (the starting place has its own), when the place is loaded.
      const runes = plan ? this.chunkMiniature(p.cx, p.cy)?.runes : undefined;
      if (runes?.length) facts.push(['Rune', [...new Set(runes.map((r) => r.line))].map((l) => `«${runes.filter((r) => r.line === l).map((r) => r.token).join(' ')}»`).join(' · ')]);
      facts.push(['Piano', `maps/${this.recordKey({ cx: p.cx, cy: p.cy, key } as Chunk).replace(/[:,]/g, '_')}.json`]);
      return { id: `chunk:${p.cx}_${p.cy}`, label: p.nome, chunk: { cx: p.cx, cy: p.cy }, path, facts };
    });
  }

  /** What a showcase (by building) shows now, with its place in the list; a model of places also its phase (T26). */
  showcaseOf(building: string): { entry: ShowcaseEntry; index: number; count: number; phase?: number } | undefined {
    const source = this.corona.building(building)?.storeys[0]?.items.find((i) => i.kind === 'showcase')?.source;
    const all = source ? this.showcaseEntries(source) : [];
    if (!all.length) return undefined;
    const index = (((this.showcaseIndex.get(building) ?? 0) % all.length) + all.length) % all.length;
    return { entry: all[index], index, count: all.length, ...(source === 'chunks' ? { phase: this.showcasePhase.get(building) ?? CHUNK_PHASES.length - 1 } : {}) };
  }

  /** «−» «+» of the model of places (T26): the phase before or after, the same for every place, up to the first or the last. */
  stepPhase(building: string, d: number): void {
    const now = this.showcaseOf(building);
    if (now?.phase === undefined) return this.message('La vetrina è vuota.');
    const phase = Math.max(0, Math.min(CHUNK_PHASES.length - 1, now.phase + d));
    this.showcasePhase.set(building, phase);
    const p = CHUNK_PHASES[phase];
    this.message(`Fase ${phase + 1} di ${CHUNK_PHASES.length}, ${p.name}: ${p.what}`);
    this.bus.emit('studio:showcase', { building, ...now, phase });
  }

  /** «<» «>»: the showcase shows the previous or the next thing. */
  stepShowcase(building: string, d: number): void {
    const n = this.showcaseOf(building)?.count ?? 0;
    if (!n) return this.message('La vetrina è vuota.');
    this.showcaseIndex.set(building, ((((this.showcaseIndex.get(building) ?? 0) + d) % n) + n) % n);
    const now = this.showcaseOf(building)!;
    this.message(`${now.entry.label} (${now.index + 1}/${now.count})`);
    this.bus.emit('studio:showcase', { building, ...now });
  }

  /** The showcase seen up close: a panel with what it shows. */
  openShowcase(building: string): void {
    const now = this.showcaseOf(building);
    if (!now) return this.message('La vetrina è vuota.');
    this.bus.emit('ui:showcase', { building, name: this.corona.building(building)?.name ?? building, ...now });
  }

  /** The latest changes to the files of a building (for its notice board). */
  boardOf(buildingId: string): Array<{ path: string; author: string; message: string; time: number }> {
    const b = this.corona.building(buildingId);
    const paths = new Set(b?.storeys.flatMap((f) => f.items.map((i) => i.path).filter(Boolean)) as string[]);
    return [...this.recentChanges().entries()].filter(([p]) => paths.has(p)).map(([path, c]) => ({ path, ...c })).sort((x, y) => y.time - x.time);
  }

  /**
   * "Riscolpiscilo": the wish goes into how the thing looks (its `aspetto`, committed); the Sculptor
   * writes a new program for it from there.
   */
  requestResculpt(target: string, why = ''): boolean {
    const [kind, id] = [target.slice(0, target.indexOf(':')), target.slice(target.indexOf(':') + 1)];
    let path: string | undefined;
    let man: any;
    const load = (p: string | undefined) => {
      if (!p) return false;
      try {
        man = JSON.parse(this.repo.working[p]);
        path = p;
        return true;
      } catch {
        return false;
      }
    };
    // The wish is added to how it looks ({ aspetto } of a module's appearance or of an item), and the thing
    // gets a model of its own if it showed a generic one.
    const own = (o: { look?: string; model?: string }, name: string, fallback: string) => {
      if (why) o.look = `${o.look ?? name}; ${why}`;
      const current = o.model && this.forms.info(o.model) ? o.model : undefined;
      if (!current || this.sculpting.isGeneric(current)) o.model = ownModelId(fallback);
      return { id: o.model!, previous: current };
    };
    let req: { id: string; previous?: string; nome: string; aspetto: string; classe: string; worn?: WornZone } | undefined;
    if (kind === 'module' && load(this.modules.get(id)?.manifestPath)) {
      if (!man.appearance) return false;
      const r = own(man.appearance, man.name, man.id);
      req = { ...r, nome: man.name, aspetto: man.appearance.look ?? man.description ?? man.name, classe: thingClass(man.appearance.class, man.name, () => this.forms.classOf(this.forms.resolve(r.previous ?? r.id, undefined))).id };
    } else if (kind === 'item' && load(this.modules.get(this.content.itemSource.get(id) ?? '')?.manifestPath)) {
      const it = (man.items ?? []).find((x: ItemDef) => x.id === id);
      const o = it ?? man.appearance;
      if (!o) return false;
      const r = own(o, it?.name ?? man.name, id);
      // A thing worn keeps (or gets) its section for its zone (T290).
      const zone = this.wornZone(id);
      req = { ...r, nome: it?.name ?? man.name, aspetto: o.look ?? it?.description ?? man.name, classe: 'object', ...(zone ? { worn: zone } : {}) };
    } else if (kind === 'model') {
      const info = this.forms.info(id);
      const previous = this.repo.working[`models/${id}.xml`];
      if (!previous) return false;
      this.council.say('artist', 'propone', `da riscolpire: ${target}${why ? ` (${why})` : ''}`, 'sculptor', 'model.resculpt');
      // A program with a worn section is redone with one for the same zone (T290).
      const zone = wornSections(previous).map((w) => w.zone).find(isWornZone);
      void this.sculpting.make({ id, nome: info?.name ?? id, aspetto: `${info?.name ?? id}${why ? `; ${why}` : ''}`, classe: info?.class ?? 'object', previous, ...(why ? { desiderio: why } : {}), ...(zone ? { worn: zone } : {}) });
      return true;
    } else return false;
    this.repo.write(path!, JSON.stringify(man, null, 2) + '\n');
    this.applyFiles({ ...this.repo.working });
    this.repo.commit(`scultore: da riscolpire ${target}`, 'agent');
    this.council.say('artist', 'propone', `da riscolpire: ${target}${why ? ` (${why})` : ''}`, 'sculptor', 'model.resculpt');
    const previous = req.previous ? this.repo.working[`models/${req.previous}.xml`] : undefined;
    void this.sculpting.make({ id: req.id, nome: req.nome, aspetto: req.aspetto, classe: req.classe, ...(previous ? { previous } : {}), ...(why ? { desiderio: why } : {}), ...(req.worn ? { worn: req.worn } : {}) });
    return true;
  }

  /** The Sculptor's models per class (universe.json → ai.sculptors over the defaults), on the route the world's models go along (T397). */
  sculptors(): SculptorAiModels {
    return sculptorsOn(internalSculptors(this.config.ai.sculptors ?? {}), this.aiRoute(), undefined, repairSculptorTier(this.config.ai.sculptorTier));
  }

  /**
   * The route of the world's models (T397): OpenRouter when the Council writes through it (also behind the subscriptions' router), the direct route to
   * Anthropic where the models say so (T585, `modelsRoute`), Google's key otherwise.
   */
  aiRoute(): AiRoute {
    const said = this.ai.modelsRoute;
    if (said === 'anthropic' || said === 'openrouter') return said;
    return this.ai.name === 'openrouter' ? 'openrouter' : 'google';
  }

  // --- The cards brought before the start (T295, ADR-0170) --------------------------------------------------------------------

  private broughtCache?: { files: FileMap; list: Array<{ id: string; info: ModelInfo }> };

  /**
   * The models that came with a choice of cards (`brought` in the library's index) and work here: one isolated (T296) is not offered to the
   * Cartographer, to the Narrator or to the `ModelDirector`, which would copy it again under the id of a request.
   */
  broughtModels(): Array<{ id: string; info: ModelInfo }> {
    // A part of the world that came with a card (T472) is no thing of the world: nobody wears it, the Cartographer and the Narrator do not hear of it.
    if (this.broughtCache?.files !== this.files) this.broughtCache = { files: this.files, list: broughtModels(this.files).filter(({ id, info }) => !isWorldPart(id, info)) };
    return this.broken.size ? this.broughtCache.list.filter(({ id }) => this.forms.usable(id)) : this.broughtCache.list;
  }

  /** The structures that came with the cards, by the concept they are named by and their size: the Cartographer may ask for them, and they cost nothing. */
  broughtStructures(): Array<{ id: string; class: string; concept: string; size?: SizeTier }> {
    return this.broughtModels()
      .filter(({ info }) => info.class === 'structure' || info.class === 'building')
      .map(({ id, info }) => ({ id, class: info.class, concept: info.name ?? id, ...(sizeOf(info.size) ? { size: info.size as SizeTier } : {}) }));
  }

  /** What the agents of the Genesis are told came with the cards: everything for the style guide, the music by environment, the figures and things by name. */
  private broughtForGenesis(): GenesisBrought | undefined {
    const all = this.broughtModels();
    if (!all.length) return undefined;
    const music = soundPrograms(this.files).filter((p) => all.some((b) => b.id === p.id) && p.sound?.use === 'music' && p.sound.environments?.length);
    return {
      all: all.map(({ id, info }) => ({ name: info.name ?? id, class: info.class })),
      music: music.map((p) => ({ name: p.name ?? p.id, environments: p.sound!.environments! })),
      cast: all.filter(({ info }) => CAST_CLASSES.has(info.class)).map(({ id, info }) => ({ name: info.name ?? id, class: info.class })),
    };
  }

  /**
   * The choice of the cards closes (T295, ADR-0170): when the Genesis begins, or when the first wanderer enters (`lockSettings`). universe.json loses
   * `cardChoice` in a commit of the kernel; a mirror, the bench and a universe that is only read write nothing.
   */
  private closeCardChoice(why: string): void {
    if (this.mirror || this.bench || !this.config.cardChoice || this.readOnly() !== undefined) return;
    const text = this.repo.working['universe.json'];
    if (text === undefined) return;
    const closed = withCardChoice(text, undefined);
    this.writeCommanded('universe.json', closed);
    this.config = { ...this.config, cardChoice: undefined };
    this.files = { ...this.files, 'universe.json': closed };
    this.repo.commit(`la scelta delle carte si chiude: ${why}`, 'kernel');
  }

  /** What the master may bring now, from the store (kin universes, handmade cards, whether the choice is open); undefined without one. */
  async cardChoice(): Promise<KinView | undefined> {
    const b = this.repo.backend;
    if (this.mirror || !b?.kin) return undefined;
    return b.kin().catch(() => undefined);
  }

  /**
   * Brings the cards chosen (T295): the store reads them from the disk, checks them and commits them (one commit of the kernel); here the
   * same files enter this session, and the next commit finds them on the disk already. Only the master, only while the choice is open
   * and before the match.
   */
  async bringCards(cards: BringRef[]): Promise<BringAnswer> {
    const no = (reason: string): BringAnswer => ({ ok: false, reason });
    if (this.mirror) return no('le carte le porta il mondo, non uno specchio');
    if (!this.isMaster()) return no('solo il master porta le carte nel suo universo');
    if (this.settingsLocked) return no('la partita è cominciata: le carte si portano prima');
    if (!this.config.cardChoice) return no('la scelta delle carte è chiusa');
    if (this.readOnly() !== undefined) return no('questo universo si legge soltanto');
    const b = this.repo.backend;
    if (!b?.bring) return no('senza il server degli universi le carte non vengono');
    const r = await b.bring(cards).catch((e: unknown): BringAnswer => no((e as Error).message));
    if (!r.ok) {
      this.council.say('kernel', 'scarta', `carte da portare: ${r.reason}${r.cards?.length ? ` (${r.cards.map((c) => `${c.card}: ${c.reason}`).join('; ')})` : ''}`);
      return r;
    }
    // The store committed the cards; this commit finds them on the disk and carries only what the kernel keeps (ledgers, graph).
    for (const [p, v] of Object.entries(r.changes)) this.repo.write(p, v);
    this.applyFiles({ ...this.repo.working });
    this.repo.commit(`il kernel prende le carte portate: ${r.brought.map((x) => x.id).join(', ')}`, 'kernel');
    for (const x of r.brought) this.bus.emit('model:added', { id: x.id });
    this.council.say('kernel', 'approva', `carte portate: ${r.brought.map((x) => `«${x.name}» (${x.from})`).join(', ')}`);
    return r;
  }

  /**
   * A program enters the library (or replaces one): validated, written with its index entry, committed. A part of the world is never written
   * anew (T472, ADR-0243): a new version is a new part, with a name of its own (`addWorldPart`).
   */
  addModel(id: string, xml: string, info: ModelInfo, message: string, card?: { task: string; author: string; chi?: string }): boolean {
    const path = `models/${id}.xml`;
    if (isWorldPart(id, this.forms.info(id))) {
      this.council.say('kernel', 'scarta', `«${id}» è una parte del mondo: non si riscrive (una versione nuova è un'altra parte)`, card?.author === 'musician' ? 'musician' : 'sculptor', card?.task ?? 'model.sculpt');
      return false;
    }
    // A large structure's program without a box of its own runs in its class's at its size (ADR-0160): it is tried there.
    // Its own time and whether it grows by rules are its entry's, which is not in the library yet (T370).
    const cls = classOf(info.class);
    // With its cellar (T417): tried as deep as the library will run it.
    const errors = this.validator.validateFile(path, xml, info.class === 'structure' ? entryBox(classOf('structure')!, withRoot(info, xml)) : undefined, { ...(typeof info.time === 'number' ? { time: info.time } : {}), grows: !!cls && groundJoined(cls, info.size), base: cellarVoxels(info, xml) });
    if (errors.length) {
      this.council.say('kernel', 'scarta', errors.join('; '), card?.author === 'musician' ? 'musician' : 'sculptor', card?.task ?? 'model.sculpt');
      return false;
    }
    let index: Record<string, ModelInfo> = {};
    try {
      index = JSON.parse(this.repo.working[MODELS_INDEX] ?? '{}');
    } catch {
      index = {};
    }
    index[id] = info;
    this.repo.write(path, xml);
    this.repo.write(MODELS_INDEX, JSON.stringify(index, null, 1) + '\n');
    this.applyFiles({ ...this.repo.working });
    const c = card ? this.commitContent(message, card.task, card.author, card.chi) : this.repo.commit(message, 'agent');
    this.council.say('kernel', 'approva', `modello «${info.name ?? id}» (${id}) → validato, commit ${c.id}`, undefined, card?.task ?? 'model.sculpt');
    this.bus.emit('model:added', { id });
    return true;
  }

  /**
   * A part of the world the Sculptor took from a model of this library (T472, ADR-0243): taken only if the model, rewritten with `<import>` in
   * place of the part's lines, makes the same grid voxel by voxel on every seed the world gives it (`PART_SEEDS` at least, `sameGridErrors`);
   * the part validated as a part (alone it compiles and finishes, includes nothing, says its contract), the model as a model. One commit of
   * the Council with the part's card (`model.part`, paid by who paid for the model): the part's program and entry (`part: true`, its specialty,
   * the model it came from) and the model with its import, its first use. A part with that id and another program, a model changed meanwhile,
   * a part or a brought card as the model, a trade that has its parts, a universe that is only read: no, with the reason (`final` where asking
   * again would change nothing).
   */
  async addWorldPart(source: string, composed: ComposedPart, opts: { specialty: SculptorSpecialty; author: string }): Promise<PartTaken> {
    const info = this.forms.info(source);
    const name = info?.name ?? source;
    // The same nodes as a part the world has (another model of the trade, the same lines): the model includes that one, no second is written.
    const body = (x: string) => x.replace(/^\s*<!--[\s\S]*?-->\s*/, '');
    const twin = Object.keys(this.forms.models()).find((id) => id !== composed.id && isWorldPart(id, this.forms.info(id)) && body(this.files[`models/${id}.xml`] ?? '') === body(composed.part));
    const made: ComposedPart = twin ? { ...composed, id: twin, part: this.files[`models/${twin}.xml`]!, rewritten: composed.rewritten.replace(`<import file="${composed.id}"/>`, `<import file="${twin}"/>`) } : composed;
    const no = (error: string, final = false): PartTaken => {
      this.council.say('kernel', 'scarta', `parte da «${name}»: ${error.slice(0, 200)}`, 'sculptor', PART_TASK);
      return final ? { error, final } : { error };
    };
    if (this.mirror) return no('le parti le prende il mondo, non uno specchio', true);
    const sealed = this.readOnly();
    if (sealed !== undefined) return no(sealed, true);
    const sourcePath = `models/${source}.xml`;
    if (!info || this.files[sourcePath] !== made.original) return no('il modello è cambiato nel frattempo', true);
    if (/^part-/.test(source) || typeof info.brought === 'string') return no('una parte si prende da un modello di questo mondo, non da una parte né da una carta portata', true);
    if (!WORLD_PART_RE.test(made.id)) return no(`«${made.id}» non è il nome di una parte del mondo`, true);
    const partPath = `models/${made.id}.xml`;
    const there = this.files[partPath];
    if (there !== undefined && there !== made.part) return no(`c'è già un'altra «${made.id}»`, true);
    if (there === undefined && worldPartsOf(this.files, opts.specialty).length >= WORLD_PARTS) return no(`${SPECIALTY_NAMES[opts.specialty]} ha già le sue ${WORLD_PARTS} parti del mondo`, true);
    const broken = metaBreak(made.name, wordsOf(this.files), languageOf(this.files));
    if (broken) return no(`il nome: nel mondo non si dice «${broken}»`);
    const cls = classOf(info.class) ?? classOf('object')!;
    const partErrors = this.validator.validateFile(partPath, made.part, boxOf(cls), { part: true });
    if (partErrors.length) return no(partErrors.join('; '));
    const modelErrors = this.validator.validateFile(sourcePath, made.rewritten, info.class === 'structure' ? entryBox(classOf('structure')!, withRoot(info, made.rewritten)) : undefined, { ...(typeof info.time === 'number' ? { time: info.time } : {}), grows: groundJoined(cls, info.size), base: cellarVoxels(info, made.rewritten), files: { [`${made.id}.xml`]: made.part } });
    if (modelErrors.length) return no(modelErrors.join('; '));
    // The same grid on every seed the world gives it; the runs yield between them, so a multiplayer world does not fall silent (ADR-0110).
    const seeds = Math.max(PART_SEEDS, this.forms.seedsOf(source));
    const diff = await sameGridErrors(this.forms, source, made, seeds);
    if (diff.length) return no(diff.join('; '));
    if (this.files[sourcePath] !== made.original || (this.files[partPath] !== undefined && this.files[partPath] !== made.part)) return no('il modello è cambiato nel frattempo', true);
    let index: Record<string, ModelInfo & { card?: CardStamp }> = {};
    try {
      index = JSON.parse(this.repo.working[MODELS_INDEX] ?? '{}');
    } catch {
      index = {};
    }
    this.repo.write(sourcePath, made.rewritten);
    if (twin) {
      // Only the model changes: it includes the part that was there. No card is made (what the call cost waits for the next of its kind).
      this.applyFiles({ ...this.repo.working });
      const c = this.repo.commit(`scultore: «${name}» include la parte «${index[twin]?.name ?? twin}»`, 'agent');
      this.council.say('kernel', 'approva', `«${name}» include la parte del mondo che c'è già (${twin}), al posto delle righe ${made.from}-${made.to}: la stessa griglia su ${seeds} semi → commit ${c.id}`, undefined, PART_TASK);
      this.bus.emit('model:added', { id: source });
      return { id: twin };
    }
    // Who paid for the model pays for its part: the same payer, on the card of the part (ADR-0195: and what its calls cost).
    const payer = index[source]?.card?.payer;
    index[made.id] = { class: cls.id, specialty: opts.specialty, part: true, name: `Parte: ${made.name}`, author: opts.author, ...(typeof info.score === 'number' ? { score: info.score } : {}), from: source };
    this.repo.write(partPath, made.part);
    this.repo.write(MODELS_INDEX, JSON.stringify(index, null, 1) + '\n');
    this.applyFiles({ ...this.repo.working });
    const c = this.commitContent(`scultore: la parte «${made.name}» da «${name}»`, PART_TASK, 'sculptor', payer);
    this.council.say('kernel', 'approva', `parte del mondo «${made.name}» (${made.id}) da «${name}», righe ${made.from}-${made.to}: la stessa griglia su ${seeds} semi → commit ${c.id}`, undefined, PART_TASK);
    this.bus.emit('model:added', { id: made.id });
    this.bus.emit('model:added', { id: source });
    return { id: made.id };
  }

  /** The parts of the world of a trade, with their programs, the best voted first (T472): what the director counts and offers. */
  worldParts(specialty: SculptorSpecialty): Array<{ id: string; xml: string }> {
    return worldPartsOf(this.files, specialty);
  }

  /**
   * The Scenografo's interior of a building, on its entry of the library (T410, ADR-0214): only a structure the index has, or a complex of
   * the universe's module (T596: its entry the interior only, the kernel makes the rest); a commit of the Council (`models/` is its to write),
   * with no card of its own (the interior is part of the building's, as its model).
   */
  setInterior(asked: string, spec: InteriorSpec, message: string): boolean {
    // A complex with a piece of the world's networks (T613): on the entry of the complex without it.
    const id = complexBaseId(asked);
    let index: Record<string, ModelInfo> = {};
    try {
      index = JSON.parse(this.repo.working[MODELS_INDEX] ?? '{}');
    } catch {
      return false;
    }
    // A complex (T592) has no program of models/: its entry holds only what the kernel does not make again, the interior (T596).
    const complex = this.forms.complexOf(id) ? this.forms.info(id) : undefined;
    if (complex) index[id] = { class: complex.class, ...(complex.size ? { size: complex.size } : {}), name: complex.name ?? id, author: 'kernel' };
    else if (!index[id] || index[id].class !== 'structure' || this.repo.working[`models/${id}.xml`] === undefined) return false;
    index[id] = { ...index[id], interior: spec };
    this.repo.write(MODELS_INDEX, JSON.stringify(index, null, 1) + '\n');
    this.applyFiles({ ...this.repo.working });
    const c = this.commitContent(message, INTERIOR_TASK, 'scenographer');
    this.council.say('kernel', 'approva', `interno di «${index[id].name ?? id}» (${id}) → ${spec.rules.length} regole, commit ${c.id}`, undefined, INTERIOR_TASK);
    return true;
  }

  // --- The cards that do not work here (T296, ADR-0172) -----------------------------------------------------------------------

  /** Whether a model of the library is a card that came with a choice (T295): only those are isolated and taken away like this. */
  private isBrought(model: string): boolean {
    return typeof this.forms.info(model)?.brought === 'string';
  }

  /** A form is ready: a brought card's program that made nothing one sees is broken; a complex says where the world's networks renounce. */
  private formReady(f: Form): void {
    if (f.result?.complex && !f.furnished && this.forms.current(f)) this.networksRenounced(f);
    // A complex with its underground ready (T635): the underpasses to the next ones, the seams they feed.
    if (f.result?.complex?.under && this.forms.current(f)) this.knitUnderground();
    if (!f.result || this.broken.has(f.model) || !this.isBrought(f.model) || !this.forms.current(f)) return;
    if (!anyVisible(f.result.grid, f.result.palette)) this.cardBroke(f.model, 'empty', breakReason('empty', { seed: f.seed }));
  }

  /**
   * A form failed: a brought card's program that threw, or whose worker stopped or did not answer, is broken. A complex none of whose seeds
   * weaves (T617: the place's, then the next ones, `COMPLEX_RETRIES`) is a shortfall of the Architect's massing: the lot keeps the generic.
   */
  private formFailed(f: Form): void {
    // A furnished one that failed is made again bare (`Forms.settled`): the bare one says it, once.
    if (isComplexModel(f.model) && !f.furnished && this.forms.current(f)) this.complexFailed(f);
    if (this.broken.has(f.model) || !this.isBrought(f.model) || !this.forms.current(f)) return;
    this.cardBroke(f.model, 'fault', breakReason('fault', { seed: f.seed, error: f.error }));
  }

  /**
   * Where a network of the world renounces under a complex (T613, U3; the shortfalls of ADR-0130): what its piece offered and it did not dig
   * (the sewers no stair reaches, the metro's line with no station, a second line crossing the block), or its underground that did not hold.
   * Once a form (the bare one of a furnished building says nothing: it is the same complex), on the server and alone, never on a mirror.
   */
  private networksRenounced(f: Form): void {
    const info = f.result?.complex;
    if (!info || this.mirror || !this.forms.complexOf(f.model) || f.model.indexOf(PIECE_MARK) < 0) return;
    const what = `«${this.forms.complexOf(f.model)!.massing.concept}» (${info.massing})`;
    const words: Record<string, string> = { sewer: 'la fogna', metro: 'la metropolitana', 'metro-crossing': "l'incrocio di due linee della metropolitana" };
    for (const r of info.renounced ?? [])
      this.noteShortfall({ request: `${words[r] ?? r} sotto il complesso ${what}`, agent: 'sculptor', task: UNDER_NET_TASK, outcome: 'fault', reason: r === 'metro-crossing' ? 'il programma del sottosuolo fa una linea sola per blocco' : `al seme ${info.seed}: nessuna scala del blocco né cucitura raggiunge la rete` });
    if (info.underProblem) this.noteShortfall({ request: `il sottosuolo del complesso ${what}`, agent: 'sculptor', task: UNDER_NET_TASK, outcome: 'fault', reason: `al seme ${info.seed}: ${info.underProblem}` });
  }

  /** The shortfall of a complex that does not weave at any seed of its chain (T617): its massing by name, the seed of its place. */
  private complexFailed(f: Form): void {
    const mod = this.complexModule();
    const m = mod ? this.forms.complexOf(f.model)?.massing : undefined;
    const what = m ? `il complesso «${m.concept}» (${m.name})` : `il complesso ${f.model}`;
    this.noteShortfall({ request: what, agent: 'sculptor', task: MASSING_TASK, outcome: 'fault', reason: `al seme ${f.seed}: ${f.error ?? 'non si tesse'}` });
  }

  /**
   * A brought card does not work in this world (T296, ADR-0172): it and its copies (the same program under other ids, `cardFamily`) are
   * isolated, what wore them wears the generic model of its class, and the master is shown why (a fault, `card:<id>`; in the world, a line of
   * the Council's log, which only the master hears). The forms say it of a model, the sound director of a sound, a mirror of what its world
   * said. What is not a brought card, or is already broken, changes nothing: false.
   */
  cardBroke(id: string, why: BreakKind, reason: string): boolean {
    if (typeof id !== 'string' || this.broken.has(id) || !this.isBrought(id)) return false;
    const info = this.forms.info(id)!;
    const name = reasonText(info.name, 120) || id;
    const kind = info.class === SOUND_CLASS ? 'sound' : 'model';
    const text = reasonText(reason) || breakReason(why);
    const family = cardFamily(this.files, id);
    for (const f of family) {
      if (this.broken.has(f)) continue;
      this.broken.set(f, { id: f, name, kind, why, reason: text, ...(f !== id ? { same: id } : {}) });
      this.forms.isolate(f);
    }
    this.unwear(new Set(family));
    // Alone the one who plays is the master; in a multiplayer game the master's mirror (the one with a branch to publish), never a player's.
    if (!this.mirror || this.publisher) this.faults.raise(`card:${id}`, brokenFault(this.broken.get(id)!));
    const meanwhile = kind === 'sound' ? 'Il suono tace' : 'Chi la usava veste il modello generico';
    if (!this.mirror) this.council.say('kernel', 'obietta', `la carta «${name}» (${family.join(', ')}) non funziona in questo mondo: ${text}. ${meanwhile}; il master può toglierla dalla console, scheda Universo.`, kind === 'sound' ? 'musician' : 'sculptor', 'card.broken');
    this.bus.emit('card:broken', { id, ids: family, why, reason: text });
    return true;
  }

  /** The brought cards that do not work in this world, and why. */
  brokenCards(): BrokenCard[] {
    return [...this.broken.values()];
  }

  /** The brought cards of this universe as the master's console lists them: one per card (its copies with it), and why one does not work. */
  broughtCards(): BroughtCardView[] {
    return broughtCardsOf(this.files, this.broken);
  }

  /**
   * On a mirror, what its world says is broken (T296): the same cards isolated here, so that this client draws what the world uses, and the
   * master's console shows them. What this client found broken by itself stays so.
   */
  worldBroken(list: readonly BrokenCard[]): void {
    if (!this.mirror) return;
    for (const b of list) if (!this.broken.has(b.id)) this.cardBroke(b.id, b.why, b.reason);
  }

  /** A form as this kernel wears it (a mirror, of what its world sends): a card isolated here gives way to the generic of its class, which waits for it. */
  worn<T extends { model: string; seed: number | string }>(fc: T): T | (T & { wanted: string; classe: string }) {
    if (!this.broken.has(fc.model) || this.forms.usable(fc.model)) return fc;
    const classe = this.forms.classOf(fc.model).id;
    const model = this.forms.resolve(fc.model, classe);
    return { ...fc, model, seed: this.forms.seedFor(model, `${fc.model}#${fc.seed}`), wanted: fc.model, classe };
  }

  /** What wears these models wears the generic of its class, and waits for its own (`wanted`): the card mended, or what the Sculptor makes of the id. */
  private unwear(ids: ReadonlySet<string>): void {
    for (const e of this.ecs.query('form')) {
      const fc: FormComp | undefined = this.ecs.get(e, 'form');
      if (!fc || !ids.has(fc.model)) continue;
      const own = fc.model;
      const classe = fc.classe ?? this.forms.classOf(own).id;
      const model = this.forms.resolve(own, classe);
      if (model === own) continue;
      Object.assign(fc, { model, seed: this.forms.seedFor(model, this.ecs.get(e, 'origin')?.key ?? String(e)), wanted: own, classe });
      this.instanceFeet.delete(e);
    }
  }

  /**
   * The broken cards whose program is gone or written anew: not broken any more, their faults closed, their isolation let go. A program written
   * anew is tried again; one that comes back (a return to a commit of before) too, and if it still fails it is found broken again. One still
   * broken as it is written stays shown: a rollback clears every fault, and this card is no better for it.
   */
  private forgetMended(): void {
    for (const [id, b] of [...this.broken]) {
      if (this.forms.info(id) && !this.forms.usable(id)) {
        if (!b.same && (!this.mirror || this.publisher) && !this.faults.has(`card:${id}`)) this.faults.raise(`card:${id}`, brokenFault(b));
        continue;
      }
      this.broken.delete(id);
      this.faults.clear(`card:${id}`);
      this.forms.release(id);
    }
  }

  /**
   * The structures that wore a card taken away (T296) wear what their concept wears now: the kernel's own entry of the concept at its size,
   * or another card that came with the same name (`structureModelFor`), and the `ModelDirector` sculpts what is missing.
   */
  private repoint(ids: ReadonlySet<string>): Set<string> {
    const now = new Set<string>();
    for (const e of this.ecs.query('structure', 'form')) {
      const s = this.ecs.get(e, 'structure') as { model?: string; concept: string; size?: SizeTier };
      if (!s.model || !ids.has(s.model)) continue;
      const own = this.structureModelFor(s.concept, s.size);
      s.model = own;
      now.add(own);
      const fc: FormComp = this.ecs.get(e, 'form');
      if (fc.wanted && ids.has(fc.wanted)) fc.wanted = own;
    }
    return now;
  }

  /**
   * The master takes a brought card away from this universe (T296, ADR-0172), with a commit of the kernel: its program and its entry, and those
   * of its copies. What wore it wears the generic of its class and waits for the `ModelDirector`; the music of its environments is the
   * `ScoreDirector`'s to write again; within their caps. If the Council cannot make it again now, the world notes what it lacks (ADR-0130). The
   * card stays where it came from (the universe of its card, the archive of its author) and in this universe's history. Only the master; a mirror
   * asks its world; nothing for a universe that is only read.
   */
  async removeCard(id: string, by: string = this.wanderer().id): Promise<RemoveCardAnswer> {
    const no = (reason: string): RemoveCardAnswer => ({ ok: false, reason });
    if (this.mirror) return no('le carte le toglie il mondo, non uno specchio');
    if (!this.isMaster(by)) return no('solo il master toglie una carta dal suo universo');
    if (this.readOnly() !== undefined) return no('questo universo si legge soltanto');
    if (typeof id !== 'string' || !CARD_ID_RE.test(id) || !this.forms.info(id)) return no('nessuna carta con questo id in questo universo');
    if (!this.isBrought(id)) return no('così si tolgono solo le carte portate prima della Genesi');
    const info = this.forms.info(id)!;
    const name = reasonText(info.name, 120) || id;
    const kind = info.class === SOUND_CLASS ? 'sound' : 'model';
    const family = cardFamily(this.files, id);
    const ids = new Set(family);
    // A part of the world that came with a card stays while a model includes it (T472, ADR-0243): it goes once nobody does.
    const users = isWorldPart(id, info) ? partUsers(this.files, id).filter((u) => !ids.has(u)) : [];
    if (users.length) return no(`la parte «${name}» è inclusa da ${users.map((u) => `«${reasonText(this.forms.info(u)?.name, 60) || u}»`).join(', ')}: si toglie quando nessuno la include più`);
    const why = family.map((f) => this.broken.get(f)?.reason).find(Boolean);
    // What wore it lets go first, while the library still says its class; the structures wear what their concept wears without it.
    for (const f of family) this.forms.isolate(f);
    this.unwear(ids);
    const repointed = this.repoint(ids);
    for (const [p, v] of Object.entries(withoutCards(this.repo.working, family))) this.repo.write(p, v);
    this.applyFiles({ ...this.repo.working });
    // Gone from the library: a return to a commit of before brings it back as it was, to be tried again.
    for (const f of family) this.forms.release(f);
    const lacking = this.lacksAfterRemoval(kind, name, info, new Set([...ids, ...repointed]), why);
    const c = this.repo.commit(`il master toglie la carta «${name}» (${family.join(', ')})${why ? `: ${why}` : ''}`, 'kernel');
    this.council.say('kernel', 'scarta', `carta tolta dal master: «${name}» (${family.join(', ')}) → commit ${c.id}${lacking ? `; ${lacking}` : ''}`, kind === 'sound' ? 'musician' : 'sculptor', 'card.remove');
    this.bus.emit('card:removed', { id, ids: family });
    const next = kind === 'sound' ? 'il suono tace finché il Musicista non scrive un brano nuovo' : 'chi la usava veste il modello generico della sua classe finché lo Scultore non ne scrive uno';
    return { ok: true, removed: family, commit: c.id, text: `«${name}» è tolta (commit ${c.id}): ${lacking ?? next}.` };
  }

  /**
   * After a card is taken away: what the Council would have to make again, and cannot now (the local models, a cap, a knob at zero), is a
   * shortfall (ADR-0130), with the card's reason. What it can make, it will, at its own pace: nothing to note. Says why not, or undefined.
   */
  private lacksAfterRemoval(kind: 'model' | 'sound', name: string, info: ModelInfo, ids: ReadonlySet<string>, why: string | undefined): string | undefined {
    const card = `la carta «${name}» è tolta${why ? ` (${why})` : ''}`;
    if (kind === 'model') {
      // What the world still names (a module, an item, a structure of a concept): the director would sculpt it, if it could.
      const wanted = this.sculpting.missing(true).filter((r) => ids.has(r.id));
      const blocked = wanted.length ? this.sculpting.blocked() : undefined;
      if (!blocked) return undefined;
      for (const r of wanted) this.noteShortfall({ request: `il modello di «${r.nome}»`, agent: 'sculptor', task: 'model.sculpt', outcome: 'fault', reason: `${card}; ${blocked}` });
      return `${blocked}; resta il modello generico`;
    }
    const environments = info.sound?.use === 'music' ? (info.sound.environments ?? []) : [];
    const blocked = environments.length ? this.composing.blocked() : undefined;
    if (!blocked) return undefined;
    this.noteShortfall({ request: `la musica di ${environments.join(', ')}`, agent: 'musician', task: COMPOSE_TASK, outcome: 'fault', reason: `${card}; ${blocked}` });
    return `${blocked}; suona la musica del momento`;
  }

  /** Which file a piece of the Council's work is about (the avatars walk there). */
  pathForFeed(e: FeedEntry): string | undefined {
    // The Musician works before the screen of the Artist's house: its programs stand on shelves upstairs, out of sight.
    if (e.task?.startsWith('sound.')) return undefined;
    for (const id of this.modules.keys()) if (e.text.includes(id)) return this.modules.get(id)!.manifestPath;
    const t = e.task ?? '';
    if (t.startsWith('chunk.')) return 'modules/world.layouts/manifest.json';
    if (t === MASSING_TASK || t === UNDER_TASK || t === MASSING_WRITE_TASK || t === TYPOLOGY_FORMS_TASK || t === QUARTER_TASK || t === BRICK_TASK) return this.complexModule()?.dir ? `${this.complexModule()!.dir}manifest.json` : 'world/bible.json';
    // The Artist writes the palette of a typology in its house, with the style guide (T595).
    if (t === TYPOLOGY_PALETTE_TASK) return 'world/style.md';
    if (t === DISTRIBUTIONS_TASK) return `modules/${DISTRIBUTIONS_MODULE}/manifest.json`;
    if (t.startsWith('genesis.')) return t === 'genesis.terrain' || t === 'genesis.physics' || t === 'genesis.strata' || t === 'genesis.cover' ? 'modules/world.terrain/manifest.json' : 'world/bible.json';
    if (t.startsWith('content.')) return 'modules/items.base/manifest.json';
    if (t === 'action.judge') return 'modules/core.effects/logic.lua';
    if (t === 'spell.name') return this.files['modules/magic.spells/manifest.json'] ? 'modules/magic.spells/manifest.json' : 'modules/magic.runes/manifest.json';
    // The Scenografo works where the models are, in the Artist's house (T410).
    if (t.startsWith('model.') || t === INTERIOR_TASK) return 'world/style.md';
    // The Actor's lines are about no file: it speaks from its post in the Studio of the Characters.
    if (e.from === 'actor') return undefined;
    return e.from === 'kernel' ? undefined : `prompts/agents/${e.from}.md`;
  }

  /** The player talks to an agent of the Council, in the corona. It may accept to make something. */
  async talkToAgent(agent: AgentId, text: string): Promise<{ say: string; forged?: string; runes?: string[] }> {
    const history = this.agentTalks.get(agent) ?? [];
    this.agentTalks.set(agent, history);
    const chi = this.payerNow();
    const here = this.chunkAt(this.wandererCarpet().x, this.wandererCarpet().y)?.plan?.layout;
    if (agent === 'liaison') return this.askLiaison(text, history, chi, here);
    let r;
    try {
      r = await agentReply(this.council, agent, history, text);
    } catch (e) {
      this.noteShortfall({ request: text, who: chi, agent: agent, task: 'agent.chat', outcome: 'error', reason: (e as Error).message });
      return { say: `(${AGENTS[agent].name} non risponde: ${(e as Error).message})` };
    }
    history.push({ who: 'player', text }, { who: 'npc', text: r.say });
    this.archive.go(agent, undefined, r.say);
    if (!r.forge) return { say: r.say };
    if (agent === 'cartographer') {
      const env = await this.createEnvironment(r.forge);
      return { say: r.say, forged: env.summary };
    }
    if (agent === 'musician') return { say: r.say, forged: (await this.composing.make({ richiesta: r.forge }, chi, here)).summary };
    // The Scenografo furnishes the types of building by itself (T410): what it accepts in a talk is not a module for the Forge.
    if (agent === 'scenographer') return { say: r.say };
    const f = await this.forgeModule(r.forge, 'agente', undefined, true);
    return { say: r.say, forged: f.summary };
  }

  /**
   * The Referente takes the transcended wanderer's request to the right team: the Forge, the
   * Cartographer, the Artist, the rules, the Narrator's packs. The Council says yes to almost anything.
   */
  private async askLiaison(text: string, history: Turn[], chi: string, here: string | undefined): Promise<{ say: string; forged?: string; runes?: string[]; credits?: { target: string; amount: number } }> {
    const lacking = (esito: 'refusal' | 'invalid' | 'error', motivo: string, agente: AgentId = 'liaison') => this.noteShortfall({ request: text, who: chi, agent: agente, task: 'referente.coordinate', outcome: esito, reason: motivo });
    let r;
    try {
      r = await liaisonReply(this.council, history, text);
    } catch (e) {
      lacking('error', (e as Error).message);
      return { say: `(il Referente non risponde: ${(e as Error).message})` };
    }
    history.push({ who: 'player', text }, { who: 'npc', text: r.say });
    this.archive.go('liaison', undefined, r.say);
    if (r.refusal) {
      lacking('refusal', r.refusal);
      return { say: r.say, forged: `Il Concilio rifiuta: ${r.refusal}` };
    }
    const req = r.request ?? text;
    this.council.say('liaison', 'info', `il viandante chiede: «${text}» → ${r.task}`, r.task === 'environment' || r.task === 'cover' ? 'cartographer' : r.task === 'resculpt' ? 'artist' : r.task === 'music' ? 'musician' : r.task === 'rule' ? 'arbiter' : r.task === 'physics' || r.task === 'automaton' ? 'physicist' : r.task === 'none' ? undefined : 'narrator', 'referente.coordinate');
    switch (r.task) {
      case 'item':
      case 'thing': {
        // A thing of the world (T515) goes in the place they said, or where they stand: «metti una fontana in piazza». What the Forge made a
        // thing though asked as an item (a fountain stands where it is built) goes there too.
        const f = await this.forgeModule(req, 'agente', r.task === 'item' ? 'item' : 'object', true);
        const put = f.ok && f.id ? this.placeAsked(f.id, r.target) : undefined;
        return { say: r.say, forged: put ? `${f.summary}, a «${put}»` : f.summary };
      }
      case 'character':
        return { say: r.say, forged: (await this.forgeModule(req, 'agente', 'npc', true)).summary };
      case 'environment':
        return { say: r.say, forged: (await this.createEnvironment(req)).summary };
      case 'items':
        return { say: r.say, forged: (await this.growContent(`richiesta del viandante: ${req}`, 12, true, chi)) ? 'Il Narratore ha scritto un pacchetto di oggetti nuovi.' : 'Il pacchetto non è venuto.' };
      case 'mechanic':
        return { say: r.say, forged: (await this.forgeMechanic(req)).summary };
      case 'rule': {
        this.recordRule({ key: `regola|${normName(req).slice(0, 60)}`, text: req, possible: true, story: 'stabilito dal viandante trasceso, accolto dal Concilio', effects: ['regola'] }, true, { task: 'referente.coordinate', author: this.wanderer().id });
        return { say: r.say, forged: `Nuova regola del mondo: ${req}` };
      }
      case 'rune': {
        // The master's runes (T42f): in a multiplayer game the Council gives them, alone they are found in the world.
        if (!this.manyPlayers() || !this.isMaster()) return { say: r.say, forged: 'Le rune non si chiedono: si trovano nel mondo.' };
        const runes = askedRunes(r.runes);
        if (!runes.length) {
          lacking('invalid', 'non si capisce quali rune');
          return { say: r.say, forged: 'Il Referente non capisce quali rune vuoi.' };
        }
        // A mirror (the kernel of the master's branch) gives nothing: the server gives them in the world.
        if (!this.mirror) this.grantRunes(runes);
        return { say: r.say, forged: `Il Concilio ti dà ${runes.length === 1 ? 'la runa' : 'le rune'} ${runes.map((t) => `«${t}»`).join(' ')}.`, runes };
      }
      case 'music':
        return { say: r.say, forged: (await this.composing.make({ richiesta: req }, chi, here)).summary };
      case 'physics': {
        // The Physicist reshapes the physics with the world on (T452, ADR-0235): a terrain, or the gravity of the world.
        const made = await this.reshapePhysics(req, chi);
        if (!made.ok) return { say: r.say, forged: `Il Fisico non lo fa: ${made.reason}` };
        return { say: r.say, forged: made.text };
      }
      case 'cover': {
        // The cover of a terrain with the world on (T545, ADR-0269): the Cartographer chooses among the covers the library has.
        const made = await this.coverTerrain(req, chi);
        if (!made.ok) return { say: r.say, forged: `Il Cartografo non lo fa: ${made.reason}` };
        return { say: r.say, forged: made.text };
      }
      case 'automaton': {
        // The Physicist adds, tunes or removes a cellular automaton within the fixed load budget (T482, ADR-0254).
        const made = await this.defineAutomaton(req, chi);
        if (!made.ok) return { say: r.say, forged: `Il Fisico non lo fa: ${made.reason}` };
        return { say: r.say, forged: made.text };
      }
      case 'individual': {
        // An individual the master declares (T376, ADR-0188 §5.2): the Narrator writes them with the facts given, where the master said.
        const made = await this.declareIndividual({ facts: req, name: r.name, where: r.target }, chi);
        if (!made.ok) {
          lacking('invalid', made.reason, 'narrator');
          return { say: r.say, forged: `L'individuo non entra: ${made.reason}` };
        }
        return { say: r.say, forged: made.text };
      }
      case 'venture': {
        // A work of many the master asks (T245g, `venture.plan`): only the master rewrites the world (rule 8b); the Narrator plans it, the
        // kernel places it in the place named or the nearest one.
        if (this.manyPlayers() && !this.isMaster()) return { say: r.say, forged: 'Solo chi guida il mondo mette la gente al lavoro.' };
        const made = await this.npc.askVenture(req, chi, 'referente', { name: r.target, at: this.wandererAt(this.wanderer().id) ?? this.wandererCarpet() });
        if (!made.ok) {
          lacking('invalid', made.reason, 'narrator');
          return { say: r.say, forged: `Il lavoro non parte: ${made.reason}` };
        }
        return { say: r.say, forged: `Nasce «${made.venture.title}»: ${made.venture.phases.map((f) => f.name).join(' → ')}` };
      }
      case 'directive': {
        // The master's directives (T374, ADR-0191): only the master gives them; one that breaks the fourth wall goes back to the
        // Referente once, with the reason, and what still breaks it does not go in.
        let made = this.addDirective(r.section, req);
        let say = r.say;
        if (!made.ok && made.wall) {
          const again = await liaisonReply(this.council, history, text, made.reason).catch(() => undefined);
          if (again?.task === 'directive') {
            made = this.addDirective(again.section, again.request ?? req);
            say = again.say;
          } else if (again?.refusal) made = { ok: false, reason: again.refusal };
        }
        if (!made.ok) {
          lacking('invalid', made.reason);
          return { say, forged: `La direttiva non entra: ${made.reason.replace(/^la direttiva: /, '')}` };
        }
        return { say, forged: `Nelle direttive, per «${sectionTitle(made.section, languageOf(this.files))}»: ${made.line}` };
      }
      case 'resculpt': {
        const target = this.findExhibit(r.target ?? req);
        if (!target) {
          lacking('invalid', `non trova «${r.target ?? req}»`, 'sculptor');
          return { say: r.say, forged: `Lo Scultore non trova «${r.target ?? req}».` };
        }
        if (this.requestResculpt(target.target, req)) return { say: r.say, forged: `Lo Scultore riscolpirà «${target.label}».` };
        lacking('invalid', `non può riscolpire «${target.label}»`, 'sculptor');
        return { say: r.say, forged: 'Lo Scultore non può riscolpirlo.' };
      }
    }
    return { say: r.say };
  }

  /** Something with a model, by name (a module, an item, a terrain). */
  findExhibit(name: string): Exhibit | undefined {
    const n = normName(name);
    const all = [...this.exhibits(this.files), ...this.terrainExhibits()];
    return all.find((e) => normName(e.label) === n) ?? all.find((e) => n.includes(normName(e.label).split(' ')[0]) && normName(e.label).length >= 3) ?? all.find((e) => normName(e.label).includes(n));
  }

  /** The game of this universe (universe.json → partita), chosen at the Genesis. */
  gameSetup(): GameSetup {
    return this.config.game;
  }

  /** A multiplayer game (ADR-0050): the carpet, the rollback and the Council are the master's. */
  manyPlayers(): boolean {
    return this.gameSetup()?.mode === 'multiplayer';
  }

  /** Whether a wanderer (the one acting, by default) is the master (T37): alone, always. */
  isMaster(id: string | undefined = this.wanderer().id): boolean {
    return !this.manyPlayers() || (!!id && id === (this.gameSetup().master ?? SOLO));
  }

  /** The pace of the world now (T373, ADR-0188 §3). */
  worldPace(): WorldPace {
    return this.pace;
  }

  /** Whether the master holds the world (`hold`): new places stay drafts and nothing the world does by itself calls the models. */
  paceHeld(): boolean {
    return this.pace.mode === 'hold';
  }

  /** Whether the budget stopped the Cartographer a moment ago (T457, ADR-0231): the new places stay drafts until `BUDGET_RETRY` has passed. */
  budgetHeld(): boolean {
    return this.time < this.budgetHeldUntil;
  }

  /** A pause of the Sculptor or of the Musician as the pace makes it: longer in a slow world, never shorter. */
  pacedGap(gap: number): number {
    return paceGap(gap, this.pace);
  }

  /**
   * The master sets the pace of the world (T373): `normal`, `slow` (fewer new places a minute, never above the lobby's) or `hold`. Only the master;
   * on a mirror the world decides (the thin client sends it). The pace as it is now, or why not.
   */
  async setPace(raw: unknown, by: string = this.wanderer().id): Promise<PaceAnswer> {
    if (this.mirror) return { ok: false, reason: 'il ritmo lo decide il mondo, non uno specchio' };
    if (!this.isMaster(by)) return { ok: false, reason: 'solo il master decide il ritmo del mondo' };
    return { ok: true, pace: this.applyPace(raw) };
  }

  /**
   * The pace as the server says it (`.campaign`, the route) or as the master set it, repaired; `pace` on the bus when it changes (the world's
   * process tells its server, which keeps it). `quiet`: a value that comes from where it is kept, not told back. Going on again, the drafts nearest
   * to the wanderers are planned first, as always.
   */
  applyPace(raw: unknown, quiet = false): WorldPace {
    const pace = readPace(raw);
    if (samePace(pace, this.pace)) return this.pace;
    this.pace = pace;
    if (!this.mirror) this.council.say('kernel', 'info', `ritmo del mondo: ${PACE_NAME[pace.mode]}${pace.mode === 'slow' ? ` (${placesPerMinute(pace, this.manyPlayers() ? (this.config.ai.placesPerMinute ?? Kernel.CHUNKS_PER_MINUTE) : Infinity)} luoghi nuovi al minuto)` : ''}`);
    if (!quiet) this.bus.emit('pace', pace);
    return pace;
  }

  /**
   * The master declares a region of the atlas (T375, ADR-0188 §5, ADR-0201): the Cartographer's environment, a filler (the places repeat an
   * environment the world has, without calls) or held (the places stay drafts). Only the master; on a mirror the world decides (the thin client
   * sends it). Checked by `masterRegion` (texts of a player, the fourth wall, the caps), written by the kernel in `world/atlas.json` with a commit
   * of its own, without calls. The places already planned in it stay as they are; the new ones follow it.
   */
  async declareRegion(raw: unknown, by: string = this.wanderer().id): Promise<RegionAnswer> {
    if (this.mirror) return { ok: false, reasons: ['le regioni le scrive il mondo, non uno specchio'] };
    if (!this.isMaster(by)) return { ok: false, reasons: ['solo il master dichiara le regioni'] };
    const r = masterRegion(this.atlasNow(), raw, this.content.layouts, wordsOf(this.files));
    if ('errors' in r) return { ok: false, reasons: r.errors };
    const kind = REGION_KIND_NAME[r.region.kind ?? 'plan'];
    this.writeAtlasFile(r.atlas, `regione del master «${r.region.name}» (${kind})`);
    return { ok: true, region: r.region };
  }

  /** «Libera» (T375): a region of the master taken away; the places it held are planned as the rest of the world. Only the master. */
  async releaseRegion(id: unknown, by: string = this.wanderer().id): Promise<RegionAnswer> {
    if (this.mirror) return { ok: false, reasons: ['le regioni le scrive il mondo, non uno specchio'] };
    if (!this.isMaster(by)) return { ok: false, reasons: ['solo il master libera le regioni'] };
    const r = withoutMasterRegion(this.atlasNow(), id);
    if (!r) return { ok: false, reasons: ['nessuna regione del master con questo nome'] };
    this.writeAtlasFile(r.atlas, `regione del master «${r.region.name}» liberata`);
    return { ok: true, region: r.region };
  }

  private writeAtlasFile(atlas: Atlas, message: string): void {
    this.repo.write(ATLAS_FILE, writeAtlas(atlas));
    this.applyFiles({ ...this.repo.working });
    this.repo.commit(message, 'agent');
    this.council.say('kernel', 'info', message, 'cartographer', 'atlas');
  }

  /** God mode (T42a): in a multiplayer game the master does not die, has no needs, takes no harm from the others. */
  godMode(id: string | undefined = this.wanderer().id): boolean {
    return this.manyPlayers() && this.isMaster(id);
  }

  /** A wanderer's credit balance in USD (T45a): what the ledger says (ADR-0104); an anonymous one has none. */
  creditsOf(id: string = this.wanderer().id): number {
    return this.isAnonymous(id) ? 0 : this.ledger.balance(id);
  }

  /** Sets a wanderer's credit spending cap for this session (T45d: lobby). */
  setSessionCap(id: string, tetto: number): void {
    if (tetto <= 0) {
      this.sessionCap.set(id, 0);
      this.sessionSpent.set(id, 0);
      return;
    }
    this.sessionCap.set(id, tetto);
    this.sessionSpent.set(id, 0);
    const before = this.capBudgeted.get(id) ?? 0;
    if (tetto <= before) return;
    this.capBudgeted.set(id, tetto);
    const added = addBudgetFromCap(this.config.ai, tetto - before);
    if (this.ai?.limits) {
      this.ai.limits.text += added.textCalls;
    }
  }

  /** Credit spending cap set for this session, if any (T45d). */
  sessionCapOf(id: string = this.wanderer().id): number | undefined {
    return this.sessionCap.get(id);
  }

  /** Amount of credits spent in this session (T45d). */
  sessionSpentOf(id: string = this.wanderer().id): number {
    return this.sessionSpent.get(id) ?? 0;
  }

  private rationing = new Rationing();

  /** Whether the master's knob keeps a call of this task from the models (T247): the Council gives it to the local ones. */
  private rationed(task: string): boolean {
    const knob = knobOfTask(task);
    if (!knob) return false;
    const c = this.coefficients()[knob];
    if (c <= 0) return true;
    // The plan of a place is rationed by the kernel before it asks (`planRationed`, T660): what went through is not rationed again.
    if (task === 'chunk.plan') return false;
    return rationedKnob(task) !== undefined && !this.rationing.allows(knob, c);
  }

  /**
   * Whether the calls asked by `id` (a wanderer, or `comune`) can go to the models (T45a, T45d: balance and session ceiling). Where the
   * master pays (T372, ADR-0188) it is the master's purse that answers for everyone: their balance and their ceiling; an anonymous wanderer
   * stays with the local models unless the universe is private (`privateWorld`), and without accounts what the world asks is free as before.
   */
  hasCredits(id: string = this.wanderer().id): boolean {
    if (!this.manyPlayers()) return true;
    if (this.masterPays()) {
      if (id === COMUNE) return (!this.commonNeedsPayer && !this.payWithKeys()) || this.canPay(this.masterId());
      if (id !== this.masterId() && this.isAnonymous(id) && !this.privateWorld && !this.payWithKeys()) return false;
      return this.canPay(this.masterId());
    }
    if (id === COMUNE) {
      // With the players' keys (T363) nothing is free: the host's key pays the commons where it has one, else the turn of those who hold a key.
      if (this.payWithKeys()) return !!this.keyPolicy?.server || this.connectedIds().some((w) => this.hasCredits(w));
      return !this.commonNeedsPayer || this.connectedIds().some((w) => this.hasCredits(w));
    }
    return this.canPay(id);
  }

  /**
   * Whether a wanderer's own purse pays now: the session's ceiling not reached, and credits left; with the players' keys (T363) a key the server
   * holds that has not said 402, an anonymous one too (D52.4: with a key of their own they pay for themselves).
   */
  private canPay(id: string): boolean {
    if (this.payWithKeys()) {
      if (!this.keyHolders.has(id)) return false;
    } else if (this.isAnonymous(id)) return false;
    const tetto = this.sessionCap.get(id);
    const spent = this.sessionSpent.get(id) ?? 0;
    if (tetto !== undefined && spent >= tetto) return false;
    return this.payWithKeys() || this.creditsOf(id) > 0;
  }

  /** The wanderers connected now, or (where nobody counts them) those of the world. */
  private connectedIds(): string[] {
    return this.connectedWanderers ? this.connectedWanderers() : this.wanderers().map((w) => w.id);
  }

  /** How this world's calls are paid (T363, ADR-0197), said by the server when the world opens; nothing else sets it. */
  setKeyPolicy(policy: KeyPolicy | undefined): void {
    this.keyPolicy = policy ? { players: policy.players === true, server: policy.server === true } : undefined;
  }

  keyPolicyOf(): KeyPolicy | undefined {
    return this.keyPolicy ? { ...this.keyPolicy } : undefined;
  }

  /** Whether the wanderers pay with their own keys of OpenRouter (T363): a multiplayer game whose server said so. */
  payWithKeys(): boolean {
    return this.manyPlayers() && !!this.keyPolicy?.players;
  }

  /** Whether a wanderer holds a key that can pay now (T363), as the server last said. */
  holdsKey(id: string): boolean {
    return this.keyHolders.has(id);
  }

  /**
   * Who holds a key of OpenRouter now (T363), by value from the server: ids only. One who held a key and no longer does hears it as exhausted
   * credits (their key said 402, or was revoked): from then on the local models, as with an empty balance.
   */
  setKeys(keys: KeyHolders): void {
    const ids = (v: unknown) => (Array.isArray(v) ? v.filter(validWandererId) : []);
    const before = this.keyHolders;
    this.keyHolders = new Set(ids(keys?.holders));
    this.keysExhausted = new Set(ids(keys?.exhausted));
    for (const id of before) {
      if (this.keyHolders.has(id)) continue;
      const why = this.keysExhausted.has(id) ? 'il credito della sua chiave di OpenRouter è finito' : 'la sua chiave di OpenRouter non vale più';
      const whose = this.masterPays() && id === this.masterId() ? 'le richieste di tutti' : 'le sue richieste';
      this.council.say('kernel', 'info', `${id}: ${why}: ${whose} useranno i modelli locali.`);
      this.bus.emit('credits:exhausted', { id, motivo: 'finiti' });
    }
  }

  /**
   * Whose keys may pay a call asked by `chi` (T363, ADR-0197), in order, for the gate of OpenRouter: a wanderer's own (where the master pays,
   * the master's); for the commons the host's key where there is one (empty), else the turn: the connected holders, the one who has paid the
   * least of the commons in this universe first, then by id. Empty without the players' keys: the server's.
   */
  keyPayersFor(chi: string): string[] {
    if (!this.payWithKeys()) return [];
    const billed = this.billedTo(chi || COMUNE);
    if (billed !== COMUNE) return this.keyHolders.has(billed) ? [billed] : [];
    if (this.keyPolicy?.server) return [];
    return this.connectedIds()
      .filter((id) => this.keyHolders.has(id))
      .sort((a, b) => this.ledger.spentOf(a).common - this.ledger.spentOf(b).common || (a < b ? -1 : a > b ? 1 : 0));
  }

  /**
   * The ceiling a wanderer brings from the lobby, as this world keeps it (T45d): never more than their balance; with the players' keys (T363)
   * as they said it, the key's own limit being OpenRouter's; an anonymous one without a key of their own spends nothing.
   */
  sessionCapFor(id: string, cap: number): number {
    if (this.payWithKeys()) return cap;
    return this.isAnonymous(id) ? 0 : Math.min(cap, this.creditsOf(id));
  }

  /** The master of a multiplayer game (T37); alone, the one who plays. */
  masterId(): string {
    return this.gameSetup()?.master ?? SOLO;
  }

  /**
   * The spending of this session as a wanderer is shown it (T496, D69.4): alone and for the master the world's, else what the wanderer asked
   * (with the common expenses where everyone pays); projected to an hour at the pace of the session. On a mirror, what the server said.
   */
  spendView(id: string = this.wanderer().id): SpendView {
    if (this.mirror) return this.spendSeen ?? { whose: this.isMaster(id) ? 'world' : this.masterPays() ? 'master' : 'mine', session: 0 };
    const u = this.usage;
    const at = (usd: number) => ({ session: usd, ...(hourlyPace(usd, u.played) !== undefined ? { hour: hourlyPace(usd, u.played) } : {}) });
    if (this.isMaster(id)) return { whose: 'world', ...at(u.session.usd) };
    const own = u.sessionByPayer[id]?.usd ?? 0;
    if (this.masterPays()) return { whose: 'master', ...at(own) };
    return { whose: 'mine', ...at(own), common: u.sessionByPayer[COMUNE]?.usd ?? 0 };
  }

  /** On a mirror, the spending the server says (T496); read without trusting it. */
  setSpendSeen(raw: unknown): void {
    const v = readSpend(raw);
    if (!v || JSON.stringify(v) === JSON.stringify(this.spendSeen)) return;
    this.spendSeen = v;
    this.bus.emit('spend', v);
  }
  private spendSeen?: SpendView;

  /** Whether every call of this match is charged to the master (T372, ADR-0188): a multiplayer game whose expenses are the master's. */
  masterPays(): boolean {
    return this.manyPlayers() && this.gameSetup()?.expenses === 'master';
  }

  /**
   * Who is charged for a call asked by `chi` (T372, ADR-0188), the one place where the policy of the match resolves it: where the master
   * pays, the master; otherwise `chi` itself (a wanderer, or `comune`, which `charge` splits). `chi` never changes (rule 8i): the paces,
   * the usage and the shortfalls keep who asked; the cards are whoever is charged (`sign`, D54.1).
   */
  billedTo(chi: string): string {
    return this.masterPays() ? this.masterId() : chi;
  }

  /** Whether a wanderer is anonymous (T44b, T45a): no account, no credits, plays with local models. */
  isAnonymous(id: string = this.wanderer().id): boolean {
    const entry = this.wanderersById.get(id);
    if (entry?.anonymous !== undefined) return entry.anonymous;
    return !!readWandererState(this.files, id)?.anonymous;
  }

  /** Sets whether a wanderer is anonymous (T44b, T45a). An anonymous wanderer has 0 credits. */
  setAnonymous(id: string, anonimo: boolean): void {
    const entry = this.wanderersById.get(id);
    if (entry) entry.anonymous = anonimo;
    const file = playerFile(id);
    const saved = readWandererState(this.files, id);
    if (!saved && !anonimo) return;
    const updated = saved ?? { name: entry?.name ?? id };
    updated.anonymous = anonimo ? true : undefined;
    const text = JSON.stringify(updated, null, 1) + '\n';
    this.files[file] = text;
    this.repo.write(file, text);
  }

  /**
   * Credits a wanderer (T45a), in the ledger. The kernel's own: Lua, the Council, a branch or a file do not get here (ADR-0104). A
   * mirror has nothing to give: it only shows what the server says. False if the wanderer is anonymous or invalid, or the ledger failed.
   */
  giveCredits(id: string, amount: number): boolean {
    if (this.mirror || !validWandererId(id) || !Number.isFinite(amount) || amount <= 0 || this.isAnonymous(id)) return false;
    try {
      const next = this.ledger.credit(id, amount);
      this.bus.emit('credits:changed', { id, crediti: next, delta: amount });
      return true;
    } catch (e) {
      this.log('crediti', `accredito non riuscito: ${(e as Error).message}`);
      return false;
    }
  }

  /**
   * The master gives credits by hand (ADR-0104): to a wanderer the world knows, within the day's cap of this universe, written down
   * with who gave them. On the master's client this asks the server (`ThinClient`).
   */
  async grantCredits(id: string, amount: number, by: string = this.wanderer().id): Promise<{ ok: boolean; motivo?: string }> {
    if (this.mirror) return { ok: false, motivo: 'i crediti li dà solo il server' };
    if (!this.manyPlayers() || !this.isMaster(by)) return { ok: false, motivo: 'i crediti li dà solo il master, in multigiocatore' };
    if (!Number.isFinite(amount) || amount <= 0) return { ok: false, motivo: 'importo non valido' };
    if (!validWandererId(id) || !(this.wanderersById.has(id) || readWandererState(this.files, id))) return { ok: false, motivo: 'viandante sconosciuto' };
    if (this.isAnonymous(id)) return { ok: false, motivo: 'un anonimo non riceve crediti' };
    try {
      const over = this.ledger.grant(by, id, amount, this.grantCap, Date.now());
      if (over) return { ok: false, motivo: `oltre il tetto delle ricariche a mano di oggi: restano ${over.left} crediti` };
    } catch (e) {
      return { ok: false, motivo: (e as Error).message };
    }
    this.bus.emit('credits:changed', { id, crediti: this.creditsOf(id), delta: amount });
    this.council.say('kernel', 'info', `${by} dà ${amount} crediti a ${id}.`);
    return { ok: true };
  }

  /**
   * Applies a credit recharge from Stripe (T45e), once for each event (`Ledger.pay`).
   * Refuses anonymous wanderers and already processed events.
   */
  creditRecharge(payment: PaymentRecord): { ok: boolean; motivo?: string; duplica?: boolean } {
    if (!payment.eventId) return { ok: false, motivo: 'manca eventId' };
    if (this.ledger.payment(payment.eventId)) return { ok: true, duplica: true };
    if (this.isAnonymous(payment.wandererId)) return { ok: false, motivo: 'un anonimo non compra crediti' };
    if (!validWandererId(payment.wandererId)) return { ok: false, motivo: 'impossibile accreditare' };
    if (!this.ledger.pay(payment)) return { ok: true, duplica: true };
    this.bus.emit('credits:changed', { id: payment.wandererId, crediti: this.creditsOf(payment.wandererId), delta: payment.crediti });
    this.bus.emit('payment:received', payment);
    return { ok: true };
  }

  /** What a mirror shows of its own balance: what the server said (T45a). Elsewhere nothing sets a balance. */
  setCredits(id: string, amount: number): boolean {
    if (!this.mirror || !validWandererId(id) || !Number.isFinite(amount) || amount < 0) return false;
    const now = this.ledger.balance(id);
    if (amount > now) this.ledger.credit(id, amount - now);
    else if (amount < now) this.ledger.charge(id, now - amount);
    this.bus.emit('credits:changed', { id, crediti: amount });
    return true;
  }

  /** The platform fee of this world (ADR-0132). */
  get platformFee(): number {
    return this.fee;
  }

  /** What a mirror shows of the fee: what the server said. It charges nothing with it; elsewhere nothing sets it. */
  showPlatformFee(fee: unknown): void {
    if (this.mirror && typeof fee === 'number' && fee >= 0 && fee < 1) this.fee = fee;
  }

  /** Deducts credits from a wanderer (T45a), clamping to 0. Tracks session spending against tetto (T45d). */
  deductCredits(id: string, amount: number): number {
    if (amount <= 0) return this.creditsOf(id);
    const { before: cur, after: next } = this.ledger.charge(id, amount);
    this.bus.emit('credits:changed', { id, crediti: next, delta: -amount });
    this.spentInSession(id, amount);
    // Where the master pays (T372) their purse answers for everyone's requests.
    const whose = this.masterPays() && id === this.masterId() ? 'le richieste di tutti' : 'le sue richieste';
    if (cur > 0 && next === 0) {
      this.council.say('kernel', 'info', `I crediti di ${id} sono esauriti: ${whose} useranno i modelli locali.`);
      this.bus.emit('credits:exhausted', { id, motivo: 'finiti' });
      if (this.wanderer().id === id) {
        this.message('Hai esaurito i crediti: le tue richieste saranno gestite dai modelli locali.', 'warn');
      }
    }
    return next;
  }

  /** What a call cost on a wanderer's own key of OpenRouter (T363): in the ledger as spending, and against the ceiling of the session. */
  private spendWithKey(id: string, amount: number, common: boolean): void {
    if (amount <= 0) return;
    const spent = this.ledger.spend(id, amount, common);
    this.bus.emit('credits:spent', { id, usd: spent.usd, common: spent.common, delta: amount });
    this.spentInSession(id, amount);
  }

  /** Counts a cost against a wanderer's ceiling of the session (T45d): at the ceiling, the local models, and they hear it. */
  private spentInSession(id: string, amount: number): void {
    const spentBefore = this.sessionSpent.get(id) ?? 0;
    const spentAfter = Math.round((spentBefore + amount) * 1e6) / 1e6;
    this.sessionSpent.set(id, spentAfter);
    // Where the master pays (T372) their purse answers for everyone's requests.
    const whose = this.masterPays() && id === this.masterId() ? 'le richieste di tutti' : 'le sue richieste';
    const tetto = this.sessionCap.get(id);
    if (tetto !== undefined && spentBefore < tetto && spentAfter >= tetto) {
      this.council.say('kernel', 'info', `${id} ha raggiunto il tetto di crediti fissato (${tetto} USD): ${whose} useranno i modelli locali.`);
      this.bus.emit('credits:exhausted', { id, motivo: 'tetto' });
      if (this.wanderer().id === id) {
        this.message('Hai raggiunto il tetto di crediti per questa sessione: le tue richieste saranno gestite dai modelli locali.', 'warn');
      }
    }
  }

  /**
   * Deducts credits for a completed model call (T45a).
   * Charges the payer (or divides common expenses equally among connected players) the cost plus the platform fee (ADR-0132).
   */
  billCall(r: CallRecord): void {
    if (!this.manyPlayers() || this.mirror) return;
    try {
      this.charge(r);
    } catch (e) {
      // The floor (rule 7): an archive that does not answer does not stop the world.
      this.log('crediti', `addebito non riuscito: ${(e as Error).message}`);
    }
  }

  private charge(r: CallRecord): void {
    // What the provider said it cost where it says (OpenRouter, T362); else a model of Google's off the price list costs what the gate counts it for,
    // the dearest, never nothing (V-024); the local ones are free.
    const usd = callCost(r, r.day, billedModel(r.model)) ?? 0;
    if (usd <= 0) return;
    const total = costWithFee(usd, this.fee);
    const asked = r.who || COMUNE;
    if (this.payWithKeys()) {
      // The players' keys (T363, ADR-0197): whose key answered is what the gate said (`CallRecord.paidBy`); the host's key, where it paid, is
      // counted by the server against its own cap, not here. A key's spending is the ledger's register (`Ledger.spend`), nothing is taken from a balance.
      const payer = r.paidBy ?? (this.billedTo(asked) === COMUNE ? undefined : this.billedTo(asked));
      if (!payer) return;
      this.spendWithKey(payer, total, asked === COMUNE);
      if (payer !== asked && this.masterPays() && payer === this.masterId()) this.usage.paidByMaster(r);
      return;
    }
    // Who asked stays who asked (rule 8i); who is charged is the match's policy (T372, ADR-0188): where the master pays, them alone.
    const payer = this.billedTo(asked);
    if (payer !== COMUNE) {
      this.deductCredits(payer, total);
      // What the master paid for someone else, for their wallet and for the others' (the cost alone, as the usage counts it).
      if (payer !== asked) this.usage.paidByMaster(r);
    } else {
      const eligible = this.connectedIds().filter((id) => !this.isAnonymous(id));
      if (eligible.length > 0) {
        const shares = splitCost(total, eligible.length);
        eligible.forEach((id, i) => {
          this.deductCredits(id, shares[i]);
        });
      }
    }
  }

  /** The wanderer whose body an entity is, if any. */
  wandererOf(entity: Id): string | undefined {
    for (const w of this.wanderersById.values()) if (w.entity === entity) return w.id;
    return undefined;
  }

  /** Another wanderer than the one acting (T43a), if the entity is one: in a kernel that holds them, or in a mirror (`remote`). */
  otherWanderer(entity: Id): string | undefined {
    if (entity === this.wandererEntity) return undefined;
    const remote = this.ecs.get(entity, 'remote')?.id;
    return typeof remote === 'string' ? remote : this.wandererOf(entity);
  }

  /** What another wanderer says of themselves (T44a): their profile here, or what the server told a mirror. */
  introOf(entity: Id): string | undefined {
    const remote = this.ecs.get(entity, 'remote');
    if (typeof remote?.introduction === 'string') return remote.introduction || undefined;
    const id = this.otherWanderer(entity);
    return id ? this.profileOf(id)?.introduction : undefined;
  }

  /** The gods' needs stay full, whatever the world's code did to them this tick. */
  private keepGods(): void {
    if (!this.manyPlayers()) return;
    for (const w of this.wanderersById.values()) {
      if (!this.godMode(w.id)) continue;
      const n: any = this.ecs.get(w.entity, 'needs');
      if (n) Object.assign(n, { hunger: 100, thirst: 100, energy: 100, health: 100, dead: false, ...(typeof n.oxygen === 'number' ? { oxygen: FULL_OXYGEN } : {}) });
    }
  }

  /** A death the world's code announces: true when only gods were dying (they are put back, nobody dies). */
  spareGods(): boolean {
    if (!this.manyPlayers()) return false;
    let mortal = false;
    for (const w of this.wanderersById.values()) {
      const n: any = this.ecs.get(w.entity, 'needs');
      if (n?.dead && !this.godMode(w.id)) mortal = true;
    }
    this.keepGods();
    return !mortal;
  }

  /** Whether a wanderer of a session is dying right now (waiting for the Narrator's verdict on their death). */
  isDying(id: string = this.wanderer().id): boolean {
    return this.dying.has(id);
  }

  /** A death the world's code announces: gods are put back; any mortal whose health ran out dies as themselves (T43c). */
  private mortalDies(cause: string): void {
    if (!this.manyPlayers()) return this.die(cause);
    this.keepGods();
    for (const w of this.wanderersById.values()) {
      const n: any = this.ecs.get(w.entity, 'needs');
      if (!n?.dead || this.godMode(w.id) || this.deathVerdicts.has(w.id)) continue;
      const why = n.thirst <= 0 ? 'sete' : n.hunger <= 0 ? 'fame' : cause;
      this.as(w.id, () => this.die(why));
    }
  }

  /**
   * The game is chosen before the Genesis and never changes after (ADR-0053): the first universe.json
   * fixes it, a later one that says otherwise is written back; only `runGenesis` chooses a new one.
   */
  private keepGame(config: UniverseConfig, files: FileMap): void {
    this.keepNature(config, files);
    if (!this.game) {
      this.game = config.game;
      return;
    }
    if (JSON.stringify(config.game) === JSON.stringify(this.game)) return;
    config.game = this.game;
    let raw: Record<string, unknown>;
    try {
      raw = internalFields('config', JSON.parse(files['universe.json'] ?? '{}'));
    } catch {
      return;
    }
    if (this.repo.working['universe.json'] !== undefined) this.repo.write('universe.json', JSON.stringify({ ...raw, game: this.game }, null, 2) + '\n');
    this.council?.say('kernel', 'scarta', "la partita (morte, modalità, PvP, «Altro…» tra giocatori) si sceglie solo alla Genesi, chi paga le sue spese solo nella lobby: universe.json la tiene com'era");
  }

  /**
   * The nature of the world is chosen at the Genesis with its theme and never changes after (T437, ADR-0224), as the game: the first
   * universe.json fixes it, a later one that says otherwise is written back; only `runGenesis` chooses a new one. A universe without it is
   * the world of today, and nothing is written for it. The gravity is the exception (T452, ADR-0235): the Physicist reshapes it with the
   * world on, and a universe.json that says another one (the kernel's commit, the master's branch published, the server's file on a
   * client) brings it; the rest stays the Genesis's (`keptNature`).
   */
  private keepNature(config: UniverseConfig, files: FileMap): void {
    if (!this.worldNature) {
      this.worldNature = config.nature;
      return;
    }
    if (sameNature(config.nature, this.worldNature)) return;
    this.worldNature = keptNature(this.worldNature, config.nature);
    if (sameNature(config.nature, this.worldNature)) return;
    config.nature = this.worldNature;
    let raw: Record<string, unknown>;
    try {
      raw = internalFields('config', JSON.parse(files['universe.json'] ?? '{}'));
    } catch {
      return;
    }
    if (this.repo.working['universe.json'] !== undefined) this.repo.write('universe.json', JSON.stringify({ ...raw, nature: this.worldNature }, null, 2) + '\n');
    this.council?.say('kernel', 'scarta', "la natura del mondo (geografia, rilievo, cielo, giorno, respiro) si sceglie solo alla Genesi, la gravità e gli automi li rimodella il Fisico: universe.json la tiene com'era");
  }

  /**
   * The nature of this world (T437, ADR-0224): what `world.nature()` gives Lua, a copy. Where there are planets (T449), the nature where the
   * code is: the planet's whose draft the generator makes, else the one of the band of the wanderer acting; never the list of the planets.
   */
  nature(): WorldNature {
    const base = !this.config.nature.planets
      ? { ...this.config.nature }
      : natureOfBand(this.config.nature, this.draftBand ?? (this.ecs.alive.has(this.wandererEntity) ? this.bandAt(this.wandererCarpet().x) : 0));
    // The draft of a plan of before the climates (T510) is drawn with all of them, as it was.
    if (this.draftBefore.climates) delete base.climates;
    else if (base.climates) base.climates = [...base.climates];
    // And the one of a plan of before T541 without the relief and the archipelago, as the generator drew it then.
    if (this.draftBefore.nature) {
      delete base.relief;
      if (base.geography === 'archipelago') base.geography = DEFAULT_NATURE.geography;
    }
    return base.automata ? { ...base, automata: cloneAutomata(base.automata) } : base;
  }

  /** Active cellular automata declared in `universe.json → nature.automata` (T482, copy). */
  automataSpecs(): AutomatonSpec[] {
    return cloneAutomata(this.config.nature.automata ?? []);
  }

  /** Reads a sample from a cellular automaton field at world coordinates `(x, y)` (T482): fresh copy, or undefined. */
  automatonField(id: unknown, x: unknown, y: unknown): FieldSample | undefined {
    if (typeof id !== 'string' || typeof x !== 'number' || typeof y !== 'number' || !this.automata.active) return undefined;
    this.automata.syncWindow();
    return this.automata.sample(id, x, y);
  }

  /**
   * Adds a bounded source or sink to a cellular automaton field at `(x, y)` (T482, V-048).
   * Ignored on mirror clients, for non-finite values, outside loaded places, or once per-tick caps are reached.
   */
  fieldAdd(id: unknown, x: unknown, y: unknown, amount: unknown, amountY?: unknown): boolean {
    if (this.mirror || !this.automata.active) return false;
    if (typeof id !== 'string' || typeof x !== 'number' || typeof y !== 'number' || typeof amount !== 'number') return false;
    // Wasmoon passes Lua `nil` (omitted optional 5th argument) as JS `null`, not `undefined`.
    const ay = amountY == null ? undefined : amountY;
    if (ay !== undefined && typeof ay !== 'number') return false;
    this.automata.syncWindow();
    return this.automata.add(id, x, y, amount, ay);
  }

  /** The coarse wind the server last said (T484): a mirror runs no automaton, its renderer and `worldWind` read this. */
  private windSaid?: { view: WindView; bytes: Uint8Array };
  /** The coarse views of the wind made in this slice of the world's time (T484), by corner: the wanderers of one window share one. */
  private windViews = new Map<string, WindView>();
  private windSlice = -1;

  /** The id of the world's wind (T484): its first `wind` automaton, or none. */
  windId(): string | undefined {
    return windSpecOf(this.config.nature.automata)?.id;
  }

  /**
   * The world's wind at a point of the world (T484, ADR-0255): where it blows and how strong, in the world's units (a full prevailing wind
   * is 1), a copy. In a mirror what the server's coarse view says; beyond the automaton's window the prevailing wind; undefined in a world
   * without wind. What `world.wind` gives Lua and what a sail feels.
   */
  worldWind(x: unknown, y: unknown): WindHere | undefined {
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return undefined;
    if (this.mirror) {
      const said = this.windSaid;
      return said ? windHere(...windInView(said.view, said.bytes, x, y)) : undefined;
    }
    const id = this.windId();
    if (!id || !this.automata.active) return undefined;
    this.automata.syncWindow();
    return this.windSample(id, x, y);
  }

  /**
   * The coarse wind around a point of the world (T484, T459 § 5.4): what a client gets and draws, one cell every three tiles, made once
   * for every window in each slice of the world's time (`WIND_VIEW.hz` a second) and shared by who is in it. In a mirror the server's.
   */
  windViewAt(x: number, y: number): WindView | undefined {
    if (this.mirror) return this.windSaid?.view;
    const id = this.windId();
    if (!id || !this.automata.active || !Number.isFinite(x) || !Number.isFinite(y)) return undefined;
    const slice = Math.floor(this.time * WIND_VIEW.hz);
    if (slice !== this.windSlice) {
      this.windSlice = slice;
      this.windViews.clear();
    }
    const [x0, y0] = viewCorner(x, y);
    const key = `${x0},${y0}`;
    let view = this.windViews.get(key);
    if (!view) {
      this.automata.syncWindow();
      const p = relativeWind(...(this.automata.prevailing(id) ?? [0, 0]));
      view = windViewOf(x, y, p, (wx, wy) => {
        const s = this.automata.sample(id, wx, wy);
        return s && typeof s === 'object' ? relativeWind(s.vx, s.vy) : undefined;
      });
      this.windViews.set(key, view);
    }
    return view;
  }

  /** The coarse wind around the wanderer, as the renderer draws it (T484): the server's in a mirror; undefined in a world without wind. */
  windView(): WindView | undefined {
    if (this.mirror) return this.windSaid?.view;
    if (!this.windId() || !this.ecs.alive.has(this.wandererEntity)) return undefined;
    const c = this.wandererCarpet();
    return this.windViewAt(c.x, c.y);
  }

  /** What the server says of the wind (T484), read without trusting it: a mirror keeps it; `null` (the world has no wind any more) forgets it. */
  applyWind(raw: unknown): void {
    if (raw === null) {
      this.windSaid = undefined;
      return;
    }
    const view = readWindView(raw);
    const bytes = view && viewBytes(view);
    if (view && bytes) this.windSaid = { view, bytes };
  }

  // --- What the wind carries (T551, ADR-0294) ------------------------------------------------------------------------------------------

  /** What the wind takes from each terrain, made once a palette (the palette is made again when the files change). */
  private sheddings = new WeakMap<Record<string, TerrainDef>, Map<string, Shedding>>();

  /**
   * What the wind takes from a terrain of this world (T551, ADR-0294): its particles (the renderer draws them, only how it looks) and the
   * things it rolls over it (the kernel puts them on its places), from what it and its cover say or, unsaid, their names.
   */
  shedding(code: string | undefined): Shedding {
    const pal = this.palette;
    let m = this.sheddings.get(pal);
    if (!m) this.sheddings.set(pal, (m = new Map()));
    const key = code ?? '';
    let s = m.get(key);
    if (!s) {
      const t = code ? pal[code] : undefined;
      m.set(key, (s = sheddingOf(t, coverOf(t), (id) => this.modules.has(id))));
    }
    return s;
  }

  /** The world's wind at a point from the automaton `id`, its window already synced (T551: once a tick, not once a thing). */
  private windSample(id: string, x: number, y: number): WindHere {
    const s = this.automata.sample(id, x, y);
    const v = s && typeof s === 'object' ? relativeWind(s.vx, s.vy) : relativeWind(...(this.automata.prevailing(id) ?? [0, 0]));
    return windHere(v[0], v[1]);
  }

  /**
   * The things the wind rolls over the terrains of a place that has just come into the world (T551, ADR-0294): of every terrain that says
   * one (or whose name does: the seed's tumbleweed on an arid ground), as many as its rate and its tiles say (`thingsOnPlace`), at most
   * `DRIFT.perPlace` a place, on tiles of it the seed picks (never a lot nor a door, never where a thing does not stand). Never in its plan:
   * made again with the place, as the capsule of a landing; one that rolled into another place loaded is not made twice. Only in a world
   * with wind, never in a mirror (the world makes them, the clients see them).
   */
  private scatterWindborne(ch: Chunk): void {
    if (this.mirror || !this.windId()) return;
    const S = this.config.chunkSize;
    const lotted = new Set<number>();
    for (const l of ch.lots) for (const t of [...l.floor, ...l.doors]) lotted.add(t);
    const tilesOf = new Map<string, number[]>();
    for (let i = 0; i < ch.tiles.length; i++) {
      const code = ch.tiles[i]!;
      if (lotted.has(i) || !this.shedding(code).things.length) continue;
      (tilesOf.get(code) ?? tilesOf.set(code, []).get(code)!).push(i);
    }
    if (!tilesOf.size) return;
    const alive = new Set<string>();
    for (const e of this.ecs.query('origin', 'drift')) alive.add(String(this.ecs.get(e, 'origin').key));
    let n = 0;
    for (const [code, tiles] of tilesOf)
      for (const th of this.shedding(code).things) {
        const m = this.modules.get(th.module);
        if (!m || !(driftOf(m.manifest) > 0)) continue;
        const salt = hashStr(`${code}:${th.module}`);
        const want = thingsOnPlace(tiles.length, th.rate, (hash32(this.config.seed, ch.cx, ch.cy, salt) & 1023) / 1024, DRIFT.perPlace - n);
        const r = Number(m.manifest.physics?.radius) || 0.35;
        for (let j = 0; j < want; j++) {
          const origin = `${ch.key}#w${n++}`;
          if (this.consumed.has(origin) || alive.has(origin)) continue;
          const tile = tiles[hash32(this.config.seed, ch.cx, ch.cy, salt, j + 1) % tiles.length]!;
          const x = ch.cx * S + (tile % S) + 0.5, y = ch.cy * S + Math.floor(tile / S) + 0.5;
          if (this.driftFits(x, y, r)) this.spawnModuleEntity(m, x, y, ch.key, origin);
        }
      }
  }

  /** Where a thing the wind carries fits (T551): its box all on the loaded world, where a thing stands (`free`: not the water, not what is solid, not a rise). */
  private driftFits(x: number, y: number, r: number, z?: number): boolean {
    for (const [dx, dy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) if (this.tileAt(Math.floor(x + dx), Math.floor(y + dy)) === undefined) return false;
    return this.free(x, y, r, z);
  }

  /**
   * The things the wind carries move (T551, ADR-0294), before the solids are made again: the nearest a wanderer (at most `DRIFT.moving`,
   * within `DRIFT.reach`) take the wind's way where they are as their drift says (`driftWay`), with a gust of their own from who they are and
   * the world's time; a wanderer walking into one pushes it, as `sys.physics` pushes what is pushed; each goes axis by axis where it fits
   * (`driftFits`) and against what stops it keeps a little of its way, back. Gone into another place, it is of that place. The others rest:
   * the wind moves nothing nobody is near. Not in a mirror (the server moves them, as every entity); while the world is held (`pace`) the
   * wind does not take them, a push still does.
   */
  private driftTick(dt: number): void {
    if (this.mirror || !(dt > 0) || !Number.isFinite(dt)) return;
    const all = this.ecs.query('drift', 'pos', 'body');
    if (!all.length) return;
    const walkers: Array<{ x: number; y: number; r: number }> = [];
    for (const w of this.wanderersById.keys())
      this.as(w, () => {
        if (this.dying.has(w) || this.corona.isInterior(this.wandererPos().x)) return;
        const c = this.wandererCarpet();
        if (Number.isFinite(c?.x) && Number.isFinite(c?.y)) walkers.push({ x: c.x, y: c.y, r: Number(this.ecs.get(this.wandererEntity, 'body')?.r) || BODY_R });
      });
    const near: Array<{ id: Id; d: number }> = [];
    for (const id of all) {
      const p = this.ecs.get(id, 'pos'), way = this.ecs.get(id, 'drift');
      if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y) || !way) continue;
      let d = Infinity;
      for (const w of walkers) d = Math.min(d, Math.hypot(p.x - w.x, p.y - w.y));
      if (d <= DRIFT.reach) near.push({ id, d });
      else way.vx = way.vy = 0;
    }
    near.sort((a, b) => a.d - b.d || a.id - b.id);
    const windId = this.paceHeld() ? undefined : this.windId();
    const windy = !!windId && this.automata.active;
    if (windy) this.automata.syncWindow();
    const S = this.config.chunkSize;
    for (let i = 0; i < near.length; i++) {
      const id = near[i]!.id;
      const way = this.ecs.get(id, 'drift');
      if (i >= DRIFT.moving) {
        way.vx = way.vy = 0;
        continue;
      }
      const p = this.ecs.get(id, 'pos'), b = this.ecs.get(id, 'body');
      const r = Number(b?.r) || 0.35;
      const who = hashStr(String(this.ecs.get(id, 'origin')?.key ?? id));
      const gust = Math.sin(this.time * (0.8 + (who & 7) * 0.12) + (who % 628) / 100);
      const next = driftWay(way, windy ? this.windSample(windId!, p.x, p.y) : undefined, Number(b?.drift) || 0, dt, gust);
      way.vx = next.vx;
      way.vy = next.vy;
      // A wanderer walking into it: out of the overlap at once, and a little of the way (sys.physics's push, for a light thing).
      for (const w of walkers) {
        const dx = p.x - w.x, dy = p.y - w.y, d = Math.hypot(dx, dy), reach = r + w.r;
        if (!(d < reach) || d < 1e-3) continue;
        const push = reach - d, ux = dx / d, uy = dy / d;
        if (this.driftFits(p.x + ux * push, p.y, r, p.z)) p.x += ux * push;
        if (this.driftFits(p.x, p.y + uy * push, r, p.z)) p.y += uy * push;
        way.vx = ux * (push / dt) * 0.3;
        way.vy = uy * (push / dt) * 0.3;
      }
      const cap = DRIFT.speed * 3;
      way.vx = Math.max(-cap, Math.min(cap, way.vx));
      way.vy = Math.max(-cap, Math.min(cap, way.vy));
      const was = this.chunkKey(Math.floor(p.x / S), Math.floor(p.y / S));
      const nx = p.x + way.vx * dt;
      if (nx !== p.x) {
        if (this.driftFits(nx, p.y, r, p.z)) p.x = nx;
        else way.vx = -way.vx * DRIFT.bounce;
      }
      const ny = p.y + way.vy * dt;
      if (ny !== p.y) {
        if (this.driftFits(p.x, ny, r, p.z)) p.y = ny;
        else way.vy = -way.vy * DRIFT.bounce;
      }
      if (Math.abs(way.vx) < 1e-3) way.vx = 0;
      if (Math.abs(way.vy) < 1e-3) way.vy = 0;
      // It belongs to where it is now, as what lies there: it goes when that place goes.
      const now = this.chunkKey(Math.floor(p.x / S), Math.floor(p.y / S));
      const ch = this.ecs.get(id, 'chunk');
      if (now !== was && ch) ch.key = now;
    }
  }

  /**
   * What `world.region_at(x, y)` gives Lua (T441, ADR-0229): the region of the place of the tile (the Cartographer's or the master's; the first
   * place is nobody's, a region held is the master's plan and not the world's) and the island under the tile in an archipelago. A copy.
   */
  regionInfoAt(x: unknown, y: unknown): { name?: string; description?: string; island?: string } | undefined {
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return undefined;
    const S = this.config.chunkSize;
    const cx = Math.floor(x / S), cy = Math.floor(y / S);
    const r = cx === 0 && cy === 0 ? undefined : regionAt(this.atlasNow(), cx, cy);
    const region = r && !(r.master && r.kind === 'held') ? r : undefined;
    const lattice = this.lattice(cx);
    const island = lattice ? islandAtTile(this.config.seed, x, y, lattice) : undefined;
    if (!region && !island) return undefined;
    return { ...(region ? { name: region.name, description: region.description } : {}), ...(island ? { island: island.id } : {}) };
  }

  /**
   * What `world.islands(x, y, r)` gives Lua (T441): the islands and islets within r tiles of (x, y) (at most `ISLANDS_REACH`), the nearest first,
   * at most `MAX_ISLANDS_SEEN`, each with the name the Cartographer gave it (none yet: no name). Empty in a world that is not an archipelago.
   */
  islandsSeen(x: unknown, y: unknown, r: unknown): Array<{ id: string; name?: string; x: number; y: number; radius: number; islet: boolean; body?: string }> {
    const lattice = typeof x === 'number' && Number.isFinite(x) ? this.lattice(Math.floor(x / this.config.chunkSize)) : undefined;
    if (!lattice || typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return [];
    const reach = typeof r === 'number' && Number.isFinite(r) ? Math.max(0, Math.min(ISLANDS_REACH, r)) : 200;
    const atlas = this.atlasNow();
    const round = (v: number) => Math.round(v * 100) / 100;
    return islandsNear(this.config.seed, x, y, reach, lattice)
      .filter((f) => Math.hypot(f.x - x, f.y - y) <= reach)
      .slice(0, MAX_ISLANDS_SEEN)
      .map((f) => {
        const name = islandRegion(atlas, f.id)?.name;
        return { id: f.id, ...(name ? { name } : {}), x: round(f.x), y: round(f.y), radius: f.radius, islet: !!f.islet, ...(f.body ? { body: f.body } : {}) };
      });
  }

  /** The Genesis writes the nature its theme brings (a theme written by hand brings the world of today): the world is born again with it. */
  private chooseNature(theme: string): void {
    const nature = repairNature(themeOfText(theme)?.nature);
    let raw: Record<string, unknown>;
    try {
      raw = internalFields('config', JSON.parse(this.repo.working['universe.json'] ?? '{}'));
    } catch {
      raw = {};
    }
    this.worldNature = nature;
    // A world whose theme has a structural set builds complexes (T592, ADR-0297), and says of which setting (T620, ADR-0310): the Genesis
    // says it, once, and the kernel never guesses it again from the theme's text.
    const id = themeOfText(theme)?.id;
    const mod = id ? complexModuleOf(this.files, id, '') : undefined;
    const complexes = mod ? { complexes: true as const, setting: mod.setting } : {};
    this.config = { ...this.config, nature, ...complexes };
    this.trialDrafts = undefined;
    // The void is in the palette of a world of the void only (T445).
    this.palette = this.paletteOf(this.terrain?.manifest.tiles);
    this.writeCommanded('universe.json', JSON.stringify({ ...raw, nature, ...complexes }, null, 2) + '\n');
  }

  /** `universe.json → ai` as it was when the match started (T247, ADR-0133); undefined when no match is under way. */
  private settingsHeld?: string;

  /** Whether a match is under way: every knob is fixed until it ends, for the master too. */
  get settingsLocked(): boolean {
    return this.settingsHeld !== undefined;
  }

  /** Entering: the settings are fixed from here (a wanderer enters a multiplayer world, or the one who plays alone closes the lobby). */
  lockSettings(): void {
    if (this.settingsLocked) return;
    // Whoever enters first closes the choice of the cards (T295, ADR-0170): from now on the world is played, not prepared.
    this.closeCardChoice('si entra nel mondo');
    let raw: Record<string, unknown> = {};
    try {
      raw = JSON.parse(this.repo.working['universe.json'] ?? '{}');
    } catch {
      /* a broken universe.json has nothing to hold: the default config, as without a file */
    }
    this.settingsHeld = JSON.stringify(raw.ai ?? {});
  }

  /** Nobody is in the world any more: the master may set the knobs again as they enter. Alone it never comes back here: the page reloads. */
  unlockSettings(): void {
    this.settingsHeld = undefined;
  }

  /** A universe.json with the settings of the match, if one is under way: what a branch of the master brings stays the game's. */
  withHeldSettings(text: string): string {
    if (this.settingsHeld === undefined) return text;
    try {
      return JSON.stringify({ ...JSON.parse(text), ai: JSON.parse(this.settingsHeld) }, null, 2) + '\n';
    } catch {
      return text;
    }
  }

  /**
   * Like the game, during a match the settings do not change (T247): a universe.json that says otherwise (the editor, a rollback, a
   * publication) is written back, whoever wrote it. The budgets the wanderers' ceilings add stay in memory, as always.
   */
  private keepSettings(config: UniverseConfig, files: FileMap): void {
    if (this.settingsHeld === undefined) return;
    let said: string | undefined;
    try {
      said = JSON.stringify(JSON.parse(files['universe.json'] ?? '{}').ai ?? {});
    } catch {
      said = undefined;
    }
    if (said === this.settingsHeld) return;
    config.ai = readConfig({ 'universe.json': JSON.stringify({ ai: JSON.parse(this.settingsHeld) }) }).config.ai;
    const working = this.repo.working['universe.json'];
    if (working !== undefined) this.repo.write('universe.json', this.withHeldSettings(working));
    this.council?.say('kernel', 'scarta', 'le regolazioni si fissano entrando in partita: universe.json le tiene com\'erano');
  }

  /**
   * What the master set before entering, from the lobby (T247): repaired, written and committed, unless a match is under way. Whoever
   * asks has already been checked: the server for a multiplayer world (`SessionServer.join`), alone there is nobody else.
   */
  applySettings(raw: unknown): { ok: boolean; motivo?: string; riparati?: string[] } {
    if (this.settingsLocked) return { ok: false, motivo: 'la partita è in corso: le regolazioni restano quelle con cui è cominciata' };
    const { settings, riparati } = repairAiSettings(raw);
    const expenses = this.expensesIn(raw, riparati);
    if (!this.setAi(settings)) return { ok: false, motivo: 'le regolazioni non si possono scrivere' };
    if (expenses !== undefined) this.setExpenses(expenses);
    if (!this.mirror && this.repo.working['universe.json'] !== this.repo.head().files['universe.json']) this.repo.commit('il master regola il mondo, prima di entrare', 'kernel');
    return { ok: true, ...(riparati.length ? { riparati } : {}) };
  }

  /**
   * The detail of generation and the agents' models (T45b): the Genesis screen and the lobby write them in universe.json → ai, before
   * the match. During one nobody changes them, not even the master (T247): it answers false. They hold from the next call.
   */
  setAi(patch: AiSettings): boolean {
    if (this.settingsLocked) return false;
    let raw: Record<string, any>;
    try {
      raw = JSON.parse(this.repo.working['universe.json'] ?? '{}');
    } catch {
      raw = {};
    }
    const ai = { ...(raw.ai ?? {}), ...patch, ...(patch.coefficients !== undefined ? { coefficients: repairCoefficients(patch.coefficients) } : {}), ...(patch.actor !== undefined ? { actor: repairActor(patch.actor) } : {}) };
    const text = JSON.stringify({ ...raw, ai }, null, 2) + '\n';
    this.writeCommanded('universe.json', text);
    const before = this.config.ai.maxText;
    // Through readConfig: what is repaired on reading, and the master's minimums, hold from now as from the next boot.
    this.config = { ...this.config, ai: readConfig({ 'universe.json': text }).config.ai };
    if (this.ai.textModel !== undefined && this.config.ai.textModel) this.ai.textModel = this.config.ai.textModel;
    // The budget in use follows, with what the wanderers' ceilings already added.
    if (this.ai.limits) this.ai.limits.text = Math.max(0, this.ai.limits.text + this.config.ai.maxText - before);
    return true;
  }

  /**
   * The expenses of the match the lobby brought (`settings.game.expenses`, T372), or undefined when it says nothing of them. Alone there is
   * nobody to pay for: a word about them is dropped, and said.
   */
  private expensesIn(raw: unknown, riparati: string[]): GameExpenses | undefined {
    const game = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as { game?: unknown }).game : undefined;
    const said = game && typeof game === 'object' && !Array.isArray(game) ? (game as { expenses?: unknown }).expenses : undefined;
    if (said === undefined) return undefined;
    if (!this.manyPlayers()) {
      riparati.push('spese della partita: da soli non c’è nessuno per cui pagare');
      return undefined;
    }
    if (said === 'master' || said === 'shared') return said;
    riparati.push('spese della partita: valore sconosciuto, restano quelle di prima');
    return undefined;
  }

  /**
   * Who pays for the match (T372, ADR-0188): the one change the game takes after the Genesis, and only from the lobby, before entering
   * (`applySettings`, refused while a match is under way). `shared` is written as nothing, as in every universe before the choice.
   */
  private setExpenses(expenses: GameExpenses): void {
    const game = repairGameSetup({ ...this.gameSetup(), expenses });
    if (expenses === 'shared') delete game.expenses;
    if (JSON.stringify(game) === JSON.stringify(this.gameSetup())) return;
    let raw: Record<string, unknown>;
    try {
      raw = internalFields('config', JSON.parse(this.repo.working['universe.json'] ?? '{}'));
    } catch {
      raw = {};
    }
    const text = JSON.stringify({ ...raw, game }, null, 2) + '\n';
    this.game = game;
    this.config = { ...this.config, game };
    this.writeCommanded('universe.json', text);
    // Whoever enters next reads it in their welcome (`GAME_FIELDS`).
    this.files = { ...this.files, 'universe.json': text };
    this.council?.say('kernel', 'info', expenses === 'master' ? 'il master paga ogni spesa della partita: chi entra non usa i suoi crediti' : 'ognuno paga le sue richieste, le spese comuni si dividono fra i collegati');
  }

  /** Chooses the game of a universe that was never generated (the Genesis screen); after, it is fixed. */
  private chooseGame(choice: Partial<GameSetup>): void {
    const game = repairGameSetup({ ...this.gameSetup(), ...choice });
    let raw: Record<string, unknown>;
    try {
      raw = internalFields('config', JSON.parse(this.repo.working['universe.json'] ?? '{}'));
    } catch {
      raw = {};
    }
    this.game = game;
    this.writeCommanded('universe.json', JSON.stringify({ ...raw, game }, null, 2) + '\n');
  }

  /**
   * Death: of thirst, of hunger, of wounds. Alone, the session ends and the wanderer may continue in the
   * same universe or start again from the seed; in a multiplayer session (T43c), `continueAfterDeath` runs on
   * the server as the player who died, without closing the others' session. What continuing costs is the
   * punishment chosen at the Genesis, which the Narrator turns into what is lost and where one wakes up.
   * Who reached the corona cannot die any more.
   */
  die(cause: string): void {
    const id = this.wanderer().id;
    if (this.mirror || (this.dead && !this.remote.has(id)) || this.deathVerdicts.has(id) || (id === SOLO && this.exitedOnce)) return;
    this.log('kernel', `il viandante è morto (${cause})`);
    this.council.say('narrator', 'info', `il viandante è morto di ${cause}`, undefined, 'player.death');
    this.deathVerdicts.set(id, this.judgeDeath(cause));
    if (this.remote.has(id)) {
      const p = this.continueAfterDeath(id, cause).finally(() => this.dying.delete(id));
      this.dying.set(id, p);
      return;
    }
    this.dead = true;
    this.bus.emit('ui:death', { cause, punizione: deathLevel(this.gameSetup()) });
  }

  /** What is carried, by item (the top level: what death can take). */
  private carriedCounts(): Array<{ name: string; count: number }> {
    const by = new Map<string, number>();
    for (const s of this.inventory().slots) if (s) by.set(s.item, (by.get(s.item) ?? 0) + s.count);
    return [...by].map(([id, count]) => ({ name: this.itemInfo(id).name, count }));
  }

  private async judgeDeath(cause: string): Promise<DeathVerdict> {
    const level = this.gameSetup().death;
    const carried = this.carriedCounts();
    try {
      return await judgeDeath(this.council, { cause, level, punishment: deathRule(level), carried, states: Object.keys(this.states()), place: this.chunkHere()?.name ?? '' });
    } catch (e) {
      this.council.say('kernel', 'errore', `il Narratore tace sulla morte (${(e as Error).message}): vale la punizione alla lettera`, 'narrator', 'player.death');
      return fallbackDeath(level, carried);
    }
  }

  /**
   * A new life in the same universe: fresh needs, then what the punishment takes (everything, or the
   * effects the Narrator chose), at the square or where the wanderer fell; the world remembers.
   */
  async continueAfterDeath(id: string = this.wanderer().id, cause?: string): Promise<void> {
    if (cause === undefined && this.dying.has(id)) return this.dying.get(id)!;
    const carried = this.as(id, () => this.carriedCounts());
    const verdict = this.deathVerdicts.get(id);
    const v = (await verdict) ?? fallbackDeath(this.gameSetup().death, carried);
    this.deathVerdicts.delete(id);
    if (!this.wanderersById.has(id)) return;
    this.as(id, () => {
      const wandererModule = [...this.modules.values()].find((m) => m.manifest.kind === 'player');
      const defaults: Record<string, any> = clone(wandererModule?.manifest.components ?? FALLBACK_PLAYER);
      Object.assign(this.needs() ?? {}, { ...FALLBACK_PLAYER.needs, ...(defaults.needs ?? {}), dead: false, ...(this.config.nature.oxygen ? { oxygen: FULL_OXYGEN } : {}) });
      if (v.loseAll) {
        this.ecs.set(this.wandererEntity, 'inventory', newInventory());
        this.ecs.set(this.wandererEntity, 'states', {});
        Object.assign(this.phrase(), { tokens: [], sel: 0 });
        for (const it of wandererModule?.manifest.inventory ?? []) if (this.content.get(it)) this.give(it, 1);
      }
      if (v.restart === 'square') {
        Object.assign(this.wandererPos(), { x: 0, y: 0 });
        const c = this.carpet();
        if (c) Object.assign(c, { ox: 0, oy: 0 });
      }
      const ectx = { palette: this.palette, item: (n: string) => this.content.byName(n)?.id ?? (this.content.get(n) ? n : undefined), module: () => undefined, loot: new Set<string>() };
      const effects = v.loseAll ? [] : validateEffects(v.effects, ectx).effects;
      const said = effects.flatMap((e) => (e.type === 'message' ? [e.text] : []));
      const out = this.applyEffects(effects.filter((e) => e.type !== 'message'));
      this.syncPhrase();
      // Death takes, it never heals; but nobody wakes up dying.
      const n = this.needs();
      if (n && !(n.health > 10)) n.health = 10;
      if (!this.remote.has(id)) this.dead = false;
      this.council.say('narrator', 'approva', `il viandante torna alla vita: ${v.story}${effects.length ? ` [${effects.map((e) => e.type).join(', ')}]` : ''}${v.loseAll ? ' (perde tutto)' : ''}`, undefined, 'player.death');
      this.rememberDeath();
      this.saveState();
      const words = [v.story || 'Riapri gli occhi. È un nuovo giorno, e una nuova vita.', ...said, ...out].join(' ');
      this.message(words, 'good');
      if (!this.remote.has(id)) return;
      // What death took (T44c): the dead player's screen says it, with where they wake up.
      const now = new Map(this.carriedCounts().map((c) => [c.name, c.count]));
      const perso = carried.flatMap((c) => {
        const lost = c.count - (now.get(c.name) ?? 0);
        return lost > 0 ? [`${c.name}${lost > 1 ? ` ×${lost}` : ''}`] : [];
      });
      this.bus.emit('wanderer:died', { id, causa: cause ?? 'ferite', testo: words, perso, dove: v.restart });
    });
  }

  private rememberDeath(): void {
    this.recordRule({ key: `morte|${this.worldStamp()}`, text: 'un viandante è morto', possible: true, story: 'la gente ne parla ancora, in piazza' }, false);
  }

  // --- Interfaces of modules (ADR-0028) -------------------------------------------------------

  /** Panels modules bring into the game (drawn by the kernel as tabs of the inventory). */
  /**
   * What the panels show of the wanderer acting (T263, ADR-0139): the value of every `campo` a manifest's `ui` names, and nothing
   * else. It travels in `MyState` (rule 8f): a field of a component that no panel names never leaves the server.
   */
  panelFields(): Record<string, string | number | boolean> {
    const out: Record<string, string | number | boolean> = {};
    for (const { panel } of this.uiPanels()) {
      for (const e of panel.elements) {
        if (!e.field || !PANEL_FIELD_RE.test(e.field) || e.field in out) continue;
        const v = this.uiValue(e.field);
        if (typeof v === 'string') out[e.field] = v.slice(0, 200);
        else if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) out[e.field] = v;
      }
    }
    return out;
  }

  /** The fields a server sent (T263): on a mirror they become the components the panels read. The kernel's own are never touched. */
  takePanelFields(fields: unknown): void {
    if (!fields || typeof fields !== 'object') return;
    const named = new Set(this.uiPanels().flatMap(({ panel }) => panel.elements.map((e) => e.field).filter((c): c is string => !!c)));
    for (const [campo, v] of Object.entries(fields as Record<string, unknown>)) {
      if (!named.has(campo) || !PANEL_FIELD_RE.test(campo) || !['string', 'number', 'boolean'].includes(typeof v)) continue;
      const [c, f] = campo.split('.');
      if (KERNEL_COMPONENTS.has(c)) continue;
      const comp = this.ecs.get(this.wandererEntity, c);
      if (comp && typeof comp === 'object') comp[f] = v;
      else this.ecs.set(this.wandererEntity, c, { [f]: v });
    }
  }

  uiPanels(): Array<{ module: string; panel: UiPanel }> {
    return [...this.modules.values()].filter((m) => m.manifest.ui?.elements?.length).map((m) => ({ module: m.manifest.id, panel: m.manifest.ui! }));
  }

  /** What sits in the slots of every panel: player component `slots` (kernel-owned). */
  slots(): Record<string, Record<string, { item: string; count: number } | null>> {
    let s = this.ecs.get(this.wandererEntity, 'slots');
    if (!s) s = this.ecs.set(this.wandererEntity, 'slots', {});
    return s;
  }

  /** Whether an item fits a slot: by its place (slot), category or tags. */
  fits(item: string, accetta: string[] | undefined): boolean {
    const d = this.content.get(item);
    if (!d) return false;
    if (!accetta?.length) return true;
    return accetta.some((a) => a === d.slot || isCategory(d, a) || d.tags.includes(a));
  }

  /** Puts something from the inventory into a slot of a panel; the module reacts (on_slot). */
  equip(panelId: string, slotId: string, invSlot: number): boolean {
    const p = this.uiPanels().find((x) => x.panel.id === panelId);
    const el = p?.panel.elements.find((e) => e.type === 'slot' && e.id === slotId);
    const s = this.inventory().slots[invSlot];
    if (!p || !el || !s) return false;
    // A thing of the world is carried, not worn (T292).
    if (isThing(s.item) || !this.fits(s.item, el.accepts)) {
      this.message(`${this.itemInfo(s.item).name} non va lì (${el.label}).`, 'warn');
      return false;
    }
    const slots = this.slots();
    slots[panelId] ??= {};
    const old = slots[panelId][slotId];
    takeFromSlot(this.inventory(), invSlot, 1);
    slots[panelId][slotId] = { item: s.item, count: 1 };
    if (old) this.give(old.item, old.count);
    this.slotChanged(p.module, panelId, slotId, s.item);
    return true;
  }

  unequip(panelId: string, slotId: string): boolean {
    const p = this.uiPanels().find((x) => x.panel.id === panelId);
    const cur = this.slots()[panelId]?.[slotId];
    if (!p || !cur) return false;
    if (!this.give(cur.item, cur.count)) {
      this.message("L'inventario è pieno.", 'warn');
      return false;
    }
    this.slots()[panelId][slotId] = null;
    this.slotChanged(p.module, panelId, slotId, undefined);
    return true;
  }

  private slotChanged(module: string, panel: string, slot: string, item: string | undefined): void {
    if (!this.sandbox.has(module, 'on_slot')) return;
    const { value, failed } = this.runModule(module, 'on_slot', this.wandererEntity, slot, item, panel);
    if (!failed && typeof value === 'string' && value) this.message(value);
  }

  /** A button of a panel: the module's on_ui(user, action). */
  uiAction(panelId: string, action: string): void {
    const p = this.uiPanels().find((x) => x.panel.id === panelId);
    if (!p || !this.sandbox.has(p.module, 'on_ui')) return;
    const { value, failed } = this.runModule(p.module, 'on_ui', this.wandererEntity, action);
    if (!failed && typeof value === 'string' && value) this.message(value);
  }

  /** A field of a player component for bars and texts ("needs.health"). */
  uiValue(campo: string | undefined): unknown {
    if (!campo) return undefined;
    const [c, f] = campo.split('.');
    return this.ecs.get(this.wandererEntity, c)?.[f];
  }

  /**
   * The Forge of mechanics: the Council adds a mechanic (equipment, a quiver, a reputation…) as a
   * system module with a panel and Lua logic; validated (panel cleaned, code compiled, dry-loaded).
   */
  async forgeMechanic(request: string, chi?: string): Promise<{ ok: boolean; id?: string; summary: string }> {
    const asker = chi ?? this.payerNow();
    const items = [...this.content.items.values()].filter((d) => d.equippable || d.slot || ['weapon', 'clothing'].includes(d.category)).map((d) => `${d.name}${d.slot ? ` [${d.slot}]` : ` (${d.category})`}${d.bonus ? ` ${JSON.stringify(d.bonus)}` : ''}`);
    const mechanics = this.uiPanels().map((p) => p.panel.title);
    let feedback = '';
    for (let attempt = 0; attempt < 2; attempt++) {
      let d;
      try {
        d = await designMechanic(this.council, request, { items, mechanics, feedback, chi });
      } catch (e) {
        this.noteShortfall({ request: request, who: asker, agent: 'engineer', task: 'mechanic.design', outcome: 'error', reason: (e as Error).message });
        return { ok: false, summary: `L'Ingegnere non riesce: ${(e as Error).message}` };
      }
      let id = `mech.${slug(d.name)}`;
      while (this.modules.has(id)) id += '-2';
      const { panel, errors } = cleanPanel(d.panel, slug(d.name));
      const logic = d.logic.endsWith('\n') ? d.logic : `${d.logic}\n`;
      const manifest: Manifest = { id, name: d.name, kind: 'system', version: '0.1.0', origin: 'agente', description: d.description, logic: 'logic.lua', order: 60, ...(panel ? { ui: panel } : {}) };
      const errs = [...errors, ...(panel ? [] : ['nessun pannello']), ...this.validator.validateForged(manifest, logic, new Set(this.modules.keys()), { system: true })];
      if (errs.length) {
        feedback = errs.join('; ');
        this.council.say('kernel', 'scarta', `meccanica «${d.name}»: ${feedback}`, 'engineer', 'mechanic.design');
        continue;
      }
      // Its cases run with the real code in a kernel in miniature (T27): only those that show it working stay.
      const { cases, errors: caseErrors } = cleanCases(d.cases, panel, logic.split('\n').length);
      const failed = [...caseErrors];
      const kept: BenchCase[] = [];
      for (const c of cases) {
        const run = await this.runBenchCase(manifest, logic, c);
        if (run.errori.length) failed.push(`«${c.title}»: ${run.errori.join('; ')}`);
        else kept.push(c);
      }
      if (!cases.length) failed.push('nessun caso d’uso da mettere in scena');
      if (failed.length) this.council.say('kernel', 'scarta', `casi di «${d.name}»: ${failed.join('; ')}`, 'engineer', 'mechanic.design');
      if (!kept.length && attempt === 0) {
        feedback = `i casi d'uso non mostrano la meccanica: ${failed.join('; ')}`;
        continue;
      }
      if (kept.length) manifest.cases = kept;
      const dir = `modules/${id}/`;
      this.repo.write(`${dir}manifest.json`, JSON.stringify(manifest, null, 2) + '\n');
      this.repo.write(`${dir}logic.lua`, logic);
      // Starting components for the wanderer (e.g. a reputation at 0).
      for (const [name, data] of Object.entries(d.components ?? {})) if (data && typeof data === 'object' && !this.ecs.has(this.wandererEntity, name) && !['player', 'hand', 'inventory', 'needs', 'pos', 'slots'].includes(name)) this.ecs.set(this.wandererEntity, name, clone(data));
      this.applyFiles({ ...this.repo.working });
      const c = this.commitContent(`meccanica: ${d.name}`, 'mechanic.design', 'engineer', chi);
      this.council.say('engineer', 'approva', `nuova meccanica «${d.name}»: ${d.description} (pannello «${panel!.title}», commit ${c.id})`, undefined, 'mechanic.design');
      return { ok: true, id, summary: `Nuova meccanica: ${d.name} — ${d.description} (la trovi nell'inventario, scheda «${panel!.title}»).` };
    }
    this.noteShortfall({ request: request, who: asker, agent: 'engineer', task: 'mechanic.design', outcome: 'invalid', reason: feedback });
    return { ok: false, summary: `L'Ingegnere non è riuscito a scrivere una meccanica valida: ${feedback}` };
  }

  /**
   * Runs a case of a system in a kernel in miniature (T27): only `core.*`, the content and that system, on the
   * case's scene; objects the universe lacks become trial objects. Nothing of this universe changes.
   */
  runBenchCase(manifest: Manifest, logic: string, c: BenchCase): Promise<BenchRun> {
    const known = (name: string) => this.content.byName(name)?.id ?? (this.content.get(name) ? name : undefined);
    return runCase(this.files, manifest, logic, c, { wasmUri: this.wasmUri, boot: (o) => Kernel.boot(o), known });
  }

  /** The cases of the bench (T27b): those of every system, in the order of the tick. */
  benchCases(): BenchEntry[] {
    return this.systems.flatMap((m) =>
      (m.manifest.cases ?? []).map((c, i, all) => ({
        id: `${m.manifest.id}#${i}`,
        system: m.manifest.id,
        name: m.manifest.name || m.manifest.id,
        ...(m.manifest.description ? { description: m.manifest.description } : {}),
        path: m.logicPath ?? `${m.dir}/logic.lua`,
        of: i,
        cases: all.length,
        case: c,
      })),
    );
  }

  /** What the case sets out: its 5 × 5 tiles in the colours of the palette, its entities with their colour and size. */
  benchScene(c: BenchCase): BenchScene {
    const base = this.benchBase();
    const tiles = Array.from({ length: BENCH * BENCH }, (_, i) => {
      const code = [...(c.terrain?.[Math.floor(i / BENCH)] ?? '')][i % BENCH];
      const t = this.palette[code && this.palette[code] ? code : base];
      return { color: t?.color ?? '#555555', ...(t?.layer ? { layer: t.layer } : {}), solid: !!t?.solid };
    });
    const entities = (c.entities ?? []).map((t) => {
      const m = this.modules.get(t.module)?.manifest;
      const fire = !!t.components?.fuoco;
      return { name: fire ? 'Fiamma' : (m?.name ?? t.module), color: fire ? '#ff8a2a' : (m?.appearance?.color ?? '#cccccc'), radius: m?.physics?.radius ?? 0.4, individual: !!(m?.components?.wander || m?.persona || m?.interaction?.type === 'talk'), fire };
    });
    return { tiles, entities };
  }

  /**
   * The bench now (T27b): the case chosen and, once the kernel in miniature has run it with the code the system has now,
   * its run (kept by case and code: rewriting the system runs it again). Asking starts the run; `studio:bench` says when it is done.
   */
  benchOf(): BenchShown | undefined {
    const all = this.benchCases();
    if (!all.length) return undefined;
    const index = ((this.benchIndex % all.length) + all.length) % all.length;
    const entry = all[index];
    const m = this.modules.get(entry.system)!;
    const logic = this.files[entry.path] ?? '';
    const key = `${entry.id}|${textKey(JSON.stringify(m.manifest) + logic)}`;
    const run = this.benchRuns.get(key);
    if (!run && !this.benchRunning.has(key)) {
      this.benchRunning.add(key);
      void this.runBenchCase(m.manifest, logic, entry.case)
        .catch((e): BenchRun => ({ prima: {}, dopo: {}, cambiati: [], frames: [], messaggi: [], errori: [`il banco non parte: ${e instanceof Error ? e.message : String(e)}`] }))
        .then((r) => {
          this.benchRunning.delete(key);
          if (this.benchRuns.size >= 40) this.benchRuns.clear();
          this.benchRuns.set(key, r);
          this.bus.emit('studio:bench', this.benchOf());
        });
    }
    return { entry, index, count: all.length, key, scene: this.benchScene(entry.case), code: logic.split('\n'), ...(run ? { run } : {}) };
  }

  /** «<» «>» of the bench: the case before or after, across the systems. */
  stepBench(d: number): void {
    const n = this.benchCases().length;
    if (!n) return this.message('Il banco è vuoto: nessun sistema ha casi.');
    this.benchIndex = (((this.benchIndex + d) % n) + n) % n;
    const now = this.benchOf()!;
    this.message(`${now.entry.name}: «${now.entry.case.title}» (${now.index + 1}/${now.count})`);
    this.bus.emit('studio:bench', now);
  }

  /** The bench seen up close: the system, the case in words, before and after, the code with its lines, the station. */
  openBench(): void {
    const now = this.benchOf();
    if (!now) return this.message('Il banco è vuoto: nessun sistema ha casi.');
    this.bus.emit('ui:bench', { bench: now, station: this.chain().stations.find((s) => s.id === now.entry.system) });
  }

  /**
   * The Library's lectern (T47a): the current page of the world's bible and touching graph nodes.
   */
  bibleOf(): BibleShown | undefined {
    const bible = readBible(this.files);
    if (!bible) return undefined;
    const pages = biblePages(bible);
    if (!pages.length) return undefined;
    this.bibleIndex = Math.max(0, Math.min(pages.length - 1, this.bibleIndex));
    const page = pages[this.bibleIndex];
    const g = this.graph();
    const nodes = touchingNodes(page, g, bible);
    return { page, index: this.bibleIndex, count: pages.length, nodes };
  }

  /**
   * «<» «>» of the lectern: flip pages of the bible.
   * Stops at the ends ("i bordi fermano", no wrap).
   */
  stepBible(d: number): void {
    const bible = readBible(this.files);
    if (!bible) return this.message('La bibbia è vuota.');
    const pages = biblePages(bible);
    if (!pages.length) return this.message('La bibbia è vuota.');
    const prev = this.bibleIndex;
    const next = Math.max(0, Math.min(pages.length - 1, prev + d));
    if (next === prev) {
      this.message(d < 0 ? 'Sei alla prima pagina.' : "Sei all'ultima pagina.");
      return;
    }
    this.bibleIndex = next;
    const now = this.bibleOf()!;
    this.message(`Pagina ${now.index + 1} di ${now.count} (${now.page.sezione}): «${now.page.titolo}»`);
    this.bus.emit('studio:bible', now);
  }

  /** The lectern seen up close: opens the Bible panel with touching graph nodes. */
  openBible(): void {
    const now = this.bibleOf();
    if (!now) return this.message('La bibbia è vuota.');
    this.bus.emit('ui:bible', now);
  }

  /**
   * The Library's rules wall (T47b): the current window of rules, and total count.
   */
  rulesWall(): { offset: number; count: number; visible: Rule[] } {
    const all = this.rules();
    const count = all.length;
    const max = TABLETS_MAX;
    const offset = Math.max(0, Math.min(Math.max(0, count - max), this.rulesOffset));
    const visible = count <= max ? all : all.slice(offset, offset + max);
    return { offset, count, visible };
  }

  /**
   * «<» «>» of the rules wall: step backward (d < 0) or forward (d > 0) in the history of rules.
   * Stops at the ends ("i bordi fermano").
   */
  stepRules(d: number): void {
    const rules = this.rules();
    if (!rules.length) return this.message('Non ci sono regole stabilite.');
    const max = TABLETS_MAX;
    if (rules.length <= max) return this.message('Tutte le regole stabilite sono già visibili a parete.');
    const maxOffset = rules.length - max;
    const prev = this.rulesOffset;
    const next = Math.max(0, Math.min(maxOffset, prev + d));
    if (next === prev) {
      this.message(d < 0 ? 'Sei alle regole più antiche.' : 'Sei alle regole più recenti.');
      return;
    }
    this.rulesOffset = next;
    this.corona.setRulesOffset(this.rulesOffset);
    this.message(`Regole a parete: dalla ${this.rulesOffset + 1} alla ${this.rulesOffset + max} di ${rules.length}`);
    this.bus.emit('studio:rules_wall', { offset: this.rulesOffset, total: rules.length });
  }

  /** The rule seen up close or picked by key/index: its judgement and card data (T47b). */
  ruleOf(chiaveOrIndex: string | number): RuleShown | undefined {
    const rules = this.rules();
    if (!rules.length) return undefined;
    let idx = -1;
    if (typeof chiaveOrIndex === 'number') {
      idx = chiaveOrIndex;
    } else {
      idx = rules.findIndex((r) => r.key === chiaveOrIndex);
    }
    if (idx < 0 || idx >= rules.length) return undefined;
    const rule = rules[idx];
    const marked = idx >= rules.length - FOCUSED_RULES;
    return { rule, index: idx, count: rules.length, marked };
  }

  /** Opens the panel of a rule's judgement (T47b). */
  openRule(chiaveOrIndex: string | number): void {
    const now = this.ruleOf(chiaveOrIndex);
    if (!now) return this.message('Regola non trovata.');
    this.bus.emit('ui:rule', now);
  }

  /**
   * The Sculptor's lathe in the Artist's gallery (T48a): all models in the library.
   */
  latheModels(): LatheModelEntry[] {
    return latheModels(this.files, this.forms);
  }

  /**
   * The model currently on the Sculptor's lathe (T48a): executed step by step with snapshots and 4 views.
   */
  latheOf(): LatheShown | undefined {
    const list = this.latheModels();
    if (!list.length) return undefined;
    this.latheIndex = (((this.latheIndex % list.length) + list.length) % list.length);
    const entry = list[this.latheIndex];
    const key = `${entry.id}@${entry.xml.length}@${entry.info.score ?? ''}`;
    const hit = this.latheCache.get(key);
    if (hit) {
      return { ...hit, index: this.latheIndex, count: list.length };
    }
    const shown = latheExecute(entry, this.forms, 20, 1, this.latheIndex, list.length);
    if (this.latheCache.size > 50) this.latheCache.clear();
    this.latheCache.set(key, shown);
    return shown;
  }

  /**
   * «<» «>» of the Sculptor's lathe: step to the previous or next model in the library.
   */
  stepLathe(d: number): void {
    const list = this.latheModels();
    if (!list.length) return this.message('Nessun modello nella libreria.');
    this.latheIndex = (((this.latheIndex + d) % list.length) + list.length) % list.length;
    const now = this.latheOf()!;
    this.message(`Il tornio dello Scultore: «${now.entry.name}» (${now.index + 1}/${now.count})`);
    this.bus.emit('studio:lathe', now);
  }

  /**
   * The Sculptor's lathe seen up close: opens the lathe panel (T48a).
   */
  openLathe(): void {
    const now = this.latheOf();
    if (!now) return this.message('Nessun modello nella libreria.');
    this.bus.emit('ui:lathe', now);
  }

  /**
   * Called on every visit to the corona (T48b): picks a library model (seed from arrival tick),
   * reduced to fit on the plinth in front of the Artist's gallery, without generating or adding new collision.
   */
  visitCorona(tick = this.tickCount): void {
    const pool = this.latheModels()
      .map((e) => e.id)
      .filter((id) => !id.startsWith('corona-'));
    const candidates = pool.length > 0 ? pool : this.latheModels().map((e) => e.id);
    if (!candidates.length) return;
    const rng = new Rng(tick);
    let model = rng.pick(candidates);
    if (candidates.length > 1 && model === this.plinthSculpture?.model) {
      const others = candidates.filter((m) => m !== this.plinthSculpture?.model);
      model = rng.pick(others);
    }
    const seed = (tick % 10000) + 1;
    this.forms.get(model, seed);
    this.updatePlinth(model, seed, tick);
  }

  updatePlinth(model?: string, seed?: number, tick?: number): void {
    if (!model) {
      if (!this.plinthSculpture) return;
      model = this.plinthSculpture.model;
      seed = this.plinthSculpture.seed;
      tick = this.plinthSculpture.arrivalTick;
    }
    const b = this.corona.building('galleria');
    const s = b?.structure;
    if (!s?.plinth) {
      this.plinthSculpture = {
        model,
        seed: seed ?? 1,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        scale: 1,
        arrivalTick: tick ?? this.tickCount,
      };
      return;
    }
    let scale = 1.0;
    const f = this.forms.ready(model, seed ?? 1);
    if (f?.result?.grid) {
      const g = f.result.grid;
      const sizeX = g.X / f.vpt;
      const sizeY = g.Y / f.vpt;
      const sizeZ = g.Z / f.vpt;
      const maxHoriz = Math.min(s.plinth.width, s.plinth.depth) * 0.85;
      const maxHeight = 2.4;
      scale = Math.min(maxHoriz / Math.max(sizeX, sizeY, 0.01), maxHeight / Math.max(sizeZ, 0.01), 1.0);
    }
    this.plinthSculpture = {
      model,
      seed: seed ?? 1,
      x: s.plinth.x,
      y: s.plinth.y,
      z: s.plinth.z,
      yaw: s.yaw,
      scale,
      arrivalTick: tick ?? this.tickCount,
    };
  }

  plinth(): PlinthSculpture | undefined {
    return this.plinthSculpture;
  }

  /** States of the wanderer (on horseback, with a backpack…): what they change, until when. */
  states(): Record<string, { speed: number; weight: number; light: number; expires: number }> {
    // Lua removes a state by setting it to nil (null on the JS side): those are gone.
    const st = this.ecs.get(this.wandererEntity, 'states') ?? {};
    for (const k of Object.keys(st)) if (!st[k]) delete st[k];
    return st;
  }

  /** How much the wanderer carries without slowing down (a backpack, a horse carry more). */
  carryCapacity(): number {
    return CARRY_CAPACITY + Object.values(this.states()).reduce((n, s) => n + (Number(s.weight) || 0), 0);
  }

  /** States run out; a state with light lights the wanderer's way. */
  private statesTick(): void {
    const st = this.states();
    let light = 0;
    for (const [k, s] of Object.entries(st)) {
      if (s.expires && s.expires < this.time) delete st[k];
      else light = Math.max(light, Number(s.light) || 0);
    }
    const l = this.ecs.get(this.wandererEntity, 'light');
    if (light > 0) this.ecs.set(this.wandererEntity, 'light', { ...(l ?? {}), lit: true, radius: light, fromState: true });
    else if (l?.fromState) this.ecs.set(this.wandererEntity, 'light', { lit: false });
  }

  /** Magic runes in the phrase, in their order: the incantation T would cast. */
  incantation(): string[] {
    return this.phrase().tokens.filter((t) => this.content.runes[t]);
  }

  /** Incantations of this many runes or more also burn a magic crystal. */
  static CRYSTAL_RUNES = 3;

  private crystalId(): string | undefined {
    return [...this.content.items.values()].find((d) => d.tags.includes('cristallo') && d.category === 'magic')?.id;
  }

  private castingNow = false;

  /**
   * T: the magic runes in hand, in order, are an incantation. Known ones are cast at once; a sequence
   * never spoken before is named once by the Narrator (and kept, committed, in magic.spells). Costs energy.
   */
  async castSpell(): Promise<boolean> {
    if (this.castingNow) return false;
    if (this.manyPlayers() && this.phrase().tokens.includes(COUNCIL_RUNE)) return this.councilRune();
    const seq = this.incantation();
    if (!seq.length) {
      this.message(this.phrase().tokens.length ? 'Nessuna delle rune che hai in mano è magica.' : 'Non hai rune in mano.', 'warn');
      return false;
    }
    if (this.zone !== 'sim') {
      this.message('Qui la magia non ha niente su cui agire.', 'warn');
      return false;
    }
    const key = seq.join(' ');
    this.castingNow = true;
    try {
      let spell: Spell | undefined = this.content.spells[key];
      if (!spell) {
        this.message(`Pronunci ${seq.map((t) => this.content.runes[t].name).join(' · ')}… il mondo esita.`);
        spell = await this.inventSpell(seq);
        if (!spell) {
          this.message("Le rune si spengono: questa sequenza non vuol dire niente, per ora.", 'warn');
          return false;
        }
      }
      const n = this.needs();
      if (n && (n.mana ?? 0) < spell.cost) {
        this.message(`«${spell.name}» chiede più mana di quanto te ne resti (${spell.cost}). Un cristallo magico aiuterebbe.`, 'warn');
        return false;
      }
      const crystal = seq.length >= Kernel.CRYSTAL_RUNES ? this.crystalId() : undefined;
      if (seq.length >= Kernel.CRYSTAL_RUNES && (!crystal || countItem(this.inventory(), crystal) < 1)) {
        this.message(`Un incantesimo di ${seq.length} rune ha bisogno di un cristallo magico da consumare.`, 'warn');
        return false;
      }
      const missing = this.missingRunes(seq);
      if (missing) {
        this.message(`Non hai la runa «${missing}».`, 'warn');
        return false;
      }
      const ctx = {
        palette: this.palette,
        item: (x: string) => this.content.byName(x)?.id ?? (this.content.get(x) ? x : undefined),
        module: (x: string) => (this.modules.get(x)?.manifest.kind === 'entity' ? x : undefined),
        loot: new Set(Object.keys(this.content.loot)),
      };
      const effects = validateEffects(spell.effects, ctx).effects;
      if (n) n.mana = Math.max(0, (n.mana ?? 0) - spell.cost);
      // Spoken runes are spent: worth collecting and keeping.
      for (const t of seq) removeItem(this.inventory(), `rune:${t}`, 1);
      if (crystal) removeItem(this.inventory(), crystal, 1);
      const hand = this.phrase();
      hand.tokens = hand.tokens.filter((t) => !this.content.runes[t]);
      hand.sel = Math.max(0, Math.min(hand.sel, hand.tokens.length - 1));
      const pc = this.wandererCarpet();
      const [dx, dy] = this.facingDelta();
      const at = { x: pc.x + dx * 1.5, y: pc.y + dy * 1.5 };
      const target = this.nearest(at.x, at.y, 1.2);
      const out = this.applyEffects(effects, target, at);
      this.bus.emit('spell:cast', { name: spell.name, at, color: this.content.runes[seq[0]].color });
      this.message(`«${spell.name}»: ${[spell.description, ...out].filter(Boolean).join(' ')}`, 'good');
      return true;
    } finally {
      this.castingNow = false;
    }
  }

  private async inventSpell(seq: string[]): Promise<Spell | undefined> {
    const runes = seq.map((t) => ({ token: t, ...this.content.runes[t] }));
    const known = Object.entries(this.content.spells).map(([sequence, sp]) => ({ sequence, name: sp.name, description: sp.description }));
    let draft;
    try {
      draft = await nameSpell(this.council, runes, known, Object.entries(this.palette).filter(([c]) => c !== '?').map(([, t]) => t.name), this.focusOn(seq.map((t) => `rune:${nodeSlug(t)}`)));
    } catch (e) {
      this.council.say('narrator', 'errore', `incantesimo ${seq.join(' ')}: ${(e as Error).message}`, undefined, 'spell.name');
      return undefined;
    }
    const v = validateEffects(draft.effects, { palette: this.palette, item: (x) => this.content.byName(x)?.id, module: () => undefined, loot: new Set(Object.keys(this.content.loot)) });
    if (v.dropped.length) this.council.say('kernel', 'scarta', `incantesimo «${draft.name}»: ${v.dropped.join('; ')}`, 'narrator', 'spell.name');
    if (!v.effects.length) return undefined;
    const spell: Spell = { name: draft.name, description: draft.description, cost: draft.cost, effects: v.effects };
    const path = 'modules/magic.spells/manifest.json';
    let man: Manifest;
    try {
      man = JSON.parse(this.repo.working[path] ?? 'null') ?? { id: 'magic.spells', name: 'Incantesimi scoperti', kind: 'data', version: '0.1.0', description: 'Sequenze di rune pronunciate dal viandante, a cui il Concilio ha dato un nome e un effetto.', spells: {} };
    } catch {
      return spell;
    }
    man.spells = { ...(man.spells ?? {}), [seq.join(' ')]: spell };
    this.repo.write(path, JSON.stringify(man, null, 2) + '\n');
    this.applyFiles({ ...this.repo.working });
    const c = this.commitContent(`incantesimo: ${seq.join(' ')} → ${spell.name}`, 'spell.name', 'narrator');
    this.council.say('narrator', 'propone', `${seq.join(' ')} → «${spell.name}»: ${spell.description} [${spell.effects.map((e) => e.type).join(', ')}] (commit ${c.id})`, undefined, 'spell.name');
    // The formula called for an element no rune has (T57b): the world gets one more rune to find.
    if (draft.newRune) void this.inventRune(`the formula ${seq.join(' ')} («${spell.name}») calls for an element no rune has: ${draft.newRune}`);
    return spell;
  }

  private inventingRune = false;

  /**
   * A new magic rune (T57b, ADR-0097): the Narrator invents it (in a session of the Council, or when a formula
   * calls for it), the validator lets it in or sends it back with the reasons (two attempts), and it enters
   * magic.runes (with a place in the loot of magic) and the canon. From then on it lies in the world as the
   * others do: rare, picked up, composed. The token of the new rune, or undefined.
   */
  async inventRune(reason: string, chi?: string): Promise<string | undefined> {
    if (this.inventingRune || this.mirror || Object.keys(this.content.runes).length >= MAX_MAGIC_RUNES) return undefined;
    this.inventingRune = true;
    try {
      const known = Object.entries(this.content.runes).map(([token, r]) => ({ token, name: r.name, glyph: r.glyph, element: italianName('elementi', r.element), description: r.description }));
      let errors: string[] = [];
      for (let attempt = 0; attempt < 2; attempt++) {
        let draft;
        try {
          draft = await inventRune(this.council, known, reason, errors, this.focusOn(known.map((r) => `rune:${nodeSlug(r.token)}`)));
        } catch (e) {
          this.council.say('narrator', 'errore', `runa nuova: ${(e as Error).message}`, undefined, 'rune.invent');
          this.noteShortfall({ request: `una runa nuova: ${reason}`, who: chi, agent: 'narrator', task: 'rune.invent', outcome: 'error', reason: (e as Error).message });
          return undefined;
        }
        const v = validateNewRune(draft, this.content.runes, wordsOf(this.files));
        if (!v.rune) {
          errors = v.errors;
          this.council.say('kernel', 'scarta', `runa nuova «${String(draft.token ?? '')}»: ${errors.join('; ')}`, 'narrator', 'rune.invent');
          continue;
        }
        const r = v.rune;
        const path = 'modules/magic.runes/manifest.json';
        let man: Manifest;
        try {
          man = JSON.parse(this.repo.working[path] ?? 'null') ?? { id: 'magic.runes', name: 'Rune magiche', kind: 'data', version: '0.1.0', runes: {} };
        } catch {
          return undefined;
        }
        man.runes = { ...(man.runes ?? {}), [r.token]: r.rune };
        // Found as the others are: in the loot of magic, as rare as each of them.
        const magia = man.loot?.magia;
        if (magia && !magia.entries.some((e) => e.item === `rune:${r.token}`)) magia.entries.push({ item: `rune:${r.token}`, weight: 1 });
        this.repo.write(path, JSON.stringify(man, null, 2) + '\n');
        const canon = this.repo.working['world/canon.md'];
        if (canon !== undefined) this.repo.write('world/canon.md', canonWithRune(canon, r));
        this.applyFiles({ ...this.repo.working });
        const c = this.commitContent(`runa nuova: ${r.token} (${r.rune.name})`, 'rune.invent', 'narrator', chi);
        this.council.say('narrator', 'propone', `runa nuova ${r.rune.glyph} ${r.rune.name} («${r.token}», ${italianName('elementi', r.rune.element)}): ${r.rune.description} (commit ${c.id})`, undefined, 'rune.invent');
        return r.token;
      }
      this.noteShortfall({ request: `una runa nuova: ${reason}`, who: chi, agent: 'narrator', task: 'rune.invent', outcome: 'invalid', reason: errors.join('; ') });
      return undefined;
    } finally {
      this.inventingRune = false;
    }
  }

  /**
   * Day and night: 0 = deep night, 1 = full day. A day lasts the nature's seconds (`daySeconds`, T445); the world is born in the morning.
   * Under a still light (`nature.day` 0) it is always full day.
   */
  daylight(at?: number): number {
    // Read through the nature alone: the light is a function of the time and the nature (a test calls it on a bare object).
    // On a planet (T449) its own day: `at` a column of the carpet.
    const nature = at !== undefined && this.config?.nature?.planets ? this.natureAt(at) : this.config?.nature;
    if (stillLight(nature)) return 1;
    const phase = (this.time / clockDay(nature) + 0.12) % 1;
    const sun = Math.sin(phase * Math.PI * 2);
    return Math.max(0, Math.min(1, 0.5 + sun * 1.4));
  }

  /** The day of the earth, the one of every world of today (`DEFAULT_NATURE.day`). */
  static DAY_SECONDS = 600;

  /** The seconds of a day of this world for its clock (T445, `clockDay`): the nature's, the earth's under a still light. */
  daySeconds(): number {
    return clockDay(this.config.nature);
  }

  /** Applies validated effects through core.effects (Lua): the world's own code decides how they happen. */
  applyEffects(effects: Effect[], target?: Id, at?: { x: number; y: number }): string[] {
    const out: string[] = [];
    if (!this.modules.has('core.effects')) {
      for (const e of effects) if (!KERNEL_EFFECTS.has(e.type)) this.unhandledEffect(e.type);
      return out;
    }
    // Nobody touches a god but the god (T42a): on their body only words arrive.
    const god = target !== undefined && this.wandererOf(target);
    if (god && god !== this.wanderer().id && this.godMode(god)) effects = effects.filter((e) => e.type === 'message');
    for (const e of effects) {
      // The social effects are the kernel's, applied where an action is judged: here they do nothing, as before.
      if (e.type === 'bond' || e.type === 'memory' || e.type === 'birth') continue;
      // Carried by what one acts on (T511): the kernel's, never core.effects'; on its middle, as high as the effect says (1 if not), checked as
      // every carry (`carry`), said when it does not hold. Nothing to act on (a spell in the air), nothing happens.
      if (e.type === 'carry') {
        if (target !== undefined && this.ecs.alive.has(target) && target !== this.wandererEntity) this.carry(this.wandererEntity, target, { lx: 0, ly: 0, lz: e.height ?? 1, leave: e.leave }, true);
        continue;
      }
      // A work of many (T245g): the kernel's, where the wanderer is (or the thing acted on); a new one is said when the Narrator has written it.
      if (e.type === 'venture') {
        if (this.mirror) continue;
        const p = target !== undefined ? this.ecs.get(target, 'pos') : undefined;
        const where = p ? { x: p.x, y: p.y } : (at ?? this.wandererAt(this.wanderer().id) ?? this.wandererCarpet());
        out.push(this.npc.ventureEffect(e.action, e.text ?? '', where, this.payerNow()));
        continue;
      }
      if (e.type !== 'relief' && !this.effectHandled(e.type)) {
        this.unhandledEffect(e.type);
        continue;
      }
      if (e.type === 'relief') {
        const p = target !== undefined ? this.ecs.get(target, 'pos') : undefined;
        const cx = Math.floor(p?.x ?? at?.x ?? this.wandererCarpet().x);
        const cy = Math.floor(p?.y ?? at?.y ?? this.wandererCarpet().y);
        const r = e.radius ?? 1;
        const delta = e.delta ?? 0;
        if (delta) {
          for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
              if (dx * dx + dy * dy <= r * r + r) {
                this.dig(cx + dx, cy + dy, delta);
              }
            }
          }
        }
        continue;
      }
      if (target !== undefined && !this.ecs.alive.has(target)) target = undefined;
      const { value, failed } = this.runModule('core.effects', 'apply', target, this.wandererEntity, clone(e), at?.x, at?.y);
      if (failed) break;
      // A state that climbs (T477): its reach is the kernel's to keep, whatever the world's core.effects copies of it.
      if (e.type === 'state' && e.climb) {
        const st = this.states()[e.name] as Record<string, unknown> | undefined;
        if (st && typeof st === 'object') st.climb = e.climb;
      }
      if (typeof value === 'string' && value) out.push(value);
    }
    this.runesDirty = true;
    return out;
  }

  /**
   * Whether core.effects applies an effect (T260): its `handles` says so; one written before it had `handles` knew only the Italian names
   * of the contract 0.1, and applies none of today (T307a): the effect is a fault, and the seed brings the core.effects that knows it.
   */
  private effectHandled(tipo: string): boolean {
    if (this.sandbox.has('core.effects', 'handles')) {
      const { value, failed } = this.runModule('core.effects', 'handles', tipo);
      return !failed && value === true;
    }
    return CORE_EFFECTS_WITHOUT_HANDLES.has(tipo);
  }

  /** An effect that nobody applies is a fault, not a silence (T260): who reads the faults sees which one. */
  private unhandledEffect(tipo: string): void {
    this.faults.raise(`effect:${tipo}`, `l'effetto «${tipo}» non ha chi lo applica: né il kernel né core.effects lo conoscono`);
  }

  /**
   * A thing learns an action: it enters the menu of every copy of it — the module's actions for things
   * in the world, the item definition's for things you carry or find on the ground.
   */
  private learnAction(sub: { learnModule?: ModuleEntry; learnItem?: string; learnTile?: string }, def: ActionDef): void {
    let path: string | undefined;
    let man: Manifest;
    let actions: ActionDef[];
    let owner: string;
    try {
      if (sub.learnTile && this.terrain) {
        // A terrain learns: every tile of this kind offers the action from now on.
        path = this.terrain.manifestPath;
        man = JSON.parse(this.repo.working[path] ?? '');
        const tile = man.tiles?.[sub.learnTile];
        if (!tile) return;
        actions = tile.actions ??= [];
        owner = tile.name;
      } else if (sub.learnModule) {
        path = sub.learnModule.manifestPath;
        man = JSON.parse(this.repo.working[path] ?? '');
        actions = man.actions ??= [];
        owner = man.name;
      } else if (sub.learnItem && !sub.learnItem.startsWith('rune:')) {
        const src = this.content.itemSource.get(sub.learnItem);
        path = src ? this.modules.get(src)?.manifestPath : undefined;
        if (!path) return;
        man = JSON.parse(this.repo.working[path] ?? '');
        if (man.kind === 'item') {
          actions = man.actions ??= [];
        } else {
          const it = man.items?.find((x) => x.id === sub.learnItem);
          if (!it) return;
          actions = it.actions ??= [];
        }
        owner = this.itemInfo(sub.learnItem).name;
      } else return;
    } catch {
      return;
    }
    if (actions.length >= 8 || actions.some((a) => normName(a.label) === normName(def.label))) return;
    let id = normName(def.label).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24) || 'azione';
    while (actions.some((a) => a.id === id)) id += '_';
    const learned: ActionDef = { id, label: def.label, effects: def.effects };
    if (def.requires) learned.requires = def.requires;
    actions.push(learned);
    this.repo.write(path, JSON.stringify(man, null, 2) + '\n');
    this.applyFiles({ ...this.repo.working });
    const c = this.repo.commit(`azione imparata: ${owner} → ${def.label}`, 'agent');
    this.council.say('kernel', 'approva', `${owner} impara «${def.label}» (commit ${c.id})`);
  }

  // --- The Physicist with the world on (T452, ADR-0235) ----------------------------------------------------------------------------

  /**
   * The Physicist reshapes the physics with the world on: the terrains (crossing, pace, fatigue, depth, air) and the gravity of the world,
   * on the Referente's request (a rule of the world that changes the physics goes there too: ADR-0224 § 1, a judgement that changes the
   * physics becomes data). Within the kernel's limits (`reshapedTerrain`, `reshapedGravity`), and a crossing that would cut a place or change
   * its tiles refused (rule 10, `crossingBreaks`); what the kernel refuses goes back to the Physicist once, with the reasons, and what is
   * still refused does not go in. One commit of the Council: the terrains' manifest (`councilMayWrite`) and the gravity in universe.json by
   * the kernel's hand (`writeCommanded`). Never from Lua. The answer: the line of what changed, or why nothing did.
   */
  async reshapePhysics(request: string, chi: string = this.payerNow()): Promise<{ ok: true; text: string } | { ok: false; reason: string }> {
    const lacking = (outcome: 'refusal' | 'invalid' | 'error', reason: string) => {
      this.noteShortfall({ request, who: chi, agent: 'physicist', task: RESHAPE_TASK, outcome, reason });
      return { ok: false as const, reason };
    };
    if (this.readOnly() !== undefined) return { ok: false, reason: 'questo universo si legge soltanto' };
    if (this.manyPlayers() && !this.isMaster()) return { ok: false, reason: 'solo il master rimodella la fisica del mondo' };
    const path = this.terrain?.manifestPath;
    if (!path || !this.repo.working[path]) return lacking('invalid', 'il mondo non ha i suoi terreni');
    let sentBack: string | undefined;
    const refused: string[] = [];
    for (let round = 0; round < 2; round++) {
      let a;
      try {
        a = await askReshape(this.council, request, this.palette, this.config.nature.gravity, { chi, sentBack });
      } catch (e) {
        return lacking('error', `il Fisico non risponde: ${(e as Error).message}`);
      }
      // A refusal after the kernel's: the kernel's reasons first, they say why.
      if (a.refusal && !a.terrains.length && a.gravity === undefined) return lacking('refusal', [...refused, a.refusal].join('; '));
      const checked = await this.checkReshape(path, a.terrains, a.gravity);
      if (checked.ok) return this.applyReshape(path, checked, a.note);
      sentBack = checked.reasons.join('; ');
      for (const why of checked.reasons) if (!refused.includes(why)) refused.push(why);
      this.council.say('kernel', 'scarta', sentBack, 'physicist', RESHAPE_TASK);
    }
    return lacking('invalid', refused.join('; ') || 'niente cambia');
  }

  /** What the Physicist said, read against the kernel's limits and rule 10: the terrains and the gravity as they would be, or the reasons. */
  private async checkReshape(path: string, said: readonly unknown[], gravity: unknown): Promise<{ ok: true; tiles: Record<string, TerrainDef>; changed: Record<string, string[]>; gravity?: number } | { ok: false; reasons: string[] }> {
    let tiles: Record<string, TerrainDef>;
    try {
      tiles = (JSON.parse(this.repo.working[path] ?? '').tiles ?? {}) as Record<string, TerrainDef>;
    } catch {
      return { ok: false, reasons: ['i terreni del mondo non si leggono'] };
    }
    const reasons: string[] = [];
    if (said.length > MAX_RESHAPED) reasons.push(`al più ${MAX_RESHAPED} terreni per volta`);
    const out: Record<string, TerrainDef> = {};
    const changed: Record<string, string[]> = {};
    for (const raw of said.slice(0, MAX_RESHAPED)) {
      const change = raw as Record<string, unknown>;
      const code = typeof change.code === 'string' ? change.code : '';
      if (code in out) {
        reasons.push(`«${code}» detto due volte`);
        continue;
      }
      const r = reshapedTerrain(code, Object.hasOwn(tiles, code) ? tiles[code] : undefined, change);
      if (!r.ok) reasons.push(r.reason);
      else {
        out[code] = r.tile;
        changed[code] = r.changed;
      }
    }
    let g: number | undefined;
    if (gravity !== undefined) {
      const r = reshapedGravity(gravity);
      if (!r.ok) reasons.push(r.reason);
      else if (r.gravity !== this.config.nature.gravity) g = r.gravity;
    }
    if (!reasons.length && !Object.keys(out).length && g === undefined) reasons.push('niente cambia');
    if (!reasons.length && Object.keys(out).length) {
      // Rule 10 on the world's places: a kernel of the master's branch asks the world it stands for.
      const broken = await (this.branchOf ?? this).crossingBreaks(out);
      if (broken) reasons.push(broken);
    }
    return reasons.length ? { ok: false, reasons } : { ok: true, tiles: out, changed, ...(g !== undefined ? { gravity: g } : {}) };
  }

  /** The reshape the kernel accepted, written and committed: the terrains' manifest, and the gravity in universe.json. */
  private applyReshape(path: string, r: { tiles: Record<string, TerrainDef>; changed: Record<string, string[]>; gravity?: number }, note?: string): { ok: true; text: string } | { ok: false; reason: string } {
    const before = { [path]: this.repo.working[path] ?? null, 'universe.json': this.repo.working['universe.json'] ?? null };
    const man = JSON.parse(this.repo.working[path]!);
    for (const [code, t] of Object.entries(r.tiles)) man.tiles[code] = t;
    const text = JSON.stringify(man, null, 2) + '\n';
    const errors = this.validator.validateFile(path, text);
    if (errors.length) return { ok: false, reason: errors.join(' · ') };
    const nature = this.worldNature;
    this.repo.write(path, text);
    if (r.gravity !== undefined) {
      let raw: Record<string, unknown>;
      try {
        raw = internalFields('config', JSON.parse(this.repo.working['universe.json'] ?? '{}'));
      } catch {
        raw = {};
      }
      const next = { ...this.config.nature, gravity: r.gravity };
      this.worldNature = next;
      this.writeCommanded('universe.json', JSON.stringify({ ...raw, nature: next }, null, 2) + '\n');
    }
    this.applyFiles({ ...this.repo.working });
    if (this.faults.list().some((f) => f.key === `manifest:${path}` || f.key === 'universe:config')) {
      for (const [p, v] of Object.entries(before)) this.repo.write(p, v);
      this.commanded.delete('universe.json');
      this.worldNature = nature;
      this.applyFiles({ ...this.repo.working });
      return { ok: false, reason: 'il mondo si romperebbe' };
    }
    const lines = Object.entries(r.tiles).map(([code, t]) => reshapedWords(t, r.changed[code]));
    if (r.gravity !== undefined) lines.push(`gravità ×${String(r.gravity).replace('.', ',')}`);
    const said = lines.join('; ');
    const c = this.repo.commit(`il Fisico rimodella: ${said}`, 'agent');
    this.council.say('physicist', 'propone', `${said}${note ? ` — ${note}` : ''} (commit ${c.id})`, undefined, RESHAPE_TASK);
    return { ok: true, text: `Il Fisico rimodella il mondo: ${said}.` };
  }

  /**
   * The Physicist declares, tunes or removes a cellular automaton in `universe.json → nature.automata` (T482, ADR-0254).
   * Validated strictly without clamping (`validateAutomaton`); refused answers go back once with reasons.
   * Written by the kernel's hand (`writeCommanded`) in one commit of the Council; only the master in multiplayer.
   */
  async defineAutomaton(request: string, chi: string = this.payerNow()): Promise<{ ok: true; text: string } | { ok: false; reason: string }> {
    const lacking = (outcome: 'refusal' | 'invalid' | 'error', reason: string) => {
      this.noteShortfall({ request, who: chi, agent: 'physicist', task: AUTOMATON_TASK, outcome, reason });
      return { ok: false as const, reason };
    };
    if (this.readOnly() !== undefined) return { ok: false, reason: 'questo universo si legge soltanto' };
    if (this.manyPlayers() && !this.isMaster()) return { ok: false, reason: 'solo il master cambia gli automi del mondo' };
    const current = this.config.nature.automata ?? [];
    let sentBack: string | undefined;
    const refused: string[] = [];
    for (let round = 0; round < 2; round++) {
      let a;
      try {
        a = await askAutomaton(this.council, request, current, this.palette, { chi, sentBack });
      } catch (e) {
        return lacking('error', `il Fisico non risponde: ${(e as Error).message}`);
      }
      if (a.refusal && a.action === 'set' && !a.raw?.family) return lacking('refusal', [...refused, a.refusal].join('; '));
      if (a.refusal && a.action === 'remove' && !a.id) return lacking('refusal', [...refused, a.refusal].join('; '));
      if (a.action === 'remove') {
        const hit = current.find((x) => x.id === a.id);
        if (!hit) {
          const why = a.id ? `automa «${a.id}» non esiste` : 'manca l’id dell’automa da togliere';
          sentBack = why;
          if (!refused.includes(why)) refused.push(why);
          this.council.say('kernel', 'scarta', sentBack, 'physicist', AUTOMATON_TASK);
          continue;
        }
        const remaining = current.filter((x) => x.id !== a.id).map((s) => (s.family === 'diffuse' && s.advect === a.id ? { ...s, advect: undefined } : s));
        for (const s of remaining) if (s.family === 'diffuse' && s.advect === undefined) delete s.advect;
        return this.applyAutomata(remaining, `rimosso ${a.id}`, a.note);
      }
      const checked = validateAutomaton(a.raw, { existing: current, palette: this.palette });
      if (checked.ok) {
        const replaced = current.some((x) => x.id === checked.spec.id);
        const next = replaced ? current.map((x) => (x.id === checked.spec.id ? checked.spec : x)) : [...current, checked.spec];
        return this.applyAutomata(next, `${replaced ? 'aggiornato' : 'aggiunto'} ${automatonWords(checked.spec)}`, a.note);
      }
      sentBack = checked.reasons.join('; ');
      for (const why of checked.reasons) if (!refused.includes(why)) refused.push(why);
      this.council.say('kernel', 'scarta', sentBack, 'physicist', AUTOMATON_TASK);
    }
    return lacking('invalid', refused.join('; ') || 'niente cambia');
  }

  private applyAutomata(nextList: AutomatonSpec[], summary: string, note?: string): { ok: true; text: string } | { ok: false; reason: string } {
    const beforeFile = this.repo.working['universe.json'] ?? null;
    const beforeNature = this.worldNature;
    let raw: Record<string, unknown>;
    try {
      raw = internalFields('config', JSON.parse(beforeFile ?? '{}'));
    } catch {
      raw = {};
    }
    const nextNature: WorldNature = { ...this.config.nature };
    if (nextList.length) nextNature.automata = cloneAutomata(nextList);
    else delete nextNature.automata;
    this.worldNature = nextNature;
    this.writeCommanded('universe.json', JSON.stringify({ ...raw, nature: nextNature }, null, 2) + '\n');
    this.applyFiles({ ...this.repo.working });
    if (this.faults.list().some((f) => f.key === 'universe:config')) {
      this.repo.write('universe.json', beforeFile);
      this.commanded.delete('universe.json');
      this.worldNature = beforeNature;
      this.applyFiles({ ...this.repo.working });
      return { ok: false, reason: 'il mondo si romperebbe' };
    }
    const c = this.repo.commit(`il Fisico definisce l'automa: ${summary}`, 'agent');
    this.council.say('physicist', 'propone', `${summary}${note ? ` — ${note}` : ''} (commit ${c.id})`, undefined, AUTOMATON_TASK);
    return { ok: true, text: `Il Fisico aggiorna gli automi: ${summary}.` };
  }

  /**
   * Whether terrains with another crossing would cut a place of this world (T452, rule 10): a place loaded whose tiles, as they are now, would
   * fall apart, or a place planned (loaded or on the disk) that the layout would lay out otherwise (it would dig a path where the place was
   * whole, or leave one it dug). Why not, naming the places; undefined if none.
   */
  async crossingBreaks(changes: Record<string, TerrainDef>): Promise<string | undefined> {
    const before = this.palette;
    const after = this.paletteOf({ ...(this.terrain?.manifest.tiles ?? {}), ...changes });
    const codes = new Set(crossingChanged(before, after));
    if (!codes.size) return undefined;
    const S = this.config.chunkSize;
    const area: TileArea = { col: 0, row: 0, cols: S, rows: S };
    const walkOn = (tiles: string, palette: Record<string, TerrainDef>): Walk => ({ passable: (c, r) => crossingOf(palette[tiles[r * S + c]]) !== 'none', step: () => true });
    const split: string[] = [];
    const moved: string[] = [];
    const seen = new Set<string>();
    for (const ch of this.chunks.values()) {
      if (ch.stage !== 'planned' || !ch.plan) continue;
      seen.add(ch.key);
      const name = `«${ch.place?.name ?? ch.key}»`;
      if ([...ch.tiles].some((c) => codes.has(c)) && splitBetween(walkGroups(area, walkOn(ch.tiles, before)), walkGroups(area, walkOn(ch.tiles, after)))) split.push(name);
      else if (this.laidWith(before, ch, ch.plan) !== this.laidWith(after, ch, ch.plan)) moved.push(name);
    }
    for (const p of await this.plannedChunks()) {
      if (seen.has(this.chunkKey(p.cx, p.cy))) continue;
      const ch = { cx: p.cx, cy: p.cy, draft: this.genDraft(p.cx, p.cy, p.plan) };
      if (this.laidWith(before, ch, p.plan) !== this.laidWith(after, ch, p.plan)) moved.push(`«${p.plan.place?.name ?? `${p.cx},${p.cy}`}»`);
    }
    if (!split.length && !moved.length) return undefined;
    const names = [...codes].map((c) => `«${before[c]?.name ?? c}»`).join(', ');
    const list = (xs: string[]) => `${xs.slice(0, 4).join(', ')}${xs.length > 4 ? ` e altri ${xs.length - 4}` : ''}`;
    return [
      split.length ? `cambiare come si attraversa ${names} dividerebbe ${list(split)}` : '',
      moved.length ? `cambiare come si attraversa ${names} cambierebbe le caselle di ${list(moved)} (i sentieri che il kernel vi scava)` : '',
    ]
      .filter(Boolean)
      .join('; ');
  }

  /** A place as the layout lays it out on another palette (T452): its tiles. The palette is this kernel's again before it returns. */
  private laidWith(palette: Record<string, TerrainDef>, ch: Pick<Chunk, 'cx' | 'cy' | 'draft'>, plan: ChunkPlan): string {
    const was = this.palette;
    this.palette = palette;
    try {
      return this.layoutOf(ch, plan, this.pathCode(), true).tiles;
    } finally {
      this.palette = was;
    }
  }

  private worldFacts(): Record<string, unknown> {
    const held = equippedItem(this.inventory());
    const n = this.needs();
    const pc = this.wandererCarpet();
    const ch = this.chunkAt(pc.x, pc.y);
    const sotto = ch ? summarizePlaceStrata(this.strataOf(ch), this.strata) : [];
    return {
      luogo: ch?.place?.name,
      ...(sotto.length ? { sotto } : {}),
      ora: Math.floor(this.time),
      momento: this.daylight() > 0.6 ? 'giorno' : this.daylight() > 0.15 ? 'crepuscolo' : 'notte',
      // Locals know their surroundings: which places and regions are where.
      dintorni: this.directionsAt(pc.x, pc.y),
      viandanteImpugna: held ? this.itemInfo(held).name : 'niente',
      viandante: n ? { fame: Math.round(100 - n.hunger), sete: Math.round(100 - n.thirst), stanchezza: Math.round(100 - n.energy) } : undefined,
    };
  }

  /** Where the wanderer last stood in the world (carpet space), for views opened from the studio. */
  private lastWorld = { x: 0, y: 0 };

  /** The day of the world (0 = the first). */
  day(): number {
    return Math.floor((this.time / this.daySeconds()) + 0.12);
  }

  /**
   * The world grows older by some days (T245i, ADR-0343: the console, `quine.ageWorld(90)`, and the benches): the clock moves a day at a time
   * and the people's calendar lives each one (`npc.liveDays`), nothing else of the tick. The events of their lives, in order. Not in a mirror:
   * the world's kernel lives them; at most a year at once.
   */
  ageWorld(days: number): Array<{ day: number; kind: string; text: string }> {
    if (this.mirror || !Number.isFinite(days)) return [];
    const out: Array<{ day: number; kind: string; text: string }> = [];
    for (let i = 0; i < Math.min(365, Math.max(0, Math.floor(days))); i++) {
      this.time += this.daySeconds();
      for (const e of this.npc.liveDays(true)) out.push({ day: e.day, kind: e.kind, text: e.text });
    }
    return out;
  }

  // --- The people of the world (T327, ADR-0166) ----------------------------------------------------------------
  // Their behaviour is all in `npc/`, behind one facade: who they are, their day and trade, the ventures, the places nobody sees,
  // the walk, the talks, the plots. The kernel gives it the port below, the beat (`npc.tick`) and the moments of the places, and
  // answers for it what was the kernel's API before (the lines after the port, one call each).

  /** The people of the world (`npc/index.ts`). */
  readonly npc: Npc = new Npc(this.npcHost());

  /** What the people ask of the world (`npc/host.ts`): the kernel's state and acts, by name, read when asked. */
  private npcHost(): NpcHost {
    const k = this;
    return {
      get config() {
        return k.config;
      },
      files: () => k.files,
      working: () => k.repo.working,
      write: (path, text) => k.repo.write(path, text),
      keepFile: (path) => {
        k.files = { ...k.files, [path]: k.repo.working[path]! };
      },
      applyWorking: () => k.applyFiles({ ...k.repo.working }),
      commit: (message) => {
        k.repo.commit(message, 'agent');
      },
      commitContent: (message, task, agent, chi) => k.commitContent(message, task, agent, chi),
      get ecs() {
        return k.ecs;
      },
      get time() {
        return k.time;
      },
      get ticks() {
        return k.tickCount;
      },
      get mirror() {
        return k.mirror;
      },
      get generationHeld() {
        return k.generationHeld;
      },
      get paused() {
        return k.paceHeld();
      },
      get offline() {
        return k.ai.name === 'offline';
      },
      get localModelsAbroad() {
        return k.localModelsAbroad();
      },
      day: () => k.day(),
      phase: () => dayPhase(k.time, k.daySeconds()),
      get modules() {
        return k.modules;
      },
      get palette() {
        return k.palette;
      },
      get content() {
        return k.content;
      },
      get consumed() {
        return k.consumed;
      },
      get stores() {
        return k.stores;
      },
      get forms() {
        return k.forms;
      },
      commonHouse: () => k.terrain?.manifest.commonHouse,
      log: (source, message) => k.log(source, message),
      worldStamp: () => k.worldStamp(),
      hasHook: (module, fn) => k.sandbox.has(module, fn),
      runModule: (module, fn, ...args) => k.runModule(module, fn, ...args),
      spawnModuleEntity: (m, x, y, chunkKey, origin) => k.spawnModuleEntity(m, x, y, chunkKey, origin),
      itemInfo: (id) => k.itemInfo(id),
      itemSpec: (id) => k.itemSpec(id),
      wornZone: (item) => k.wornZone(item),
      introduceItems: (names, context, chi, opts) => k.introduceItems(names, context, chi, opts),
      noteMentions: (names, context) => k.noteMentions(names, context),
      get chunks() {
        return k.chunks;
      },
      chunkAt: (x, y) => k.chunkAt(x, y),
      chunkHere: () => k.chunkHere(),
      tileAt: (col, row) => k.tileAt(col, row),
      setTile: (col, row, code) => k.setTile(col, row, code),
      pathCode: () => k.pathCode(),
      free: (x, y, r, z) => k.free(x, y, r, z),
      floorAt: (x, y, z) => k.floorAt(x, y, z),
      formOn: (col, row) => k.solidForms.has(`${col},${row}`),
      riseOnStep: (col, row, toCol, toRow) => k.riseOnStep(col, row, toCol, toRow),
      nearest: (x, y, r, tag) => k.nearest(x, y, r, tag),
      interiorPoints: (structure) => k.interiorPoints(structure),
      // A place of the people is always one of the kernel's chunks: the port hands out no other.
      saveChunkSoon: (ch) => k.saveChunkSoon(ch as Chunk),
      spawnLot: (ch, origin, stage) => k.spawnLot(ch as Chunk, origin, stage),
      spawnPlannedHouse: (ch, house) => k.spawnPlannedHouse(ch as Chunk, house),
      settleDeclared: () => k.settleLoaded(),
      wanderer: () => k.wanderer(),
      wandererById: (id) => k.wanderersById.get(id),
      as: (id, fn) => k.as(id, fn),
      wandererOf: (entity) => k.wandererOf(entity),
      wandererAt: (id) => k.wandererAt(id),
      wandererCarpet: () => k.wandererCarpet(),
      wanderersInWorld: () => k.wanderersInWorld(),
      profileOf: (id) => k.profileOf(id),
      inventory: () => k.inventory(),
      carriedByName: (name) => k.carriedByName(name),
      give: (item, n) => k.give(item, n),
      message: (text, tone) => k.message(text, tone),
      speak: (id, text) => k.speak(id, text),
      recordRule: (rule, commit) => k.recordRule(rule, commit),
      directionsAt: (x, y) => k.directionsAt(x, y),
      worldFacts: () => k.worldFacts(),
      get council() {
        return k.council;
      },
      interpreter: () => k.interpreter(),
      actorOn: () => k.actor().on,
      coefficients: () => k.coefficients(),
      focusOn: (refs, at) => k.focusOn(refs, at),
      noteShortfall: (note) => k.noteShortfall(note),
      resolve: (names) => k.graph().resolve(names),
      useCards: (ids, kind) => k.cards.use(k.withParts(ids), kind, (id) => k.isCard(id)),
    };
  }

  /** The individual behind a character (`npc.individuate`), written once. */
  ensureIdentity(id: Id): Promise<Identity | undefined> {
    return this.npc.ensureIdentity(id);
  }

  /** A person or an animal, from the archetype's class. */
  speciesOf(type: string): Species | undefined {
    return this.npc.speciesOf(type);
  }

  /** The society and the plots kept coherent (at boot, with no model calls): what was repaired. */
  reviewSociety(): string[] {
    return this.npc.reviewSociety();
  }

  reviewPlots(): string[] {
    return this.npc.reviewPlots();
  }

  /** The registry entry of an individual, by name. */
  individualOf(name: string): Individual | undefined {
    return this.npc.individualOf(name);
  }

  /** What someone becomes to the wanderer acting now, and what they are to them. */
  setBond(name: string, bond: string): void {
    this.npc.setBond(name, bond);
  }

  bondOf(name: string): string | undefined {
    return this.npc.bondOf(name);
  }

  /** The valid programs of the trades of this universe. */
  jobPrograms(): JobProgram[] {
    return this.npc.jobPrograms();
  }

  /** The ventures as they are now (a copy). */
  ventures(): Venture[] {
    return this.npc.ventures();
  }

  /** An individual uses a thing (`world.act`). */
  actAs(user: Id, target: Id, action?: string): string | undefined {
    return this.npc.actAs(user, target, action);
  }

  /** What the deposit of a place holds. */
  placeDeposit(chunkKey: string): Record<string, number> {
    return this.npc.placeDeposit(chunkKey);
  }

  /** The nearest tile of a terrain (`world.find_tile`). */
  findTile(word: string, x: number, y: number, r: number): { x: number; y: number } | undefined {
    return this.npc.findTile(word, x, y, r);
  }

  /** Talks to an NPC (`npc.reply`): `wanderer` is who talks. */
  talk(id: Id, text: string, wanderer?: string): Promise<NpcReply> {
    return this.npc.talk(id, text, wanderer);
  }

  /** The Narrator weaves a horizontal plot among existing people and places. */
  weaveStory(force = false): Promise<Plot | undefined> {
    return this.npc.weaveStory(force);
  }

  /** Quests the wanderer acting now is on (for the HUD). */
  quests(): Array<{ titolo: string; da: string; testo: string; obiettivo: string }> {
    return this.npc.quests();
  }

  /** The structure of a lot of a loaded place laid again at a stage (T245e): a venture rebuilds it. */
  private spawnLot(ch: Chunk, origin: string, stage: number): void {
    if (!ch.plan) return;
    const { lots } = this.lotsOf(ch, ch.plan, this.pathCode());
    const l = lots.find((x) => x.origin === origin);
    if (l) this.ecs.spawn({ pos: { x: l.x, y: l.y }, glyph: { ch: '⌂', color: this.terrain?.manifest.roof?.color ?? '#9a4632' }, body: { r: 0.5, solid: true }, form: l.form, structure: { ...l.structure, ...(stage < 1 ? { stage } : {}) }, chunk: { key: ch.key }, origin: { key: l.origin } });
  }

  /** A house of the plan built on free ground (T245d, T245e): a structure like those of the lots, with its model, seed, turn and stage. */
  private spawnPlannedHouse(ch: Chunk, h: PlannedHouse | undefined): void {
    if (!h || typeof h.origin !== 'string' || ![h.x, h.y].every(Number.isFinite) || this.ecs.query('structure', 'origin').some((e) => this.ecs.get(e, 'origin').key === h.origin)) return;
    const classe = typeof h.class === 'string' ? h.class : 'building';
    const model = this.forms.resolve(typeof h.model === 'string' ? h.model : undefined, classe);
    const form: FormComp = { model, seed: Number.isFinite(h.seed) ? h.seed : this.forms.seedFor(model, h.origin), yaw: Number.isFinite(h.yaw) ? h.yaw : 0, ...(h.model && h.model !== model ? { wanted: h.model, classe } : {}) };
    const done = this.savedForms.get(h.origin);
    if (done?.length) form.done = [...done];
    const cellarTiles = cellarOf(this.forms.info(model), this.files[`models/${model}.xml`]);
    if (cellarTiles > 0) {
      const stratum = this.cellarStratumAt(h.x, h.y, cellarTiles, ch);
      if (stratum) form.stratum = stratum;
    }
    const stadio = Number.isFinite(h.stage) ? Math.max(0, Math.min(1, h.stage)) : 1;
    this.ecs.spawn({ pos: { x: h.x, y: h.y }, glyph: { ch: '⌂', color: this.terrain?.manifest.roof?.color ?? '#9a4632' }, body: { r: 0.5, solid: true }, form, structure: { concept: String(h.concept ?? 'una casetta').slice(0, 80), class: classe, ...(h.model ? { model: h.model } : {}), ...(stadio < 1 ? { stage: stadio } : {}) }, chunk: { key: ch.key }, origin: { key: h.origin } });
  }

  /**
   * The situation table of the Direction (T46a): the wanderer, the places being generated, the open plots at their beat,
   * the quests, the faults, each on its chunk and region; from what there is already, generating nothing.
   */
  situation(): Situation {
    const S = this.config.chunkSize;
    const people = readPeople(this.files).people;
    const chunkOf = (x: number, y: number) => ({ cx: Math.floor(x / S), cy: Math.floor(y / S) });
    const locate = (name: string) => {
      const id = this.npc.entityOf(name);
      const pos = id === undefined ? undefined : this.ecs.get(id, 'pos');
      if (pos) return chunkOf(pos.x, pos.y);
      const p = people.find((x) => x.name === name);
      const m = /^(-?\d+),(-?\d+)#/.exec(p?.origin ?? '');
      if (m) return { cx: Number(m[1]), cy: Number(m[2]) };
      const ch = p?.place ? [...this.chunks.values()].find((c) => c.place?.name === p.place) : undefined;
      return ch ? { cx: ch.cx, cy: ch.cy } : undefined;
    };
    // Seen from the studio, the wanderer is where they last stood in the world.
    const pc = this.corona.isInterior(this.wandererPos().x) || this.zone !== 'sim' ? this.lastWorld : this.wandererCarpet();
    return buildSituation({
      atlas: readAtlas(this.files),
      plots: readPlots(this.files),
      faults: this.faults.list(),
      wanderer: chunkOf(pc.x, pc.y),
      players: this.players(),
      chunks: [...this.chunks.values()].map((c) => ({ cx: c.cx, cy: c.cy, stage: c.stage, developing: c.developing, ...(c.far ? { far: true } : {}), name: c.place?.name })),
      locate,
      chunkSize: S,
    });
  }

  /**
   * The Direction's wall of screens (T46b): the timeline of the commits around the one chosen, the live log of the
   * Council, the board of the costs with the budgets of `universe.json → ai`; from what there is, changing nothing;
   * and the band of alert under its ceiling (T46c): faults, the validator's rejections, the budgets.
   */
  screens(now = Date.now()): Screens {
    const log = this.repo.log();
    const i = this.filmAt ? log.findIndex((c) => c.id === this.filmAt) : 0;
    const ai = this.config.ai;
    const budgets: Budget[] = [
      { nome: 'testo', usati: this.ai.usage.text, max: ai.maxText },
      { nome: 'Fucina', usati: this.forgesUsed, max: ai.maxForges },
      { nome: 'pacchetti', usati: this.packsUsed, max: ai.maxPacks ?? 4 },
      { nome: 'tipi nuovi', usati: this.castUsed, max: ai.maxCast ?? 3 },
      { nome: 'modelli', usati: this.sculpting.count, max: ai.maxModels ?? 40 },
      { nome: 'brani', usati: this.composing.count, max: ai.maxPieces ?? 8 },
      { nome: 'interni', usati: this.furnishing.count, max: MAX_INTERIORS },
    ];
    return {
      time: timeline(log, Math.max(0, i), (c) => (c.parent ? this.repo.find(c.parent) : undefined)),
      feed: liveFeed(this.feed(), this.usage.lastCall, now, this.ai.name === 'offline' ? 'offline' : ai.textModel),
      costs: costBoard(this.usage, budgets),
      allerta: alertOf(this.faults.list(), this.feed(), budgets, now),
    };
  }

  /**
   * «<» «>» of the timeline: an older (d > 0) or a newer commit, stopping at the first and the last. Only the film
   * moves: looking never goes back (R is the only way).
   */
  stepTimeline(d: number): void {
    const log = this.repo.log();
    if (!log.length) return this.message('La pellicola è vuota.');
    const from = Math.max(0, this.filmAt ? log.findIndex((c) => c.id === this.filmAt) : 0);
    const to = clampFrame(from + d, log.length);
    if (to === from) return this.message(to === 0 ? 'La pellicola finisce qui: è il presente.' : "La pellicola finisce qui: è l'inizio dell'universo.");
    // The newest is not held: new commits keep it at the present.
    this.filmAt = to === 0 ? undefined : log[to].id;
    const t = this.screens().time;
    this.message(`${t.chosen?.message ?? ''} — ${t.chosen?.who ?? ''} (${t.count - t.index}/${t.count})`);
    this.bus.emit('studio:screens', { screens: this.screens() });
  }

  /**
   * The chain of the Systems Room (T27a): the systems in the order of the tick, each with what it cost in the last second
   * (milliseconds and entities touched per tick) and its open fault; from what the tick measures, changing nothing.
   */
  chain(): Chain {
    return chainOf(this.systems, this.meter, this.faults.list());
  }

  /** A station of the chain seen up close: what the system does, its place in the tick, its measures, its code. */
  openStation(id: string): void {
    const chain = this.chain();
    const station = chain.stations.find((s) => s.id === id);
    if (station) this.bus.emit('ui:station', { station, chain });
  }

  /** The agents at work now, as the live log says (T46c). */
  working(now = Date.now()): AgentId[] {
    return liveFeed(this.feed(), this.usage.lastCall, now).desks.filter((d) => d.working).map((d) => d.agent);
  }

  /** A field of the wall seen up close. */
  openScreen(field: ScreenField): void {
    if (!SCREEN_NAME[field]) return;
    this.bus.emit('ui:screens', { field, screens: this.screens() });
  }

  /** Things mentioned in conversation become part of the world: defined if new, then found more often. */
  async noteMentions(names: string[], context: string): Promise<void> {
    const unknown: string[] = [];
    for (const n of names) {
      const d = this.content.byName(n);
      if (d) this.wanted.add(d.id);
      else unknown.push(n);
    }
    if (unknown.length) for (const d of await this.introduceItems(unknown, context)) this.wanted.add(d.id);
    while (this.wanted.size > 24) this.wanted.delete(this.wanted.values().next().value!);
  }

  // --- What a thing is for (T489, ADR-0251) ----------------------------------------------------------------------------------------

  /**
   * What of the world gives a thing its uses (T489, ADR-0251): the recipes (with `extra`, those of a pack not written yet), the trades, the
   * actions of the things, the terrains and the items that want something carried, the slots of the mechanics' panels, what can be cut,
   * the materials of the building sites, what the missions wait for, whether the world counts the breath.
   */
  useWorld(extra: readonly Recipe[] = []): UseWorld {
    const wants: Array<{ label: string; on: string; requires: string }> = [];
    let cuttable = false;
    for (const m of this.modules.values()) {
      const man = m.manifest;
      if (Array.isArray(man.tags) && man.tags.includes('tagliabile')) cuttable = true;
      for (const a of man.actions ?? []) if (a?.requires && a.label) wants.push({ label: a.label, on: man.name, requires: a.requires });
    }
    for (const t of Object.values(this.palette)) for (const a of t.actions ?? []) if (a?.requires && a.effects?.length) wants.push({ label: a.label, on: t.name, requires: a.requires });
    for (const d of this.content.items.values()) for (const a of d.actions ?? []) if (a?.requires && a.effects?.length) wants.push({ label: a.label, on: d.name, requires: a.requires });
    const slots = this.uiPanels().flatMap(({ panel }) => panel.elements.filter((e) => e.type === 'slot' && e.accepts?.length).map((e) => ({ panel: panel.title, label: e.label ?? e.id ?? '', accepts: e.accepts! })));
    const materials = new Set([...housePhases(undefined), ...this.ventures().flatMap((v) => v.phases ?? [])].flatMap((ph) => Object.keys(ph.materials ?? {})));
    const awaited = new Map<string, string>();
    for (const pl of readPlots(this.repo.working)) {
      const q = pl.quest;
      if (q && q.state !== 'completed' && q.goal.type === 'bring' && q.goal.item) awaited.set(normName(q.goal.item), q.goal.to ?? q.from);
    }
    return {
      recipes: [...this.content.recipes, ...extra],
      jobs: this.jobPrograms(),
      wants,
      slots,
      scripted: (d) => !!d.module && (this.sandbox.has(d.module, 'on_use') || this.sandbox.has(d.module, 'on_action')),
      cuttable,
      materials,
      awaited,
      breath: !!this.config.nature?.oxygen,
    };
  }

  /** What one does with a thing, in the world's words (T489): for the inventory and «Esamina»; nothing for a rune or a thing of the world. */
  itemUseWords(item: string, world: UseWorld = this.useWorld()): string[] {
    const def = this.content.items.get(item);
    if (!def) return [];
    const inv = this.inventory();
    return useWords(usesOf(def, world), { name: (id) => this.itemInfo(id).name, has: (id) => countItem(inv, id) });
  }

  /** The places one wears things on in this world (T489): the zones of the body, and those the slots of the mechanics' panels accept. */
  private wearPlaces(): string[] {
    const places = new Set(internalValues('posti'));
    return [...new Set(['head', 'torso', 'back', ...this.uiPanels().flatMap(({ panel }) => panel.elements.flatMap((e) => (e.type === 'slot' ? (e.accepts ?? []) : [])).filter((a) => places.has(a)))])];
  }

  /** Things of the world a recipe of the Narrator may name (T489): the last of those one makes things with, at most 40. */
  private recipeNames(): string[] {
    return [...this.content.items.values()].filter((d) => ['material', 'tool', 'food', 'drink', 'medicine', 'light'].includes(d.category)).map((d) => d.name).slice(-40);
  }

  /**
   * The actions new things declare (T489), with the effects the validator lets through (an item named by `create_item` among the things of
   * the world or of the pack): an action of words only is not a use, and goes.
   */
  private settleActions(items: ItemDef[]): void {
    const own = new Map(items.map((d) => [normName(d.name), d.id]));
    const ectx = { palette: this.palette, item: (n: string) => this.content.byName(n)?.id ?? own.get(normName(n)), module: () => undefined, loot: new Set(Object.keys(this.content.loot)) };
    for (const d of items) {
      if (!d.actions) continue;
      const kept = d.actions.flatMap((a) => {
        const effects = validateEffects(a.effects, ectx).effects;
        return effects.some((e) => e.type !== 'message') ? [{ ...a, effects }] : [];
      });
      if (kept.length) d.actions = kept;
      else delete d.actions;
    }
  }

  /** What of a pack of new things has no use (the validator's rule, T489): by id, the reason. */
  private refusedUses(pack: Pack & { declared?: Map<string, DeclaredUse> }): Map<string, string> {
    this.settleActions(pack.items);
    return this.validator.validateItemUses(pack.items, this.useWorld(pack.recipes), pack.declared);
  }

  /**
   * What has no use after the Narrator had its reasons (T489): kept as a decoration (`keep`: what the wanderer made or was given), or out of
   * the pack with the recipes and the loot it was in, until what is left holds (a thing whose only use was a recipe with one that went, goes
   * too). The reasons of all that went.
   */
  private dropRefused(pack: Pack & { declared?: Map<string, DeclaredUse> }, refused: Map<string, string>, keep: boolean): Map<string, string> {
    if (keep) {
      for (const d of pack.items) if (refused.has(d.id)) d.decoration = true;
      return new Map();
    }
    const gone = new Map<string, string>();
    for (let more = refused; more.size; more = this.validator.validateItemUses(pack.items, this.useWorld(pack.recipes), pack.declared)) {
      for (const [id, why] of more) gone.set(id, why);
      pack.items = pack.items.filter((d) => !gone.has(d.id));
      pack.recipes = pack.recipes.filter((r) => ![r.output.item, ...r.inputs.map((i) => i.item), ...(r.tools ?? [])].some((id) => gone.has(id)));
      for (const [k, t] of Object.entries(pack.loot)) {
        const entries = t.entries.filter((e) => !(e.item && gone.has(e.item)));
        if (entries.length) pack.loot[k] = { ...t, entries };
        else delete pack.loot[k];
      }
    }
    return gone;
  }

  /**
   * New items, defined by the Narrator, written into the "citati" pack, committed. Each with a use the world knows (T489, ADR-0251): what
   * the validator sends back goes to the Narrator once more, with the reasons; what still has none is left out, or, `keep` (a thing the
   * wanderer made, combined, brought out of an action, was given or entrusted), stays as a decoration.
   */
  async introduceItems(names: string[], context: string, chi?: string, opts: { keep?: boolean } = {}): Promise<ItemDef[]> {
    const fresh = [...new Set(names.map((n) => n.trim()).filter((n) => n.length >= 2 && !this.content.byName(n)))].slice(0, 6);
    if (!fresh.length) return names.map((n) => this.content.byName(n)).filter((d): d is ItemDef => !!d);
    const request = `definire ${fresh.join(', ')}: ${context}`;
    const ask = { places: this.wearPlaces(), known: this.recipeNames() };
    let raw: Awaited<ReturnType<typeof defineItems>>;
    try {
      raw = await defineItems(this.council, fresh, context, ask);
    } catch (e) {
      this.council.say('narrator', 'errore', (e as Error).message);
      this.noteShortfall({ request, who: chi, agent: 'narrator', task: 'content.define', outcome: 'error', reason: (e as Error).message });
      return [];
    }
    // At most a few more than were asked: what a recipe makes, defined in the same answer; never a thing the world has already.
    const asked = new Set(fresh.map(normName));
    raw = raw.filter((r) => asked.has(normName(String(r?.name ?? ''))) || !this.content.byName(String(r?.name ?? ''))).slice(0, fresh.length + 3);
    const known = new Map([...this.content.items.values()].map((d) => [normName(d.name), d.id]));
    const assemble = () => assemblePack({ items: raw, recipes: [], loot: [] }, known, new Set(this.content.items.keys()));
    let pack = assemble();
    let refused = this.refusedUses(pack);
    if (refused.size) {
      const why = [...refused.values()].join('; ');
      this.council.say('kernel', 'scarta', why, 'narrator', 'content.define');
      const back = pack.items.filter((d) => refused.has(d.id)).map((d) => d.name);
      const said = new Set(back.map(normName));
      try {
        const again = await defineItems(this.council, back, context, { ...ask, feedback: why });
        raw = [...raw.filter((r) => !said.has(normName(String(r?.name ?? '')))), ...again.filter((r) => said.has(normName(String(r?.name ?? ''))) || !this.content.byName(String(r?.name ?? ''))).slice(0, back.length + 2)];
        pack = assemble();
        refused = this.refusedUses(pack);
      } catch (e) {
        this.council.say('narrator', 'errore', (e as Error).message);
      }
    }
    if (refused.size && opts.keep) this.council.say('kernel', 'corregge', `da tenere: ${pack.items.filter((d) => refused.has(d.id)).map((d) => d.name).join(', ')}`, 'narrator', 'content.define');
    const gone = refused.size ? this.dropRefused(pack, refused, !!opts.keep) : new Map<string, string>();
    if (gone.size) this.noteShortfall({ request, who: chi, agent: 'narrator', task: 'content.define', outcome: 'invalid', reason: [...gone.values()].join('; ').slice(0, 400) });
    const structural = this.validator.validateItems(pack.items);
    const defs = structural.length ? [] : pack.items;
    if (!defs.length) {
      if (!gone.size) this.noteShortfall({ request, who: chi, agent: 'narrator', task: 'content.define', outcome: 'invalid', reason: structural.join('; ') || 'nessuna definizione valida' });
      return [];
    }
    this.writePack('modules/items.citati/manifest.json', { id: 'items.citati', name: 'Oggetti di cui si è parlato', description: 'Oggetti entrati nel mondo perché qualcuno ne ha parlato.' }, { items: defs, recipes: pack.recipes, loot: {} });
    this.applyFiles({ ...this.repo.working });
    this.commitContent(`contenuti: ${defs.map((d) => d.name).join(', ')}`, 'items.citati', 'narrator');
    return defs;
  }

  /**
   * The things of before T489 without a use (ADR-0251): they stay, marked as decorations by the kernel (`decoration: true` in their pack),
   * in a commit of the kernel, without calls; a use found later wins over the mark. Only the packs of the universe, not those it has from the
   * seed (`seed.json`), whose things have their uses; not in a mirror, on the bench nor in a universe that is only read.
   */
  private markDecorations(): void {
    if (this.mirror || this.bench || this.readOnly()) return;
    const world = this.useWorld();
    const { changes, marked } = markedPacks(this.repo.working, (it) => usesOf(this.content.items.get(it.id) ?? it, world).length > 0);
    if (!marked.length) return;
    for (const [p, content] of Object.entries(changes)) this.repo.write(p, content);
    this.applyFiles({ ...this.repo.working });
    this.repo.commit(`riparazione: ${marked.length} ${marked.length === 1 ? 'oggetto' : 'oggetti'} da tenere (${marked.slice(0, 6).join(', ')}${marked.length > 6 ? '…' : ''})`, 'kernel');
    this.log('kernel', `oggetti senza uso marcati da tenere: ${marked.length}`);
  }

  private writePack(path: string, head: { id: string; name: string; description: string }, pack: { items: ItemDef[]; recipes: any[]; loot: Record<string, any> }): void {
    const existing = this.repo.working[path] ? JSON.parse(this.repo.working[path]) : { ...head, kind: 'data', version: '0.1.0', items: [], recipes: [], loot: {} };
    existing.items = [...(existing.items ?? []), ...pack.items];
    // A recipe's id is the world's (T489: the things a definition makes come in at every call): a second one with the same id takes a number.
    const ids = new Set([...this.content.recipes.map((r) => r.id), ...(existing.recipes ?? []).map((r: Recipe) => r.id)]);
    const fresh = pack.recipes.map((r: Recipe) => {
      let id = r.id;
      for (let n = 2; ids.has(id); n++) id = `${r.id}-${n}`;
      ids.add(id);
      return id === r.id ? r : { ...r, id };
    });
    existing.recipes = [...(existing.recipes ?? []), ...fresh];
    existing.loot = { ...(existing.loot ?? {}), ...pack.loot };
    this.repo.write(path, JSON.stringify(existing, null, 2) + '\n');
  }

  /** The world grows as it is explored: a new pack of items, recipes and loot (text only, cheap). */
  async growContent(reason: string, count = 16, force = false, chi?: string): Promise<boolean> {
    if (this.growing || (!force && (this.packsUsed >= (this.config.ai.maxPacks ?? 4) || this.paceHeld() || this.ai.name === 'offline'))) return false;
    this.growing = true;
    this.packsUsed++;
    try {
      const tags = [...new Set([...this.content.items.values()].flatMap((d) => d.tags))].slice(0, 30);
      const raw = await itemPack(this.council, { count, existing: [...this.content.items.values()].map((d) => d.name), hints: [...this.wanted].map((id) => this.itemInfo(id).name), tags, places: this.wearPlaces(), breath: this.config.nature.oxygen });
      const known = new Map([...this.content.items.values()].map((d) => [normName(d.name), d.id]));
      const pack = assemblePack(raw, known, new Set(this.content.items.keys()));
      // Every thing with a use the world knows (T489, ADR-0251): what has none goes, with the recipes it was in, and the Narrator hears why.
      const refused = this.refusedUses(pack);
      if (refused.size) {
        const gone = this.dropRefused(pack, refused, false);
        this.council.say('kernel', 'scarta', [...gone.values()].join('; '), 'narrator', 'content.items');
        this.noteShortfall({ request: `un pacchetto di oggetti: ${reason}`, who: chi, agent: 'narrator', task: 'content.items', outcome: 'invalid', reason: [...gone.values()].join('; ').slice(0, 400) });
      }
      const errors = this.validator.validateItems(pack.items);
      if (errors.length || !pack.items.length) {
        this.council.say('kernel', 'scarta', `pacchetto: ${errors.join('; ') || 'vuoto'}`, 'narrator');
        this.noteShortfall({ request: `un pacchetto di oggetti: ${reason}`, who: chi, agent: 'narrator', task: 'content.items', outcome: 'invalid', reason: errors.join('; ') || 'vuoto' });
        return false;
      }
      let n = 1;
      while (this.repo.working[`modules/items.pacco-${n}/manifest.json`]) n++;
      this.writePack(`modules/items.pacco-${n}/manifest.json`, { id: `items.pacco-${n}`, name: `Pacchetto ${n}`, description: `Oggetti scritti dal Concilio (${reason}).` }, pack);
      this.applyFiles({ ...this.repo.working });
      const c = this.commitContent(`contenuti: pacchetto ${n} (${pack.items.length} oggetti, ${pack.recipes.length} ricette)`, 'content.items', 'narrator');
      this.council.say('kernel', 'approva', `pacchetto ${n}: ${pack.items.length} oggetti, ${pack.recipes.length} ricette, ${Object.keys(pack.loot).length} tabelle → commit ${c.id}`);
      return true;
    } catch (e) {
      this.council.say('narrator', 'errore', `pacchetto: ${(e as Error).message}`);
      this.noteShortfall({ request: `un pacchetto di oggetti: ${reason}`, who: chi, agent: 'narrator', task: 'content.items', outcome: 'error', reason: (e as Error).message });
      return false;
    } finally {
      this.growing = false;
    }
  }

  /**
   * What a task of the Narrator is about, as nodes of the graph of the world (T13): the things named,
   * and the place where it happens (the wanderer's, or the given carpet point's). Not the wanderer: what
   * they carry is in the prompts, and who is bound to them says it in their own line.
   */
  focusOn(refs: Array<string | false | undefined>, at?: { x: number; y: number }): string[] {
    const p = at ?? this.wandererCarpet();
    const ch = this.chunkAt(p.x, p.y);
    return [...refs.filter((r): r is string => !!r), ...(ch ? [`chunk:${nodeSlug(`${ch.cx}_${ch.cy}`)}`] : [])];
  }

  chunkHere(): ChunkInfo | undefined {
    const pc = this.wandererCarpet();
    return this.chunkAt(pc.x, pc.y)?.place;
  }

  /** Tooltip contents for a real-space point. */
  hoverAt(rx: number, ry: number): HoverInfo | null {
    const p = this.wandererPos();
    if (Math.hypot(rx - p.x, ry - p.y) < 0.5) return { kind: 'player' };
    const R = this.config.circleRadius;
    if (this.coronaRevealed() && (this.corona.isInterior(rx) || Math.hypot(rx, ry) >= R)) {
      const a = this.archive.nearest(rx, ry, 0.7);
      if (a) return { kind: 'agent', agent: a.agent, name: a.name, doing: a.say ?? (a.path ? `lavora su ${a.path}` : undefined) };
      const tile = this.corona.at(Math.floor(rx), Math.floor(ry));
      if (tile?.kind === 'item' && tile.item && tile.item.kind !== 'desk') {
        const recent = tile.item.path ? this.recentChanges().get(tile.item.path) : undefined;
        return { kind: 'studio', item: tile.item, building: this.corona.building(tile.building)?.name ?? '', recent: recent ? `${recent.author}: ${recent.message}` : undefined };
      }
      if (tile?.kind === 'door' || tile?.kind === 'building') {
        const b = this.corona.building(tile.building);
        return b ? { kind: 'door', building: b.name, teams: b.teams.map((t) => AGENTS[t as AgentId]?.name ?? t) } : null;
      }
      return null;
    }
    const { ox, oy } = this.offset();
    const cx = rx + ox;
    const cy = ry + oy;
    const id = this.runeTiles.get(`${Math.floor(cx)},${Math.floor(cy)}`);
    if (id !== undefined && this.ecs.alive.has(id)) {
      const rune: RuneComp = this.ecs.get(id, 'rune');
      const symbol = /^[A-Za-z_]\w*$/.test(rune.token) && !['true', 'false', 'nil', 'not', 'and', 'or'].includes(rune.token) ? this.sandbox.eval(rune.token) : null;
      const mr = this.content.runes[rune.token];
      const doc = mr ? `${mr.glyph} ${mr.name} — runa magica (${italianName('elementi', mr.element)}): ${mr.description}. Tienila in mano e premi T.` : SYMBOL_DOCS[rune.token];
      return { kind: 'rune', token: rune.token, doc, symbol, line: this.lineOfRune(id), source: rune.source };
    }
    // What is on the storey one stands on (T431): upstairs, not the chest on the floor under it.
    const feet = this.feetNow();
    const describe = (eid: Id): HoverInfo => {
      // Another wanderer (T44c): their name and the first line of what they say of themselves.
      if (this.otherWanderer(eid) !== undefined) return { kind: 'entity', name: this.nameOf(eid), description: this.introOf(eid)?.split('\n')[0] ?? '' };
      const pk = this.ecs.get(eid, 'pickup');
      if (pk) {
        const info = this.itemInfo(pk.item);
        return { kind: 'entity', name: info.name, description: info.description, extra: `E per raccogliere${pk.count > 1 ? ` (×${pk.count})` : ''}` };
      }
      const m = this.modules.get(this.ecs.get(eid, 'module')?.id)?.manifest;
      const mind: Mind | undefined = this.ecs.get(eid, 'mind');
      const identity: Identity | undefined = this.ecs.get(eid, 'identity');
      const doing = this.npc.routineNow(identity)?.does;
      const extra = mind ? `${doing ? `${doing} · ` : ''}umore: ${mind.mood}` : this.ecs.has(eid, 'container') ? 'E per aprire' : m?.actions?.length ? `E: ${m.actions.map((a) => a.label).join(', ')}` : undefined;
      const fam = identity?.family?.length ? ` ${identity.family.map((f) => `${f.bond[0].toUpperCase()}${f.bond.slice(1)} di ${f.name}`).join(', ')}.` : '';
      return { kind: 'entity', name: identity?.name ?? m?.name ?? this.ecs.get(eid, 'fitted')?.name ?? '???', description: identity ? `${identity.job ? identity.job[0].toUpperCase() + identity.job.slice(1) : m?.name}.${fam} ${identity.look}` : (m?.description ?? ''), extra };
    };
    for (const eid of this.ecs.query('pos', 'glyph')) {
      if (eid === this.wandererEntity) continue;
      const ep = this.ecs.get(eid, 'pos');
      if (Math.hypot(ep.x - cx, ep.y - cy) >= 0.6 || !this.onFloor(eid, feet)) continue;
      return describe(eid);
    }
    // A thing by its model, where its middle is not under the cursor (the end of a counter, T431), on this storey.
    const built = this.builtAt(cx, cy, 0.05, feet);
    if (built !== undefined && !this.ecs.has(built, 'structure') && this.ecs.has(built, 'glyph')) return describe(built);
    // A piece of furniture the kernel placed in a building (T410): voxels of the building, found by its box on this storey. Its thing
    // (T514) says what it is when a module wears it; else, or while its thing is not here, its name in the library.
    const thing = this.pieceAt(cx, cy, feet);
    if (thing !== undefined && this.ecs.has(thing, 'module')) return describe(thing);
    const piece = this.furnitureAt(cx, cy, feet);
    if (piece) return { kind: 'entity', name: piece.name, description: piece.in ? `Arredo — ${piece.in}` : 'Arredo', ...(thing !== undefined && this.ecs.has(thing, 'container') ? { extra: 'E per aprire' } : {}) };
    if (thing !== undefined) return describe(thing);
    const t = this.tileAt(Math.floor(cx), Math.floor(cy));
    return t ? { kind: 'tile', name: `${this.palette[t]?.name ?? t}${this.palette[t]?.solid ? ' (invalicabile)' : ''}` } : null;
  }

  // --- The Forge and Genesis ---------------------------------------------------------------------

  /** Forges a module through the Council, then validates, commits and hot loads it; the Sculptor gives it a model. */
  /** `takeable` (T292): whether the thing can be taken and put down elsewhere, when who asks for it decided (the Cartographer). */
  async forgeModule(prompt: string, origin: ForgeOrigin, kind?: ForgeKind, permissive = false, chi?: string, takeable?: boolean): Promise<{ ok: boolean; id?: string; summary: string }> {
    // The Genesis is the world's; what the wanderer who transcended asks is theirs, and they wrote it (T36).
    if (origin === 'genesi') chi = COMUNE;
    const autore = permissive ? this.wanderer().id : 'narrator';
    const asker = chi ?? (permissive ? this.payerNow() : COMUNE);
    const ids = [...this.modules.keys()];
    // The forges of the Genesis run together: the card of each takes its part of what they cost (T365).
    const end = this.cardCosts.begin('forge.concept');
    try {
      const r = await forge(
        this.council,
        { prompt, origin, kind, chi, existingIds: ids, paletteCodes: Object.keys(this.palette).filter((c) => c !== '?' && !this.palette[c].solid), permissive, existingNames: [...this.modules.values()].filter((m) => m.manifest.kind === 'entity' || m.manifest.kind === 'item').map((m) => m.manifest.name), media: this.media(), ...(takeable !== undefined ? { takeable } : {}) },
        (m, logic) => this.validator.validateForged(m, logic, new Set(ids), { media: this.media() }),
      );
      // What a character carries: existing items by name, new ones defined by the Narrator.
      if (r.concept.carries?.length) {
        const known = r.concept.carries.map((n) => this.content.byName(n)).filter((d): d is ItemDef => !!d);
        const fresh = r.concept.carries.filter((n) => !this.content.byName(n));
        const defs = [...known, ...(fresh.length ? await this.introduceItems(fresh, `portati da ${r.concept.name}`) : [])];
        if (defs.length) r.manifest.inventory = defs.map((d) => d.id);
      }
      const dir = `modules/${r.id}/`;
      this.repo.write(`${dir}manifest.json`, JSON.stringify(r.manifest, null, 2) + '\n');
      this.repo.write(`${dir}logic.lua`, r.logic.endsWith('\n') ? r.logic : r.logic + '\n');
      this.recordInBible(r.manifest);
      this.applyFiles({ ...this.repo.working });
      const c = this.commitContent(`${origin}: ${r.summary}`, 'forge.concept', autore, chi);
      this.log('agent', `${r.summary} (commit ${c.id})`);
      this.council.say('kernel', 'approva', `${r.summary} → validato, commit ${c.id}, caricato a caldo`);
      this.bus.emit('forge:done', { id: r.id, summary: r.summary });
      return { ok: true, id: r.id, summary: r.summary };
    } catch (e) {
      const msg = (e as Error).message;
      this.council.say('kernel', 'errore', `Fucina: ${msg}`);
      this.noteShortfall({ request: prompt, who: asker, agent: (e as { agent?: string }).agent ?? 'kernel', task: 'forge.concept', outcome: e instanceof ForgeRejected ? 'invalid' : 'error', reason: msg });
      return { ok: false, summary: `Il Concilio non è riuscito a creare un modulo valido: ${msg}` };
    } finally {
      end();
    }
  }

  /**
   * Generated code is never allowed to break the world: if a module the Council wrote fails at runtime,
   * the Engineer receives the error and fixes it (once per module per session); the fix is validated,
   * committed and hot loaded. Faults of hand-written modules and of the player's code are left alone.
   */
  async repairGenerated(faultKey: string, message: string): Promise<boolean> {
    const m = /^module:([^:]+):(\w+)$/.exec(faultKey);
    if (!m || m[2] === 'load') return false;
    const entry = this.modules.get(m[1]);
    const origin = entry?.manifest.origin;
    if (!entry?.logicPath || !origin || origin === 'esempio' || this.repaired.has(m[1])) return false;
    // If the player rewrote this module, breaking it was their right.
    if (this.repo.lastAuthorOf(entry.logicPath) !== 'agent') return false;
    this.repaired.add(m[1]);
    this.council.say('kernel', 'obietta', `${m[1]}.${m[2]} fallisce durante il gioco: ${message}`, 'engineer', 'forge.fix');
    const unrepaired = (motivo: string) => this.noteShortfall({ request: `riparare ${m[1]}.${m[2]}: ${message}`, agent: 'engineer', task: 'forge.fix', outcome: 'fault', reason: motivo });
    // The knob of the repairs (T247): a local repair would empty the module, so without a call it stays as it is, isolated by its fault.
    if (!this.rationing.allows('repairs', this.coefficients().repairs)) {
      unrepaired('le riparazioni sono regolate dal master');
      return false;
    }
    let feedback = '';
    for (let round = 0; round < 2; round++) {
      try {
        const logic = await repairLogic(this.council, entry.manifest, this.repo.working[entry.logicPath] ?? '', message, feedback);
        const errors = [...this.validator.checkLua(entry.logicPath, logic), ...apiErrors(logic)];
        if (errors.length) {
          feedback = errors.join('; ');
          this.council.say('kernel', 'scarta', feedback, 'engineer');
          continue;
        }
        this.repo.write(entry.logicPath, logic.endsWith('\n') ? logic : logic + '\n');
        this.applyFiles({ ...this.repo.working });
        this.faults.clearPrefix(`module:${m[1]}:`);
        const c = this.repo.commit(`riparazione: ${m[1]}`, 'agent');
        this.council.say('engineer', 'corregge', `${m[1]} riparato → commit ${c.id}`);
        return true;
      } catch (e) {
        this.council.say('engineer', 'errore', (e as Error).message);
        unrepaired((e as Error).message);
        return false;
      }
    }
    unrepaired(feedback);
    return false;
  }

  /** The Narrator's memory: every new being or thing becomes part of the world bible. */
  private recordInBible(m: Manifest): void {
    const bible = readBible(this.repo.working);
    if (!bible) return;
    const line = `${m.name} — ${m.description ?? ''}`.slice(0, 200);
    if (m.persona) bible.characters = [...(bible.characters ?? []), line].slice(-30);
    else bible.facts = [...(bible.facts ?? []), line].slice(-40);
    this.repo.write('world/bible.json', JSON.stringify(bible, null, 2) + '\n');
  }

  /**
   * Once per universe, the Arbiter reviews what the Council created before the two tables were kept
   * apart (ADR-0025): characters or things that break the fourth wall, and duplicates, are retired
   * (their files removed, the bible cleaned, plots dropped). The universe's history keeps them, recoverable.
   * The marker has a version: when the principles grow (legends that hint at the game, doubles of the
   * runes), universes already reviewed are reviewed again.
   */
  async reviewFourthWall(): Promise<string[]> {
    const marker = 'revisione|quarta-parete-2';
    if (this.rules().some((r) => r.key === marker)) return [];
    const generated = [...this.modules.values()].filter((m) => m.manifest.origin && m.manifest.origin !== 'esempio' && (m.manifest.kind === 'entity' || m.manifest.kind === 'item'));
    const oldBible = readBible(this.repo.working);
    const plots = readPlots(this.repo.working);
    const words = wordsOf(this.repo.working);
    const brokenPlots = plots.filter((p) => metaBreak(plotText(p), words));
    // Nothing created yet (a universe just born from the seed): nothing to review.
    if (!generated.length && !brokenPlots.length && !(oldBible && bibleBreaks(oldBible, words).length)) return [];
    const retire = new Set<string>();
    const seen = new Map<string, string>();
    // The first of a kind (the shortest id: "-2", "-3" came later) is the one that stays.
    generated.sort((x, y) => x.manifest.id.length - y.manifest.id.length || x.manifest.id.localeCompare(y.manifest.id));
    for (const m of generated) {
      const man = m.manifest;
      if (metaBreak(`${man.name} ${man.description ?? ''} ${man.persona ?? ''} ${man.lore ?? ''}`)) retire.add(man.id);
      const key = normName(man.name);
      if (seen.has(key)) retire.add(man.id);
      else seen.set(key, man.id);
    }
    // The Arbiter sees subtler breaks the words miss (offline models answer nothing).
    if (generated.length && this.ai.name !== 'offline') {
      try {
        const r = await this.council.ask<{ withdraw?: string[]; reason?: string }>(
          'arbiter',
          'review.fourthwall',
          `Review these modules created by the Council. Retire those that break the fourth wall (references to code, simulation, unstable or fake reality, worlds that repeat, abstract roles like keepers of reality, censors, archivists of the world, measurers of anomalies; also dressed up as legends: whoever always comes back to the square, whoever watches every wanderer, borders nobody crosses), those that duplicate the runes (other glowing symbols in the ground) and the doubles. Keep everything that is a real person or thing of the world.\n${generated.map((m) => `- ${m.manifest.id} «${m.manifest.name}»: ${(m.manifest.description ?? '').slice(0, 140)} ${(m.manifest.persona ?? '').slice(0, 160)}`).join('\n')}`,
          { type: 'OBJECT', properties: { withdraw: { type: 'ARRAY', items: { type: 'STRING' } }, reason: { type: 'STRING' } }, required: ['withdraw'] },
          { data: { ids: generated.map((m) => m.manifest.id) }, temperature: 0.2 },
        );
        for (const id of r.withdraw ?? []) if (this.modules.get(id)?.manifest.origin && this.modules.get(id)?.manifest.origin !== 'esempio') retire.add(id);
      } catch {
        /* the words are enough */
      }
    }
    const names: string[] = [];
    for (const id of retire) {
      const m = this.modules.get(id);
      if (!m) continue;
      names.push(m.manifest.name);
      for (const p of Object.keys(this.repo.working)) if (p.startsWith(m.dir)) this.repo.write(p, null);
    }
    if (oldBible) {
      const gone = new Set(names.map(normName));
      const bible = cleanBible(oldBible, words);
      bible.characters = bible.characters.filter((l) => !gone.has(normName(l.split(' — ')[0])));
      bible.facts = bible.facts.filter((l) => !gone.has(normName(l.split(' — ')[0])));
      this.repo.write('world/bible.json', JSON.stringify(bible, null, 2) + '\n');
    }
    // Plots that hint at the game, or give the runes a life of their own, are dropped.
    if (brokenPlots.length) {
      this.repo.write(PLOTS_FILE, writePlots(plots.filter((p) => !brokenPlots.includes(p))));
      names.push(...brokenPlots.map((p) => `trama «${p.title}»`));
    }
    this.recordRule({ key: marker, text: 'revisione della quarta parete', possible: true, story: names.length ? `ritirati: ${names.join(', ')}` : 'niente da ritirare' }, false);
    this.applyFiles({ ...this.repo.working });
    this.repo.commit(names.length ? `l'Arbitro ritira ${names.length} moduli fuori dal mondo: ${[...new Set(names)].join(', ')}` : 'revisione della quarta parete', 'agent');
    if (names.length) this.council.say('arbiter', 'approva', `quarta parete: ritirati ${names.length} moduli (${[...new Set(names)].join(', ')})`, undefined, 'review.fourthwall');
    return names;
  }

  /** Asks the in-world agent for a new module (console → Agente). */
  async askAgent(prompt: string): Promise<{ ok: boolean; id?: string; summary: string }> {
    return this.forgeModule(prompt, 'agente');
  }

  /**
   * Real drafts to test layout programs on: one forest-ish, one open, one with water on land (T26d: with the biomes a
   * fixed place can be all sea). Deterministic: the first place that fits each, from the old three outwards; a role no
   * place fits keeps its old place. Made once per state of the files.
   */
  sampleDrafts(): string[][] {
    if (this.trialDrafts?.files === this.files) return this.trialDrafts.drafts;
    const share = (d: string, test: (t: TerrainDef | undefined) => boolean) => [...d].filter((c) => test(this.palette[c])).length / d.length;
    // In a void world (T450), pick real drafts: a station (0,0), an asteroid (dust/rock/ice + void), and a planet surface (when planets exist) or a station edge.
    if (this.config.nature.geography === 'void') {
      const station = this.genDraft(0, 0);
      let asteroid: string | undefined;
      let edge: string | undefined;
      for (let cy = -12; cy <= 12 && (!asteroid || !edge); cy += 2) {
        for (let cx = -12; cx <= 12 && (!asteroid || !edge); cx += 2) {
          const d = this.genDraft(cx, cy);
          if (!d.includes(VOID_CODE)) continue;
          if (!asteroid && (d.includes('s') || d.includes('n')) && share(d, (t) => !!t && !isVoid(t)) >= 0.15) asteroid = d;
          if (!edge && d.includes('p') && share(d, (t) => !!t && !t.solid && !isVoid(t)) >= 0.2) edge = d;
        }
      }
      let surface: string | undefined;
      if (this.planets().length) {
        const px = planetPlace(1, this.config.chunkSize);
        for (const [dx, dy] of [[0, 0], [2, -2], [-3, 2], [4, 3]]) {
          const d = this.genDraft(px + dx, dy);
          if (share(d, (t) => !!t && !t.solid && !isVoid(t)) >= 0.4) {
            surface = d;
            break;
          }
        }
      }
      const drafts = [station, asteroid ?? edge ?? station, surface ?? edge ?? station].map((d) => this.rows(d));
      this.trialDrafts = { files: this.files, drafts };
      return drafts;
    }
    const old: Array<[number, number]> = [[3, -7], [-11, 4], [20, 13]];
    const near: Array<[number, number]> = [];
    for (let cy = -8; cy <= 8; cy += 2) for (let cx = -8; cx <= 8; cx += 2) near.push([cx, cy]);
    near.sort((a, b) => Math.hypot(...a) - Math.hypot(...b) || a[1] - b[1] || a[0] - b[0]);
    const roles: Array<(d: string) => boolean> = [
      (d) => share(d, (t) => t?.layer === 'vegetation') >= 0.25 && share(d, (t) => t?.layer === 'liquid') <= 0.2,
      (d) => share(d, (t) => !!t && !t.solid) >= 0.8,
      (d) => { const w = share(d, (t) => t?.layer === 'liquid'); return w >= 0.15 && w <= 0.5 && share(d, (t) => !!t && !t.solid) >= 0.4; },
    ];
    const picked: Array<string | undefined> = [undefined, undefined, undefined];
    const used = new Set<string>();
    for (const [cx, cy] of [...old, ...near]) {
      if (picked.every(Boolean)) break;
      const d = this.genDraft(cx, cy);
      const role = roles.findIndex((fits, i) => !picked[i] && fits(d));
      if (role < 0 || used.has(`${cx},${cy}`)) continue;
      picked[role] = d;
      used.add(`${cx},${cy}`);
    }
    const drafts = picked.map((d, i) => this.rows(d ?? this.genDraft(...old[i])));
    this.trialDrafts = { files: this.files, drafts };
    return drafts;
  }

  /** The Council generates a whole new universe from a theme. Constants (carpet, movement, physics, needs, runes) stay. */
  async runGenesis(theme: string, onProgress?: (step: string) => void, game?: Partial<GameSetup>): Promise<boolean> {
    this.generationHeld = true;
    const backup = { ...this.repo.working };
    const keptGame = this.game;
    const keptNature = this.worldNature;
    try {
      // The game is chosen once, for a universe that was never generated (ADR-0053).
      // The cards came before (T295): the Genesis closes the choice (a commit of its own, before the game is chosen), and its agents know what came.
      this.closeCardChoice('comincia la Genesi');
      if (game && this.needsGenesis()) this.chooseGame(game);
      // The world is born again with the nature of its theme (T437, ADR-0224): fixed from here.
      this.chooseNature(theme);
      const customTheme = themeOfText(theme) === undefined;
      onProgress?.('Il Concilio si riunisce');
      const plan = await planGenesis(
        this.council,
        theme,
        this.repo.working,
        (id, def, palette, strata) => [...this.climateErrors(id, def.program, palette), ...this.validator.validateEnvironment(id, def, palette, this.sampleDrafts(), strata ?? this.strata)],
        this.broughtForGenesis(),
        this.config.nature.geography,
        this.config.nature.oxygen,
        this.config.nature.relief === 'true',
        climatesOf(this.config.nature),
        { customTheme, planets: this.planets() },
      );
      if (customTheme && plan.naturePatch && Object.keys(plan.naturePatch).length) {
        const nextNature = repairNature({ ...this.config.nature, ...plan.naturePatch });
        this.worldNature = nextNature;
        this.config = { ...this.config, nature: nextNature };
        this.trialDrafts = undefined;
        let rawCfg: Record<string, unknown> = {};
        try {
          rawCfg = internalFields('config', JSON.parse(this.repo.working['universe.json'] ?? '{}'));
        } catch {
          rawCfg = {};
        }
        this.writeCommanded('universe.json', JSON.stringify({ ...rawCfg, nature: nextNature }, null, 2) + '\n');
      }
      for (const [p, src] of Object.entries(plan.files)) this.repo.write(p, src);
      this.stampContent('genesis.layouts', 'cartographer', COMUNE);
      // Example content shipped on disk makes room for the generated world; a thing the wind rolls that the Cartographer gave a terrain
      // (`windborne`, the seed's tumbleweed, T553) stays, or it would never come into the new world. In a void world the seed's capsule
      // (`CAPSULE`, T448) stays as well so `dockCapsules` can dock it at every station landing and planet spaceport (T450).
      const rolled = rolledBy(plan.files['modules/world.terrain/manifest.json']);
      const keepCapsule = this.config.nature.geography === 'void';
      for (const m of this.modules.values()) {
        if (m.manifest.origin !== 'esempio' || rolled.has(m.manifest.id) || (keepCapsule && m.manifest.id === CAPSULE)) continue;
        for (const p of Object.keys(this.repo.working)) if (p.startsWith(m.dir)) this.repo.write(p, null);
      }
      this.applyFiles({ ...this.repo.working });
      this.consumed.clear();
      this.savedContainers.clear();
      for (const m of this.rari.values()) m.clear();
      this.blocks.clear();
      this.blockAnchors.clear();
      // What lay on the furniture of the world of before goes with it (T291), and what was moved in it (T292).
      for (const id of this.ecs.query('placed')) this.ecs.destroy(id);
      for (const id of this.ecs.query('origin')) if (this.moved.has(this.ecs.get(id, 'origin').key)) this.ecs.destroy(id);
      this.moved.clear();
      // And its vehicles (T439).
      for (const id of this.ecs.query('vehicle')) this.ecs.destroy(id);
      this.waitingVehicles = [];
      this.berths.clear();
      this.repo.write('world/state.json', null);
      for (const p of Object.keys(this.repo.working)) if (p.startsWith(PLAYERS_DIR)) this.repo.write(p, null);
      this.wanted.clear();
      onProgress?.('Il Narratore scrive gli oggetti comuni del mondo');
      if (!(await this.growContent('genesi', 30, true))) {
        // Without a pack the world would be empty: keep the example one.
        for (const [p, src] of Object.entries(backup)) if (p.startsWith('modules/items.base/')) this.repo.write(p, src);
        this.applyFiles({ ...this.repo.working });
      }
      this.packsUsed = 0;
      onProgress?.('Il Cartografo disegna la geografia del mondo');
      await this.drawGenesisAtlas();
      onProgress?.('Il Cartografo pesa le regioni e le terre comuni');
      await this.drawGenesisDistributions();
      let done = 0;
      const queue = [...plan.cast];
      const worker = async () => {
        for (let next = queue.shift(); next; next = queue.shift()) {
          onProgress?.(`La Fucina crea: ${next.request}`);
          await this.forgeModule(next.request, 'genesi', next.type);
          done++;
        }
      };
      await Promise.all([worker(), worker()]);
      // The massing of the universe's quarters (T594, M4): the Architect's, beside the seed's of its setting.
      onProgress?.('L’Architetto disegna la massa dei quartieri');
      await this.genesisMassing();
      const path = 'modules/core.player/manifest.json';
      const man = JSON.parse(this.repo.working[path]);
      man.appearance = { glyph: '@', color: '#ffffff', look: plan.wandererPrompt };
      this.repo.write(path, JSON.stringify(man, null, 2) + '\n');
      this.applyFiles({ ...this.repo.working });
      this.clearChunks();
      const title = readBible(this.repo.working)?.title ?? 'nuovo universo';
      const c = this.commitContent(`genesi: ${title}`, 'genesis.cast', 'narrator', COMUNE);
      this.council.say('kernel', 'approva', `Genesi completata: «${title}», ${done} moduli, ${this.content.items.size} oggetti, ${Object.keys(this.content.layouts).length} ambienti, commit ${c.id}.`);
      this.bus.emit('genesis:done', { title });
      return true;
    } catch (e) {
      this.council.say('kernel', 'errore', `Genesi fallita: ${(e as Error).message}`);
      this.noteShortfall({ request: 'la Genesi', agent: (e as { agent?: string }).agent ?? 'kernel', task: 'genesis', outcome: 'error', reason: (e as Error).message });
      this.game = keptGame;
      this.worldNature = keptNature;
      this.repo.restore();
      this.applyFiles({ ...this.repo.working });
      return false;
    } finally {
      this.generationHeld = false;
    }
  }

  // --- Versioning ------------------------------------------------------------------------------

  /** Returns the player's inscribed runes to the hand and restores the last valid commit. */
  /** Containers opened in earlier sessions, by stable origin: they keep what was left in them. */
  private savedContainers = new Map<string, { inv: Inventory; filled: boolean }>();
  private lastState = '';
  /** The lasting stores of the modules (T245a, ADR-0138): `world/stores/`, saved with the game. */
  readonly stores = new ModuleStores();
  /** The module whose Lua runs now: whose store `world.store_get/set` reach. */
  private luaModule: string | undefined;
  /** Files the player wrote that are not a valid state (T262, ADR-0137): in the working files, never in a commit. */
  private unsaved = new Set<string>();

  /**
   * The state of play is part of the universe too (`world/state.json`): what the wanderer carries,
   * what was taken from the world, what is left in chests. Saved only while the universe is valid.
   */
  saveState(): boolean {
    // A fault invalidates code, not the data of the game (T262, ADR-0137): what is broken is withheld from every commit
    // (`unsaved`), the rest is saved. Only a universe that is not this world's (its configuration, another kernel) saves nothing.
    if (this.generationHeld || this.mirror || this.foreignUniverse()) return false;
    const containers: Record<string, { inv: Inventory; filled: boolean }> = Object.fromEntries(this.savedContainers);
    for (const id of this.ecs.query('container', 'origin')) {
      const c: Container = this.ecs.get(id, 'container');
      if (c.filled) containers[this.ecs.get(id, 'origin').key] = { inv: c.inv, filled: true };
    }
    const placed = this.placedToSave();
    const moved = this.movedToSave();
    const vehicles = this.vehiclesToSave();
    const wrecks = this.wrecksToSave();
    const state = {
      consumed: [...this.consumed].slice(-5000),
      containers,
      forms: this.formsToSave(),
      rares: Object.fromEntries([...this.rari].map(([t, m]) => [t, Object.fromEntries(m)])),
      ...(this.blocks.size ? { blocks: this.blocksToSave() } : {}),
      time: Math.round(this.time),
      ...(placed.length ? { placed } : {}),
      ...(moved.length ? { moved } : {}),
      ...(vehicles.length ? { vehicles } : {}),
      ...(wrecks.length ? { wrecks } : {}),
    };
    // Each wanderer in their own file (T34); the world's state no longer carries one.
    const players = Object.fromEntries([...this.wanderersById.values()].map((w) => [playerFile(w.id), this.as(w.id, () => this.wandererState(w))]));
    // A request that ended badly commits nothing of its own: the save carries it (`beforeCommit`), even if nothing else moved.
    const json = JSON.stringify([state, players, this.shortfalls.version]);
    const stores = this.stores.takeChanged();
    // The ventures (T245d): the kernel's own file, written with the game when something moved.
    const ventures = this.npc.venturesToSave();
    if (ventures !== undefined && ventures !== this.repo.working[VENTURES_FILE]) stores[VENTURES_FILE] = ventures;
    if (json === this.lastState && !Object.keys(stores).length) return false;
    this.lastState = json;
    const written: FileMap = { ...stores };
    for (const [p, v] of Object.entries(stores)) this.repo.write(p, v);
    // What this kernel does not know of a file it saves stays in it (T245a): a kernel of tomorrow wrote it, a kernel of today keeps it.
    const kept = (p: string, v: object, known: ReadonlySet<string>) => ({ ...unknownFields(this.repo.working[p], known), ...v });
    for (const [p, v] of Object.entries({ 'world/state.json': kept('world/state.json', state, STATE_FIELDS), ...Object.fromEntries(Object.entries(players).map(([q, w]) => [q, kept(q, w, WANDERER_FIELDS)])) })) {
      this.repo.write(p, JSON.stringify(v, null, 1) + '\n');
      written[p] = this.repo.working[p]!;
    }
    this.files = { ...this.files, ...written };
    this.repo.commit('salvataggio della partita', 'player');
    return true;
  }

  /**
   * Why nothing reaches the universe's repository now (T312, ADR-0156), or undefined: the fault `universe:kernel` is open. Commits, plans,
   * branches, merges and rollbacks on the disk wait for it to close (`Repo.readOnly`, `SealedChunks`), and the Council calls only the local
   * models. A mirror is never read-only: its repository is in memory, and the one it mirrors decides.
   */
  readOnly(): string | undefined {
    if (this.mirror) return undefined;
    return this.faults.get('universe:kernel')?.message;
  }

  /**
   * Why the Council does nothing by itself now (T656), in a sentence for the console of who hosts the world, or undefined if nothing holds it: the
   * first gate of the read-only universe, the local models (and, over a world not theirs, the places that stay drafts), the master's pace, the
   * Genesis or a regeneration under way, the commons without a payer, the budget that stopped the Cartographer, the Sculptor's own block. Only
   * what the world does by itself: a wanderer's request may still pay its way. A mirror decides nothing.
   */
  councilHeld(): string | undefined {
    if (this.mirror) return undefined;
    const sealed = this.readOnly();
    if (sealed) return `l'universo si legge soltanto (${sealed}): il Concilio usa i modelli locali e niente arriva al repository`;
    if (this.ai.name === 'offline')
      return this.localModelsAbroad() ? 'i modelli sono locali: i luoghi nuovi li compone il kernel dalla libreria, lo Scultore e il Musicista non scrivono' : 'i modelli sono locali: lo Scultore e il Musicista non scrivono';
    if (this.paceHeld()) return 'il master ha fermato il ritmo del mondo: niente luoghi nuovi, nessuna chiamata da sé';
    if (this.generationHeld) return 'la Genesi o una rigenerazione è in corso: la generazione del mondo aspetta';
    if (!this.hasCredits(COMUNE)) return 'nessuno dei collegati ha crediti: ciò che il mondo chiede da sé va ai modelli locali';
    if (this.budgetHeld()) return 'il budget ha fermato il Cartografo: i luoghi nuovi aspettano';
    const sculptor = this.sculpting.blocked();
    return sculptor ? `lo Scultore è fermo: ${sculptor}` : undefined;
  }

  /**
   * The models are the local ones over a world that is not theirs (T433): `?offline` (or no key) on a universe the Council made, whose bible
   * is not the one the local models write (`AiModels.world`, Valmora's). Then a place without a plan stays a draft and a character without an
   * individual stays its archetype: nothing of Valmora is planned, shown or saved in that world. A mirror decides nothing.
   */
  localModelsAbroad(): boolean {
    if (this.mirror) return false;
    const world = this.ai.world;
    if (world === undefined) return false;
    const title = readBible(this.files)?.title;
    return typeof title === 'string' && title.trim() !== '' && title.trim() !== world;
  }

  /** universe.json unreadable or of another kernel (T260): the world running is not the universe's, nothing of it is saved. */
  private foreignUniverse(): boolean {
    return this.faults.has('universe:config') || this.faults.has('universe:kernel');
  }

  /** What is saved of the wanderer acting now. */
  private wandererState(w: Wanderer): WandererState {
    const at = this.placeToSave();
    const entry = this.wanderersById.get(w.id);
    return {
      ...(w.name !== WANDERER_NAME ? { name: w.name } : {}),
      ...(entry?.profilo ? { profile: entry.profilo } : {}),
      pos: at,
      inventory: this.inventory(),
      needs: this.needs() as unknown as Record<string, number>,
      hand: this.phrase(),
      states: this.states(),
      slots: this.slots(),
      ...(w.id === SOLO ? { transcended: this.exitedOnce } : {}),
      ...(entry?.anonymous ? { anonymous: true } : {}),
    };
  }

  /** Gives the wanderer acting now what was saved of them. */
  private applyWandererState(v: WandererState): void {
    if (Number.isFinite(v.pos?.x) && Number.isFinite(v.pos?.y)) {
      const c = this.carpet();
      const p = this.wandererPos();
      if (c && p) Object.assign(c, { ox: v.pos!.x - p.x, oy: v.pos!.y - p.y });
    }
    if (v.inventory?.slots) {
      this.ecs.set(this.wandererEntity, 'inventory', v.inventory);
      this.keepCarried();
      // What was worn (T290) only where it still holds: a thing gone from the world, a slot written by hand.
      keepWornMarks(v.inventory, (item) => this.wornZone(item));
    }
    if (v.needs) Object.assign(this.needs() ?? {}, v.needs, { dead: false });
    if (v.hand?.tokens) Object.assign(this.phrase(), v.hand);
    if (v.states) this.ecs.set(this.wandererEntity, 'states', internalComponent('states', Object.fromEntries(Object.entries(v.states).filter(([, x]) => x && typeof x === 'object'))));
    if (v.slots && typeof v.slots === 'object') this.ecs.set(this.wandererEntity, 'slots', v.slots);
    // What the mechanics derive from the slots (defence, states) is rebuilt by their own on_slot.
    for (const p of this.uiPanels()) {
      const filled = Object.entries(this.slots()[p.panel.id] ?? {}).find(([, x]) => x);
      if (filled) this.slotChanged(p.module, p.panel.id, filled[0], filled[1]!.item);
    }
  }

  // --- The graph of the world (ADR-0045) -------------------------------------------------------

  /** The graph of the universe as it is now: built from the files and the places known, rebuilt when they change. */
  graph(): WorldGraph {
    const c = this.graphCache;
    if (c && c.files === this.files && c.chunks === this.graphChunksVersion) return c.graph;
    const graph = buildGraph(this.files, [...this.graphChunks.values()], (t) => this.npc.speciesOf(t));
    this.graphCache = { files: this.files, chunks: this.graphChunksVersion, graph };
    return graph;
  }

  /** Puts the graph in the working files when what it is made of changed (the commit carries it). */
  private writeGraph(): void {
    if (!this.repo) return;
    const files = this.repo.working;
    const chunks = [...this.graphChunks.values()];
    if (readGraph(files)?.graph.hash === graphHash(files, mergeChunks(files, chunks))) return;
    this.repo.write(GRAPH_FILE, buildGraph(files, chunks, (t) => this.npc.speciesOf(t)).toJson());
    this.files = { ...this.files, [GRAPH_FILE]: this.repo.working[GRAPH_FILE]! };
  }

  /** The places planned in earlier sessions that the graph does not have yet (from the universe's maps). */
  private async seedGraphChunks(): Promise<void> {
    const maps = (await this.repo.backend?.listMaps?.().catch(() => [])) ?? [];
    if (!maps.length) return;
    const prefix = this.recordKey({ cx: 0, cy: 0, key: '' } as Chunk).replace(/[:,]/g, '_');
    const known = new Set(chunksOf(readGraph(this.files)).map((p) => `${p.cx},${p.cy}`));
    for (const m of maps) {
      if (!m.file.startsWith(prefix)) continue;
      const [cx, cy] = m.file.slice(prefix.length).split('_').map(Number);
      const key = `${cx},${cy}`;
      if (!Number.isFinite(cx) || !Number.isFinite(cy) || known.has(key) || this.graphChunks.has(key)) continue;
      this.graphChunks.set(key, { cx, cy, nome: m.name, ambiente: m.layout ? internalName('ambienti', m.layout) : undefined });
      this.graphChunksVersion++;
    }
  }

  /** universe.json says the kernel that writes it (T260): a compatible universe takes this kernel's version at its next commit. */
  private stampKernel(): void {
    if (!this.repo || this.faults.has('universe:kernel')) return;
    const stamped = stampKernel(this.repo.working['universe.json']);
    if (stamped === undefined) return;
    this.repo.write('universe.json', stamped);
    this.files = { ...this.files, 'universe.json': stamped };
    this.config = { ...this.config, kernel: KERNEL_VERSION };
  }

  /** Puts the usage log in the working files when it changed (the next commit carries it). */
  private writeUsage(): void {
    if (this.usage.version === this.usageWritten || !this.repo) return;
    this.usageWritten = this.usage.version;
    this.repo.write(USAGE_FILE, this.usage.toJson());
    this.files = { ...this.files, [USAGE_FILE]: this.repo.working[USAGE_FILE]! };
  }

  /**
   * What the Council could not do goes in the working files when they do not say it already: by the text, because a rollback brings
   * the file back to what it was and the log, as the usage, stays as it is.
   */
  private writeShortfalls(): void {
    if (!this.repo || !this.shortfalls.list().length) return;
    const json = this.shortfalls.toJson();
    if (this.repo.working[SHORTFALLS_FILE] === json) return;
    this.repo.write(SHORTFALLS_FILE, json);
    this.files = { ...this.files, [SHORTFALLS_FILE]: json };
  }

  /**
   * One request of a wanderer or of the world that the Council could not satisfy (T238): nothing shows it, in the world or on a
   * client. `chi` is who asked: `as` never spans an await, so what comes after one passes it; without one, the world asked.
   */
  noteShortfall(n: Omit<ShortfallNote, 'who'> & { who?: string }): void {
    if (this.bench) return;
    const note = { ...n, who: n.who || COMUNE };
    if (this.mirror) this.onShortfall?.(note);
    else this.shortfalls.note(note);
  }

  /** The last thing the kernel threw out of an agent's task: an agent's own attempts end without saying why. */
  lastDiscard(agent: AgentId, task: string): string {
    return [...this.council.feed].reverse().find((e) => e.from === 'kernel' && e.kind === 'scarta' && e.to === agent && e.task === task)?.text ?? 'nessun tentativo valido';
  }

  /** Puts the cards' ledger in the working files when it changed (T36). */
  private writeCards(): void {
    if (this.cards.version === this.cardsWritten || !this.repo) return;
    this.cardsWritten = this.cards.version;
    this.repo.write(CARDS_FILE, this.cards.toJson());
    this.files = { ...this.files, [CARDS_FILE]: this.repo.working[CARDS_FILE]! };
  }

  // --- The cards (T36) -----------------------------------------------------------------------

  /** Stamps the content the working files bring against the last commit (cards.ts, stampFiles). */
  private stampContent(task: string, autore: string, chi?: string): void {
    const changed = stampFiles(this.repo.working, this.repo.head().files, (id) => this.sign(id, task, autore, chi), (signed) => this.priceCards(signed, task));
    if (!Object.keys(changed).length) return;
    for (const [p, src] of Object.entries(changed)) this.repo.write(p, src);
    this.files = { ...this.files, ...changed };
  }

  /**
   * A write the kernel or the master commands, which may wait for its commit: the next commit of the Council is not what brought it. Public
   * for the master's mirror (T452): what the server's Council committed on their branch was fenced there, and comes in as it is.
   */
  writeCommanded(path: string, content: string): void {
    this.commanded.set(path, content);
    this.repo.write(path, content);
  }

  /**
   * Before a commit of the Council (T130, ADR-0109): it changes only the world's content (`councilMayWrite`). What else the working
   * files have against the last commit goes back, whoever in the Council wrote it, unless the kernel or the master commanded it.
   * So `universe.json → ai`, budgets and providers, moves only on their command (`setAi`, the editor).
   */
  private fenceCouncil(): void {
    const { working } = this.repo;
    const head = this.repo.head().files;
    const refused = [...new Set([...Object.keys(working), ...Object.keys(head)])].filter((p) => working[p] !== head[p] && !councilMayWrite(p) && working[p] !== this.commanded.get(p));
    if (!refused.length) return;
    for (const p of refused) this.repo.write(p, head[p] ?? null);
    this.council?.say('kernel', 'scarta', `il Concilio non scrive qui: ${refused.slice(0, 4).join(', ')}${refused.length > 4 ? '…' : ''}`);
    this.applyFiles({ ...working });
  }

  /** A commit of generated content: what it brings becomes cards of whoever pays for the task. */
  private commitContent(message: string, task: string, autore: string, chi?: string): Commit {
    this.stampContent(task, autore, chi);
    return this.repo.commit(message, 'agent');
  }

  /** A place planned for the first time: its card, and one use of every card it holds (T36). */
  private cardChunk(ch: Chunk, plan: ChunkPlan, chi?: string): void {
    plan.card ??= this.priceCards([this.sign(chunkCardId(ch.cx, ch.cy), 'chunk.plan', 'cartographer', chi)], 'chunk.plan')[0];
    this.cards.addChunk(`${ch.cx}_${ch.cy}`, plan.place.name, plan.card);
    const ids = [`environment:${nodeSlug(plan.layout)}`];
    for (const o of plan.objects) ids.push(...this.entityCards(o.module));
    for (const n of plan.ground) {
      const d = this.content.byName(n);
      if (d) ids.push(...this.entityCards(d.id));
    }
    for (const s of plan.structures ?? []) ids.push(`model:${nodeSlug(this.structureModelFor(s.concept, s.size))}`);
    this.cards.use(this.withParts(ids), 'chunks', (id) => this.isCard(id));
  }

  /** The cards an entity in a place stands for: its module or item, and its model. */
  private entityCards(id: string): string[] {
    const m = this.modules.get(id)?.manifest;
    if (m) return [moduleCardId(m), ...(m.appearance?.model ? [`model:${nodeSlug(m.appearance.model)}`] : [])];
    const d = this.content.get(id);
    return d ? [`item:${nodeSlug(d.id)}`, ...(d.model ? [`model:${nodeSlug(d.model)}`] : [])] : [];
  }

  /**
   * Who wrote and who pays for a piece of content made now by a task, and whose card it is: the payer, or for
   * what the world pays one of the wanderers, drawn with the seed. `chi` overrides the task's payer. Where the master pays (T372,
   * ADR-0188, D54.1) the card is whoever pays, the master: payer and holder, and so the shares of the heritage; nothing of the campaign
   * lands in the players' collections before they meet it.
   */
  sign(cardId: string, task: string, autore: string, chi?: string): CardStamp {
    const pagante = this.billedTo(chi ?? payerOf(task, this.payerNow()));
    const all = [...new Set([...this.wanderers().map((w) => w.id), ...wanderersIn(this.files).map((w) => w.id)])];
    return { author: autore, payer: pagante, holder: cardHolderOf(cardId, pagante, all.length ? all : [SOLO], this.config?.seed ?? 0), ...(this.server ? { server: this.server } : {}) };
  }

  /** The cards a task has just signed take what the calls that made them cost, shared among them (T365, ADR-0195). */
  private priceCards(signed: CardStamp[], task: string): CardStamp[] {
    const each = this.cardCosts.take(task, signed.length);
    if (each !== undefined) for (const c of signed) c.usd = each;
    return signed;
  }

  /** A call to the models or a closed decision: in the ledger, charged, and waiting for the card it makes (T365). */
  private called(r: CallRecord): void {
    this.usage.record(r);
    this.billCall(r);
    this.cardCosts.note(r.task, callCost(r, r.day));
  }

  /**
   * The cards of `ids` and those of the parts of the world the models among them include (T472, ADR-0243): the models that include a part are
   * its uses, so a model used in a place, a plot or a prompt is a use of its parts too.
   */
  withParts(ids: Iterable<string>): string[] {
    const list = [...ids];
    if (this.partCardsOf?.files !== this.files) {
      const byModel = new Map<string, string[]>();
      for (const [part, users] of partsInUse(this.files)) {
        if (!isWorldPart(part, this.forms.info(part))) continue;
        for (const u of users) {
          const card = `model:${nodeSlug(u)}`;
          byModel.set(card, [...(byModel.get(card) ?? []), `model:${nodeSlug(part)}`]);
        }
      }
      this.partCardsOf = { files: this.files, byModel };
    }
    const byModel = this.partCardsOf.byModel;
    if (!byModel.size) return list;
    const out = new Set(list);
    for (const id of list) for (const p of byModel.get(id) ?? []) out.add(p);
    return [...out];
  }

  /** Whether an id (of the graph's kind) is a card of this universe. */
  isCard(id: string): boolean {
    if (id.startsWith('chunk:')) return this.cards.hasChunk(id.slice(6));
    if (this.cardIdsOf?.files !== this.files) this.cardIdsOf = { files: this.files, ids: new Set(allCards(this.files).map((c) => c.id)) };
    return this.cardIdsOf.ids.has(id);
  }

  /** Every card of the universe, with its uses; with an id, that wanderer's collection. */
  cardsOf(wanderer?: string): Card[] {
    const files = { ...this.files, [CARDS_FILE]: this.cards.toJson() };
    return wanderer === undefined ? allCards(files) : collectionOf(files, wanderer);
  }

  /** What a wanderer receives from this universe's cards as one who held them before a clone (T45c, ADR-0084). */
  received(wanderer = this.wanderer().id): Received[] {
    return receivedBy({ ...this.files, [CARDS_FILE]: this.cards.toJson() }, wanderer);
  }

  /** On leaving: the spending of this session goes into the universe even if nothing else changed. */
  saveUsage(): boolean {
    if (this.mirror) return false;
    // Broken code is withheld from the commit (T262): the ledger is saved anyway, unless the universe is not this world's.
    if ((this.usage.version === this.usageWritten && this.cards.version === this.cardsWritten) || this.foreignUniverse()) return false;
    this.repo.commit('consumi dei modelli', 'kernel');
    return true;
  }

  /** What was done to the models of entities in the world, by origin. */
  private formsToSave(): Record<string, string[]> {
    return Object.fromEntries([...this.savedForms].filter(([, d]) => d.length));
  }

  /** What lies on furniture (T291): enough to put it back where it was, turned as it was; the most recent if they are very many. */
  private placedToSave(): PlacedRecord[] {
    const out: PlacedRecord[] = [];
    const r4 = (v: number) => Math.round(v * 10000) / 10000;
    for (const id of this.ecs.query('placed', 'pickup', 'pos')) {
      const pk = this.ecs.get(id, 'pickup');
      const p = this.ecs.get(id, 'pos');
      const z = this.ecs.get(id, 'placed').z;
      const yaw = this.ecs.get(id, 'form')?.yaw ?? 0;
      if (typeof pk?.item !== 'string' || !(pk.count >= 1) || ![p.x, p.y, z, yaw].every(Number.isFinite)) continue;
      out.push({ item: pk.item, count: Math.floor(pk.count), x: r4(p.x), y: r4(p.y), z: r4(z), yaw: r4(yaw), ...(pk.inv ? { inv: pk.inv } : {}) });
    }
    return out.slice(-MAX_PLACED);
  }

  /**
   * Puts back what lay on furniture when the game was saved (T291). `world/state.json` is a file of the universe, which a master may
   * write by hand: whatever is not a known item at a finite place is left out, never thrown at the world.
   */
  private restorePlaced(list: unknown): void {
    if (!Array.isArray(list)) return;
    for (const r of list.slice(-MAX_PLACED)) {
      if (!r || typeof r !== 'object') continue;
      const { item, count, x, y, z, yaw, inv } = r as Record<string, unknown>;
      if (typeof item !== 'string' || !this.content.get(item)) continue;
      const at = [x, y, z].map((v) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e6 ? v : NaN));
      if (!at.every(Number.isFinite)) continue;
      const n = typeof count === 'number' && Number.isInteger(count) && count >= 1 ? Math.min(count, 999) : 1;
      const id = this.spawnItem(item, at[0], at[1], n);
      if (typeof yaw === 'number' && Number.isFinite(yaw)) this.ecs.get(id, 'form').yaw = yaw;
      this.ecs.set(id, 'placed', { z: at[2] });
      this.ecs.get(id, 'pos').z = at[2];
      const bag = readInventory(inv);
      if (bag) this.ecs.get(id, 'pickup').inv = bag;
    }
  }

  /** Restores what was saved: the same wanderer, the same world, after a restart. */
  loadState(): void {
    let st: any;
    try {
      // A state of the contract 0.3 (`consumati`, `rari`, `ora`) reads internal (T308a): the kernel ports it at boot anyway.
      st = internalFields('state', JSON.parse(this.files['world/state.json'] ?? 'null'));
    } catch {
      st = null;
    }
    // Each wanderer from their own file, `me` also from the wanderer of an older state of the world.
    for (const w of this.wanderersById.values()) {
      const v = readWandererState(this.files, w.id);
      if (!v) continue;
      if (v.name && w.id !== SOLO) w.name = String(v.name).slice(0, 40);
      if (v.profile && !this.mirror) this.setProfile(w.id, v.profile);
      this.as(w.id, () => this.applyWandererState(v));
      if (w.id === SOLO && v.transcended) this.exitedOnce = true;
    }
    if (!st) return;
    for (const k of st.consumed ?? []) this.consumed.add(String(k));
    for (const [k, c] of Object.entries(st.containers ?? {})) this.savedContainers.set(k, c as { inv: Inventory; filled: boolean });
    for (const [k, d] of Object.entries(st.forms ?? {})) if (Array.isArray(d)) this.savedForms.set(k, d.map(String));
    this.restorePlaced(st.placed);
    // After the containers and the forms: a thing moved comes back with what its origin keeps (T292).
    this.restoreMoved(st.moved);
    // The vehicles (T439): where they were, of no place.
    this.restoreVehicles(st.vehicles);
    // The wrecks (T444): where they lie, with what their containers keep.
    this.restoreWrecks(st.wrecks);
    // The important structures of before ADR-0092 are the Huge ones.
    for (const [z, c] of Object.entries(st.important ?? {})) if (typeof c === 'string') this.rari.get('huge')!.set(z, c);
    for (const t of RARE_SIZES) for (const [z, c] of Object.entries(st.rares?.[t] ?? {})) if (typeof c === 'string') this.rari.get(t)!.set(z, c);
    // The blocks of the Gargantuan structures (T370): what the plans of their places say wins, when they are applied.
    for (const b of readBlocks(st.blocks)) if (!this.blocks.has(blockKey(b))) this.blocks.set(blockKey(b), b);
    if (Number.isFinite(st.time)) this.time = st.time;
    this.lastState = JSON.stringify(st);
  }

  /**
   * A player's rollback in a multiplayer game (T37): the runes they wrote come back to their phrase, and with them
   * goes whatever those lines were doing; the repository, and everyone else's world, stay as they are.
   */
  private takeBackRunes(): void {
    const me = this.wanderer().id;
    const hand = this.phrase();
    let n = 0;
    for (const { id, rune } of this.runeList()) {
      if (rune.source !== 'player' || rune.by !== me) continue;
      if (this.give(`rune:${rune.token}`, 1)) hand.tokens.push(rune.token);
      this.ecs.destroy(id);
      n++;
    }
    this.runesDirty = true;
    this.message(n ? 'Le rune che avevi inciso tornano a te.' : 'Non hai inciso niente da riprendere.', n ? 'good' : 'info');
  }

  /** Back to a commit of an earlier session: only the universe repository on disk has its files. */
  async rollbackPast(commitId: string): Promise<boolean> {
    if (this.readOnly() !== undefined) {
      this.message('Questo universo si legge soltanto: non torna a un commit di prima.', 'warn');
      return false;
    }
    const files = await this.repo.backend?.checkout(commitId).catch(() => null);
    if (!files) return false;
    for (const [p, v] of Object.entries(files)) this.repo.write(p, v);
    for (const p of Object.keys(this.repo.working)) if (!(p in files)) this.repo.write(p, null);
    this.unsaved.clear();
    this.applyFiles({ ...this.repo.working }, { reset: true });
    // The disk already has the commit ("ritorno a …"): here only the session snapshot.
    const backend = this.repo.backend;
    this.repo.backend = undefined;
    this.repo.commit(`ritorno a ${commitId}`, 'kernel');
    this.repo.backend = backend;
    this.message(`Il mondo torna a ${commitId}`, 'good');
    return true;
  }

  rollback(commitId?: string): void {
    // In a multiplayer game the repository goes back only for the master (T37); a player takes back what they wrote.
    if (!this.isMaster()) return this.takeBackRunes();
    if (commitId && !this.repo.find(commitId)) {
      void this.rollbackPast(commitId);
      return;
    }
    const me = this.wanderer().id;
    for (const { id, rune } of this.runeList()) {
      if (rune.source !== 'player') continue;
      // Every rune goes back to whoever wrote it.
      this.as(rune.by ?? me, () => {
        if (this.give(`rune:${rune.token}`, 1)) this.phrase().tokens.push(rune.token);
      });
      this.ecs.destroy(id);
    }
    const files = commitId ? this.repo.checkout(commitId) : this.repo.restore();
    this.unsaved.clear();
    this.faults.clearAll();
    this.applyFiles(files, { reset: true });
    const head = this.repo.head();
    this.log('kernel', `rollback a ${head.id} (${head.message})`);
    this.bus.emit('rollback', { commit: head });
    this.message(`Il mondo torna a «${head.message}» (${head.id})`, 'good');
  }

  /** Writes a file from the editor. Valid code is hot reloaded and committed; invalid code is the player's right. */
  saveFile(path: string, content: string, force = false): { errors: string[]; committed: boolean; written: boolean } {
    const errors = this.validator.validateFile(path, content);
    if (errors.length && !force) return { errors, committed: false, written: false };
    this.writeCommanded(path, content);
    this.applyFiles({ ...this.repo.working });
    const broken = this.faults.list().some((f) => f.key.startsWith('manifest:') || f.key.endsWith(':load') || f.key === 'universe:config' || f.key === 'universe:kernel');
    let committed = false;
    if (!errors.length && !broken) {
      this.unsaved.delete(path);
      const c = this.repo.commit(`modifica ${path}`, 'player');
      this.log('repo', `commit ${c.id}: ${c.message}`);
      committed = true;
    } else {
      this.unsaved.add(path);
      this.log('repo', `${path} scritto senza commit: l'universo è in uno stato non valido`);
    }
    return { errors, committed, written: true };
  }

  /**
   * The master's branch published (T42b): its files, validated, go into the world at once and become one commit of
   * the main line. A world they would break (a manifest, a module that does not load) is put back as it was.
   */
  publish(changes: Record<string, string | null>, message: string): { ok: boolean; motivo?: string; commit?: Commit } {
    const paths = Object.keys(changes);
    if (!paths.length) return { ok: false, motivo: 'niente da pubblicare' };
    for (const p of paths) {
      const v = changes[p];
      const errors = v === null ? [] : this.validator.validateFile(p, v);
      if (errors.length) return { ok: false, motivo: `${p}: ${errors.join(' · ')}` };
    }
    const before = Object.fromEntries(paths.map((p) => [p, this.repo.working[p] ?? null]));
    for (const p of paths) this.repo.write(p, changes[p]);
    this.applyFiles({ ...this.repo.working });
    const broken = this.faults.list().find((f) => f.key.startsWith('manifest:') || f.key.endsWith(':load') || f.key === 'universe:config' || f.key === 'universe:kernel');
    if (broken) {
      for (const p of paths) this.repo.write(p, before[p]);
      this.applyFiles({ ...this.repo.working });
      return { ok: false, motivo: `il mondo si romperebbe: ${broken.message}` };
    }
    for (const p of paths) this.unsaved.delete(p);
    const commit = this.repo.commit(message, 'player');
    this.log('repo', `commit ${commit.id}: ${message}`);
    return { ok: true, commit };
  }

  /**
   * A kernel on the master's branch (T42e): `files` are this world's with the branch on top. The same models (and their
   * budget), the calls in this kernel's ledger, the Council's words in this feed; nothing generated, saved or ticking of
   * its own (a mirror), the one acting is `wanderer`. What a request to the Council commits there is the branch's.
   */
  async branchKernel(files: FileMap, wanderer: string): Promise<Kernel> {
    const decisions = this.council.decisions === this.council.localAiModels ? undefined : this.council.decisions;
    const k = await Kernel.boot({ files, store: memoryStore(), ai: this.ai, decisions, wasmUri: this.wasmUri, mirror: true, server: this.server });
    k.branchOf = this;
    this.ai.onCall = (r) => this.called(r);
    if (decisions) decisions.onCall = (r) => this.called(r);
    // What the branch commits is made by calls counted here: its cards take their dollars from this world's (T365).
    k.cardCosts = this.cardCosts;
    k.bus.on('council', (e: FeedEntry) => this.council.say(e.from, e.kind, e.text, e.to, e.task));
    const body = k.addWanderer(wanderer);
    if (body !== undefined) k.wandererEntity = body;
    k.council.payer = (task) => payerOf(task, wanderer);
    k.council.hasCredits = (chi) => this.hasCredits(chi);
    k.council.rationed = (task) => this.rationed(task);
    k.council.thinking = () => this.config.ai.thinking;
    k.onShortfall = (n) => this.noteShortfall(n);
    return k;
  }

  /**
   * Dev only: the kernel's seed changed on disk (Vite HMR). The universe takes the new versions of the
   * files it never changed itself (same merge as at boot); its own creations stay.
   */
  syncFromDisk(seed: FileMap): void {
    const up = upgradeFromSeed({ ...this.repo.working }, seed);
    if (!up.updated.length) return;
    for (const [p, v] of Object.entries(up.changes)) this.repo.write(p, v);
    this.applyFiles({ ...this.repo.working });
    const c = this.repo.commit(`aggiornamento dal kernel: ${up.updated.join(', ')}`, 'dev');
    this.log('dev', `seme aggiornato (${up.updated.length} file) → commit ${c.id}`);
  }

  feed(): FeedEntry[] {
    return this.council.feed;
  }

  // --- Tick ------------------------------------------------------------------------------------

  tick(dt: number): void {
    // Dead: the world waits for the choice (continue or start again).
    if (this.dead) return;
    if (this.mirror) return this.mirrorTick(dt);
    this.time += dt;
    this.usage.played += dt;
    for (const w of this.wanderersById.keys()) this.as(w, () => this.paceTick());
    this.tickCount++;
    this.luaCalls.clear();
    if (this.campusVersion !== this.forms.version) this.placeCampus();
    this.archive.tick(dt);
    // Who works in the Council's log sits at their console in the Direction (T46c); looked at once a second.
    if (this.tickCount % 60 === 0) this.archive.consoles(this.working());
    if (!this.corona.isInterior(this.wandererPos().x)) this.lastWorld = { ...this.wandererCarpet() };
    if (this.zone === 'corona') this.archive.meet(this.wandererPos().x, this.wandererPos().y);
    this.npc.tick();
    if (this.repo.backend && this.tickCount % (60 * 120) === 0) this.saveState();
    // Transcended: nothing is lost any more (needs stay full, no death).
    if (this.exitedOnce) {
      const n = this.needs();
      if (n) Object.assign(n, { hunger: 100, thirst: 100, energy: 100, health: 100, ...(typeof n.oxygen === 'number' ? { oxygen: FULL_OXYGEN } : {}) });
    }
    if (this.tickCount % 10 === 0) {
      this.councilStock();
      for (const w of this.wanderersById.keys())
        this.as(w, () => {
          this.syncPhrase();
          this.statesTick();
          const n = this.needs();
          if (n && !Number.isFinite(n.mana)) n.mana = 60;
        });
    }
    this.updateChunks();
    // The furniture of the interiors (T514): its things where the buildings' forms have it, before the solids are made.
    this.syncFitted();
    this.waterTick();
    // Cellular automata (T482): deterministic step on the loaded window; stopped when `pace` is `hold`.
    this.automata.tick(this.paceHeld());
    this.pumpDevelopment();
    if (this.time - this.lastSculptPump > 2) {
      this.lastSculptPump = this.time;
      this.sculpting.pump();
      this.composing.pump();
      this.furnishing.pump();
    }
    // The vehicles (T439) before the solids: they move, and who stands on them with them.
    this.vehicleTick(dt);
    this.wreckTick(dt);
    // What the wind carries (T551): the few things it rolls, nearest the wanderers.
    this.driftTick(dt);
    const helmsmen = this.helmsmen();
    // Who is carried (T511) does not walk either: what carries them takes them.
    const riders = this.carriedWanderers();
    this.rebuildSolids();
    for (const w of this.wanderersById.keys()) this.as(w, () => (this.wandererComp().load = totalWeight(this.inventory(), this.itemSpec) / this.carryCapacity()));
    this.syncRunes();
    this.automata.beginTick();
    this.sandbox.tickBegin();
    this.runRunes();
    // Each system measured (T27a): how long it takes, how many entities it touches.
    this.touching = new Set();
    for (const s of this.systems) {
      this.touching.clear();
      const t0 = performance.now();
      this.runningSystem = s.manifest.id;
      // Who holds a helm does not walk (T439): their keys steer the vehicle.
      if (PER_WANDERER.has(s.manifest.id)) for (const w of this.wanderersById.keys()) !this.remote.has(w) && !(s.manifest.id === HELM_STILLS && (helmsmen.has(w) || riders.has(w))) && this.as(w, () => this.runModule(s.manifest.id, 'update', dt));
      else this.runModule(s.manifest.id, 'update', dt);
      this.runningSystem = undefined;
      this.meter.record(s.manifest.id, performance.now() - t0, this.touching.size);
    }
    this.touching = undefined;
    this.meter.endTick();
    // The tick's budget (ADR-0105): a fault of its own, not of the modules that had to wait.
    if (this.sandbox.tickEnd() > 0) this.faults.raise('tick:budget', 'budget del tick esaurito: alcune chiamate sono saltate');
    else this.faults.clear('tick:budget');
    // The water (T438): who swims tires and drowns, whoever moves them (this kernel or their client); then the jumps. The current carries
    // who swims where this kernel moves them (T483).
    for (const w of this.wanderersById.keys())
      this.as(w, () => {
        this.swimmingTick(dt);
        this.currentTick(dt);
      });
    // The breath (T446): where the world counts it, and under the water in any world (T481), whoever moves the wanderer.
    for (const w of this.wanderersById.keys()) this.as(w, () => this.breathingTick(dt));
    // The jumps and the climbs (T477): of every wanderer, also of who walks from a client of their own: the server carries them, and takes no step meanwhile.
    // The dives (T481) of every wanderer too: who dives walks meanwhile, the server keeps the depth.
    for (const w of this.wanderersById.keys())
      this.as(w, () => {
        this.jumpTick(dt);
        this.climbTick(dt);
        this.diveTick(dt);
      });
    // What is carried (T511) goes with who carries it, once everything else has moved.
    this.carryTick();
    this.keepGods();
    this.syncRunes();
    this.sanitize();
    this.settleHeights();
    this.updateZone();
    for (const [id, b] of this.bubbles) if (b.until < this.time || !this.ecs.alive.has(id)) this.bubbles.delete(id);
  }

  /**
   * A thin client's tick (T39): its wanderer walks and the carpet carries them, as in a game alone, against the
   * entities the server sent; the rest of the world moves on the server and arrives with its updates.
   */
  private mirrorTick(dt: number): void {
    this.time += dt;
    this.tickCount++;
    this.luaCalls.clear();
    this.paceTick();
    if (this.campusVersion !== this.forms.version) this.placeCampus();
    this.rebuildSolids();
    // A wreck the server says goes down (T444) goes on down here between two of its words.
    this.wreckTick(dt);
    // The runes on the ground as the server's come (T600): the cover is never drawn over one (`coverBare`), as alone; nothing compiles them here.
    this.runeTiles = tileIndex(this.runeList());
    // At the helm (T442), or carried (T511), the wanderer of this client does not walk: their keys go to the server, which steers or carries.
    const steering = this.atHelm() !== undefined || this.ecs.has(this.wandererEntity, 'carrier');
    for (const s of this.systems) {
      if (!PER_WANDERER.has(s.manifest.id) || (steering && s.manifest.id === HELM_STILLS)) continue;
      this.runningSystem = s.manifest.id;
      this.runModule(s.manifest.id, 'update', dt);
      this.runningSystem = undefined;
    }
    // Its jump and its climb (T477), as alone: the server makes the same on its world, and its are the ones that count. Its dive too (T481).
    this.jumpTick(dt);
    this.climbTick(dt);
    this.diveTick(dt);
    // The shore that stopped them (T438): the client walks its wanderer, so it says why (the needs are the server's).
    this.sayTooLoaded();
    this.sanitize();
    this.settleHeights();
    this.updateZone();
    for (const [id, b] of this.bubbles) if (b.until < this.time || !this.ecs.alive.has(id)) this.bubbles.delete(id);
  }

  /**
   * The floor, for the wanderer acting: states switched off by Lua are removed, and the pace they give is a plain
   * number on the player (Lua must not iterate tables that live on the JS side: wasmoon cannot).
   */
  private paceTick(): void {
    const states = this.ecs.get(this.wandererEntity, 'states');
    let step = 1;
    if (states)
      for (const k of Object.keys(states)) {
        if (!states[k] || typeof states[k] !== 'object') delete states[k];
        else step *= Number(states[k].speed) || 1;
      }
    // The gravity of the world barely changes the gait (T447, `gaitOf`): the same on the earth.
    step *= gaitOf(this.gravity());
    const pl = this.ecs.get(this.wandererEntity, 'player');
    if (pl) pl.step = Math.max(0.2, Math.min(4, step));
  }

  private rebuildSolids(): void {
    this.solidTiles.clear();
    this.solidForms.clear();
    this.solidStamps.clear();
    this.solidOwners.clear();
    this.tileOwners.clear();
    this.cellars = [];
    const decks = new Map<Id, SolidForm>();
    for (const id of this.ecs.query('body', 'pos')) {
      if (id === this.wandererEntity) continue;
      const b = this.ecs.get(id, 'body');
      if (!b.solid) continue;
      const p = this.ecs.get(id, 'pos');
      const fc: FormComp | undefined = this.ecs.get(id, 'form');
      const f = fc && this.forms.ready(fc.model, fc.seed, fc.tint, fc.stratum);
      // A thing that stands in a cellar (T417) or on the seabed (T480) stands at its height, not on the ground/water over it; so what is
      // carried off the ground (T511), on a cart, on a shoulder.
      const stand = this.cellarHeight(id, p) ?? this.liftedHeight(id, p);
      // What the cover of the places under it depends on (T545): where a still thing stands and whether its form is ready.
      if (this.stillThing(id)) this.stampSolid(id, p, f);
      // A solid thing whose brought model stops nobody (T296, rule 10): the card is isolated, the thing blocks its tile until the generic is ready.
      if (!fc || !f?.foot || (f.footless && this.isBrought(fc.model) && this.cardBroke(fc.model, 'footless', breakReason('footless', { seed: f.seed })))) {
        if (stand === undefined) {
          const tile = `${Math.floor(p.x)},${Math.floor(p.y)}`;
          this.solidTiles.add(tile);
          this.solidOwners.set(id, tile);
          (this.tileOwners.get(tile) ?? this.tileOwners.set(tile, []).get(tile)!).push(id);
        }
        continue;
      }
      // An entity with a model blocks with its voxels: it is listed in every cell its footprint may reach. A form without its turn is not
      // turned (T612: the server sends no `yaw` of 0, and a mirror read NaN in every floor, wall and hole of such a form).
      const s: SolidForm = { id, x: p.x, y: p.y, yaw: Number.isFinite(fc.yaw) ? fc.yaw : 0, form: f, ...this.groundOf(id, fc, f), ...(stand !== undefined ? { stand } : {}), ...(this.ecs.has(id, 'vehicle') ? { vehicle: true as const } : {}) };
      if (s.vehicle) decks.set(id, s);
      if (s.hole) this.cellars.push(s);
      this.solidOwners.set(id, s);
      for (let cy = Math.floor(p.y - f.reach); cy <= Math.floor(p.y + f.reach); cy++)
        for (let cx = Math.floor(p.x - f.reach); cx <= Math.floor(p.x + f.reach); cx++) {
          const key = `${cx},${cy}`;
          (this.solidForms.get(key) ?? this.solidForms.set(key, []).get(key)!).push(s);
        }
    }
    // The runes on the ground (T545): the cover never hides one (`runeTiles`); their tiles in the stamps of their places.
    const S = this.config.chunkSize;
    for (const id of this.ecs.query('rune')) {
      const r = this.ecs.get(id, 'rune');
      if (!Number.isFinite(r?.col) || !Number.isFinite(r?.row)) continue;
      const key = this.chunkKey(Math.floor(r.col / S), Math.floor(r.row / S));
      this.solidStamps.set(key, ((this.solidStamps.get(key) ?? 0) + hash32(r.col, r.row, 0x7e5)) >>> 0);
    }
    // The decks (T439): of every vehicle a module still makes one, its form's floors if it is a solid with a form, else its disc.
    this.decks = [];
    for (const id of this.ecs.query('vehicle', 'pos')) {
      const p = this.ecs.get(id, 'pos');
      if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y) || !this.vehicleSpec(id)) continue;
      const s = decks.get(id);
      this.decks.push({ id, x: p.x, y: p.y, r: Number(this.ecs.get(id, 'body')?.r) || 0.35, ...(s ? { s } : {}) });
    }
  }

  /** The kernel never lets the core state become meaningless (NaN, missing, absurd). */
  private sanitize(): void {
    const p = this.ecs.get(this.wandererEntity, 'pos');
    const c = this.carpet();
    const okPos = p && Number.isFinite(p.x) && Number.isFinite(p.y);
    const okCarpet = !c || (Number.isFinite(c.ox) && Number.isFinite(c.oy));
    if (okPos && okCarpet) {
      const d = Math.hypot(p.x, p.y);
      const max = this.corona.outer - 0.5;
      if (d > max && !this.corona.isInterior(p.x)) {
        p.x *= max / d;
        p.y *= max / d;
      }
      this.lastGood = { px: p.x, py: p.y, ox: c?.ox ?? 0, oy: c?.oy ?? 0 };
      this.faults.clear('kernel:sanitize');
      return;
    }
    if (!p) this.ecs.set(this.wandererEntity, 'pos', { x: this.lastGood.px, y: this.lastGood.py });
    else if (!okPos) Object.assign(p, { x: this.lastGood.px, y: this.lastGood.py });
    if (c && !okCarpet) Object.assign(c, { ox: this.lastGood.ox, oy: this.lastGood.oy });
    this.faults.raise('kernel:sanitize', 'stato del mondo non valido: il kernel ha ripristinato posizione e tappeto');
  }

  /**
   * Where every body stands (T53b): the floor under it nearest to where its feet were, in `pos.z` (tiles). Who
   * went up the stairs stays on the floor above, who walks under it on the ground storey. The wanderers by their
   * carpet; out of the circle (corona, studio) they have no floor of the simulation. Away from entities with a model
   * there is only the ground: no height is kept (the tick stays cheap).
   */
  private settleHeights(): void {
    const settle = (p: { x: number; y: number; z?: number }, x: number, y: number) => {
      if (!this.solidForms.has(`${Math.floor(x)},${Math.floor(y)}`)) delete p.z;
      else p.z = this.floorAt(x, y, Number.isFinite(p.z) ? p.z : undefined);
    };
    const wanderers = new Set<Id>();
    for (const w of this.wanderersById.keys())
      this.as(w, () => {
        wanderers.add(this.wandererEntity);
        const p = this.wandererPos();
        if (!p) return;
        if (this.corona.isInterior(p.x) || Math.hypot(p.x, p.y) >= this.config.circleRadius) delete p.z;
        // Carried (T511): the feet where what carries them holds them, in the air or on a saddle. Under the surface (T481): where the dive has them.
        else if ((this.ecs.has(this.wandererEntity, 'carrier') || this.ecs.has(this.wandererEntity, 'dive')) && Number.isFinite(p.z)) return;
        else {
          const c = this.wandererCarpet();
          settle(p, c.x, c.y);
        }
      });
    for (const id of this.ecs.query('body', 'pos')) {
      if (wanderers.has(id)) continue;
      const p = this.ecs.get(id, 'pos');
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      // What is carried (T511) is where what carries it holds it: its height is the carry's.
      if (Number.isFinite(p.z) && this.ecs.has(id, 'carrier')) continue;
      // A piece of an interior (T514) stands on the floor of its storey, under its own voxels: its height is its building's to say.
      const piece: FittedComp | undefined = this.ecs.get(id, 'fitted');
      if (piece && Number.isFinite(piece.z)) {
        p.z = piece.z;
        continue;
      }
      // What lies on furniture rests on the highest floor no higher than where it was put (T291): its shelf, or, if the furniture is
      // not there (gone, or its form still on its way), what is under it. Where it was put stays, so the shelf takes it back.
      const placed = this.ecs.get(id, 'placed');
      // What stands in a cellar (T417) or on the seabed (T480) stays at its height: in a mirror, where its height did not come, from `below`.
      const below = this.ecs.get(id, 'below');
      if (placed && Number.isFinite(placed.z)) p.z = this.floorBelow(p.x, p.y, placed.z + REST_SLACK);
      else if (below && Number.isFinite(below.z)) {
        if (this.isClearWater(this.tileAt(Math.floor(p.x), Math.floor(p.y)))) p.z = below.z;
        else if (this.solidForms.has(`${Math.floor(p.x)},${Math.floor(p.y)}`)) p.z = this.floorAt(p.x, p.y, Number.isFinite(p.z) ? p.z : below.z);
        else settle(p, p.x, p.y);
      } else settle(p, p.x, p.y);
    }
  }

  private updateZone(): void {
    const p = this.wandererPos();
    const zone = this.corona.isInterior(p.x) ? 'studio' : Math.hypot(p.x, p.y) >= this.config.circleRadius ? 'corona' : 'sim';
    if (zone === 'sim') this.offCarpet.delete(this.wandererEntity);
    if (zone === this.zone) return;
    this.zone = zone;
    this.bus.emit('zone', { zone, first: zone === 'corona' && !this.exitedOnce });
    if (zone === 'corona') {
      this.exitedOnce = true;
      this.visitCorona(this.tickCount);
    }
  }

  /** 0..1, how broken the universe currently is. */
  brokenness(): number {
    const n = this.faults.size;
    return n === 0 ? 0 : Math.min(1, 0.3 + 0.15 * (n - 1));
  }
}

/** What the Studio of characters says of an individual (T23), in the order a visitor reads it. */
function individualFacts(p: Individual, type: string): Array<[string, string]> {
  const out: Array<[string, string]> = [['Individuo', p.name]];
  const who = [p.species === 'animal' ? 'animale' : 'persona', p.gender ? italianName('specie', p.gender) : undefined, p.age].filter(Boolean).join(', ');
  out.push(['Chi è', `${type} (${who})`], ['Mestiere', p.job]);
  if (p.look) out.push(['Aspetto', p.look]);
  if (p.persona) out.push(['Carattere', p.persona]);
  if (p.story) out.push(['Storia', p.story]);
  if (p.family?.length) out.push(['Famiglia', p.family.map((r) => `${r.bond} di ${r.name}`).join(', ')]);
  for (const r of p.family ?? []) if (wandererOf(r)) out.push([wandererOf(r) === SOLO && r.name === WANDERER_NAME ? 'Per il viandante' : `Per ${r.name}`, r.bond]);
  if (p.routine?.length) out.push(['Giornata', p.routine.map((r) => `${italianName('momenti', r.when)}: ${r.does}`).join('; ')]);
  // Declared by the master (T376): where they are, and whether a place has taken them in yet.
  if (p.declared) out.push(['Dichiarato dal master', p.origin ? `a ${p.declared.place}` : `atteso a ${p.declared.place}: arriva quando il luogo è pronto`]);
  else if (p.place) out.push(['Incontrato a', p.place]);
  if (p.carries?.length) out.push(['Porta con sé', p.carries.join(', ')]);
  if (p.memories?.length) out.push(['Ricorda', p.memories.slice(-3).map((m) => m.text).join(' · ')]);
  return out;
}

/**
 * An effect on another wanderer without what would harm them (T43b, no PvP): needs only where they go up, no push, no fire,
 * no state that slows them, none of theirs taken away; undefined when nothing is left.
 */
export function unharmed(e: Effect): Effect | undefined {
  switch (e.type) {
    case 'needs': {
      const kept = Object.fromEntries((['hunger', 'thirst', 'energy', 'health', 'oxygen'] as const).filter((k) => Number(e[k]) > 0).map((k) => [k, e[k]]));
      return Object.keys(kept).length ? { type: 'needs', ...kept } : undefined;
    }
    case 'push':
    case 'fire':
    case 'remove_state':
      return undefined;
    case 'state':
      return e.speed !== undefined && Number(e.speed) < 1 ? undefined : e;
    default:
      return e;
  }
}
