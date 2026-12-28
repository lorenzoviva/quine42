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
import type { SculptRequest } from './agents/sculptor';
import type { Kernel, SeenModel } from './kernel';
import type { Deficit, LibraryGenre } from './library';
import { START_PEOPLE } from './npc/model';
import { COMMON_HOUSE } from './forms';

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
  /** Models and pieces at most in this run (default all those the world lacks, T818: the ceiling stops it). */
  modelli?: number;
  brani?: number;
  /** What the library lacks, at most this many steps of its director in this run (T666; default all of it, T818; 0 none). */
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

/**
 * What one sees from the start without a step, in places (T818): the circle of the simulation (42 tiles) holds two places of eighteen on every
 * side. Within it everything is «near», and the generation makes the kinds in their order; past it, the nearest place first.
 */
export const START_SIGHT = 2;

/** The steps of the library in a generation (T666): `libreria:<genre>:<target>`. */
export const LIBRARY_STEP = 'libreria:';

/**
 * The genres of one target that lack many things (T818): a thing of the catalogue, a kind of inhabitant, a pack. In a game each is asked again
 * hour after hour; the generation asks it again in the same run, as long as what comes makes it lack less, until nothing lacks:
 * `libreria:things:world`, then `…:2`. What comes twice the same is not asked for ever.
 */
const REPEATED: ReadonlySet<LibraryGenre> = new Set(['things', 'cast', 'items']);

/**
 * How soon the generation writes something the library lacks (T818), 0 first: what the land of the start lacks and the promises near it (and the
 * nets, whose roads cross every place composed after them); the vehicles, those of the lines before; the furniture of the rooms and the doors; the
 * rest that has no place, which the places composed after may draw; the lands far from the start last. Inside a rank, the director's order.
 */
export function librarySooner(d: Pick<Deficit, 'genre' | 'distance'>): number {
  // The outdoor things too (T834): the models of the towns of the start are sculpted from their list.
  // A precinct and a delve (T795): the whole world binds them before its first place is composed. The great work of a land (T846) too: a land composed
  // without it has it only where nobody was yet.
  if (d.genre === 'nets' || d.genre === 'props' || d.genre === 'precincts' || d.genre === 'delves' || d.genre === 'works') return 0;
  if (Number.isFinite(d.distance)) return d.distance <= START_SIGHT ? 0 : 4;
  return d.genre === 'promise' ? 0 : d.genre === 'rides' ? 1 : d.genre === 'furniture' || d.genre === 'openings' ? 2 : 3;
}

/** What a run asked and gave up on (T818): the two turns of `stepsOf` share it, so that what did not come near the start is not paid for again after. */
export interface Asked {
  /** The deficits of the library asked, and how many times those of `REPEATED`. */
  library: Set<string>;
  times: Map<string, number>;
  /** The steps of the people asked, and the lands that got nobody. */
  people: Set<string>;
  spent: Set<string>;
}
const nothingAsked = (): Asked => ({ library: new Set(), times: new Map(), people: new Set(), spent: new Set() });

/**
 * The steps of the director of the library over the whole world (T666), at most `max`, what is seen from the start first (`librarySooner`): each
 * deficit once (`libreria:<genre>:<target>`, a step done in a run before is not asked again; those of `REPEATED` until nothing lacks), never a
 * session of the Council. `only` leaves out what the generation asks later. How many were asked. Shared by the generation and the round of the
 * library (T669).
 */
export async function* libraryDirectorSteps(k: Kernel, max: number, done: ReadonlySet<string>, genres?: ReadonlySet<LibraryGenre>, only: (d: Deficit) => boolean = () => true, run: Asked = nothingAsked()): AsyncGenerator<DeferredStep, number> {
  if (max <= 0 || k.enriching.blocked() !== undefined) return 0;
  const before = [...done].filter((id) => id.startsWith(LIBRARY_STEP)).map((id) => id.slice(LIBRARY_STEP.length));
  const { library: asked, times } = run;
  for (const key of before) if (!REPEATED.has(key.split(':')[0] as LibraryGenre)) asked.add(key);
  let made = 0;
  while (made < max) {
    // Only the genres asked (T678: `--generi rides`, the vehicles of the setting), else what lacks first.
    const d = k.enriching
      .deficits(Infinity)
      .filter((x) => x.genre !== 'session' && (!genres || genres.has(x.genre)) && !asked.has(x.key) && only(x) && k.enriching.askable(x))
      .reduce<Deficit | undefined>((best, x) => (!best || librarySooner(x) < librarySooner(best) ? x : best), undefined);
    if (!d) break;
    // Not asked twice, nor while its step has not run; one of `REPEATED` is asked again once it came.
    asked.add(d.key);
    const n = times.get(d.key) ?? before.filter((key) => key === d.key || key.startsWith(`${d.key}:`)).length;
    times.set(d.key, n + 1);
    made++;
    yield {
      id: `${LIBRARY_STEP}${d.key}${REPEATED.has(d.genre) && n ? `:${n + 1}` : ''}`,
      run: async () => {
        const came = await k.enriching.make(d);
        if (came && REPEATED.has(d.genre) && (k.enriching.deficits(Infinity).find((x) => x.key === d.key)?.lack ?? 0) < d.lack) asked.delete(d.key);
        return true;
      },
    };
  }
  return made;
}

const HOUSEHOLD_STEP = 'gente:';

/**
 * The people the places composed and loaded wait for (T819): the land with the most households missing first, a few nuclei a step (`gente:<land>:<n>`),
 * who come in at once (`Kernel.welcomeHouseholds`); a land that got nobody new, or nobody for its places, is not asked again in this run. At most
 * `max` steps in this run (T818: until then twelve over all the runs of a universe, which left the worlds of T743 short of 8 to 19 households).
 */
export async function* householdSteps(k: Kernel, r: Pick<DeferredRun, 'gate' | 'log'>, max: number, done: ReadonlySet<string>, run: Asked = nothingAsked()): AsyncGenerator<DeferredStep> {
  if (max <= 0 || k.enriching.blocked() !== undefined) return;
  const { people: asked, spent } = run;
  for (const id of done) if (id.startsWith(HOUSEHOLD_STEP)) asked.add(id);
  const deficit = (land: string, want: number) => ({ genre: 'people' as const, target: land, key: `people:${land}`, distance: 0, want, lack: 1 });
  for (let made = 0; made < max; made++) {
    const next = [...k.householdsAwaited()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).find(([land]) => !spent.has(land) && k.enriching.askable(deficit(land, 1)));
    if (!next) return;
    const [land, wanted] = next;
    const id = `${HOUSEHOLD_STEP}${land}:${[...asked].filter((x) => x.startsWith(`${HOUSEHOLD_STEP}${land}:`)).length}`;
    asked.add(id);
    // Asked again only once its step has run and somebody came.
    spent.add(land);
    yield {
      id,
      run: async () => {
        const written = await k.enrich(deficit(land, Math.min(START_PEOPLE.ask, wanted)));
        if (written && (await welcome(k, r))) spent.delete(land);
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

/** What stands as a building and is not a house (T656: a well, a pump, a phone booth): right after the houses, its generic is a cottage of the seed. */
const BUILT: ReadonlySet<string> = new Set(['building', 'monument']);
/** The classes of the vehicles: what floats, what runs on rails; what goes by land says so in its manifest (`SeenModel.ride`). */
const RIDES: ReadonlySet<string> = new Set(['vessel', 'railcar', 'landcraft']);

/**
 * The models the world lacks in the order the generation makes them (T818): what is seen from the start first, and of it the houses, what stands
 * as a building, the vehicles and the cars of the lines that pass there, the furniture of the rooms, then the rest; past `START_SIGHT` the nearest place first, in the same
 * order of kinds; what no place shows last. Among equals the order of before (`ModelDirector.missing`: by trade, while the cache keeps its prefix).
 */
export function fromStart(reqs: readonly SculptRequest[], seen: ReadonlyMap<string, SeenModel>): SculptRequest[] {
  const rank = (q: SculptRequest): [number, number] => {
    const at = seen.get(q.id);
    const away = at?.away ?? Infinity;
    return [away <= START_SIGHT ? 0 : away, q.classe === 'structure' || q.id.startsWith(COMMON_HOUSE) ? 0 : at?.ride || RIDES.has(q.classe) ? 2 : BUILT.has(q.classe) ? 1 : q.classe === 'furniture' ? 3 : 4];
  };
  return reqs
    .map((q, i) => ({ q, i, rank: rank(q) }))
    .sort((a, b) => (a.rank[0] === b.rank[0] ? 0 : a.rank[0] - b.rank[0]) || a.rank[1] - b.rank[1] || a.i - b.i)
    .map((x) => x.q);
}

/**
 * The steps, in order, as the state of the world says them now (a step already done is not in the list twice). Twice the same way (T818): first what
 * one sees from the start, whole (its lands in the library, its places, who lives there, the models and the interiors they show), then the rest of
 * the world from there outward, so that a run its ceiling stops leaves generic only what is far. Exported for the tests.
 */
export async function* stepsOf(k: Kernel, r: DeferredRun, done: Set<string>): AsyncGenerator<DeferredStep> {
  if (k.needsGenesis())
    yield {
      id: 'genesi',
      run: async () => ((await k.runGenesis(r.theme, (s) => r.log?.(`  ${s}`), { mode: r.partita ?? 'single' })) ? true : 'la Genesi non è riuscita'),
    };
  const cells = spiral(r.luoghi);
  const inSight = ([x, y]: readonly [number, number]) => Math.max(Math.abs(x), Math.abs(y)) <= START_SIGHT;
  const left = { library: r.libreria ?? Infinity, models: r.modelli ?? Infinity };
  const asked = nothingAsked();
  const tried = new Set<string>(), furnished = new Set<string>();
  for (const [places, first] of [[cells.filter(inSight), true], [cells.filter((c) => !inSight(c)), false]] as const) {
    // First the library, then the places (T668, ADR-0352): the kernel composes the places of the spiral from it, at no cost, so they are born
    // with the names, the people and the structures just written. The library (T666, ADR-0350): what it lacks, by the director of the game
    // without the ceiling of the hour; never a session of the Council, which is play. A step that wrote nothing is a shortfall, and the
    // generation goes on. The lands far from the start wait for what is seen from it.
    left.library -= yield* libraryDirectorSteps(k, left.library, done, undefined, first ? (d) => librarySooner(d) < 4 : undefined, asked);
    yield* placeSteps(k, r, places, done);
    // Who lives in the places (T819, ADR-0444): those of a run before took who the reserve had for them as they were loaded; the households the
    // reserve had nobody for are asked now, a land at a time, and come in at once: nobody has seen the places yet.
    // The places a run before this one planned are not in this process (T640): loaded from their plans, at no cost, or what their lots ask
    // for (the common houses, the structures, the complexes' props) would never be asked, and the interiors after them neither.
    await reloadPlaces(k, r);
    if (r.gate?.waiting) yield { id: 'famiglie', run: async () => (await welcome(k, r), true) };
    yield* householdSteps(k, r, r.libreria === 0 ? 0 : Infinity, done, asked);
    await reloadPlaces(k, r);
    yield* modelSteps(k, left, tried, first);
    if (first) yield* interiorSteps(k, furnished, true);
  }
  const composed = new Set<string>();
  for (let made = 0; made < (r.brani ?? Infinity); made++) {
    const what = (q: { ambienti?: string[]; nome?: string; richiesta: string }) => q.ambienti?.[0] ?? q.nome ?? q.richiesta;
    const req = k.composing.missing().find((q) => !composed.has(what(q)));
    if (!req) break;
    composed.add(what(req));
    yield { id: `brano:${what(req)}`, run: async () => ((await k.composing.make(req)), true) };
  }
  await reloadPlaces(k, r);
  yield* interiorSteps(k, furnished, false);
}

/** The places given, each composed by the kernel and committed, those of a run before left as they are (T668). */
async function* placeSteps(k: Kernel, r: DeferredRun, cells: ReadonlyArray<[number, number]>, done: ReadonlySet<string>): AsyncGenerator<DeferredStep> {
  for (const [cx, cy] of cells) {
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
}

/** The models the places loaded show and the library lacks, in the order of `fromStart`, within what is `left`; `near`, only those seen from the start. */
async function* modelSteps(k: Kernel, left: { models: number }, tried: Set<string>, near: boolean): AsyncGenerator<DeferredStep> {
  const seen = k.seenFromStart();
  for (; left.models > 0; left.models--) {
    // Every loaded structure, with nobody near (T488: the reach is the game's, not the generation's).
    const req = fromStart(k.sculpting.missing(true), seen).find((q) => !tried.has(q.id));
    if (!req || (near && (seen.get(req.id)?.away ?? Infinity) > START_SIGHT)) return;
    tried.add(req.id);
    // What costs nothing (another size, a card brought before the Genesis, T295) is not sculpted again.
    yield { id: `modello:${req.id}`, run: async () => (k.sculpting.free(req) || (await k.sculpting.make(req)), true) };
  }
}

/** The interiors of the buildings sculpted (T410, ADR-0214), one per type, the nearest to the start first; `near`, only those seen from it. */
async function* interiorSteps(k: Kernel, furnished: Set<string>, near: boolean): AsyncGenerator<DeferredStep> {
  const seen = k.seenFromStart();
  const away = (m: string) => seen.get(m)?.away ?? Infinity;
  for (;;) {
    const model = k.furnishing
      .missing()
      .filter((m) => !furnished.has(m) && (!near || away(m) <= START_SIGHT))
      .reduce<string | undefined>((best, m) => (best === undefined || away(m) < away(best) ? m : best), undefined);
    if (!model) return;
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
