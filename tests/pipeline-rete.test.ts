import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

type Rete = {
  DEFAULT_INITIAL_MS: number;
  DEFAULT_MAX_MS: number;
  networkError(text: string): string | undefined;
  networkBackoffMs(attempts?: number, config?: unknown): number;
  probeNetwork(url?: string, opts?: { timeoutMs?: number }): Promise<{ ok: boolean; motivo?: string; status?: number }>;
  netKeyOf(provider?: string, config?: unknown): string;
  probeUrlOf(keyOrProvider?: string, config?: unknown): string | undefined;
  readNetworkState(opts: unknown): Record<string, any>;
  writeNetworkState(state: Record<string, any>, opts: unknown): void;
  isNetworkDown(key: string, opts: unknown): boolean;
  recordNetworkDown(key: string, motivo: string, opts?: unknown): Record<string, any>;
  checkNetwork(key: string, opts?: unknown): Promise<{ ok: boolean; checked: boolean; entry?: Record<string, any> }>;
  confirmNetworkUp(key: string, opts?: unknown): boolean;
  describeNetwork(opts?: unknown): string[];
};

type Pipeline = {
  cliSaid(output: string): string;
  finish(run: Record<string, any>, result: { code: number | null; text: string; log: string }, runs: Record<string, any>, saveRuns: (...ids: string[]) => void, opts?: Record<string, unknown>): void;
  STALLED_NETWORK_WAIT_MS: number;
  STALLED_NETWORK_MAX_WAIT_MS: number;
  RESUME_STALLED_NETWORK: string;
  resumeNetworkPrompt(released?: Array<{ kind: string; comando?: string }>): string;
  syntheticLimitFromTail(text: string, opts?: Record<string, unknown>): Record<string, any> | undefined;
  syntheticNetworkFromTail(text: string, opts?: Record<string, unknown>): Record<string, any> | undefined;
  syntheticStallFromTail(text: string, opts?: Record<string, unknown>): Record<string, any> | undefined;
  stalledNetworkLines(runs?: Record<string, any>): string[];
  taskTurns(id: string, opts?: Record<string, unknown>): Array<{ kind: string; pid: number; ruolo: string; comando?: string }>;
  releaseTaskTurns(id: string, opts?: Record<string, unknown>): Array<{ kind: string; pid: number; ruolo: string; comando?: string }>;
  tryTurn(kind: string, me: { chi: string; pid: number; comando: string; arrivo?: number }, opts?: Record<string, unknown>): { taken: boolean; holder?: any };
  holderOf(kind: string, opts?: Record<string, unknown>): { chi: string; pid: number; comando?: string; dal: string } | undefined;
  checkStalledLimits(opts: Record<string, unknown>): Promise<{ budget: Record<string, any>; actions: Array<{ id: string; action: string; hit?: Record<string, any> }> }>;
  writePlan(queues: unknown, budget: unknown, opts?: Record<string, unknown>): void;
  alive(pid: number): boolean;
  killTree(pid: number): void;
};

type Orchestra = {
  wakes(line: string): boolean;
  readInbox(stateDir: string): { id: string; t: string; testo: string }[];
  enqueueMessage(testo: string, stateDir: string): { id: string; t: string; testo: string };
  executeOrchestratorTurn(opts: Record<string, unknown>): Promise<{ status: string; motivo?: string; entry?: Record<string, any>; state?: Record<string, any>; out?: Record<string, any> }>;
};

type Gen = {
  generatorNetworkError(logText: string, outcome?: { esito: string; motivo?: string }): string | undefined;
  Generator: new (o: Record<string, unknown>) => {
    tick(o: { budget: Record<string, any>; stopping?: boolean; nowMs?: number }): { azione: string; motivo?: string; universo?: { universo: string } };
    tickAsync(o: { budget: Record<string, any>; stopping?: boolean; nowMs?: number; probe?: unknown }): Promise<{ azione: string; motivo?: string; universo?: { universo: string } }>;
    load(): Record<string, any>;
    describe(budget?: Record<string, any>): string[];
  };
};

let R: Rete;
let P: Pipeline;
let O: Orchestra;
let G: Gen;
const SCRIPT = path.resolve(__dirname, '../tools/pipeline/pipeline.mjs');

beforeAll(async () => {
  R = (await import(/* @vite-ignore */ pathToFileURL(path.resolve(__dirname, '../tools/pipeline/rete.mjs')).href)) as Rete;
  P = (await import(/* @vite-ignore */ pathToFileURL(SCRIPT).href)) as Pipeline;
  O = (await import(/* @vite-ignore */ pathToFileURL(path.resolve(__dirname, '../tools/pipeline/orchestra.mjs')).href)) as Orchestra;
  G = (await import(/* @vite-ignore */ pathToFileURL(path.resolve(__dirname, '../tools/pipeline/generatore.mjs')).href)) as Gen;
});

const dirs: string[] = [];
const servers: http.Server[] = [];
const tmp = (prefix = 'quine-rete-') => { const d = fs.mkdtempSync(path.join(os.tmpdir(), prefix)); dirs.push(d); return d; };

afterEach(async () => {
  for (const s of servers.splice(0)) await new Promise<void>((res) => s.close(() => res()));
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

describe('riconoscimento errori di rete e backoff (T648)', () => {
  it('riconosce ENOTFOUND, ECONNRESET, ETIMEDOUT, SSL/certificati, HTML del modem, Failed to connect e 5xx/overloaded', () => {
    const cases = [
      'Error: getaddrinfo ENOTFOUND api.anthropic.com',
      'FetchError: request to https://api.anthropic.com/v1/messages failed, reason: read ECONNRESET',
      'Error: connect ETIMEDOUT 160.79.104.10:443',
      'Error: getaddrinfo EAI_AGAIN generativelanguage.googleapis.com',
      'Error: self-signed certificate in certificate chain (SELF_SIGNED_CERT_IN_CHAIN)',
      'Error: Hostname/IP does not match certificate altnames (ERR_TLS_CERT_ALTNAME_INVALID)',
      'Error: unable to verify the first certificate (UNABLE_TO_VERIFY_LEAF_SIGNATURE)',
      'curl: (60) SSL certificate problem: certificate has expired',
      'API Error: Unable to connect to API: SSL certificate hostname mismatch',
      'certificate hostname mismatch',
      '<!DOCTYPE html><html><head><title>Modem</title></head><body>Collega il cavo DSL</body></html>',
      'SyntaxError: Unexpected token \'<\', "<!DOCTYPE "... is not valid JSON',
      'curl: (7) Failed to connect to api.anthropic.com port 443',
      'API Error: Connection error.',
      'TypeError: fetch failed',
      'API Error: 529 {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}',
      'HTTP/2 502 Bad Gateway',
      'Error: 503 Service Unavailable',
      '504 Gateway Timeout',
      'Request failed with status code 500',
      'Error: 14 UNAVAILABLE: Name resolution failed for target dns:generativelanguage.googleapis.com',
    ];
    for (const c of cases) expect(R.networkError(c), c).toBeTruthy();
  });

  it('non confonde errori veri del task, errori di argomenti o il testo scritto dal modello con errori di rete', () => {
    const nonNetwork = [
      '',
      'Error: unknown option \'--foo\'',
      'error_max_turns',
      'Authentication failed: 401 Invalid API key',
      '400 Bad Request: invalid_request_error',
      'SyntaxError: Unexpected token } in JSON at position 12',
      'la coda degli abbonamenti non risponde',
      'TypeError: Cannot read properties of undefined (reading \'x\')\n    at foo.mjs:503:12',
      'Command failed with exit code 1',
    ];
    for (const c of nonNetwork) expect(R.networkError(c), c).toBeUndefined();
    // Ciò che scrive il modello in un messaggio assistant non è letto da cliSaid.
    const modelTalk = [
      JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: 'ENOTFOUND 503 SELF_SIGNED_CERT_IN_CHAIN <!DOCTYPE html>' }] } }),
      JSON.stringify({ type: 'result', is_error: true, subtype: 'error_max_turns' }),
    ].join('\n');
    expect(R.networkError(P.cliSaid(modelTalk))).toBeUndefined();
  });

  it('intervalli crescenti fino a 30 minuti, senza limite di tentativi', () => {
    const M = 60_000;
    expect(R.networkBackoffMs(1)).toBe(1 * M);
    expect(R.networkBackoffMs(2)).toBe(2 * M);
    expect(R.networkBackoffMs(3)).toBe(4 * M);
    expect(R.networkBackoffMs(4)).toBe(8 * M);
    expect(R.networkBackoffMs(5)).toBe(16 * M);
    expect(R.networkBackoffMs(6)).toBe(30 * M);
    expect(R.networkBackoffMs(7)).toBe(30 * M);
    expect(R.networkBackoffMs(50)).toBe(30 * M);
    expect(R.networkBackoffMs(1000)).toBe(30 * M);
  });

  it('il controllo leggero della rete distingue API raggiungibile da pagina HTML del modem, redirect, 5xx e socket chiuso', async () => {
    let mode: 'api-405' | 'api-403' | 'html' | 'redirect' | '503' | 'drop' = 'api-405';
    const srv = http.createServer((req, res) => {
      if (mode === 'drop') { req.socket.destroy(); return; }
      if (mode === 'html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<!DOCTYPE html><html><body>Collega il cavo</body></html>');
        return;
      }
      if (mode === 'redirect') {
        res.writeHead(302, { Location: 'http://192.168.1.1/collega-il-cavo' });
        res.end();
        return;
      }
      if (mode === '503') {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end('{"error":"overloaded"}');
        return;
      }
      res.writeHead(mode === 'api-405' ? 405 : 403, { 'Content-Type': 'application/json' });
      res.end('{"type":"error"}');
    });
    servers.push(srv);
    await new Promise<void>((res) => srv.listen(0, '127.0.0.1', res));
    const url = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/v1/messages`;

    mode = 'api-405';
    expect((await R.probeNetwork(url)).ok).toBe(true);
    mode = 'api-403';
    expect((await R.probeNetwork(url)).ok).toBe(true);
    mode = 'html';
    expect(await R.probeNetwork(url)).toMatchObject({ ok: false, motivo: expect.stringMatching(/HTML/) });
    mode = 'redirect';
    expect(await R.probeNetwork(url)).toMatchObject({ ok: false, motivo: expect.stringMatching(/reindirizzamento/) });
    mode = '503';
    expect(await R.probeNetwork(url)).toMatchObject({ ok: false, motivo: expect.stringMatching(/503/) });
    mode = 'drop';
    expect((await R.probeNetwork(url)).ok).toBe(false);
  });
});

describe('task: rete che cade vs fallimento vero (T648)', () => {
  const M = 60_000;
  const NOW = Date.parse('2026-12-01T09:00:00.000Z');
  const config = {
    sogliaUnSolo: 2,
    attesaLimiteMinuti: 60,
    providers: { claude: { cmd: 'claude', probeUrl: 'https://api.anthropic.com/v1/messages' } },
  };

  it('uscita della CLI per rete senza ESITO → sospeso con la conversazione, una riga nel diario alla caduta e una al ritorno', async () => {
    const dir = tmp('quine-task-net-');
    const diary: string[] = [];
    const budgetFile = path.join(dir, 'budget.json');
    const runsFile = path.join(dir, 'esecuzioni.json');
    const historyFile = path.join(dir, 'consumi.jsonl');
    fs.writeFileSync(budgetFile, JSON.stringify({ claude: { residuo: 80, sessione: 70 } }));
    const run: Record<string, any> = { id: 'T483', provider: 'claude', stima: 5, tentativi: 1, stato: 'in corso', sessione: 'sess-483', inizio: new Date(NOW - 5 * M).toISOString(), dir };
    const runs: Record<string, any> = { T483: run };
    let budgetLoaded = 0;
    const opts = {
      stateDir: dir, config, budgetFile, runsFile, historyFile,
      say: (l: string) => diary.push(l),
      loadBudget: () => { budgetLoaded++; return JSON.parse(fs.readFileSync(budgetFile, 'utf8')); },
      nowMs: NOW,
    };

    // Caduta rete (SSL del modem): torna sospeso con la sua conversazione, non fallito, non chiama /usage né scrive consumi.jsonl.
    P.finish(run, { code: 1, text: 'Error: self-signed certificate in certificate chain (SELF_SIGNED_CERT_IN_CHAIN)', log: 'x.log' }, runs, () => fs.writeFileSync(runsFile, JSON.stringify(runs)), opts);
    expect(run).toMatchObject({ stato: 'sospeso', motivoSospensione: 'rete', sessione: 'sess-483', reteTentativi: 1 });
    expect(run.esito).toBeUndefined();
    expect(run.fermoFino).toBe(new Date(NOW + 1 * M).toISOString());
    expect(budgetLoaded).toBe(0);
    expect(fs.existsSync(historyFile)).toBe(false);
    expect(diary).toHaveLength(1);
    expect(diary[0]).toMatch(/^rete \(claude\): caduta \(certificato\/SSL/);

    // I controlli falliti avanzano 2 → 4 → 8 → 16 → 30 → 30 min senza aggiungere righe nel diario.
    let t = NOW + 1 * M;
    const expectedMin = [2, 4, 8, 16, 30, 30, 30];
    for (const mins of expectedMin) {
      const r = await R.checkNetwork('claude', { stateDir: dir, config, nowMs: t, probe: async () => ({ ok: false, motivo: 'risposta HTML al posto dell\'API' }), say: (l: string) => diary.push(l) });
      expect(r.ok).toBe(false);
      expect(r.checked).toBe(true);
      expect(Date.parse(r.entry!.prossimo) - t).toBe(mins * M);
      t += mins * M;
    }
    expect(diary).toHaveLength(1); // nessuna riga per tentativo

    // La rete torna: una sola riga nel diario.
    const back = await R.checkNetwork('claude', { stateDir: dir, config, nowMs: t, probe: async () => ({ ok: true, status: 405 }), say: (l: string) => diary.push(l) });
    expect(back.ok).toBe(true);
    expect(diary).toHaveLength(2);
    expect(diary[1]).toMatch(/^rete \(claude\): tornata \(dopo .*, 8 tentativi\)$/);

    // Il task riprende con la sua conversazione e finisce `fatto`: nessuna seconda riga «tornata».
    run.stato = 'in corso';
    P.finish(run, { code: 0, text: JSON.stringify({ type: 'result', is_error: false, session_id: 'sess-483', result: 'ESITO: fatto — acqua ok' }), log: 'x.log' }, runs, () => fs.writeFileSync(runsFile, JSON.stringify(runs)), { ...opts, nowMs: t + 10 * M });
    expect(run).toMatchObject({ stato: 'finito', esito: 'ESITO: fatto — acqua ok', sessione: 'sess-483' });
    expect(run.motivoSospensione).toBeUndefined();
    expect(R.isNetworkDown('claude', { stateDir: dir })).toBe(false);
    expect(diary.filter((l) => /^rete \(claude\):/.test(l))).toHaveLength(2);
  });

  it('un fallimento vero del task (con ESITO: fallito o errore non di rete) resta `fallito`', () => {
    const dir = tmp('quine-task-real-fail-');
    const diary: string[] = [];
    const budgetFile = path.join(dir, 'budget.json');
    const runsFile = path.join(dir, 'esecuzioni.json');
    const historyFile = path.join(dir, 'consumi.jsonl');
    fs.writeFileSync(budgetFile, JSON.stringify({ claude: { residuo: 80, sessione: 70 } }));
    const opts = {
      stateDir: dir, config, budgetFile, runsFile, historyFile,
      say: (l: string) => diary.push(l),
      loadBudget: () => JSON.parse(fs.readFileSync(budgetFile, 'utf8')),
      nowMs: NOW,
    };

    // 1. CLI esce con errore non di rete (es. flag sconosciuto): `ESITO: fallito (codice 1)`.
    const r1: Record<string, any> = { id: 'T1', provider: 'claude', stima: 2, tentativi: 1, stato: 'in corso', sessione: 's1', inizio: new Date(NOW).toISOString(), dir };
    P.finish(r1, { code: 1, text: "error: unknown option '--bad-flag'", log: '1.log' }, { T1: r1 }, () => {}, opts);
    expect(r1).toMatchObject({ stato: 'finito', esito: 'ESITO: fallito (codice 1)' });
    expect(R.isNetworkDown('claude', { stateDir: dir })).toBe(false);

    // 2. Agente scrive esplicitamente `ESITO: fallito` (anche citando ENOTFOUND): resta `fallito`.
    const r2: Record<string, any> = { id: 'T2', provider: 'claude', stima: 2, tentativi: 1, stato: 'in corso', sessione: 's2', inizio: new Date(NOW).toISOString(), dir };
    P.finish(r2, { code: 1, text: JSON.stringify({ type: 'result', is_error: true, session_id: 's2', result: 'ESITO: fallito — ENOTFOUND nel test locale' }), log: '2.log' }, { T2: r2 }, () => {}, opts);
    expect(r2).toMatchObject({ stato: 'finito', esito: 'ESITO: fallito — ENOTFOUND nel test locale' });
    expect(R.isNetworkDown('claude', { stateDir: dir })).toBe(false);
  });

  it('esegui end-to-end: CLI che esce per rete, sonda locale che rifiuta poi passa, ripresa automatica con la stessa conversazione', async () => {
    const dir = tmp('quine-e2e-net-');
    let probes = 0;
    let netOnline = false;
    const srv = http.createServer((_req, res) => {
      probes++;
      if (!netOnline) {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end('<!DOCTYPE html><html><body>Collega il cavo</body></html>');
      } else {
        res.writeHead(405, { 'Content-Type': 'application/json' });
        res.end('{"type":"error"}');
      }
    });
    servers.push(srv);
    await new Promise<void>((res) => srv.listen(0, '127.0.0.1', res));
    const probeUrl = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/v1/messages`;

    const callsFile = path.join(dir, 'calls.jsonl');
    const cli = path.join(dir, 'cli.cjs');
    fs.writeFileSync(cli, [
      `const fs = require('node:fs');`,
      `const calls = fs.existsSync(${JSON.stringify(callsFile)}) ? fs.readFileSync(${JSON.stringify(callsFile)}, 'utf8').trim().split('\\n').filter(Boolean).length : 0;`,
      `fs.appendFileSync(${JSON.stringify(callsFile)}, JSON.stringify({ n: calls + 1, argv: process.argv.slice(2) }) + '\\n');`,
      `if (calls === 0) { console.error('Error: self-signed certificate in certificate chain (SELF_SIGNED_CERT_IN_CHAIN)'); process.exit(1); }`,
      `console.log(JSON.stringify({ type: 'result', is_error: false, session_id: 'conv-t648', result: 'ESITO: fatto — ripreso dopo la rete' }));`,
    ].join('\n'));

    const finto = { cmd: process.execPath, args: [cli], resume: ['--resume', '{sessione}'], resetSettimanale: '', browser: true };
    fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify({
      base: 'base-inesistente-t648', orchestratore: 'nessuno', maxParalleli: 1, riserva: 0, sogliaUnSolo: 0,
      attesaLimiteMinuti: 60, controlloSecondi: 1, usoSecondi: 3600, intervalloLanciMinuti: 0,
      approvazione: 'manuale', prompt: 'prova {id}',
      rete: { probeUrl, attesaInizialeMs: 200, attesaMassimaMs: 400 },
      providers: { finto },
    }));
    const letto = new Date().toISOString();
    fs.writeFileSync(path.join(dir, 'budget.json'), JSON.stringify({ finto: { residuo: 100, sessione: 100, letto, aggiornato: letto, contatori: [{ nome: 'x', finestra: 'settimana', residuo: 100 }] } }));
    fs.writeFileSync(path.join(dir, 'esecuzioni.json'), JSON.stringify({
      T483: { id: 'T483', provider: 'finto', stima: 1, tentativi: 0, stato: 'sospeso', sessione: 'conv-t648', inizio: letto, fermoFino: '2026-01-01T00:00:00.000Z', dir },
    }));
    fs.writeFileSync(path.join(dir, 'backlog.md'), '# Backlog\n\n### T483 · Prova rete — `da fare`\n- Pipeline: finto · stima 1% · approvato · priorità 1\n');

    const env = { ...process.env, PIPELINE_STATE: dir, PIPELINE_CONFIG: path.join(dir, 'config.json'), PIPELINE_BACKLOG: path.join(dir, 'backlog.md') };
    const readRuns = () => JSON.parse(fs.readFileSync(path.join(dir, 'esecuzioni.json'), 'utf8'));
    const readDiary = () => fs.existsSync(path.join(dir, 'diario.md')) ? fs.readFileSync(path.join(dir, 'diario.md'), 'utf8') : '';
    const until = async (ok: () => boolean, ms = 25_000) => {
      for (const end = Date.now() + ms; !ok(); ) {
        if (Date.now() > end) throw new Error(`tempo scaduto\n${readDiary()}`);
        await new Promise((r) => setTimeout(r, 150));
      }
    };

    let out = '';
    const child = spawn(process.execPath, [SCRIPT, 'esegui', '--max', '1'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    const ended = new Promise<number>((resolve) => child.on('close', (c) => resolve(c ?? -1)));
    try {
      // Attende almeno 2 sonde fallite mentre la rete è giù: la CLI è stata chiamata una sola volta (nessun tentativo bruciato).
      await until(() => probes >= 2);
      const callsBefore = fs.readFileSync(callsFile, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
      expect(callsBefore).toHaveLength(1);
      expect(readRuns().T483).toMatchObject({ stato: 'sospeso', motivoSospensione: 'rete', sessione: 'conv-t648' });
      expect((readDiary().match(/rete \(finto\): caduta/g) ?? []).length).toBe(1);

      // La rete torna: la sonda passa, esegui riprende T483 con --resume conv-t648 e chiude con ESITO: fatto.
      netOnline = true;
      expect(await Promise.race([ended, new Promise<number>((r) => setTimeout(() => r(-2), 25_000))]), out).toBe(0);
      const callsAfter = fs.readFileSync(callsFile, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
      expect(callsAfter).toHaveLength(2);
      expect(callsAfter[1].argv).toContain('--resume');
      expect(callsAfter[1].argv).toContain('conv-t648');
      expect(readRuns().T483).toMatchObject({ stato: 'finito', esito: 'ESITO: fatto — ripreso dopo la rete', sessione: 'conv-t648' });
      expect((readDiary().match(/rete \(finto\): caduta/g) ?? []).length).toBe(1);
      expect((readDiary().match(/rete \(finto\): tornata/g) ?? []).length).toBe(1);
    } finally {
      spawnSync(process.execPath, [SCRIPT, 'ferma', '--ora'], { env });
    }
  }, 45_000);
});

describe('orchestratore: turno che fallisce per rete (T648)', () => {
  const M = 60_000;
  const NOW = Date.parse('2026-12-01T09:00:00.000Z');
  const config = {
    sogliaUnSolo: 2,
    attesaLimiteMinuti: 60,
    providers: { claude: { cmd: 'claude', probeUrl: 'https://api.anthropic.com/v1/messages' } },
  };

  it('le righe della rete nel diario non svegliano l\'orchestratore', () => {
    expect(O.wakes('[2026-12-01T09:00:00Z] rete (claude): caduta (certificato/SSL) — sospendo i lanci e riprovo a intervalli fino a 30 min')).toBe(false);
    expect(O.wakes('[2026-12-01T09:00:00Z] rete (claude): caduta (errore certificato/SSL) — sospendo')).toBe(false);
    expect(O.wakes('[2026-12-01T14:00:00Z] rete (claude): tornata (dopo 5h, 12 tentativi)')).toBe(false);
    expect(O.wakes('[2026-12-01T14:05:00Z] T483: ESITO: fatto — ok')).toBe(true);
  });

  it('l\'evento e il messaggio restano su disco, la conversazione resta, ritenta fino a 30 min e si riprende al ritorno', async () => {
    const dir = tmp('quine-orch-net-');
    const diary: string[] = [];
    const chat: { chi: string; testo: string }[] = [];
    let st: Record<string, any> = { provider: 'claude', sessione: 'orch-sess-1', epoca: 5, contesto: 1000, consegnati: 0, epoche: [{ epoca: 5, provider: 'claude', sessione: 'orch-sess-1', turni: 2, token: 1000 }] };
    const msg = O.enqueueMessage('come va?', dir);
    const events = [{ n: 1, t: new Date(NOW).toISOString(), testo: 'T483: ESITO: fatto — acqua ok', sveglia: true }];

    let cliCalls = 0;
    const seenSessions: (string | undefined)[] = [];
    let cliOnline = false;
    let probeOnline = false;
    const runTurnFn = async (_prov: string, sess: string | undefined) => {
      cliCalls++;
      seenSessions.push(sess);
      if (!cliOnline) return { code: 1, text: '<!DOCTYPE html><html><body>Collega il cavo</body></html>' };
      return { code: 0, text: JSON.stringify({ type: 'result', is_error: false, session_id: 'orch-sess-1', result: 'Tutto bene, integro T483.', usage: { input_tokens: 100, output_tokens: 20 } }) };
    };
    const probe = async () => (probeOnline ? { ok: true, status: 405 } : { ok: false, motivo: "risposta HTML al posto dell'API" });

    const callAt = (ms: number) => O.executeOrchestratorTurn({
      st, queued: O.readInbox(dir), events, prompt: 'testo',
      runTurnFn, stateDir: dir, config, budgetFile: path.join(dir, 'budget.json'),
      opts: { soglia: 2 }, probe, nowMs: ms,
      readStateFn: () => ({ ...st }),
      saveStateFn: (s: Record<string, any>) => { st = s; },
      logFn: (chi: string, testo: string) => { chat.push({ chi, testo }); },
      sayFn: (l: string) => diary.push(l),
    });

    // 1. Caduta rete durante il turno: evento non consegnato, messaggio resta in coda, conversazione intatta, una riga nel diario.
    const r1 = await callAt(NOW);
    expect(r1.status).toBe('network_error');
    expect(cliCalls).toBe(1);
    expect(st.consegnati).toBe(0);
    expect(st.sessione).toBe('orch-sess-1');
    expect(O.readInbox(dir).map((m) => m.id)).toEqual([msg.id]);
    expect(chat).toHaveLength(0);
    expect(diary).toHaveLength(1);
    expect(diary[0]).toMatch(/^rete \(claude\): caduta/);

    // 2. Rete ancora giù: prima della scadenza non sonda; alle scadenze 1, 2, 4, 8, 16, 30, 30 min sonda e non chiama la CLI.
    const tooEarly = await callAt(NOW + 30_000);
    expect(tooEarly.status).toBe('network_wait');
    expect(cliCalls).toBe(1);

    let t = NOW + 1 * M;
    for (const mins of [2, 4, 8, 16, 30, 30]) {
      const rw = await callAt(t);
      expect(rw.status).toBe('network_wait');
      expect(Date.parse(rw.entry!.prossimo) - t).toBe(mins * M);
      t += mins * M;
    }
    expect(cliCalls).toBe(1); // zero turni bruciati mentre la sonda fallisce
    expect(diary).toHaveLength(1);

    // 3. Rete tornata: sonda passa, una riga «tornata», il turno riparte con la stessa sessione e consegna evento e messaggio.
    probeOnline = true;
    cliOnline = true;
    const ok = await callAt(t);
    expect(ok.status).toBe('ok');
    expect(cliCalls).toBe(2);
    expect(seenSessions).toEqual(['orch-sess-1', 'orch-sess-1']);
    expect(st.consegnati).toBe(1);
    expect(O.readInbox(dir)).toHaveLength(0);
    expect(chat.some((c) => c.chi === 'orchestratore' && c.testo.includes('integro T483'))).toBe(true);
    expect(diary).toHaveLength(2);
    expect(diary[1]).toMatch(/^rete \(claude\): tornata/);
  });

  it('API 529 overloaded (sonda GET ok ma POST fallisce): backoff cresce fino a 30 min e una sola riga al ritorno', async () => {
    const dir = tmp('quine-orch-529-');
    const diary: string[] = [];
    let st: Record<string, any> = { provider: 'claude', sessione: 'orch-529', epoca: 1, contesto: 0, consegnati: 0, epoche: [{ epoca: 1, provider: 'claude', sessione: 'orch-529', turni: 1, token: 100 }] };
    const events = [{ n: 1, t: new Date(NOW).toISOString(), testo: 'T1: ESITO: fatto', sveglia: true }];
    let calls = 0;
    const callAt = (ms: number, ok: boolean) => O.executeOrchestratorTurn({
      st, queued: [], events, prompt: 'testo',
      runTurnFn: async () => {
        calls++;
        return ok
          ? { code: 0, text: JSON.stringify({ type: 'result', is_error: false, session_id: 'orch-529', result: 'ok' }) }
          : { code: 1, text: JSON.stringify({ type: 'result', is_error: true, result: 'API Error: 529 {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}' }) };
      },
      stateDir: dir, config, budgetFile: path.join(dir, 'budget.json'), opts: { soglia: 2 },
      probe: async () => ({ ok: true, status: 405 }),
      nowMs: ms,
      readStateFn: () => ({ ...st }),
      saveStateFn: (s: Record<string, any>) => { st = s; },
      logFn: () => {},
      sayFn: (l: string) => diary.push(l),
    });

    let t = NOW;
    for (const mins of [1, 2, 4, 8, 16, 30, 30]) {
      const r = await callAt(t, false);
      expect(r.status).toBe('network_error');
      expect(Date.parse(r.entry!.prossimo) - t).toBe(mins * M);
      t += mins * M;
    }
    expect(diary).toHaveLength(1); // solo la prima caduta
    const done = await callAt(t, true);
    expect(done.status).toBe('ok');
    expect(calls).toBe(8);
    expect(diary).toHaveLength(2);
    expect(diary[1]).toMatch(/^rete \(claude\): tornata/);
  });
});

describe('generatore: errore di rete non è errore dell\'universo (T648)', () => {
  const M = 60_000;
  const NOW = Date.parse('2026-12-01T09:00:00.000Z');
  const RESET = new Date(NOW + 48 * 3_600_000).toISOString();

  it('non segna l\'universo in errore per ore, attende con la sonda fino a 30 min e riprende lo stesso universo al ritorno', async () => {
    const dir = tmp('quine-gen-net-');
    const procs: Array<{ pid: number; args: string[]; alive: boolean }> = [];
    let next = 2000;
    const diary: string[] = [];
    let probeOnline = false;
    const probe = async () => (probeOnline ? { ok: true, status: 405 } : { ok: false, motivo: 'rete (ENOTFOUND)' });
    const config = {
      providers: { claude: { cmd: 'claude', probeUrl: 'https://api.anthropic.com/v1/messages' } },
      generatore: { provider: 'claude', sessioneMinima: 30, sessioneArresto: 15, comando: ['genera', '{universo}', '--tetto', '{tetto}'], coda: [] },
      generazione: [
        { universo: 'orichalcum', ambientazione: 'steampunk', tettoSettimana: 25 },
        { universo: 'neapolis', ambientazione: 'moderno', tettoSettimana: 25 },
      ],
    };
    const gen = new G.Generator({
      config, repo: dir, logs: path.join(dir, 'log'),
      stateFile: path.join(dir, 'generatore.json'), switchFile: path.join(dir, 'spento.json'),
      probe,
      spawnFn: (cmd: string, args: string[]) => {
        const p = { pid: next++, args: [cmd, ...args], alive: true };
        procs.push(p);
        return { pid: p.pid, on() {}, unref() {} };
      },
      kill: (pid: number) => { const p = procs.find((x) => x.pid === pid); if (p) p.alive = false; },
      isAlive: (pid: number) => Boolean(procs.find((x) => x.pid === pid)?.alive),
      say: (l: string) => diary.push(l),
    });
    const budget = { claude: { residuo: 80, sessione: 80, resetSettimana: RESET } };

    // Avvia orichalcum.
    expect((await gen.tickAsync({ budget, nowMs: NOW })).universo?.universo).toBe('orichalcum');
    expect(procs).toHaveLength(1);

    // Il processo esce per errore di rete (ETIMEDOUT): l'universo NON diventa `errore`, diary ha 1 riga di rete.
    const run = gen.load().corrente;
    fs.writeFileSync(run.log, 'errore: errore CLI (claude): connect ETIMEDOUT 160.79.104.10:443 — 0 passi in questa esecuzione\n');
    procs[0].alive = false;
    const afterDrop = await gen.tickAsync({ budget, nowMs: NOW + 10_000 });
    expect(afterDrop).toMatchObject({ azione: 'attende', motivo: expect.stringMatching(/rete giù/) });
    expect(gen.load().universi?.orichalcum).toBeUndefined(); // mai marcato «errore» per 6 ore
    expect(gen.load().ultimo).toMatchObject({ universo: 'orichalcum', esito: 'rete' });
    expect(procs).toHaveLength(1); // non passa a neapolis né rilancia subito
    expect(diary.filter((l) => /^rete \(claude\):/.test(l))).toHaveLength(1);

    // Controlli mentre la rete è giù: 1 → 2 → 4 → 8 → 16 → 30 → 30 min, nessun processo lanciato, nessuna riga di diario in più.
    let t = NOW + 10_000 + 1 * M;
    for (const mins of [2, 4, 8, 16, 30, 30]) {
      const d = await gen.tickAsync({ budget, nowMs: t });
      expect(d.azione).toBe('attende');
      expect(procs).toHaveLength(1);
      t += mins * M;
    }
    expect(diary.filter((l) => /^rete \(claude\):/.test(l))).toHaveLength(1);

    // Rete tornata: una sola riga «tornata», riparte lo STESSO universo (orichalcum).
    probeOnline = true;
    const resumed = await gen.tickAsync({ budget, nowMs: t });
    expect(resumed).toMatchObject({ azione: 'avvia', universo: { universo: 'orichalcum' } });
    expect(procs).toHaveLength(2);
    expect(diary.filter((l) => /^rete \(claude\):/.test(l))).toHaveLength(2);
    expect(diary.filter((l) => /^rete \(claude\): tornata/.test(l))).toHaveLength(1);

    // Un errore reale dell'universo (non di rete) lo segna ancora `errore` e passa al prossimo.
    const run2 = gen.load().corrente;
    fs.writeFileSync(run2.log, 'errore: manifest invalido nel modulo del seme — 0 passi in questa esecuzione\n');
    procs[1].alive = false;
    const nextU = await gen.tickAsync({ budget, nowMs: t + 10_000 });
    expect(gen.load().universi.orichalcum).toMatchObject({ stato: 'errore', motivo: 'manifest invalido nel modulo del seme' });
    expect(nextU).toMatchObject({ azione: 'avvia', universo: { universo: 'neapolis' } });
  });
});

describe('rete in sottofondo su Claude (T847)', () => {
  const M = 60_000;
  const H = 3_600_000;
  const syntheticEntry = (text: string, timestamp: string, uuid = 'u-net-1') => ({
    type: 'assistant',
    uuid,
    timestamp,
    isApiErrorMessage: true,
    message: { model: '<synthetic>', role: 'assistant', content: [{ type: 'text', text }] },
  });
  const modelEntry = (text: string, timestamp: string, uuid = 'u-model-1') => ({
    type: 'assistant',
    uuid,
    timestamp,
    message: { model: 'claude-opus-5-6', role: 'assistant', content: [{ type: 'text', text }] },
  });
  const toolResultEntry = (text: string, timestamp: string) => ({
    type: 'user',
    timestamp,
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'tu1', content: text }] },
  });
  const jsonl = (...entries: unknown[]) => entries.map((e) => JSON.stringify(e)).join('\n') + '\n';

  it('riconosce solo model:"<synthetic>" con networkError (anche SSL 27/12), ignora modello/risultati/ripresa autonoma', () => {
    const ts = '2026-12-27T09:10:00.000Z';
    const msg = 'API Error: Unable to connect to API: SSL certificate hostname mismatch';

    const hit = P.syntheticNetworkFromTail(jsonl(
      modelEntry('Avvio la preview.', '2026-12-27T09:09:00.000Z', 'u-m0'),
      syntheticEntry(msg, ts, 'u-syn-net'),
      { type: 'user', isSidechain: true, timestamp: '2026-12-27T09:10:30.000Z', message: { role: 'user', content: 'subagent turn' } },
      toolResultEntry('Command running in background', '2026-12-27T09:11:00.000Z'),
    ));
    expect(hit).toMatchObject({ chiave: 'u-syn-net', dal: ts, motivo: 'certificato/SSL' });
    expect(P.syntheticLimitFromTail(jsonl(syntheticEntry(msg, ts, 'u-syn-net')))).toBeUndefined();
    expect(P.syntheticStallFromTail(jsonl(syntheticEntry(msg, ts, 'u-syn-net')))).toMatchObject({ tipo: 'rete', chiave: 'u-syn-net' });

    // T849: voce `user` della conversazione principale dopo quella sintetica (`<task-notification>`, messaggio di altra
    // sessione, prompt) -> il turno nuovo è cominciato, non più fermo.
    const wakeupNotify = { type: 'user', timestamp: '2026-12-27T09:12:00.000Z', message: { role: 'user', content: '<task-notification>Command completed</task-notification>' } };
    expect(P.syntheticNetworkFromTail(jsonl(syntheticEntry(msg, ts, 'u-syn-net'), wakeupNotify))).toBeUndefined();
    expect(P.syntheticNetworkFromTail(jsonl(
      syntheticEntry(msg, ts, 'u-syn-net'),
      { type: 'user', timestamp: '2026-12-27T09:12:30.000Z', message: { role: 'user', content: 'Prompt successivo' } },
    ))).toBeUndefined();

    // Sintetica, sveglia, sintetica nuova -> torna fermo, con la chiave nuova.
    expect(P.syntheticNetworkFromTail(jsonl(
      syntheticEntry(msg, ts, 'u-syn-net'),
      wakeupNotify,
      syntheticEntry(msg, '2026-12-27T09:13:00.000Z', 'u-syn-net-2'),
    ))).toMatchObject({ chiave: 'u-syn-net-2', dal: '2026-12-27T09:13:00.000Z', motivo: 'certificato/SSL' });

    // Stessa frase scritta dal modello o in un tool_result -> ignorata (T423).
    expect(P.syntheticNetworkFromTail(jsonl(modelEntry(msg, ts)))).toBeUndefined();
    expect(P.syntheticNetworkFromTail(jsonl(modelEntry('Controllo i log.', ts), toolResultEntry(msg, ts)))).toBeUndefined();

    // Modello che ha già ripreso dopo il <synthetic> -> ignorato.
    expect(P.syntheticNetworkFromTail(jsonl(
      syntheticEntry(msg, ts, 'u-syn-net'),
      modelEntry('La rete è tornata, continuo.', '2026-12-27T09:15:00.000Z', 'u-m2'),
    ))).toBeUndefined();

    // Il limite continua ad avere precedenza sulla rete.
    const lim = P.syntheticStallFromTail(jsonl(syntheticEntry("You've hit your 5-hour limit · resets 10pm", ts, 'u-lim')));
    expect(lim?.tipo).toBe('limite');

    // Prompt di ripresa: dice di controllare il file di uscita del comando prima di rilanciarlo.
    expect(P.RESUME_STALLED_NETWORK).toMatch(/file di uscita del comando/i);
    expect(P.resumeNetworkPrompt([{ kind: 'test', comando: 'npm test' }])).toMatch(/file di uscita del comando/i);
  });

  it('segnala una volta, attende rete giù e 3 min di stabilità, lascia finire la suite fino a 2h, riprende preview/sconosciuto liberando il turno e notando il riavvio', async () => {
    const dir = tmp('quine-t847-unit-');
    const lock = path.join(dir, 'lock');
    const home = path.join(dir, 'home');
    const proj = path.join(home, '.claude', 'projects', 'proj-t847');
    fs.mkdirSync(proj, { recursive: true });
    fs.mkdirSync(lock, { recursive: true });

    const config = {
      ...JSON.parse(fs.readFileSync(path.resolve(__dirname, '../tools/pipeline/config.json'), 'utf8')),
      limiti: { provider: { claude: 3, agy: 2 }, conto: { claude: 1 }, modello: { claude: 3 } },
    };
    const t0 = Date.parse('2026-12-27T09:00:00.000Z');
    const ts0 = new Date(t0).toISOString();
    const convFor = (sess: string) => path.join(proj, `${sess}.jsonl`);

    // Quattro task sul conto claude (conto pieno: limiti.conto.claude = 1!):
    // T830: preview su turno browser; T831: suite su turno test; T832: comando sconosciuto (nessun turno); T833: riprende da solo.
    for (const [id, sess] of [['T830', 's830'], ['T831', 's831'], ['T832', 's832'], ['T833', 's833']]) {
      fs.writeFileSync(convFor(sess), jsonl(
        syntheticEntry('API Error: Unable to connect to API: SSL certificate hostname mismatch', ts0, `u-${id}`),
      ));
    }
    const runs: Record<string, any> = {
      T829: { id: 'T829', provider: 'claude', stato: 'in corso', pid: 4000, sessione: 's829', stima: 2, tentativi: 1, dir },
      T830: { id: 'T830', provider: 'claude', stato: 'in corso', pid: 4001, sessione: 's830', stima: 2, tentativi: 1, dir },
      T831: { id: 'T831', provider: 'claude', stato: 'in corso', pid: 4002, sessione: 's831', stima: 2, tentativi: 1, dir },
      T832: { id: 'T832', provider: 'claude', stato: 'in corso', pid: 4003, sessione: 's832', stima: 2, tentativi: 1, dir },
      T833: { id: 'T833', provider: 'claude', stato: 'in corso', pid: 4004, sessione: 's833', stima: 2, tentativi: 1, dir },
    };
    const aliveSet = new Set([4000, 4001, 4002, 4003, 4004, 6001, 6002]);
    const isAlive = (pid: number) => aliveSet.has(pid);
    const kill = (pid: number) => { aliveSet.delete(pid); };
    expect(P.tryTurn('browser', { chi: 'T830', pid: 6001, comando: 'npx vite preview --port 4173 --strictPort', arrivo: 100 }, { dir: lock, isAlive, nowMs: t0 }).taken).toBe(true);
    expect(P.tryTurn('test', { chi: 'T831', pid: 6002, comando: 'npm test', arrivo: 100 }, { dir: lock, isAlive, nowMs: t0 }).taken).toBe(true);

    // Rete giù in rete.json + sonda negativa.
    R.recordNetworkDown('claude', 'certificato/SSL', { stateDir: dir, config, nowMs: t0 });
    let netOnline = false;
    const probe = async () => (netOnline ? { ok: true, status: 405 } : { ok: false, motivo: 'certificato/SSL' });
    const said: string[] = [];
    const relaunched: Array<{ id: string; released: any[]; prompt: string }> = [];
    const relaunchRun = async (run: any, { hit }: any) => {
      const rel = (await import(/* @vite-ignore */ pathToFileURL(SCRIPT).href) as any).releaseTaskTurns(run.id, { dir: lock, kill, isAlive });
      const prompt = P.resumeNetworkPrompt(rel);
      delete run.reteInCorso;
      run.tentativi += 1;
      run.pid = 7000 + run.tentativi;
      run.reteRipreso = { chiave: hit.chiave, dal: hit.dal, alle: new Date().toISOString(), tentativo: run.tentativi };
      relaunched.push({ id: run.id, released: rel, prompt });
      return true;
    };
    const budgetOk = () => ({ claude: { residuo: 80, sessione: 80, letto: new Date(t0).toISOString(), contatori: [{ nome: 'session', finestra: '5h', residuo: 80 }] } });
    const runCheck = (nowMs: number, activeIds = ['T830', 'T831', 'T832', 'T833']) => P.checkStalledLimits({
      runs, activeIds, budget: budgetOk(), config, stateDir: dir, lock, home, nowMs, isAlive,
      sayFn: (l: string) => said.push(l), relaunchRun, probe,
    });

    // 1) Rete ancora giù: segna ciascuno una volta sola in diario, stato e PIANO.md, niente riprese.
    await runCheck(t0 + 10_000);
    expect(said).toEqual([
      'T830: fermo per la rete, riprende quando torna',
      'T831: fermo per la rete, riprende quando torna',
      'T832: fermo per la rete, riprende quando torna',
      'T833: fermo per la rete, riprende quando torna',
    ]);
    expect(P.stalledNetworkLines(runs)).toEqual(said);
    for (const line of said) expect(O.wakes(`[${ts0}] ${line}`)).toBe(false);
    expect(O.wakes(`[${ts0}] riprendo T830 su claude (Opus 5.6, sforzo high) dopo la rete in sottofondo in x (liberati turni: browser)`)).toBe(false);

    const q = { inCorso: [{ id: 'T830', title: 'Preview', provider: 'claude', estimate: 2 }], daIntegrare: [], pronti: [], daApprovare: [], daStimare: [], bloccati: [], inAttesa: [] };
    P.writePlan(q, budgetOk(), { stateDir: dir, config, runs });
    expect(fs.readFileSync(path.join(dir, 'PIANO.md'), 'utf8')).toContain('(fermo per la rete, riprende quando torna)');
    const W = (await import(/* @vite-ignore */ pathToFileURL(path.resolve(__dirname, '../tools/pipeline/web.mjs')).href)) as { renderHtml(): string };
    expect(W.renderHtml()).toContain('fermo per la rete · riprende quando torna');

    // Seconda voce <synthetic> mentre è ancora fermo (es. notifica in coda offline) -> non duplica il diario.
    fs.appendFileSync(convFor('s830'), jsonl(syntheticEntry('API Error: Connection error.', '2026-12-27T09:02:00.000Z', 'u-T830-2')));
    await runCheck(t0 + 2 * M);
    expect(said.filter((l) => l.startsWith('T830:'))).toHaveLength(1);
    expect(runs.T830.reteInCorso.dal).toBe(ts0);
    expect(relaunched).toEqual([]);

    // 2) T833 riprende da solo -> pulisce reteInCorso e non viene toccato.
    fs.appendFileSync(convFor('s833'), jsonl(modelEntry('Ripreso da solo!', '2026-12-27T09:03:00.000Z', 'u-auto')));
    await runCheck(t0 + 3 * M);
    expect(runs.T833.reteInCorso).toBeUndefined();

    // 3) Rete torna a t0 + 10m -> checkNetwork passa, si registra tornataAlle; prima di 3 minuti NON riprende.
    netOnline = true;
    const tBack = t0 + 10 * M;
    await R.checkNetwork('claude', { stateDir: dir, config, nowMs: tBack, probe, say: (l: string) => said.push(l) });
    await runCheck(tBack);
    expect(runs.T830.reteInCorso.tornataAlle).toBe(new Date(tBack).toISOString());
    expect(relaunched).toEqual([]);

    // Se la rete ricade prima dei 3 minuti, tornataAlle si azzera e riparte al prossimo ritorno.
    netOnline = false;
    await runCheck(tBack + 3 * M);
    expect(relaunched).toEqual([]);
    expect(runs.T830.reteInCorso.tornataAlle).toBeUndefined();

    // Rete torna stabilmente a tBack2: aspetta 3 minuti.
    netOnline = true;
    const tBack2 = tBack + 5 * M;
    await R.checkNetwork('claude', { stateDir: dir, config, nowMs: tBack2, probe, say: (l: string) => said.push(l) });
    await runCheck(tBack2 + 2 * M);
    expect(relaunched).toEqual([]);

    // 4) Passati 3 minuti: T830 (preview su browser) e T832 (sconosciuto) riprendono una sola volta e liberano browser;
    //    T831 (suite viva su turno test) è lasciato finire!
    await runCheck(tBack2 + 3 * M);
    expect(relaunched.map((x) => x.id)).toEqual(['T830', 'T832']);
    expect(P.holderOf('browser', { dir: lock, isAlive, nowMs: tBack2 + 3 * M })).toBeUndefined();
    expect(relaunched[0].prompt).toContain('turno browser (npx vite preview --port 4173 --strictPort)');
    expect(P.holderOf('test', { dir: lock, isAlive, nowMs: tBack2 + 3 * M })?.chi).toBe('T831');

    // Controllo subito dopo (prima che il modello scriva nel .jsonl): nessuna doppia ripresa su T830/T832.
    await runCheck(tBack2 + 4 * M);
    expect(relaunched.map((x) => x.id)).toEqual(['T830', 'T832']);

    // 5) Passate due ore da fermo (t0 + 2h): anche T831 che tiene turno test riprende comunque e libera test!
    await runCheck(t0 + 2 * H);
    expect(relaunched.map((x) => x.id)).toEqual(['T830', 'T832', 'T831']);
    expect(P.holderOf('test', { dir: lock, isAlive, nowMs: t0 + 2 * H })).toBeUndefined();
    expect(relaunched[2].prompt).toContain('turno test (npm test)');
  });

  it('non considera valido un entry.ultimo di verifica anteriore allo stallo e rispetta turni in attesa (test/typecheck/build)', async () => {
    const dir = tmp('quine-t847-attesa-');
    const lock = path.join(dir, 'lock');
    const home = path.join(dir, 'home');
    const proj = path.join(home, '.claude', 'projects', 'proj-t847-2');
    fs.mkdirSync(proj, { recursive: true });
    fs.mkdirSync(lock, { recursive: true });

    const config = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../tools/pipeline/config.json'), 'utf8'));
    const tOld = Date.parse('2026-12-27T08:00:00.000Z');
    const tDrop = Date.parse('2026-12-27T09:00:00.000Z');
    // Preesistente stato 'verifica' di un'ora prima (tOld < tDrop).
    R.writeNetworkState({ claude: { stato: 'verifica', caduta: new Date(tOld - M).toISOString(), ultimo: new Date(tOld).toISOString(), tentativi: 1, segnalataTornata: true } }, { stateDir: dir });

    const sess = 's840';
    fs.writeFileSync(path.join(proj, `${sess}.jsonl`), jsonl(
      syntheticEntry('API Error: Unable to connect to API: SSL certificate hostname mismatch', new Date(tDrop).toISOString(), 'u-840'),
    ));
    const runs: Record<string, any> = {
      T840: { id: 'T840', provider: 'claude', stato: 'in corso', pid: 4010, sessione: sess, stima: 1, tentativi: 1, dir },
    };
    const aliveSet = new Set([4010, 5000, 5001]);
    const isAlive = (pid: number) => aliveSet.has(pid);
    // Altro task tiene `typecheck`, T840 è in coda (`typecheck.attesa/`).
    expect(P.tryTurn('typecheck', { chi: 'T800', pid: 5000, comando: 'npm run typecheck', arrivo: 100 }, { dir: lock, isAlive, nowMs: tDrop }).taken).toBe(true);
    expect(P.tryTurn('typecheck', { chi: 'T840', pid: 5001, comando: 'npm run typecheck', arrivo: 200 }, { dir: lock, isAlive, nowMs: tDrop }).taken).toBe(false);

    const relaunched: string[] = [];
    const budget = { claude: { residuo: 90, sessione: 90, letto: new Date(tDrop).toISOString(), contatori: [{ nome: 'session', finestra: '5h', residuo: 90 }] } };
    // Al primo controllo (tDrop): deve ignorare `ultimo` di tOld, sondare da capo e fissare tornataAlle a tDrop.
    await P.checkStalledLimits({
      runs, activeIds: ['T840'], budget, config, stateDir: dir, lock, home, nowMs: tDrop, isAlive,
      sayFn: () => {}, relaunchRun: async (r: any) => { relaunched.push(r.id); return true; }, probe: async () => ({ ok: true }),
    });
    expect(runs.T840.reteInCorso.tornataAlle).toBe(new Date(tDrop).toISOString());
    expect(relaunched).toEqual([]);

    // Dopo 3 minuti aspetta ancora `typecheck` in coda -> lasciato finire.
    const rWait = await P.checkStalledLimits({
      runs, activeIds: ['T840'], budget, config, stateDir: dir, lock, home, nowMs: tDrop + 3 * M, isAlive,
      sayFn: () => {}, relaunchRun: async (r: any) => { relaunched.push(r.id); return true; }, probe: async () => ({ ok: true }),
    });
    expect(rWait.actions).toEqual([expect.objectContaining({ id: 'T840', action: 'waiting_background_turn' })]);
    expect(relaunched).toEqual([]);
  });

  it('T849: turno dei test appena liberato e sveglia già scritta -> nessun rilancio e segno tolto; senza sveglia, rilancio di oggi', async () => {
    const dir = tmp('quine-t849-wake-');
    const lock = path.join(dir, 'lock');
    const home = path.join(dir, 'home');
    const proj = path.join(home, '.claude', 'projects', 'proj-t849');
    fs.mkdirSync(proj, { recursive: true });
    fs.mkdirSync(lock, { recursive: true });

    const config = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../tools/pipeline/config.json'), 'utf8'));
    const t0 = Date.parse('2026-12-27T09:00:00.000Z');
    const ts0 = new Date(t0).toISOString();
    const msg = 'API Error: Unable to connect to API: SSL certificate hostname mismatch';

    const convWake = path.join(proj, 's849-wake.jsonl');
    const convNoWake = path.join(proj, 's849-nowake.jsonl');
    fs.writeFileSync(convWake, jsonl(syntheticEntry(msg, ts0, 'u-849-wake')));
    fs.writeFileSync(convNoWake, jsonl(syntheticEntry(msg, ts0, 'u-849-nowake')));

    const runs: Record<string, any> = {
      T849A: { id: 'T849A', provider: 'claude', stato: 'in corso', pid: 4101, sessione: 's849-wake', stima: 1, tentativi: 1, dir },
      T849B: { id: 'T849B', provider: 'claude', stato: 'in corso', pid: 4102, sessione: 's849-nowake', stima: 1, tentativi: 1, dir },
    };
    const aliveSet = new Set([4101, 4102, 6101]);
    const isAlive = (pid: number) => aliveSet.has(pid);
    const kill = (pid: number) => { aliveSet.delete(pid); };
    expect(P.tryTurn('test', { chi: 'T849A', pid: 6101, comando: 'npm test', arrivo: 100 }, { dir: lock, isAlive, nowMs: t0 }).taken).toBe(true);

    const budget = { claude: { residuo: 90, sessione: 90, letto: ts0, contatori: [{ nome: 'session', finestra: '5h', residuo: 90 }] } };
    const relaunched: string[] = [];
    const runCheck = (nowMs: number) => P.checkStalledLimits({
      runs, activeIds: ['T849A', 'T849B'], budget, config, stateDir: dir, lock, home, nowMs, isAlive,
      sayFn: () => {}, probe: async () => ({ ok: true }),
      relaunchRun: async (r: any, { hit }: any) => {
        delete r.reteInCorso;
        r.reteRipreso = { chiave: hit.chiave, dal: hit.dal, tentativo: ++r.tentativi };
        relaunched.push(r.id);
        return true;
      },
    });

    // Rilevamento iniziale (tornataAlle fissata a t0).
    await runCheck(t0);
    expect(runs.T849A.reteInCorso?.chiave).toBe('u-849-wake');
    expect(runs.T849B.reteInCorso?.chiave).toBe('u-849-nowake');

    // La suite finisce poco prima dei 3 minuti: libera il turno `test` e scrive la sveglia `<task-notification>` in T849A.
    P.releaseTaskTurns('T849A', { dir: lock, kill, isAlive });
    expect(P.holderOf('test', { dir: lock, isAlive, nowMs: t0 + 3 * M })).toBeUndefined();
    fs.appendFileSync(convWake, jsonl({
      type: 'user',
      timestamp: new Date(t0 + 3 * M - 1_000).toISOString(),
      message: { role: 'user', content: '<task-notification>suite finished</task-notification>' },
    }));

    const res = await runCheck(t0 + 3 * M);
    expect(res.actions).toEqual(expect.arrayContaining([
      { id: 'T849A', action: 'cleared' },
      expect.objectContaining({ id: 'T849B', action: 'resumed_network' }),
    ]));
    expect(runs.T849A.reteInCorso).toBeUndefined();
    expect(relaunched).toEqual(['T849B']);

    // Se la sveglia di T849A fallisce di nuovo sulla rete -> torna fermo con la nuova chiave!
    fs.appendFileSync(convWake, jsonl(syntheticEntry(msg, new Date(t0 + 4 * M).toISOString(), 'u-849-wake-2')));
    const res2 = await runCheck(t0 + 4 * M);
    expect(res2.actions).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'T849A', action: 'detected_network' }),
    ]));
    expect(runs.T849A.reteInCorso?.chiave).toBe('u-849-wake-2');
    expect(relaunched).toEqual(['T849B']);
  });

  it('prova con processo vero (preview su turno browser, suite su turno test, riavvio di esegui)', async () => {
    const dir = tmp('quine-t847-e2e-');
    const lock = path.join(dir, 'lock');
    const home = path.join(dir, 'home');
    const proj = path.join(home, '.claude', 'projects', 'prova-t847');
    fs.mkdirSync(proj, { recursive: true });
    fs.mkdirSync(lock, { recursive: true });

    let netOnline = false;
    const srv = http.createServer((_req, res) => {
      if (!netOnline) {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end('<!DOCTYPE html><html><body>Modem offline</body></html>');
      } else {
        res.writeHead(405, { 'Content-Type': 'application/json' });
        res.end('{"type":"error"}');
      }
    });
    servers.push(srv);
    await new Promise<void>((res) => srv.listen(0, '127.0.0.1', res));
    const probeUrl = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/v1/messages`;

    const fakeCli = path.join(dir, 'fake-claude-net.cjs');
    const sleeper = path.join(dir, 'sleeper.cjs');
    const suiteJob = path.join(dir, 'suite-job.cjs');
    const suiteFlag = path.join(dir, 'suite-done.flag');
    fs.writeFileSync(sleeper, 'setTimeout(() => {}, 120000);\n');
    fs.writeFileSync(suiteJob, `
const fs = require('node:fs');
const t = setInterval(() => {
  if (fs.existsSync(${JSON.stringify(suiteFlag)})) { clearInterval(t); process.exit(0); }
}, 100);
`);
    fs.writeFileSync(fakeCli, `
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const args = process.argv.slice(2);
const task = process.env.PIPELINE_TASK || 'TX';
const stateDir = process.env.PIPELINE_STATE;
const projDir = ${JSON.stringify(proj)};
const pipelineScript = ${JSON.stringify(SCRIPT)};
const sleeperScript = ${JSON.stringify(sleeper)};
const suiteScript = ${JSON.stringify(suiteJob)};
const resumeIdx = args.indexOf('--resume');
if (resumeIdx >= 0) {
  const sess = args[resumeIdx + 1];
  const promptIdx = args.indexOf('-p');
  fs.writeFileSync(path.join(stateDir, 'resume-' + task + '.json'), JSON.stringify({ sess, prompt: args[promptIdx + 1], args, pid: process.pid }));
  console.log(JSON.stringify({ type: 'result', is_error: false, session_id: sess, result: 'ESITO: fatto — ripreso dopo rete\\nCONFINE: infrastruttura' }));
  process.exit(0);
}
const sidIdx = args.indexOf('--session-id');
const sess = sidIdx >= 0 ? args[sidIdx + 1] : 'sess-' + task;
const turnKind = process.env.FAKE_TURN_KIND || 'browser';
const jobScript = turnKind === 'test' ? suiteScript : sleeperScript;
const runTurnArgs = [pipelineScript, 'turno', turnKind, '--', '"' + process.execPath + '"', '"' + jobScript + '"'];
let turnChild;
if (process.env.FAKE_DETACH_TURN === '1') {
  const launcher = path.join(stateDir, 'launch-turn-' + task + '.cjs');
  fs.writeFileSync(launcher, \`
    const fs = require('node:fs');
    const { spawn } = require('node:child_process');
    const c = spawn(process.execPath, \${JSON.stringify(runTurnArgs)}, { detached: true, stdio: 'ignore', windowsHide: true, env: { ...process.env, PIPELINE_TURNO_OGNI: '100' } });
    fs.writeFileSync(\${JSON.stringify(path.join(stateDir, 'child-' + task + '.json'))}, JSON.stringify({ cliPid: \${process.pid}, turnPid: c.pid, sess: \${JSON.stringify(sess)} }));
    c.unref();
    process.exit(0);
  \`);
  spawn(process.execPath, [launcher], { stdio: 'ignore', windowsHide: true, env: process.env });
} else {
  turnChild = spawn(process.execPath, runTurnArgs, {
    stdio: 'ignore',
    windowsHide: true,
    env: { ...process.env, PIPELINE_TURNO_OGNI: '100' },
  });
  fs.writeFileSync(path.join(stateDir, 'child-' + task + '.json'), JSON.stringify({ cliPid: process.pid, turnPid: turnChild.pid, sess }));
}
const conv = path.join(projDir, sess + '.jsonl');
const lockFile = path.join(process.env.PIPELINE_LOCK, turnKind + '.json');
const writeWhenHeld = () => {
  try {
    const h = JSON.parse(fs.readFileSync(lockFile, 'utf8'));
    if (h.chi === task) {
      const entry = {
        type: 'assistant',
        uuid: 'u-fake-net-' + task,
        timestamp: new Date().toISOString(),
        isApiErrorMessage: true,
        message: { model: '<synthetic>', role: 'assistant', content: [{ type: 'text', text: 'API Error: Unable to connect to API: SSL certificate hostname mismatch' }] },
      };
      fs.writeFileSync(conv, JSON.stringify(entry) + '\\n');
      return;
    }
  } catch { /* attende acquisizione turno */ }
  setTimeout(writeWhenHeld, 100);
};
writeWhenHeld();
if (turnChild && turnKind === 'test') {
  turnChild.on('close', () => {
    fs.appendFileSync(conv, JSON.stringify({
      type: 'assistant',
      uuid: 'u-awake-' + task,
      timestamp: new Date().toISOString(),
      message: { model: 'claude-opus-5-6', role: 'assistant', content: [{ type: 'text', text: 'Suite finita, proseguo.' }] },
    }) + '\\n');
    console.log(JSON.stringify({ type: 'result', is_error: false, session_id: sess, result: 'ESITO: fatto — suite finita da sola\\nCONFINE: infrastruttura' }));
    process.exit(0);
  });
}
setInterval(() => {}, 1000);
`);

    const finto = {
      cmd: process.execPath,
      args: [fakeCli],
      resume: ['--resume', '{sessione}'],
      sessioneNuova: ['--session-id', '{sessione}'],
      resetSettimanale: '',
      browser: true,
    };
    fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify({
      base: 'base-inesistente-t847',
      orchestratore: 'nessuno',
      maxParalleli: 4,
      limiti: { provider: { [process.execPath]: 4 }, conto: { finto: 1 }, modello: { finto: 4 } },
      riserva: 0,
      sogliaUnSolo: 0,
      attesaLimiteMinuti: 60,
      controlloSecondi: 1,
      usoSecondi: 3600,
      intervalloLanciMinuti: 0,
      approvazione: 'manuale',
      prompt: 'prova {id}',
      rete: { probeUrl, attesaInizialeMs: 250, attesaMassimaMs: 500 },
      providers: { finto },
    }));
    const letto = new Date().toISOString();
    fs.writeFileSync(path.join(dir, 'budget.json'), JSON.stringify({
      finto: { residuo: 80, sessione: 80, letto, aggiornato: letto, contatori: [{ nome: 'session', finestra: '5h', residuo: 80 }] },
    }));
    fs.writeFileSync(path.join(dir, 'backlog.md'), [
      '# Backlog', '',
      '### T990 · Occupa il conto — `da fare`', '- Pipeline: finto · stima 1% · approvato · priorità 1', '',
      '### T993 · Preview fermo su rete — `da fare`', '- Pipeline: finto · stima 1% · approvato · priorità 1', '',
      '### T994 · Suite fermo su rete — `da fare`', '- Pipeline: finto · stima 1% · approvato · priorità 2', '',
      '### T995 · Preview adottato dopo riavvio — `da fare`', '- Pipeline: finto · stima 1% · approvato · priorità 3', '',
    ].join('\n'));

    const env = {
      ...process.env,
      PIPELINE_STATE: dir,
      PIPELINE_CONFIG: path.join(dir, 'config.json'),
      PIPELINE_BACKLOG: path.join(dir, 'backlog.md'),
      PIPELINE_LOCK: lock,
      PIPELINE_TURNO: '',
      PIPELINE_RETE_MARGINE_MS: '300',
      USERPROFILE: home,
      HOME: home,
    };
    const diary = () => { try { return fs.readFileSync(path.join(dir, 'diario.md'), 'utf8'); } catch { return ''; } };
    const runs = () => JSON.parse(fs.readFileSync(path.join(dir, 'esecuzioni.json'), 'utf8'));
    const until = async (ok: () => boolean, ms = 25_000) => {
      for (const end = Date.now() + ms; !ok();) {
        if (Date.now() > end) throw new Error(`tempo scaduto\nDIARIO:\n${diary()}\nRUNS:\n${JSON.stringify(runs(), null, 2)}`);
        await new Promise((r) => setTimeout(r, 150));
      }
    };
    const runCmd = (...args: string[]) => spawnSync(process.execPath, [SCRIPT, ...args], { env, encoding: 'utf8' }).stdout;
    const spawnedPids: number[] = [];

    try {
      // --- Scenario A: processo vivo con preview su turno browser, rete prima giù poi su ---
      fs.writeFileSync(path.join(dir, 'esecuzioni.json'), JSON.stringify({
        T993: { id: 'T993', provider: 'finto', stima: 1, tentativi: 0, stato: 'sospeso', inizio: letto, fermoFino: '2026-01-01T00:00:00.000Z', dir },
      }));
      let outA = '';
      const childA = spawn(process.execPath, [SCRIPT, 'esegui', '--sempre', '--task', 'T993', '--max', '2'], {
        env: { ...env, FAKE_TURN_KIND: 'browser' },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      childA.stdout.on('data', (d) => { outA += d; });
      childA.stderr.on('data', (d) => { outA += d; });
      const endedA = new Promise<number>((resolve) => childA.on('close', (c) => resolve(c ?? -1)));

      await until(() => fs.existsSync(path.join(dir, 'child-T993.json')));
      const infoA = JSON.parse(fs.readFileSync(path.join(dir, 'child-T993.json'), 'utf8'));
      spawnedPids.push(infoA.cliPid, infoA.turnPid);
      await until(() => P.holderOf('browser', { dir: lock })?.chi === 'T993');
      await until(() => diary().includes('T993: fermo per la rete, riprende quando torna'));
      // Rete ancora giù per >1s: non uccide né riprende T993, `stato` lo segnala.
      await new Promise((r) => setTimeout(r, 1200));
      expect(P.alive(infoA.cliPid)).toBe(true);
      expect(runs().T993.stato).toBe('in corso');
      expect(runCmd('stato')).toContain('T993: fermo per la rete, riprende quando torna');

      // Rete torna: passato il margine, ferma CLI+preview, libera turno browser e riprende con `--resume`.
      netOnline = true;
      await until(() => runs().T993?.stato === 'finito', 25_000);
      expect(runs().T993.esito).toContain('ESITO: fatto — ripreso dopo rete');
      expect(runs().T993.tentativi).toBe(2);
      expect((diary().match(/T993: fermo per la rete, riprende quando torna/g) ?? []).length).toBe(1);
      await until(() => !P.alive(infoA.cliPid) && !P.alive(infoA.turnPid), 5_000);
      expect(P.holderOf('browser', { dir: lock })).toBeUndefined();
      const resumedA = JSON.parse(fs.readFileSync(path.join(dir, 'resume-T993.json'), 'utf8'));
      expect(resumedA.sess).toBe(infoA.sess);
      expect(resumedA.prompt).toContain('turno browser');

      runCmd('ferma', '--ora');
      expect(await Promise.race([endedA, new Promise<number>((r) => setTimeout(() => r(-2), 15_000))]), outA).toBe(0);

      // --- Scenario B + C (dopo riavvio di orchestra): T994 tiene `turno test` (lasciato finire), T995 tiene `turno browser` orfanato (ripreso con conto pieno T990) ---
      const holder = spawn(process.execPath, [sleeper], { detached: true, stdio: 'ignore', windowsHide: true });
      spawnedPids.push(holder.pid!);

      const sess994 = 'sess-t994-suite';
      const cli994 = spawn(process.execPath, [fakeCli, '--session-id', sess994], {
        cwd: dir, detached: true, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
        env: { ...env, PIPELINE_TASK: 'T994', FAKE_TURN_KIND: 'test' },
      });
      spawnedPids.push(cli994.pid!);
      let log994 = '';
      cli994.stdout.on('data', (d) => { log994 += d; });
      cli994.stderr.on('data', (d) => { log994 += d; });
      await until(() => fs.existsSync(path.join(dir, 'child-T994.json')));
      const info994 = JSON.parse(fs.readFileSync(path.join(dir, 'child-T994.json'), 'utf8'));
      spawnedPids.push(info994.turnPid);
      await until(() => P.holderOf('test', { dir: lock })?.chi === 'T994');

      const sess995 = 'sess-t995-ext';
      const cli995 = spawn(process.execPath, [fakeCli, '--session-id', sess995], {
        cwd: dir, detached: true, stdio: 'ignore', windowsHide: true,
        env: { ...env, PIPELINE_TASK: 'T995', FAKE_TURN_KIND: 'browser', FAKE_DETACH_TURN: '1' },
      });
      spawnedPids.push(cli995.pid!);
      await until(() => fs.existsSync(path.join(dir, 'child-T995.json')));
      const info995 = JSON.parse(fs.readFileSync(path.join(dir, 'child-T995.json'), 'utf8'));
      spawnedPids.push(info995.turnPid);
      await until(() => P.holderOf('browser', { dir: lock })?.chi === 'T995');

      const log994File = path.join(dir, 'log', 'T994.1.log');
      fs.mkdirSync(path.dirname(log994File), { recursive: true });
      cli994.on('close', () => fs.writeFileSync(log994File, log994));

      fs.writeFileSync(path.join(dir, 'esecuzioni.json'), JSON.stringify({
        T990: { id: 'T990', provider: 'finto', stima: 1, tentativi: 1, stato: 'in corso', pid: holder.pid, sessione: 's990', inizio: letto, dir },
        T994: { id: 'T994', provider: 'finto', stima: 1, tentativi: 1, stato: 'in corso', pid: cli994.pid, sessione: sess994, log: log994File, inizio: letto, dir },
        T995: { id: 'T995', provider: 'finto', stima: 1, tentativi: 1, stato: 'in corso', pid: cli995.pid, sessione: sess995, inizio: letto, dir },
      }));

      let outBC = '';
      const childBC = spawn(process.execPath, [SCRIPT, 'esegui', '--sempre', '--max', '4'], {
        env,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      childBC.stdout.on('data', (d) => { outBC += d; });
      childBC.stderr.on('data', (d) => { outBC += d; });
      const endedBC = new Promise<number>((resolve) => childBC.on('close', (c) => resolve(c ?? -1)));

      // T995 (preview orfanato) viene fermato col suo figlio, libera `browser` e riprende anche con conto pieno!
      await until(() => runs().T995?.stato === 'finito', 25_000);
      expect(runs().T995.esito).toContain('ESITO: fatto — ripreso dopo rete');
      expect(runs().T995.tentativi).toBe(2);
      await until(() => !P.alive(cli995.pid!) && !P.alive(info995.turnPid), 5_000);
      expect(P.holderOf('browser', { dir: lock })).toBeUndefined();
      expect(JSON.parse(fs.readFileSync(path.join(dir, 'resume-T995.json'), 'utf8')).sess).toBe(sess995);

      // T994 (suite su `turno test`) è ancora vivo e non è stato toccato!
      expect(runs().T994.stato).toBe('in corso');
      expect(runs().T994.tentativi).toBe(1);
      expect(P.alive(cli994.pid!)).toBe(true);
      expect(P.holderOf('test', { dir: lock })?.chi).toBe('T994');

      // La suite finisce: sveglia il modello e chiude T994 da sé senza `--resume`.
      fs.writeFileSync(suiteFlag, 'done');
      await until(() => runs().T994?.stato === 'finito', 25_000);
      expect(runs().T994.esito).toContain('ESITO: fatto — suite finita da sola');
      expect(runs().T994.tentativi).toBe(1);
      expect(fs.existsSync(path.join(dir, 'resume-T994.json'))).toBe(false);
      expect(runs().T990.stato).toBe('in corso');

      runCmd('ferma', '--ora');
      expect(await Promise.race([endedBC, new Promise<number>((r) => setTimeout(() => r(-2), 15_000))]), outBC).toBe(0);
    } finally {
      spawnSync(process.execPath, [SCRIPT, 'ferma', '--ora'], { env });
      for (const pid of spawnedPids) if (P.alive(pid)) P.killTree(pid);
    }
  }, 90_000);
});
