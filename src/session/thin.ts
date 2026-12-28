// The thin client (T39, ADR-0059): in a multiplayer game the browser does not run the world, the server does. The
// client still boots a kernel, a mirror one (`KernelOptions.mirror`): the same files, so the renderer, the menus
// and the HUD read it as they read the world alone, but nothing is generated, judged or saved in it. This class
// fills it with what the session tells (places, entities, the other wanderers, what this wanderer carries), walks
// this wanderer at once (prediction: the carpet carries them as alone) and sends where they are; the server's
// corrections put them back. What the wanderer does goes to the server; what can be shown at once is shown at
// once (an entity picked up vanishes, a door opens, the inscribed phrase leaves the hand, a slot moves) and undone if
// the server refuses it, or if its next update says that nothing changed. What the wanderer carries (T39b) goes the
// same way: slots, bags, containers, crafting, the mechanics' panels, the actions on tiles. The world's files that
// change come into the mirror; the master's edits stay in theirs, on their branch, until they publish it (T42b).

import type { Kernel } from '../kernel/kernel';
import type { Id } from '../kernel/ecs';
import type { NpcReply } from '../kernel/agents/minds';
import type { FeedEntry } from '../kernel/agents/council';
import type { SessionClient, Outcome } from './client';
import type { ContainerView, FileChanges, Notice, OtherView, ChunkView, ServerMsg, EntityView } from './protocol';
import type { FileMap } from '../kernel/types';
import type { Profile } from '../kernel/wanderers';
import { hashStr, hex } from '../kernel/rng';
import { EMPTY_HANDED, equippedItem, restoredShown, savedInventory, takeFromSlot, type Inventory } from '../kernel/inventory';
import { INPUT_ACTIONS, LUA_LIMITS } from '../kernel/contract';
import { readUncoveredKeys } from '../kernel/cover';
import { readWorn } from '../kernel/wearing';
import { isThing } from '../kernel/moving';
import { ENTITY_PARTS, isMove, readFeet, readRune, type OnDeck } from './protocol';
import { readWreckView } from '../kernel/wreck';
import { outList, readFitted } from '../kernel/fitted';
import { readPersonShown } from '../kernel/glance';
import { shownWords } from '../kernel/netspots';
import { coast, offDeck, onDeck, readVehicleView, turnBetween, type VehiclePose, type VehicleView } from '../kernel/vehicle';
import { readCarrierView, type CarrierView } from '../kernel/carrier';
import { sanePosture } from '../kernel/posture';
import { readRelief, SEA_DRAFT } from '../kernel/relief';
import { readStrata } from '../kernel/strata';
import { readMoved } from '../kernel/network';
import { readPins } from '../kernel/netsign';
import { readWorks } from '../kernel/seatworks';
import { readUnder } from '../kernel/netunder';
import { readSite } from '../kernel/netsite';
import { CLIMB_ACTION } from '../kernel/climb';
import { DIVE_ACTION, readDive, SURFACE_ACTION } from '../kernel/dive';
import { DOOR_ACTION, readFlips, type DoorSpot } from '../kernel/doors';
import { readPace } from '../kernel/worldPace';
import type { Region, RegionAnswer, RegionRequest } from '../kernel/atlas';

/** Seconds between two steps sent (the server checks the walk at its pace; 20 a second are plenty). */
const STEP_EVERY = 0.05;
/** The seconds between two words of where the wanderer points (T783): the Contract's `aims` a second. */
const AIM_EVERY = 1 / LUA_LIMITS.input.aims.value;
/** How fast what moves on the server catches up with where it is (per second): about one update period. */
const FOLLOW = 12;
/** Farther than this (tiles) an entity jumps where it is instead of gliding there. */
const JUMP = 4;
/**
 * Farther than this (tiles) from where the client was at the last step the server read, the server carried its wanderer there (a rune, a door).
 * On a vehicle's deck (T767) the tiles are of the deck: how far a train went since the last step is no distance.
 */
const CARRIED = 8;
/** The steps sent that are remembered (T658), to know where the client was at the one the server read last: a silence of 12 s at 20 a second. */
const SENT_KEPT = 256;
/** The components an entity of the server may have here (besides its place). */
// `structure` arrives only as the stage of a building under way (T245e), and goes when it is finished.
const MIRRORED = ['module', 'form', 'glyph', 'structure', ...ENTITY_PARTS];

/**
 * How fast the mirror's vehicle closes on where the server's is, carried on (T442, per second): the gap a word of the server shows goes in a few
 * tenths of a second, while the vehicle keeps its way; nothing jerks.
 */
const SETTLE = 4;
/** The longest the mirror carries a vehicle on past the server's last word (T442, seconds): a server that is late does not send it far. */
const COAST = 0.5;
/** Turned more than this (radians) from where the server has it, the mirror's vehicle goes there at once (T442), as one farther than `JUMP`. */
const JUMP_TURN = 0.6;
/** The farthest point of a deck a client takes from the wire (T442, tiles from its middle): a galleon is 16 long. */
const DECK_REACH = 64;
/** The mark of a helm another wanderer holds, in a mirror (T442): no wanderer's id has it, so it is never this mirror's own. */
const OTHERS_HELM = 'other:';

/** What the kernel does that a multiplayer game does not do from a player's client yet (the master's R is their branch's). */
const LATER = ['rollback'] as const;

type Act = Parameters<SessionClient['act']>[0];

/** A place of a wanderer: a point of the world, or (T767) of the deck of a vehicle (`on`, its id on the server), in its frame. */
interface Spot {
  x: number;
  y: number;
  on?: number;
}

export class ThinClient {
  /** Server entity → entity of the mirror, and back. */
  private local = new Map<number, Id>();
  private server = new Map<Id, number>();
  private others = new Map<string, Id>();
  /** The other wanderers the server says stand off the ground of their tile (T735, `OtherView.z`): put back on it once it says no height. */
  private raised = new Set<Id>();
  /** Where each mirrored entity is going (the server's last word). */
  private targets = new Map<Id, { x: number; y: number }>();
  /** The vehicles (T442), by their entity here: the server's last word of each (where, heading, way, turn) and when it came. */
  private ships = new Map<Id, { pose: VehiclePose; speed: number; turn: number; at: number }>();
  /** What stands on a vehicle's deck (T442), by its entity here: the vehicle here and the point of its deck the server last had it at. */
  private onDecks = new Map<Id, { ship: Id; lx: number; ly: number }>();
  /**
   * What something carries (T511), by its entity here: who carries it as the server says (an entity's id there, or a wanderer's) and its point;
   * and this client's own wanderer, while the server carries them (`Me.carrier`). The mirror puts them where their carrier is here.
   */
  private hooks = new Map<Id, CarrierView>();
  private myHook?: CarrierView;
  /** Entities picked up here and not yet confirmed: the server's updates do not bring them back meanwhile. */
  private hidden = new Set<number>();
  /** Entities to set again as the server has them, once its next update has come (an optimistic change that may not hold). */
  private recheck = new Set<number>();
  /** The phrase as the server has it (or will, once what was sent arrives). */
  private told: string[] = [];
  /**
   * Messages under way that changed the hand or what is carried here at once: meanwhile the server's updates do
   * not overwrite them (a slot moved here would jump back for a moment).
   */
  private pending = 0;
  /** Those answers are in: the next update says what the server's hand and inventory are now. */
  private adopt = false;
  /** What is carried as last set here from the server (to tell the inventory window when it changes). */
  private carriedKey = '';
  /** The last step sent: in the world, or in the frame of a vehicle's deck (`on`, its id on the server: T442). */
  private lastStep: { x: number; y: number; t: number; on?: number } = { x: NaN, y: NaN, t: 0 };
  private clock = 0;
  private lastCorrection = 0;
  /** The steps sent since the last correction, the newest last (T658): `carried` reads where the client was at the step the server read last. */
  private stepsSent: Array<{ seq: number } & Spot> = [];
  /** Where the last correction put the wanderer (T767): there the server has them until it reads a step sent after it, one beyond `last`. */
  private corrected?: Spot & { last: number };
  /** Where the server last said it has the wanderer (T767), and the step it had read: said only when it changes, and a deck here goes on meanwhile. */
  private lastSaid?: { me: { x: number; y: number } & OnDeck; ack?: number };
  /**
   * The openings and closings of a panel by this client the server has not answered yet (T782): meanwhile what its updates say of the panel was
   * said before it heard, and is not taken; the first after the answer says how it is.
   */
  private panelTurns = 0;
  /** The world's files as the server last told them: the master's branch is what their mirror has that these do not. */
  private main: FileMap = {};
  /** The branch as the server has it (or will, once what was sent arrives). */
  private branchKey = '';

  constructor(
    readonly k: Kernel,
    readonly session: SessionClient,
  ) {
    this.main = { ...session.files };
    this.relay();
    const s = session;
    this.chunks([...s.chunks.values()]);
    this.things([...s.entities.values()]);
    for (const o of s.others.values()) this.other(o);
    if (s.me) {
      this.putMe(s.me.x, s.me.y);
      this.lastStep = { x: s.me.x, y: s.me.y, t: 0 };
      this.myHook = readCarrierView(s.me.carrier);
      this.postured(k.wandererEntity, s.me.posture);
    }
    const pl = k.wandererComp();
    if (pl && s.me) pl.facing = s.me.facing;
    if (s.form) k.ecs.set(k.wandererEntity, 'form', { ...k.ecs.get(k.wandererEntity, 'form'), ...s.form });
    this.state();
    this.told = [...(s.state.hand?.tokens ?? [])];
    this.heard(s.feed);
    s.onMessage = (m) => this.receive(m);
    if (s.master) {
      k.showPlatformFee(s.fee);
      this.openBranch();
      k.connected = [...s.players];
      k.follow = (id) => void this.follow(id);
    }
    // The cards the world does not use (T296), after the master's branch: the master's mirror shows them as faults too.
    k.worldBroken(s.broken);
    // The pace of the world (T373): what the HUD says, as the world has it.
    k.applyPace(s.pace, true);
    // The coarse wind (T484): what the grass and the trees bend with. The ambience of the places around (T774): the light and what falls.
    k.applyWind(s.wind ?? null);
    k.applyAmbient(s.ambient ?? null);
  }

  /**
   * The wanderer chooses who they are (T44a): the server repairs the profile and gives it to the others; here the
   * wanderer wears the look that came of it. What was repaired, if anything, is in the answer's `text`.
   */
  async setProfile(p: Partial<Profile>): Promise<Outcome> {
    const o = await this.session.act({ t: 'profile', profile: p });
    if (o.form) this.k.ecs.set(this.k.wandererEntity, 'form', { ...this.k.ecs.get(this.k.wandererEntity, 'form'), ...o.form });
    return o;
  }

  /**
   * Every frame, after the kernel's ticks: the vehicles go on their way (T442) and carry who stands on them, what moves on the server glides,
   * the wanderer's step and phrase go.
   */
  frame(dt: number): void {
    const k = this.k;
    this.clock += dt;
    if (this.waitingState.length) this.waitingState = this.waitingState.filter((w) => w.until >= this.clock);
    this.sail(dt);
    const f = Math.min(1, dt * FOLLOW);
    for (const [id, to] of this.targets) {
      const p = k.ecs.get(id, 'pos');
      if (!p || !k.ecs.alive.has(id)) {
        this.targets.delete(id);
        continue;
      }
      const d = Math.hypot(to.x - p.x, to.y - p.y);
      if (d > JUMP || d < 0.002) {
        p.x = to.x;
        p.y = to.y;
        this.targets.delete(id);
      } else {
        p.x += (to.x - p.x) * f;
        p.y += (to.y - p.y) * f;
      }
    }
    // What is carried (T511) where what carries it is now here, this wanderer too.
    this.carryHere();
    // Who the server left on the ground stands still there, and it says no more (T767): the deck of this mirror does not take them away.
    if (this.lastSaid && k.zone === 'sim' && k.aboard() !== undefined) this.carried(this.lastSaid.me, this.lastSaid.ack);
    // The keys held, for the systems that run on the server (T263); at the helm they steer (T442).
    this.sayKeys();
    const at = k.wandererCarpet();
    // On a vehicle's deck (T442) the step is in its frame: what was walked on it, not where the deck went meanwhile.
    const deck = k.zone === 'sim' ? k.aboard() : undefined;
    const on = deck !== undefined ? this.server.get(deck) : undefined;
    const pose = deck !== undefined ? k.vehiclePose(deck) : undefined;
    const [sx, sy] = on !== undefined && pose ? onDeck(pose, at.x, at.y) : [at.x, at.y];
    const still = this.lastStep.on === (pose ? on : undefined) && Math.hypot(sx - this.lastStep.x, sy - this.lastStep.y) <= 0.005;
    // In a jump or on a climb (T477) the server carries the body as this mirror does: no step until it has landed; nor while something carries
    // them (T511): the server puts them where it holds them, and corrects them once it lets go.
    const carried = k.ecs.has(k.wandererEntity, 'jump') || k.ecs.has(k.wandererEntity, 'climb') || k.ecs.has(k.wandererEntity, 'carrier');
    if (this.clock - this.lastStep.t >= STEP_EVERY && !still && !carried) {
      if (on !== undefined && pose) {
        this.lastStep = { x: sx, y: sy, t: this.clock, on };
        this.stepsSent.push({ seq: this.session.move(at.x, at.y, { on, lx: sx, ly: sy }), x: sx, y: sy, on });
      } else {
        this.lastStep = { ...at, t: this.clock };
        this.stepsSent.push({ seq: this.session.move(at.x, at.y), x: at.x, y: at.y });
      }
      if (this.stepsSent.length > SENT_KEPT) this.stepsSent.splice(0, this.stepsSent.length - SENT_KEPT);
    }
    // The phrase is the wanderer's own: what they compose here goes to the server when nothing else is under way.
    const hand = k.phrase();
    if (hand && !this.pending && hand.tokens.join(' ') !== this.told.join(' ')) this.phrase(hand.tokens);
  }

  /** Where the server was last told this wanderer points (T783), as it was said; nothing, nowhere. And when, by `clock`. */
  private aimTold = '';
  private aimAt = -Infinity;

  /**
   * What the wanderer holds, what they pressed and where they point (T263, T783): the presses at once, each also here for the systems this mirror runs;
   * the aim only while a module reads it (`Kernel.aiming`), when it changed, so many times a second and with every press: a shot goes where one points.
   */
  private sayKeys(): void {
    const k = this.k;
    const pressed = k.input.takePresses();
    k.pressOf(k.wanderer().id, pressed);
    const aim = k.pointed() ?? null;
    const told = aim ? aim.join() : '';
    const due = told !== this.aimTold && (pressed.length > 0 || !aim || this.clock - this.aimAt >= AIM_EVERY);
    if (due) (this.aimTold = told), (this.aimAt = this.clock);
    this.session.keys(INPUT_ACTIONS.filter((a) => k.input.isHeld(a)), pressed, due ? aim : undefined);
  }

  /**
   * The vehicles go on (T442): each carried on from the server's last word by its way and its turn (`coast`), the gap to where the server has
   * it now closed a little at every frame (`SETTLE`), all of it beyond `JUMP` or `JUMP_TURN`; the kernel carries the wanderer of this
   * client who stands on its deck (`carryMirrored`). Then what stands on a deck goes to its point of it, where the deck is here.
   */
  private sail(dt: number): void {
    const k = this.k;
    // Where what stands on a deck is on it, before the decks go on: they carry it.
    const was = new Map<Id, [number, number]>();
    for (const [id, d] of this.onDecks) {
      const p = k.ecs.get(id, 'pos'), pose = k.vehiclePose(d.ship);
      if (p && pose) was.set(id, onDeck(pose, p.x, p.y));
    }
    for (const [id, s] of this.ships) {
      if (!k.ecs.alive.has(id)) {
        this.ships.delete(id);
        continue;
      }
      // A wagon (T511) goes where what carries it is here (`carryHere`), not on its own way.
      if (this.hooks.has(id)) continue;
      const age = this.clock - s.at;
      // What rolls (T833) swings round the axle behind it.
      const axle = k.axleOf(id);
      const there = coast(s.pose, s.speed, s.turn, Math.min(age, COAST), axle);
      const now = k.vehiclePose(id);
      // A vehicle whose module this client does not know (yet) is no deck here: it is drawn where the server has it, carried on.
      if (!now) {
        const p = k.ecs.get(id, 'pos'), form = k.ecs.get(id, 'form');
        if (p) Object.assign(p, { x: there.x, y: there.y });
        if (form) form.yaw = there.heading;
        continue;
      }
      // On rails (T737): carried on along its track, as this mirror has it from its places, toward where the server has it; never off it.
      const railed = k.railFollow(id, s.pose, there, age < COAST ? s.speed : 0, dt, SETTLE, JUMP, JUMP_TURN);
      if (railed) {
        if (railed.x !== now.x || railed.y !== now.y || railed.heading !== now.heading) k.carryMirrored(id, railed);
        continue;
      }
      let next = age < COAST ? coast(now, s.speed, s.turn, dt, axle) : now;
      const ex = there.x - next.x, ey = there.y - next.y, eh = turnBetween(next.heading, there.heading);
      if (Math.hypot(ex, ey) > JUMP || Math.abs(eh) > JUMP_TURN) next = there;
      else {
        const g = Math.min(1, dt * SETTLE);
        next = { x: next.x + ex * g, y: next.y + ey * g, heading: next.heading + eh * g };
      }
      if (next.x !== now.x || next.y !== now.y || next.heading !== now.heading) k.carryMirrored(id, next);
    }
    const f = Math.min(1, dt * FOLLOW);
    for (const [id, d] of this.onDecks) {
      const p = k.ecs.get(id, 'pos');
      const pose = k.vehiclePose(d.ship);
      if (!p || !k.ecs.alive.has(id) || !pose) {
        this.onDecks.delete(id);
        continue;
      }
      const [lx, ly] = was.get(id) ?? onDeck(pose, p.x, p.y);
      const far = Math.hypot(d.lx - lx, d.ly - ly) > JUMP;
      [p.x, p.y] = offDeck(pose, far ? d.lx : lx + (d.lx - lx) * f, far ? d.ly : ly + (d.ly - ly) * f);
    }
  }

  /** How somebody is, as the server says (T832), read without trusting it: seated, lying…; on their feet where it says nothing. */
  private postured(id: Id, said: unknown): void {
    const p = sanePosture(said);
    if (p) this.k.ecs.set(id, 'posture', p);
    else this.k.ecs.remove(id, 'posture');
  }

  /**
   * What is carried (T511) goes where what carries it is here: the server says who carries what (`carrier`, by its ids), this mirror has where
   * each carrier is now (a vehicle carried on, someone gliding, this wanderer walking); the kernel puts each at its point of it, from the roots
   * of the chains down (`showCarried`), so that nothing trembles on what carries it. This client's own wanderer too, while the server carries
   * them: they do not walk, and their keys go to the server. Who carries not here (yet): it stays where the server last had it.
   */
  private carryHere(): void {
    const k = this.k;
    if (!this.hooks.size && !this.myHook && !k.ecs.has(k.wandererEntity, 'carrier')) return;
    const here = (by: number | string): Id | undefined => (typeof by === 'number' ? this.local.get(by) : by === this.session.id ? k.wandererEntity : this.others.get(by));
    const hold = (id: Id, h: CarrierView | undefined) => {
      const by = h ? here(h.by) : undefined;
      if (!h || by === undefined || by === id || !k.ecs.alive.has(by)) return k.ecs.remove(id, 'carrier');
      k.ecs.set(id, 'carrier', { by, lx: h.lx, ly: h.ly, lz: h.lz, yaw: h.yaw, ...(h.leave ? { leave: h.leave } : {}), ...(h.trail !== undefined ? { trail: h.trail } : {}), ...(h.seat ? { seat: true } : {}) });
    };
    for (const [id, h] of this.hooks) {
      if (!k.ecs.alive.has(id)) this.hooks.delete(id);
      else hold(id, h);
    }
    hold(k.wandererEntity, this.myHook);
    // A car of a train (T738) along the track behind the one it follows; where the server last had it says the branch it took.
    k.showCarried((id) => this.ships.get(id)?.pose);
  }

  // --- What the server says ----------------------------------------------------------------------

  private receive(m: ServerMsg): void {
    switch (m.t) {
      case 'world':
        // Not an error (T127): the wanderer stays connected and comes back in by themselves.
        this.k.message(m.text, m.state === 'resumed' ? 'info' : 'warn');
        break;
      case 'welcome':
        this.again(m.files);
        break;
      case 'refusal':
        this.k.message(m.reason, 'warn');
        break;
      case 'update':
        // The cards the world does not use (T296) first: the entities that come with them are drawn as the world has them.
        if (m.broken) this.k.worldBroken(this.session.broken);
        if (m.pace) this.k.applyPace(this.session.pace, true);
        if (m.wind !== undefined) this.k.applyWind(this.session.wind ?? null);
        if (m.ambient !== undefined) this.k.applyAmbient(this.session.ambient ?? null);
        this.chunks(m.chunks ?? []);
        this.things(m.entities ?? []);
        for (const id of m.gone ?? []) this.drop(id);
        for (const o of m.wanderers ?? []) this.other(o);
        for (const id of m.departed ?? []) {
          const e = this.others.get(id);
          if (e !== undefined) {
            this.k.ecs.destroy(e);
            this.onDecks.delete(e);
            this.hooks.delete(e);
            this.raised.delete(e);
          }
          this.others.delete(id);
        }
        if (m.players && this.session.master) this.players();
        if (m.me) {
          this.lastSaid = { me: m.me, ack: m.ack };
          this.carried(m.me, m.ack);
          // What carries them now (T511), or nothing: let go, the server's correction puts them where it has them.
          this.myHook = readCarrierView(m.me.carrier);
          if (!this.myHook) this.k.ecs.remove(this.k.wandererEntity, 'carrier');
          this.postured(this.k.wandererEntity, m.me.posture);
        }
        if (m.state || this.adopt) this.state();
        // The sounds and the effects around (T784): on the mirror's bus, where the page hears them as alone.
        if (m.cues) this.k.applyCues(m.cues);
        // The panel before this wanderer (T782): opened by the world, or shown here already; what it shows; or none any more.
        if (m.panel !== undefined && !this.panelTurns) this.k.takePanel(this.session.panel);
        // A container the world opened to them outside what they do.
        if (m.opened) this.container(m.opened);
        // What waited for the wanderer's state (T477): it has come.
        if (m.state) for (const w of this.waitingState.splice(0)) if (w.until >= this.clock) w.fn();
        for (const n of m.notices ?? []) this.notice(n);
        this.adopt = false;
        if (Math.abs(m.time - this.k.time) > 0.5) this.k.time = m.time;
        // What was shown at once is now what the server says.
        for (const id of this.recheck) this.resync(id);
        this.recheck.clear();
        break;
      case 'council':
        this.heard(m.entries);
        break;
      case 'file':
        this.worldFiles(m.files);
        break;
      case 'branch':
        this.councilOnBranch(m.files);
        break;
      case 'correction':
        // The latest word wins: an older correction, overtaken by steps already corrected, is not applied again.
        if (m.seq < this.lastCorrection) break;
        this.lastCorrection = m.seq;
        this.correction(m);
        break;
    }
  }

  /**
   * A second way in: the world started again (T127). Its entities are new and it may have gone back to an older commit, so what the mirror
   * holds of the old one goes and everything is taken again from what it told, as the first time.
   */
  private again(files: FileMap): void {
    const k = this.k;
    const s = this.session;
    for (const e of [...this.local.values(), ...this.others.values()]) k.ecs.destroy(e);
    this.local.clear();
    this.server.clear();
    this.others.clear();
    this.raised.clear();
    this.targets.clear();
    this.ships.clear();
    this.onDecks.clear();
    this.hooks.clear();
    this.myHook = undefined;
    // The new world has heard of no aim (T783).
    this.aimTold = '';
    k.ecs.remove(k.wandererEntity, 'carrier');
    k.ecs.remove(k.wandererEntity, 'posture');
    this.hidden.clear();
    this.recheck.clear();
    this.pending = 0;
    this.adopt = false;
    this.lastCorrection = 0;
    this.stepsSent = [];
    this.corrected = undefined;
    this.lastSaid = undefined;
    // No panel is open in a world that began again (T782).
    this.panelTurns = 0;
    k.takePanel(undefined);
    const changed: FileChanges = {};
    for (const [p, v] of Object.entries(files)) if (this.main[p] !== v) changed[p] = v;
    for (const p of Object.keys(this.main)) if (files[p] === undefined) changed[p] = null;
    if (Object.keys(changed).length) this.worldFiles(changed);
    k.worldBroken(s.broken);
    // The pace of the world (T373): what the HUD says, as the world has it.
    k.applyPace(s.pace, true);
    k.applyWind(s.wind ?? null);
    k.applyAmbient(s.ambient ?? null);
    this.chunks([...s.chunks.values()]);
    this.things([...s.entities.values()]);
    for (const o of s.others.values()) this.other(o);
    if (s.me) {
      this.putMe(s.me.x, s.me.y);
      this.lastStep = { x: s.me.x, y: s.me.y, t: this.clock };
      this.myHook = readCarrierView(s.me.carrier);
      this.postured(k.wandererEntity, s.me.posture);
    }
    this.state();
    this.told = [...(s.state.hand?.tokens ?? [])];
    Object.assign(k.phrase(), { tokens: [...this.told], sel: 0 });
    if (s.master) k.connected = [...s.players];
  }

  /** The players connected (the master's, T42c); the one followed has left: the view comes back to the master. */
  private players(): void {
    const k = this.k;
    k.connected = [...this.session.players];
    if (k.watching && !k.connected.some((p) => p.id === k.watching)) this.watching(undefined);
  }

  /**
   * The master follows a player (T42c), or stops: the camera goes above them at once, the server sends what is around
   * them; if it refuses, the view comes back.
   */
  private async follow(id?: string): Promise<void> {
    const k = this.k;
    if (id && !k.connected?.some((p) => p.id === id)) return k.message('Nessun giocatore collegato con questo nome.', 'warn');
    this.watching(id);
    const r = await this.session.act({ t: 'follow', ...(id ? { id } : {}) });
    if (!r.ok && k.watching === id) {
      this.watching(undefined);
      k.message(r.reason ?? 'Non si può seguire.', 'warn');
    }
  }

  private watching(id: string | undefined): void {
    if (this.k.watching === id) return;
    this.k.watching = id;
    this.k.bus.emit('watch:changed', { id });
  }

  /** The Council at work on the server (the master's client only, T41): its feed, its avatars in the studio. */
  private heard(voices: FeedEntry[]): void {
    const c = this.k.council;
    for (const e of voices) {
      c.feed.push(e);
      if (c.feed.length > 400) c.feed.shift();
      c.onFeed?.(e);
    }
  }

  /** The wanderer is here in the world: on their circle where they are, their carpet under them. */
  private putMe(x: number, y: number): void {
    const c = this.k.carpet();
    const p = this.k.wandererPos();
    if (c && p) Object.assign(c, { ox: x - p.x, oy: y - p.y });
  }

  /**
   * The server put the wanderer here: in the world, or (T442) at a point of a vehicle's deck, which goes where this client has the deck: the
   * deck here and the server's are a moment apart, the point of it is the same.
   */
  private correction(m: { seq: number; x: number; y: number; carrier?: unknown; posture?: unknown } & OnDeck): void {
    // What carries them now (T511), as the server says with the correction: let go, nothing here puts them back on what carried them.
    this.myHook = readCarrierView(m.carrier);
    if (!this.myHook) this.k.ecs.remove(this.k.wandererEntity, 'carrier');
    this.postured(this.k.wandererEntity, m.posture);
    this.putThere(m);
    // The steps sent before it are not walked (`heard`): from here on the server has them where it put them, until it reads a step sent after (T767).
    const { x, y, on } = this.lastStep;
    this.corrected = { x, y, on, last: Math.max(m.seq, this.stepsSent[this.stepsSent.length - 1]?.seq ?? 0) };
    this.stepsSent = [];
    this.lastSaid = { me: m, ack: m.seq };
  }

  /** Where the server has the wanderer on a vehicle's deck (T442), read without trusting it: the vehicle here and its pose, the point of its deck. */
  private deckHere(m: OnDeck): { ship: Id; pose: VehiclePose; on: number; lx: number; ly: number } | undefined {
    const ship = typeof m.on === 'number' ? this.local.get(m.on) : undefined;
    const pose = ship !== undefined ? this.k.vehiclePose(ship) : undefined;
    const lx = Number(m.lx), ly = Number(m.ly);
    if (!pose || !Number.isFinite(lx) || !Number.isFinite(ly) || Math.abs(lx) > DECK_REACH || Math.abs(ly) > DECK_REACH) return undefined;
    return { ship: ship!, pose, on: m.on!, lx, ly };
  }

  /** Puts the wanderer where the server has them: at that point of a deck, where the deck is here, or in the world. */
  private putThere(m: { x: number; y: number } & OnDeck): void {
    const deck = this.deckHere(m);
    if (deck) {
      const [x, y] = offDeck(deck.pose, deck.lx, deck.ly);
      this.putMe(x, y);
      // Their feet on its floor there (T737): on the water a deck takes the feet by itself, on land the ground under it would keep them.
      this.k.standOnDeck(deck.ship);
      this.lastStep = { x: deck.lx, y: deck.ly, t: this.clock, on: deck.on };
      return;
    }
    this.putMe(m.x, m.y);
    this.lastStep = { x: m.x, y: m.y, t: this.clock };
  }

  /**
   * Where the server has the wanderer, at the last step of this client it had read (`ack`, T658): compared with where this client was at that
   * step, far means they were carried. Compared with where it is now, a silence of the world that left the server some seconds behind put the
   * wanderer back to where the server had got to, and then forward again as it read on. The step it had read, while others are still on their way;
   * where the last correction put them, if it was read before any sent since (T767); where they are now, when nothing is on its way.
   *
   * On a vehicle's deck (T767) the two are compared on the deck: who rides standing walks no step, and the last one the server read stays on the
   * platform while the train goes. Compared in the world, eight tiles on, every update put them where the server's train was, off their place on
   * the train of this mirror by all it had run in between.
   */
  private carried(me: { x: number; y: number } & OnDeck, ack?: number): void {
    const k = this.k;
    const heard = typeof ack === 'number' ? ack : NaN;
    const underWay = heard < (this.stepsSent[this.stepsSent.length - 1]?.seq ?? -Infinity);
    const said: Spot | undefined = underWay ? (this.stepsSent.find((s) => s.seq === heard) ?? (this.corrected && heard <= this.corrected.last ? this.corrected : undefined)) : undefined;
    const now = k.wandererCarpet();
    const deck = this.deckHere(me);
    if (deck) {
      const mine = said?.on === deck.on ? [said.x, said.y] : k.aboard() === deck.ship ? onDeck(deck.pose, now.x, now.y) : undefined;
      if (mine && Math.hypot(deck.lx - mine[0], deck.ly - mine[1]) <= CARRIED) return;
    }
    const at = said && said.on === undefined ? said : now;
    if (Math.hypot(me.x - at.x, me.y - at.y) <= CARRIED) return;
    this.putThere(me);
  }

  private chunks(list: ChunkView[]): void {
    const wetCode = Object.keys(this.k.palette).find((c) => c !== SEA_DRAFT && this.k.palette[c]?.layer === 'liquid') ?? SEA_DRAFT;
    for (const v of list) {
      const sea = new Set(v.sea);
      const prev = this.k.chunks.get(v.key);
      // Base relief and seabed levels in a true-relief world (T475, T480): the server's when sent, else kept; validated without trusting.
      const relief = readRelief(v.relief, this.k.config.chunkSize) ?? prev?.relief;
      let bed = readRelief(v.bed, this.k.config.chunkSize) ?? prev?.bed;
      if (bed && relief) {
        let clamped = false;
        for (let i = 0; i < bed.length; i++) if (bed[i]! > relief[i]!) { clamped = true; break; }
        if (clamped) {
          bed = Int16Array.from(bed);
          for (let i = 0; i < bed.length; i++) if (bed[i]! > relief[i]!) bed[i] = relief[i]!;
        }
      }
      this.k.chunks.set(v.key, {
        cx: v.cx,
        cy: v.cy,
        key: v.key,
        // Where the sea is (T51a), and where the true-relief bed lies under the surface (shallow draft water, T480) so `worldLevels` keeps the server's `wasWet`.
        draft: v.sea || (bed && relief)
          ? [...v.tiles].map((c, i) => (sea.has(i) ? SEA_DRAFT : bed && relief && bed[i]! < relief[i]! ? wetCode : c)).join('')
          : v.tiles,
        tiles: v.tiles,
        version: v.version,
        stage: v.stage,
        ...(v.name ? { place: { name: v.name, description: '', glance: typeof v.glance === 'string' ? v.glance.slice(0, 400) : '' } } : {}),
        lots: (v.lots ?? []).map(([x0, y0, x1, y1]) => ({ x0, y0, x1, y1, floor: [], walls: [], doors: [] })),
        // The lot of its block (T370): flat at the block's level, as the server has it.
        ...(Array.isArray(v.block) && v.block.length === 5 && v.block.every(Number.isFinite) ? { blockLot: { x0: v.block[0], y0: v.block[1], x1: v.block[2], y1: v.block[3], level: v.block[4] } } : {}),
        ...(v.digs ? { digs: v.digs } : {}),
        ...(v.water ? { water: v.water } : {}),
        // Its ramps (T474): the earth the server moved, read without trusting it; added to the levels as the server adds it.
        ...(() => {
          const ramps = readMoved(v.ramps, this.k.config.chunkSize);
          return ramps ? { ramps } : {};
        })(),
        // The levels of the seats of the nets (T730): the server's, read without trusting them; its ground lies there as the server's.
        ...(() => {
          const pins = readPins(v.pins, this.k.config.chunkSize);
          return pins ? { pins } : {};
        })(),
        // The works of the seats (T734): the server's decks, bores and pillars, read without trusting them; its body stands on them as the server's.
        ...(() => {
          const works = readWorks(v.works, this.k.config.chunkSize);
          return works ? { works } : {};
        })(),
        // The nets under the ground (T735): the server's bores, pits and manholes, read without trusting them; its body walks them as the server's.
        ...(() => {
          const under = readUnder(v.under, this.k.config.chunkSize);
          return under ? { under } : {};
        })(),
        // The fences of the works sites (T733): the server's, read without trusting them; a wall on the ground for its body as for the server's.
        ...(() => {
          const site = readSite(v.site, this.k.config.chunkSize);
          return site ? { site } : {};
        })(),
        // The tracks of the rails (T737) come after, read without trusting them, with the states of their switches (`takeTrack`).
        // The strata (T418): the server's when it sends them, else the ones already had; never what is not good.
        ...(() => {
          const strata = readStrata(v.strata, this.k.config.chunkSize, this.k.strata) ?? prev?.strata;
          return strata ? { strata } : {};
        })(),
        ...(relief ? { relief } : {}),
        ...(bed ? { bed } : {}),
        // The instances of cover that are things of the world (T545): read without trusting, at most what a place may have.
        ...(() => {
          const uncovered = readUncoveredKeys(v.uncovered, this.k.config.chunkSize);
          return uncovered.length ? { uncovered } : {};
        })(),
        // The mark of the hydrography (T704): only `true` counts.
        ...(v.hydro === true ? { hydro: true as const } : {}),
      });
      // The tracks of its rails (T737): the server's, read without trusting them, with the states of their switches.
      const now = this.k.chunks.get(v.key)!;
      now.track = prev?.track;
      this.k.takeTrack(now, v.track);
    }
  }

  private things(list: EntityView[]): void {
    for (const t of list) {
      if (this.hidden.has(t.id)) continue;
      const known = this.local.get(t.id);
      // Only where it is now: it glides there (on a deck, to its point of it; a vehicle carries on: T442).
      if (known !== undefined && this.k.ecs.alive.has(known) && isMove(t)) {
        // A rune on the ground (T604) is where its tile is: it never moves.
        if (!this.k.ecs.has(known, 'pos')) continue;
        this.place(known, t, false);
        continue;
      }
      this.look(t);
    }
  }

  /**
   * Where the server has an entity: a vehicle (T442) carries on from its word; what stands on a deck goes to its point of it, where the deck
   * is here; anything else glides to where it is. `fresh`: it was just made here, where the server has it.
   */
  private place(id: Id, t: { x: number; y: number; vehicle?: unknown; carrier?: unknown; posture?: unknown } & OnDeck, fresh: boolean): void {
    this.postured(id, t.posture);
    // Carried (T511): where what carries it holds it here (`carryHere`), neither gliding on its own nor on a deck.
    const hook = readCarrierView(t.carrier);
    if (hook) this.hooks.set(id, hook);
    else if (this.hooks.delete(id)) this.k.ecs.remove(id, 'carrier');
    const v = readVehicleView(t.vehicle);
    if (v) return this.ship(id, t, v, fresh);
    this.ships.delete(id);
    if (hook) {
      this.targets.delete(id);
      this.onDecks.delete(id);
      return;
    }
    const ship = typeof t.on === 'number' ? this.local.get(t.on) : undefined;
    const lx = Number(t.lx), ly = Number(t.ly);
    if (ship !== undefined && this.ships.has(ship) && Number.isFinite(lx) && Number.isFinite(ly) && Math.abs(lx) <= DECK_REACH && Math.abs(ly) <= DECK_REACH) {
      this.targets.delete(id);
      this.onDecks.set(id, { ship, lx, ly });
      const pose = fresh ? this.k.vehiclePose(ship) : undefined;
      const p = this.k.ecs.get(id, 'pos');
      if (pose && p) [p.x, p.y] = offDeck(pose, lx, ly);
      return;
    }
    this.onDecks.delete(id);
    if (!fresh) this.targets.set(id, { x: t.x, y: t.y });
  }

  /**
   * A vehicle as the server says it (T442): its way and turn, the anchor, its helm (this client's wanderer, when the server says so, is this
   * mirror's), which make its menu here; where it is and its heading are carried on from here (`sail`), from the start when it is new.
   */
  private ship(id: Id, t: { x: number; y: number }, v: VehicleView, fresh: boolean): void {
    const k = this.k;
    this.targets.delete(id);
    this.onDecks.delete(id);
    const known = this.ships.has(id) && !fresh;
    const was = k.ecs.get(id, 'vehicle');
    const heading = known && Number.isFinite(was?.heading) ? was.heading : v.heading;
    // Another's helm is never this mirror's wanderer, whose id (`me`) may be the server's id of the master: it is marked as another's.
    const helm = v.helm === undefined ? undefined : v.helm === this.session.id ? k.wanderer().id : `${OTHERS_HELM}${v.helm}`;
    k.ecs.set(id, 'vehicle', { heading, speed: v.speed, turn: v.turn, thrust: 0, steer: 0, power: 1, anchored: v.anchored, ...(helm !== undefined ? { helm } : {}), ...(v.run ? { run: v.run } : {}), ...(v.layer ? { layer: v.layer } : {}), ...(v.transit ? { transit: { ...v.transit } } : {}) });
    const form = k.ecs.get(id, 'form');
    if (form) form.yaw = heading;
    this.ships.set(id, { pose: { x: t.x, y: t.y, heading: v.heading }, speed: v.speed, turn: v.turn, at: this.clock });
    if (!known) {
      const p = k.ecs.get(id, 'pos');
      if (p) Object.assign(p, { x: t.x, y: t.y });
    }
  }

  /** An entity as the server sees it: made here if new, its components set to what they are. */
  private look(t: EntityView): Id {
    const k = this.k;
    let id = this.local.get(t.id);
    let fresh = false;
    // A rune on the ground (T604) is its tile, as alone: no `pos`, so it is never a thing in front, nor glides.
    const rune = t.c && 'rune' in t.c ? readRune(t.c.rune) : undefined;
    if (id === undefined || !k.ecs.alive.has(id)) {
      fresh = true;
      id = k.ecs.spawn(rune ? {} : { pos: { x: t.x, y: t.y } });
      this.local.set(t.id, id);
      this.server.set(id, t.id);
    }
    const parts: Record<string, unknown> = { ...(t.c ?? {}) };
    // An item on the ground has no module: what it is, is what it would be in the hand.
    if (t.m && (t.c?.pickup as { item?: string } | undefined)?.item !== t.m) parts.module = { id: t.m };
    // A card that does not work here is not drawn (T296): the generic of its class in its place, as the world does. The pieces of a
    // building's interior taken away (T514) as a list of keys, whatever came.
    if (t.form) {
      const { out, doors, ...form } = t.form;
      const gone = outList(out);
      // The doors of a complex not as the rule says (T726): keys that read, whatever came.
      const flips = readFlips(doors);
      parts.form = k.worn({ ...form, ...(gone ? { out: gone } : {}), ...(flips ? { doors: flips } : {}) });
    }
    // Somebody (T838): their name, their trade, what one sees of them, what they are doing; four texts as they are sent and nothing else.
    if ('identity' in parts) {
      const who = readPersonShown(parts.identity);
      if (who) parts.identity = who;
      else delete parts.identity;
    }
    // A piece of an interior (T514): what it is and where, numbers and short texts, or nothing.
    // The words of the things of the streets (T835), read as they are sent and nothing else.
    for (const name of ['spot', 'sign', 'status'] as const) if (name in parts) parts[name] = shownWords(parts[name]);
    if ('fitted' in parts) {
      const piece = readFitted(parts.fitted);
      if (piece) parts.fitted = piece;
      else delete parts.fitted;
    }
    // A wreck going down (T444): whether in the water, how long, how much is left; numbers within the kernel's limits, or nothing.
    if ('wreck' in parts) {
      const w = readWreckView(parts.wreck);
      if (w) parts.wreck = w;
      else delete parts.wreck;
    }
    if (t.glyph) parts.glyph = t.glyph;
    if (rune) parts.rune = rune;
    else delete parts.rune;
    for (const name of MIRRORED) {
      // An opened container keeps what it was seen to hold (the server sends only its size with the entity), until it is shut (T856).
      if (name === 'container' && name in parts) {
        const was = k.ecs.get(id, name), part = parts[name] as { size?: number; locked?: unknown };
        const locked = part.locked === true;
        k.ecs.set(id, name, { ...(locked ? {} : was), size: part.size, locked });
        if (locked && !was?.locked) k.bus.emit('ui:container:shut', { id });
      }
      else if (name in parts) k.ecs.set(id, name, parts[name]);
      else k.ecs.remove(id, name);
    }
    // What it wears (T353): the zones and a text of an id for each, whatever else came is left out; the renderer dresses it from here.
    const worn = readWorn(t.worn);
    if (worn) k.ecs.set(id, 'worn', worn);
    else k.ecs.remove(id, 'worn');
    if (t.text) this.say(id, t.text);
    else k.bubbles.delete(id);
    // Where it is, after what it is (T442: a vehicle's form takes its heading here); a rune is where its tile is.
    if (!rune) this.place(id, t, fresh);
    return id;
  }

  private drop(sid: number): void {
    const id = this.local.get(sid);
    if (id !== undefined) {
      this.k.ecs.destroy(id);
      this.ships.delete(id);
      this.onDecks.delete(id);
      this.hooks.delete(id);
    }
    this.local.delete(sid);
    if (id !== undefined) this.server.delete(id);
    this.hidden.delete(sid);
  }

  /** Another wanderer: their model with their seed and colour, walking where the server has them. */
  private other(o: OtherView): void {
    const k = this.k;
    let id = this.others.get(o.id);
    let fresh = false;
    if (id === undefined || !k.ecs.alive.has(id)) {
      fresh = true;
      const me = k.ecs.get(k.wandererEntity, 'glyph');
      id = k.ecs.spawn({ pos: { x: o.x, y: o.y }, glyph: { ...(me ?? { glyph: '@', color: '#ffffff' }) }, body: { r: 0.3, solid: false }, wander: {} });
      this.others.set(o.id, id);
    }
    // On a vehicle's deck (T442) at their point of it, where the deck is here: they do not tremble on it.
    this.place(id, o, fresh);
    // Off the ground of their tile (T735): the floor nearest to the height the server says (`settleHeights` keeps them on it); back on
    // the ground once it says none. Who never left the ground keeps what the mirror has of them.
    const feet = readFeet(o.z);
    const at = k.ecs.get(id, 'pos');
    if (at && feet !== undefined) {
      at.z = feet;
      this.raised.add(id);
    } else if (at && this.raised.delete(id)) delete at.z;
    // What they wield (T288): the renderer puts it in their hand; a string or nothing, whatever came.
    // What they hold (T288), and the seed of its look when it is a thing of the world they carry (T292): numbers and a text only.
    const held = typeof o.held === 'string' && o.held ? o.held.slice(0, 120) : undefined;
    const seed = held && typeof o.heldSeed === 'number' && Number.isInteger(o.heldSeed) && Math.abs(o.heldSeed) < 1e9 ? o.heldSeed : undefined;
    // What they wear (T290): the zones and a text of an id for each, whatever else came is left out.
    const worn = readWorn(o.worn);
    // Where they face (T511): what they carry is turned with them here as on the server.
    const facing = o.facing === 'up' || o.facing === 'left' || o.facing === 'right' ? o.facing : 'down';
    k.ecs.set(id, 'remote', { id: o.id, name: o.name, facing, introduction: o.introduction ?? '', ...(held ? { held } : {}), ...(seed !== undefined ? { heldSeed: seed } : {}), ...(worn ? { worn } : {}) });
    // Under the water (T481): a number within the deepest dive, else they swim at the surface.
    const dive = readDive(o.dive);
    if (dive !== undefined) k.ecs.set(id, 'dive', { depth: dive });
    else k.ecs.remove(id, 'dive');
    k.ecs.set(id, 'identity', { name: o.name });
    if (o.form) k.ecs.set(id, 'form', { ...o.form });
    if (o.text) this.say(id, o.text);
  }

  /** What another wanderer did to this one (T43a, T43b), or what death cost them (T43c). */
  private notice(n: Notice): void {
    const k = this.k;
    if (n.type === 'death') {
      if (this.session.me) {
        this.putMe(this.session.me.x, this.session.me.y);
        this.lastStep = { x: this.session.me.x, y: this.session.me.y, t: this.clock };
      }
      this.pending = 0;
      this.told = [...(this.session.state.hand?.tokens ?? [])];
      Object.assign(k.phrase(), { tokens: [...this.told], sel: 0 });
      this.state();
      // The screen of death (T44c), as alone, but the world goes on: what was lost and where one wakes up.
      k.bus.emit('ui:died', { cause: n.name, text: n.text, lost: n.lost ?? [], where: n.where ?? 'here' });
      return k.message(`Sei morto di ${n.name}. ${n.text}`, 'warn');
    }
    if (n.type === 'credits') {
      k.bus.emit('ui:credits:exhausted', { reason: n.reason ?? 'exhausted', text: n.text });
      return k.message(n.text, 'warn');
    }
    // Words of the world to this wanderer outside what they do (T442: a hull that bumps, a helm let go).
    if (n.type === 'world') return k.message(n.text, n.tone === 'warn' || n.tone === 'good' ? n.tone : 'info');
    if (n.type === 'give') return k.message(`${n.name} ti dà ${n.text}.`, 'good');
    if (n.type === 'other') return k.message(`${n.name}: ${n.text}`);
    const id = this.others.get(n.from);
    if (id !== undefined) k.bus.emit('ui:heard', { id, name: n.name, text: n.text });
    k.message(`${n.name}: «${n.text}»`);
  }

  private say(id: Id, text: string): void {
    const b = this.k.bubbles.get(id);
    if (b?.text !== text) this.k.bubbles.set(id, { text, until: this.k.time + 4 + text.length / 25 });
  }

  /**
   * What the wanderer carries and is, as the server has it: what is carried and the phrase only when nothing that
   * changed them here is under way, the phrase only when the server changed it.
   */
  private state(): void {
    const k = this.k;
    const s = this.session.state;
    const pid = k.wandererEntity;
    if (s.needs) {
      const needs: Record<string, unknown> = { ...(k.needs() ?? {}), ...s.needs };
      // The breath the server no longer counts (T481: a dive over, in a world that does not count it) goes here too, and its bar with it.
      if (!('oxygen' in s.needs)) delete needs.oxygen;
      k.ecs.set(pid, 'needs', needs);
    }
    if (s.states) k.ecs.set(pid, 'states', structuredClone(s.states));
    if (s.spend !== undefined) k.setSpendSeen(s.spend);
    // The state comes whole: what the Council is not there for, or nothing missing (T665).
    k.setAbsentTasks(s.absent ?? []);
    if (typeof s.credits === 'number') {
      const prev = k.creditsOf(k.wanderer().id);
      k.setCredits(k.wanderer().id, s.credits);
      if (prev > 0 && s.credits === 0) {
        k.bus.emit('ui:credits:exhausted', { reason: 'exhausted' });
      }
    }
    if (!this.pending) {
      if (s.inventory) k.ecs.set(pid, 'inventory', restoredShown(structuredClone(s.inventory) as Inventory));
      if (s.slots) k.ecs.set(pid, 'slots', structuredClone(s.slots));
      const key = JSON.stringify([savedInventory(k.inventory()), k.slots()]);
      if (key !== this.carriedKey) k.bus.emit('inventory:changed', {});
      this.carriedKey = key;
    }
    const tokens = s.hand?.tokens;
    if (tokens && !this.pending && tokens.join(' ') !== this.told.join(' ')) {
      // A rune picked up, the phrase spoken or inscribed: the server's phrase becomes the hand's.
      this.told = [...tokens];
      const hand = k.phrase();
      hand.tokens = [...tokens];
      hand.sel = Math.max(0, Math.min(s.hand?.sel ?? 0, tokens.length - 1));
    }
  }

  /** Sets an entity again as the server's last update has it (or takes it away, if it is not there any more). */
  private resync(sid: number): void {
    this.hidden.delete(sid);
    const t = this.session.entities.get(sid);
    if (t) this.look(t);
    else this.drop(sid);
  }

  // --- The world's files, the master's branch (T42b) -----------------------------------------------

  /**
   * The world's files changed (the Council, a publication): the mirror takes them as a commit of its own, but where the
   * master's branch has a version of theirs (it wins until they publish). An edit not yet committed stays on top.
   */
  private worldFiles(changes: FileChanges): void {
    const k = this.k;
    const repo = k.repo;
    const mine = this.session.master ? this.branch().files : {};
    for (const [p, v] of Object.entries(changes)) {
      if (v === null) delete this.main[p];
      else this.main[p] = v;
    }
    const head = repo.head().files;
    const dirty: FileChanges = {};
    for (const p of new Set([...Object.keys(head), ...Object.keys(repo.working)])) if (repo.working[p] !== head[p]) dirty[p] = repo.working[p] ?? null;
    const took = Object.entries(changes).filter(([p, v]) => !(p in mine) && (head[p] ?? null) !== v);
    const kept = Object.keys(mine).filter((p) => p in changes && (head[p] ?? null) !== changes[p]);
    if (took.length) {
      repo.restore();
      for (const [p, v] of took) repo.write(p, v);
      repo.commit(`dal mondo: ${took.slice(0, 6).map(([p]) => p).join(', ')}${took.length > 6 ? '…' : ''}`, 'kernel');
      for (const [p, v] of Object.entries(dirty)) repo.write(p, v);
      k.applyFiles({ ...repo.working });
    }
    for (const p of kept) k.log('repo', `${p} è cambiato nel mondo: nel tuo ramo resta la tua versione`);
    if (this.session.master) this.sendBranch();
  }

  /**
   * What the Council made on the master's branch (T42e), on the server: a commit of their mirror, and so of their branch.
   * An edit not yet committed stays on top.
   */
  private councilOnBranch(changes: FileChanges): void {
    const repo = this.k.repo;
    const paths = Object.keys(changes);
    if (!this.session.master || !paths.length) return;
    const head = repo.head().files;
    const dirty: FileChanges = {};
    for (const p of new Set([...Object.keys(head), ...Object.keys(repo.working)])) if (repo.working[p] !== head[p]) dirty[p] = repo.working[p] ?? null;
    repo.restore();
    // Fenced on the server (`fenceCouncil` of its kernel of the branch): what the kernel wrote there, universe.json too (T452), is not refused here.
    for (const [p, v] of Object.entries(changes)) {
      if (typeof v === 'string') this.k.writeCommanded(p, v);
      else repo.write(p, v);
    }
    repo.commit(`il Concilio sul tuo ramo: ${paths.slice(0, 6).join(', ')}${paths.length > 6 ? '…' : ''}`, 'agent');
    for (const [p, v] of Object.entries(dirty)) repo.write(p, v);
    this.k.applyFiles({ ...repo.working });
  }

  /** The master's mirror: the branch the server kept comes back into it, and every commit of it goes to the server. */
  private openBranch(): void {
    const k = this.k;
    const kept = Object.entries(this.session.branch);
    if (kept.length) {
      for (const [p, v] of kept) k.repo.write(p, v);
      k.repo.commit('il tuo ramo, com’era', 'player');
      k.applyFiles({ ...k.repo.working });
    }
    this.branchKey = JSON.stringify(this.branch().files);
    k.repo.onCommit = () => this.sendBranch();
    k.publisher = { branch: () => Object.keys(this.branch().files).sort(), publish: () => this.publish() };
    // The mirror's first load came before it was known to be the master's (T772).
    k.seedFaults();
  }

  /** What the mirror's last valid commit has that the world does not, and the world's version each was changed from. */
  private branch(): { files: FileChanges; base: Record<string, string | null> } {
    const head = this.k.repo.head().files;
    const files: FileChanges = {};
    const base: Record<string, string | null> = {};
    for (const p of new Set([...Object.keys(head), ...Object.keys(this.main)])) {
      if (head[p] === this.main[p]) continue;
      files[p] = head[p] ?? null;
      base[p] = this.main[p] === undefined ? null : hex(hashStr(this.main[p]));
    }
    return { files, base };
  }

  /** The branch, whole, to the server when it changed. */
  private sendBranch(): void {
    const b = this.branch();
    const key = JSON.stringify(b.files);
    if (key === this.branchKey) return;
    this.branchKey = key;
    void this.session.act({ t: 'branch', ...b }).then((r) => {
      if (r.ok) return;
      this.branchKey = '';
      this.k.message(`Il tuo ramo non arriva al mondo: ${r.reason ?? 'rifiutato'}`, 'warn');
    });
  }

  /** The gesture of the master: their branch into the world, for everyone. */
  private async publish(): Promise<Outcome> {
    this.sendBranch();
    const r = await this.show(this.session.act({ t: 'publish' }));
    if (r.ok && r.text) this.k.message(r.text, 'good');
    return r;
  }

  /**
   * R of the master in a multiplayer game: their branch back to its last valid state (or to a commit of it). The world, its
   * runes and the server's repository stay as they are; what the branch is now goes to the server.
   */
  private rollbackBranch(id?: string): void {
    const k = this.k;
    const repo = k.repo;
    if (id && !repo.find(id)) return void k.message('Quel momento non è nel tuo ramo.', 'warn');
    const files = id ? repo.checkout(id) : repo.restore();
    k.faults.clearAll();
    k.applyFiles({ ...files });
    const head = repo.head();
    k.bus.emit('rollback', { commit: head });
    k.message(`Il tuo ramo torna a «${head.message}» (${head.id})`, 'good');
    this.sendBranch();
  }

  // --- What the wanderer does ----------------------------------------------------------------------

  /** The kernel's actions that change the world become messages to the server. */
  private relay(): void {
    const k = this.k;
    const studio = k.interact.bind(k);
    k.interact = async () => (k.zone === 'sim' ? this.interact() : studio());
    k.perform = (id, action) => this.perform(id, action);
    // The jump (T477): made here at once, as alone, and told to the server, which makes it on its world; where it lands is the server's.
    const jumpHere = k.jump.bind(k);
    k.jump = (dir) => {
      const d = dir ?? k.jumpDirection();
      if (!jumpHere(d)) return false;
      this.session.jump(d.x, d.y);
      return true;
    };
    // Putting down on furniture (T291) is the server's: the thing comes with its next update, on the shelf the server chose.
    k.placeOn = async (id) => {
      await this.perform(id, 'posa');
      return '';
    };
    k.freeAction = async (id, text) => {
      // On another wanderer (T43b) by their id: their body has no id of its own on the server.
      const other = k.otherWanderer(id);
      const r = other !== undefined ? await this.show(this.session.act({ t: 'other', wanderer: other, text })) : await this.send(id, { t: 'other', text });
      return r?.text ?? r?.reason ?? '';
    };
    k.talk = async (id, text): Promise<NpcReply> => {
      const other = k.otherWanderer(id);
      if (other !== undefined) return this.sayTo(other, text);
      const r = await this.send(id, { t: 'chat', text });
      return { say: r?.text ?? (r?.reason ? `(${r.reason})` : '…'), action: 'none', mood: 'tranquillo' };
    };
    k.inscribePhrase = () => void this.inscribe(k.phrase().tokens.length);
    k.dropSelected = () => {
      const hand = k.phrase();
      const token = hand.tokens[hand.sel];
      if (token === undefined) return k.message('Non hai rune in mano.', 'warn');
      // One rune: the phrase is that rune, inscribed, then what is left of it.
      void this.inscribe(1, hand.sel);
    };
    k.castSpell = async () => {
      if (!k.phrase().tokens.length) {
        k.message('Non hai rune in mano.', 'warn');
        return false;
      }
      this.syncPhrase();
      const r = await this.sent(this.session.act({ t: 'cast' }));
      // Where it fell, for its light (T817): without it whoever draws it failed, and the sound after it with it.
      if (r.ok) k.bus.emit('spell:cast', { at: k.spellSpot() });
      return r.ok;
    };
    k.action = (target) => {
      // A thing of the world carried goes down in front (T292): the server decides where, as for what is put down from a slot.
      const inv = k.inventory();
      if (inv.equipped !== null && isThing(inv.slots[inv.equipped]?.item)) return k.dropSlot(inv.equipped);
      if (!equippedItem(inv)) return k.message(EMPTY_HANDED, 'warn');
      // Where they point goes before what they do with it (T783). With nothing in front the server hears of it all the same: a rifle fires at what is far.
      this.sayKeys();
      const sid = target !== undefined ? this.server.get(target) : this.server.get(k.targetInFront() ?? -1);
      void this.show(this.session.act({ t: 'action', ...(sid !== undefined ? { entity: sid } : {}), action: 'strumento' }));
    };
    this.relayCarried();
    if (this.session.master) {
      k.rollback = (id?: string) => this.rollbackBranch(id);
      k.grantCredits = (id, amount) => this.session.act({ t: 'recharge', wanderer: id, count: amount }).then((r) => ({ ok: r.ok, ...(r.reason ? { motivo: r.reason } : {}) }));
      // A card is taken away in the world (T296): the files that go come back as the world's.
      // The pace of the world (T373): the world sets it and says it back to every client.
      k.setPace = (raw) => {
        const p = readPace(raw);
        return this.session.act({ t: 'pace', mode: p.mode, ...(p.placesPerMinute !== undefined ? { placesPerMinute: p.placesPerMinute } : {}) }).then((r) => {
          if (!r.ok) return { ok: false as const, reason: r.reason ?? 'nessuna risposta' };
          let pace = p;
          try {
            pace = readPace(JSON.parse(r.text ?? ''));
          } catch {
            /* the pace asked */
          }
          k.applyPace(pace, true);
          return { ok: true as const, pace };
        });
      };
      // The regions of the master (T375): the world checks and writes them; the atlas comes back with the world's files.
      const region = (ask: Promise<{ ok: boolean; reason?: string; text?: string }>) =>
        ask.then((r): RegionAnswer => {
          if (!r.ok) return { ok: false, reasons: [r.reason ?? 'nessuna risposta'] };
          try {
            return { ok: true, region: JSON.parse(r.text ?? '') as Region };
          } catch {
            return { ok: false, reasons: ['risposta illeggibile'] };
          }
        });
      k.declareRegion = (raw) => region(this.session.act({ t: 'region', op: 'declare', region: raw as RegionRequest }));
      k.releaseRegion = (id) => region(this.session.act({ t: 'region', op: 'release', id: String(id) }));
      k.removeCard = (id) => this.session.act({ t: 'card', op: 'remove', id }).then((r) => ({ ok: r.ok, ...(r.reason ? { reason: r.reason } : {}), ...(r.text ? { text: r.text } : {}), ...(r.done ? { commit: r.done } : {}) }));
      // What no longer follows the seed is the world's, and so is taking a file back (T772): not of what the master's branch holds.
      const view = k.seedView.bind(k);
      k.seedView = (files = this.main) => view(files);
      k.takeFromSeed = async (path) => {
        if (k.repo.working[path] !== this.main[path]) return { ok: false, reason: `${path} è cambiato nel tuo ramo: prima pubblicalo, o torna indietro (R)` };
        const r = await this.session.act({ t: 'seed', path });
        return { ok: r.ok, ...(r.reason ? { reason: r.reason } : {}), ...(r.text ? { text: r.text } : {}), ...(r.done ? { commit: r.done } : {}) };
      };
      // The Referente and the teams of the corona work on the server, on the master's branch (T42e).
      k.talkToAgent = async (agent, text) => {
        const r = await this.session.act({ t: 'agent', agent, text });
        return r.ok ? { say: r.text ?? '…', ...(r.done ? { forged: r.done } : {}) } : { say: `(${r.reason ?? 'nessuna risposta'})` };
      };
    }
    else for (const name of LATER) (k as unknown as Record<string, () => undefined>)[name] = () => this.later();
  }

  /**
   * What the wanderer carries (T39b): every change goes to the server, which does it as them. What only moves
   * things between slots, bags and an open container is done here at once too, without its words (the answer
   * brings the server's); the rest shows when the answer and the next update come.
   */
  private relayCarried(): void {
    const k = this.k;
    const here = {
      useSlot: k.useSlot.bind(k),
      equipSlot: k.equipSlot.bind(k),
      wearSlot: k.wearSlot.bind(k),
      moveSlot: k.moveSlot.bind(k),
      putIntoBag: k.putIntoBag.bind(k),
      takeFromBag: k.takeFromBag.bind(k),
      takeFromContainer: k.takeFromContainer.bind(k),
      putIntoContainer: k.putIntoContainer.bind(k),
      performMenu: k.performMenu.bind(k),
      openPanel: k.openPanel.bind(k),
      closePanel: k.closePanel.bind(k),
    };
    const words = async (r: Promise<Outcome>) => {
      const o = await r;
      return o.text ?? o.reason ?? '';
    };
    k.useSlot = (i) => {
      const s = k.inventory().slots[i];
      if (!s) return;
      // A bag opens here, a rune joins the phrase here: both are the client's own.
      if (k.content.get(s.item)?.container || s.item.startsWith('rune:')) return here.useSlot(i);
      // A garment goes on or off as the server would (T290): at once here too, as `wear`.
      const def = k.content.get(s.item);
      if (!def?.effects && !(def?.module && k.sandbox.has(def.module, 'on_use')) && k.wornZone(s.item)) return k.wearSlot(i);
      void this.carry({ t: 'item', op: 'use', slot: i });
    };
    k.equipSlot = (i) => void this.carry({ t: 'item', op: 'wield', slot: i }, () => here.equipSlot(i));
    // Put on or taken off here at once (T290): the body changes on this client while the server does the same.
    k.wearSlot = (i) => void this.carry({ t: 'item', op: 'wear', slot: i }, () => here.wearSlot(i));
    k.moveSlot = (a, b) => void this.carry({ t: 'item', op: 'move', slot: a, toward: b }, () => here.moveSlot(a, b));
    k.dropSlot = (i, n) => {
      if (k.zone !== 'sim' || !k.inventory().slots[i]) return;
      // Gone from the slot at once; the entity on the ground comes with the next update.
      void this.carry({ t: 'item', op: 'put_down', slot: i, ...(n !== undefined ? { count: n } : {}) }, () => void takeFromSlot(k.inventory(), i, n));
    };
    k.putIntoBag = (bag, i) => void this.carry({ t: 'item', op: 'to_bag', slot: i, bag }, () => here.putIntoBag(bag, i));
    k.takeFromBag = (bag, i) => void this.carry({ t: 'item', op: 'from_bag', slot: i, bag }, () => here.takeFromBag(bag, i));
    k.itemAct = (i, action) => void this.carry({ t: 'item', op: 'action', slot: i, action });
    k.freeItemAction = (i, text) => words(this.carry({ t: 'other', slot: i, text }));
    k.craft = (id) => {
      if (!k.recipes().available.has(id)) {
        k.message('Ti manca qualcosa per farlo.', 'warn');
        return false;
      }
      void this.carry({ t: 'craft', recipe: id });
      return true;
    };
    k.freeCraft = async (text) => {
      const r = await this.carry({ t: 'craft', text });
      return { ok: r.ok, story: r.text ?? r.reason ?? '' };
    };
    k.combine = (a, b) => words(this.carry({ t: 'craft', combine: [a, b] }));
    k.openContainer = (id) => {
      const sid = this.server.get(id);
      if (sid !== undefined) void this.carry({ t: 'container', entity: sid, op: 'open' });
      return k.container(id);
    };
    const box = (id: number, op: 'take' | 'put', slot: number, now: () => void) => {
      const sid = this.server.get(id);
      if (sid === undefined) return;
      void this.carry({ t: 'container', entity: sid, op, slot }, k.container(id)?.inv ? now : undefined);
    };
    k.takeFromContainer = (id, slot) => box(id, 'take', slot, () => here.takeFromContainer(id, slot));
    k.putIntoContainer = (id, slot) => box(id, 'put', slot, () => here.putIntoContainer(id, slot));
    k.equip = (panel, slot, i) => {
      void this.carry({ t: 'panel', panel, op: 'put', socket: slot, slot: i });
      return true;
    };
    k.unequip = (panel, slot) => {
      void this.carry({ t: 'panel', panel, op: 'remove', socket: slot });
      return true;
    };
    k.openPanel = (id) => {
      if (!here.openPanel(id)) return false;
      this.turnPanel({ t: 'panel', panel: id, op: 'open' });
      return true;
    };
    k.closePanel = (id) => {
      const open = k.panelOpen()?.panel;
      if (open === undefined || (id !== undefined && id !== open)) return;
      here.closePanel();
      this.turnPanel({ t: 'panel', panel: open, op: 'close' });
    };
    k.usePanel = (panel, use) => {
      const { op, id, index, text, key } = use;
      const answer = this.session.act({ t: 'panel', panel, op, ...(typeof id === 'string' ? { action: id } : {}), ...(typeof index === 'number' ? { index } : {}), ...(typeof text === 'string' ? { text } : {}), ...(typeof key === 'string' ? { key } : {}) });
      // A key held is said again and again: one the server has no time for is no news.
      void this.show(op === 'key' ? answer.then((r) => ({ ...r, ...(r.ok ? {} : { reason: undefined }) })) : answer);
      return true;
    };
    k.performMenu = async (option, entity, col, row) => {
      if (option.startsWith('e:') && entity >= 0) return this.perform(entity, option.slice(2));
      // «Altro…» on the tile opens its window here; the words go with freeTileAction.
      if (option === 't:altro') return here.performMenu(option, entity, col, row);
      // A climb (T477): at once here, as alone, and asked of the server; refused, the body is put back where it was.
      // A rung ladder clicked (T610): the server is asked for its other end, the tile the climb goes to.
      if (option === `t:${CLIMB_ACTION}`) {
        const aim = k.climbTarget(col, row, entity);
        return this.climb(aim.col, aim.row, () => void here.performMenu(option, entity, col, row));
      }
      // A dive (T481), and coming up: at once here, as alone, and asked of the server on the tile the wanderer is on; a dive refused there ends here.
      if (option === `t:${DIVE_ACTION}` || option === `t:${SURFACE_ACTION}`) {
        const at = k.wandererCarpet();
        const o = await this.carry({ t: 'tile', col: Math.floor(at.x), row: Math.floor(at.y), action: option.slice(2) }, () => void here.performMenu(option, entity, col, row));
        if (!o.ok && option === `t:${DIVE_ACTION}`) k.ecs.remove(k.wandererEntity, 'dive');
        return;
      }
      // A door of a complex (T726): turned here at once, as the server will; back as the server has it if it says no.
      if (option === `t:${DOOR_ACTION}`) return this.door(k.doorNear(col, row));
      if (option.startsWith('t:')) await this.carry({ t: 'tile', col, row, action: option.slice(2) });
    };
    k.freeTileAction = async (col, row, text) => {
      // «Altro…: mi arrampico» (T477): the state that climbs comes with the next update; then the climb is asked, as from the menu.
      const before = k.climbReach();
      const said = await words(this.carry({ t: 'other', col, row, text }));
      this.afterState(() => k.climbReach() > before && !!k.climbOffer(col, row)?.climb && void k.performMenu(`t:${CLIMB_ACTION}`, -1, col, row));
      return said;
    };
  }

  /** A panel opened from its tab, or closed (T782): done here already, said to the server; refused, what the server last said of it holds. */
  private turnPanel(msg: Act): void {
    this.panelTurns++;
    void this.show(this.session.act(msg, () => this.panelTurns--)).then((r) => {
      if (!r.ok && !this.panelTurns) this.k.takePanel(this.session.panel);
    });
  }

  /**
   * A climb (T477): made here at once (`now`), as the server will make it on its world; if the server refuses it, the climb here ends and the
   * body goes back to where it started (the server has it there).
   */
  private async climb(col: number, row: number, now: () => void): Promise<void> {
    const k = this.k;
    const start = k.wandererCarpet();
    const o = await this.carry({ t: 'tile', col, row, action: CLIMB_ACTION }, now);
    if (o.ok || !k.ecs.has(k.wandererEntity, 'climb')) return;
    k.ecs.remove(k.wandererEntity, 'climb');
    this.putMe(start.x, start.y);
  }

  /**
   * A door of a complex opened or shut (T726): here at once (`turnDoorHere`, against the bodies this client sees), and asked of the server by
   * the tile of the door; refused there, the complex goes back to what the server last said of it.
   */
  private async door(spot: DoorSpot | undefined): Promise<void> {
    if (!spot) return;
    const k = this.k;
    const sid = this.server.get(spot.sid);
    if (sid === undefined) return;
    k.turnDoorHere(spot);
    const r = await this.show(this.session.act({ t: 'tile', col: Math.floor(spot.x), row: Math.floor(spot.y), action: DOOR_ACTION }));
    if (!r.ok) this.resync(sid);
    else this.recheck.add(sid);
  }

  /** Something to do once the next state of the wanderer has come from the server (T477), if it comes within a second; else nothing. */
  private afterState(fn: () => unknown): void {
    this.waitingState.push({ fn, until: this.clock + 1 });
  }
  private waitingState: Array<{ fn: () => unknown; until: number }> = [];

  /**
   * Something done with what the wanderer carries: `now`, if given, does here at once what the server will do (and
   * meanwhile the server's updates do not undo it); the answer is shown.
   */
  private carry(msg: Act, now?: () => void): Promise<Outcome> {
    const answer = this.session.act(msg);
    if (!now) return this.show(answer);
    const k = this.k;
    const say = k.message;
    k.message = () => undefined;
    try {
      now();
    } finally {
      k.message = say;
    }
    return this.show(this.sent(answer));
  }

  /** A container as the server has it: what it holds, and its window if the answer opened it. */
  private container(v: ContainerView): void {
    const k = this.k;
    const id = this.local.get(v.entity);
    if (id === undefined || !k.ecs.alive.has(id)) return;
    k.ecs.set(id, 'container', { ...k.ecs.get(id, 'container'), inv: restoredShown(structuredClone(v.inv)), filled: true });
    if (v.open) k.bus.emit('ui:container', { id, name: k.nameOf(id) });
    else k.bus.emit('inventory:changed', {});
  }

  private later(): undefined {
    this.k.message('Tra molti viandanti questo non si può ancora fare.', 'warn');
    return undefined;
  }

  /** E in the world: a rune under or in front of the wanderer, an entity to pick up in front, or the menu of the tile. */
  private async interact(): Promise<void> {
    const k = this.k;
    // On a climb (T477) the hands are on the rock, as alone.
    if (k.ecs.has(k.wandererEntity, 'climb')) return;
    const pc = k.wandererCarpet();
    const facing = k.wandererComp()?.facing;
    const [dx, dy] = facing === 'left' ? [-1, 0] : facing === 'right' ? [1, 0] : facing === 'up' ? [0, -1] : [0, 1];
    const col = Math.floor(pc.x);
    const row = Math.floor(pc.y);
    const cells = [`${col},${row}`, `${col + dx},${row + dy}`];
    const rune = k.ecs.query('rune').find((id) => {
      const r = k.ecs.get(id, 'rune');
      return cells.includes(`${r?.col},${r?.row}`);
    });
    if (rune !== undefined) return this.perform(rune, 'raccogli');
    const target = k.targetInFront();
    // Carried (T511, as alone): the menu of what carries them, whatever is in front; getting off is there, always.
    const by = k.carrierOf(k.wandererEntity)?.by;
    if (by !== undefined && k.ecs.alive.has(by)) return k.openTileMenu(col + dx, row + dy, by);
    // Down on the ground (T832, as alone): getting up is there, whatever is in front.
    if (k.ecs.has(k.wandererEntity, 'posture')) return k.openTileMenu(col + dx, row + dy, target);
    // At the helm, or on a deck with nothing else in front (T442, as alone): the vehicle's menu; what is chosen the server does.
    const deck = k.aboard();
    if (deck !== undefined && (target === undefined || target === deck || k.atHelm() === deck)) return k.openTileMenu(col + dx, row + dy, deck);
    if (target !== undefined && k.ecs.has(target, 'pickup')) return this.perform(target, 'raccogli');
    // A door of a complex in front (T726), with nobody and nothing nearer: it opens or shuts at once, as alone.
    const door = k.doorBefore(target);
    if (door) return this.door(door);
    const at = target !== undefined ? k.ecs.get(target, 'pos') : { x: pc.x + dx, y: pc.y + dy };
    k.openTileMenu(Math.floor(at.x), Math.floor(at.y), target);
  }

  /** Words to another wanderer (T43a): the bubble shows at once above this one, the server says it to the others. */
  private async sayTo(other: string, text: string): Promise<NpcReply> {
    const k = this.k;
    const r = await this.show(this.session.act({ t: 'say', wanderer: other, text }));
    if (r.ok && r.text) k.speak(k.wandererEntity, r.text);
    return { say: r.ok ? '' : `(${r.reason ?? 'non ti sente'})`, action: 'none', mood: 'tranquillo' };
  }

  private async perform(id: Id, action: string): Promise<void> {
    const k = this.k;
    // Getting off what carries them (T511): the server lets go of them, whatever carries them; its correction puts them where it has them.
    if (action === 'release') return void (await this.show(this.session.act({ t: 'release' })));
    const other = k.otherWanderer(id);
    if (other !== undefined) {
      if (action === 'parla') return void k.bus.emit('ui:chat', { id, name: k.nameOf(id) });
      if (action === 'chi') return void k.bus.emit('ui:dialog', { speaker: k.nameOf(id), text: k.introOf(id) ?? '' });
      // What is given leaves the slot when the update says so: the inventory is the server's.
      if (action.startsWith('dai:')) await this.show(this.session.act({ t: 'give', wanderer: other, slot: Number(action.slice(4)) }));
      if (action === 'altro' && k.gameSetup()?.freeActionsBetweenPlayers !== false) k.bus.emit('ui:freeaction', { id, name: k.nameOf(id) });
      return;
    }
    const sid = this.server.get(id);
    if (sid === undefined) return;
    const name = k.nameOf(id);
    // What only opens a window here: the words go to the server later.
    if (action === 'parla') return void k.bus.emit('ui:chat', { id, name });
    if (action === 'altro') return void k.bus.emit('ui:freeaction', { id, name });
    const answer = this.session.act({ t: 'action', entity: sid, action });
    if (action === 'raccogli') {
      // Picked up at once; it comes back if the server says no, or still has it on the ground.
      const rune = k.ecs.get(id, 'rune');
      this.hidden.add(sid);
      k.ecs.destroy(id);
      k.bus.emit(rune ? 'rune:picked' : 'item:picked', rune ? { token: rune.token } : { item: k.ecs.get(id, 'pickup')?.item });
    } else if (action.startsWith('modello:')) {
      // The model's action shows at once (the door opens).
      const f = k.ecs.get(id, 'form');
      if (f) f.done = [...(f.done ?? []), action.slice(8)];
    }
    const r = await this.show(answer);
    if (!r.ok) this.resync(sid);
    else this.recheck.add(sid);
  }

  /** «Altro…» or words to someone: the entity's id on the server, and the answer shown. */
  private async send(id: Id, msg: { t: 'other' | 'chat'; text: string }): Promise<Outcome | undefined> {
    const sid = this.server.get(id);
    if (sid === undefined) return undefined;
    return this.show(this.session.act({ ...msg, entity: sid }));
  }

  /**
   * Inscribes `count` runes of the phrase from `from` (all of it, or the one chosen): they leave the hand at once
   * and come back to it if the server refuses.
   */
  private async inscribe(count: number, from = 0): Promise<void> {
    const k = this.k;
    const hand = k.phrase();
    if (!hand.tokens.length) return k.message('Non hai rune in mano.', 'warn');
    const before = { tokens: [...hand.tokens], sel: hand.sel };
    const written = hand.tokens.slice(from, from + count);
    this.phrase(written);
    const answer = this.sent(this.session.act({ t: 'inscribe' }));
    this.told = [];
    hand.tokens.splice(from, count);
    hand.sel = Math.max(0, Math.min(hand.sel, hand.tokens.length - 1));
    const r = await this.show(answer);
    if (r.ok) k.bus.emit('rune:inscribed', { tokens: written });
    else Object.assign(k.phrase(), before);
  }

  /** Tells the server the phrase, if it does not have it. */
  private syncPhrase(): void {
    const tokens = this.k.phrase().tokens;
    if (tokens.join(' ') !== this.told.join(' ')) this.phrase(tokens);
  }

  private phrase(tokens: string[]): void {
    this.told = [...tokens];
    void this.sent(this.session.act({ t: 'phrase', tokens: [...tokens] }));
  }

  /** A message that changed the hand or what is carried here: while it is under way, the server's do not overwrite them. */
  private async sent(answer: Promise<Outcome>): Promise<Outcome> {
    this.pending++;
    try {
      return await answer;
    } finally {
      this.pending--;
      // Once nothing is under way, the hand is what the server has (it may have kept fewer runes): the answer comes
      // before the update of the same tick, so it is the next update that says it.
      if (!this.pending) this.adopt = true;
    }
  }

  /** What came of something the wanderer did, shown as the world would show it. */
  private async show(answer: Promise<Outcome>): Promise<Outcome> {
    const r = await answer;
    const k = this.k;
    for (const m of r.messages ?? []) k.message(m);
    for (const d of r.dialogues ?? []) k.bus.emit('ui:dialog', d);
    if (!r.ok && r.reason) k.message(r.reason, 'warn');
    if (r.container) this.container(r.container);
    // A bag the world opened (an action on something carried): its window is the client's.
    if (r.bag !== undefined) k.bus.emit('ui:bag', { slot: r.bag });
    return r;
  }
}
