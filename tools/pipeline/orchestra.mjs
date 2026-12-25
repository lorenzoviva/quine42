// The orchestrator's environment (ADR-0079): one process runs the pipeline (`esegui`, always on) and the conversation
// with the orchestrating agent, a turn at a time through its CLI (`claude -p --resume`, `agy -p --conversation`). The
// author chats from the terminal; the pipeline's events go into a queue on disk and reach the orchestrator between
// turns. A conversation is an epoch: the process starts a new one at `rotazione` of the context window, when the orchestrator's
// provider runs out of credits (on the next provider of `orchestra.ordine`), or when the author asks (`/agente`). A new
// epoch starts from what is on disk: the «quadro» the orchestrator keeps (docs/pipeline/quadro.md), the index of the
// tasks, the events not yet delivered, the last messages of the chat. Nothing the orchestrator had only in its head
// is needed, and nothing the pipeline said is lost.
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import readline from 'node:readline';
import { withoutApiKeys } from './generatore.mjs';
import {
  alive, bus, BUDGET, cancelRestart, canOrchestrate, cliSaid, CONFIG, describeMode, ensureBins, execute, killTree, loadBudget, modeOf, now, orchestratorEffort, parseRestartArgs, pathsOf, PROCESS, readJson,
  readOutput, refreshConfig, REPO, requestRestart, requestStop, resumeProvider, say, setOrchestrator, SHUTDOWN, shutdownRecord, shutdownSummary, STATE_DIR, STOP, suspendProvider,
  updateConfig, usageLimit, withEffort, writeJson,
} from './pipeline.mjs';
import { checkNetwork, confirmNetworkUp, isNetworkDown, netKeyOf, networkError, recordNetworkDown } from './rete.mjs';

const DIR = path.join(STATE_DIR, 'orchestra');
const STATE = path.join(DIR, 'stato.json');
const EVENTS = path.join(DIR, 'eventi.jsonl');
const CHAT = path.join(DIR, 'chat.jsonl');
const INBOX = path.join(DIR, 'coda.json');
const START = path.join(DIR, 'avvio.md');
const LONG = path.join(DIR, 'messaggio.md');
const QUADRO = path.join(REPO, 'docs', 'pipeline', 'quadro.md');
const RUNS = path.join(STATE_DIR, 'esecuzioni.json');
/** The orchestrator's settings as config.json says them now (ADR-0408: it is reread at every turn), over their defaults. */
const settings = () => ({ ordine: ['claude', 'argon', 'gemini'], finestra: { claude: 200_000, fable: 200_000, argon: 1_000_000, gemini: 1_000_000 }, rotazione: 0.35, soglia: CONFIG.sogliaUnSolo, chat: 20, porta: 4242, ...CONFIG.orchestra });

const inboxFile = (stateDir = STATE_DIR) => path.join(stateDir, 'orchestra', 'coda.json');

/** Reads the shared queue of author messages waiting for the orchestrator (terminal and web UI). */
export function readInbox(stateDir = STATE_DIR) {
  const list = readJson(inboxFile(stateDir), []);
  return Array.isArray(list) ? list : [];
}

/** Puts a message or command (`/epoca`, `/agente <provider>`) into the shared orchestrator queue and wakes it. */
export function enqueueMessage(testo, stateDir = STATE_DIR) {
  const text = String(testo ?? '').trim();
  if (!text) return undefined;
  const file = inboxFile(stateDir);
  const list = readInbox(stateDir);
  const item = { id: randomUUID(), t: now(), testo: text };
  list.push(item);
  writeJson(file, list);
  bus.emit('messaggio', item);
  return item;
}

/** Removes delivered messages from the shared queue by id. */
export function dequeueMessages(ids, stateDir = STATE_DIR) {
  const remove = new Set(ids);
  const next = readInbox(stateDir).filter((m) => !remove.has(m.id));
  writeJson(inboxFile(stateDir), next);
  return next;
}

const rel = (p) => path.relative(REPO, p).split(path.sep).join('/');
const lines = (file) => { try { return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const append = (file, v) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.appendFileSync(file, JSON.stringify(v) + '\n'); };

// --- Pure parts (tested) -------------------------------------------------------------------------------------------

/**
 * Lines of the diary that need the orchestrator (only outcomes, limits, stop/conflicts, boundary warnings from `integra`
 * (ADR-0414), in manual mode the launch question and a launch refused when it was to start, T641, and a task integrated
 * that asks for a restart, ADR-0408; routine events do not).
 */
export const wakes = (line) =>
  /ESITO\b|\bchiede il riavvio\b|\bsegnalazione confine\b|\bfallito\b|\bin attesa\b|\bconflitti\b|\blimite di\b|\berrore\b|\bdecidi il lancio\b|\brifiutato al lancio\b/i.test(line) &&
  !/tutti fermi per i limiti/i.test(line) &&
  !/\brete\s*\([^)]+\):\s*(?:caduta|tornata)\b/i.test(line);

/**
 * How full the orchestrator's context is after a turn, in tokens: Claude gives each model call of the turn
 * (`iterations`), the last one is the whole context; Anthropic usage reports input_tokens excluding cache;
 * Gemini/agy reports input_tokens (promptTokenCount) already including cache_read_tokens: adding it doubles the cache.
 */
export function contextOf(json) {
  const it = Array.isArray(json?.iterations) ? json.iterations.at(-1) : undefined;
  const u = it ?? json?.usage ?? {};
  const hasAnthropicCache = u.cache_read_input_tokens !== undefined || u.cache_creation_input_tokens !== undefined;
  let input = 0;
  if (hasAnthropicCache) {
    input = (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
  } else if (u.cache_read_tokens !== undefined) {
    const raw = u.input_tokens ?? u.prompt_tokens ?? 0;
    input = raw >= u.cache_read_tokens ? raw : raw + u.cache_read_tokens;
  } else {
    input = u.input_tokens ?? u.prompt_tokens ?? 0;
  }
  if (it) return input + (u.output_tokens ?? 0);
  const calls = Math.max(1, json?.num_turns ?? 1);
  return Math.round(input / calls);
}

const EPOCHS_KEPT = 30;

/** Opens epoch `s.epoca` in the state's list of epochs (`traccia orchestratore`, T86): provider, start, why. */
export function openEpoch(s, at = now()) {
  const list = (s.epoche ?? []).filter((e) => e.epoca !== s.epoca);
  list.push({ epoca: s.epoca, provider: s.provider, dal: at, motivo: s.motivo, turni: 0, token: 0 });
  s.epoche = list.slice(-EPOCHS_KEPT);
  return s;
}

/**
 * Adds a turn to the current epoch: its conversation, the cost Claude reports (`total_cost_usd`) and the tokens of the
 * turn (Anthropic's input excludes the cache, agy's includes it).
 */
export function noteTurn(s, json, session) {
  if (!s.epoche?.some((e) => e.epoca === s.epoca)) openEpoch(s);
  const e = s.epoche.find((x) => x.epoca === s.epoca);
  const u = json?.usage ?? {};
  const cache = u.cache_read_input_tokens ?? u.cache_read_tokens ?? 0;
  const input = u.cache_read_input_tokens !== undefined || u.cache_creation_input_tokens !== undefined
    ? (u.input_tokens ?? 0) + cache + (u.cache_creation_input_tokens ?? 0)
    : Math.max(u.input_tokens ?? u.prompt_tokens ?? 0, cache);
  e.sessione = session ?? e.sessione;
  e.turni = (e.turni ?? 0) + 1;
  e.token = (e.token ?? 0) + input + (u.output_tokens ?? 0);
  if (typeof json?.total_cost_usd === 'number') e.costoUsd = Math.round(((e.costoUsd ?? 0) + json.total_cost_usd) * 10_000) / 10_000;
  return s;
}

/** Whether the orchestrator should run a turn: only for author messages or decision-asking events. */
export function shouldRunTurn(messages = [], events = []) {
  return messages.length > 0 || events.some((e) => Boolean(e.sveglia));
}

/** The provider the orchestrator should run on: the first of `order` that may orchestrate, is not stopped and is above the threshold. */
export function pickOrchestrator(order, budget, threshold, at = new Date()) {
  const usable = (p) => {
    const b = budget[p];
    if (!b || !canOrchestrate(p)) return false;
    if (b.fermoFino && new Date(b.fermoFino) > at) return false;
    const conf = CONFIG.providers?.[p];
    const isWeeklyOnly = conf?.finestra5h === false || (b.contatori && !b.contatori.some((c) => c.finestra === '5h'));
    const session = isWeeklyOnly ? (b.residuo ?? 100) : (b.sessione ?? b.residuo ?? 100);
    return (b.residuo ?? 100) >= threshold && session >= threshold;
  };
  return order.find(usable);
}

/** Whether a quiet orchestrator goes back to the preferred provider: its credits are well back, and the author did not choose this one (`/agente`). */
export function backToPreferred({ provider, chosen, queued, order, budget, soglia }) {
  return !queued && provider !== order[0] && provider !== chosen && Boolean(pickOrchestrator([order[0]], budget, 3 * soglia));
}

/** What the orchestrator gets in a turn: the author's messages and the pipeline's events since the last one. */
export function composeTurn(messages, events) {
  const parts = [];
  if (events.length) parts.push(`[eventi della pipeline]\n${events.map((e) => `- ${e.testo}`).join('\n')}`);
  for (const m of messages) parts.push(`[autore] ${m}`);
  return parts.join('\n\n');
}

// --- The conversation ------------------------------------------------------------------------------------------------

const state = () => readJson(STATE, { provider: undefined, sessione: undefined, epoca: 0, contesto: 0, consegnati: 0 });
const saveState = (s) => writeJson(STATE, s);

function log(chi, testo, provider) {
  append(CHAT, { t: now(), chi, provider, testo });
}

/** Compacts recent chat messages: truncates length and filters duplicate/boilerplate orchestrator messages. */
export function compactChat(chatLines = [], maxItems = 8, maxLen = 250) {
  const filtered = [];
  let lastOrch = '';
  for (const c of chatLines) {
    const text = String(c?.testo ?? '').trim();
    if (c?.chi === 'orchestratore') {
      if (text === lastOrch || text === 'quadro aggiornato' || text.startsWith('orchestratore: epoca')) continue;
      lastOrch = text;
    } else {
      lastOrch = '';
    }
    filtered.push(c);
  }
  return filtered.slice(-maxItems).map((c) => {
    const clean = String(c.testo ?? '').replace(/\s+/g, ' ').trim();
    const short = clean.length > maxLen ? `${clean.slice(0, maxLen)}…` : clean;
    return `- ${c.t} ${c.chi}${c.provider ? ` (${c.provider})` : ''}: ${short}`;
  });
}

/** The page a new epoch starts from: compact start page without whole task index and with truncated chat. */
export function startPage(s, reason, opts = {}) {
  const repo = opts.repo ?? REPO;
  const quadroPath = opts.quadro ?? path.join(repo, 'docs', 'pipeline', 'quadro.md');
  const chatFile = opts.chatFile ?? path.join(opts.stateDir ?? STATE_DIR, 'orchestra', 'chat.jsonl');
  const chatList = opts.chat ?? lines(chatFile);
  const quadro = fs.existsSync(quadroPath) ? fs.readFileSync(quadroPath, 'utf8') : '(ancora nessun quadro: scrivilo tu)';
  const chat = compactChat(chatList, opts.maxChat ?? 8, opts.maxLen ?? 250);
  return [
    `# Avvio dell'epoca ${s.epoca} dell'orchestratore (${s.provider})`,
    '',
    `Motivo: ${reason}. Sei l'orchestratore della pipeline di QUINE42: segui \`docs/pipeline/orchestra.md\` (leggilo ora, con \`docs/panoramica.md\` e \`AGENTS.md\`).`,
    'Il processo che ti fa girare (`node tools/pipeline/pipeline.mjs orchestra`) ti porta i messaggi dell\'autore e gli eventi della pipeline;',
    'ciò che rispondi l\'autore lo legge nel terminale. Risposte brevi ed essenziali (fatti e decisioni, poche righe). Non fare lavoro sul codice: decidi e delega.',
    '',
    '## Il quadro (docs/pipeline/quadro.md, lo tieni tu)',
    '',
    quadro.trim(),
    '',
    ...launchModeSection(opts.modalita ?? modeOf({ stateDir: opts.stateDir })),
    ...(s.riavvio?.length ? [
      /^- Riavviata/.test(s.riavvio[0]) ? '## Il riavvio della pipeline (ADR-0408)' : '## Lo spegnimento di prima (ADR-0090)',
      '',
      ...s.riavvio,
      '',
      'Il quadro è di prima: aggiornalo con questi fatti, e di\' all\'autore cosa riprende e cosa è da integrare.',
      '',
    ] : []),
    '## Gli ultimi messaggi della chat',
    '',
    ...(chat.length ? chat : ['(nessuno)']),
    '',
  ].join('\n');
}

/** What the start page says of the launch mode (T641): the mode, and in manual mode the question waiting for an answer. */
export function launchModeSection(m) {
  const lines = ['## La modalità dei lanci (ADR-0324)', '', `Modalità: ${describeMode(m)}.`];
  if (m.modo === 'manuale') {
    lines.push('In manuale ogni lancio è una tua decisione: a ogni posto libero ti arriva «decidi il lancio»; rispondi con `lancia Txx [--rischio]` o `aspetta` (`docs/pipeline/orchestra.md`).');
    if (m.domanda && !m.domanda.risposta) lines.push('', `La domanda che aspetta risposta (del ${m.domanda.t}):`, '', m.domanda.testo ?? '');
  } else lines.push('I task pronti partono da soli; in manuale ci passi solo quando l\'autore lo chiede (`modalita manuale [--dopo Txx | --alle <ora>]`).');
  return [...lines, ''];
}

const TURN_WAIT_MS = 15 * 60_000; // how long a restart waits for the orchestrator's turn before it stops it
let turn; // the CLI of the turn running now (Ctrl+C stops it)

/** The arguments of a turn: its provider's as config.json says them now, at the orchestrator's effort (`orchestra.sforzo`), without the browser. */
export function turnArgs(provider, sessione, prompt, config = CONFIG) {
  const conf = config.providers[provider];
  return [...withEffort(conf, conf.args.filter((a) => a !== '--chrome'), orchestratorEffort(config)), ...(sessione ? conf.resume.map((a) => a.replace('{sessione}', sessione)) : []), '-p', prompt];
}

/** Runs one turn of the orchestrator on its CLI; never throws. */
function runTurn(provider, sessione, prompt) {
  const conf = CONFIG.providers[provider];
  const args = turnArgs(provider, sessione, prompt);
  return new Promise((resolve) => {
    let text = '';
    const child = spawn(conf.cmd, args, { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, env: withoutApiKeys(process.env) });
    turn = child;
    child.stdout.on('data', (d) => { text += d; });
    child.stderr.on('data', (d) => { text += d; });
    child.on('error', (e) => resolve({ code: -1, text: `${text}\n${e.message}` }));
    child.on('close', (code) => resolve({ code, text }));
  });
}

/**
 * Executes one turn of the orchestrator with network-outage resilience (T648, ADR-0331):
 * probes lightly before calling the CLI if the provider's network is down, keeps events and inbox messages on disk on
 * network failure (never clearing the session nor logging the error as a reply), and confirms recovery on success.
 */
export async function executeOrchestratorTurn({
  st, queued = [], events = [], prompt,
  runTurnFn = runTurn,
  stateDir = STATE_DIR,
  config = CONFIG,
  budgetFile = BUDGET,
  opts = settings(),
  probe,
  nowMs = Date.now(),
  readStateFn = () => readJson(path.join(stateDir, 'orchestra', 'stato.json'), st),
  saveStateFn = (s) => writeJson(path.join(stateDir, 'orchestra', 'stato.json'), s),
  logFn = (chi, testo, provider) => append(path.join(stateDir, 'orchestra', 'chat.jsonl'), { t: new Date(nowMs).toISOString(), chi, provider, testo }),
  dequeueFn = (ids) => dequeueMessages(ids, stateDir),
  sayFn = say,
  print = () => {},
} = {}) {
  const key = netKeyOf(st.provider, config);
  if (isNetworkDown(key, { stateDir })) {
    const check = await checkNetwork(key, { stateDir, config, nowMs, ...(probe ? { probe } : {}), say: sayFn });
    if (!check.ok) return { status: 'network_wait', entry: check.entry };
  }
  const r = await runTurnFn(st.provider, st.sessione, prompt);
  const out = readOutput(r.text);
  const said = out.error || r.code !== 0 ? cliSaid(r.text) : '';
  const limit = usageLimit(said);
  if (limit) {
    confirmNetworkUp(key, { stateDir, nowMs, say: sayFn });
    // Its credits are over: the provider is stopped until it resets, the turn goes to the next one, whole.
    const b = readJson(budgetFile, {});
    const residuo = Math.min(b[st.provider]?.residuo ?? 100, opts.soglia - 1);
    b[st.provider] = { ...b[st.provider], fermoFino: limit.toISOString(), residuo, sessione: residuo };
    writeJson(budgetFile, b);
    sayFn(`orchestratore: limite di ${st.provider} fino a ${limit.toISOString()}`);
    const s2 = readStateFn();
    s2.sessione = undefined;
    saveStateFn(s2);
    return { status: 'limit', limit };
  }
  const net = out.error || r.code !== 0 ? networkError(said) : undefined;
  if (net) {
    // Network / access error: leave events and messages on disk and keep the conversation for retry.
    const entry = recordNetworkDown(key, net, { stateDir, config, nowMs, say: sayFn });
    if (entry.first) print('·', `rete (${key}): ${net} — l'orchestratore ritenta al ritorno (fino a ogni 30 min)`);
    return { status: 'network_error', motivo: net, entry };
  }
  if ((r.code !== 0 || out.error) && (!out.result || out.error)) {
    print('·', `l'orchestratore non ha risposto (codice ${r.code}): riprovo tra un minuto`);
    return { status: 'error', code: r.code };
  }
  confirmNetworkUp(key, { stateDir, nowMs, say: sayFn });
  let json = {};
  try { json = JSON.parse(r.text.trim().split('\n').reverse().find((l) => l.startsWith('{')) ?? '{}'); } catch { /* not JSON */ }
  const s3 = readStateFn();
  Object.assign(s3, { sessione: out.session ?? s3.sessione, contesto: contextOf(json), consegnati: events.at(-1)?.n ?? s3.consegnati });
  if (out.session) s3.riavvio = undefined; // told, in its start page
  saveStateFn(noteTurn(s3, json, out.session));
  const messages = queued.map((q) => q.testo);
  for (const m of messages) logFn('autore', m);
  if (events.length) logFn('pipeline', events.map((e) => e.testo).join('\n'));
  logFn('orchestratore', out.result, s3.provider);
  if (queued.length) dequeueFn(queued.map((q) => q.id));
  print(`orchestratore (${s3.provider})>`, out.result);
  return { status: 'ok', state: s3, out };
}

/**
 * The commands of the chat that change the pipeline and need no turn (ADR-0408), from the terminal, the page or the queue: `/sforzo
 * [livello]`, `/riavvia dopo [Txx]`, `/riavvia annulla`. Returns the answer, undefined if the text is not one of them; throws on a mistake.
 */
export function pipelineCommand(testo, { chi = 'autore', ...opts } = {}) {
  const [cmd, ...args] = String(testo ?? '').trim().split(/\s+/);
  if (cmd === '/sforzo') {
    if (!args[0]) return `sforzo dell'orchestratore: ${orchestratorEffort(opts.config ?? CONFIG)}`;
    const { sforzoOrchestratore } = updateConfig({ sforzoOrchestratore: args[0] }, opts);
    const text = `orchestratore: sforzo ${sforzoOrchestratore} dal prossimo turno`;
    say(`${text} (${chi})`, pathsOf(opts).report);
    return text;
  }
  if (cmd === '/riavvia') {
    const a = parseRestartArgs(args);
    if (a.annulla) return cancelRestart({ chi, ...opts }) ? 'riavvio annullato' : 'nessun riavvio in sospeso';
    return requestRestart({ dopo: a.dopo, chi, ...opts }).descrizione;
  }
  return undefined;
}

/** The arguments the process starts itself again with: the provider the author chose last, the port it was listening on. */
export const relaunchArgs = ({ agente, porta } = {}) => ['orchestra', ...(agente ? ['--agente', agente] : []), ...(porta ? ['--porta', String(porta)] : [])];

/** Whether something answers HTTP on a local port. */
const answers = (port) => new Promise((resolve) => {
  const req = http.get({ host: '127.0.0.1', port, path: '/', agent: false, timeout: 2_000 }, (res) => { res.resume(); resolve(res.statusCode === 200); });
  req.on('timeout', () => req.destroy());
  req.on('error', () => resolve(false));
});

const HANDOFF_WAIT_MS = 30_000;

const relaunchWaitMs = () => {
  const raw = process.env.PIPELINE_RIAVVIO_ATTESA_MS;
  if (raw === undefined || raw === '') return 60_000;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 60_000;
};

/**
 * Waits for the previous process (the one that restarted into this one) to exit, keeping the event loop free so the web
 * page answers `relaunch` right away (T799). Caps at `timeoutMs` (30 s) so a stale `spegnimento.json` never hangs startup.
 */
export async function waitForExit(pid, { timeoutMs = HANDOFF_WAIT_MS, every = 100, isAlive = alive } = {}) {
  if (!pid || pid <= 1 || pid === process.pid) return true;
  for (const end = Date.now() + timeoutMs; Date.now() < end;) {
    if (!isAlive(pid)) return true;
    await new Promise((r) => setTimeout(r, every));
  }
  return !isAlive(pid);
}

/**
 * Starts the process that takes this one's place (`riavvia`, ADR-0408), with the code on disk: detached, without a console, its output
 * in `orchestra/processo.log`. The caller has already let go of the port, and leaves only when this says `ok`: the new process runs
 * the pipeline (`processo.json`) and answers on the port. One that ends first or never answers is killed with what it started, so
 * two of them never stay; on failure `motivo` says what was missing (the process, `processo.json` or the page).
 */
export async function relaunch({ args, porta, script = path.join(REPO, 'tools', 'pipeline', 'pipeline.mjs'), stateDir = STATE_DIR, spawnFn = spawn, answersFn = answers, waitMs = relaunchWaitMs(), every = 250 } = {}) {
  const log = path.join(stateDir, 'orchestra', 'processo.log');
  fs.mkdirSync(path.dirname(log), { recursive: true });
  const fd = fs.openSync(log, 'a');
  let ended;
  const child = spawnFn(process.execPath, [script, ...args], { cwd: process.cwd(), env: process.env, detached: true, windowsHide: true, shell: false, stdio: ['ignore', fd, fd] });
  fs.closeSync(fd);
  child.on('error', (e) => { ended = `il processo non è partito: ${e.message}`; });
  child.on('exit', (code, signal) => { ended ??= code !== null ? `il processo è uscito col codice ${code}` : `il processo è uscito (${signal ?? 'sconosciuto'})`; });
  for (const end = Date.now() + waitMs; Date.now() < end;) {
    if (ended !== undefined) return { ok: false, motivo: ended, log };
    if (readJson(path.join(stateDir, 'processo.json'), {}).pid === child.pid && (!porta || await answersFn(porta))) {
      child.unref();
      return { ok: true, pid: child.pid, log };
    }
    await new Promise((r) => setTimeout(r, every));
  }
  if (ended !== undefined) return { ok: false, motivo: ended, log };
  const sec = Math.round(waitMs / 1000);
  const living = Boolean(child.pid && alive(child.pid));
  const hasPid = readJson(path.join(stateDir, 'processo.json'), {}).pid === child.pid;
  const missing = !living ? 'manca il processo' : !hasPid ? 'manca processo.json' : porta ? `manca la pagina sulla porta ${porta}` : 'non pronto';
  if (living) killTree(child.pid);
  return { ok: false, motivo: `non risponde dopo ${sec} s: ${missing}`, log };
}

export async function orchestra({ agente, porta } = {}) {
  fs.mkdirSync(DIR, { recursive: true });
  const orderNow = () => { const { ordine } = settings(); return agente ? [agente, ...ordine.filter((p) => p !== agente)] : ordine; };
  if (agente && !canOrchestrate(agente)) throw new Error(`non può orchestrare: ${agente}`);
  let busy = false;
  let wanted; // a provider the author asked for (`/agente`)
  let chosen; // the last one they asked for: it stays until its credits end
  let rotate; // why the next turn starts a new epoch
  let leaving = false; // a restart is under way: no new turn, what arrives stays on disk for the next process
  let web; // { server, port } of the page

  const print = (who, text) => process.stdout.write(`\n${who} ${text}\n> `);

  const queue = (testo, sveglia) => {
    const n = lines(EVENTS).length + 1;
    append(EVENTS, { n, t: now(), testo, sveglia });
    if (sveglia) void pump();
  };

  /** Starts a new epoch on `provider`: the next turn opens a new conversation from the start page. */
  const newEpoch = (s, provider, reason) => {
    Object.assign(s, { provider, sessione: undefined, epoca: s.epoca + 1, contesto: 0, motivo: reason });
    saveState(openEpoch(s));
    setOrchestrator(provider);
    say(`orchestratore: epoca ${s.epoca} su ${provider} (${reason})`);
  };

  async function pump() {
    if (busy || leaving) return;
    busy = true;
    try {
      while (!leaving) {
        refreshConfig(); // models, efforts, order, plans: they hold from this turn (ADR-0408)
        const conf = settings();
        const order = orderNow();
        // Commands (`/epoca`, `/agente <provider>`) written to the shared queue from the web UI or terminal.
        const rawInbox = readInbox(STATE_DIR);
        const cmdIds = [];
        for (const item of rawInbox) {
          if (item.testo === '/epoca') { rotate = 'chiesto dall\'autore'; cmdIds.push(item.id); }
          else if (/^\/ferma\s+(ora|dopo)$/.test(item.testo)) { requestStop(item.testo.split(/\s+/)[1], { chi: 'autore' }); cmdIds.push(item.id); }
          else if (/^\/(sforzo|riavvia)\b/.test(item.testo)) {
            try { print('·', pipelineCommand(item.testo)); } catch (e) { print('!', e.message); }
            cmdIds.push(item.id);
          }
          else if (item.testo.startsWith('/agente')) {
            const p = item.testo.split(/\s+/)[1];
            if (canOrchestrate(p)) wanted = p;
            cmdIds.push(item.id);
          }
          else if (item.testo.startsWith('/sospendi')) {
            const parts = item.testo.split(/\s+/).slice(1);
            const p = parts[0];
            const dateStr = parts.slice(1).join(' ').trim().replace(/^fino\s+a\s+/i, '').replace(/^fino\s+/i, '').trim() || undefined;
            if (CONFIG.providers[p]) {
              try { suspendProvider(p, dateStr, { stateDir: STATE_DIR }); } catch (e) { print('!', e.message); }
            }
            cmdIds.push(item.id);
          }
          else if (item.testo.startsWith('/riattiva')) {
            const p = item.testo.split(/\s+/)[1];
            if (CONFIG.providers[p]) {
              try { resumeProvider(p, { stateDir: STATE_DIR }); } catch (e) { print('!', e.message); }
            }
            cmdIds.push(item.id);
          }
        }
        if (cmdIds.length) dequeueMessages(cmdIds, STATE_DIR);
        const queued = readInbox(STATE_DIR);

        const s = state();
        const budget = loadBudget({ skipUsage: (prov) => isNetworkDown(netKeyOf(prov, CONFIG), { stateDir: STATE_DIR }) });
        // Which provider: the author's choice; else the current one while it has credits; else the first of the order
        // that has (at a new epoch, the order's first again, when its credits are back).
        const best = pickOrchestrator(order, budget, conf.soglia);
        const stopped = s.provider && !pickOrchestrator([s.provider], budget, 0);
        const low = s.provider && !pickOrchestrator([s.provider], budget, conf.soglia);
        if (wanted) {
          if (wanted !== s.provider) newEpoch(s, wanted, 'scelto dall\'autore');
          chosen = wanted;
          wanted = undefined;
        } else if (!s.provider || stopped) {
          if (!best) { print('·', 'nessun provider ha crediti per orchestrare: riprovo tra un minuto'); break; }
          newEpoch(s, best, s.provider ? `${s.provider} senza crediti` : 'avvio');
        } else if (low && best && best !== s.provider) {
          newEpoch(s, best, `${s.provider} sotto il ${conf.soglia} %`);
        } else if (!s.sessione && best && order.indexOf(best) < order.indexOf(s.provider)) {
          newEpoch(s, best, `${best} ha di nuovo crediti`);
        } else if (s.sessione && backToPreferred({ provider: s.provider, chosen, queued: queued.length > 0, order, budget, soglia: conf.soglia })) {
          // Back to the preferred provider, at a quiet moment, once its credits are well back.
          newEpoch(s, order[0], `${order[0]} ha di nuovo crediti`);
        } else if (rotate && s.sessione) {
          newEpoch(s, s.provider, rotate);
          rotate = undefined;
        }

        const st = state();
        const events = lines(EVENTS).filter((e) => e.n > st.consegnati);
        if (!shouldRunTurn(queued, events)) break;
        const messages = queued.map((q) => q.testo);
        const body = composeTurn(messages, events) || '[pipeline] Nuova epoca: leggi la pagina di avvio e di\' all\'autore a che punto siamo.';
        let prompt;
        if (!st.sessione) {
          fs.writeFileSync(START, `${startPage(st, st.motivo ?? 'avvio')}\n## Da rispondere ora\n\n${body}\n`);
          prompt = `Sei l'orchestratore della pipeline di QUINE42. Leggi ${rel(START)} e segui ciò che dice.`;
        } else if (body.length > 6000) {
          fs.writeFileSync(LONG, `${body}\n`);
          prompt = `Leggi ${rel(LONG)} (messaggi ed eventi di questo turno) e rispondi.`;
        } else prompt = body;

        if (!isNetworkDown(netKeyOf(st.provider, CONFIG), { stateDir: STATE_DIR })) {
          process.stdout.write(`\n· orchestratore (${st.provider}, epoca ${st.epoca}) al lavoro…\n`);
        }
        const turnRes = await executeOrchestratorTurn({
          st, queued, events, prompt,
          runTurnFn: runTurn, stateDir: STATE_DIR, config: CONFIG, budgetFile: BUDGET, opts: conf,
          readStateFn: state, saveStateFn: saveState, logFn: log,
          dequeueFn: (ids) => dequeueMessages(ids, STATE_DIR),
          sayFn: say, print,
        });
        if (turnRes.status === 'limit') continue;
        if (turnRes.status !== 'ok') break;
        const s3 = turnRes.state;
        const window = conf.finestra[s3.provider] ?? 200_000;
        if (s3.contesto > conf.rotazione * window) rotate = `contesto a ${Math.round((100 * s3.contesto) / window)} % della finestra`;
      }
    } finally {
      busy = false;
    }
  }

  // The pipeline runs in this process; its diary lines become events. When it has shut down (`ferma`, `/ferma`, Ctrl+C:
  // ADR-0090) the process ends, after the orchestrator's turn (it may be the one that asked).
  let stopping; // why: Ctrl+C does not wait for the turn
  const idle = async (ms) => { for (const end = Date.now() + ms; busy && Date.now() < end;) await new Promise((r) => setTimeout(r, 500)); };
  const run = (claimed = false) => void execute({ always: true, comando: 'orchestra', claimed }).then(async (res) => {
    if (!res?.fermata) return;
    if (res.riavvio) return restart();
    await idle(stopping === 'Ctrl+C' ? 0 : 120_000);
    print('·', `pipeline spenta (${res.fermata}): al prossimo avvio l'orchestratore saprà cosa è stato interrotto e cosa è finito`);
    process.exit(0);
  });
  /** The page of the pipeline; on a port asked for, or on another one if the usual is taken. */
  const openWeb = (port, fallbackPort) => import('./web.mjs')
    .then((m) => m.startWebServer({ port, fallbackPort, getLive: () => ({ busy, wanted, rotate }) }))
    .then((w) => { web = w; });
  /**
   * `riavvia` (ADR-0408), when `execute` has ended: waits for the orchestrator's turn (it may be the one that asked), lets the port go,
   * starts the new process and leaves once that one answers. If it does not, this one takes everything back with the code it has.
   */
  async function restart() {
    leaving = true;
    await idle(TURN_WAIT_MS);
    if (busy) { turn?.kill(); await idle(10_000); } // its events and messages are still on disk: the next epoch gets them
    // Shut down meanwhile (Ctrl+C, or `ferma` from elsewhere, which wrote its own record): then it does not come back.
    if (stopping || !readJson(SHUTDOWN, undefined)?.riavvio) {
      print('·', 'pipeline spenta: il riavvio non si fa più');
      process.exit(0);
    }
    const port = web?.port;
    if (web) {
      const closed = new Promise((r) => web.server.close(r));
      web.server.closeAllConnections();
      await closed;
      web = undefined;
    }
    // The provider the author chose (`/agente`), if it still is the one: after its credits ended the order had taken over.
    const kept = chosen && state().provider === chosen ? chosen : agente;
    const r = await relaunch({ args: relaunchArgs({ agente: kept, porta: port }), porta: port });
    if (r.ok) {
      print('·', `pipeline riavviata nel processo ${r.pid}, staccato da questo terminale: la chat continua su http://localhost:${port ?? '—'}, si spegne con \`pipeline.mjs ferma --ora|--dopo\` (il suo log: ${rel(r.log)})`);
      process.exit(0);
    }
    for (const file of [SHUTDOWN, PROCESS]) fs.rmSync(file, { force: true });
    leaving = false;
    writeJson(PROCESS, { pid: process.pid, dal: now(), comando: 'orchestra' });
    if (port) await openWeb(port, true);
    say(`errore nel riavvio della pipeline (${r.motivo}, log ${rel(r.log)}): resto sul codice di prima`);
    run(true);
  }

  // First claim `processo.json` and open the web page before the first `execute` pass (`/usage`, `git worktree add`),
  // so `relaunch` (including 3b319383's) gets HTTP 200 right away (T799).
  const pendingShutdown = readJson(SHUTDOWN, undefined);
  const fromRestart = Boolean(pendingShutdown?.riavvio);
  fs.rmSync(STOP, { force: true });
  writeJson(PROCESS, { pid: process.pid, dal: now(), comando: 'orchestra' });
  if (porta !== false) {
    try {
      await openWeb(porta ?? settings().porta ?? 4242, porta === undefined);
    } catch (e) {
      if (readJson(PROCESS, {}).pid === process.pid) fs.rmSync(PROCESS, { force: true });
      throw e;
    }
  }
  // If born from a restart, keep the event loop free until the previous process exits, so the two never work together
  // and a failed restart never consumes `spegnimento.json` or `modalita.json`.
  if (fromRestart) {
    const prevPid = pendingShutdown.riavvio?.pid ?? process.ppid;
    await waitForExit(prevPid);
  }

  bus.on('diario', (line) => queue(line, wakes(line)));
  bus.on('messaggio', () => void pump());
  ensureBins();
  run(true);

  // What the last shutdown left (the start of `execute` above has already resumed or finished its runs): the new epoch's
  // start page says it.
  const record = readJson(SHUTDOWN, undefined);
  if (record) {
    fs.rmSync(SHUTDOWN, { force: true });
    const s = state();
    Object.assign(s, { sessione: undefined, riavvio: shutdownSummary(record, readJson(RUNS, {})), motivo: record.riavvio ? 'riavvio della pipeline' : 'riavvio dopo lo spegnimento', epoca: s.provider ? s.epoca + 1 : s.epoca, contesto: 0 });
    saveState(s.provider ? openEpoch(s) : s);
    if (record.riavvio) {
      say(`pipeline riavviata col codice nuovo (processo ${process.pid}${record.riavvio.dopo ? `, dopo ${record.riavvio.dopo}` : ''})`);
      queue('riavvio fatto: aggiorna il quadro e di\' all\'autore cosa riprende', true);
    } else queue(`pipeline riaccesa dopo lo spegnimento del ${record.t} (ferma --${record.modo})`, true);
  }
  setInterval(() => void pump(), 60_000);
  setInterval(() => { if (!busy && readInbox(STATE_DIR).length) void pump(); }, 2_000);

  const s = state();
  console.log(`Orchestratore: ${s.provider ? `${s.provider}, epoca ${s.epoca}` : 'nuovo'} · scrivi un messaggio, oppure /stato /agente <provider> /sospendi <provider> /riattiva <provider> /epoca /sforzo <livello> /riavvia dopo [Txx]|annulla /ferma ora|dopo /esci (Ctrl+C: /ferma ora)`);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: '> ' });
  rl.prompt();
  // Ctrl+C is `ferma --ora`, clean: the tasks are interrupted with their conversation and resume at the next start.
  const interrupt = () => {
    if (stopping) process.exit(130);
    stopping = 'Ctrl+C';
    print('·', 'Ctrl+C: interrompo i task in corso (riprendono al riavvio) e spengo; Ctrl+C di nuovo per uscire subito');
    turn?.kill();
    requestStop('ora', { chi: 'Ctrl+C' });
    setTimeout(() => process.exit(0), 30_000).unref();
  };
  rl.on('SIGINT', interrupt);
  process.on('SIGINT', interrupt);
  rl.on('line', (raw) => {
    const line = raw.trim();
    if (!line) return rl.prompt();
    if (line === '/esci') {
      writeJson(SHUTDOWN, shutdownRecord(readJson(RUNS, {}), { modo: 'esci', t: now(), chi: 'autore' }));
      console.log('I task in corso continuano: al prossimo avvio li ritrovo.');
      process.exit(0);
    }
    if (line === '/ferma ora' || line === '/ferma dopo') {
      const modo = line.split(' ')[1];
      console.log(modo === 'ora' ? 'Interrompo i task in corso (riprendono al riavvio) e spengo.' : 'Niente lanci nuovi: spengo quando i task in corso finiscono.');
      requestStop(modo, { chi: 'autore' });
      return rl.prompt();
    }
    if (/^\/(sforzo|riavvia)\b/.test(line)) {
      try { console.log(pipelineCommand(line)); } catch (e) { console.error(e.message); }
      return rl.prompt();
    }
    if (line === '/stato') {
      console.log(spawnSync(process.execPath, [path.join(REPO, 'tools', 'pipeline', 'pipeline.mjs'), 'stato'], { cwd: REPO, encoding: 'utf8' }).stdout);
      return rl.prompt();
    }
    if (line.startsWith('/agente')) {
      const p = line.split(/\s+/)[1];
      if (!canOrchestrate(p)) console.log(`provider: ${Object.keys(CONFIG.providers).filter((x) => canOrchestrate(x)).join(', ')}`);
      else { wanted = p; void pump(); }
      return rl.prompt();
    }
    if (line.startsWith('/sospendi')) {
      const parts = line.split(/\s+/).slice(1);
      const p = parts[0];
      const dateStr = parts.slice(1).join(' ').trim().replace(/^fino\s+a\s+/i, '').replace(/^fino\s+/i, '').trim() || undefined;
      if (!CONFIG.providers[p]) console.log(`provider: ${Object.keys(CONFIG.providers).join(', ')}`);
      else {
        try { suspendProvider(p, dateStr, { stateDir: STATE_DIR }); console.log(`${p}: sospeso${dateStr ? ` fino a ${dateStr}` : ''}`); }
        catch (e) { console.error(e.message); }
      }
      return rl.prompt();
    }
    if (line.startsWith('/riattiva')) {
      const p = line.split(/\s+/)[1];
      if (!CONFIG.providers[p]) console.log(`provider: ${Object.keys(CONFIG.providers).join(', ')}`);
      else {
        try { resumeProvider(p, { stateDir: STATE_DIR }); console.log(`${p}: riattivato`); }
        catch (e) { console.error(e.message); }
      }
      return rl.prompt();
    }
    if (line === '/epoca') { rotate = 'chiesto dall\'autore'; void pump(); return rl.prompt(); }
    enqueueMessage(line, STATE_DIR);
  });
  void pump();
}
