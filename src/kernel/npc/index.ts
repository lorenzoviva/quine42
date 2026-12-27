// The people of the world as one object (T327, ADR-0166): the facade of `npc/`. Every individual's behaviour — who they are, their day
// and their trade, the ventures, the places nobody sees, the walk, what they say, the plots — lives behind this class, which owns all
// its state; the kernel makes one with the port (`NpcHost`), gives it the beat (`tick`) and the moments of the places (a place laid
// again, left, a building fallen), and asks it what the Host gives Lua (`world.path`, `find_tile`, `act`, `venture`, `venture_bring`)
// and what the wanderer does with the people (talk, quests). The other face, `npc/model.ts`, is the data: who only reads comes from there.
//
// Inside, one way only: the facade → talk → stories → people, places, walks, speech; talk → doing (what one is at now) → walks → places; places → houses (the ways in and out of a small house), bedding (where one lies), route; rests (who sits, who lies) → places; worksites → people, trades; away → worksites, trades;
// trades → places; the Narrator's parts (T245g) jobDirector → trades and ventureplans → trades, worksites; the forks (T245h) → people, trades; the lives (T245i) lifetimes → people, trades, worksites; and all of them → the data (society, plots, jobs, ventures, route) and the port. Nothing of `npc/` imports the
// kernel, the wanderers, the session, the renderer, the UI or the server (tests/npc-architecture.test.ts).

import type { Id } from '../ecs';
import type { Identity } from '../agents/content';
import type { ChunkPlan } from '../agents/cartography';
import type { NpcReply } from '../agents/minds';
import type { FormComp } from '../forms';
import { SEED_SOCIETY } from '../societydata';
import type { FileMap } from '../types';
import { Away } from './away';
import { COMUNE } from '../cards';
import { Doings, type Doing } from './doing';
import { Forks } from './forks';
import { JobDirector } from './jobDirector';
import { Lifetimes } from './lifetimes';
import { lifeStage, type LifeEvent } from './life';
import { VenturePlans, type VentureOutcome } from './ventureplans';
import type { NpcHost, NpcPlace, NpcWanderer } from './host';
import { forksOf, matchJob, WORKERS_PER_PLACE, type ForkOption, type JobProgram, type JobTask } from './jobs';
import type { Mind, Outfit } from './model';
import { People } from './people';
import { Rests } from './rests';
import { Places, type Household } from './places';
import type { Plot } from './plots';
import { inferActivity, type Activity, type RoutineStep, type DeclaredPlace, type Individual, type Species, type Trait } from './society';
import { Speech } from './speech';
import { Stories } from './stories';
import { Talk } from './talk';
import { Trades } from './trades';
import type { Venture, VentureStep } from './ventures';
import { Walks } from './walks';
import { Worksites } from './worksites';

export type { NpcHost, NpcPlace, NpcWanderer } from './host';
export { AWAY_DEPOSIT_CAP, AWAY_WORK } from './away';
export { HOUSE_HALF, type HouseBox } from './houses';
export type { Doing } from './doing';

/** How often who sleeps where they could looks for a better place (ticks, a multiple of the society's second). */
const SOFT_AGAIN = 180;
/** How near somebody of its people is to let an animal through a door (tiles). */
const LET_IN = 8;

export class Npc {
  private readonly people: People;
  private readonly household: Household;
  private readonly places: Places;
  private readonly walks: Walks;
  private readonly rests: Rests;
  private readonly trades: Trades;
  private readonly worksites: Worksites;
  private readonly away: Away;
  private readonly speech: Speech;
  private readonly stories: Stories;
  private readonly talks: Talk;
  private readonly doings: Doings;
  private readonly jobs: JobDirector;
  private readonly plans: VenturePlans;
  private readonly forks: Forks;
  private readonly lives: Lifetimes;

  constructor(private readonly host: NpcHost) {
    this.people = new People(host);
    this.household = {
      animal: (id) => this.people.speciesOf(host.ecs.get(id, 'module')?.id ?? '') === 'animal',
      peopleOf: (identity) => [...(identity.family ?? [])].sort((a, b) => Number(b.kind === 'pet') - Number(a.kind === 'pet')).flatMap((f) => (f.wanderer ? [] : (this.people.entityOf(f.name) ?? []))),
      couple: (a, b) => !!a && !!b && (a.livesWith === b.name || b.livesWith === a.name || !!a.family?.some((f) => f.kind === 'spouse' && f.name === b.name)),
    };
    this.places = new Places(host, this.household);
    this.walks = new Walks(host, this.places);
    this.rests = new Rests(host, this.household.animal, (id) => this.places.bedOf(id));
    this.trades = new Trades(host, this.places);
    this.worksites = new Worksites(host, this.people, this.trades);
    this.away = new Away(host, this.worksites, this.trades);
    this.speech = new Speech(host);
    this.stories = new Stories(host, this.people, this.places, this.walks, this.speech);
    this.talks = new Talk(host, this.people, this.stories, this.speech, (this.doings = new Doings(host, this.walks, (id, identity) => this.stepOf(id, identity))));
    this.jobs = new JobDirector(host, this.trades);
    this.plans = new VenturePlans(host, this.trades, this.worksites);
    this.forks = new Forks(host, this.people, this.trades);
    this.lives = new Lifetimes(host, this.people, this.trades, this.worksites);
  }

  // --- The moments of the world the kernel tells ------------------------------------------------

  /** The files were read again from scratch (a universe opened, a rollback): the ventures are what `world/ventures.json` says. */
  reset(files: FileMap): void {
    this.worksites.reset(files);
    this.lives.reset();
    this.forks.reset();
    this.people.reset();
    this.rests.reset();
    this.lastPhase.clear();
    this.routineState.clear();
  }

  /** `world/ventures.json` to save when something moved since the last save (undefined: nothing). */
  venturesToSave(): string | undefined {
    return this.worksites.takeChanged();
  }

  /** A place is laid again (before Lua sees it): what ripened ripens, the buildings are at their ventures' stage. How long it was away. */
  returnToPlace(ch: NpcPlace, plan: ChunkPlan): number | undefined {
    return this.away.returnToPlace(ch, plan);
  }

  /** A place nobody saw is seen again, after `away` seconds: `on_return` for the modules that want it. */
  onReturn(key: string, away: number): void {
    this.away.onReturn(key, away);
  }

  /** The ground under the ways changed (a place laid or left, a tile changed): the ways are found again. */
  forgetWays(): void {
    this.places.forgetWays();
  }

  /** A building fell (T245d): its lot becomes a venture of its place. */
  buildingFell(origin: string, ruin: { concept?: string; class?: string; size?: string }, form: FormComp | undefined, p: { x: number; y: number }): void {
    this.worksites.ventureOfRuin(origin, ruin, form, p);
  }

  // --- What the Host gives Lua -------------------------------------------------------------------

  /** `world.path`: the next point of the way. */
  routeStep(x: number, y: number, tx: number, ty: number, r?: number, budgeted = false): { x: number; y: number } | undefined {
    return this.places.routeStep(x, y, tx, ty, r, budgeted);
  }

  /** Pathfinding counters since boot (T821, internal — for benches and tests). */
  routeStats() {
    return this.places.routeStats();
  }

  /** `world.find_tile`: the nearest tile of a terrain. */
  findTile(word: string, x: number, y: number, r: number): { x: number; y: number } | undefined {
    return this.places.findTile(word, x, y, r);
  }

  /** `world.act`: an individual uses a thing. */
  actAs(user: Id, target: Id, action?: string): string | undefined {
    return this.trades.actAs(user, target, action);
  }

  /** `world.venture`: the next step of the venture this individual works at. */
  ventureStep(id: Id): VentureStep | undefined {
    return this.worksites.ventureStepFor(id);
  }

  /** `world.venture_bring`: things brought to a venture (an individual of its team, or a wanderer at the site). How many were taken. */
  ventureBring(id: Id, item?: string | null): number {
    return this.worksites.ventureBring(id, item);
  }

  // --- Policy offers (T792, T791; ADR-0429, ADR-0431): life, ventures, forks & outfits -----------

  /** Answers an open policy offer (`world.choose`): `true` or refusal reason. */
  chooseOffer(offer: string, choice: unknown, by: string): true | 'offer' | 'choice' | 'listen' {
    if (this.lives.hasOffer(offer)) return this.lives.chooseOffer(offer, choice, by);
    if (this.worksites.hasOffer(offer)) return this.worksites.chooseOffer(offer, choice, by);
    if (this.forks.hasOffer(offer)) return this.forks.chooseOffer(offer, choice, by);
    if (this.people.hasOffer(offer)) return this.people.chooseOffer(offer, choice, by);
    return 'offer';
  }

  /** Whether `offer` is still open (waiting for a choice or a `council.ask("choose", …)` answer). */
  offerOpen(offer: string): boolean {
    return this.lives.hasOffer(offer) || this.worksites.hasOffer(offer) || this.forks.hasOffer(offer) || this.people.hasOffer(offer);
  }

  /** Whether `offer` is open and not yet claimed by an earlier listener's `council.ask("choose", …)`. */
  offerFree(offer: string): boolean {
    return this.lives.offerFree(offer) || this.worksites.offerFree(offer) || this.forks.offerFree(offer) || this.people.offerFree(offer);
  }

  /** Marks an open offer as waiting on a `council.ask("choose", …)` ticket opened while hearing it. */
  offerWait(offer: string, by: string, ticket: string): void {
    if (!this.lives.offerWait(offer, by, ticket) && !this.worksites.offerWait(offer, by, ticket)) this.forks.offerWait(offer, by, ticket);
  }

  /** Settles any due policy offer with the kernel's default choice. */
  settleOffers(opts?: { force?: boolean; offer?: string; ticket?: string }): void {
    this.lives.settleOffer(opts);
    this.worksites.settleOffer(opts);
    this.forks.settleOffer(opts);
    this.people.settleOffer(opts);
  }

  /** Resolves an individual's outfit through `people:dress` (`world.outfits`), with the kernel's `outfitOf` as fallback (T791). */
  chooseOutfit(wears: readonly string[], job: string | undefined, who: string): Outfit {
    return this.people.chooseOutfitFor(wears, job, who);
  }

  /** Resolves a seed fork choice synchronously through `people:fork` (`world.forks`), with `seedFork` as fallback (T791). */
  chooseSeedFork(
    options: readonly ForkOption[],
    traits: Partial<Record<Trait, number>>,
    key: { name: string; job?: string; day: number; phase: string; step: number; kind: string; item?: string },
  ): ForkOption {
    return this.forks.chooseSeedSync(options, traits, key);
  }

  // --- The people, for the kernel, the wanderer and the Council --------------------------------

  ensureIdentity(id: Id): Promise<Identity | undefined> {
    return this.people.ensureIdentity(id);
  }

  ensureSheet(name: string, chi?: string): Promise<string | undefined> {
    return this.people.ensureSheet(name, chi);
  }

  /** What one is doing now (T830): the gesture, whether they stand at it, the words the world sees it with. One answer for the label, the lines, the models. */
  doing(id: Id): Doing {
    return this.doings.of(id);
  }

  /** The step of their day one is at (none who sleeps outside a door that stayed shut: it is not what their day says): the one their walk fell back on where no way goes to the other (T821), or the hour's. */
  private stepOf(id: Id, identity: Identity | undefined): RoutineStep | undefined {
    const now = this.people.routineNow(identity) as RoutineStep | undefined;
    if (now?.activity === 'sleep' && this.places.sleepsAstray(id)) return undefined;
    const at = this.routineState.get(id);
    return (now && at?.phase === now.when && !this.host.ecs.has(id, 'job') ? identity?.routine?.[at.stepIndex] : undefined) ?? now;
  }

  /** An individual about to be written (T830): an animal with a kind of its species, whoever else as they are. */
  fitted<T extends Individual>(p: T): T {
    return this.people.fitted(p);
  }

  /** The kind of the animal an origin names (T830): a plan of before says the module of before (`kind`), the registry the one put right. A person is of the plan's. */
  kindOfOrigin(origin: string, kind: string): string | undefined {
    if (this.people.speciesOf(kind) !== 'animal') return undefined;
    const now = this.people.registry().people.find((p) => p.origin === origin)?.kind;
    return now !== undefined && this.people.speciesOf(now) === 'animal' ? now : undefined;
  }

  speciesOf(type: string): Species | undefined {
    return this.people.speciesOf(type);
  }

  reviewSociety(): string[] {
    return this.people.reviewSociety();
  }

  reviewPlots(): string[] {
    return this.people.reviewPlots();
  }

  individualOf(name: string): Individual | undefined {
    return this.people.individualOf(name);
  }

  /** An individual the master declares (T376): the Narrator writes them with the facts given; awaited where they are. */
  declare(d: { facts: string; name?: string; kind: string; place: DeclaredPlace; chi?: string }): Promise<{ ok: true; individual: Individual } | { ok: false; reason: string }> {
    return this.people.declare(d);
  }

  /** A declared individual taken in by a place (T376): the origin of their character in its plan. */
  placeDeclared(name: string, origin: string, place: string): void {
    this.people.placeDeclared(name, origin, place);
  }

  entityOf(name: string): Id | undefined {
    return this.people.entityOf(name);
  }

  rememberAbout(name: string, text: string, withWhom?: string, weight = 1, wanderer?: string): void {
    this.people.rememberAbout(name, text, withWhom, weight, wanderer);
  }

  rememberWanderer(name: string, text: string, weight: number): void {
    this.people.rememberWanderer(name, text, weight);
  }

  wandererWord(w: NpcWanderer): string {
    return this.people.wandererWord(w);
  }

  setBond(name: string, bond: string, kind?: string): void {
    this.people.setBond(name, bond, kind);
  }

  bondOf(name: string): string | undefined {
    return this.people.bondOf(name);
  }

  birth(parentId: Id, name?: string): Promise<Id | undefined> {
    return this.people.birth(parentId, name);
  }

  talk(id: Id, text: string, wanderer?: string): Promise<NpcReply> {
    return this.talks.talk(id, text, wanderer);
  }

  weaveStory(force = false): Promise<Plot | undefined> {
    return this.stories.weaveStory(force);
  }

  quests(): Array<{ titolo: string; da: string; testo: string; obiettivo: string }> {
    return this.stories.quests();
  }

  /** How many forks were chosen, and by whom (T245h): the seed, a model with a line, Jev. */
  forkCounts(): { seed: number; model: number; decision: number } {
    return { ...this.forks.counts };
  }

  /** A fork chosen now by whoever plays the people (T245h, the bench): the choice, the line, who chose. */
  decideFork(name: string, reason: string, options: ForkOption[]): Promise<{ choice: ForkOption; say?: string; by: string } | undefined> {
    return this.forks.askFor(name, reason, options);
  }

  jobPrograms(): JobProgram[] {
    return this.trades.jobPrograms();
  }

  // --- The long lives (T245i) -------------------------------------------------------------------

  /**
   * The days the calendar has not lived yet, up to today (the console and the benches, after the clock moved): the events. `force` starts a
   * universe that has no calendar from today rather than from tomorrow.
   */
  liveDays(force = false): LifeEvent[] {
    return this.lives.liveDays(Infinity, force);
  }

  /** An individual reflects now, whatever the rhythm (the bench): what changed, or undefined. */
  reflectNow(name: string): Promise<{ changes: string[] } | undefined> {
    return this.lives.reflect(name);
  }

  /** Who would reflect next (an individual of the loaded world with three new lines, whose days have passed). */
  nextReflection(): string | undefined {
    return this.lives.due();
  }

  /** How many events, tales and reflections (the tests, the bench). */
  lifeCounts(): { events: number; told: number; reflections: number; refused: number } {
    return { ...this.lives.counts };
  }

  /** A line of an individual's chronicle, written by the kernel (the tests, a bench). */
  chronicle(name: string, text: string, weight = 1): void {
    this.people.chronicle(name, text, weight);
  }

  placeDeposit(chunkKey: string): Record<string, number> {
    return this.trades.placeDeposit(chunkKey);
  }

  ventures(): Venture[] {
    return this.worksites.ventures();
  }

  /** The same, not copied: for who reads and changes nothing (T785). */
  venturesNow(): readonly Venture[] {
    return this.worksites.venturesNow();
  }

  // --- What the Narrator writes for the people (T245g) ------------------------------------------

  /** The Narrator writes the program of a trade now (`job.program`), whatever the queue: the program, or undefined. */
  writeJob(trade: string): Promise<JobProgram | undefined> {
    return this.jobs.write(trade);
  }

  /** Why the Narrator writes no program of a trade now, or undefined. */
  jobsBlocked(): string | undefined {
    return this.jobs.blocked();
  }

  /**
   * A venture asked for (`venture.plan`): by the master through the Referente (in the place named, or the nearest), or by a wanderer's
   * action (where they are), paid by whoever asked.
   */
  askVenture(text: string, chi: string, born: 'referente' | 'azione', where: { name?: string; at?: { x: number; y: number } }): Promise<VentureOutcome> {
    return this.plans.request(text, chi, born, where);
  }

  /**
   * The effect `venture` of a wanderer's action (T245g): `start` asks the Narrator for a work of many where they are (said later, when it
   * is born), `stop` and `resume` the venture nearest to them. What the wanderer is told now.
   */
  ventureEffect(action: 'start' | 'stop' | 'resume', text: string, at: { x: number; y: number }, chi: string): string {
    if (action === 'start') {
      void this.plans.request(text || 'un lavoro di tutti', chi, 'azione', { at }).then((r) => {
        const say = (m: string, tone: 'info' | 'good') => (chi !== COMUNE && this.host.wandererById(chi) ? this.host.as(chi, () => this.host.message(m, tone)) : this.host.message(m, tone));
        say(r.ok ? `Nasce «${r.venture.title}».` : `Nessuno raccoglie l'idea: ${r.reason}.`, r.ok ? 'good' : 'info');
      });
      return 'Ne parli in giro: si vedrà chi ci sta.';
    }
    const v = this.worksites.haltNear(at, action === 'stop');
    if (!v) return 'Qui attorno non c’è un lavoro di molti.';
    return action === 'stop' ? `«${v.title}» si ferma.` : `«${v.title}» riprende.`;
  }

  // --- The beat ---------------------------------------------------------------------------------

  private lastPhase = new Map<Id, string>();
  /** Per-phase routine progression (T821): tracks which commitments were tried when a destination has no way. */
  private routineState = new Map<Id, { phase: string; stepIndex: number; tried: Set<number>; failedSpots: Set<string>; said?: boolean }>();

  /** Who the last look found where something stops their body. */
  private readonly caught = new Set<Id>();

  /**
   * Nobody stays inside what came down where they stood (T807, rule 10: a sledge parked by the plan, a wall whose form was ready late): a body
   * something stops where it is takes no step, in any direction. Two looks in a row, a second apart; who sleeps there too.
   */
  private free(id: Id): void {
    const { ecs } = this.host;
    const p = ecs.get(id, 'pos'), r = Number(ecs.get(id, 'body')?.r);
    const stopped = r > 0 && !ecs.has(id, 'carrier') && Number.isFinite(p?.x) && Number.isFinite(p?.y) && !this.host.free(p.x, p.y, r, p.z);
    if (!stopped) this.caught.delete(id);
    else if (!this.caught.has(id)) this.caught.add(id);
    else {
      this.caught.delete(id);
      this.host.putOut(id);
    }
  }

  /**
   * Society, once a second (the lines due and the walks, at every tick): people met nearby get an identity; everyone follows their routine — goes
   * where it happens and does it visibly; people who meet talk (by their relation); plots unfold.
   */
  tick(): void {
    this.speech.flush();
    this.walks.tick();
    if (this.host.ticks % 60 !== 0) return;
    const pc = this.host.wandererCarpet();
    const people = this.host.ecs.query('mind', 'pos');
    let started = 0;
    this.trades.matureTick();
    this.worksites.ventureTick();
    this.away.awayTick();
    this.jobs.tick();
    this.plans.tick();
    this.forks.tick();
    this.lives.tick();
    const workers = new Map<string, number>();
    for (const id of this.host.ecs.query('job', 'chunk')) {
      const k = this.host.ecs.get(id, 'chunk')?.key;
      if (k) workers.set(k, (workers.get(k) ?? 0) + 1);
    }
    for (const id of people) {
      this.free(id);
      // How they were at the last beat says how they are now (T832): seated at supper, in bed; on their feet to go.
      this.rests.look(id);
      const p = this.host.ecs.get(id, 'pos');
      const identity: Identity | undefined = this.host.ecs.get(id, 'identity');
      if (!identity) {
        if (!this.host.generationHeld && !this.host.paused && started < 2 && this.people.pending < 2 && Math.hypot(p.x - pc.x, p.y - pc.y) < 9) {
          started++;
          void this.people.ensureIdentity(id);
        }
        continue;
      }
      const mind: Mind = this.host.ecs.get(id, 'mind');
      // A trade with a program (T245b): sys.work carries out its day; the kernel says which phase it is and where home is.
      if (this.workTick(id, identity, mind, workers)) {
        this.routineState.delete(id);
        continue;
      }
      const now = this.people.routineNow(identity);
      if (!now) continue;
      const soc = this.host.society?.() ?? SEED_SOCIETY;
      const routine = identity.routine ?? [];
      const phaseKey = `${now.when}`;
      let rState = this.routineState.get(id);
      if (this.lastPhase.get(id) !== phaseKey || !rState) {
        this.lastPhase.set(id, phaseKey);
        const idx = routine.findIndex((s) => (s as unknown) === now);
        rState = { phase: phaseKey, stepIndex: idx, tried: new Set(idx >= 0 ? [idx] : []), failedSpots: new Set() };
        this.routineState.set(id, rState);
        const activity: Activity = (now as { activity?: Activity }).activity ?? inferActivity(now.does, now.where, soc);
        this.host.ecs.set(id, 'activity', { kind: activity, still: false });
        if (mind.mode === 'wander') {
          const place = this.places.placeFor(id, identity, now.where, activity);
          if (place) this.walks.to(id, place, this.upTo(id, activity));
          else this.walks.nowhere(id);
        }
      } else if (mind.mode === 'wander' && this.walks.stateOf(id) === 'lost' && routine.length > 1) {
        // No way to this commitment (T821): advance to the next untried commitment of the day rather than waiting on the bank.
        const g = this.walks.goalOf(id);
        if (g) rState.failedSpots.add(`${Math.floor(g.x)},${Math.floor(g.y)}`);
        const blocked = this.walks.blockedDir(id);
        const bodyR = this.host.ecs.get(id, 'body')?.r;
        const base = rState.stepIndex >= 0 ? rState.stepIndex : 0;
        for (let off = 1; off < routine.length; off++) {
          const j = (base + off) % routine.length;
          if (rState.tried.has(j)) continue;
          const step = routine[j];
          const actJ: Activity = (step as { activity?: Activity }).activity ?? inferActivity(step.does, step.where, soc);
          const placeJ = this.places.placeFor(id, identity, step.where, actJ);
          if (placeJ && rState.failedSpots.has(`${Math.floor(placeJ.x)},${Math.floor(placeJ.y)}`)) {
            rState.tried.add(j);
            continue;
          }
          if (placeJ && blocked) {
            const stepJ = this.places.routeStep(p.x, p.y, placeJ.x, placeJ.y, bodyR, true, true, p.z);
            if (!stepJ) {
              rState.tried.add(j);
              continue;
            }
            const nd = Math.hypot(stepJ.x - p.x, stepJ.y - p.y);
            // Budgeted search still running (`ROUTE_WAIT`): retry on the next tick before committing to this step.
            if (nd <= 1e-3 && Math.hypot(placeJ.x - p.x, placeJ.y - p.y) > 1e-3) break;
            if ((stepJ.x - p.x) * blocked.x + (stepJ.y - p.y) * blocked.y > 0.7 * nd) {
              rState.tried.add(j);
              continue;
            }
          }
          rState.tried.add(j);
          rState.stepIndex = j;
          this.host.ecs.set(id, 'activity', { kind: actJ, still: false });
          if (placeJ) this.walks.to(id, placeJ, this.upTo(id, actJ));
          else this.walks.nowhere(id);
          break;
        }
      }
      const activeStep = rState.stepIndex >= 0 && routine[rState.stepIndex] ? routine[rState.stepIndex] : now;
      const activity: Activity = (activeStep as { activity?: Activity }).activity ?? inferActivity(activeStep.does, activeStep.where, soc);
      // Arrived: they do it, there, visibly (lying in bed, hoeing the field, fishing on the bank).
      const meta = this.host.ecs.get(id, 'goal');
      const att = this.host.ecs.get(id, 'activity');
      if (att && mind.mode === 'wander') {
        // On a walk to their place (T807) the walk says when they are there; where no way goes they walk about, whatever the hour.
        const walk = this.walks.stateOf(id);
        const arrived = walk ? walk === 'there' : !meta?.x || Math.hypot(meta.x - p.x, meta.y - p.y) < 1.3;
        att.still = arrived && activity !== 'stroll' && activity !== 'patrol';
        att.kind = walk === 'lost' ? 'stroll' : activity;
      } else if (att) att.still = false;
      // Whoever went home before their house could be seen (T830): the place is chosen again, now and then.
      if ((activity === 'sleep' || activeStep.where === 'home') && mind.mode === 'wander' && this.places.waitsForHome(id) && this.host.ticks % SOFT_AGAIN === 0) {
        const place = this.places.placeFor(id, identity, activeStep.where, activity);
        if (place && !this.places.waitsForHome(id)) this.walks.to(id, place, this.upTo(id, activity));
      }
      const aside = this.offTheDoor(id);
      if (aside) this.walks.to(id, aside, true);
      // What they do of their day is seen over them once, when they are at it (T830): not «(dorme)» of who is still in the street.
      if (!rState.said && Math.hypot(p.x - pc.x, p.y - pc.y) < 10) {
        const doing = this.doings.of(id);
        if (doing.planned) (rState.said = true), this.host.speak(id, `(${doing.text})`);
      }
    }
    this.talks.meetings(people, pc);
    this.stories.plotTick();
    this.stories.questTick();
  }

  /** Whether one goes up to the very place, and does not stop a step short of it: to bed (T830), to one's chair (T832). */
  private upTo(id: Id, activity: Activity): boolean {
    return activity === 'sleep' || this.places.hasSeat(id);
  }

  /** Nobody sleeps in a doorway (T830): who lay down in one, for the way ended there, has a place beside it. */
  private offTheDoor(id: Id): { x: number; y: number } | undefined {
    const a = this.host.ecs.get(id, 'activity'), p = this.host.ecs.get(id, 'pos');
    return a?.kind === 'sleep' && a.still === true && !this.host.ecs.has(id, 'carrier') && this.places.atDoor(p.x, p.y) ? this.places.aside(id) : undefined;
  }

  /** Whether an animal is let in and out (T830): it opens no door (ADR-0393), somebody of its people near does it for it. */
  letIn(id: Id): boolean {
    const p = this.host.ecs.get(id, 'pos'), identity: Identity | undefined = this.host.ecs.get(id, 'identity');
    return !!identity && this.household.peopleOf(identity).some((who) => !this.household.animal(who) && Math.hypot(this.host.ecs.get(who, 'pos').x - p.x, this.host.ecs.get(who, 'pos').y - p.y) < LET_IN);
  }

  /**
   * An individual with a trade that has a program (T245b): at each phase of the day the kernel gives them its tasks (`mestiere`), the
   * places they need (home, the square, the work) and nothing else; `sys.work` does the rest. At most `WORKERS_PER_PLACE` per place:
   * the others live as before. False when they are not at work (no program, following someone, the place full).
   */
  private workTick(id: Id, identity: Identity, mind: Mind, workers: Map<string, number>): boolean {
    const soc = this.host.society?.() ?? SEED_SOCIETY;
    const had = this.host.ecs.get(id, 'job');
    const program = mind.mode === 'wander' ? matchJob(identity.job, this.trades.jobPrograms(), soc) : undefined;
    const place: string | undefined = this.host.ecs.get(id, 'chunk')?.key;
    // A trade with no program waits its turn for the Narrator (T245g): until then the individual lives as before.
    // Not a child's (T245i): a newborn has no trade to write.
    if (!program && mind.mode === 'wander' && this.people.speciesOf(this.host.ecs.get(id, 'module')?.id ?? '') !== 'animal' && lifeStage(identity, soc) !== 'child') this.jobs.want(identity.job);
    if (!program || (!had && place && (workers.get(place) ?? 0) >= WORKERS_PER_PLACE)) {
      if (had) {
        this.host.ecs.remove(id, 'job');
        this.host.ecs.remove(id, 'work');
      }
      return false;
    }
    const fase = this.host.phase();
    // In a team (T245d): the venture takes the place of the work of the day, as long as there is something to do there.
    const venture = fase === 'day' ? this.worksites.ventureWorkable(identity.name) : undefined;
    if (had?.id === program.id && had.phase === fase && had.venture === venture?.id) {
      // Their place to sleep was chosen before the house could be seen (T830): again, and to bed anew who lay down already.
      if (this.places.waitsForHome(id) && this.host.ticks % SOFT_AGAIN === 0) {
        const home = this.places.placeFor(id, identity, 'home', 'sleep');
        if (home && !this.places.waitsForHome(id)) {
          had.home = home;
          if (this.host.ecs.get(id, 'activity')?.kind === 'sleep') this.host.ecs.remove(id, 'work');
        }
      }
      const aside = this.offTheDoor(id);
      if (aside) (had.home = aside), this.host.ecs.remove(id, 'work');
      return true;
    }
    if (!had && place) workers.set(place, (workers.get(place) ?? 0) + 1);
    const first = program.day.morning.concat(program.day.day).find((t) => t.pose)?.pose;
    const home = this.places.placeFor(id, identity, 'home', 'sleep') ?? this.places.placeFor(id, identity, 'home');
    const square = this.places.placeFor(id, identity, 'square');
    const anchor = home ?? this.host.ecs.get(id, 'pos');
    // The work: the nearest tile of its kind, or the nearest thing with its tag (the bench of the smith), or the place the routine would give.
    const bench = program.workplace?.entity && anchor ? this.host.nearest(anchor.x, anchor.y, 18, program.workplace.entity) : undefined;
    const benchAt = bench !== undefined ? this.host.ecs.get(bench, 'pos') : undefined;
    const work = (program.workplace?.tile && anchor ? this.places.findTile(program.workplace.tile, anchor.x, anchor.y, 18) : undefined) ?? (benchAt ? { x: benchAt.x, y: benchAt.y } : undefined) ?? this.places.placeFor(id, identity, 'work', first);
    const p = this.host.ecs.get(id, 'pos');
    // The place they belong to: its deposit is where what they make goes (T245c).
    const luogo = place ?? (p ? this.host.chunkAt(p.x, p.y)?.key : undefined);
    this.host.ecs.set(id, 'job', {
      id: program.id,
      phase: fase,
      day: this.host.day(),
      ...(luogo ? { chunk: luogo } : {}),
      tasks: venture ? [{ does: 'build' } as JobTask, ...structuredClone(program.day[fase])] : structuredClone(program.day[fase]),
      ...(venture ? { venture: venture.id, venture_spot: { x: venture.spot.x, y: venture.spot.y } } : {}),
      // The forks it stops at (T245h): sys.work holds there until the kernel chooses (`npc/forks.ts`).
      forks: forksOf(program, soc).map((f) => f.when),
      // The places by the values of `dove` (T307b): sys.work reads `m[dove]`.
      ...(home ? { home } : {}),
      ...(square ? { square } : {}),
      ...(work ? { work } : {}),
    });
    this.host.ecs.remove(id, 'goal');
    return true;
  }
}
