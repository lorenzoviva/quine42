import { afterEach, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from '../tools/generazione/genera';

// The generator (T88; outside the places of the tasks since T569, ADR-0285): plain `.mjs`, imported by a computed URL so tsc does not look for a declaration.
type Storia = { t: string; residuo: number }[];
type Budget = Record<string, { residuo: number; sessione?: number; storia?: Storia; resetSettimana?: string; slot?: number; tetto?: number; fermoFino?: string; sospeso?: boolean }>;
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
    load(): Record<string, any>;
    running(): boolean;
    stop(motivo: string, budget?: Budget): void;
    describe(budget?: Budget): string[];
    spawnLogged(cmd: string[], log: string): number | undefined;
  };
  setGeneratorSwitch(file: string, spento: boolean, chi?: string): void;
  generatorConf(config: Record<string, unknown>): Record<string, unknown>;
};
const G = (await import(pathToFileURL(path.resolve('tools/pipeline/generatore.mjs')).href)) as Gen;
const P = (await import(pathToFileURL(path.resolve('tools/pipeline/pipeline.mjs')).href)) as Record<string, unknown>;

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

  it('config.json ha le cinque riparazioni approvate in ordine, sull’abbonamento, tutte valide e accettate da genera.ts', () => {
    const real = JSON.parse(fs.readFileSync(path.resolve('tools/pipeline/config.json'), 'utf8'));
    expect(real.generatore.api).toBe(false);
    expect(real.generatore.comandoRigenera).not.toContain('a1');
    const list = real.generazione as Array<Record<string, unknown>>;
    // Ordine: (a) thalassa modelli (11 Grandi + righeStile), (b) 6× libreria rides --giro mezzi, (c) orichalcum --modelli 30 --tetto 5, (d) astra oggetti Sonnet 5.5, (e) neapolis edifici-piccoli.
    expect(list.map((u) => G.entryKey(u))).toEqual([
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
    ]);
    // Nessuna chiave duplicata, nessuna voce invalida, ogni comando genera accettato da parseArgs.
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
    // Esecuzione completa di tutte le 10 voci con comando finto (mai su universi veri).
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
});
