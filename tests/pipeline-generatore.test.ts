import { afterEach, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';
import { parseArgs, stampLogLine as stampGeneraLine } from '../tools/generazione/genera';
import { stampLogLine as stampServiLine } from '../tools/abbonamenti/servi';
import { BEFORE_TAG, enlargeByDensity, isDirectRun } from '../lab/scripts/taglia-minima';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { commonHouseModel, MEDIUM_HOUSE } from '../src/kernel/modeldirector';
import { regenerationTargets, requestOf } from '../src/kernel/regenerate';

// The generator (T88; outside the places of the tasks since T569, ADR-0285): plain `.mjs`, imported by a computed URL so tsc does not look for a declaration.
type Storia = { t: string; residuo: number }[];
type Budget = Record<string, { residuo: number; sessione?: number; storia?: Storia; resetSettimana?: string; slot?: number; tetto?: number; fermoFino?: string; sospeso?: boolean; contatori?: Array<{ nome: string; finestra: string; residuo: number; reset?: string }> }>;
type Decision = { azione: string; motivo?: string; tetto?: number; universo?: { universo: string } };
type Gen = {
  REGEN_MODES: string[];
  EXTRA_FLAGS: Record<string, (v: string) => boolean>;
  REPAIR_SCRIPTS: Record<string, string[]>;
  validateArgs(raw: unknown): { args: string[] } | { errore: string };
  validateStyleLines(raw: unknown): { lines: string[] } | { errore: string };
  entryError(u: Record<string, unknown>): string | undefined;
  entryKey(u: Record<string, unknown>): string | undefined;
  kindOf(u: Record<string, unknown>): string | undefined;
  buildCommand(conf: Record<string, unknown>, u: Record<string, unknown>, tetto: number): { args: string[]; script: boolean } | { errore: string };
  backupTagName(nowMs?: number): string;
  tagBackup(repoDir: string, tag: string): string | { errore: string };
  ensureStyleLines(repoDir: string, lines: string[]): string | { errore: string };
  weekSpent(progress: unknown, reset?: string): number;
  readOutcome(text: string): { esito: string; motivo?: string } | undefined;
  fillCommand(cmd: string[], values: Record<string, unknown>): string[] | undefined;
  directCommand(cmd: string[], repo: string, o?: { execPath?: string }): string[];
  Generator: new (o: Record<string, unknown>) => {
    tick(o: { budget: Budget; stopping?: boolean; nowMs?: number }): Decision;
    tickAsync(o: { budget: Budget; stopping?: boolean; nowMs?: number; probe?: unknown }): Promise<Decision>;
    load(): Record<string, any>;
    running(): boolean;
    stop(motivo: string, budget?: Budget): void;
    describe(budget?: Budget): string[];
    spawnLogged(cmd: string[], log: string): number | undefined;
  };
  setGeneratorSwitch(file: string, spento: boolean, chi?: string, opts?: { historyFile?: string; nowMs?: number }): void;
  generatorConf(config: Record<string, unknown>): Record<string, unknown>;
  MAX_HISTORY_LINES: number;
  readGeneratorHistory(file: string): Array<Record<string, any>>;
  appendGeneratorHistory(file: string, event: Record<string, unknown>, maxLines?: number): boolean;
  reconstructGeneratorHistory(o: Record<string, unknown>): Array<Record<string, any>>;
  ensureGeneratorHistory(o: Record<string, unknown>): Array<Record<string, any>>;
  countLogSteps(text: string): { fatti?: number; passiAvviati: number; ultimoPasso?: string; ultimoPassoDal?: string };
  parseQueueLog(text: string, meta?: Record<string, unknown>): { limiti: Array<Record<string, any>>; fermo?: Record<string, any> };
  runSpent(speso: number, speso0?: number): number;
  generatorNetworkError(logText: string, outcome?: { esito: string; motivo?: string }): string | undefined;
  inspectQueue(universesDir: string, provider: string, opts?: Record<string, unknown>): { servitore: Record<string, any> | null; inVolo: Array<Record<string, any>>; inAttesa: Array<Record<string, any>> };
  buildGeneratorSnapshot(o: Record<string, unknown>): Record<string, any>;
  readGeneratorRunLogs(id: string, o: Record<string, unknown>): Record<string, any> | null;
};
type WebMod = {
  handleApi(method: string, rawUrl: string, body?: unknown, opts?: Record<string, unknown>): { status: number; data: Record<string, any> };
  renderHtml(): string;
};
const G = (await import(pathToFileURL(path.resolve('tools/pipeline/generatore.mjs')).href)) as Gen;
const P = (await import(pathToFileURL(path.resolve('tools/pipeline/pipeline.mjs')).href)) as Record<string, unknown>;
const W = (await import(pathToFileURL(path.resolve('tools/pipeline/web.mjs')).href)) as WebMod;

const NOW = Date.parse('2026-11-08T12:00:00.000Z');
const H = 3_600_000;
const RESET = new Date(NOW + 48 * H).toISOString();
/** A week used at 1 % an hour for the last ten hours, now at `residuo`. */
const storia = (residuo: number, at = NOW): Storia => Array.from({ length: 11 }, (_, i) => ({ t: new Date(at - (10 - i) * H).toISOString(), residuo: residuo + (10 - i) }));

describe('il progresso, l’esito e il comando', () => {
  it('lo speso della settimana dal file del progresso, l’esito dal log, il comando con i suoi valori', () => {
    expect(G.weekSpent({ consumo: { reset: RESET, speso: 7 } }, RESET)).toBe(7);
    expect(G.weekSpent({ consumo: { reset: new Date(NOW - 100 * H).toISOString(), speso: 7 } }, RESET)).toBe(0);
    expect(G.readOutcome('passo 1\ntetto: 25 % della settimana — 3 passi in questa esecuzione\n')).toEqual({ esito: 'tetto', motivo: '25 % della settimana' });
    expect(G.readOutcome('finito — 9 passi in questa esecuzione')).toEqual({ esito: 'finito' });
    expect(G.readOutcome('niente')).toBeUndefined();
    expect(G.fillCommand(['genera', '{universo}', '--tetto', '{tetto}'], { universo: 'neapolis', tetto: 9.5 })).toEqual(['genera', 'neapolis', '--tetto', '9.5']);
    expect(G.fillCommand(['{universo}'], { universo: 'a b; rm' })).toBeUndefined();
  });
});

describe('il generatore fuori dai posti dei task (T569)', () => {
  const dirs: string[] = [];
  afterEach(() => { for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true }); });

  /** A pipeline's state and universes in a temporary folder, a fake generation that only records its processes. */
  const world = () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gen-'));
    dirs.push(dir);
    const progress = path.join(dir, 'universes', '.generation');
    fs.mkdirSync(progress, { recursive: true });
    const procs: Array<{ pid: number; args: string[]; alive: boolean; log: string }> = [];
    let next = 1000;
    const spawnFn = (cmd: string, args: string[]) => {
      const p = { pid: next++, args: [cmd, ...args], alive: true, log: '' };
      procs.push(p);
      return { pid: p.pid, on() {}, unref() {} };
    };
    const said: string[] = [];
    const config = {
      riserva: 3, giorniPrevisione: 3,
      providers: { claude: { cmd: 'claude' } },
      limiti: { provider: { claude: 3 } },
      generatore: { provider: 'claude', sessioneMinima: 30, sessioneArresto: 15, comando: ['genera', '{universo}', '--tema', '{ambientazione}', '--tetto', '{tetto}'], coda: [] },
      generazione: [
        { universo: 'orichalcum', ambientazione: 'steampunk', tettoSettimana: 25 },
        { universo: 'neapolis', ambientazione: 'moderno', tettoSettimana: 25 },
      ],
    };
    const gen = new G.Generator({
      config, repo: dir, logs: path.join(dir, 'log'), stateFile: path.join(dir, 'generatore.json'), switchFile: path.join(dir, 'spento.json'),
      spawnFn, kill: (pid: number) => { const p = procs.find((x) => x.pid === pid); if (p) p.alive = false; },
      isAlive: (pid: number) => Boolean(procs.find((x) => x.pid === pid)?.alive),
      say: (l: string) => said.push(l),
    });
    const spend = (name: string, speso: number) => fs.writeFileSync(path.join(progress, `${name}.json`), JSON.stringify({ passi: [], tetto: 25, consumo: { reset: RESET, ultimo: 0, speso } }));
    /** The fake generation of the running process ends, printing what the real one prints. */
    const end = (line: string) => {
      const run = gen.load().corrente;
      fs.writeFileSync(run.log, `${line}\n`);
      procs.find((p) => p.pid === run.pid)!.alive = false;
    };
    return { dir, gen, procs, said, spend, end, config };
  };
  // Una settimana quasi finita e nessun avanzo al reset: fuori dai posti e senza l'avanzo non conta più (T569).
  const budget = (o: Partial<Budget[string]> = {}): Budget => ({ claude: { residuo: 8, sessione: 80, storia: storia(8), resetSettimana: RESET, slot: 1, tetto: 3, ...o } });
  /** What the pipeline used to pass (T88): the place under the ceiling and a ready task. The generator does not read them any more. */
  const crowded = { live: 3, ceiling: 3, wanting: true } as Record<string, unknown>;

  it('acceso, con un universo entro i suoi tetti → parte col tetto dell’universo, senza guardare l’avanzo né i posti', () => {
    const w = world();
    const d = w.gen.tick({ budget: budget(), ...crowded, nowMs: NOW });
    expect(d).toMatchObject({ azione: 'avvia', tetto: 25, universo: { universo: 'orichalcum' } });
    expect(w.procs.map((p) => p.args)).toEqual([['genera', 'orichalcum', '--tema', 'steampunk', '--tetto', '25', '--via', 'coda']]);
    expect(w.gen.load().corrente).toMatchObject({ universo: 'orichalcum', tetto: 25, speso0: 0 });
    expect(w.gen.load().corrente.avanzo).toBeUndefined();
    // Al controllo dopo continua: niente secondo processo.
    expect(w.gen.tick({ budget: budget(), nowMs: NOW + 60_000 }).azione).toBe('continua');
    expect(w.procs).toHaveLength(1);
    const text = w.gen.describe(budget()).join('\n');
    expect(text).toMatch(/genera orichalcum .* tetto 25 %, speso 0 % in questa esecuzione/);
    expect(text).toMatch(/acceso, fuori dai posti dei task/);
    expect(text).not.toMatch(/avanz/);
    expect(w.said.join('\n')).not.toMatch(/avanz/);
  });

  it('un task pronto e il tetto della CLI pieno non lo fermano: lavora finché i suoi tetti lo lasciano', () => {
    const w = world();
    w.gen.tick({ budget: budget(), nowMs: NOW });
    w.spend('orichalcum', 4);
    expect(w.gen.tick({ budget: budget(), ...crowded, nowMs: NOW + 60_000 }).azione).toBe('continua');
    expect(w.procs[0].alive).toBe(true);
    expect(w.gen.load().attesa).toBeUndefined();
    // La pipeline non gli cerca più un posto fra i task.
    expect(P.generatorPlace).toBeUndefined();
  });

  it('la condizione dell’avanzo è tolta: config.json senza minimo né esaurisci, e uno stato di prima perde l’avanzo', () => {
    const w = world();
    const conf = G.generatorConf(w.config);
    expect(conf.minimo).toBeUndefined();
    expect(conf.esaurisci).toBeUndefined();
    fs.writeFileSync(path.join(w.dir, 'generatore.json'), JSON.stringify({ avanzo: 12 }));
    w.gen.tick({ budget: budget({ residuo: 1, storia: storia(1) }), nowMs: NOW });
    expect(w.gen.load().avanzo).toBeUndefined();
    expect(w.procs).toHaveLength(1);
  });

  it('sull’abbonamento la finestra delle 5 ore lo trattiene e lo ferma, e un provider fermo o sospeso', () => {
    const w = world();
    expect(w.gen.tick({ budget: budget({ sessione: 20 }), nowMs: NOW })).toMatchObject({ azione: 'attende', motivo: expect.stringMatching(/finestra delle 5 ore al 20 % \(parte dal 30 %\)/) });
    expect(w.gen.tick({ budget: budget({ fermoFino: new Date(NOW + H).toISOString() }), nowMs: NOW })).toMatchObject({ azione: 'attende', motivo: 'claude è fermo o sospeso' });
    expect(w.gen.tick({ budget: budget({ sospeso: true }), nowMs: NOW })).toMatchObject({ azione: 'attende', motivo: 'claude è fermo o sospeso' });
    expect(w.procs).toHaveLength(0);
    expect(w.gen.describe(budget()).join('\n')).toContain('fermo: claude è fermo o sospeso');
    expect(w.gen.tick({ budget: budget(), nowMs: NOW }).azione).toBe('avvia');
    const first = w.procs[0];
    w.spend('orichalcum', 4);
    expect(w.gen.tick({ budget: budget({ sessione: 12 }), nowMs: NOW + 60_000 })).toMatchObject({ azione: 'ferma', motivo: expect.stringMatching(/finestra delle 5 ore al 12 %/) });
    expect(first.alive).toBe(false);
    // Fermato, il lavoro resta: lo stato dell'universo non cambia e riparte da lì con lo stesso tetto.
    expect(w.gen.load()).toMatchObject({ ultimo: { universo: 'orichalcum', esito: 'fermato', speso: 4 } });
    expect(w.gen.load().universi?.orichalcum).toBeUndefined();
    expect(w.gen.tick({ budget: budget(), nowMs: NOW + 120_000 })).toMatchObject({ azione: 'avvia', tetto: 25 });
    expect(w.said.join('\n')).toMatch(/fermo orichalcum \(finestra delle 5 ore al 12 % .*\), il lavoro fatto resta/);
  });

  it('sui crediti API niente finestra né settimana di Claude, né posti: solo il tetto dei crediti', () => {
    const w = world();
    Object.assign(w.config.generatore, { api: true, tettoApi: 100 });
    const b = budget({ residuo: 0, sessione: 0, sospeso: true, fermoFino: new Date(NOW + H).toISOString() });
    expect(w.gen.tick({ budget: b, ...crowded, nowMs: NOW })).toMatchObject({ azione: 'avvia', tetto: 100, universo: { universo: 'orichalcum' } });
    expect(w.gen.tick({ budget: b, ...crowded, nowMs: NOW + 60_000 }).azione).toBe('continua');
    const queue = path.join(w.dir, 'universes', '.queue');
    fs.mkdirSync(queue, { recursive: true });
    const month = `${new Date(NOW).getFullYear()}-${String(new Date(NOW).getMonth() + 1).padStart(2, '0')}`;
    fs.writeFileSync(path.join(queue, 'spesa-api-claude.json'), JSON.stringify({ tetto: 100, mesi: { [month]: { speso: 100.5 } } }));
    expect(w.gen.tick({ budget: b, nowMs: NOW + 120_000 })).toMatchObject({ azione: 'ferma', motivo: expect.stringMatching(/crediti API al tetto/) });
    expect(w.procs[0].alive).toBe(false);
  });

  it('tetto dell’universo raggiunto → passa al prossimo; finito → non ci torna', () => {
    const w = world();
    w.gen.tick({ budget: budget(), nowMs: NOW });
    w.spend('orichalcum', 25);
    w.end('tetto: 25 % della settimana per questo universo — 6 passi in questa esecuzione');
    const d = w.gen.tick({ budget: budget(), nowMs: NOW + 60_000 });
    expect(w.gen.load().universi.orichalcum).toMatchObject({ stato: 'tetto', fino: RESET });
    expect(d).toMatchObject({ azione: 'avvia', universo: { universo: 'neapolis' } });
    expect(w.procs.at(-1)!.args.slice(0, 2)).toEqual(['genera', 'neapolis']);
    w.end('finito — 30 passi in questa esecuzione');
    expect(w.gen.tick({ budget: budget(), nowMs: NOW + 120_000 })).toMatchObject({ azione: 'attende', motivo: 'nessun universo da generare' });
    expect(w.gen.load().universi.neapolis).toMatchObject({ stato: 'finito' });
    // Dopo il reset l'universo al tetto torna in gioco, quello finito no.
    w.spend('orichalcum', 0);
    const later = NOW + 49 * H;
    const after = w.gen.tick({ budget: budget({ residuo: 100, storia: storia(100, later), resetSettimana: new Date(later + 48 * H).toISOString() }), nowMs: later });
    expect(after).toMatchObject({ azione: 'avvia', universo: { universo: 'orichalcum' }, tetto: 25 });
  });

  it('un tetto sotto quello dell’universo non lo chiude; un errore lo rimanda di qualche ora', () => {
    const w = world();
    w.gen.tick({ budget: budget(), nowMs: NOW });
    w.spend('orichalcum', 9);
    w.end('tetto: 9 % — 2 passi in questa esecuzione');
    expect(w.gen.tick({ budget: budget(), nowMs: NOW + 60_000 })).toMatchObject({ azione: 'avvia', universo: { universo: 'orichalcum' } });
    expect(w.gen.load().universi?.orichalcum).toBeUndefined();
    const v = world();
    v.gen.tick({ budget: budget(), nowMs: NOW });
    v.end('errore: la coda degli abbonamenti non risponde — 0 passi in questa esecuzione');
    const d = v.gen.tick({ budget: budget(), nowMs: NOW + 60_000 });
    expect(v.gen.load().universi.orichalcum).toMatchObject({ stato: 'errore', motivo: 'la coda degli abbonamenti non risponde' });
    expect(d.universo?.universo).toBe('neapolis');
  });

  it('l’autore lo spegne e lo riaccende; lo spegnimento della pipeline lo ferma', () => {
    const w = world();
    w.gen.tick({ budget: budget(), nowMs: NOW });
    G.setGeneratorSwitch(path.join(w.dir, 'spento.json'), true, 'autore');
    expect(w.gen.tick({ budget: budget(), nowMs: NOW + 60_000 })).toMatchObject({ azione: 'ferma', motivo: 'spento dall’autore' });
    expect(w.procs[0].alive).toBe(false);
    expect(w.gen.describe(budget())[0]).toMatch(/spento dall’autore/);
    G.setGeneratorSwitch(path.join(w.dir, 'spento.json'), false);
    expect(w.gen.tick({ budget: budget(), nowMs: NOW + 120_000 }).azione).toBe('avvia');
    w.gen.stop('ferma --ora', budget());
    expect(w.procs.every((p) => !p.alive)).toBe(true);
    expect(w.gen.load()).toMatchObject({ ultimo: { esito: 'fermato', motivo: 'ferma --ora' } });
    expect(w.gen.tick({ budget: budget(), stopping: true, nowMs: NOW + 180_000 }).azione).toBe('attende');
  });

  it('una voce di rigenerazione (T411): il suo comando, il suo progresso e il suo posto nello stato, separati dalla generazione', () => {
    const w = world();
    w.config.generazione = [
      { universo: 'orichalcum', rigenera: 'modelli', tettoSettimana: 25 },
      { universo: 'neapolis', rigenera: 'tutto', tettoSettimana: 25 },
      { universo: 'neapolis', rigenera: 'modelli', tettoSettimana: 25 },
    ] as never;
    // The generation of orichalcum finished long ago and spent its ceiling this week: neither holds back its regeneration.
    w.spend('orichalcum', 25);
    const state = path.join(w.dir, 'generatore.json');
    fs.writeFileSync(state, JSON.stringify({ universi: { orichalcum: { stato: 'finito', t: new Date(NOW - 100 * H).toISOString() } } }));
    const d = w.gen.tick({ budget: budget(), nowMs: NOW });
    expect(d).toMatchObject({ azione: 'avvia', universo: { universo: 'orichalcum', rigenera: 'modelli' }, tetto: 25 });
    expect(w.procs.map((p) => p.args)).toEqual([['npm', 'run', 'genera', '--', 'orichalcum', '--rigenera', 'modelli', '--tetto', '25', '--via', 'coda']]);
    expect(w.gen.load().corrente).toMatchObject({ universo: 'orichalcum', rigenera: 'modelli', chiave: 'orichalcum:rigenera-modelli' });
    expect(w.gen.describe(budget()).join('\n')).toMatch(/rigenera i modelli di orichalcum/);
    // Its own progress: what the regeneration spent is in its file.
    const progress = path.join(w.dir, 'universes', '.generation', 'orichalcum.rigenera-modelli.json');
    fs.writeFileSync(progress, JSON.stringify({ passi: [], tetto: 25, consumo: { reset: RESET, ultimo: 0, speso: 25 } }));
    w.end('tetto: usato 25 % della settimana, il tetto è 25 % — 4 passi in questa esecuzione');
    // At its ceiling it is out, under its own key; the mode nobody knows is skipped; the next is neapolis's regeneration.
    const next = w.gen.tick({ budget: budget(), nowMs: NOW + 60_000 });
    expect(w.gen.load().universi).toMatchObject({ orichalcum: { stato: 'finito' }, 'orichalcum:rigenera-modelli': { stato: 'tetto', fino: RESET } });
    expect(w.gen.load().ultimo).toMatchObject({ universo: 'orichalcum', rigenera: 'modelli', esito: 'tetto' });
    expect(next).toMatchObject({ azione: 'avvia', universo: { universo: 'neapolis', rigenera: 'modelli' } });
    expect(w.procs.at(-1)!.args.slice(4)).toEqual(['neapolis', '--rigenera', 'modelli', '--tetto', '25', '--via', 'coda']);
    w.end('finito — 12 passi in questa esecuzione');
    expect(w.gen.tick({ budget: budget(), nowMs: NOW + 120_000 })).toMatchObject({ azione: 'attende', motivo: 'nessun universo da generare' });
    expect(w.gen.load().universi['neapolis:rigenera-modelli']).toMatchObject({ stato: 'finito' });
    expect(w.gen.describe(budget()).join('\n')).toMatch(/neapolis \(rigenera modelli\): speso 0 di 25 % questa settimana, finito/);
  });
});

describe('i processi del generatore scrivono nel loro log, senza shell (T425)', () => {
  const temp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gen-cmd-'));

  it('npm run <script> diventa node col programma dello script, senza npm né shell', () => {
    const repo = temp();
    try {
      fs.writeFileSync(path.join(repo, 'package.json'), JSON.stringify({ scripts: { genera: 'vite-node --script tools/generazione/genera.ts', semplice: 'node x.mjs', shell: 'node x.mjs && echo y' } }));
      const bin = path.join(repo, 'node_modules', 'vite-node');
      fs.mkdirSync(path.join(bin, 'dist'), { recursive: true });
      fs.writeFileSync(path.join(bin, 'package.json'), JSON.stringify({ bin: { 'vite-node': './dist/cli.mjs' } }));
      fs.writeFileSync(path.join(bin, 'dist', 'cli.mjs'), '');
      const o = { execPath: 'NODE' };
      expect(G.directCommand(['npm', 'run', 'genera', '--', 'aurora', '--tetto', '9'], repo, o))
        .toEqual(['NODE', path.join(bin, 'dist', 'cli.mjs'), '--script', 'tools/generazione/genera.ts', 'aurora', '--tetto', '9']);
      expect(G.directCommand(['npx', 'vite-node', 'lab/scripts/edifici-piccoli.ts', '--', 'universes/neapolis', '--ripara'], repo, o))
        .toEqual(['NODE', path.join(bin, 'dist', 'cli.mjs'), 'lab/scripts/edifici-piccoli.ts', '--', 'universes/neapolis', '--ripara']);
      expect(G.directCommand(['npm', 'run', 'semplice'], repo, o)).toEqual(['NODE', 'x.mjs']);
      // Ciò che vuole una shell, uno script che non c'è o un altro comando restano come sono.
      expect(G.directCommand(['npm', 'run', 'shell'], repo, o)).toEqual(['npm', 'run', 'shell']);
      expect(G.directCommand(['npm', 'run', 'manca'], repo, o)).toEqual(['npm', 'run', 'manca']);
      expect(G.directCommand(['genera', 'x'], repo, o)).toEqual(['genera', 'x']);
    } finally { fs.rmSync(repo, { recursive: true, force: true }); }
  });

  it('spawnLogged passa al processo i descrittori del log, staccato e senza shell, anche su Windows', () => {
    const repo = temp();
    try {
      const calls: Array<{ cmd: string; args: string[]; opts: Record<string, any> }> = [];
      const spawnFn = (cmd: string, args: string[], opts: Record<string, any>) => { calls.push({ cmd, args, opts }); return { pid: 7, on() {}, unref() {} }; };
      const gen = new G.Generator({ config: {}, repo, logs: repo, spawnFn, kill() {}, isAlive: () => false });
      const platform = Object.getOwnPropertyDescriptor(process, 'platform')!;
      Object.defineProperty(process, 'platform', { value: 'win32' });
      try { expect(gen.spawnLogged(['node', 'x.mjs'], path.join(repo, 'a.log'))).toBe(7); } finally { Object.defineProperty(process, 'platform', platform); }
      const [{ cmd, args, opts }] = calls;
      expect([cmd, ...args]).toEqual(['node', 'x.mjs']);
      expect(opts).toMatchObject({ cwd: repo, detached: true, windowsHide: true, shell: false });
      expect(opts.stdio[0]).toBe('ignore');
      expect(typeof opts.stdio[1]).toBe('number');
      expect(opts.stdio[2]).toBe(opts.stdio[1]);
    } finally { fs.rmSync(repo, { recursive: true, force: true }); }
  });
});

describe('le riparazioni dal generatore: argomenti a elenco, libreria/oggetti, script, tag di riserva (T709)', () => {
  const dirs: string[] = [];
  afterEach(() => { for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true }); });

  const DAY_NOW = Date.parse('2026-12-15T10:00:00.000Z');
  const DAY_RESET = new Date(DAY_NOW + 48 * H).toISOString();
  const budget = (o: Partial<Budget[string]> = {}): Budget => ({
    claude: { residuo: 50, sessione: 80, storia: storia(50, DAY_NOW), resetSettimana: DAY_RESET, slot: 1, tetto: 3, ...o },
  });

  const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8', windowsHide: true });

  const initUniverseRepo = (root: string, name: string, styleText?: string) => {
    const repoDir = path.join(root, 'universes', name);
    fs.mkdirSync(path.join(repoDir, 'world'), { recursive: true });
    git(repoDir, 'init', '-q');
    git(repoDir, 'config', 'user.name', 'Test');
    git(repoDir, 'config', 'user.email', 'test@local');
    fs.writeFileSync(path.join(repoDir, 'world', 'style.md'), styleText ?? '# Guida di stile\nStile: prova\nPalette: sabbia, calce\nRegole:\n- prova\n');
    git(repoDir, 'add', '.');
    git(repoDir, 'commit', '-q', '-m', 'inizio');
    return repoDir;
  };

  const makeHarness = (generazione: Record<string, unknown>[], opts: { onSpawn?: (cmd: string, args: string[]) => void; extraAlive?: number[] } = {}) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gen-t709-'));
    dirs.push(dir);
    fs.mkdirSync(path.join(dir, 'universes', '.generation'), { recursive: true });
    const procs: Array<{ pid: number; args: string[]; alive: boolean }> = [];
    let next = 2000;
    const liveExternal = new Set(opts.extraAlive ?? []);
    const spawnFn = (cmd: string, args: string[]) => {
      opts.onSpawn?.(cmd, args);
      const p = { pid: next++, args: [cmd, ...args], alive: true };
      procs.push(p);
      return { pid: p.pid, on() {}, unref() {} };
    };
    const said: string[] = [];
    const config = {
      riserva: 1, giorniPrevisione: 3,
      providers: { claude: { cmd: 'claude' } },
      limiti: { provider: { claude: 3 } },
      generatore: { provider: 'claude', sessioneMinima: 2, sessioneArresto: 1, coda: [], api: false },
      generazione,
    };
    const gen = new G.Generator({
      config, repo: dir, logs: path.join(dir, 'log'), stateFile: path.join(dir, 'generatore.json'), switchFile: path.join(dir, 'spento.json'),
      spawnFn,
      kill: (pid: number) => { const p = procs.find((x) => x.pid === pid); if (p) p.alive = false; },
      isAlive: (pid: number) => liveExternal.has(pid) || Boolean(procs.find((x) => x.pid === pid)?.alive),
      say: (l: string) => said.push(l),
    });
    const end = (line: string) => {
      const run = gen.load().corrente;
      fs.writeFileSync(run.log, `${line}\n`);
      procs.find((p) => p.pid === run.pid)!.alive = false;
    };
    return { dir, gen, procs, said, config, end, liveExternal };
  };

  it('gli argomenti ammessi arrivano al comando; un’opzione fuori elenco o un valore sporco ferma la voce col motivo in stato', () => {
    expect(G.validateArgs(['--tipi', 'struttura-a-,struttura-b', '--classi', 'structure,building', '--generi', 'rides', '--giro', 'mezzi', '--modelli', '30', '--modello', 'claude-sonnet-5-5', '--ambienti', 'village,env.port', '--libreria', '0', '--sforzo', 'low'])).toEqual({
      args: ['--tipi', 'struttura-a-,struttura-b', '--classi', 'structure,building', '--generi', 'rides', '--giro', 'mezzi', '--modelli', '30', '--modello', 'claude-sonnet-5-5', '--ambienti', 'village,env.port', '--libreria', '0', '--sforzo', 'low'],
    });
    // Fuori elenco, valori sporchi, spazi, punti e virgola, percorsi.
    expect(G.validateArgs(['--env', '.env'])).toEqual({ errore: 'opzione non ammessa: --env' });
    expect(G.validateArgs(['--universi', '/tmp'])).toEqual({ errore: 'opzione non ammessa: --universi' });
    expect(G.validateArgs(['--tipi', 'a; rm -rf'])).toMatchObject({ errore: expect.stringMatching(/valore non ammesso per --tipi/) });
    expect(G.validateArgs(['--tipi', '../segreto'])).toMatchObject({ errore: expect.stringMatching(/valore non ammesso per --tipi/) });
    expect(G.validateArgs(['--tipi', 'a b'])).toMatchObject({ errore: expect.stringMatching(/valore non ammesso per --tipi/) });
    expect(G.validateArgs(['--modelli', '-5'])).toMatchObject({ errore: expect.stringMatching(/valore non ammesso per --modelli/) });
    expect(G.validateArgs(['--giro', '../fuori'])).toMatchObject({ errore: expect.stringMatching(/valore non ammesso per --giro/) });
    expect(G.validateArgs(['--sforzo', 'turbo'])).toMatchObject({ errore: expect.stringMatching(/valore non ammesso per --sforzo/) });
    expect(G.validateArgs(['--modelli'])).toMatchObject({ errore: expect.stringMatching(/manca il valore/) });
    expect(G.validateArgs(['--modelli', '10', '--modelli', '20'])).toMatchObject({ errore: expect.stringMatching(/opzione ripetuta/) });

    const h = makeHarness([
      { universo: 'thalassa', rigenera: 'modelli', tettoSettimana: 25, argomenti: ['--env', '.env'] },
      { universo: 'astra', rigenera: 'oggetti', tettoSettimana: 10, argomenti: ['--modello', 'claude-sonnet-5-5'] },
    ]);
    // Prima ancora di tick(), stato mostra già il motivo sulla voce non ammessa.
    expect(h.gen.describe(budget()).join('\n')).toMatch(/thalassa \(rigenera modelli\): .*errore \(opzione non ammessa: --env\)/);
    // Al tick la voce non valida si ferma con errore e non lancia nulla; al tick dopo parte astra.
    h.gen.tick({ budget: budget(), nowMs: DAY_NOW });
    expect(h.procs).toHaveLength(0);
    expect(h.gen.load().universi['thalassa:rigenera-modelli']).toMatchObject({ stato: 'errore', motivo: 'opzione non ammessa: --env' });
    expect(h.gen.describe(budget()).join('\n')).toMatch(/opzione non ammessa: --env/);
    h.gen.tick({ budget: budget(), nowMs: DAY_NOW + 60_000 });
    expect(h.procs).toHaveLength(1);
    expect(h.procs[0].args).toEqual(['npm', 'run', 'genera', '--', 'astra', '--rigenera', 'oggetti', '--tetto', '10', '--modello', 'claude-sonnet-5-5', '--via', 'coda']);
  });

  it('libreria e oggetti sono in REGEN_MODES con chiave e progresso propri, separati per giro', () => {
    expect(G.REGEN_MODES).toEqual(expect.arrayContaining(['modelli', 'terreno', 'libreria', 'oggetti']));
    const mezzi = { universo: 'thalassa', rigenera: 'libreria', tettoSettimana: 10, argomenti: ['--generi', 'rides', '--giro', 'mezzi'] };
    const altro = { universo: 'thalassa', rigenera: 'libreria', tettoSettimana: 10, argomenti: ['--giro', 'altro'] };
    const ogg = { universo: 'astra', rigenera: 'oggetti', tettoSettimana: 10, argomenti: ['--modello', 'claude-sonnet-5-5'] };
    expect(G.kindOf(mezzi)).toBe('rigenera-libreria-mezzi');
    expect(G.entryKey(mezzi)).toBe('thalassa:rigenera-libreria-mezzi');
    expect(G.entryKey(altro)).toBe('thalassa:rigenera-libreria-altro');
    expect(G.kindOf(ogg)).toBe('rigenera-oggetti');
    expect(G.entryKey(ogg)).toBe('astra:rigenera-oggetti');

    const h = makeHarness([mezzi, altro, ogg]);
    // Il giro `mezzi` ha già speso 10 % nel suo file di progresso: si salta e parte `altro`, non si confondono.
    fs.writeFileSync(path.join(h.dir, 'universes', '.generation', 'thalassa.rigenera-libreria-mezzi.json'), JSON.stringify({ passi: [], tetto: 10, consumo: { reset: DAY_RESET, speso: 10 } }));
    const d1 = h.gen.tick({ budget: budget(), nowMs: DAY_NOW });
    expect(d1).toMatchObject({ azione: 'avvia', universo: { universo: 'thalassa', rigenera: 'libreria' } });
    expect(h.gen.load().corrente).toMatchObject({ chiave: 'thalassa:rigenera-libreria-altro', giro: 'altro' });
    expect(h.procs[0].args).toEqual(['npm', 'run', 'genera', '--', 'thalassa', '--rigenera', 'libreria', '--tetto', '10', '--giro', 'altro', '--via', 'coda']);
    h.end('finito — 4 passi in questa esecuzione');
    h.gen.tick({ budget: budget(), nowMs: DAY_NOW + 60_000 });
    expect(h.gen.load().universi['thalassa:rigenera-libreria-altro']).toMatchObject({ stato: 'finito' });
    expect(h.gen.load().corrente).toMatchObject({ universo: 'astra', rigenera: 'oggetti', chiave: 'astra:rigenera-oggetti' });
    expect(h.gen.describe(budget()).join('\n')).toMatch(/rigenera gli oggetti di astra/);
  });

  it('gli script di riparazione partono solo dall’elenco, senza coda né mondo acceso', () => {
    const h = makeHarness([
      { universo: 'neapolis', script: 'rm-rf' },
      { universo: 'neapolis', script: 'edifici-piccoli' },
    ]);
    // Script non ammesso: si ferma con errore in stato e non lancia nulla.
    h.gen.tick({ budget: budget(), nowMs: DAY_NOW });
    expect(h.procs).toHaveLength(0);
    expect(h.gen.load().universi['neapolis:script-rm-rf']).toMatchObject({ stato: 'errore', motivo: expect.stringMatching(/script di riparazione non ammesso/) });
    expect(h.gen.describe(budget()).join('\n')).toMatch(/script di riparazione non ammesso/);

    // Mondo acceso (ADR-0143): neanche lo script ammesso parte.
    fs.mkdirSync(path.join(h.dir, 'universes', '.running'), { recursive: true });
    fs.writeFileSync(path.join(h.dir, 'universes', '.running', 'neapolis.json'), JSON.stringify({ pid: 9999 }));
    h.liveExternal.add(9999);
    h.gen.tick({ budget: budget(), nowMs: DAY_NOW + 60_000 });
    expect(h.procs).toHaveLength(0);
    expect(h.gen.load().universi['neapolis:script-edifici-piccoli']).toMatchObject({ stato: 'errore', motivo: expect.stringMatching(/ha un mondo acceso/) });

    // Tolta la voce non ammessa, spento il mondo e scaduta l'attesa: lo script ammesso parte con npx vite-node senza coda e chiude finito.
    h.config.generazione = [{ universo: 'neapolis', script: 'edifici-piccoli' }];
    h.liveExternal.delete(9999);
    h.config.generatore.coda = ['npm', 'run', 'abbonamento'] as never;
    h.gen.tick({ budget: budget(), nowMs: DAY_NOW + 7 * H });
    expect(h.procs).toHaveLength(1);
    expect(h.procs[0].args).toEqual(['npx', 'vite-node', 'lab/scripts/edifici-piccoli.ts', '--', 'universes/neapolis', '--ripara']);
    expect(h.gen.load().corrente).toMatchObject({ universo: 'neapolis', script: 'edifici-piccoli', chiave: 'neapolis:script-edifici-piccoli' });
    expect(h.gen.load().corrente.coda).toBeUndefined();
    h.end('finito — 2 passi in questa esecuzione');
    expect(h.gen.tick({ budget: budget(), nowMs: DAY_NOW + 7 * H + 60_000 })).toMatchObject({ azione: 'attende', motivo: 'nessun universo da generare' });
    expect(h.gen.load().universi['neapolis:script-edifici-piccoli']).toMatchObject({ stato: 'finito' });
  });

  it('il tag prima-della-riparazione-<data> precede comando e righeStile, e non si sovrascrive se esiste già', () => {
    const tag = G.backupTagName(DAY_NOW);
    expect(tag).toBe('prima-della-riparazione-2026-12-15');
    let tagAtSpawn = '';
    let styleAtSpawn = '';
    let repoDir = '';
    const styleLines = [
      'Accenti rari (su poche cose, mai su ogni tetto o muro): rosso mattone dei tetti di coppi',
      'Edifici: case basse di pietra di corallo e tetti di foglie di palma',
    ];
    const h = makeHarness(
      [
        { universo: 'thalassa', rigenera: 'modelli', tettoSettimana: 25, righeStile: styleLines, argomenti: ['--tipi', 'struttura-a', '--giro', 'stile-grandi'] },
        { universo: 'thalassa', rigenera: 'libreria', tettoSettimana: 10, argomenti: ['--generi', 'rides', '--giro', 'mezzi'] },
      ],
      {
        onSpawn: () => {
          tagAtSpawn = git(repoDir, 'rev-parse', `refs/tags/${tag}`).trim();
          styleAtSpawn = fs.readFileSync(path.join(repoDir, 'world', 'style.md'), 'utf8');
        },
      },
    );
    repoDir = initUniverseRepo(h.dir, 'thalassa');
    const firstHead = git(repoDir, 'rev-parse', 'HEAD').trim();

    // Al primo lancio: tag creato sul commit di partenza, poi commit di world/style.md, poi spawn.
    h.gen.tick({ budget: budget(), nowMs: DAY_NOW });
    expect(h.procs).toHaveLength(1);
    expect(tagAtSpawn).toBe(firstHead);
    expect(styleAtSpawn).toContain('Palette: sabbia, calce\nAccenti rari');
    expect(styleAtSpawn).toContain('Edifici: case basse di pietra di corallo');
    const secondHead = git(repoDir, 'rev-parse', 'HEAD').trim();
    expect(secondHead).not.toBe(firstHead);
    // Idempotenza di ensureStyleLines: rileggerlo non aggiunge duplicati né un altro commit.
    expect(G.ensureStyleLines(repoDir, styleLines)).toBe('there');
    expect(git(repoDir, 'rev-parse', 'HEAD').trim()).toBe(secondHead);

    // Finisce la prima voce e parte la seconda sullo stesso universo nello stesso giorno: il tag resta sul primo commit.
    h.end('finito — 11 passi in questa esecuzione');
    h.gen.tick({ budget: budget(), nowMs: DAY_NOW + 60_000 });
    expect(h.procs).toHaveLength(2);
    expect(git(repoDir, 'rev-parse', `refs/tags/${tag}`).trim()).toBe(firstHead);
  });

  it('config.json ha le riparazioni approvate e TM6 in ordine, sull’abbonamento, tutte valide e accettate da genera.ts', () => {
    const real = JSON.parse(fs.readFileSync(path.resolve('tools/pipeline/config.json'), 'utf8'));
    expect(real.generatore.api).toBe(false);
    expect(real.generatore.comandoRigenera).not.toContain('a1');
    expect(G.REPAIR_SCRIPTS['taglia-minima']).toEqual(['npx', 'vite-node', 'lab/scripts/taglia-minima.ts', '--', '{percorso}', '--ripara']);
    const list = real.generazione as Array<Record<string, unknown>>;
    // Ordine: (0) 3× script taglia-minima gratis, (a) thalassa modelli (11 Grandi + righeStile), (b) 6× libreria rides --giro mezzi,
    // (c) orichalcum --modelli 30 --tetto 5, (d) astra oggetti Sonnet 5.5, (e) neapolis edifici-piccoli,
    // (TM6) 6× riscolture Medie/case comuni piccole + Grandi indossate sotto soglia (--giro taglia-minima).
    expect(list.map((u) => G.entryKey(u))).toEqual([
      'thalassa:script-taglia-minima',
      'neapolis:script-taglia-minima',
      'sidera:script-taglia-minima',
      'thalassa:rigenera-modelli-stile-grandi',
      'neapolis:rigenera-libreria-mezzi',
      'orichalcum:rigenera-libreria-mezzi',
      'sidera:rigenera-libreria-mezzi',
      'aurora:rigenera-libreria-mezzi',
      'astra:rigenera-libreria-mezzi',
      'thalassa:rigenera-libreria-mezzi',
      'orichalcum:modelli-mancanti',
      'astra:rigenera-oggetti',
      'neapolis:script-edifici-piccoli',
      'thalassa:rigenera-modelli-taglia-minima',
      'astra:rigenera-modelli-taglia-minima',
      'neapolis:rigenera-modelli-taglia-minima',
      'aurora:rigenera-modelli-taglia-minima',
      'sidera:rigenera-modelli-taglia-minima',
      'orichalcum:rigenera-modelli-taglia-minima',
      // (T676d, ADR-0387) 6× la seconda voce dei ruoli che ne hanno una sola (e la prima di quelli senza): --generi structure --giro voci-sole.
      'orichalcum:rigenera-libreria-voci-sole',
      'aurora:rigenera-libreria-voci-sole',
      'sidera:rigenera-libreria-voci-sole',
      'neapolis:rigenera-libreria-voci-sole',
      'astra:rigenera-libreria-voci-sole',
      'thalassa:rigenera-libreria-voci-sole',
      // (T711, ADR-0389) 6× i mobili che le stanze chiedono per funzione e la libreria non ha: --generi furniture --giro mobili.
      'neapolis:rigenera-libreria-mobili',
      'aurora:rigenera-libreria-mobili',
      'orichalcum:rigenera-libreria-mobili',
      'astra:rigenera-libreria-mobili',
      'sidera:rigenera-libreria-mobili',
      'thalassa:rigenera-libreria-mobili',
    ]);
    // Nessuna chiave duplicata, nessuna voce invalida, ogni comando genera accettato da parseArgs.
    expect(new Set(list.map((u) => G.entryKey(u))).size).toBe(list.length);
    const conf = G.generatorConf(real);
    for (const u of list) {
      expect(G.entryError(u)).toBeUndefined();
      const built = G.buildCommand(conf, u, Number(u.tettoSettimana ?? 10));
      expect('errore' in built).toBe(false);
      if ('args' in built && !built.script) {
        expect(built.args.slice(0, 4)).toEqual(['npm', 'run', 'genera', '--']);
        const parsed = parseArgs(built.args.slice(4));
        expect(typeof parsed).toBe('object');
      }
    }
    // Esecuzione completa di tutte le 19 voci con comando finto (mai su universi veri).
    const h = makeHarness(list);
    h.config.generatore = { ...real.generatore, coda: [] };
    for (let i = 0; i < list.length; i++) {
      const d = h.gen.tick({ budget: budget(), nowMs: DAY_NOW + i * 60_000 });
      expect(d.azione).toBe('avvia');
      h.end('finito — 1 passi in questa esecuzione');
    }
    expect(h.gen.tick({ budget: budget(), nowMs: DAY_NOW + list.length * 60_000 })).toMatchObject({ azione: 'attende', motivo: 'nessun universo da generare' });
    expect(h.procs).toHaveLength(list.length);
  });

  it('taglia-minima --ripara: ingrandisce per densità dove regge, rispetta cancello ADR-0143, mette tag prima ed è idempotente (T722)', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tm6-repair-'));
    dirs.push(root);
    const repoDir = path.join(root, 'prova');
    fs.mkdirSync(repoDir, { recursive: true });
    const makeHouseXml = (doorH: number) => `<sequence values="BWDRLO" size="50 50 50">
  <color symbol="W" value="d8c9a3" name="muro"/>
  <color symbol="D" value="7d766c" name="pavimento"/>
  <color symbol="R" value="9a4632" name="tetto"/>
  <color symbol="L" value="5a3218" name="porta"/>
  <color symbol="O" hidden="True" name="porta aperta"/>
  <box at="24.5 24.5 0" size="46 46 36" color="W"/>
  <box at="24.5 24.5 2" size="42 42 32" color="B"/>
  <box at="24.5 24.5 0" size="46 46 2" color="D"/>
  <box at="24.5 24.5 36" size="48 48 2" color="R"/>
  <box at="24.5 46.5 2" size="10 2 ${doorH}" color="L"/>
  <action name="open" label="Apri la porta"><all in="L" out="O"/></action>
  <action name="close" label="Chiudi la porta"><all in="O" out="L"/></action>
</sequence>\n`;

    const index = JSON.parse(bundledFiles['models/index.json']) as Record<string, Record<string, unknown>>;
    index['struttura-casa-ingrandibile-medium'] = { class: 'structure', size: 'medium', vpt: 20, name: 'Casa piccola ingrandibile', floor: { floor: 4.1, side: 2.0 } };
    index['struttura-porta-bassa-medium'] = { class: 'structure', size: 'medium', vpt: 20, name: 'Casa dalla porta bassa' };
    index['obj-pozzo-di-piazza'] = { class: 'building', vpt: 20, name: 'Pozzo di piazza' };

    for (const [rel, content] of Object.entries(bundledFiles)) {
      const full = path.join(repoDir, rel);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content);
    }
    fs.writeFileSync(path.join(repoDir, 'models', 'index.json'), `${JSON.stringify(index, null, 1)}\n`);
    fs.writeFileSync(path.join(repoDir, 'models', 'struttura-casa-ingrandibile-medium.xml'), makeHouseXml(28));
    fs.writeFileSync(path.join(repoDir, 'models', 'struttura-porta-bassa-medium.xml'), makeHouseXml(10));
    fs.writeFileSync(path.join(repoDir, 'models', 'obj-pozzo-di-piazza.xml'), makeHouseXml(28));

    git(repoDir, 'init', '-q');
    git(repoDir, 'config', 'user.name', 'Test');
    git(repoDir, 'config', 'user.email', 'test@local');
    git(repoDir, 'add', '.');
    git(repoDir, 'commit', '-q', '-m', 'stato iniziale');
    const headBefore = git(repoDir, 'rev-parse', 'HEAD').trim();

    // Cancello ADR-0143: con mondo acceso rifiuta e non tocca nulla.
    fs.mkdirSync(path.join(root, '.running'), { recursive: true });
    fs.writeFileSync(path.join(root, '.running', 'prova.json'), JSON.stringify({ pid: process.pid }));
    const blockedWorld = await enlargeByDensity(repoDir, { repair: true, radius: 0 });
    expect(blockedWorld.error).toMatch(/mondo acceso/);
    expect(git(repoDir, 'rev-parse', 'HEAD').trim()).toBe(headBefore);
    fs.rmSync(path.join(root, '.running', 'prova.json'));

    // Cancello ADR-0143: con un'altra generazione in corso rifiuta e non tocca nulla.
    fs.mkdirSync(path.join(root, '.generation'), { recursive: true });
    fs.writeFileSync(path.join(root, '.generation', 'prova.lock'), JSON.stringify({ pid: process.pid }));
    const blockedLock = await enlargeByDensity(repoDir, { repair: true, radius: 0 });
    expect(blockedLock.error).toMatch(/si sta già generando/);
    expect(git(repoDir, 'rev-parse', 'HEAD').trim()).toBe(headBefore);
    fs.rmSync(path.join(root, '.generation', 'prova.lock'));

    // Riparazione vera: mette tag prima-di-taglia-minima su headBefore, ingrandisce solo la voce che regge, lascia intatte porta bassa e pozzo.
    const r1 = await enlargeByDensity(repoDir, { repair: true, radius: 0 });
    expect(r1.error).toBeUndefined();
    expect(r1.tag).toBe('made');
    expect(r1.fixes.map((f) => f.id)).toEqual(['struttura-casa-ingrandibile-medium']);
    expect(r1.fixes[0].from).toBe(20);
    expect(r1.fixes[0].to).toBeGreaterThanOrEqual(8);
    expect(r1.fixes[0].to).toBeLessThan(20);
    expect(r1.skipped.some((s) => s.id === 'struttura-porta-bassa-medium' && /porta/.test(s.reason))).toBe(true);
    expect(r1.fixes.some((f) => f.id === 'obj-pozzo-di-piazza')).toBe(false);
    expect(git(repoDir, 'rev-parse', `refs/tags/${BEFORE_TAG}`).trim()).toBe(headBefore);
    const headAfter = git(repoDir, 'rev-parse', 'HEAD').trim();
    expect(headAfter).not.toBe(headBefore);
    const updatedIndex = JSON.parse(fs.readFileSync(path.join(repoDir, 'models', 'index.json'), 'utf8')) as Record<string, Record<string, unknown>>;
    expect(updatedIndex['struttura-casa-ingrandibile-medium'].vpt).toBe(r1.fixes[0].to);
    expect(updatedIndex['struttura-casa-ingrandibile-medium'].floor).toBeUndefined();
    expect(updatedIndex['struttura-porta-bassa-medium'].vpt).toBe(20);
    expect(updatedIndex['obj-pozzo-di-piazza'].vpt).toBe(20);

    // Idempotenza: una seconda corsa non trova più nulla, non crea commit né sposta il tag.
    const r2 = await enlargeByDensity(repoDir, { repair: true, radius: 0 });
    expect(r2.error).toBeUndefined();
    expect(r2.fixes).toEqual([]);
    expect(git(repoDir, 'rev-parse', 'HEAD').trim()).toBe(headAfter);
    expect(git(repoDir, 'rev-parse', `refs/tags/${BEFORE_TAG}`).trim()).toBe(headBefore);
  });

  it('taglia-minima: la guardia isDirectRun scatta sotto vite-node (forma di REPAIR_SCRIPTS) e mai sotto Vitest (T758)', () => {
    const cmd = G.directCommand(G.REPAIR_SCRIPTS['taglia-minima'], process.cwd());
    // `vite-node` senza `--script` lascia `argv[1]` sul proprio entry (`cli.mjs` o `vite-node.mjs`) e toglie il file dello script.
    expect(isDirectRun([cmd[0], cmd[1], 'universes/sidera'], {})).toBe(true);
    expect(isDirectRun(['node', 'node_modules/vite-node/vite-node.mjs', 'universes/sidera'], {})).toBe(true);
    expect(isDirectRun(['node', path.resolve('lab/scripts/taglia-minima.ts'), 'universes/sidera'], {})).toBe(true);
    // Mai quando importato da Vitest o da un altro script.
    expect(isDirectRun([cmd[0], cmd[1], 'universes/sidera'], { VITEST: 'true' })).toBe(false);
    expect(isDirectRun(['node', 'node_modules/vitest/vitest.mjs'], {})).toBe(false);
    expect(isDirectRun(['node', 'lab/scripts/edifici-piccoli.ts'], {})).toBe(false);
    expect(isDirectRun(['node'], {})).toBe(false);
  });

  it('rigenerazione TM6: --tipi crea casa-comune-medium mancante e promuove struttura-*-medium legacy a structure Media 4×4×4', async () => {
    const house = 'Case basse di pietra di corallo imbiancata a calce';
    const mediumHouseId = commonHouseModel(house, MEDIUM_HOUSE);
    const terrain = JSON.parse(bundledFiles['modules/world.terrain/manifest.json']);
    terrain.commonHouse = house;
    const idx = JSON.parse(bundledFiles['models/index.json']);
    idx['struttura-la-casetta-del-fattore--medium'] = { class: 'building', vpt: 20, name: 'Casetta del fattore' };
    const files: Record<string, string> = {
      ...bundledFiles,
      'modules/world.terrain/manifest.json': JSON.stringify(terrain),
      'models/index.json': JSON.stringify(idx),
      'models/struttura-la-casetta-del-fattore--medium.xml': bundledFiles['models/building.xml'],
    };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    // `casa-comune-medium-<hash>` non è ancora nell'indice ma nominata in `--tipi` viene chiesta come structure Media abitazione.
    const targets = regenerationTargets(k, [], { only: [mediumHouseId, 'struttura-la-casetta-del-fattore--medium'] });
    const commonTarget = targets.find((t) => t.id === mediumHouseId);
    expect(commonTarget).toBeDefined();
    expect(commonTarget!.request).toMatchObject({ id: mediumHouseId, classe: 'structure', taglia: 'medium', dwelling: true });
    expect(commonTarget!.request.aspetto).toMatch(/a building one enters, with the door at the front/);
    // La vecchia Media salvata come `building` viene promossa a `structure` Media (4×4×4 a 16 con porta).
    const legacyTarget = targets.find((t) => t.id === 'struttura-la-casetta-del-fattore--medium');
    expect(legacyTarget).toBeDefined();
    expect(legacyTarget!.request).toMatchObject({ classe: 'structure', taglia: 'medium' });
    expect(legacyTarget!.request.aspetto).toMatch(/a building one enters, with the door at the front/);
    // Un landmark o un `obj-*` di classe `building` resta `building` senza porta.
    expect(requestOf('obj-fornace-da-calce', { class: 'building', name: 'Fornace da calce' }, []).classe).toBe('building');
  });
});

describe('scheda Generatore, storia, ricostruzione del passato, ora nei registri e rotte (T814)', () => {
  const dirs: string[] = [];
  afterEach(() => { for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true }); });

  const T0 = Date.parse('2026-12-25T10:00:00.000Z');
  const RESET_T = new Date(T0 + 48 * H).toISOString();
  const makeBudget = (o: Partial<Budget[string]> = {}): Budget => ({
    claude: {
      residuo: 60,
      sessione: 80,
      resetSettimana: RESET_T,
      contatori: [
        { nome: 'Current session', finestra: '5h', residuo: o.sessione ?? 80, reset: new Date(T0 + 2 * H).toISOString() },
        { nome: 'Current week', finestra: 'settimana', residuo: o.residuo ?? 60, reset: RESET_T },
      ],
      ...o,
    },
  });

  const makeWorld = (generazione?: Record<string, unknown>[]) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gen-t814-'));
    dirs.push(dir);
    const stateDir = path.join(dir, '.pipeline');
    const logs = path.join(stateDir, 'log');
    const progressDir = path.join(dir, 'universes', '.generation');
    const queueDir = path.join(dir, 'universes', '.queue');
    fs.mkdirSync(logs, { recursive: true });
    fs.mkdirSync(progressDir, { recursive: true });
    fs.mkdirSync(queueDir, { recursive: true });
    const procs: Array<{ pid: number; args: string[]; alive: boolean }> = [];
    let nextPid = 5000;
    const spawnFn = (cmd: string, args: string[]) => {
      const p = { pid: nextPid++, args: [cmd, ...args], alive: true };
      procs.push(p);
      return { pid: p.pid, on() {}, unref() {} };
    };
    const config = {
      riserva: 2,
      sogliaUnSolo: 2,
      maxParalleli: 2,
      approvazione: 'manuale',
      orchestratore: 'claude',
      providers: { claude: { cmd: 'claude', modello: 'Opus' } },
      limiti: { provider: { claude: 3 } },
      generatore: { provider: 'claude', sessioneMinima: 30, sessioneArresto: 15, comando: ['genera', '{universo}', '--tema', '{ambientazione}', '--tetto', '{tetto}'], coda: ['npm', 'run', 'abbonamento'] },
      generazione: generazione ?? [
        { universo: 'orichalcum', ambientazione: 'steampunk', tettoSettimana: 25 },
        { universo: 'neapolis', ambientazione: 'moderno', tettoSettimana: 25 },
      ],
    };
    const stateFile = path.join(stateDir, 'generatore.json');
    const switchFile = path.join(stateDir, 'generatore-spento.json');
    const historyFile = path.join(stateDir, 'generatore-storia.jsonl');
    const netStateFile = path.join(stateDir, 'rete.json');
    const reportFile = path.join(stateDir, 'diario.md');
    const isAlive = (pid: number) => Boolean(procs.find((x) => x.pid === pid)?.alive);
    const kill = (pid: number) => { const p = procs.find((x) => x.pid === pid); if (p) p.alive = false; };
    const gen = new G.Generator({
      config, repo: dir, logs, stateFile, switchFile, historyFile, reportFile, netStateFile,
      spawnFn, kill, isAlive,
    });
    const end = (line: string) => {
      const run = gen.load().corrente;
      fs.writeFileSync(run.log, `${line}\n`);
      procs.find((p) => p.pid === run.pid)!.alive = false;
    };
    return { dir, stateDir, logs, progressDir, queueDir, procs, config, stateFile, switchFile, historyFile, netStateFile, reportFile, isAlive, kill, gen, end };
  };

  it('storia: partenza, errore, ritentativo a sei ore, fermata e ripresa, rete, accensione/spegnimento e riavvio con processo vivo', async () => {
    const w = makeWorld([{ universo: 'orichalcum', ambientazione: 'steampunk', tettoSettimana: 25 }]);

    // 1. Prima partenza
    w.gen.tick({ budget: makeBudget(), nowMs: T0 });
    const run1 = w.gen.load().corrente;
    expect(run1.id).toBeTruthy();
    expect(run1.logCoda).toMatch(/^generatore-coda-.*\.log$/);

    // 2. Riavvio della pipeline con la generazione ancora viva: NON è una ripresa, nessun nuovo evento!
    const genRestarted = new G.Generator({
      config: w.config, repo: w.dir, logs: w.logs, stateFile: w.stateFile, switchFile: w.switchFile,
      historyFile: w.historyFile, reportFile: w.reportFile, netStateFile: w.netStateFile,
      spawnFn: () => { throw new Error('non deve rilanciare un processo vivo'); },
      kill: w.kill, isAlive: w.isAlive,
    });
    expect(genRestarted.tick({ budget: makeBudget(), nowMs: T0 + 60_000 }).azione).toBe('continua');
    let hist = G.readGeneratorHistory(w.historyFile);
    expect(hist).toHaveLength(1);
    expect(hist[0]).toMatchObject({ evento: 'partenza', tipo: 'prima', voce: 'orichalcum', id: run1.id });

    // 3. Fermata per finestra 5 ore -> ripresa con da='finestra'
    w.gen.tick({ budget: makeBudget({ sessione: 10 }), nowMs: T0 + 5 * 60_000 });
    w.gen.tick({ budget: makeBudget({ sessione: 80 }), nowMs: T0 + 10 * 60_000 });
    hist = G.readGeneratorHistory(w.historyFile);
    expect(hist[1]).toMatchObject({ evento: 'fermata', da: 'finestra', id: run1.id });
    expect(hist[2]).toMatchObject({ evento: 'partenza', tipo: 'ripresa', da: 'finestra', voce: 'orichalcum' });

    // 4. Fine in errore -> ritentativo dopo 6 ore col numero 1
    w.end('passo modello:m1 [2026-12-25T10:12:00Z]\nerrore: modello:m1: claude: risposta vuota dalla CLI (non ripetuta) — 0 passi in questa esecuzione [2026-12-25T10:13:00Z]');
    w.gen.tick({ budget: makeBudget(), nowMs: T0 + 15 * 60_000 });
    hist = G.readGeneratorHistory(w.historyFile);
    const errEv = hist.at(-1)!;
    expect(errEv).toMatchObject({ evento: 'fine', esito: 'errore', passi: 0 });
    expect(errEv.riprova).toBe(new Date(T0 + 15 * 60_000 + 6 * H).toISOString());

    // Dopo 6 ore e 1 minuto: parte il ritentativo #1
    w.gen.tick({ budget: makeBudget(), nowMs: T0 + 6 * H + 16 * 60_000 });
    hist = G.readGeneratorHistory(w.historyFile);
    expect(hist.at(-1)).toMatchObject({ evento: 'partenza', tipo: 'ritentativo', tentativo: 1, da: 'errore', voce: 'orichalcum' });

    // 5. Caduta rete e ritorno rete (con durata), poi ripresa da 'rete'
    w.end('errore: fetch failed ECONNRESET — 0 passi in questa esecuzione');
    const dropAt = T0 + 6 * H + 20 * 60_000;
    w.gen.tick({ budget: makeBudget(), nowMs: dropAt });
    hist = G.readGeneratorHistory(w.historyFile);
    expect(hist.some((e) => e.evento === 'fine' && e.esito === 'rete')).toBe(true);
    expect(hist.some((e) => e.evento === 'rete_caduta')).toBe(true);

    // Sonda rete fallita, poi riuscita: registra rete_tornata con durata e riparte con da='rete'
    await w.gen.tickAsync({ budget: makeBudget(), nowMs: dropAt + 2 * 60_000, probe: async () => ({ ok: false, motivo: 'ECONNRESET' }) });
    await w.gen.tickAsync({ budget: makeBudget(), nowMs: dropAt + 5 * 60_000, probe: async () => ({ ok: true }) });
    hist = G.readGeneratorHistory(w.historyFile);
    const back = hist.find((e) => e.evento === 'rete_tornata');
    expect(back).toBeDefined();
    expect(back!.durataMs).toBeGreaterThanOrEqual(5 * 60_000);
    expect(hist.at(-1)).toMatchObject({ evento: 'partenza', tipo: 'ripresa', da: 'rete' });

    // 6. Autore spegne e riaccende
    G.setGeneratorSwitch(w.switchFile, true, 'autore', { historyFile: w.historyFile, nowMs: dropAt + 6 * 60_000 });
    w.gen.tick({ budget: makeBudget(), nowMs: dropAt + 7 * 60_000 });
    G.setGeneratorSwitch(w.switchFile, false, 'autore', { historyFile: w.historyFile, nowMs: dropAt + 8 * 60_000 });
    hist = G.readGeneratorHistory(w.historyFile);
    expect(hist.some((e) => e.evento === 'spento' && e.chi === 'autore')).toBe(true);
    expect(hist.some((e) => e.evento === 'acceso' && e.chi === 'autore')).toBe(true);
  });

  it('storia: tiene al più 2 000 righe, salta righe rotte e non ferma il generatore se il file non si scrive', () => {
    const w = makeWorld([{ universo: 'orichalcum', ambientazione: 'steampunk', tettoSettimana: 25 }]);
    // 2005 righe -> ne restano 2000 (le ultime)
    const lines = Array.from({ length: 2004 }, (_, i) => JSON.stringify({ t: new Date(T0 + i * 1000).toISOString(), evento: 'acceso', n: i }));
    fs.writeFileSync(w.historyFile, `${lines.join('\n')}\n`);
    G.appendGeneratorHistory(w.historyFile, { t: new Date(T0 + 2004 * 1000).toISOString(), evento: 'spento', n: 2004 });
    const trimmed = G.readGeneratorHistory(w.historyFile);
    expect(trimmed).toHaveLength(G.MAX_HISTORY_LINES);
    expect(trimmed[0].n).toBe(5);
    expect(trimmed.at(-1)!.n).toBe(2004);

    // Righe rotte e non-oggetti vengono saltate senza eccezioni
    fs.writeFileSync(w.historyFile, `{"evento":"acceso","t":"${new Date(T0).toISOString()}"}\n{rotta!!\n123\n[]\n{"evento":"spento","t":"${new Date(T0 + 1000).toISOString()}"}\n`);
    expect(G.readGeneratorHistory(w.historyFile).map((e) => e.evento)).toEqual(['acceso', 'spento']);

    // File non scrivibile (una cartella al posto del file): il generatore continua normalmente
    const badPath = path.join(w.stateDir, 'storia-bloccata');
    fs.mkdirSync(badPath, { recursive: true });
    const genUnwritable = new G.Generator({
      config: w.config, repo: w.dir, logs: w.logs, stateFile: w.stateFile, switchFile: w.switchFile,
      historyFile: badPath, reportFile: w.reportFile, netStateFile: w.netStateFile,
      spawnFn: (cmd: string, args: string[]) => {
        const p = { pid: 9001, args: [cmd, ...args], alive: true };
        w.procs.push(p);
        return { pid: p.pid, on() {}, unref() {} };
      },
      kill: w.kill, isAlive: w.isAlive,
    });
    expect(() => genUnwritable.tick({ budget: makeBudget(), nowMs: T0 })).not.toThrow();
    expect(genUnwritable.load().corrente?.pid).toBe(9001);
  });

  it('ricostruzione del passato una volta sola su esempi veri dai registri e dal diario', () => {
    const w = makeWorld();
    const writeLog = (name: string, content: string, mtimeIso: string) => {
      const f = path.join(w.logs, name);
      fs.writeFileSync(f, content);
      const t = new Date(mtimeIso);
      fs.utimesSync(f, t, t);
    };

    // 1. Esempio vero: tempo scaduto su orichalcum (rigenera modelli)
    writeLog(
      'generatore-orichalcum-2026-11-28T15-43-00-171Z.log',
      [
        'rigenerazione dei modelli: 30 tipi (7 mobili, 16 strutture, 3 edifici, 4 figure) su 25 luoghi pianificati',
        'passo rigenera:struttura-il-capannone-dei-telai-a-vapor',
        'errore: rigenera:struttura-il-capannone-dei-telai-a-vapor: claude: tempo scaduto (non ripetuta) — 19 passi in questa esecuzione',
      ].join('\n'),
      '2026-11-28T17:26:49.000Z',
    );
    // 2. Esempio vero: risposta vuota dalla CLI su sidera
    writeLog(
      'generatore-sidera-2026-11-28T17-26-48-772Z.log',
      [
        'passo rigenera:obj-panca-della-tettoia-dei',
        'passo rigenera:sidera-capsula-criogenica',
        'passo rigenera:sidera-estrattore-plasma',
        'errore: rigenera:sidera-estrattore-plasma: claude: risposta vuota dalla CLI (non ripetuta) — 2 passi in questa esecuzione',
      ].join('\n'),
      '2026-11-28T17:33:32.000Z',
    );
    writeLog(
      'generatore-coda-2026-11-28T17-26-48-772Z.log',
      '[servi] Richiesta 00mx0ou8qw-0djem0: error (risposta vuota dalla CLI), speso 27.82 $ di 100.00 $ questo mese (la CLI dice 27.82 $)\n',
      '2026-11-28T17:33:31.000Z',
    );
    // 3. Esempio vero: Credit balance is too low + la Genesi non è riuscita su aurora
    writeLog(
      'generatore-aurora-2026-11-30T22-22-00-919Z.log',
      [
        'passo genesi',
        '  Il Concilio si riunisce',
        'errore: genesi: la Genesi non è riuscita (1 scritture del passo non scritte) — 0 passi in questa esecuzione',
      ].join('\n'),
      '2026-11-30T22:22:30.000Z',
    );
    writeLog(
      'generatore-coda-2026-11-30T22-22-00-919Z.log',
      '[servi] Mi fermo: errore CLI (claude): Credit balance is too low, speso 74.13 $ di 86.01 $ questo mese (la CLI dice 74.13 $).\n',
      '2026-11-30T22:22:25.000Z',
    );
    // 4. Esempio vero: limite abbonamento claude raggiunto + fermata dal diario + ripresa
    writeLog(
      'generatore-orichalcum-2026-12-18T11-01-31-460Z.log',
      'passo libreria:structure:forno\n',
      '2026-12-18T11:46:24.000Z',
    );
    writeLog(
      'generatore-coda-2026-12-18T11-01-31-460Z.log',
      [
        '[servi] Richiesta 00mxsx8oyy-1cb8dk: limit (limite abbonamento claude raggiunto, reset alle 2026-12-18T15:00:00.000Z)',
        '[servi] Limite raggiunto per claude. Pausa fino al reset: 2026-12-18T15:00:00.000Z (~13000s)...',
      ].join('\n'),
      '2026-12-18T11:46:20.000Z',
    );
    writeLog(
      'generatore-orichalcum-2026-12-18T15-02-46-039Z.log',
      'passo libreria:structure:mulino\nfinito — 1 passi in questa esecuzione\n',
      '2026-12-18T15:35:59.000Z',
    );

    fs.writeFileSync(w.reportFile, [
      '- [2026-11-28T15:43:00.500Z] generatore: rigenera i modelli di orichalcum su claude, tetto 25 % della settimana (speso finora 0 %)',
      '- [2026-11-28T17:26:49.073Z] generatore: orichalcum errore (rigenera:struttura-il-capannone-dei-telai-a-vapor: claude: tempo scaduto (non ripetuta)), speso 0 % in questa esecuzione',
      '- [2026-11-28T17:26:49.200Z] generatore: rigenera i modelli di sidera su claude, tetto 25 % della settimana (speso finora 0 %)',
      '- [2026-11-28T17:33:32.081Z] generatore: sidera errore (rigenera:sidera-estrattore-plasma: claude: risposta vuota dalla CLI (non ripetuta)), speso 0 % in questa esecuzione',
      '- [2026-12-18T11:01:31.695Z] generatore: rigenera la libreria di orichalcum (giro voci-sole) su claude, tetto 10 % della settimana (speso finora 0 %)',
      '- [2026-12-18T11:46:24.530Z] generatore: fermo orichalcum (claude è fermo o sospeso), il lavoro fatto resta e riprende da lì',
      '- [2026-12-18T15:02:46.039Z] generatore: rigenera la libreria di orichalcum (giro voci-sole) su claude, tetto 10 % della settimana (speso finora 6 %)',
      '- [2026-12-18T15:35:59.686Z] generatore: orichalcum finito, speso 3 % in questa esecuzione',
    ].join('\n') + '\n');

    expect(fs.existsSync(w.historyFile)).toBe(false);
    const events = G.ensureGeneratorHistory({ historyFile: w.historyFile, logsDir: w.logs, reportFile: w.reportFile, provider: 'claude' });
    expect(fs.existsSync(w.historyFile)).toBe(true);

    const byId = (id: string) => events.filter((e) => e.id === id);
    expect(byId('orichalcum-2026-11-28T15-43-00-171Z')[1]).toMatchObject({ esito: 'errore', passi: 19, motivo: expect.stringMatching(/tempo scaduto/) });
    expect(byId('sidera-2026-11-28T17-26-48-772Z')[1]).toMatchObject({ esito: 'errore', passi: 2, motivo: expect.stringMatching(/risposta vuota dalla CLI/), logCoda: 'generatore-coda-2026-11-28T17-26-48-772Z.log' });
    // Aurora senza riga del diario: la spesa resta vuota (non inventata), l'esito viene dal log
    const auroraEnd = byId('aurora-2026-11-30T22-22-00-919Z')[1];
    expect(auroraEnd).toMatchObject({ esito: 'errore', passi: 0, motivo: expect.stringMatching(/la Genesi non è riuscita/) });
    expect(auroraEnd.speso).toBeUndefined();
    // Queue log parsing per Credit balance e limite abbonamento
    expect(G.parseQueueLog(fs.readFileSync(path.join(w.logs, 'generatore-coda-2026-11-30T22-22-00-919Z.log'), 'utf8')).fermo?.messaggio).toMatch(/Credit balance is too low/);
    expect(G.parseQueueLog(fs.readFileSync(path.join(w.logs, 'generatore-coda-2026-12-18T11-01-31-460Z.log'), 'utf8')).limiti).toEqual([
      expect.objectContaining({ reset: '2026-12-18T15:00:00.000Z', pausaSecondi: 13000 }),
    ]);
    // Orichalcum voci-sole: prima fermata (provider), poi ripresa (da='provider'), poi finito con speso=3
    expect(byId('orichalcum-2026-12-18T11-01-31-460Z')[1]).toMatchObject({ evento: 'fermata', voce: 'orichalcum:rigenera-libreria-voci-sole', da: 'provider' });
    expect(byId('orichalcum-2026-12-18T15-02-46-039Z')[0]).toMatchObject({ evento: 'partenza', tipo: 'ripresa', da: 'provider', voce: 'orichalcum:rigenera-libreria-voci-sole' });
    expect(byId('orichalcum-2026-12-18T15-02-46-039Z')[1]).toMatchObject({ evento: 'fine', esito: 'finito', passi: 1, speso: 3 });

    // Seconda chiamata: legge il file senza ricostruire di nuovo (anche se un log viene tolto)
    fs.rmSync(path.join(w.logs, 'generatore-aurora-2026-11-30T22-22-00-919Z.log'));
    const cached = G.ensureGeneratorHistory({ historyFile: w.historyFile, logsDir: w.logs, reportFile: w.reportFile, provider: 'claude' });
    expect(cached).toHaveLength(events.length);
  });

  it('ora in fondo ai registri di genera.ts e servi.ts: senza millesimi, e readOutcome / generatorNetworkError / countLogSteps leggono nuovi e vecchi', () => {
    const at = new Date('2026-12-25T18:30:05.789Z');
    const stepLine = stampGeneraLine('passo modello:casa-comune', at);
    const outcomeLine = stampGeneraLine('tetto: usato 5 % della settimana, il tetto è 5 % — 16 passi in questa esecuzione', at);
    const errNetLine = stampGeneraLine('errore: fetch failed ECONNRESET — 0 passi in questa esecuzione', at);
    const serviLine = stampServiLine('[servi] Limite raggiunto per claude. Pausa fino al reset: 2026-12-25T22:00:00.000Z (~12000s)...', at);

    expect(stepLine).toBe('passo modello:casa-comune [2026-12-25T18:30:05Z]');
    expect(outcomeLine).toMatch(/^tetto: .* — 16 passi in questa esecuzione \[2026-12-25T18:30:05Z\]$/);
    expect(serviLine).toMatch(/\[2026-12-25T18:30:05Z\]$/);
    expect(stepLine).not.toContain('.789');

    // Nuovi registri con ora
    expect(G.readOutcome(`${stepLine}\n${outcomeLine}\n`)).toEqual({ esito: 'tetto', motivo: 'usato 5 % della settimana, il tetto è 5 %' });
    expect(G.generatorNetworkError(errNetLine)).toMatch(/ECONNRESET/);
    expect(G.countLogSteps(`${stepLine}\n`)).toMatchObject({ ultimoPasso: 'modello:casa-comune', ultimoPassoDal: '2026-12-25T18:30:05Z' });
    expect(G.parseQueueLog(serviLine).limiti[0]).toMatchObject({ t: '2026-12-25T18:30:05Z', reset: '2026-12-25T22:00:00.000Z', pausaSecondi: 12000 });

    // Vecchi registri senza ora
    expect(G.readOutcome('passo genesi\nfinito — 1 passi in questa esecuzione\n')).toEqual({ esito: 'finito' });
    expect(G.countLogSteps('passo genesi\n')).toMatchObject({ ultimoPasso: 'genesi' });
    expect(G.countLogSteps('passo genesi\n').ultimoPassoDal).toBeUndefined();
  });

  it('rotte /api/generatore e /api/generatore/<id>: tutti gli stati, nessun prompt, *.presa.json vecchie ignorate, nessun path traversal', () => {
    const w = makeWorld([
      { universo: 'orichalcum', ambientazione: 'steampunk', tettoSettimana: 25 },
      { universo: 'neapolis', ambientazione: 'moderno', tettoSettimana: 10 },
    ]);
    const apiOpts = (extra: Record<string, unknown> = {}) => ({
      repo: w.dir, stateDir: w.stateDir, config: w.config, isAlive: w.isAlive, nowMs: T0, ...extra,
    });

    // Caso 1: senza nessun file
    const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gen-empty-'));
    dirs.push(emptyDir);
    const emptyRes = W.handleApi('GET', '/api/generatore', {}, { repo: emptyDir, stateDir: path.join(emptyDir, '.pipeline'), config: { providers: { claude: { cmd: 'claude' } }, generatore: {}, generazione: [] }, nowMs: T0 });
    expect(emptyRes.status).toBe(200);
    expect(emptyRes.data).toMatchObject({ stato: 'fermo', lista: [], storia: [] });
    expect(emptyRes.data.problemi).toMatchObject({ vociInErrore: [], passiFalliti: [], passiLasciati: [], limiti: [], rete: null });

    // Caso 2: in corso (fasi, passo in corso con ora, coda con beat vivo, presa vecchia esclusa, niente prompt)
    fs.writeFileSync(path.join(w.stateDir, 'budget.json'), JSON.stringify(makeBudget()));
    fs.writeFileSync(path.join(w.progressDir, 'orichalcum.json'), JSON.stringify({
      passi: ['genesi', 'libreria:weights:a', 'luogo:0,0', 'luogo:1,0', 'modello:m1'],
      tetto: 25,
      consumo: { reset: RESET_T, ultimo: 40, speso: 6 },
      tries: { 'modello:m2': 2, 'modello:m3': 3 },
    }));
    w.gen.tick({ budget: makeBudget(), nowMs: T0 });
    const run = w.gen.load().corrente;
    fs.writeFileSync(run.log, 'passo genesi [2026-12-25T10:00:05Z]\npasso luogo:0,1 [2026-12-25T10:01:00Z]\n');
    fs.writeFileSync(path.join(w.logs, run.logCoda), '[servi] Avvio servitore per «claude» [2026-12-25T10:00:01Z]\n[servi] Richiesta r1: limit (limite abbonamento claude raggiunto, reset alle 2026-12-25T14:00:00.000Z) [2026-12-25T10:01:30Z]\n[servi] Limite raggiunto per claude. Pausa fino al reset: 2026-12-25T14:00:00.000Z (~14300s)... [2026-12-25T10:01:30Z]\n');
    // Heartbeat vivo del servitore
    const beatPid = w.procs[0].pid;
    fs.writeFileSync(path.join(w.queueDir, 'servitore-claude.json'), JSON.stringify({ pid: beatPid, tempo: new Date(T0 + 2 * 60_000 - 5000).toISOString() }));
    // Richiesta presa VECCHIA (nata prima dell'esecuzione -> resto di processo ucciso, non conta!)
    fs.writeFileSync(path.join(w.queueDir, '00old.presa.json'), JSON.stringify({
      id: '00old', provider: 'claude', agent: 'narrator', task: 'old.task', system: 'SEGRETO_OLD', prompt: 'PROMPT_SEGRETO_OLD', creata: new Date(T0 - 60_000).toISOString(),
    }));
    // Richiesta presa NUOVA (in volo) e richiesta IN ATTESA (con prompt che NON deve mai uscire!)
    fs.writeFileSync(path.join(w.queueDir, '00live.presa.json'), JSON.stringify({
      id: '00live', provider: 'claude', agent: 'sculptor', task: 'model.sculpt', system: 'SYS_SEGRETO', prompt: 'PROMPT_SEGRETO_VOLO', creata: new Date(T0 + 30_000).toISOString(),
    }));
    fs.writeFileSync(path.join(w.queueDir, '00wait.richiesta.json'), JSON.stringify({
      id: '00wait', provider: 'claude', agent: 'cartographer', task: 'place.plan', system: 'SYS_SEGRETO', prompt: 'PROMPT_SEGRETO_ATTESA', creata: new Date(T0 + 45_000).toISOString(),
    }));

    const liveRes = W.handleApi('GET', '/api/generatore', {}, apiOpts({ nowMs: T0 + 2 * 60_000 }));
    expect(liveRes.status).toBe(200);
    const liveJson = JSON.stringify(liveRes.data);
    expect(liveJson).not.toContain('PROMPT_SEGRETO');
    expect(liveJson).not.toContain('SYS_SEGRETO');
    expect(liveJson).not.toContain('old.task');
    expect(liveRes.data.stato).toBe('in corso');
    expect(liveRes.data.adessoDettaglio.corrente).toMatchObject({
      id: run.id,
      voce: 'orichalcum',
      passoCorrente: { id: 'luogo:0,1', dal: '2026-12-25T10:01:00Z' },
    });
    const luoghiPhase = liveRes.data.adessoDettaglio.corrente.fasi.find((f: any) => f.id === 'luoghi');
    expect(luoghiPhase).toMatchObject({ fatti: 2, totale: 25, mancano: 23, inCorso: true });
    expect(liveRes.data.adessoDettaglio.coda.servitore?.vivo).toBe(true);
    expect(liveRes.data.adessoDettaglio.coda.inVolo).toEqual([{ agente: 'sculptor', compito: 'model.sculpt', ora: new Date(T0 + 30_000).toISOString() }]);
    expect(liveRes.data.adessoDettaglio.coda.inAttesa).toEqual([{ agente: 'cartographer', compito: 'place.plan', ora: new Date(T0 + 45_000).toISOString() }]);
    expect(liveRes.data.problemi.passiFalliti).toEqual([{ voce: 'orichalcum', universo: 'orichalcum', passo: 'modello:m2', tentativi: 2, maxTentativi: 3 }]);
    expect(liveRes.data.problemi.passiLasciati).toEqual([{ voce: 'orichalcum', universo: 'orichalcum', passo: 'modello:m3', tentativi: 3, maxTentativi: 3 }]);
    expect(liveRes.data.problemi.limiti).toHaveLength(1);
    expect(liveRes.data.problemi.limiti[0]).toMatchObject({ attiva: true, pausaSecondi: 14300, reset: '2026-12-25T14:00:00.000Z' });

    // GET /api/generatore/<id>: legge i due registri dell'esecuzione nota, rifiuta percorsi / id sconosciuti
    const logsOk = W.handleApi('GET', `/api/generatore/${encodeURIComponent(run.id)}`, {}, apiOpts());
    expect(logsOk.status).toBe(200);
    expect(logsOk.data.log.righe.join('\n')).toContain('passo luogo:0,1');
    expect(logsOk.data.logCoda.righe.join('\n')).toContain('Limite raggiunto');
    expect(W.handleApi('GET', '/api/generatore/..%2F..%2F.env', {}, apiOpts()).status).toBe(404);
    expect(W.handleApi('GET', '/api/generatore/non-esiste', {}, apiOpts()).status).toBe(404);
    // Anche un file reale in logsDir non presente nella storia viene rifiutato
    fs.writeFileSync(path.join(w.logs, 'generatore-segreto-2026-12-25T00-00-00-000Z.log'), 'segreto');
    expect(W.handleApi('GET', '/api/generatore/segreto-2026-12-25T00-00-00-000Z', {}, apiOpts()).status).toBe(404);

    // Caso 3: in errore (voce fallita, riprova a +6h)
    w.end('errore: modello:m2: claude: tempo scaduto — 0 passi in questa esecuzione');
    w.gen.tick({ budget: makeBudget({ sessione: 10 }), nowMs: T0 + 3 * 60_000 });
    const errRes = W.handleApi('GET', '/api/generatore', {}, apiOpts({ nowMs: T0 + 4 * 60_000 }));
    expect(errRes.data.stato).toBe('errore');
    expect(errRes.data.problemi.vociInErrore).toHaveLength(1);
    expect(errRes.data.problemi.vociInErrore[0]).toMatchObject({ voce: 'orichalcum', motivo: expect.stringMatching(/tempo scaduto/) });
    expect(errRes.data.adessoDettaglio.coda.inVolo).toEqual([]); // nessun processo in corso -> nessuna .presa.json conta

    // Caso 4: rete giù
    fs.writeFileSync(w.netStateFile, JSON.stringify({
      claude: { stato: 'giu', caduta: new Date(T0).toISOString(), motivo: 'rete (ECONNRESET)', tentativi: 3, prossimo: new Date(T0 + 10 * 60_000).toISOString() },
    }));
    const netRes = W.handleApi('GET', '/api/generatore', {}, apiOpts({ nowMs: T0 + 4 * 60_000 }));
    expect(netRes.data.stato).toBe('errore');
    expect(netRes.data.problemi.rete).toMatchObject({ chiave: 'claude', motivo: 'rete (ECONNRESET)', tentativi: 3 });
    expect(netRes.data.adessoDettaglio.riparteMotivo).toBe('prossimo controllo rete');

    // Caso 5: al tetto settimanale (tutte le voci al tetto -> fermo con riparte al reset)
    fs.rmSync(w.netStateFile, { force: true });
    fs.writeFileSync(w.stateFile, JSON.stringify({
      universi: {
        orichalcum: { stato: 'tetto', t: new Date(T0).toISOString(), fino: RESET_T },
        neapolis: { stato: 'tetto', t: new Date(T0).toISOString(), fino: RESET_T },
      },
      attesa: 'nessun universo da generare',
    }));
    const capRes = W.handleApi('GET', '/api/generatore', {}, apiOpts({ nowMs: T0 + 5 * 60_000 }));
    expect(capRes.data.stato).toBe('fermo');
    expect(capRes.data.adessoDettaglio.riparte).toBe(RESET_T);
    expect(capRes.data.lista.every((x: any) => x.stato === 'tetto')).toBe(true);

    // Caso 6: fermo (spento dall'autore)
    G.setGeneratorSwitch(w.switchFile, true, 'autore', { historyFile: w.historyFile, nowMs: T0 + 6 * 60_000 });
    const offRes = W.handleApi('GET', '/api/generatore', {}, apiOpts({ nowMs: T0 + 7 * 60_000 }));
    expect(offRes.data.stato).toBe('fermo');
    expect(offRes.data.spento).toBe(true);
    expect(offRes.data.adessoDettaglio.riparte).toBeNull();

    // GET /api/stato riporta generatoreStato leggero per il badge della scheda
    const stRes = W.handleApi('GET', '/api/stato', {}, apiOpts({ nowMs: T0 + 7 * 60_000 }));
    expect(stRes.status).toBe(200);
    expect(stRes.data.generatoreStato).toBe('fermo');
  });

  it('pagina web: lo script compila, chiede /api/generatore solo a scheda aperta e disegna tutti i 6 casi senza errori', async () => {
    const html = W.renderHtml();
    expect(html).toContain('data-view="generatore"');
    expect(html).toContain('id="view-generatore"');
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    expect(scripts).toHaveLength(1);
    const script = scripts[0][1];
    expect(() => new vm.Script(script)).not.toThrow();

    // DOM minimale per eseguire lo script della pagina in sandbox vm e verificare il rendering dei 6 casi
    const els = new Map<string, any>();
    const makeEl = (id = '', tag = 'DIV') => {
      const classes = new Set<string>();
      const listeners = new Map<string, Array<(e?: any) => void>>();
      const el: any = {
        id, tagName: tag, dataset: {}, style: {}, value: '', checked: false,
        innerHTML: '', textContent: '', className: '', title: '',
        scrollTop: 0, scrollLeft: 0, scrollHeight: 0, clientHeight: 0,
        parentElement: null, children: [],
        classList: {
          add: (...cs: string[]) => cs.forEach((c) => classes.add(c)),
          remove: (...cs: string[]) => cs.forEach((c) => classes.delete(c)),
          toggle: (c: string, force?: boolean) => (force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (force ? classes.add(c) : classes.delete(c))),
          contains: (c: string) => classes.has(c),
        },
        setAttribute() {},
        getAttribute() { return null; },
        contains: () => false,
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener(ev: string, fn: (e?: any) => void) {
          if (!listeners.has(ev)) listeners.set(ev, []);
          listeners.get(ev)!.push(fn);
        },
        click() { for (const fn of listeners.get('click') ?? []) fn({}); },
      };
      if (id) els.set(id, el);
      return el;
    };
    const getEl = (id: string) => els.get(id) ?? makeEl(id);
    const genBtn = makeEl('tab-gen', 'BUTTON');
    genBtn.dataset.view = 'generatore';
    const viewGen = makeEl('view-generatore', 'SECTION');

    const fetched: string[] = [];
    const sandbox: Record<string, any> = {
      console, Date, Math, Number, String, Boolean, Array, Object, Map, Set, JSON, RegExp, Error, Promise,
      encodeURIComponent, decodeURIComponent, isNaN, isFinite,
      setTimeout: () => 1, clearTimeout: () => {}, setInterval: () => 1,
      localStorage: { getItem: () => null, setItem: () => {} },
      getSelection: () => '',
      fetch: async (url: string) => {
        fetched.push(url);
        const emptyState = {
          orchestratore: { provider: 'claude', stato: {}, inCoda: [], sforzo: 'high' },
          config: { orchestrabili: ['claude'], piani: {}, abbonamenti: {}, abilitati: ['claude'], permessoOrchestrare: {} },
          modalita: { modo: 'automatica', descrizione: 'automatica' },
          budget: {}, code: { inCorso: [], daIntegrare: [], pronti: [], daApprovare: [], daStimare: [], bloccati: [], inAttesa: [] },
          tasks: [], chat: [], eventi: [], finiti: [], consumi: [], domande: [], domandeAperte: 0, generatoreStato: 'fermo',
        };
        if (url === '/api/stato') return { ok: true, json: async () => emptyState };
        if (url === '/api/conversazioni') return { ok: true, json: async () => [] };
        if (url === '/api/generatore') return { ok: true, json: async () => ({ stato: 'fermo', adesso: new Date(T0).toISOString(), lista: [], storia: [], problemi: {}, adessoDettaglio: {} }) };
        return { ok: true, json: async () => ({}) };
      },
      document: {
        activeElement: null,
        scrollingElement: makeEl('root', 'HTML'),
        documentElement: makeEl('doc', 'HTML'),
        getElementById: (id: string) => getEl(id),
        querySelector: (sel: string) => (sel === '.tab-btn[data-view="generatore"]' ? genBtn : null),
        querySelectorAll: (sel: string) => (sel === '.tab-btn[data-view]' ? [genBtn] : sel === '.view' ? [viewGen] : []),
        addEventListener() {},
      },
    };
    sandbox.window = sandbox;
    vm.runInNewContext(`${script}\nwindow.localTime2 = localTime;`, sandbox);
    await new Promise((r) => setTimeout(r, 20));
    // Al caricamento iniziale (scheda Lavagne attiva) /api/generatore NON viene chiesta!
    expect(fetched).toContain('/api/stato');
    expect(fetched).not.toContain('/api/generatore');
    // Aprendo la scheda Generatore viene chiesta /api/generatore
    genBtn.click();
    await new Promise((r) => setTimeout(r, 20));
    expect(fetched).toContain('/api/generatore');

    // Disegna tutti e 6 i casi (in corso, fermo, errore, al tetto, rete giù, senza file)
    const cases: Array<Record<string, any>> = [
      {
        adesso: new Date(T0).toISOString(), stato: 'in corso', acceso: true, spento: false, provider: 'claude', api: false, via: 'coda',
        adessoDettaglio: {
          inCorso: true,
          corrente: { id: 'ori-1', voce: 'orichalcum', universo: 'orichalcum', pid: 123, dal: new Date(T0 - 60_000).toISOString(), tetto: 25, spesoSettimana: 5, spesoEsecuzione: 2, passoCorrente: { id: 'luogo:0,1', dal: new Date(T0 - 20_000).toISOString() }, fasi: [{ id: 'luoghi', etichetta: 'Luoghi', fatti: 2, totale: 25, mancano: 23, inCorso: true }] },
          coda: { servitore: { vivo: true, pid: 124, battito: new Date(T0 - 5000).toISOString(), etaSecondi: 5 }, inVolo: [{ agente: 'sculptor', compito: 'model.sculpt', ora: new Date(T0 - 10_000).toISOString() }], inAttesa: [] },
          budget: { sessione: 80, residuo: 50, sessioneMinima: 30, sessioneArresto: 15 },
        },
        problemi: { vociInErrore: [], passiFalliti: [], passiLasciati: [], limiti: [], rete: null },
        lista: [{ indice: 1, voce: 'orichalcum', universo: 'orichalcum', tipo: 'genera', stato: 'in corso', speso: 5, tettoSettimana: 25, passiFatti: 3, passiFalliti: 0, passiLasciati: 0 }],
        storia: [{ id: 'ori-1', voce: 'orichalcum', universo: 'orichalcum', inizio: new Date(T0 - 60_000).toISOString(), durataMs: 60_000, tipo: 'prima', passi: 3, speso: 2, esito: 'in corso' }],
        eventiSistema: [], universi: ['orichalcum'],
      },
      {
        adesso: new Date(T0).toISOString(), stato: 'fermo', acceso: false, spento: true, provider: 'claude', api: false, via: 'coda',
        adessoDettaglio: { inCorso: false, attesa: 'spento dall’autore', riparte: null, coda: { servitore: null, inVolo: [], inAttesa: [] }, budget: { sessione: 70, residuo: 50 } },
        problemi: { vociInErrore: [], passiFalliti: [], passiLasciati: [], limiti: [], rete: null },
        lista: [], storia: [], eventiSistema: [{ t: new Date(T0).toISOString(), evento: 'spento', chi: 'autore' }], universi: [],
      },
      {
        adesso: new Date(T0).toISOString(), stato: 'errore', acceso: true, spento: false, provider: 'claude', api: false, via: 'coda',
        adessoDettaglio: { inCorso: false, attesa: 'nessun universo da generare', riparte: new Date(T0 + 6 * H).toISOString(), riparteMotivo: 'ritentativo orichalcum', coda: { servitore: null, inVolo: [], inAttesa: [] }, budget: {} },
        problemi: {
          vociInErrore: [{ voce: 'orichalcum', universo: 'orichalcum', motivo: 'risposta vuota dalla CLI', t: new Date(T0).toISOString(), riprova: new Date(T0 + 6 * H).toISOString() }],
          passiFalliti: [{ voce: 'orichalcum', universo: 'orichalcum', passo: 'modello:m1', tentativi: 2, maxTentativi: 3 }],
          passiLasciati: [{ voce: 'orichalcum', universo: 'orichalcum', passo: 'modello:m2', tentativi: 3, maxTentativi: 3 }],
          limiti: [{ voce: 'orichalcum', reset: new Date(T0 + H).toISOString(), pausaSecondi: 3600, attiva: true, messaggio: 'limite abbonamento claude raggiunto' }],
          rete: null,
        },
        lista: [{ indice: 1, voce: 'orichalcum', universo: 'orichalcum', tipo: 'genera', stato: 'errore', motivo: 'risposta vuota dalla CLI', speso: 0, tettoSettimana: 25, passiFatti: 0, passiFalliti: 1, passiLasciati: 1 }],
        storia: [{ id: 'ori-err', voce: 'orichalcum', universo: 'orichalcum', inizio: new Date(T0 - 60_000).toISOString(), durataMs: 30_000, tipo: 'ritentativo', tentativo: 1, da: 'errore', passi: 0, speso: 0, esito: 'errore', motivo: 'risposta vuota dalla CLI' }],
        eventiSistema: [], universi: ['orichalcum'],
      },
      {
        adesso: new Date(T0).toISOString(), stato: 'fermo', acceso: true, spento: false, provider: 'claude', api: false, via: 'coda',
        adessoDettaglio: { inCorso: false, attesa: 'nessun universo da generare', riparte: RESET_T, riparteMotivo: 'reset settimana', coda: { servitore: null, inVolo: [], inAttesa: [] }, budget: { sessione: 80, residuo: 30, resetSettimana: RESET_T } },
        problemi: { vociInErrore: [], passiFalliti: [], passiLasciati: [], limiti: [], rete: null },
        lista: [{ indice: 1, voce: 'orichalcum', universo: 'orichalcum', tipo: 'genera', stato: 'tetto', fino: RESET_T, speso: 25, tettoSettimana: 25, passiFatti: 10, passiFalliti: 0, passiLasciati: 0 }],
        storia: [{ id: 'ori-cap', voce: 'orichalcum', universo: 'orichalcum', inizio: new Date(T0 - 120_000).toISOString(), durataMs: 60_000, tipo: 'ripresa', da: 'finestra', passi: 4, speso: 5, esito: 'tetto' }],
        eventiSistema: [], universi: ['orichalcum'],
      },
      {
        adesso: new Date(T0).toISOString(), stato: 'errore', acceso: true, spento: false, provider: 'claude', api: false, via: 'coda',
        adessoDettaglio: { inCorso: false, attesa: 'rete giù (ECONNRESET)', riparte: new Date(T0 + 5 * 60_000).toISOString(), riparteMotivo: 'prossimo controllo rete', coda: { servitore: null, inVolo: [], inAttesa: [] }, budget: {} },
        problemi: { vociInErrore: [], passiFalliti: [], passiLasciati: [], limiti: [], rete: { chiave: 'claude', stato: 'giu', caduta: new Date(T0 - 60_000).toISOString(), motivo: 'rete (ECONNRESET)', tentativi: 2, prossimo: new Date(T0 + 5 * 60_000).toISOString() } },
        lista: [], storia: [], eventiSistema: [{ t: new Date(T0 - 60_000).toISOString(), evento: 'rete_caduta', rete: 'claude', motivo: 'rete (ECONNRESET)' }], universi: [],
      },
      {
        adesso: new Date(T0).toISOString(), stato: 'fermo', acceso: true, spento: false, provider: 'claude', api: false, via: 'coda',
        adessoDettaglio: { inCorso: false, attesa: 'nessun universo da generare', riparte: null, coda: { servitore: null, inVolo: [], inAttesa: [] }, budget: {} },
        problemi: { vociInErrore: [], passiFalliti: [], passiLasciati: [], limiti: [], rete: null },
        lista: [], storia: [], eventiSistema: [], universi: [],
      },
    ];
    for (const c of cases) {
      expect(() => sandbox.renderGenerator(c)).not.toThrow();
      expect(getEl('gen-tab-status').textContent).toBe(c.stato);
    }
    // Verifica rendering di elementi chiave dell'ultimo caso e del caso errore
    sandbox.renderGenerator(cases[0]);
    expect(getEl('gen-now').innerHTML).toContain('luogo:0,1');
    expect(getEl('gen-now').innerHTML).toContain('mancano 23');
    expect(getEl('gen-now').innerHTML).toContain('model.sculpt');
    sandbox.renderGenerator(cases[2]);
    expect(getEl('gen-problems').innerHTML).toContain('risposta vuota dalla CLI');
    expect(getEl('gen-problems').innerHTML).toContain('2/3');
    expect(getEl('gen-problems').innerHTML).toContain('3/3');
    expect(getEl('gen-history-tbody').innerHTML).toContain('ritentativo #1');
    sandbox.renderGenerator(cases[3]);
    expect(getEl('gen-history-tbody').innerHTML).toContain('ripresa (finestra 5h)');

    // (T815) Una voce in errore che aspetta le sue sei ore non fa un guasto di ciò che succede adesso; la rete giù sì.
    sandbox.renderGenerator(cases[2]);
    expect(getEl('gen-tab-status').textContent).toBe('errore');
    expect(getEl('gen-now-badge').textContent).toBe('fermo');
    sandbox.renderGenerator(cases[4]);
    expect(getEl('gen-now-badge').textContent).toBe('errore');
    // Le ore dentro i testi della pipeline sono UTC: sulla pagina sono quelle del PC, come le altre.
    sandbox.renderGenerator({ ...cases[4], adessoDettaglio: { ...cases[4].adessoDettaglio, attesa: 'rete giù (rete (ENOTFOUND)), prossimo controllo il 2026-12-26T01:03:47.553Z' } });
    expect(getEl('gen-now').innerHTML).not.toContain('2026-12-26T');
    expect(getEl('gen-now').innerHTML).toContain(sandbox.localTime2('2026-12-26T01:03:47.553Z'));
    // Il servitore della coda fermo è un guasto solo mentre si genera; il passo che ci riprova dice a che tentativo è.
    const still = { servitore: { vivo: false, pid: 9, battito: new Date(T0 - H).toISOString() }, inVolo: [], inAttesa: [] };
    sandbox.renderGenerator({ ...cases[5], adessoDettaglio: { ...cases[5].adessoDettaglio, coda: still } });
    expect(getEl('gen-now').innerHTML).toContain('<span class="badge st-dafare">servitore fermo</span>');
    const live = cases[0].adessoDettaglio;
    sandbox.renderGenerator({ ...cases[0], adessoDettaglio: { ...live, coda: still, corrente: { ...live.corrente, passoCorrente: { ...live.corrente.passoCorrente, tentativo: 3, maxTentativi: 3 } } } });
    expect(getEl('gen-now').innerHTML).toContain('<span class="badge st-errore">servitore fermo</span>');
    expect(getEl('gen-now').innerHTML).toContain('tentativo 3 di 3');
    expect(getEl('gen-list-summary').textContent).toBe('1 in corso');

    // Ciò che si guarda resta dov'è quando sopra compare una riga: la pagina scorre di quanto si è mossa.
    let top = 400;
    const seenRow = { dataset: { genRun: 'r1' }, getBoundingClientRect: () => ({ top, bottom: top + 30 }) };
    const scrolled: number[] = [];
    Object.assign(sandbox, { scrollY: 900, innerHeight: 800, scrollBy: (_x: number, y: number) => scrolled.push(y) });
    const all = sandbox.document.querySelectorAll;
    sandbox.document.querySelectorAll = (sel: string) => (sel.includes('data-gen-run') ? [seenRow] : all(sel));
    sandbox.keepGenInView(() => { top += 37; });
    expect(scrolled).toEqual([37]);
    sandbox.scrollY = 0; // in cima non si tocca niente
    sandbox.keepGenInView(() => { top += 37; });
    expect(scrolled).toEqual([37]);

    // In una finestra stretta le schede vanno a capo; i registri stanno sotto la storia, in fondo alla finestra, e aprirli non sposta righe.
    expect(html).toMatch(/\.nav-tabs \{\s+display: flex;\s+flex-wrap: wrap;/);
    expect(html).toMatch(/#gen-logs-panel \{ position: sticky; bottom: 0;/);
    expect(html.indexOf('id="gen-logs-panel"')).toBeGreaterThan(html.indexOf('id="gen-history-tbody"'));
    // Prima della risposta la scheda non dice «fermo» né «0».
    expect(html).toContain('<span id="gen-now-badge" class="badge st-dafare">…</span>');
    expect(html).toContain('Leggo lo stato del generatore…');
  });

  it('ricostruzione (T815): ogni esecuzione ha la fine sua, anche con un ultimo passo lungo e con la fine di prima scritta dopo la partenza', () => {
    const w = makeWorld();
    const log = (name: string, content: string, mtime: string) => {
      fs.writeFileSync(path.join(w.logs, name), content);
      fs.utimesSync(path.join(w.logs, name), new Date(mtime), new Date(mtime));
    };
    const steps = (n: number) => Array.from({ length: n }, (_, i) => `passo libreria:structure:s${i}`).join('\n') + '\n';
    // Veri, del 18 e 19/12: la fine del giro di prima è scritta 142 ms dopo la partenza del nuovo; l'ultima scrittura è cinque minuti prima della fermata.
    log('generatore-orichalcum-2026-12-18T10-57-17-750Z.log', 'passo rigenera:casa\nfinito — 1 passi in questa esecuzione\n', '2026-12-18T11:00:53Z');
    log('generatore-orichalcum-2026-12-18T11-01-31-460Z.log', steps(8), '2026-12-18T11:45:24Z');
    log('generatore-neapolis-2026-12-19T01-11-21-763Z.log', steps(10), '2026-12-19T02:09:56Z');
    log('generatore-neapolis-2026-12-19T06-02-38-698Z.log', `${steps(4)}finito — 4 passi in questa esecuzione\n`, '2026-12-19T06:28:00Z');
    log('generatore-coda-2026-12-19T06-02-38-698Z.log', '[servi] Mi fermo: errore CLI (claude): Credit balance is too low.\n', '2026-12-19T06:28:00Z');
    fs.writeFileSync(w.reportFile, [
      '- [2026-12-18T10:57:18.045Z] generatore: rigenera i modelli di orichalcum (giro taglia-minima) su claude, tetto 10 % della settimana (speso finora 0 %)',
      '- [2026-12-18T11:01:31.602Z] generatore: orichalcum finito, speso -2 % in questa esecuzione',
      '- [2026-12-18T11:01:31.695Z] generatore: rigenera la libreria di orichalcum (giro voci-sole) su claude, tetto 10 % della settimana (speso finora 0 %)',
      '- [2026-12-18T11:46:24.530Z] generatore: fermo orichalcum (claude è fermo o sospeso), il lavoro fatto resta e riprende da lì',
      '- [2026-12-19T01:11:22.132Z] generatore: rigenera la libreria di neapolis (giro voci-sole) su claude, tetto 10 % della settimana (speso finora 0 %)',
      '- [2026-12-19T02:14:47.864Z] generatore: fermo neapolis (claude è fermo o sospeso), il lavoro fatto resta e riprende da lì',
      '- [2026-12-19T06:02:38.770Z] generatore: rigenera la libreria di neapolis (giro voci-sole) su claude, tetto 10 % della settimana (speso finora 9 %)',
      '- [2026-12-19T06:28:24.316Z] generatore: neapolis finito, speso 0 % in questa esecuzione',
    ].join('\n'));
    const opts = { historyFile: w.historyFile, logsDir: w.logs, reportFile: w.reportFile, provider: 'claude' };
    const check = (events: Array<Record<string, any>>) => {
      const endOf = (id: string) => events.find((e) => e.id?.startsWith(id) && e.evento !== 'partenza')!;
      const first = endOf('orichalcum-2026-12-18T10');
      expect(first).toMatchObject({ evento: 'fine', esito: 'finito', passi: 1, t: '2026-12-18T11:01:31.460Z' });
      expect(first.speso).toBeUndefined(); // sotto zero la settimana era girata: non si sa
      expect(endOf('orichalcum-2026-12-18T11')).toMatchObject({ evento: 'fermata', da: 'provider', passi: 7, t: '2026-12-18T11:46:24.530Z' });
      expect(endOf('neapolis-2026-12-19T01')).toMatchObject({ evento: 'fermata', da: 'provider', passi: 9 });
      expect(events.find((e) => e.id?.startsWith('neapolis-2026-12-19T06') && e.evento === 'partenza')).toMatchObject({ tipo: 'ripresa', da: 'provider' });
      const last = endOf('neapolis-2026-12-19T06');
      expect(last).toMatchObject({ evento: 'fine', esito: 'finito', passi: 4 });
      expect(last.motivo).toBeUndefined(); // perché si è fermata la coda non è il motivo di chi ha finito
    };
    check(G.ensureGeneratorHistory(opts));

    // La storia ricostruita da T814 si rifà una volta; ciò che è stato registrato dal vivo resta com'era.
    const vivo = [
      { t: '2026-12-26T03:00:00.000Z', evento: 'partenza', id: 'astra-x', voce: 'astra', universo: 'astra', tipo: 'prima' },
      { t: '2026-12-26T03:10:00.000Z', evento: 'fermata', id: 'astra-x', voce: 'astra', universo: 'astra', motivo: 'la pipeline si spegne', da: 'spegnimento', passi: 2, speso: 1 },
      { t: '2026-12-26T04:00:00.000Z', evento: 'spento', chi: 'autore' },
    ];
    const vecchia = [
      { t: '2026-12-18T11:01:31.460Z', evento: 'partenza', id: 'orichalcum-2026-12-18T11-01-31-460Z', voce: 'orichalcum', universo: 'orichalcum', tipo: 'prima' },
      { t: '2026-12-18T11:01:31.602Z', evento: 'fine', id: 'orichalcum-2026-12-18T11-01-31-460Z', voce: 'orichalcum', universo: 'orichalcum', esito: 'finito', passi: 8, speso: 0 },
      { t: '2026-12-18T12:00:00.000Z', evento: 'fermata', id: 'mesa-senza-registro', voce: 'mesa', universo: 'mesa', motivo: 'claude è fermo o sospeso', da: 'provider' },
      ...vivo,
    ];
    fs.writeFileSync(w.historyFile, vecchia.map((e) => JSON.stringify(e)).join('\n') + '\n');
    const repaired = G.ensureGeneratorHistory(opts);
    check(repaired);
    expect(repaired.slice(-3)).toEqual(vivo);
    expect(repaired.filter((e) => e.id === 'mesa-senza-registro')).toHaveLength(1);
    const written = fs.readFileSync(w.historyFile, 'utf8');
    fs.rmSync(w.reportFile);
    G.ensureGeneratorHistory(opts); // non ci torna più
    expect(fs.readFileSync(w.historyFile, 'utf8')).toBe(written);
  });

  it('i passi di un registro senza esito: l’ultimo era in corso, uno lasciato non è un passo (T815)', () => {
    expect(G.countLogSteps('passo a lasciato: fallito 3 volte\npasso b\npasso c [2026-12-25T18:30:05Z]\n')).toMatchObject({ fatti: 1, ultimoPasso: 'c' });
    expect(G.countLogSteps('passo b\npasso a lasciato: fallito 3 volte\n')).toMatchObject({ fatti: 0, ultimoPasso: 'b' });
    expect(G.countLogSteps('passo b\nfinito — 1 passi in questa esecuzione\n').fatti).toBe(1);
    // La settimana è girata durante l'esecuzione: ciò che ha speso della nuova, mai sotto zero.
    expect(G.runSpent(9, 7)).toBe(2);
    expect(G.runSpent(1, 7)).toBe(1);
  });

  it('la rotta (T815): finestra delle 5 ore col suo reset, crediti API che non contano sull’abbonamento, tentativo del passo, limite detto una volta, registro ancorato', () => {
    const w = makeWorld();
    const opts = (nowMs: number, config: Record<string, unknown> = w.config) => ({ repo: w.dir, stateDir: w.stateDir, config, isAlive: w.isAlive, nowMs });
    const get = (nowMs: number, config?: Record<string, unknown>) => W.handleApi('GET', '/api/generatore', {}, opts(nowMs, config)).data;
    fs.writeFileSync(path.join(w.progressDir, 'orichalcum.json'), JSON.stringify({ passi: ['genesi'], tetto: 25, consumo: { reset: RESET_T, speso: 6 }, tries: { 'luogo:1,2': 2 } }));
    w.gen.tick({ budget: makeBudget(), nowMs: T0 });
    const first = w.gen.load().corrente;
    fs.writeFileSync(first.log, 'passo luogo:1,2 [2026-12-25T10:00:05Z]\n');
    const limit = '[servi] Richiesta r1: limit (limite abbonamento claude raggiunto, reset alle 2026-12-25T12:00:00.000Z) [2026-12-25T10:01:30Z]\n';
    fs.writeFileSync(path.join(w.logs, first.logCoda), limit);
    const live = get(T0 + 60_000);
    expect(live.adessoDettaglio.corrente.passoCorrente).toMatchObject({ id: 'luogo:1,2', tentativo: 3, maxTentativi: 3 });
    expect(live.storia[0]).toMatchObject({ esito: 'in corso', passi: 0, speso: 0 });

    // Le 5 ore finite: si sa quando riparte, dal contatore vero («5h»).
    const low = makeBudget({ sessione: 9 });
    fs.writeFileSync(path.join(w.stateDir, 'budget.json'), JSON.stringify(low));
    w.gen.tick({ budget: low, nowMs: T0 + 2 * 60_000 });
    expect(get(T0 + 3 * 60_000).adessoDettaglio).toMatchObject({ riparte: new Date(T0 + 2 * H).toISOString(), riparteMotivo: 'reset finestra 5 ore' });

    // La ripresa incontra lo stesso limite: è uno solo.
    w.gen.tick({ budget: makeBudget(), nowMs: T0 + 4 * 60_000 });
    fs.writeFileSync(path.join(w.logs, w.gen.load().corrente.logCoda), limit);
    expect(get(T0 + 5 * 60_000).problemi.limiti).toHaveLength(1);

    // I crediti API finiti il mese scorso: niente sull'abbonamento, un errore se è con quelli che si paga.
    w.end('finito — 1 passi in questa esecuzione');
    w.gen.tick({ budget: low, nowMs: T0 + 6 * 60_000 });
    fs.writeFileSync(path.join(w.queueDir, 'spesa-api-claude.json'), JSON.stringify({ mesi: {}, tetto: 86, fermo: { motivo: 'i crediti API sono finiti (lo dice l’API)', t: '2026-11-30T22:23:21.891Z' } }));
    const calm = get(T0 + 3 * H);
    expect(calm).toMatchObject({ stato: 'fermo', adessoDettaglio: { spesaApi: null } });
    expect(calm.problemi.limiti.some((l: any) => /crediti API/.test(l.messaggio))).toBe(false);
    expect(W.handleApi('GET', '/api/stato', {}, opts(T0 + 3 * H)).data.generatoreStato).toBe('fermo');
    const onApi = { ...w.config, generatore: { ...w.config.generatore, api: true } };
    expect(get(T0 + 3 * H, onApi)).toMatchObject({ stato: 'errore' });
    expect(W.handleApi('GET', '/api/stato', {}, opts(T0 + 3 * H, onApi)).data.generatoreStato).toBe('errore');

    // Il registro aperto cresce dalla riga da cui lo si legge, entro un limite; un'altra «dalla» non apre altro.
    const righe = (n: number) => Array.from({ length: n }, (_, i) => `riga ${i}`).join('\n');
    const read = (q = '') => W.handleApi('GET', `/api/generatore/${encodeURIComponent(first.id)}${q}`, {}, opts(T0 + 3 * H)).data.log;
    fs.writeFileSync(first.log, righe(300));
    expect(read()).toMatchObject({ dalla: 100, totaleRighe: 300 });
    fs.writeFileSync(first.log, righe(350));
    expect(read('?dalla=100,0')).toMatchObject({ dalla: 100, totaleRighe: 350 });
    expect(read('?dalla=100,0').righe).toHaveLength(250);
    expect(read('?dalla=../..,0').righe).toHaveLength(200);
    fs.writeFileSync(first.log, righe(5000));
    expect(read('?dalla=100,0').righe).toHaveLength(200);
  });
});
