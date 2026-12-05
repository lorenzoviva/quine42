// The code graph in the flow (T642, ADR-0325; the trial of T583, ADR-0045): for a few weeks half of the code tasks, chosen at random but
// reproducibly from their id, start with graphify's graph of their worktree (who calls whom, who imports whom), and `consumi.jsonl` says
// which had it; `pipeline.mjs grafo` compares the two groups. Graphify lives outside the project (`grafo.graphify` in config.json); the
// pipeline copies the base's graph into the worktree, updates it offline (`GRAPHIFY_BACKEND=none`) with the code-only `.graphifyignore`
// of T583 (`tools/pipeline/graphifyignore`), and tells the agent in `.pipeline-task.md` how to read and remake it: no hook, skill, MCP
// nor change to `.claude/settings.json`. A task whose graph could not be made starts without it and stays out of the comparison.
//
// No dependency on pipeline.mjs (which imports this): pure functions of the configuration, the backlog block and the consumption rows,
// plus `prepareGraph`, which runs graphify.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { withoutApiKeys } from './generatore.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
/** The code-only ignore file of T583: `docs/`, `lab/`, data and documents stay out of the graph. */
export const GRAPH_IGNORE = path.join(HERE, 'graphifyignore');
export const GRAPH_DIR = 'graphify-out';
const DAY = 86_400_000;

/** The groups of the trial: `con` had the graph, `senza` was drawn without it, `fuori` was drawn with it but did not get it. */
export const GROUPS = ['con', 'senza', 'fuori'];

/** The trial's settings (`grafo` in config.json), or undefined if there is none. */
export function graphConf(config = {}) {
  const g = config.grafo;
  return g && typeof g === 'object' ? { seme: 'T642', minutiMassimi: 10, ...g } : undefined;
}

/** Whether the trial runs at a moment: from `dal` (if said) to the end of the day `fino`. */
export function trialActive(conf, nowMs = Date.now()) {
  if (!conf || conf.spento) return false;
  const from = conf.dal ? Date.parse(conf.dal) : -Infinity;
  const to = conf.fino ? Date.parse(conf.fino) + DAY : Infinity;
  return nowMs >= from && nowMs < to;
}

/**
 * Whether a task of the backlog is a code task: its `- Test:` line asks for tests (not «nessuno…»), and it is not the integration of
 * another task. Documents, questions, studies and plans say «Test: nessuno» or have no such line.
 */
export function isCodeTask(block = '') {
  const title = block.split('\n', 1)[0] ?? '';
  if (/^###\s+T\d+[a-z]?\s+·\s+Integrare\b/i.test(title)) return false;
  const test = /^-\s*Test:\s*(.*)$/m.exec(block)?.[1]?.trim() ?? '';
  return test !== '' && !/^(nessun[oa]?|niente|no)\b/i.test(test) && !/^[—–-]+$/.test(test);
}

/** The draw of a task: `con` or `senza`, half and half, always the same for the same id (and seed). */
export function graphDraw(id, seme = 'T642') {
  const byte = createHash('sha256').update(`${seme}:${id}`).digest()[0];
  return byte & 1 ? 'con' : 'senza';
}

/** What a new run of a task gets: undefined outside the trial (trial over, not a code task), else its draw. */
export function graphChoice(id, block, config = {}, nowMs = Date.now()) {
  const conf = graphConf(config);
  if (!trialActive(conf, nowMs) || !isCodeTask(block)) return undefined;
  return graphDraw(id, conf.seme);
}

const slash = (p) => String(p).replaceAll('\\', '/');

/** The paragraph of `.pipeline-task.md` for a task that has the graph: where it is, how to read it, how to remake it. */
export function graphParagraph(conf = {}) {
  const exe = slash(conf.graphify ?? 'graphify');
  return [
    '# Il grafo del codice',
    '',
    'Questo worktree ha il grafo del codice di graphify (T642, ADR-0325), aggiornato al lancio sul solo codice (`src/`, `server/`, `tools/`, `tests/`, `site/`, i `.lua` del seme; niente `docs/`, `lab/` né dati, per il `.graphifyignore`): `graphify-out/graph.json` (chi chiama chi, chi importa chi, chi usa quale tipo) e il rapporto `graphify-out/GRAPH_REPORT.md` (~50 KB: nodi centrali, comunità, cicli di import; non leggerlo intero). Il comando, dalla cartella del worktree, è `' + exe + ' <comando>`:',
    '- `query "<domanda o parole chiave>"`: il sottografo attorno ai nodi che corrispondono (`--budget N` token, predefinito 2000; `--depth 1-6`);',
    '- `explain "<simbolo>"`: un nodo e i suoi vicini, con file e riga (`--all` tutti);',
    '- `path "<A>" "<B>"`: il cammino più corto fra due simboli;',
    '- `affected "<simbolo>"`: chi dipende da un simbolo (chiamanti, test che lo usano), all\'indietro;',
    '- `god-nodes`: i nodi più collegati.',
    '',
    'Come usarlo: prima della prima ricerca (grep) o lettura di un sorgente per una domanda sul codice, lancia `query`; leggi i file solo per le righe che il grafo o una lettura precedente hanno già individuato; usa `affected` prima di cambiare un simbolo usato altrove, `path` per le relazioni ed `explain` per un concetto. Non vede gli usi delle costanti, i campi dei componenti, i flussi di dati né i programmi XML: per quelli grep e i test.',
    '',
    'Dopo le tue modifiche il grafo non si aggiorna da solo: `GRAPHIFY_BACKEND=none ' + exe + ' update .` lo rifà in 10-90 secondi, offline e senza token, se ti serve. `graphify-out/` e `.graphifyignore` sono ignorati da git: non committarli. Non lanciare `graphify install`, `claude install`, `gemini install` né `hook install` (scrivono in `CLAUDE.md`, `.claude/settings.json` e negli hook di git), né i comandi che chiamano un modello (`label`, l\'aggiornamento semantico).',
    '',
  ].join('\n');
}

/** Runs a program; resolves with its exit code and output, never rejects. */
function runProgram(exe, args, { cwd, env, timeout }) {
  return new Promise((resolve) => {
    execFile(exe, args, { cwd, env, timeout, windowsHide: true, maxBuffer: 16 * 1024 * 1024 }, (err, stdout, stderr) => {
      const output = `${stdout ?? ''}${stderr ?? ''}`;
      resolve({ code: err ? (typeof err.code === 'number' ? err.code : -1) : 0, output: err && !output ? String(err.message) : output });
    });
  });
}

/** The environment of graphify: offline, and without a model key it could be tempted to use. */
export function graphEnv(env = process.env) {
  const keys = /^(GEMINI_API_KEY|GOOGLE_API_KEY|OPENAI_API_KEY|OPENROUTER_API_KEY|TYPESAFE_KEY)$/i;
  return { ...Object.fromEntries(Object.entries(withoutApiKeys(env)).filter(([k]) => !keys.test(k))), GRAPHIFY_BACKEND: 'none' };
}

const RETRY_CODES = new Set(['EPERM', 'EBUSY', 'EACCES']);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RM_OPTS = { recursive: true, force: true, maxRetries: 5, retryDelay: 100 };

/**
 * Copies a folder over another through a temporary one, retrying transient Windows rename locks (`EPERM`/`EBUSY`/`EACCES`).
 * Moves the previous folder aside only after the copy is ready and restores it if the final rename fails; never leaves a temporary
 * folder behind. Resolves with `{ ok: true }` or `{ ok: false, motivo }`; never rejects.
 */
export async function replaceDir(from, to, { rename = fs.renameSync, wait = sleep, retries = 5, delayMs = 150 } = {}) {
  const tmp = `${to}.${process.pid}.nuovo`;
  const old = `${to}.${process.pid}.vecchio`;
  const rm = (p) => { try { fs.rmSync(p, RM_OPTS); } catch { /* best effort */ } };
  const renameRetry = async (src, dst) => {
    let last;
    for (let i = 0; i <= retries; i++) {
      try { rename(src, dst); return; }
      catch (e) {
        last = e;
        if (!RETRY_CODES.has(e?.code) || i === retries) throw e;
        await wait(delayMs * (i + 1));
      }
    }
    throw last;
  };
  let movedOld = false;
  try {
    rm(tmp);
    rm(old);
    fs.cpSync(from, tmp, { recursive: true });
    if (fs.existsSync(to)) {
      await renameRetry(to, old);
      movedOld = true;
    }
    await renameRetry(tmp, to);
    if (movedOld) rm(old);
    return { ok: true };
  } catch (e) {
    if (movedOld && !fs.existsSync(to) && fs.existsSync(old)) {
      try { await renameRetry(old, to); } catch { /* keep old if restoring fails */ }
    }
    rm(tmp);
    const code = e?.code ? `${e.code}: ` : '';
    return { ok: false, motivo: `aggiornamento del grafo del base fallito (${code}${e?.message ?? e})` };
  }
}

/**
 * Makes the graph of a worktree: the ignore file, the base's graph copied in (its cache makes the update a matter of seconds), `graphify
 * update .` offline; with `refreshBase` (a worktree just made from the base), the result goes back to the base for the next one. Resolves
 * with `{ ok: true, secondi, nodi?, motivo? }` or `{ ok: false, motivo }`; never rejects.
 */
export async function prepareGraph(dir, { config = {}, base, refreshBase = false, run = runProgram, env = process.env, nowMs = () => Date.now(), rename, wait, retries, delayMs } = {}) {
  const conf = graphConf(config) ?? {};
  const exe = conf.graphify;
  if (!exe) return { ok: false, motivo: 'grafo.graphify non è detto in config.json' };
  if (!fs.existsSync(exe)) return { ok: false, motivo: `graphify non c'è in ${slash(exe)} (pipeline.mjs grafo installa)` };
  const t0 = nowMs();
  try {
    fs.copyFileSync(GRAPH_IGNORE, path.join(dir, '.graphifyignore'));
    const own = path.join(dir, GRAPH_DIR);
    const shared = base ? path.join(base, GRAPH_DIR) : undefined;
    if (shared && !fs.existsSync(own) && fs.existsSync(path.join(shared, 'graph.json'))) fs.cpSync(shared, own, { recursive: true });
    const r = await run(exe, ['update', '.'], { cwd: dir, env: graphEnv(env), timeout: conf.minutiMassimi * 60_000 });
    if (r.code !== 0 || !fs.existsSync(path.join(own, 'graph.json'))) {
      const last = String(r.output ?? '').trim().split('\n').filter(Boolean).at(-1) ?? '';
      return { ok: false, motivo: `graphify update è uscito con ${r.code}${last ? `: ${last.slice(0, 200)}` : ''}` };
    }
    const nodi = Number(/Rebuilt:\s*(\d+)\s*nodes/i.exec(r.output ?? '')?.[1]) || undefined;
    let baseNota;
    if (refreshBase && shared) {
      const rep = await replaceDir(own, shared, { ...(rename ? { rename } : {}), ...(wait ? { wait } : {}), ...(retries !== undefined ? { retries } : {}), ...(delayMs !== undefined ? { delayMs } : {}) });
      if (!rep.ok) baseNota = rep.motivo;
    }
    return { ok: true, secondi: Math.round((nowMs() - t0) / 1000), ...(nodi ? { nodi } : {}), ...(baseNota ? { motivo: baseNota } : {}) };
  } catch (e) {
    return { ok: false, motivo: `grafo non preparato: ${e.message}` };
  }
}

// --- The comparison --------------------------------------------------------------------------------------------

const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : undefined);
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const ratio = (a, b) => (b > 0 ? a / b : undefined);

/** The measures of a set of tasks, each with its consumption rows in order. */
function measure(tasks) {
  const list = [...tasks.values()];
  const last = (rows) => rows.at(-1);
  const stima = (rows) => num(last(rows).stima) ?? 0;
  const withCost = list.filter((rows) => rows.every((r) => num(r.costoUsd) !== undefined) && stima(rows) > 0);
  const withWeek = list.filter((rows) => rows.every((r) => num(r.prima?.settimana) !== undefined && num(r.dopo?.settimana) !== undefined) && stima(rows) > 0);
  const timed = list.filter((rows) => rows.every((r) => num(r.minuti) !== undefined));
  const outcome = (re) => list.filter((rows) => re.test(String(last(rows).esito ?? ''))).length;
  return {
    task: list.length,
    esecuzioni: sum(list.map((rows) => rows.length)),
    stima: sum(list.map(stima)),
    usdPerPunto: ratio(sum(withCost.flatMap((rows) => rows.map((r) => r.costoUsd))), sum(withCost.map(stima))),
    conCosto: withCost.length,
    settimanaPerPunto: ratio(sum(withWeek.flatMap((rows) => rows.map((r) => r.prima.settimana - r.dopo.settimana))), sum(withWeek.map(stima))),
    minutiPerTask: ratio(sum(timed.flatMap((rows) => rows.map((r) => r.minuti))), timed.length),
    minutiPerPunto: ratio(sum(timed.flatMap((rows) => rows.map((r) => r.minuti))), sum(timed.map(stima))),
    falliti: outcome(/^ESITO:\s*fallito/i),
    inAttesa: outcome(/^ESITO:\s*in attesa/i),
    rifatti: list.filter((rows) => rows.length > 1 || rows.some((r) => (r.daCapo ?? 0) > 0)).length,
  };
}

/**
 * The comparison of the trial from the rows of `consumi.jsonl`: only those with `grafo`; a task counts once, with all its runs (a task
 * redone from scratch adds its cost and is `rifatto`), in the group of its last run. By group, and by group and provider.
 */
export function compareGraph(rows = []) {
  const byTask = new Map();
  for (const r of rows) {
    if (!r || !GROUPS.includes(r.grafo) || !r.task) continue;
    if (!byTask.has(r.task)) byTask.set(r.task, []);
    byTask.get(r.task).push(r);
  }
  const groups = {};
  const providers = {};
  for (const g of GROUPS) {
    const mine = new Map([...byTask].filter(([, rs]) => rs.at(-1).grafo === g));
    groups[g] = measure(mine);
    groups[g].elenco = [...mine.keys()];
    for (const p of new Set([...mine.values()].map((rs) => rs.at(-1).provider))) {
      (providers[p] ??= {})[g] = measure(new Map([...mine].filter(([, rs]) => rs.at(-1).provider === p)));
    }
  }
  const delta = (k) => {
    const a = groups.con[k];
    const b = groups.senza[k];
    return a !== undefined && b !== undefined && b !== 0 ? Math.round(((a - b) / b) * 100) : undefined;
  };
  return { gruppi: groups, provider: providers, differenze: { usdPerPunto: delta('usdPerPunto'), settimanaPerPunto: delta('settimanaPerPunto'), minutiPerPunto: delta('minutiPerPunto') } };
}

const fmt = (x, digits = 2) => (x === undefined ? '—' : x.toFixed(digits).replace('.', ','));
const pct = (d) => (d === undefined ? '—' : `${d > 0 ? '+' : ''}${d} %`);
const line = (name, m) => `${name}: ${m.task} task (${m.esecuzioni} esecuzioni, ${fmt(m.stima, 1)} punti di stima) · ${fmt(m.usdPerPunto)} $/punto (su ${m.conCosto}) · ${fmt(m.settimanaPerPunto)} % di settimana/punto · ${fmt(m.minutiPerTask, 0)} min/task, ${fmt(m.minutiPerPunto, 1)} min/punto · falliti ${m.falliti}, in attesa ${m.inAttesa}, rifatti ${m.rifatti}`;

/** What `pipeline.mjs grafo` prints: the trial's dates and graphify, the two groups, the differences, by provider, the ones left out. */
export function describeGraphComparison(result, config = {}, { nowMs = Date.now(), installed } = {}) {
  const conf = graphConf(config);
  const out = [];
  if (!conf) return ['La prova del grafo non è configurata (`grafo` in tools/pipeline/config.json).'];
  const days = conf.fino ? Math.ceil((Date.parse(conf.fino) + DAY - nowMs) / DAY) : undefined;
  out.push(`La prova del grafo (T642, ADR-0325): ${conf.dal ? `dal ${conf.dal} ` : ''}al ${conf.fino ?? '?'}${trialActive(conf, nowMs) ? ` (in corso${days !== undefined ? `, ${days} giorni alla fine` : ''})` : ' (finita o spenta: nessun task nuovo ha il grafo)'}; graphify ${installed === false ? `MANCA in ${slash(conf.graphify ?? '?')} (pipeline.mjs grafo installa): i task sorteggiati col grafo restano fuori` : `in ${slash(conf.graphify ?? '?')}`}.`);
  const { gruppi: g, provider: p, differenze: d } = result;
  out.push(line('con il grafo', g.con), line('senza', g.senza));
  out.push(`con rispetto a senza: costo per punto ${pct(d.usdPerPunto)} in $, ${pct(d.settimanaPerPunto)} in settimana; tempo per punto ${pct(d.minutiPerPunto)}.`);
  for (const [prov, gs] of Object.entries(p)) {
    if (!gs.con && !gs.senza) continue;
    out.push(`  ${prov}: ${['con', 'senza'].map((k) => (gs[k] ? `${k} ${gs[k].task} task, ${fmt(gs[k].usdPerPunto)} $/punto, ${fmt(gs[k].minutiPerPunto, 1)} min/punto` : `${k} 0 task`)).join(' · ')}`);
  }
  if (g.fuori.task) out.push(`fuori dal confronto (sorteggiati col grafo, ma senza): ${g.fuori.elenco.join(', ')}.`);
  if (g.con.task + g.senza.task < 20) out.push('Meno di 20 task in tutto: differenze del 20-30 % possono venire dal caso (T583).');
  out.push('$ dice il costo che la CLI riporta (Claude); la settimana mescola i task che corrono insieme; i task di Gemini e agy senza costo restano fuori dal $.');
  return out;
}

/** Reads `consumi.jsonl` (a line that is not JSON is skipped). */
export function readConsumption(file) {
  let text = '';
  try { text = fs.readFileSync(file, 'utf8'); } catch { return []; }
  return text.split('\n').filter((l) => l.trim()).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
}
