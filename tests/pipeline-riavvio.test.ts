import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

// La configurazione viva, lo sforzo dell'orchestratore e il riavvio della pipeline (T765, ADR-0408).

type Config = Record<string, any>;
type Task = { id: string; status: string; deps?: string[] };
type Restart = { t: string; dopo?: string; chi?: string };
type Pipeline = {
  configError(c: unknown): string | undefined;
  refreshConfig(o: { file: string; config: Config; say: (line: string) => void }): { changed: string[]; error?: string };
  launchArgs(t: Config, run?: Config, o?: Config): string[];
  launch(t: Config, run: Config, save?: () => void, o?: Config): Promise<unknown>;
  effortLevel(conf: Config, sforzo?: string): string | undefined;
  restartReady(req: Restart | undefined, runs?: Config, tasks?: Task[]): boolean;
  restartPath(id: string, tasks: Task[]): Set<string>;
  describeRestart(req: Restart, runs?: Config, tasks?: Task[]): string;
  parseRestartArgs(args: string[]): { dopo?: string; annulla?: boolean; chi?: string };
  requestRestart(o: Config): { richiesta: Restart; descrizione: string };
  cancelRestart(o: Config): boolean;
  wantsRestart(text: string, id: string): boolean;
  integrateTask(id: string, opts: Config): { ok: boolean; message: string; riavvio?: boolean };
  shutdownSummary(record: unknown, runs: Config): string[];
};
type Orchestra = {
  turnArgs(provider: string, sessione: string | undefined, prompt: string, config?: Config): string[];
  pipelineCommand(testo: string, opts?: Config): string | undefined;
  relaunchArgs(o?: { agente?: string; porta?: number }): string[];
  relaunch(o: Config): Promise<{ ok: boolean; motivo?: string; pid?: number; log: string }>;
  waitForExit(pid: number | undefined, o?: { timeoutMs?: number; every?: number; isAlive?: (pid: number) => boolean }): Promise<boolean>;
  startPage(s: Config, reason: string, opts?: Config): string;
  wakes(line: string): boolean;
};
type Web = { handleApi(method: string, url: string, body?: unknown, opts?: Config): { status: number; data: any }; renderHtml(): string };

const TOOLS = path.resolve(__dirname, '../tools/pipeline');
const load = async <T>(file: string) => (await import(/* @vite-ignore */ pathToFileURL(path.join(TOOLS, file)).href)) as T;
const fixture = (): Config => JSON.parse(fs.readFileSync(path.resolve(__dirname, 'fixtures/pipeline-config.json'), 'utf8'));
let P: Pipeline;
let O: Orchestra;
let W: Web;
beforeAll(async () => {
  P = await load<Pipeline>('pipeline.mjs');
  O = await load<Orchestra>('orchestra.mjs');
  W = await load<Web>('web.mjs');
});

const dirs: string[] = [];
const tmp = () => { const d = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'quine-riavvio-'))); dirs.push(d); return d; };
afterEach(() => {
  for (const d of dirs.splice(0)) try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* a log still open */ }
});
const readJson = (file: string): any => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return undefined; } };
const writeJson = (file: string, v: unknown) => fs.writeFileSync(file, JSON.stringify(v, null, 2));
const modelArg = (args: string[]) => args[args.indexOf('--model') + 1];
const setModel = (conf: Config, id: string) => { conf.args[conf.args.indexOf('--model') + 1] = id; };
const isAlive = (pid?: number) => { try { process.kill(pid!, 0); return Boolean(pid); } catch { return false; } };
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async (ok: () => boolean | Promise<boolean>, ms = 30_000, why = () => '') => {
  for (const end = Date.now() + ms; !(await ok());) {
    if (Date.now() > end) throw new Error(`tempo scaduto\n${why()}`);
    await pause(150);
  }
};

describe('config.json riletto a ogni giro (T765)', () => {
  const world = () => {
    const file = path.join(tmp(), 'config.json');
    const config = fixture();
    writeJson(file, config);
    const said: string[] = [];
    return { file, config, said, read: () => P.refreshConfig({ file, config, say: (l) => said.push(l) }) };
  };

  it('modelli, argomenti, sforzo e limiti entrano nello stesso oggetto, con una riga nel diario', () => {
    const w = world();
    expect(w.read().changed).toEqual([]);
    const next = fixture();
    setModel(next.providers.claude, 'claude-nuovo');
    next.providers.nuovo = { ...next.providers.claude, orchestrabile: false };
    next.limiti.conto = { claude: 2 };
    next.orchestra.sforzo = 'max';
    next.riserva = 7;
    writeJson(w.file, next);
    expect(w.read().changed).toEqual(expect.arrayContaining(['orchestra.sforzo', 'providers.claude', 'providers.nuovo', 'riserva']));
    expect(w.config).toEqual(next);
    expect(w.said).toHaveLength(1);
    expect(w.said[0]).toMatch(/^config\.json riletto \(.*providers\.claude/);
    expect(O.wakes(w.said[0])).toBe(false);
    w.read();
    expect(w.said).toHaveLength(1); // non a ogni giro
    // Il lancio e il turno dopo li prendono.
    expect(P.launchArgs({ id: 'T1', provider: 'claude' }, {}, { config: w.config })).toContain('claude-nuovo');
    expect(O.turnArgs('claude', undefined, 'ciao', w.config)).toEqual(expect.arrayContaining(['claude-nuovo', '--effort', 'max']));
    // Anche ciò che il file toglie.
    delete next.providers.nuovo;
    delete next.turni;
    writeJson(w.file, next);
    w.read();
    expect(w.config).toEqual(next);
  });

  it('un file rotto o che non reggerebbe lascia la configurazione di prima, con una riga sola', () => {
    const w = world();
    const before = structuredClone(w.config);
    fs.writeFileSync(w.file, '<<<<<<< HEAD\n{ "base": ');
    expect(w.read().error).toMatch(/JSON rotto/);
    expect(w.read().error).toMatch(/JSON rotto/);
    expect(w.config).toEqual(before);
    expect(w.said).toHaveLength(1);
    expect(w.said[0]).toMatch(/non vale .*resto sulla configurazione di prima/);
    const bad: [string, (c: Config) => void][] = [
      ['controlloSecondi', (c) => { delete c.controlloSecondi; }],
      ['controlloSecondi', (c) => { c.controlloSecondi = 0; }],
      ['maxParalleli', (c) => { c.maxParalleli = 'tre'; }],
      ['providers', (c) => { c.providers = {}; }],
      ['providers.claude.args', (c) => { c.providers.claude.args = '--model x'; }],
      ['providers.claude.contatori', (c) => { c.providers.claude.contatori = '('; }],
      ['limiti.conto.claude', (c) => { c.limiti.conto = { claude: -1 }; }],
      ['limiti.browser', (c) => { c.limiti.browser = -1; }],
      ['limiti.avanzoFinestra.claude', (c) => { c.limiti.avanzoFinestra = { claude: -5 }; }],
      ['limiti.guardiaFinestra.claude', (c) => { c.limiti.guardiaFinestra = { claude: 'x' }; }],
      ['providers.claude.ritmoSessione', (c) => { c.providers.claude.ritmoSessione = -1; }],
      ['orchestra.sforzo', (c) => { c.orchestra.sforzo = 'extra'; }],
    ];
    for (const [what, spoil] of bad) {
      const c = fixture();
      spoil(c);
      writeJson(w.file, c);
      expect(w.read().error, what).toContain(what);
      expect(w.config).toEqual(before);
    }
    fs.rmSync(w.file);
    expect(w.read().error).toMatch(/non si apre/);
    writeJson(w.file, before);
    expect(w.read()).toEqual({ changed: [] });
    expect(w.said.at(-1)).toBe('config.json vale di nuovo');
  });

  it('la configurazione vera e la copia dei test reggono', () => {
    expect(P.configError(fixture())).toBeUndefined();
    expect(P.configError(readJson(path.join(TOOLS, 'config.json')))).toBeUndefined();
    expect(P.configError([])).toBeDefined();
  });

  it('un task ripreso resta col modello con cui è partito, uno nuovo prende quello di adesso', async () => {
    const dir = tmp();
    const config = fixture();
    const old = modelArg(config.providers.claude.args);
    const run: Config = { id: 'T1', provider: 'claude', dir, tentativi: 1 };
    const child = { pid: 1, on: (what: string, f: (c: number) => void) => { if (what === 'close') f(0); } };
    let args: string[] = [];
    const go = () => P.launch({ id: 'T1', provider: 'claude' }, run, () => {}, { config, logs: dir, stateDir: dir, repo: dir, spawn: (_: string, a: string[]) => { args = a; return child; } });
    await go();
    expect(modelArg(args)).toBe(old);
    expect(run.modello).toBe(old);
    setModel(config.providers.claude, 'claude-nuovo');
    await go(); // ha una sessione: è una ripresa
    expect(args).toContain('--resume');
    expect(modelArg(args)).toBe(old);
    expect(modelArg(P.launchArgs({ id: 'T2', provider: 'claude' }, { dir, branch: 'task/T2' }, { config }))).toBe('claude-nuovo');
  });
});

describe('lo sforzo dell\'orchestratore (T765)', () => {
  it('va in ogni turno: --effort su Claude, il suffisso del modello su agy, niente dove non si sceglie', () => {
    const config = fixture();
    delete config.orchestra.sforzo;
    const first = O.turnArgs('claude', undefined, 'ciao', config);
    expect(first[first.indexOf('--effort') + 1]).toBe('high'); // il predefinito
    expect(first).not.toContain('--chrome');
    expect(first.slice(-2)).toEqual(['-p', 'ciao']);
    config.orchestra.sforzo = 'xhigh';
    const resumed = O.turnArgs('claude', 's-1', 'ciao', config);
    expect(resumed[resumed.indexOf('--effort') + 1]).toBe('xhigh');
    expect(resumed[resumed.indexOf('--resume') + 1]).toBe('s-1');
    expect(modelArg(O.turnArgs('neon', undefined, 'x', config))).toMatch(/-xhigh$/);
    config.orchestra.sforzo = 'max';
    expect(modelArg(O.turnArgs('argon', undefined, 'x', config))).toMatch(/-high$/); // argon non ha di più
    expect(O.turnArgs('argon', undefined, 'x', config)).not.toContain('--effort');
    expect(modelArg(O.turnArgs('orchestrator', undefined, 'x', config))).toBe(modelArg(config.providers.orchestrator.args));
    expect(P.effortLevel(config.providers.orchestrator, 'max')).toBeUndefined();
    expect(P.effortLevel(config.providers.claude, 'extra')).toBe('xhigh');
  });

  it('la pagina e la chat lo scrivono in config.json e mostrano quello attivo', () => {
    const repo = tmp();
    const file = path.join(repo, 'tools', 'pipeline', 'config.json');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const config = fixture();
    writeJson(file, config);
    const opts = { repo, config };
    const bar = () => W.handleApi('GET', '/api/stato', undefined, opts).data.orchestratore;
    expect(bar()).toMatchObject({ sforzo: 'high' });
    expect(W.handleApi('POST', '/api/config', { sforzoOrchestratore: 'max' }, opts)).toMatchObject({ status: 200, data: { sforzoOrchestratore: 'max' } });
    expect(readJson(file).orchestra).toEqual({ ...fixture().orchestra, sforzo: 'max' });
    expect(readJson(file).abbonamenti).toEqual(fixture().abbonamenti);
    expect(W.handleApi('POST', '/api/chat', { testo: '/sforzo medium' }, opts)).toMatchObject({ status: 200, data: { risposta: expect.stringContaining('sforzo medium dal prossimo turno') } });
    expect(config.orchestra.sforzo).toBe('medium');
    expect(readJson(file).orchestra.sforzo).toBe('medium');
    for (const wrong of ['extra', 'tanto']) expect(W.handleApi('POST', '/api/config', { sforzoOrchestratore: wrong }, opts).status).toBe(400);
    expect(W.handleApi('POST', '/api/chat', { testo: '/sforzo tanto' }, opts).status).toBe(400);
    expect(O.pipelineCommand('/sforzo', opts)).toBe('sforzo dell\'orchestratore: medium');
    expect(O.pipelineCommand('ciao', opts)).toBeUndefined();
    config.orchestratore = 'claude';
    expect(bar()).toMatchObject({ provider: 'claude', sforzo: 'medium', sforzoEffettivo: 'medium' });
    // Un file che qualcuno sta scrivendo male non si sovrascrive.
    fs.writeFileSync(file, '{ rotto');
    expect(W.handleApi('POST', '/api/config', { sforzoOrchestratore: 'low' }, opts).status).toBe(400);
    expect(fs.readFileSync(file, 'utf8')).toBe('{ rotto');
    const html = W.renderHtml();
    for (const e of ['low', 'medium', 'high', 'xhigh', 'max']) expect(html).toContain(`<option value="${e}">sforzo ${e}</option>`);
    expect(html).toContain('id="btn-riavvia"');
  });
});

describe('riavvia --dopo [Txx]: la richiesta (T765)', () => {
  const tasks: Task[] = [
    { id: 'T1', status: 'fatto', deps: [] },
    { id: 'T2', status: 'da fare', deps: ['T1', 'T3'] },
    { id: 'T3', status: 'da fare', deps: [] },
    { id: 'T4', status: 'da fare', deps: ['T2'] },
  ];
  const t = '2026-12-23T10:00:00.000Z';

  it('gli argomenti', () => {
    expect(P.parseRestartArgs(['--dopo'])).toEqual({});
    expect(P.parseRestartArgs(['--dopo', 'T765', '--chi', 'autore'])).toEqual({ dopo: 'T765', chi: 'autore' });
    expect(P.parseRestartArgs(['dopo', 'T12a'])).toEqual({ dopo: 'T12a' });
    expect(P.parseRestartArgs(['--annulla'])).toEqual({ annulla: true });
    for (const wrong of [[], ['--ora'], ['--dopo', '765'], ['--dopo', '--annulla']]) expect(() => P.parseRestartArgs(wrong), wrong.join(' ')).toThrow(/Uso: riavvia/);
  });

  it('senza task è pronto, con un task aspetta che sia integrato; intanto parte solo ciò che gli serve', () => {
    expect(P.restartReady({ t }, {}, tasks)).toBe(true);
    expect(P.restartReady({ t, dopo: 'T1' }, {}, tasks)).toBe(true);
    expect(P.restartReady({ t, dopo: 'T3' }, { T3: { stato: 'finito' } }, tasks)).toBe(false);
    // Una vecchia integrazione di un task riaperto non vale.
    expect(P.restartReady({ t, dopo: 'T3' }, { T3: { stato: 'finito', integrato: t } }, tasks)).toBe(false);
    expect(P.restartReady({ t, dopo: 'T3' }, { T3: { stato: 'finito', integrato: t } }, [{ id: 'T3', status: 'fatto' }])).toBe(true);
    expect([...P.restartPath('T2', tasks)].sort()).toEqual(['T2', 'T3']);
    expect(P.restartPath('T1', tasks).size).toBe(0);
    const line = P.describeRestart({ t, dopo: 'T2' }, { T9: { id: 'T9', stato: 'in corso' } }, tasks);
    expect(line).toContain('aspetta la fine di T9 e che T2 sia integrato (da fare)');
    expect(P.describeRestart({ t }, {}, tasks)).toContain('parte al prossimo controllo');
  });

  it('si chiede solo a una orchestra accesa che la sa fare, e si annulla', () => {
    const stateDir = tmp();
    const backlog = path.join(stateDir, 'backlog.md');
    fs.writeFileSync(backlog, '### T5 · Uno — `da fare`\n- Fare: x.\n');
    const opts = { stateDir, backlog };
    const owner = (o?: Config) => writeJson(path.join(stateDir, 'processo.json'), { pid: process.pid, ...o });
    expect(() => P.requestRestart(opts)).toThrow(/Nessuna pipeline accesa/);
    owner();
    expect(() => P.requestRestart(opts)).toThrow(/non sa riavviarsi/); // un processo di prima di T765
    owner({ comando: 'esegui' });
    expect(() => P.requestRestart(opts)).toThrow(/non sa riavviarsi/);
    owner({ comando: 'orchestra' });
    expect(() => P.requestRestart({ ...opts, dopo: 'T6' })).toThrow(/T6 non è nel backlog/);
    expect(P.requestRestart({ ...opts, dopo: 'T5', chi: 'autore' }).descrizione).toContain('riavvia --dopo T5');
    expect(readJson(path.join(stateDir, 'riavvio.json'))).toMatchObject({ dopo: 'T5', chi: 'autore' });
    expect(P.cancelRestart(opts)).toBe(true);
    expect(P.cancelRestart(opts)).toBe(false);
    expect(fs.existsSync(path.join(stateDir, 'riavvio.json'))).toBe(false);
    // La chat e la pagina: la stessa richiesta.
    expect(W.handleApi('POST', '/api/chat', { testo: '/riavvia dopo T5' }, opts).data.risposta).toContain('riavvia --dopo T5');
    expect(W.handleApi('POST', '/api/chat', { testo: '/riavvia annulla' }, opts).data.risposta).toBe('riavvio annullato');
    expect(W.handleApi('POST', '/api/riavvia', {}, opts)).toMatchObject({ status: 200, data: { ok: true } });
    expect(W.handleApi('GET', '/api/stato', undefined, opts).data.riavvio.descrizione).toContain('riavvia --dopo');
    expect(W.handleApi('POST', '/api/riavvia', { annulla: true }, opts).data).toEqual({ ok: true, annullato: true });
    expect(W.handleApi('POST', '/api/riavvia', { dopo: '../x' }, opts).status).toBe(400);
    writeJson(path.join(stateDir, 'arresto.json'), { modo: 'dopo', t });
    expect(() => P.requestRestart(opts)).toThrow(/spegnendo/);
  });

  it('un task con «Riavvio: sì» lo ricorda a chi lo integra, e sveglia l\'orchestratore', () => {
    const text = '### T5 · Uno — `da fare`\n- Fare: x.\n- Riavvio: sì\n\n### T6 · Due — `da fare`\n- Fare: x.\n- Riavvio: no\n\n### T7 · Tre — `da fare`\n- Fare: x.\n';
    expect(['T5', 'T6', 'T7'].map((id) => P.wantsRestart(text, id))).toEqual([true, false, false]);
    const repo = tmp();
    const git = (...args: string[]) => { const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); };
    fs.mkdirSync(path.join(repo, 'docs', 'plans'), { recursive: true });
    fs.mkdirSync(path.join(repo, 'docs', 'adr'), { recursive: true });
    fs.writeFileSync(path.join(repo, 'docs', 'plans', 'backlog.md'), text);
    fs.writeFileSync(path.join(repo, 'docs', 'adr', 'README.md'), '# ADR\n');
    fs.writeFileSync(path.join(repo, '.gitignore'), '.pipeline/\ndocs/pipeline/\n');
    git('init', '-q', '-b', 'base');
    git('config', 'user.email', 'prova@example.com');
    git('config', 'user.name', 'Prova');
    git('config', 'commit.gpgsign', 'false');
    git('add', '-A');
    git('commit', '-qm', 'inizio');
    for (const id of ['T5', 'T7']) {
      git('checkout', '-q', '-b', `task/${id}`);
      fs.writeFileSync(path.join(repo, `${id}.txt`), id);
      git('add', '-A');
      git('commit', '-qm', id);
      git('checkout', '-q', 'base');
    }
    const opts = { repo, config: { ...fixture(), base: 'base' } };
    const r = P.integrateTask('T5', opts);
    expect(r).toMatchObject({ ok: true, riavvio: true });
    expect(r.message).toContain('chiede il riavvio: `riavvia --dopo`');
    expect(O.wakes(r.message)).toBe(true);
    const plain = P.integrateTask('T7', opts);
    expect(plain.ok).toBe(true);
    expect(plain.riavvio).toBeUndefined();
    expect(plain.message).not.toContain('riavvi');
  }, 30_000);

  it('la pagina di avvio dice il riavvio', () => {
    const lines = P.shutdownSummary({ t, modo: 'dopo', riavvio: { dopo: 'T5' }, chi: 'autore', interrotti: [], finitiNellAttesa: [], inCorso: [], sospesi: [] }, {});
    expect(lines[0]).toMatch(/^- Riavviata il .*riavvia --dopo T5/);
    const page = O.startPage({ epoca: 2, provider: 'claude', riavvio: lines }, 'riavvio della pipeline', { chat: [], quadro: path.join(tmp(), 'nessuno.md') });
    expect(page).toContain('## Il riavvio della pipeline (ADR-0408)');
    expect(page).not.toContain('Lo spegnimento di prima');
  });

  it('gli argomenti del processo nuovo; uno che muore o non risponde non resta e dice cosa mancava', async () => {
    expect(O.relaunchArgs({ agente: 'neon', porta: 4243 })).toEqual(['orchestra', '--agente', 'neon', '--porta', '4243']);
    expect(O.relaunchArgs()).toEqual(['orchestra']);
    const stateDir = tmp();
    const script = path.join(stateDir, 'finto.cjs');
    // Caso 1: manca il processo (esce subito).
    fs.writeFileSync(script, 'process.exit(3);');
    expect(await O.relaunch({ args: [], script, stateDir, waitMs: 10_000, every: 50 })).toMatchObject({ ok: false, motivo: 'il processo è uscito col codice 3' });
    // Caso 2: vivo ma non scrive processo.json.
    const pidFile = path.join(stateDir, 'pid.json');
    fs.writeFileSync(script, `require('fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid)); setInterval(() => {}, 1000);`);
    expect(await O.relaunch({ args: [], script, stateDir, waitMs: 2_000, every: 50 })).toMatchObject({ ok: false, motivo: expect.stringMatching(/non risponde.*manca processo\.json/) });
    const pid = readJson(pidFile);
    expect(pid).toBeGreaterThan(0);
    await until(() => !isAlive(pid));
    // Caso 3: vivo e scrive processo.json, ma la pagina non risponde sulla porta.
    const procFile = path.join(stateDir, 'processo.json');
    fs.writeFileSync(script, `require('fs').writeFileSync(${JSON.stringify(procFile)}, JSON.stringify({ pid: process.pid })); setInterval(() => {}, 1000);`);
    expect(await O.relaunch({ args: [], porta: 45999, script, stateDir, answersFn: async () => false, waitMs: 2_000, every: 50 })).toMatchObject({
      ok: false, motivo: expect.stringMatching(/non risponde.*manca la pagina sulla porta 45999/),
    });
    const pid2 = readJson(procFile)?.pid;
    expect(pid2).toBeGreaterThan(0);
    await until(() => !isAlive(pid2));
    // waitForExit: ritorna subito per pid assente/1/proprio/morto, aspetta finché vivo, si ferma al tetto.
    expect(await O.waitForExit(undefined)).toBe(true);
    expect(await O.waitForExit(1)).toBe(true);
    expect(await O.waitForExit(process.pid)).toBe(true);
    let checks = 0;
    expect(await O.waitForExit(999_999, { timeoutMs: 1_000, every: 20, isAlive: () => ++checks < 3 })).toBe(true);
    expect(checks).toBe(3);
    expect(await O.waitForExit(999_999, { timeoutMs: 80, every: 20, isAlive: () => true })).toBe(false);
  }, 30_000);
});

// Un'`orchestra` vera, da una copia degli script in un repository suo, con una CLI finta, uno stato, un backlog e una porta suoi.
describe('orchestra che si riavvia (T765)', () => {
  const freePort = () => new Promise<number>((resolve) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address() as net.AddressInfo; s.close(() => resolve(port)); });
  });
  const world = async () => {
    const root = tmp();
    const repo = path.join(root, 'repo');
    const tools = path.join(repo, 'tools', 'pipeline');
    fs.mkdirSync(tools, { recursive: true });
    for (const f of fs.readdirSync(TOOLS).filter((x) => x.endsWith('.mjs'))) fs.copyFileSync(path.join(TOOLS, f), path.join(tools, f));
    const script = path.join(tools, 'pipeline.mjs');
    const dir = path.join(root, 'stato');
    fs.mkdirSync(dir);
    // La CLI finta: un task dorme e dà il suo esito, un turno dell'orchestratore risponde subito; scrive con che argomenti è chiamata.
    const calls = path.join(root, 'chiamate.txt');
    const cli = path.join(root, 'cli.cjs');
    fs.writeFileSync(cli, [
      `require('fs').appendFileSync(${JSON.stringify(calls)}, process.argv.slice(2, 4).join(' ') + ';');`,
      "const task = process.argv.includes('--task');",
      "setTimeout(() => console.log(JSON.stringify({ session_id: 'conv', result: task ? 'ESITO: fatto — prova' : 'ricevuto' })), task ? 4000 : 50);",
    ].join('\n'));
    const cliConf = { cmd: process.execPath, resume: ['--resume', '{sessione}'], resetSettimanale: '' };
    const conf = {
      base: 'base', orchestratore: 'capo', maxParalleli: 1, riserva: 0, sogliaUnSolo: 0, attesaLimiteMinuti: 60, controlloSecondi: 1, usoSecondi: 3600,
      intervalloLanciMinuti: 0, approvazione: 'manuale', prompt: 'prova {id}', orchestra: { ordine: ['capo'], finestra: { capo: 200_000 } },
      providers: { capo: { ...cliConf, args: [cli, '--modello', 'uno'] }, finto: { ...cliConf, args: [cli, '--task'], orchestrabile: false } },
    };
    const configFile = path.join(root, 'config.json');
    writeJson(configFile, conf);
    const letto = new Date().toISOString();
    const b = { residuo: 100, sessione: 100, letto, aggiornato: letto, contatori: [{ nome: 'x', finestra: 'settimana', residuo: 100 }] };
    const file = (name: string) => path.join(dir, name);
    writeJson(file('budget.json'), { capo: b, finto: b });
    const run = (id: string) => ({ id, provider: 'finto', stima: 1, tentativi: 0, stato: 'sospeso', sessione: `s-${id}`, inizio: letto, fermoFino: '2026-01-01T00:00:00.000Z', dir });
    writeJson(file('esecuzioni.json'), { T1: run('T1'), T2: run('T2') });
    const backlog = path.join(root, 'backlog.md');
    fs.writeFileSync(backlog, ['T1', 'T2'].map((id) => `### ${id} · Prova — \`da fare\`\n- Pipeline: finto · stima 1% · approvato · priorità 1\n`).join('\n'));
    const porta = await freePort();
    const env = { ...process.env, PIPELINE_STATE: dir, PIPELINE_CONFIG: configFile, PIPELINE_BACKLOG: backlog };
    let out = '';
    const child: ChildProcess = spawn(process.execPath, [script, 'orchestra', '--porta', String(porta)], { cwd: repo, env, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout!.on('data', (d) => { out += d; });
    child.stderr!.on('data', (d) => { out += d; });
    const ended = new Promise<number>((r) => child.on('close', (c) => r(c ?? -1)));
    const text = (p: string) => { try { return fs.readFileSync(p, 'utf8'); } catch { return ''; } };
    const w = {
      script, porta, child, conf, configFile,
      ended: () => Promise.race([ended, pause(40_000).then(() => -2)]),
      runs: () => readJson(file('esecuzioni.json')) ?? {},
      pid: () => readJson(file('processo.json'))?.pid as number | undefined,
      diary: () => text(file('diario.md')),
      avvio: () => text(file('orchestra/avvio.md')),
      calls: () => text(calls),
      why: () => `${out}\n--- diario\n${text(file('diario.md'))}\n--- processo nuovo\n${text(file('orchestra/processo.log'))}`,
      cmd: (...args: string[]) => { const r = spawnSync(process.execPath, [script, ...args], { cwd: repo, env, encoding: 'utf8' }); return `${r.stdout}${r.stderr}`; },
      api: async (method: string, url: string, body?: unknown) => (await fetch(`http://127.0.0.1:${porta}${url}`, { method, body: body ? JSON.stringify(body) : undefined })).json() as Promise<any>,
      integrate: (id: string) => {
        const r = w.runs();
        r[id].integrato = new Date().toISOString();
        writeJson(file('esecuzioni.json'), r);
        fs.writeFileSync(backlog, text(backlog).replace(`### ${id} · Prova — \`da fare\``, `### ${id} · Prova — \`fatto\``));
      },
      close: async () => {
        const pids = [child.pid, w.pid()].filter((x): x is number => Boolean(x));
        for (const pid of pids.filter(isAlive)) {
          if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(pid), '/T', '/F']);
          else process.kill(pid, 'SIGKILL');
        }
        await until(() => !pids.some(isAlive));
      },
    };
    await until(async () => { try { return (await fetch(`http://127.0.0.1:${porta}/`)).ok; } catch { return false; } }, 30_000, w.why);
    return w;
  };

  it('dopo T1: niente lanci, aspetta la sua fine e l\'integrazione, poi un processo nuovo sulla stessa porta riprende T2', async () => {
    const w = await world();
    try {
      await until(() => w.runs().T1?.stato === 'in corso', 30_000, w.why);
      const old = w.pid();
      expect(old).toBe(w.child.pid);
      expect(w.cmd('riavvia', '--dopo', 'T1')).toContain('aspetta la fine di T1 e che T1 sia integrato');
      await until(() => w.runs().T1?.stato === 'finito', 30_000, w.why);
      await pause(2_500); // due controlli
      expect(w.runs().T2, w.why()).toMatchObject({ stato: 'sospeso', tentativi: 0 });
      expect(w.pid()).toBe(old);
      expect((await w.api('GET', '/api/stato')).riavvio.descrizione).toContain('che T1 sia integrato (finito)');
      w.integrate('T1');
      expect(await w.ended(), w.why()).toBe(0);
      const fresh = w.pid();
      expect(fresh).not.toBe(old);
      expect(isAlive(fresh)).toBe(true);
      expect((await w.api('GET', '/api/stato')).riavvio).toBeNull(); // risponde già, sulla stessa porta
      await until(() => w.runs().T2?.stato === 'finito', 30_000, w.why);
      await until(() => w.avvio().includes('## Il riavvio della pipeline'), 30_000, w.why);
      expect(w.avvio()).toContain('riavvia --dopo T1');
      expect(w.diary().match(/pipeline riavviata col codice nuovo \(processo \d+, dopo T1\)/g)).toHaveLength(1);
      expect(w.diary()).not.toContain('pipeline spenta');
      // Il processo staccato si spegne come sempre, e non lascia niente.
      expect(w.cmd('ferma', '--ora')).toMatch(/si spegne ora/);
      await until(() => !isAlive(fresh), 30_000, w.why);
      await expect(fetch(`http://127.0.0.1:${w.porta}/`)).rejects.toThrow();
    } finally { await w.close(); }
  }, 180_000);

  it('la configurazione cambia dal turno dopo; annulla; col codice nuovo rotto resta il processo di prima', async () => {
    const w = await world();
    try {
      // La configurazione viva: il modello dell'orchestratore cambia fra un turno e l'altro, un file rotto non ferma nulla.
      await w.api('POST', '/api/chat', { testo: 'uno' });
      await until(() => w.calls().includes('--modello uno;'), 30_000, w.why);
      const next = structuredClone(w.conf);
      next.providers.capo.args[2] = 'due';
      writeJson(w.configFile, next);
      await until(() => w.diary().includes('config.json riletto (providers.capo)'), 30_000, w.why);
      await w.api('POST', '/api/chat', { testo: 'ancora' });
      await until(() => w.calls().includes('--modello due;'), 30_000, w.why);
      fs.writeFileSync(w.configFile, '{ rotto');
      await until(() => w.diary().includes('resto sulla configurazione di prima'), 30_000, w.why);
      writeJson(w.configFile, next);
      await until(() => w.diary().includes('config.json vale di nuovo'), 30_000, w.why);
      await until(() => w.runs().T1?.stato === 'finito' && w.runs().T2?.stato === 'finito', 60_000, w.why);
      expect(w.cmd('riavvia', '--dopo', 'T1')).toContain('che T1 sia integrato');
      expect(w.cmd('riavvia', '--annulla')).toContain('Riavvio annullato');
      // Chiesto di nuovo, col codice che si rompe prima che parta.
      expect((await w.api('POST', '/api/riavvia', { dopo: 'T1' })).ok).toBe(true);
      const good = fs.readFileSync(w.script, 'utf8');
      fs.writeFileSync(w.script, `${good}\nquesto non si compila (`);
      w.integrate('T1');
      await until(() => /errore nel riavvio della pipeline \(il processo è uscito col codice 1/.test(w.diary()), 40_000, w.why);
      await until(async () => { try { return (await w.api('GET', '/api/stato')).riavvio === null; } catch { return false; } }, 30_000, w.why);
      await until(() => w.pid() === w.child.pid, 30_000, w.why);
      expect(isAlive(w.child.pid)).toBe(true);
      fs.writeFileSync(w.script, good);
      expect(w.cmd('ferma', '--ora')).toMatch(/si spegne ora/);
      expect(await w.ended(), w.why()).toBe(0);
    } finally { await w.close(); }
  }, 180_000);
});

describe('riavvio veloce: prima la pagina, poi il primo giro (T799)', () => {
  const freePort = () => new Promise<number>((resolve) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address() as net.AddressInfo; s.close(() => resolve(port)); });
  });

  /** Un repository git vero (così `git worktree add` gira davvero) con `/usage` lento e `post-checkout` lento. */
  const slowWorld = async ({ usageMs = 2_500, worktreeSec = 3, launches = ['T1', 'T2'] } = {}) => {
    const root = tmp();
    const repo = path.join(root, 'repo');
    const tools = path.join(repo, 'tools', 'pipeline');
    fs.mkdirSync(tools, { recursive: true });
    for (const f of fs.readdirSync(TOOLS).filter((x) => x.endsWith('.mjs'))) fs.copyFileSync(path.join(TOOLS, f), path.join(tools, f));
    fs.mkdirSync(path.join(repo, 'docs', 'pipeline'), { recursive: true });
    fs.writeFileSync(path.join(repo, 'docs', 'pipeline', 'README.md'), '## Regole per chi esegue un task\nProva.\n');
    fs.writeFileSync(path.join(repo, '.gitignore'), '.pipeline/\n.claude/\n');
    const git = (...args: string[]) => {
      const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8' });
      if (r.status) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
    };
    git('init', '-q', '-b', 'base');
    git('config', 'user.email', 'prova@example.com');
    git('config', 'user.name', 'Prova');
    git('config', 'commit.gpgsign', 'false');
    git('add', '-A');
    git('commit', '-qm', 'inizio');
    // Hook che rallenta ogni `git worktree add` come un repository grande su disco.
    const hook = path.join(repo, '.git', 'hooks', 'post-checkout');
    fs.writeFileSync(hook, `#!/bin/sh\nsleep ${worktreeSec}\n`, { mode: 0o755 });

    const dir = path.join(root, 'stato');
    fs.mkdirSync(dir, { recursive: true });
    const launchesLog = path.join(root, 'lanci.jsonl');
    const cli = path.join(root, 'cli.cjs');
    fs.writeFileSync(cli, [
      `const fs = require('fs');`,
      `const isTask = process.argv.includes('--task');`,
      `if (isTask) {`,
      `  const id = process.env.PIPELINE_TASK || '?';`,
      `  fs.appendFileSync(${JSON.stringify(launchesLog)}, JSON.stringify({ id, t: Date.now(), ppid: process.ppid }) + '\\n');`,
      `}`,
      `setTimeout(() => console.log(JSON.stringify({ session_id: 'conv-' + (process.env.PIPELINE_TASK || 'o'), result: isTask ? 'ESITO: fatto — prova' : 'ricevuto' })), isTask ? 800 : 50);`,
    ].join('\n'));
    // Preload per intercettare `node -p /usage` di `readUsage` e renderlo lento.
    const preload = path.join(root, 'usage-preload.cjs');
    fs.writeFileSync(preload, [
      `if (process.execArgv.includes('/usage')) {`,
      `  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ${usageMs});`,
      `  process.stdout.write('Gemini Models\\tWeekly Limit Remaining\\t100%\\t2027-01-01T00:00:00Z\\nGemini Models\\tFive Hour Limit Remaining\\t100%\\t2027-01-01T00:00:00Z\\n');`,
      `  process.exit(0);`,
      `}`,
    ].join('\n'));

    const cliConf = { cmd: process.execPath, resume: ['--resume', '{sessione}'], resetSettimanale: '' };
    const conf = {
      base: 'base', orchestratore: 'capo', maxParalleli: 3, riserva: 0, sogliaUnSolo: 0, attesaLimiteMinuti: 60, controlloSecondi: 1, usoSecondi: 3600,
      intervalloLanciMinuti: 0, approvazione: 'manuale', prompt: 'prova {id}', orchestra: { ordine: ['capo'], finestra: { capo: 200_000 } },
      providers: {
        capo: { ...cliConf, args: [cli, '--modello', 'uno'] },
        finto: { ...cliConf, args: [cli, '--task'], orchestrabile: false },
      },
    };
    const configFile = path.join(root, 'config.json');
    writeJson(configFile, conf);
    // Budget vecchio: al primo giro `loadBudget` chiama `/usage` (lento). `slot: 2` così entrambi i lanci partono al primo giro.
    const oldTs = '2020-01-01T00:00:00.000Z';
    const b = { residuo: 100, sessione: 100, slot: 2, letto: oldTs, aggiornato: oldTs, contatori: [{ nome: 'Gemini Models', finestra: 'settimana', residuo: 100 }] };
    const file = (name: string) => path.join(dir, name);
    writeJson(file('budget.json'), { capo: b, finto: b });
    const backlog = path.join(root, 'backlog.md');
    fs.writeFileSync(backlog, [
      '### T0 · Zero — `fatto`',
      '- Pipeline: finto · stima 1% · approvato · priorità 1',
      ...launches.map((id) => `\n### ${id} · Prova — \`da fare\`\n- Pipeline: finto · stima 1% · approvato · priorità 1`),
    ].join('\n') + '\n');
    const nowIso = new Date().toISOString();
    writeJson(file('modalita.json'), {
      modo: 'manuale', dal: nowIso,
      lanci: launches.map((id) => ({ id, rischio: false, t: nowIso, chi: 'autore' })),
    });
    const script = path.join(tools, 'pipeline.mjs');
    const porta = await freePort();
    const env = {
      ...process.env,
      PIPELINE_STATE: dir,
      PIPELINE_CONFIG: configFile,
      PIPELINE_BACKLOG: backlog,
      NODE_OPTIONS: `--require ${preload.replace(/\\/g, '/')}`,
    };
    const text = (p: string) => { try { return fs.readFileSync(p, 'utf8'); } catch { return ''; } };
    const killPids = async (...pids: (number | undefined)[]) => {
      const list = pids.filter((x): x is number => Boolean(x));
      for (const pid of list.filter(isAlive)) {
        if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(pid), '/T', '/F']);
        else process.kill(pid, 'SIGKILL');
      }
      await until(() => !list.some(isAlive), 15_000);
    };
    return {
      root, repo, dir, script, porta, env, file, launchesLog,
      runs: () => readJson(file('esecuzioni.json')) ?? {},
      mode: () => readJson(file('modalita.json')) ?? {},
      pid: () => readJson(file('processo.json'))?.pid as number | undefined,
      diary: () => text(file('diario.md')),
      procLog: () => text(file('orchestra/processo.log')),
      launches: () => text(launchesLog).split('\n').filter(Boolean).map((l) => JSON.parse(l) as { id: string; t: number; ppid: number }),
      why: () => `--- diario\n${text(file('diario.md'))}\n--- processo.log\n${text(file('orchestra/processo.log'))}`,
      killPids,
    };
  };

  it('con /usage lento, worktree lenti e due lanci chiesti, risponde subito anche al relaunch di 3b319383', async () => {
    const w = await slowWorld({ usageMs: 2_500, worktreeSec: 3, launches: ['T1', 'T2'] });
    // `spegnimento.json` nel formato esatto di 3b319383 (senza `pid` in `riavvio`).
    writeJson(w.file('spegnimento.json'), {
      t: new Date().toISOString(), modo: 'dopo', chi: 'autore',
      riavvio: { dopo: 'T0' },
      interrotti: [], finitiNellAttesa: [], inCorso: [], sospesi: [],
    });
    // Processo genitore che esegue la logica esatta del `relaunch` di 3b319383 (waitMs 8 s, processo.json + GET / 200 entro 2 s) e poi esce.
    const parentResult = path.join(w.root, 'parent-result.json');
    const parentScript = path.join(w.root, 'relaunch-3b319383.cjs');
    fs.writeFileSync(parentScript, `
      const { spawn, execFileSync } = require('node:child_process');
      const fs = require('node:fs');
      const http = require('node:http');
      const path = require('node:path');
      const stateDir = ${JSON.stringify(w.dir)};
      const porta = ${w.porta};
      const script = ${JSON.stringify(w.script)};
      const waitMs = 8_000;
      const every = 250;
      const readJson = (f, fb) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return fb; } };
      const alive = (pid) => { try { process.kill(pid, 0); return Boolean(pid); } catch { return false; } };
      const killTree = (pid) => {
        try {
          if (process.platform === 'win32') execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
          else process.kill(pid, 'SIGTERM');
        } catch {}
      };
      const answers = (port) => new Promise((resolve) => {
        const req = http.get({ host: '127.0.0.1', port, path: '/', agent: false, timeout: 2_000 }, (res) => { res.resume(); resolve(res.statusCode === 200); });
        req.on('timeout', () => req.destroy());
        req.on('error', () => resolve(false));
      });
      (async () => {
        const log = path.join(stateDir, 'orchestra', 'processo.log');
        fs.mkdirSync(path.dirname(log), { recursive: true });
        const fd = fs.openSync(log, 'a');
        let ended;
        const t0 = Date.now();
        const child = spawn(process.execPath, [script, 'orchestra', '--porta', String(porta)], {
          cwd: ${JSON.stringify(w.repo)}, env: process.env, detached: true, windowsHide: true, shell: false, stdio: ['ignore', fd, fd],
        });
        fs.closeSync(fd);
        child.on('error', (e) => { ended = e.message; });
        child.on('exit', (code) => { ended ??= 'uscito col codice ' + code; });
        for (const end = Date.now() + waitMs; Date.now() < end;) {
          if (ended !== undefined) {
            fs.writeFileSync(${JSON.stringify(parentResult)}, JSON.stringify({ ok: false, motivo: ended, ms: Date.now() - t0, childPid: child.pid }));
            process.exit(1);
          }
          if (readJson(path.join(stateDir, 'processo.json'), {}).pid === child.pid && await answers(porta)) {
            const ms = Date.now() - t0;
            const launchesBeforeExit = fs.existsSync(${JSON.stringify(w.launchesLog)}) ? fs.readFileSync(${JSON.stringify(w.launchesLog)}, 'utf8') : '';
            child.unref();
            fs.writeFileSync(${JSON.stringify(parentResult)}, JSON.stringify({ ok: true, pid: child.pid, ms, exitAt: Date.now(), launchesBeforeExit }));
            process.exit(0);
          }
          await new Promise((r) => setTimeout(r, every));
        }
        if (child.pid && alive(child.pid)) killTree(child.pid);
        fs.writeFileSync(${JSON.stringify(parentResult)}, JSON.stringify({ ok: false, motivo: 'non risponde dopo ' + Math.round(waitMs / 1000) + ' s', ms: Date.now() - t0, childPid: child.pid }));
        process.exit(1);
      })();
    `);

    let freshPid: number | undefined;
    try {
      const r = spawnSync(process.execPath, [parentScript], { cwd: w.repo, env: w.env, encoding: 'utf8', timeout: 30_000 });
      const res = readJson(parentResult);
      freshPid = res?.pid ?? res?.childPid;
      expect(r.status, `${JSON.stringify(res)}\n${w.why()}`).toBe(0);
      expect(res.ok, w.why()).toBe(true);
      expect(res.ms).toBeLessThan(5_000);
      // Nessun lancio prima dell'uscita del processo vecchio.
      expect(res.launchesBeforeExit).toBe('');
      // Dopo l'uscita del vecchio, entrambi i lanci partono una volta sola e finiscono nel processo nuovo.
      await until(() => w.runs().T1?.stato === 'finito' && w.runs().T2?.stato === 'finito', 40_000, w.why);
      const launched = w.launches();
      expect(launched.map((x) => x.id).sort()).toEqual(['T1', 'T2']);
      for (const l of launched) {
        expect(l.t).toBeGreaterThanOrEqual(res.exitAt - 50);
        expect(l.ppid).toBe(res.pid);
      }
      expect(w.mode().lanci).toEqual([]);
    } finally {
      await w.killPids(freshPid, w.pid());
    }
  }, 90_000);

  it('un lancio chiesto prima del riavvio parte una volta sola, nel processo nuovo; un codice nuovo rotto lascia i lanci chiesti intatti', async () => {
    const w = await slowWorld({ usageMs: 1_500, worktreeSec: 2, launches: ['T1', 'T2'] });
    // Backlog con T0 in corso: `riavvia --dopo T0` trattiene T1 e T2 in `modalita.json` finché T0 non è integrato.
    const nowIso = new Date().toISOString();
    fs.writeFileSync(w.env.PIPELINE_BACKLOG, [
      '### T0 · Zero — `da fare`',
      '- Pipeline: finto · stima 1% · approvato · priorità 1',
      '',
      '### T1 · Uno — `da fare`',
      '- Pipeline: finto · stima 1% · approvato · priorità 1',
      '',
      '### T2 · Due — `da fare`',
      '- Pipeline: finto · stima 1% · approvato · priorità 1',
    ].join('\n') + '\n');
    writeJson(w.file('esecuzioni.json'), {
      T0: { id: 'T0', provider: 'finto', stima: 1, tentativi: 1, stato: 'finito', esito: 'ESITO: fatto — zero', inizio: nowIso, fine: nowIso, dir: w.dir },
    });
    // Riavvio già chiesto su T0, prima che parta il processo: così T1 e T2 non partono nel processo vecchio.
    writeJson(w.file('riavvio.json'), { t: nowIso, dopo: 'T0', chi: 'autore' });
    const env = { ...w.env, PIPELINE_RIAVVIO_ATTESA_MS: '6000' };
    let out = '';
    const child: ChildProcess = spawn(process.execPath, [w.script, 'orchestra', '--porta', String(w.porta)], {
      cwd: w.repo, env, stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.stdout!.on('data', (d) => { out += d; });
    child.stderr!.on('data', (d) => { out += d; });
    const ended = new Promise<number>((r) => child.on('close', (c) => r(c ?? -1)));
    const why = () => `${out}\n${w.why()}`;
    const integrateT0 = () => {
      const r = w.runs();
      r.T0.integrato = new Date().toISOString();
      writeJson(w.file('esecuzioni.json'), r);
      fs.writeFileSync(w.env.PIPELINE_BACKLOG, fs.readFileSync(w.env.PIPELINE_BACKLOG, 'utf8').replace('### T0 · Zero — `da fare`', '### T0 · Zero — `fatto`'));
    };
    try {
      await until(async () => { try { return (await fetch(`http://127.0.0.1:${w.porta}/`)).ok; } catch { return false; } }, 30_000, why);
      await until(() => w.pid() === child.pid, 15_000, why);
      // Parte 1: codice nuovo rotto (scrive processo.json ma non apre la pagina) → il processo vecchio resta, dice cosa mancava e i lanci in modalita.json restano intatti.
      const good = fs.readFileSync(w.script, 'utf8');
      fs.writeFileSync(w.script, [
        `import fs from 'node:fs';`,
        `import path from 'node:path';`,
        `fs.writeFileSync(path.join(process.env.PIPELINE_STATE, 'processo.json'), JSON.stringify({ pid: process.pid, comando: 'orchestra' }));`,
        `setInterval(() => {}, 1000);`,
      ].join('\n'));
      // Intanto: prima dell'integrazione T1 e T2 non sono partiti.
      await pause(1_500);
      expect(w.launches()).toEqual([]);
      expect(w.mode().lanci.map((l: any) => l.id)).toEqual(['T1', 'T2']);
      integrateT0();
      await until(() => /errore nel riavvio della pipeline \(non risponde dopo 6 s: manca la pagina/.test(w.diary()), 30_000, why);
      expect(isAlive(child.pid)).toBe(true);
      await until(() => w.pid() === child.pid, 15_000, why);
      // I due lanci chiesti prima del riavvio fallito non sono andati persi: il processo vecchio li ha trovati intatti e li ha eseguiti.
      await until(() => w.runs().T1?.stato === 'finito' && w.runs().T2?.stato === 'finito', 40_000, why);
      expect(w.launches().map((x) => x.id).sort()).toEqual(['T1', 'T2']);
      // Parte 2: ripristina il codice buono, chiedi `riavvia --dopo T1` (non ancora integrato) e poi un lancio T3:
      // integrando T1 il riavvio parte e T3 parte UNA volta sola, nel processo nuovo.
      fs.writeFileSync(w.script, good);
      fs.appendFileSync(w.env.PIPELINE_BACKLOG, '\n### T3 · Tre — `da fare`\n- Pipeline: finto · stima 1% · approvato · priorità 1\n');
      const req = await (await fetch(`http://127.0.0.1:${w.porta}/api/riavvia`, { method: 'POST', body: JSON.stringify({ dopo: 'T1' }) })).json() as any;
      expect(req.ok, why()).toBe(true);
      const now2 = new Date().toISOString();
      writeJson(w.file('modalita.json'), { modo: 'manuale', dal: now2, lanci: [{ id: 'T3', rischio: false, t: now2, chi: 'autore' }] });
      await pause(1_500);
      expect(w.launches().filter((x) => x.id === 'T3')).toEqual([]);
      const r1 = w.runs();
      r1.T1.integrato = new Date().toISOString();
      writeJson(w.file('esecuzioni.json'), r1);
      fs.writeFileSync(w.env.PIPELINE_BACKLOG, fs.readFileSync(w.env.PIPELINE_BACKLOG, 'utf8').replace('### T1 · Uno — `da fare`', '### T1 · Uno — `fatto`'));
      const tRestart = Date.now();
      expect(await Promise.race([ended, pause(30_000).then(() => -2)]), why()).toBe(0);
      const handoffMs = Date.now() - tRestart;
      const fresh = w.pid();
      expect(fresh).toBeDefined();
      expect(fresh).not.toBe(child.pid);
      expect(isAlive(fresh)).toBe(true);
      expect(handoffMs).toBeLessThan(6_000);
      await until(() => w.runs().T3?.stato === 'finito', 40_000, why);
      const t3Launches = w.launches().filter((x) => x.id === 'T3');
      expect(t3Launches).toHaveLength(1);
      expect(t3Launches[0].ppid).toBe(fresh);
    } finally {
      await w.killPids(child.pid, w.pid());
    }
  }, 150_000);
});
