// The bench of the Engineer in turns (T787, docs/design/confine-kernel-universo.md §§ 7.2-7.3): the ten requests of `lab/banco/ingegnere/richieste.ts`
// on the levels of the lobby (`ENGINEER_MODELS`), each in a single call as today (`singola`: `singleCall`), in the same call told which items the world
// has (`contesto`: today the Engineer hears only of what one wears, and a mechanic that is paid in coins guesses their id), and in a loop of turns
// (`ciclo`: `engineerLoop`), and in two calls, the second with what the kernel saw of the first (`revisione`: `revisedCall`), and in a single call told of the
// items and of what the reference of the API leaves out (`avvertita`: `TRAPS`), and in the loop told the same (`ciclo-avvertito`)
// and mended (`ciclo-corretto`: a probe never enters, the last turn is announced by the money too). For each: whether it enters, how its cases go, how it holds in a whole world (`prove.ts`), how good it is to a blind judge
// (`giudice.ts`), turns, tokens, dollars.
//
//   npx vite-node lab/scripts/banco-ingegnere.ts -- --locale                       # a scripted Engineer: nothing spent, the prototype proved
//   npx vite-node lab/scripts/banco-ingegnere.ts -- --righe oltre,max-claude [--richieste mercato,legge] [--bracci singola,ciclo,contesto,revisione,avvertita,ciclo-avvertito,ciclo-corretto] [--paralleli 3]
//   npx vite-node lab/scripts/banco-ingegnere.ts -- --prove [--righe …] [--parte 0/4] # the trial of what entered: no call
//   npx vite-node lab/scripts/banco-ingegnere.ts -- --giudizio claude-opus-5-6 [--righe …] [--bracci …] [--gruppo <nome>]
//   … --giudizio <modello> --gruppo livelli --incrocio standard-claude:ciclo-corretto,strong-claude:avvertita   # ways of more than one row, seen together
//   npx vite-node lab/scripts/banco-ingegnere.ts -- --rapporto [--tutte] [--scrivi [--esiti <file>]]  # the tables of the README, and lab/banco/ingegnere/esiti.json
//   … [--tetto 5] [--env <cartella col .env>] [--sforzo low] [--out <cartella>] [--fredda]   # --fredda: every request of Claude on a cold cache
//
// Google's models are paid with their own key (from the `.env` of the main checkout, never printed) and the brake stops before `--tetto` dollars
// in all, counted in lab/out/ingegnere/spesa.json over every launch; Claude's go to the subscription through the isolated CLI, and their
// dollars are what the API would ask. A run already on the disk is not made again: the bench goes on from where it was.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { Council } from '../../src/kernel/agents/council';
import { EngineerRequest } from '../../src/kernel/agents/engineer';
import type { CaseScene } from '../../src/kernel/agents/mechanics';
import type { AiModels } from '../../src/kernel/ai/models';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { callCost, type CallRecord } from '../../src/kernel/ai/usage';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { KERNEL_VERSION } from '../../src/kernel/version';
import { BenchModels, Brake, LocalEngineer } from '../banco/ingegnere/modelli';
import { judge, type Candidate, type GroupVerdict } from '../banco/ingegnere/giudice';
import { bareTick, TRIAL_SAYS, trialText, tryInWorld, type TrialModule, type WorldTrial } from '../banco/ingegnere/prove';
import { HELD_OUT, REQUESTS, requestOf, type BenchRequest } from '../banco/ingegnere/richieste';
import { readKey } from './gemini';
import { engineerLoop, revisedCall, runCases, singleCall, type CaseRun, type Checked } from './ingegnere-ciclo';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string) => argv.includes(`--${n}`);
const opt = (n: string) => (flag(n) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
const list = (n: string) => opt(n)?.split(',').filter(Boolean);

export interface Row {
  id: string;
  level: string;
  model: string;
  turns: number;
  /** The most a request may cost: `ENGINEER_CEILING` of the level, and for the rows the lobby has not, a number of the same kind. */
  ceiling: number;
}

/** The levels of the lobby (T777) with their two models, and one above them. */
export const ROWS: readonly Row[] = [
  { id: 'oltre', level: 'oltre max', model: 'claude-fable-5-2', turns: 8, ceiling: 1.5 },
  { id: 'max-claude', level: 'max', model: 'claude-opus-5-6', turns: 8, ceiling: 0.6 },
  { id: 'max-google', level: 'max', model: 'gemini-4-argon', turns: 8, ceiling: 0.6 },
  { id: 'strong-claude', level: 'strong', model: 'claude-sonnet-5-5', turns: 6, ceiling: 0.25 },
  { id: 'strong-google', level: 'strong', model: 'gemini-3.8-flash', turns: 6, ceiling: 0.25 },
  { id: 'standard-claude', level: 'standard', model: 'claude-haiku-5-5', turns: 6, ceiling: 0.1 },
  { id: 'standard-google', level: 'standard', model: 'gemini-3.1-flash-lite', turns: 6, ceiling: 0.1 },
];

export type Arm = 'prima' | 'singola' | 'ciclo' | 'contesto' | 'revisione' | 'avvertita' | 'ciclo-avvertito' | 'ciclo-corretto' | 'gioco' | 'gioco-turni';
// `gioco` and `gioco-turni` (T788): the request as the game makes it since the bundles, through `Kernel.forgeMechanic` itself, in one call (and
// one more with the kernel's reasons) or in turns; a mechanic may come with its things, its tools and its pack, and the kernel tries it by itself.
const ARMS: readonly Arm[] = ['prima', 'singola', 'ciclo', 'contesto', 'revisione', 'avvertita', 'ciclo-avvertito', 'ciclo-corretto', 'gioco', 'gioco-turni'];
const isLoop = (arm: Arm): boolean => arm.startsWith('ciclo') || arm === 'gioco-turni';
const isGame = (arm: Arm): boolean => arm.startsWith('gioco');

export interface RunFile {
  row: string;
  level: string;
  model: string;
  request: string;
  arm: Arm;
  kernel: string;
  effort: string;
  when: string;
  seconds: number;
  usd: number;
  calls: Array<{ prompt: number; cached: number; written?: number; output: number; thoughts: number; usd: number; failed?: string }>;
  /** But for `ciclo`: whether the first answer entered by itself, and the reasons of the first when it did not (`revisione`: what the kernel saw). */
  first?: { entered: boolean; feedback: string };
  /** `ciclo`: how it ended and what each turn did. */
  how?: string;
  stopped?: string;
  turns?: Array<{ plan: string; calls: string[]; wrote: string[]; gave: string }>;
  error?: string;
  /** What entered the universe: nothing if it did not. */
  module?: TrialModule;
  cases?: CaseRun[];
}

const OUT = path.resolve(opt('out') ?? 'lab/out/ingegnere');
/** One ledger for every launch, whatever folder its runs go to. */
const LEDGER = path.resolve('lab/out/ingegnere/spesa.json');
const runPath = (row: string, request: string, arm: Arm) => path.join(OUT, 'corse', row, `${request}-${arm}.json`);
const trialPath = (row: string, request: string, arm: Arm) => path.join(OUT, 'prove', row, `${request}-${arm}.json`);
const judgePath = (judgeModel: string, row: string, request: string) => path.join(OUT, 'giudizi', judgeModel, row, `${request}.json`);
const readJson = <T>(file: string): T | undefined => (fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as T) : undefined);
const writeJson = (file: string, v: unknown) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(v, null, 1) + '\n');
};

/** The folder of the `.env`: the one given, else the main checkout's (a worktree has none of its own). */
function envRoot(): string {
  const given = opt('env');
  if (given) return given;
  if (fs.existsSync('.env')) return process.cwd();
  return path.resolve(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim(), '..');
}

const rows = (list('righe') ?? ROWS.map((r) => r.id)).map((id) => {
  const r = ROWS.find((x) => x.id === id);
  if (!r) throw new Error(`riga sconosciuta «${id}»: ${ROWS.map((x) => x.id).join(', ')}`);
  return r;
});
const requests = (list('richieste') ?? (flag('tutte') ? [...REQUESTS, ...HELD_OUT] : REQUESTS).map((r) => r.id)).map(requestOf);
const arms = (list('bracci') ?? [...ARMS]) as Arm[];
const effort = (opt('sforzo') ?? 'low') as 'low' | 'medium' | 'high';

/** The seed's world, on the local models: only its files, its validator and its bench are used; the Engineer is asked through a Council of the bench. */
async function world(): Promise<Kernel> {
  const ai = new MockAiModels();
  ai.corruptRate = 0;
  return Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai });
}

function sceneOf(k: Kernel): CaseScene {
  return {
    terrains: Object.entries(k.palette).filter(([c]) => c !== '?').slice(0, 24).map(([c, t]) => `${c} ${t.name}`),
    things: [...k.modules.values()].filter((m) => m.manifest.kind === 'entity').slice(0, 24).map((m) => m.manifest.id),
  };
}

/**
 * What `Kernel.forgeMechanic` tells the Engineer of the world: `prima` is before T805 (wearables only, no placeables); `singola` and the rest
 * pass `k.engineerContext(request).text` (all world items with exact ids + placeable modules within the ceiling) beside the case scene.
 */
function contextOf(k: Kernel, arm: Arm, request: string): { items: string[]; mechanics: string[]; worldContext?: string; scene: CaseScene } {
  const mechanics = k.uiPanels().map((p) => p.panel.title);
  const scene = sceneOf(k);
  const items = [...k.content.items.values()]
    .filter((d) => d.equippable || d.slot || ['weapon', 'clothing'].includes(d.category))
    .map((d) => `${d.name}${d.slot ? ` [${d.slot}]` : ` (${d.category})`}${d.bonus ? ` ${JSON.stringify(d.bonus)}` : ''}`);
  if (arm === 'prima') return { items, mechanics, scene };
  return { items, mechanics, worldContext: k.engineerContext(request).text, scene };
}

/** Strips the traps section added by T805 from `system`, so `prima` measures the pre-T805 call on the same kernel. */
const withoutTraps = (models: AiModels): AiModels => ({
  name: models.name,
  usage: models.usage,
  limits: models.limits,
  text: (call) => models.text({ ...call, system: call.system.replace(/\n### What has tripped who wrote before you[\s\S]*?(?=\n## |\n# |$)/, '') }),
});

const moduleOf = (c: Checked): TrialModule => ({ manifest: c.manifest, logic: c.logic, ...(c.draft.components ? { components: c.draft.components } : {}) });

/**
 * A request as the game makes it (T788): a world of its own, the seed's, whose only model is the row's, and `Kernel.forgeMechanic` with the
 * way said. No other task is ever asked of a model here: the world is never ticked, and a call for anything else is refused before it leaves.
 */
async function gameRun(models: AiModels, row: Row, request: BenchRequest, arm: Arm): Promise<RunFile> {
  const t0 = Date.now();
  const records: CallRecord[] = [];
  const only: AiModels = {
    name: models.name,
    usage: models.usage,
    limits: models.limits,
    text: (call) => {
      if (call.task !== 'mechanic.design') throw new Error(`il banco chiama solo l'Ingegnere, non «${call.task}»`);
      return models.text({ ...call, model: call.model ?? row.model, thinking: call.thinking ?? effort, onRecord: (r) => (records.push(r), call.onRecord?.(r)) });
    },
  };
  const k = await Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai: only });
  const run: RunFile = { row: row.id, level: row.level, model: row.model, request: request.id, arm, kernel: KERNEL_VERSION, effort, when: new Date().toISOString(), seconds: 0, usd: 0, calls: [] };
  const r = await k.forgeMechanic(request.text, undefined, arm === 'gioco' ? 'single' : { turns: row.turns, ceiling: row.ceiling });
  run.seconds = Math.round((Date.now() - t0) / 1000);
  run.calls = records.map((c) => ({ prompt: c.prompt, cached: c.cached, ...(c.written ? { written: c.written } : {}), output: c.output, thoughts: c.thoughts, usd: callCost(c) ?? 0, ...(c.failed ? { failed: c.failed } : {}) }));
  run.usd = run.calls.reduce((n, c) => n + c.usd, 0);
  if (arm === 'gioco') run.first = { entered: r.ok && r.report?.calls === 1, feedback: r.ok ? '' : r.summary };
  else {
    run.how = r.report?.how ?? 'nothing';
    if (r.report?.stopped) run.stopped = r.report.stopped;
    // What each turn did, as the feed of the Council said it.
    run.turns = k.council.feed.filter((e) => e.from === 'engineer' && /^turno \d+ di/.test(e.text)).map((e) => ({ plan: e.text, calls: (/: ([a-z, ]+?)(?: \(| — |$)/.exec(e.text)?.[1] ?? '').split(', ').filter(Boolean), wrote: [], gave: '' }));
  }
  if (!r.ok) {
    run.error = r.summary;
    return run;
  }
  const manifest = JSON.parse(k.files[`modules/${r.id}/manifest.json`]);
  const extra: Record<string, string> = {};
  for (const m of k.bundles().find((b) => b.id === r.bundle)?.modules ?? []) if (m !== r.id) for (const p of Object.keys(k.files)) if (p.startsWith(`modules/${m}/`)) extra[p] = k.files[p];
  run.module = { manifest, logic: k.files[`modules/${r.id}/logic.lua`], ...(r.report?.components ? { components: r.report.components } : {}), ...(Object.keys(extra).length ? { extra } : {}) };
  run.cases = r.report?.runs ?? [];
  k.sandbox.close();
  return run;
}

async function oneRun(k: Kernel, models: AiModels, row: Row, request: BenchRequest, arm: Arm): Promise<RunFile> {
  if (isGame(arm)) return gameRun(models, row, request, arm);
  const t0 = Date.now();
  const council = new Council(arm === 'prima' ? withoutTraps(models) : models, () => k.council.world());
  const records: CallRecord[] = [];
  const engineer = new EngineerRequest(row.model, row.ceiling);
  // What every call cost, beside the count of the ceiling.
  const call = engineer.call.bind(engineer);
  engineer.call = () => {
    const c = call();
    return c.onRecord ? { ...c, onRecord: (r) => (records.push(r), c.onRecord!(r)) } : c;
  };
  const ctx = contextOf(k, arm, request.text);
  const run: RunFile = { row: row.id, level: row.level, model: row.model, request: request.id, arm, kernel: KERNEL_VERSION, effort, when: new Date().toISOString(), seconds: 0, usd: 0, calls: [] };
  let taken: Checked | undefined;
  if (arm === 'revisione') {
    const r = await revisedCall(council, k, request.text, { engineer, ctx, thinking: effort, trial: async (c) => `${TRIAL_SAYS}\n${trialText(await tryInWorld(moduleOf(c)))}` });
    taken = r.taken;
    run.first = { entered: !!r.first && !r.first.errors.length, feedback: r.saw };
    if (r.error) run.error = r.error;
  } else if (!isLoop(arm)) {
    const r = await singleCall(council, k, request.text, { engineer, ctx, thinking: effort });
    taken = r.taken;
    run.first = { entered: !!r.taken && r.attempts.length === 1, feedback: r.attempts[0]?.feedback ?? '' };
    const error = r.attempts.find((a) => a.error)?.error;
    if (error) run.error = error;
  } else {
    const r = await engineerLoop(council, k, request.text, { engineer, ctx, turns: row.turns, thinking: effort, ...(arm === 'ciclo-corretto' ? { mended: true } : {}) });
    taken = r.taken;
    run.how = r.how;
    if (r.stopped) run.stopped = r.stopped;
    if (r.error) run.error = r.error;
    run.turns = r.turns.map((t) => ({ plan: t.plan, calls: t.calls.map((c) => `${c.tool}${c.argument && c.tool !== 'bench' ? ` ${c.argument}` : c.argument ? ' +caso' : ''}`), wrote: t.wrote, gave: t.gave }));
  }
  run.seconds = Math.round((Date.now() - t0) / 1000);
  run.calls = records.map((r) => ({ prompt: r.prompt, cached: r.cached, ...(r.written ? { written: r.written } : {}), output: r.output, thoughts: r.thoughts, usd: callCost(r) ?? 0, ...(r.failed ? { failed: r.failed } : {}) }));
  run.usd = run.calls.reduce((n, c) => n + c.usd, 0);
  if (taken) {
    run.module = moduleOf(taken);
    run.cases = (await runCases(k, taken)).runs;
  }
  return run;
}

/** Runs `jobs` a few at a time; a job that says `stop` ends its own row, never the others'. */
async function pool<T>(jobs: T[], width: number, work: (job: T) => Promise<void>): Promise<void> {
  const left = [...jobs];
  await Promise.all(Array.from({ length: Math.min(width, jobs.length) }, async () => {
    for (let job = left.shift(); job !== undefined; job = left.shift()) await work(job);
  }));
}

async function bench(): Promise<void> {
  const local = flag('locale');
  const brake = new Brake(Number(opt('tetto') ?? 5), local ? undefined : LEDGER);
  const models: AiModels = local ? new LocalEngineer() : new BenchModels({ brake, effort, parallel: Number(opt('paralleli') ?? 3), ...(flag('fredda') ? { cold: new Date().toISOString() } : {}), googleKey: rows.some((r) => !r.model.startsWith('claude-')) ? readKey(envRoot()) : undefined });
  const k = await world();
  const jobs = rows.flatMap((row) => requests.flatMap((request) => arms.map((arm) => ({ row, request, arm }))));
  const stopped = new Set<string>();
  await pool(jobs, Number(opt('paralleli') ?? 3), async ({ row, request, arm }) => {
    const file = runPath(local ? 'locale' : row.id, request.id, arm);
    if (!local && fs.existsSync(file)) return;
    if (stopped.has(row.id)) return;
    const run = await oneRun(k, models, row, request, arm);
    const over = models instanceof BenchModels && models.over.has(row.model);
    // Cut by the subscription's limit or by the brake: not a result. What was there before stays, the row stops.
    if (over || (run.error && /(?:^|[:(] ?)freno:/.test(run.error))) {
      stopped.add(row.id);
      console.log(`${row.id}: fermata a ${request.id}/${arm}: ${over ? (models as BenchModels).over.get(row.model)!.message : run.error}`);
      writeJson(file.replace(/\.json$/, '.interrotta.json'), run);
      return;
    }
    writeJson(file, run);
    console.log(
      `${row.id} ${request.id}/${arm}: ${run.module ? 'entra' : 'NON entra'}${run.first && !run.first.entered && run.module ? ' (alla seconda)' : ''}${run.how ? ` (${run.how}, ${run.turns!.length} turni)` : ''}, casi ${run.cases?.filter((c) => c.ok).length ?? 0}/${run.cases?.length ?? 0}, ${run.calls.length} chiamate, ${run.usd.toFixed(3)} $, ${run.seconds} s${run.error ? ` — ${run.error}` : ''}`,
    );
  });
  console.log(`spesa vera (Google) in tutto: ${brake.spent.toFixed(3)} $ di ${brake.ceiling} $`);
}

async function trials(): Promise<void> {
  const [part, parts] = (opt('parte') ?? '0/1').split('/').map(Number);
  const jobs = rows.flatMap((row) => requests.flatMap((request) => arms.map((arm) => ({ row, request, arm })))).filter((_, i) => i % parts === part);
  const without = await bareTick();
  for (const { row, request, arm } of jobs) {
    const run = readJson<RunFile>(runPath(row.id, request.id, arm));
    const file = trialPath(row.id, request.id, arm);
    if (!run?.module || (fs.existsSync(file) && !flag('rifai'))) continue;
    const t = await tryInWorld(run.module);
    t.tickMs.without = without;
    writeJson(file, t);
    console.log(`${row.id} ${request.id}/${arm}: guasti ${t.faults.alone.length}+${t.faults.reopened.length}+${t.faults.many.length}, cambiati ${t.changed.length}, dimenticati ${t.forgotten.length}, vuoti ${t.blank.length}, tick ${t.tickMs.with}/${t.tickMs.without} ms${t.error ? ` — ${t.error}` : ''}`);
  }
}

interface JudgeFile extends GroupVerdict {
  judge: string;
  usd: number;
}

async function judging(model: string): Promise<void> {
  const brake = new Brake(Number(opt('tetto') ?? 5), LEDGER);
  let usd = 0;
  const models = new BenchModels({ brake, effort: 'medium', parallel: Number(opt('paralleli') ?? 3), googleKey: model.startsWith('claude-') ? undefined : readKey(envRoot()) });
  const group = opt('gruppo');
  const place = group ? `${model}+${group}` : model;
  const candidate = (row: string, request: string, arm: Arm): Candidate | undefined => {
    const run = readJson<RunFile>(runPath(row, request, arm));
    return run?.module ? { module: run.module, cases: run.cases ?? [], trial: readJson<WorldTrial>(trialPath(row, request, arm)) } : undefined;
  };
  // The ways of a row together, or (`--incrocio`) ways of more rows, each `<row>:<way>`.
  const across = list('incrocio')?.map((x) => x.split(':') as [string, Arm]);
  const jobs = (across ? [{ id: 'incrocio' }] : rows).flatMap((row) => requests.map((request) => ({ row, request })));
  await pool(jobs, Number(opt('paralleli') ?? 3), async ({ row, request }) => {
    const file = judgePath(place, row.id, request.id);
    const ways: Array<[string, string, Arm]> = across ? across.map(([r, a]) => [`${r}:${a}`, r, a]) : arms.map((a) => [a, row.id, a]);
    // A group is judged once its runs are there, entered or not (`--bracci`: which ways the row has).
    if (fs.existsSync(file) || !ways.every(([, r, a]) => fs.existsSync(runPath(r, request.id, a)))) return;
    const shown = Object.fromEntries(ways.flatMap(([name, r, a]) => { const c = candidate(r, request.id, a); return c ? [[name, c]] : []; }));
    if (!Object.keys(shown).length) return;
    let cost = 0;
    const counted: AiModels = { name: models.name, usage: models.usage, limits: models.limits, text: (call) => models.text({ ...call, onRecord: (r) => void (cost += callCost(r) ?? 0) }) };
    try {
      const v = await judge(counted, model, request, shown, `${place}|${row.id}|${request.id}`);
      writeJson(file, { judge: place, ...v, usd: cost } satisfies JudgeFile);
      console.log(`${row.id} ${request.id}: ${ways.map(([a]) => `${a} ${v.verdicts[a]?.overall ?? '—'}`).join(', ')} (${v.ranking.join(' > ')})`);
    } catch (e) {
      console.log(`${row.id} ${request.id}: nessun giudizio — ${(e as Error).message}`);
    }
    usd += cost;
  });
  console.log(`spesa vera (Google) in tutto: ${brake.spent.toFixed(3)} $ di ${brake.ceiling} $; questo giro al listino ${usd.toFixed(2)} $`);
}

// ------------------------------------------------------------------------------------------------ the report

const mean = (xs: number[]): number | undefined => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : undefined);
const f1 = (x: number | undefined, d = 1) => (x === undefined ? '—' : x.toFixed(d).replace('.', ','));

export interface Entry {
  row: string;
  level: string;
  model: string;
  request: string;
  arm: Arm;
  entered: boolean;
  firstEntered?: boolean;
  how?: string;
  turns?: number;
  calls: number;
  cases: [number, number];
  usd: number;
  /** Of a single call: the first answer alone. */
  firstUsd?: number;
  seconds: number;
  prompt: number;
  cached: number;
  output: number;
  faults?: number;
  changed?: number;
  forgotten?: number;
  blank?: number;
  tickMs?: number;
  /** Why the trial in the world ended before its end (it stood still). */
  error?: string;
  judges: Record<string, { overall: number; correct: number; world: number; needs: number }>;
}

function entries(): Entry[] {
  const out: Entry[] = [];
  const judges = fs.existsSync(path.join(OUT, 'giudizi')) ? fs.readdirSync(path.join(OUT, 'giudizi')) : [];
  for (const row of rows)
    for (const request of requests)
      for (const arm of ARMS) {
        const run = readJson<RunFile>(runPath(row.id, request.id, arm));
        if (!run) continue;
        const t = readJson<WorldTrial>(trialPath(row.id, request.id, arm));
        // What must last is a number (a price, a debt, a count): a line of words the panel says for a while may well be gone.
        const last = t?.steps[t.steps.findIndex((x) => /closed and opened/.test(x.did)) - 1]?.panel ?? {};
        const counts = (names: string[]) => names.filter((n) => typeof last[n] === 'number').length;
        const e: Entry = {
          row: row.id,
          level: row.level,
          model: row.model,
          request: request.id,
          arm,
          entered: !!run.module,
          ...(run.first ? { firstEntered: run.first.entered, firstUsd: run.calls[0]?.usd ?? 0 } : {}),
          ...(run.how ? { how: run.how, turns: run.turns!.length } : {}),
          calls: run.calls.length,
          cases: [run.cases?.filter((c) => c.ok).length ?? 0, run.cases?.length ?? 0],
          usd: run.usd,
          seconds: run.seconds,
          prompt: run.calls.reduce((n, c) => n + c.prompt, 0),
          cached: run.calls.reduce((n, c) => n + c.cached, 0),
          output: run.calls.reduce((n, c) => n + c.output + c.thoughts, 0),
          ...(t ? { faults: t.faults.alone.length + t.faults.reopened.length + t.faults.many.length, changed: counts(t.changed), forgotten: counts(t.forgotten), blank: t.blank.length, tickMs: Math.max(0, Math.round((t.tickMs.with - t.tickMs.without) * 100) / 100), ...(t.error ? { error: t.error } : {}) } : {}),
          judges: {},
        };
        for (const j of judges) {
          const v = readJson<JudgeFile>(judgePath(j, row.id, request.id))?.verdicts[arm];
          if (v) e.judges[j] = { overall: v.overall, correct: v.correct, world: v.world, needs: mean(v.needs.map((n) => n / 2)) ?? 0 };
        }
        out.push(e);
      }
  return out;
}

/** The pairs of ways the bench is about, the one that costs more first. */
const DUELS: ReadonlyArray<[Arm, Arm]> = [
  ['singola', 'prima'],
  ['ciclo', 'singola'],
  ['contesto', 'singola'],
  ['avvertita', 'singola'],
  ['ciclo', 'avvertita'],
  ['ciclo-avvertito', 'avvertita'],
  ['revisione', 'avvertita'],
  ['ciclo-corretto', 'avvertita'],
  ['ciclo-corretto', 'revisione'],
  ['gioco-turni', 'gioco'],
];

/** The tables of the README: what each way did, then who wins between two ways, judge by judge (`<model>+<group>`: the ways it saw together). */
function report(): void {
  const all = entries();
  const judges = fs.existsSync(path.join(OUT, 'giudizi')) ? fs.readdirSync(path.join(OUT, 'giudizi')).sort() : [];
  const models = [...new Set(judges.map((j) => j.split('+')[0]))];
  const lines: string[] = [];
  /** The vote of a module by a model that judged it, over the groups it was seen in; 0 for what never entered, once its row was judged. */
  const vote = (e: Entry, model: string): number | undefined => {
    const own = Object.entries(e.judges).filter(([j]) => j.split('+')[0] === model).map(([, v]) => v.overall);
    if (own.length) return mean(own);
    return !e.entered && all.some((x) => x.row === e.row && x.arm === e.arm && Object.keys(x.judges).some((j) => j.split('+')[0] === model)) ? 0 : undefined;
  };
  const n = (x: number, of: number) => `${x}/${of}`;
  lines.push(`| Riga | Braccio | Prove | Entra alla prima | Entra | Casi che passano | Senza guasti nel mondo | Ricorda | ${models.map((m) => `Voto di ${m}`).join(' | ')} | Chiamate | Prompt a richiesta | dalla cache | Uscita | $ a richiesta | Secondi |`);
  lines.push(`|---|---|---:|---:|---:|---:|---:|---:|${models.map(() => '---:|').join('')}---:|---:|---:|---:|---:|---:|`);
  for (const row of rows)
    for (const arm of ARMS) {
      const es = all.filter((e) => e.row === row.id && e.arm === arm);
      if (!es.length) continue;
      const inn = es.filter((e) => e.entered);
      const tried = inn.filter((e) => e.faults !== undefined);
      // Whether what a request says must last does: only where the play had changed something the panel shows.
      const lasting = tried.filter((e) => requestOf(e.request).lasts && e.changed);
      const sum = (pick: (e: Entry) => number) => es.reduce((t, e) => t + pick(e), 0);
      lines.push(
        `| ${row.id} | ${arm} | ${es.length} | ${isLoop(arm) ? '—' : n(es.filter((e) => e.firstEntered).length, es.length)} | ${n(inn.length, es.length)} | ${n(sum((e) => e.cases[0]), sum((e) => e.cases[1]))} | ${n(tried.filter((e) => !e.faults && !e.error).length, tried.length)} | ${n(lasting.filter((e) => !e.forgotten).length, lasting.length)} | ${models.map((m) => f1(mean(es.map((e) => vote(e, m)).filter((x): x is number => x !== undefined)))).join(' | ')} | ${f1(sum((e) => e.calls) / es.length)} | ${Math.round(sum((e) => e.prompt) / es.length / 1000)}k | ${Math.round((100 * sum((e) => e.cached)) / Math.max(1, sum((e) => e.prompt)))} % | ${f1(sum((e) => e.output) / es.length / 1000)}k | ${f1(sum((e) => e.usd) / es.length, 3)} | ${Math.round(sum((e) => e.seconds) / es.length)} |`,
      );
    }
  for (const j of judges) {
    const seen = DUELS.filter(([a, b]) => rows.some((row) => requests.some((r) => { const g = readJson<JudgeFile>(judgePath(j, row.id, r.id)); return g?.verdicts[a] && g.verdicts[b]; })));
    if (!seen.length) continue;
    lines.push('', `Giudice ${j} (chi non entra perde; fra parentesi i voti medi)`, '', `| Riga | ${seen.map(([a, b]) => `${a} contro ${b}`).join(' | ')} |`, `|---|${seen.map(() => '---|').join('')}`);
    for (const row of rows) {
      const groups = requests.map((r) => ({ r, g: readJson<JudgeFile>(judgePath(j, row.id, r.id)) })).filter((x): x is { r: BenchRequest; g: JudgeFile } => !!x.g);
      if (!groups.length) continue;
      const cells = seen.map(([a, b]) => {
        // Only the requests both ways were tried on.
        const both = groups.filter(({ r }) => [a, b].every((arm) => all.some((e) => e.row === row.id && e.request === r.id && e.arm === arm)));
        const place = (g: JudgeFile, arm: Arm) => (g.ranking.includes(arm) ? g.ranking.indexOf(arm) : 9);
        const won = both.filter(({ g }) => place(g, a) < place(g, b)).length, lost = both.filter(({ g }) => place(g, a) > place(g, b)).length;
        const votes = (arm: Arm) => f1(mean(both.map(({ g }) => g.verdicts[arm]?.overall ?? 0)));
        return both.length ? `${won} a ${lost} (${votes(a)} e ${votes(b)})` : '—';
      });
      lines.push(`| ${row.id} | ${cells.join(' | ')} |`);
    }
  }
  // Ways of more rows seen together: the mean votes, and how often each came first.
  for (const j of judges) {
    const groups = requests.map((r) => readJson<JudgeFile>(judgePath(j, 'incrocio', r.id))).filter((x): x is JudgeFile => !!x);
    if (!groups.length) continue;
    const ways = [...new Set(groups.flatMap((g) => Object.keys(g.verdicts)))];
    lines.push('', `Giudice ${j}, ${groups.length} richieste`, '', '| Riga e braccio | Voto medio | Volte in testa |', '|---|---:|---:|');
    for (const w of ways) lines.push(`| ${w.replace(':', ', ')} | ${f1(mean(groups.map((g) => g.verdicts[w]?.overall ?? 0)))} | ${groups.filter((g) => g.ranking[0] === w).length} |`);
  }
  console.log(lines.join('\n'));
  if (flag('scrivi')) {
    // A run a line; then, for the groups of ways of more rows, the votes request by request.
    const across = judges.flatMap((j) => requests.flatMap((r) => { const g = readJson<JudgeFile>(judgePath(j, 'incrocio', r.id)); return g ? [{ judge: j, request: r.id, votes: Object.fromEntries(Object.entries(g.verdicts).map(([w, v]) => [w, v.overall])), ranking: g.ranking }] : []; }));
    const rowsOf = (xs: unknown[]) => xs.map((x) => `  ${JSON.stringify(x)}`).join(',\n');
    // `--esiti <file>`: another file than the bench's own (T788: the rows of the game's arms, whose runs are in another folder).
    const target = opt('esiti') ?? 'lab/banco/ingegnere/esiti.json';
    fs.writeFileSync(target, `{\n "kernel": "${KERNEL_VERSION}",\n "entries": [\n${rowsOf(all)}\n ],\n "across": [\n${rowsOf(across)}\n ]\n}\n`);
    console.log(`\n→ ${target}`);
  }
}

if (flag('prove')) await trials();
else if (opt('giudizio')) await judging(opt('giudizio')!);
else if (flag('rapporto')) report();
else await bench();
process.exit(0);
