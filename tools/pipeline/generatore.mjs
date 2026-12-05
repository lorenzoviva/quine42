// The generator (T88, ADR-0177; outside the places since T569, ADR-0285): when it is on and a universe of `generazione` in config.json is
// within its ceilings, the pipeline runs the deferred generation (T207, ADR-0143: `npm run genera`) on it. It runs outside the places: it does
// not count under the ceiling of its CLI (`limiti.provider`), its account (`limiti.conto`) nor in the slots of the forecast, takes no place from a task and does not stop for
// a ready one; there is no condition on what the week would have left at its reset. Stopping it keeps the work done (the generation writes only
// whole valid steps, and resumes from them). The author turns it off with `generatore spegni`.
//
// An entry of `generazione` may ask for a regeneration instead (T411, ADR-0216: `"rigenera": "modelli"`, `npm run genera -- <u> --rigenera
// modelli`): it has its own progress (`<nome>.rigenera-modelli.json`) and its own place in the state (`<nome>:rigenera-modelli`), so a
// universe whose generation finished is still regenerated, and the other way round.
//
// Paid with Anthropic's API credits (T542, ADR-0262: `"api": true` in `generatore`): the queue is served with `--api` (the key and the ceiling in
// the `.env`, `QUINE_CODA_TETTO_API`, or `tettoApi` here), the subscription's week and 5-hour window do not hold it back, the ledger next to
// the queue does (`spesa-api-claude.json`): at the ceiling it waits. `stato` says what the API spent this month in any case. On the
// subscription (`api: false`) the 5-hour window still holds it back (`sessioneMinima`, `sessioneArresto`), and a provider stopped or suspended.
//
// No dependency on pipeline.mjs (which imports this): the decisions are pure functions of the budget, the state and the
// universes' progress; `Generator` adds the processes and the state file (`.pipeline/generatore.json`).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { checkNetwork, confirmNetworkUp, isNetworkDown, netKeyOf, networkEntry, networkError, recordNetworkDown } from './rete.mjs';

const DAY = 86_400_000;
const NAME_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
/** How long an universe whose generation ended in error waits before it is tried again. */
const RETRY_MS = 6 * 3_600_000;

const readJson = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } };
// On Windows a rename onto a file another process has open (the web page, `stato`, an antivirus) fails with EPERM or EBUSY:
// it is retried a few times, then the file is written in place; the state file is never worth crashing the pipeline for.
const writeJson = (file, data) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const text = JSON.stringify(data, null, 2) + '\n';
  const tmp = `${file}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(tmp, text);
    for (let i = 0; ; i++) {
      try { fs.renameSync(tmp, file); return; } catch (e) {
        if (i >= 4 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e;
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25 * (i + 1));
      }
    }
  } catch (e) {
    try { fs.rmSync(tmp, { force: true }); } catch { /* left for the next write */ }
    try { fs.writeFileSync(file, text); } catch (e2) { console.error(`generatore: ${file} non scritto (${e2.code ?? e2.message})`); }
  }
};
/**
 * The environment of whatever the pipeline starts (tasks, turns, the orchestrator, the generator, T542): never an API key of Anthropic, with
 * which the CLI would bill the API instead of the subscription. Only the queue's own child gets one, from the `.env` (`tools/abbonamenti/api.ts`).
 */
export const API_KEY_VARS = ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN'];
export function withoutApiKeys(env = process.env) {
  return Object.fromEntries(Object.entries(env).filter(([k]) => !API_KEY_VARS.includes(k.toUpperCase())));
}

const readText = (file) => { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } };
const round = (n) => Math.round(n * 10) / 10;

/** The generator's settings, with their defaults (`generatore` in config.json). */
export function generatorConf(config = {}) {
  const g = config.generatore ?? {};
  return {
    acceso: g.acceso !== false,
    provider: g.provider ?? 'claude',
    sessioneMinima: g.sessioneMinima ?? 30,
    sessioneArresto: g.sessioneArresto ?? 15,
    comando: g.comando ?? ['npm', 'run', 'genera', '--', '{universo}', '--tema', '{ambientazione}', '--partita', '{partita}', '--tetto', '{tetto}'],
    comandoRigenera: g.comandoRigenera ?? ['npm', 'run', 'genera', '--', '{universo}', '--rigenera', '{rigenera}', '--tetto', '{tetto}'],
    coda: queueCommand(g.coda ?? ['npm', 'run', 'abbonamento'], g.api === true, g.tettoApi),
    cartellaUniversi: g.cartellaUniversi ?? 'universes',
    api: g.api === true,
    // The route of npm run genera (T585, ADR-0291): always said, so that a generation on the subscription never finds a key in the .env and
    // goes to the API; `diretta` only where config.json says it (the direct route to Anthropic, no queue).
    via: g.via === 'diretta' ? 'diretta' : 'coda',
    ...(Number.isFinite(g.tettoApi) && g.tettoApi > 0 ? { tettoApi: g.tettoApi } : {}),
  };
}

/** Whether a command is the deferred generation's (`npm run genera`, or its program): only to that one the route is said. */
export const isGenera = (args) => args.some((a) => a === 'genera' || /genera\.ts$/.test(a));

/** The queue's command, with `--api` (and the ceiling, if config.json says it) when the generator pays with the API (T542). */
export function queueCommand(base, api, cap) {
  if (!api || !base.length) return base;
  const extra = [...(base.includes('--api') ? [] : ['--api']), ...(Number.isFinite(cap) && cap > 0 && !base.includes('--tetto-api') ? ['--tetto-api', String(cap)] : [])];
  if (!extra.length) return base;
  return base[0] === 'npm' && !base.includes('--') ? [...base, '--', ...extra] : [...base, ...extra];
}

/** The ledger of the queue paid with the API (`tools/abbonamenti/api.ts`), its file in the queue's folder. */
export const API_LEDGER = 'spesa-api-claude.json';
const monthOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

/**
 * The queue's ledger as `readLedger` of tools/abbonamenti/api.ts reads it (T587): undefined when there is none, its spare (`.bak`) when the
 * file does not read, and `{ illeggibile }` when neither does: never an unreadable file taken for nothing spent.
 */
export function readApiLedger(file) {
  const attempt = (f) => {
    let text;
    try { text = fs.readFileSync(f, 'utf8'); } catch (e) { return e?.code === 'ENOENT' ? 'missing' : 'bad'; }
    try {
      const l = JSON.parse(text);
      return l && typeof l === 'object' && !Array.isArray(l) && l.mesi && typeof l.mesi === 'object' ? l : 'bad';
    } catch { return 'bad'; }
  };
  const main = attempt(file);
  if (typeof main === 'object') return main;
  const spare = attempt(`${file}.bak`);
  if (typeof spare === 'object') return spare;
  return main === 'missing' && spare === 'missing' ? undefined : { illeggibile: true };
}

/** What the API spent in the month of `nowMs` and the ceiling (the queue's, else config.json's); undefined without a ledger nor `api`. */
export function apiSpend(ledger, conf = {}, nowMs = Date.now()) {
  if (ledger?.illeggibile) return { speso: 0, spesoCli: 0, chiamate: 0, illeggibile: true, ...(conf.tettoApi ? { tetto: conf.tettoApi } : {}), fermo: { motivo: `il registro della spesa API (${API_LEDGER}) non si legge, né la sua riserva`, t: new Date(nowMs).toISOString() } };
  if (!ledger || typeof ledger !== 'object') return conf.api ? { speso: 0, spesoCli: 0, chiamate: 0, ...(conf.tettoApi ? { tetto: conf.tettoApi } : {}) } : undefined;
  const m = ledger.mesi?.[monthOf(new Date(nowMs))] ?? {};
  const tetto = Number(ledger.tetto) > 0 ? Number(ledger.tetto) : conf.tettoApi;
  return {
    speso: Number(m.speso) || 0, spesoCli: Number(m.spesoCli) || 0, chiamate: Number(m.chiamate) || 0,
    ...(tetto ? { tetto } : {}),
    ...(ledger.servitore ? { servitore: ledger.servitore } : {}),
    ...(ledger.fermo ? { fermo: ledger.fermo } : {}),
  };
}

const usdText = (v) => `${v.toFixed(2)} $`;

/** The line of `stato` for the API's spend. */
export function apiLine(spend, nowMs = Date.now()) {
  const month = MONTHS[new Date(nowMs).getMonth()];
  if (spend.illeggibile) return `  crediti API di Anthropic: spesa non nota, ${spend.fermo.motivo}`;
  return `  crediti API di Anthropic: speso ${usdText(spend.speso)}${spend.tetto ? ` di ${usdText(spend.tetto)}` : ''} a ${month} (la CLI dice ${usdText(spend.spesoCli)}), ${spend.chiamate} chiamate`
    + (spend.servitore ? `, la coda servita dal processo ${spend.servitore.pid} dal ${spend.servitore.dal}` : '')
    + (spend.fermo ? `, ferma: ${spend.fermo.motivo} (${spend.fermo.t})` : '');
}

/** The modes a regeneration may have (T411): today only the models. */
export const REGEN_MODES = ['modelli'];
/** The progress's name of a regeneration (`rigenera-modelli`), as `regenKind` of src/kernel/regenerate.ts; undefined for a generation. */
export const kindOf = (entry) => (entry?.rigenera ? `rigenera-${entry.rigenera}` : undefined);
/** Where an entry of `generazione` stands in the state: the universe for a generation, `<nome>:rigenera-<modo>` for a regeneration. */
export const entryKey = (entry) => (entry?.rigenera ? `${entry.universo}:${kindOf(entry)}` : entry?.universo);

/**
 * The progress of a universe's generation (`universes/.generation/<nome>.json`, `.generazione/` before the contract 0.4), or of its
 * regeneration (`<nome>.<kind>.json`, T411).
 */
export function readProgress(dir, name, kind) {
  const file = `${name}${kind ? `.${kind}` : ''}.json`;
  return readJson(path.join(dir, '.generation', file), undefined) ?? (kind ? undefined : readJson(path.join(dir, '.generazione', file), undefined));
}

/** What a universe's generation has spent of this week (the reset it measured is this week's), or of the one it knows. */
export function weekSpent(progress, reset) {
  const c = progress?.consumo;
  if (!c) return 0;
  const speso = Number(c.speso) || 0;
  if (!c.reset || !reset) return speso;
  return Math.abs(Date.parse(c.reset) - Date.parse(reset)) < 6 * 3_600_000 ? speso : 0;
}

/** Whether a universe is out for now: finished, its ceiling reached this week, an error not old enough to try again. */
export function isOut(entry, nowMs = Date.now()) {
  if (!entry) return false;
  if (entry.stato === 'finito') return true;
  return Boolean(entry.fino) && nowMs < Date.parse(entry.fino);
}

/** The next universe of `generazione` to generate (or regenerate), with what it spent this week; undefined if none is left. */
export function nextUniverse(list = [], state = {}, { reset, nowMs = Date.now(), progressOf = () => undefined } = {}) {
  for (const u of list) {
    if (!NAME_RE.test(u.universo ?? '') || (u.ambientazione && !NAME_RE.test(u.ambientazione))) continue;
    if (u.rigenera !== undefined && !REGEN_MODES.includes(u.rigenera)) continue;
    if (isOut(state.universi?.[entryKey(u)], nowMs)) continue;
    const speso = weekSpent(progressOf(u.universo, kindOf(u)), reset);
    if (speso >= (u.tettoSettimana ?? 10)) continue;
    return { ...u, speso };
  }
  return undefined;
}

/**
 * What the generator does at a check (T569): `avvia` (with the universe and the ceiling to give it), `ferma` (with why), or nothing
 * (`continua`, `attende` with why). Never the tasks: it holds no place among them and gives none back. On the API's credits only their
 * ceiling holds it back, each universe up to the whole of its run (`--tetto 100`: the week the generation measures is not what pays); on the
 * subscription the 5-hour window and a stopped provider, each universe up to its ceiling of the week.
 */
export function generatorDecision({ conf, list = [], state = {}, b = {}, stopping = false, running = false, nowMs = Date.now(), progressOf, api, net }) {
  const session = b.sessione ?? b.residuo ?? 100;
  const halted = !conf.api && ((b.fermoFino && Date.parse(b.fermoFino) > nowMs) || b.sospeso);
  const over = conf.api && api?.illeggibile ? 'il registro della spesa API non si legge: la spesa contata non è nota'
    : conf.api && api?.tetto && api.speso >= api.tetto ? `crediti API al tetto (${usdText(api.speso)} di ${usdText(api.tetto)})` : undefined;
  const why = stopping ? 'la pipeline si spegne'
    : !conf.acceso || state.spento ? 'spento dall’autore'
    : over ?? (halted ? `${conf.provider} è fermo o sospeso` : undefined);
  if (running) {
    const stop = why ?? (!conf.api && session < conf.sessioneArresto ? `finestra delle 5 ore al ${session} % (sotto il ${conf.sessioneArresto} %)` : undefined);
    return stop ? { azione: 'ferma', motivo: stop } : { azione: 'continua' };
  }
  const netWait = net?.stato === 'giu' ? `rete giù (${net.motivo}), prossimo controllo il ${net.prossimo}` : undefined;
  const wait = why ?? netWait ?? (!conf.api && session < conf.sessioneMinima ? `finestra delle 5 ore al ${session} % (parte dal ${conf.sessioneMinima} %)` : undefined);
  if (wait) return { azione: 'attende', motivo: wait };
  const next = nextUniverse(list, state, { reset: b.resetSettimana, nowMs, progressOf: conf.api ? () => undefined : progressOf });
  if (!next) return { azione: 'attende', motivo: 'nessun universo da generare' };
  return { azione: 'avvia', universo: next, tetto: conf.api ? 100 : next.tettoSettimana ?? 10 };
}

/** Last non-empty lines of a generator log, for network-error inspection. */
const logTail = (text = '', maxLines = 30) => String(text).split(/\r?\n/).filter((l) => l.trim()).slice(-maxLines).join('\n');

/**
 * Whether a generator run that ended in error (or without an outcome) failed because of network / API access (T648, ADR-0331)
 * rather than a real universe error. Finished / ceiling / interrupted outcomes are never network errors.
 */
export function generatorNetworkError(logText = '', outcome = readOutcome(logText)) {
  if (outcome && outcome.esito !== 'errore') return undefined;
  const sample = outcome?.motivo ? `${outcome.motivo}\n${logTail(logText)}` : logTail(logText);
  return networkError(sample);
}

/** The outcome the generation printed last (`finito|tetto|interrotto|errore[: motivo] — n passi`). */
export function readOutcome(text = '') {
  const all = [...String(text).matchAll(/^(finito|tetto|interrotto|errore)(?::\s*(.*?))?\s+—\s+\d+ passi/gm)];
  const last = all.at(-1);
  return last ? { esito: last[1], ...(last[2] ? { motivo: last[2] } : {}) } : undefined;
}

/**
 * What a generation that ended says of its universe (mutates `state.universi`): finished for good; its ceiling reached this
 * week (until the reset); an error, or an exit without an outcome (tried again in some hours). A ceiling under the universe's
 * (the API's run), or an interruption, changes nothing: it resumes from there.
 */
export function settle(state, run, outcome, { speso = 0, reset, nowMs = Date.now() } = {}) {
  const universi = (state.universi ??= {});
  const t = new Date(nowMs).toISOString();
  const esito = outcome?.esito ?? 'errore';
  const motivo = outcome ? outcome.motivo : 'uscito senza esito';
  const key = run.chiave ?? run.universo;
  if (esito === 'finito') universi[key] = { stato: 'finito', t };
  else if (esito === 'tetto' && speso >= (run.tettoSettimana ?? Infinity)) universi[key] = { stato: 'tetto', t, fino: reset ?? new Date(nowMs + 7 * DAY).toISOString() };
  else if (esito === 'errore') universi[key] = { stato: 'errore', t, motivo, fino: new Date(nowMs + RETRY_MS).toISOString() };
  state.ultimo = { universo: run.universo, ...(run.rigenera ? { rigenera: run.rigenera } : {}), esito, ...(motivo ? { motivo } : {}), fine: t, speso: round(speso - (run.speso0 ?? 0)) };
  return state;
}

/** A command of config.json with its placeholders filled; undefined if a value is not a plain name or number. */
export function fillCommand(cmd, values) {
  const out = [];
  for (const a of cmd) {
    const filled = a.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ''));
    if (/\{\w+\}/.test(a) && !/^[\w.-]+$/.test(filled)) return undefined;
    out.push(filled);
  }
  return out;
}

/** The old universes a generation brings its best cards from (T638): `a` or `a,b`, names only. */
const PORT_RE = /^[a-z0-9][a-z0-9-]{0,40}(,[a-z0-9][a-z0-9-]{0,40}){0,7}$/;

/**
 * The words a generation entry adds for its cards of before (T638, `npm run genera -- --porta`): `{porta}` and `{voto}` where the command says
 * them, else `--porta <a,b>` (and `--voto <n>` with `portaVoto`) at its end; an entry without `porta` adds nothing, and drops the words of a
 * command that says `--porta {porta}`. Undefined: a `porta` or a `portaVoto` that does not read.
 */
export function withPort(args, u) {
  const porta = u.porta;
  const voto = u.portaVoto;
  if (porta !== undefined && (typeof porta !== 'string' || !PORT_RE.test(porta))) return undefined;
  if (voto !== undefined && !(Number.isFinite(voto) && voto >= 0 && voto <= 10)) return undefined;
  const out = [];
  const said = new Set();
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    const next = args[i + 1];
    if ((a === '--porta' && next === '{porta}') || (a === '--voto' && next === '{voto}')) {
      const v = a === '--porta' ? porta : voto;
      said.add(a);
      if (v !== undefined) out.push(a, String(v));
      i++;
    } else out.push(a);
  }
  if (!said.has('--porta') && porta !== undefined) out.push('--porta', porta);
  if (!said.has('--voto') && porta !== undefined && voto !== undefined) out.push('--voto', String(voto));
  return out;
}

const SHELL_CHARS = /["'`$&|<>;%^()*?!]/;

/** The file a package's command runs (`bin` of its package.json in node_modules), or undefined. */
function binOf(repo, name) {
  if (!/^[\w.-]+$/.test(name)) return undefined;
  const dir = path.join(repo, 'node_modules', name);
  const bin = readJson(path.join(dir, 'package.json'), undefined)?.bin;
  const file = typeof bin === 'string' ? bin : bin?.[name];
  return typeof file === 'string' && fs.existsSync(path.join(dir, file)) ? path.join(dir, file) : undefined;
}

/**
 * `npm run <script> [-- args]` as the node process it ends in, without npm nor a shell (T425): a script of plain words that starts
 * with `node` or with a package's command (`vite-node --script tools/…`) becomes `[process.execPath, <its file>, …words, …args]`.
 * Anything else is left as it is (and is then started without a shell).
 */
export function directCommand(command, repo, { execPath = process.execPath } = {}) {
  const [cmd, run, name, ...rest] = command;
  if (cmd !== 'npm' || run !== 'run' || typeof name !== 'string') return command;
  const script = readJson(path.join(repo, 'package.json'), undefined)?.scripts?.[name];
  if (typeof script !== 'string' || SHELL_CHARS.test(script)) return command;
  const [bin, ...words] = script.trim().split(/\s+/);
  const extra = rest[0] === '--' ? rest.slice(1) : rest;
  if (bin === 'node') return [execPath, ...words, ...extra];
  const file = binOf(repo, bin);
  return file ? [execPath, file, ...words, ...extra] : command;
}

/** The generator's processes and its state file. Every check calls `tick`; `stop` for the shutdown. */
export class Generator {
  constructor({ config, stateFile, switchFile, netStateFile, probe, repo, logs, spawnFn = spawn, kill, isAlive, say = () => {}, progressOf } = {}) {
    Object.assign(this, { config, stateFile, switchFile, probe, repo, logs, spawnFn, kill, isAlive, say });
    this.netStateFile = netStateFile ?? (stateFile ? path.join(path.dirname(stateFile), 'rete.json') : undefined);
    this.progressOf = progressOf ?? ((name, kind) => readProgress(path.resolve(repo, generatorConf(config).cartellaUniversi), name, kind));
  }

  get conf() { return generatorConf(this.config); }
  netKey() { return netKeyOf(this.conf.provider, this.config); }
  netOpts(nowMs) { return { stateFile: this.netStateFile, config: this.config, nowMs, say: this.say }; }
  /** What the queue paid with the API spent this month (T542), from its ledger. */
  apiSpend(nowMs = Date.now()) {
    const dir = path.resolve(this.repo, this.conf.cartellaUniversi);
    return apiSpend(readApiLedger(path.join(dir, '.queue', API_LEDGER)), this.conf, nowMs);
  }
  load() { return readJson(this.stateFile, {}); }
  save(s) { writeJson(this.stateFile, s); }
  isOff() { return Boolean(readJson(this.switchFile, undefined)?.spento); }
  running(s = this.load()) { return Boolean(s.corrente?.pid && this.isAlive(s.corrente.pid)); }

  /** Async check with lightweight network probe before restarting after a network outage (T648, ADR-0331). */
  async tickAsync({ budget = {}, stopping = false, nowMs = Date.now(), probe = this.probe } = {}) {
    if (this.netStateFile && isNetworkDown(this.netKey(), { stateFile: this.netStateFile })) {
      await checkNetwork(this.netKey(), { ...this.netOpts(nowMs), ...(probe ? { probe } : {}) });
    }
    return this.tick({ budget, stopping, nowMs });
  }

  /** A check: settles a generation that ended, stops the one that must stop, starts one if it may. */
  tick({ budget = {}, stopping = false, nowMs = Date.now() } = {}) {
    const s = this.load();
    const conf = this.conf;
    const b = budget[conf.provider] ?? {};
    if (s.corrente && !this.isAlive(s.corrente.pid)) this.ended(s, b, nowMs);
    let net = this.netStateFile ? networkEntry(this.netKey(), { stateFile: this.netStateFile }) : undefined;
    // If a sync caller did not run `checkNetwork` / `tickAsync` and no probe is attached, let the retry run once due.
    if (net?.stato === 'giu' && nowMs >= Date.parse(net.prossimo) && !this.probe) net = { ...net, stato: 'verifica' };
    const d = generatorDecision({
      conf, list: this.config.generazione ?? [], state: { ...s, spento: this.isOff() }, b, stopping,
      running: Boolean(s.corrente), nowMs, progressOf: this.progressOf, api: this.apiSpend(nowMs), net,
    });
    delete s.avanzo; // the forecast of the leftover, before T569
    s.controllo = new Date(nowMs).toISOString();
    if (d.azione === 'ferma') this.halt(s, d.motivo, b, nowMs);
    else if (d.azione === 'avvia') this.start(s, d, b, nowMs);
    s.attesa = d.azione === 'attende' || d.azione === 'ferma' ? d.motivo : undefined;
    this.save(s);
    return d;
  }

  start(s, d, b, nowMs) {
    const u = d.universo;
    const conf = this.conf;
    const args = u.rigenera
      ? fillCommand(conf.comandoRigenera, { universo: u.universo, rigenera: u.rigenera, tetto: d.tetto })
      : fillCommand(withPort(conf.comando, u) ?? ['{invalid}'], { universo: u.universo, ambientazione: u.ambientazione ?? 'medievale', partita: u.partita ?? 'singola', tetto: d.tetto });
    if (args && isGenera(args) && !args.includes('--via')) args.push('--via', conf.via);
    if (!args) { s.universi = { ...s.universi, [entryKey(u)]: { stato: 'errore', motivo: 'comando non valido', t: new Date(nowMs).toISOString(), fino: new Date(nowMs + RETRY_MS).toISOString() } }; return; }
    fs.mkdirSync(this.logs, { recursive: true });
    const stamp = new Date(nowMs).toISOString().replace(/[:.]/g, '-');
    const log = path.join(this.logs, `generatore-${u.universo}-${stamp}.log`);
    const coda = conf.via === 'diretta' ? undefined : this.serveQueue(stamp, nowMs);
    const pid = this.spawnLogged(args, log);
    if (!pid) { if (coda) this.kill(coda); return; }
    s.corrente = { universo: u.universo, ...(u.rigenera ? { rigenera: u.rigenera, chiave: entryKey(u) } : {}), tettoSettimana: u.tettoSettimana ?? 10, tetto: d.tetto, speso0: u.speso, pid, ...(coda ? { coda } : {}), dal: new Date(nowMs).toISOString(), log };
    const netEntry = this.netStateFile ? networkEntry(this.netKey(), { stateFile: this.netStateFile }) : undefined;
    const what = u.rigenera ? `rigenera i ${u.rigenera} di ${u.universo}` : `genera ${u.universo} (${u.ambientazione ?? 'medievale'})`;
    if (!(netEntry?.stato === 'verifica' && !netEntry?.segnalataTornata)) {
      this.say(conf.api ? `generatore: ${what} sui crediti API di Anthropic` : `generatore: ${what} su ${conf.provider}, tetto ${d.tetto} % della settimana (speso finora ${u.speso} %)`);
    }
  }

  /** The process that serves the subscription's queue, if nobody serves it (its heartbeat): the pid of the one started. */
  serveQueue(stamp, nowMs) {
    const dir = path.resolve(this.repo, this.conf.cartellaUniversi);
    const beat = readJson(path.join(dir, '.queue', `servitore-${this.conf.provider}.json`), undefined) ?? readJson(path.join(dir, '.coda', `servitore-${this.conf.provider}.json`), undefined);
    if (beat && nowMs - Date.parse(beat.tempo) < 30_000 && this.isAlive(beat.pid)) return undefined;
    if (!this.conf.coda?.length) return undefined;
    return this.spawnLogged(this.conf.coda, path.join(this.logs, `generatore-coda-${stamp}.log`));
  }

  /**
   * Starts a command detached (it outlives the pipeline, `taskkill /T` ends it) with stdout and stderr in its log. Never through a
   * shell (T425): on Windows a detached `cmd` has no console, so the `npm` → `node` it starts got a new one, visible, and wrote
   * there instead of the log; `npm run <script>` becomes node with the script's own program (`directCommand`).
   */
  spawnLogged(command, log) {
    const [cmd, ...args] = directCommand(command, this.repo);
    const fd = fs.openSync(log, 'w');
    try {
      const child = this.spawnFn(cmd, args, { cwd: this.repo, stdio: ['ignore', fd, fd], windowsHide: true, detached: true, shell: false, env: withoutApiKeys(process.env) });
      child.on?.('error', (e) => fs.appendFileSync(log, `\n${e.message}\n`));
      child.unref?.();
      return child.pid;
    } finally { fs.closeSync(fd); }
  }

  /** A generation that ended by itself: what it says of its universe, and the queue's process goes with it. */
  ended(s, b, nowMs) {
    const run = s.corrente;
    if (run.coda) this.kill(run.coda);
    const logText = readText(run.log);
    const outcome = readOutcome(logText);
    const speso = weekSpent(this.progressOf(run.universo, kindOf(run)), b.resetSettimana);
    const net = generatorNetworkError(logText, outcome);
    if (net) {
      // Network / access failure (T648, ADR-0331): do not mark the universe in error for hours; wait and retry on recovery.
      if (this.netStateFile) recordNetworkDown(this.netKey(), net, this.netOpts(nowMs));
      s.ultimo = { universo: run.universo, ...(run.rigenera ? { rigenera: run.rigenera } : {}), esito: 'rete', motivo: net, fine: new Date(nowMs).toISOString(), speso: round(speso - (run.speso0 ?? 0)) };
      s.corrente = undefined;
      return;
    }
    if (this.netStateFile && (outcome?.esito === 'finito' || outcome?.esito === 'tetto')) {
      confirmNetworkUp(this.netKey(), this.netOpts(nowMs));
    }
    settle(s, run, outcome, { speso, reset: b.resetSettimana, nowMs });
    s.corrente = undefined;
    this.say(`generatore: ${run.universo} ${outcome?.esito ?? 'uscito senza esito'}${outcome?.motivo ? ` (${outcome.motivo})` : ''}, speso ${s.ultimo.speso} % in questa esecuzione`);
  }

  /** Stops the generation now: the step in progress is not written, the ones before stay (ADR-0143). */
  halt(s, motivo, b = {}, nowMs = Date.now()) {
    const run = s.corrente;
    if (!run) return;
    this.kill(run.pid);
    if (run.coda) this.kill(run.coda);
    const speso = weekSpent(this.progressOf(run.universo, kindOf(run)), b.resetSettimana);
    s.ultimo = { universo: run.universo, ...(run.rigenera ? { rigenera: run.rigenera } : {}), esito: 'fermato', motivo, fine: new Date(nowMs).toISOString(), speso: round(speso - (run.speso0 ?? 0)) };
    s.corrente = undefined;
    this.say(`generatore: fermo ${run.universo} (${motivo}), il lavoro fatto resta e riprende da lì`);
  }

  /** For the shutdown of the pipeline. */
  stop(motivo, budget = {}) {
    const s = this.load();
    if (!s.corrente) return;
    this.halt(s, motivo, budget[this.conf.provider]);
    this.save(s);
  }

  /** What `stato` says: on or off, what it generates and what it spent, why it waits, each universe. */
  describe(budget = {}) {
    const s = this.load();
    const conf = this.conf;
    const reset = budget[conf.provider]?.resetSettimana;
    const lines = [`generatore (${conf.provider}${conf.api ? ', crediti API' : ''}): ${!conf.acceso ? 'spento in config.json' : this.isOff() ? 'spento dall’autore (generatore accendi)' : 'acceso'}, fuori dai posti dei task`];
    if (s.corrente && this.running(s)) {
      const speso = weekSpent(this.progressOf(s.corrente.universo, kindOf(s.corrente)), reset);
      lines.push(`  ${s.corrente.rigenera ? `rigenera i ${s.corrente.rigenera} di` : 'genera'} ${s.corrente.universo} dal ${s.corrente.dal} (processo ${s.corrente.pid}), tetto ${s.corrente.tetto} %, speso ${round(speso - (s.corrente.speso0 ?? 0))} % in questa esecuzione, log ${s.corrente.log}`);
    } else if (s.attesa) lines.push(`  fermo: ${s.attesa}`);
    const spend = this.apiSpend();
    if (spend) lines.push(apiLine(spend));
    if (s.ultimo) lines.push(`  ultima: ${s.ultimo.universo}${s.ultimo.rigenera ? ` (rigenera ${s.ultimo.rigenera})` : ''} ${s.ultimo.esito}${s.ultimo.motivo ? ` (${s.ultimo.motivo})` : ''} il ${s.ultimo.fine}, speso ${s.ultimo.speso} %`);
    for (const u of this.config.generazione ?? []) {
      const e = s.universi?.[entryKey(u)];
      const speso = weekSpent(this.progressOf(u.universo, kindOf(u)), reset);
      lines.push(`  ${u.universo}${u.rigenera ? ` (rigenera ${u.rigenera})` : ''}: speso ${speso} di ${u.tettoSettimana ?? 10} % questa settimana${e && isOut(e) ? `, ${e.stato}${e.fino ? ` fino al ${e.fino}` : ''}${e.motivo ? ` (${e.motivo})` : ''}` : ''}`);
    }
    return lines;
  }
}

/** The author's switch (`generatore spegni|accendi`): a file of its own, so it never races with the running pipeline. */
export function setGeneratorSwitch(switchFile, spento, chi) {
  if (spento) writeJson(switchFile, { spento: true, t: new Date().toISOString(), ...(chi ? { chi } : {}) });
  else fs.rmSync(switchFile, { force: true });
}
