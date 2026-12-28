// The generator (T88, ADR-0177; outside the places since T569, ADR-0285; repairs since T709, ADR-0375): when it is on and a universe of
// `generazione` in config.json is within its ceilings, the pipeline runs the deferred generation (T207, ADR-0143: `npm run genera`), a
// regeneration (`modelli`, `terreno`, `libreria`, `oggetti`, `testi`), or an allowlisted repair script (`edifici-piccoli`, `taglia-minima`, no AI calls) on it. It runs
// outside the places: it does not count under the ceiling of its CLI (`limiti.provider`), its account (`limiti.conto`) nor in the slots of the
// forecast, takes no place from a task and does not stop for a ready one; there is no condition on what the week would have left at its reset.
// Stopping it keeps the work done (the generation writes only whole valid steps, and resumes from them). The author turns it off with
// `generatore spegni`.
//
// An entry of `generazione` may ask for a regeneration (T411, ADR-0216: `"rigenera": "modelli"|"terreno"|"libreria"|"oggetti"|"testi"|"moneta"`), extra CLI
// options from an allowlist (`"argomenti": ["--tipi", "…"]`, validated), an idempotent update of `world/style.md` (`"righeStile"`), or an
// allowlisted repair script (`"script": "edifici-piccoli"` or `"taglia-minima"`). Each has its own progress (`<nome>.rigenera-<modo>[-<giro>].json` or
// `<nome>.<giro>.json`) and its own place in the state (`<nome>:rigenera-<modo>[-<giro>]`, `<nome>:<giro>`, or `<nome>:script-<id>`). Before
// any entry touches a universe, the generator checks the ADR-0143 gate (never with a world lit) and puts the backup tag
// `prima-della-riparazione-<YYYY-MM-DD>` on HEAD without overwriting an existing one.
//
// Paid with Anthropic's API credits (T542, ADR-0262: `"api": true` in `generatore`): the queue is served with `--api` (the key and the ceiling in
// the `.env`, `QUINE_CODA_TETTO_API`, or `tettoApi` here), the subscription's week and 5-hour window do not hold it back, the ledger next to
// the queue does (`spesa-api-claude.json`): at the ceiling it waits. `stato` says what the API spent this month in any case. On the
// subscription (`api: false`) the 5-hour window still holds it back (`sessioneMinima`, `sessioneArresto`), and a provider stopped or suspended.
//
// No dependency on pipeline.mjs (which imports this): the decisions are pure functions of the budget, the state and the
// universes' progress; `Generator` adds the processes and the state file (`.pipeline/generatore.json`).
import { execFileSync, spawn } from 'node:child_process';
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

/** The modes a regeneration may have (T411, T553, T669, T686, T709): same list as `src/kernel/regenerate.ts`. */
export const REGEN_MODES = ['modelli', 'terreno', 'libreria', 'oggetti', 'testi', 'moneta', 'codice'];
/** The name of a run of its own (`--giro`), same rule as `RUN_NAME_RE` in `tools/generazione/genera.ts`. */
export const RUN_NAME_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;

const csvOf = (itemRe, maxItems) => (v) => {
  if (typeof v !== 'string' || !v) return false;
  const parts = v.split(',');
  return parts.length >= 1 && parts.length <= maxItems && parts.every((p) => itemRe.test(p));
};
const NON_NEG_INT_RE = /^\d{1,5}$/;
const MODEL_ID_RE = /^[a-z0-9][a-z0-9_-]{0,80}$/i;
const SIMPLE_ID_RE = /^[a-z][a-z0-9_-]{0,31}$/i;
const ENV_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}(?:\.[a-z0-9][a-z0-9_-]{0,63})*$/i;
const CLI_MODEL_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const EFFORT_VALUES = new Set(['low', 'medium', 'high', 'xhigh', 'max']);

/**
 * Extra CLI options an entry of `config.json → generazione` may pass via `argomenti` (T709, ADR-0375):
 * allowlist only, every value validated (ids, integers, simple names — never spaces, `;`, paths).
 */
export const EXTRA_FLAGS = {
  '--tipi': csvOf(MODEL_ID_RE, 64),
  '--classi': csvOf(SIMPLE_ID_RE, 32),
  '--generi': csvOf(SIMPLE_ID_RE, 32),
  '--giro': (v) => typeof v === 'string' && RUN_NAME_RE.test(v),
  '--modelli': (v) => typeof v === 'string' && NON_NEG_INT_RE.test(v),
  '--modello': (v) => typeof v === 'string' && CLI_MODEL_RE.test(v),
  '--ambienti': csvOf(ENV_ID_RE, 32),
  '--moduli': csvOf(ENV_ID_RE, 64),
  '--mancanze': csvOf(ENV_ID_RE, 16),
  '--libreria': (v) => typeof v === 'string' && NON_NEG_INT_RE.test(v),
  '--sforzo': (v) => typeof v === 'string' && EFFORT_VALUES.has(v),
};

/**
 * Repair scripts an entry of `config.json → generazione` may launch via `"script"` (T709, ADR-0375; T722, TM6):
 * allowlist only, no AI calls; `{percorso}` becomes the universe folder.
 */
export const REPAIR_SCRIPTS = {
  'edifici-piccoli': ['npx', 'vite-node', 'lab/scripts/edifici-piccoli.ts', '--', '{percorso}', '--ripara'],
  'taglia-minima': ['npx', 'vite-node', 'lab/scripts/taglia-minima.ts', '--', '{percorso}', '--ripara'],
};

/** Validates `argomenti` of an entry: returns `{ args }` or `{ errore }`. */
export function validateArgs(raw) {
  if (raw === undefined) return { args: [] };
  if (!Array.isArray(raw)) return { errore: 'argomenti deve essere una lista di coppie opzione-valore' };
  if (raw.length % 2 !== 0) return { errore: `manca il valore di ${String(raw.at(-1))}` };
  const seen = new Set();
  const args = [];
  for (let i = 0; i < raw.length; i += 2) {
    const flag = raw[i];
    const val = raw[i + 1];
    if (typeof flag !== 'string' || typeof val !== 'string') return { errore: 'argomenti: ogni opzione e valore devono essere testo' };
    if (!Object.prototype.hasOwnProperty.call(EXTRA_FLAGS, flag)) return { errore: `opzione non ammessa: ${flag}` };
    if (seen.has(flag)) return { errore: `opzione ripetuta: ${flag}` };
    if (!EXTRA_FLAGS[flag](val)) return { errore: `valore non ammesso per ${flag}: ${val}` };
    seen.add(flag);
    args.push(flag, val);
  }
  return { args };
}

const STYLE_LINE_RE = /^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9 ()'",.-]{0,80}:\s+\S/;
const CTRL_RE = /[\x00-\x1f\x7f]/;

/** Validates `righeStile` of an entry (lines ensured in `world/style.md` before launching): `{ lines }` or `{ errore }`. */
export function validateStyleLines(raw) {
  if (raw === undefined) return { lines: [] };
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 10) return { errore: 'righeStile deve essere una lista di 1-10 righe' };
  const lines = [];
  for (const item of raw) {
    if (typeof item !== 'string') return { errore: 'righeStile: ogni riga deve essere testo' };
    const line = item.trim();
    if (!line || line.length > 600 || CTRL_RE.test(line) || !STYLE_LINE_RE.test(line)) {
      return { errore: `righeStile: riga non valida (${line.slice(0, 40)})` };
    }
    lines.push(line);
  }
  return { lines };
}

/** Validates an entry's extra options, repair script and style lines: error reason, or undefined when valid. */
export function entryError(u) {
  if (!u || typeof u !== 'object') return 'voce non valida';
  if (u.script !== undefined) {
    if (u.rigenera !== undefined) return 'una voce non può dire insieme script e rigenera';
    if (typeof u.script !== 'string' || !Object.prototype.hasOwnProperty.call(REPAIR_SCRIPTS, u.script)) {
      return `script di riparazione non ammesso: ${String(u.script)} (ammessi: ${Object.keys(REPAIR_SCRIPTS).join(', ')})`;
    }
    if (u.argomenti !== undefined && (!Array.isArray(u.argomenti) || u.argomenti.length > 0)) {
      return 'uno script di riparazione non accetta argomenti in più';
    }
  } else {
    const a = validateArgs(u.argomenti);
    if (a.errore) return a.errore;
  }
  const st = validateStyleLines(u.righeStile);
  if (st.errore) return st.errore;
  return undefined;
}

/** The run name (`--giro`) of an entry or running record, when valid; undefined otherwise. */
export function giroOf(entry) {
  if (!entry || typeof entry !== 'object') return undefined;
  if (typeof entry.giro === 'string' && RUN_NAME_RE.test(entry.giro)) return entry.giro;
  if (Array.isArray(entry.argomenti)) {
    for (let i = 0; i < entry.argomenti.length - 1; i += 2) {
      if (entry.argomenti[i] === '--giro' && typeof entry.argomenti[i + 1] === 'string' && RUN_NAME_RE.test(entry.argomenti[i + 1])) {
        return entry.argomenti[i + 1];
      }
    }
  }
  return undefined;
}

/** The progress's name of a regeneration (`rigenera-<modo>[-<giro>]`) or of a named generation run (`<giro>`); undefined for a plain generation or script. */
export const kindOf = (entry) => {
  if (!entry || entry.script !== undefined) return undefined;
  const g = giroOf(entry);
  if (entry.rigenera) return `rigenera-${entry.rigenera}${g ? `-${g}` : ''}`;
  return g;
};

/** Where an entry of `generazione` stands in the state: `<nome>`, `<nome>:<giro>`, `<nome>:rigenera-<modo>[-<giro>]`, or `<nome>:script-<id>`. */
export const entryKey = (entry) => {
  if (!entry?.universo) return undefined;
  if (entry.script !== undefined) {
    const s = typeof entry.script === 'string' && NAME_RE.test(entry.script) ? entry.script : 'non-ammesso';
    return `${entry.universo}:script-${s}`;
  }
  const kind = kindOf(entry);
  return kind ? `${entry.universo}:${kind}` : entry.universo;
};

const pidAlive = (pid) => {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e?.code === 'EPERM'; }
};

const holderAlive = (file, aliveFn) => {
  const pid = readJson(file, undefined)?.pid;
  return Number.isInteger(pid) && pid > 0 && Boolean(aliveFn(pid));
};

/** Whether a multiplayer world is lit on this universe (ADR-0143: `.running/<nome>.json`, or `.accesi/` before contract 0.4). */
export function isWorldLit(universesDir, name, aliveFn = pidAlive) {
  return holderAlive(path.join(universesDir, '.running', `${name}.json`), aliveFn)
    || holderAlive(path.join(universesDir, '.accesi', `${name}.json`), aliveFn);
}

/** Whether another generation/repair process already holds this universe's lock (ADR-0143). */
export function isGenerating(universesDir, name, aliveFn = pidAlive) {
  return holderAlive(path.join(universesDir, '.generation', `${name}.lock`), aliveFn)
    || holderAlive(path.join(universesDir, '.generazione', `${name}.lock`), aliveFn);
}

/** Backup tag placed on the universe's HEAD before any entry runs (T709): `prima-della-riparazione-YYYY-MM-DD`. */
export const backupTagName = (nowMs = Date.now()) => `prima-della-riparazione-${new Date(nowMs).toISOString().slice(0, 10)}`;

/**
 * Places `tag` on the universe's current HEAD without ever overwriting an existing tag (T709).
 * Returns `'made'`, `'there'`, `'missing'` (no git repo yet), `'none'` (no commits yet), or `{ errore }`.
 */
export function tagBackup(repoDir, tag) {
  if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(tag)) return { errore: `tag non valido: ${tag}` };
  if (!fs.existsSync(path.join(repoDir, '.git'))) return 'missing';
  const run = (args) => execFileSync('git', args, { cwd: repoDir, encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    run(['rev-parse', '--verify', '--quiet', `refs/tags/${tag}`]);
    return 'there';
  } catch { /* tag does not exist yet */ }
  let head;
  try { head = run(['rev-parse', '--verify', '--quiet', 'HEAD']).trim(); } catch { return 'none'; }
  if (!head) return 'none';
  try {
    run(['tag', tag, head]);
    return 'made';
  } catch (e) {
    return { errore: `tag ${tag} non riuscito: ${e?.message ?? String(e)}` };
  }
}

const styleHeading = (line) => line.split(/[:(]/, 1)[0].trim().toLowerCase();

/**
 * Ensures the given lines exist in `world/style.md` of the universe, committing the change once if any heading was missing (T709).
 * Idempotent: if all headings are already present, touches nothing.
 */
export function ensureStyleLines(repoDir, lines) {
  if (!lines?.length) return 'none';
  if (!fs.existsSync(path.join(repoDir, '.git'))) return 'missing';
  const rel = 'world/style.md';
  const file = path.join(repoDir, 'world', 'style.md');
  if (!fs.existsSync(file)) return { errore: `${rel} non esiste nell’universo` };
  try {
    const raw = fs.readFileSync(file, 'utf8');
    const existing = raw.replace(/\r\n/g, '\n').split('\n');
    const present = new Set(existing.map((l) => styleHeading(l)).filter(Boolean));
    const missing = lines.filter((l) => !present.has(styleHeading(l)));
    if (!missing.length) return 'there';
    const out = [...existing];
    const paletteIdx = out.findIndex((l) => /^palette:/i.test(l.trim()));
    const rulesIdx = out.findIndex((l) => /^regole:/i.test(l.trim()));
    if (paletteIdx >= 0) out.splice(paletteIdx + 1, 0, ...missing);
    else if (rulesIdx >= 0) out.splice(rulesIdx, 0, ...missing);
    else {
      while (out.length && out.at(-1) === '') out.pop();
      out.push(...missing);
    }
    const text = out.join('\n').replace(/\n*$/, '\n');
    fs.writeFileSync(file, text, 'utf8');
    const run = (args) => execFileSync('git', args, { cwd: repoDir, encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    run(['add', '--', rel]);
    run(['-c', 'user.name=Kernel', '-c', 'user.email=kernel@rune.local', 'commit', '-q', '-m', 'guida di stile: aggiunte le righe mancanti in world/style.md']);
    return 'made';
  } catch (e) {
    return { errore: `aggiornamento ${rel} non riuscito: ${e?.message ?? String(e)}` };
  }
}

/** Builds the command for an entry of `generazione`, or `{ errore }` if an option, value or script is outside its allowlist (T709). */
export function buildCommand(conf, u, tetto) {
  const err = entryError(u);
  if (err) return { errore: err };
  if (u.script !== undefined) {
    const base = REPAIR_SCRIPTS[u.script];
    const dir = path.isAbsolute(conf.cartellaUniversi)
      ? path.join(conf.cartellaUniversi, u.universo)
      : `${String(conf.cartellaUniversi ?? 'universes').replace(/[\\/]+$/, '')}/${u.universo}`;
    return { args: base.map((a) => (a === '{percorso}' ? dir : a)), script: true };
  }
  const extra = validateArgs(u.argomenti);
  if (extra.errore) return extra;
  const filled = u.rigenera
    ? fillCommand(conf.comandoRigenera, { universo: u.universo, rigenera: u.rigenera, tetto })
    : fillCommand(withPort(conf.comando, u) ?? ['{invalid}'], { universo: u.universo, ambientazione: u.ambientazione ?? 'medievale', partita: u.partita ?? 'singola', tetto });
  if (!filled) return { errore: 'comando non valido' };
  const args = [...filled, ...extra.args];
  if (isGenera(args) && !args.includes('--via')) args.push('--via', conf.via);
  return { args, script: false };
}

const regenPhrase = (mode) => (mode === 'libreria' || mode === 'moneta' ? `rigenera la ${mode} di` : mode === 'codice' ? 'rigenera il codice di' : mode === 'oggetti' ? 'rigenera gli oggetti di' : mode === 'terreno' ? 'rigenera il terreno di' : `rigenera i ${mode} di`);
const entryTag = (u) => {
  if (u?.script !== undefined) return ` (script ${u.script})`;
  const g = giroOf(u);
  if (u?.rigenera) return ` (rigenera ${u.rigenera}${g ? `, giro ${g}` : ''})`;
  return g ? ` (giro ${g})` : '';
};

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

/** What one run spent of the week, from what its universe had spent at the start: when the week turned in between, what it spent of the new one, never less than nothing. */
export const runSpent = (speso, speso0 = 0) => round(speso >= speso0 ? speso - speso0 : speso);

/** Whether a universe is out for now: finished, its ceiling reached this week, an error not old enough to try again. */
export function isOut(entry, nowMs = Date.now()) {
  if (!entry) return false;
  if (entry.stato === 'finito') return true;
  return Boolean(entry.fino) && nowMs < Date.parse(entry.fino);
}

/** The next universe of `generazione` to generate, regenerate or repair, with what it spent this week; undefined if none is left. */
export function nextUniverse(list = [], state = {}, { reset, nowMs = Date.now(), progressOf = () => undefined } = {}) {
  for (const u of list) {
    if (!NAME_RE.test(u.universo ?? '') || (u.ambientazione && !NAME_RE.test(u.ambientazione))) continue;
    if (u.rigenera !== undefined && !REGEN_MODES.includes(u.rigenera)) continue;
    if (isOut(state.universi?.[entryKey(u)], nowMs)) continue;
    if (u.script !== undefined) return { ...u, speso: 0 };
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
  const key = run.chiave ?? entryKey(run) ?? run.universo;
  if (esito === 'finito') universi[key] = { stato: 'finito', t };
  else if (esito === 'tetto' && speso >= (run.tettoSettimana ?? Infinity)) universi[key] = { stato: 'tetto', t, fino: reset ?? new Date(nowMs + 7 * DAY).toISOString() };
  else if (esito === 'errore') universi[key] = { stato: 'errore', t, motivo, fino: new Date(nowMs + RETRY_MS).toISOString() };
  state.ultimo = {
    universo: run.universo,
    ...(run.rigenera ? { rigenera: run.rigenera } : {}),
    ...(run.script ? { script: run.script } : {}),
    ...(run.giro ? { giro: run.giro } : {}),
    esito, ...(motivo ? { motivo } : {}), fine: t, speso: runSpent(speso, run.speso0),
  };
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
 * `npm run <script> [-- args]` or `npx <bin> [args]` as the node process it ends in, without npm/npx nor a shell (T425, T709):
 * a script of plain words that starts with `node` or with a package's command (`vite-node --script tools/…`) becomes
 * `[process.execPath, <its file>, …words, …args]`. Anything else is left as it is (and is then started without a shell).
 */
export function directCommand(command, repo, { execPath = process.execPath } = {}) {
  const [cmd, run, name, ...rest] = command;
  if (cmd === 'npx' && typeof run === 'string') {
    const file = binOf(repo, run);
    return file ? [execPath, file, ...(name !== undefined ? [name] : []), ...rest] : command;
  }
  if (cmd !== 'npm' || run !== 'run' || typeof name !== 'string') return command;
  const script = readJson(path.join(repo, 'package.json'), undefined)?.scripts?.[name];
  if (typeof script !== 'string' || SHELL_CHARS.test(script)) return command;
  const [bin, ...words] = script.trim().split(/\s+/);
  const extra = rest[0] === '--' ? rest.slice(1) : rest;
  if (bin === 'node') return [execPath, ...words, ...extra];
  const file = binOf(repo, bin);
  return file ? [execPath, file, ...words, ...extra] : command;
}

/** Maximum number of JSONL lines retained in `.pipeline/generatore-storia.jsonl` (T814). */
export const MAX_HISTORY_LINES = 2000;
const MAX_STEP_TRIES = 3;
/** The most lines of a log the page may keep open from the one it opened at (T815). */
const MAX_LOG_WINDOW = 2000;
const DEFAULT_PLACES = 25;
const GEN_LOG_NAME_RE = /^generatore-([a-z0-9][a-z0-9_-]*)-(\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z)\.log$/i;
const SAFE_GEN_LOG_RE = /^generatore-[a-z0-9][a-z0-9._-]{0,160}\.log$/i;
const LINE_TIME_RE = /\s+\[(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z)\]\s*$/;
const OUTCOME_STEPS_RE = /^(finito|tetto|interrotto|errore)(?::\s*(.*?))?\s+—\s+(\d+)\s+passi/gm;

const stampToIso = (stamp) => stamp.replace(/^(\d{4}-\d{2}-\d{2}T\d{2})-(\d{2})-(\d{2})-(\d{3}Z)$/, '$1:$2:$3.$4');

/** Classifies a halt/pause reason into a short cause tag for history resumes (`finestra`, `provider`, `spegnimento`, `rete`, `tetto`, `slot`, `altro`). */
export function classifyStopReason(motivo = '') {
  const s = String(motivo ?? '');
  if (/finestra delle 5 ore/i.test(s)) return 'finestra';
  if (/fermo o sospeso/i.test(s)) return 'provider';
  if (/pipeline si spegne|ferma\b|spento dall[’']autore|arresto/i.test(s)) return 'spegnimento';
  if (/\brete\b/i.test(s)) return 'rete';
  if (/crediti API|tetto/i.test(s)) return 'tetto';
  if (/slot/i.test(s)) return 'slot';
  return 'altro';
}

/** Extracts the trailing ISO timestamp `[YYYY-MM-DDTHH:MM:SSZ]` written by `genera.ts` / `servi.ts`, or undefined. */
export function parseLogLineTime(line = '') {
  const m = LINE_TIME_RE.exec(String(line));
  return m ? m[1] : undefined;
}

/**
 * Counts completed steps and finds the last step (and its start timestamp, if stamped) in a generator log. The log says a step when it starts:
 * without an outcome the last one was still in progress, and does not count; `passo … lasciato` is a step not even tried.
 */
export function countLogSteps(text = '') {
  const s = String(text ?? '');
  let outcomeSteps;
  for (const m of s.matchAll(OUTCOME_STEPS_RE)) outcomeSteps = Number(m[3]);
  let passoCount = 0;
  let ultimoPasso;
  let ultimoPassoDal;
  for (const line of s.split(/\r?\n/)) {
    const pm = /^passo\s+(\S+)/.exec(line);
    if (pm && !/^passo\s+\S+\s+lasciato:/.test(line)) {
      passoCount++;
      ultimoPasso = pm[1];
      ultimoPassoDal = parseLogLineTime(line);
    }
  }
  return {
    fatti: outcomeSteps !== undefined ? outcomeSteps : (passoCount > 0 ? passoCount - 1 : undefined),
    passiAvviati: passoCount,
    ...(ultimoPasso ? { ultimoPasso } : {}),
    ...(ultimoPassoDal ? { ultimoPassoDal } : {}),
  };
}

/** Extracts subscription/API rate limits and fatal queue stops from a `generatore-coda-*.log` file. */
export function parseQueueLog(text = '', meta = {}) {
  const limiti = [];
  const byReset = new Map();
  let fermo;
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const t = parseLogLineTime(line);
    const clean = line.replace(LINE_TIME_RE, '').trim();
    const mReq = /^\[servi\]\s+Richiesta\s+\S+:\s+limit\s+\((.+?reset alle\s+(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z))\)/i.exec(clean);
    if (mReq) {
      const reset = mReq[2];
      let item = byReset.get(reset);
      if (!item) {
        item = { ...(meta.id ? { id: meta.id } : {}), ...(meta.voce ? { voce: meta.voce } : {}), ...(meta.universo ? { universo: meta.universo } : {}), reset, messaggio: mReq[1], ...(t ? { t } : {}) };
        byReset.set(reset, item);
        limiti.push(item);
      } else if (t && !item.t) item.t = t;
      continue;
    }
    const mPause = /^\[servi\]\s+Limite raggiunto per\s+(\S+)\.\s+Pausa fino al reset:\s+(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z)\s+\(~(\d+)s\)/i.exec(clean);
    if (mPause) {
      const reset = mPause[2];
      const pausaSecondi = Number(mPause[3]);
      let item = byReset.get(reset);
      if (!item) {
        item = { ...(meta.id ? { id: meta.id } : {}), ...(meta.voce ? { voce: meta.voce } : {}), ...(meta.universo ? { universo: meta.universo } : {}), reset, pausaSecondi, messaggio: `limite abbonamento ${mPause[1]} raggiunto`, ...(t ? { t } : {}) };
        byReset.set(reset, item);
        limiti.push(item);
      } else {
        item.pausaSecondi = pausaSecondi;
        if (t && !item.t) item.t = t;
      }
      continue;
    }
    const mStop = /^\[servi\]\s+Mi fermo:\s+(.+?)\.?$/i.exec(clean);
    if (mStop) {
      fermo = { messaggio: mStop[1], ...(t ? { t } : {}) };
    }
  }
  return { limiti, ...(fermo ? { fermo } : {}) };
}

/** Reads `.pipeline/generatore-storia.jsonl`, skipping broken or non-object lines. Never throws. */
export function readGeneratorHistory(file) {
  if (!file) return [];
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch { return []; }
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const obj = JSON.parse(trimmed);
      if (obj && typeof obj === 'object' && !Array.isArray(obj) && typeof obj.evento === 'string') out.push(obj);
    } catch { /* broken line skipped */ }
  }
  return out;
}

/** Writes the generator history JSONL trimmed to the last `maxLines` lines. Never throws. */
export function writeGeneratorHistory(file, events, maxLines = MAX_HISTORY_LINES) {
  if (!file) return false;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const slice = events.length > maxLines ? events.slice(-maxLines) : events;
    const text = slice.map((e) => JSON.stringify(e)).join('\n') + (slice.length ? '\n' : '');
    const tmp = `${file}.${process.pid}.tmp`;
    try {
      fs.writeFileSync(tmp, text);
      for (let i = 0; ; i++) {
        try { fs.renameSync(tmp, file); return true; } catch (e) {
          if (i >= 4 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e;
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25 * (i + 1));
        }
      }
    } catch {
      try { fs.rmSync(tmp, { force: true }); } catch { /* ignore */ }
      fs.writeFileSync(file, text);
      return true;
    }
  } catch {
    return false;
  }
}

/** Appends one event to `.pipeline/generatore-storia.jsonl` and trims to `maxLines`. Never throws. */
export function appendGeneratorHistory(file, event, maxLines = MAX_HISTORY_LINES) {
  if (!file || !event || typeof event !== 'object') return false;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const line = `${JSON.stringify(event)}\n`;
    fs.appendFileSync(file, line);
    // Keep at most `maxLines` non-empty lines.
    const raw = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l.trim());
    if (raw.length > maxLines) {
      const kept = `${raw.slice(-maxLines).join('\n')}\n`;
      const tmp = `${file}.${process.pid}.tmp`;
      try {
        fs.writeFileSync(tmp, kept);
        fs.renameSync(tmp, file);
      } catch {
        try { fs.rmSync(tmp, { force: true }); } catch { /* ignore */ }
        fs.writeFileSync(file, kept);
      }
    }
    return true;
  } catch {
    return false;
  }
}

/** Classifies a new start of `voce` against prior history events (`prima`, `ripresa`, or `ritentativo` with count). */
export function classifyStart(events, voce) {
  let last;
  let errorCount = 0;
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (e.voce !== voce) continue;
    if (e.evento !== 'fine' && e.evento !== 'fermata') continue;
    if (!last) last = e;
    if (e.evento === 'fine' && e.esito === 'errore') {
      if (last.evento === 'fine' && last.esito === 'errore') errorCount++;
      else break;
    } else {
      break;
    }
  }
  if (!last || (last.evento === 'fine' && last.esito === 'finito')) return { tipo: 'prima' };
  if (last.evento === 'fine' && last.esito === 'errore') {
    return { tipo: 'ritentativo', tentativo: Math.max(1, errorCount), da: 'errore', ...(last.motivo ? { daMotivo: last.motivo } : {}) };
  }
  if (last.evento === 'fine' && last.esito === 'rete') {
    return { tipo: 'ripresa', da: 'rete', ...(last.motivo ? { daMotivo: last.motivo } : {}) };
  }
  if (last.evento === 'fermata') {
    return { tipo: 'ripresa', da: last.da ?? classifyStopReason(last.motivo), ...(last.motivo ? { daMotivo: last.motivo } : {}) };
  }
  if (last.evento === 'fine' && last.esito === 'tetto') {
    return { tipo: 'ripresa', da: 'tetto', ...(last.motivo ? { daMotivo: last.motivo } : {}) };
  }
  if (last.evento === 'fine' && last.esito === 'interrotto') {
    return { tipo: 'ripresa', da: 'spegnimento', ...(last.motivo ? { daMotivo: last.motivo } : {}) };
  }
  return { tipo: 'ripresa', da: 'altro' };
}

/** Parses `generatore:` and `rete (<provider>):` diary lines from `docs/pipeline/orchestrazione.md`. */
function parseDiaryForGenerator(text = '', netKey = 'claude') {
  const starts = [];
  const ends = [];
  const stops = [];
  const sysEvents = [];
  for (const line of String(text ?? '').split(/\r?\n/)) {
    const m = /^-\s+\[([^\]]+)\]\s+(.+)$/.exec(line.trim());
    if (!m) continue;
    const [, t, msg] = m;
    const ms = Date.parse(t);
    if (!Number.isFinite(ms)) continue;
    if (msg.startsWith('generatore:')) {
      const body = msg.slice('generatore:'.length).trim();
      if (/^spento\b/i.test(body)) { sysEvents.push({ t, ms, evento: 'spento' }); continue; }
      if (/^acceso\b/i.test(body)) { sysEvents.push({ t, ms, evento: 'acceso' }); continue; }
      // Halt: `fermo <u_name> (<motivo>), il lavoro fatto resta...`
      const mf = /^fermo\s+([a-z0-9_-]+)\s+\((.+)\),\s+il lavoro fatto resta/i.exec(body);
      if (mf) {
        stops.push({ t, ms, universo: mf[1], motivo: mf[2], da: classifyStopReason(mf[2]) });
        continue;
      }
      // End: `<u_name> <finito|tetto|interrotto|errore|uscito senza esito>[ (<motivo>)], speso <n> % in questa esecuzione`
      const me = /^([a-z0-9_-]+)\s+(finito|tetto|interrotto|errore|uscito senza esito)(?:\s+\((.+)\))?,\s+speso\s+(-?\d+(?:\.\d+)?)\s+%\s+in questa esecuzione/i.exec(body);
      if (me) {
        const rawEsito = me[2].toLowerCase();
        ends.push({
          t, ms, universo: me[1],
          esito: rawEsito === 'uscito senza esito' ? 'errore' : rawEsito,
          motivo: me[3] || (rawEsito === 'uscito senza esito' ? 'uscito senza esito' : undefined),
          speso: Number(me[4]),
        });
        continue;
      }
      // Start: `ripara <u_name> (script <script>)`
      const mScript = /^ripara\s+([a-z0-9_-]+)\s+\(script\s+([a-z0-9_-]+)\)/i.exec(body);
      if (mScript) {
        starts.push({ t, ms, universo: mScript[1], script: mScript[2], voce: `${mScript[1]}:script-${mScript[2]}` });
        continue;
      }
      // Start: `rigenera <i modelli|i testi|il terreno|la libreria|la moneta|gli oggetti> di <u_name>[ (giro <giro>)] ...`
      const mRegen = /^rigenera\s+(?:i\s+(modelli|testi)|il\s+(terreno)|la\s+(libreria|moneta)|gli\s+(oggetti))\s+di\s+([a-z0-9_-]+)(?:\s+\(giro\s+([a-z0-9-]+)\))?/i.exec(body);
      if (mRegen) {
        const mode = (mRegen[1] || mRegen[2] || mRegen[3] || mRegen[4]).toLowerCase();
        const u = mRegen[5];
        const giro = mRegen[6];
        const tettoM = /tetto\s+(\d+(?:\.\d+)?)\s+%/.exec(body);
        const spesoM = /speso finora\s+(\d+(?:\.\d+)?)\s+%/.exec(body);
        starts.push({
          t, ms, universo: u, rigenera: mode, ...(giro ? { giro } : {}),
          voce: `${u}:rigenera-${mode}${giro ? `-${giro}` : ''}`,
          ...(tettoM ? { tetto: Number(tettoM[1]) } : {}),
          ...(spesoM ? { speso0: Number(spesoM[1]) } : {}),
        });
        continue;
      }
      // Start: `genera <u_name> (<theme>)[ (giro <giro>)] ...`
      const mGen = /^genera\s+([a-z0-9_-]+)\s+\([^)]*\)(?:\s+\(giro\s+([a-z0-9-]+)\))?/i.exec(body);
      if (mGen) {
        const u = mGen[1];
        const giro = mGen[2];
        const tettoM = /tetto\s+(\d+(?:\.\d+)?)\s+%/.exec(body);
        const spesoM = /speso finora\s+(\d+(?:\.\d+)?)\s+%/.exec(body);
        starts.push({
          t, ms, universo: u, ...(giro ? { giro } : {}),
          voce: giro ? `${u}:${giro}` : u,
          ...(tettoM ? { tetto: Number(tettoM[1]) } : {}),
          ...(spesoM ? { speso0: Number(spesoM[1]) } : {}),
        });
      }
    } else if (msg.startsWith('rete (')) {
      const md = /^rete\s+\(([^)]+)\):\s+caduta\s+\((.+?)\)(?:\s+—|$)/i.exec(msg);
      if (md && (!netKey || md[1] === netKey)) {
        sysEvents.push({ t, ms, evento: 'rete_caduta', rete: md[1], motivo: md[2] });
        continue;
      }
      const mu = /^rete\s+\(([^)]+)\):\s+tornata\s+\((.+?)\)/i.exec(msg);
      if (mu && (!netKey || mu[1] === netKey)) {
        sysEvents.push({ t, ms, evento: 'rete_tornata', rete: mu[1], dettaglio: mu[2] });
      }
    }
  }
  return { starts, ends, stops, sysEvents };
}

/**
 * Reconstructs historical generator events once from existing `.pipeline/log/generatore-*.log` files and
 * `docs/pipeline/orchestrazione.md` (`generatore:` lines). What is unknown stays empty — never invented (T814).
 */
export function reconstructGeneratorHistory({ logsDir, reportFile, provider = 'claude', maxLines = MAX_HISTORY_LINES, excludeIds } = {}) {
  const diary = parseDiaryForGenerator(reportFile ? readText(reportFile) : '', provider);
  const usedStarts = new Set();
  const usedEnds = new Set();
  const usedStops = new Set();
  const skipIds = new Set(excludeIds ?? []);

  let names = [];
  try { names = fs.readdirSync(logsDir); } catch { names = []; }
  const codaSet = new Set(names.filter((n) => /^generatore-coda-.*\.log$/i.test(n)));

  const logRuns = [];
  for (const name of names) {
    if (name.startsWith('generatore-coda-')) continue;
    const m = GEN_LOG_NAME_RE.exec(name);
    if (!m) continue;
    const universo = m[1];
    const stamp = m[2];
    const id = `${universo}-${stamp}`;
    if (skipIds.has(id)) continue;
    const startIso = stampToIso(stamp);
    const startMs = Date.parse(startIso);
    if (!Number.isFinite(startMs)) continue;
    const full = path.join(logsDir, name);
    let mtimeMs = startMs;
    try { mtimeMs = fs.statSync(full).mtimeMs; } catch { /* ignore */ }
    const text = readText(full);
    const codaName = `generatore-coda-${stamp}.log`;
    const logCoda = codaSet.has(codaName) ? codaName : undefined;
    logRuns.push({ id, universo, stamp, startIso, startMs, mtimeMs, log: name, logCoda, text });
  }
  logRuns.sort((a, b) => a.startMs - b.startMs);

  // The diary's start of each run, within [-5s, +30s] of its log's name.
  for (const r of logRuns) {
    let dStart;
    let bestStartDiff = Infinity;
    for (let k = 0; k < diary.starts.length; k++) {
      if (usedStarts.has(k)) continue;
      const ds = diary.starts[k];
      if (ds.universo !== r.universo) continue;
      const diff = ds.ms - r.startMs;
      if (diff >= -5_000 && diff <= 30_000 && Math.abs(diff) < bestStartDiff) {
        bestStartDiff = Math.abs(diff);
        dStart = { idx: k, ...ds };
      }
    }
    if (dStart) usedStarts.add(dStart.idx);
    r.dStart = dStart;
  }

  const rawEvents = [];
  for (let i = 0; i < logRuns.length; i++) {
    const r = logRuns[i];
    const { dStart } = r;
    const next = logRuns[i + 1];
    const outcome = readOutcome(r.text);
    const stepsInfo = countLogSteps(r.text);
    const netErr = generatorNetworkError(r.text, outcome);
    const codaInfo = r.logCoda ? parseQueueLog(readText(path.join(logsDir, r.logCoda))) : { limiti: [] };

    let voce = dStart?.voce;
    let rigenera = dStart?.rigenera;
    if (!voce) {
      if (/^rigenerazione dei modelli:|^passo rigenera:/m.test(r.text)) {
        rigenera = 'modelli';
        voce = `${r.universo}:rigenera-modelli`;
      } else {
        voce = r.universo;
      }
    }

    rawEvents.push({
      t: r.startIso,
      ms: r.startMs,
      ord: 0,
      evento: 'partenza',
      id: r.id,
      voce,
      universo: r.universo,
      log: r.log,
      ...(r.logCoda ? { logCoda: r.logCoda } : {}),
      ...(rigenera ? { rigenera } : {}),
      ...(dStart?.script ? { script: dStart.script } : {}),
      ...(dStart?.giro ? { giro: dStart.giro } : {}),
      ...(dStart?.tetto !== undefined ? { tetto: dStart.tetto } : {}),
      ...(dStart?.speso0 !== undefined ? { speso0: dStart.speso0 } : {}),
    });

    // The diary's stop (`fermo`) or end line of this run: the generator does one at a time, so it is the first between this start and the next one's
    // (T815: not near the log's last write, which a long step leaves an hour behind, nor the end of the run before, written just after this start).
    const from = dStart?.ms ?? r.startMs;
    const upTo = next ? (next.dStart?.ms ?? next.startMs) : Infinity;
    const mine = (d) => d.universo === r.universo && d.ms > from && d.ms <= upTo;
    let dStop;
    for (let k = 0; k < diary.stops.length; k++) {
      if (usedStops.has(k)) continue;
      const ds = diary.stops[k];
      if (mine(ds)) {
        dStop = { idx: k, ...ds };
        break;
      }
    }
    let dEnd;
    for (let k = 0; k < diary.ends.length; k++) {
      if (usedEnds.has(k)) continue;
      const de = diary.ends[k];
      if (mine(de)) {
        dEnd = { idx: k, ...de };
        break;
      }
    }
    // If both exist, pick whichever came first after startMs.
    if (dStop && dEnd) {
      if (dStop.ms <= dEnd.ms) dEnd = undefined;
      else dStop = undefined;
    }
    // The diary says an end just after the start that came with it: one run ends before the next begins.
    const endOf = (d) => (next && d.ms >= next.startMs ? { t: next.startIso, ms: next.startMs - 0.5 } : { t: d.t, ms: d.ms });
    if (dStop) {
      usedStops.add(dStop.idx);
      rawEvents.push({
        ...endOf(dStop),
        ord: 1,
        evento: 'fermata',
        id: r.id,
        voce,
        universo: r.universo,
        log: r.log,
        ...(r.logCoda ? { logCoda: r.logCoda } : {}),
        motivo: dStop.motivo,
        da: dStop.da,
        ...(stepsInfo.fatti !== undefined ? { passi: stepsInfo.fatti } : {}),
      });
    } else if (dEnd) {
      usedEnds.add(dEnd.idx);
      const esito = netErr ? 'rete' : (outcome?.esito ?? dEnd.esito);
      // Why the queue stopped says nothing of a run that finished.
      const motivo = netErr ?? outcome?.motivo ?? dEnd.motivo ?? (esito === 'finito' ? undefined : codaInfo.fermo?.messaggio);
      rawEvents.push({
        ...endOf(dEnd),
        ord: 1,
        evento: 'fine',
        id: r.id,
        voce,
        universo: r.universo,
        log: r.log,
        ...(r.logCoda ? { logCoda: r.logCoda } : {}),
        esito,
        ...(motivo ? { motivo } : {}),
        ...(stepsInfo.fatti !== undefined ? { passi: stepsInfo.fatti } : {}),
        ...(dEnd.speso >= 0 ? { speso: dEnd.speso } : {}), // under zero the week had turned: not known
      });
    } else {
      const endMs = Math.max(r.startMs, r.mtimeMs);
      const esito = netErr ? 'rete' : outcome?.esito;
      const motivo = netErr ?? outcome?.motivo ?? (!esito ? codaInfo.fermo?.messaggio : undefined);
      rawEvents.push({
        t: new Date(endMs).toISOString(),
        ms: endMs,
        ord: 1,
        evento: 'fine',
        id: r.id,
        voce,
        universo: r.universo,
        log: r.log,
        ...(r.logCoda ? { logCoda: r.logCoda } : {}),
        ...(esito ? { esito } : {}),
        ...(motivo ? { motivo } : {}),
        ...(stepsInfo.fatti !== undefined ? { passi: stepsInfo.fatti } : {}),
      });
    }
  }

  for (const se of diary.sysEvents) {
    rawEvents.push({ ...se, ord: 2 });
  }

  rawEvents.sort((a, b) => (a.ms - b.ms) || (a.ord - b.ord));

  // Replay chronologically to annotate `tipo`, `da`, `daMotivo`, `tentativo` on every `partenza`.
  const finalized = [];
  for (const raw of rawEvents) {
    const { ms: _ms, ord: _ord, ...ev } = raw;
    if (ev.evento === 'partenza') {
      const cls = classifyStart(finalized, ev.voce);
      finalized.push({ ...ev, ...cls, ricostruito: true });
    } else {
      finalized.push({ ...ev, ricostruito: true });
    }
  }
  return finalized.length > maxLines ? finalized.slice(-maxLines) : finalized;
}

/**
 * The history that T814 reconstructed (its stops do not say what they spent, those recorded live do, and nothing says `ricostruito`) gave some
 * runs the end of another, or none: done again once from the same logs and diary (T815). What the reconstruction does not have stays as it was.
 */
function repairReconstructed(events, opts) {
  if (!events.some((e) => e.evento === 'fermata' && e.speso === undefined && !e.ricostruito)) return undefined;
  const again = reconstructGeneratorHistory(opts);
  const before = new Map(events.filter((e) => e.id).map((e) => [`${e.id} ${e.evento}`, e]));
  const ids = new Set(again.map((e) => e.id).filter(Boolean));
  const said = new Set(again.filter((e) => !e.id).map((e) => `${e.t} ${e.evento}`));
  const rebuilt = again.map((e) => {
    const old = before.get(`${e.id} ${e.evento}`);
    return { ...e, ...(e.evento === 'fermata' && old?.speso !== undefined ? { speso: old.speso } : {}), ...(e.evento === 'fine' && old?.riprova ? { riprova: old.riprova } : {}) };
  });
  const kept = events.filter((e) => (e.id ? !ids.has(e.id) : !said.has(`${e.t} ${e.evento}`)))
    .map((e) => (e.evento === 'fermata' && e.speso === undefined ? { ...e, ricostruito: true } : e));
  return [...rebuilt, ...kept].map((e, i) => ({ e, i })).sort((a, b) => (Date.parse(a.e.t) - Date.parse(b.e.t)) || (a.i - b.i)).map(({ e }) => e);
}

/**
 * Returns the generator history, reconstructing it once from logs + diary if `historyFile` does not exist yet.
 * Writes `historyFile` only if reconstructed events are non-empty; never throws if disk is read-only.
 */
export function ensureGeneratorHistory({ historyFile, logsDir, reportFile, provider = 'claude', maxLines = MAX_HISTORY_LINES, excludeIds } = {}) {
  if (historyFile && fs.existsSync(historyFile)) {
    const events = readGeneratorHistory(historyFile);
    const repaired = repairReconstructed(events, { logsDir, reportFile, provider, maxLines, excludeIds });
    if (repaired) writeGeneratorHistory(historyFile, repaired, maxLines);
    return repaired ?? events;
  }
  const events = reconstructGeneratorHistory({ logsDir, reportFile, provider, maxLines, excludeIds });
  if (events.length > 0 && historyFile) writeGeneratorHistory(historyFile, events, maxLines);
  return events;
}

/** Aggregates flat history events into execution rows and system events (both newest first). */
export function aggregateGeneratorRuns(events = [], corrente = undefined, nowMs = Date.now()) {
  const byId = new Map();
  const order = [];
  const systemEvents = [];
  for (const e of events) {
    if (e.evento === 'rete_caduta' || e.evento === 'rete_tornata' || e.evento === 'acceso' || e.evento === 'spento') {
      systemEvents.push(e);
      continue;
    }
    const id = e.id;
    if (!id) continue;
    if (e.evento === 'partenza') {
      const row = {
        id,
        voce: e.voce ?? e.universo,
        universo: e.universo ?? String(e.voce ?? '').split(':')[0],
        inizio: e.t,
        fine: null,
        durataMs: null,
        tipo: e.tipo ?? 'prima',
        da: e.da ?? null,
        daMotivo: e.daMotivo ?? null,
        tentativo: e.tentativo ?? null,
        passi: null,
        speso: null,
        esito: null,
        motivo: null,
        riprova: null,
        log: e.log ?? null,
        logCoda: e.logCoda ?? null,
      };
      byId.set(id, row);
      order.push(row);
    } else if (e.evento === 'fine' || e.evento === 'fermata') {
      let row = byId.get(id);
      if (!row) {
        row = {
          id,
          voce: e.voce ?? e.universo,
          universo: e.universo ?? String(e.voce ?? '').split(':')[0],
          inizio: e.t,
          fine: e.t,
          durataMs: 0,
          tipo: 'prima',
          da: null,
          daMotivo: null,
          tentativo: null,
          passi: null,
          speso: null,
          esito: null,
          motivo: null,
          riprova: null,
          log: e.log ?? null,
          logCoda: e.logCoda ?? null,
        };
        byId.set(id, row);
        order.push(row);
      }
      row.fine = e.t;
      const startMs = Date.parse(row.inizio);
      const endMs = Date.parse(e.t);
      row.durataMs = Number.isFinite(startMs) && Number.isFinite(endMs) ? Math.max(0, endMs - startMs) : null;
      row.esito = e.evento === 'fermata' ? 'fermato' : (e.esito ?? null);
      row.motivo = e.motivo ?? null;
      if (e.passi !== undefined) row.passi = e.passi;
      if (e.speso !== undefined) row.speso = e.speso;
      if (e.riprova) row.riprova = e.riprova;
      if (e.log && !row.log) row.log = e.log;
      if (e.logCoda && !row.logCoda) row.logCoda = e.logCoda;
    }
  }
  if (corrente) {
    const cid = corrente.id ?? (corrente.log ? path.basename(corrente.log).replace(/^generatore-|\.log$/g, '') : undefined);
    if (cid) {
      let row = byId.get(cid);
      if (!row) {
        row = {
          id: cid,
          voce: corrente.chiave ?? entryKey(corrente) ?? corrente.universo,
          universo: corrente.universo,
          inizio: corrente.dal,
          fine: null,
          durataMs: null,
          tipo: 'prima',
          da: null,
          daMotivo: null,
          tentativo: null,
          passi: null,
          speso: null,
          esito: 'in corso',
          motivo: null,
          riprova: null,
          log: corrente.logNome ?? (corrente.log ? path.basename(corrente.log) : null),
          logCoda: corrente.logCoda ?? null,
        };
        byId.set(cid, row);
        order.push(row);
      }
      if (!row.fine) {
        row.esito = 'in corso';
        const sMs = Date.parse(row.inizio);
        row.durataMs = Number.isFinite(sMs) ? Math.max(0, nowMs - sMs) : null;
      }
    }
  }
  return {
    runs: order.slice().reverse(),
    systemEvents: systemEvents.slice().reverse(),
  };
}

/** The generator's processes and its state file. Every check calls `tick`; `stop` for the shutdown. */
export class Generator {
  constructor({ config, stateFile, switchFile, historyFile, reportFile, netStateFile, probe, repo, logs, spawnFn = spawn, kill, isAlive, say = () => {}, progressOf, tagFn = tagBackup, styleFn = ensureStyleLines } = {}) {
    Object.assign(this, { config, stateFile, switchFile, reportFile, probe, repo, logs, spawnFn, kill, isAlive, say, tagFn, styleFn });
    this.netStateFile = netStateFile ?? (stateFile ? path.join(path.dirname(stateFile), 'rete.json') : undefined);
    this.historyFile = historyFile ?? (stateFile ? path.join(path.dirname(stateFile), 'generatore-storia.jsonl') : undefined);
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

  ensureHistory(excludeIds) {
    if (!this.historyFile) return [];
    this._historyEnsured = true;
    return ensureGeneratorHistory({ historyFile: this.historyFile, logsDir: this.logs, reportFile: this.reportFile, provider: this.netKey(), excludeIds });
  }

  recordHistory(event) {
    if (!this.historyFile) return;
    if (!this._historyEnsured && !fs.existsSync(this.historyFile)) this.ensureHistory(event?.id ? [event.id] : undefined);
    appendGeneratorHistory(this.historyFile, event);
  }

  /** Keeps network outage drop/recovery events in `generatore-storia.jsonl` without duplicates. */
  syncNetworkHistory(net, nowMs) {
    if (!this.historyFile) return;
    const key = this.netKey();
    const history = readGeneratorHistory(this.historyFile);
    let lastNet;
    for (let i = history.length - 1; i >= 0; i--) {
      const e = history[i];
      if ((e.evento === 'rete_caduta' || e.evento === 'rete_tornata') && (!e.rete || e.rete === key)) {
        lastNet = e;
        break;
      }
    }
    if (net?.stato === 'giu') {
      if (lastNet?.evento !== 'rete_caduta' || (net.caduta && lastNet.caduta && lastNet.caduta !== net.caduta)) {
        this.recordHistory({
          t: net.caduta ?? new Date(nowMs).toISOString(),
          evento: 'rete_caduta',
          rete: key,
          motivo: net.motivo ?? 'connessione fallita',
          ...(net.caduta ? { caduta: net.caduta } : {}),
        });
      }
    } else if (lastNet?.evento === 'rete_caduta' && (!net || (net.stato === 'verifica' && net.segnalataTornata))) {
      const dropMs = Date.parse(lastNet.caduta ?? lastNet.t);
      const durataMs = Number.isFinite(dropMs) ? Math.max(0, nowMs - dropMs) : undefined;
      this.recordHistory({
        t: new Date(nowMs).toISOString(),
        evento: 'rete_tornata',
        rete: key,
        ...(lastNet.motivo ? { motivo: lastNet.motivo } : {}),
        ...(lastNet.caduta ? { caduta: lastNet.caduta } : {}),
        ...(durataMs !== undefined ? { durataMs } : {}),
      });
    }
  }

  /** Async check with lightweight network probe before restarting after a network outage (T648, ADR-0331). */
  async tickAsync({ budget = {}, stopping = false, nowMs = Date.now(), probe = this.probe } = {}) {
    if (this.netStateFile && isNetworkDown(this.netKey(), { stateFile: this.netStateFile })) {
      const res = await checkNetwork(this.netKey(), { ...this.netOpts(nowMs), ...(probe ? { probe } : {}) });
      if (res?.checked && res.ok) this.syncNetworkHistory(res.entry, nowMs);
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
    this.syncNetworkHistory(net, nowMs);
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
    const key = entryKey(u);
    const fail = (motivo) => {
      const t = new Date(nowMs).toISOString();
      const fino = new Date(nowMs + RETRY_MS).toISOString();
      s.universi = { ...s.universi, [key]: { stato: 'errore', motivo, t, fino } };
      this.recordHistory({
        t,
        evento: 'fine',
        id: `${u.universo}-${t.replace(/[:.]/g, '-')}`,
        voce: key,
        universo: u.universo,
        esito: 'errore',
        motivo,
        passi: 0,
        speso: 0,
        riprova: fino,
      });
      this.say(`generatore: voce ${key} fermata (${motivo})`);
    };
    const built = buildCommand(conf, u, d.tetto);
    if (built.errore) { fail(built.errore); return; }
    // Gate of ADR-0143 (T709): never tag, edit style or launch (not even a repair script) while a world is lit or another run holds the lock.
    const universesDir = path.resolve(this.repo, conf.cartellaUniversi);
    if (isWorldLit(universesDir, u.universo, this.isAlive)) {
      fail(`«${u.universo}» ha un mondo acceso: si ripara solo un universo che nessuno sta giocando`);
      return;
    }
    if (isGenerating(universesDir, u.universo, this.isAlive)) {
      fail(`«${u.universo}» si sta già generando`);
      return;
    }
    // Backup tag before every entry (T709): never overwrites an existing tag of the same day.
    const repoDir = path.join(universesDir, u.universo);
    const tag = backupTagName(nowMs);
    const tagged = this.tagFn(repoDir, tag);
    if (tagged && typeof tagged === 'object' && tagged.errore) { fail(tagged.errore); return; }
    if (u.righeStile?.length) {
      const styled = this.styleFn(repoDir, u.righeStile);
      if (styled && typeof styled === 'object' && styled.errore) { fail(styled.errore); return; }
    }
    // Ensure historical backfill runs BEFORE creating the new log file so the new run is never misread as past.
    const history = this.ensureHistory();
    fs.mkdirSync(this.logs, { recursive: true });
    const stamp = new Date(nowMs).toISOString().replace(/[:.]/g, '-');
    const id = `${u.universo}-${stamp}`;
    const logName = `generatore-${u.universo}-${stamp}.log`;
    const log = path.join(this.logs, logName);
    const logCodaName = `generatore-coda-${stamp}.log`;
    const coda = built.script || conf.via === 'diretta' ? undefined : this.serveQueue(stamp, nowMs);
    const pid = this.spawnLogged(built.args, log);
    if (!pid) { if (coda) this.kill(coda); return; }
    const giro = giroOf(u);
    const prog0 = u.script ? undefined : this.progressOf(u.universo, kindOf(u));
    const passi0 = Array.isArray(prog0?.passi) ? prog0.passi.length : 0;
    const startKind = classifyStart(history, key);
    const dal = new Date(nowMs).toISOString();
    s.corrente = {
      id,
      universo: u.universo,
      ...(u.rigenera ? { rigenera: u.rigenera } : {}),
      ...(u.script ? { script: u.script } : {}),
      ...(giro ? { giro } : {}),
      ...(key !== u.universo ? { chiave: key } : {}),
      tettoSettimana: u.tettoSettimana ?? 10, tetto: d.tetto, speso0: u.speso, passi0, pid,
      ...(coda ? { coda, logCoda: logCodaName } : {}),
      dal, log, logNome: logName,
    };
    this.recordHistory({
      t: dal,
      evento: 'partenza',
      id,
      voce: key,
      universo: u.universo,
      log: logName,
      ...(coda ? { logCoda: logCodaName } : {}),
      ...(u.rigenera ? { rigenera: u.rigenera } : {}),
      ...(u.script ? { script: u.script } : {}),
      ...(giro ? { giro } : {}),
      tetto: d.tetto,
      speso0: u.speso,
      ...startKind,
    });
    const netEntry = this.netStateFile ? networkEntry(this.netKey(), { stateFile: this.netStateFile }) : undefined;
    const what = u.script ? `ripara ${u.universo} (script ${u.script})`
      : u.rigenera ? `${regenPhrase(u.rigenera)} ${u.universo}${giro ? ` (giro ${giro})` : ''}`
      : `genera ${u.universo} (${u.ambientazione ?? 'medievale'})${giro ? ` (giro ${giro})` : ''}`;
    if (!(netEntry?.stato === 'verifica' && !netEntry?.segnalataTornata)) {
      this.say(u.script ? `generatore: ${what}` : conf.api ? `generatore: ${what} sui crediti API di Anthropic` : `generatore: ${what} su ${conf.provider}, tetto ${d.tetto} % della settimana (speso finora ${u.speso} %)`);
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
    const prog = run.script ? undefined : this.progressOf(run.universo, kindOf(run));
    const speso = run.script ? 0 : weekSpent(prog, b.resetSettimana);
    const stepInfo = countLogSteps(logText);
    const passi = stepInfo.fatti ?? (Array.isArray(prog?.passi) && run.passi0 !== undefined ? Math.max(0, prog.passi.length - run.passi0) : 0);
    const key = run.chiave ?? entryKey(run) ?? run.universo;
    const runId = run.id ?? (run.log ? path.basename(run.log).replace(/^generatore-|\.log$/g, '') : `${run.universo}-${new Date(nowMs).toISOString().replace(/[:.]/g, '-')}`);
    const logName = run.logNome ?? (run.log ? path.basename(run.log) : undefined);
    const net = generatorNetworkError(logText, outcome);
    const t = new Date(nowMs).toISOString();
    if (net) {
      // Network / access failure (T648, ADR-0331): do not mark the universe in error for hours; wait and retry on recovery.
      const netRec = this.netStateFile ? recordNetworkDown(this.netKey(), net, this.netOpts(nowMs)) : undefined;
      s.ultimo = {
        universo: run.universo,
        ...(run.rigenera ? { rigenera: run.rigenera } : {}),
        ...(run.script ? { script: run.script } : {}),
        ...(run.giro ? { giro: run.giro } : {}),
        esito: 'rete', motivo: net, fine: t, speso: runSpent(speso, run.speso0),
      };
      this.recordHistory({
        t,
        evento: 'fine',
        id: runId,
        voce: key,
        universo: run.universo,
        ...(logName ? { log: logName } : {}),
        ...(run.logCoda ? { logCoda: run.logCoda } : {}),
        esito: 'rete',
        motivo: net,
        passi,
        speso: s.ultimo.speso,
      });
      if (!netRec || netRec.first) {
        this.recordHistory({
          t: netRec?.caduta ?? t,
          evento: 'rete_caduta',
          rete: this.netKey(),
          motivo: net,
          ...(netRec?.caduta ? { caduta: netRec.caduta } : {}),
        });
      }
      s.corrente = undefined;
      return;
    }
    if (this.netStateFile && (outcome?.esito === 'finito' || outcome?.esito === 'tetto')) {
      const before = networkEntry(this.netKey(), { stateFile: this.netStateFile });
      const confirmed = confirmNetworkUp(this.netKey(), this.netOpts(nowMs));
      if (confirmed && before && !before.segnalataTornata) {
        this.syncNetworkHistory(undefined, nowMs);
      }
    }
    settle(s, run, outcome, { speso, reset: b.resetSettimana, nowMs });
    const esito = outcome?.esito ?? 'errore';
    const motivo = outcome ? outcome.motivo : 'uscito senza esito';
    const riprova = esito === 'errore' ? s.universi?.[key]?.fino : undefined;
    this.recordHistory({
      t,
      evento: 'fine',
      id: runId,
      voce: key,
      universo: run.universo,
      ...(logName ? { log: logName } : {}),
      ...(run.logCoda ? { logCoda: run.logCoda } : {}),
      esito,
      ...(motivo ? { motivo } : {}),
      passi,
      speso: s.ultimo.speso,
      ...(riprova ? { riprova } : {}),
    });
    s.corrente = undefined;
    this.say(`generatore: ${run.universo} ${outcome?.esito ?? 'uscito senza esito'}${outcome?.motivo ? ` (${outcome.motivo})` : ''}, speso ${s.ultimo.speso} % in questa esecuzione`);
  }

  /** Stops the generation now: the step in progress is not written, the ones before stay (ADR-0143). */
  halt(s, motivo, b = {}, nowMs = Date.now()) {
    const run = s.corrente;
    if (!run) return;
    this.kill(run.pid);
    if (run.coda) this.kill(run.coda);
    const prog = run.script ? undefined : this.progressOf(run.universo, kindOf(run));
    const speso = run.script ? 0 : weekSpent(prog, b.resetSettimana);
    const logText = readText(run.log);
    const stepInfo = countLogSteps(logText);
    const passi = Array.isArray(prog?.passi) && run.passi0 !== undefined
      ? Math.max(0, prog.passi.length - run.passi0)
      : (stepInfo.fatti ?? Math.max(0, (stepInfo.passiAvviati ?? 0) - 1));
    const key = run.chiave ?? entryKey(run) ?? run.universo;
    const runId = run.id ?? (run.log ? path.basename(run.log).replace(/^generatore-|\.log$/g, '') : `${run.universo}-${new Date(nowMs).toISOString().replace(/[:.]/g, '-')}`);
    const logName = run.logNome ?? (run.log ? path.basename(run.log) : undefined);
    const t = new Date(nowMs).toISOString();
    s.ultimo = {
      universo: run.universo,
      ...(run.rigenera ? { rigenera: run.rigenera } : {}),
      ...(run.script ? { script: run.script } : {}),
      ...(run.giro ? { giro: run.giro } : {}),
      esito: 'fermato', motivo, fine: t, speso: runSpent(speso, run.speso0),
    };
    this.recordHistory({
      t,
      evento: 'fermata',
      id: runId,
      voce: key,
      universo: run.universo,
      ...(logName ? { log: logName } : {}),
      ...(run.logCoda ? { logCoda: run.logCoda } : {}),
      motivo,
      da: classifyStopReason(motivo),
      passi,
      speso: s.ultimo.speso,
    });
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
      if (s.corrente.script) {
        lines.push(`  ripara ${s.corrente.universo} (script ${s.corrente.script}) dal ${s.corrente.dal} (processo ${s.corrente.pid}), log ${s.corrente.log}`);
      } else {
        const speso = weekSpent(this.progressOf(s.corrente.universo, kindOf(s.corrente)), reset);
        lines.push(`  ${s.corrente.rigenera ? regenPhrase(s.corrente.rigenera) : 'genera'} ${s.corrente.universo}${s.corrente.giro ? ` (giro ${s.corrente.giro})` : ''} dal ${s.corrente.dal} (processo ${s.corrente.pid}), tetto ${s.corrente.tetto} %, speso ${runSpent(speso, s.corrente.speso0)} % in questa esecuzione, log ${s.corrente.log}`);
      }
    } else if (s.attesa) lines.push(`  fermo: ${s.attesa}`);
    const spend = this.apiSpend();
    if (spend) lines.push(apiLine(spend));
    if (s.ultimo) lines.push(`  ultima: ${s.ultimo.universo}${entryTag(s.ultimo)} ${s.ultimo.esito}${s.ultimo.motivo ? ` (${s.ultimo.motivo})` : ''} il ${s.ultimo.fine}, speso ${s.ultimo.speso} %`);
    for (const u of this.config.generazione ?? []) {
      const e = s.universi?.[entryKey(u)];
      const bad = entryError(u);
      const status = e && isOut(e) ? `, ${e.stato}${e.fino ? ` fino al ${e.fino}` : ''}${e.motivo ? ` (${e.motivo})` : ''}` : bad ? `, errore (${bad})` : '';
      if (u.script !== undefined) {
        lines.push(`  ${u.universo}${entryTag(u)}: script di riparazione${status}`);
      } else {
        const speso = weekSpent(this.progressOf(u.universo, kindOf(u)), reset);
        lines.push(`  ${u.universo}${entryTag(u)}: speso ${speso} di ${u.tettoSettimana ?? 10} % questa settimana${status}`);
      }
    }
    return lines;
  }
}

/** The author's switch (`generatore spegni|accendi`): a file of its own, so it never races with the running pipeline. */
export function setGeneratorSwitch(switchFile, spento, chi, { historyFile, nowMs = Date.now() } = {}) {
  if (spento) writeJson(switchFile, { spento: true, t: new Date(nowMs).toISOString(), ...(chi ? { chi } : {}) });
  else fs.rmSync(switchFile, { force: true });
  const hFile = historyFile ?? (switchFile ? path.join(path.dirname(switchFile), 'generatore-storia.jsonl') : undefined);
  if (hFile) {
    appendGeneratorHistory(hFile, {
      t: new Date(nowMs).toISOString(),
      evento: spento ? 'spento' : 'acceso',
      ...(chi ? { chi } : {}),
    });
  }
}

/** Classifies a deferred step id into one of the six generation phases. */
export function stepPhaseOf(stepId = '') {
  const s = String(stepId ?? '');
  if (s === 'genesi') return 'genesi';
  if (s.startsWith('libreria:') || s.startsWith('giro:') || s.startsWith('testi:') || s.startsWith('moneta:')) return 'libreria';
  if (s.startsWith('luogo:')) return 'luoghi';
  if (s.startsWith('modello:') || s.startsWith('rigenera:') || s.startsWith('ambiente:') || s.startsWith('terreno:') || s.startsWith('oggetto:') || s.startsWith('oggetti:') || s.startsWith('rete:')) return 'modelli';
  if (s.startsWith('brano:')) return 'brani';
  if (s.startsWith('interno:')) return 'interni';
  return 'modelli';
}

const PHASE_META = [
  { id: 'genesi', etichetta: 'Genesi' },
  { id: 'libreria', etichetta: 'Libreria' },
  { id: 'luoghi', etichetta: 'Luoghi' },
  { id: 'modelli', etichetta: 'Modelli' },
  { id: 'brani', etichetta: 'Brani' },
  { id: 'interni', etichetta: 'Interni' },
];

/** Extracts the flag value of an entry's `argomenti` (or command), if present. */
function argValue(entry, flag) {
  if (!Array.isArray(entry?.argomenti)) return undefined;
  for (let i = 0; i < entry.argomenti.length - 1; i += 2) {
    if (entry.argomenti[i] === flag) return entry.argomenti[i + 1];
  }
  return undefined;
}

/** Computes phase progress (`Genesi`, `Libreria`, `Luoghi`, `Modelli`, `Brani`, `Interni`) for an active or selected run. */
function buildPhases(progress, entry, activeStepId, logText = '') {
  const counts = { genesi: 0, libreria: 0, luoghi: 0, modelli: 0, brani: 0, interni: 0 };
  for (const id of progress?.passi ?? []) {
    const p = stepPhaseOf(id);
    if (counts[p] !== undefined) counts[p]++;
  }
  const activePhase = activeStepId ? stepPhaseOf(activeStepId) : null;
  const isPlain = !entry?.rigenera && !entry?.script;
  const tipiRaw = argValue(entry, '--tipi');
  const tipiTotal = tipiRaw ? tipiRaw.split(',').filter(Boolean).length : null;
  const regenLogTotal = /rigenerazione dei modelli:\s+(\d+)\s+tipi/i.exec(logText);
  const modelliTotal = tipiTotal ?? (regenLogTotal ? Number(regenLogTotal[1]) : null);
  const placesArg = argValue(entry, '--luoghi');
  const luoghiTotal = isPlain ? (placesArg && Number.isFinite(Number(placesArg)) ? Number(placesArg) : DEFAULT_PLACES) : null;

  return PHASE_META.map(({ id, etichetta }) => {
    const fatti = counts[id];
    let totale = null;
    if (id === 'genesi' && isPlain) totale = 1;
    else if (id === 'luoghi' && luoghiTotal !== null) totale = luoghiTotal;
    else if (id === 'modelli' && modelliTotal !== null) totale = modelliTotal;
    const mancano = totale !== null ? Math.max(0, totale - fatti) : null;
    return { id, etichetta, fatti, totale, mancano, inCorso: activePhase === id };
  }).filter((p) => isPlain || p.fatti > 0 || p.inCorso || (entry?.rigenera === 'modelli' && (p.id === 'modelli' || p.id === 'interni')) || (['libreria', 'testi', 'moneta'].includes(entry?.rigenera) && p.id === 'libreria') || (entry?.rigenera === 'terreno' && p.id === 'modelli') || (entry?.rigenera === 'oggetti' && p.id === 'modelli'));
}

/**
 * Reads the disk queue safely for monitoring (T814): returns ONLY `agente`, `compito`, `ora` — NEVER prompt, system,
 * schema, or any other text. `*.presa.json` files born before `runStartMs` (or when no run is active) are leftovers
 * from killed processes and are excluded.
 */
export function inspectQueue(universesDir, provider, { runStartMs, isAlive = pidAlive, nowMs = Date.now() } = {}) {
  const qDir = fs.existsSync(path.join(universesDir, '.queue'))
    ? path.join(universesDir, '.queue')
    : path.join(universesDir, '.coda');
  const beat = readJson(path.join(qDir, `servitore-${provider}.json`), undefined);
  let servitore = null;
  if (beat && typeof beat === 'object') {
    const ageMs = nowMs - Date.parse(beat.tempo);
    const vivo = Number.isFinite(ageMs) && ageMs < 30_000 && Boolean(isAlive(beat.pid));
    servitore = {
      vivo,
      ...(Number.isInteger(beat.pid) ? { pid: beat.pid } : {}),
      ...(typeof beat.tempo === 'string' ? { battito: beat.tempo } : {}),
      ...(Number.isFinite(ageMs) ? { etaSecondi: Math.max(0, Math.round(ageMs / 1000)) } : {}),
    };
  }
  const inVolo = [];
  const inAttesa = [];
  let names = [];
  try { names = fs.readdirSync(qDir).sort(); } catch { names = []; }
  for (const name of names) {
    const isTaken = name.endsWith('.presa.json');
    const isWait = name.endsWith('.richiesta.json');
    if (!isTaken && !isWait) continue;
    const full = path.join(qDir, name);
    let stat;
    try { stat = fs.statSync(full); } catch { continue; }
    const req = readJson(full, undefined);
    if (!req || typeof req !== 'object') continue;
    if (provider && req.provider && req.provider !== provider) continue;
    const createdMs = typeof req.creata === 'string' && Number.isFinite(Date.parse(req.creata)) ? Date.parse(req.creata) : stat.mtimeMs;
    if (isTaken) {
      // Stale `.presa.json` left by killed processes before the current run do not count.
      if (!Number.isFinite(runStartMs) || createdMs < runStartMs) continue;
    }
    const item = {
      agente: typeof req.agent === 'string' ? req.agent : '',
      compito: typeof req.task === 'string' ? req.task : '',
      ora: typeof req.creata === 'string' ? req.creata : new Date(stat.mtimeMs).toISOString(),
    };
    if (isTaken) inVolo.push(item);
    else inAttesa.push(item);
  }
  return { servitore, inVolo, inAttesa };
}

/** Fast status for the pipeline web tab label (`in corso`, `fermo`, `errore`), without scanning logs or history. */
export function generatorQuickStatus({ config = {}, stateFile, switchFile, netStateFile, repo, isAlive = pidAlive, nowMs = Date.now() } = {}) {
  const conf = generatorConf(config);
  const state = readJson(stateFile, {});
  if (state.corrente?.pid && isAlive(state.corrente.pid)) return 'in corso';
  const netKey = netKeyOf(conf.provider, config);
  const net = netStateFile ? networkEntry(netKey, { stateFile: netStateFile }) : undefined;
  if (net?.stato === 'giu') return 'errore';
  const universesDir = repo ? path.resolve(repo, conf.cartellaUniversi) : undefined;
  const spend = universesDir ? apiSpend(readApiLedger(path.join(universesDir, '.queue', API_LEDGER)), conf, nowMs) : undefined;
  // The API's credits hold the generator back only when it pays with them: on the subscription, credits finished last month are no error (T815).
  if (conf.api && (spend?.illeggibile || spend?.fermo)) return 'errore';
  const list = Array.isArray(config.generazione) ? config.generazione : [];
  for (const u of list) {
    if (entryError(u)) return 'errore';
    const e = state.universi?.[entryKey(u)];
    if (e?.stato === 'errore' && isOut(e, nowMs)) return 'errore';
  }
  return 'fermo';
}

/**
 * Builds the full read-only snapshot for `GET /api/generatore` (T814): live progress, phases, current step, queue
 * (without prompts), open errors/retries/limits/network outage, configured list in serving order, and execution history.
 */
export function buildGeneratorSnapshot({ config = {}, stateFile, switchFile, historyFile, netStateFile, reportFile, repo, logs, budget = {}, isAlive = pidAlive, nowMs = Date.now() } = {}) {
  const conf = generatorConf(config);
  const state = readJson(stateFile, {});
  const switchInfo = readJson(switchFile, undefined);
  const spento = Boolean(switchInfo?.spento);
  const b = budget?.[conf.provider] ?? {};
  const resetSettimana = b.resetSettimana;
  const sessionCounter = (b.contatori ?? []).filter((c) => c.finestra === '5h' && c.reset).sort((x, y) => x.residuo - y.residuo)[0];
  const resetSessione = sessionCounter?.reset ?? null;
  const netKey = netKeyOf(conf.provider, config);
  const net = netStateFile ? networkEntry(netKey, { stateFile: netStateFile }) : undefined;
  const universesDir = repo ? path.resolve(repo, conf.cartellaUniversi) : '';
  const spend = universesDir ? apiSpend(readApiLedger(path.join(universesDir, '.queue', API_LEDGER)), conf, nowMs) : undefined;
  const liveRun = state.corrente?.pid && isAlive(state.corrente.pid) ? state.corrente : null;

  const list = Array.isArray(config.generazione) ? config.generazione : [];
  const progressOf = (name, kind) => (universesDir ? readProgress(universesDir, name, kind) : undefined);

  const liveId = liveRun ? (liveRun.id ?? (liveRun.log ? path.basename(liveRun.log).replace(/^generatore-|\.log$/g, '') : undefined)) : undefined;
  const history = ensureGeneratorHistory({ historyFile, logsDir: logs, reportFile, provider: netKey, excludeIds: liveId ? [liveId] : undefined });
  const { runs, systemEvents } = aggregateGeneratorRuns(history, liveRun ?? undefined, nowMs);

  // Configured entries in serving order + open errors / step tries.
  const vociInErrore = [];
  const passiFalliti = [];
  const passiLasciati = [];
  const seenKeys = new Set();
  const lista = list.map((u, indice) => {
    const voce = entryKey(u) ?? u.universo;
    seenKeys.add(voce);
    const bad = entryError(u);
    const st = state.universi?.[voce];
    const prog = u.script !== undefined ? undefined : progressOf(u.universo, kindOf(u));
    const speso = u.script !== undefined ? 0 : weekSpent(prog, resetSettimana);
    const tettoSettimana = u.script !== undefined ? null : (u.tettoSettimana ?? 10);
    const passiFatti = Array.isArray(prog?.passi) ? prog.passi.length : 0;
    let falliti = 0;
    let lasciati = 0;
    const doneSet = new Set(prog?.passi ?? []);
    for (const [passo, n] of Object.entries(prog?.tries ?? {})) {
      if (!Number.isInteger(n) || n <= 0 || doneSet.has(passo)) continue;
      if (n >= MAX_STEP_TRIES) {
        lasciati++;
        passiLasciati.push({ voce, universo: u.universo, passo, tentativi: n, maxTentativi: MAX_STEP_TRIES });
      } else {
        falliti++;
        passiFalliti.push({ voce, universo: u.universo, passo, tentativi: n, maxTentativi: MAX_STEP_TRIES });
      }
    }
    const isRunningThis = Boolean(liveRun && (liveRun.chiave ?? entryKey(liveRun) ?? liveRun.universo) === voce);
    let statoVoce = 'in attesa';
    let motivo = null;
    let fino = null;
    if (isRunningThis) {
      statoVoce = 'in corso';
    } else if (bad) {
      statoVoce = 'errore';
      motivo = bad;
      vociInErrore.push({ voce, universo: u.universo, motivo: bad, t: st?.t ?? null, riprova: st?.fino ?? null });
    } else if (st?.stato === 'finito') {
      statoVoce = 'finito';
    } else if (st?.stato === 'errore' && isOut(st, nowMs)) {
      statoVoce = 'errore';
      motivo = st.motivo ?? 'errore';
      fino = st.fino ?? null;
      vociInErrore.push({ voce, universo: u.universo, motivo, t: st.t ?? null, riprova: fino });
    } else if ((st?.stato === 'tetto' && isOut(st, nowMs)) || (tettoSettimana !== null && !conf.api && speso >= tettoSettimana)) {
      statoVoce = 'tetto';
      fino = st?.fino ?? resetSettimana ?? null;
    }
    return {
      indice: indice + 1,
      voce,
      universo: u.universo,
      tipo: u.script !== undefined ? 'script' : u.rigenera ? 'rigenera' : 'genera',
      ...(u.ambientazione ? { ambientazione: u.ambientazione } : {}),
      ...(u.rigenera ? { rigenera: u.rigenera } : {}),
      ...(u.script ? { script: u.script } : {}),
      ...(giroOf(u) ? { giro: giroOf(u) } : {}),
      ...(Array.isArray(u.argomenti) && u.argomenti.length ? { argomenti: u.argomenti } : {}),
      stato: statoVoce,
      motivo,
      fino,
      speso,
      tettoSettimana,
      passiFatti,
      passiFalliti: falliti,
      passiLasciati: lasciati,
    };
  });

  // Also include active errors in state.universi for entries no longer in config.generazione (if still open).
  for (const [voce, st] of Object.entries(state.universi ?? {})) {
    if (seenKeys.has(voce)) continue;
    if (st?.stato === 'errore' && isOut(st, nowMs)) {
      vociInErrore.push({ voce, universo: voce.split(':')[0], motivo: st.motivo ?? 'errore', t: st.t ?? null, riprova: st.fino ?? null });
    }
  }

  // Current run details (phases, current step, queue).
  const runStartMs = liveRun?.dal ? Date.parse(liveRun.dal) : undefined;
  const coda = universesDir ? inspectQueue(universesDir, conf.provider, { runStartMs, isAlive, nowMs }) : { servitore: null, inVolo: [], inAttesa: [] };

  let liveDetail = null;
  if (liveRun) {
    const voce = liveRun.chiave ?? entryKey(liveRun) ?? liveRun.universo;
    const matchedEntry = list.find((u) => entryKey(u) === voce) ?? liveRun;
    const prog = liveRun.script ? undefined : progressOf(liveRun.universo, kindOf(liveRun));
    const logPath = liveRun.log && fs.existsSync(liveRun.log)
      ? liveRun.log
      : (logs && liveRun.logNome ? path.join(logs, path.basename(liveRun.logNome)) : undefined);
    const logText = logPath ? readText(logPath) : '';
    const stepsInfo = countLogSteps(logText);
    const doneSet = new Set(prog?.passi ?? []);
    const activeStepId = stepsInfo.ultimoPasso && !doneSet.has(stepsInfo.ultimoPasso) ? stepsInfo.ultimoPasso : (stepsInfo.ultimoPasso ?? null);
    const falliti = activeStepId && !doneSet.has(activeStepId) ? Number(prog?.tries?.[activeStepId]) || 0 : 0;
    const passoCorrente = activeStepId ? { id: activeStepId, dal: stepsInfo.ultimoPassoDal ?? null, ...(falliti ? { tentativo: falliti + 1, maxTentativi: MAX_STEP_TRIES } : {}) } : null;
    const spesoSettimana = liveRun.script ? 0 : weekSpent(prog, resetSettimana);
    const spesoEsecuzione = runSpent(spesoSettimana, liveRun.speso0);
    liveDetail = {
      id: liveRun.id ?? (logPath ? path.basename(logPath).replace(/^generatore-|\.log$/g, '') : voce),
      voce,
      universo: liveRun.universo,
      ...(liveRun.rigenera ? { rigenera: liveRun.rigenera } : {}),
      ...(liveRun.script ? { script: liveRun.script } : {}),
      ...(liveRun.giro ? { giro: liveRun.giro } : {}),
      pid: liveRun.pid,
      dal: liveRun.dal,
      durataMs: Number.isFinite(runStartMs) ? Math.max(0, nowMs - runStartMs) : null,
      log: liveRun.logNome ?? (liveRun.log ? path.basename(liveRun.log) : null),
      logCoda: liveRun.logCoda ?? null,
      tetto: liveRun.tetto ?? null,
      tettoSettimana: liveRun.tettoSettimana ?? null,
      spesoSettimana,
      spesoEsecuzione,
      passiFatti: Array.isArray(prog?.passi) ? prog.passi.length : (stepsInfo.fatti ?? 0),
      passiEsecuzione: Array.isArray(prog?.passi) && Number.isInteger(liveRun.passi0) ? Math.max(0, prog.passi.length - liveRun.passi0) : (stepsInfo.fatti ?? 0),
      passoCorrente,
      fasi: buildPhases(prog, matchedEntry, activeStepId, logText),
    };
  }

  // Collect recent rate limits from current and last few queue logs.
  const limiti = [];
  const limitSeen = new Set();
  const recentForLimits = runs.slice(0, 10);
  for (const r of recentForLimits) {
    if (!r.logCoda || !logs) continue;
    const base = path.basename(r.logCoda);
    if (!SAFE_GEN_LOG_RE.test(base)) continue;
    const qText = readText(path.join(logs, base));
    if (!qText) continue;
    const parsed = parseQueueLog(qText, { id: r.id, voce: r.voce, universo: r.universo });
    for (const lim of parsed.limiti) {
      const k = lim.reset; // the subscription has one window: the runs that met the same limit say it once
      if (limitSeen.has(k)) continue;
      limitSeen.add(k);
      const resetMs = Date.parse(lim.reset);
      const attiva = Number.isFinite(resetMs) && resetMs > nowMs;
      // Show active limits, limits of the running job, or limits from the last 48h.
      if (attiva || r.esito === 'in corso' || (Number.isFinite(resetMs) && nowMs - resetMs < 48 * 3_600_000)) {
        limiti.push({ ...lim, attiva });
      }
    }
  }
  if (conf.api && spend?.fermo) {
    limiti.unshift({
      id: null,
      voce: null,
      universo: null,
      t: spend.fermo.t ?? null,
      reset: null,
      pausaSecondi: null,
      attiva: true,
      messaggio: spend.fermo.motivo,
    });
  }

  // Determine stop reason and next expected restart when not running.
  const decision = generatorDecision({
    conf,
    list,
    state: { ...state, spento },
    b,
    stopping: false,
    running: Boolean(liveRun),
    nowMs,
    progressOf: conf.api ? () => undefined : progressOf,
    api: spend,
    net,
  });
  const attesa = liveRun ? null : (state.attesa ?? (decision.azione === 'attende' ? decision.motivo : null));
  let riparte = null;
  let riparteMotivo = null;
  if (!liveRun && conf.acceso && !spento) {
    if (net?.stato === 'giu' && net.prossimo) {
      riparte = net.prossimo;
      riparteMotivo = 'prossimo controllo rete';
    } else if (!conf.api && b.fermoFino && Date.parse(b.fermoFino) > nowMs) {
      riparte = b.fermoFino;
      riparteMotivo = `ripresa ${conf.provider}`;
    } else if (!conf.api && typeof b.sospeso === 'string' && Number.isFinite(Date.parse(b.sospeso)) && Date.parse(b.sospeso) > nowMs) {
      riparte = b.sospeso;
      riparteMotivo = `fine sospensione ${conf.provider}`;
    } else if (!conf.api && (b.sessione ?? b.residuo ?? 100) < conf.sessioneMinima && resetSessione) {
      riparte = resetSessione;
      riparteMotivo = 'reset finestra 5 ore';
    } else if (attesa === 'nessun universo da generare' || decision.motivo === 'nessun universo da generare') {
      let bestMs = Infinity;
      for (const item of lista) {
        if ((item.stato === 'errore' || item.stato === 'tetto') && item.fino) {
          const ms = Date.parse(item.fino);
          if (Number.isFinite(ms) && ms > nowMs && ms < bestMs) {
            bestMs = ms;
            riparte = item.fino;
            riparteMotivo = item.stato === 'errore' ? `ritentativo ${item.voce}` : 'reset settimana';
          }
        }
      }
    }
  }

  const hasError = !liveRun && (vociInErrore.length > 0 || net?.stato === 'giu' || Boolean(conf.api && (spend?.illeggibile || spend?.fermo)));
  const stato = liveRun ? 'in corso' : hasError ? 'errore' : 'fermo';

  const universeSet = new Set();
  for (const item of lista) if (item.universo) universeSet.add(item.universo);
  for (const r of runs) if (r.universo) universeSet.add(r.universo);

  const logsRoot = logs ? path.resolve(logs) : null;
  const storia = runs.map((r) => ({
    ...r,
    // The run in progress says its steps and its week as they come, not only at its end.
    ...(r.esito === 'in corso' && liveDetail ? { passi: r.passi ?? liveDetail.passiEsecuzione, speso: r.speso ?? liveDetail.spesoEsecuzione } : {}),
    haLog: Boolean(logsRoot && ((r.log && fs.existsSync(path.join(logsRoot, path.basename(r.log)))) || (r.logCoda && fs.existsSync(path.join(logsRoot, path.basename(r.logCoda)))))),
  }));

  return {
    adesso: new Date(nowMs).toISOString(),
    stato,
    acceso: conf.acceso && !spento,
    spento,
    spentoInConfig: !conf.acceso,
    provider: conf.provider,
    api: conf.api,
    via: conf.via,
    controllo: state.controllo ?? null,
    adessoDettaglio: {
      inCorso: Boolean(liveRun),
      corrente: liveDetail,
      coda,
      spesaApi: conf.api ? spend ?? null : null,
      attesa,
      riparte,
      riparteMotivo,
      budget: {
        sessione: b.sessione ?? null,
        residuo: b.residuo ?? null,
        sessioneMinima: conf.sessioneMinima,
        sessioneArresto: conf.sessioneArresto,
        resetSessione,
        resetSettimana: resetSettimana ?? null,
        fermoFino: b.fermoFino ?? null,
        sospeso: b.sospeso ?? null,
      },
    },
    problemi: {
      vociInErrore,
      passiFalliti,
      passiLasciati,
      limiti,
      rete: net?.stato === 'giu' ? {
        chiave: netKey,
        stato: net.stato,
        caduta: net.caduta ?? null,
        motivo: net.motivo ?? 'connessione fallita',
        tentativi: net.tentativi ?? 1,
        prossimo: net.prossimo ?? null,
      } : null,
    },
    lista,
    storia,
    eventiSistema: systemEvents.slice(0, 40),
    universi: [...universeSet].sort(),
  };
}

/**
 * Reads the last lines of the two logs for an execution id looked up strictly in the generator history (or running
 * state) — never from a client-supplied file path (T814). Returns null when the id is not in history.
 */
export function readGeneratorRunLogs(id, { historyFile, stateFile, logsDir, reportFile, provider = 'claude', maxLines = 200, from } = {}) {
  const cleanId = String(id ?? '').trim();
  if (!cleanId || !logsDir) return null;
  const state = stateFile ? readJson(stateFile, {}) : {};
  const history = ensureGeneratorHistory({ historyFile, logsDir, reportFile, provider });
  const { runs } = aggregateGeneratorRuns(history, state.corrente);
  const run = runs.find((r) => r.id === cleanId);
  if (!run) return null;

  const limit = Math.max(1, Math.min(500, Math.floor(Number(maxLines) || 200)));
  const root = path.resolve(logsDir);
  const readSafe = (name, first) => {
    if (!name || typeof name !== 'string') return null;
    const base = path.basename(name);
    if (!SAFE_GEN_LOG_RE.test(base)) return null;
    const full = path.resolve(root, base);
    if (!full.startsWith(root + path.sep)) return null;
    if (!fs.existsSync(full)) return null;
    const all = readText(full).replace(/\r\n/g, '\n').split('\n');
    if (all.length && all.at(-1) === '') all.pop();
    // From the line the page already shows first (T815), as long as what grew after it stays within a bound; else the last ones.
    const dalla = Number.isInteger(first) && first >= 0 && first < all.length && all.length - first <= MAX_LOG_WINDOW ? first : Math.max(0, all.length - limit);
    return {
      nome: base,
      totaleRighe: all.length,
      dalla,
      righe: all.slice(dalla),
    };
  };

  return {
    id: run.id,
    voce: run.voce,
    universo: run.universo,
    log: readSafe(run.log, from?.log),
    logCoda: readSafe(run.logCoda, from?.logCoda),
  };
}
