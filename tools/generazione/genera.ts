// The deferred generation (T207, ADR-0143): `npm run genera -- <universo> [opzioni]` generates a universe before anyone plays it,
// without a browser and only on the subscriptions' queue (served by `npm run abbonamento`, isolated as ADR-0106 says).
//
//   --partita singola|multigiocatore   the game, chosen for a universe that has not had its Genesis (default singola)
//   --tema <id>                        one of the Genesis's settings (themes.ts), default the first; --testo "<testo>" for one of yours
//   --luoghi <n>                       places from the centre, in a spiral (default 25: the 5 × 5 around (0, 0))
//   --modelli <n>, --brani <n>          at most in this run (default all those the world lacks, T818: the budgets of a session are the game's, here
//                                      only --tetto stops a run)
//   --libreria <n>                     what the library lacks, written by its director with no ceiling of the hour, at most this many in this run
//                                      (T666, ADR-0350; default all of it, 0 none)
//   --tetto <%>                        this universe may use at most this much of the subscription's week (default 10); kept in
//                                      universes/.generation/<universo>.json, which is read again before every step
//   --universi <cartella>              where the universes are (default universes/)
//   --modello <id>, --sforzo <livello>  the model and the effort of the CLI for every call (default the CLI's own; T411)
//   --via diretta|coda                 the direct route to Anthropic's API (T585, ADR-0291: AnthropicGate in this process, the key from the .env)
//                                      or the subscriptions' queue; default the direct route when ANTHROPIC_API_KEY is in the environment or in
//                                      the .env, else the queue. On the direct route every call goes to the Claude of its rank (Flash-Lite ->
//                                      Haiku 5.5, Flash -> Sonnet 5.5, the rest -> Opus 5.5), or all to --modello; --tetto is then a percentage of
//                                      the key's daily cap (ANTHROPIC_TETTO_GIORNALIERO, default 10 $), which the gate holds anyway
//   --env <file>                       the .env the direct route reads (default this checkout's and the main checkout's)
//   --porta <vecchio>[,<vecchio>…]     the best cards of these universes of before (folders of --universi, of an older contract of this era),
//                                      brought before the Genesis (T638, ADR-0319, porta.ts): --voto <n> the Artist's vote at least (default 6),
//                                      --porta-max <n> at most (default ai.maxModels / 2), --prova only the list, nothing written nor generated;
//                                      after the Genesis nothing is brought, and the generation goes on
//
// The regeneration of the models (T411, ADR-0216): `npm run genera -- <universo> --rigenera modelli [opzioni]` sculpts again the types of
// models the universe wears (its furniture, structures and figures) with today's Sculptor, the structures at 16 voxels a tile and furnished by
// the Scenografo, the lots of its places of before cut again where they would not hold them; the bible, the places and the people stay. The
// state of before stays in the universe's history under the tag `prima-della-rigenerazione`.
//
//   --tipi <id,id…>                    only these types of the library (a proof on one type)
//   --classi <classe,…>                the classes sculpted again (default furniture,structure,building,landcraft,person,animal,beast); one named with --tipi is of any class
//   --modelli <n>                      at most this many types in this run
//   --tetto <%>                        as above, in universes/.generation/<universo>.rigenera-modelli.json
//   --modello <id>, --sforzo <livello>  default claude-opus-5-5, low (the stable Sculptor of T406 and T413)
//   --ambienti <id,…>                  these environments are written again by the Cartographer (environment.recut, ADR-0218), even where the
//                                      kernel's own cut would lose no structure and leave one at 20 (T436)
//   --giro <nome>                      a run of its own (T436): its progress in universes/.generation/<universo>.rigenera-modelli-<nome>.json,
//                                      so types and environments a run of the generator did are done again; the generator's file stays
//
// The repair of the terrains (T553, ADR-0296): `npm run genera -- <universo> --rigenera terreno [--modelli <n>] [--tetto <%>]` gives a universe of
// before the cover, the wind and the arms of its lines by the Council (the Cartographer chooses for the terrains that say none, the Landscaper
// sculpts the covers and the arms the library lacks) instead of the seed's by the names; what its terrains say stays. Tag of before
// `prima-della-rigenerazione-terreno`, progress in universes/.generation/<universo>.rigenera-terreno.json; the universe's own Sculptor.
//
// The round of the library (T669, ADR-0354): `npm run genera -- <universo> --rigenera libreria [--libreria <n>] [--tetto <%>]` writes what a universe
// generated before the chain of ADR-0342 lacks for the kernel to compose its world: the promises of its bible, the role and the common name of its
// structures, the repertoire of its individuals, a nucleus for every kind of inhabitant nobody is, then the director of the library over the whole
// world (weights, names, nuclei, interiors, structures of a role). Tag of before `prima-del-giro-della-libreria` (put by hand before
// `lab/scripts/pulisci-offline.ts --estranei` cleans the strangers), progress in universes/.generation/<universo>.rigenera-libreria.json.
// `--generi <genere,…>` (T678): only the director's steps of these genres, without the four before (`rides`: the vehicles of the setting the
// library lacks, ADR-0364; `furniture`, T711: the furniture the rooms of its functions need and its library lacks, the piece and its model,
// ADR-0389, `--generi furniture --giro mobili`); with `--giro <nome>` its own progress.
//
// The regeneration of the hydrography (T708, ADR-0385): `npm run genera -- <universo> --rigenera idrografia [--universi <cartella>]` makes again
// with this kernel the sheets of `world/hydro/` no place was laid from, and the sheets under the land planned so far where none is written (a
// universe of before gets its hydrography beyond what it saw before anyone opens it; `Kernel.regenerateHydro`): no model, no queue, no week,
// one commit of the kernel; tag of before `prima-della-rigenerazione-idrografia`.
//
// The money of a universe (T855, ADR-0463): `npm run genera -- <universo> --rigenera moneta` asks the Narrator once, in one light call, what people pay
// with in a world that does not say it, and adds the coins it lacks; nothing where it is said. Tag of before `prima-della-rigenerazione-moneta`.
//
// The code of the modules that waited for something the kernel has now (T854, ADR-0465): `npm run genera -- <universo> --rigenera codice --mancanze timer,…`
// asks the Engineer again for the modules that said they lacked it (`world/shortfalls.json`), `--moduli <id,…>` for those named. A module a step and a
// commit; what does not hold stays as it was. Tag of before `prima-della-rigenerazione-codice`.
//
// Local only: it never runs on the production server (which does not have it) and never on a universe with a world lit.

import { execFile } from 'node:child_process';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { tagUniverse, universeHandler } from '../../server/universeStore';
import { diskQueueFetch, served } from '../../server/subscriptionQueue';
import { progressFile, takeGeneration } from '../../server/generation';
import { worldToken } from '../../server/access';
import { Kernel } from '../../src/kernel/kernel';
import { bundledFiles } from '../../src/kernel/bundle';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';
import type { UniverseBackend } from '../../src/kernel/universes';
import { readConfig } from '../../src/kernel/universe';
import { LIVED_FILES, livedIn } from '../../src/kernel/lived';
import { UNIVERSE_NAME_RE } from '../../src/kernel/paths';
import { checkKernelVersion } from '../../src/kernel/version';
import { cliEffortOf, cliModelOf, CLI_EFFORTS, CLI_MODELS, QueueAiModels } from '../../src/kernel/ai/subscription';
import type { AiModels } from '../../src/kernel/ai/models';
import { internalName } from '../../src/kernel/internalNames';
import { WORLD_THEMES } from '../../src/kernel/themes';
import { CLASSES } from '../../src/mj/classes';
import type { MjNode } from '../../src/kernel/mj';
import { INTERNAL_HEADER, prepareUniverse, SEED_FILE, seedHashes, UniverseChunks, UniverseClient, type UniverseSnapshot } from '../../src/kernel/universes';
import { DeferredModels, deferredTable, runDeferred, StepChunks, StepGate, type DeferredOutcome, type DeferredStorage, type WeeklyUsage } from '../../src/kernel/deferred';
import { terrainRepairSteps } from '../../src/kernel/terrainrepair';
import { libraryRoundSteps } from '../../src/kernel/libraryround';
import { LIBRARY_GENRES, type LibraryGenre } from '../../src/kernel/library';
import { itemRenameSteps } from '../../src/kernel/itemrename';
import { codeSteps } from '../../src/kernel/coderound';
import { GLANCE_EFFORT, GLANCE_MODEL, glanceSteps } from '../../src/kernel/glanceround';
import { beforeTag, currencySteps, REGEN_CLASSES, REGEN_EFFORT, REGEN_MODEL, REGEN_MODES, netRegenSteps, regenerationSteps, regenKind, type RegenMode } from '../../src/kernel/regenerate';
import { serverPath } from '../../server/folders';
import { AnthropicGate, anthropicSettings } from '../../server/anthropicProxy';
import { AnthropicAiModels, ANTHROPIC_MODELS, EFFORTS, isClaude, type Effort } from '../../src/kernel/ai/anthropic';
import { envFiles, envValues } from '../abbonamenti/api';
import fs from 'node:fs';
import { portCards, portSummary } from './porta';
import type { ProgramChecker } from '../../server/programCheck';
import { runGit } from '../../server/git';
import type { FileMap } from '../../src/kernel/types';

export const DEFAULT_PLACES = 25;
export const DEFAULT_CEILING = 10;
/** How long the regeneration waits for whoever serves the queue to beat (the pipeline starts both together, T88). */
export const QUEUE_WAIT_MS = 120_000;

/** What the generation and the regeneration share: the universe, the week, the queue, whoever stops it, where it speaks. */
interface CommonOptions {
  name: string;
  /** The folder of the universes (`universes/`). */
  dir: string;
  /** Written into the progress file when given; otherwise what the file says, or `DEFAULT_CEILING`. */
  tetto?: number;
  /** The subscription's queue as models (tests: a queue served by a fake CLI). Default: the queue on disk, `universes/.queue/`. */
  queue?: AiModels;
  weekly?: () => Promise<WeeklyUsage | undefined>;
  interrupted?: () => boolean;
  log?: (line: string) => void;
  /** The model and the effort of the CLI (T411): one of `CLI_MODELS`, one of `CLI_EFFORTS`. */
  modello?: string;
  sforzo?: string;
  /** The direct route to Anthropic or the queue (T585); undefined: the direct route where the key is. */
  via?: Via;
  /** The .env the direct route reads. */
  envFile?: string;
  /** For the tests: the values of the .env, instead of reading it. */
  envValues?: Record<string, string>;
  /** For the tests: the `fetch` with which the direct route's gate reaches Anthropic. */
  anthropicFetch?: typeof fetch;
}

export type Via = 'diretta' | 'coda';
export const VIAS: readonly Via[] = ['diretta', 'coda'];

/** The names of the .env the direct route reads: never put into `process.env`. */
const DIRECT_VARS = ['ANTHROPIC_API_KEY', 'ANTHROPIC_WORKSPACE_ID', 'ANTHROPIC_TETTO_GIORNALIERO', 'ANTHROPIC_FABLE'] as const;

/** The values of the direct route: the environment first, then the .env files (the first that says each). */
export function directValues(o: Pick<CommonOptions, 'envFile' | 'envValues'>): Record<string, string> {
  if (o.envValues) return o.envValues;
  const out: Record<string, string> = {};
  for (const k of DIRECT_VARS) if (process.env[k]) out[k] = process.env[k]!;
  for (const file of envFiles(o.envFile)) {
    let text: string;
    try {
      text = fs.readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    for (const [k, v] of Object.entries(envValues(text, DIRECT_VARS))) out[k] ??= v;
  }
  return out;
}

/** The route of a run: what it says, else the direct one where the key is. */
export const viaOf = (o: Pick<CommonOptions, 'via' | 'envFile' | 'envValues'>): Via => o.via ?? (directValues(o).ANTHROPIC_API_KEY ? 'diretta' : 'coda');

/** The effort of the direct route from the CLI's words (`--sforzo`): the same names, `extra` as `xhigh`. */
const directEffort = (sforzo?: string): Effort | undefined => (sforzo === 'extra' ? 'xhigh' : (EFFORTS as readonly string[]).includes(sforzo ?? '') ? (sforzo as Effort) : undefined);

/**
 * The direct route of a run (T585, ADR-0291): the gate in this process with the key of the .env (never in `process.env`, never printed), its daily
 * cap and its ledger beside the universes, the models on its `direct()`; the week of the queue becomes the day of the cap.
 */
export function directRoute(o: CommonOptions, cli: { model?: string; effort?: string }): { models: AiModels; weekly: () => Promise<WeeklyUsage | undefined>; said: string; gate: AnthropicGate } | string {
  const values = directValues(o);
  if (!values.ANTHROPIC_API_KEY) return 'la via diretta vuole ANTHROPIC_API_KEY nell’ambiente o nel .env';
  const settings = anthropicSettings(values);
  const gate = new AnthropicGate({ ...settings, ledgerFile: serverPath(o.dir, 'anthropicSpend'), ...(o.anthropicFetch ? { fetchImpl: o.anthropicFetch } : {}) });
  const allowed = Object.keys(ANTHROPIC_MODELS).filter((m) => gate.fable || !ANTHROPIC_MODELS[m].fable);
  if (cli.model && !allowed.includes(cli.model)) return `modello della via diretta: ${allowed.join(', ')}, non ${cli.model}`;
  const effort = directEffort(cli.effort);
  const models = new AnthropicAiModels({ endpoint: 'anthropic:', fetchImpl: gate.direct(), textModel: 'claude-opus-5-5', limits: { text: Infinity }, fable: gate.fable, ...(cli.model ? { only: cli.model } : {}), ...(effort ? { effort } : {}) });
  const weekly = async (): Promise<WeeklyUsage> => ({ usato: gate.dailyCap > 0 ? (100 * gate.spentToday()) / gate.dailyCap : 100, reset: `giorno ${new Date().toISOString().slice(0, 10)}` });
  const said = `via diretta ad Anthropic${settings.workspace ? `, workspace ${settings.workspace}` : ''}: ${cli.model ?? 'ogni chiamata al Claude del suo rango'}, tetto ${gate.dailyCap} $ al giorno (speso oggi ${gate.spentToday().toFixed(2)} $); --tetto è una percentuale di quello`;
  return { models, weekly, said, gate };
}

export interface GenerateOptions extends CommonOptions {
  partita?: 'single' | 'multiplayer';
  theme?: string;
  luoghi?: number;
  modelli?: number;
  brani?: number;
  /** What the library lacks, at most this many steps of its director (T666; default all of it, 0 none). */
  libreria?: number;
  /** The universes of before whose best cards come before the Genesis (T638). */
  porta?: string[];
  voto?: number;
  portaMax?: number;
  /** With `porta`: only the list of the cards, nothing written nor generated. */
  prova?: boolean;
  /** A run of its own, with its own progress (`universes/.generation/<nome>.<giro>.json`, T709). */
  giro?: string;
  /** For the tests: the check of the programs of the cards. */
  checker?: ProgramChecker;
}

export interface RegenerateOptions extends CommonOptions {
  /** What is regenerated: today the models. */
  mode?: RegenMode;
  /** Only these types of the library. */
  tipi?: string[];
  /** The classes sculpted again (`REGEN_CLASSES`). */
  classi?: string[];
  /** At most this many types in this run. */
  modelli?: number;
  /** How long to wait for whoever serves the queue (`QUEUE_WAIT_MS`). */
  queueWait?: number;
  /** Environments the Cartographer writes again (T436). */
  ambienti?: string[];
  /** A run of its own, with its own progress (T436). */
  giro?: string;
  /** The round of the library (T669): the director's steps at most in this run. */
  libreria?: number;
  /** The round of the library, only these genres of its director (T678, `--generi`). */
  generi?: LibraryGenre[];
  /** The code asked again (T854): the modules named, and the words of what a module said it lacked. */
  moduli?: string[];
  mancanze?: string[];
}

/** The name of a run of its own (`--giro`): it goes into a file name beside the universes. */
export const RUN_NAME_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;

/** The subscription's week from the CLI's `/usage`, as the pipeline reads it (no model is called). */
export async function cliWeekly(cmd = 'claude'): Promise<WeeklyUsage | undefined> {
  // @ts-expect-error pipeline.mjs is untyped plain JS
  const { parseUsage } = await import('../pipeline/pipeline.mjs');
  const text = await new Promise<string>((done) =>
    execFile(cmd, ['-p', '/usage'], { encoding: 'utf8', timeout: 120_000, windowsHide: true }, (e, out) => done(e ? '' : String(out))),
  );
  const counters = (parseUsage('claude', text) ?? []) as Array<{ nome: string; finestra: string; residuo: number; reset?: string }>;
  const week = counters.filter((c) => c.finestra === 'settimana').sort((a, b) => a.residuo - b.residuo)[0];
  return week ? { usato: 100 - week.residuo, reset: week.reset } : undefined;
}

const failed = (motivo: string): DeferredOutcome => ({ esito: 'errore', motivo, fatti: [] });

/**
 * The universe opened through the store in this process (the same checks as the server's), for this process only (the lock of the
 * generation, never with a world lit); `work` gets its client; everything is closed after.
 */
async function withUniverse(o: CommonOptions, work: (client: UniverseClient) => Promise<DeferredOutcome>): Promise<DeferredOutcome> {
  if (!UNIVERSE_NAME_RE.test(o.name)) return failed(`nome di universo non valido: ${o.name}`);
  const held = takeGeneration(o.dir, o.name);
  if ('error' in held) return failed(held.error);
  const secret = randomBytes(24).toString('hex');
  const handler = universeHandler(o.dir, { internal: secret });
  const server = http.createServer((req, res) => handler(req, res, () => ((res.statusCode = 404), res.end())));
  let client: UniverseClient | null = null;
  try {
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    // The store knows this process as it knows a world of the server: a token good for this universe only (ADR-0102, ADR-0110).
    client = await UniverseClient.connect(o.name, base, { [INTERNAL_HEADER]: worldToken(secret, o.name) }, { storage: null });
    if (!client) return failed('l’archivio degli universi non risponde');
    return await work(client);
  } catch (e) {
    return failed((e as Error).message);
  } finally {
    client?.close();
    await new Promise((r) => server.close(r));
    held.release();
  }
}

/**
 * A universe as this kernel reads it: an older contract is ported (T307a); one of another contract that no migration reaches does not open as
 * if it were this kernel's (ADR-0136): nothing is spent and nothing is written on it. `before` runs before anything is written (the tag).
 */
async function prepared(o: CommonOptions, client: UniverseClient, snap: UniverseSnapshot, before?: () => Promise<void>): Promise<{ files: Record<string, string> } | DeferredOutcome> {
  const up = prepareUniverse(snap.files ?? {}, bundledFiles);
  const read = readConfig(up.files);
  if (read.error) return failed(`«${o.name}»: universe.json non si legge: ${read.error}`);
  const version = checkKernelVersion(read.config.kernel, undefined, read.config.kernels);
  if (!version.ok) return failed(`«${o.name}» non è di questo kernel: ${version.motivo}`);
  await before?.();
  if (Object.keys(up.changes).length) await client.commit(up.changes, `aggiornamento dal kernel: ${up.updated.slice(0, 6).join(', ') || 'seme'}`, 'kernel');
  return { files: up.files };
}

/** The queue on disk with the model and the effort of the CLI said. */
const diskQueue = (dir: string, cli: { model?: string; effort?: string }) =>
  new QueueAiModels({ provider: 'claude', fetchImpl: diskQueueFetch(serverPath(dir, 'queue')), poll: 1000, timeout: 60 * 60_000, parallel: 2, ...cli });

/** The kernel of a deferred run over its universe: every call to the queue, what a step writes held by the gate until it ends valid. */
async function bootDeferred(files: Record<string, string>, client: UniverseClient, snap: UniverseSnapshot, queue: AiModels) {
  const ai = readConfig(files).config.ai;
  const models = new DeferredModels(deferredTable(ai, 'claude'), { claude: queue });
  const gate = new StepGate(client);
  const kernel = await Kernel.boot({ files, store: memoryStore(), ai: models, chunks: new StepChunks(gate, new UniverseChunks(client)), backend: gate, past: snap.log ?? [] });
  return { kernel, models, gate };
}

/** Opens the universe through the store in this process (the same checks as the server's), generates it, closes everything. */
export async function generateUniverse(o: GenerateOptions): Promise<DeferredOutcome> {
  if (o.prova) return o.porta?.length ? portProof(o) : failed('--prova vale con --porta');
  return withUniverse(o, async (client) => {
    let snap = await client.load();
    if (!snap.exists) {
      await client.create({ ...bundledFiles, [SEED_FILE]: JSON.stringify(seedHashes(bundledFiles), null, 1) + '\n' }, 'nasce dal seme del kernel');
      snap = await client.load();
    }
    const up = await prepared(o, client, snap);
    if ('esito' in up) return up;
    if (o.porta?.length) {
      // The cards of before (T638): one commit of the kernel of models/ only, before the Genesis; after it, nothing, and the run goes on.
      const genesis = hadGenesis(snap, up.files);
      const r = await portCards(o.dir, up.files, genesis, portOptions(o));
      for (const l of portSummary(r)) o.log?.(l);
      // An old universe that does not read, before the Genesis: better to stop now, nothing spent, than to generate without its cards.
      if (r.skipped && !genesis) return failed(`--porta: ${r.skipped}`);
      if (Object.keys(r.changes).length) {
        const head = await client.commit(r.changes, `carte portate prima della Genesi dalla rigenerazione dal seme: ${r.cards.filter((c) => !c.part).map((c) => c.id).join(', ')}`, 'kernel');
        if (!head) return failed('le carte di prima non si scrivono: l’archivio non le prende');
        Object.assign(up.files, r.changes);
        snap = await client.load();
      }
    }
    if (o.giro !== undefined && !RUN_NAME_RE.test(o.giro)) return failed(`nome del giro non valido: ${o.giro}`);
    const progress = progressFile(o.dir, o.name, { tetto: DEFAULT_CEILING }, o.giro);
    if (o.tetto !== undefined) progress.save({ ...progress.load(), tetto: o.tetto });
    const cli = { ...(o.modello ? { model: o.modello } : {}), ...(o.sforzo ? { effort: o.sforzo } : {}) };
    const direct = !o.queue && viaOf(o) === 'diretta' ? directRoute(o, cli) : undefined;
    if (typeof direct === 'string') return failed(direct);
    if (direct) o.log?.(direct.said);
    if (!direct && o.modello && !cliModelOf(o.modello)) return failed(`modello della CLI non ammesso: ${o.modello} (${CLI_MODELS.join(', ')})`);
    const queue = o.queue ?? direct?.models ?? diskQueue(o.dir, { ...(cliModelOf(o.modello) ? { model: o.modello } : {}), ...(cliEffortOf(o.sforzo) ? { effort: o.sforzo } : {}) });
    const { kernel, models, gate } = await bootDeferred(up.files, client, snap, queue);
    // What the boot wrote (an atlas, an update) goes with the first step, or not at all.
    return await runDeferred({
      kernel,
      models,
      gate,
      progress,
      weekly: o.weekly ?? direct?.weekly ?? (() => cliWeekly()),
      theme: o.theme ?? WORLD_THEMES[0].text,
      partita: o.partita ?? 'single',
      luoghi: o.luoghi ?? DEFAULT_PLACES,
      modelli: o.modelli,
      brani: o.brani,
      ...(o.libreria !== undefined ? { libreria: o.libreria } : {}),
      interrupted: o.interrupted,
      log: o.log,
    });
  });
}

/** Whether a universe had its Genesis, or was lived in without one (as `Kernel.needsGenesis` reads it, T818). */
const hadGenesis = (snap: UniverseSnapshot, files: FileMap): boolean => (snap.log ?? []).some((c) => c.message.startsWith('genesi:')) || livedIn(files);

const portOptions = (o: GenerateOptions) => ({ from: o.porta ?? [], ...(o.voto !== undefined ? { voto: o.voto } : {}), ...(o.portaMax !== undefined ? { max: o.portaMax } : {}), ...(o.checker ? { checker: o.checker } : {}), ...(o.log ? { log: o.log } : {}) });

/**
 * The proof of --porta (T638): the cards a generation would bring, each one read and checked, listed; nothing is written, not even the lock of
 * the generation. The universe as it is on the disk, or the seed's if it is not there yet.
 */
async function portProof(o: GenerateOptions): Promise<DeferredOutcome> {
  if (!UNIVERSE_NAME_RE.test(o.name)) return failed(`nome di universo non valido: ${o.name}`);
  const root = path.join(o.dir, o.name);
  const there = await diskUniverse(root);
  const r = await portCards(o.dir, prepareUniverse(there?.files ?? bundledFiles, bundledFiles).files, there?.genesis ?? false, portOptions(o));
  for (const l of portSummary(r, true)) o.log?.(l);
  return { esito: 'finito', motivo: 'prova: nulla è scritto', fatti: [] };
}

/** A universe on the disk as the proof reads it: universe.json and models/ (what the choice reads), and whether its history has the Genesis. */
async function diskUniverse(root: string): Promise<{ files: FileMap; genesis: boolean } | undefined> {
  if (!fs.existsSync(path.join(root, '.git'))) return undefined;
  const files: FileMap = {};
  const conf = await fs.promises.readFile(path.join(root, 'universe.json'), 'utf8').catch(() => undefined);
  if (conf !== undefined) files['universe.json'] = conf;
  for (const e of await fs.promises.readdir(path.join(root, 'models'), { withFileTypes: true }).catch(() => [])) {
    if (e.isFile()) files[`models/${e.name}`] = await fs.promises.readFile(path.join(root, 'models', e.name), 'utf8');
  }
  const lived: FileMap = {};
  for (const rel of LIVED_FILES) {
    const text = await fs.promises.readFile(path.join(root, rel), 'utf8').catch(() => undefined);
    if (text !== undefined) lived[rel] = text;
  }
  const genesis = livedIn(lived) || !!(await runGit(root, ['log', '-1', '--format=%H', '--grep=^genesi:'], { author: ['Kernel', 'kernel@rune.local'] }).catch(() => '')).trim();
  return { files, genesis };
}

/** Whether a process serves the queue on disk now, waiting up to `ms` for its first beat (the pipeline starts it with the command). */
async function queueServed(dir: string, ms: number): Promise<boolean> {
  const until = Date.now() + ms;
  for (;;) {
    if ((await served(serverPath(dir, 'queue'))).includes('claude')) return true;
    if (Date.now() >= until) return false;
    await new Promise((r) => setTimeout(r, Math.min(2000, Math.max(10, until - Date.now()))));
  }
}

/** The seed's environments of today (`universe/` as this kernel ships it): what a universe that kept the seed's of before may take (T411). */
function seedLayouts(): Record<string, { program?: MjNode }> {
  const out: Record<string, { program?: MjNode }> = {};
  for (const [p, text] of Object.entries(bundledFiles)) {
    if (!p.endsWith('manifest.json')) continue;
    try {
      Object.assign(out, JSON.parse(text).layouts ?? {});
    } catch {
      /* a manifest that does not read has no environment to give */
    }
  }
  return out;
}

/**
 * The regeneration of a universe's models (T411, ADR-0216): the universe must exist; before anything is written its head gets the tag of before
 * (once); then the steps of `regenerationSteps` on the queue, with the ceiling, the gate, the progress (its own file) and the stops of the
 * deferred generation.
 */
export async function regenerateUniverse(o: RegenerateOptions): Promise<DeferredOutcome> {
  const mode = o.mode ?? 'modelli';
  if (!REGEN_MODES.includes(mode)) return failed(`si rigenera: ${REGEN_MODES.join(', ')}, non ${String(mode)}`);
  if (mode === 'idrografia') return regenerateHydrography(o);
  return withUniverse(o, async (client) => {
    const snap = await client.load();
    if (!snap.exists) return failed(`«${o.name}» non esiste: si rigenera un universo che c'è (per farne uno: npm run genera -- ${o.name})`);
    // A sentence each (T838): a light model is enough.
    const model = o.modello ?? (mode === 'testi' ? GLANCE_MODEL : REGEN_MODEL);
    const effort = o.sforzo ?? (mode === 'testi' ? GLANCE_EFFORT : REGEN_EFFORT);
    const via = o.queue ? 'coda' : viaOf(o);
    if (via === 'coda' && !cliModelOf(model)) return failed(`modello della CLI non ammesso: ${model} (${CLI_MODELS.join(', ')})`);
    if (!cliEffortOf(effort)) return failed(`sforzo della CLI non ammesso: ${effort} (${CLI_EFFORTS.join(', ')})`);
    const direct = via === 'diretta' ? directRoute(o, { model, effort }) : undefined;
    if (typeof direct === 'string') return failed(direct);
    if (direct) o.log?.(direct.said);
    // Nobody serving the queue: every call would wait an hour and fail; better to say it now (the pipeline starts the queue with the command).
    if (!o.queue && !direct && !(await queueServed(o.dir, o.queueWait ?? QUEUE_WAIT_MS))) return failed('nessuno serve la coda degli abbonamenti (npm run abbonamento)');
    const up = await prepared(o, client, snap, async () => {
      const before = beforeTag(mode);
      const tag = await tagUniverse(path.join(o.dir, o.name), before);
      o.log?.(tag === 'made' ? `lo stato di prima resta nella storia dell'universo: tag ${before}` : tag === 'there' ? `tag ${before}: c'era già, resta dov'era` : `nessun commit da segnare con ${before}`);
    });
    if ('esito' in up) return up;
    if (o.giro !== undefined && !RUN_NAME_RE.test(o.giro)) return failed(`nome del giro non valido: ${o.giro}`);
    const progress: DeferredStorage = progressFile(o.dir, o.name, { tetto: DEFAULT_CEILING }, `${regenKind(mode)}${o.giro ? `-${o.giro}` : ''}`);
    if (o.tetto !== undefined) progress.save({ ...progress.load(), tetto: o.tetto });
    const queue = o.queue ?? direct?.models ?? diskQueue(o.dir, { model, effort });
    const { kernel, models, gate } = await bootDeferred(up.files, client, snap, queue);
    const layouts = seedLayouts();
    return await runDeferred({
      kernel,
      models,
      gate,
      progress,
      weekly: o.weekly ?? direct?.weekly ?? (() => cliWeekly()),
      theme: '',
      luoghi: 0,
      interrupted: o.interrupted,
      log: o.log,
      steps: (k, done) => mode === 'libreria' ? libraryRoundSteps(k, { ...(o.libreria !== undefined ? { max: o.libreria } : {}), ...(o.generi ? { genres: o.generi } : {}), log: o.log }, done) : mode === 'terreno' ? terrainRepairSteps(k, { ...(o.modelli !== undefined ? { max: o.modelli } : {}), log: o.log }, done) : mode === 'oggetti' ? itemRenameSteps(k, { log: o.log }, done) : mode === 'reti' ? netRegenSteps(k, { log: o.log }, done) : mode === 'testi' ? glanceSteps(k, { log: o.log }, done) : mode === 'moneta' ? currencySteps(k, { log: o.log }, done) : mode === 'codice' ? codeSteps(k, { ...(o.moduli ? { modules: o.moduli } : {}), ...(o.mancanze ? { missing: o.mancanze } : {}), log: o.log }, done) : regenerationSteps(k, { ...(o.classi ? { classes: o.classi } : {}), ...(o.tipi ? { only: o.tipi } : {}), ...(o.modelli !== undefined ? { max: o.modelli } : {}), ...(o.ambienti ? { environments: o.ambienti } : {}), model, seedLayouts: layouts, log: o.log }, done),
    });
  });
}

/**
 * The regeneration of the hydrography (T708, ADR-0385): no model, no queue, no week. The universe opened through the store as for every
 * regeneration (the lock of the generation, never with a world lit; a universe of another contract does not open), its tag of before (once),
 * a kernel on its files with its plans read and never written and its maps listed (the land it planned: `Kernel.regenerateHydro` keeps
 * every sheet a place with the mark was laid from, makes the others again and the missing ones under the land planned), one commit of the kernel.
 */
export async function regenerateHydrography(o: RegenerateOptions): Promise<DeferredOutcome> {
  return withUniverse(o, async (client) => {
    const snap = await client.load();
    if (!snap.exists) return failed(`«${o.name}» non esiste: si rigenera un universo che c'è (per farne uno: npm run genera -- ${o.name})`);
    const up = await prepared(o, client, snap, async () => {
      const before = beforeTag('idrografia');
      const tag = await tagUniverse(path.join(o.dir, o.name), before);
      o.log?.(tag === 'made' ? `lo stato di prima resta nella storia dell'universo: tag ${before}` : tag === 'there' ? `tag ${before}: c'era già, resta dov'era` : `nessun commit da segnare con ${before}`);
    });
    if ('esito' in up) return up;
    // The plans are read, never written: nothing of a place changes here (a place the kernel lays to make a sheet is not saved).
    const chunks: ChunkStore = {
      load: async (key) => (await client.getMap(key)) as ChunkRecord | undefined,
      save: async () => undefined,
      clear: async () => undefined,
    };
    const backend: UniverseBackend = { name: o.name, listMaps: () => client.listMaps(), commit: async () => null, checkout: async () => null, reset: async () => undefined };
    const ai = new MockAiModels();
    ai.latency = 0;
    const kernel = await Kernel.boot({ files: up.files, store: memoryStore(), ai, chunks, backend, past: snap.log ?? [] });
    const t0 = Date.now();
    const r = await kernel.regenerateHydro();
    if (r.reason) return failed(`«${o.name}» ${r.reason}: niente da rigenerare`);
    const list = (keys: string[]) => (keys.length ? keys.join(', ') : 'nessuno');
    o.log?.(`fogli tenuti (un luogo col segno vi è posato, o un foglio tenuto ne prende i fiumi): ${list(r.kept)}`);
    o.log?.(`fogli rifatti diversi: ${list(r.remade)}; rifatti uguali: ${list(r.same)}; fatti dove non c'erano: ${list(r.made)} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    const fatti = [...r.remade.map((k) => `rifatto:${k}`), ...r.made.map((k) => `fatto:${k}`)];
    if (!Object.keys(r.changes).length) return { esito: 'finito', motivo: r.same.length ? 'niente cambia: i fogli rifatti sono uguali' : 'niente cambia: ogni foglio scritto ha luoghi posati, e nessuno manca', fatti };
    const said = [r.remade.length ? `rifatti ${r.remade.join(', ')}` : '', r.made.length ? `nuovi ${r.made.join(', ')}` : ''].filter(Boolean).join('; ');
    const head = await client.commit(r.changes, `idrografia rigenerata: ${said || 'i nomi delle acque'}`, 'kernel');
    if (!head) return failed('i fogli non si scrivono: l’archivio non li prende');
    return { esito: 'finito', fatti };
  });
}

const USAGE = [
  'uso: npm run genera -- <universo> [--partita singola|multigiocatore] [--tema <id> | --testo "<testo>"] [--luoghi <n>] [--modelli <n>] [--brani <n>] [--libreria <n>] [--giro <nome>] [--tetto <%>] [--modello <id>] [--sforzo <livello>] [--via diretta|coda] [--env <file>] [--universi <cartella>] [--porta <universo>[,<universo>…] [--voto <n>] [--porta-max <n>] [--prova]]',
  '     npm run genera -- <universo> --rigenera libreria [--libreria <n>] [--generi <genere,…>] [--giro <nome>] [--tetto <%>] [--modello <id>] [--sforzo <livello>] [--via diretta|coda] [--env <file>] [--universi <cartella>]',
  '     npm run genera -- <universo> --rigenera oggetti [--tetto <%>] [--modello <id>] [--sforzo <livello>] [--via diretta|coda] [--env <file>] [--universi <cartella>]',
  '     npm run genera -- <universo> --rigenera terreno [--modelli <n>] [--tetto <%>] [--via diretta|coda] [--env <file>] [--universi <cartella>]',
  '     npm run genera -- <universo> --rigenera idrografia [--universi <cartella>]',
  '     npm run genera -- <universo> --rigenera reti [--tetto <%>] [--modello <id>] [--sforzo <livello>] [--via diretta|coda] [--env <file>] [--universi <cartella>]',
  '     npm run genera -- <universo> --rigenera testi [--tetto <%>] [--modello <id>] [--sforzo <livello>] [--via diretta|coda] [--env <file>] [--universi <cartella>]',
  '     npm run genera -- <universo> --rigenera moneta [--tetto <%>] [--modello <id>] [--sforzo <livello>] [--via diretta|coda] [--env <file>] [--universi <cartella>]',
  '     npm run genera -- <universo> --rigenera codice [--mancanze <parola,…>] [--moduli <id,…>] [--giro <nome>] [--tetto <%>] [--modello <id>] [--sforzo <livello>] [--via diretta|coda] [--env <file>] [--universi <cartella>]',
  '     npm run genera -- <universo> --rigenera modelli [--tipi <id,…>] [--classi <classe,…>] [--modelli <n>] [--tetto <%>] [--modello <id>] [--sforzo <livello>] [--ambienti <id,…>] [--giro <nome>] [--via diretta|coda] [--env <file>] [--universi <cartella>]',
].join('\n');

/** The words of the command: a generation's options or a regeneration's (`--rigenera`), or why not. */
export function parseArgs(argv: string[], cwd = process.cwd()): ({ rigenera?: undefined } & GenerateOptions) | ({ rigenera: RegenMode } & RegenerateOptions) | string {
  const [name, ...words] = argv.filter((a) => a !== '--');
  if (!name || name.startsWith('-')) return USAGE;
  // The only option without a value (T638).
  const prova = words.includes('--prova');
  const rest = words.filter((a) => a !== '--prova');
  const pairs: Array<[string, string]> = [];
  for (let i = 0; i < rest.length; i += 2) {
    const [k, v] = [rest[i], rest[i + 1]];
    if (v === undefined) return `manca il valore di ${k}`;
    pairs.push([k, v]);
  }
  const dir = path.resolve(cwd, 'universes');
  const common = (o: CommonOptions, k: string, v: string): string | undefined | true => {
    if (k === '--tetto') {
      o.tetto = Number(v);
      if (!Number.isFinite(o.tetto) || o.tetto < 0 || o.tetto > 100) return 'tetto: una percentuale della settimana, da 0 a 100';
    } else if (k === '--universi') o.dir = path.resolve(v);
    else if (k === '--via') {
      if (!(VIAS as readonly string[]).includes(v)) return `via: ${VIAS.join(' o ')}, non ${v}`;
      o.via = v as Via;
    } else if (k === '--env') o.envFile = path.resolve(v);
    else if (k === '--modello') {
      // The direct route takes Claude's ids of its list (T585), the queue the CLI's: which one, the command sees when it starts.
      if (!cliModelOf(v) && !isClaude(v)) return `modello: ${[...new Set([...CLI_MODELS, ...Object.keys(ANTHROPIC_MODELS)])].join(', ')}, non ${v}`;
      o.modello = v;
    } else if (k === '--sforzo') {
      if (!cliEffortOf(v)) return `sforzo della CLI: ${CLI_EFFORTS.join(', ')}, non ${v}`;
      o.sforzo = v;
    } else return true;
    return undefined;
  };
  const mode = pairs.find(([k]) => k === '--rigenera')?.[1];
  if (mode !== undefined) {
    if (!REGEN_MODES.includes(mode as RegenMode)) return `rigenera: ${REGEN_MODES.join(', ')}, non ${mode}`;
    if (prova) return '--prova vale con --porta, non con --rigenera';
    const o: { rigenera: RegenMode } & RegenerateOptions = { rigenera: mode as RegenMode, mode: mode as RegenMode, name, dir };
    for (const [k, v] of pairs) {
      if (k === '--rigenera') continue;
      // The hydrography calls no model: only where the universes are.
      if (mode === 'idrografia' && k !== '--universi') return `opzione sconosciuta con --rigenera idrografia: ${k} (solo --universi: non chiama modelli)`;
      const c = common(o, k, v);
      if (typeof c === 'string') return c;
      if (c === undefined) continue;
      if (k === '--tipi') o.tipi = v.split(',').map((s) => s.trim()).filter(Boolean);
      else if (k === '--classi') {
        const cls = v.split(',').map((s) => s.trim()).filter(Boolean);
        const unknown = cls.filter((c) => !CLASSES.some((x) => x.id === c));
        if (unknown.length || !cls.length) return `classi: tra ${CLASSES.map((c) => c.id).join(', ')} (predefinite ${REGEN_CLASSES.join(', ')}), non ${unknown.join(', ') || v}`;
        o.classi = cls;
      } else if (k === '--modelli') {
        const n = Number(v);
        if (!Number.isInteger(n) || n < 0) return 'modelli: un numero intero, 0 o più';
        o.modelli = n;
      } else if (k === '--ambienti') {
        const ids = v.split(',').map((s) => s.trim()).filter(Boolean);
        if (!ids.length) return 'ambienti: uno o più id, separati da virgole';
        o.ambienti = ids;
      } else if (k === '--giro') {
        if (!RUN_NAME_RE.test(v)) return `giro: lettere minuscole, cifre e trattini, non ${v}`;
        o.giro = v;
      } else if ((k === '--moduli' || k === '--mancanze') && mode === 'codice') {
        const said = v.split(',').map((s) => s.trim()).filter(Boolean);
        if (!said.length) return `${k.slice(2)}: uno o più, separati da virgole`;
        o[k === '--moduli' ? 'moduli' : 'mancanze'] = said;
      } else if (k === '--libreria' && mode === 'libreria') {
        const n = Number(v);
        if (!Number.isInteger(n) || n < 0) return 'libreria: un numero intero, 0 o più';
        o.libreria = n;
      } else if (k === '--generi' && mode === 'libreria') {
        const ids = v.split(',').map((x) => x.trim()).filter(Boolean);
        const bad = ids.find((x) => !(LIBRARY_GENRES as readonly string[]).includes(x) || x === 'session');
        if (!ids.length || bad !== undefined) return `generi: uno o più fra ${LIBRARY_GENRES.filter((g) => g !== 'session').join(', ')}, separati da virgole${bad ? `, non ${bad}` : ''}`;
        o.generi = ids as LibraryGenre[];
      } else return `opzione sconosciuta con --rigenera: ${k}`;
    }
    if (mode === 'codice' && !o.moduli && !o.mancanze) return 'codice: di chi? --mancanze <parola,…> (ciò che il modulo diceva di non avere) o --moduli <id,…>';
    return o;
  }
  const o: GenerateOptions = { name, dir };
  for (const [k, v] of pairs) {
    const c = common(o, k, v);
    if (typeof c === 'string') return c;
    if (c === undefined) continue;
    if (k === '--partita') {
      // The words of the command stay the author's (singola, multigiocatore); the English ones are taken too.
      const game = internalName('partita', v);
      if (game !== 'single' && game !== 'multiplayer') return `partita: singola o multigiocatore, non ${v}`;
      o.partita = game;
    } else if (k === '--tema') {
      const t = WORLD_THEMES.find((x) => x.id === v);
      if (!t) return `tema sconosciuto: ${v} (${WORLD_THEMES.map((x) => x.id).join(', ')})`;
      o.theme = t.text;
    } else if (k === '--testo') o.theme = v;
    else if (k === '--luoghi') {
      o.luoghi = Number(v);
      if (!Number.isInteger(o.luoghi) || o.luoghi < 1 || o.luoghi > 400) return 'luoghi: da 1 a 400';
    } else if (k === '--modelli' || k === '--brani' || k === '--libreria') {
      const n = Number(v);
      if (!Number.isInteger(n) || n < 0) return `${k.slice(2)}: un numero intero, 0 o più`;
      o[k === '--modelli' ? 'modelli' : k === '--brani' ? 'brani' : 'libreria'] = n;
    } else if (k === '--giro') {
      if (!RUN_NAME_RE.test(v)) return `giro: lettere minuscole, cifre e trattini, non ${v}`;
      o.giro = v;
    } else if (k === '--porta') {
      const from = v.split(',').map((s) => s.trim()).filter(Boolean);
      const bad = from.find((u) => !UNIVERSE_NAME_RE.test(u) || u === name);
      if (!from.length || bad !== undefined) return `porta: uno o più universi di prima, separati da virgole, non ${bad ?? v}`;
      o.porta = [...new Set(from)];
    } else if (k === '--voto') {
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0 || n > 10) return 'voto: il voto dell’Artista, da 0 a 10';
      o.voto = n;
    } else if (k === '--porta-max') {
      const n = Number(v);
      if (!Number.isInteger(n) || n < 0) return 'porta-max: un numero intero, 0 o più';
      o.portaMax = n;
    } else return `opzione sconosciuta: ${k}`;
  }
  if (!o.porta && (o.voto !== undefined || o.portaMax !== undefined || prova)) return '--voto, --porta-max e --prova valgono con --porta';
  if (prova) o.prova = true;
  return o;
}

/** Appends a UTC ISO timestamp without milliseconds at the end of each non-empty line, leaving leading tokens intact (T814). */
export function stampLogLine(line: string, at: Date = new Date()): string {
  const ts = at.toISOString().replace(/\.\d{3}Z$/, 'Z');
  return String(line)
    .split('\n')
    .map((l) => (l ? `${l} [${ts}]` : l))
    .join('\n');
}

async function main(): Promise<void> {
  const o = parseArgs(process.argv.slice(2));
  if (typeof o === 'string') {
    console.error(o);
    process.exit(2);
  }
  if (process.env.NODE_ENV === 'production') {
    console.error('la generazione differita è un comando locale: mai sul server di produzione');
    process.exit(2);
  }
  let stop = false;
  process.on('SIGINT', () => {
    if (stop) process.exit(130);
    stop = true;
    console.error('\nfermo dopo il passo in corso (di nuovo Ctrl+C per uscire subito: il passo non si scrive)');
  });
  const common = { interrupted: () => stop, log: (l: string) => console.log(stampLogLine(l)) };
  const out = o.rigenera ? await regenerateUniverse({ ...o, ...common }) : await generateUniverse({ ...o, ...common });
  console.log(stampLogLine(`${out.esito}${out.motivo ? `: ${out.motivo}` : ''} — ${out.fatti.length} passi in questa esecuzione`));
  process.exit(out.esito === 'errore' ? 1 : 0);
}

if (process.argv[1] && /genera\.ts$/.test(process.argv[1])) void main();
