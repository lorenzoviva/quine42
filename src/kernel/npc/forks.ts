// The forks of the people (T245h, ADR-0341; docs/design/comportamento-npc.md, section 2): a task of a trade fails where two individuals with
// the same program would do different things (what it needs is missing, the way is shut, the deposit is full) and `sys.work` stops there,
// thinking. Here the kernel chooses among the closed options of the program's fork and writes the few tasks of the choice after the one that
// failed: the seed weighed by the traits (grade 0, far from every wanderer, past the rhythm, and the floor of everything else), or, near a
// wanderer and within the knob `lives`, whoever plays the people (`npc.decide`: the Actor from the sheet, else the Narrator; with Jev and
// the Actor off, a closed decision, `npc.choose`). Who pays a fork the world raised is `comune` (ADR-0113). Part of `npc/`.

import type { Id } from '../ecs';
import type { Identity } from '../agents/content';
import { npcDecide, type ForkContext } from '../agents/minds';
import { COMUNE } from '../cards';
import { LUA_LIMITS } from '../contract';
import { hash32, hashStr } from '../rng';
import { fillTemplate, SEED_SOCIETY, type SocietyData } from '../societydata';
import type { NpcHost } from './host';
import { FORK_OPTIONS, forkFor, forkKind, seedFork, type ForkOption, type JobTask } from './jobs';
import type { People } from './people';
import { memorySummary, opinionLines, traitsOf, traitWords, type Trait } from './society';
import type { Trades } from './trades';

/** A day of the world in seconds (`Kernel.DAY_SECONDS`: `npc/` does not import the kernel; a test holds them equal). */
export const FORK_DAY = 600;

/** A wanderer this near sees the fork: only then may a model choose (who is not seen does not act, as the dialogues). */
export const FORK_SIGHT = 10;
/** Between two forks chosen by a model, in all the world: seconds of the world. */
export const FORK_GAP = 20;
/** At most this many forks an individual a phase: past them the day goes on as before (`sys.work` is told no fork). */
export const FORKS_PER_PHASE = 2;
/** The neighbour one asks is within this many tiles. */
const NEIGHBOUR = 15;

/**
 * The world seconds between two forks of the same individual a model chooses, at the knob `lives`: a phase at 1 (Teatro), a day at 0.5
 * (Vita), six days at 0.2 (the Low Detail); never at 0 (Cronaca). Uses the world's real day (`daySeconds`, defaulting to `FORK_DAY`).
 */
export const forkEvery = (lives: number, daySeconds = FORK_DAY): number => (lives > 0 ? (Number.isFinite(daySeconds) && daySeconds > 0 ? daySeconds : FORK_DAY) / 4 / (lives * lives) : Infinity);

/** What an option means in the world, for whoever chooses (from `world.society`, the item named in the words of the world). */
export function optionMeaning(o: ForkOption, item?: string, society: SocietyData = SEED_SOCIETY): string {
  const fw = society.words.forks;
  return fillTemplate(fw.meanings[o], { what: item ?? fw.whatFallback });
}

/** What a fork's choice turns into: the tasks written after the one that failed, and whether the rest of the phase goes. */
export function forkTasks(o: ForkOption, failed: JobTask | undefined, item: string | undefined, say?: string): { tasks: JobTask[]; drop: boolean } {
  const again = failed && failed.does !== 'take' ? [structuredClone(failed)] : [];
  switch (o) {
    case 'continue':
      return { tasks: [], drop: false };
    case 'wait':
      return { tasks: [{ does: 'wait', duration: 20, pose: 'chat' }, ...(failed ? [structuredClone(failed)] : [])], drop: false };
    case 'pray':
      return { tasks: [{ does: 'pray', duration: 20 }, ...(failed ? [structuredClone(failed)] : [])], drop: false };
    case 'go_home':
      return { tasks: [{ does: 'go', where: 'home' }, { does: 'rest' }], drop: true };
    case 'give_up':
      return { tasks: [{ does: 'go', where: 'square' }, { does: 'chat' }], drop: true };
    case 'buy':
      return { tasks: [{ does: 'take', item, where: 'square', count: 1 }, ...again], drop: false };
    case 'ask_neighbour':
      return { tasks: [{ does: 'go', where: 'spot' }, { does: 'chat', duration: 10, ...(say ? { says: say } : {}) }, ...again], drop: false };
    case 'ask_wanderer':
      return { tasks: [{ does: 'go', where: 'spot' }, { does: 'chat', duration: 8, ...(say ? { says: say } : {}) }], drop: false };
  }
}

/** A fork as `sys.work` holds it in `work`: what it is and at which task (Lua's index, from 1). */
interface Held {
  reason: string;
  step: number;
  at: number;
}

interface PendingForkOffer {
  offer: string;
  at: number;
  options: ReadonlySet<ForkOption>;
  fallback: () => ForkOption;
  resolve: (choice: ForkOption) => void;
  waiting?: { by: string; ticket: string };
}

export class Forks {
  constructor(
    private readonly host: NpcHost,
    private readonly people: People,
    private readonly trades: Trades,
  ) {}

  /** A model is choosing (one at a time, as the dialogues). */
  private asking = false;
  /** When the last model chose, in seconds of the world (-Infinity: never). */
  private lastAsked = -Infinity;
  /** When a model last chose for each individual. */
  private lastFor = new Map<string, number>();
  /** The forks being chosen (in Lua offer or model call): the key of the fork. */
  private pending = new Set<string>();
  /** Open `people:fork` policy offers waiting on `world.choose` (T791, ADR-0431). */
  private pendingOffers = new Map<string, PendingForkOffer>();
  private offerSeq = 0;
  /** The day each individual last had a line of chronicle from a fork (T245i): one a day. */
  private chronicled = new Map<string, number>();
  /** How many forks were chosen, and by whom: for the tests and the bench. */
  readonly counts = { seed: 0, model: 0, decision: 0 };

  reset(): void {
    this.pendingOffers.clear();
    this.pending.clear();
  }

  hasOffer(offer: string): boolean {
    return this.pendingOffers.has(offer);
  }

  offerFree(offer: string): boolean {
    const p = this.pendingOffers.get(offer);
    return !!p && !p.waiting;
  }

  offerWait(offer: string, by: string, ticket: string): boolean {
    const p = this.pendingOffers.get(offer);
    if (!p || p.waiting) return false;
    p.waiting = { by, ticket };
    return true;
  }

  /**
   * Answers an open `people:fork` offer from a Lua module (`world.choose`, T791, ADR-0431): accepts only a string present in the offer's
   * feasible `options`; rejects anything else without closing the offer.
   */
  chooseOffer(offer: string, choice: unknown, by: string): true | 'offer' | 'choice' | 'listen' {
    const p = this.pendingOffers.get(offer);
    if (!p) return 'offer';
    if (this.host.listensEvent && !this.host.listensEvent(by, 'people:fork')) return 'listen';
    if (typeof choice !== 'string' || !p.options.has(choice as ForkOption)) return 'choice';
    this.pendingOffers.delete(offer);
    p.resolve(choice as ForkOption);
    return true;
  }

  /** Settles due `people:fork` offers with the kernel's `seedFork` fallback. */
  settleOffer(opts: { force?: boolean; offer?: string; ticket?: string } = {}): void {
    for (const p of [...this.pendingOffers.values()]) {
      const due =
        (opts.force === true && (opts.offer === undefined || opts.offer === p.offer)) ||
        (opts.offer !== undefined && opts.offer === p.offer && !p.waiting) ||
        (opts.ticket !== undefined && p.waiting?.ticket === opts.ticket) ||
        (opts.offer === undefined &&
          opts.ticket === undefined &&
          (this.host.time - p.at >= LUA_LIMITS.offers.timeout.value ||
            (p.waiting !== undefined && this.host.listensEvent !== undefined && !this.host.listensEvent(p.waiting.by, 'people:fork'))));
      if (!due) continue;
      this.pendingOffers.delete(p.offer);
      p.resolve(p.fallback());
    }
  }

  /** Once a second: settles timed-out fork offers, then offers held forks of `sys.work` to Lua policy (`people:fork`). */
  tick(): void {
    if (this.host.mirror) return;
    this.settleOffer();
    for (const id of this.host.ecs.query('job', 'work')) {
      const held = this.held(id);
      if (!held) continue;
      const key = this.keyOf(id, held);
      if (key && !this.pending.has(key)) this.decide(id, held, key);
    }
  }

  private held(id: Id): Held | undefined {
    const f = this.host.ecs.get(id, 'work')?.fork;
    return f && typeof f.reason === 'string' && Number.isInteger(f.step) && f.step >= 1 ? { reason: f.reason, step: f.step, at: Number(f.at) || 0 } : undefined;
  }

  private keyOf(id: Id, h: Held): string | undefined {
    const job = this.host.ecs.get(id, 'job');
    return job ? `${id}|${job.day}|${job.phase}|${h.step}|${h.at}` : undefined;
  }

  /** Advances `work` past a failure that is not a fork of this program, without counting a fork. */
  private passNonFork(id: Id, h: Held): void {
    const work = this.host.ecs.get(id, 'work');
    if (!work?.fork) return;
    this.host.ecs.set(id, 'work', { phase: work.phase, day: work.day, ...(work.venture !== undefined ? { venture: work.venture } : {}), step: h.step + 1, reason: work.reason });
  }

  /**
   * Resolves the seed choice synchronously through `people:fork` (`world.forks`, T791, ADR-0431), falling back to `seedFork` if no module
   * listens or answers. Used by `askFor` (benches) and regression / microbenchmark probes.
   */
  chooseSeedSync(
    options: readonly ForkOption[],
    traits: Partial<Record<Trait, number>>,
    key: { name: string; job?: string; day: number; phase: string; step: number; kind: string; item?: string },
  ): ForkOption {
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const seed = this.host.config.seed;
    const fallback = () => seedFork(options, traits, { seed, name: key.name, day: key.day, phase: key.phase, step: key.step, kind: key.kind }, soc)!;
    if (!this.host.hearsEvent?.('people:fork') || !this.host.offerPolicy || !this.host.deliverOfferNow) return fallback();
    const offer = `f${(++this.offerSeq).toString(36)}${(hash32(seed, this.offerSeq, hashStr(key.name), 791) >>> 0).toString(36)}`;
    const draw = hashStr(`${seed}|${key.name}|${key.day}|${key.phase}|${key.step}|${key.kind}`) / 0x100000000;
    let picked: ForkOption | undefined;
    this.pendingOffers.set(offer, {
      offer,
      at: this.host.time,
      options: new Set(options),
      fallback,
      resolve: (c) => {
        picked = c;
      },
    });
    this.host.offerPolicy('people:fork', {
      offer,
      who: key.name,
      ...(key.job ? { job: key.job } : {}),
      kind: key.kind,
      ...(key.item ? { item: key.item } : {}),
      day: key.day,
      phase: key.phase,
      step: key.step,
      options: [...options],
      traits,
      draw,
    });
    this.host.deliverOfferNow(offer);
    if (this.pendingOffers.has(offer)) this.settleOffer({ force: true, offer });
    return picked ?? fallback();
  }

  /** The choice of a fork: maps `forkKind` once, computes feasible options, offers `people:fork` to Lua policy, then finishes with seed or model. */
  private decide(id: Id, h: Held, key: string): void {
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const job = this.host.ecs.get(id, 'job');
    const identity: Identity | undefined = this.host.ecs.get(id, 'identity');
    const program = this.trades.jobPrograms().find((p) => p.id === job?.id);
    const kind = forkKind(h.reason);
    const fork = program && kind ? forkFor(program, kind, soc) : undefined;
    const p = this.host.ecs.get(id, 'pos');
    if (!job || !identity || !p || !kind || !fork) return this.passNonFork(id, h);
    const item = kind.startsWith('missing:') ? kind.slice('missing:'.length) : undefined;
    const neighbour = this.neighbourOf(id, p);
    const wanderer = this.host.wanderersInWorld().filter((w) => Math.hypot(w.x - p.x, w.y - p.y) < FORK_SIGHT).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    const deposit = job.chunk ? this.trades.placeDeposit(job.chunk) : {};
    // Only what can be done here and now: a neighbour to ask, a wanderer near, the thing in the deposit.
    const options = fork.options.filter((o) => (o === 'ask_neighbour' ? neighbour !== undefined : o === 'ask_wanderer' ? wanderer !== undefined : o === 'buy' ? !!item && (deposit[item] ?? 0) > 0 : true));
    if (!options.length) return this.apply(id, h, 'continue', { kind });
    const individual = this.people.individualOf(identity.name);
    const traits = traitsOf({ name: identity.name, traits: individual?.traits }, this.host.config.seed);
    const seed = this.host.config.seed;
    const fallback = () => seedFork(options, traits, { seed, name: identity.name, day: job.day, phase: job.phase, step: h.step, kind }, soc)!;
    const orig = { neighbour, wanderer };
    if (this.host.hearsEvent?.('people:fork') && this.host.offerPolicy) {
      const offer = `f${(++this.offerSeq).toString(36)}${(hash32(seed, this.offerSeq, hashStr(identity.name), 791) >>> 0).toString(36)}`;
      const draw = hashStr(`${seed}|${identity.name}|${job.day}|${job.phase}|${h.step}|${kind}`) / 0x100000000;
      this.pending.add(key);
      this.pendingOffers.set(offer, {
        offer,
        at: this.host.time,
        options: new Set(options),
        fallback,
        resolve: (floor) => this.finishFork(id, h, key, kind, item, options, floor, orig),
      });
      this.host.offerPolicy('people:fork', {
        offer,
        who: identity.name,
        ...(identity.job ? { job: identity.job } : {}),
        kind,
        ...(item ? { item } : {}),
        day: job.day,
        phase: job.phase,
        step: h.step,
        options: [...options],
        traits,
        draw,
      });
      return;
    }
    this.pending.add(key);
    this.finishFork(id, h, key, kind, item, options, fallback(), orig);
  }

  /** Carries out the resolved fork: directly with the module's seed choice (`floor`), or via the model path with `floor` as its floor. */
  private finishFork(
    id: Id,
    h: Held,
    key: string,
    kind: string,
    item: string | undefined,
    options: ForkOption[],
    floor: ForkOption,
    orig: { neighbour?: Id; wanderer?: { id: Id; chi: string; x: number; y: number } },
  ): void {
    if (!this.host.ecs.alive.has(id) || this.keyOf(id, this.held(id) ?? h) !== key || !this.held(id)) {
      this.pending.delete(key);
      return;
    }
    const job = this.host.ecs.get(id, 'job');
    const identity: Identity | undefined = this.host.ecs.get(id, 'identity');
    const p = this.host.ecs.get(id, 'pos');
    if (!job || !identity || !p) {
      this.pending.delete(key);
      return;
    }
    const neighbour = this.neighbourOf(id, p) ?? (orig.neighbour !== undefined && this.host.ecs.alive.has(orig.neighbour) ? orig.neighbour : undefined);
    const wanderer = this.host.wanderersInWorld().filter((w) => Math.hypot(w.x - p.x, w.y - p.y) < FORK_SIGHT).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    const spotWanderer = wanderer ?? orig.wanderer;
    const spot = (o: ForkOption) => (o === 'ask_neighbour' && neighbour !== undefined ? this.host.ecs.get(neighbour, 'pos') : o === 'ask_wanderer' && spotWanderer ? { x: spotWanderer.x, y: spotWanderer.y } : undefined);
    const lives = this.host.coefficients().lives ?? 0;
    const now = this.host.time;
    const daySeconds = this.host.daySeconds?.() ?? FORK_DAY;
    const byModel =
      lives > 0 &&
      wanderer !== undefined &&
      !this.asking &&
      !this.host.generationHeld &&
      !this.host.paused &&
      !this.host.offline &&
      !this.host.localModelsAbroad &&
      now - this.lastAsked >= FORK_GAP &&
      now - (this.lastFor.get(identity.name) ?? -Infinity) >= forkEvery(lives, daySeconds);
    if (!byModel) {
      this.counts.seed++;
      this.pending.delete(key);
      return this.apply(id, h, floor, { spot: spot(floor), item, who: identity.name, by: 'seed', kind });
    }
    this.asking = true;
    this.lastAsked = now;
    this.lastFor.set(identity.name, now);
    const individual = this.people.individualOf(identity.name);
    const itemName = item ? this.host.itemInfo(item).name : undefined;
    void this.ask(identity, individual?.memories, options, floor, itemName, p)
      .then((r) => {
        if (this.keyOf(id, this.held(id) ?? h) !== key || !this.held(id)) return;
        this.apply(id, h, r.choice, { spot: spot(r.choice), item, who: identity.name, by: r.by, say: r.say, kind });
      })
      .finally(() => {
        this.asking = false;
        this.pending.delete(key);
      });
  }

  /**
   * A fork of an individual of people.json chosen now by whoever plays the people, whatever the rhythm (the bench that measures `npc.decide`):
   * `reason` as `sys.work` says it, the options to choose among. Undefined for someone the registry does not know.
   */
  async askFor(name: string, reason: string, options: ForkOption[]): Promise<{ choice: ForkOption; say?: string; by: string } | undefined> {
    const p = this.people.individualOf(name);
    if (!p || !options.length) return undefined;
    const kind = forkKind(reason) ?? reason;
    const item = kind.startsWith('missing:') ? kind.slice('missing:'.length) : undefined;
    const floor = this.chooseSeedSync(options, traitsOf(p, this.host.config.seed), { name, job: p.job, day: this.host.day(), phase: this.host.phase(), step: 1, kind, item });
    const identity: Identity = { name, persona: p.persona ?? '', look: p.look ?? '', carrying: [], wearing: [], job: p.job };
    return this.ask(identity, p.memories, options, floor, item ? this.host.itemInfo(item).name : undefined, this.host.wandererCarpet());
  }

  /** Who chooses with a model: the Actor (or the Narrator) with a line, or Jev with the Actor off; the seed's choice when the answer is not one of the options. */
  private async ask(identity: Identity, memories: Parameters<typeof memorySummary>[0], options: ForkOption[], floor: ForkOption, item: string | undefined, at: { x: number; y: number }): Promise<{ choice: ForkOption; say?: string; by: string }> {
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const fw = soc.words.forks;
    const individual = this.people.individualOf(identity.name);
    const place = this.host.chunkAt(at.x, at.y)?.place?.name ?? '';
    const situation = item ? fillTemplate(fw.situationItem, { item }) : fw.situationOther;
    const by = this.host.interpreter();
    const council = this.host.council;
    try {
      // Jev (ADR-0157), when the Actor does not play: a closed decision, the seed's choice as the rule. No line: the kernel's.
      if (by.agent !== 'actor' && council.decisions !== council.localAiModels) {
        const d = await council.decide('narrator', 'npc.choose', {
          state: { name: identity.name, job: identity.job ?? '', traits: traitsOf({ name: identity.name, traits: individual?.traits }, this.host.config.seed), opinions: opinionLines(individual?.opinions, soc), place, situation },
          questions: { choice: { type: 'choice', instructions: `What does ${identity.name} do now, being who they are?`, criteria: Object.fromEntries(options.map((o) => [o, optionMeaning(o, item, soc)])) } },
          rule: { choice: floor },
          chi: COMUNE,
        });
        this.counts.decision++;
        const c = d.choice;
        return { choice: typeof c === 'string' && (options as string[]).includes(c) ? (c as ForkOption) : floor, by: 'jev' };
      }
      const sheet = by.agent === 'actor' ? await this.people.ensureSheet(identity.name, COMUNE) : undefined;
      const ctx: ForkContext = {
        chi: COMUNE,
        name: identity.name,
        job: identity.job ?? '',
        persona: individual?.persona ?? identity.persona,
        ...(sheet ? { sheet } : {}),
        traits: traitWords(individual?.traits, soc),
        opinions: opinionLines(individual?.opinions, soc),
        situation,
        place,
        options: options.map((o) => ({ id: o, means: optionMeaning(o, item, soc) })),
        memories: memorySummary(memories?.filter((m) => !m.wanderer), 6),
      };
      const r = await npcDecide(council, ctx, this.host.focusOn([identity.name], at), by);
      this.counts.model++;
      const ok = (FORK_OPTIONS as readonly string[]).includes(r.choice) && (options as string[]).includes(r.choice);
      if (!ok) council.say('kernel', 'scarta', `${identity.name}: «${r.choice}» non è fra le scelte del bivio; vale quella del seme (${floor})`, by.agent, 'npc.decide');
      return { choice: ok ? (r.choice as ForkOption) : floor, say: r.say || undefined, by: by.agent };
    } catch (e) {
      council.say('kernel', 'info', `bivio di ${identity.name}: ${(e as Error).message}; vale il seme`, undefined, 'npc.decide');
      return { choice: floor, by: 'seed' };
    }
  }

  /** The nearest other individual at work or about, within reach: whom one asks. */
  private neighbourOf(id: Id, p: { x: number; y: number }): Id | undefined {
    let best: Id | undefined;
    let d = NEIGHBOUR;
    for (const o of this.host.ecs.query('identity', 'pos')) {
      if (o === id || this.host.wandererOf(o) !== undefined) continue;
      const q = this.host.ecs.get(o, 'pos');
      const dist = Math.hypot(q.x - p.x, q.y - p.y);
      if (dist < d) {
        d = dist;
        best = o;
      }
    }
    return best;
  }

  /**
   * The choice carried out: the tasks of the option after the one that failed (or in place of the rest of the phase), `sys.work` moved to
   * the first of them, the fork let go. A neighbour asked hands over one of the thing if they carry it. What they say is said, and the
   * Council's feed tells it.
   */
  private apply(id: Id, h: Held, o: ForkOption, how: { spot?: { x: number; y: number }; item?: string; who?: string; by?: string; say?: string; kind?: string } = {}): void {
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const fw = soc.words.forks;
    const job = this.host.ecs.get(id, 'job');
    const work = this.host.ecs.get(id, 'work');
    if (!job || !work?.fork) return;
    const tasks: JobTask[] = Array.isArray(job.tasks) ? job.tasks : [];
    const failed = tasks[h.step - 1];
    const itemName = how.item ? this.host.itemInfo(how.item).name : undefined;
    const ask =
      o === 'ask_wanderer'
        ? how.say || (itemName ? fillTemplate(fw.askWandererItem, { item: itemName }) : fw.askWandererHelp)
        : o === 'ask_neighbour'
          ? how.say || (itemName ? fillTemplate(fw.askNeighbourItem, { item: itemName }) : fw.askNeighbourHelp)
          : undefined;
    const made = forkTasks(o, failed, how.item, ask);
    if (o === 'ask_neighbour' && how.item && how.spot) this.handOver(id, how.spot, how.item);
    const next = [...tasks.slice(0, h.step), ...made.tasks, ...(made.drop ? [] : tasks.slice(h.step))];
    const forked = (Number(job.forked) || 0) + 1;
    this.host.ecs.set(id, 'job', { ...job, tasks: next, forked, forks: forked >= FORKS_PER_PHASE ? [] : job.forks, ...(how.spot ? { spot: { x: how.spot.x, y: how.spot.y } } : {}) });
    this.host.ecs.set(id, 'work', { phase: work.phase, day: work.day, ...(work.venture !== undefined ? { venture: work.venture } : {}), step: h.step + 1, reason: work.reason });
    // A line said now when someone chose it aloud and it is not the one said on arriving.
    const p = this.host.ecs.get(id, 'pos');
    const seen = p && this.host.wanderersInWorld().some((w) => Math.hypot(w.x - p.x, w.y - p.y) < FORK_SIGHT);
    if (seen && how.say && o !== 'ask_wanderer' && o !== 'ask_neighbour') this.host.speak(id, how.say);
    if (how.who) {
      const meaning = optionMeaning(o, itemName, soc);
      const msg = `${how.who} al bivio (${itemName ? `manca ${itemName}` : (how.kind ?? h.reason)}): ${meaning}${how.say ? ` — «${how.say}»` : ''}`;
      // A line of their chronicle (T245i), one a day from the forks: what they did when the work did not go.
      if (this.chronicled.get(how.who) !== job.day) {
        this.chronicled.set(how.who, job.day);
        this.people.chronicle(how.who, itemName ? fillTemplate(fw.chronicleItem, { item: itemName, meaning }) : fillTemplate(fw.chronicleOther, { meaning }));
      }
      this.host.log('lavoro', msg);
      if (how.by !== 'seed') this.host.council.say(how.by === 'actor' ? 'actor' : 'narrator', 'info', msg, undefined, how.by === 'jev' ? 'npc.choose' : 'npc.decide');
    }
  }

  /** The neighbour gives one of the thing, if they carry it (`load`): the retried task then has it. */
  private handOver(id: Id, at: { x: number; y: number }, item: string): void {
    for (const o of this.host.ecs.query('identity', 'pos')) {
      const q = this.host.ecs.get(o, 'pos');
      if (o === id || q.x !== at.x || q.y !== at.y) continue;
      const theirs = this.host.ecs.get(o, 'load');
      if (!theirs || !(Number(theirs[item]) > 0)) return;
      theirs[item] -= 1;
      if (theirs[item] <= 0) delete theirs[item];
      const mine = this.host.ecs.get(id, 'load') ?? {};
      this.host.ecs.set(id, 'load', { ...mine, [item]: (Number(mine[item]) || 0) + 1 });
      return;
    }
  }

}
