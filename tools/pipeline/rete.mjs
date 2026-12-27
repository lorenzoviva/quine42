// Network outage resilience for the pipeline (T648, ADR-0331): distinguishes network / access / 5xx failures from real task
// or universe errors, backs off exponentially up to 30 minutes with no attempt limit, probes the provider API lightly before
// relaunching so attempts are not wasted, and writes one diary line when the network drops and one when it comes back.
// Shared across tasks (`pipeline.mjs`), orchestrator turns (`orchestra.mjs`) and the generator (`generatore.mjs`), via `.pipeline/rete.json`.
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';

export const DEFAULT_INITIAL_MS = 60_000; // 1 minute
export const DEFAULT_MAX_MS = 30 * 60_000; // 30 minutes
export const DEFAULT_PROBE_TIMEOUT_MS = 10_000; // 10 seconds

/** Lightweight API endpoints for each CLI family: GET returns 401/403/405 JSON on a real connection, TLS/HTML/5xx on an outage. */
export const DEFAULT_PROBE_URLS = {
  claude: 'https://api.anthropic.com/v1/messages',
  agy: 'https://generativelanguage.googleapis.com/v1beta/models',
};

const readJson = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } };

// Atomic write with short retry on Windows (EPERM/EBUSY when another process reads the state file).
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
  } catch {
    try { fs.rmSync(tmp, { force: true }); } catch { /* left for the next write */ }
    try { fs.writeFileSync(file, text); } catch { /* never crash the pipeline on state file write */ }
  }
};

/** Network retry settings from `config.rete`, with defaults (1 min → 30 min, 10 s probe timeout). */
export function networkConf(config = {}) {
  const r = config?.rete ?? {};
  const attesaInizialeMs = Number.isFinite(r.attesaInizialeMs) && r.attesaInizialeMs > 0
    ? r.attesaInizialeMs
    : Number.isFinite(r.attesaInizialeMinuti) && r.attesaInizialeMinuti > 0
      ? r.attesaInizialeMinuti * 60_000
      : DEFAULT_INITIAL_MS;
  const attesaMassimaMs = Number.isFinite(r.attesaMassimaMs) && r.attesaMassimaMs > 0
    ? r.attesaMassimaMs
    : Number.isFinite(r.attesaMassimaMinuti) && r.attesaMassimaMinuti > 0
      ? r.attesaMassimaMinuti * 60_000
      : DEFAULT_MAX_MS;
  const timeoutMs = Number.isFinite(r.timeoutMs) && r.timeoutMs > 0 ? r.timeoutMs : DEFAULT_PROBE_TIMEOUT_MS;
  return {
    attesaInizialeMs,
    attesaMassimaMs: Math.max(attesaInizialeMs, attesaMassimaMs),
    timeoutMs,
    probe: r.probe !== false,
    ...(typeof r.probeUrl === 'string' && r.probeUrl ? { probeUrl: r.probeUrl } : {}),
  };
}

/** Shared outage key for a provider: providers on the same CLI/API share one outage state and diary line (`claude` or `agy`). */
export function netKeyOf(provider, config = {}) {
  const cmd = config?.providers?.[provider]?.cmd;
  if (cmd === 'claude') return 'claude';
  if (cmd === 'agy') return 'agy';
  return provider ?? 'rete';
}

/** Probe URL for a network key or provider: config override first, then provider-specific URL, then default for `claude`/`agy`. */
export function probeUrlOf(keyOrProvider, config = {}) {
  const conf = networkConf(config);
  if (conf.probeUrl) return conf.probeUrl;
  const direct = config?.providers?.[keyOrProvider]?.probeUrl;
  if (typeof direct === 'string' && direct) return direct;
  const cmd = config?.providers?.[keyOrProvider]?.cmd;
  const family = cmd === 'claude' || cmd === 'agy' ? cmd : (keyOrProvider === 'claude' || keyOrProvider === 'agy' ? keyOrProvider : undefined);
  if (family) {
    for (const p of Object.values(config?.providers ?? {})) {
      if (p?.cmd === family && typeof p.probeUrl === 'string' && p.probeUrl) return p.probeUrl;
    }
    return DEFAULT_PROBE_URLS[family];
  }
  return undefined;
}

const NET_CODE_RE = /\b(ENOTFOUND|EAI_AGAIN|EAI_NODATA|EAI_NONAME|ENETUNREACH|EHOSTUNREACH|ENETDOWN|ECONNREFUSED|ECONNRESET|ECONNABORTED|ETIMEDOUT|EPIPE|UND_ERR_CONNECT_TIMEOUT|UND_ERR_HEADERS_TIMEOUT|UND_ERR_BODY_TIMEOUT|UND_ERR_SOCKET|ERR_SOCKET_CLOSED|ERR_SOCKET_CONNECTION_TIMEOUT|ERR_NETWORK|ERR_INTERNET_DISCONNECTED)\b/;
const SSL_CODE_RE = /\b(UNABLE_TO_VERIFY_LEAF_SIGNATURE|CERT_HAS_EXPIRED|CERT_NOT_YET_VALID|DEPTH_ZERO_SELF_SIGNED_CERT|SELF_SIGNED_CERT_IN_CHAIN|ERR_TLS_CERT_ALTNAME_INVALID|HOSTNAME_MISMATCH|UNABLE_TO_GET_ISSUER_CERT(?:_LOCALLY)?|ERR_SSL_[A-Z0-9_]+)\b/;
const SSL_TEXT_RE = /self[- ]signed certificate|unable to verify (?:the )?(?:first|leaf) certificate|unable to get local issuer certificate|certificate (?:has expired|is not yet valid|verify failed|verification failed|(?:hostname )?mismatch|altname|unknown)|tls (?:handshake|alert|connection|error)|ssl(?:_error| error| routines| handshake| certificate| connect)|routines:[^:\n]*ssl|x509:\s*certificate/i;
const HTML_RE = /<!doctype\s+html\b|<html[\s>]|<head[\s>]|unexpected token ['"`]?<['"`]?,?\s*(?:["']?<!|["']?<html|.*is not valid json)|expected json.*text\/html|content-type[:\s]+text\/html/i;
const CONNECT_RE = /failed to connect|could not connect|unable to connect|connection (?:error|refused|reset|timed? ?out|closed|aborted|dropped|lost)|connect timeout|network error|network is unreachable|no internet|socket hang up|fetch failed|getaddrinfo\b|could not resolve host|temporary failure in name resolution|dns lookup failed|api ?connection ?(?:timeout)?error|request to https?:\/\/\S+ failed|\bUNAVAILABLE\b[^\n]*(?:connect|dns|name resolution|socket|tcp|tls|ssl|network|unavailable|goaway|reset|upstream|timeout)/i;
const SERVER_5XX_RE = /\boverloaded_error\b|(?:api|service|model|server|claude|gemini)[\w\s-]{0,20}\boverloaded\b|\btemporarily overloaded\b|\b529\b[\s:,-]*(?:\{[^}]*overloaded|overloaded)|\b(?:500\s+Internal\s+Server\s+Error|502\s+Bad\s+Gateway|503\s+Service\s+Unavailable|504\s+Gateway\s+Time-?out|529\s+Overloaded)\b|\b(?:Internal Server Error|Bad Gateway|Service Unavailable|Gateway Time-?out|Upstream connect error|Upstream request timeout)\b|(?:HTTP(?:\/[\d.]+)?|status(?:\s*code)?|api\s+error|request\s+failed[^.\n]{0,30}status(?:\s*code)?)[\s:=]+(?:50[0234]|52[0-49])\b|"type"\s*:\s*"api_error"/i;

/**
 * Recognises a network, TLS/SSL, captive-portal HTML or transient 5xx/overloaded failure in what a CLI or tool said
 * (never feed it the model's normal answer — pass `cliSaid(text)`). Returns a short Italian reason string, or undefined.
 */
export function networkError(text) {
  const s = String(text ?? '');
  if (!s.trim()) return undefined;
  const sslCode = SSL_CODE_RE.exec(s);
  if (sslCode) return `certificato/SSL (${sslCode[1]})`;
  if (SSL_TEXT_RE.test(s)) return 'certificato/SSL';
  const netCode = NET_CODE_RE.exec(s);
  if (netCode) return `rete (${netCode[1]})`;
  if (HTML_RE.test(s)) return "risposta HTML al posto dell'API";
  if (SERVER_5XX_RE.test(s)) return 'API non disponibile (5xx/overloaded)';
  if (CONNECT_RE.test(s)) return 'connessione fallita';
  return undefined;
}

/**
 * Exponential backoff up to `attesaMassimaMs` (default 30 min), with no attempt cap:
 * 1 min → 2 min → 4 min → 8 min → 16 min → 30 min → 30 min → …
 */
export function networkBackoffMs(attempts = 1, config = {}) {
  const { attesaInizialeMs, attesaMassimaMs } = networkConf(config);
  const n = Math.max(1, Math.floor(Number(attempts) || 1));
  const exp = Math.min(20, n - 1);
  return Math.min(attesaMassimaMs, attesaInizialeMs * (2 ** exp));
}

/** Human-readable duration for the recovery diary line. */
export function formatDuration(ms) {
  const clamped = Math.max(0, Number(ms) || 0);
  if (clamped < 60_000) return `${Math.max(1, Math.round(clamped / 1000))} s`;
  const mins = Math.round(clamped / 60_000);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/**
 * Lightweight HTTP/HTTPS probe to check that the provider API is reachable and not intercepted by a captive portal or 5xx.
 * Uses no API key, does not follow redirects, and reads at most 512 bytes. Never throws.
 */
export function probeNetwork(url, { timeoutMs = DEFAULT_PROBE_TIMEOUT_MS } = {}) {
  if (!url) return Promise.resolve({ ok: true });
  let parsed;
  try { parsed = new URL(url); } catch { return Promise.resolve({ ok: false, motivo: 'URL di controllo non valido' }); }
  const mod = parsed.protocol === 'http:' ? http : https;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (r) => { if (!settled) { settled = true; resolve(r); } };
    const req = mod.request(parsed, { method: 'GET', timeout: timeoutMs, headers: { Accept: 'application/json', 'User-Agent': 'quine42-pipeline-probe' } }, (res) => {
      const status = res.statusCode ?? 0;
      const ctype = String(res.headers['content-type'] ?? '').toLowerCase();
      const loc = res.headers.location;
      if (status >= 500) {
        res.destroy();
        return finish({ ok: false, motivo: `API non disponibile (HTTP ${status})`, status });
      }
      if (status >= 300 && status < 400 && loc) {
        let sameHost = false;
        try { sameHost = new URL(loc, parsed).hostname === parsed.hostname; } catch { /* invalid redirect */ }
        res.destroy();
        return sameHost ? finish({ ok: true, status }) : finish({ ok: false, motivo: `reindirizzamento di rete (HTTP ${status})`, status });
      }
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        body += chunk;
        if (body.length >= 512) res.destroy();
      });
      const inspect = () => {
        const isHtml = (ctype.includes('text/html') && status === 200) || /^\s*(?:<!doctype\s+html\b|<html[\s>])/i.test(body);
        if (isHtml) return finish({ ok: false, motivo: "risposta HTML al posto dell'API", status });
        return finish({ ok: true, status });
      };
      res.on('end', inspect);
      res.on('close', inspect);
      res.on('error', (e) => finish({ ok: false, motivo: networkError(`${e.code ?? ''} ${e.message}`) ?? 'connessione fallita' }));
    });
    req.on('timeout', () => {
      req.destroy(Object.assign(new Error('ETIMEDOUT'), { code: 'ETIMEDOUT' }));
    });
    req.on('error', (e) => {
      const text = `${e.code ?? ''} ${e.message ?? ''}`;
      finish({ ok: false, motivo: networkError(text) ?? `connessione fallita (${e.code ?? e.message})` });
    });
    req.end();
  });
}

export const networkFile = (stateDir) => path.join(stateDir, 'rete.json');
const resolveFile = ({ stateFile, stateDir } = {}) => stateFile ?? (stateDir ? networkFile(stateDir) : undefined);

export function readNetworkState(opts) {
  const file = typeof opts === 'string' ? opts : resolveFile(opts);
  const raw = file ? readJson(file, {}) : {};
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

export function writeNetworkState(state, opts) {
  const file = typeof opts === 'string' ? opts : resolveFile(opts);
  if (file) writeJson(file, state);
}

/** Current outage entry for `key`, or undefined when the network is up. */
export function networkEntry(key, opts) {
  return readNetworkState(opts)[key];
}

/** Whether `key` is currently paused because of a network outage (`stato === 'giu'`). */
export function isNetworkDown(key, opts) {
  return networkEntry(key, opts)?.stato === 'giu';
}

/**
 * Records a network failure for `key`. Writes ONE diary line on the initial drop (never per attempt).
 * Concurrent failures within the same wait window share the same attempt count and next-check time.
 */
export function recordNetworkDown(key, motivo, { stateFile, stateDir, config = {}, nowMs = Date.now(), say } = {}) {
  const file = resolveFile({ stateFile, stateDir });
  const state = file ? readNetworkState(file) : {};
  const cur = state[key];
  const at = new Date(nowMs).toISOString();
  // Already down and waiting for the scheduled probe: do not bump attempts or write a second diary line.
  if (cur && cur.stato === 'giu' && !cur.segnalataTornata && nowMs < Date.parse(cur.prossimo)) {
    return { ...cur, first: false };
  }
  const fresh = !cur || Boolean(cur.segnalataTornata);
  const tentativi = fresh ? 1 : (cur.tentativi ?? 0) + 1;
  const delay = networkBackoffMs(tentativi, config);
  const prossimo = new Date(nowMs + delay).toISOString();
  const entry = {
    stato: 'giu',
    caduta: fresh ? at : (cur.caduta ?? at),
    motivo: motivo || cur?.motivo || 'connessione fallita',
    tentativi,
    prossimo,
    ultimo: at,
    sondaFallita: fresh ? false : Boolean(cur?.sondaFallita),
    segnalataTornata: false,
  };
  state[key] = entry;
  if (file) writeNetworkState(state, file);
  if (fresh) {
    const maxMin = Math.round(networkConf(config).attesaMassimaMs / 60_000);
    const maxLabel = maxMin >= 1 ? `${maxMin} min` : `${Math.round(networkConf(config).attesaMassimaMs / 1000)} s`;
    say?.(`rete (${key}): caduta (${entry.motivo}) — sospendo i lanci e riprovo a intervalli fino a ${maxLabel}`);
  }
  return { ...entry, first: fresh };
}

const inFlightProbes = new Map();

/** Runs the configured probe for `key` if probing is enabled and a URL (or custom probe) is present. */
export async function probeKey(key, { config = {}, probe = probeNetwork } = {}) {
  const conf = networkConf(config);
  const url = probeUrlOf(key, config);
  const shouldProbe = conf.probe && (Boolean(url) || probe !== probeNetwork);
  return shouldProbe ? probe(url, { timeoutMs: conf.timeoutMs, key, config }) : { ok: true };
}

/**
 * Runs the lightweight probe for `key` when its backoff window has elapsed.
 * - If the probe fails: advances backoff (up to 30 min, unlimited attempts), writes NO diary line.
 * - If the probe succeeds: moves `key` to `verifica` (allowing retries); if a previous probe had failed, writes ONE recovery diary line.
 */
export function checkNetwork(key, { stateFile, stateDir, config = {}, nowMs = Date.now(), probe = probeNetwork, say } = {}) {
  const file = resolveFile({ stateFile, stateDir });
  const state = file ? readNetworkState(file) : {};
  const cur = state[key];
  if (!cur || cur.stato !== 'giu') return Promise.resolve({ ok: true, checked: false, entry: cur });
  if (nowMs < Date.parse(cur.prossimo)) return Promise.resolve({ ok: false, checked: false, entry: cur });

  const flightKey = `${file ?? ''}:${key}`;
  if (inFlightProbes.has(flightKey)) return inFlightProbes.get(flightKey);

  const run = (async () => {
    const res = await probeKey(key, { config, probe });
    const latest = file ? readNetworkState(file) : state;
    const nowEntry = latest[key] ?? cur;
    const at = new Date(nowMs).toISOString();
    if (!res?.ok) {
      const tentativi = (nowEntry.tentativi ?? 1) + 1;
      const delay = networkBackoffMs(tentativi, config);
      const prossimo = new Date(nowMs + delay).toISOString();
      const updated = {
        ...nowEntry,
        stato: 'giu',
        motivo: res?.motivo || nowEntry.motivo,
        tentativi,
        prossimo,
        ultimo: at,
        sondaFallita: true,
      };
      latest[key] = updated;
      if (file) writeNetworkState(latest, file);
      return { ok: false, checked: true, entry: updated };
    }
    const announce = Boolean(nowEntry.sondaFallita) && !nowEntry.segnalataTornata;
    const updated = {
      ...nowEntry,
      stato: 'verifica',
      ultimo: at,
      segnalataTornata: Boolean(nowEntry.segnalataTornata) || announce,
    };
    latest[key] = updated;
    if (file) writeNetworkState(latest, file);
    if (announce) {
      say?.(`rete (${key}): tornata (dopo ${formatDuration(nowMs - Date.parse(nowEntry.caduta))}, ${nowEntry.tentativi} tentativi)`);
    }
    return { ok: true, checked: true, entry: updated };
  })().finally(() => inFlightProbes.delete(flightKey));

  inFlightProbes.set(flightKey, run);
  return run;
}

/**
 * Marks `key` as confirmed healthy after a real CLI / API call succeeds.
 * Clears its entry from `rete.json` and writes ONE recovery diary line if the probe did not already write one.
 */
export function confirmNetworkUp(key, { stateFile, stateDir, nowMs = Date.now(), say } = {}) {
  const file = resolveFile({ stateFile, stateDir });
  const state = file ? readNetworkState(file) : {};
  const cur = state[key];
  if (!cur) return false;
  delete state[key];
  if (file) writeNetworkState(state, file);
  if (!cur.segnalataTornata) {
    say?.(`rete (${key}): tornata (dopo ${formatDuration(nowMs - Date.parse(cur.caduta))}, ${cur.tentativi} tentativi)`);
  }
  return true;
}

/** Status lines for `pipeline.mjs stato` when any network key is down. */
export function describeNetwork(opts) {
  const state = readNetworkState(opts);
  const lines = [];
  for (const [key, e] of Object.entries(state)) {
    if (e?.stato !== 'giu') continue;
    lines.push(`rete (${key}): giù dal ${e.caduta} (${e.motivo}), ${e.tentativi} tentativi, prossimo controllo il ${e.prossimo}`);
  }
  return lines;
}
