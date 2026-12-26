// The deferred generation (T207, ADR-0143): a universe generated before anyone plays, without a browser, only on the subscriptions.
// A command (tools/generazione/genera.ts) opens the universe in a kernel and runs it step by step: the Genesis, the places in a
// spiral from (0, 0) with the individuals behind their characters, what the library lacks (its director without the ceiling of the hour, T666),
// the models, the pieces. Here what does not need Node:
//
// - `DeferredModels`: every task to a subscription's queue; one that would go to the API stops the command, and nothing after it
//   is asked (it never spends);
// - `StepGate` and `StepChunks`: the commits and plans of a step stay in hand and reach the universe only when the step ended valid;
//   a step stopped halfway leaves the disk at the step before, so the next start does it again from there;
// - `runDeferred`: the steps, the ceiling of consumption read again before each one, the progress for the next start.

import { emptyUsage, type AiModels, type Limits, type TextCall } from './ai/models';
import type { CallRecord } from './ai/usage';
import { SUBSCRIPTIONS, subscriptionsOf, type Provider, type Subscriptions } from './ai/subscription';
import type { ChunkRecord, ChunkStore } from './chunks';
import type { Author } from './repo';
import type { FileMap } from './types';
import type { UniverseBackend } from './universes';
import type { Kernel } from './kernel';
import type { LibraryGenre } from './library';
import { START_PEOPLE } from './npc/model';

type Subscription = Exclude<Provider, 'api'>;

/** The command stops: a task out of the queue, or the step could not end valid. */
export class DeferredStop extends Error {}

/**
 * The table of the deferred generation: every agent on a subscription (`provider`, the first one by default), except those the
 * universe's table sends to the API on purpose: their tasks stop the command instead of spending.
 */
export function deferredTable(ai: { provider?: unknown; agents?: unknown; agenti?: unknown } | undefined, provider: Subscription = SUBSCRIPTIONS[0]): Subscriptions {
  return { provider, agenti: subscriptionsOf(ai).agenti };
}

/** The models of the deferred generation: each call to its subscription's queue, all tasks, not only the slow ones. */
export class DeferredModels implements AiModels {
  readonly name = 'differita';
  /** No budget of its own: the subscription's is the ceiling of `runDeferred`. */
  limits: Limits = { text: Infinity };
  /** Why the command stops, once something would have gone to the API (or a step was stopped): every call after it fails at once. */
  stopped?: string;
  private inFlight = 0;

  constructor(
    readonly table: Subscriptions,
    readonly queues: Partial<Record<Subscription, AiModels>>,
  ) {}

  get usage() {
    return Object.values(this.queues)[0]?.usage ?? emptyUsage();
  }
  get onCall(): ((r: CallRecord) => void) | undefined {
    return Object.values(this.queues)[0]?.onCall;
  }
  set onCall(f: ((r: CallRecord) => void) | undefined) {
    for (const q of Object.values(this.queues)) if (q) q.onCall = f;
  }

  /** Where a call goes: the table's provider for its agent, whatever the task. */
  route(call: Pick<TextCall, 'agent' | 'task'>): Provider {
    return this.table.agenti[call.agent] ?? this.table.provider;
  }

  stop(why: string): void {
    this.stopped ??= why;
  }

  async text(call: TextCall): Promise<string> {
    if (this.stopped) throw new DeferredStop(this.stopped);
    const p = this.route(call);
    const q = p === 'api' ? undefined : this.queues[p];
    if (!q) {
      this.stop(`«${call.agent}: ${call.task}» andrebbe alle API (${p === 'api' ? 'la tabella di universe.json lo manda lì' : `nessuna coda per ${p}`}): la generazione differita non spende`);
      throw new DeferredStop(this.stopped!);
    }
    this.inFlight++;
    try {
      return await q.text(call);
    } finally {
      this.inFlight--;
    }
  }

  /** Once no call is out (what the kernel started without waiting, the cast of a place for one): checked twice, `quietMs` apart. */
  async settled(quietMs = 50, maxMs = 30 * 60_000): Promise<void> {
    const until = Date.now() + maxMs;
    for (let quiet = 0; quiet < 2 && Date.now() < until; ) {
      await new Promise((r) => setTimeout(r, quietMs));
      quiet = this.inFlight === 0 ? quiet + 1 : 0;
    }
  }
}

type HeldWrite = { kind: 'commit'; changes: Record<string, string | null>; message: string; author: Author } | { kind: 'map'; key: string; record: ChunkRecord };

/** What `StepGate` writes to: the universe's client (UniverseClient). */
export interface GateTarget extends UniverseBackend {
  readonly pending: number;
  readonly lastError: string;
  putMap(key: string, data: unknown): Promise<void>;
}

/** The kernel's backend during the deferred generation: what a step writes waits here until the step ends valid. */
export class StepGate implements UniverseBackend {
  readonly name: string;
  private held: HeldWrite[] = [];

  constructor(private target: GateTarget) {
    this.name = target.name;
  }

  get waiting(): number {
    return this.held.length;
  }

  listMaps(): Promise<Array<{ file: string; name: string; layout: string; placed?: number }>> {
    return this.target.listMaps?.() ?? Promise.resolve([]);
  }

  commit(changes: Record<string, string | null>, message: string, author: Author): Promise<string | null> {
    this.held.push({ kind: 'commit', changes, message, author });
    return Promise.resolve(null);
  }

  /** No going back in the middle of a generation: the step is done again instead. */
  checkout(): Promise<FileMap | null> {
    return Promise.resolve(null);
  }

  reset(): Promise<void> {
    return Promise.reject(new Error('la generazione differita non manda universi nel cestino'));
  }

  map(key: string): ChunkRecord | undefined {
    for (let i = this.held.length - 1; i >= 0; i--) {
      const w = this.held[i];
      if (w.kind === 'map' && w.key === key) return w.record;
    }
    return undefined;
  }

  putMap(key: string, record: ChunkRecord): void {
    this.held.push({ kind: 'map', key, record });
  }

  /** The step ended valid: its writes to the universe, in order; throws if the store did not take them all. */
  async flush(): Promise<number> {
    const writes = this.held;
    this.held = [];
    for (const w of writes) {
      if (w.kind === 'map') await this.target.putMap(w.key, w.record);
      // A commit the store refused would leave the disk short of what the kernel holds: the generation stops there.
      else if ((await this.target.commit(w.changes, w.message, w.author)) === null) throw new DeferredStop(`l'archivio non ha preso il commit «${w.message}»: ${this.target.lastError}`);
    }
    if (this.target.pending) throw new DeferredStop(`l'archivio non ha preso ${this.target.pending} scritture: ${this.target.lastError}`);
    return writes.length;
  }

  /** The step did not end valid: what it wrote never reaches the universe. */
  discard(): number {
    const n = this.held.length;
    this.held = [];
    return n;
  }
}

/** The kernel's store of plans during the deferred generation: through the gate. */
export class StepChunks implements ChunkStore {
  constructor(
    private gate: StepGate,
    private inner: ChunkStore,
  ) {}
  async load(key: string): Promise<ChunkRecord | undefined> {
    return this.gate.map(key) ?? this.inner.load(key);
  }
  async save(key: string, record: ChunkRecord): Promise<void> {
    this.gate.putMap(key, record);
  }
  async clear(): Promise<void> {
    await this.inner.clear();
  }
}

/** The places from (0, 0) outward, ring after ring: (0,0), then (1,0), (1,1), (0,1)… */
export function spiral(n: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let r = 0; out.length < n; r++) {
    if (r === 0) {
      out.push([0, 0]);
      continue;
    }
    const ring: Array<[number, number]> = [];
    for (let y = -r + 1; y <= r; y++) ring.push([r, y]);
    for (let x = r - 1; x >= -r; x--) ring.push([x, r]);
    for (let y = r - 1; y >= -r; y--) ring.push([-r, y]);
    for (let x = -r + 1; x <= r; x++) ring.push([x, -r]);
    out.push(...ring);
  }
  return out.slice(0, Math.max(0, n));
}

/** The subscription's weekly counter: how much of the week is used (%), and when it starts again. */
export interface WeeklyUsage {
  usato: number;
  reset?: string;
}

/**
 * What a generation has done, outside the universe (`universes/.generation/<nome>.json`; a regeneration has its own file, `<nome>.<modo>.json`,
 * T411): it is the machine's, not the world's.
 */
export interface DeferredProgress {
  /** The steps ended valid. */
  passi: string[];
  /** The ceiling: this universe may use at most this much of the subscription's week (%). Read again before every step. */
  tetto: number;
  partita?: 'single' | 'multiplayer';
  /** The week measured so far: its reset, the last reading, what the steps used of it (%). */
  consumo?: { reset?: string; ultimo?: number; speso: number };
  /**
   * The runs a step ended in error (T411): a step that failed `MAX_STEP_TRIES` times is left, so one thing that never comes (a type the CLI
   * cannot write, a place that never plans) does not hold the rest of the universe for ever.
   */
  tries?: Record<string, number>;
}

/** How many runs a step may end in error before the generation leaves it (T411). */
export const MAX_STEP_TRIES = 3;

/** One step of a generation: its id in the progress (`genesi`, `luogo:x,y`, `rigenera:<modello>`…) and what it does; true, or why it is not valid. */
export interface DeferredStep {
  id: string;
  run: () => Promise<string | true>;
}

export interface DeferredStorage {
  load(): DeferredProgress;
  save(p: DeferredProgress): void;
}

export interface DeferredRun {
  kernel: Kernel;
  models: DeferredModels;
  gate: StepGate;
  progress: DeferredStorage;
  /** The subscription's week now; undefined if it cannot be read (then nothing is generated: a ceiling without a measure is none). */
  weekly: () => Promise<WeeklyUsage | undefined>;
  /** The Genesis's text, when the universe needs one. */
  theme: string;
  /** The game chosen at the start; undefined for a regeneration (T411), which keeps the universe's. */
  partita?: 'single' | 'multiplayer';
  /** How many places from the centre. */
  luoghi: number;
  /** Models and pieces at most in this run (default the universe's `ai.maxModels`, `ai.maxPieces`). */
  modelli?: number;
  brani?: number;
  /** What the library lacks, at most this many steps of its director in this run (T666; default `LIBRARY_STEPS`, 0 none). */
  libreria?: number;
  /** True once whoever started it asked to stop (Ctrl+C): the step under way is not written. */
  interrupted?: () => boolean;
  log?: (line: string) => void;
  /**
   * The steps of another mode (T411: the regeneration of the models, `regenerationSteps`), in place of the generation's; the steps already
   * done are in `done`. The ceiling, the gate, the progress and the stops are the same.
   */
  steps?: (k: Kernel, done: Set<string>) => AsyncGenerator<DeferredStep>;
}

export interface DeferredOutcome {
  esito: 'finito' | 'tetto' | 'interrotto' | 'errore';
  motivo?: string;
  /** Steps ended valid in this run. */
  fatti: string[];
}

/** The steps of the library in a generation (T666): `libreria:<genre>:<target>`, at most this many a run. */
export const LIBRARY_STEP = 'libreria:';
export const LIBRARY_STEPS = 80;

/**
 * The steps of the director of the library over the whole world (T666), at most `max`: each deficit once (`libreria:<genre>:<target>`, a step
 * done in a run before is not asked again), never a session of the Council. Shared by the generation and the round of the library (T669).
 */
export async function* libraryDirectorSteps(k: Kernel, max: number, done: Set<string>, genres?: ReadonlySet<LibraryGenre>): AsyncGenerator<DeferredStep> {
  if (max <= 0 || k.enriching.blocked() !== undefined) return;
  const asked = new Set<string>([...done].filter((id) => id.startsWith(LIBRARY_STEP)).map((id) => id.slice(LIBRARY_STEP.length)));
  for (let made = 0; made < max; made++) {
    // Only the genres asked (T678: `--generi rides`, the vehicles of the setting), else what lacks first.
    const d = genres ? k.enriching.deficits(Infinity).find((x) => genres.has(x.genre) && !asked.has(x.key) && k.enriching.askable(x)) : k.enriching.next(asked, Infinity);
    if (!d) break;
    asked.add(d.key);
    if (d.genre === 'session') continue;
    yield { id: `${LIBRARY_STEP}${d.key}`, run: async () => ((await k.enriching.make(d)), true) };
  }
}

/** The calls the deferred generation makes at most for the people its places still wait for (T819), over the runs of a universe. */
export const HOUSEHOLD_STEPS = 12;
const HOUSEHOLD_STEP = 'gente:';

/**
 * The people the places composed and loaded wait for (T819): the land with the most households missing first, a few nuclei a step (`gente:<land>:<n>`),
 * who come in at once (`Kernel.welcomeHouseholds`); a land that got nobody new, or nobody for its places, is not asked again in this run. At most
 * `max` steps, those done in the runs before counted.
 */
export async function* householdSteps(k: Kernel, r: Pick<DeferredRun, 'gate' | 'log'>, max: number, done: ReadonlySet<string>): AsyncGenerator<DeferredStep> {
  if (max <= 0 || k.enriching.blocked() !== undefined) return;
  const asked = new Set([...done].filter((id) => id.startsWith(HOUSEHOLD_STEP)));
  const spent = new Set<string>();
  const deficit = (land: string, want: number) => ({ genre: 'people' as const, target: land, key: `people:${land}`, distance: 0, want, lack: 1 });
  while (asked.size < max) {
    const next = [...k.householdsAwaited()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).find(([land]) => !spent.has(land) && k.enriching.askable(deficit(land, 1)));
    if (!next) return;
    const [land, wanted] = next;
    const id = `${HOUSEHOLD_STEP}${land}:${[...asked].filter((x) => x.startsWith(`${HOUSEHOLD_STEP}${land}:`)).length}`;
    asked.add(id);
    yield {
      id,
      run: async () => {
        const written = await k.enrich(deficit(land, Math.min(START_PEOPLE.ask, wanted)));
        if (!written || !(await welcome(k, r))) spent.add(land);
        return true;
      },
    };
  }
}

/** The households of the reserve come to the places that wait for them, committed (T819): how many came. */
async function welcome(k: Kernel, r: Pick<DeferredRun, 'gate' | 'log'>): Promise<number> {
  const came = await k.welcomeHouseholds();
  r.log?.(`  ${came} famiglie nei luoghi che le aspettavano`);
  if (came) {
    const message = `${came} famiglie nei luoghi che le aspettavano`;
    k.repo.commit(message, 'kernel');
    void r.gate?.commit({}, message, 'kernel');
  }
  return came;
}

/** The steps, in order, as the state of the world says them now (a step already done is not in the list twice). Exported for the tests. */
export async function* stepsOf(k: Kernel, r: DeferredRun, done: Set<string>): AsyncGenerator<DeferredStep> {
  if (k.needsGenesis())
    yield {
      id: 'genesi',
      run: async () => ((await k.runGenesis(r.theme, (s) => r.log?.(`  ${s}`), { mode: r.partita ?? 'single' })) ? true : 'la Genesi non è riuscita'),
    };
  // First the library, then the places (T668, ADR-0352): the kernel composes the places of the spiral from it, at no cost, so they are born
  // with the names, the people and the structures just written.
  // The library (T666, ADR-0350): what it lacks over the whole world, by the director of the game without the ceiling of the hour (the weights of
  // the regions and of the commons, the names, the people, the interiors and the structures of the roles, the kinds and the items); never a session
  // of the Council, which is play. A step that wrote nothing is a shortfall, and the generation goes on.
  yield* libraryDirectorSteps(k, r.libreria ?? LIBRARY_STEPS, done);
  for (const [cx, cy] of spiral(r.luoghi)) {
    const id = `luogo:${cx},${cy}`;
    if (done.has(id)) continue;
    yield {
      id,
      run: async () => {
        const how = await k.planAhead(cx, cy);
        if (how === 'no') return `il luogo ${cx},${cy} non si è composto`;
        const people = await k.peopleOf(cx, cy);
        r.log?.(`  ${how === 'nuovo' ? 'composto dalla libreria' : 'già nell’universo'}, ${people} individui`);
        // A composed place commits nothing by itself (T668: nobody wrote it): the step ends with a commit, so its plan, the names and the people it
        // took from the reserves are in the history of the universe before the next step.
        if (how === 'nuovo') {
          const message = `luogo ${cx},${cy}: «${k.chunks.get(`${cx},${cy}`)?.place?.name ?? ''}» composto dalla libreria`;
          k.repo.commit(message, 'kernel');
          void r.gate.commit({}, message, 'kernel');
        }
        return true;
      },
    };
  }
  // Who lives in the places (T819, ADR-0441): those of a run before took who the reserve had for them as they were loaded; the households the reserve
  // had nobody for are asked now, a land at a time, and come in at once: nobody has seen the places yet.
  await reloadPlaces(k, r);
  if (r.gate?.waiting) yield { id: 'famiglie', run: async () => (await welcome(k, r), true) };
  yield* householdSteps(k, r, r.libreria === 0 ? 0 : HOUSEHOLD_STEPS, done);
  // The places a run before this one planned are not in this process (T640): loaded from their plans, at no cost, or what their lots ask
  // for (the common houses, the structures, the complexes' props) would never be asked, and the interiors after them neither.
  await reloadPlaces(k, r);
  const tried = new Set<string>();
  for (let made = 0; made < (r.modelli ?? k.config.ai.maxModels ?? 40); made++) {
    // Every loaded structure, with nobody near (T488: the reach is the game's, not the generation's).
    const req = k.sculpting.missing(true).find((q) => !tried.has(q.id));
    if (!req) break;
    tried.add(req.id);
    // What costs nothing (another size, a card brought before the Genesis, T295) is not sculpted again.
    yield { id: `modello:${req.id}`, run: async () => (k.sculpting.free(req) || (await k.sculpting.make(req)), true) };
  }
  const composed = new Set<string>();
  for (let made = 0; made < (r.brani ?? k.config.ai.maxPieces ?? 8); made++) {
    const what = (q: { ambienti?: string[]; nome?: string; richiesta: string }) => q.ambienti?.[0] ?? q.nome ?? q.richiesta;
    const req = k.composing.missing().find((q) => !composed.has(what(q)));
    if (!req) break;
    composed.add(what(req));
    yield { id: `brano:${what(req)}`, run: async () => ((await k.composing.make(req)), true) };
  }
  // The interiors of the buildings sculpted (T410, ADR-0214): one per type, on the queue like everything else here.
  await reloadPlaces(k, r);
  const furnished = new Set<string>();
  for (;;) {
    const model = k.furnishing.missing().find((m) => !furnished.has(m));
    if (!model) break;
    furnished.add(model);
    yield { id: `interno:${model}`, run: async () => ((await k.furnishing.make(model)), true) };
  }
}

/** The spiral's places the universe has a plan of, loaded in this process (T640); those loaded already cost nothing. How many are loaded. */
async function reloadPlaces(k: Kernel, r: DeferredRun): Promise<number> {
  let n = 0;
  for (const [cx, cy] of spiral(r.luoghi)) if (await k.reloadPlanned(cx, cy).catch(() => false)) n++;
  return n;
}

/** Reads the week; the first reading of a run only sets where it starts (what was used between two runs is not this universe's). */
async function measure(r: DeferredRun, p: DeferredProgress, first: boolean): Promise<string | undefined> {
  const u = await r.weekly().catch(() => undefined);
  if (!u || !Number.isFinite(u.usato)) return 'il consumo settimanale dell’abbonamento non si legge: senza una misura il tetto non vale, e non si genera';
  const c = p.consumo ?? { speso: 0 };
  if (c.reset !== u.reset) p.consumo = { reset: u.reset, ultimo: u.usato, speso: 0 };
  else p.consumo = { reset: c.reset, ultimo: u.usato, speso: first ? c.speso : c.speso + Math.max(0, u.usato - (c.ultimo ?? u.usato)) };
  return undefined;
}

/** Runs the deferred generation until it is done, stopped, at its ceiling or at a task out of the queue. Never throws. */
export async function runDeferred(r: DeferredRun): Promise<DeferredOutcome> {
  const k = r.kernel;
  const fatti: string[] = [];
  const out = (esito: DeferredOutcome['esito'], motivo?: string): DeferredOutcome => ({ esito, ...(motivo ? { motivo } : {}), fatti });
  // Who pays (ADR-0143): nobody in credits. The credits are for the API; here the master spends their own subscription, at zero dollars in the
  // usage log. Without this, in a multiplayer universe with nobody connected every common call would go to the local models instead of the queue.
  k.council.hasCredits = undefined;
  let p = r.progress.load();
  // The game is chosen once (ADR-0053); a regeneration (T411) says none and keeps the universe's.
  if (r.partita !== undefined) {
    if (!k.needsGenesis() && k.gameSetup().mode !== r.partita) return out('errore', `l'universo è già una partita ${k.gameSetup().mode === 'multiplayer' ? 'multigiocatore' : 'in singola'}`);
    if (p.partita && p.partita !== r.partita && !k.needsGenesis()) return out('errore', `la generazione era cominciata per una partita ${p.partita}`);
    p.partita = r.partita;
  }
  const game = (q: DeferredProgress) => (r.partita !== undefined ? { partita: r.partita } : q.partita ? { partita: q.partita } : {});
  const why = await measure(r, p, true);
  r.progress.save(p);
  if (why) return out('errore', why);
  const done = new Set(p.passi);
  // A step that failed too many runs is left (T411): as done for this run's list, never written as done.
  for (const [id, n] of Object.entries(p.tries ?? {})) if (n >= MAX_STEP_TRIES && !done.has(id)) {
    done.add(id);
    r.log?.(`passo ${id} lasciato: fallito ${n} volte`);
  }
  for await (const step of r.steps ? r.steps(k, done) : stepsOf(k, r, done)) {
    if (r.interrupted?.()) return out('interrotto');
    // The ceiling and the week, read again before each step: the author may change the first while it runs.
    const now = r.progress.load();
    p = { ...now, ...game(now), consumo: p.consumo };
    const unread = await measure(r, p, false);
    r.progress.save(p);
    if (unread) return out('errore', unread);
    if ((p.consumo?.speso ?? 0) >= p.tetto) return out('tetto', `usato ${round(p.consumo!.speso)} % della settimana, il tetto è ${p.tetto} %`);
    r.log?.(`passo ${step.id}`);
    let result: string | true;
    try {
      result = await step.run();
    } catch (e) {
      result = (e as Error).message;
    }
    await r.models.settled();
    if (r.interrupted?.() && result === true && r.models.stopped === undefined) {
      // Asked to stop while it ran: it ended valid, so it is kept.
    } else if (r.interrupted?.()) {
      r.gate.discard();
      return out('interrotto');
    }
    // A task that would have gone to the API stopped the models (it never spends): the table's doing, not the step's.
    const routed = r.models.stopped;
    const stop = routed ?? (result === true ? undefined : result);
    if (stop) {
      const lost = r.gate.discard();
      r.models.stop(stop);
      // One run more this step ended in error (T411): counted, so that one that never comes is left after `MAX_STEP_TRIES`.
      if (routed === undefined) {
        const read = r.progress.load();
        r.progress.save({ ...read, ...game(read), consumo: p.consumo, tries: { ...(read.tries ?? {}), [step.id]: (read.tries?.[step.id] ?? 0) + 1 } });
      }
      return out('errore', `${step.id}: ${stop}${lost ? ` (${lost} scritture del passo non scritte)` : ''}`);
    }
    try {
      await r.gate.flush();
    } catch (e) {
      return out('errore', `${step.id}: ${(e as Error).message}`);
    }
    fatti.push(step.id);
    const kept = r.progress.load();
    const { [step.id]: _tried, ...tries } = kept.tries ?? {};
    p = { ...kept, ...game(kept), consumo: p.consumo, ...(Object.keys(tries).length ? { tries } : {}) };
    if (!Object.keys(tries).length) delete p.tries;
    if (!p.passi.includes(step.id)) p.passi.push(step.id);
    r.progress.save(p);
  }
  return out('finito');
}

const round = (n: number) => Math.round(n * 10) / 10;
