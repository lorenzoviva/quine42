// The session protocol (T38, ADR-0058): in a multiplayer game the kernel runs on the server and every client
// speaks to it over one link (a WebSocket at /api/session, or the fake one of the tests). Messages are plain
// JSON; positions are in the world's space (the carpet's, ADR-0004): every wanderer has a carpet of their
// own, so a client draws itself where it likes on its circle and tells the server only where it is in the world.

import type { FileMap, LobbySettings } from '../kernel/types';
import type { Inventory } from '../kernel/inventory';
import type { FeedEntry } from '../kernel/agents/council';
import type { PlayerSpot } from '../kernel/situation';
import type { Profile } from '../kernel/wanderers';
import type { BrokenCard } from '../kernel/brokencards';
import type { WornZone } from '../kernel/wearing';
import type { WorldPace } from '../kernel/worldPace';
import type { RegionRequest } from '../kernel/atlas';
import type { VehicleView } from '../kernel/vehicle';
import type { CarrierView } from '../kernel/carrier';
import type { PostureComp } from '../kernel/posture';
import type { SpendView } from '../kernel/ai/usage';
import type { WindView } from '../kernel/wind';
import type { AmbientView } from '../kernel/ambient';
import type { WorldCue } from '../kernel/cues';
import type { PanelUse, PanelView } from '../kernel/modulepanel';
import type { WorksView } from '../kernel/seatworks';
import type { UnderView } from '../kernel/netunder';
import type { TrackView } from '../kernel/track';

/** A tick of the server's world and its hour. */
export interface Clock {
  tick: number;
  time: number;
}

/**
 * The wanderer of this client: where they are, and what they carry and are (when it changed). On a vehicle's deck where on it too (T767, `on`,
 * `lx`, `ly`): the deck carries them, and the client compares the point of it, never how far the world has gone under it.
 */
export interface Me extends OnDeck {
  x: number;
  y: number;
  facing: string;
  /**
   * What carries this wanderer (T511, ADR-0298): who (an entity's id, or a wanderer's), the point of its frame, the height, the turn, the words
   * to get off. The mirror puts them there on what it draws and does not walk them; nothing while nothing carries them.
   */
  carrier?: CarrierView;
  /** How they are when they do not just stand (T832, ADR-0451): seated, lying…, how high over the floor; nothing for who stands. */
  posture?: PostureComp;
}

export interface MyState {
  needs?: Record<string, number>;
  hand?: { tokens: string[]; sel: number };
  inventory?: unknown;
  states?: Record<string, unknown>;
  /** What sits in the slots of the mechanics' panels (T39b). */
  slots?: Record<string, Record<string, { item: string; count: number } | null>>;
  /** The wanderer's credit balance in USD (T45a). */
  credits?: number;
  /** What the models cost in this session as this wanderer is shown it (T496): the world's to the master, their own to the others (`SpendView`). */
  spend?: SpendView;
  /**
   * The wanderer's own requests the Council is not there for now (T665, ADR-0349; `WANDERER_TASKS`): the client's menu has no «Altro…», no
   * free crafting and no new combination where they are missing. Absent: the Council is there for all of them.
   */
  absent?: string[];
}

/** A place near the wanderer: its tiles, sent again when they change. */
export interface ChunkView {
  key: string;
  cx: number;
  cy: number;
  tiles: string;
  stage: 'draft' | 'planned';
  name?: string;
  /** What one sees arriving there (T838, ADR-0458): never the description, which is the Council's. */
  glance?: string;
  /** The lots of its structures (`x0 y0 x1 y1` in the place's cells): the ground is flat on them (ADR-0048). */
  lots?: number[][];
  /** The lot of its block (T370, ADR-0206): `x0 y0 x1 y1` in the place's cells (it goes past the place) and the level it lies flat at. */
  block?: number[];
  /** The cells where its draft has the open sea: its water lies at the sea's level (T51a). */
  sea?: number[];
  /** The ground dug or raised and the water that has flowed (T51b): cell → levels, cell → bed and water. */
  digs?: Record<string, number>;
  water?: Record<string, [number, number] | [number, number, string]>;
  /** The strata under its ground (T418, ADR-0091): rows of codes of the generator's `strata`; sent when the client has not had them yet. */
  strata?: string[];
  /** Its ramps (T474, ADR-0250): the earth the server moved, tile → levels, so the client's ground is the server's; none today. */
  ramps?: Record<string, number>;
  /**
   * The levels of the seats of the nets on it (T730, ADR-0396): tile → level, where the server's plan lays a seat (a street, its bridge);
   * the client's ground lies there as the server's does. Its tiles come with the others.
   */
  pins?: Record<string, number>;
  /**
   * The works of the seats on it (T734, ADR-0400, `WorksView` of seatworks.ts): the decks of the viaducts and of the high bridges, the bores
   * of the tunnels, the pillars, tile by tile, where the server's plan lays them; the client's body stands on them as the server's does.
   */
  works?: WorksView;
  /**
   * The nets under its ground (T735, ADR-0404, `UnderView` of netunder.ts): the bores of its galleries, the pits of its mouths, its
   * manholes, the spurs of its complexes, tile by tile, as the server lays them; the client's body walks them as the server's does.
   */
  under?: UnderView;
  /**
   * The fences of the works sites of the nets on it (T733, ADR-0403, `siteView` of netsite.ts): the tiles where one stands while the
   * works last, a wall on the ground for the client's body as for the server's. Its tiles come with the others.
   */
  site?: number[];
  /**
   * The tracks of the rails on it (T737, ADR-0410, `TrackView` of track.ts): the straights and the arcs of its sides and of its corners, and
   * of its switches those that are not as they lie by themselves; the client draws its rails with them and keeps what runs on them on them.
   */
  track?: TrackView;
  /** Base relief levels of a place in a true-relief world (T475, ADR-0256): S×S whole levels, sent when the client has not had them yet. */
  relief?: number[];
  /** Seabed levels of a place in a true-relief world (T480, ADR-0259): S×S whole levels, sent when the client has not had them yet. */
  bed?: number[];
  /**
   * The instances of its cover that are things of the world (T545, ADR-0269): `tile|model|n` (`uncoveredKey`), so the client does not draw
   * them as cover; the cover itself never travels (every client scatters it from the terrain).
   */
  uncovered?: string[];
  /** Its plan has the mark of the hydrography (T704, ADR-0381): the rules of the rivers hold there (a fall is not swum up), whatever the nature says. */
  hydro?: true;
  version: number;
}

/** The form of an entity: its program, its seed, how it is turned and coloured, the actions done on it. */
export interface FormView {
  model: string;
  seed: number | string;
  yaw?: number;
  tint?: string;
  done?: string[];
  /** What it is shown doing now (T835): a signal, a signpost. */
  show?: string[];
  /** The stratum this building's cellar is dug into (T479, ADR-0253), when it has a cellar. */
  stratum?: string;
  /** The pieces of its interior taken away (T514, ADR-0272): their keys, which the client's form of the building draws without. */
  out?: string[];
  /** The doors of a complex not as the rule says (T726, `FormComp.doors`): their keys, read by the client with `readFlips`. */
  doors?: string[];
}

/**
 * Where something stands on a vehicle's deck (T442, ADR-0232): the vehicle (its id on the server) and the point of its deck, in its own frame
 * (tiles from its middle, its bow toward +y). A client draws it there on the vehicle its mirror carries on, so that it does not tremble.
 */
export interface OnDeck {
  on?: number;
  lx?: number;
  ly?: number;
}

/**
 * An entity of the world near the wanderer; after the first time only where it is (`x`, `y`, and `on` on a deck, `vehicle` for a vehicle:
 * a move, `isMove`) or, when it changed, what it is.
 */
export interface EntityView extends OnDeck {
  id: number;
  x: number;
  y: number;
  /** A vehicle (T442): its heading, way and turn, the anchor, who holds the helm; its form comes without `yaw`, which is its heading. */
  vehicle?: VehicleView;
  /** What carries it (T511): who (an entity's id, or a wanderer's), its point, height and turn; the mirror puts it there on what it draws. */
  carrier?: CarrierView;
  /** How somebody is when they do not just stand (T832): with where they are, for it changes as they sit down and get up. */
  posture?: PostureComp;
  /** Its module, or the item it is on the ground. */
  m?: string;
  form?: FormView;
  glyph?: unknown;
  /** The other components a client draws it and makes its menu with (`ENTITY_PARTS`): to pick up, a rune, a body, a light…; and `structure: {stage}` for a building under way (T245e). */
  c?: Record<string, unknown>;
  /** What it is saying, while it says it. */
  text?: string;
  /** What it wears (T353, ADR-0181): zone → the thing's id, as `OtherView.worn`; of what it carries nothing else. */
  worn?: Partial<Record<WornZone, string>>;
}

/**
 * The components of an entity a client gets (T39): what the renderer and the menus read. Its mind, its memories and
 * what it carries stay on the server; of `identity` the name, the trade, what one sees of them and the sentence of what they are doing (T838,
 * `PersonShown`: never their look, their story nor where they are going), of `mind` only that it has one. `placed` (T291): the height of
 * the shelf a thing lies on, from which the mirror rests it on the furniture it has too. `below` (T417): the height of the cellar's floor a
 * thing stands on, from which the mirror keeps it down there. `fitted` (T514): a piece of a building's interior, what it is and where
 * (`shownFitted`: never who it is), which the mirror finds by its box on its storey and does not draw. `wreck` (T444): a wreck going down,
 * whether in the water, how long it takes and how much is left (`shownWreck`: never the vehicle it was).
 */
export const ENTITY_PARTS = ['pickup', 'rune', 'body', 'interact', 'light', 'fire', 'activity', 'wander', 'container', 'identity', 'mind', 'placed', 'below', 'fitted', 'wreck', 'spot', 'sign', 'status'] as const;

/**
 * A rune on the ground as it goes on the wire (T604): its token, its tile and whether the world or a wanderer wrote it, what the renderer
 * draws and E picks up; never its origin nor who wrote it, which stay on the server (rule 8f). A rune has no `pos`: its tile is where it is.
 */
export interface RuneView {
  token: string;
  col: number;
  row: number;
  source: 'gen' | 'player';
}

/** What a client gets of a rune component (T604): the fields of `RuneView`, nothing else. */
export function shownRune(r: { token?: unknown; col?: unknown; row?: unknown; source?: unknown } | undefined): RuneView | undefined {
  return readRune(r);
}

/** A rune read from the wire (T604): a short token, whole tiles, a known source; anything else is no rune. */
export function readRune(v: unknown): RuneView | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const { token, col, row, source } = v as Record<string, unknown>;
  if (typeof token !== 'string' || !token || token.length > 64) return undefined;
  if (!Number.isSafeInteger(col) || !Number.isSafeInteger(row)) return undefined;
  if (source !== 'gen' && source !== 'player') return undefined;
  return { token, col: col as number, row: row as number, source };
}

/** The fields of an `EntityView` that only say where it is (T442): a view with no other is a move, the look stays as it was. */
export const MOVE_FIELDS: ReadonlySet<string> = new Set(['id', 'x', 'y', 'on', 'lx', 'ly', 'vehicle', 'carrier', 'posture']);

/** Whether a view of an entity only says where it is (a move), not what it is. */
export const isMove = (t: object): boolean => Object.keys(t).every((k) => MOVE_FIELDS.has(k));

/** Another wanderer in sight; on a vehicle's deck (T442) where on it too (`on`, `lx`, `ly`). */
export interface OtherView extends OnDeck {
  id: string;
  name: string;
  x: number;
  y: number;
  facing: string;
  /** What carries them (T511), as `EntityView.carrier`. */
  carrier?: CarrierView;
  /** How they are (T832), as `EntityView.posture`. */
  posture?: PostureComp;
  /** Under the water (T481): how far under the swimming feet they dive (tiles, in steps of a level), as the server has them; the mirror draws them there. */
  dive?: number;
  /**
   * Where their feet are when they do not stand on the ground of their tile (T735): in a gallery under the street, in a cellar, on a
   * storey, on a deck; in tiles, in steps of a sixteenth. The mirror keeps them on the floor nearest to it (`readFeet`). Absent on the ground.
   */
  z?: number;
  form?: FormView;
  /** What they are saying, while they say it. */
  text?: string;
  /** What they say of themselves (their profile, T44a). */
  introduction?: string;
  /** The item they wield (T288, ADR-0167): its id, which the client's files make a look of. Nothing else of what they carry. */
  held?: string;
  /** When what they hold is a thing of the world they carry (T292, ADR-0168): the seed of its look, as it stood. Not who it is. */
  heldSeed?: number;
  /** What they wear (T290, ADR-0180): zone → the thing's id, which the client's files dress their body with. Nothing else of what they carry. */
  worn?: Partial<Record<WornZone, string>>;
}

/** The height of the feet of another wanderer read from the wire (T735): a number within the heights of a world, else nothing (they stand on the ground). */
export function readFeet(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= FEET_LIMIT ? v : undefined;
}
/** Tiles over or under the level of the sea a body may stand at, at most: what a client believes of a height that comes on the wire. */
export const FEET_LIMIT = 256;

export type ClientMsg =
  /**
   * Coming in, as who (T44a): the profile, if the client has one, is checked and repaired by the server. With accounts
   * (T44b, ADR-0082) `token` is the account's (Firebase) and the server makes the id from it; `id` is then not heard;
   * `cap` is the spending cap in USD for this session (T45d, ADR-0086), which the server keeps within the balance. Being anonymous is
   * the token's to say, not the client's (T120, ADR-0102).
   */
  | { t: 'join'; id: string; name?: string; profile?: Partial<Profile>; token?: string; cap?: number; settings?: LobbySettings }
  /** The wanderer chooses again who they are (T44a): the answer says the profile as the server repaired it. */
  | { t: 'profile'; seq: number; profile: Partial<Profile> }
  /**
   * Where the client's wanderer is now, in the world: the server checks the step and may correct it. With `on` (T442) they stand on that
   * vehicle's deck and `x`, `y` are in its frame: the server puts them at that point of its deck, where it has it, and the step is what they
   * walked on it, not the voyage.
   */
  /**
   * A step (T38): where the wanderer walked. `heard` (T658): the last correction this client has heard (its `seq`); a step sent before the client
   * heard the latest one the server made was walked from where the server no longer has them, and is not walked again.
   */
  | { t: 'step'; seq: number; x: number; y: number; on?: number; heard?: number }
  /**
   * What the wanderer holds, in the world's terms (T263, T783): the actions of the Contract (`INPUT_ACTIONS`), what `input.held(action, id)` reads on the
   * server; `pressed`, what they pressed since the last one, each as many times as they did (`input.pressed`); `aim`, where they point, east and south
   * of their body (`Aim`), only while a module there reads it, `null` when they point nowhere any more. No answer.
   */
  | { t: 'keys'; held: string[]; pressed?: string[]; aim?: readonly [number, number] | null }
  /** The wanderer gets off what carries them (T511): always theirs to do; the server lets go of them where it has them. */
  | { t: 'release'; seq: number }
  /**
   * A jump (T477): toward (`dx`, `dy`), where the client's keys or face point. The server jumps on its world (`Kernel.jump`) and carries the
   * body; no step of the client counts until it lands, and where it lands is the server's. No answer: refused, a correction.
   */
  | { t: 'jump'; dx?: number; dy?: number }
  | { t: 'phrase'; seq: number; tokens: string[] }
  | { t: 'inscribe'; seq: number }
  | { t: 'cast'; seq: number }
  /** An action of an entity's menu (`raccogli`, `apri`, `usa`, `leggi`, `modello:<nome>`…); `strumento` (F) may have none, with nothing in front (T783). */
  | { t: 'action'; seq: number; entity?: number; action: string }
  /** «Altro…»: what the wanderer tries on an entity, on something they carry (`slot`) or on a tile (`col`, `row`), judged by the Council. */
  | { t: 'other'; seq: number; entity?: number; slot?: number; col?: number; row?: number; wanderer?: string; text: string }
  | { t: 'chat'; seq: number; entity: number; text: string }
  /** Words to another wanderer nearby (T43a): a bubble above who speaks, and who is spoken to hears them. */
  | { t: 'say'; seq: number; wanderer: string; text: string }
  /** Something carried (`slot`, `count` of it: all by default) to another wanderer beside them (T43a). */
  | { t: 'give'; seq: number; wanderer: string; slot: number; count?: number }
  /** Something they carry (T39b): `slot` is a slot; `toward` where it goes, `bag` the slot of the bag, `count` how many. */
  | { t: 'item'; seq: number; op: ItemOp; slot: number; toward?: number; bag?: number; count?: number; action?: string }
  /** A container in the world: opened (its content comes in the answer), something taken from it or put into it. */
  | { t: 'container'; seq: number; entity: number; op: 'open' | 'take' | 'put'; slot?: number }
  /** Making something: a known recipe, a free description, or two things carried put together. */
  | { t: 'craft'; seq: number; recipe?: string; text?: string; combine?: [number, number] }
  /**
   * A panel of a module (ADR-0028, ADR-0430): opened from its tab, or closed; something put into or taken from its slot `socket`; what is done
   * on it (`PanelUse`), by the id of the element (`action`): a button, a row of a list or a cell of a grid (`index`, from 1), a line
   * written (`text`), a key (`key`). The server takes only what is done on the panel open to that wanderer, on an element it has.
   */
  | { t: 'panel'; seq: number; panel: string; op: 'open' | 'close' | 'put' | 'remove' | PanelUse['op']; socket?: string; slot?: number; action?: string; index?: number; text?: string; key?: string }
  /** An action learned on a kind of terrain, done on a tile (ADR-0029). */
  | { t: 'tile'; seq: number; col: number; row: number; action: string }
  /**
   * The master's branch (T42b), whole: every file it changes against the main line (null: deleted), and the hash of the
   * main line's version it was changed from (null: it was not there), to tell what the world changed meanwhile.
   */
  | { t: 'branch'; seq: number; files: FileChanges; base: Record<string, string | null> }
  /** The master publishes their branch: it goes into the world, for everyone. */
  | { t: 'publish'; seq: number }
  /** The master follows a player (T42c): what is sent is what is around them; without `id`, around the master again. */
  | { t: 'follow'; seq: number; id?: string }
  /** The master talks to an agent of the Council in the corona (T42e): what it makes goes on their branch. */
  | { t: 'agent'; seq: number; agent: string; text: string }
  /** The master gives credits by hand (ADR-0104), within the day's cap. */
  | { t: 'recharge'; seq: number; wanderer: string; count: number }
  /** The master takes a brought card away from the world (T296, ADR-0172): the card and its copies, with a commit of the kernel. */
  | { t: 'card'; seq: number; op: 'remove'; id: string }
  /** The master takes a file of the universe back from the kernel's seed (T772, ADR-0423), with a commit of the kernel: only its path. */
  | { t: 'seed'; seq: number; path: string }
  /**
   * The master sets the pace of the world (T373, ADR-0188 §3): `normal`, `slow` (`placesPerMinute`, never above the lobby's) or `hold`. Only the
   * master, at a pace of its own (`LIMITS.paceRate`); the answer's `text` is the pace as the world took it.
   */
  | { t: 'pace'; seq: number; mode: string; placesPerMinute?: number }
  /**
   * The master declares a region of the atlas or lets one go (T375, ADR-0188 §5, ADR-0201): the world checks it (`masterRegion`) and writes
   * `world/atlas.json` with a commit of the kernel, without calls. Only the master, at the pace of `pace` (`LIMITS.paceRate`); the answer's `text`
   * is the region as the world wrote it.
   */
  | { t: 'region'; seq: number; op: 'declare'; region: RegionRequest }
  | { t: 'region'; seq: number; op: 'release'; id: string };


/** Files changed: their new text, or null when they are gone. */
export type FileChanges = Record<string, string | null>;

/** What can be done with something carried: use, hold, wear or take off (T290), drop, move, put into or take from a bag, a learned action. */
export type ItemOp = 'use' | 'wield' | 'wear' | 'put_down' | 'move' | 'to_bag' | 'from_bag' | 'action';

/** A container as the wanderer sees it once open; `open` when this answer opened it. */
export interface ContainerView {
  entity: number;
  inv: Inventory;
  open?: boolean;
}

export type ServerMsg =
  /**
   * Coming in: the files (a player gets only what a client draws and walks with, `playerFiles`), whether this
   * wanderer is the master (T41) and, only for the master, the platform fee their console shows (ADR-0132), the Council's feed so far and their branch (T42b); the
   * master's updates say (`players`) every player connected and where they are, when it changes (T42c).
   */
  | ({ t: 'welcome'; id: string; name: string; profile?: Profile; repaired?: string[]; settings?: { ok: boolean; reason?: string; repaired?: string[] }; anonymous?: true; master?: true; fee?: number; council?: FeedEntry[]; branch?: FileChanges; files: FileMap; me: Me; form?: FormView; state: MyState; chunks: ChunkView[]; entities: EntityView[]; wanderers: OtherView[]; players?: PlayerSpot[]; broken?: BrokenCard[]; pace?: WorldPace; wind?: WindView } & Clock)
  /**
   * `wind` (T484, ADR-0255): the coarse wind around the wanderer (`WindView`: one cell every three tiles, two signed bytes a cell), in
   * `welcome` and in `update` at most twice a second of the world and only when it changed; `null` when the world has no wind any more.
   * Nothing else of the automata leaves the server (rule 8f, V-049).
   * `ambient` (T774, ADR-0427): what the places around the wanderer look like of what the modules asked (`AmbientView`: the looks, and which one
   * each place has), as often as the wind and only when it changed; `null` when they look as the hour makes them again. Never who asked it, nor
   * until when (rule 8f, V-069).
   * `panel` (T263, T782, ADR-0430): the panel open to this wanderer and what it shows, only the fields its elements name (`PanelView`), when it
   * changed: at an opening all of them, then those that changed; `null` when none is open any more. Whatever opened it, theirs alone.
   * `cues` (T784, ADR-0439): the sounds and the effects the modules made around the wanderer since the last update (`WorldCue`: which one of the
   * library or of the closed list, its seed or its colour, size and seconds, where), at most `LUA_LIMITS.cues.update`. Once: never in
   * `welcome`, never said again. Not who asked, nor for whom (rule 8f, V-077).
   * `opened` (T782): a container the world opened to this wanderer outside what they do (`world.open` in an event they caused).
   * `pace` (T373): the pace of the world, to every client, in `welcome` when it is not `normal` and in `update` when it changes: the HUD says
   * that the world is held, outside the world (D54.4).
   * `broken` (T296, ADR-0172): the brought cards that do not work in the world, when the list changes: every client draws the generic of their
   * class in their place, as the world does, and the master's console shows why.
   */
  /** `ack` (T658): with `me`, the last step of this client the server had read when it had them there. */
  | ({ t: 'update'; me?: Me; ack?: number; state?: MyState; chunks?: ChunkView[]; entities?: EntityView[]; gone?: number[]; wanderers?: OtherView[]; departed?: string[]; players?: PlayerSpot[]; notices?: Notice[]; broken?: BrokenCard[]; pace?: WorldPace; wind?: WindView | null; ambient?: AmbientView | null; panel?: PanelView | null; opened?: ContainerView; cues?: WorldCue[] } & Clock)
  /**
   * The step was not possible (too fast, through a wall), or the world moved them (T442: a hull's push, over the side): the wanderer is here; on a
   * deck, there on it too; and what carries them now (T511), or nothing: a correction that lets them go comes before the update that would say it.
   */
  | ({ t: 'correction'; seq: number; x: number; y: number; carrier?: CarrierView; posture?: PostureComp } & OnDeck)
  /**
   * What came of a message: what the world said back meanwhile, and the answer if there is one; the container it
   * opened or changed, with what is in it, and the slot of a bag it opened.
   */
  | { t: 'result'; seq: number; ok: boolean; text?: string; profile?: Profile; form?: FormView; done?: string; messages?: string[]; dialogues?: Dialog[]; reason?: string; container?: ContainerView; bag?: number }
  | { t: 'refusal'; reason: string }
  /** The world's process has stopped, went on, or started again (T127): the client stays, and after `restarted` comes in again. */
  | { t: 'world'; state: 'stopped' | 'resumed' | 'restarted'; text: string }
  /** What the Council said meanwhile (T41): only to the master, never to a player. */
  | { t: 'council'; entries: FeedEntry[] }
  /** The world's files changed (the Council, a publication: T42b); a player hears only of those its client has. */
  | { t: 'file'; files: FileChanges }
  /** What the Council made on the master's branch (T42e): only to the master, the files it changed there. */
  | { t: 'branch'; files: FileChanges };

/** What another wanderer did to this one (T43a, T43b), what death cost them (T43c), or credits notice (T45d). */
export interface Notice {
  /** `world` (T442): words of the world to this wanderer outside what they do (a hull that bumps, a helm let go). */
  type: 'say' | 'give' | 'other' | 'death' | 'credits' | 'world';
  from: string;
  name: string;
  text: string;
  /** A death (T44c): what it took, and where the wanderer wakes up. */
  lost?: string[];
  where?: 'here' | 'square';
  /** Why, when the credits or the cap are exhausted (T45d). */
  reason?: 'exhausted' | 'cap';
  /** How words of the world are said (T442). */
  tone?: 'info' | 'warn' | 'good';
}

/** A line someone (or something) said back, as the game shows it in its dialog box. */
export interface Dialog {
  speaker?: string;
  text: string;
}

/** One side of a link between a client and the server. */
export interface Link<In, Out> {
  send(msg: Out): void;
  onMessage(fn: (msg: In) => void): void;
  onClose(fn: () => void): void;
  close(): void;
}

export type ServerLink = Link<ClientMsg, ServerMsg>;
export type ClientLink = Link<ServerMsg, ClientMsg>;

/**
 * Two ends of a link in the same process (the tests' transport): what one sends the other receives at once,
 * through JSON as on the wire, so nothing that would not survive the network gets through.
 */
export function fakeLink(): { server: ServerLink; client: ClientLink } {
  type End = { fns: Array<(m: any) => void>; closes: Array<() => void> };
  const a: End = { fns: [], closes: [] };
  const b: End = { fns: [], closes: [] };
  let open = true;
  const close = () => {
    if (!open) return;
    open = false;
    for (const f of [...a.closes, ...b.closes]) f();
  };
  const end = (mine: End, theirs: End) => ({
    send: (msg: unknown) => {
      if (!open) return;
      const wire = JSON.parse(JSON.stringify(msg));
      for (const f of theirs.fns) f(wire);
    },
    onMessage: (fn: (m: any) => void) => void mine.fns.push(fn),
    onClose: (fn: () => void) => void mine.closes.push(fn),
    close,
  });
  return { server: end(a, b), client: end(b, a) };
}
