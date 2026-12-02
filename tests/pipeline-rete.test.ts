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
  isNetworkDown(key: string, opts: unknown): boolean;
  recordNetworkDown(key: string, motivo: string, opts?: unknown): Record<string, any>;
  checkNetwork(key: string, opts?: unknown): Promise<{ ok: boolean; checked: boolean; entry?: Record<string, any> }>;
  confirmNetworkUp(key: string, opts?: unknown): boolean;
  describeNetwork(opts?: unknown): string[];
};

type Pipeline = {
  cliSaid(output: string): string;
  finish(run: Record<string, any>, result: { code: number | null; text: string; log: string }, runs: Record<string, any>, saveRuns: (...ids: string[]) => void, opts?: Record<string, unknown>): void;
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
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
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
