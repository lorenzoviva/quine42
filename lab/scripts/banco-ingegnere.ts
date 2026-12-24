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
//   npx vite-node lab/scripts/banco-ingegnere.ts -- --rapporto                     # the tables of the README, and lab/banco/ingegnere/esiti.json
//   … [--tetto 5] [--env <cartella col .env>] [--sforzo low]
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
import type { AiModels } from '../../src/kernel/ai/models';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { callCost, type CallRecord } from '../../src/kernel/ai/usage';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { KERNEL_VERSION } from '../../src/kernel/version';
import { BenchModels, Brake, LocalEngineer } from '../banco/ingegnere/modelli';
import { judge, type Candidate, type GroupVerdict } from '../banco/ingegnere/giudice';
import { bareTick, TRIAL_SAYS, trialText, tryInWorld, type TrialModule, type WorldTrial } from '../banco/ingegnere/prove';
import { REQUESTS, requestOf, type BenchRequest } from '../banco/ingegnere/richieste';
import { readKey } from './gemini';
import { engineerLoop, revisedCall, runCases, singleCall, telling, TRAPS, type CaseRun, type Checked } from './ingegnere-ciclo';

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

export type Arm = 'singola' | 'ciclo' | 'contesto' | 'revisione' | 'avvertita' | 'ciclo-avvertito' | 'ciclo-corretto';
const ARMS: readonly Arm[] = ['singola', 'ciclo', 'contesto', 'revisione', 'avvertita', 'ciclo-avvertito', 'ciclo-corretto'];
const isLoop = (arm: Arm): boolean => arm.startsWith('ciclo');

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
  calls: Array<{ prompt: number; cached: number; output: number; thoughts: number; usd: number; failed?: string }>;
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
const requests = (list('richieste') ?? REQUESTS.map((r) => r.id)).map(requestOf);
const arms = (list('bracci') ?? [...ARMS]) as Arm[];
const effort = (opt('sforzo') ?? 'low') as 'low' | 'medium' | 'high';

/** The seed's world, on the local models: only its files, its validator and its bench are used; the Engineer is asked through a Council of the bench. */
async function world(): Promise<Kernel> {
  const ai = new MockAiModels();
  ai.corruptRate = 0;
  return Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai });
}

/**
 * What `Kernel.forgeMechanic` tells the Engineer of the world: the things one wears or wields, the mechanics there are. `told`: every item of the
 * world with its id and its category, in the same line of the prompt.
 */
function contextOf(k: Kernel, told: boolean): { items: string[]; mechanics: string[] } {
  if (told) return { items: [...k.content.items.values()].map((d) => `${d.name} = ${d.id}${d.slot ? ` [${d.slot}]` : ''} (${d.category})`), mechanics: k.uiPanels().map((p) => p.panel.title) };
  const items = [...k.content.items.values()]
    .filter((d) => d.equippable || d.slot || ['weapon', 'clothing'].includes(d.category))
    .map((d) => `${d.name}${d.slot ? ` [${d.slot}]` : ` (${d.category})`}${d.bonus ? ` ${JSON.stringify(d.bonus)}` : ''}`);
  return { items, mechanics: k.uiPanels().map((p) => p.panel.title) };
}

const moduleOf = (c: Checked): TrialModule => ({ manifest: c.manifest, logic: c.logic, ...(c.draft.components ? { components: c.draft.components } : {}) });

async function oneRun(k: Kernel, models: AiModels, row: Row, request: BenchRequest, arm: Arm): Promise<RunFile> {
  const t0 = Date.now();
  const council = new Council(models, () => k.council.world());
  const records: CallRecord[] = [];
  const engineer = new EngineerRequest(row.model, row.ceiling);
  // What every call cost, beside the count of the ceiling.
  const call = engineer.call.bind(engineer);
  engineer.call = () => {
    const c = call();
    return c.onRecord ? { ...c, onRecord: (r) => (records.push(r), c.onRecord!(r)) } : c;
  };
  const ctx = contextOf(k, arm !== 'singola' && arm !== 'ciclo');
  const run: RunFile = { row: row.id, level: row.level, model: row.model, request: request.id, arm, kernel: KERNEL_VERSION, effort, when: new Date().toISOString(), seconds: 0, usd: 0, calls: [] };
  let taken: Checked | undefined;
  if (arm === 'revisione') {
    const r = await revisedCall(council, k, request.text, { engineer, ctx, thinking: effort, trial: async (c) => `${TRIAL_SAYS}\n${trialText(await tryInWorld(moduleOf(c)))}` });
    taken = r.taken;
    run.first = { entered: !!r.first && !r.first.errors.length, feedback: r.saw };
    if (r.error) run.error = r.error;
  } else if (!isLoop(arm)) {
    const r = await singleCall(arm === 'avvertita' ? telling(council, TRAPS) : council, k, request.text, { engineer, ctx, thinking: effort });
    taken = r.taken;
    run.first = { entered: !!r.taken && r.attempts.length === 1, feedback: r.attempts[0]?.feedback ?? '' };
    const error = r.attempts.find((a) => a.error)?.error;
    if (error) run.error = error;
  } else {
    const r = await engineerLoop(council, k, request.text, { engineer, ctx, turns: row.turns, thinking: effort, ...(arm !== 'ciclo' ? { more: TRAPS } : {}), ...(arm === 'ciclo-corretto' ? { mended: true } : {}) });
    taken = r.taken;
    run.how = r.how;
    if (r.stopped) run.stopped = r.stopped;
    if (r.error) run.error = r.error;
    run.turns = r.turns.map((t) => ({ plan: t.plan, calls: t.calls.map((c) => `${c.tool}${c.argument && c.tool !== 'bench' ? ` ${c.argument}` : c.argument ? ' +caso' : ''}`), wrote: t.wrote, gave: t.gave }));
  }
  run.seconds = Math.round((Date.now() - t0) / 1000);
  run.calls = records.map((r) => ({ prompt: r.prompt, cached: r.cached, output: r.output, thoughts: r.thoughts, usd: callCost(r) ?? 0, ...(r.failed ? { failed: r.failed } : {}) }));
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
  const models: AiModels = local ? new LocalEngineer() : new BenchModels({ brake, effort, parallel: Number(opt('paralleli') ?? 3), googleKey: rows.some((r) => !r.model.startsWith('claude-')) ? readKey(envRoot()) : undefined });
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
    if (over || run.error?.startsWith('freno:')) {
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
  const jobs = rows.flatMap((row) => requests.map((request) => ({ row, request })));
  await pool(jobs, Number(opt('paralleli') ?? 3), async ({ row, request }) => {
    const file = judgePath(place, row.id, request.id);
    // A group is judged once its runs are there, entered or not (`--bracci`: which ways the row has).
    if (fs.existsSync(file) || !arms.every((arm) => fs.existsSync(runPath(row.id, request.id, arm)))) return;
    const shown = Object.fromEntries(arms.flatMap((arm) => { const c = candidate(row.id, request.id, arm); return c ? [[arm, c]] : []; }));
    if (!Object.keys(shown).length) return;
    let cost = 0;
    const counted: AiModels = { name: models.name, usage: models.usage, limits: models.limits, text: (call) => models.text({ ...call, onRecord: (r) => void (cost += callCost(r) ?? 0) }) };
    try {
      const v = await judge(counted, model, request, shown, `${place}|${row.id}|${request.id}`);
      writeJson(file, { judge: place, ...v, usd: cost } satisfies JudgeFile);
      console.log(`${row.id} ${request.id}: ${arms.map((a) => `${a} ${v.verdicts[a]?.overall ?? '—'}`).join(', ')} (${v.ranking.join(' > ')})`);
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
          ...(t ? { faults: t.faults.alone.length + t.faults.reopened.length + t.faults.many.length, changed: t.changed.length, forgotten: t.forgotten.length, blank: t.blank.length, tickMs: Math.max(0, Math.round((t.tickMs.with - t.tickMs.without) * 100) / 100) } : {}),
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

function report(): void {
  const all = entries();
  const judges = fs.existsSync(path.join(OUT, 'giudizi')) ? fs.readdirSync(path.join(OUT, 'giudizi')) : [];
  const lines: string[] = [];
  const score = (e: Entry): number | undefined => (e.entered ? mean(Object.values(e.judges).map((j) => j.overall)) : 0);
  lines.push('| Riga | Modello | Braccio | Prove | Entra alla prima | Entra | Casi che passano | Senza guasti nel mondo | Ricorda dopo la riapertura | Voto cieco | Bisogni | Chiamate | Prompt (di cui cache) | Uscita | $ a richiesta | Secondi |');
  lines.push('|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const row of rows)
    for (const arm of ARMS) {
      const es = all.filter((e) => e.row === row.id && e.arm === arm);
      if (!es.length) continue;
      const inn = es.filter((e) => e.entered);
      const tried = inn.filter((e) => e.faults !== undefined);
      const lasting = tried.filter((e) => requestOf(e.request).lasts && e.changed);
      const n = (x: number, of: number) => `${x}/${of}`;
      lines.push(
        `| ${row.id} | ${row.model} | ${arm} | ${es.length} | ${!isLoop(arm) ? n(es.filter((e) => e.firstEntered).length, es.length) : '—'} | ${n(inn.length, es.length)} | ${n(es.reduce((s, e) => s + e.cases[0], 0), es.reduce((s, e) => s + e.cases[1], 0))} | ${n(tried.filter((e) => !e.faults).length, tried.length)} | ${n(lasting.filter((e) => !e.forgotten).length, lasting.length)} | ${f1(mean(es.map(score).filter((x): x is number => x !== undefined)))} | ${f1((mean(inn.flatMap((e) => Object.values(e.judges).map((j) => j.needs))) ?? NaN) * 100, 0)} % | ${f1(mean(es.map((e) => e.calls)))} | ${Math.round((mean(es.map((e) => e.prompt)) ?? 0) / 1000)}k (${Math.round((100 * es.reduce((s, e) => s + e.cached, 0)) / Math.max(1, es.reduce((s, e) => s + e.prompt, 0)))} %) | ${f1((mean(es.map((e) => e.output)) ?? 0) / 1000)}k | ${f1(mean(es.map((e) => e.usd)), 3)} | ${Math.round(mean(es.map((e) => e.seconds)) ?? 0)} |`,
      );
    }
  for (const j of judges) {
    lines.push('', `Giudice ${j}: il ciclo contro gli altri, richiesta per richiesta (chi non entra perde)`, '', '| Riga | Gruppi | Voto singola | Voto ciclo | Voto contesto | Voto revisione | Voto avvertita | Ciclo contro singola | Ciclo contro contesto | Ciclo contro revisione | Ciclo contro avvertita | Avvertita contro singola |', '|---|---:|---:|---:|---:|---:|---:|---|---|---|---|---|');
    for (const row of rows) {
      const groups = requests.map((r) => readJson<JudgeFile>(judgePath(j, row.id, r.id))).filter((x): x is JudgeFile => !!x);
      if (!groups.length) continue;
      const vote = (a: Arm) => mean(groups.map((g) => g.verdicts[a]?.overall ?? 0));
      const place = (g: JudgeFile, a: Arm) => (g.ranking.includes(a) ? g.ranking.indexOf(a) : 9);
      const duel = (a: Arm, b: Arm) => {
        const won = groups.filter((g) => place(g, a) < place(g, b)).length, lost = groups.filter((g) => place(g, a) > place(g, b)).length;
        return `${won} a ${lost}`;
      };
      lines.push(`| ${row.id} | ${groups.length} | ${ARMS.map((a) => (groups.some((g) => g.verdicts[a]) ? f1(vote(a)) : '—')).join(' | ')} | ${duel('ciclo', 'singola')} | ${duel('ciclo', 'contesto')} | ${duel('ciclo', 'revisione')} | ${duel('ciclo', 'avvertita')} | ${duel('avvertita', 'singola')} |`);
    }
  }
  lines.push('', '| Richiesta | ' + rows.flatMap((r) => ARMS.map((a) => `${r.id} ${a}`)).join(' | ') + ' |', '|---|' + rows.flatMap(() => ARMS.map(() => '---:')).join('|') + '|');
  for (const r of requests) lines.push(`| ${r.id} | ${rows.flatMap((row) => ARMS.map((arm) => { const e = all.find((x) => x.row === row.id && x.request === r.id && x.arm === arm); return e ? (e.entered ? f1(score(e)) : 'non entra') : '—'; })).join(' | ')} |`);
  console.log(lines.join('\n'));
  if (flag('scrivi')) {
    writeJson(path.resolve('lab/banco/ingegnere/esiti.json'), { kernel: KERNEL_VERSION, entries: all });
    console.log('\n→ lab/banco/ingegnere/esiti.json');
  }
}

if (flag('prove')) await trials();
else if (opt('giudizio')) await judging(opt('giudizio')!);
else if (flag('rapporto')) report();
else await bench();
process.exit(0);
