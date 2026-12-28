// The server of a multiplayer game (T38, ADR-0058): the only source of truth. It holds the kernel (headless, as
// in the tests), takes a link per client, gives each one the world as it is when it comes in, then about ten
// times a second what changed near its wanderer. A client says where its wanderer went and what they do; the
// server checks the step with the kernel's collision and pace and corrects it, and answers every action with
// what came of it. No DOM, no network here: the links are given (WebSocket in server/session.ts, fake in tests).

import type { Kernel } from '../kernel/kernel';
import { AGENTS, type AgentId, type FeedEntry } from '../kernel/agents/council';
import { allowedPath } from '../kernel/paths';
import { SEA_DRAFT } from '../kernel/relief';
import type { FileMap } from '../kernel/types';
import { readWandererState, SOLO, validWandererId, type Profile } from '../kernel/wanderers';
import { accountWanderer, type Account, type Verifier } from './account';
import { playerChanges, playerFiles } from './files';
import { hashStr, hex } from '../kernel/rng';
import { equippedItem, shownInventory, type Inventory } from '../kernel/inventory';
import { wornItems } from '../kernel/wearing';
import { isThing, PUT_DOWN, thingSeed } from '../kernel/moving';
import { shownFitted } from '../kernel/fitted';
import type { PersonShown } from '../kernel/glance';
import { shownWords } from '../kernel/netspots';
import { shownWreck } from '../kernel/wreck';
import { CLIMB_ACTION } from '../kernel/climb';
import { DIVE_ACTION, DIVE_WORDS, diveGrain, SURFACE_ACTION } from '../kernel/dive';
import { DOOR_ACTION, readFlips } from '../kernel/doors';
import { offDeck } from '../kernel/vehicle';
import { shownSpend } from '../kernel/ai/usage';
import { ENTITY_PARTS, shownRune, type OnDeck, type ClientMsg, type FileChanges, type ItemOp, type Dialog, type FormView, type Me, type MyState, type Notice, type OtherView, type ChunkView, type ServerLink, type ServerMsg, type EntityView } from './protocol';
import { WIND_VIEW } from '../kernel/wind';
import { readUncovered, uncoveredKey } from '../kernel/cover';
import { worksView } from '../kernel/seatworks';
import { underView } from '../kernel/netunder';
import { siteView } from '../kernel/netsite';
import { SWITCH_ACTION, trackView } from '../kernel/track';
import { LUA_LIMITS } from '../kernel/contract';
import type { WorldCue } from '../kernel/cues';
import { PANEL_WORDS, type PanelUse, type PanelView } from '../kernel/modulepanel';

export interface SessionOptions {
  /** Updates per second to every client. */
  hz?: number;
  /** How far (tiles) a client sees entities and other wanderers. */
  near?: number;
  /** How far (tiles) a wanderer reaches the entities they act on. */
  reach?: number;
  /**
   * Accounts (T44b): with a verifier, who comes in is the account their token proves (`join.token`), not the id they say.
   * Without one the id goes as they say it, which is why server/session.ts lets in only this machine then (T120, ADR-0102).
   */
  verify?: Verifier;
  /** The account of whoever runs this server: they are the master `io` of the universes made before accounts (T44b). */
  masterUid?: string;
}

/** What the Council is not there for, for a client's state (T665): nothing when it is there for everything. */
const absentOf = (tasks: string[]): { absent?: string[] } => (tasks.length ? { absent: tasks } : {});

/** Seconds of walking a client may send at once (the network bunches steps): more than that is too fast. */
const BURST = 0.5;
/** A step a little faster than the pace still passes (timing of the client's frames). */
const TOLERANCE = 1.15;
/**
 * At most this many seconds of a silence of the world are given back to who walked through it (T656): the world's watcher kills a process silent
 * longer than this (`WORLD_TIMES.kill`), and the client's steps farther than `FAR` are not walked anyway.
 */
const STALL_CREDIT = 45;
/**
 * For how many ticks after a silence its walk is kept (T656): in the world's process the timer that finds the silence runs before the channel
 * hands over the steps that waited through it, so they are read a tick or two later. Half a second.
 */
const STALL_TICKS = 30;
/** How far the server's position may be from the claimed one before the client is corrected. */
const CORRECT = 0.05;
/**
 * A step claimed this far from where the wanderer is was not walked: it was sent before the world carried them
 * elsewhere (T39), or it is a lie. Either way they stay where they are and the client is told.
 */
const FAR = 8;

/** What the Council said that the master has not heard yet: older words are dropped past this. */
const FEED_KEEP = 400;

/**
 * How much a wanderer may ask of the world (T129, ADR-0107), well above what the game sends: 20 steps a second and a few
 * actions. Credit is per wanderer, not per link: coming back in does not fill it again.
 */
export const LIMITS = {
  /** Messages a second, and how many may come at once. */
  rate: 60,
  burst: 120,
  /** What may call the models (`heavy`): one every two seconds, and how many may come at once. */
  heavyRate: 0.5,
  heavyBurst: 20,
  /**
   * Taking a thing of the world and putting one down (T292, ADR-0168): the ways around it are walked again (a few milliseconds each), so
   * at most this many a second, and how many may come at once. Nobody playing gets near it.
   */
  moveRate: 4,
  moveBurst: 8,
  /**
   * Opening and shutting a door of a complex (T726, ADR-0393): its collision is made again (a few milliseconds on a block), so at most this
   * many a second, and how many may come at once. Nobody playing gets near it.
   */
  doorRate: 2,
  doorBurst: 6,
  /**
   * What is done on the panel of a module (T782, ADR-0430): each press runs its Lua. A press, a row, a cell, a key, a tab opened: at most this
   * many a second (the Contract's `uses`: a key held is said again as often), and how many may come at once; a line written, fewer.
   */
  panelRate: LUA_LIMITS.panels.uses.value,
  panelBurst: 2 * LUA_LIMITS.panels.uses.value,
  lineRate: LUA_LIMITS.panels.written.value,
  lineBurst: 2 * LUA_LIMITS.panels.written.value,
  /**
   * Where a wanderer points (T783, ADR-0433): the client says it ten times a second and once more with a press, the server hears twice the ten; past
   * them what is said of it is dropped, never what they hold or pressed.
   */
  aimRate: 2 * LUA_LIMITS.input.aims.value,
  aimBurst: 2 * LUA_LIMITS.input.aims.value,
  /**
   * The master changing the pace of the world (T373, ADR-0188 §3) or declaring a region of the atlas (T375: a commit each): one every five seconds,
   * and how many may come at once, the two together.
   */
  paceRate: 0.2,
  paceBurst: 4,
  /** A wanderer's requests running at once; the others wait their turn, up to this many. Nobody else's wait for them. */
  atOnce: 2,
  waiting: 8,
  /** Refusals owed (they fade at `rate`) before the link is closed: nobody playing gets near this. */
  flood: 600,
  /** Words sent to the Council: what the game's fields let through (160-300) fits. The name of who comes in, too. */
  text: 500,
  agentText: 2000,
  name: 64,
} as const;

/** What a wanderer has left to ask with (see `LIMITS`), and their requests to the Council. */
interface Pace {
  msgs: number;
  heavy: number;
  moves: number;
  /** Doors opened and shut (T726). */
  doors: number;
  /** What is done on a panel, and the lines written in one (T782). */
  uses: number;
  lines: number;
  /** The times they say where they point (T783). */
  aims: number;
  /** Changes of the world's pace (T373): the master's alone. */
  paceChanges: number;
  refused: number;
  running: number;
  queue: Array<{ c: Client; msg: ClientMsg }>;
}

const SLOW_DOWN = 'stai andando troppo in fretta: aspetta un momento';

/** What the wire says of a region the master declares (T375), cut down to its fields, each of its type; the kernel checks the rest. */
function regionAsked(raw: unknown): Record<string, unknown> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const text = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : undefined);
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
  const center = Array.isArray(r.center) && r.center.length === 2 ? [num(r.center[0]), num(r.center[1])] : undefined;
  return { id: text(r.id, 64), name: text(r.name, 200), description: text(r.description, 600), center, radius: num(r.radius), kind: text(r.kind, 16), environment: text(r.environment, 120), gravity: num(r.gravity), air: typeof r.air === 'boolean' ? r.air : undefined, roughness: text(r.roughness, 16) };
}

/** Words from the wire, as long as they may be. */
const words = (v: unknown) => String(v ?? '').slice(0, LIMITS.text);

/**
 * The messages that may call the models (or write the wanderer's state, `profile`). Everything else the kernel does at once
 * and alone: `action` only for the actions that ask the Narrator, so picking things up never waits for a chat.
 */
/** What takes a thing of the world or puts something down (T292): `LIMITS.moveRate`. */
function moves(msg: ClientMsg): boolean {
  return (msg.t === 'action' && msg.action === 'prendi') || (msg.t === 'tile' && msg.action === PUT_DOWN) || (msg.t === 'item' && msg.op === 'put_down');
}

/**
 * What opens or shuts a door of a complex (T726): `LIMITS.doorRate`. And what turns a switch of the rails (T737): the places whose tracks
 * meet there are drawn again and sent again, so at the same pace.
 */
function turnsDoor(msg: ClientMsg): boolean {
  return msg.t === 'tile' && (msg.action === DOOR_ACTION || msg.action === SWITCH_ACTION);
}

/** What is done on the panel of a module (T782): `LIMITS.panelRate`, and a line written in one `LIMITS.lineRate`. Closing it is always let through. */
const usesPanel = (msg: ClientMsg): boolean => msg.t === 'panel' && msg.op !== 'close' && msg.op !== 'text';
const writesLine = (msg: ClientMsg): boolean => msg.t === 'panel' && msg.op === 'text';

/** What a client heard of its panel when nothing is known of it: an opening no panel has. The next update says what is open, or that nothing is. */
const PANEL_UNHEARD = { n: 0, fields: new Map<string, string>() };

/** The operations of a panel that act on one of its elements (`Kernel.usePanel`). */
const PANEL_OPS: ReadonlySet<string> = new Set<PanelUse['op']>(['button', 'select', 'text', 'cell', 'key']);

function heavy(msg: ClientMsg): boolean {
  switch (msg.t) {
    case 'chat':
    case 'other':
    case 'cast':
    case 'agent':
    case 'profile':
      return true;
    case 'craft':
      return typeof msg.recipe !== 'string';
    case 'action':
      return msg.action === 'leggi' || msg.action === 'esamina' || msg.action === 'parla';
    default:
      return false;
  }
}

export { playerChanges, playerFiles };

/** Files with changes on top (null: gone). */
export function withChanges(files: FileMap, changes: FileChanges): FileMap {
  const out = { ...files };
  for (const [p, v] of Object.entries(changes)) {
    if (v === null) delete out[p];
    else out[p] = v;
  }
  return out;
}

/** What changed from one set of files to the next. */
export function changesBetween(a: FileMap, b: FileMap): FileChanges {
  const out: FileChanges = {};
  for (const [p, v] of Object.entries(b)) if (a[p] !== v) out[p] = v;
  for (const p of Object.keys(a)) if (b[p] === undefined) out[p] = null;
  return out;
}

/** The hash of a file's text as a branch's base says it (null: there was no such file). */
export const fileHash = (text: string | undefined): string | null => (text === undefined ? null : hex(hashStr(text)));

/** The branch of the universe's repository where the master's changes wait to be published (T42b). */
export const BRANCH = 'master';
/** At most this many files in a branch, each at most this long. */
const BRANCH_FILES = 2000;
const BRANCH_TEXT = 4 * 1024 * 1024;

/** A branch from the wire: paths a universe may hold (ADR-0103), texts or null; undefined if anything is not so. */
export function cleanBranch(files: unknown): FileChanges | undefined {
  if (!files || typeof files !== 'object' || Array.isArray(files)) return undefined;
  const entries = Object.entries(files as Record<string, unknown>);
  if (entries.length > BRANCH_FILES) return undefined;
  const out: FileChanges = {};
  for (const [p, v] of entries) {
    if (!allowedPath(p)) return undefined;
    if (v !== null && (typeof v !== 'string' || v.length > BRANCH_TEXT)) return undefined;
    out[p] = v;
  }
  return out;
}

/**
 * A message's sequence number: only a number. `Number()` on what comes from the wire can throw: an object whose `toString` and `valueOf` are not
 * functions cannot become a primitive, and JSON can write one (V-021).
 */
const seqOf = (msg: unknown): number => {
  const seq = (msg as { seq?: unknown } | null)?.seq;
  return typeof seq === 'number' && Number.isFinite(seq) ? seq : 0;
};

/** The first files of a list, for a commit's message. */
const listOf = (paths: string[]) => paths.slice(0, 6).join(', ') + (paths.length > 6 ? '…' : '');
const round = (v: number) => Math.round(v * 1000) / 1000;
/** How far from the ground of their tile the feet of a wanderer are before their height goes to who sees them (T735, `OtherView.z`): the slab of a lane is the ground. */
const FEET_SLACK = 0.1;
/** An index from the wire: an integer, or -1 (which no slot is). */
const int = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) ? v : -1);

/** An answer that is both a verdict and words (a free craft that did not come off still tells why). */
class Said {
  constructor(
    readonly ok: boolean,
    readonly text: string,
  ) {}
}

/** What the world says back while a wanderer acts: messages, dialogs, the container or bag it opened. */
interface Acted<T> {
  ok: boolean;
  value?: T;
  messages: string[];
  dialogues: Dialog[];
  opened?: number;
  bag?: number;
}

interface Answer {
  ok: boolean;
  value?: unknown;
  /** The profile as it was repaired (T44a), and the wanderer's look with it. */
  profile?: Profile;
  form?: FormView;
  /** What the Council made of a request (T42e). */
  done?: string;
  messages?: string[];
  dialogues?: Dialog[];
  reason?: string;
  opened?: number;
  bag?: number;
  /** A container changed by the action (taken from, put into): its content goes with the answer. */
  box?: number;
}

interface Client {
  id: string;
  link: ServerLink;
  /** Tiles the wanderer may still walk now. */
  budget: number;
  /** Ticks for which the walk a silence gave (`stalled`) is kept above the burst (T656): the steps of the silence come in just after it. */
  stallTicks?: number;
  /** The last step heard (T442): a correction the world makes (a hull's push, over the side) answers it, so that the client takes it. */
  stepSeq: number;
  /**
   * The latest correction sent (T658), by the step it answered: a step that says it was sent before the client heard it (`heard`) is not walked.
   * After a silence of the world the client's steps still under way went on from where the correction took them back, and the wanderer walked on
   * by themselves.
   */
  corrected?: number;
  /** The last step claimed while the server carried the body (T477: a jump, a climb), looked at once it has landed. */
  claim?: { seq: number; x: number; y: number };
  /** The server carried the body at the last tick (T477): when it stops, the client hears where it landed. */
  carried?: boolean;
  me?: string;
  state?: string;
  chunks: Map<string, number>;
  /** The strata of each place as last sent (T418): sent again only when the place has others (its plan's in place of its draft's). */
  strata?: Map<string, string[]>;
  /** The base relief levels of each place as last sent in a true-relief world (T475): sent once per chunk, or again if the relief changes. */
  relief?: Map<string, Int16Array>;
  /** The seabed levels of each place as last sent in a true-relief world (T480): sent once per chunk, or again if the bed changes. */
  bed?: Map<string, Int16Array>;
  /** What the client knows of each entity in sight: what it is, and where it last was (on a deck, a vehicle's way: T442). */
  things: Map<number, { look: string; at: string }>;
  others: Map<string, string>;
  /** The master follows this player (T42c): what they get is what is around them. */
  watch?: string;
  /** The players connected, as the master last heard of them. */
  players?: string;
  /** The brought cards that do not work in the world, as this client last heard of them (T296). */
  broken?: string;
  /** The pace of the world, as this client last heard of it (T373). */
  paceSeen?: string;
  /** The coarse wind as this client last heard of it (T484) and the slice of the world's time it was looked at in. */
  windSeen?: string;
  windSlice?: number;
  /** The ambience around as this client last heard of it (T774). */
  ambientSeen?: string;
  /** The panel before its wanderer as this client last heard of it (T782): which opening, and each field it shows as JSON. */
  panelSeen?: { n: number; fields: Map<string, string> };
  /** A container the world opened to them outside what they do (T782): with the next update. */
  opened?: number;
  /** The sounds and the effects around them since the last update (T784). */
  cues: WorldCue[];
  /** What the other wanderers did to this one since the last update (T43a). */
  notices: Notice[];
  /** Spending ceiling for this session in USD (T45d: lobby). */
  cap?: number;
  pace: Pace;
}

export class SessionServer {
  private clients = new Map<string, Client>();
  private inbox: Array<{ c: Client; msg: ClientMsg }> = [];
  /** By wanderer, outliving their link until it is full again. */
  private paces = new Map<string, Pace>();
  private since = 0;
  /** The Council's feed since the last update, for the masters connected. */
  private voices: FeedEntry[] = [];
  /**
   * The master's branch (T42b): the files they changed and try alone, and the main line's version each was changed
   * from. The world does not have them until they publish.
   */
  private branch: { files: FileChanges; base: Record<string, string | null> } = { files: {}, base: {} };
  /** The kernel of the master's branch, where their requests to the Council run (T42e), and the queue of those requests. */
  private forked?: Promise<Kernel>;
  private asking: Promise<unknown> = Promise.resolve();
  /** The world's files as the clients last heard of them (a copy: the kernel's may be the repository's working files, written in place). */
  private told: FileMap;
  readonly hz: number;
  readonly near: number;
  readonly reach: number;
  private verify?: Verifier;
  private masterUid?: string;
  /** The wanderers whose account is anonymous (T44b), as they last came in: they play with the local models only. */
  private anonymous = new Set<string>();
  /** Who the world is acting as now, while a message of theirs runs (`act`): what it says them goes in the answer. */
  private acting?: string;

  constructor(
    readonly kernel: Kernel,
    opts: SessionOptions = {},
  ) {
    this.hz = opts.hz ?? 10;
    this.near = opts.near ?? 24;
    this.reach = opts.reach ?? 3;
    this.verify = opts.verify;
    this.masterUid = opts.masterUid;
    this.told = { ...kernel.files };
    kernel.connectedWanderers = () => this.connected();
    // With accounts the server is public and its key is its owner's: what the whole world asks needs someone to pay for it (V-023).
    kernel.commonNeedsPayer = !!opts.verify;
    kernel.bus.on('council', (e: FeedEntry) => {
      this.voices.push(e);
      if (this.voices.length > FEED_KEEP) this.voices.shift();
    });
    // Words and gifts between wanderers (T43a): who they were for hears of them with the next update.
    const notify = (type: Notice['type']) => (e: { da?: unknown; a?: unknown; testo?: unknown }) => {
      const to = typeof e?.a === 'string' ? this.clients.get(e.a) : undefined;
      const from = String(e?.da ?? '');
      if (to && to.notices.length < 50) to.notices.push({ type, from, name: kernel.wanderers().find((w) => w.id === from)?.name ?? from, text: String(e?.testo ?? '') });
    };
    kernel.bus.on('wanderer:said', notify('say'));
    kernel.bus.on('wanderer:gave', notify('give'));
    kernel.bus.on('wanderer:acted', notify('other'));
    // A wanderer pushed by another (T43b) walks back only with the credit of their steps from now on.
    kernel.bus.on('wanderer:pushed', (e: { id?: unknown }) => {
      const c = typeof e?.id === 'string' ? this.clients.get(e.id) : undefined;
      if (!c) return;
      c.budget = 0;
      // Where the world put them (T442: a hull's push, over the side), said now: a client standing still sends no step to correct.
      this.correct(c, c.stepSeq);
    });
    // Words of the world to a wanderer outside what they do (T442: a hull that bumps, a helm let go): what they do brings its own in the answer.
    kernel.bus.on('wanderer:told', (e: { id?: unknown; text?: unknown; tone?: unknown }) => {
      const c = typeof e?.id === 'string' ? this.clients.get(e.id) : undefined;
      if (!c || this.acting === c.id || typeof e.text !== 'string' || c.notices.length >= 50) return;
      const tone = e.tone === 'warn' || e.tone === 'good' ? e.tone : 'info';
      c.notices.push({ type: 'world', from: '', name: '', text: e.text.slice(0, 300), tone });
    });
    // A container the world opens to a wanderer outside what they do (T782: `world.open` in an event they caused, an action the Council judged):
    // to them alone, with the next update; what they do now brings it in its answer. A panel needs no word of its own: `panelChange` says it.
    kernel.bus.on('ui:container', (e: { id?: unknown; chi?: unknown }) => {
      const c = typeof e?.chi === 'string' ? this.clients.get(e.chi) : undefined;
      if (c && this.acting !== c.id && Number.isInteger(e.id)) c.opened = e.id as number;
    });
    // A sound or an effect of a module (T784, ADR-0439): to who is near it, or follows somebody who is, with the next update; so many and no more.
    kernel.bus.on('world:cue', (cue: WorldCue) => {
      for (const c of this.clients.values()) {
        const at = (c.watch && kernel.wandererAt(c.watch)) || kernel.wandererAt(c.id);
        if (at && c.cues.length < LUA_LIMITS.cues.update.value && Math.hypot(at.x - cue.x, at.y - cue.y) <= LUA_LIMITS.cues.reach.value) c.cues.push(cue);
      }
    });
    // A wanderer who died in the world (T43c) wakes up where the verdict says, with the words of their new life.
    kernel.bus.on('wanderer:died', (e: { id?: unknown; causa?: unknown; testo?: unknown; perso?: unknown; dove?: unknown }) => {
      const c = typeof e?.id === 'string' ? this.clients.get(e.id) : undefined;
      if (!c) return;
      c.budget = 0;
      c.me = undefined;
      c.state = undefined;
      if (c.notices.length < 50) c.notices.push({ type: 'death', from: c.id, name: String(e?.causa ?? 'ferite'), text: String(e?.testo ?? ''), lost: Array.isArray(e?.perso) ? e.perso.map(String) : [], where: e?.dove === 'square' ? 'square' : 'here' });
    });
    // Exhausted credits or spending ceiling reached (T45d: lobby).
    kernel.bus.on('credits:exhausted', (e: { id?: unknown; motivo?: unknown }) => {
      const reason = e?.motivo === 'tetto' ? 'cap' : 'exhausted';
      // Where the master pays (T372, ADR-0188) their purse is everyone's: when it is empty, everyone hears it.
      const everyone = kernel.masterPays() && e?.id === kernel.masterId();
      for (const c of everyone ? this.clients.values() : [typeof e?.id === 'string' ? this.clients.get(e.id) : undefined]) {
        if (!c || c.notices.length >= 50) continue;
        const own = c.id === e?.id;
        c.notices.push({
          type: 'credits',
          from: 'server',
          name: reason,
          reason,
          text: !own
            ? reason === 'cap'
              ? 'Il master ha raggiunto il tetto di spesa che si era fissato: da ora le richieste di tutti useranno i modelli locali.'
              : 'I crediti del master, che paga questa partita, sono esauriti: da ora le richieste di tutti useranno i modelli locali.'
            : reason === 'cap'
              ? `Hai raggiunto il tetto di crediti fissato per questa sessione nella lobby: ${everyone ? 'le richieste di tutti, che paghi tu,' : 'le tue richieste'} useranno i modelli locali.`
              : `I tuoi crediti sono esauriti: ${everyone ? 'le richieste di tutti, che paghi tu,' : 'le tue richieste'} useranno i modelli locali.`,
        });
      }
    });
  }

  /** The master's branch now: what they changed that the world does not have yet. */
  branchFiles(): FileChanges {
    return { ...this.branch.files };
  }

  /** A branch kept on disk (the server started again): changed from the main line as it is now. */
  restoreBranch(files: FileChanges): void {
    const clean = cleanBranch(files) ?? {};
    this.branch = { files: clean, base: Object.fromEntries(Object.keys(clean).map((p) => [p, fileHash(this.kernel.files[p])])) };
  }

  /** The wanderers connected now. */
  connected(): string[] {
    return [...this.clients.keys()];
  }

  get clientCount(): number {
    return this.clients.size;
  }

  /** Whether a wanderer plays as an anonymous account (T44b, T45a): what they ask is made with the local models. */
  isAnonymous(id: string | undefined): boolean {
    return !!id && (this.anonymous.has(id) || this.kernel.isAnonymous(id));
  }

  /** The wanderer of an account: the uid's, but the server's own account is the master `io` of a universe made before accounts. */
  private wandererOf(a: Account): string {
    if (!a.anonymous && this.masterUid && a.uid === this.masterUid && this.kernel.isMaster(SOLO)) return SOLO;
    return accountWanderer(a.uid);
  }

  /**
   * A new link: the client says who it is (`join`), then it is a wanderer of this world until the link closes. With
   * accounts (T44b) its token is verified first; what it sends meanwhile is not heard.
   */
  connect(link: ServerLink): void {
    let client: Client | undefined;
    let entering = false;
    let closed = false;
    // What comes from the wire never throws out of here: in the world's process this is the channel's listener, and nothing is above it (V-021).
    const admit = (who: () => Client | undefined) => {
      try {
        client = who();
      } catch (e) {
        this.kernel.log('sessione', `ingresso rifiutato: ${(e as Error).message}`);
        link.send({ t: 'refusal', reason: 'il viandante non può entrare' });
      }
      if (!client) link.close();
    };
    link.onMessage((msg) => {
      if (client) {
        this.hear(client, msg);
        return;
      }
      if (msg?.t !== 'join' || entering) return;
      const cap = typeof (msg as { cap?: number }).cap === 'number' && Number.isFinite((msg as { cap?: number }).cap) ? (msg as { cap?: number }).cap : undefined;
      const settings = (msg as { settings?: unknown }).settings;
      if (!this.verify) {
        admit(() => this.join(link, msg.id, msg.name, msg.profile, undefined, cap, settings));
        return;
      }
      entering = true;
      const token = typeof msg.token === 'string' ? msg.token : '';
      void (token ? this.verify(token).catch(() => undefined) : Promise.resolve(undefined)).then((a) => {
        if (closed) return;
        if (!a || typeof a.uid !== 'string' || !a.uid) {
          link.send({ t: 'refusal', reason: token ? 'accesso non valido o scaduto: entra di nuovo' : 'serve un account per entrare' });
          return link.close();
        }
        const id = this.wandererOf(a);
        // The account's name only names a wanderer who is new: one who has been here keeps the name they chose.
        const known = !!readWandererState(this.kernel.files, id);
        if (a.anonymous) this.anonymous.add(id);
        else this.anonymous.delete(id);
        admit(() => this.join(link, id, known ? msg.name : (a.name ?? msg.name), msg.profile, a.anonymous, cap, settings));
      });
    });
    link.onClose(() => {
      closed = true;
      if (!client || this.clients.get(client.id) !== client) return;
      this.clients.delete(client.id);
      this.kernel.setRemote(client.id, false);
      // What they carry stays theirs, saved; their entity leaves the world (`me` stays, without a client).
      this.kernel.removeWanderer(client.id);
      // Nobody left: the match is over, and whoever enters first, if it is the master, may set the knobs again (T247, ADR-0133).
      if (!this.clients.size) this.kernel.unlockSettings();
    });
  }

  private join(link: ServerLink, id: unknown, name: unknown, profile: unknown, anonymous?: boolean, cap?: number, settings?: unknown): Client | undefined {
    if (!validWandererId(id)) {
      link.send({ t: 'refusal', reason: 'id del viandante non valido' });
      return undefined;
    }
    if (this.clients.has(id)) {
      link.send({ t: 'refusal', reason: 'questo viandante è già nel mondo' });
      return undefined;
    }
    if (anonymous !== undefined) {
      if (anonymous) this.anonymous.add(id);
      else this.anonymous.delete(id);
    }
    // The settings come in with the master, before anything else of the match (T247, ADR-0133): this is sync, so nobody slips in between.
    const applied = settings === undefined ? undefined : this.kernel.isMaster(id) ? this.kernel.applySettings(settings) : { ok: false, motivo: 'solo il master regola il mondo' };
    const settled = applied && { ok: applied.ok, ...(applied.motivo ? { reason: applied.motivo } : {}), ...('riparati' in applied && applied.riparati ? { repaired: applied.riparati } : {}) };
    // The master's minimum: what is asked below it does not enter; asking nothing, or 0 (the local models), spends nothing of the world's.
    // Where the master pays (T372, ADR-0188) a player's ceiling counts for nothing: only the master's own is held to it.
    const least = this.kernel.config.ai.minimums?.cap;
    const ownPurse = !this.kernel.masterPays() || this.kernel.isMaster(id);
    if (ownPurse && typeof cap === 'number' && cap > 0 && least !== undefined && cap < least && !this.isAnonymous(id)) {
      link.send({ t: 'refusal', reason: `il master chiede un tetto di almeno ${least}: alzalo, o gioca con i modelli locali` });
      return undefined;
    }
    if (this.kernel.addWanderer(id, typeof name === 'string' ? name.slice(0, LIMITS.name) : undefined, anonymous) === undefined) {
      link.send({ t: 'refusal', reason: 'il viandante non può entrare' });
      return undefined;
    }
    this.kernel.setRemote(id, true);
    // What they ask to spend is theirs to lower, not to raise: it adds to the world's budgets, so never more than they have (T120). Where
    // the master pays, a player spends nothing of theirs: their ceiling neither limits nor adds, the master's is the one that counts.
    if (ownPurse && typeof cap === 'number' && Number.isFinite(cap) && cap >= 0) {
      this.kernel.setSessionCap(id, this.kernel.sessionCapFor(id, cap));
    }
    // Who they say they are (T44a): repaired against everyone else in the world. A profile already saved stays (T44c): only
    // `profile` changes it, what a browser brings on entering may be another wanderer's.
    const fixed = profile && typeof profile === 'object' && !this.kernel.profileOf(id) ? this.kernel.setProfile(id, profile) : undefined;
    const c: Client = { id, link, budget: this.kernel.paceOf(id) * BURST, stepSeq: 0, chunks: new Map(), things: new Map(), others: new Map(), cues: [], notices: [], cap, pace: this.paceOf(id) };
    this.clients.set(id, c);
    this.kernel.lockSettings();
    const u = this.view(c);
    const w = this.kernel.wanderers().find((x) => x.id === id)!;
    const form = this.formOf(this.kernel.wandererAt(id)?.entity);
    const master = this.kernel.isMaster(id);
    const broken = this.kernel.brokenCards();
    c.broken = JSON.stringify(broken);
    const pace = this.kernel.worldPace();
    c.paceSeen = JSON.stringify(pace);
    link.send({
      t: 'welcome',
      id,
      name: w.name,
      ...(this.kernel.profileOf(id) ? { profile: this.kernel.profileOf(id) } : {}),
      ...(fixed?.riparato.length ? { repaired: fixed.riparato } : {}),
      ...(settled ? { settings: settled } : {}),
      ...(this.isAnonymous(id) ? { anonymous: true as const } : {}),
      ...(master ? { master: true as const, fee: this.kernel.platformFee, council: this.kernel.feed().slice(-FEED_KEEP), ...(Object.keys(this.branch.files).length ? { branch: { ...this.branch.files } } : {}) } : {}),
      ...(form ? { form } : {}),
      tick: u.tick,
      time: u.time,
      files: master ? this.kernel.files : playerFiles(this.kernel.files),
      me: u.me!,
      state: u.state ?? {},
      chunks: u.chunks ?? [],
      entities: u.entities ?? [],
      wanderers: u.wanderers ?? [],
      ...(u.players ? { players: u.players } : {}),
      ...(broken.length ? { broken } : {}),
      ...(pace.mode !== 'normal' ? { pace } : {}),
      ...(u.wind ? { wind: u.wind } : {}),
      ...(u.ambient ? { ambient: u.ambient } : {}),
    });
    return c;
  }

  /**
   * The world stood still for `seconds` it will not simulate (T656: a program of a form held the process; the host catches up only a few ticks).
   * The clients walked meanwhile, and their steps wait in the inbox: each wanderer may spend the walk of those seconds at their pace, no more
   * than they could have walked, so the steps pass instead of being cut and corrected back; the credit of their messages fills for those
   * seconds as well. The world's clock goes on as the clients' does, or
   * every client would be set back by the silence. NaN, negative or infinite seconds change nothing.
   */
  stalled(seconds: number): void {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    const s = Math.min(seconds, STALL_CREDIT);
    for (const c of this.clients.values()) {
      const pace = this.kernel.paceOf(c.id);
      // Added to what is left (T658): silences in a row (the steps of a form, a tick and a form) each give their own, and the steps of the first
      // may come in only after the second; at most `STALL_CREDIT` seconds of walking, and only for `STALL_TICKS` after the last silence.
      c.budget = Math.min(Math.max(0, c.budget) + pace * s * TOLERANCE, pace * (BURST + STALL_CREDIT) + 0.25);
      c.stallTicks = STALL_TICKS;
    }
    // The messages' pace too (ADR-0107): its credit is by the time that passed, which the silence's ticks did not count.
    this.refill(s);
    this.kernel.time += s;
  }

  /** One tick of the world: the clients' messages in the order they came, the kernel, and (at `hz`) the updates. */
  tick(dt: number): void {
    const cap = (c: Client) => this.kernel.paceOf(c.id) * BURST + 0.25;
    // Never lowered here: what a silence gave (`stalled`) is for the steps that waited through it, read below.
    for (const c of this.clients.values()) c.budget = Math.min(c.budget + this.kernel.paceOf(c.id) * dt * TOLERANCE, Math.max(cap(c), c.budget));
    this.refill(dt);
    const inbox = this.inbox;
    this.inbox = [];
    for (const { c, msg } of inbox) {
      if (this.clients.get(c.id) !== c) continue;
      if (!heavy(msg)) void this.handleSafely(c, msg);
      else if (c.pace.queue.length >= LIMITS.waiting) this.answer(c, seqOf(msg), { ok: false, reason: 'troppe richieste in attesa: aspetta le risposte' });
      else {
        c.pace.queue.push({ c, msg });
        this.startWaiting(c.pace);
      }
    }
    // Then the usual burst again (T656), once the steps of the silence had the time to come in: its walk is not kept for later.
    for (const c of this.clients.values()) {
      if (c.stallTicks && c.stallTicks > 0) c.stallTicks--;
      else c.budget = Math.min(c.budget, cap(c));
    }
    this.kernel.tick(dt);
    this.landed();
    this.since += dt;
    if (this.since + 1e-9 < 1 / this.hz) return;
    this.since = 0;
    const voices = this.voices;
    this.voices = [];
    const files = this.kernel.files;
    const changed = changesBetween(this.told, files);
    if (Object.keys(changed).length) this.told = { ...files };
    const paths = Object.keys(changed);
    let shown: FileChanges | undefined;
    for (const c of this.clients.values()) {
      if (voices.length && this.kernel.isMaster(c.id)) c.link.send({ t: 'council', entries: voices });
      // The world's files that changed (the Council, a publication): the master hears of all, a player of what it has.
      if (paths.length) {
        const mine = this.kernel.isMaster(c.id) ? changed : (shown ??= playerChanges(files, paths));
        if (Object.keys(mine).length) c.link.send({ t: 'file', files: mine });
      }
      const u = this.view(c);
      if (u.me || u.state || u.chunks || u.entities || u.gone || u.wanderers || u.departed || u.notices || u.broken || u.pace || u.wind !== undefined || u.ambient !== undefined || u.panel !== undefined || u.opened || u.cues) c.link.send(u);
    }
  }

  private paceOf(id: string): Pace {
    let p = this.paces.get(id);
    if (!p) this.paces.set(id, (p = { msgs: LIMITS.burst, heavy: LIMITS.heavyBurst, moves: LIMITS.moveBurst, doors: LIMITS.doorBurst, uses: LIMITS.panelBurst, lines: LIMITS.lineBurst, aims: LIMITS.aimBurst, paceChanges: LIMITS.paceBurst, refused: 0, running: 0, queue: [] }));
    return p;
  }

  /** A message as it arrives: what is over the wanderer's pace goes no further than this, whatever it is. */
  private hear(c: Client, msg: ClientMsg): void {
    const p = c.pace;
    if (p.msgs < 1) {
      if (++p.refused > LIMITS.flood) {
        c.link.send({ t: 'refusal', reason: 'troppi messaggi: collegamento chiuso' });
        return c.link.close();
      }
      // A step lost is made good by the next one; a jump lost is not made (T477), and the next step puts the client back.
      if (msg && typeof msg === 'object' && msg.t !== 'step' && msg.t !== 'keys' && msg.t !== 'jump') this.answer(c, seqOf(msg), { ok: false, reason: SLOW_DOWN });
      return;
    }
    p.msgs--;
    if (!msg || typeof msg !== 'object') return;
    if (heavy(msg)) {
      if (p.heavy < 1) return this.answer(c, seqOf(msg), { ok: false, reason: SLOW_DOWN });
      p.heavy--;
    }
    if (moves(msg)) {
      if (p.moves < 1) return this.answer(c, seqOf(msg), { ok: false, reason: SLOW_DOWN });
      p.moves--;
    }
    if (turnsDoor(msg)) {
      if (p.doors < 1) return this.answer(c, seqOf(msg), { ok: false, reason: SLOW_DOWN });
      p.doors--;
    }
    if (usesPanel(msg)) {
      if (p.uses < 1) return this.answer(c, seqOf(msg), { ok: false, reason: SLOW_DOWN });
      p.uses--;
    }
    if (writesLine(msg)) {
      if (p.lines < 1) return this.answer(c, seqOf(msg), { ok: false, reason: SLOW_DOWN });
      p.lines--;
    }
    if (msg.t === 'keys' && msg.aim !== undefined) {
      if (p.aims < 1) msg = { ...msg, aim: undefined };
      else p.aims--;
    }
    if (msg.t === 'pace' || msg.t === 'region') {
      if (p.paceChanges < 1) return this.answer(c, seqOf(msg), { ok: false, reason: SLOW_DOWN });
      p.paceChanges--;
    }
    this.inbox.push({ c, msg });
  }

  /** The seconds that passed give credit back; the requests that were waiting go on; who left and owes nothing is forgotten. */
  private refill(dt: number): void {
    for (const [id, p] of this.paces) {
      p.msgs = Math.min(LIMITS.burst, p.msgs + LIMITS.rate * dt);
      p.heavy = Math.min(LIMITS.heavyBurst, p.heavy + LIMITS.heavyRate * dt);
      p.moves = Math.min(LIMITS.moveBurst, p.moves + LIMITS.moveRate * dt);
      p.doors = Math.min(LIMITS.doorBurst, p.doors + LIMITS.doorRate * dt);
      p.uses = Math.min(LIMITS.panelBurst, p.uses + LIMITS.panelRate * dt);
      p.lines = Math.min(LIMITS.lineBurst, p.lines + LIMITS.lineRate * dt);
      p.aims = Math.min(LIMITS.aimBurst, p.aims + LIMITS.aimRate * dt);
      p.paceChanges = Math.min(LIMITS.paceBurst, p.paceChanges + LIMITS.paceRate * dt);
      p.refused = Math.max(0, p.refused - LIMITS.rate * dt);
      this.startWaiting(p);
      if (!this.clients.has(id) && !p.running && p.msgs >= LIMITS.burst && p.heavy >= LIMITS.heavyBurst && p.moves >= LIMITS.moveBurst && p.doors >= LIMITS.doorBurst && p.uses >= LIMITS.panelBurst && p.lines >= LIMITS.lineBurst && p.aims >= LIMITS.aimBurst && p.paceChanges >= LIMITS.paceBurst) this.paces.delete(id);
    }
  }

  /** The queue of a payer: their next requests, while fewer than `atOnce` are running. One who left pays for nothing more. */
  private startWaiting(p: Pace): void {
    while (p.running < LIMITS.atOnce && p.queue.length) {
      const { c, msg } = p.queue.shift()!;
      if (this.clients.get(c.id) !== c) continue;
      p.running++;
      void this.handleSafely(c, msg).finally(() => p.running--);
    }
  }

  /**
   * A message of a client, whatever it holds: one that cannot be understood costs its answer, never the tick it arrived in, the others' messages or the
   * world (V-021). Runs at once as far as the message can go without waiting.
   */
  private handleSafely(c: Client, msg: ClientMsg): Promise<void> {
    return (async () => this.handle(c, msg))().catch((e) => {
      this.kernel.log('sessione', `richiesta fallita: ${(e as Error).message}`);
      this.answer(c, seqOf(msg), { ok: false, reason: 'messaggio non valido' });
    });
  }

  /** What a message does; the promise, for what waits for the Council, ends when it has been answered. */
  private handle(c: Client, msg: ClientMsg): void | Promise<void> {
    if (msg.t === 'step') return this.step(c, msg);
    // What a client holds and pressed (T263, T783): only the actions of the Contract pass, the kernel reads them as lists of names; where its wanderer
    // points it cuts to the reach, and keeps only while a module reads it.
    if (msg.t === 'keys') {
      this.kernel.setHeldOf(c.id, Array.isArray(msg.held) ? msg.held.slice(0, 8) : []);
      this.kernel.pressOf(c.id, msg.pressed);
      if (msg.aim !== undefined) this.kernel.setAimOf(c.id, msg.aim);
      return;
    }
    if (msg.t === 'jump') return this.leap(c, msg);
    const seq = seqOf(msg);
    const k = this.kernel;
    if (msg.t === 'other' && typeof msg.wanderer === 'string') return this.later(c, seq, () => k.freeOnWanderer(String(msg.wanderer), words(msg.text)));
    if (msg.t === 'other' && (msg.slot !== undefined || msg.col !== undefined || msg.row !== undefined)) return this.freeOn(c, seq, msg);
    switch (msg.t) {
      case 'phrase': {
        const tokens = Array.isArray(msg.tokens) ? msg.tokens.filter((t) => typeof t === 'string').slice(0, 24) : [];
        // Only what they carry stays in the hand (`syncPhrase`).
        const hand = this.act(c, () => {
          Object.assign(k.phrase(), { tokens, sel: Math.max(0, tokens.length - 1) });
          k.syncPhrase();
          return k.phrase().tokens.join(' ');
        });
        return this.answer(c, seq, { ...hand, ok: hand.value === tokens.join(' ') });
      }
      case 'inscribe':
        return this.answer(c, seq, this.act(c, () => k.inscribePhrase()));
      // Getting off what carries them (T511): always, whatever carries them; the kernel lets go of them where it has them.
      case 'release':
        return this.answer(c, seq, this.act(c, () => k.releaseMe()));
      case 'cast':
        return this.later(c, seq, () => k.castSpell());
      case 'item':
        return this.item(c, seq, msg);
      case 'container': {
        const id = Number(msg.entity);
        // One its module keeps shut (T856) says nothing of what it holds, whatever the message asks: the kernel refuses too, here nothing goes back.
        const why = this.outOfReach(c, id) ?? (k.ecs.has(id, 'container') && !k.locked(id) ? undefined : 'non si apre');
        if (why) return this.answer(c, seq, { ok: false, reason: why });
        const slot = int(msg.slot);
        if (msg.op === 'open') return this.answer(c, seq, this.act(c, () => !!k.openContainer(id)));
        if (msg.op === 'take') return this.answer(c, seq, { ...this.act(c, () => k.takeFromContainer(id, slot)), box: id });
        if (msg.op === 'put') return this.answer(c, seq, { ...this.act(c, () => k.putIntoContainer(id, slot)), box: id });
        break;
      }
      case 'craft': {
        const recipe = msg.recipe;
        const text = typeof msg.text === 'string' ? words(msg.text) : undefined;
        if (typeof recipe === 'string') return this.answer(c, seq, this.act(c, () => k.craft(recipe)));
        if (text !== undefined)
          return this.later(c, seq, async () => {
            const r = await k.freeCraft(text);
            return new Said(r.ok, r.story);
          });
        if (Array.isArray(msg.combine)) {
          const [a, b] = msg.combine.map(int);
          return this.later(c, seq, () => k.combine(a, b));
        }
        break;
      }
      case 'panel': {
        // The panel is what the message names and what is open to this wanderer, both (T782, ADR-0430); its elements the kernel checks (`usePanel`).
        const { panel, op } = msg;
        if (typeof panel !== 'string') break;
        if (op === 'open' || op === 'close') {
          // Their client has already shown it, or hidden it: the next update says what there is, whatever came of this.
          c.panelSeen = PANEL_UNHEARD;
          const done = this.act(c, () => (op === 'open' ? k.openPanel(panel) : k.closePanel(panel)));
          return this.answer(c, seq, done.ok ? done : { ...done, reason: 'quel pannello non si apre da qui' });
        }
        if (op === 'put' || op === 'remove') {
          if (k.panelOpen(c.id)?.panel !== panel) return this.answer(c, seq, { ok: false, reason: PANEL_WORDS.shut });
          const socket = typeof msg.socket === 'string' ? msg.socket : '';
          return this.answer(c, seq, this.act(c, () => (op === 'put' ? k.equip(panel, socket, int(msg.slot)) : k.unequip(panel, socket))));
        }
        if (!PANEL_OPS.has(op)) break;
        const done = this.act(c, () => k.usePanel(panel, { op, id: msg.action, index: msg.index, text: msg.text, key: msg.key }));
        return this.answer(c, seq, typeof done.value === 'string' ? { ok: false, reason: done.value } : done);
      }
      case 'branch':
        return this.answer(c, seq, this.takeBranch(c, msg.files, msg.base));
      case 'recharge':
        // The kernel checks that it is the master, the wanderer and the day's cap (ADR-0104).
        void this.kernel.grantCredits(String(msg.wanderer), Number(msg.count), c.id).then((r) => this.answer(c, seq, { ok: r.ok, ...(r.motivo ? { reason: r.motivo } : {}) }));
        return;
      case 'publish':
        return this.answer(c, seq, this.publish(c));
      case 'card':
        // The master takes a brought card away (T296): the kernel checks it is the master and a brought card, and commits.
        if (!k.isMaster(c.id)) return this.answer(c, seq, { ok: false, reason: 'solo il master toglie una carta dal suo universo' });
        if (msg.op !== 'remove' || typeof msg.id !== 'string') return this.answer(c, seq, { ok: false, reason: 'richiesta non valida' });
        return k.removeCard(msg.id.slice(0, 64), c.id).then((r) => this.answer(c, seq, { ok: r.ok, ...(r.ok ? { value: r.text, ...(r.commit ? { done: r.commit } : {}) } : { reason: r.reason }) }));
      case 'seed':
        // The master takes a file back from the seed (T772): the client says only which, the seed is the one of this process.
        if (!k.isMaster(c.id)) return this.answer(c, seq, { ok: false, reason: 'solo il master riprende un file dal seme' });
        if (typeof msg.path !== 'string' || msg.path.length > 200) return this.answer(c, seq, { ok: false, reason: 'richiesta non valida' });
        return k.takeFromSeed(msg.path, c.id).then((r) => this.answer(c, seq, { ok: r.ok, ...(r.ok ? { value: r.text, ...(r.commit ? { done: r.commit } : {}) } : { reason: r.reason }) }));
      case 'pace': {
        // The master's alone (T373); the kernel repairs it and never goes above the lobby (`placesPerMinute`, ADR-0188 §3).
        const placesPerMinute = typeof msg.placesPerMinute === 'number' ? msg.placesPerMinute : undefined;
        return k.setPace({ mode: msg.mode, ...(placesPerMinute !== undefined ? { placesPerMinute } : {}) }, c.id).then((r) => this.answer(c, seq, r.ok ? { ok: true, value: JSON.stringify(r.pace) } : { ok: false, reason: r.reason }));
      }
      case 'region': {
        // The master's alone (T375); the kernel checks every field (`masterRegion`): here only what is a text or a number goes on.
        const r = msg.op === 'declare' ? regionAsked((msg as { region?: unknown }).region) : undefined;
        const ask = msg.op === 'declare' ? k.declareRegion(r, c.id) : msg.op === 'release' ? k.releaseRegion(typeof msg.id === 'string' ? msg.id.slice(0, 64) : undefined, c.id) : undefined;
        if (!ask) return this.answer(c, seq, { ok: false, reason: 'richiesta non valida' });
        return ask.then((a) => this.answer(c, seq, a.ok ? { ok: true, value: JSON.stringify(a.region) } : { ok: false, reason: a.reasons.join(' · ') }));
      }
      case 'follow':
        return this.answer(c, seq, this.watch(c, msg.id));
      case 'agent':
        return this.askOnBranch(c, seq, msg.agent, msg.text);
      case 'profile': {
        const r = msg.profile && typeof msg.profile === 'object' ? k.setProfile(c.id, msg.profile) : undefined;
        if (!r) return this.answer(c, seq, { ok: false, reason: 'profilo non valido' });
        k.saveState();
        return this.answer(c, seq, { ok: true, value: r.riparato.join('; '), profile: r.profilo, form: this.formOf(k.wandererAt(c.id)?.entity) });
      }
      case 'say':
        return this.answer(c, seq, this.act(c, () => k.sayTo(String(msg.wanderer ?? ''), String(msg.text ?? ''))));
      case 'give': {
        const slot = this.slot(c, msg.slot);
        if (slot < 0) return this.answer(c, seq, { ok: false, reason: 'non porti niente lì' });
        return this.answer(c, seq, this.act(c, () => k.giveTo(String(msg.wanderer ?? ''), slot, msg.count === undefined ? undefined : int(msg.count))));
      }
      case 'tile': {
        const why = this.tileOutOfReach(c, msg.col, msg.row) ?? (typeof msg.action === 'string' && msg.action && msg.action !== 'altro' ? undefined : 'azione sconosciuta');
        if (why) return this.answer(c, seq, { ok: false, reason: why });
        // A climb (T477): made on the server's world as the wanderer, the answer whether it was (the client made it at once, and ends it if not).
        if (msg.action === CLIMB_ACTION) return this.answer(c, seq, this.act(c, () => k.climbTo(msg.col, msg.row)));
        // A dive (T481), and coming up: made on the server's world as the wanderer, where the server has them; the answer whether it was.
        if (msg.action === DIVE_ACTION) return this.answer(c, seq, this.act(c, () => k.dive()));
        if (msg.action === SURFACE_ACTION) return this.answer(c, seq, this.act(c, () => k.surface()));
        // A door of a complex (T726): the one the wanderer reaches nearest to the tile, on the server's world; the answer whether it turned.
        if (msg.action === DOOR_ACTION) return this.answer(c, seq, this.act(c, () => k.useDoorAt(msg.col, msg.row)));
        // A switch of the rails (T737): the one nearest the tile, turned on the server's world as the wanderer; the answer whether it turned.
        if (msg.action === SWITCH_ACTION) return this.answer(c, seq, this.act(c, () => k.throwSwitchAt(msg.col, msg.row)));
        return this.later(c, seq, () => k.performMenu(`t:${msg.action}`, -1, msg.col, msg.row));
      }
      case 'action':
      case 'other':
      case 'chat': {
        // What is held used with nothing in front (T783), as F alone: its `on_action` with what the server finds there, or nothing.
        if (msg.t === 'action' && msg.action === 'strumento' && msg.entity === undefined) return this.answer(c, seq, this.act(c, () => k.action()));
        const why = this.outOfReach(c, msg.entity);
        if (why) return this.answer(c, seq, { ok: false, reason: why });
        // Within reach, it is an entity.
        const entity = Number(msg.entity);
        // A rune on the ground is picked up as with E in front of it.
        if (msg.t === 'action' && msg.action === 'raccogli' && k.ecs.has(entity, 'rune')) return this.answer(c, seq, this.act(c, () => k.pickUpRune(entity)));
        if (msg.t === 'action') return this.later(c, seq, () => k.perform(entity, String(msg.action ?? '')));
        if (msg.t === 'other') return this.later(c, seq, () => k.freeAction(Number(msg.entity), words(msg.text)));
        return this.later(c, seq, async () => (await k.talk(msg.entity, words(msg.text), c.id)).say);
      }
    }
    this.answer(c, seq, { ok: false, reason: 'messaggio sconosciuto' });
  }

  /** The master's branch, whole, as their client has it now; kept on disk too, on the branch `master`. */
  private takeBranch(c: Client, files: unknown, base: unknown): Answer {
    const k = this.kernel;
    if (!k.isMaster(c.id)) return { ok: false, reason: 'solo il master ha un ramo' };
    const clean = cleanBranch(files);
    if (!clean) return { ok: false, reason: 'ramo non valido' };
    // A branch does not bring the settings: they are fixed while the match is under way, and it would merge them on the disk (T247).
    if (typeof clean['universe.json'] === 'string') clean['universe.json'] = k.withHeldSettings(clean['universe.json']);
    const b = base && typeof base === 'object' ? (base as Record<string, unknown>) : {};
    this.branch = { files: clean, base: Object.fromEntries(Object.keys(clean).map((p) => [p, typeof b[p] === 'string' ? (b[p] as string) : null])) };
    void k.repo.backend?.branch?.(BRANCH, clean, `ramo del master: ${listOf(Object.keys(clean)) || 'vuoto'}`, 'player');
    return { ok: true };
  }

  /**
   * The master talks to an agent of the Council (T42e), the Referente or a team in the corona: the request runs here, on
   * the server's Council, in a kernel of their branch, one at a time; what it commits there goes on the branch, the world
   * does not have it until they publish. The master hears of the files (`branch`), then the answer.
   */
  private askOnBranch(c: Client, seq: number, agent: unknown, text: unknown): void | Promise<void> {
    if (!this.kernel.isMaster(c.id)) return this.answer(c, seq, { ok: false, reason: 'solo il master parla con il Concilio' });
    if (typeof agent !== 'string' || !Object.hasOwn(AGENTS, agent) || typeof text !== 'string' || !text.trim()) return this.answer(c, seq, { ok: false, reason: 'richiesta non valida' });
    const ask = this.asking.then(() => this.onBranch(c, agent as AgentId, text.slice(0, LIMITS.agentText)));
    this.asking = ask.catch(() => undefined);
    return ask.then(
      (r) => this.answer(c, seq, r),
      (e) => this.answer(c, seq, { ok: false, reason: (e as Error).message }),
    );
  }

  private async onBranch(c: Client, agent: AgentId, text: string): Promise<Answer> {
    const k = this.kernel;
    const main = { ...k.files };
    const fork = await (this.forked ??= k.branchKernel(withChanges(main, this.branch.files), c.id));
    // The branch kernel comes up to the world and the branch as they are now.
    const repo = fork.repo;
    const now = changesBetween(repo.restore(), withChanges(main, this.branch.files));
    if (Object.keys(now).length) {
      for (const [p, v] of Object.entries(now)) repo.write(p, v);
      fork.applyFiles({ ...repo.working });
      repo.commit('il mondo e il ramo del master', 'kernel');
    }
    const before = { ...repo.head().files };
    const r = await fork.talkToAgent(agent, text);
    // Runes are not files (T42f): they go into the master's pouch in the world, now.
    if (r.runes?.length) k.as(c.id, () => k.grantRunes(r.runes!));
    // Only what was committed (valid) goes on the branch.
    const made = changesBetween(before, repo.head().files);
    const paths = Object.keys(made);
    if (paths.length) {
      const { files, base } = this.branch;
      for (const [p, v] of Object.entries(made)) {
        if ((main[p] ?? null) === v) {
          delete files[p];
          delete base[p];
          continue;
        }
        if (!(p in files)) base[p] = fileHash(main[p]);
        files[p] = v;
      }
      void k.repo.backend?.branch?.(BRANCH, { ...files }, `ramo del master: ${AGENTS[agent].name}, ${listOf(paths)}`, 'agent');
      if (this.clients.get(c.id) === c) c.link.send({ t: 'branch', files: made });
    }
    return { ok: true, value: r.say, ...(r.forged ? { done: r.forged } : {}) };
  }

  /**
   * The master's branch into the world: one commit of the main line, then (on disk) the branch merged into it. What the
   * world changed meanwhile in the same files gives way to the master's version, and the Council's feed says so.
   */
  private publish(c: Client): Answer {
    const k = this.kernel;
    if (!k.isMaster(c.id)) return { ok: false, reason: 'solo il master pubblica' };
    const { files, base } = this.branch;
    const paths = Object.keys(files);
    if (!paths.length) return { ok: false, reason: 'niente da pubblicare' };
    const conflicts = paths.filter((p) => base[p] !== fileHash(k.files[p]));
    const r = k.publish(files, `pubblicazione del master: ${listOf(paths)}`);
    if (!r.ok) return { ok: false, reason: r.motivo };
    for (const p of conflicts) k.council.say('kernel', 'info', `pubblicazione: ${p} era cambiato anche nel mondo, resta la versione del master`);
    this.branch = { files: {}, base: {} };
    void k.repo.backend?.merge?.(BRANCH, `il ramo ${BRANCH} nel mondo (${r.commit!.id})`);
    return { ok: true, value: `Pubblicato: ${paths.length} file${conflicts.length ? `, ${conflicts.length} cambiati anche nel mondo (resta il tuo)` : ''}.` };
  }

  /**
   * The master follows a player (T42c), without leaving where they are: the places, entities and wanderers sent are those
   * around the player, until they stop (no id) or the player leaves.
   */
  private watch(c: Client, id: unknown): Answer {
    if (!this.kernel.isMaster(c.id)) return { ok: false, reason: 'solo il master segue i giocatori' };
    if (id === undefined || id === null || id === '') {
      c.watch = undefined;
      return { ok: true };
    }
    if (typeof id !== 'string' || id === c.id || !this.clients.has(id)) return { ok: false, reason: 'nessun giocatore collegato con questo nome' };
    c.watch = id;
    return { ok: true };
  }

  /**
   * A step claimed by the client: as far as the pace allows and the world lets them, corrected if it differs. On a vehicle's deck (T442,
   * `on`) the point is in its frame, and goes where the server has the vehicle now: the same check as any step (the pace, `FAR`, the
   * collision), so that `on` moves nobody anywhere they could not walk to; what the deck carried them is not walked (V-046).
   */
  private step(c: Client, msg: { seq?: unknown; x?: unknown; y?: unknown; on?: unknown; heard?: unknown }): void {
    const seq = seqOf(msg);
    c.stepSeq = Math.max(c.stepSeq, seq);
    // Sent before the client heard where the server put them (T658): walked from a place they are no longer at. Not walked, not corrected
    // again: the correction is on its way. A client that does not say what it heard is read as ever.
    if (typeof msg.heard === 'number' && msg.heard < (c.corrected ?? 0)) return;
    const { x, y } = msg;
    const k = this.kernel;
    const at = k.wandererAt(c.id);
    if (!at) return;
    if (k.isDying(c.id) || c.notices.some((n) => n.type === 'death')) {
      c.budget = 0;
      return this.correct(c, seq);
    }
    // Only numbers: on the wire what is not a number becomes null, and null is not 0.
    let to = { x: typeof x === 'number' ? x : NaN, y: typeof y === 'number' ? y : NaN };
    if (msg.on !== undefined) {
      // A vehicle in sight, as the server has it now; anything else is not a deck, and the step is not taken.
      const deck = this.deckNear(at, msg.on);
      if (!deck || !(Math.abs(to.x) <= this.near) || !(Math.abs(to.y) <= this.near)) return this.correct(c, seq);
      const [wx, wy] = offDeck(deck, to.x, to.y);
      to = { x: wx, y: wy };
    }
    if (!Number.isFinite(to.x) || !Number.isFinite(to.y) || Math.hypot(to.x - at.x, to.y - at.y) > FAR) return this.correct(c, seq);
    // In a jump or on a climb (T477), or carried by something (T511), the server carries the body: no step counts, the last one is looked at
    // once it has landed or been let go (`landed`): a client that walks while carried is put back where the server has them.
    if (k.carriedBody(c.id)) {
      c.claim = { seq, x: to.x, y: to.y };
      return;
    }
    const got = k.stepWanderer(c.id, to, Math.max(0, c.budget)) ?? at;
    c.budget -= Math.hypot(got.x - at.x, got.y - at.y);
    if (Math.hypot(got.x - to.x, got.y - to.y) > CORRECT) this.correct(c, seq);
  }

  /**
   * A jump a client asks for (T477): toward the direction it says (only numbers, made a unit; none: where the wanderer faces), on the server's
   * world, which carries the body as it carries a climb. Refused (in the air, climbing, at a helm, out of the simulation, dying), the client is
   * put back where the server has them.
   */
  private leap(c: Client, msg: { dx?: unknown; dy?: unknown }): void {
    const k = this.kernel;
    const dx = typeof msg.dx === 'number' && Number.isFinite(msg.dx) ? msg.dx : 0;
    const dy = typeof msg.dy === 'number' && Number.isFinite(msg.dy) ? msg.dy : 0;
    const n = Math.hypot(dx, dy);
    const dir = n > 1e-6 ? { x: dx / n, y: dy / n } : undefined;
    if (!k.wandererAt(c.id)) return;
    if (k.isDying(c.id) || !k.as(c.id, () => k.jump(dir))) this.correct(c, c.stepSeq);
  }

  /**
   * Once the server has landed a wanderer it carried (T477): the last step their client claimed meanwhile, if any, against where the server has
   * them, and the client put there if the two differ; if it claimed none (it stood still, or did not make the move itself), put there anyway: a
   * client standing still sends no other step to correct.
   */
  private landed(): void {
    for (const c of this.clients.values()) {
      if (this.kernel.carriedBody(c.id)) {
        c.carried = true;
        continue;
      }
      if (!c.carried) continue;
      c.carried = false;
      const claim = c.claim;
      c.claim = undefined;
      const at = this.kernel.wandererAt(c.id);
      if (at && (!claim || Math.hypot(at.x - claim.x, at.y - claim.y) > CORRECT)) this.correct(c, Math.max(claim?.seq ?? 0, c.stepSeq));
    }
  }

  /** A vehicle of the world near a wanderer, by the id a client says (T442): where it is now; undefined if that id is no vehicle in sight. */
  private deckNear(at: { x: number; y: number }, on: unknown) {
    const id = typeof on === 'number' && Number.isInteger(on) ? on : -1;
    const pose = id >= 0 && this.kernel.ecs.alive.has(id) ? this.kernel.vehiclePose(id) : undefined;
    return pose && Math.hypot(pose.x - at.x, pose.y - at.y) <= this.near ? pose : undefined;
  }

  /** The client's wanderer is where the server has them (T442: on a deck, there on it too), and what carries them now (T511), if anything. */
  private correct(c: Client, seq: number): void {
    const at = this.kernel.wandererAt(c.id);
    if (!at) return;
    const carrier = this.kernel.carrierSeen(at.entity, true), posture = this.kernel.postureSeen(at.entity);
    c.corrected = Math.max(c.corrected ?? 0, seq);
    c.link.send({ t: 'correction', seq, x: round(at.x), y: round(at.y), ...this.deckOf(at.entity), ...(carrier ? { carrier } : {}), ...(posture ? { posture } : {}) });
  }

  /** Where an entity stands on a vehicle's deck (T442), as the wire says it; nothing when it stands on none. */
  private deckOf(entity: number): OnDeck {
    const d = this.kernel.carriedOn(entity);
    return d ? { on: d.vehicle, lx: round(d.lx), ly: round(d.ly) } : {};
  }

  /** Something carried (T39b): what the kernel does with a slot of the inventory, as the wanderer. */
  private item(c: Client, seq: number, msg: Extract<ClientMsg, { t: 'item' }>): void {
    const k = this.kernel;
    const slot = this.slot(c, msg.slot);
    const to = this.slot(c, msg.toward);
    const bag = this.slot(c, msg.bag);
    const count = msg.count === undefined ? undefined : int(msg.count);
    const ops: Record<ItemOp, () => unknown> = {
      use: () => k.useSlot(slot),
      wield: () => k.equipSlot(slot),
      // Put on or taken off (T290): the kernel says whether it is worn and where.
      wear: () => k.wearSlot(slot),
      put_down: () => (count === undefined || count > 0) && k.dropSlot(slot, count),
      move: () => to >= 0 && k.moveSlot(slot, to),
      to_bag: () => k.putIntoBag(bag, slot),
      // In a bag the index is of the bag's own slots (the kernel checks it).
      from_bag: () => bag >= 0 && k.takeFromBag(bag, int(msg.slot)),
      action: () => k.itemAct(slot, String(msg.action ?? '')),
    };
    if (!Object.hasOwn(ops, msg.op)) return this.answer(c, seq, { ok: false, reason: 'messaggio sconosciuto' });
    if (msg.op !== 'from_bag' && slot < 0) return this.answer(c, seq, { ok: false, reason: 'non porti niente lì' });
    this.answer(c, seq, this.act(c, ops[msg.op]));
  }

  /** «Altro…» on something carried, or on a tile. */
  private freeOn(c: Client, seq: number, msg: Extract<ClientMsg, { t: 'other' }>): void | Promise<void> {
    const k = this.kernel;
    const text = words(msg.text);
    if (msg.slot !== undefined) {
      const slot = this.slot(c, msg.slot);
      if (slot < 0) return this.answer(c, seq, { ok: false, reason: 'non porti niente lì' });
      return this.later(c, seq, () => k.freeItemAction(slot, text));
    }
    const why = this.tileOutOfReach(c, msg.col, msg.row);
    if (why) return this.answer(c, seq, { ok: false, reason: why });
    return this.later(c, seq, () => k.freeTileAction(msg.col!, msg.row!, text));
  }

  /** A slot of the wanderer's inventory from the wire, or -1. */
  private slot(c: Client, v: unknown): number {
    const i = int(v);
    return i >= 0 && i < this.kernel.as(c.id, () => this.kernel.inventory().slots.length) ? i : -1;
  }

  private tileOutOfReach(c: Client, col: unknown, row: unknown): string | undefined {
    const x = int(col);
    const y = int(row);
    if (x !== col || y !== row) return 'non c’è niente lì';
    const at = this.kernel.wandererAt(c.id)!;
    return Math.hypot(x + 0.5 - at.x, y + 0.5 - at.y) > this.reach ? 'è troppo lontano' : undefined;
  }

  private outOfReach(c: Client, entity: unknown): string | undefined {
    const k = this.kernel;
    const id = Number(entity);
    // A rune on the ground (T604) is where its tile is.
    const p = Number.isInteger(id) && k.ecs.alive.has(id) ? this.whereOf(id) : undefined;
    if (!p || k.ecs.has(id, 'player')) return 'non c’è niente lì';
    const at = k.wandererAt(c.id)!;
    // The vehicle one stands on (T442) is at hand from all its deck: its middle may be farther than a step (a galleon).
    if (k.ecs.has(id, 'vehicle') && k.carriedOn(at.entity)?.vehicle === id) return undefined;
    // What carries them (T511) is at hand, wherever on it they are held.
    if (k.carrierOf(at.entity)?.by === id) return undefined;
    // Beside its deck (T448), whose place one climbs to is within `BOARD_REACH`: its middle may be farther (the stern of a galleon).
    if (k.ecs.has(id, 'vehicle') && k.as(c.id, () => k.canBoard(id))) return undefined;
    // A vehicle as large as it is (T833): from beside its tail its middle may be farther than a step.
    if (Math.min(Math.hypot(p.x - at.x, p.y - at.y), k.ecs.has(id, 'vehicle') ? k.hullAway(id, at.x, at.y) : Infinity) > this.reach) return 'è troppo lontano';
    // The water's surface between them (T481): what lies on the bed only for who dives to it, as the server has them; nothing above it from under it.
    if (k.as(c.id, () => k.acrossTheSurface(id))) return k.as(c.id, () => k.diving()) ? DIVE_WORDS.above : DIVE_WORDS.beneath;
    return undefined;
  }

  /** Runs what the wanderer does, as them, and keeps what the world says meanwhile (messages and dialogs). */
  private act<T>(c: Client, fn: () => T): Acted<T> {
    const k = this.kernel;
    const said: string[] = [];
    const dialogs: Dialog[] = [];
    const seen: { opened?: number; bag?: number } = {};
    const off = [
      k.bus.on('ui:message', (m) => said.push(String(m?.text ?? ''))),
      k.bus.on('ui:dialog', (d) => d?.text && dialogs.push({ ...(d.speaker ? { speaker: String(d.speaker) } : {}), text: String(d.text) })),
      // A window the world would open: the container goes with the answer, the bag the client opens itself.
      k.bus.on('ui:container', (b) => Number.isInteger(b?.id) && (seen.opened = b.id)),
      k.bus.on('ui:bag', (b) => Number.isInteger(b?.slot) && (seen.bag = b.slot)),
    ];
    const before = this.acting;
    this.acting = c.id;
    try {
      const value = k.as(c.id, fn);
      return { ok: value !== false, value, messages: said.filter(Boolean), dialogues: dialogs, ...seen };
    } catch (e) {
      return { ok: false, messages: [...said, (e as Error).message], dialogues: dialogs, ...seen };
    } finally {
      this.acting = before;
      off.forEach((f) => f());
    }
  }

  /** An action that waits for the Council: its synchronous start runs as the wanderer, the answer comes when it is ready. */
  private async later(c: Client, seq: number, fn: () => Promise<unknown>): Promise<void> {
    const started = this.act(c, fn);
    let value: unknown;
    let ok = started.ok;
    let reason: string | undefined;
    try {
      value = await started.value;
      ok = value !== false;
      if (value instanceof Said) ({ ok, text: value } = value);
    } catch (e) {
      ok = false;
      reason = (e as Error).message;
    }
    this.answer(c, seq, { ...started, ok, value, reason });
  }

  private answer(c: Client, seq: number, r: Answer): void {
    if (this.clients.get(c.id) !== c) return;
    const k = this.kernel;
    const boxId = r.opened ?? r.box;
    const box = boxId !== undefined ? this.boxSeen(boxId) : undefined;
    c.link.send({
      t: 'result',
      seq,
      ok: r.ok,
      ...(typeof r.value === 'string' && r.value ? { text: r.value } : {}),
      ...(r.done ? { done: r.done } : {}),
      ...(r.profile ? { profile: r.profile } : {}),
      ...(r.form ? { form: r.form } : {}),
      ...(r.messages?.length ? { messages: r.messages } : {}),
      ...(r.dialogues?.length ? { dialogues: r.dialogues } : {}),
      ...(r.reason ? { reason: r.reason } : {}),
      ...(box ? { container: { entity: boxId!, inv: box, ...(r.opened !== undefined ? { open: true } : {}) } } : {}),
      ...(r.bag !== undefined ? { bag: r.bag } : {}),
    });
  }

  /** What a container holds, for who opened it: as an inventory goes to a client (T856), and nothing of one that is shut meanwhile. */
  private boxSeen(id: number): Inventory | undefined {
    const box = this.kernel.ecs.alive.has(id) && !this.kernel.locked(id) ? this.kernel.container(id) : undefined;
    return box && (shownInventory(box.inv) as Inventory);
  }

  /** What changed near the client's wanderer since it last heard (everything, the first time). */
  private view(c: Client): Extract<ServerMsg, { t: 'update' }> {
    const k = this.kernel;
    const out: Extract<ServerMsg, { t: 'update' }> = { t: 'update', tick: k.ticks, time: round(k.time) };
    if (c.notices.length) out.notices = c.notices.splice(0);
    if (c.cues.length) out.cues = c.cues.splice(0);
    // The cards that do not work in the world (T296): every client draws in their place what the world uses; said again only when it changes.
    const broken = k.brokenCards();
    const brokenKey = JSON.stringify(broken);
    if (brokenKey !== (c.broken ?? '[]')) out.broken = broken;
    c.broken = brokenKey;
    // The pace of the world (T373): every client, when it changes, for the HUD.
    const pace = k.worldPace();
    const paceKey = JSON.stringify(pace);
    if (paceKey !== (c.paceSeen ?? JSON.stringify({ mode: 'normal' }))) out.pace = pace;
    c.paceSeen = paceKey;
    const at = k.wandererAt(c.id);
    if (!at) return out;
    // What carries them (T511): their mirror puts them there and does not walk them; the words to get off are theirs. How they are on it (T832).
    const carrier = k.carrierSeen(at.entity, true), posture = k.postureSeen(at.entity);
    // On a vehicle's deck (T767), where on it, as for the others who see them: the client reads there whether it has them where they are.
    const me: Me = { x: round(at.x), y: round(at.y), ...this.deckOf(at.entity), facing: at.facing, ...(carrier ? { carrier } : {}), ...(posture ? { posture } : {}) };
    const meKey = JSON.stringify(me);
    // With the last step read (T658): the client compares where it was at that step, not where it is now, a silence later.
    if (meKey !== c.me) Object.assign(out, { me, ack: c.stepSeq });
    c.me = meKey;
    // What is around: the wanderer, or the player the master follows (T42c), while they are in the world.
    if (c.watch && (!this.clients.has(c.watch) || !k.inWorld(c.watch))) c.watch = undefined;
    const centre = (c.watch && k.wandererAt(c.watch)) || at;
    // The coarse wind (T484, ADR-0255): around who the client follows, at most `WIND_VIEW.hz` times a second of the world, when it changed.
    const windSlice = Math.floor(k.time * WIND_VIEW.hz);
    if (windSlice !== c.windSlice) {
      c.windSlice = windSlice;
      const wind = k.windViewAt(centre.x, centre.y);
      const windKey = wind ? `${wind.x},${wind.y},${wind.p.join(',')},${wind.data}` : '';
      if (windKey !== (c.windSeen ?? '')) out.wind = wind ?? null;
      c.windSeen = windKey;
      // The ambience of the places around (T774, ADR-0427), at the same pace: only the look of each, when one changed. A place further than those
      // the client gets, so that one it still draws does not lose its snow as it goes out of sight.
      const ambient = k.ambientViewAt(centre.x, centre.y, this.near + k.config.chunkSize);
      const ambientKey = ambient ? JSON.stringify(ambient) : '';
      if (ambientKey !== (c.ambientSeen ?? '')) out.ambient = ambient ?? null;
      c.ambientSeen = ambientKey;
    }
    if (k.isMaster(c.id)) {
      const players = [...this.clients.keys()].flatMap((id) => {
        const o = id !== c.id && k.inWorld(id) ? k.wandererAt(id) : undefined;
        return o ? [{ id, name: k.wanderers().find((w) => w.id === id)?.name ?? id, x: round(o.x), y: round(o.y) }] : [];
      });
      const key = JSON.stringify(players);
      if (key !== c.players) out.players = players;
      c.players = key;
    }
    const state: MyState = k.as(c.id, () => ({
      needs: k.needs() as unknown as Record<string, number>,
      hand: k.phrase(),
      // A thing of the world carried goes with the seed of its look only (T292): who it is and its state stay here.
      inventory: shownInventory(k.inventory()),
      states: k.states(),
      slots: k.slots(),
      credits: k.creditsOf(c.id),
      spend: shownSpend(k.spendView(c.id)),
      ...absentOf(k.absentTasks(c.id)),
    }));
    const sKey = JSON.stringify(state);
    if (sKey !== c.state) out.state = JSON.parse(sKey);
    c.state = sKey;
    const panel = this.panelChange(c);
    if (panel !== undefined) out.panel = panel;
    // A container opened to them outside what they do (T782): what is in it, as when they open one.
    if (c.opened !== undefined) {
      const inv = this.boxSeen(c.opened);
      if (inv) out.opened = { entity: c.opened, inv, open: true };
      c.opened = undefined;
    }
    const S = k.config.chunkSize;
    const chunks: ChunkView[] = [];
    for (const ch of k.chunks.values()) {
      const far = Math.max(Math.abs(ch.cx * S + S / 2 - centre.x), Math.abs(ch.cy * S + S / 2 - centre.y)) - S / 2;
      const relief = k.chunkReliefOf(ch);
      const sentRelief = relief ? (c.relief ??= new Map()) : undefined;
      const newRelief = !!relief && sentRelief!.get(ch.key) !== relief;
      const bed = k.chunkBedOf(ch);
      const sentBed = bed ? (c.bed ??= new Map()) : undefined;
      const newBed = !!bed && sentBed!.get(ch.key) !== bed;
      if (far > this.near || (c.chunks.get(ch.key) === ch.version && !newRelief && !newBed)) continue;
      c.chunks.set(ch.key, ch.version);
      const strata = k.strataOf(ch);
      const sent = (c.strata ??= new Map());
      const newStrata = sent.get(ch.key) !== strata;
      if (newStrata) sent.set(ch.key, strata);
      if (newRelief) sentRelief!.set(ch.key, relief!);
      if (newBed) sentBed!.set(ch.key, bed!);
      chunks.push({
        key: ch.key,
        cx: ch.cx,
        cy: ch.cy,
        tiles: ch.tiles,
        stage: ch.stage,
        version: ch.version,
        ...(ch.place?.name ? { name: ch.place.name, glance: k.placeGlance(ch) } : {}),
        ...(ch.lots.length ? { lots: ch.lots.map((b) => [b.x0, b.y0, b.x1, b.y1]) } : {}),
        ...(ch.blockLot?.level !== undefined ? { block: [ch.blockLot.x0, ch.blockLot.y0, ch.blockLot.x1, ch.blockLot.y1, ch.blockLot.level] } : {}),
        ...(ch.draft.includes(SEA_DRAFT) ? { sea: [...ch.draft].flatMap((c, i) => (c === SEA_DRAFT ? [i] : [])) } : {}),
        ...(ch.plan?.digs && Object.keys(ch.plan.digs).length ? { digs: { ...ch.plan.digs } } : {}),
        ...(ch.plan?.water && Object.keys(ch.plan.water).length ? { water: { ...ch.plan.water } } : {}),
        ...(newStrata ? { strata: [...strata] } : {}),
        ...(ch.ramps ? { ramps: { ...ch.ramps } } : {}),
        ...(ch.pins ? { pins: { ...ch.pins } } : {}),
        ...(() => {
          // The works of its seats (T734): the decks, the bores, the pillars, as the server's plan lays them.
          const works = worksView(ch.works);
          return works ? { works } : {};
        })(),
        ...(() => {
          // The nets under its ground (T735): the bores, the pits, the manholes, the spurs of its complexes, as the server lays them.
          const under = underView(ch.under);
          return under ? { under } : {};
        })(),
        ...(() => {
          // The fences of its works sites (T733): where one stands while the works last.
          const site = siteView(ch.site);
          return site ? { site } : {};
        })(),
        ...(() => {
          // The tracks of its rails (T737): its pieces, and its switches that someone turned.
          const track = trackView(ch.track, ch.cx, ch.cy, k.switchesTurned());
          return track ? { track } : {};
        })(),
        ...(newRelief ? { relief: [...relief!] } : {}),
        ...(newBed ? { bed: [...bed!] } : {}),
        ...(ch.plan?.uncovered?.length ? { uncovered: readUncovered(ch.plan.uncovered, k.config.chunkSize).map((u) => uncoveredKey(u.tile, u.model, u.n)) } : {}),
        ...(ch.plan?.hydro === true ? { hydro: true as const } : {}),
      });
    }
    if (chunks.length) out.chunks = chunks;
    const things: EntityView[] = [];
    const inSight = new Set<number>();
    // The runes on the ground (T604) have no `pos`: their tile is where they are, and they go with its middle.
    const runes = k.ecs.query('rune').filter((id) => !k.ecs.has(id, 'pos'));
    for (const id of [...k.ecs.query('pos'), ...runes]) {
      if (k.ecs.has(id, 'player')) continue;
      const p = this.whereOf(id);
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || Math.hypot(p.x - centre.x, p.y - centre.y) > this.near) continue;
      inSight.add(id);
      const look = this.lookOf(id);
      const key = JSON.stringify(look);
      // Where it is: the place, and on a deck where on it (T442); a vehicle's way and its helm with every move of it; what carries it (T511).
      const vehicle = k.vehicleSeen(id);
      const carrier = k.carrierSeen(id), posture = k.postureSeen(id);
      const where: EntityView = { id, x: round(p.x), y: round(p.y), ...this.deckOf(id), ...(vehicle ? { vehicle } : {}), ...(carrier ? { carrier } : {}), ...(posture ? { posture } : {}) };
      const at = JSON.stringify(where);
      const seen = c.things.get(id);
      if (!seen || seen.look !== key) things.push({ ...where, ...look });
      else if (seen.at !== at) things.push(where);
      c.things.set(id, { look: key, at });
    }
    if (things.length) out.entities = things;
    const gone = [...c.things.keys()].filter((id) => !inSight.has(id));
    for (const id of gone) c.things.delete(id);
    if (gone.length) out.gone = gone;
    const others: OtherView[] = [];
    const near = new Set<string>();
    for (const w of k.wanderers()) {
      if (w.id === c.id || !k.inWorld(w.id)) continue;
      const o = k.wandererAt(w.id);
      if (!o || Math.hypot(o.x - centre.x, o.y - centre.y) > this.near) continue;
      near.add(w.id);
      const form = this.formOf(o.entity);
      const b = k.bubbles.get(o.entity);
      const intro = k.profileOf(w.id)?.introduction;
      // What they wield, seen in their hand (T288): the item, not the inventory.
      const inv = k.ecs.get(o.entity, 'inventory');
      const held = inv ? equippedItem(inv) : null;
      // A thing of the world they carry (T292): the seed of its look too, so that it looks as it stood.
      const heldSeed = held && isThing(held) ? thingSeed(inv.slots[inv.equipped]) : undefined;
      // What they wear (T290): the ids by zone, read as the kernel reads them; of the inventory nothing else.
      const worn = wornItems(inv, (item) => k.wornZone(item));
      const dressed = Object.keys(worn).length > 0;
      const carrier = k.carrierSeen(o.entity), posture = k.postureSeen(o.entity);
      // Under the water (T481): how deep, in levels, so that a dive goes out a few times a second, not at every tick.
      const dive = diveGrain(k.diveDepthOf(o.entity));
      // Off the ground of their tile (T735): in a gallery under the street, in a cellar, on a storey. Who is carried or dives is where that says.
      const feet = Number(k.ecs.get(o.entity, 'pos')?.z);
      const z = !carrier && !(dive > 0) && Number.isFinite(feet) && Math.abs(feet - k.groundAt(o.x, o.y)) > FEET_SLACK ? Math.round(feet * 16) / 16 : undefined;
      const v: OtherView = { id: w.id, name: w.name, x: round(o.x), y: round(o.y), ...this.deckOf(o.entity), ...(carrier ? { carrier } : {}), ...(posture ? { posture } : {}), ...(dive > 0 ? { dive } : {}), ...(z !== undefined ? { z } : {}), facing: o.facing, ...(form ? { form } : {}), ...(b ? { text: b.text } : {}), ...(intro ? { introduction: intro } : {}), ...(held ? { held } : {}), ...(heldSeed !== undefined ? { heldSeed } : {}), ...(dressed ? { worn } : {}) };
      const key = JSON.stringify(v);
      if (c.others.get(w.id) !== key) others.push(v);
      c.others.set(w.id, key);
    }
    if (others.length) out.wanderers = others;
    const left = [...c.others.keys()].filter((id) => !near.has(id));
    for (const id of left) c.others.delete(id);
    if (left.length) out.departed = left;
    return out;
  }

  /**
   * What this client has not heard yet of the panel before its wanderer (T782, ADR-0430): all it shows when it is another opening, then the
   * fields that changed (`null` for one gone); `null` when there is none any more; undefined when nothing changed. Read as that wanderer, and
   * only what the panel names: nobody is told what another looks at (rule 8f).
   */
  private panelChange(c: Client): PanelView | null | undefined {
    const now = this.kernel.as(c.id, () => this.kernel.panelSeen());
    const was = c.panelSeen;
    if (!now) {
      c.panelSeen = undefined;
      return was ? null : undefined;
    }
    const known = was?.n === now.n ? was.fields : undefined;
    const fields: PanelView['fields'] = {};
    const heard = new Map<string, string>();
    for (const [field, v] of Object.entries(now.fields)) {
      const json = JSON.stringify(v);
      heard.set(field, json);
      if (known?.get(field) !== json) fields[field] = v;
    }
    for (const field of known?.keys() ?? []) if (!heard.has(field)) fields[field] = null;
    c.panelSeen = { n: now.n, fields: heard };
    if (known && !Object.keys(fields).length) return undefined;
    // A copy: what the world holds in a component goes on changing after this.
    return JSON.parse(JSON.stringify({ ...now, fields })) as PanelView;
  }

  /** Where an entity is: its `pos`, or the middle of the tile of a rune on the ground (T604); undefined if neither. */
  private whereOf(id: number): { x: number; y: number } | undefined {
    const k = this.kernel;
    if (k.ecs.has(id, 'pos')) return k.ecs.get(id, 'pos');
    const r = shownRune(k.ecs.get(id, 'rune'));
    return r ? { x: r.col + 0.5, y: r.row + 0.5 } : undefined;
  }

  /**
   * What the clients read of somebody (T838, `Kernel.personShown`), once a second of the world for each: what one is doing changes a few times a
   * day, and every client near asks it at every update.
   */
  private personOf(id: number): PersonShown | undefined {
    const second = Math.floor(this.kernel.time);
    if (this.personsAt !== second) (this.persons.clear(), (this.personsAt = second));
    if (!this.persons.has(id)) this.persons.set(id, this.kernel.personShown(id));
    return this.persons.get(id);
  }
  private readonly persons = new Map<number, PersonShown | undefined>();
  private personsAt = -1;

  /** What an entity is, for a client that draws it: everything but where it is. */
  private lookOf(id: number): Omit<EntityView, 'id' | 'x' | 'y'> {
    const k = this.kernel;
    const m = k.ecs.get(id, 'module')?.id ?? k.ecs.get(id, 'pickup')?.item;
    const form = this.formOf(id);
    const b = k.bubbles.get(id);
    const parts: Record<string, unknown> = {};
    for (const name of ENTITY_PARTS) {
      if (!k.ecs.has(id, name)) continue;
      const v = k.ecs.get(id, name);
      parts[name] = name === 'mind' ? {} : name === 'identity' ? this.personOf(id) : name === 'container' ? { size: v?.size, ...(k.locked(id) ? { locked: true } : {}) } : name === 'fitted' ? shownFitted(v) : name === 'rune' ? shownRune(v) : name === 'wreck' ? shownWreck(v) : name === 'spot' || name === 'sign' || name === 'status' ? shownWords(v) : v;
    }
    // A building under way (T245e): of its structure only the stage, so every client sees it rise.
    const stage = k.ecs.get(id, 'structure')?.stage;
    if (typeof stage === 'number' && Number.isFinite(stage) && stage < 1) parts.structure = { stage };
    // The shell of a promise (T667, ADR-0351): only that its door is barred, never which promise; the mirror's menu does not offer to open it.
    if (k.ecs.get(id, 'structure')?.shut) parts.structure = { ...(parts.structure as object | undefined), shut: true };
    // What an individual wears (T353): the ids by zone, read as the kernel reads them; of its inventory nothing else.
    const inv = k.ecs.get(id, 'inventory');
    const worn = inv?.worn ? wornItems(inv, (item) => k.wornZone(item)) : {};
    // A vehicle's form turns with every move (T442): its heading goes in `vehicle`, not in what it is; so what is carried (T511), turned
    // with what carries it by its mirror.
    if (form && (k.ecs.has(id, 'vehicle') || k.ecs.has(id, 'carrier'))) delete form.yaw;
    return {
      ...(m ? { m: String(m) } : {}),
      ...(form ? { form } : {}),
      ...(k.ecs.has(id, 'glyph') ? { glyph: k.ecs.get(id, 'glyph') } : {}),
      ...(Object.keys(parts).length ? { c: parts } : {}),
      ...(b ? { text: b.text } : {}),
      ...(Object.keys(worn).length ? { worn } : {}),
    };
  }

  private formOf(id: number | undefined): FormView | undefined {
    const f = id !== undefined ? this.kernel.ecs.get(id, 'form') : undefined;
    return f ? { model: f.model, seed: f.seed, ...(f.yaw ? { yaw: f.yaw } : {}), ...(f.tint ? { tint: f.tint } : {}), ...(f.done?.length ? { done: [...f.done] } : {}), ...(f.show?.length ? { show: [...f.show] } : {}), ...(f.stratum ? { stratum: f.stratum } : {}), ...(f.out?.length ? { out: [...f.out] } : {}), ...(readFlips(f.doors) ? { doors: readFlips(f.doors)! } : {}) } : undefined;
  }
}
