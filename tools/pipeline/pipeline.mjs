#!/usr/bin/env node
// The agentic pipeline (ADR-0072): reads the backlog, plans the runnable tasks on Claude Code and Gemini (Antigravity
// CLI), runs them in parallel, one worktree each, within the usage budget, and resumes them after a usage limit.
// No dependencies; state that is only local lives in `.pipeline/` (ignored by git). See docs/pipeline/README.md.
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Generator, setGeneratorSwitch, withoutApiKeys } from './generatore.mjs';
import { checkNetwork, confirmNetworkUp, describeNetwork, isNetworkDown, netKeyOf, networkEntry, networkError, probeKey, probeNetwork, readNetworkState, recordNetworkDown } from './rete.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
export const REPO = path.resolve(HERE, '..', '..');
// PIPELINE_CONFIG and PIPELINE_STATE: another configuration and another state (with its own diary), for trying the
// pipeline with fake CLIs without touching the real runs.
const CONFIG_FILE = process.env.PIPELINE_CONFIG ?? path.join(HERE, 'config.json');
const CONFIG_TEXT = fs.readFileSync(CONFIG_FILE, 'utf8');
// One object for the whole process: `refreshConfig` rereads the file into it (ADR-0408).
export const CONFIG = JSON.parse(CONFIG_TEXT);
export const STATE_DIR = process.env.PIPELINE_STATE ?? path.join(REPO, '.pipeline');
const LOGS = path.join(STATE_DIR, 'log');
const RUNS = path.join(STATE_DIR, 'esecuzioni.json');
export const BUDGET = path.join(STATE_DIR, 'budget.json');
const HISTORY = process.env.PIPELINE_STATE ? path.join(STATE_DIR, 'consumi.jsonl') : path.join(REPO, 'docs', 'pipeline', 'consumi.jsonl');
const PLAN = path.join(STATE_DIR, 'PIANO.md');
const REPORT = process.env.PIPELINE_STATE ? path.join(STATE_DIR, 'diario.md') : path.join(REPO, 'docs', 'pipeline', 'orchestrazione.md');
const ORCHESTRATOR = path.join(STATE_DIR, 'orchestratore.json');
// PIPELINE_BACKLOG: another backlog, with PIPELINE_STATE and PIPELINE_CONFIG, for trying `esegui` on tasks of its own (T641).
const BACKLOG_FILE = process.env.PIPELINE_BACKLOG ?? path.join(REPO, 'docs', 'plans', 'backlog.md');
// The shutdown (ADR-0090): the request (`ferma --ora|--dopo`) the running pipeline obeys, and the record of the last shutdown
// the next start reads (what was running, what was interrupted).
export const STOP = path.join(STATE_DIR, 'arresto.json');
export const SHUTDOWN = path.join(STATE_DIR, 'spegnimento.json');
// The restart asked for (`riavvia --dopo [Txx]`, ADR-0408): the running `orchestra` obeys it and starts itself again.
export const RESTART = path.join(STATE_DIR, 'riavvio.json');
export const PROCESS = path.join(STATE_DIR, 'processo.json');
// The generator (T88, ADR-0177; outside the places, T569, ADR-0285): its state, history, and the author's switch, a file of its own.
export const GENERATOR_STATE = path.join(STATE_DIR, 'generatore.json');
export const GENERATOR_SWITCH = path.join(STATE_DIR, 'generatore-spento.json');
export const GENERATOR_HISTORY = path.join(STATE_DIR, 'generatore-storia.jsonl');
/** The generator of this pipeline (`opts` for the tests: another spawn, kill, liveness). */
export const generatorOf = (opts = {}) => new Generator({ config: CONFIG, stateFile: GENERATOR_STATE, switchFile: GENERATOR_SWITCH, historyFile: GENERATOR_HISTORY, reportFile: REPORT, repo: REPO, logs: LOGS, kill: killTree, isAlive: alive, say, ...opts });
const RESUME = 'Ti sei fermato in questo punto, riprendi.';
export const RESUME_STALLED = 'Ti sei fermato sul limite mentre aspettavi un comando in sottofondo o un sottoagente; al reset la pipeline ha fermato il processo di prima (il comando in sottofondo e i sottoagenti di prima sono stati fermati e vanno rilanciati se servono, ma guarda prima il file di uscita del comando: se è arrivato in fondo, il risultato vale). Controlla lo stato del lavoro e riprendi.';
export const RESUME_STALLED_NETWORK = 'Ti sei fermato su un errore di rete mentre aspettavi un comando in sottofondo o un sottoagente; al ritorno della rete la pipeline ha fermato il processo di prima (il comando in sottofondo e i sottoagenti di prima sono stati fermati e vanno rilanciati se servono, ma guarda prima il file di uscita del comando: se è arrivato in fondo, il risultato vale). Controlla lo stato del lavoro e riprendi.';
/** Builds the `--resume` prompt after a background network stall, naming any released turns and commands. */
export function resumeNetworkPrompt(released = []) {
  const items = released.map((x) => (x.comando ? `turno ${x.kind} (${x.comando})` : `turno ${x.kind}`));
  if (!items.length) return RESUME_STALLED_NETWORK;
  return `Ti sei fermato su un errore di rete mentre aspettavi un comando in sottofondo o un sottoagente; al ritorno della rete la pipeline ha fermato il processo di prima (sono stati fermati il comando in sottofondo, i sottoagenti di prima e: ${items.join(', ')}; vanno rilanciati se servono, ma guarda prima il file di uscita del comando: se è arrivato in fondo, il risultato vale). Controlla lo stato del lavoro e riprendi.`;
}
export const CONVERSATION_TAIL_BYTES = 256 * 1024;
/** Margin after `usageLimit` before waking a Claude task stuck on a background command (+1 min in `usageLimit` → 3 min after `resets 10pm`, 2 min after an epoch). */
export const STALLED_LIMIT_MARGIN_MS = 2 * 60_000;
/** Wait after network recovery before waking a Claude task stuck on a background command (3 minutes). */
export const STALLED_NETWORK_WAIT_MS = 3 * 60_000;
/** Maximum time stuck on a synthetic network error before resuming even if holding/waiting on a self-ending turn (2 hours). */
export const STALLED_NETWORK_MAX_WAIT_MS = 2 * 3_600_000;
/** Turn kinds whose background command terminates on its own and wakes the agent. */
export const SELF_ENDING_TURNS = new Set(['test', 'typecheck', 'build']);
const readMsOverride = (name, fallback) => {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};
const stalledLimitMarginMs = () => readMsOverride('PIPELINE_LIMITE_MARGINE_MS', STALLED_LIMIT_MARGIN_MS);
const stalledNetworkWaitMs = () => readMsOverride('PIPELINE_RETE_MARGINE_MS', STALLED_NETWORK_WAIT_MS);
const stalledNetworkMaxWaitMs = () => readMsOverride('PIPELINE_RETE_MAX_MS', STALLED_NETWORK_MAX_WAIT_MS);

export const readJson = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } };
export const writeJson = (file, data) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n'); };
const git = (args, cwd = REPO) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
export const now = () => new Date().toISOString();
/** When a file last changed (0 if it is not there). */
const mtimeOf = (file) => { try { return fs.statSync(file).mtimeMs; } catch { return 0; } };
const stampOf = (...files) => files.map(mtimeOf).join(' ');

/** The diary's lines as they are written, for the orchestrator's process (orchestra.mjs). */
export const bus = new EventEmitter();

/** Prints an event and appends it to the diary of `orchestrazione.md`, so the next orchestrator knows what happened. */
export function say(text, reportFile = REPORT) {
  const line = `[${now()}] ${text}`;
  console.log(line);
  try { fs.mkdirSync(path.dirname(reportFile), { recursive: true }); fs.appendFileSync(reportFile, `- ${line}\n`); } catch { /* the report is a convenience */ }
  bus.emit('diario', line);
}

/** Paths of all pipeline files for the repository or an isolated test directory. */
export function pathsOf(opts = {}) {
  const repo = opts.repo ?? REPO;
  const stateDir = opts.stateDir ?? (opts.repo ? path.join(repo, '.pipeline') : STATE_DIR);
  const config = opts.config ?? CONFIG;
  const customState = Boolean((opts.stateDir || process.env.PIPELINE_STATE) && !opts.repo);
  return {
    repo,
    stateDir,
    config,
    configFile: opts.configFile ?? (opts.repo ? path.join(repo, 'tools', 'pipeline', 'config.json') : CONFIG_FILE),
    logs: path.join(stateDir, 'log'),
    runs: path.join(stateDir, 'esecuzioni.json'),
    budget: path.join(stateDir, 'budget.json'),
    orchestrator: path.join(stateDir, 'orchestratore.json'),
    stop: path.join(stateDir, 'arresto.json'),
    shutdown: path.join(stateDir, 'spegnimento.json'),
    restart: path.join(stateDir, 'riavvio.json'),
    mode: path.join(stateDir, 'modalita.json'),
    generatorState: path.join(stateDir, 'generatore.json'),
    generatorSwitch: path.join(stateDir, 'generatore-spento.json'),
    generatorHistory: path.join(stateDir, 'generatore-storia.jsonl'),
    netState: path.join(stateDir, 'rete.json'),
    history: opts.history ?? (customState ? path.join(stateDir, 'consumi.jsonl') : path.join(repo, 'docs', 'pipeline', 'consumi.jsonl')),
    plan: path.join(stateDir, 'PIANO.md'),
    report: customState ? path.join(stateDir, 'diario.md') : path.join(repo, 'docs', 'pipeline', 'orchestrazione.md'),
    backlog: opts.backlog ?? (opts.repo ? path.join(repo, 'docs', 'plans', 'backlog.md') : BACKLOG_FILE),
    fasi: path.join(repo, 'docs', 'fasi.md'),
    quadro: path.join(repo, 'docs', 'pipeline', 'quadro.md'),
    todo: path.join(repo, 'docs', 'userchats', 'to-do.md'),
    domande: path.join(repo, 'docs', 'pipeline', 'domande'),
    adrDir: path.join(repo, 'docs', 'adr'),
  };
}

/** The provider the orchestrating agent runs on (`orchestratore`: set by orchestra.mjs, or by hand). */
export function orchestrator(opts) {
  const p = pathsOf(opts);
  return readJson(p.orchestrator, {}).provider ?? p.config.orchestratore;
}

export function setOrchestrator(provider, opts) {
  const p = pathsOf(opts);
  writeJson(p.orchestrator, { provider, dal: now() });
}

/**
 * How many tasks a provider may run at once (ADR-0087): its dynamic slots (`slot`, between 0 and the ceiling), one more for an
 * urgent request of the author (priority 0), never over its ceiling (`tetto`). Near 0 % (`sogliaUnSolo`, week or 5 hours)
 * nothing new starts and at most one task goes on (resumed), none on the orchestrator's provider, so the tasks never take
 * the credits the orchestration needs to go on. For weekly-only providers (Argon or finestra5h === false), session is the week.
 */
/** Whether a provider may run the orchestrator: its plan has it and it is not marked `orchestrabile: false`. */
export function canOrchestrate(provider, config = CONFIG) {
  const conf = config.providers?.[provider];
  return Boolean(conf) && conf.orchestrabile !== false && providerEnabled(provider, config);
}

/**
 * The active plan of a provider (ADR-0119): `abbonamenti` says which plan each subscription has, `piani` what that plan is
 * (`moltiplicatoreStima`, `disponibili`). Undefined for a configuration without plans: then nothing is scaled or disabled.
 */
export function planOf(provider, config = CONFIG) {
  const sub = config.providers?.[provider]?.abbonamento;
  const nome = sub && config.abbonamenti?.[sub];
  const piano = nome ? config.piani?.[sub]?.[nome] : undefined;
  return piano ? { abbonamento: sub, nome, ...piano } : undefined;
}

/** Whether the active plan includes a provider (`nessuno` includes none of its subscription). */
export function providerEnabled(provider, config = CONFIG) {
  const piano = planOf(provider, config);
  return !piano || (piano.disponibili ?? []).includes(provider);
}

/** A task's estimate in % of the week on the active plan: a provider's own `moltiplicatoreStima` wins over its plan's; the backlog's estimates are written on the base plan. */
export function scaledEstimate(provider, estimate, config = CONFIG) {
  const mult = config.providers?.[provider]?.moltiplicatoreStima ?? planOf(provider, config)?.moltiplicatoreStima ?? 1;
  return (estimate ?? 0) * mult;
}

/** What a task should cost of the 5-hour window of its provider, in %. */
export function sessionCost(provider, estimate, config = CONFIG) {
  return scaledEstimate(provider, estimate, config) * (config.providers?.[provider]?.ratioSessioneSettimana ?? 10);
}

/** The account whose credits a provider spends: Fable, Sonnet and Haiku spend also those of Claude, so they must leave them to the orchestrator. */
export const accountOf = (provider, config = CONFIG) => config.providers?.[provider]?.stessoContoDi ?? provider;

/** The ceiling of concurrent tasks for a provider's account (`limiti.conto`, shared 5-hour session), or undefined. */
export const accountCeilingOf = (provider, config = CONFIG) => config.limiti?.conto?.[accountOf(provider, config)];

/** How many running tasks may require browser verification at once (`limiti.browser`, 1 if omitted; `turno browser` stays 1). */
export function browserLimitOf(config = CONFIG) {
  const v = config?.limiti?.browser;
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 1;
}

/** Minimum % of the 5-hour window to keep at reset for a provider's account (`limiti.avanzoFinestra`), or undefined (classic rule). */
export function windowMarginOf(provider, config = CONFIG) {
  const v = config?.limiti?.avanzoFinestra?.[accountOf(provider, config)];
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

/** 5-hour window guard threshold for an account (`limiti.guardiaFinestra`), or undefined when disabled. */
export function windowGuardOf(account, config = CONFIG) {
  const v = config?.limiti?.guardiaFinestra?.[account];
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined;
}

export const EFFORTS = ['low', 'medium', 'high', 'extra', 'xhigh', 'max'];

export function normalizeEffort(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const clean = String(value).trim().toLowerCase().replace(/^sforzo\s+/, '');
  if (!EFFORTS.includes(clean)) throw new Error(`Sforzo non valido: ${value} (valori ammessi: ${EFFORTS.join('|')})`);
  return clean;
}

/** The display name of a provider's model (so `claude` reads as Opus 5.6 in `stato`, `indice` and `assegna`). */
export function modelOf(provider, config = CONFIG) {
  const conf = config?.providers?.[provider] ?? CONFIG.providers?.[provider];
  const args = conf?.args ?? [];
  return conf?.modello ?? (args.includes('--model') ? args[args.indexOf('--model') + 1] : provider);
}

/** The effort of a run: the task's, then the one the run already has, then its provider's (`sforzo` in config.json). */
const effortOf = (t, run, conf) => normalizeEffort(t.sforzo ?? run?.sforzo ?? conf?.sforzo);

/** The efforts of the orchestrator (`orchestra.sforzo`, ADR-0408): the levels of the CLI, without the backlog's `extra`. */
export const ORCHESTRATOR_EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
/** The effort the orchestrator's next turn runs at: `high` if config.json does not say. */
export const orchestratorEffort = (config = CONFIG) => config.orchestra?.sforzo ?? 'high';

const RESET_NEAR_MS = 20 * 60_000;
const MAX_SESSION_NEEDED = 85;
const SESSION_HISTORY_MS = 6 * 3_600_000;
const ACCOUNT_PACE_WINDOW_MS = 2 * 3_600_000;
const ACCOUNT_PACE_MIN_SPAN_MS = 30 * 60_000;
const ACCOUNT_PACE_MAX_STALE_MS = 30 * 60_000;
const TYPICAL_WINDOW = 20;
const TYPICAL_MIN_SAMPLES = 5;
const DEFAULT_TYPICAL_RATE = 15;
const DEFAULT_TYPICAL_HOURS = 2.25;

const historyCache = new Map(); // file → { stamp, rows }

/** Reads `consumi.jsonl` rows, cached by `(mtimeMs, size)` so checks stay O(1) when the file has not changed. */
function readHistoryRows(file = HISTORY) {
  if (!file) return [];
  let stat;
  try { stat = fs.statSync(file); } catch { return []; }
  const stamp = `${stat.mtimeMs}:${stat.size}`;
  const cached = historyCache.get(file);
  if (cached && cached.stamp === stamp) return cached.rows;
  const rows = [];
  try {
    for (const raw of fs.readFileSync(file, 'utf8').split('\n')) {
      const line = raw.trim();
      if (!line.startsWith('{')) continue;
      try { rows.push(JSON.parse(line)); } catch { /* skip broken row */ }
    }
  } catch { /* unreadable */ }
  historyCache.set(file, { stamp, rows });
  return rows;
}

/** Linear-interpolation percentile (`p` in `[0, 1]`) over numeric samples. */
function percentile(values, p = 0.75) {
  if (!values.length) return undefined;
  const s = [...values].sort((a, b) => a - b);
  const pos = p * (s.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

/**
 * Typical 5-hour session burn rate (points/hour) and duration (hours) of a provider (ADR-0438):
 * 75th percentile of its recent valid runs in `consumi.jsonl` (same active plan if recorded, duration 5..299 min,
 * no 5-hour reset in between for rate), falling back to `config.json` defaults (`ritmoSessione`, `durataSessioneOre`)
 * when fewer than `TYPICAL_MIN_SAMPLES` rows are available.
 */
export function typicalSessionProfile(prov, { consumi, historyFile, config = CONFIG } = {}) {
  const conf = config.providers?.[prov];
  const accConf = config.providers?.[accountOf(prov, config)];
  const mult = conf?.moltiplicatoreStima ?? planOf(prov, config)?.moltiplicatoreStima ?? 1;
  const defaultRate = (conf?.ritmoSessione ?? accConf?.ritmoSessione ?? DEFAULT_TYPICAL_RATE) * mult;
  const defaultHours = conf?.durataSessioneOre ?? accConf?.durataSessioneOre ?? DEFAULT_TYPICAL_HOURS;
  const rows = Array.isArray(consumi) ? consumi : readHistoryRows(historyFile ?? HISTORY);
  const activePlan = planOf(prov, config)?.nome;
  const validRate = rows
    .filter((r) => r && r.provider === prov
      && (!activePlan || !r.piano || r.piano === activePlan)
      && typeof r.minuti === 'number' && Number.isFinite(r.minuti) && r.minuti >= 5 && r.minuti < 300
      && typeof r.prima?.sessione === 'number' && typeof r.dopo?.sessione === 'number'
      && r.prima.sessione > r.dopo.sessione)
    .slice(-TYPICAL_WINDOW);
  const validDur = rows
    .filter((r) => r && r.provider === prov
      && typeof r.minuti === 'number' && Number.isFinite(r.minuti) && r.minuti >= 5 && r.minuti < 300
      && (r.tentativi ?? 1) === 1)
    .slice(-TYPICAL_WINDOW);
  const ritmo = validRate.length >= TYPICAL_MIN_SAMPLES
    ? percentile(validRate.map((r) => (r.prima.sessione - r.dopo.sessione) / (r.minuti / 60)), 0.75)
    : defaultRate;
  const durataOre = validDur.length >= TYPICAL_MIN_SAMPLES
    ? percentile(validDur.map((r) => r.minuti / 60), 0.75)
    : defaultHours;
  return {
    ritmo,
    durataOre,
    campioniRitmo: validRate.length,
    campioniDurata: validDur.length,
    daConsumi: validRate.length >= TYPICAL_MIN_SAMPLES,
  };
}

/**
 * Current 5-hour burn rate (points/hour) of a provider's account (ADR-0438): points dropped per hour over the last
 * 1–2 hours from `storiaSessione` (covering tasks, orchestrator and generator together, since the last reset); any
 * running task on the same account launched too recently to be measured in that span adds its typical rate. Without
 * enough fresh readings, falls back to the sum of typical rates of the running tasks on the account.
 */
export function accountSessionRate(prov, { b, budget, live = [], config = CONFIG, nowMs = Date.now(), consumi, historyFile } = {}) {
  const acc = accountOf(prov, config);
  const accountLive = live.filter((r) => accountOf(r.provider, config) === acc);
  const raw = Array.isArray(b?.storiaSessione) && b.storiaSessione.length
    ? b.storiaSessione
    : (Array.isArray(budget?.[acc]?.storiaSessione) ? budget[acc].storiaSessione : []);
  const recent = raw
    .filter((s) => s && typeof s.sessione === 'number' && Number.isFinite(s.sessione) && typeof s.t === 'string')
    .map((s) => ({ ms: Date.parse(s.t), sessione: s.sessione }))
    .filter((s) => !Number.isNaN(s.ms) && s.ms <= nowMs && nowMs - s.ms <= ACCOUNT_PACE_WINDOW_MS)
    .sort((x, y) => x.ms - y.ms);
  let start = 0;
  for (let i = 1; i < recent.length; i++) if (recent[i].sessione > recent[i - 1].sessione) start = i;
  const seg = recent.slice(start);
  if (seg.length >= 2) {
    const first = seg[0], last = seg.at(-1);
    const spanMs = last.ms - first.ms;
    if (spanMs >= ACCOUNT_PACE_MIN_SPAN_MS && nowMs - last.ms <= ACCOUNT_PACE_MAX_STALE_MS) {
      const observed = Math.max(0, (first.sessione - last.sessione) / (spanMs / 3_600_000));
      const recentAdded = accountLive
        .filter((r) => r.inizio && !Number.isNaN(Date.parse(r.inizio)) && Date.parse(r.inizio) > last.ms - ACCOUNT_PACE_MIN_SPAN_MS)
        .reduce((sum, r) => sum + typicalSessionProfile(r.provider, { consumi, historyFile, config }).ritmo, 0);
      return {
        ritmo: observed + recentAdded,
        fonte: recentAdded > 0 ? 'contatori+nuovi' : 'contatori',
        campioni: seg.length,
        oreOsservate: spanMs / 3_600_000,
      };
    }
  }
  const fallback = accountLive.reduce((sum, r) => sum + typicalSessionProfile(r.provider, { consumi, historyFile, config }).ritmo, 0);
  return { ritmo: fallback, fonte: 'tipico', campioni: seg.length };
}

/** Local `HH:MM` clock for a near reset (within 12 hours), otherwise `DD/MM HH:MM`. */
export function formatClockHM(iso, refMs = Date.now()) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  if (Math.abs(d.getTime() - refMs) > 12 * 3_600_000) return formatLocalClock(iso, refMs);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Human-readable projection of what would remain of the 5-hour window at reset: «al reset delle 00:00 resterebbe il 28 %». */
export function formatWindowForecast(resterebbe, resetIso, refMs = Date.now()) {
  const ora = formatClockHM(resetIso, refMs);
  const pct = Math.round(resterebbe);
  if (pct >= 0) return `al reset delle ${ora} resterebbe il ${pct} %`;
  return `al reset delle ${ora} resterebbe il 0 % (sotto di ${-pct} %)`;
}

/**
 * Projects the 5-hour session remaining at reset (ADR-0438) for accounts with `limiti.avanzoFinestra`:
 * `sessione − ore al reset × ritmo del conto − min(ore al reset, durata tipica) × ritmo tipico del nuovo ≥ avanzo`.
 * Returns undefined for weekly-only providers, accounts without `limiti.avanzoFinestra`, or without a future 5h reset.
 */
export function windowForecast(prov, t, { b, budget, live = [], config = CONFIG, nowMs = Date.now(), consumi, historyFile } = {}) {
  if (config.providers?.[prov]?.finestra5h === false) return undefined;
  const avanzoMinimo = windowMarginOf(prov, config);
  if (avanzoMinimo === undefined) return undefined;
  const binding = (b?.contatori ?? []).filter((c) => c.finestra === '5h').sort((x, y) => x.residuo - y.residuo)[0];
  const untilResetMs = binding?.reset ? Date.parse(binding.reset) - nowMs : NaN;
  if (!(untilResetMs > 0)) return undefined;
  const oreAlReset = untilResetMs / 3_600_000;
  const sessione = b?.sessione ?? binding?.residuo ?? b?.residuo ?? 100;
  const pace = accountSessionRate(prov, { b, budget, live, config, nowMs, consumi, historyFile });
  const typical = typicalSessionProfile(prov, { consumi, historyFile, config });
  const consumoConto = oreAlReset * pace.ritmo;
  const consumoNuovo = t ? Math.min(oreAlReset, typical.durataOre) * typical.ritmo : 0;
  const resterebbeSenzaNuovo = sessione - consumoConto;
  const resterebbe = sessione - consumoConto - consumoNuovo;
  return {
    sessione,
    reset: binding.reset,
    oreAlReset,
    ritmoConto: pace.ritmo,
    fonteRitmo: pace.fonte,
    ritmoNuovo: typical.ritmo,
    durataOre: typical.durataOre,
    consumoConto,
    consumoNuovo,
    avanzoMinimo,
    resterebbe,
    resterebbeSenzaNuovo,
    ammette: resterebbe >= avanzoMinimo,
    frase: formatWindowForecast(resterebbe, binding.reset, nowMs),
    fraseSenzaNuovo: formatWindowForecast(resterebbeSenzaNuovo, binding.reset, nowMs),
  };
}

/**
 * Whether a new task can start without dying on the 5-hour limit, which would lose its prompt cache (ADR-0119, ADR-0438):
 * when the account configures `limiti.avanzoFinestra` and has a future 5h reset, projects remaining session at reset from
 * the account's burn rate and the new task's typical rate/duration; otherwise the window minus committed estimates holds its
 * cost (at most `MAX_SESSION_NEEDED`). Always admits within 20 minutes of reset or for priority 0; weekly-only providers
 * have no window to protect.
 */
export function windowAdmits(prov, t, { b, budget, live = [], config = CONFIG, nowMs = Date.now(), consumi, historyFile } = {}) {
  if (config.providers?.[prov]?.finestra5h === false) return true;
  if (t.priority === 0) return true;
  const binding = (b?.contatori ?? []).filter((c) => c.finestra === '5h').sort((x, y) => x.residuo - y.residuo)[0];
  const untilReset = binding?.reset ? Date.parse(binding.reset) - nowMs : NaN;
  if (untilReset > 0 && untilReset <= RESET_NEAR_MS) return true;
  const fc = windowForecast(prov, t, { b, budget, live, config, nowMs, consumi, historyFile });
  if (fc) return fc.ammette;
  const committed = live.filter((r) => accountOf(r.provider, config) === accountOf(prov, config)).reduce((sum, r) => sum + sessionCost(r.provider, r.stima, config), 0);
  return (b?.sessione ?? b?.residuo ?? 100) - committed >= Math.min(MAX_SESSION_NEEDED, sessionCost(prov, t.estimate, config));
}

export function capOf({ left, session, provider, orchestrator: orch, slot = 1, tetto = 1, threshold, urgent = false, resuming = false, config = CONFIG }) {
  const conf = config.providers?.[provider];
  const isWeeklyOnly = conf?.finestra5h === false;
  const sess = isWeeklyOnly ? left : (session ?? left);
  if (left < threshold || sess < threshold) return resuming && accountOf(provider, config) !== accountOf(orch, config) ? 1 : 0;
  // A resumed task already has its place (ADR-0438): `limiti` ceilings hold, not the dynamic weekly slot.
  return resuming ? tetto : Math.min(tetto, slot + (urgent ? 1 : 0));
}

/**
 * Whether a provider can take one more task now: under its slots and ceiling (for resumed runs: its ceiling, not dynamic slot),
 * its CLI under its own (`limiti.provider`), and its account under its 5-hour session ceiling (`limiti.conto`, overridden by
 * priority 0); a new task also needs its scaled estimate to fit the week and its cost to fit the 5-hour window. A resumed run
 * only needs the provider not to be stopped (and its `limiti` ceilings).
 */
export function fitsOn(prov, t, { budget, live = [], orch, resuming = false, config = CONFIG, nowMs = Date.now(), consumi, historyFile }) {
  const b = budget[prov];
  // A provider config.json no longer has (it is reread while runs wait) takes nothing.
  if (!b || !config.providers?.[prov] || (b.fermoFino && Date.parse(b.fermoFino) > nowMs)) return false;
  if (!resuming && isSuspended(b, nowMs)) return false;
  const mine = live.filter((r) => r.provider === prov);
  const account = live.filter((r) => accountOf(r.provider, config) === accountOf(prov, config));
  const left = b.residuo - account.reduce((sum, r) => sum + scaledEstimate(r.provider, r.stima, config), 0);
  const cap = capOf({ left, session: b.sessione, provider: prov, orchestrator: orch, slot: b.slot, tetto: b.tetto ?? ceilingOf(prov, config), threshold: config.sogliaUnSolo, urgent: t.priority === 0, resuming, config });
  const cmd = config.providers[prov].cmd;
  const cli = live.filter((r) => config.providers[r.provider]?.cmd === cmd).length;
  const accountLimit = accountCeilingOf(prov, config) ?? Infinity;
  if (mine.length >= cap || cli >= (config.limiti?.provider?.[cmd] ?? Infinity)) return false;
  if (t.priority !== 0 && account.length >= accountLimit) return false;
  return resuming || (scaledEstimate(prov, t.estimate, config) <= left - config.riserva && windowAdmits(prov, t, { b, budget, live, config, nowMs, consumi, historyFile }));
}

/**
 * The ceiling of a provider, decided by the author (`limiti` in config.json): the one of its model (`modello`: the entries
 * of `providers`) and the one of its CLI (`provider`: `claude`, `agy`), the lower; without `limiti`, `maxParalleli`.
 * A provider its plan does not include has ceiling 0.
 */
export function ceilingOf(provider, config = CONFIG) {
  if (!providerEnabled(provider, config)) return 0;
  const l = config.limiti ?? {};
  const cmd = config.providers?.[provider]?.cmd;
  return Math.min(config.maxParalleli ?? Infinity, l.modello?.[provider] ?? Infinity, l.provider?.[cmd] ?? Infinity);
}

/**
 * When the week of a provider reaches 100 % at the pace of the last days (`storia`: [{ t, residuo }] from `budget.json`):
 * the samples since the last refill (a residuo that went up is a reset), within `giorni`; undefined if it is not
 * being used (or there is too little to say).
 */
export function forecastEmpty(storia = [], nowMs = Date.now(), giorni = 3) {
  const recent = storia.filter((s) => nowMs - Date.parse(s.t) <= giorni * 86_400_000);
  let start = 0;
  for (let i = 1; i < recent.length; i++) if (recent[i].residuo > recent[i - 1].residuo) start = i;
  const seg = recent.slice(start);
  if (seg.length < 2) return undefined;
  const first = seg[0], last = seg.at(-1);
  const ms = Date.parse(last.t) - Date.parse(first.t);
  const used = first.residuo - last.residuo;
  if (ms < 3_600_000 || used <= 0) return undefined; // under an hour of samples the pace is noise
  return new Date(Date.parse(last.t) + (last.residuo / used) * ms).toISOString();
}

/** The next weekly reset of a provider: its weekly counter's (`/usage`), or the next `resetSettimanale`. */
export function weeklyResetOf(b = {}, conf = {}, nowMs = Date.now()) {
  const weekly = (b.contatori ?? []).filter((c) => c.finestra === 'settimana' && c.reset && Date.parse(c.reset) > nowMs).sort((x, y) => x.residuo - y.residuo)[0];
  if (weekly) return weekly.reset;
  const last = lastReset(conf.resetSettimanale, new Date(nowMs));
  return last && new Date(last.getTime() + 7 * 86_400_000).toISOString();
}

/**
 * The dynamic slots of a provider after a check: one more if the week would end after its reset (or it is not being used),
 * one less if before (never under 1); between 1 and the ceiling, and no more than its schedule needs (`domanda`, at least one).
 * Without a reset to compare with, they stay.
 */
export function nextSlot({ slot = 1, tetto = 1, previsione, reset, domanda = Infinity }) {
  if (!reset) return tetto < 1 ? 0 : Math.max(1, Math.min(slot, tetto));
  const after = !previsione || Date.parse(previsione) > Date.parse(reset);
  const next = after ? Math.max(slot, Math.min(slot + 1, Math.max(1, domanda))) : slot - 1;
  return tetto < 1 ? 0 : Math.max(1, Math.min(tetto, next));
}

/**
 * The schedule of each provider: the tasks it could run (in progress, ready) and those blocked only by other tasks of the
 * backlog; not the ones that wait for the author (`in attesa`, also through their dependencies).
 */
export function demandOf(queues) {
  const waiting = new Set(queues.inAttesa.map((t) => t.id));
  const blocked = new Map(queues.bloccati.map((t) => [t.id, t]));
  const waitsForAuthor = (id, seen = new Set()) => {
    if (waiting.has(id)) return true;
    const t = blocked.get(id);
    if (!t || seen.has(id)) return false;
    seen.add(id);
    return t.missing.some((d) => waitsForAuthor(d, seen));
  };
  const out = {};
  for (const t of [...queues.inCorso, ...queues.pronti, ...queues.bloccati.filter((t) => !waitsForAuthor(t.id))])
    if (t.provider) out[t.provider] = (out[t.provider] ?? 0) + 1;
  return out;
}

/**
 * At each check, for every provider: the sample of its week (`storia`, the last `giorniStoria` days, one every `usoSecondi`),
 * the forecast, the reset and its slots (moved at most once every `usoSecondi`). Writes into `budget`.
 */
export function updateSlots(budget, queues, { config = CONFIG, nowMs = Date.now() } = {}) {
  const demand = demandOf(queues);
  for (const [prov, conf] of Object.entries(config.providers)) {
    const b = (budget[prov] ??= { residuo: 100 });
    const storia = (b.storia ??= []);
    const keep = (config.giorniStoria ?? 7) * 86_400_000;
    const step = (config.usoSecondi ?? 300) * 1000;
    if (!storia.length || nowMs - Date.parse(storia.at(-1).t) >= step || storia.at(-1).residuo !== b.residuo) storia.push({ t: new Date(nowMs).toISOString(), residuo: b.residuo });
    b.storia = storia.filter((s) => nowMs - Date.parse(s.t) <= keep);
    b.tetto = ceilingOf(prov, config);
    b.previsione = forecastEmpty(b.storia, nowMs, config.giorniPrevisione ?? 3);
    b.resetSettimana = weeklyResetOf(b, conf, nowMs);
    b.domanda = demand[prov] ?? 0;
    if (b.slot === undefined) b.slot = b.tetto < 1 ? 0 : Math.max(1, Math.min(1, b.tetto));
    else if (!b.slotAggiornato || nowMs - Date.parse(b.slotAggiornato) >= step) {
      b.slot = nextSlot({ slot: b.slot, tetto: b.tetto, previsione: b.previsione, reset: b.resetSettimana, domanda: b.domanda });
      b.slotAggiornato = new Date(nowMs).toISOString();
    }
    b.slot = b.tetto < 1 ? 0 : Math.max(1, Math.min(b.slot, b.tetto));
  }
  return budget;
}

// --- The backlog -----------------------------------------------------------------------------------------------

/** Recognises whether a task requires browser verification from its text or pipeline line. */
export function taskNeedsBrowser(block) {
  const fattoQuando = /-\s*(?:Fatto quando|Quando è fatto|Quando è pronto):([\s\S]*?)(?=\n-\s*|\n#|$)/i.exec(block)?.[1] ?? '';
  const fare = /-\s*(?:Cosa\s+)?fare:([\s\S]*?)(?=\n-\s*|\n#|$)/i.exec(block)?.[1] ?? '';
  const pipe = /^- Pipeline:\s*(.+)$/m.exec(block)?.[1] ?? '';
  const title = block.split('\n')[0] ?? '';
  const fareMatches = /\bverifica(?:re)?\s+nel\s+browser\b/i.test(fare) && !/\b(?:un|i|dei|ogni|quel)\s+task\b/i.test(fare);
  const titleMatches = /\bverifica(?:re)?\s+nel\s+browser\b/i.test(title) && !/\b(?:un|i|dei|ogni|quel)\s+task\b/i.test(title);
  return /\bbrowser\b/i.test(pipe)
    || /\b(?:verifica(?:re)?\s+nel\s+browser|nel\s+browser|screenshot)\b/i.test(fattoQuando)
    || fareMatches
    || titleMatches;
}

/** Whether a provider has a browser available for tasks that require browser verification. */
export function providerHasBrowser(provider, config = CONFIG) {
  return Boolean(config.providers?.[provider]?.browser ?? provider === 'claude');
}

/**
 * The providers that can execute a task: only its own (ADR-0119), if its plan includes it and it has the browser the task
 * needs. There is no fallback: a task waits for its provider, and only the orchestrator or the author move it (`assegna`).
 */
export function allowedProviders(t, config = CONFIG) {
  if (!t.provider || !providerEnabled(t.provider, config)) return [];
  return t.needsBrowser && !providerHasBrowser(t.provider, config) ? [] : [t.provider];
}

/**
 * Changes what the author can change while the pipeline runs (ADR-0119, ADR-0408): the plans (`abbonamenti`), who may orchestrate
 * (`orchestrabile`, by provider) and the orchestrator's effort (`sforzoOrchestratore`, from its next turn). Validated, written to
 * config.json and applied to the configuration in memory. A config.json that does not read is left to whoever is writing it.
 */
export function updateConfig({ abbonamenti, orchestrabile, sforzoOrchestratore } = {}, opts) {
  const p = pathsOf(opts);
  const disk = readJson(p.configFile, undefined) ?? (fs.existsSync(p.configFile) ? undefined : structuredClone(p.config));
  if (!disk) throw new Error('config.json non si legge: correggilo prima di cambiarlo da qui');
  for (const [sub, nome] of Object.entries(abbonamenti ?? {})) {
    if (!p.config.piani?.[sub]?.[nome]) throw new Error(`Piano sconosciuto: ${sub} ${nome}`);
  }
  for (const [prov, value] of Object.entries(orchestrabile ?? {})) {
    if (!p.config.providers?.[prov] || typeof value !== 'boolean') throw new Error(`Valore non valido per ${prov}: ${value}`);
  }
  if (sforzoOrchestratore !== undefined && !ORCHESTRATOR_EFFORTS.includes(sforzoOrchestratore)) throw new Error(`Sforzo non valido per l'orchestratore: ${sforzoOrchestratore} (valori ammessi: ${ORCHESTRATOR_EFFORTS.join('|')})`);
  for (const target of [disk, p.config]) {
    if (abbonamenti) target.abbonamenti = { ...target.abbonamenti, ...abbonamenti };
    for (const [prov, value] of Object.entries(orchestrabile ?? {})) target.providers[prov].orchestrabile = value;
    if (sforzoOrchestratore) target.orchestra = { ...target.orchestra, sforzo: sforzoOrchestratore };
  }
  writeJson(p.configFile, disk);
  return { abbonamenti: p.config.abbonamenti, orchestrabili: Object.keys(p.config.providers).filter((k) => canOrchestrate(k, p.config)), sforzoOrchestratore: orchestratorEffort(p.config) };
}

const isTexts = (v) => Array.isArray(v) && v.every((x) => typeof x === 'string');
const isAmount = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;

/** Why a configuration cannot run the pipeline (undefined if it can): what a check or a launch would trip over (ADR-0408). */
export function configError(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return 'non è un oggetto';
  for (const k of ['base', 'prompt']) if (typeof c[k] !== 'string' || !c[k]) return `${k} non è un testo`;
  for (const k of ['maxParalleli', 'riserva', 'sogliaUnSolo', 'usoSecondi', 'attesaLimiteMinuti', 'controlloSecondi']) if (!isAmount(c[k])) return `${k} non è un numero`;
  if (c.controlloSecondi < 1) return 'controlloSecondi è sotto 1'; // the check would never wait
  if (c.intervalloLanciMinuti !== undefined && !isAmount(c.intervalloLanciMinuti)) return 'intervalloLanciMinuti non è un numero';
  const providers = Object.entries(c.providers ?? {});
  if (!providers.length) return 'mancano i providers';
  for (const [name, conf] of providers) {
    if (typeof conf?.cmd !== 'string' || !conf.cmd) return `providers.${name}.cmd non è un testo`;
    if (!isTexts(conf.args)) return `providers.${name}.args non è un elenco di testi`;
    if (!isTexts(conf.resume)) return `providers.${name}.resume non è un elenco di testi`;
    for (const k of ['sessioneNuova', 'livelli']) if (conf[k] !== undefined && !isTexts(conf[k])) return `providers.${name}.${k} non è un elenco di testi`;
    if (conf.sforzo !== undefined && !EFFORTS.includes(conf.sforzo)) return `providers.${name}.sforzo non è uno sforzo`;
    for (const k of ['ritmoSessione', 'durataSessioneOre']) if (conf[k] !== undefined && !isAmount(conf[k])) return `providers.${name}.${k} non è un numero`;
    try { new RegExp(conf.contatori ?? ''); } catch { return `providers.${name}.contatori non è un'espressione`; }
  }
  for (const [kind, list] of Object.entries(c.limiti ?? {})) {
    if (kind === 'browser') {
      if (!isAmount(list)) return 'limiti.browser non è un numero';
      continue;
    }
    if (!list || typeof list !== 'object' || Array.isArray(list)) return `limiti.${kind} non è un oggetto`;
    for (const [k, v] of Object.entries(list)) if (!isAmount(v)) return `limiti.${kind}.${k} non è un numero`;
  }
  if (c.orchestra?.sforzo !== undefined && !ORCHESTRATOR_EFFORTS.includes(c.orchestra.sforzo)) return `orchestra.sforzo non è uno fra ${ORCHESTRATOR_EFFORTS.join(', ')}`;
  if (c.orchestra?.ordine !== undefined && !isTexts(c.orchestra.ordine)) return 'orchestra.ordine non è un elenco di testi';
  return undefined;
}

/** The names of what differs between two configurations, two levels deep (`providers.claude`, `limiti.conto`, `riserva`). */
export function configChanges(a = {}, b = {}) {
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const isMap = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
  const keys = (x, y) => [...new Set([...Object.keys(x), ...Object.keys(y)])];
  return keys(a, b).filter((k) => !same(a[k], b[k]))
    .flatMap((k) => (isMap(a[k]) && isMap(b[k]) ? keys(a[k], b[k]).filter((n) => !same(a[k][n], b[k][n])).map((n) => `${k}.${n}`) : [k]));
}

const configRead = new Map([[CONFIG_FILE, { text: CONFIG_TEXT }]]); // file → its text at the last read, and what was wrong with it

/**
 * Rereads config.json whole (ADR-0408), at every check of `esegui` and at every turn of the orchestrator: models, arguments,
 * efforts, ceilings and plans hold from the next launch or turn. The object in memory stays the same one (the generator and the
 * web page hold it). A file that does not read or could not run the pipeline (a merge half done, a slip) leaves the configuration
 * of before, with one line in the diary for each such text.
 */
export function refreshConfig({ file = CONFIG_FILE, config = CONFIG, say: sayFn = say } = {}) {
  const last = configRead.get(file);
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch { /* not there now */ }
  if (last && last.text === text) return { changed: [], error: last.error };
  let disk;
  let error;
  if (text === undefined) error = 'non si apre';
  else {
    try { disk = JSON.parse(text); } catch (e) { error = `JSON rotto: ${String(e.message).split('\n')[0]}`; }
    error ??= configError(disk);
  }
  configRead.set(file, { text, error });
  if (error) {
    sayFn(`config.json non vale (${error}): resto sulla configurazione di prima`);
    return { changed: [], error };
  }
  const changed = configChanges(config, disk);
  for (const k of Object.keys(config)) if (!(k in disk)) delete config[k];
  Object.assign(config, disk);
  if (changed.length) sayFn(`config.json riletto (${changed.join(', ')}): vale dal prossimo lancio e dal prossimo turno, i task in corso restano com'erano`);
  else if (last?.error) sayFn('config.json vale di nuovo');
  return { changed };
}

/** Every task of the backlog: id, title, status, dependencies, the `- Pipeline:` line if the planner wrote one, the `- Step:` line if it has a step. */
export function parseBacklog(text) {
  const tasks = [];
  const blocks = text.split(/^(?=### )/m).filter((b) => b.startsWith('### '));
  for (const block of blocks) {
    const header = block.split('\n', 1)[0];
    const m = /^### (T\d+[a-z]?) · (.+?)(?: — (.*))?$/.exec(header);
    if (!m) continue;
    const [, id, title, tail = ''] = m;
    const deps = new Set();
    for (const d of block.matchAll(/(?:dipende da|dipendenze:|dopo)\s*:?\s*([^)\n;.]*)/gi)) {
      const clause = d[1].replace(/\b(T\d+)([a-z])-(?:\1)?([a-z])\b/g, (r, p, a, b) =>
        a <= b ? Array.from({ length: b.charCodeAt(0) - a.charCodeAt(0) + 1 }, (_, i) => p + String.fromCharCode(a.charCodeAt(0) + i)).join(' ') : r,
      );
      for (const t of clause.matchAll(/T\d+[a-z]?/g)) if (!new RegExp(`^${id}[a-z]?$`).test(t[0])) deps.add(t[0]); // not itself nor its sub-tasks (T6 ≠ T63)
    }
    const pipe = /^- Pipeline:\s*(.+)$/m.exec(block);
    const info = pipe ? parsePipelineLine(pipe[1]) : {};
    const stepLine = /^- Step:\s*(\d+)\s*$/m.exec(block);
    if (stepLine) info.step = Number(stepLine[1]);
    const needsBrowser = Boolean(info.needsBrowser || taskNeedsBrowser(block));
    // A header that lists sub-tasks («T56a `fatto`, T56b `da fare`») gives one task per sub-task.
    const subs = [...tail.matchAll(/(T\d+[a-z])\s+`([^`]+)`/g)];
    if (subs.length) {
      for (const [, sub, status] of subs) tasks.push({ id: sub, title, status, deps: [...deps].filter((d) => d !== sub), ...info, needsBrowser, parent: id });
    } else {
      // Without a status in backticks the tail says what the task is («spezzato in T43a-T43c»): not runnable by itself.
      const status = /`([^`]+)`/.exec(tail)?.[1] ?? (tail.trim() || 'da fare');
      const commit = /`([0-9a-f]{7,40})`/.exec(tail)?.[1]; // «`fatto` (`0e14809`)»: the task's commit, for the web page
      tasks.push({ id, title, status, deps: [...deps], ...info, needsBrowser, ...(commit ? { commit } : {}) });
    }
  }
  return tasks;
}

/** `claude · sforzo max · stima 4% · approvato · priorità 2` → { provider, sforzo?, estimate, approved, priority, needsBrowser }. */
export function parsePipelineLine(line) {
  const parts = line.split('·').map((s) => s.trim().toLowerCase());
  const out = { provider: undefined, estimate: undefined, approved: false, priority: 100, needsBrowser: false };
  for (const p of parts) {
    if (CONFIG.providers[p]) out.provider = p;
    else if (/^sforzo\s+\S+$/.test(p) && EFFORTS.includes(p.split(/\s+/)[1])) out.sforzo = p.split(/\s+/)[1];
    else if (/^stima\s+[\d.]+\s*%$/.test(p)) out.estimate = Number(/[\d.]+/.exec(p)[0]);
    else if (p === 'approvato') out.approved = true;
    else if (/^priorit[àa]\s+\d+$/.test(p)) out.priority = Number(/\d+/.exec(p)[0]);
    else if (p === 'browser') out.needsBrowser = true;
  }
  return out;
}

export const loadTasks = () => parseBacklog(fs.readFileSync(BACKLOG_FILE, 'utf8'));
const isDone = (s) => s.startsWith('fatto');
const DA_CAPO = 'da capo';

// --- Budget and limits -----------------------------------------------------------------------------------------

/**
 * The counters of a provider from its `/usage` (both windows, 5 hours and weekly; Gemini one per model group):
 * [{ nome, finestra: '5h' | 'settimana', residuo (%), reset (ISO) }], or undefined if the CLI does not answer.
 */
export function parseUsage(provider, text) {
  const counters = [];
  if (provider === 'claude') {
    // «Current week (all models): 99% used · resets Oct 29, 5pm (Europe/Rome)»
    for (const m of text.matchAll(/^Current (session|week[^:]*):\s*(\d+)% used · resets (.+)$/gm))
      counters.push({ nome: m[1], finestra: m[1] === 'session' ? '5h' : 'settimana', residuo: 100 - Number(m[2]), reset: localDate(m[3]) });
  } else {
    // «Gemini Models<TAB>Weekly Limit Remaining<TAB>100%<TAB>2026-11-04T18:44:53Z»
    for (const line of text.split('\n')) {
      const [nome, label, pct, reset] = line.split('\t').map((s) => s?.trim());
      if (!/%$/.test(pct ?? '')) continue;
      counters.push({ nome, finestra: /five hour/i.test(label) ? '5h' : 'settimana', residuo: Number(pct.slice(0, -1)), reset: isoOrUndefined(reset) });
    }
  }
  return counters.length ? counters : undefined;
}

const isoOrUndefined = (text) => { const d = new Date(text ?? NaN); return Number.isNaN(d.getTime()) ? undefined : d.toISOString(); };

/** «Oct 29, 12:10am (Europe/Rome)» or «5pm» in the machine's time zone (the CLI's), as ISO. */
function localDate(text) {
  const m = /(?:([A-Z][a-z]{2}) (\d+),?\s*)?(\d+)(?::(\d+))?\s*(am|pm)/i.exec(text);
  if (!m) return undefined;
  const d = new Date();
  if (m[1]) d.setMonth(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(m[1]), Number(m[2]));
  d.setHours((Number(m[3]) % 12) + (m[5].toLowerCase() === 'pm' ? 12 : 0), Number(m[4] ?? 0), 0, 0);
  if (d < new Date(Date.now() - 86_400_000)) d.setFullYear(d.getFullYear() + 1); // December → January
  return d.toISOString();
}

/**
 * Every counter of a provider's CLI (`tutti`: in Antigravity one per model group, also the ones the pipeline does not use)
 * and the ones that decide for it (`contatori`, matching `contatori` in config.json). One `/usage` per CLI per read.
 */
function readUsage(provider, cache, config = CONFIG) {
  const conf = config.providers[provider];
  try {
    if (!cache.has(conf.cmd)) {
      const text = execFileSync(conf.cmd, ['-p', '/usage'], { encoding: 'utf8', timeout: 120_000, env: { ...withoutApiKeys(process.env), MSYS_NO_PATHCONV: '1' }, windowsHide: true });
      cache.set(conf.cmd, parseUsage(conf.cmd === 'claude' ? 'claude' : 'gemini', text));
    }
    const all = cache.get(conf.cmd);
    return all && { tutti: all, contatori: all.filter((c) => new RegExp(conf.contatori ?? '.').test(c.nome)) };
  } catch { return undefined; }
}

/**
 * The budget of each provider: its counters read from `/usage` (at most every `usoSecondi`); `residuo` is the lowest
 * weekly one, `sessione` the lowest 5-hour one; an empty counter stops the provider until it resets. Without counters,
 * the remaining share set by hand (`budget`), refilled at `resetSettimanale`.
 */
const lowest = (counters, w) => Math.min(100, ...counters.filter((c) => c.finestra === w).map((c) => c.residuo));

/**
 * Computes residuo and sessione from counters for a provider.
 * When a provider has no 5-hour window (finestra5h === false, or no '5h' counters),
 * its session limit is based on its weekly limit.
 */
export function computeBudget(provider, conf = CONFIG.providers?.[provider], counters = []) {
  const residuo = lowest(counters, 'settimana');
  const has5h = conf?.finestra5h !== false && counters.some((c) => c.finestra === '5h');
  const sessione = has5h ? lowest(counters, '5h') : residuo;
  return { residuo, sessione };
}

export function loadBudget({ read = true, config = CONFIG, budgetFile = BUDGET, usageReader = readUsage, skipUsage } = {}) {
  const budget = readJson(budgetFile, {});
  const cache = new Map();
  for (const [prov, conf] of Object.entries(config.providers)) {
    const b = (budget[prov] ??= { residuo: 100, aggiornato: now() });
    if (read && !skipUsage?.(prov) && !(b.letto && Date.now() - Date.parse(b.letto) < config.usoSecondi * 1000)) {
      const usage = usageReader(prov, cache, config);
      if (usage) {
        const { residuo, sessione } = computeBudget(prov, conf, usage.contatori);
        const letto = now();
        Object.assign(b, { ...usage, letto, residuo, sessione });
        const has5h = conf.finestra5h !== false && (usage.contatori ?? []).some((c) => c.finestra === '5h');
        if (has5h) {
          const lettoMs = Date.parse(letto);
          const storia5h = Array.isArray(b.storiaSessione) ? b.storiaSessione : [];
          if (!storia5h.length || storia5h.at(-1).t !== letto) storia5h.push({ t: letto, sessione });
          b.storiaSessione = storia5h.filter((s) => lettoMs - Date.parse(s.t) <= SESSION_HISTORY_MS);
        }
      }
    }
    const isWeeklyOnly = conf.finestra5h === false || (b.contatori && !b.contatori.some((c) => c.finestra === '5h'));
    if (isWeeklyOnly) b.sessione = b.residuo;
    if (b.contatori && b.letto && Date.now() - Date.parse(b.letto) < config.usoSecondi * 2000) {
      const empty = b.contatori.filter((c) => c.residuo <= (c.finestra === 'settimana' ? config.riserva : 0) && c.reset);
      b.fermoFino = empty.length ? empty.map((c) => c.reset).sort().at(-1) : b.fermoFino && new Date(b.fermoFino) > new Date() ? b.fermoFino : undefined;
      continue;
    }
    const reset = lastReset(conf.resetSettimanale);
    if (reset && new Date(b.aggiornato) < reset) Object.assign(b, { residuo: 100, sessione: 100, aggiornato: now(), fermoFino: undefined });
    if (b.sospeso && !isSuspended(b)) delete b.sospeso;
  }
  return budget;
}

/**
 * Whether a provider is currently suspended by the orchestrator (no new tasks): either indefinite (`true`), or until a date.
 */
export function isSuspended(b, nowMs = Date.now()) {
  if (!b || !b.sospeso) return false;
  if (b.sospeso === true) return true;
  if (typeof b.sospeso === 'string') {
    const ms = Date.parse(b.sospeso);
    return isNaN(ms) ? true : ms > nowMs;
  }
  if (typeof b.sospeso === 'object') {
    if (b.sospeso.fino) {
      const ms = Date.parse(b.sospeso.fino);
      return isNaN(ms) ? true : ms > nowMs;
    }
    return true;
  }
  return false;
}

/**
 * Suspends a provider: no new tasks will be dispatched to it until reactivated or until `finoA`.
 * Writes to budget.json and logs to diary.
 */
export function suspendProvider(provider, finoA, opts) {
  const p = pathsOf(opts);
  const conf = p.config.providers?.[provider] ?? CONFIG.providers?.[provider];
  if (!conf) throw new Error(`Provider sconosciuto: ${provider}`);
  const b = readJson(p.budget, {});
  const provBudget = (b[provider] ??= { residuo: 100, aggiornato: now() });
  let finoIso;
  if (finoA) {
    const ms = Date.parse(finoA);
    if (isNaN(ms)) throw new Error(`Data non valida: ${finoA}`);
    finoIso = new Date(ms).toISOString();
  }
  provBudget.sospeso = finoIso ?? true;
  writeJson(p.budget, b);
  say(finoIso ? `${provider}: sospeso fino a ${finoIso}` : `${provider}: sospeso`, p.report);
  return { provider, sospeso: provBudget.sospeso };
}

/**
 * Reactivates a suspended provider: allows new tasks to be dispatched to it again.
 * Writes to budget.json and logs to diary.
 */
export function resumeProvider(provider, opts) {
  const p = pathsOf(opts);
  const conf = p.config.providers?.[provider] ?? CONFIG.providers?.[provider];
  if (!conf) throw new Error(`Provider sconosciuto: ${provider}`);
  const b = readJson(p.budget, {});
  const provBudget = b[provider];
  if (provBudget) {
    delete provBudget.sospeso;
  }
  writeJson(p.budget, b);
  say(`${provider}: riattivato`, p.report);
  return { provider, sospeso: false };
}

/** The last weekly reset before now, from «giorno ora» (`gio 09:00`). */
function lastReset(spec, from = new Date()) {
  if (!spec) return undefined;
  const days = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
  const [day, hm = '00:00'] = spec.split(/\s+/);
  const [h, min] = hm.split(':').map(Number);
  const d = new Date(from);
  d.setHours(h, min, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() - days.indexOf(day) + 7) % 7));
  if (d > from) d.setDate(d.getDate() - 7);
  return d;
}

/**
 * What the CLI itself said in its output, never the model's answer (T423): a word like «quota» or «429» in a program the
 * model wrote is not a limit. The output is the CLI's JSON (one object or one event per line, or an array of events) with its
 * stderr: a `result` or an answer of agy that says it went well settles it (nothing said); otherwise what is not JSON (the
 * CLI's own lines, stderr), the text of an error `result`, the `error` of an answer that failed, a `rate_limit_event` that
 * refuses and the system events after `init`. What the model wrote (`assistant`, `user`, a successful `result`) is never read.
 */
export function cliSaid(output) {
  const said = [];
  let fine = false;
  const see = (v) => {
    if (Array.isArray(v)) { v.forEach(see); return; }
    if (!v || typeof v !== 'object') return;
    if (v.type === 'result' || 'status' in v && !v.type) {
      const failed = v.type === 'result' ? v.is_error === true : v.status !== 'SUCCESS';
      if (!failed) { fine = true; return; }
      for (const k of ['error', 'subtype', ...(v.type === 'result' ? ['result'] : ['status'])]) if (typeof v[k] === 'string') said.push(v[k]);
      return;
    }
    if (v.type === 'rate_limit_event') {
      const info = v.rate_limit_info ?? {};
      if (info.status === 'rejected') said.push(`usage limit reached${Number.isInteger(info.resetsAt) ? `|${info.resetsAt}` : ''}`);
      return;
    }
    if (v.type === 'system' && v.subtype !== 'init') { said.push(JSON.stringify(v)); return; }
    if (!v.type && typeof v.error === 'string') said.push(v.error);
  };
  const text = String(output ?? '');
  let whole;
  try { whole = JSON.parse(text); } catch { whole = undefined; }
  // A JSON written on more lines is one answer: its lines are not the CLI's.
  if (whole && typeof whole === 'object') see(whole);
  else for (const line of text.split('\n')) {
    let v;
    try { v = JSON.parse(line); } catch { v = undefined; }
    if (v && typeof v === 'object') see(v);
    else if (line.trim()) said.push(line);
  }
  return fine ? '' : said.join('\n');
}

/** Recognises the message of a usage limit in a CLI's output; gives when it resets, if it says so. Give it what the CLI said (`cliSaid`), not the answer. */
export function usageLimit(output, from = new Date()) {
  if (!/usage limit|limit reached|hit your (?:[\w-]+ )?limit|rate limit|quota|resource_exhausted|capacity exhausted|\b429\b/i.test(output)) return undefined;
  const epoch = /\|(\d{10})\b/.exec(output);
  if (epoch) return new Date(Number(epoch[1]) * 1000);
  // «Resets in 2h15m20s», «45m», «20s», «2d3h»: from now plus that duration, plus the margin minute.
  const dur = /\bresets?\s+(?:in|after)\s+((?:\d+\s*[dhms](?![a-z])\s*)+)/i.exec(output);
  if (dur) {
    const unit = { d: 86_400_000, h: 3_600_000, m: 60_000, s: 1000 };
    let ms = 0;
    for (const [, n, u] of dur[1].matchAll(/(\d+)\s*([dhms])/gi)) ms += Number(n) * unit[u.toLowerCase()];
    return new Date(from.getTime() + ms + 60_000);
  }
  // «resets 10pm», «resets 9:30am», «resets Dec 24, 5pm»: the next time it is that hour (local time), a minute after.
  const at = /resets\s+(?:([A-Z][a-z]{2})\s+(\d{1,2}),?\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i.exec(output);
  if (at) {
    const d = new Date(from);
    if (at[1]) {
      const mIdx = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(at[1].toLowerCase());
      if (mIdx >= 0) d.setMonth(mIdx, Number(at[2]));
    }
    d.setHours((Number(at[3]) % 12) + (at[5].toLowerCase() === 'pm' ? 12 : 0), Number(at[4] ?? 0), 0, 0);
    if (at[1]) {
      if (d.getTime() < from.getTime() - 86_400_000) d.setFullYear(d.getFullYear() + 1);
    } else if (d <= from) {
      d.setDate(d.getDate() + 1);
    }
    return new Date(d.getTime() + 60_000);
  }
  return new Date(from.getTime() + CONFIG.attesaLimiteMinuti * 60_000);
}

// --- The plan --------------------------------------------------------------------------------------------------

/**
 * Whether a run no longer stands for its task, which then starts over (new worktree, branch and conversation): one already
 * turned into the state `da capo` (`retireRun`), or one already integrated whose task is not closed (its block went back to
 * `da fare`: its worktree and branch are gone). A closed task keeps its run; one still working is followed to its end.
 */
export function startsOver(run, t) {
  if (!run) return false;
  return run.stato === DA_CAPO || (Boolean(run.integrato) && run.stato !== 'in corso' && Boolean(t) && !isDone(t.status));
}

/** What stays of a run that gives way to a new one: what `dossier` and `traccia` say of it. */
const pastAttempt = (r) => ({ provider: r.provider, ...(r.sforzo ? { sforzo: r.sforzo } : {}), tentativi: r.tentativi, stato: r.stato, inizio: r.inizio, fine: r.fine, integrato: r.integrato, esito: r.esito, browser: r.browser, ...(r.confine ? { confine: r.confine } : {}), sessione: r.sessione, dir: r.dir, log: r.log });

/** The run that waits to start over: no worktree, no conversation, attempts from zero, the old ones in `precedenti`. */
export function retireRun(run) {
  if (run.stato === DA_CAPO) return run;
  return { id: run.id, provider: run.provider, ...(run.sforzo ? { sforzo: run.sforzo } : {}), stima: run.stima, stato: DA_CAPO, tentativi: 0, precedenti: [...(run.precedenti ?? []), pastAttempt(run)] };
}

/** The log of a run's attempt; a run that started over does not overwrite the logs of the one before. */
const runLog = (logs, r) => path.join(logs, `${r.id}.${r.precedenti?.length ? `d${r.precedenti.length}.` : ''}${r.tentativi}.log`);

/** One line on an attempt that gave way to a new one. */
const attemptLine = (a) => `tentativo di prima: ${a.provider}${a.sforzo ? `, sforzo ${a.sforzo}` : ''}, ${a.tentativi} tentativo/i, ${a.stato}${a.integrato ? `, integrato il ${a.integrato}` : ''}${a.esito ? ` — ${a.esito}` : ''}${a.sessione ? ` · sessione ${a.sessione}` : ''}${a.log ? ` · log ${a.log}` : ''}`;

/** Tasks by queue: running, ready (dependencies done, approved, a provider and an estimate), waiting, blocked. */
export function plan(tasks, runs, budget, only) {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const open = tasks.filter((t) => !isDone(t.status));
  const queues = { inCorso: [], daIntegrare: [], pronti: [], daApprovare: [], daStimare: [], bloccati: [], inAttesa: [] };
  for (const t of open) {
    const run = startsOver(runs[t.id], t) ? undefined : runs[t.id];
    if (run && run.stato !== 'finito') { queues.inCorso.push(t); continue; }
    if (run && !run.integrato) { queues.daIntegrare.push({ ...t, provider: run.provider, title: `${t.title} — ${run.esito}` }); continue; }
    if (t.status.startsWith('in attesa')) { queues.inAttesa.push(t); continue; }
    if (!t.status.startsWith('da fare')) continue; // in corso by hand, or split into sub-tasks
    // A dependency without a block of its own (T53a) is its parent's (T53).
    const missing = t.deps.map((d) => (byId.has(d) ? d : d.replace(/[a-z]$/, ''))).filter((d) => byId.has(d) && !isDone(byId.get(d).status));
    if (missing.length) { queues.bloccati.push({ ...t, missing }); continue; }
    if (!t.provider || t.estimate === undefined) { queues.daStimare.push(t); continue; }
    if (t.needsBrowser && !providerHasBrowser(t.provider, CONFIG)) {
      queues.bloccati.push({ ...t, missing: ['provider con browser (claude)'] });
      continue;
    }
    if (!providerEnabled(t.provider, CONFIG)) {
      queues.bloccati.push({ ...t, missing: [`${t.provider} non è nel piano attivo (assegna o cambia piano)`] });
      continue;
    }
    if (!t.approved && CONFIG.approvazione === 'manuale') { queues.daApprovare.push(t); continue; }
    if (only && t.provider !== only) continue;
    queues.pronti.push(t);
  }
  queues.pronti.sort((a, b) => a.priority - b.priority);
  return queues;
}

const describe = (b, prov, config = CONFIG) => {
  const accLimit = prov ? accountCeilingOf(prov, config) : undefined;
  const acc = accLimit !== undefined ? ` (conto ${accountOf(prov, config)}: ${accLimit})` : '';
  return `settimana ${b.residuo} %, 5 ore ${b.sessione ?? '?'} %${b.fermoFino ? `, fermo fino a ${b.fermoFino}` : ''}${isSuspended(b) ? (typeof b.sospeso === 'string' && !isNaN(Date.parse(b.sospeso)) ? `, sospeso fino a ${b.sospeso}` : (b.sospeso?.fino ? `, sospeso fino a ${b.sospeso.fino}` : ', sospeso')) : ''}` +
    `; tetto ${b.tetto ?? '?'}${acc}, slot ${b.slot ?? '?'}${b.domanda !== undefined ? ` (task in programma ${b.domanda})` : ''}, esaurimento previsto ${b.previsione ?? 'mai a questo ritmo'}, reset ${b.resetSettimana ?? '?'}`;
};

export function writePlan(queues, budget, opts) {
  const p = pathsOf(opts);
  const runs = opts?.runs ?? readJson(p.runs, {});
  const nowMs = opts?.nowMs ?? Date.now();
  const liveRuns = Object.values(runs).filter((r) => r?.stato === 'in corso');
  const runNote = (t) => {
    const r = runs[t.id];
    if (r?.stato === 'in corso' && r.limiteInCorso?.fino) return ` (fermo sul limite, riprende dopo le ${formatLocalClock(r.limiteInCorso.fino, nowMs)})`;
    if (r?.stato === 'in corso' && r.reteInCorso) return ' (fermo per la rete, riprende quando torna)';
    if (r?.stato === 'sospeso' && r.motivoSospensione === 'guardia') {
      const when = r.fermoFino ? ` al reset delle ${formatClockHM(r.fermoFino, nowMs)}` : ' al reset';
      return ` (sospeso dalla guardia finestra, riprende${when})`;
    }
    return '';
  };
  const line = (t, inCorso = false) => `- **${t.id}** ${t.title}${t.provider ? ` — ${t.provider} (${modelOf(t.provider, p.config)})${t.sforzo ? `, sforzo ${t.sforzo}` : ''}, ${t.estimate ?? '?'} %` : ''}${t.missing ? ` (aspetta ${t.missing.join(', ')})` : ''}${inCorso ? runNote(t) : ''}`;
  const section = (title, list, inCorso = false) => `## ${title} (${list.length})\n\n${list.map((t) => line(t, inCorso)).join('\n') || '_nessuno_'}\n`;
  const forecastNote = (prov, b) => {
    const fc = windowForecast(prov, { estimate: 1, priority: 10 }, { b, budget, live: liveRuns, config: p.config, nowMs, consumi: opts?.consumi, historyFile: p.history });
    return fc ? `\n  - previsione 5h (con un nuovo ${prov}): ${fc.frase} (ritmo conto ${round1(fc.ritmoConto)} %/h, avanzo minimo ${fc.avanzoMinimo} %)` : '';
  };
  const budgets = Object.entries(budget).map(([prov, b]) => `- **${prov}** (${modelOf(prov, p.config)}): ${describe(b, prov, p.config)}${b.letto ? ` (letto da /usage il ${b.letto})` : ' (impostato a mano)'}` +
    (b.contatori ?? []).map((c) => `\n  - ${c.nome}, ${c.finestra}: ${c.residuo} % residuo, reset ${c.reset}`).join('') + forecastNote(prov, b)).join('\n');
  const text = `# Il piano della pipeline\n\n> Generato da \`node tools/pipeline/pipeline.mjs stato\` il ${now()}: non modificarlo a mano,\n> la fonte è \`docs/plans/backlog.md\` (righe \`- Pipeline:\`).\n\n## Budget\n\nOrchestratore: **${orchestrator(opts)}** (sotto il ${p.config.sogliaUnSolo} % nessun task su di lui; si cambia con \`orchestratore <provider>\`).\n\nModalità dei lanci: **${describeMode(modeOf(opts))}** (\`modalita manuale|automatica\`, T641).\n\n${budgets}\n\n` +
    [['In corso', queues.inCorso, true], ['Finiti, da guardare e integrare (`integra Txx`)', queues.daIntegrare], ['Pronti, in ordine di priorità', queues.pronti], ['Da approvare (provider e stima proposti)', queues.daApprovare],
      ['Da stimare (manca la riga `- Pipeline:`)', queues.daStimare], ['Bloccati da dipendenze', queues.bloccati], ['In attesa dell\'autore', queues.inAttesa]]
      .map(([t, l, ic]) => section(t, l, ic)).join('\n');
  fs.mkdirSync(path.dirname(p.plan), { recursive: true });
  fs.writeFileSync(p.plan, text);
}

// --- Worktrees -------------------------------------------------------------------------------------------------

function worktrees(cwd = REPO) {
  const out = git(['worktree', 'list', '--porcelain'], cwd);
  return out.split(/\n\n/).map((b) => ({ path: /^worktree (.+)$/m.exec(b)?.[1], branch: /^branch refs\/heads\/(.+)$/m.exec(b)?.[1] })).filter((w) => w.path);
}

export const REQUIRED_BINS = ['vitest', 'vite', 'vite-node', 'tsc'];

/** The base worktree directory (where the shared `node_modules` lives). */
export function baseDir(cwd = REPO) {
  try { return worktrees(cwd).find((w) => w.branch === CONFIG.base)?.path ?? cwd; } catch { return cwd; }
}

/**
 * Ensures `node_modules/.bin` in the base directory exists and has `vitest`, `vite`, `vite-node` and `tsc`; if missing
 * or incomplete, runs `npm rebuild --ignore-scripts` there and logs a diary line. Never runs in a worktree whose
 * `node_modules` is a junction (npm could replace it), and never throws on failure.
 */
export function ensureBins(baseOrOpts, maybeOpts) {
  const opts = typeof baseOrOpts === 'string' ? { base: baseOrOpts, ...maybeOpts } : (baseOrOpts ?? {});
  const base = opts.base ?? baseDir();
  const npm = opts.npm ?? 'npm';
  const run = opts.run;
  const report = opts.report ?? REPORT;
  const nm = path.join(base, 'node_modules');
  let stat;
  try { stat = fs.lstatSync(nm); } catch { return { ok: true, skipped: 'no-node-modules' }; }
  if (stat.isSymbolicLink()) return { ok: true, skipped: 'junction' };
  if (!stat.isDirectory()) return { ok: true, skipped: 'not-directory' };
  const binDir = path.join(nm, '.bin');
  const hasBin = (name) => fs.existsSync(path.join(binDir, name)) || fs.existsSync(path.join(binDir, `${name}.cmd`));
  const missing = REQUIRED_BINS.filter((b) => !hasBin(b));
  if (!missing.length) return { ok: true, rebuilt: false };
  try {
    const res = run
      ? run(npm, ['rebuild', '--ignore-scripts'], { cwd: base })
      : spawnSync(`${/[\\/\s]/.test(npm) ? `"${npm}"` : npm} rebuild --ignore-scripts`, { cwd: base, encoding: 'utf8', shell: true, windowsHide: true });
    if (res?.error) throw res.error;
    if (typeof res?.status === 'number' && res.status !== 0) {
      const msg = String(res.stderr || res.stdout || '').trim().split('\n')[0] || `codice ${res.status}`;
      say(`ensureBins: npm rebuild --ignore-scripts non riuscito in ${base} (${msg})`, report);
      return { ok: false, missing, error: msg };
    }
    say(`ensureBins: node_modules/.bin ricostruito in ${base} (mancavano: ${missing.join(', ')})`, report);
    return { ok: true, rebuilt: true, missing };
  } catch (e) {
    const msg = String(e?.message ?? e).split('\n')[0];
    say(`ensureBins: npm rebuild --ignore-scripts non riuscito in ${base} (${msg})`, report);
    return { ok: false, missing, error: msg };
  }
}

/** The worktree of a task: `.claude/worktrees/<id>` of the main repository, branch `task/<id>` from the base. */
function taskWorktree(id) {
  const branch = `task/${id}`;
  const existing = worktrees().find((w) => w.branch === branch);
  if (existing && fs.existsSync(existing.path)) return { dir: existing.path, branch };
  // A folder taken away by hand: git still remembers it and would refuse the branch.
  if (existing) git(['worktree', 'prune']);
  const main = path.resolve(git(['rev-parse', '--path-format=absolute', '--git-common-dir']), '..');
  const dir = path.join(main, '.claude', 'worktrees', id.toLowerCase());
  const exists = git(['branch', '--list', branch]) !== '';
  git(['worktree', 'add', dir, ...(exists ? [branch] : ['-b', branch, CONFIG.base])]);
  // node_modules of the base, shared through a junction (no install per task).
  const base = baseDir();
  ensureBins({ base });
  const nm = path.join(base, 'node_modules');
  if (fs.existsSync(nm) && !fs.existsSync(path.join(dir, 'node_modules'))) fs.symlinkSync(nm, path.join(dir, 'node_modules'), 'junction');
  return { dir, branch };
}

// --- Running a task --------------------------------------------------------------------------------------------

function taskPrompt(t, wt) {
  return CONFIG.prompt.replaceAll('{id}', t.id).replaceAll('{dir}', wt.dir).replaceAll('{branch}', wt.branch).replaceAll('{base}', CONFIG.base);
}

const readText = (file) => { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } };

export const TASK_CONTEXT = '.pipeline-task.md';
const CONTEXT_DOSSIERS = 5;
const CONTEXT_DOSSIER_CHARS = 4000;

/**
 * What an agent needs of the backlog, without the backlog (ADR-0119): the block of its task, the dossiers of the tasks it
 * depends on or comes from (each cut, the others named), the rules of the shared environment from the README.
 */
export function taskContext(t, opts) {
  const p = pathsOf(opts);
  const text = readText(p.backlog);
  const block = taskBlock(text, t.id) ?? taskBlock(text, t.id.replace(/[a-z]$/, '')) ?? '(non c\'è nel backlog)';
  const named = [...block.matchAll(/(?:nasce da|dossier)\s+(T\d+[a-z]?)/gi)].map((m) => m[1]);
  const related = [...new Set([...(t.deps ?? []), ...(t.parent ? [t.parent] : []), ...named])].filter((id) => id !== t.id);
  const dossiers = related.slice(0, CONTEXT_DOSSIERS).map((id) => {
    let md;
    try { md = dossierOf(id, opts).markdown; } catch { return `(dossier di ${id} non disponibile)`; }
    return md.length > CONTEXT_DOSSIER_CHARS ? `${md.slice(0, CONTEXT_DOSSIER_CHARS)}\n\n… tagliato: \`node tools/pipeline/pipeline.mjs dossier ${id}\`` : md;
  });
  const others = related.slice(CONTEXT_DOSSIERS);
  const rules = /^## Regole per chi esegue un task[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(readText(path.join(p.repo, 'docs', 'pipeline', 'README.md')))?.[1]?.trim();
  return [
    `# Il tuo task: ${t.id}`,
    '',
    'Generato dalla pipeline al lancio. Non committarlo. Qui c\'è ciò che ti serve del backlog: `docs/plans/backlog.md` non si legge e non si modifica.',
    '',
    block.trim(),
    '',
    '# I task collegati',
    '',
    ...(dossiers.length ? dossiers.flatMap((d) => [d, '']) : ['Nessuno.', '']),
    ...(others.length ? [`Altri, con \`node tools/pipeline/pipeline.mjs dossier <Txx>\`: ${others.join(', ')}.`, ''] : []),
    '# Le regole dell\'ambiente condiviso',
    '',
    rules ?? 'Vedi `docs/pipeline/README.md`, «Regole per chi esegue un task».',
    '',
  ].join('\n');
}

/**
 * A line of `consumi.jsonl`: what a finished run cost; `sforzo` tells what `max` and `extra` cost against the others; `daCapo`, how
 * many runs came before one started from scratch, for the tasks redone; `confine`, how much the task touched kernel vs seed (ADR-0414).
 */
export function consumptionRow(run, out, dopo, config = CONFIG) {
  return { task: run.id, provider: run.provider, ...(run.sforzo ? { sforzo: run.sforzo } : {}), piano: planOf(run.provider, config)?.nome, stima: run.stima, prima: run.prima, dopo, costoUsd: out.cost, minuti: Math.round((Date.parse(run.fine) - Date.parse(run.inizio)) / 60000), tentativi: run.tentativi,
    ...(run.precedenti?.length ? { daCapo: run.precedenti.length } : {}),
    ...(run.confine ? { confine: run.confine } : {}),
    esito: run.esito, data: run.fine };
}

// --- Boundary (kernel vs seed, T769, ADR-0414) ------------------------------------------------------------------

export const BOUNDARY_KEYS = ['kernel', 'seme', 'testDocsLab', 'altro'];
const BOUNDARY_LABELS = [
  ['kernel', 'kernel'],
  ['seme', 'seme'],
  ['testDocsLab', 'test/docs/lab'],
  ['altro', 'altro'],
];

const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function unquoteGitPath(s) {
  const t = String(s ?? '').trim();
  if (t.length >= 2 && t.startsWith('"') && t.endsWith('"') && !/(?<!\\)"/.test(t.slice(1, -1))) {
    return t.slice(1, -1).replace(/\\(["\\tnr])/g, (_, c) => ({ '"': '"', '\\': '\\', t: '\t', n: '\n', r: '\r' }[c]));
  }
  return t;
}

/** Resolves a path column from `git diff --numstat`, including brace (`a/{b => c}/d`) and plain (`a => b`) renames. */
export function resolveNumstatPath(raw) {
  let p = unquoteGitPath(raw);
  const brace = /^(.*)\{[^{}]* => ([^{}]*)\}(.*)$/.exec(p);
  if (brace) p = `${brace[1]}${brace[2]}${brace[3]}`;
  else if (p.includes(' => ')) p = unquoteGitPath(p.slice(p.lastIndexOf(' => ') + 4));
  return p.replace(/\\/g, '/').replace(/\/+/g, '/').replace(/^\//, '');
}

/** Classifies a repository path into the four boundary buckets (`kernel`, `seme`, `testDocsLab`, `altro`). */
export function classifyBoundaryPath(filePath) {
  const p = resolveNumstatPath(filePath);
  if (p.startsWith('src/') || p.startsWith('server/')) return 'kernel';
  if (p.startsWith('universe/')) return 'seme';
  if (p.startsWith('tests/') || p.startsWith('docs/') || p.startsWith('lab/')) return 'testDocsLab';
  return 'altro';
}

/**
 * Pure parser for `git diff --numstat`: counts added/deleted lines and files per bucket (`kernel`, `seme`, `testDocsLab`,
 * `altro`). Binary files (`-\t-\t...`) count as files (and `binari`), never as lines.
 */
export function boundaryFromNumstat(text) {
  const out = {
    kernel: { aggiunte: 0, tolte: 0, file: 0, binari: 0 },
    seme: { aggiunte: 0, tolte: 0, file: 0, binari: 0 },
    testDocsLab: { aggiunte: 0, tolte: 0, file: 0, binari: 0 },
    altro: { aggiunte: 0, tolte: 0, file: 0, binari: 0 },
  };
  for (const rawLine of String(text ?? '').split(/\r?\n/)) {
    if (!rawLine.trim()) continue;
    const m = /^(\d+|-)\t(\d+|-)\t(.+)$/.exec(rawLine);
    if (!m) continue;
    const bucket = out[classifyBoundaryPath(m[3])];
    bucket.file += 1;
    if (m[1] === '-' || m[2] === '-') bucket.binari += 1;
    else {
      bucket.aggiunte += Number(m[1]);
      bucket.tolte += Number(m[2]);
    }
  }
  return out;
}

/** Extracts the last `CONFINE: ...` declaration line from an agent's final response, if present. */
export function parseBoundaryLine(text) {
  const src = String(text ?? '');
  let last;
  for (const m of src.matchAll(/(?:^|\n)[ \t]*(?:\*\*)?(CONFINE:\s*[^\n]+)/gi)) {
    const cleaned = m[1].replace(/\*\*$/, '').trim();
    if (cleaned.length > 'CONFINE:'.length) last = cleaned;
  }
  return last;
}

/** Combines a measured diff breakdown and an optional `CONFINE:` declaration into one `confine` object (or undefined). */
export function mergeBoundary(diff, dichiarato) {
  const hasDiff = Boolean(diff && typeof diff === 'object' && diff.kernel);
  const decl = typeof dichiarato === 'string' && dichiarato.trim() ? dichiarato.trim() : undefined;
  if (!hasDiff && !decl) return undefined;
  const base = hasDiff ? Object.fromEntries(BOUNDARY_KEYS.map((k) => [k, diff[k]])) : {};
  return { ...base, ...(decl ? { dichiarato: decl } : {}) };
}

/**
 * Checks whether a task's declared `CONFINE:` line is missing or contradicts its diff (`solo seme` while touching `kernel`).
 * Never fails the task: returns a human-readable warning for `integra` to report to the orchestrator, or undefined when fine.
 */
export function boundaryCheck(diff, declared = diff?.dichiarato) {
  const decl = typeof declared === 'string' ? declared.trim() : '';
  if (!decl) return "manca la riga CONFINE: nell'esito";
  if (/^CONFINE:\s*solo\s+seme\b/i.test(decl)) {
    const k = diff?.kernel;
    if (k && (k.file > 0 || k.aggiunte > 0 || k.tolte > 0)) {
      const files = k.binari ? `${k.file} file, ${k.binari} binari` : `${k.file} file`;
      return `dichiara «solo seme», ma il diff tocca il kernel (+${k.aggiunte}/-${k.tolte}, ${files})`;
    }
  }
  return undefined;
}

/** One-line summary of a `confine` object (or «non misurato» when absent). */
export function formatBoundary(confine) {
  if (!confine) return 'non misurato';
  const parts = confine.kernel
    ? BOUNDARY_LABELS.map(([k, label]) => {
        const b = confine[k] ?? { aggiunte: 0, tolte: 0, file: 0, binari: 0 };
        const files = b.binari ? `${b.file} file, ${b.binari} binari` : `${b.file} file`;
        return `${label} +${b.aggiunte}/-${b.tolte} (${files})`;
      }).join(' · ')
    : 'non misurato';
  return confine.dichiarato ? `${parts} — ${confine.dichiarato}` : parts;
}

function safeGit(args, cwd) {
  try { return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return ''; }
}

/**
 * Finds the `[fork, head]` commits of a task (never diffing against the current tip of `base`, which contains other tasks).
 * Order: explicit range → live branch `task/<id>` → merge commit `Pipeline: integra <id>` → integration-task merge commit
 * (`Txx: integra|fonde ... <id>`) → contiguous linear commits belonging to `<id>`. Returns undefined if not found.
 */
export function taskBoundaryRange(id, repo, base = CONFIG.base, opts = {}) {
  if (opts.fork && opts.head) return { fork: opts.fork, head: opts.head };
  if (!id || !repo || !fs.existsSync(path.join(repo, '.git'))) return undefined;
  const branchRef = `refs/heads/task/${id}`;
  const branchHead = safeGit(['rev-parse', '--verify', '--quiet', branchRef], repo);
  if (branchHead) {
    const fork = safeGit(['merge-base', base, branchHead], repo);
    if (fork && fork !== branchHead) return { fork, head: branchHead };
  }
  const idEsc = escapeRe(id);
  const directMergeRe = new RegExp(`^Pipeline:\\s*integra\\s+${idEsc}$`);
  for (const line of safeGit(['log', '--all', '--merges', '--format=%H%x09%P%x09%s', `--grep=Pipeline: integra ${id}`, '-n', '20'], repo).split('\n')) {
    if (!line) continue;
    const [, parentsStr = '', subject = ''] = line.split('\t');
    if (!directMergeRe.test(subject)) continue;
    const parents = parentsStr.split(' ').filter(Boolean);
    if (parents.length < 2) continue;
    const fork = safeGit(['merge-base', parents[0], parents[1]], repo);
    if (fork) return { fork, head: parents[1] };
  }
  const ownSubjectRe = new RegExp(`^(?:${idEsc}(?:[:\\s,(]|$)|Pipeline:\\s*${idEsc},)`);
  const helperMergeRe = new RegExp(`^T\\d+[a-z]?:\\s*(?:integra|fonde)\\b.*\\b${idEsc}\\b`, 'i');
  for (const line of safeGit(['log', '--all', '--merges', '--format=%H%x09%P%x09%s', `--grep=${id}`, '-n', '30'], repo).split('\n')) {
    if (!line) continue;
    const [, parentsStr = '', subject = ''] = line.split('\t');
    if (!helperMergeRe.test(subject)) continue;
    const parents = parentsStr.split(' ').filter(Boolean);
    if (parents.length < 2) continue;
    for (const p2 of parents.slice(1)) {
      const tipSubject = safeGit(['log', '-n', '1', '--format=%s', p2], repo);
      if (!ownSubjectRe.test(tipSubject)) continue;
      const fork = safeGit(['merge-base', parents[0], p2], repo);
      if (fork) return { fork, head: p2 };
    }
  }
  const ownCommits = new Map();
  let newest;
  for (const line of safeGit(['log', '--all', '--format=%H%x09%P%x09%s', `--grep=${id}`, '-n', '80'], repo).split('\n')) {
    if (!line) continue;
    const [hash, parentsStr = '', subject = ''] = line.split('\t');
    if (!ownSubjectRe.test(subject)) continue;
    ownCommits.set(hash, parentsStr.split(' ').filter(Boolean));
    if (!newest) newest = hash;
  }
  if (newest) {
    let cur = newest;
    const seen = new Set();
    while (cur && ownCommits.has(cur) && !seen.has(cur)) {
      seen.add(cur);
      const p1 = ownCommits.get(cur)[0];
      if (!p1 || !ownCommits.has(p1)) {
        if (p1) return { fork: p1, head: newest };
        break;
      }
      cur = p1;
    }
  }
  if (branchHead) return { fork: branchHead, head: branchHead };
  return undefined;
}

/**
 * Measures a task's diff across the kernel/seed boundary from its branch's fork point to its head (never against the base
 * as it is now). Works for a live `task/<id>` branch and for an already-integrated task from git history.
 * The single caller of `boundaryFromNumstat`.
 */
export function taskBoundary(id, opts = {}) {
  const p = pathsOf(opts);
  const range = taskBoundaryRange(id, p.repo, opts.base ?? p.config.base, opts);
  if (!range) return undefined;
  const raw = safeGit(['-c', 'core.quotepath=false', 'diff', '--numstat', range.fork, range.head], p.repo);
  return boundaryFromNumstat(raw);
}

/**
 * The effort levels of `agy`, in order: a model id ends with the one it runs at (`gemini-4-hydrogen-xhigh`). `extra` is
 * `xhigh`, as for Claude's CLI. A model without such an ending has no level to choose (`gemini-pro-orchestrator-g1-pro`:
 * «not adjustable» for `agy -p /effort`).
 */
const AGY_LEVELS = ['low', 'medium', 'high', 'xhigh', 'max'];
const AGY_SUFFIX = /-(low|medium|high|xhigh|max)$/;
/** The levels an `agy` model has when `config.json` does not say (`livelli`): those of every model before Gemini 4 Hydrogen. */
export const AGY_DEFAULT_LEVELS = ['low', 'medium', 'high'];

/**
 * The `agy` level of an effort on a model that has `livelli`: the highest one not over the effort, or its lowest. Never
 * one the model does not have: `agy` refuses it (T360: `gemini-4-argon has no "xhigh" effort`).
 */
export function agyLevel(sforzo, livelli = AGY_DEFAULT_LEVELS) {
  const rank = (l) => AGY_LEVELS.indexOf(l === 'extra' ? 'xhigh' : l);
  const known = livelli.filter((l) => rank(l) >= 0).sort((a, b) => rank(a) - rank(b));
  return known.filter((l) => rank(l) <= rank(sforzo)).at(-1) ?? known[0];
}

/**
 * The arguments of a provider's CLI at an effort (a task's launch, a turn of the orchestrator):
 * - `cmd: "claude"`: `--effort <level>` (`extra` mapped to `xhigh`).
 * - `cmd: "agy"`: the level as the ending of the `--model` id, among the ones the model has (`livelli` in config.json, low,
 *   medium and high if it does not say): `extra|xhigh|max` → `-xhigh` on Gemini 4 Hydrogen, `-high` on the others; a model
 *   without an ending keeps its id. Never `--effort`: `agy` refuses it next to a model with an ending, and on the
 *   Orchestrator (T360).
 */
export function withEffort(conf, args, sforzo) {
  const out = [...args];
  const level = effortLevel(conf, sforzo, out);
  if (!level) return out;
  if (conf.cmd === 'claude') {
    const idx = out.indexOf('--effort');
    if (idx >= 0) out[idx + 1] = level;
    else out.push('--effort', level);
  } else {
    const idx = out.indexOf('--model');
    out[idx + 1] = out[idx + 1].replace(AGY_SUFFIX, `-${level}`);
  }
  return out;
}

/** The level a provider really runs at for an effort; undefined where there is none to choose (the Orchestrator of `agy`, another CLI). */
export function effortLevel(conf, sforzo, args = conf?.args ?? []) {
  if (!sforzo) return undefined;
  if (conf?.cmd === 'claude') return sforzo === 'extra' ? 'xhigh' : sforzo;
  if (conf?.cmd !== 'agy' || !AGY_SUFFIX.test(modelArg(args) ?? '')) return undefined;
  return agyLevel(sforzo, conf.livelli);
}

/** The model id a CLI is given (`--model`). */
const modelArg = (args = []) => (args.includes('--model') ? args[args.indexOf('--model') + 1] : undefined);

/**
 * Builds the CLI arguments for a task run on its provider, applying `sforzo`. A resumed run keeps the model it started with
 * (`run.modello`), also when config.json has changed it since (ADR-0408): its conversation goes on as it was.
 */
export function launchArgs(t, run = {}, { resume = Boolean(run.sessione), resumePrompt = RESUME, config = CONFIG } = {}) {
  const conf = config.providers[t.provider];
  const own = [...(conf.args ?? [])];
  if (resume && run.modello && modelArg(own)) own[own.indexOf('--model') + 1] = run.modello;
  const baseArgs = withEffort(conf, own, effortOf(t, run, conf));
  return resume
    ? [...baseArgs, ...(conf.resume ?? []).map((a) => a.replace('{sessione}', run.sessione)), '-p', resumePrompt]
    : [...baseArgs, ...(conf.sessioneNuova ?? []).map((a) => a.replace('{sessione}', run.sessione)), '-p', taskPrompt(t, run)];
}

/**
 * Starts (or resumes) the CLI of a task's provider; resolves with the run when the process ends. The process writes
 * straight into its log and is detached: it outlives the pipeline's process, which finds it again when it restarts
 * (`adopt`). A provider that lets us name the session (`sessioneNuova`: Claude's `--session-id`) has it from the start,
 * so even a run killed before its first answer resumes its conversation.
 */
export function launch(t, run, saveRuns = () => {}, opts = {}) {
  const config = opts.config ?? CONFIG;
  const logsDir = opts.logs ?? LOGS;
  const spawnFn = opts.spawn ?? spawn;
  const conf = config.providers[t.provider];
  const resume = opts.resume ?? Boolean(run.sessione);
  const sforzo = effortOf(t, run, conf);
  if (sforzo) run.sforzo = sforzo;
  if (!resume && modelArg(conf.args)) run.modello = modelArg(conf.args);
  if (!resume && conf.sessioneNuova) run.sessione = randomUUID();
  // A resumed conversation has already read it.
  if (!resume) fs.writeFileSync(path.join(run.dir, TASK_CONTEXT), taskContext(t, opts));
  const args = launchArgs(t, run, { resume, resumePrompt: opts.resumePrompt ?? RESUME, config });
  fs.mkdirSync(logsDir, { recursive: true });
  const log = runLog(logsDir, run);
  const fd = fs.openSync(log, 'w');
  // PIPELINE_TASK: who holds a turn (`turno`) started by the task. Never through a shell (T425): a detached process has no console
  // on Windows, and a shell would start the CLI in a new one, visible, that gets its output instead of the log.
  const child = spawnFn(conf.cmd, args, { cwd: run.dir, stdio: ['ignore', fd, fd], windowsHide: true, detached: true, shell: false, env: { ...withoutApiKeys(process.env), PIPELINE_TASK: t.id } });
  fs.closeSync(fd);
  Object.assign(run, { pid: child.pid, log });
  saveRuns(run.id);
  // agy cannot be given an id and says it only at the end: it is read from its files as soon as it writes them (T86).
  const watch = !run.sessione && conf.cmd === 'agy' && !opts.spawn ? watchAgyConversation(t.id, run, saveRuns) : undefined;
  return new Promise((resolve) => {
    const done = (r) => { if (watch) clearInterval(watch); resolve(r); };
    child.on('error', (e) => done({ code: -1, text: `${readText(log)}\n${e.message}`, log }));
    child.on('close', (code) => done({ code, text: readText(log), log }));
  });
}

/** Looks every few seconds (for at most ten minutes) for the conversation agy has begun for a run, and keeps its id. */
export function watchAgyConversation(id, run, saveRuns, { every = 5000, home = process.env.USERPROFILE ?? process.env.HOME } = {}) {
  const since = now();
  const until = Date.now() + 10 * 60_000;
  const timer = setInterval(() => {
    const found = !run.sessione && findAgyConversation({ home, dir: run.dir, id, dal: since });
    if (found) { run.sessione = found; saveRuns(id); }
    if (run.sessione || Date.now() > until) clearInterval(timer);
  }, every);
  timer.unref?.();
  return timer;
}

/** Whether a process is still there. */
export function alive(pid) {
  if (!pid) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}

/** Waits until a process is gone (one this process did not start: it cannot wait on its exit). */
const gone = (pid) => new Promise((resolve) => { const t = setInterval(() => { if (!alive(pid)) { clearInterval(t); resolve(); } }, 5000); t.unref?.(); });

/** Waits briefly for a killed process to disappear from the process table before relaunching or releasing resources. */
async function waitGone(pid, timeoutMs = 5000, stepMs = 100, isAlive = alive) {
  for (const end = Date.now() + timeoutMs; isAlive(pid) && Date.now() < end;) {
    await new Promise((r) => setTimeout(r, stepMs));
  }
}

/** Kills a process and its children (the CLI and what it started). */
export function killTree(pid) {
  try {
    if (process.platform === 'win32') execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
    else {
      try { process.kill(-pid, 'SIGTERM'); } catch { process.kill(pid, 'SIGTERM'); }
    }
  } catch { /* already gone */ }
}

// --- Background usage-limit stall detection and recovery (T794, ADR-0418) --------------------------------------

/** Whether a provider runs on Claude's CLI (or a test fake that uses Claude's `--session-id` / `.jsonl` transcript). */
export const isClaudeProvider = (conf) => Boolean(conf && (conf.cmd === 'claude' || conf.sessioneNuova?.includes('--session-id')));

/** Formats an ISO timestamp as local clock (`HH:MM`, or `DD/MM HH:MM` when on another day). */
export function formatLocalClock(iso, refMs = Date.now()) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const pad = (n) => String(n).padStart(2, '0');
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const ref = new Date(refMs);
  const sameDay = d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth() && d.getDate() === ref.getDate();
  return sameDay ? hm : `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${hm}`;
}

/** Reads only the last `maxBytes` of a UTF-8 file (a `.jsonl` transcript can grow to many MB), dropping a partial first line. */
export function readFileTail(file, maxBytes = CONVERSATION_TAIL_BYTES) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const size = fs.fstatSync(fd).size;
    if (size <= 0) return '';
    const start = Math.max(0, size - maxBytes);
    const len = size - start;
    const buf = Buffer.allocUnsafe(len);
    let total = 0;
    while (total < len) {
      const n = fs.readSync(fd, buf, total, len - total, start + total);
      if (n <= 0) break;
      total += n;
    }
    let slice = buf.subarray(0, total);
    if (start > 0) {
      // 0x0A (LF) is never a UTF-8 continuation byte, so everything after it is valid UTF-8 and a complete line.
      const nl = slice.indexOf(0x0a);
      if (nl < 0) return '';
      slice = slice.subarray(nl + 1);
    }
    return slice.toString('utf8');
  } catch {
    return '';
  } finally {
    if (fd !== undefined) try { fs.closeSync(fd); } catch { /* ignore */ }
  }
}

function isToolResultUser(entry) {
  const content = entry?.message?.content;
  return Array.isArray(content) && content.some((c) => c?.type === 'tool_result');
}

function lastSyntheticAssistant(text) {
  let lastAssistant;
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line.startsWith('{')) continue;
    let j;
    try { j = JSON.parse(line); } catch { continue; }
    if (!j || typeof j !== 'object' || j.isSidechain) continue;
    if (j.type === 'assistant' && j.message && typeof j.message === 'object') {
      lastAssistant = j;
    } else if (j.type === 'result' && j.is_error === false) {
      lastAssistant = undefined;
    } else if (j.type === 'user' && !isToolResultUser(j)) {
      // A main-conversation user entry (`<task-notification>`, session message, prompt) starts a new turn.
      lastAssistant = undefined;
    }
  }
  if (!lastAssistant || lastAssistant.message?.model !== '<synthetic>') return undefined;
  const content = lastAssistant.message.content;
  const msgText = typeof content === 'string'
    ? content
    : Array.isArray(content)
      ? content.filter((c) => c?.type === 'text' && typeof c.text === 'string').map((c) => c.text).join('\n')
      : '';
  if (!msgText.trim()) return undefined;
  const ts = typeof lastAssistant.timestamp === 'string' && !Number.isNaN(Date.parse(lastAssistant.timestamp))
    ? lastAssistant.timestamp
    : undefined;
  return { entry: lastAssistant, msgText, ts };
}

/**
 * Recognises a Claude CLI session stuck on a usage limit while a background command keeps the process alive (ADR-0418).
 * Reads only the tail text of its `.jsonl`: it is stuck iff the last non-sidechain `assistant` entry was written by the CLI
 * itself (`message.model === "<synthetic>"`), its text passes `usageLimit`, and no model work or main-conversation `user`
 * turn (such as `<task-notification>`) followed. Never matches model answers or tool results (T423). The reset time is
 * computed from that entry's `timestamp`, never from now.
 */
export function syntheticLimitFromTail(text, { marginMs = stalledLimitMarginMs(), fallbackFrom } = {}) {
  const syn = lastSyntheticAssistant(text);
  if (!syn) return undefined;
  const from = syn.ts ? new Date(syn.ts) : (fallbackFrom instanceof Date ? fallbackFrom : new Date());
  const resetAt = usageLimit(syn.msgText, from);
  if (!resetAt) return undefined;
  const resumeAt = new Date(resetAt.getTime() + marginMs);
  const chiave = syn.entry.uuid || `${syn.ts ?? ''}|${syn.msgText.trim().slice(0, 120)}`;
  return {
    chiave,
    dal: syn.ts ?? from.toISOString(),
    reset: resetAt.toISOString(),
    riprendiDopo: resumeAt.toISOString(),
    testo: syn.msgText.trim().slice(0, 200),
  };
}

/**
 * Recognises a Claude CLI session stuck on a network error while a background command keeps the process alive (T847).
 * Reads only the tail text of its `.jsonl`: it is stuck iff the last non-sidechain `assistant` entry was written by the CLI
 * itself (`message.model === "<synthetic>"`), its text passes `networkError` (and not `usageLimit`), and no model work
 * or main-conversation `user` turn followed. Never matches model answers or tool results (T423).
 */
export function syntheticNetworkFromTail(text, { fallbackFrom } = {}) {
  const syn = lastSyntheticAssistant(text);
  if (!syn) return undefined;
  const from = syn.ts ? new Date(syn.ts) : (fallbackFrom instanceof Date ? fallbackFrom : new Date());
  if (usageLimit(syn.msgText, from)) return undefined;
  const motivo = networkError(syn.msgText);
  if (!motivo) return undefined;
  const chiave = syn.entry.uuid || `${syn.ts ?? ''}|${syn.msgText.trim().slice(0, 120)}`;
  return {
    chiave,
    dal: syn.ts ?? from.toISOString(),
    motivo,
    testo: syn.msgText.trim().slice(0, 200),
  };
}

/** Recognises either a usage-limit or network synthetic stall in the tail of a Claude `.jsonl` transcript. */
export function syntheticStallFromTail(text, opts = {}) {
  const limit = syntheticLimitFromTail(text, opts);
  if (limit) return { tipo: 'limite', ...limit };
  const net = syntheticNetworkFromTail(text, opts);
  if (net) return { tipo: 'rete', ...net };
  return undefined;
}

/** Finds the Claude `.jsonl` transcript file for a running task (local test folder first, then `~/.claude/projects/`). */
export function claudeConversationPath(run, { stateDir = STATE_DIR, home = process.env.USERPROFILE ?? process.env.HOME } = {}) {
  if (!run) return {};
  const localConv = path.join(stateDir, 'conversazioni', `${run.id}.jsonl`);
  if (fs.existsSync(localConv)) return { file: localConv, sessione: run.sessione };
  if (!home) return {};
  const found = conversationFiles({ home, claude: true, sessione: run.sessione, dir: run.dir, id: run.id, dal: run.inizio });
  const file = found.transcriptFile && fs.existsSync(found.transcriptFile) ? found.transcriptFile : undefined;
  return { file, sessione: run.sessione ?? found.sessione };
}

/** Inspects only the tail of a Claude `.jsonl` file and returns the active synthetic stall (limit or network), if any. */
export function conversationStall(file, { tailBytes = CONVERSATION_TAIL_BYTES, marginMs = stalledLimitMarginMs() } = {}) {
  if (!file || !fs.existsSync(file)) return undefined;
  const tail = readFileTail(file, tailBytes);
  if (!tail) return undefined;
  let fallbackFrom;
  try { fallbackFrom = fs.statSync(file).mtime; } catch { fallbackFrom = undefined; }
  return syntheticStallFromTail(tail, { marginMs, fallbackFrom });
}

/** Inspects only the tail of a Claude `.jsonl` file and returns the active synthetic limit, if any. */
export function conversationLimit(file, opts) {
  const hit = conversationStall(file, opts);
  return hit?.tipo === 'limite' ? hit : undefined;
}

/** Lines printed by `stato` for running tasks currently stuck on a usage limit while waiting on a background command. */
export function stalledLimitLines(runs = {}, nowMs = Date.now()) {
  return Object.values(runs)
    .filter((r) => r?.stato === 'in corso' && r.limiteInCorso?.fino)
    .map((r) => `${r.id}: fermo sul limite, riprende dopo le ${formatLocalClock(r.limiteInCorso.fino, nowMs)}`);
}

/** Lines printed by `stato` for running tasks currently stuck on a network error while waiting on a background command. */
export function stalledNetworkLines(runs = {}) {
  return Object.values(runs)
    .filter((r) => r?.stato === 'in corso' && r.reteInCorso)
    .map((r) => `${r.id}: fermo per la rete, riprende quando torna`);
}

/** Lines printed by `stato` for tasks suspended by the 5-hour window guard (`motivoSospensione === 'guardia'`, ADR-0438). */
export function guardSuspendedLines(runs = {}, nowMs = Date.now()) {
  return Object.values(runs)
    .filter((r) => r?.stato === 'sospeso' && r.motivoSospensione === 'guardia')
    .map((r) => {
      const pct = r.sospesoFinestra !== undefined ? ` (${r.sospesoFinestra} %)` : '';
      const when = r.fermoFino ? ` al reset delle ${formatClockHM(r.fermoFino, nowMs)}` : ' al reset';
      return `${r.id}: sospeso dalla guardia finestra${pct}, riprende${when}`;
    });
}

/**
 * 5-hour window guard (ADR-0438): at each counter read, for every account with `limiti.guardiaFinestra[acc]`, if at least
 * two tasks are running on that account, the 5-hour window is below the threshold and more than 20 minutes remain before
 * reset, stops the most recently launched eligible task (never the only one, never priority 0) like a usage limit:
 * `sospeso` (`motivoSospensione: 'guardia'`), conversation kept, turns released, automatic resume at reset, one diary line
 * that does not wake the orchestrator. Does nothing when counters are stale or the network is down.
 */
export async function checkWindowGuard({
  runs = {},
  activeIds,
  budget = {},
  tasks = [],
  config = CONFIG,
  stateDir = STATE_DIR,
  lock = lockDir(),
  nowMs = Date.now(),
  kill = killTree,
  isAlive = alive,
  sayFn = say,
  saveRuns = () => {},
  suspendRun,
} = {}) {
  const actions = [];
  const guards = config.limiti?.guardiaFinestra ?? {};
  const maxAgeMs = Math.max(60_000, (config.usoSecondi ?? 300) * 2000);
  const ids = activeIds ? [...activeIds] : Object.values(runs).filter((r) => r?.stato === 'in corso').map((r) => r.id);
  const priorityOf = (r) => tasks.find((t) => t.id === r.id)?.priority ?? r.priorita ?? 100;

  for (const [acc, threshold] of Object.entries(guards)) {
    if (typeof threshold !== 'number' || !Number.isFinite(threshold) || threshold <= 0) continue;
    const provs = Object.keys(config.providers ?? {}).filter((p) => accountOf(p, config) === acc);
    const netProv = config.providers?.[acc] ? acc : provs[0];
    if (netProv && isNetworkDown(netKeyOf(netProv, config), { stateDir })) continue;
    const candidatesB = [budget[acc], ...provs.map((p) => budget[p])]
      .filter((x) => x && typeof x.letto === 'string' && !Number.isNaN(Date.parse(x.letto)))
      .sort((x, y) => Date.parse(y.letto) - Date.parse(x.letto));
    const b = candidatesB[0];
    if (!b) continue;
    const ageMs = nowMs - Date.parse(b.letto);
    if (ageMs > maxAgeMs || ageMs < -60_000) continue;
    const binding = (b.contatori ?? []).filter((c) => c.finestra === '5h').sort((x, y) => x.residuo - y.residuo)[0];
    const resetIso = binding?.reset;
    const untilResetMs = resetIso ? Date.parse(resetIso) - nowMs : NaN;
    if (!(untilResetMs > RESET_NEAR_MS)) continue;
    const sessione = b.sessione ?? binding?.residuo;
    if (typeof sessione !== 'number' || !Number.isFinite(sessione) || sessione >= threshold) continue;
    const accountLive = ids
      .map((id) => runs[id])
      .filter((r) => r && r.stato === 'in corso' && accountOf(r.provider, config) === acc);
    if (accountLive.length < 2) continue;
    const eligible = accountLive.filter((r) => priorityOf(r) !== 0);
    if (!eligible.length) continue;
    const stamp = (r) => Date.parse(r.ultimoAvvio ?? r.inizio) || 0;
    const startStamp = (r) => Date.parse(r.inizio) || 0;
    const victim = [...eligible].sort((a, z) => (stamp(z) - stamp(a)) || (startStamp(z) - startStamp(a)) || z.id.localeCompare(a.id))[0];
    if (suspendRun) {
      const ok = await suspendRun(victim, { acc, threshold, sessione, resetIso, lock, saveRuns, sayFn, nowMs });
      if (ok !== false) actions.push({ id: victim.id, acc, sessione, threshold, reset: resetIso });
    } else {
      const oldPid = victim.pid;
      Object.assign(victim, {
        stato: 'sospeso',
        motivoSospensione: 'guardia',
        fermoFino: resetIso,
        sospesoAlle: new Date(nowMs).toISOString(),
        sospesoFinestra: sessione,
        pid: undefined,
      });
      delete victim.limiteInCorso;
      delete victim.reteInCorso;
      saveRuns(victim.id);
      if (oldPid && kill) kill(oldPid);
      const released = releaseTaskTurns(victim.id, { dir: lock, ...(kill ? { kill } : {}), isAlive });
      const turnsNote = released.length ? `, liberati turni: ${released.map((x) => x.kind).join(', ')}` : '';
      sayFn(`${victim.id}: guardia finestra su ${acc} (${sessione} % < ${threshold} %), sospeso fino al reset delle ${formatClockHM(resetIso, nowMs)} (conversazione tenuta${turnsNote})`);
      actions.push({ id: victim.id, acc, sessione, threshold, reset: resetIso, released });
    }
  }
  return { actions };
}

/**
 * Whether a provider's credits allow waking a task that is already `in corso` and stuck on a background limit.
 * Does not check slots, `limiti.conto`, `maxParalleli`, `sospeso` or manual mode: the task already owns its place.
 * Waits if the network is down, the provider is still stopped (`fermoFino`), or weekly/5h credits are still at zero.
 */
export function canResumeStalled(prov, budget, { config = CONFIG, nowMs = Date.now(), stateDir = STATE_DIR } = {}) {
  const conf = config.providers?.[prov];
  const b = budget?.[prov];
  if (!conf || !b || !providerEnabled(prov, config)) return false;
  if (isNetworkDown(netKeyOf(prov, config), { stateDir })) return false;
  if (b.fermoFino && Date.parse(b.fermoFino) > nowMs) return false;
  const isWeeklyOnly = conf.finestra5h === false || (b.contatori && !b.contatori.some((c) => c.finestra === '5h'));
  const sess = isWeeklyOnly ? b.residuo : (b.sessione ?? b.residuo);
  return (b.residuo ?? 0) > 0 && (sess ?? 0) > 0;
}

/**
 * Checks every running Claude task at each cycle of `esegui`:
 * 1. Reads only the tail of its `.jsonl` transcript (`conversationFiles`).
 * 2. If stuck on a synthetic usage limit or network error, records `run.limiteInCorso` / `run.reteInCorso` and logs once
 *    to the diary while keeping its slot and account place.
 * 3. If the model resumed on its own, clears `run.limiteInCorso` / `run.reteInCorso` and leaves it untouched.
 * 4. On a usage limit: once the reset + margin has passed and credits are back, calls `relaunchRun`.
 * 5. On a network error: waits until the network has been back for `networkWaitMs` (3 min); if the background command
 *    holds or waits for a self-ending turn (`test`, `typecheck`, `build`) leaves it to finish unless `networkMaxWaitMs`
 *    (2 hours) has elapsed since the stall; otherwise verifies the network is still up and calls `relaunchRun`.
 */
export async function checkStalledLimits({
  runs = {},
  activeIds,
  budget = {},
  tasks = [],
  config = CONFIG,
  stateDir = STATE_DIR,
  lock = lockDir(),
  home = process.env.USERPROFILE ?? process.env.HOME,
  nowMs = Date.now(),
  marginMs = stalledLimitMarginMs(),
  networkWaitMs = stalledNetworkWaitMs(),
  networkMaxWaitMs = stalledNetworkMaxWaitMs(),
  tailBytes = CONVERSATION_TAIL_BYTES,
  isAlive = alive,
  sayFn = say,
  saveRuns = () => {},
  refreshBudget,
  relaunchRun,
  readRunsDisk,
  probe = probeNetwork,
} = {}) {
  let curBudget = budget;
  const refreshed = new Set();
  const probedThisCycle = new Set();
  const probedOkThisCycle = new Set();
  const ids = activeIds ? [...activeIds] : Object.values(runs).filter((r) => r?.stato === 'in corso').map((r) => r.id);
  const actions = [];
  for (const id of ids) {
    const run = runs[id];
    if (!run || run.stato !== 'in corso') continue;
    const conf = config.providers?.[run.provider];
    if (!isClaudeProvider(conf)) continue;
    if (run.pid && !isAlive(run.pid)) continue;
    const conv = claudeConversationPath(run, { stateDir, home });
    if (!conv.file) continue;
    if (!run.sessione && conv.sessione) { run.sessione = conv.sessione; saveRuns(id); }
    const hit = conversationStall(conv.file, { tailBytes, marginMs });
    if (!hit) {
      if (run.limiteInCorso || run.reteInCorso) {
        delete run.limiteInCorso;
        delete run.reteInCorso;
        saveRuns(id);
        actions.push({ id, action: 'cleared' });
      }
      continue;
    }
    if (hit.tipo === 'rete') {
      if (run.limiteInCorso) delete run.limiteInCorso;
      if (run.reteRipreso?.chiave === hit.chiave) {
        if (run.reteInCorso) { delete run.reteInCorso; saveRuns(id); }
        continue;
      }
      if (!run.reteInCorso) {
        run.reteInCorso = { chiave: hit.chiave, dal: hit.dal, motivo: hit.motivo };
        saveRuns(id);
        sayFn(`${id}: fermo per la rete, riprende quando torna`);
        actions.push({ id, action: 'detected_network', hit });
      } else if (run.reteInCorso.chiave !== hit.chiave) {
        run.reteInCorso.chiave = hit.chiave;
        run.reteInCorso.motivo = hit.motivo;
        saveRuns(id);
      }
      const netKey = netKeyOf(run.provider, config);
      let entry = networkEntry(netKey, { stateDir });
      if (entry?.stato === 'giu') {
        if (nowMs >= Date.parse(entry.prossimo) && !probedThisCycle.has(netKey)) {
          probedThisCycle.add(netKey);
          const chk = await checkNetwork(netKey, { stateDir, config, nowMs, probe, say: sayFn });
          if (chk.checked && chk.ok) probedOkThisCycle.add(netKey);
          entry = networkEntry(netKey, { stateDir });
        }
        if (entry?.stato === 'giu') {
          if (run.reteInCorso.tornataAlle) { delete run.reteInCorso.tornataAlle; saveRuns(id); }
          actions.push({ id, action: 'waiting_network', hit });
          continue;
        }
      }
      if (entry?.stato === 'verifica' && entry.ultimo && Date.parse(entry.ultimo) >= Date.parse(run.reteInCorso.dal)) {
        if (!run.reteInCorso.tornataAlle) {
          run.reteInCorso.tornataAlle = entry.ultimo;
          saveRuns(id);
        }
      }
      if (!run.reteInCorso.tornataAlle) {
        if (!probedThisCycle.has(netKey)) {
          probedThisCycle.add(netKey);
          const res = await probeKey(netKey, { config, probe });
          if (!res?.ok) {
            recordNetworkDown(netKey, res?.motivo || hit.motivo, { stateDir, config, nowMs, say: sayFn });
            actions.push({ id, action: 'waiting_network', hit });
            continue;
          }
          probedOkThisCycle.add(netKey);
        } else if (!probedOkThisCycle.has(netKey)) {
          actions.push({ id, action: 'waiting_network', hit });
          continue;
        }
        run.reteInCorso.tornataAlle = new Date(nowMs).toISOString();
        saveRuns(id);
      }
      const backElapsed = nowMs - Date.parse(run.reteInCorso.tornataAlle);
      if (backElapsed < networkWaitMs) {
        actions.push({ id, action: 'waiting_network_settle', hit });
        continue;
      }
      const stalledElapsed = nowMs - Date.parse(run.reteInCorso.dal);
      const turns = taskTurns(id, { dir: lock, nowMs, isAlive });
      const selfEnding = turns.length > 0 && turns.every((t) => SELF_ENDING_TURNS.has(t.kind));
      if (selfEnding && stalledElapsed < networkMaxWaitMs) {
        actions.push({ id, action: 'waiting_background_turn', hit, turns });
        continue;
      }
      if (!probedOkThisCycle.has(netKey)) {
        if (probedThisCycle.has(netKey)) {
          actions.push({ id, action: 'waiting_network', hit });
          continue;
        }
        probedThisCycle.add(netKey);
        const res = await probeKey(netKey, { config, probe });
        if (!res?.ok) {
          delete run.reteInCorso.tornataAlle;
          saveRuns(id);
          recordNetworkDown(netKey, res?.motivo || hit.motivo, { stateDir, config, nowMs, say: sayFn });
          actions.push({ id, action: 'waiting_network', hit });
          continue;
        }
        probedOkThisCycle.add(netKey);
      }
      const prov = run.provider;
      if (refreshBudget && !refreshed.has(prov) && !canResumeStalled(prov, curBudget, { config, nowMs, stateDir })) {
        refreshed.add(prov);
        const next = refreshBudget(prov);
        if (next) curBudget = next;
      }
      if (!canResumeStalled(prov, curBudget, { config, nowMs, stateDir })) {
        actions.push({ id, action: 'waiting_credits', hit });
        continue;
      }
      if (readRunsDisk?.()?.[id]?.stato === 'interrotto') continue;
      if (!run.sessione || !relaunchRun) continue;
      const ok = await relaunchRun(run, { hit, kind: 'rete', tasks, budget: curBudget, lock, saveRuns, sayFn, nowMs });
      if (ok !== false) actions.push({ id, action: 'resumed_network', hit });
      continue;
    }
    if (run.reteInCorso) delete run.reteInCorso;
    if (run.limiteRipreso?.chiave === hit.chiave) {
      if (run.limiteInCorso) { delete run.limiteInCorso; saveRuns(id); }
      continue;
    }
    if (!run.limiteInCorso || run.limiteInCorso.chiave !== hit.chiave) {
      run.limiteInCorso = { chiave: hit.chiave, dal: hit.dal, reset: hit.reset, fino: hit.riprendiDopo };
      saveRuns(id);
      sayFn(`${id}: fermo sul limite, riprende dopo le ${formatLocalClock(hit.riprendiDopo, nowMs)}`);
      actions.push({ id, action: 'detected', hit });
    }
    if (nowMs < Date.parse(run.limiteInCorso.fino)) continue;
    const prov = run.provider;
    const b = curBudget[prov];
    const staleBeforeReset = Boolean(b?.letto && Date.parse(b.letto) < Date.parse(hit.reset));
    if (refreshBudget && !refreshed.has(prov) && (!canResumeStalled(prov, curBudget, { config, nowMs, stateDir }) || staleBeforeReset)) {
      refreshed.add(prov);
      const next = refreshBudget(prov);
      if (next) curBudget = next;
    }
    if (!canResumeStalled(prov, curBudget, { config, nowMs, stateDir })) {
      actions.push({ id, action: 'waiting_credits', hit });
      continue;
    }
    if (readRunsDisk?.()?.[id]?.stato === 'interrotto') continue;
    if (!run.sessione || !relaunchRun) continue;
    const ok = await relaunchRun(run, { hit, kind: 'limite', tasks, budget: curBudget, lock, saveRuns, sayFn, nowMs });
    if (ok !== false) actions.push({ id, action: 'resumed', hit });
  }
  return { budget: curBudget, actions };
}

/** What a CLI said, from its JSON output (Claude: `session_id`, `total_cost_usd`, `result`; Gemini: what it has). */
export function readOutput(text) {
  let json;
  for (const line of text.trim().split('\n').reverse()) { try { const v = JSON.parse(line); if (v && typeof v === 'object') { json = v; break; } } catch { /* not JSON */ } }
  if (!json) { try { const v = JSON.parse(text); json = v && typeof v === 'object' ? v : {}; } catch { json = {}; } }
  const result = String(json.result ?? json.response ?? json.text ?? text);
  return {
    session: json.session_id ?? json.sessionId ?? json.conversation_id ?? json.conversationId,
    cost: json.total_cost_usd,
    error: Boolean(json.is_error),
    result,
    outcome: /ESITO:\s*(fatto|in attesa|fallito)[^\n]*/i.exec(result)?.[0],
    browser: /BROWSER:\s*(verificato|da verificare)[^\n]*/i.exec(result)?.[0],
    boundary: parseBoundaryLine(result),
  };
}

export async function execute({ max: maxAsked, only, task, always = false, comando = 'esegui', claimed = false, generator = generatorOf(), probe } = {}) {
  const runs = readJson(RUNS, {});
  // Not with `--task` or `--solo`: those run what they name.
  const gen = task || only ? undefined : generator;
  const active = new Map(); // id → promise
  let waitingUntil = 0;
  let lastLaunch = 0; // the last new task: they are spaced (holdBack)
  // The file wins for the runs this process is not following: `integra` and `riprendi` change it while `esegui` runs.
  const saveRuns = (...ids) => {
    const disk = readJson(RUNS, {});
    for (const id of new Set([...active.keys(), ...ids])) {
      // An interruption written by another process (`interrompi`, `ferma --ora`) is not undone by this one's copy.
      if (disk[id]?.stato === 'interrotto' && runs[id]?.stato === 'in corso') keepInterruption(runs[id], disk[id]);
      disk[id] = runs[id];
    }
    writeJson(RUNS, disk);
  };
  // A shutdown request older than this process was for one that is gone (unless `orchestra` already cleared it when claiming `processo.json`).
  if (!claimed) fs.rmSync(STOP, { force: true });
  // Who runs the pipeline: only `orchestra` can start itself again (`riavvia`).
  writeJson(PROCESS, { pid: process.pid, dal: now(), comando });
  // A restart asked of the process before this one is done, unless its task is still to be integrated.
  const kept = readJson(RESTART, undefined);
  if (kept && comando === 'orchestra' && kept.dopo && !restartReady(kept, runs, loadTasks())) say(`riavvio ancora in sospeso: ${describeRestart(kept, runs, loadTasks())}`);
  else fs.rmSync(RESTART, { force: true });
  // Runs left by a process that died or was shut down: the CLI still working (follow it), finished while nobody watched
  // (its outcome is in the log), gone (resume it), interrupted by `ferma --ora` (resume it).
  const logOf = (r) => r.log ?? runLog(LOGS, r);
  const found = recoverRuns(runs, { readLog: (r) => readText(logOf(r)) });
  for (const r of found.seguiti) {
    say(`${r.id}: ancora al lavoro (processo ${r.pid}), lo seguo`);
    const pid = r.pid;
    const p = gone(pid).then(() => {
      if (active.get(r.id) !== p) return;
      finish(r, { code: null, text: readText(logOf(r)), log: logOf(r) }, runs, saveRuns, { expectedPid: pid });
    }).finally(() => { if (active.get(r.id) === p) active.delete(r.id); });
    active.set(r.id, p);
  }
  for (const r of found.finiti) finish(r, { code: 0, text: readText(logOf(r)), log: logOf(r) }, runs, saveRuns);
  for (const r of found.persi) say(`${r.id}: il suo processo non c'è più, riprende${r.sessione ? ' la sua conversazione' : ' da capo'}`);
  for (const r of found.ripresi) say(`${r.id}: interrotto allo spegnimento, riprende la sua conversazione`);
  saveRuns(...[...found.seguiti, ...found.persi, ...found.ripresi].map((r) => r.id));
  let stopSeen; // the shutdown request this process is obeying
  for (;;) {
    const asked = stampOf(STOP, RESTART, CONFIG_FILE);
    const halt = readJson(STOP, undefined);
    if (halt && fs.existsSync(RESTART)) {
      fs.rmSync(RESTART, { force: true });
      say(`riavvio annullato: la pipeline si spegne (ferma --${halt.modo})`);
    }
    // A restart (ADR-0408) is a `ferma --dopo` that lets its own task through and leaves the generator at work.
    const restart = halt ? undefined : readJson(RESTART, undefined);
    const stop = halt ?? (restart && { ...restart, modo: 'dopo' });
    if (stop && stopSeen?.t !== stop.t) {
      stopSeen = stop;
      const live = [...active.keys()];
      if (stop.modo === 'ora') {
        // `ferma --ora` interrupted what was running when it was given; what this process started since, it interrupts.
        const disk = readJson(RUNS, {});
        interruptTasks(live.filter((id) => disk[id]?.stato === 'in corso'), { spegnimento: true });
      } else say(`${restart ? 'riavvia' : 'ferma'} --dopo${restart?.dopo ? ` ${restart.dopo}` : ''}: niente lanci nuovi${restart?.dopo ? ` tranne ${restart.dopo} e ciò da cui dipende` : ''}${live.length ? `, aspetto ${live.join(', ')}` : ''}`);
    }
    const disk = readJson(RUNS, {});
    for (const id of Object.keys(runs)) if (!active.has(id) && !disk[id]) delete runs[id];
    for (const [id, r] of Object.entries(disk)) if (!active.has(id)) runs[id] = r;
    refreshConfig();
    const max = maxAsked ?? CONFIG.maxParalleli;
    // Network outages (T648, ADR-0331): lightly probe any paused API family whose backoff elapsed before launching anything.
    for (const [netKey, entry] of Object.entries(readNetworkState({ stateDir: STATE_DIR }))) {
      if (entry?.stato !== 'giu') continue;
      const res = await checkNetwork(netKey, { stateDir: STATE_DIR, config: CONFIG, ...(probe ? { probe } : {}), say });
      if (res.checked && !res.ok && res.entry?.prossimo) {
        const synced = [];
        for (const r of Object.values(runs)) {
          if (r.stato === 'sospeso' && r.motivoSospensione === 'rete' && netKeyOf(r.provider, CONFIG) === netKey) {
            r.fermoFino = res.entry.prossimo;
            synced.push(r.id);
          }
        }
        if (synced.length) saveRuns(...synced);
      } else if (res.ok) {
        const woken = [];
        for (const r of Object.values(runs)) {
          if (r.stato === 'sospeso' && r.motivoSospensione === 'rete' && netKeyOf(r.provider, CONFIG) === netKey) {
            r.fermoFino = now();
            woken.push(r.id);
          }
        }
        if (woken.length) saveRuns(...woken);
      }
    }
    const orch = orchestrator();
    let budget = loadBudget({ skipUsage: (prov) => isNetworkDown(netKeyOf(prov, CONFIG), { stateDir: STATE_DIR }) });
    writeJson(BUDGET, budget);
    const tasks = loadTasks();
    // Background usage-limit detection and recovery for running Claude tasks (T794, ADR-0418):
    // runs before `writePlan` and `candidates` so `stato`/`PIANO.md` show the stall and a resumed run keeps its place.
    const relaunchStalled = async (run, { hit, kind = hit?.tipo ?? 'limite', tasks: curTasks, lock: curLock }) => {
      const id = run.id;
      const oldPid = run.pid;
      const sentinel = Promise.resolve();
      active.set(id, sentinel);
      // Snapshot active turns before `killTree(oldPid)` because killing a child inside `turno` can trigger `leave()`
      // before `releaseTaskTurns` runs; merge both so diary and resume prompt always know every stopped turn.
      const hadTurns = taskTurns(id, { dir: curLock });
      if (oldPid) {
        killTree(oldPid);
        await waitGone(oldPid);
      }
      const released = releaseTaskTurns(id, { dir: curLock });
      for (const x of released) if (x.pid) await waitGone(x.pid, 2000);
      const stoppedTurns = [...released];
      for (const t0 of hadTurns) {
        if (!stoppedTurns.some((x) => x.kind === t0.kind && x.pid === t0.pid)) stoppedTurns.push(t0);
      }
      const diskNow = readJson(RUNS, {})[id];
      if (diskNow?.stato === 'interrotto') {
        keepInterruption(run, diskNow);
        delete run.limiteInCorso;
        delete run.reteInCorso;
        run.pid = undefined;
        saveRuns(id);
        if (active.get(id) === sentinel) active.delete(id);
        return false;
      }
      const fromBacklog = curTasks.find((x) => x.id === id);
      const t = {
        ...fromBacklog,
        id,
        provider: run.provider,
        estimate: run.stima,
        ...(run.sforzo ? { sforzo: run.sforzo } : {}),
        needsBrowser: Boolean(fromBacklog?.needsBrowser ?? run.needsBrowser),
      };
      delete run.limiteInCorso;
      delete run.reteInCorso;
      run.tentativi = (run.tentativi ?? 0) + 1;
      if (kind === 'rete') run.reteRipreso = { chiave: hit.chiave, dal: hit.dal, alle: now(), tentativo: run.tentativi };
      else run.limiteRipreso = { chiave: hit.chiave, dal: hit.dal, alle: now(), tentativo: run.tentativi };
      run.stato = 'in corso';
      const prov = run.provider;
      const conf = CONFIG.providers[prov];
      const modelName = run.modello && run.modello !== modelArg(conf?.args) ? run.modello : modelOf(prov);
      const turnsNote = stoppedTurns.length ? ` (liberati turni: ${stoppedTurns.map((x) => x.kind).join(', ')})` : '';
      const why = kind === 'rete' ? 'dopo la rete in sottofondo' : 'dopo il limite in sottofondo';
      say(`riprendo ${id} su ${prov} (${modelName}${run.sforzo ? `, sforzo ${run.sforzo}` : ''}) ${why} in ${run.dir}${turnsNote}`);
      try {
        const resumePrompt = kind === 'rete' ? resumeNetworkPrompt(stoppedTurns) : RESUME_STALLED;
        const launched = launch(t, run, saveRuns, { resume: true, resumePrompt });
        const newPid = run.pid;
        const p = launched.then((r) => {
          if (active.get(id) !== p) return;
          finish(run, r, runs, saveRuns, { expectedPid: newPid });
        }).finally(() => { if (active.get(id) === p) active.delete(id); });
        active.set(id, p);
        return true;
      } catch (e) {
        if (active.get(id) === sentinel) active.delete(id);
        throw e;
      }
    };
    const stalledRes = await checkStalledLimits({
      runs,
      activeIds: active.keys(),
      budget,
      tasks,
      config: CONFIG,
      stateDir: STATE_DIR,
      lock: lockDir(),
      sayFn: say,
      saveRuns,
      readRunsDisk: () => readJson(RUNS, {}),
      ...(probe ? { probe } : {}),
      refreshBudget: (prov) => {
        const stale = readJson(BUDGET, {});
        if (stale[prov]) { delete stale[prov].letto; writeJson(BUDGET, stale); }
        budget = loadBudget({ skipUsage: (p) => isNetworkDown(netKeyOf(p, CONFIG), { stateDir: STATE_DIR }) });
        return budget;
      },
      relaunchRun: relaunchStalled,
    });
    budget = stalledRes.budget;
    // 5-hour window guard (ADR-0438): if an account with `limiti.guardiaFinestra` drops below threshold with >= 2 live
    // tasks and > 20 min before reset, suspend the most recently launched non-priority-0 task until reset.
    await checkWindowGuard({
      runs,
      activeIds: active.keys(),
      budget,
      tasks,
      config: CONFIG,
      stateDir: STATE_DIR,
      lock: lockDir(),
      sayFn: say,
      saveRuns,
      suspendRun: async (victim, { acc, threshold, sessione, resetIso, lock: curLock }) => {
        const id = victim.id;
        const oldPid = victim.pid;
        active.delete(id);
        Object.assign(victim, {
          stato: 'sospeso',
          motivoSospensione: 'guardia',
          fermoFino: resetIso,
          sospesoAlle: now(),
          sospesoFinestra: sessione,
          pid: undefined,
        });
        delete victim.limiteInCorso;
        delete victim.reteInCorso;
        saveRuns(id);
        if (oldPid) {
          killTree(oldPid);
          await waitGone(oldPid);
        }
        const released = releaseTaskTurns(id, { dir: curLock });
        for (const x of released) if (x.pid) await waitGone(x.pid, 2000);
        const turnsNote = released.length ? `, liberati turni: ${released.map((x) => x.kind).join(', ')}` : '';
        say(`${id}: guardia finestra su ${acc} (${sessione} % < ${threshold} %), sospeso fino al reset delle ${formatClockHM(resetIso)} (conversazione tenuta${turnsNote})`);
        return true;
      },
    });
    const queues = plan(tasks, runs, budget, only);
    const awaited = restart?.dopo ? restartPath(restart.dopo, tasks) : new Set();
    /** Whether a shutdown or a restart keeps a task from starting: every task, but the one a restart waits for and what it needs. */
    const heldBack = (id) => Boolean(stop) && !awaited.has(id);
    updateSlots(budget, queues);
    writeJson(BUDGET, budget);
    writePlan(queues, budget, { runs });
    // Suspended runs whose limit or network wait has elapsed come first; then ready tasks within the budget.
    const candidates = [
      ...Object.values(runs).filter((r) => r.stato === 'sospeso' && !r.integrato && !active.has(r.id) && new Date(r.fermoFino) <= new Date() && !isNetworkDown(netKeyOf(r.provider, CONFIG), { stateDir: STATE_DIR }))
        .map((r) => {
          const fromBacklog = tasks.find((t) => t.id === r.id);
          return { ...fromBacklog, id: r.id, provider: r.provider, estimate: r.stima, ...(r.sforzo ? { sforzo: r.sforzo } : {}), needsBrowser: Boolean(fromBacklog?.needsBrowser ?? r.needsBrowser) };
        }),
      ...queues.pronti.filter((t) => (!runs[t.id] || startsOver(runs[t.id], t)) && (!task || t.id === task)),
    ];
    // The generator runs outside the places (T569, ADR-0285): no place under the ceiling of its CLI, none given back to a task.
    gen?.tick({ budget, stopping: Boolean(halt) });
    const live = () => [...active.keys()].map((id) => runs[id]);
    // Starts or resumes a task: its run (a new one gets its worktree), the line of the diary (`nota`: who decided, the risk taken).
    const start = (t, { resuming = false, nota = '' } = {}) => {
      const prov = t.provider;
      const b = budget[prov];
      const past = !resuming && runs[t.id] ? retireRun(runs[t.id]).precedenti : undefined;
      const sforzo = t.sforzo ?? runs[t.id]?.sforzo ?? CONFIG.providers[prov]?.sforzo;
      const startedAt = now();
      const run = resuming ? runs[t.id] : { id: t.id, provider: prov, ...(sforzo ? { sforzo } : {}), stima: t.estimate, tentativi: 0, inizio: startedAt, ...(past ? { precedenti: past } : {}), ...(() => { const w = taskWorktree(t.id); return { dir: w.dir, branch: w.branch }; })() };
      const wasNetRetry = resuming && run.motivoSospensione === 'rete';
      delete run.motivoSospensione;
      delete run.fermoFino;
      delete run.sospesoAlle;
      delete run.sospesoFinestra;
      delete run.limiteInCorso;
      delete run.reteInCorso;
      run.ultimoAvvio = startedAt;
      if (sforzo) run.sforzo = sforzo;
      run.tentativi += 1;
      run.needsBrowser = Boolean(t.needsBrowser);
      if (!resuming) lastLaunch = Date.now();
      run.stato = 'in corso';
      run.prima ??= { settimana: b.residuo, sessione: b.sessione };
      runs[t.id] = run;
      saveRuns(t.id);
      const netEntry = networkEntry(netKeyOf(prov, CONFIG), { stateDir: STATE_DIR });
      const launchLine = `${run.sessione ? 'riprendo' : 'lancio'} ${t.id}${past ? ' da capo' : ''} su ${t.provider} (${resuming && run.modello && run.modello !== modelArg(CONFIG.providers[prov].args) ? run.modello : modelOf(prov)}${run.sforzo ? `, sforzo ${run.sforzo}` : ''}) in ${run.dir}${nota}`;
      // Silent retry during a half-open network check (e.g. 529 on POST while GET probe passed): do not spam the diary per attempt.
      if (wasNetRetry && netEntry?.stato === 'verifica' && !netEntry?.segnalataTornata) console.log(`[${now()}] ${launchLine}`);
      else say(launchLine);
      const launched = launch(t, run, saveRuns);
      const myPid = run.pid;
      const p = launched.then((r) => {
        if (active.get(t.id) !== p) return;
        finish(run, r, runs, saveRuns, { expectedPid: myPid });
      }).finally(() => { if (active.get(t.id) === p) active.delete(t.id); });
      active.set(t.id, p);
    };
    // The launch mode (T641, ADR-0324): its scheduled change, then what the orchestrator asked for with `lancia`, checked again
    // now: the rules always, the week and the window unless it took the risk. In both modes.
    const mode = applyDueMode({ runs, tasks });
    const launches = mode.lanci.filter((l) => !heldBack(l.id));
    if (launches.length) {
      const all = only ? plan(tasks, runs, budget) : queues;
      // Off the file first: a launch that throws (its worktree) is not asked for again at every start.
      dropLaunches(launches);
      for (const req of launches) {
        const t = tasks.find((x) => x.id === req.id) ?? { id: req.id, status: '?', deps: [] };
        const c = launchCheck(t, { queues: all, runs, budget, live: live(), orch, max });
        const netBlocked = t.provider && isNetworkDown(netKeyOf(t.provider, CONFIG), { stateDir: STATE_DIR }) ? [`rete giù su ${netKeyOf(t.provider, CONFIG)}`] : [];
        const refused = c.blocchi.length ? c.blocchi : netBlocked.length ? netBlocked : !req.rischio && c.rischi.length ? c.rischi : [];
        if (refused.length) say(`${req.id}: rifiutato al lancio (${refused.join('; ')}), chiesto con lancia${req.rischio ? ' --rischio' : ''}`);
        else start(t, { nota: launchNote(req, c) });
      }
    }
    for (const t of candidates.filter((c) => !heldBack(c.id))) {
      if (active.size >= max) break;
      if (active.has(t.id)) continue; // just started by `lancia`
      // A task runs only on its provider: if that one cannot take it, it waits (ADR-0119).
      const resuming = Boolean(runs[t.id]) && !startsOver(runs[t.id], t);
      // In manual mode a new task starts only with `lancia`; a run that resumes was decided when it started (T641).
      if (!resuming && mode.modo === 'manuale') continue;
      const prov = t.provider;
      if (isNetworkDown(netKeyOf(prov, CONFIG), { stateDir: STATE_DIR })) continue;
      if (!allowedProviders(t, CONFIG).includes(prov)) continue;
      if (!fitsOn(prov, t, { budget, live: live(), orch, resuming })) continue;
      if (holdBack(t, live(), { resuming, lastLaunch, config: CONFIG })) continue;
      start(t, { resuming });
    }
    // Manual mode: a free place with a ready task makes one question for the orchestrator, until it answers (T641).
    if ((!stop || awaited.size) && mode.modo === 'manuale') {
      const q = launchQuestion({ queues: { ...queues, pronti: queues.pronti.filter((t) => !heldBack(t.id)) }, runs, budget, live: live(), orch, max, lastLaunch, task });
      const m = modeOf();
      if (m.modo === 'manuale' && !m.lanci.length && shouldAsk(m.domanda, q)) {
        editMode((x) => ({ ...x, domanda: { t: now(), chiave: q.chiave, ...(q.reset ? { reset: q.reset } : {}), testo: q.testo, automatico: q.automatico } }));
        say(q.testo);
      }
    }
    if (stop && !active.size && restartReady(restart, runs, tasks)) {
      const record = shutdownRecord(readJson(RUNS, {}), stop);
      if (restart) record.riavvio = { ...(restart.dopo ? { dopo: restart.dopo } : {}), pid: process.pid };
      writeJson(SHUTDOWN, record);
      for (const file of [STOP, RESTART, PROCESS]) fs.rmSync(file, { force: true });
      if (restart) say(`riavvio della pipeline (riavvia --dopo${restart.dopo ? ` ${restart.dopo}, integrato` : ''}${restart.chi ? `, ${restart.chi}` : ''})`);
      else say(`pipeline spenta (ferma --${stop.modo}${stop.chi ? `, ${stop.chi}` : ''})${record.interrotti.length ? `: interrotti ${record.interrotti.join(', ')}, riprendono al riavvio` : ''}`);
      return { fermata: stop.modo, record, riavvio: Boolean(restart) };
    }
    if (!active.size) {
      const waiting = Object.values(runs).filter((r) => r.stato === 'sospeso');
      // A launch asked for with `lancia` keeps it going, also without --sempre (T641).
      if (!waiting.length && !always && !gen?.running() && !modeOf().lanci.length) { fs.rmSync(PROCESS, { force: true }); console.log('Niente da lanciare: fine.'); return; }
      if (waiting.length) {
        const next = Math.min(...waiting.map((r) => new Date(r.fermoFino).getTime()));
        // Once per wait, and only on the console: the diary is for events.
        if (next !== waitingUntil) {
          const onlyNet = waiting.every((r) => r.motivoSospensione === 'rete');
          const onlyGuard = waiting.every((r) => r.motivoSospensione === 'guardia');
          const anyNet = waiting.some((r) => r.motivoSospensione === 'rete');
          const why = onlyNet ? 'per la rete' : onlyGuard ? 'dalla guardia finestra' : anyNet ? 'per limiti o rete' : 'per i limiti';
          console.log(`[${now()}] tutti fermi ${why}; riprendo il ${new Date(next).toISOString()}`);
        }
        waitingUntil = next;
      }
    }
    // The wait ends early when a task ends, a shutdown or a restart is asked for (or given up), config.json changes, or the launch
    // mode does (`lancia`, `aspetta`, `modalita`: T641).
    const size = active.size;
    const stamp = mtimeOf(pathsOf().mode);
    for (let i = 0; i < CONFIG.controlloSecondi && active.size === size && stampOf(STOP, RESTART, CONFIG_FILE) === asked && mtimeOf(pathsOf().mode) === stamp; i++) await new Promise((r) => setTimeout(r, 1000));
  }
}

/** Copies an interruption from the runs on disk into a run this process holds (`stato`, when, why). */
function keepInterruption(run, disk) {
  Object.assign(run, { stato: 'interrotto', interrotto: disk.interrotto, spegnimento: disk.spegnimento, limiteInCorso: undefined, reteInCorso: undefined });
}

/**
 * What a starting pipeline finds in the runs a process before it left (mutates them): `seguiti` still working (followed),
 * `finiti` whose CLI ended with an outcome in its log while nobody watched (to finish), `persi` gone without one (resumed),
 * `ripresi` interrupted by `ferma --ora` (resumed with their conversation).
 */
export function recoverRuns(runs, { isAlive = alive, readLog = () => '', at = now() } = {}) {
  const found = { seguiti: [], finiti: [], persi: [], ripresi: [] };
  for (const r of Object.values(runs)) {
    if (r.stato === 'interrotto' && r.spegnimento) {
      Object.assign(r, { stato: 'sospeso', fermoFino: at, pid: undefined, spegnimento: undefined, limiteInCorso: undefined, reteInCorso: undefined });
      found.ripresi.push(r);
    } else if (r.stato !== 'in corso') continue;
    else if (isAlive(r.pid)) found.seguiti.push(r);
    else if (readOutput(readLog(r)).outcome) found.finiti.push(r);
    else {
      Object.assign(r, { stato: 'sospeso', fermoFino: at, pid: undefined, limiteInCorso: undefined, reteInCorso: undefined });
      found.persi.push(r);
    }
  }
  return found;
}

/** The record of a shutdown (`spegnimento.json`): how and when, and where each run was left. */
export function shutdownRecord(runs, stop, at = now()) {
  const all = Object.values(runs);
  const ids = (f) => all.filter(f).map((r) => r.id);
  return {
    t: at,
    modo: stop.modo,
    chi: stop.chi,
    richiesta: stop.t,
    interrotti: ids((r) => r.stato === 'interrotto' && r.spegnimento),
    finitiNellAttesa: ids((r) => r.stato === 'finito' && stop.t && r.fine >= stop.t),
    inCorso: ids((r) => r.stato === 'in corso'),
    sospesi: ids((r) => r.stato === 'sospeso'),
  };
}

/**
 * What the orchestrator of the next start is told about the last shutdown: what was running and was interrupted, what
 * finished while the pipeline waited or was off (with the outcomes), what is still working, what waits for its limits.
 */
export function shutdownSummary(record, runs) {
  if (!record?.t) return [];
  const how = record.riavvio ? `riavvia --dopo${record.riavvio.dopo ? ` ${record.riavvio.dopo}` : ''}: riavviata col codice nuovo dopo la fine dei task in corso` : { ora: 'ferma --ora: i task in corso interrotti', dopo: 'ferma --dopo: dopo la fine dei task in corso', esci: '/esci: i task in corso lasciati al lavoro' }[record.modo] ?? record.modo;
  const outcome = (id) => `${id}${runs[id]?.esito ? ` — ${runs[id].esito}` : ` (${runs[id]?.stato ?? 'non più nelle esecuzioni'})`}`;
  const after = Object.values(runs).filter((r) => r.fine && r.fine >= record.t).map((r) => r.id);
  const lines = [`- ${record.riavvio ? 'Riavviata' : 'Spenta'} il ${record.t} (${how}${record.chi ? `, ${record.chi}` : ''}).`];
  if (record.interrotti?.length) lines.push(`- Interrotti allo spegnimento, riprendono ora la loro conversazione: ${record.interrotti.join(', ')}.`);
  if (record.finitiNellAttesa?.length) lines.push(`- Finiti mentre aspettava di spegnersi: ${record.finitiNellAttesa.map(outcome).join('; ')}.`);
  if (after.length) lines.push(`- Finiti mentre era spenta: ${after.map(outcome).join('; ')}.`);
  const still = (record.inCorso ?? []).filter((id) => runs[id]?.stato === 'in corso');
  if (still.length) lines.push(`- Ancora al lavoro: ${still.join(', ')}.`);
  if (record.sospesi?.length) lines.push(`- Fermi per i limiti allo spegnimento: ${record.sospesi.join(', ')}.`);
  if (lines.length === 1) lines.push('- Nessun task era in corso.');
  return lines;
}

/**
 * Asks the running pipeline to shut down (ADR-0090): `ora` interrupts every running task now, keeping its conversation
 * (it resumes at the next start); `dopo` launches nothing new and waits for the running ones. The process that runs the
 * pipeline (`esegui`, `orchestra`) obeys and ends; without one, `ora` still interrupts and the record is written here.
 */
export function requestStop(modo, { chi, ...opts } = {}) {
  const p = pathsOf(opts);
  const stop = { modo, t: now(), chi };
  writeJson(p.stop, stop);
  const interrupted = modo === 'ora' ? interruptTasks(['--tutti'], { ...opts, spegnimento: true }) : [];
  const owner = readJson(path.join(p.stateDir, 'processo.json'), undefined);
  const running = owner?.pid && owner.pid !== process.pid && !alive(owner.pid) ? undefined : owner?.pid;
  if (!running) {
    // Nobody to obey it: the shutdown is already done (a generation it left running stops too).
    if (!opts.repo && !opts.stateDir) generatorOf().stop(`ferma --${modo}`, readJson(p.budget, {}));
    writeJson(p.shutdown, shutdownRecord(readJson(p.runs, {}), stop));
    fs.rmSync(p.stop, { force: true });
  }
  return { stop, interrupted, running };
}

/** Whether a restart may happen as far as its task goes: none named, or the one named is integrated (by `integra`, or closed in the backlog). */
export function restartReady(req, runs = {}, tasks = []) {
  if (!req?.dopo) return true;
  const t = tasks.find((x) => x.id === req.dopo);
  const run = runs[req.dopo];
  return Boolean(t && isDone(t.status)) || (Boolean(run?.integrato) && !startsOver(run, t));
}

/** The task a restart waits for and the unfinished ones it depends on: what may still start, or it would wait for ever. */
export function restartPath(id, tasks, seen = new Set()) {
  const t = tasks.find((x) => x.id === id);
  if (seen.has(id) || !t || isDone(t.status)) return seen;
  seen.add(id);
  for (const d of t.deps ?? []) restartPath(d, tasks, seen);
  return seen;
}

/** What a restart asked for still waits for, in one line (`stato`, the web page). */
export function describeRestart(req, runs = {}, tasks = []) {
  const live = Object.values(runs).filter((r) => r.stato === 'in corso').map((r) => r.id);
  const waits = [];
  if (live.length) waits.push(`la fine di ${live.join(', ')}`);
  if (!restartReady(req, runs, tasks)) waits.push(`che ${req.dopo} sia integrato (${runs[req.dopo]?.stato ?? tasks.find((t) => t.id === req.dopo)?.status ?? 'non è nel backlog'})`);
  return `riavvia --dopo${req.dopo ? ` ${req.dopo}` : ''}, chiesto il ${req.t}${req.chi ? ` (${req.chi})` : ''}: ${waits.length ? `aspetta ${waits.join(' e ')}` : 'parte al prossimo controllo'}`;
}

export const RESTART_USAGE = 'Uso: riavvia --dopo [Txx] | --annulla';

/** `--dopo [Txx]`, `--annulla`, `--chi <chi>` (in the chat also without the dashes) → { dopo?, annulla?, chi? }. */
export function parseRestartArgs(args) {
  const out = {};
  let what;
  for (let i = 0; i < args.length; i++) {
    const a = args[i].replace(/^--/, '');
    if (a === 'chi') out.chi = args[++i];
    else if (a === 'annulla' && !what) { what = a; out.annulla = true; }
    else if (a === 'dopo' && !what) {
      what = a;
      if (/^T\d+[a-z]?$/.test(args[i + 1] ?? '')) out.dopo = args[++i];
    } else throw new Error(RESTART_USAGE);
  }
  if (!what) throw new Error(RESTART_USAGE);
  return out;
}

/**
 * `riavvia --dopo [Txx]` (ADR-0408): asks the running `orchestra` to start itself again with the code on disk once the running
 * tasks have ended and, if it is named, `Txx` is integrated; nothing else starts meanwhile. Refused where nobody could obey it.
 */
export function requestRestart({ dopo, chi, ...opts } = {}) {
  const p = pathsOf(opts);
  const owner = readJson(path.join(p.stateDir, 'processo.json'), undefined);
  if (!pipelineRunning(p)) throw new Error('Nessuna pipeline accesa: il codice nuovo vale dal prossimo avvio');
  if (owner.comando !== 'orchestra') throw new Error(`La pipeline accesa (processo ${owner.pid}) non sa riavviarsi (è \`esegui\` da solo, o è di prima di \`riavvia\`): \`ferma --dopo\`, poi la si riaccende a mano`);
  if (fs.existsSync(p.stop)) throw new Error('La pipeline si sta già spegnendo (ferma)');
  const tasks = parseBacklog(readText(p.backlog));
  if (dopo && !tasks.some((t) => t.id === dopo)) throw new Error(`${dopo} non è nel backlog`);
  const richiesta = { t: now(), ...(dopo ? { dopo } : {}), ...(chi ? { chi } : {}) };
  writeJson(p.restart, richiesta);
  return { richiesta, descrizione: describeRestart(richiesta, readJson(p.runs, {}), tasks) };
}

/** `riavvia --annulla`: gives up the restart asked for; the launches go on as before. Says whether there was one. */
export function cancelRestart({ chi, ...opts } = {}) {
  const p = pathsOf(opts);
  if (!fs.existsSync(p.restart)) return false;
  fs.rmSync(p.restart, { force: true });
  say(`riavvio annullato${chi ? ` (${chi})` : ''}: i lanci riprendono`, p.report);
  return true;
}

export function finish(run, { code, text, log }, runs, saveRuns, opts = {}) {
  // A process stopped by the pipeline itself to resume after a background usage limit has already been replaced by a new one:
  // its exit must never mark the run `finito`, `fallito` or `interrotto`.
  if (opts.expectedPid !== undefined && run.pid !== opts.expectedPid) return;
  const stateDir = opts.stateDir ?? STATE_DIR;
  const config = opts.config ?? CONFIG;
  const sayFn = opts.say ?? say;
  const budgetFile = opts.budgetFile ?? BUDGET;
  const runsFile = opts.runsFile ?? RUNS;
  const historyFile = opts.historyFile ?? HISTORY;
  const loadBudgetFn = opts.loadBudget ?? (() => loadBudget({ config, budgetFile }));
  const nowMs = opts.nowMs ?? Date.now();
  const at = new Date(nowMs).toISOString();

  const out = readOutput(text);
  if (out.session) run.sessione = out.session;
  run.pid = undefined;
  delete run.limiteInCorso;
  delete run.reteInCorso;
  // Stopped on purpose (`interrompi`, `ferma --ora`): it waits, with its conversation, for `riprendi` or the next start.
  const disk = readJson(runsFile, {})[run.id];
  if (disk?.stato === 'interrotto' || run.stato === 'interrotto') {
    keepInterruption(run, disk?.stato === 'interrotto' ? disk : run);
    sayFn(`${run.id}: interrotto (${run.spegnimento ? 'riprende al riavvio' : `riprende con riprendi ${run.id}`})`);
    saveRuns(run.id);
    return;
  }
  if ((disk?.stato === 'sospeso' && disk?.motivoSospensione === 'guardia') || (run.stato === 'sospeso' && run.motivoSospensione === 'guardia')) {
    return;
  }
  const said = out.error || code !== 0 ? cliSaid(text) : '';
  const limit = usageLimit(said);
  const net = !limit && !out.outcome && (out.error || code !== 0) ? networkError(said) : undefined;
  const netKey = netKeyOf(run.provider, config);
  if (net) {
    // Network / access failure (T648, ADR-0331): keep the conversation and wait for the network, never mark `fallito`.
    const entry = recordNetworkDown(netKey, net, { stateDir, config, nowMs, say: sayFn });
    Object.assign(run, {
      stato: 'sospeso',
      motivoSospensione: 'rete',
      fermoFino: entry.prossimo,
      reteTentativi: (run.reteTentativi ?? 0) + 1,
    });
    console.log(`[${at}] ${run.id}: rete giù su ${netKey} (${net}), riprendo con la stessa conversazione dopo ${entry.prossimo}`);
    saveRuns(run.id);
    return;
  }
  if (limit || code === 0 || out.outcome) confirmNetworkUp(netKey, { stateDir, nowMs, say: sayFn });
  delete run.motivoSospensione;
  delete run.reteTentativi;
  const stale = readJson(budgetFile, {});
  if (stale[run.provider]) { delete stale[run.provider].letto; writeJson(budgetFile, stale); }
  const budget = loadBudgetFn();
  if (limit) {
    Object.assign(run, { stato: 'sospeso', fermoFino: limit.toISOString() });
    budget[run.provider].fermoFino = limit.toISOString();
    const residuo = Math.min(budget[run.provider].residuo, config.sogliaUnSolo - 1);
    budget[run.provider].residuo = residuo;
    if (config.providers?.[run.provider]?.finestra5h === false) {
      budget[run.provider].sessione = residuo;
    }
    sayFn(`${run.id}: limite di ${run.provider}, riprendo dopo ${run.fermoFino}`);
  } else {
    const boundaryRepo = opts.repo ?? (run.dir && fs.existsSync(run.dir) ? run.dir : undefined);
    const diff = boundaryRepo ? taskBoundary(run.id, { repo: boundaryRepo, config, base: config.base }) : undefined;
    const confine = mergeBoundary(diff, out.boundary);
    Object.assign(run, {
      stato: 'finito',
      fine: at,
      esito: out.outcome ?? (code === 0 ? 'ESITO: ? (senza riga)' : `ESITO: fallito (codice ${code})`),
      browser: out.browser,
      ...(confine ? { confine } : {}),
    });
    // The counters just read (loadBudget above) say what the task really cost, other work on the same account included.
    const b = budget[run.provider];
    const dopo = b.letto && nowMs - Date.parse(b.letto) < 60_000 ? { settimana: b.residuo, sessione: b.sessione } : undefined;
    if (!dopo) b.residuo = Math.max(0, b.residuo - scaledEstimate(run.provider, run.stima, config));
    b.aggiornato = at;
    fs.mkdirSync(path.dirname(historyFile), { recursive: true });
    fs.appendFileSync(historyFile, JSON.stringify(consumptionRow(run, out, dopo, config)) + '\n');
    sayFn(`${run.id}: ${run.esito}${run.browser ? ` · ${run.browser}` : ''}${run.confine ? ` · confine: ${formatBoundary(run.confine)}` : ''} (riepilogo e conversazione: node tools/pipeline/pipeline.mjs traccia ${run.id})`);
  }
  writeJson(budgetFile, budget);
  saveRuns(run.id);
}

/** What `stato` shows without moving the slots (only `esegui` moves them): ceiling, forecast, reset, schedule. */
function showSlots(budget, queues) {
  const demand = demandOf(queues);
  for (const [prov, conf] of Object.entries(CONFIG.providers)) {
    const b = (budget[prov] ??= { residuo: 100 });
    Object.assign(b, { tetto: ceilingOf(prov), previsione: forecastEmpty(b.storia, Date.now(), CONFIG.giorniPrevisione ?? 3), resetSettimana: weeklyResetOf(b, conf), domanda: demand[prov] ?? 0 });
    b.slot = b.tetto < 1 ? 0 : Math.max(1, Math.min(b.slot ?? 1, b.tetto));
  }
}

// --- Turns (ADR-0088) ------------------------------------------------------------------------------------------

/**
 * The lock of the heavy operations, shared by every worktree: `.pipeline/lock/` of the main repository (the worktrees of the
 * tasks have their own `.pipeline/`), or `PIPELINE_LOCK`.
 */
export function lockDir() {
  if (process.env.PIPELINE_LOCK) return process.env.PIPELINE_LOCK;
  if (process.env.PIPELINE_STATE) return path.join(STATE_DIR, 'lock');
  try { return path.join(path.resolve(git(['rev-parse', '--path-format=absolute', '--git-common-dir']), '..'), '.pipeline', 'lock'); }
  catch { return path.join(STATE_DIR, 'lock'); }
}

/** The kinds of turn and how long one may hold it before it counts as abandoned (`turni` in config.json). */
export const TURNS = { browser: 45, test: 60, typecheck: 10, build: 10, ...Object.fromEntries(Object.entries(CONFIG.turni ?? {}).map(([k, v]) => [k, v.massimoMinuti ?? v])) };

/** What a turn already covers: a command inside it takes no other turn (the typecheck in `npm run build`, the build before the preview). */
export const COVERS = { browser: ['browser', 'build', 'typecheck'], test: ['test', 'build', 'typecheck'], build: ['build', 'typecheck'], typecheck: ['typecheck'] };

/**
 * Whether `me` already holds what `kind` asks for, so it must not wait for itself: a command started inside a turn (`PIPELINE_TURNO`,
 * the kinds held by its ancestors), or a task whose preview, in the background of another shell, holds the browser's turn: the only
 * turn that does not end by itself. Any other turn of the same task ends on its own, and waiting for it is right.
 */
export function coveredBy(kind, me, { held = process.env.PIPELINE_TURNO, dir = lockDir(), isAlive = alive, nowMs = Date.now() } = {}) {
  const kinds = String(held ?? '').split(',').filter(Boolean);
  if (kinds.some((k) => COVERS[k]?.includes(kind))) return true;
  return COVERS.browser.includes(kind) && holderOf('browser', { dir, isAlive, nowMs })?.chi === me.chi;
}

/** Who holds a turn now (`{ chi, pid, comando, dal }`), or undefined: a holder whose process is gone or older than its limit does not. */
export function holderOf(kind, { dir = lockDir(), nowMs = Date.now(), isAlive = alive, minutes = TURNS[kind] ?? 60 } = {}) {
  const h = readJson(path.join(dir, `${kind}.json`), undefined);
  if (!h) return undefined;
  if (!isAlive(h.pid) || nowMs - Date.parse(h.dal) > minutes * 60_000) return undefined;
  return h;
}

/**
 * Tries to take a turn for `me` (`{ chi, pid, comando }`): free, and `me` first among the living waiting (a queue in arrival
 * order, `<kind>.attesa/`), so nobody waits forever behind newcomers. Taken: the holder's file, created exclusively (two
 * processes at once: one wins). Not taken: `me` is in the queue, and the answer says who holds it.
 */
export function tryTurn(kind, me, { dir = lockDir(), nowMs = Date.now(), isAlive = alive } = {}) {
  const queue = path.join(dir, `${kind}.attesa`);
  fs.mkdirSync(queue, { recursive: true });
  const mine = path.join(queue, `${String(me.arrivo ?? nowMs).padStart(15, '0')}-${me.pid}.json`);
  if (!fs.readdirSync(queue).some((f) => f.endsWith(`-${me.pid}.json`))) writeJson(mine, { ...me, arrivo: me.arrivo ?? nowMs });
  const waiting = fs.readdirSync(queue).sort().filter((f) => {
    const w = readJson(path.join(queue, f), undefined);
    if (w && isAlive(w.pid)) return true;
    try { fs.rmSync(path.join(queue, f)); } catch { /* another one cleaned it */ }
    return false;
  });
  const lock = path.join(dir, `${kind}.json`);
  const holder = holderOf(kind, { dir, nowMs, isAlive });
  if (holder) return { taken: holder.pid === me.pid, holder };
  if (!waiting[0]?.endsWith(`-${me.pid}.json`)) return { taken: false, holder: readJson(path.join(queue, waiting[0]), undefined), queued: true };
  try { fs.rmSync(lock, { force: true }); } catch { /* gone already */ }
  try {
    fs.writeFileSync(lock, JSON.stringify({ chi: me.chi, pid: me.pid, comando: me.comando, dal: new Date(nowMs).toISOString() }, null, 2) + '\n', { flag: 'wx' });
  } catch { return { taken: false, holder: holderOf(kind, { dir, nowMs, isAlive }) }; }
  for (const f of fs.readdirSync(queue)) if (f.endsWith(`-${me.pid}.json`)) fs.rmSync(path.join(queue, f), { force: true });
  return { taken: true };
}

/** Leaves a turn (only its holder) and the queue. */
export function leaveTurn(kind, pid, { dir = lockDir() } = {}) {
  const lock = path.join(dir, `${kind}.json`);
  if (readJson(lock, {}).pid === pid) fs.rmSync(lock, { force: true });
  const queue = path.join(dir, `${kind}.attesa`);
  if (fs.existsSync(queue)) for (const f of fs.readdirSync(queue)) if (f.endsWith(`-${pid}.json`)) fs.rmSync(path.join(queue, f), { force: true });
}

/** Active turns (`browser`, `test`, `typecheck`, `build`) currently held or queued by `id`. */
export function taskTurns(id, { dir = lockDir(), nowMs = Date.now(), isAlive = alive } = {}) {
  if (!id || !dir || !fs.existsSync(dir)) return [];
  const turns = [];
  for (const kind of Object.keys(TURNS)) {
    const h = holderOf(kind, { dir, nowMs, isAlive });
    if (h?.chi === id) turns.push({ kind, pid: h.pid, ruolo: 'titolare', comando: h.comando, dal: h.dal });
    const queue = path.join(dir, `${kind}.attesa`);
    if (fs.existsSync(queue)) {
      for (const f of fs.readdirSync(queue).sort()) {
        const w = readJson(path.join(queue, f), undefined);
        if (w?.chi === id && w.pid && isAlive(w.pid)) {
          turns.push({ kind, pid: w.pid, ruolo: 'attesa', comando: w.comando });
        }
      }
    }
  }
  return turns;
}

/**
 * Releases every turn (`browser`, `test`, `typecheck`, `build`) held or queued by `id` (matched via `chi`, set from
 * `PIPELINE_TASK`), killing any living `turno` process tree first (on Windows a background shell may have detached from
 * the CLI tree, and `taskkill /F` skips exit handlers so lock files stay on disk). Never touches other tasks' turns.
 */
export function releaseTaskTurns(id, { dir = lockDir(), kill = killTree, isAlive = alive } = {}) {
  if (!id || !dir || !fs.existsSync(dir)) return [];
  const released = [];
  for (const kind of Object.keys(TURNS)) {
    const lock = path.join(dir, `${kind}.json`);
    const h = readJson(lock, undefined);
    if (h?.chi === id) {
      if (h.pid && isAlive(h.pid)) kill(h.pid);
      leaveTurn(kind, h.pid, { dir });
      released.push({ kind, pid: h.pid, ruolo: 'titolare', comando: h.comando });
    }
    const queue = path.join(dir, `${kind}.attesa`);
    if (fs.existsSync(queue)) {
      for (const f of fs.readdirSync(queue)) {
        const file = path.join(queue, f);
        const w = readJson(file, undefined);
        if (w?.chi !== id) continue;
        if (w.pid && isAlive(w.pid)) kill(w.pid);
        try { fs.rmSync(file, { force: true }); } catch { /* gone already */ }
        released.push({ kind, pid: w.pid, ruolo: 'attesa', comando: w.comando });
      }
    }
  }
  return released;
}

/** Every turn: who holds it and how many wait. */
export function turnsOf({ dir = lockDir() } = {}) {
  return Object.fromEntries(Object.keys(TURNS).map((kind) => {
    const queue = path.join(dir, `${kind}.attesa`);
    const waiting = fs.existsSync(queue) ? fs.readdirSync(queue).filter((f) => alive(readJson(path.join(queue, f), {}).pid)).length : 0;
    return [kind, { ...holderOf(kind, { dir }), attesa: waiting }];
  }));
}

/** The kinds of turn whose output goes to a log, with only a summary to the agent: the browser's preview stays attached. */
const LOGGED_TURNS = new Set(['test', 'typecheck', 'build']);
const TAIL_LINES = 20;
const ERROR_LINES = 120;
const ERROR_CONTEXT = 6;
const ERROR_LINE = /\bFAIL\b|\bfailed\b|\berror\b|AssertionError|Unhandled|\bTimeout\b|^\s*[×✗❯]/i;

/** What an agent reads of a turn's output: the last lines if it passed, the blocks of errors if not; the log has the rest. */
export function summarizeTurn(kind, output, code, logFile) {
  // eslint-disable-next-line no-control-regex
  const lines = String(output).replace(/\u001b\[[0-9;]*m/g, '').split(/\r?\n/);
  while (lines.length && !lines.at(-1).trim()) lines.pop();
  if (code === 0) return [...lines.slice(-TAIL_LINES), `[turno ${kind}] riuscito (codice 0); output intero: ${logFile}`].join('\n');
  const keep = new Set();
  lines.forEach((line, i) => { if (ERROR_LINE.test(line)) for (let j = i; j <= i + ERROR_CONTEXT && j < lines.length; j++) keep.add(j); });
  const picked = keep.size ? [...keep].sort((a, b) => a - b).map((i) => lines[i]) : lines.slice(-ERROR_LINES);
  return [...picked.slice(0, ERROR_LINES), `[turno ${kind}] FALLITO (codice ${code}); output intero: ${logFile}`].join('\n');
}

/**
 * `turno <kind> -- <command>`: waits for the turn, runs the command (its exit code is ours) and leaves the turn when it ends,
 * however it ends. Tests, typecheck and build write to `.pipeline/turno-<kind>.log` of the worktree and print a summary; a
 * preview started this way keeps its output and holds the browser's turn until it is stopped.
 */
export async function runInTurn(kind, command, { dir = lockDir(), every = Number(process.env.PIPELINE_TURNO_OGNI ?? 5000), logDir = path.join(process.cwd(), '.pipeline') } = {}) {
  if (!TURNS[kind]) { console.error(`Turno sconosciuto: ${kind} (${Object.keys(TURNS).join(', ')})`); return 2; }
  const me = { chi: process.env.PIPELINE_TASK ?? path.basename(process.cwd()), pid: process.pid, comando: command.join(' '), arrivo: Date.now() };
  const inherited = process.env.PIPELINE_TURNO;
  let activeChild;
  const spawnIt = (stdio, env) => new Promise((resolve) => {
    // Not detached: the shell shares the caller's console (a hidden one under a task), so it opens no window (T425).
    const child = spawn(command.join(' '), { stdio, shell: true, windowsHide: true, env: { ...withoutApiKeys(process.env), ...env } });
    activeChild = child;
    child.on('error', (e) => { activeChild = undefined; console.error(e.message); resolve(1); });
    child.on('close', (c) => { activeChild = undefined; resolve(c ?? 1); });
  });
  const run = async (env) => {
    if (!LOGGED_TURNS.has(kind)) return spawnIt('inherit', env);
    fs.mkdirSync(logDir, { recursive: true });
    const logFile = path.join(logDir, `turno-${kind}.log`);
    const fd = fs.openSync(logFile, 'w');
    const code = await spawnIt(['inherit', fd, fd], env);
    fs.closeSync(fd);
    console.log(summarizeTurn(kind, readText(logFile), code, logFile));
    return code;
  };
  if (coveredBy(kind, me, { dir })) {
    console.error(`[turno ${kind}] già coperto da un turno di ${me.chi}: ${me.comando}`);
    return run({});
  }
  const leave = () => leaveTurn(kind, me.pid, { dir });
  process.on('exit', leave);
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { if (activeChild?.pid) killTree(activeChild.pid); leave(); process.exit(130); });
  let told;
  for (;;) {
    const r = tryTurn(kind, me, { dir });
    if (r.taken) break;
    const who = r.holder ? `${r.holder.chi} (${r.holder.comando}, dal ${r.holder.dal ?? 'in coda prima di te'})` : '?';
    if (who !== told) console.error(`[turno ${kind}] aspetto: tocca prima a ${who}`);
    told = who;
    await new Promise((res) => setTimeout(res, every));
  }
  console.error(`[turno ${kind}] è mio: ${me.comando}`);
  const code = await run({ PIPELINE_TURNO: [inherited, kind].filter(Boolean).join(',') });
  leave();
  console.error(`[turno ${kind}] lasciato`);
  return code;
}

/**
 * Whether the pipeline may start a task now, given the live runs (ADR-0088, ADR-0438): at most `limiti.browser` tasks
 * that verify in the browser together (default 1; `turno browser` still serializes Chrome to one at a time), and new
 * tasks spaced by `intervalloLanciMinuti`, so their full test suites do not land at the same time. A resumed run only
 * waits for the browser limit. The reason, or undefined.
 */
export function holdBack(t, live, { resuming = false, lastLaunch = 0, nowMs = Date.now(), minutes = CONFIG.intervalloLanciMinuti ?? 0, config = CONFIG } = {}) {
  const maxBrowser = browserLimitOf(config);
  const browsers = live.filter((r) => r.needsBrowser).length;
  if (t.needsBrowser && browsers >= maxBrowser) return maxBrowser === 1 ? 'un altro task verifica già nel browser' : `${browsers} task verificano già nel browser (limite ${maxBrowser})`;
  if (!resuming && live.length && nowMs - lastLaunch < minutes * 60_000) return `un lancio ogni ${minutes} minuti`;
  return undefined;
}

// --- The launch mode (T641, ADR-0324) ----------------------------------------------------------------------------

/** The launch modes: `automatica` (esegui chooses), `manuale` (the orchestrator chooses every launch). */
export const MODES = ['automatica', 'manuale'];

/**
 * The launch mode on disk (`.pipeline/modalita.json`, it outlives a restart): `modo`, since when and who (`dal`, `chi`), the change
 * waiting for a task's end or an hour (`prossima`), the last launch question (`domanda`, with its `risposta`) and the launches asked
 * for and not yet made (`lanci`). Automatic if the file says nothing.
 */
export function modeOf(opts) {
  const s = readJson(pathsOf(opts).mode, {}) ?? {};
  return { ...s, modo: MODES.includes(s.modo) ? s.modo : 'automatica', lanci: Array.isArray(s.lanci) ? s.lanci : [] };
}

/** Rewrites the mode from what is on disk now: `esegui` and the commands share the file, so nobody writes from an old copy. */
function editMode(change, opts) {
  const next = change(modeOf(opts));
  writeJson(pathsOf(opts).mode, next);
  return next;
}

/** A mode switched on now: the scheduled change and the last question go (a question of another mode answers nothing). */
const switchedTo = (m, modo, chi, at) => ({ ...m, modo, dal: at, chi, prossima: undefined, domanda: undefined });

/** When `--alle` means: «14:30» the next time it is that hour (local time), otherwise a date (`2026-12-02 09:00`, local). */
export function parseWhen(text, nowMs = Date.now()) {
  const s = String(text ?? '').trim();
  const hm = /^(\d{1,2})[:.](\d{2})$/.exec(s);
  if (hm) {
    if (Number(hm[1]) > 23 || Number(hm[2]) > 59) return undefined;
    const d = new Date(nowMs);
    d.setHours(Number(hm[1]), Number(hm[2]), 0, 0);
    if (d.getTime() <= nowMs) d.setDate(d.getDate() + 1);
    return d.toISOString();
  }
  if (!/\d/.test(s)) return undefined;
  const ms = Date.parse(s.replace(/^(\d{4}-\d{2}-\d{2})\s+(?=\d)/, '$1T'));
  return Number.isNaN(ms) ? undefined : new Date(ms).toISOString();
}

/** Whether a task's work has ended: its run finished (with whatever outcome), or its block is closed. */
function taskEnded(id, runs, tasks) {
  const t = tasks.find((x) => x.id === id);
  const run = runs[id];
  return Boolean(t && isDone(t.status)) || (run?.stato === 'finito' && !startsOver(run, t));
}

/**
 * Changes the launch mode (T641): now, or at the end of a task (`dopo`: its run finishes, or its block closes) or at an hour (`alle`).
 * A change scheduled replaces the one before; one made now drops it. A task already ended changes it now.
 */
export function setMode(modo, { dopo, alle, chi, nowMs = Date.now(), ...opts } = {}) {
  const p = pathsOf(opts);
  if (!MODES.includes(modo)) throw new Error(`Modalità sconosciuta: ${modo} (${MODES.join('|')})`);
  if (dopo && alle) throw new Error('O --dopo o --alle, non tutti e due');
  const at = new Date(nowMs).toISOString();
  const who = chi ? `, ${chi}` : '';
  if (alle !== undefined) {
    const when = parseWhen(alle, nowMs);
    if (!when) throw new Error(`Ora o data non valida: ${alle} (14:30, 2026-12-02 09:00)`);
    if (Date.parse(when) <= nowMs) throw new Error(`${alle} è già passata`);
    const m = editMode((x) => ({ ...x, prossima: { modo, alle: when, chi, t: at } }), opts);
    say(`modalità dei lanci: ${modo} alle ${when} (ora ${m.modo}${who})`, p.report);
    return m;
  }
  if (dopo !== undefined) {
    if (!/^T\d+[a-z]?$/.test(dopo)) throw new Error(`Task non valido: ${dopo}`);
    const runs = readJson(p.runs, {});
    const tasks = parseBacklog(readText(p.backlog));
    if (!runs[dopo] && !tasks.some((t) => t.id === dopo)) throw new Error(`${dopo}: non c'è nel backlog`);
    if (!taskEnded(dopo, runs, tasks)) {
      const m = editMode((x) => ({ ...x, prossima: { modo, dopo, chi, t: at } }), opts);
      say(`modalità dei lanci: ${modo} alla fine di ${dopo} (ora ${m.modo}${who})`, p.report);
      return m;
    }
    const m = editMode((x) => switchedTo(x, modo, chi, at), opts);
    say(`modalità dei lanci: ${modo} (${dopo} è già finito${who})`, p.report);
    return m;
  }
  const m = editMode((x) => switchedTo(x, modo, chi, at), opts);
  say(`modalità dei lanci: ${modo}${chi ? ` (${chi})` : ''}`, p.report);
  return m;
}

/** Why the scheduled change of mode is due now (`alle …`, `alla fine di Txx`), or undefined. */
export function dueMode(m, { runs = {}, tasks = [], nowMs = Date.now() } = {}) {
  const next = m?.prossima;
  if (!next || !MODES.includes(next.modo)) return undefined;
  if (next.alle && Date.parse(next.alle) <= nowMs) return `alle ${next.alle}`;
  if (next.dopo && taskEnded(next.dopo, runs, tasks)) return `alla fine di ${next.dopo}`;
  return undefined;
}

/** Makes the scheduled change if it is due (esegui, at every check); the mode as it is then. */
export function applyDueMode({ runs, tasks, nowMs = Date.now(), ...opts } = {}) {
  const why = dueMode(modeOf(opts), { runs, tasks, nowMs });
  if (!why) return modeOf(opts);
  const m = editMode((x) => switchedTo(x, x.prossima.modo, x.prossima.chi, new Date(nowMs).toISOString()), opts);
  say(`modalità dei lanci: ${m.modo} (${why}${m.chi ? `, chiesto da ${m.chi}` : ''})`, pathsOf(opts).report);
  return m;
}

/** The mode in one line, for `stato`, PIANO.md, the web page and the orchestrator's start page. */
export function describeMode(m) {
  const parts = [`${m.modo}${m.dal ? ` dal ${m.dal}` : ''}${m.chi ? ` (${m.chi})` : ''}`];
  if (m.prossima) parts.push(`poi ${m.prossima.modo} ${m.prossima.dopo ? `alla fine di ${m.prossima.dopo}` : `alle ${m.prossima.alle}`}`);
  if (m.modo === 'manuale' && m.domanda) parts.push(m.domanda.risposta ? `ultima domanda del ${m.domanda.t}, risposta: ${m.domanda.risposta.come}` : `una domanda di lancio aspetta risposta dal ${m.domanda.t}`);
  if (m.lanci?.length) parts.push(`lanci chiesti: ${m.lanci.map((l) => `${l.id}${l.rischio ? ' --rischio' : ''}`).join(', ')}`);
  return parts.join('; ');
}

const round1 = (x) => Math.round(x * 10) / 10;
/** An ISO time to the minute: what a reset needs. */
const minute = (iso) => `${new Date(iso).toISOString().slice(0, 16)}Z`;
/** «, reset <when>», when it is known. */
const resetText = (iso) => (iso && !Number.isNaN(Date.parse(iso)) ? `, reset ${minute(iso)}` : '');

/** Why a task is not ready to start (dependencies, approval, its provider, already running), or undefined. */
function notReady(t, queues, runs) {
  const run = runs[t.id];
  if (run && !startsOver(run, t)) {
    if (run.stato === 'finito') return `è finito${run.integrato ? '' : ', da integrare'}`;
    if (run.stato === 'interrotto') return `è interrotto (riprendi ${t.id})`;
    if (run.stato === 'sospeso') {
      if (run.motivoSospensione === 'rete') return 'è fermo per la rete e riprende da solo';
      if (run.motivoSospensione === 'guardia') return `è sospeso dalla guardia finestra e riprende${run.fermoFino ? ` al reset delle ${formatClockHM(run.fermoFino)}` : ' al reset'}`;
      return 'è fermo per un limite e riprende da solo';
    }
    return `è già ${run.stato}`;
  }
  if (queues.pronti.some((x) => x.id === t.id)) return undefined;
  const blocked = queues.bloccati.find((x) => x.id === t.id);
  if (blocked) return blocked.missing.every((d) => /^T\d+[a-z]?$/.test(d)) ? `dipende da ${blocked.missing.join(', ')}, non fatti` : blocked.missing.join(', ');
  if (queues.daApprovare.some((x) => x.id === t.id)) return `non è approvato (approva ${t.id})`;
  if (queues.daStimare.some((x) => x.id === t.id)) return `non ha provider e stima (assegna ${t.id})`;
  if (queues.inAttesa.some((x) => x.id === t.id)) return 'aspetta l\'autore';
  if (!t.status || t.status === '?') return 'non c\'è nel backlog';
  return isDone(t.status) ? 'è fatto' : `è «${t.status}»`;
}

/**
 * What stands between a task and its launch now (T641). `blocchi` are the rules nobody overrides: the task ready (dependencies,
 * approval, its own provider, no fallback), not already running, the ceilings of `limiti` (by model and by CLI) and of the pipeline,
 * its provider not suspended, the browser not taken. `posto` (the provider stopped at its limit, under `sogliaUnSolo`, its slots
 * full) and `stima` (the estimate over the week, the cost over the 5-hour window) are the controls of the week and of the window,
 * which `lancia --rischio` takes on. With none of them it would start in automatic too (`fitsOn`), bar the spacing of the launches.
 * `finestra` and `settimana` say the cost, what is left and the reset.
 */
export function launchCheck(t, { queues, runs = {}, budget = {}, live = [], orch, max = Infinity, config = CONFIG, nowMs = Date.now(), consumi, historyFile } = {}) {
  const prov = t.provider;
  const conf = config.providers?.[prov];
  const blocchi = [];
  const posto = [];
  const stima = [];
  const why = notReady(t, queues, runs);
  if (why) blocchi.push(why);
  const b = budget[prov];
  if (!conf || !b) return { blocchi: blocchi.length ? blocchi : [`${prov ?? 'nessun provider'}: senza configurazione o budget`], posto, stima, rischi: [], ok: false };
  const mine = live.filter((r) => r.provider === prov).length;
  const tetto = b.tetto ?? ceilingOf(prov, config);
  if (mine >= tetto) blocchi.push(`${prov} ha già ${mine} task in corso, il suo tetto (${tetto})`);
  const cliLimit = config.limiti?.provider?.[conf.cmd] ?? Infinity;
  const cli = live.filter((r) => config.providers[r.provider]?.cmd === conf.cmd).length;
  if (cli >= cliLimit) blocchi.push(`la CLI ${conf.cmd} ha già ${cli} task in corso, il suo tetto (${cliLimit})`);
  if (live.length >= max) blocchi.push(`la pipeline ha già ${live.length} task in corso, il suo massimo (${max})`);
  if (isSuspended(b, nowMs)) blocchi.push(`${prov} è sospeso (riattiva ${prov})`);
  const maxBrowser = browserLimitOf(config);
  const browsers = live.filter((r) => r.needsBrowser).length;
  if (t.needsBrowser && browsers >= maxBrowser) blocchi.push(maxBrowser === 1 ? 'un altro task verifica già nel browser' : `${browsers} task verificano già nel browser (limite ${maxBrowser})`);
  // The controls `fitsOn` makes, one by one, with what they measure.
  if (b.fermoFino && Date.parse(b.fermoFino) > nowMs) posto.push(`${prov} è fermo fino a ${minute(b.fermoFino)} (limite raggiunto)`);
  const account = live.filter((r) => accountOf(r.provider, config) === accountOf(prov, config));
  const accLimit = accountCeilingOf(prov, config) ?? Infinity;
  const left = b.residuo - account.reduce((sum, r) => sum + scaledEstimate(r.provider, r.stima, config), 0);
  const weeklyOnly = conf.finestra5h === false;
  const sess = weeklyOnly ? left : (b.sessione ?? left);
  const threshold = config.sogliaUnSolo;
  if (left < threshold || sess < threshold) posto.push(`sotto la soglia di ${threshold} % (settimana ${round1(left)} %, 5 ore ${round1(sess)} %)`);
  else {
    const slots = Math.min(tetto, (b.slot ?? 1) + (t.priority === 0 ? 1 : 0));
    if (mine >= slots && mine < tetto) posto.push(`slot pieni (${mine} di ${slots}, tetto ${tetto})`);
  }
  if (t.priority !== 0 && account.length >= accLimit && mine < tetto && cli < cliLimit)
    posto.push(`conto ${accountOf(prov, config)} pieno (${account.length} di ${accLimit})`);
  const scaled = scaledEstimate(prov, t.estimate, config);
  const weekLeft = left - (config.riserva ?? 0);
  const settimana = { stima: round1(scaled), avanzo: round1(weekLeft), reset: weeklyResetOf(b, conf, nowMs) };
  if (scaled > weekLeft) stima.push(`sfora la settimana: stima ${settimana.stima} %, avanzo ${settimana.avanzo} % (riserva tolta)${resetText(settimana.reset)}`);
  let finestra;
  if (!weeklyOnly) {
    const fc = windowForecast(prov, t, { b, budget, live, config, nowMs, consumi, historyFile });
    if (fc) {
      finestra = {
        costo: round1(fc.consumoNuovo),
        avanzo: round1(fc.resterebbe),
        reset: fc.reset,
        sessione: round1(fc.sessione),
        oreAlReset: round1(fc.oreAlReset),
        ritmoConto: round1(fc.ritmoConto),
        fonteRitmo: fc.fonteRitmo,
        ritmoNuovo: round1(fc.ritmoNuovo),
        durataOre: round1(fc.durataOre),
        avanzoMinimo: fc.avanzoMinimo,
        resterebbe: round1(fc.resterebbe),
        frase: fc.frase,
      };
      if (!windowAdmits(prov, t, { b, budget, live, config, nowMs, consumi, historyFile }))
        stima.push(`sfora la finestra delle 5 ore: ${fc.frase} (minimo ${fc.avanzoMinimo} %, sessione ${finestra.sessione} %, ritmo conto ${finestra.ritmoConto} %/h, nuovo ${finestra.ritmoNuovo} %/h per ${finestra.durataOre} h)`);
    } else {
      const binding = (b.contatori ?? []).filter((c) => c.finestra === '5h').sort((x, y) => x.residuo - y.residuo)[0];
      const committed = account.reduce((sum, r) => sum + sessionCost(r.provider, r.stima, config), 0);
      finestra = { costo: round1(sessionCost(prov, t.estimate, config)), avanzo: round1((b.sessione ?? b.residuo ?? 100) - committed), reset: binding?.reset };
      if (!windowAdmits(prov, t, { b, budget, live, config, nowMs, consumi, historyFile }))
        stima.push(`sfora la finestra delle 5 ore: costo ${finestra.costo} %, avanzo ${finestra.avanzo} %${resetText(finestra.reset)}`);
    }
  }
  const rischi = [...posto, ...stima];
  return { blocchi, posto, stima, rischi, ok: !blocchi.length && !rischi.length, finestra, settimana };
}

/**
 * The tasks automatic mode would start now, in its order (T641): what `esegui` does with the ready ones (its provider, `fitsOn`,
 * `holdBack`), each launch counted for the next.
 */
export function automaticPicks(ready, { budget, live = [], orch, max = Infinity, lastLaunch = 0, config = CONFIG, nowMs = Date.now(), consumi, historyFile } = {}) {
  const sim = [...live];
  let last = lastLaunch;
  const picks = [];
  for (const t of ready) {
    if (sim.length >= max) break;
    if (!allowedProviders(t, config).includes(t.provider)) continue;
    if (!fitsOn(t.provider, t, { budget, live: sim, orch, config, nowMs, consumi, historyFile })) continue;
    if (holdBack(t, sim, { lastLaunch: last, nowMs, minutes: config.intervalloLanciMinuti ?? 0, config })) continue;
    picks.push(t);
    sim.push({ id: t.id, provider: t.provider, stima: t.estimate, needsBrowser: Boolean(t.needsBrowser), inizio: new Date(nowMs).toISOString() });
    last = nowMs;
  }
  return picks;
}

const QUESTION_TASKS = 8;

/**
 * The launch question of manual mode (T641), when a provider has a free place and a ready task for it: the ready tasks by provider,
 * the ones automatic mode would start marked ★, and for each what it risks of the 5-hour window and of the week, with what is left
 * and the reset. `chiave` says the situation (free places, ready tasks), `reset` the first reset to come: the question comes back
 * when one of them changes. Undefined when there is nothing to decide.
 */
export function launchQuestion({ queues, runs = {}, budget = {}, live = [], orch, max = Infinity, lastLaunch = 0, task, config = CONFIG, nowMs = Date.now(), consumi, historyFile } = {}) {
  const ready = queues.pronti.filter((t) => (!runs[t.id] || startsOver(runs[t.id], t)) && (!task || t.id === task));
  if (!ready.length) return undefined;
  const ctx = { queues, runs, budget, live, orch, max, config, nowMs, consumi, historyFile };
  const checks = new Map(ready.map((t) => [t.id, launchCheck(t, ctx)]));
  const placed = (t) => !checks.get(t.id).blocchi.length && !checks.get(t.id).posto.length;
  const providers = [...new Set(ready.map((t) => t.provider))];
  const open = providers.filter((prov) => ready.some((t) => t.provider === prov && placed(t)));
  if (!open.length) return undefined;
  const auto = automaticPicks(ready, { budget, live, orch, max, lastLaunch, config, nowMs, consumi, historyFile }).map((t) => t.id);
  // The free places of a provider for a task of ordinary priority: what is left under its slots, its CLI, its account and the pipeline.
  const places = (prov) => {
    const b = budget[prov];
    const conf = config.providers[prov];
    const mine = live.filter((r) => r.provider === prov).length;
    const cli = live.filter((r) => config.providers[r.provider]?.cmd === conf.cmd).length;
    const account = live.filter((r) => accountOf(r.provider, config) === accountOf(prov, config));
    const accLimit = accountCeilingOf(prov, config) ?? Infinity;
    const left = b.residuo - account.reduce((sum, r) => sum + scaledEstimate(r.provider, r.stima, config), 0);
    const cap = capOf({ left, session: b.sessione, provider: prov, orchestrator: orch, slot: b.slot, tetto: b.tetto ?? ceilingOf(prov, config), threshold: config.sogliaUnSolo, config });
    return Math.max(0, Math.min(cap - mine, (config.limiti?.provider?.[conf.cmd] ?? Infinity) - cli, accLimit - account.length, max - live.length));
  };
  const resets = [];
  const lines = [];
  for (const prov of providers) {
    const mine = ready.filter((t) => t.provider === prov);
    const first = checks.get(mine[0].id);
    const n = places(prov);
    const head = open.includes(prov)
      ? `${n} ${n === 1 ? 'posto libero' : 'posti liberi'}${n ? '' : ' (uno solo per la priorità 0)'}`
      : `nessun posto (${[...first.blocchi.filter((x) => !/^(dipende|non |è |aspetta)/.test(x)), ...first.posto].join('; ') || 'nessuno dei suoi pronti si lancia'})`;
    const h5Summary = first.finestra
      ? (first.finestra.frase
          ? `5 ore: sessione ${first.finestra.sessione} %, ritmo conto ${first.finestra.ritmoConto} %/h, reset ${formatClockHM(first.finestra.reset, nowMs)}`
          : `5 ore: avanzo ${first.finestra.avanzo} %${resetText(first.finestra.reset)}`)
      : '';
    const money = [h5Summary, first.settimana && `settimana: avanzo ${first.settimana.avanzo} %${resetText(first.settimana.reset)}`].filter(Boolean).join(' · ');
    lines.push(`  - ${prov} (${modelOf(prov, config)}): ${head}${money ? ` · ${money}` : ''}`);
    if (open.includes(prov)) for (const r of [first.finestra?.reset, first.settimana?.reset]) if (r && Date.parse(r) > nowMs) resets.push(r);
    for (const t of mine.slice(0, QUESTION_TASKS)) {
      const c = checks.get(t.id);
      const scaled = c.settimana && c.settimana.stima !== t.estimate ? ` → ${c.settimana.stima} % col piano` : '';
      const what = auto.includes(t.id) ? 'partirebbe in automatico'
        : c.blocchi.length ? `non si lancia: ${c.blocchi.join('; ')}`
          : c.rischi.length ? `${c.rischi.join('; ')}: solo con --rischio`
            : 'si può lanciare';
      const title = t.title.length > 60 ? `${t.title.slice(0, 59)}…` : t.title;
      const h5Task = c.finestra ? (c.finestra.frase ? `, ${c.finestra.frase}` : `, costo 5 ore ${c.finestra.costo} %`) : '';
      lines.push(`    - ${auto.includes(t.id) ? '★ ' : ''}${t.id} · ${title} (p${t.priority}, stima ${t.estimate} %${scaled}${h5Task}): ${what}`);
    }
    if (mine.length > QUESTION_TASKS) lines.push(`    - … e altri ${mine.length - QUESTION_TASKS} (indice)`);
  }
  const chiave = open.map((prov) => `${prov}:${places(prov)}:${ready.filter((t) => t.provider === prov).map((t) => t.id).join(',')}`).join(' ');
  const testo = [
    `decidi il lancio (modalità manuale): posti liberi su ${open.join(', ')}; ${auto.length ? `in automatico partirebbe ${auto.join(', ')} (★)` : 'in automatico non partirebbe nessuno'}. Rispondi con \`lancia Txx\` (\`--rischio\` per prenderti la finestra o la settimana) o \`aspetta\`.`,
    ...lines,
  ].join('\n');
  return { chiave, reset: resets.sort()[0], testo, automatico: auto };
}

/**
 * Whether esegui asks the question now: never while the last one waits for an answer (one question, not one a minute); after an
 * answer (`lancia`, `aspetta`) when the situation changes (a task finished, a new ready one, a place) or a reset passes.
 */
export function shouldAsk(domanda, q, nowMs = Date.now()) {
  if (!q) return false;
  if (!domanda) return true;
  if (!domanda.risposta) return false;
  return domanda.chiave !== q.chiave || Boolean(domanda.reset && Date.parse(domanda.reset) <= nowMs);
}

/** Whether a pipeline process is running (`processo.json`, alive). */
function pipelineRunning(p) {
  const owner = readJson(path.join(p.stateDir, 'processo.json'), undefined);
  return Boolean(owner?.pid && (owner.pid === process.pid || alive(owner.pid)));
}

/**
 * `lancia Txx [--rischio]` (T641): checks the task now, with the runs and the budget on disk, and asks the running pipeline to start
 * it at once (it checks again when it starts it). Refused with the reasons: always over a rule (`blocchi`), and over the week or
 * the 5-hour window (`rischi`) unless `rischio`. It answers the question waiting for one.
 */
export function requestLaunch(id, { rischio = false, chi, nowMs = Date.now(), ...opts } = {}) {
  const p = pathsOf(opts);
  if (!/^T\d+[a-z]?$/.test(id ?? '')) throw new Error('Uso: lancia <Txx> [--rischio]');
  const runs = readJson(p.runs, {});
  const tasks = parseBacklog(readText(p.backlog));
  const budget = loadBudget({ read: false, config: p.config, budgetFile: p.budget });
  // The launches already asked for count as running: two `lancia` on one free place, the second is refused now, not when it starts.
  const asked = modeOf(opts).lanci;
  const pending = asked.map((l) => ({ req: l, task: tasks.find((x) => x.id === l.id) })).filter((x) => x.task?.provider).map(({ req, task: x }) => ({ id: x.id, provider: x.provider, stima: x.estimate, needsBrowser: Boolean(x.needsBrowser), inizio: req.t ?? new Date(nowMs).toISOString() }));
  const live = [...Object.values(runs).filter((r) => r.stato === 'in corso'), ...pending];
  const t = tasks.find((x) => x.id === id) ?? { id, status: '?', deps: [] };
  const check = launchCheck(t, { queues: plan(tasks, runs, budget), runs, budget, live, orch: orchestrator(opts), max: p.config.maxParalleli ?? Infinity, config: p.config, nowMs, consumi: opts.consumi, historyFile: p.history });
  if (asked.some((l) => l.id === id)) return { ok: false, id, motivi: ['già chiesto: parte al prossimo controllo'], check };
  const motivi = check.blocchi.length ? check.blocchi : !rischio && check.rischi.length ? check.rischi : [];
  if (motivi.length) return { ok: false, id, motivi, rischiabile: !check.blocchi.length, check };
  const at = new Date(nowMs).toISOString();
  editMode((m) => ({
    ...m,
    lanci: [...m.lanci, { id, rischio: Boolean(rischio), t: at, ...(chi ? { chi } : {}) }],
    domanda: m.domanda && !m.domanda.risposta ? { ...m.domanda, risposta: { t: at, come: `lancia ${id}${rischio ? ' --rischio' : ''}` } } : m.domanda,
  }), opts);
  return { ok: true, id, rischi: check.rischi, check, acceso: pipelineRunning(p) };
}

/** `aspetta` (T641): no launch for now; the question comes back at the next change (a task finished, a reset, a new ready task). */
export function waitLaunch({ chi, nowMs = Date.now(), ...opts } = {}) {
  const p = pathsOf(opts);
  const m = modeOf(opts);
  if (m.modo !== 'manuale') return { ok: false, motivo: 'la modalità è automatica: non c\'è nessuna domanda di lancio' };
  const open = Boolean(m.domanda && !m.domanda.risposta);
  if (open) editMode((x) => ({ ...x, domanda: x.domanda && { ...x.domanda, risposta: x.domanda.risposta ?? { t: new Date(nowMs).toISOString(), come: 'aspetta' } } }), opts);
  say(`aspetta: nessun lancio per ora${chi ? ` (${chi})` : ''}; la domanda torna al prossimo cambiamento (un task finito, un reset, un task nuovo pronto)`, p.report);
  return { ok: true, domanda: open };
}

/** What the diary says of a launch asked for with `lancia`: who asked for it, and the risk taken, if any. */
export function launchNote(req, check) {
  return ` — lancia${req.chi ? ` (${req.chi})` : ''}${req.rischio && check.rischi.length ? `, rischio preso: ${check.rischi.join('; ')}` : ''}`;
}

/** Takes off the file the launches asked for with `lancia` once `esegui` has decided on them. */
function dropLaunches(done, opts) {
  const key = (l) => `${l.id}@${l.t}`;
  const gone = new Set(done.map(key));
  editMode((m) => ({ ...m, lanci: m.lanci.filter((l) => !gone.has(key(l))) }), opts);
}

// --- Commands --------------------------------------------------------------------------------------------------

function status() {
  const runs = readJson(RUNS, {});
  const budget = loadBudget();
  const queues = plan(loadTasks(), runs, budget);
  showSlots(budget, queues);
  writeJson(BUDGET, budget);
  writePlan(queues, budget, { runs });
  for (const [k, l] of Object.entries(queues)) console.log(`${k}: ${l.map((t) => t.id).join(' ') || '—'}`);
  for (const line of stalledLimitLines(runs)) console.log(line);
  for (const line of stalledNetworkLines(runs)) console.log(line);
  for (const line of guardSuspendedLines(runs)) console.log(line);
  console.log(`modalità dei lanci: ${describeMode(modeOf())}`);
  const restart = readJson(RESTART, undefined);
  if (restart) console.log(`riavvio in sospeso: ${describeRestart(restart, readJson(RUNS, {}), loadTasks())}`);
  console.log(`sforzo dell'orchestratore: ${orchestratorEffort()}`);
  const liveRuns = Object.values(runs).filter((r) => r?.stato === 'in corso');
  for (const [p, b] of Object.entries(budget)) {
    const fc = windowForecast(p, { estimate: 1, priority: 10 }, { b, budget, live: liveRuns, config: CONFIG });
    const fcLine = fc ? `\n  previsione 5h (con un nuovo ${p}): ${fc.frase} (ritmo conto ${round1(fc.ritmoConto)} %/h, avanzo minimo ${fc.avanzoMinimo} %)` : '';
    console.log(`${p} (${modelOf(p)}): ${describe(b, p, CONFIG)}${(b.contatori ?? []).map((c) => `\n  ${c.nome} (${c.finestra}): ${c.residuo} %, reset ${c.reset}`).join('')}${fcLine}`);
  }
  const others = new Map();
  for (const b of Object.values(budget)) for (const c of b.tutti ?? []) others.set(`${c.nome} (${c.finestra})`, c);
  for (const b of Object.values(budget)) for (const c of b.contatori ?? []) others.delete(`${c.nome} (${c.finestra})`);
  if (others.size) console.log(`non usati dalla pipeline:${[...others].map(([k, c]) => `\n  ${k}: ${c.residuo} %, reset ${c.reset}`).join('')}`);
  for (const [kind, h] of Object.entries(turnsOf())) console.log(`turno ${kind}: ${h.chi ? `${h.chi} (${h.comando}, dal ${h.dal})` : 'libero'}${h.attesa ? `, ${h.attesa} in attesa` : ''}`);
  for (const line of describeNetwork({ stateDir: STATE_DIR })) console.log(line);
  for (const line of generatorOf().describe(budget)) console.log(line);
  console.log('Piano in .pipeline/PIANO.md');
}

function listWorktrees() {
  for (const w of worktrees()) {
    if (!w.branch) { console.log(`${w.path}: (staccato)`); continue; }
    const unique = w.branch === CONFIG.base ? 0 : Number(git(['rev-list', '--count', '--cherry-pick', '--right-only', `${CONFIG.base}...${w.branch}`]));
    const dirty = git(['status', '--porcelain'], w.path).split('\n').filter(Boolean).length;
    const note = w.branch === CONFIG.base ? 'base' : !unique && !dirty ? 'tutto già in base: si può togliere (git worktree remove)' : `${unique} commit non in ${CONFIG.base}, ${dirty} file non committati`;
    console.log(`${w.branch.padEnd(14)} ${note}  — ${w.path}`);
  }
}

const summarizeToolInput = (input) => {
  if (!input || typeof input !== 'object') return String(input ?? '');
  const pick = input.file_path ?? input.path ?? input.Path ?? input.command ?? input.CommandLine ?? input.pattern ?? input.query ?? input.url;
  if (pick !== undefined) return String(pick).slice(0, 200);
  try { return JSON.stringify(input).slice(0, 200); } catch { return ''; }
};

/**
 * Parses a live or completed agent conversation transcript (Claude `.jsonl` or Antigravity `transcript.jsonl`)
 * into structured steps for the web interface (`utente`, `pensiero`, `strumento`, `agente`).
 */
export function parseConversation(text, isClaude = true) {
  const steps = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line.startsWith('{')) continue;
    let j;
    try { j = JSON.parse(line); } catch { continue; }
    if (!j || typeof j !== 'object') continue;
    if (j.type === 'USER_INPUT' || (!isClaude && j.source === 'USER_EXPLICIT')) {
      if (j.content) steps.push({ ruolo: 'utente', t: j.created_at, testo: String(j.content) });
      continue;
    }
    if (j.type === 'PLANNER_RESPONSE') {
      if (j.thinking) steps.push({ ruolo: 'pensiero', t: j.created_at, testo: String(j.thinking) });
      if (Array.isArray(j.tool_calls)) {
        for (const tc of j.tool_calls) {
          steps.push({ ruolo: 'strumento', t: j.created_at, nome: tc.name ?? tc.tool_name ?? 'tool', argomenti: summarizeToolInput(tc.args ?? tc.arguments ?? tc.input) });
        }
      }
      if (j.content) steps.push({ ruolo: 'agente', t: j.created_at, testo: String(j.content) });
      continue;
    }
    if (j.type === 'user' && !j.isMeta) {
      if (typeof j.message?.content === 'string') steps.push({ ruolo: 'utente', t: j.timestamp, testo: j.message.content });
      continue;
    }
    if (j.type === 'assistant' && Array.isArray(j.message?.content)) {
      for (const c of j.message.content) {
        if (c.type === 'thinking' && c.thinking) steps.push({ ruolo: 'pensiero', t: j.timestamp, testo: String(c.thinking) });
        else if (c.type === 'tool_use') steps.push({ ruolo: 'strumento', t: j.timestamp, nome: c.name ?? 'tool', argomenti: summarizeToolInput(c.input) });
        else if (c.type === 'text' && c.text) steps.push({ ruolo: 'agente', t: j.timestamp, testo: String(c.text) });
      }
    }
  }
  return steps;
}

/** Antigravity's folders under the home: `brain/<id>/…/transcript.jsonl` (the steps) and `conversations/<id>.db`. */
const agyDirs = (home) => ({ brain: path.join(home, '.gemini', 'antigravity-cli', 'brain'), db: path.join(home, '.gemini', 'antigravity-cli', 'conversations') });
const agyTranscript = (home, id) => path.join(agyDirs(home).brain, id, '.system_generated', 'logs', 'transcript.jsonl');

/**
 * The Antigravity conversation of a run, found on disk: agy cannot be given an id (no `--session-id`) and prints it only
 * at the end, so it is the newest conversation, begun after `dal`, whose first request names the task's worktree or
 * the task (`**Txx**` in the pipeline's prompt). Undefined while agy has not written it yet.
 */
export function findAgyConversation({ home, dir, id, dal }) {
  const { brain } = agyDirs(home);
  if (!fs.existsSync(brain)) return undefined;
  const since = dal ? Date.parse(dal) - 60_000 : 0;
  const norm = (s) => s.toLowerCase().replaceAll('\\\\', '/').replaceAll('\\', '/');
  const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // The worktree's folder as a whole (`…/t8` is not `…/t84`), or the task in bold as the prompt writes it.
  const wanted = [dir && new RegExp(`${escape(norm(dir).replace(/\/+$/, ''))}(?![\\w-])`), id && new RegExp(escape(`**${id.toLowerCase()}**`))].filter(Boolean);
  const recent = fs.readdirSync(brain).map((d) => {
    const tf = agyTranscript(home, d);
    try { return { d, tf, mtime: fs.statSync(tf).mtimeMs }; } catch { return undefined; }
  }).filter((x) => x && x.mtime >= since).sort((a, b) => b.mtime - a.mtime).slice(0, 30);
  for (const x of recent) {
    let head;
    try { head = fs.readFileSync(x.tf, 'utf8').slice(0, 6000); } catch { continue; }
    let start;
    try { start = Date.parse(JSON.parse(head.split('\n')[0]).created_at); } catch { start = NaN; }
    if (Number.isFinite(start) && start < since) continue;
    if (wanted.some((w) => w.test(norm(head)))) return x.d;
  }
  return undefined;
}

/**
 * Where a CLI keeps a conversation: Claude the session's `.jsonl` under `~/.claude/projects/` (else the newest one of
 * the folder it ran in); Antigravity the `.db` under `conversations/` and the readable `transcript.jsonl` under `brain/`.
 */
export function conversationFiles({ home, claude, sessione, dir, id, dal }) {
  if (claude) {
    const root = path.join(home, '.claude', 'projects');
    if (!fs.existsSync(root)) return {};
    let file = sessione && fs.readdirSync(root).map((d) => path.join(root, d, `${sessione}.jsonl`)).find((f) => fs.existsSync(f));
    if (!file && dir) {
      const sub = path.join(root, dir.replace(/[^A-Za-z0-9]/g, '-'));
      if (fs.existsSync(sub)) {
        file = fs.readdirSync(sub).filter((f) => f.endsWith('.jsonl')).map((f) => path.join(sub, f))
          .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
      }
    }
    return { sessione: file && path.basename(file, '.jsonl'), file, transcriptFile: file };
  }
  const found = sessione ?? (dir || id ? findAgyConversation({ home, dir, id, dal }) : undefined);
  if (!found) return {};
  const tf = agyTranscript(home, found);
  const db = path.join(agyDirs(home).db, `${found}.db`);
  return { sessione: found, file: fs.existsSync(db) ? db : tf, transcriptFile: fs.existsSync(tf) ? tf : undefined };
}

/**
 * What a conversation has used so far, from its transcript: model calls and tokens (fresh input, cache read and
 * written, output). Claude repeats a call's usage on each of its content blocks: counted once per message id.
 * Antigravity's `input_tokens` already include the cache read.
 */
export function usageOf(text) {
  const u = { chiamate: 0, input: 0, cache: 0, scritti: 0, output: 0 };
  const seen = new Set();
  for (const raw of text.split('\n')) {
    if (!raw.startsWith('{')) continue;
    let j;
    try { j = JSON.parse(raw); } catch { continue; }
    if (j.type === 'assistant' && j.message?.usage) {
      const key = j.message.id ?? j.uuid;
      if (key && seen.has(key)) continue;
      seen.add(key);
      const m = j.message.usage;
      u.chiamate++;
      u.input += m.input_tokens ?? 0;
      u.cache += m.cache_read_input_tokens ?? 0;
      u.scritti += m.cache_creation_input_tokens ?? 0;
      u.output += m.output_tokens ?? 0;
    } else if (j.type === 'PLANNER_RESPONSE' && (j.input_tokens !== undefined || j.output_tokens !== undefined)) {
      const cache = j.cache_read_tokens ?? 0;
      const input = j.input_tokens ?? 0;
      u.chiamate++;
      u.input += input >= cache ? input - cache : input;
      u.cache += cache;
      u.output += j.output_tokens ?? 0;
    }
  }
  return u;
}

/** The last steps of a conversation, one line each (what the agent is doing now). */
export function lastSteps(steps, n = 8) {
  const one = (s) => `${s.ruolo}: ${String(s.ruolo === 'strumento' ? `${s.nome} ${s.argomenti ?? ''}` : s.testo).replace(/\s+/g, ' ').trim().slice(0, 160)}`;
  return steps.filter((s) => s.ruolo !== 'utente').slice(-n).map(one);
}

/** The command that resumes a conversation from its folder, so the author can follow it and suggest. */
export function resumeCommand(conf, sessione, dir) {
  if (!sessione || !conf) return undefined;
  const args = (conf.resume ?? []).map((a) => a.replace('{sessione}', sessione)).join(' ');
  return `${dir ? `cd "${dir}" && ` : ''}${conf.cmd} ${args}`;
}

/**
 * The trace of a task's run: where its CLI keeps the whole conversation, the command that resumes it, whether the agent
 * had `docs/panoramica.md` and `AGENTS.md`, what it has used so far, its last steps, and the closing summary from the log. For a run of agy still
 * without its id (agy says it only at the end) the conversation is looked for on disk (`findAgyConversation`).
 */
export function traceOf(id, opts) {
  const p = pathsOf(opts);
  const run = readJson(p.runs, {})[id];
  if (!run) return undefined;
  const home = opts?.home ?? process.env.USERPROFILE ?? process.env.HOME;
  const conf = p.config.providers[run.provider];
  const isClaude = conf?.cmd === 'claude';
  const localConv = path.join(p.stateDir, 'conversazioni', `${id}.jsonl`);
  const found = fs.existsSync(localConv)
    ? { file: localConv, transcriptFile: localConv }
    : conversationFiles({ home, claude: isClaude, sessione: run.sessione, dir: run.dir, id, dal: run.inizio });
  const sessione = run.sessione ?? found.sessione;
  const { file, transcriptFile } = found;
  const exists = Boolean((file && fs.existsSync(file)) || (transcriptFile && fs.existsSync(transcriptFile)));
  const rawCheck = file && fs.existsSync(file) ? fs.readFileSync(file).toString('latin1') : transcriptFile && fs.existsSync(transcriptFile) ? fs.readFileSync(transcriptFile, 'utf8') : '';
  const log = runLog(p.logs, run);
  const logText = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '';
  const out = logText ? readOutput(logText) : undefined;
  const convText = transcriptFile && fs.existsSync(transcriptFile) ? fs.readFileSync(transcriptFile, 'utf8') : '';
  const hasAgents = (text) => (isClaude ? text.includes('Regole inviolabili') : /[\\/]AGENTS\.md/.test(text));
  const agents = hasAgents(rawCheck) || (!isClaude && file !== transcriptFile && hasAgents(convText));
  // The prompt itself names `docs/panoramica.md` and `GEMINI.md` writes `@./docs/panoramica.md`, so a bare relative match would fire
  // even when the overview was never loaded: look for its heading or a resolved path (not preceded by `.`).
  const hasOverview = (text) => (isClaude ? text.includes('QUINE42 in breve') : text.includes('QUINE42 in breve') || /(?<![.\\/])[\\/]+docs[\\/]+panoramica\.md/.test(text));
  const overview = hasOverview(rawCheck) || (!isClaude && file !== transcriptFile && hasOverview(convText));
  const conversazione = convText ? parseConversation(convText, isClaude) : [];
  return {
    id, run, sessione, file: file ?? transcriptFile, transcriptFile, exists, agents, overview, log, logText, out, conversazione,
    riprendi: resumeCommand(conf, sessione, run.dir), consumo: usageOf(convText), ultime: lastSteps(conversazione),
  };
}

/**
 * The orchestrator's epochs (`.pipeline/orchestra/stato.json → epoche`, ADR-0079): each with provider, conversation,
 * turns, cost and tokens; the current one also with its file, resume command, use so far and last steps.
 */
export function traceOrchestrator(opts) {
  const p = pathsOf(opts);
  const home = opts?.home ?? process.env.USERPROFILE ?? process.env.HOME;
  const s = readJson(path.join(p.stateDir, 'orchestra', 'stato.json'), {});
  const epoche = (s.epoche ?? []).map((e) => ({ ...e }));
  if (s.provider && !epoche.some((e) => e.epoca === s.epoca)) epoche.push({ epoca: s.epoca, provider: s.provider, sessione: s.sessione });
  const current = epoche.find((e) => e.epoca === s.epoca);
  if (current) {
    current.sessione ??= s.sessione;
    const conf = p.config.providers[current.provider];
    const isClaude = conf?.cmd === 'claude';
    // Without its id yet (the first turn of an epoch still running) there is nothing to look for.
    const { file, transcriptFile } = current.sessione ? conversationFiles({ home, claude: isClaude, sessione: current.sessione }) : {};
    const text = transcriptFile && fs.existsSync(transcriptFile) ? fs.readFileSync(transcriptFile, 'utf8') : '';
    Object.assign(current, {
      inCorso: true, file, riprendi: resumeCommand(conf, current.sessione, p.repo), contesto: s.contesto,
      consumo: usageOf(text), ultime: lastSteps(text ? parseConversation(text, isClaude) : []),
    });
  }
  return { provider: s.provider, epoca: s.epoca ?? 0, epoche };
}

/** The conversations running now: every task in progress and the orchestrator's current epoch (web interface, T86). */
export function liveConversations(opts) {
  const p = pathsOf(opts);
  const list = [];
  for (const [id, run] of Object.entries(readJson(p.runs, {}))) {
    if (run?.stato !== 'in corso') continue;
    const t = traceOf(id, opts);
    list.push({ chi: id, provider: run.provider, dal: run.inizio, sessione: t.sessione, file: t.file, riprendi: t.riprendi, consumo: t.consumo, ultime: t.ultime });
  }
  const cur = traceOrchestrator(opts).epoche.find((e) => e.inCorso);
  if (cur) list.push({ chi: 'orchestratore', provider: cur.provider, epoca: cur.epoca, dal: cur.dal, sessione: cur.sessione, file: cur.file, riprendi: cur.riprendi, consumo: cur.consumo, ultime: cur.ultime, costoUsd: cur.costoUsd });
  return list;
}

const tokens = (u) => `${u.chiamate} chiamate, ${u.input} token nuovi, ${u.cache} dalla cache${u.scritti ? `, ${u.scritti} scritti in cache` : ''}, ${u.output} in uscita`;

function trace(id) {
  if (id === 'orchestratore') { traceOrchestratorCli(); return; }
  const t = traceOf(id);
  if (!t) { console.log(`${id}: nessuna esecuzione in .pipeline/esecuzioni.json`); return; }
  const { run, file, exists, agents, overview, log, out } = t;
  console.log(`${id} su ${run.provider} (${modelOf(run.provider)})${run.sforzo ? `, sforzo ${run.sforzo}` : ''}, ${run.tentativi} tentativo/i, ${run.stato}${run.esito ? ` — ${run.esito}` : ''}`);
  for (const a of run.precedenti ?? []) console.log(attemptLine(a));
  console.log(`Conversazione: ${t.sessione ?? '(id non ancora noto)'} · ${exists ? file : '(file non trovato)'}`);
  if (t.riprendi) console.log(`Riprendila con: ${t.riprendi}`);
  console.log(`docs/panoramica.md: ${exists ? (overview ? 'letta' : 'NON trovata nella conversazione') : '?'}`);
  console.log(`AGENTS.md: ${exists ? (agents ? 'letto' : 'NON trovato nella conversazione') : '?'}`);
  console.log(`Consumo finora: ${tokens(t.consumo)}${out?.cost !== undefined ? ` · ${out.cost.toFixed(2)} $` : ''}`);
  if (t.ultime.length) console.log(`\n--- Ultime azioni ---\n${t.ultime.join('\n')}`);
  console.log(`\nLog: ${log}\n\n--- Riepilogo dell'agente ---\n${out?.result ?? (run.stato === 'in corso' ? '(ancora al lavoro)' : '(nessun log)')}`);
}

function traceOrchestratorCli() {
  const o = traceOrchestrator();
  if (!o.epoche.length) { console.log('orchestratore: nessuna epoca in .pipeline/orchestra/stato.json'); return; }
  console.log(`Orchestratore: ${o.provider ?? '?'}, epoca ${o.epoca}`);
  for (const e of o.epoche) {
    const cost = e.costoUsd !== undefined ? ` · ${e.costoUsd.toFixed(2)} $` : '';
    console.log(`- epoca ${e.epoca} su ${e.provider}${e.dal ? ` dal ${e.dal}` : ''}${e.motivo ? ` (${e.motivo})` : ''}: ${e.turni ?? 0} turni${cost}${e.token ? ` · ${e.token} token` : ''} · conversazione ${e.sessione ?? '(nessuna)'}${e.inCorso ? ' · IN CORSO' : ''}`);
  }
  const cur = o.epoche.find((e) => e.inCorso);
  if (!cur) return;
  console.log(`\nConversazione: ${cur.file ?? '(file non trovato)'}`);
  if (cur.riprendi) console.log(`Riprendila con: ${cur.riprendi}`);
  console.log(`Contesto: ${cur.contesto ?? 0} token · consumo finora: ${tokens(cur.consumo)}`);
  if (cur.ultime.length) console.log(`\n--- Ultime azioni ---\n${cur.ultime.join('\n')}`);
}

/**
 * Puts back in the queue a run that stopped without a usage limit being recognised: it resumes its conversation. Without a
 * conversation, already integrated or with its worktree gone there is none to go back to: it starts over, when its block
 * says so (`plan`). A closed task keeps its run.
 */
export function resumeTasks(ids, opts) {
  const p = pathsOf(opts);
  const runs = readJson(p.runs, {});
  const tasks = parseBacklog(readText(p.backlog));
  const resumed = [];
  for (const id of ids) {
    const run = runs[id];
    if (!run) { console.log(`${id}: nessuna esecuzione`); continue; }
    const t = tasks.find((x) => x.id === id);
    const noWorktree = Boolean(run.dir) && !fs.existsSync(run.dir);
    if ((run.integrato && (!t || isDone(t.status))) || (noWorktree && t && isDone(t.status))) { console.log(`${id}: è chiuso, nulla cambia`); continue; }
    const why = run.integrato ? ': già integrato' : noWorktree ? ': il suo worktree non c\'è più' : '';
    const again = Boolean(run.sessione) && !why;
    if (again) Object.assign(run, { stato: 'sospeso', fermoFino: now(), motivoSospensione: undefined, sospesoAlle: undefined, sospesoFinestra: undefined, reteTentativi: undefined, limiteInCorso: undefined, reteInCorso: undefined, esito: undefined, fine: undefined, pid: undefined });
    else runs[id] = retireRun(run);
    writeJson(p.runs, runs);
    say(`${id}: rimesso in coda (${again ? 'riprende la sua conversazione' : `riparte da capo${why}`})`, p.report);
    resumed.push(id);
  }
  return resumed;
}

/** Stops a running task (the orchestrator does it when a bug would spoil its checks): it keeps its conversation. */
export function interruptTasks(ids, opts) {
  const p = pathsOf(opts);
  const runs = readJson(p.runs, {});
  const list = ids.includes('--tutti') ? Object.values(runs).filter((r) => r.stato === 'in corso').map((r) => r.id) : ids;
  const interrupted = [];
  for (const id of list) {
    const run = runs[id];
    if (run?.stato !== 'in corso') { console.log(`${id}: non è in corso`); continue; }
    Object.assign(run, { stato: 'interrotto', interrotto: now(), spegnimento: opts?.spegnimento || undefined, limiteInCorso: undefined, reteInCorso: undefined });
    writeJson(p.runs, runs);
    if (run.pid) killTree(run.pid);
    if (!opts?.repo && !opts?.stateDir) releaseTaskTurns(id);
    else if (opts?.lockDir) releaseTaskTurns(id, { dir: opts.lockDir });
    say(opts?.spegnimento ? `${id}: interrotto per lo spegnimento (riprende al riavvio)` : `${id}: interrotto dall'orchestratore (riprende con riprendi ${id})`, p.report);
    interrupted.push(id);
  }
  return interrupted;
}

const ADR_FILE = /^docs\/adr\/(\d{4})-.+\.md$/;

/** The text of a file with its ADR numbers changed; a line the base has too speaks of the base's ADR and stays. */
export function renameAdrRefs(text, renames, baseText = '') {
  const inBase = new Set(baseText.split('\n'));
  return text.split('\n').map((line) => {
    if (inBase.has(line)) return line;
    let out = line;
    for (const r of renames) {
      out = out.replaceAll(`[${r.from}](${r.fromFile}`, `[${r.to}](${r.toFile}`).replaceAll(r.fromFile, r.toFile);
      out = out.replace(new RegExp(`\\bADR-${r.from}\\b`, 'g'), `ADR-${r.to}`);
    }
    return out;
  }).join('\n');
}

/**
 * The ADRs a task's branch adds whose number the base has meanwhile given to another (ADR-0119) get the first number after
 * the highest in use: file, references in what the branch changed and the index, in a commit on the task's branch.
 * Nothing happens if the task's worktree has uncommitted changes: then the merge says what is wrong.
 */
function renumberAdrs(id, baseDir, p) {
  const branch = `task/${id}`;
  const fork = git(['merge-base', p.config.base, branch], baseDir);
  const names = (args) => git(args, baseDir).split('\n').filter(Boolean);
  const inBase = names(['ls-tree', '--name-only', p.config.base, 'docs/adr/']).filter((f) => ADR_FILE.test(f));
  const added = names(['diff', '--name-only', '--diff-filter=A', fork, branch, '--', 'docs/adr/']).filter((f) => ADR_FILE.test(f));
  const taken = new Set(inBase.map((f) => ADR_FILE.exec(f)[1]));
  const clashing = added.filter((f) => taken.has(ADR_FILE.exec(f)[1]) && !inBase.includes(f));
  if (!clashing.length) return [];
  let next = Math.max(...[...inBase, ...added].map((f) => Number(ADR_FILE.exec(f)[1])));
  const renames = clashing.map((file) => {
    const to = String(++next).padStart(4, '0');
    const fromFile = path.posix.basename(file);
    return { from: ADR_FILE.exec(file)[1], to, file, fromFile, toFile: fromFile.replace(/^\d{4}/, to) };
  });
  const existing = worktrees(baseDir).find((w) => w.branch === branch)?.path;
  const dir = existing ?? fs.mkdtempSync(path.join(os.tmpdir(), `quine-adr-${id}-`));
  if (!existing) git(['worktree', 'add', dir, branch], baseDir);
  try {
    if (git(['status', '--porcelain', '--untracked-files=no'], dir)) return [];
    const changed = names(['diff', '--name-only', '--diff-filter=d', fork, branch]);
    for (const r of renames) git(['mv', r.file, `docs/adr/${r.toFile}`], dir);
    const moved = new Map(renames.map((r) => [r.file, `docs/adr/${r.toFile}`]));
    const files = new Set([...changed.map((f) => moved.get(f) ?? f), 'docs/adr/README.md']);
    for (const f of files) {
      const full = path.join(dir, f);
      if (!fs.existsSync(full)) continue;
      const bytes = fs.readFileSync(full);
      if (bytes.includes(0)) continue;
      let baseText = '';
      try { baseText = execFileSync('git', ['show', `${p.config.base}:${f}`], { cwd: baseDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { /* the base does not have it */ }
      const text = bytes.toString('utf8');
      const updated = renameAdrRefs(text, renames, baseText);
      if (updated !== text) { fs.writeFileSync(full, updated); git(['add', '--', f], dir); }
    }
    git(['commit', '-m', `Pipeline: ${id}, ${renames.map((r) => `ADR-${r.from} → ADR-${r.to}`).join(', ')} (il numero è già preso in ${p.config.base})`], dir);
    return renames;
  } finally {
    if (!existing) git(['worktree', 'remove', '--force', dir], baseDir);
  }
}

/**
 * The block of a task after its integration (ADR-0119): the state follows its outcome, `fatto` with the commit unless the
 * outcome says otherwise, and the outcome goes in `- Esito:`. A block that already says it stays as it is.
 */
export function recordOutcome(text, id, hash, esito) {
  const outcome = /^ESITO:\s*(fatto|in attesa|fallito|\?)/i.exec(esito ?? '')?.[1]?.toLowerCase() ?? 'fatto';
  const state = outcome === 'fatto' ? `\`fatto\` (\`${hash}\`)` : outcome === 'in attesa' ? '`in attesa`' : undefined;
  const detail = String(esito ?? '').replace(/^ESITO:\s*/i, '').replace(/^(fatto|in attesa|fallito)\s*[—-]?\s*/i, '').trim();
  const own = taskBlock(text, id);
  if (!own) {
    // A sub-task listed in its parent's heading («T56a `fatto`, T56b `da fare`»).
    const subRe = new RegExp(`^(### .*\\b${id}\\s+)(\`[^\`]+\`(?:\\s*\\(\`[^\`]+\`\\))?)`, 'm');
    return state ? text.replace(subRe, (m, head, old) => (old.startsWith('`fatto`') ? m : `${head}${state}`)) : text;
  }
  const [header, ...rest] = own.split('\n');
  // The state is in what follows the title (as in parseBacklog): titles have backticks of their own.
  const [, title, stateTail] = /^(### \S+ · .+?)(?: — (.*))?$/.exec(header);
  let nextHeader = header;
  if (state && !stateTail) nextHeader = `${title} — ${state}`;
  else if (state && !stateTail.startsWith('`fatto`') && /`[^`]+`/.test(stateTail)) nextHeader = `${title} — ${stateTail.replace(/`[^`]+`(\s*\(`[^`]+`\))?/, () => state)}`;
  const body = rest.join('\n');
  const end = /\s*$/.exec(body)[0];
  const kept = body.slice(0, body.length - end.length);
  const nextBody = detail && !/^- Esito:/m.test(body) ? `${kept ? `${kept}\n` : ''}- Esito: ${detail}${end || '\n'}` : body;
  return text.replace(own, () => `${nextHeader}\n${nextBody}`);
}

/** Whether a task changes the pipeline's own code and says so (`- Riavvio: sì` in its block, ADR-0408): the running process has the old one. */
export const wantsRestart = (text, id) => /^- Riavvio:\s*s[iì](?![a-zà-ù])/im.test(taskBlock(text, id) ?? taskBlock(text, id.replace(/[a-z]$/, '')) ?? '');

/** What `integra` adds for such a task: the command to give, or that the restart is already asked for. */
const restartReminder = (pending) => (pending
  ? ' Tocca il codice della pipeline: il riavvio già chiesto lo prende.'
  : ' Tocca il codice della pipeline e chiede il riavvio: `riavvia --dopo` (parte quando i task in corso finiscono).');

/**
 * Merges a finished task into the base, with its state and outcome in the backlog in the same commit, and first gives a new
 * number to the ADRs whose number the base has taken. A conflict leaves the base as it was: the merge is aborted and the
 * files are named, so whoever orchestrates delegates the merge to an agent (a task that merges `task/<Txx>` in its worktree).
 */
export function integrateTask(id, opts) {
  const p = pathsOf(opts);
  let restart = false;
  const base = worktrees(p.repo).find((w) => w.branch === p.config.base);
  let renames = [];
  let diff;
  try {
    try { renames = renumberAdrs(id, base.path, p); } catch (e) { say(`integra ${id}: rinumerazione degli ADR non riuscita (${String(e.message).split('\n')[0]})`, p.report); }
    diff = taskBoundary(id, { ...opts, repo: base.path, base: p.config.base });
    const hash = git(['rev-parse', '--short', `task/${id}`], base.path);
    git(['merge', '--no-ff', '--no-commit', `task/${id}`], base.path);
    const backlog = path.join(base.path, 'docs', 'plans', 'backlog.md');
    const before = readText(backlog);
    const after = recordOutcome(before, id, hash, readJson(p.runs, {})[id]?.esito);
    restart = wantsRestart(before, id);
    if (after !== before) { fs.writeFileSync(backlog, after); git(['add', '--', 'docs/plans/backlog.md'], base.path); }
    let merging = true;
    try { git(['rev-parse', '-q', '--verify', 'MERGE_HEAD'], base.path); } catch { merging = false; }
    if (merging || after !== before) git(['commit', '-m', `Pipeline: integra ${id}`], base.path);
  } catch (e) {
    const conflicts = (() => { try { return git(['diff', '--name-only', '--diff-filter=U'], base.path).split('\n').filter(Boolean); } catch { return []; } })();
    try { git(['merge', '--abort'], base.path); } catch { /* nothing to abort: the merge did not start */ }
    const msg = `integra ${id}: ${conflicts.length ? `conflitti in ${conflicts.join(', ')}` : `non riuscito (${String(e.stderr ?? e.message).trim().split('\n')[0]})`}; il base è com'era`;
    say(msg, p.report);
    process.exitCode = 1;
    return { ok: false, message: msg, conflicts };
  }
  const runs = readJson(p.runs, {});
  const declared = runs[id]?.confine?.dichiarato;
  const confine = mergeBoundary(diff ?? runs[id]?.confine, declared);
  if (runs[id]) {
    runs[id].integrato = now();
    if (confine) runs[id].confine = confine;
    writeJson(p.runs, runs);
  }
  const warning = boundaryCheck(confine, declared);
  // The worktree goes: first the junction alone (removing it as a folder would empty the base's node_modules).
  const wt = worktrees(p.repo).find((w) => w.branch === `task/${id}`);
  if (wt) {
    const nm = path.join(wt.path, 'node_modules');
    if (fs.existsSync(nm) && fs.lstatSync(nm).isSymbolicLink()) fs.unlinkSync(nm);
    git(['worktree', 'remove', wt.path], base.path);
  }
  git(['branch', '-d', `task/${id}`], base.path);
  const msg = `task/${id} integrato in ${p.config.base}; worktree e branch tolti.${renames.length ? ` ${renames.map((r) => `ADR-${r.from} → ADR-${r.to}`).join(', ')}.` : ''}${restart ? restartReminder(readJson(p.restart, undefined)) : ''}${warning ? ` Segnalazione confine: ${warning}.` : ''}`;
  say(msg, p.report);
  return { ok: true, message: msg, ...(restart ? { riavvio: true } : {}), ...(confine ? { confine } : {}), ...(warning ? { confineAvviso: warning } : {}) };
}

// --- What the orchestrator reads and changes ---------------------------------------------------------------------

const BACKLOG = BACKLOG_FILE;

/** The block of a task in the backlog: from its `### Txx ·` line to the next heading. */
export function taskBlock(text, id) {
  const m = new RegExp(`^### ${id} · [^\\n]*\\n(?:(?!#{2,4} )[^\\n]*\\n?)*`, 'm').exec(text);
  return m?.[0];
}

/**
 * Sets the `- Pipeline:` line of a task (`approva`, `assegna`): `change` gets the parsed line (or nothing) and
 * gives the new one; the line goes right under the heading.
 */
export function setPipelineLine(text, id, change) {
  const block = taskBlock(text, id);
  if (!block) throw new Error(`${id}: non c'è nel backlog`);
  const old = /^- Pipeline:\s*(.+)$/m.exec(block);
  const info = change(old ? parsePipelineLine(old[1]) : undefined);
  // Without provider and estimate the line holds only the priority (`step <n> --priorita`), and `assegna` keeps it.
  const line = `- Pipeline: ${[info.provider, info.sforzo && `sforzo ${info.sforzo}`, info.estimate !== undefined && `stima ${info.estimate}%`, info.approved && 'approvato', info.needsBrowser && 'browser', `priorità ${info.priority}`].filter(Boolean).join(' · ')}`;
  const next = old ? block.replace(old[0], line) : block.replace(/\n/, `\n${line}\n`);
  return text.replace(block, () => next);
}

function editPipeline(id, change, opts) {
  const p = pathsOf(opts);
  const text = fs.readFileSync(p.backlog, 'utf8');
  fs.writeFileSync(p.backlog, setPipelineLine(text, id, change));
}

export function approveTasks(ids, opts) {
  for (const id of ids) {
    editPipeline(id, (i) => {
      if (!i?.provider) throw new Error(`${id}: senza provider e stima (assegna prima)`);
      return { ...i, approved: true };
    }, opts);
  }
  return ids;
}

const assignUsage = (config = CONFIG) => `Uso: assegna <Txx> <${Object.keys(config.providers).join('|')}> <stima %> [priorità] [--sforzo <${EFFORTS.join('|')}>] [--approva]`;

/** The words after `assegna`: the effort as `--sforzo <x>` or `sforzo <x>`, anywhere; the flags; the rest in order. */
export function parseAssignArgs(rest) {
  const words = [...rest];
  let sforzo;
  const at = words.findIndex((w) => w === '--sforzo' || w === 'sforzo');
  if (at >= 0) [, sforzo] = words.splice(at, 2);
  const [id, provider, stima, priorita] = words.filter((w) => !w.startsWith('--'));
  return { id, provider, stima, priorita, sforzo: at >= 0 ? normalizeEffort(sforzo ?? '?') : undefined, approva: words.includes('--approva') };
}

/**
 * Writes provider, effort, estimate and priority of a task. Without an effort it keeps the one it had; a task that never
 * had one gets `sforzoPredefinito`: the quality counts more than the time (the author, 05/11).
 */
export function assignTask(id, { provider, stima, priorita, approva, sforzo }, opts) {
  const p = pathsOf(opts);
  if (!p.config.providers[provider] || !(Number(stima) > 0)) throw new Error(assignUsage(p.config));
  const effort = normalizeEffort(sforzo);
  if (!providerEnabled(provider, p.config)) throw new Error(`${provider} non è nel piano attivo (${planOf(provider, p.config)?.nome})`);
  const tasks = parseBacklog(readText(p.backlog));
  const t = tasks.find((x) => x.id === id);
  if (t?.needsBrowser && !providerHasBrowser(provider, p.config)) {
    const valid = Object.keys(p.config.providers).filter((k) => providerHasBrowser(k, p.config)).join(', ');
    throw new Error(`${id}: richiede verifica nel browser, va solo su un provider con browser (${valid})`);
  }
  editPipeline(id, (i) => ({
    provider,
    sforzo: effort ?? i?.sforzo ?? p.config.sforzoPredefinito,
    estimate: Number(stima),
    priority: priorita !== undefined && priorita !== '' && !String(priorita).startsWith('--') ? Number(priorita) : i?.priority ?? 100,
    approved: Boolean(approva || i?.approved),
    needsBrowser: t?.needsBrowser ?? i?.needsBrowser ?? false,
  }), opts);
  const written = parsePipelineLine(/^- Pipeline:\s*(.+)$/m.exec(taskBlock(readText(p.backlog), id))[1]);
  return { id, provider, modello: modelOf(provider, p.config), sforzo: written.sforzo, stima: Number(stima) };
}

export function setBudgetManual(provider, residuo, opts) {
  const p = pathsOf(opts);
  const b = readJson(p.budget, {});
  const conf = p.config.providers?.[provider] ?? CONFIG.providers?.[provider];
  const isWeeklyOnly = conf?.finestra5h === false;
  const val = Number(residuo);
  b[provider] = {
    ...b[provider],
    residuo: val,
    ...(isWeeklyOnly ? { sessione: val } : {}),
    aggiornato: now(),
    fermoFino: undefined,
  };
  writeJson(p.budget, b);
  return b;
}

export function refreshUsage(opts) {
  const p = pathsOf(opts);
  const b = readJson(p.budget, {});
  for (const k of Object.keys(b)) delete b[k].letto;
  writeJson(p.budget, b);
  if (!opts?.repo) {
    const fresh = loadBudget();
    writeJson(p.budget, fresh);
    return fresh;
  }
  return b;
}

/** The first task number nobody has used. */
export function nextTaskId(text) {
  const n = Math.max(0, ...[...text.matchAll(/^#{3,4} T(\d+)/gm)].map((m) => Number(m[1])));
  return `T${n + 1}`;
}

/** A task in one line, for `indice` and `step <n>`. */
function indexLine(t, runs) {
  const r = runs[t.id];
  const run = r && !r.integrato ? ` [${r.stato}${r.esito ? `: ${r.esito.replace(/^ESITO:\s*/, '').slice(0, 60)}` : ''}]` : '';
  const priority = t.provider ? ` · ${t.provider} (${modelOf(t.provider)})${t.sforzo ? ` sforzo ${t.sforzo}` : ''} ${t.estimate ?? '?'}%${t.approved ? ' ✓' : ''} p${t.priority}` : t.priority !== undefined ? ` · p${t.priority}` : '';
  return `${t.id} · ${t.status}${t.step !== undefined ? ` · step ${t.step}` : ''}${priority}${t.deps.length ? ` · dopo ${t.deps.join(' ')}` : ''} · ${t.title}${run}`;
}

/** One line per task: the orchestrator's view of the whole backlog. */
function index() {
  const runs = readJson(RUNS, {});
  for (const t of loadTasks()) console.log(indexLine(t, runs));
}

// --- Steps (ADR-0128): the table of docs/fasi.md is the source, the `- Step:` line of the backlog its copy ----------

const TASK_ID = /^T\d+[a-z]?$/;

/**
 * The table of docs/fasi.md → [{ step, tasks }]. The task column is a list of ids separated by spaces, `—` if none: anything
 * else, or an id in two rows, is an error of the table, and it is better to say so than to tag half of it.
 */
export function parseStepTable(text) {
  const lines = text.split('\n');
  const header = lines.findIndex((l) => /^\|\s*step\s*\|.*\|\s*task\s*\|\s*$/.test(l));
  if (header < 0) throw new Error("docs/fasi.md: non c'è la tabella degli step");
  const rows = [];
  const seen = new Map();
  for (const line of lines.slice(header + 2)) {
    if (!line.startsWith('|')) break;
    const cells = line.split('|').map((c) => c.trim());
    const step = Number(cells[1]);
    if (!Number.isInteger(step) || step <= 0) throw new Error(`docs/fasi.md: step non valido: «${cells[1]}»`);
    const tasks = cells.at(-2).split(/\s+/).filter((c) => c && c !== '—');
    for (const id of tasks) {
      if (!TASK_ID.test(id)) throw new Error(`docs/fasi.md, step ${step}: «${id}» non è un id di task`);
      if (seen.has(id)) throw new Error(`docs/fasi.md: ${id} sta in due righe, ${seen.get(id)} e ${step}`);
      seen.set(id, step);
    }
    rows.push({ step, tasks });
  }
  return rows;
}

/** Sets the `- Step:` line of a task: under `- Pipeline:` if it has one, otherwise right under the heading. */
export function setStepLine(text, id, step) {
  const block = taskBlock(text, id);
  if (!block) throw new Error(`${id}: non c'è nel backlog`);
  const line = `- Step: ${step}`;
  const old = /^- Step:[^\n]*$/m.exec(block);
  const anchor = /^- Pipeline:[^\n]*$/m.exec(block)?.[0] ?? block.split('\n', 1)[0];
  const next = old ? block.replace(old[0], () => line) : block.replace(anchor, () => `${anchor}\n${line}`);
  return text.replace(block, () => next);
}

/** Whose block holds the lines of a task: its own or, for a sub-task listed in a heading (T56a), its parent's. */
function ownerOf(text, tasks, id) {
  if (taskBlock(text, id)) return id;
  const parent = tasks.find((t) => t.id === id)?.parent;
  if (parent && taskBlock(text, parent)) return parent;
  throw new Error(`${id}: non c'è nel backlog`);
}

/** `step <n> Txx…`: all or nothing, the backlog is written once. Sub-tasks in one heading share the tag. */
export function tagTasks(step, ids, opts) {
  const p = pathsOf(opts);
  let text = readText(p.backlog);
  const tasks = parseBacklog(text);
  for (const id of ids) text = setStepLine(text, ownerOf(text, tasks, id), step);
  fs.writeFileSync(p.backlog, text);
  return ids;
}

/**
 * `step --da-tabella`: every id of the table gets the tag of its row. Says what the table names and the backlog does not
 * have, and which tasks stay out of the table (valid: a task can have no step).
 */
export function tagFromTable(opts) {
  const p = pathsOf(opts);
  const rows = parseStepTable(readText(p.fasi));
  const before = readText(p.backlog);
  const tasks = parseBacklog(before);
  const stepBefore = new Map();
  for (const t of tasks) if (!stepBefore.has(t.id)) stepBefore.set(t.id, t.step); // two blocks with one id: the first is the one that gets the tag
  const inTable = new Set(rows.flatMap((r) => r.tasks));
  const byOwner = new Map();
  const missing = [];
  const changed = [];
  let text = before;
  for (const { step, tasks: ids } of rows) {
    for (const id of ids) {
      if (!stepBefore.has(id)) { missing.push(id); continue; }
      const owner = ownerOf(before, tasks, id);
      if (byOwner.has(owner) && byOwner.get(owner) !== step) throw new Error(`docs/fasi.md: i pezzi di ${owner} stanno negli step ${byOwner.get(owner)} e ${step}, e hanno un blocco solo`);
      byOwner.set(owner, step);
      if (stepBefore.get(id) !== step) changed.push(id);
      text = setStepLine(text, owner, step);
    }
  }
  if (text !== before) fs.writeFileSync(p.backlog, text);
  return { tagged: inTable.size - missing.length, changed, missing, outside: [...stepBefore.keys()].filter((id) => !inTable.has(id)) };
}

/** A task can still be worked on: not finished, and not a heading split into others («spezzato in T43a-T43c»). */
const isUnfinished = (t) => /^(da fare|in corso|in attesa)/.test(t.status);

/** `step <n> --priorita <p>`: the unfinished tasks of a step, also those not yet estimated; finished ones stay as they are. */
export function prioritizeStep(step, priority, opts) {
  const p = pathsOf(opts);
  let text = readText(p.backlog);
  const tasks = parseBacklog(text);
  const open = tasks.filter((t) => t.step === step && isUnfinished(t));
  for (const owner of new Set(open.map((t) => ownerOf(text, tasks, t.id)))) {
    text = setPipelineLine(text, owner, (i) => ({ approved: false, needsBrowser: false, ...i, priority }));
  }
  if (open.length) fs.writeFileSync(p.backlog, text);
  return open.map((t) => t.id);
}

const STEP_USAGE = 'Uso: step <n> [Txx…] | step <n> --priorita <p> | step --da-tabella';

/** The `step` command: gives the lines to print. Bad arguments and errors of the table throw, and nothing is written. */
export function stepCommand(args, opts) {
  if (args[0] === '--da-tabella' && args.length === 1) {
    const r = tagFromTable(opts);
    return [`${r.tagged} task nella tabella, ${r.changed.length} con un tag nuovo o cambiato.`,
      ...(r.missing.length ? [`Nella tabella e non nel backlog: ${r.missing.join(' ')}`] : []),
      ...(r.outside.length ? [`Nel backlog e non nella tabella (nessuno step): ${r.outside.join(' ')}`] : [])];
  }
  if (!/^[1-9]\d*$/.test(args[0] ?? '')) throw new Error(STEP_USAGE);
  const step = Number(args[0]);
  const tail = args.slice(1);
  if (tail[0] === '--priorita' || tail[0] === '--priorità') {
    if (tail.length !== 2 || !/^\d+$/.test(tail[1])) throw new Error(STEP_USAGE);
    const ids = prioritizeStep(step, Number(tail[1]), opts);
    return [ids.length ? `Step ${step}: priorità ${tail[1]} a ${ids.join(' ')}` : `Step ${step}: nessun task da finire.`];
  }
  if (tail.length) {
    if (!tail.every((id) => TASK_ID.test(id))) throw new Error(STEP_USAGE);
    tagTasks(step, tail, opts);
    return [`Step ${step}: ${tail.join(' ')}`];
  }
  const p = pathsOf(opts);
  const runs = readJson(p.runs, {});
  const tasks = parseBacklog(readText(p.backlog)).filter((t) => t.step === step);
  return tasks.length ? tasks.map((t) => indexLine(t, runs)) : [`Step ${step}: nessun task con questo tag.`];
}

/**
 * Everything about a task that whoever works on it needs, built from the files and git (no agent writes it): its
 * block, its run, its commits and files, the ADRs it names, the tasks it depends on, those that depend on it, and
 * the tasks whose commits touched the same files. The orchestrator opens it on demand and passes it on.
 */
export function dossierOf(id, opts) {
  const p = pathsOf(opts);
  const runGit = (args) => safeGit(args, p.repo);
  const text = fs.readFileSync(p.backlog, 'utf8');
  const tasks = parseBacklog(text);
  const block = taskBlock(text, id) ?? taskBlock(text, id.replace(/[a-z]$/, ''));
  const run = readJson(p.runs, {})[id];
  const historyBoundary = (() => {
    const lines = readText(p.history).split('\n').filter(Boolean);
    for (let i = lines.length - 1; i >= 0; i--) {
      try { const row = JSON.parse(lines[i]); if (row?.task === id && row.confine) return row.confine; } catch { /* ignore */ }
    }
    return undefined;
  })();
  const diff = taskBoundary(id, opts) ?? (run?.confine?.kernel ? run.confine : historyBoundary?.kernel ? historyBoundary : undefined);
  const confine = mergeBoundary(diff, run?.confine?.dichiarato ?? historyBoundary?.dichiarato);
  const out = [`# Dossier di ${id}`, '', block?.trim() ?? '(non c\'è nel backlog)', ''];
  if (run) out.push('## Esecuzione', '', `${run.provider} (${modelOf(run.provider)})${run.sforzo ? `, sforzo ${run.sforzo}` : ''}, ${run.tentativi} tentativo/i, ${run.stato}${run.integrato ? `, integrato il ${run.integrato}` : ''}`,
    ...[run.esito, run.browser, run.sessione && `sessione ${run.sessione} (traccia: node tools/pipeline/pipeline.mjs traccia ${id})`, ...(run.precedenti ?? []).map(attemptLine)].filter(Boolean), '');
  out.push('## Confine', '', formatBoundary(confine), '');
  const word = new RegExp(`\\b${id}\\b`);
  // The id in the subject or in the body (a fix of T63 made by another task says so in its message).
  const commits = runGit(['log', '--all', '--format=%h %ad %s%x01%b%x02', '--date=short', `--grep=${id}`, '-n', '60']).split('\x02')
    .map((c) => c.trim()).filter((c) => word.test(c)).map((c) => c.split('\x01')[0]).slice(0, 30);
  if (commits.length) out.push('## Commit', '', ...commits.map((c) => `- ${c}`), '');
  const files = new Set();
  for (const c of commits.map((l) => l.split(' ')[0])) {
    const merge = runGit(['rev-list', '--parents', '-n', '1', c]).split(' ').length > 2;
    for (const f of runGit(['show', '--format=', '--name-only', ...(merge ? ['-m', '--first-parent'] : []), c]).split('\n').filter(Boolean)) files.add(f);
  }
  if (files.size) out.push('## File', '', ...[...files].sort().map((f) => `- ${f}`), '');
  const adrs = new Set([...`${block ?? ''}\n${commits.join('\n')}`.matchAll(/ADR-(\d{4})/g)].map((m) => m[1]));
  const adrFiles = fs.existsSync(p.adrDir) ? fs.readdirSync(p.adrDir) : [];
  const adrList = [...adrs].sort().map((n) => `docs/adr/${adrFiles.find((f) => f.startsWith(n)) ?? `${n}-…`}`);
  if (adrList.length) out.push('## ADR', '', ...adrList.map((a) => `- ${a}`), '');
  const me = tasks.find((t) => t.id === id);
  const after = tasks.filter((t) => t.deps.includes(id)).map((t) => t.id);
  const near = new Map();
  if (files.size) {
    const cleanFiles = [...files].filter((f) => !/backlog|PIANO|consumi|orchestrazione|AGENTS\.md|README/.test(f)).slice(0, 40);
    const subjects = cleanFiles.length ? runGit(['log', '--format=%s', '-n', '400', '--', ...cleanFiles]) : '';
    for (const m of subjects.matchAll(/\bT\d+[a-z]?\b/g)) if (m[0] !== id) near.set(m[0], (near.get(m[0]) ?? 0) + 1);
  }
  const sameFiles = [...near].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([t, n]) => ({ id: t, count: n }));
  out.push('## Collegati', '', ...(me?.step !== undefined ? [`- step: ${me.step} (docs/fasi.md)`] : []), `- dipende da: ${me?.deps.join(', ') || '—'}`, `- dipendono da lui: ${after.join(', ') || '—'}`,
    `- stessi file: ${sameFiles.map((s) => `${s.id} (${s.count})`).join(', ') || '—'}`);
  const q = path.join(p.domande, `${id}.md`);
  const hasQuestions = fs.existsSync(q);
  if (hasQuestions) out.push(`- domande: docs/pipeline/domande/${id}.md`);
  return {
    id,
    markdown: out.join('\n'),
    block: block?.trim(),
    run,
    confine,
    commits,
    files: [...files].sort(),
    adrs: adrList,
    step: me?.step,
    deps: me?.deps ?? [],
    after,
    sameFiles,
    hasQuestions,
  };
}

function dossier(id) {
  console.log(dossierOf(id).markdown);
}

/** `modalita <modo> [--dopo Txx | --alle <ora o data>] [--chi <chi>]`: `--alle` takes the words up to the next option (`2026-12-02 09:00`). */
export function parseModeArgs(args) {
  const [modo, ...tail] = args;
  const out = { modo };
  for (let i = 0; i < tail.length; i++) {
    if (tail[i] === '--dopo') out.dopo = tail[++i];
    else if (tail[i] === '--chi') out.chi = tail[++i];
    else if (tail[i] === '--alle') {
      const words = [];
      while (i + 1 < tail.length && !tail[i + 1].startsWith('--')) words.push(tail[++i]);
      out.alle = words.join(' ');
    } else throw new Error(`Opzione sconosciuta: ${tail[i]} (modalita manuale|automatica [--dopo Txx | --alle <ora o data>])`);
  }
  return out;
}

const [cmd, ...rest] = process.argv.slice(2);
const flag = (name) => { const i = rest.indexOf(`--${name}`); return i >= 0 ? rest[i + 1] : undefined; };
if (process.argv[1]?.endsWith('pipeline.mjs')) {
  if (cmd === 'stato' || !cmd) status();
  else if (cmd === 'esegui') {
    // Ctrl+C is `ferma --ora`: the running tasks are interrupted with their conversation; a second one quits at once.
    let stopping = false;
    process.on('SIGINT', () => { if (stopping) process.exit(130); stopping = true; requestStop('ora', { chi: 'Ctrl+C' }); });
    await execute({ max: flag('max') ? Number(flag('max')) : undefined, only: flag('solo'), task: flag('task'), always: rest.includes('--sempre') });
  }
  else if (cmd === 'ferma') {
    const modo = rest.includes('--dopo') ? 'dopo' : rest.includes('--ora') ? 'ora' : undefined;
    if (!modo) console.log('Uso: ferma --ora | --dopo');
    else {
      const r = requestStop(modo, { chi: flag('chi') });
      const list = r.interrupted.length ? `: interrotti ${r.interrupted.join(', ')}` : '';
      console.log(r.running
        ? `La pipeline (processo ${r.running}) si spegne ${modo === 'ora' ? `ora${list}` : 'dopo la fine dei task in corso'}.`
        : `Nessuna pipeline accesa${list}; lo spegnimento è registrato per il prossimo avvio.`);
    }
  }
  else if (cmd === 'riavvia') {
    try {
      const a = parseRestartArgs(rest);
      if (a.annulla) console.log(cancelRestart(a) ? 'Riavvio annullato.' : 'Nessun riavvio in sospeso.');
      else console.log(requestRestart(a).descrizione);
    } catch (e) { console.error(e.message); process.exitCode = 1; }
  }
  else if (cmd === 'sforzo') {
    try {
      if (rest[0]) { updateConfig({ sforzoOrchestratore: rest[0] }); say(`orchestratore: sforzo ${rest[0]} dal prossimo turno`); }
      else console.log(`sforzo dell'orchestratore: ${orchestratorEffort()}`);
    } catch (e) { console.error(e.message); process.exitCode = 1; }
  }
  else if (cmd === 'uso') { refreshUsage(); status(); }
  else if (cmd === 'generatore') {
    if (rest[0] === 'spegni' || rest[0] === 'accendi') {
      setGeneratorSwitch(GENERATOR_SWITCH, rest[0] === 'spegni', flag('chi'), { historyFile: GENERATOR_HISTORY });
      say(`generatore: ${rest[0] === 'spegni' ? 'spento (la pipeline lo ferma al prossimo controllo, il lavoro fatto resta)' : 'acceso'}${flag('chi') ? `, ${flag('chi')}` : ''}`);
    } else if (rest[0]) console.log('Uso: generatore [spegni|accendi]');
    for (const line of generatorOf().describe(loadBudget({ read: false }))) console.log(line);
  }
  else if (cmd === 'budget') {
    const b = loadBudget();
    const prov = rest[0];
    const residuo = Number(rest[1]);
    const conf = CONFIG.providers?.[prov];
    const isWeeklyOnly = conf?.finestra5h === false;
    b[prov] = { ...b[prov], residuo, ...(isWeeklyOnly ? { sessione: residuo } : {}), aggiornato: now(), fermoFino: undefined };
    writeJson(BUDGET, b);
    status();
  }
  else if (cmd === 'sospendi') {
    const [prov, ...tail] = rest;
    if (!CONFIG.providers[prov]) console.log(`Uso: sospendi <${Object.keys(CONFIG.providers).join('|')}> [fino a <data>]`);
    else {
      let dateStr;
      if (tail.length) {
        let raw = tail.join(' ').trim();
        raw = raw.replace(/^fino\s+a\s+/i, '').replace(/^fino\s+/i, '').trim();
        if (raw) dateStr = raw;
      }
      try {
        suspendProvider(prov, dateStr);
        status();
      } catch (e) { console.error(e.message); }
    }
  }
  else if (cmd === 'riattiva') {
    const prov = rest[0];
    if (!CONFIG.providers[prov]) console.log(`Uso: riattiva <${Object.keys(CONFIG.providers).join('|')}>`);
    else {
      resumeProvider(prov);
      status();
    }
  }
  else if (cmd === 'modalita' || cmd === 'modalità') {
    try {
      if (!rest[0] || rest[0].startsWith('--')) console.log(`modalità dei lanci: ${describeMode(modeOf())}`);
      else {
        const a = parseModeArgs(rest);
        const m = setMode(a.modo, a);
        console.log(`modalità dei lanci: ${describeMode(m)}`);
      }
    } catch (e) { console.error(e.message); process.exitCode = 1; }
  }
  else if (cmd === 'lancia') {
    try {
      const r = requestLaunch(rest.find((x) => !x.startsWith('--') && x !== flag('chi')), { rischio: rest.includes('--rischio'), chi: flag('chi') });
      if (!r.ok) {
        console.log(`${r.id}: rifiutato — ${r.motivi.join('; ')}${r.rischiabile ? ' (con --rischio lo lanci lo stesso)' : ''}`);
        process.exitCode = 1;
      } else console.log(`${r.id}: ${r.acceso ? 'parte entro un secondo' : 'nessuna pipeline accesa: parte al prossimo avvio di esegui, se regge ancora'}${r.rischi.length ? `; rischio preso: ${r.rischi.join('; ')}` : ''}`);
    } catch (e) { console.error(e.message); process.exitCode = 1; }
  }
  else if (cmd === 'aspetta') {
    const r = waitLaunch({ chi: flag('chi') });
    console.log(r.ok ? `nessun lancio per ora${r.domanda ? '' : ' (nessuna domanda in sospeso)'}: la domanda torna al prossimo cambiamento` : r.motivo);
  }
  else if (cmd === 'worktree') listWorktrees();
  else if (cmd === 'integra') integrateTask(rest[0]);
  else if (cmd === 'traccia') trace(rest[0]);
  else if (cmd === 'riprendi') resumeTasks(rest);
  else if (cmd === 'interrompi') interruptTasks(rest);
  else if (cmd === 'dossier') dossier(rest[0]);
  else if (cmd === 'indice') index();
  else if (cmd === 'prossimo') console.log(nextTaskId(fs.readFileSync(BACKLOG, 'utf8')));
  else if (cmd === 'approva') { approveTasks(rest); for (const id of rest) console.log(`${id}: approvato`); }
  else if (cmd === 'assegna') {
    try {
      const a = parseAssignArgs(rest);
      const r = assignTask(a.id, a);
      console.log(`${r.id}: ${r.provider} (${r.modello})${r.sforzo ? `, sforzo ${r.sforzo}` : ''}, ${r.stima}%`);
    } catch (e) { console.error(e.message); process.exitCode = 1; }
  }
  else if (cmd === 'step') {
    try { for (const line of stepCommand(rest)) console.log(line); }
    catch (e) { console.error(e.message); process.exitCode = 1; }
  }
  else if (cmd === 'turno') {
    const sep = rest.indexOf('--');
    if (!rest[0] || sep < 0 || sep === rest.length - 1) {
      for (const [kind, h] of Object.entries(turnsOf())) console.log(`turno ${kind}: ${h.chi ? `${h.chi} (${h.comando}, dal ${h.dal})` : 'libero'}${h.attesa ? `, ${h.attesa} in attesa` : ''}`);
      if (rest[0]) console.log(`Uso: turno ${Object.keys(TURNS).join('|')} -- <comando>`);
    } else process.exitCode = await runInTurn(rest[0], rest.slice(sep + 1));
  }
  else if (cmd === 'nota') say(`nota: ${rest.join(' ')}`);
  else if (cmd === 'orchestratore') {
    if (rest[0] && !canOrchestrate(rest[0])) console.log(`Non può orchestrare: ${rest[0]} (${Object.keys(CONFIG.providers).filter((p) => canOrchestrate(p)).join(', ')})`);
    else if (rest[0]) { writeJson(ORCHESTRATOR, { provider: rest[0], dal: now() }); say(`orchestratore: ${rest[0]}`); }
    else console.log(orchestrator());
  }
  // Not awaited: orchestra.mjs and web.mjs import this module, which must finish evaluating first.
  else if (cmd === 'orchestra') void import('./orchestra.mjs').then((m) => m.orchestra({ agente: flag('agente'), porta: flag('porta') ? Number(flag('porta')) : undefined }));
  else if (cmd === 'web') void import('./web.mjs').then((m) => m.startWebServer({ port: Number(flag('porta') ?? CONFIG.orchestra?.porta ?? 4242), reread: true }));
  else console.log(`Comandi:
  orchestra [--agente claude|argon|gemini] [--porta 4242]   l'orchestratore, la pipeline e l'interfaccia web
  web [--porta 4242]                                        solo l'interfaccia web della pipeline
  stato | uso | indice | dossier <Txx> | traccia <Txx>|orchestratore | worktree | prossimo
  esegui [--sempre] [--max N] [--solo <provider>] [--task Txx]
  approva <Txx…> | assegna <Txx> <provider> <stima %> [priorità] [--sforzo low|medium|high|extra|xhigh|max] [--approva]
  step <n> [Txx…] | step <n> --priorita <p> | step --da-tabella   i task di uno step, il tag, la priorità di quelli non finiti (ADR-0128)
  interrompi <Txx…|--tutti> | riprendi <Txx…> | integra <Txx>
  modalita [manuale|automatica [--dopo Txx | --alle <ora o data>]]   i lanci: li sceglie esegui o, in manuale, l'orchestratore (T641)
  lancia <Txx> [--rischio] | aspetta                        in manuale: lancia subito (--rischio: anche oltre finestra e settimana), o nessun lancio per ora
  generatore [spegni|accendi]                               la generazione differita fuori dai posti dei task (T88, T569): cosa genera, quanto ha speso
  ferma --ora | --dopo                                      spegne la pipeline: interrompe i task (riprendono al riavvio) o aspetta che finiscano
  riavvia --dopo [Txx] | riavvia --annulla                  riavvia l'orchestra col codice nuovo della pipeline, quando i task in corso finiscono e Txx è integrato (ADR-0408)
  sforzo [low|medium|high|xhigh|max]                        lo sforzo dell'orchestratore, dal prossimo turno
  budget <provider> <residuo %> | sospendi <provider> [fino a <data>] | riattiva <provider>
  orchestratore [provider] | nota <testo>
  turno [browser|test|typecheck|build -- <comando>]         aspetta il turno, esegue, lo lascia (ADR-0088)`);
}
