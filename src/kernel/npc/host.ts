// What the people of the world ask of the kernel (T327, ADR-0166): the one port of `npc/`. The NPC does not know the class `Kernel`:
// it gets this, and nothing else, when the kernel makes it. Everything an individual reads or changes outside itself passes here —
// the ECS, the files of the universe and their commits, the places and their tiles, the wanderers, the Council's table — so what the
// people depend on is a list one can read, and a test can give a world of its own. The kernel implements it in `npcHost()`.

import type { Id, World } from '../ecs';
import type { Council } from '../agents/council';
import type { Uses } from '../cards';
import type { Interpreter } from '../agents/minds';
import type { ChunkPlan, PlannedHouse } from '../agents/cartography';
import type { Coefficients } from '../coefficients';
import type { Content } from '../content';
import type { Forms } from '../forms';
import type { Inventory, Slot } from '../inventory';
import type { HouseBox } from './houses';
import type { Lot } from '../layout';
import type { PostureRefusal, WorldSeat } from '../posture';
import type { Commit, Writer } from '../repo';
import type { ShortfallNote } from '../shortfalls';
import type { ModuleStores } from '../store';
import type { SocietyData } from '../societydata';
import type { ChunkInfo, FileMap, ItemDef, ItemSpec, ModuleEntry, Rule, TerrainDef } from '../types';
import type { WornZone } from '../wearing';
import type { DayPhase } from './society';

/** A place of the world as the people see it: a loaded chunk (the kernel's `Chunk` is one). */
export interface NpcPlace {
  key: string;
  cx: number;
  cy: number;
  stage: 'draft' | 'planned';
  tiles: string;
  lots: Lot[];
  place?: ChunkInfo;
  plan?: ChunkPlan;
}

/** A wanderer as the people know them: an id and a name (the rest is the kernel's). */
export interface NpcWanderer {
  id: string;
  name: string;
}

export interface NpcHost {
  // --- The universe: configuration, files, commits ---------------------------------------------
  readonly config: { readonly seed: number; readonly chunkSize: number };
  /** The files as the world reads them now. */
  files(): FileMap;
  /** The working tree of the universe's repository. */
  working(): FileMap;
  /** Writes a file of the working tree (committed with the next commit); `by` when it is the answer of tasks of the Council (T771: their lanes). */
  write(path: string, text: string, by?: Writer): void;
  /** A file just written is read by the world at once, with nothing else reloaded. */
  keepFile(path: string): void;
  /** The whole working tree read again (`applyFiles`): what was written changes the world. */
  applyWorking(): void;
  /** A commit of the kernel (`agent`). */
  commit(message: string): void;
  /** A commit of content, signed by the agent that wrote it and paid by `chi` (cards, ADR-0056). */
  commitContent(message: string, task: string, agent: string, chi?: string): Commit;

  // --- The world: time, entities, registry -----------------------------------------------------
  readonly ecs: World;
  readonly time: number;
  /** Ticks since the start (the ways' cache counts in them). */
  readonly ticks: number;
  /** A thin client's kernel: it shows what the server sends, it decides nothing. */
  readonly mirror: boolean;
  /** Generation held (a bench, a mirror, the Genesis not done): no new individual, no model called by the society. */
  readonly generationHeld: boolean;
  /**
   * The master holds the world (T373, ADR-0188 §3): what it does by itself waits (new individuals, plots that unfold or are woven, dialogues
   * between individuals); what the wanderers ask goes on.
   */
  readonly paused: boolean;
  /** The models are the local ones (`offline`). */
  readonly offline: boolean;
  /** The local models over a world that is not theirs (T433, `Kernel.localModelsAbroad`): no new individual is made, none is saved. */
  readonly localModelsAbroad: boolean;
  /**
   * Whether the Council is not there for a task (T664, `Kernel.councilAbsent`): the call would reach no model of this world (the local models
   * over a world not theirs, a universe read only, who pays without credits, the knob of the task at zero). No new individual then, and «Parla»
   * gives a line of the repertoire.
   */
  councilAbsent(task: string, chi?: string): boolean;
  /** The day of the world (0 = the first), its phase now, and its real duration in seconds (`Kernel.daySeconds`). */
  day(): number;
  phase(): DayPhase;
  daySeconds?(): number;
  /** The tables of the people of the world (`world.society`, or the bundled seed fallback). */
  society?(): SocietyData;
  readonly modules: ReadonlyMap<string, ModuleEntry>;
  readonly palette: Readonly<Record<string, TerrainDef>>;
  readonly content: Content;
  /** What was taken from the world (origins): a person whose origin is here is gone. */
  readonly consumed: Set<string>;
  readonly stores: ModuleStores;
  readonly forms: Pick<Forms, 'resolve' | 'seedFor'>;
  /** The common house of the world's terrain (ADR-0134), if it says one. */
  commonHouse(): string | undefined;
  log(source: string, message: string): void;
  /** A stamp unique in this world (ids of plots, origins of the born). */
  worldStamp(): string;
  /** Whether a module has a Lua function, and running it. */
  hasHook(module: string, fn: string): boolean;
  runModule(module: string, fn: string, ...args: unknown[]): { value: unknown; failed: boolean };
  /** Policy offer event bridge (T792, T791; ADR-0429, ADR-0431): whether any module listens, whether a specific module listens, emitting the offer, draining during sync aging, and synchronous single-offer delivery. */
  hearsEvent?(name: 'life:day' | 'ventures:day' | 'people:fork' | 'people:dress'): boolean;
  listensEvent?(module: string, name: 'life:day' | 'ventures:day' | 'people:fork' | 'people:dress'): boolean;
  offerPolicy?(name: 'life:day' | 'ventures:day' | 'people:fork' | 'people:dress', data: Record<string, unknown>): void;
  drainPolicyDay?(offer: string): void;
  deliverOfferNow?(offer: string): void;
  spawnModuleEntity(m: ModuleEntry, x: number, y: number, chunkKey?: string, origin?: string): Id;
  itemInfo(id: string): { name: string };
  itemSpec(id: string): ItemSpec | undefined;
  /** The zone of the body a thing is worn on (T353), or undefined if it is not worn (`Kernel.wornZone`). */
  wornZone(item: string): WornZone | undefined;
  /** New items defined by the Narrator (the «citati» pack). */
  introduceItems(names: string[], context: string, chi?: string, opts?: { keep?: boolean }): Promise<ItemDef[]>;
  /** Things mentioned in a talk become part of the world. */
  noteMentions(names: string[], context: string): Promise<void>;

  // --- The places: chunks, tiles, collisions, structures ---------------------------------------
  readonly chunks: ReadonlyMap<string, NpcPlace>;
  chunkAt(x: number, y: number): NpcPlace | undefined;
  /** The place the wanderer acting now is in. */
  chunkHere(): ChunkInfo | undefined;
  tileAt(col: number, row: number): string | undefined;
  setTile(col: number, row: number, code: string): boolean;
  /** The code of the paths of the palette. */
  pathCode(): string;
  /** Whether a body of half-size r stands at a point (at the height z of its feet). */
  free(x: number, y: number, r: number, z?: number): boolean;
  /** As `free`, for a way (T726): every door open, as who walks there opens what is shut on their way. */
  freeAsWay(x: number, y: number, r: number, z?: number): boolean;
  /** The small house whose box a point is in (T807, `houses.ts`): a structure of a lot, not a complex. */
  houseAt(x: number, y: number): HouseBox | undefined;
  /** Someone caught where something stops their body (T807) is put on the nearest free floor. */
  putOut(id: Id): void;
  /** The seats of a thing where they are in the world (T832: of a chair, a bed, a bench), and who is on each. */
  seatsAt?(id: Id): readonly WorldSeat[];
  /** The free seats of a posture around a point, on its storey, the nearest first (T832); `bed`, of a thing made to lie on; `who` asks, whose own seat is free to them. */
  seatsNear?(x: number, y: number, z: number, r: number, posture: 'sit' | 'lie', who?: Id): ReadonlyArray<{ id: Id; seat: WorldSeat; bed: boolean }>;
  /** Where a body gets on a seat of a thing from (T832): the first point beside it that `goes` says one gets to; undefined where there is none (a chair in a corner, under a table). */
  standBy?(id: Id, by: Id, n: number, goes: (p: { x: number; y: number }) => boolean): { x: number; y: number } | undefined;
  /** Someone takes the nearest free seat of a thing (or the one of number `n`), and is held there; undefined when they have, else why not. */
  takeSeat?(id: Id, by: Id, posture: 'sit' | 'lie', n?: number): PostureRefusal | undefined;
  /** Someone sits or lies on the floor where they are, turned where there is room; undefined when they have, else why not. */
  restHere?(id: Id, posture: 'sit' | 'lie'): PostureRefusal | undefined;
  /** Someone gets up, beside the seat they were on; false if they only stood. */
  standUp?(id: Id): boolean;
  /** How far the nearest door of a building is from a point on its storey (T830, tiles, to the nearest point of the doorway); Infinity where none is near. */
  doorDistance?(x: number, y: number): number;
  /** Whether a place has a building, of its own or of its block, whose form is not there to be walked yet (T830): its rooms are not known. */
  houseComing?(place: NpcPlace): boolean;
  floorAt(x: number, y: number, z?: number): number;
  /** Whether a solid model stands on a tile (else the tiles say it all). */
  formOn(col: number, row: number): boolean;
  /** Whether a step between two tiles (beside each other or across a corner) meets a rise of the ground no body walks (T474, ADR-0250). */
  riseOnStep(col: number, row: number, toCol: number, toRow: number): boolean;
  /** The nearest entity within r with a tag. */
  nearest(x: number, y: number, r: number, tag?: string): Id | undefined;
  /** Where one stands inside a structure, on its floor. */
  interiorPoints(structure: Id): Array<{ x: number; y: number }>;
  /** Where a household of a place lives in a complex (T727; `home` which of them, T819): its dwelling of the plan; undefined where the place is no complex's. */
  homePoints(place: NpcPlace, home?: number): Array<{ x: number; y: number }> | undefined;
  /** The home of a character by the origin of their entity (T819): a lot of their place, or, in a complex, which of its households; undefined where their plan does not say. */
  homeOf?(origin: unknown): number | undefined;
  /** The origin of an individual of the registry, by name (T819: whose home a spouse shares). */
  originOf?(name: string): string | undefined;
  /** How many homes a place has (T819): its lots, or the dwellings of its complex. */
  homesIn?(place: NpcPlace): number;
  /** Whether a lot of a place is reachable on foot from its outdoor foot network (T810): false for isolated houses in already-seen places where no footbridge suffices. */
  lotOnFoot?(place: NpcPlace, lotIndex: number): boolean;
  /** Whether a tile of a place belongs to its outdoor foot network or an on-foot lot (T810). */
  tileOnFoot?(place: NpcPlace, tile: number): boolean;
  /** Whether a tile of a place is of a road, where wheels go (T839): nobody settles there. */
  wheelsGo?(place: NpcPlace, tile: number): boolean;
  /** Crossings known by the loaded places (fords, footbridges, net bridges, T821): world points a long route may use as waypoints. */
  crossings?(): ReadonlyArray<{ x: number; y: number }>;
  /** A plan changed: saved soon. */
  saveChunkSoon(ch: NpcPlace): void;
  /** The structure of a lot of a loaded place, laid again at a stage (1: whole). */
  spawnLot(ch: NpcPlace, origin: string, stage: number): void;
  /** A house of the plan on free ground, laid at its stage (once). */
  spawnPlannedHouse(ch: NpcPlace, house: PlannedHouse | undefined): void;
  /** The loaded places take in the individuals awaited there now (T376; a newborn, who moved in, T245i): who came. */
  settleDeclared(): string[];

  // --- The wanderers ---------------------------------------------------------------------------
  /** The wanderer acting now. */
  wanderer(): NpcWanderer;
  wandererById(id: string): NpcWanderer | undefined;
  /** Acting as a wanderer (synchronous: never spans an await). */
  as<T>(id: string, fn: () => T): T;
  /** The wanderer an entity is, if it is one. */
  wandererOf(entity: Id): string | undefined;
  /** Where a wanderer is in the world (carpet space). */
  wandererAt(id: string): { x: number; y: number } | undefined;
  wandererCarpet(): { x: number; y: number };
  wanderersInWorld(): Array<{ id: Id; chi: string; x: number; y: number }>;
  profileOf(id: string): { introduction?: string } | undefined;
  /** The inventory of the wanderer acting now. */
  inventory(): Inventory;
  /** An item the wanderer acting now carries, by name. */
  carriedByName(name: string): string | undefined;
  give(item: string, n: number): number;
  /** What was in a place, to the wanderer acting, as it is (T856): how many fit. */
  receive(slot: Slot): number;
  message(text: string, tone?: 'info' | 'warn' | 'good'): void;
  speak(id: Id, text: string): void;
  recordRule(rule: Rule, commit?: boolean): void;
  directionsAt(x: number, y: number): string[];
  /** The way on foot to the stops, the precincts and the delves around a point, in a line (T835); undefined where none is known. */
  waysFrom(x: number, y: number): string | undefined;
  /** What a local knows of the moment (the hour, the place, the waters, the wanderer's state), for a reply. */
  worldFacts(at?: { x: number; y: number }): Record<string, unknown>;
  /** The weather over a point, in a few English words for a prompt (T813); undefined where there is none to speak of. */
  weatherAt?(at: { x: number; y: number; z?: number }): string | undefined;

  // --- The Council ----------------------------------------------------------------------------
  readonly council: Council;
  /** Who plays the people: the Actor when on, else the Narrator. */
  interpreter(): Interpreter;
  actorOn(): boolean;
  coefficients(): Coefficients;
  /** The nodes of the world graph a request is about (the Narrator's context). */
  focusOn(refs: Array<string | false | undefined>, at?: { x: number; y: number }): string[];
  noteShortfall(note: Omit<ShortfallNote, 'who'> & { who?: string }): void;
  /** The cards of the graph that some names stand for, and their use by a task. */
  resolve(names: string[]): string[];
  useCards(ids: string[], kind: keyof Uses): void;
}

