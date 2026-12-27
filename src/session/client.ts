// The client side of a session (T38, ADR-0058): what a client knows of the world, as the server tells it. It
// keeps the files, its wanderer, the places, the entities and the other wanderers in sight, sends its steps and
// actions, and takes back the server's corrections. No kernel and no drawing here: the thin client of T39
// gives this to the renderer.

import type { FileMap, LobbySettings } from '../kernel/types';
import type { FeedEntry } from '../kernel/agents/council';
import type { PlayerSpot } from '../kernel/situation';
import type { Profile } from '../kernel/wanderers';
import { readBrokenCards, type BrokenCard } from '../kernel/brokencards';
import { NORMAL_PACE, readPace, type WorldPace } from '../kernel/worldPace';
import { isMove, type ClientLink, type ClientMsg, type ContainerView, type Dialog, type FileChanges, type FormView, type Me, type MyState, type Notice, type OtherView, type ChunkView, type ServerMsg, type EntityView } from './protocol';
import { readWindView, type WindView } from '../kernel/wind';
import { readAmbientView, type AmbientView } from '../kernel/ambient';
import { readPanelView, type PanelView } from '../kernel/modulepanel';
import type { Aim } from '../kernel/aim';

export interface Outcome {
  ok: boolean;
  text?: string;
  /** The profile as the server repaired it, and the look that came of it (T44a). */
  profile?: Profile;
  form?: FormView;
  /** What the Council made of a request (T42e). */
  done?: string;
  messages?: string[];
  dialogues?: Dialog[];
  reason?: string;
  container?: ContainerView;
  bag?: number;
}

type Action = Exclude<ClientMsg, { t: 'join' } | { t: 'step' } | { t: 'keys' }>;
type WithoutSeq<T> = T extends { seq: number } ? Omit<T, 'seq'> : never;

export class SessionClient {
  id = '';
  name = '';
  /** Who this wanderer is to the others (T44a), as the server repaired it; what it repaired when they came in. */
  profile?: Profile;
  repaired: string[] = [];
  /** Signed in anonymously (T44b): what they ask is made with the local models, until they link a Google account. */
  anonymous = false;
  /** What the server made of the settings the master brought from the lobby (T247): refused when a match is under way. */
  settingsAnswer?: { ok: boolean; reason?: string; repaired?: string[] };
  /** Whether this wanderer is the master (T41): only the master hears the Council and gets all the files. */
  master = false;
  /** The platform fee, as the server said to the master (ADR-0132). */
  fee?: number;
  /** What the Council said (the master's only), oldest first. */
  readonly feed: FeedEntry[] = [];
  /** The world's files: those it came in with, as the server said they changed since. */
  files: FileMap = {};
  /** The master's branch as the server kept it (T42b): what they changed that the world does not have yet. */
  branch: FileChanges = {};
  tick = 0;
  time = 0;
  me?: Me;
  /** The look of this client's wanderer. */
  form?: FormView;
  state: MyState = {};
  readonly chunks = new Map<string, ChunkView>();
  readonly entities = new Map<number, EntityView>();
  readonly others = new Map<string, OtherView>();
  /** The master's (T42c): every player connected and where they are, as the server last said. */
  players: PlayerSpot[] = [];
  /** The brought cards that do not work in the world (T296), as the server last said: read, never taken as they came. */
  broken: BrokenCard[] = [];
  /** The pace of the world (T373), as the server last said: read, never taken as it came. */
  pace: WorldPace = NORMAL_PACE;
  /** The coarse wind around the wanderer (T484), as the server last said: read, never taken as it came. */
  wind?: WindView;
  /** The ambience of the places around the wanderer (T774), as the server last said: read, never taken as it came. */
  ambient?: AmbientView;
  /** The panel before this wanderer and all it shows (T782), as the server last said: read, never taken as it came; undefined when none is open. */
  panel?: PanelView;
  /** What the other wanderers said to this one and gave them (T43a), oldest first. */
  readonly notices: Notice[] = [];
  /** Steps the server did not let through. */
  corrections = 0;
  refused?: string;
  private seq = 0;
  /** The last correction heard (T658): said with every step, so that the server does not walk what was sent before it. */
  private corrected = 0;
  private waiting = new Map<number, (o: Outcome) => void>();
  private entered?: () => void;
  /** Resolves when the server has let the wanderer in (or refused them). */
  readonly ready: Promise<void>;
  onMessage?: (msg: ServerMsg) => void;

  constructor(
    private link: ClientLink,
    private who: { id: string; name?: string; profile?: Partial<Profile>; token?: string; cap?: number; settings?: LobbySettings; freshToken?: () => Promise<string> },
  ) {
    this.ready = new Promise((r) => (this.entered = r));
    link.onMessage((m) => this.receive(m));
    link.onClose(() => {
      for (const done of this.waiting.values()) done({ ok: false, reason: 'collegamento chiuso' });
      this.waiting.clear();
      this.entered?.();
    });
    this.enter(who.token);
  }

  private enter(token: string | undefined): void {
    const who = this.who;
    this.link.send({
      t: 'join',
      id: who.id,
      ...(who.name ? { name: who.name } : {}),
      ...(who.profile ? { profile: who.profile } : {}),
      ...(token ? { token } : {}),
      ...(typeof who.cap === 'number' ? { cap: who.cap } : {}),
      ...(who.settings ? { settings: who.settings } : {}),
    });
    // The master's settings are said once: entering again, into a world started again, is not choosing again.
    delete who.settings;
  }

  /** The world started again (T127): what was asked of the old one has no answer, and this client comes in again as the wanderer it was. */
  private reenter(): void {
    for (const done of this.waiting.values()) done({ ok: false, reason: 'il mondo è ripartito' });
    this.waiting.clear();
    // The first token may have expired by now.
    void (this.who.freshToken?.() ?? Promise.resolve(this.who.token)).catch(() => this.who.token).then((token) => this.enter(token));
  }

  /**
   * The wanderer walked here (world space): it is so here at once, the server may correct it. On a vehicle's deck (T442) the step goes in its
   * frame (`deck`: the vehicle's id on the server and the point of its deck), which the server reads where it has the vehicle.
   */
  move(x: number, y: number, deck?: { on: number; lx: number; ly: number }): number {
    const seq = ++this.seq;
    if (this.me) {
      const { on: _on, lx: _lx, ly: _ly, ...me } = this.me;
      this.me = { ...me, x, y, ...deck };
    }
    this.link.send(deck ? { t: 'step', seq, x: deck.lx, y: deck.ly, on: deck.on, heard: this.corrected } : { t: 'step', seq, x, y, heard: this.corrected });
    return seq;
  }

  /** A jump (T477): said to the server, which makes it on its world; the client makes the same at once (no answer: refused, a correction). */
  jump(dx: number, dy: number): void {
    this.link.send({ t: 'jump', dx, dy });
  }

  private heldSaid = '';

  /**
   * What the wanderer holds (T263): said to the server only when it changes; what they pressed since the last time and where they point now (T783), when
   * there is any to say (`aim` unsaid: nothing new, `null`: nowhere any more).
   */
  keys(held: string[], pressed: string[] = [], aim?: Aim | null): void {
    const key = held.join(',');
    if (key === this.heldSaid && !pressed.length && aim === undefined) return;
    this.heldSaid = key;
    this.link.send({ t: 'keys', held, ...(pressed.length ? { pressed } : {}), ...(aim !== undefined ? { aim } : {}) });
  }

  /** Something the wanderer does; the answer is what came of it. `heard` (T782) is called as the answer comes in, before any message after it. */
  act(a: WithoutSeq<Action>, heard?: () => void): Promise<Outcome> {
    const seq = ++this.seq;
    return new Promise((done) => {
      this.waiting.set(
        seq,
        heard
          ? (o) => {
              heard();
              done(o);
            }
          : done,
      );
      this.link.send({ ...a, seq } as ClientMsg);
    });
  }

  leave(): void {
    this.link.close();
  }

  private receive(m: ServerMsg): void {
    switch (m.t) {
      case 'refusal':
        this.refused = m.reason;
        this.entered?.();
        break;
      case 'world':
        if (m.state === 'restarted') this.reenter();
        break;
      case 'welcome':
        // A world that started again has heard no correction from this client yet, nor what it holds.
        this.corrected = 0;
        this.heldSaid = '';
        Object.assign(this, { id: m.id, name: m.name, profile: m.profile, repaired: m.repaired ?? [], anonymous: !!m.anonymous, master: !!m.master, fee: m.fee, files: m.files, branch: m.branch ?? {}, me: m.me, form: m.form, state: m.state });
        if (m.settings) this.settingsAnswer = m.settings;
        this.feed.splice(0, this.feed.length, ...(m.council ?? []));
        this.broken = [];
        this.pace = NORMAL_PACE;
        this.wind = undefined;
        this.ambient = undefined;
        this.panel = undefined;
        this.chunks.clear();
        this.entities.clear();
        this.others.clear();
        this.apply(m);
        this.entered?.();
        break;
      case 'update':
        if (m.me) this.me = m.me;
        if (m.state) this.state = m.state;
        this.notices.push(...(m.notices ?? []));
        if (this.notices.length > 100) this.notices.splice(0, this.notices.length - 100);
        this.apply(m);
        break;
      case 'correction': {
        this.corrections++;
        if (typeof m.seq === 'number' && m.seq > this.corrected) this.corrected = m.seq;
        // Where the server has them, and what carries them now (T511), or nothing.
        if (!this.me) break;
        const { carrier: _carrier, posture: _posture, on: _on, lx: _lx, ly: _ly, ...me } = this.me;
        this.me = { ...me, x: m.x, y: m.y, ...(m.on !== undefined ? { on: m.on, lx: m.lx, ly: m.ly } : {}), ...(m.carrier ? { carrier: m.carrier } : {}), ...(m.posture ? { posture: m.posture } : {}) };
        break;
      }
      case 'file': {
        const files = { ...this.files };
        for (const [p, v] of Object.entries(m.files)) {
          if (v === null) delete files[p];
          else files[p] = v;
        }
        this.files = files;
        break;
      }
      case 'council':
        this.feed.push(...m.entries);
        if (this.feed.length > 400) this.feed.splice(0, this.feed.length - 400);
        break;
      case 'result': {
        const done = this.waiting.get(m.seq);
        this.waiting.delete(m.seq);
        const { t: _t, seq: _seq, ...outcome } = m;
        if (m.profile) Object.assign(this, { profile: m.profile, name: m.profile.name });
        if (m.form) this.form = m.form;
        done?.(outcome);
        break;
      }
    }
    this.onMessage?.(m);
  }

  private apply(m: { tick: number; time: number; chunks?: ChunkView[]; entities?: EntityView[]; gone?: number[]; wanderers?: OtherView[]; departed?: string[]; players?: PlayerSpot[]; broken?: unknown; pace?: unknown; wind?: unknown; ambient?: unknown; panel?: unknown }): void {
    this.tick = m.tick;
    this.time = m.time;
    // The coarse wind (T484): read, never taken as it came; `null` forgets it.
    if (m.wind !== undefined) this.wind = m.wind === null ? undefined : readWindView(m.wind);
    // The ambience (T774): the same.
    if (m.ambient !== undefined) this.ambient = m.ambient === null ? undefined : readAmbientView(m.ambient);
    // The panel (T782): another opening is all of it, the same one what changed on top of what was known; `null` closes it.
    if (m.panel !== undefined) {
      const said = m.panel === null ? undefined : readPanelView(m.panel);
      const same = said && this.panel?.n === said.n ? this.panel.fields : {};
      this.panel = said && { ...said, fields: Object.fromEntries(Object.entries({ ...same, ...said.fields }).filter(([, v]) => v !== null)) };
    }
    if (m.players) this.players = m.players;
    if (m.broken !== undefined) this.broken = readBrokenCards(m.broken);
    if (m.pace !== undefined) this.pace = readPace(m.pace);
    for (const p of m.chunks ?? []) this.chunks.set(p.key, p);
    // An entity that only moved keeps what it is; where it is (on a deck, a vehicle's way: T442) is the move's.
    for (const t of m.entities ?? []) {
      if (!isMove(t)) {
        this.entities.set(t.id, t);
        continue;
      }
      const { on: _on, lx: _lx, ly: _ly, vehicle: _vehicle, carrier: _carrier, posture: _posture, ...look } = this.entities.get(t.id) ?? t;
      this.entities.set(t.id, { ...look, ...t });
    }
    for (const id of m.gone ?? []) this.entities.delete(id);
    for (const o of m.wanderers ?? []) this.others.set(o.id, o);
    for (const id of m.departed ?? []) this.others.delete(id);
  }
}
