// The multiplayer worlds, each in a process of its own, and who watches them (T127, ADR-0110). The kernel, Lua and the programs of the
// models run there; here stay the HTTP, the sockets and the secrets. A world that stops answering is killed and started
// again from what is on disk; one that keeps dying goes back to the last commit that lived; the clients stay connected and are told.
// What the world asks here (Gemini, verifying a token) passes through this process's own limits. Beside each world, its process of forms (T658,
// ADR-0340): the same program, as bare, that makes the forms the world asks for and writes them in the universe's folder of forms; the world
// only reads that folder, and its ticks never wait for a program.

import { fork, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { Verifier } from '../src/session/account';
import type { ClientMsg, ServerMsg } from '../src/session/protocol';
import type { FromWorld, GeminiAnswer, GeminiCall, ToWorld, WorldCallName, WorldOpen } from '../src/session/worldwire';
import { worldToken } from './access';
import type { WorldCalls } from './worldCalls';
import type { WorldPace } from '../src/kernel/worldPace';
import type { KeyHolders, KeyPolicy } from '../src/kernel/credits';
import { PAID_BY_HEADER, PAYERS_HEADER } from '../src/kernel/ai/openrouter';
import { readPlaces, type WandererPlace } from '../src/kernel/wandererIds';
import { TASK_HEADER, TASK_ROUTE_RE } from '../src/kernel/ai/compatible';
import { engineVersion } from './formsEngine';

/** The heap of a world, in MB, unless the `.env` says otherwise (`QUINE_MONDO_MEMORIA`). */
export const DEFAULT_WORLD_MEMORY = 1024;

export interface WorldTimes {
  /** Silence after which the clients are told the world has stopped (ms). */
  notice: number;
  /** Silence after which it is killed. More than MAX_FORM_TIME, the longest a valid program may hold the world (ms). */
  kill: number;
  /** How long a world has to open (ms). */
  boot: number;
  /** Open and alive this long, a world's commit is taken as good and its past deaths forgotten (ms). The time it takes to open does not count. */
  healthy: number;
  /** How long a route waits for an answer (ms). */
  call: number;
  /** After this many deaths in a row the world is given up: the next client tries again. */
  deaths: number;
  /** With nobody connected for this long, it is time to save and stop (ms, V-026). */
  idle: number;
}

/**
 * Bytes of the clients' messages on their way to a world, at most. The limits of the messages (ADR-0107) are in the world: one that does not listen
 * (for up to `kill`) hears nothing, and what is sent would pile up here, where the HTTP is. Far above what a game sends (100 bytes, 20 a second).
 */
export const MAX_BACKLOG = 8 * 1024 * 1024;
/**
 * Bytes of a world's requests of forms on their way to its process of forms, at most (T658): a complex's request carries its module's programs (some
 * hundreds of kilobytes), and a world that opens asks for all its centre at once. Over it a form fails, and the world goes on.
 */
export const MAX_FORMS_BACKLOG = 64 * 1024 * 1024;

export const WORLD_TIMES: WorldTimes = { notice: 5000, kill: 45000, boot: 180000, healthy: 60000, call: 10000, deaths: 4, idle: 300000 };

/** A client of the session, as the sockets give it. */
export interface HostLink {
  send(m: ServerMsg): void;
  /** The same, already written. */
  sendText?(json: string): void;
  onMessage(fn: (m: unknown) => void): void;
  onClose(fn: () => void): void;
  close(): void;
}

interface Connected {
  link: HostLink;
  /** It has a place in the world running now. */
  attached: boolean;
  /** What it said before the world could hear it. */
  early: ClientMsg[];
  /** It has been in a world: when a new one is up it must come in again. */
  entered: boolean;
}

export interface WorldOptions {
  name: string;
  base: string;
  /** The server's secret: the world gets only the token derived from it. */
  internal: string;
  offline?: boolean;
  gemini?: typeof fetch;
  /** TypeSafe's gate (ADR-0157): the world asks it over the channel, never with the key. */
  typesafe?: typeof fetch;
  /**
   * OpenRouter's gate (T363, ADR-0197): the world asks it over the channel naming who may pay, never with a key. With it the policy (the
   * wanderers' keys, the host's) and who holds a key now, asked at every start; `setKeys` tells the world of every change.
   */
  openrouter?: { fetch: typeof fetch; policy: KeyPolicy; keys: () => KeyHolders } | undefined;
  /** Anthropic's gate (T585, ADR-0291): the world asks it over the channel, never with the key; whether Fable and the host's preference by value. */
  anthropic?: { fetch: typeof fetch; fable: boolean; preferred: boolean } | undefined;
  verify?: Verifier;
  masterUid?: string;
  /** Whether the universe is private, asked at every start (ADR-0194): the world gets the answer, never the guests. */
  private?: () => boolean;
  /** The pace of the world as the server keeps it (T373), asked at every start: a world that starts again while the master holds it plans nothing. */
  pace?: () => WorldPace;
  /** The world says the master set its pace (T373): the server keeps it, repaired (`.campaign`, never in the world's process). */
  onPace?: (pace: WorldPace) => void;
  ledgerFile?: string;
  /**
   * The universe's folder of forms (T658, `.forms/<name>/`, made by the server): its process of forms writes there, the world only reads. Not said:
   * the forms come back over the channel.
   */
  formsDir?: string;
  /** No process of forms beside it (the tests' fake programs): the world makes its forms itself, a turn each. */
  noForms?: boolean;
  grantCap?: number;
  /** The platform fee, which the server decides (ADR-0132). */
  platformFee?: number;
  /** The origin of this server, which the cards its worlds stamp name (T365, ADR-0195). */
  server?: string;
  /** The program of the process, and what it may read besides its own folder. */
  entry: string;
  entryArgs?: string[];
  reads?: string[];
  memoryMb?: number;
  times?: Partial<WorldTimes>;
  /** The commit the universe is at now, to know the last good one. */
  headOf?: () => Promise<string | undefined>;
  /** Returns when git has finished in the universe (`settleGit`): the last save of a world may still be running after the world has gone. */
  gits?: () => Promise<void>;
  /** The world was given up. */
  onGiveUp?: (why: string) => void;
  /** Nobody has been connected for `times.idle`: whoever owns it stops it (V-026). */
  onIdle?: () => void;
}

/** Node's flags that limit a world: its heap, and (where Node has it) what it may touch on disk. No child processes, no workers. */
export function worldFlags(o: Pick<WorldOptions, 'entry' | 'reads' | 'memoryMb' | 'ledgerFile' | 'formsDir'>): string[] {
  const flags = [`--max-old-space-size=${o.memoryMb ?? DEFAULT_WORLD_MEMORY}`];
  if (!process.allowedNodeEnvironmentFlags.has('--permission')) return flags;
  // A folder allowed opens all that is below it, so never one above the program (the `.env` is there). Without the two `preserve` flags Node's
  // module loader would look at every step of the path, and need them.
  const folders = [path.dirname(o.entry), ...(o.reads ?? [])];
  flags.push('--preserve-symlinks', '--preserve-symlinks-main', '--permission', ...folders.map((d) => `--allow-fs-read=${d}${path.sep}*`));
  if (o.ledgerFile) flags.push(`--allow-fs-read=${o.ledgerFile}*`, `--allow-fs-write=${o.ledgerFile}*`);
  // Its forms (T658): read only, where its process of forms wrote them. `<dir>/*` is the folder and what is in it, not a folder whose name starts so.
  if (o.formsDir) flags.push(`--allow-fs-read=${o.formsDir}${path.sep}*`);
  return flags;
}

/**
 * Node's flags of a world's process of forms (T658): as a world's (its heap, its program), with no ledger, and writing only in the universe's
 * folder of forms. Never `--allow-worker` nor `--allow-child-process`: a thread or a process started from there could have permissions of its own.
 */
export function formsFlags(o: Pick<WorldOptions, 'entry' | 'reads' | 'memoryMb' | 'formsDir'>): string[] {
  const flags = worldFlags({ entry: o.entry, reads: o.reads, memoryMb: o.memoryMb, formsDir: o.formsDir });
  if (o.formsDir && flags.includes('--permission')) flags.push(`--allow-fs-write=${o.formsDir}${path.sep}*`);
  return flags;
}

/**
 * The environment of a world: nothing of this process's, where the secrets are. What is left only lets Windows and Node start, and
 * the platform fee this server decided, by value: no secret, and the world cannot read it from anywhere else (ADR-0132).
 */
export function worldEnv(platformFee?: number): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { NODE_ENV: 'production', ...(platformFee === undefined ? {} : { QUINE_COMMISSIONE: String(platformFee) }) };
  for (const k of ['SystemRoot', 'SYSTEMROOT', 'TEMP', 'TMP']) if (process.env[k]) env[k] = process.env[k];
  return env;
}

export class WorldHost {
  private child?: ChildProcess;
  private clients = new Map<number, Connected>();
  private nextClient = 0;
  private up = false;
  private stopped = false;
  private lastBeat = 0;
  private startedAt = 0;
  /** When it said `pronto`; 0 until then. */
  private openedAt = 0;
  private told = false;
  private deaths = 0;
  private good?: string;
  private candidate?: string;
  private candidateAt = 0;
  private restore?: string;
  /** Where the wanderers stood at the world's last beat (T650): a world started again after a death gives them back. */
  private places: Record<string, WandererPlace> = {};
  private watchdog?: ReturnType<typeof setInterval>;
  private asked = 0;
  private waiting = new Map<number, { done: (v: unknown) => void; fail: (e: Error) => void; timer: ReturnType<typeof setTimeout> }>();
  private readyWaiters: Array<(r: { ok: true } | { error: string }) => void> = [];
  private backlog = 0;
  /** The world's process of forms (T658), started at its first request; ready once it says so; what waits for it, and the bytes on their way. */
  private forms?: ChildProcess;
  private formsReady = false;
  private formsWaiting: Array<Extract<ToWorld, { t: 'make' }>> = [];
  private formsBacklog = 0;
  private emptySince = Date.now();
  private times: WorldTimes;
  /** How many times it has started again. */
  restarts = 0;

  constructor(private o: WorldOptions) {
    this.times = { ...WORLD_TIMES, ...o.times };
  }

  get name(): string {
    return this.o.name;
  }

  /** Starts the world; the answer says whether it opened. A world that does not open at the very first try is not kept alive. */
  start(): Promise<{ ok: true } | { error: string }> {
    this.spawn();
    this.watchdog = setInterval(() => this.watch(), Math.min(1000, Math.max(50, this.times.notice / 2)));
    this.watchdog.unref?.();
    return this.whenReady();
  }

  private whenReady(): Promise<{ ok: true } | { error: string }> {
    if (this.up) return Promise.resolve({ ok: true });
    if (this.stopped) return Promise.resolve({ error: 'il mondo è fermo' });
    return new Promise((done) => this.readyWaiters.push(done));
  }

  private spawn(): void {
    const o = this.o;
    const restore = this.restore;
    this.restore = undefined;
    const child = fork(o.entry, o.entryArgs ?? [], {
      execArgv: worldFlags(o),
      env: worldEnv(o.platformFee),
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
      serialization: 'json',
    });
    this.child = child;
    this.backlog = 0;
    this.up = false;
    this.startedAt = this.lastBeat = Date.now();
    this.openedAt = 0;
    this.told = false;
    child.on('message', (m) => {
      if (this.child === child) this.heard(m as FromWorld);
    });
    child.on('exit', (code, signal) => {
      if (this.child === child) this.died(`uscito (${signal ?? code})`);
    });
    child.on('error', (e) => {
      if (this.child === child) this.died(e.message);
    });
    const pace = o.pace?.();
    const open: WorldOpen = {
      name: o.name,
      base: o.base,
      token: worldToken(o.internal, o.name),
      ...(o.offline ? { offline: true } : {}),
      ...(o.gemini ? { gemini: true } : {}),
      ...(o.typesafe ? { typesafe: true } : {}),
      ...(o.openrouter ? { openrouter: { ...o.openrouter.policy }, keys: o.openrouter.keys() } : {}),
      ...(o.anthropic ? { anthropic: { fable: o.anthropic.fable, preferred: o.anthropic.preferred } } : {}),
      ...(o.verify ? { verify: true } : {}),
      ...(o.masterUid ? { masterUid: o.masterUid } : {}),
      ...(o.private?.() ? { private: true } : {}),
      ...(pace && pace.mode !== 'normal' ? { pace } : {}),
      ...(o.ledgerFile ? { ledgerFile: o.ledgerFile, grantCap: o.grantCap } : {}),
      ...(o.server ? { server: o.server } : {}),
      ...(restore ? { restore } : {}),
      ...(Object.keys(this.places).length ? { places: this.places } : {}),
      // Its process of forms (T658), and the folder it writes and the world reads.
      ...(o.noForms ? {} : { forms: o.formsDir ? { dir: o.formsDir } : {} }),
    };
    this.tell({ t: 'apri', open });
  }

  private tell(m: ToWorld): void {
    const c = this.child;
    if (c?.connected) c.send(m, () => undefined);
  }

  private heard(m: FromWorld): void {
    if (!m || typeof m !== 'object') return;
    switch (m.t) {
      case 'pronto':
        this.up = true;
        this.openedAt = this.lastBeat = this.emptySince = Date.now();
        for (const [cid, c] of this.clients) this.attach(cid, c);
        this.readyWaiters.splice(0).forEach((done) => done({ ok: true }));
        return;
      case 'errore':
        // It answered: there is nothing to run. A first opening says so to who asked; on a restart it counts as a death.
        if (!this.restarts) {
          this.stopped = true;
          this.clear();
          this.readyWaiters.splice(0).forEach((done) => done({ error: String(m.motivo) }));
        }
        this.child?.kill();
        return;
      case 'pace':
        // What the world says is repaired by who keeps it: at worst a world holds or slows itself.
        this.o.onPace?.(m.pace);
        return;
      case 'vivo':
        this.lastBeat = Date.now();
        if (m.places !== undefined) {
          // Who is in now first, then who was and has not come in again yet (a world just started again beats before they do).
          const now = readPlaces(m.places);
          this.places = readPlaces({ ...now, ...Object.fromEntries(Object.entries(this.places).filter(([id]) => !(id in now))) });
        }
        if (this.told) {
          this.told = false;
          this.toClients({ t: 'world', state: 'resumed', text: 'Il mondo è di nuovo in moto.' });
        }
        return;
      case 'invia': {
        const c = this.clients.get(m.cid);
        if (!c || typeof m.json !== 'string') return;
        if (c.link.sendText) c.link.sendText(m.json);
        else c.link.send(JSON.parse(m.json));
        return;
      }
      case 'chiudi':
        return this.clients.get(m.cid)?.link.close();
      case 'chiedi':
        return void this.answer(m.id, m.op, m.args);
      case 'make':
        return this.toForms(m);
      case 'risposta': {
        const w = this.waiting.get(m.id);
        if (!w) return;
        this.waiting.delete(m.id);
        clearTimeout(w.timer);
        if (m.ok) w.done(m.value);
        else w.fail(new Error(String(m.error ?? 'nessuna risposta')));
        return;
      }
    }
  }

  /**
   * A form the world asks for (T658): passed on to its process of forms, started now if there is none. What it answers goes back to the world as it
   * came (`made`); if it stops, the world hears it (`forms-stopped`) and asks again what it was waiting for.
   */
  private toForms(m: Extract<FromWorld, { t: 'make' }>): void {
    if (this.o.noForms || this.stopped || typeof m.id !== 'number' || !m.q || typeof m.q !== 'object') return;
    const ask: Extract<ToWorld, { t: 'make' }> = { t: 'make', id: m.id, q: m.q };
    const size = JSON.stringify(ask).length;
    if (this.formsBacklog + size > MAX_FORMS_BACKLOG) return this.tell({ t: 'made', id: m.id, error: 'troppe forme in attesa' });
    this.formsBacklog += size;
    if (!this.forms) this.spawnForms();
    if (!this.formsReady) {
      this.formsWaiting.push(ask);
      return;
    }
    this.sendForms(ask, size);
  }

  private sendForms(ask: Extract<ToWorld, { t: 'make' }>, size = JSON.stringify(ask).length): void {
    const c = this.forms;
    if (!c?.connected) {
      this.formsBacklog = Math.max(0, this.formsBacklog - size);
      return this.tell({ t: 'made', id: ask.id, error: 'il processo delle forme non risponde' });
    }
    c.send(ask, () => {
      if (this.forms === c) this.formsBacklog = Math.max(0, this.formsBacklog - size);
    });
  }

  /** The process of forms: the world's program, as bare as the world, writing only in the universe's folder of forms (`formsFlags`). */
  private spawnForms(): void {
    const o = this.o;
    const child = fork(o.entry, o.entryArgs ?? [], {
      execArgv: formsFlags(o),
      env: worldEnv(),
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
      serialization: 'json',
      windowsHide: true,
    });
    this.forms = child;
    this.formsReady = false;
    child.on('message', (raw) => {
      if (this.forms !== child) return;
      const m = raw as FromWorld;
      if (m?.t === 'forms-ready') {
        this.formsReady = true;
        for (const ask of this.formsWaiting.splice(0)) this.sendForms(ask);
      } else if (m?.t === 'made' && typeof m.id === 'number') {
        // Only the name of a file of the folder, or the bytes, or why not: the world reads them again.
        this.tell({ t: 'made', id: m.id, ...(typeof m.file === 'string' ? { file: m.file } : typeof m.data === 'string' ? { data: m.data } : { error: String(m.error ?? 'la forma non è stata fatta').slice(0, 500) }) });
      }
    });
    const gone = (why: string) => {
      if (this.forms !== child) return;
      this.forms = undefined;
      this.formsReady = false;
      this.formsWaiting = [];
      this.formsBacklog = 0;
      if (this.stopped) return;
      console.warn(`[mondo ${o.name}] il processo delle forme è uscito (${why})`);
      this.tell({ t: 'forms-stopped', why });
    };
    child.on('exit', (code, signal) => gone(`${signal ?? code}`));
    child.on('error', (e) => gone(e.message));
    child.send({ t: 'forms', ...(o.formsDir ? { dir: o.formsDir } : {}) } satisfies ToWorld, () => undefined);
  }

  /** The process of forms goes with the world that stops (not with one that dies and starts again: what it is making is still good). */
  private stopForms(): void {
    const c = this.forms;
    this.forms = undefined;
    this.formsReady = false;
    this.formsWaiting = [];
    this.formsBacklog = 0;
    if (c && c.exitCode === null) c.kill('SIGKILL');
  }

  /** What the world asks of this process: only these things, each through its own limits. */
  private async answer(id: number, op: string, args: unknown[]): Promise<void> {
    const reply = (ok: boolean, value?: unknown, error?: string) => this.tell({ t: 'risposta', id, ok, ...(ok ? { value } : { error }) });
    try {
      if (op === 'verify' && this.o.verify && typeof args?.[0] === 'string') return reply(true, await this.o.verify(args[0]));
      if (op === 'gemini' && this.o.gemini) {
        const call = args?.[0] as GeminiCall;
        const task = typeof call?.task === 'string' && call.task.length <= 64 && TASK_ROUTE_RE.test(call.task) ? call.task : undefined;
        const r = await this.o.gemini(String(call?.url), { method: call?.method ?? 'POST', ...(task ? { headers: { [TASK_HEADER]: task } } : {}), body: String(call?.body ?? '') });
        const out: GeminiAnswer = { status: r.status, text: await r.text() };
        return reply(true, out);
      }
      if (op === 'typesafe' && this.o.typesafe) {
        const call = args?.[0] as GeminiCall;
        const r = await this.o.typesafe(String(call?.url), { method: 'POST', body: String(call?.body ?? '') });
        const out: GeminiAnswer = { status: r.status, text: await r.text() };
        return reply(true, out);
      }
      if (op === 'anthropic' && this.o.anthropic) {
        const call = args?.[0] as GeminiCall;
        const task = typeof call?.task === 'string' && call.task.length <= 64 && TASK_ROUTE_RE.test(call.task) ? call.task : undefined;
        const r = await this.o.anthropic.fetch(String(call?.url), { method: 'POST', ...(task ? { headers: { [TASK_HEADER]: task } } : {}), body: String(call?.body ?? '') });
        const out: GeminiAnswer = { status: r.status, text: await r.text() };
        return reply(true, out);
      }
      if (op === 'openrouter' && this.o.openrouter) {
        // Who may pay, as the world sorted it: ids only, which the gate reads again; whose key answered goes back the same way.
        const call = args?.[0] as GeminiCall;
        const payers = Array.isArray(call?.payers) ? call.payers.filter((p): p is string => typeof p === 'string').slice(0, 64) : [];
        // The task of the call (T369): only a name, which may send it to the compatible endpoint of who hosts; never an address.
        const task = typeof call?.task === 'string' && call.task.length <= 64 && TASK_ROUTE_RE.test(call.task) ? call.task : undefined;
        const r = await this.o.openrouter.fetch(String(call?.url), { method: 'POST', headers: { 'Content-Type': 'application/json', ...(payers.length ? { [PAYERS_HEADER]: payers.join(',') } : {}), ...(task ? { [TASK_HEADER]: task } : {}) }, body: String(call?.body ?? '') });
        const paidBy = r.headers.get(PAID_BY_HEADER);
        const out: GeminiAnswer = { status: r.status, text: await r.text(), ...(paidBy ? { paidBy } : {}) };
        return reply(true, out);
      }
      reply(false, undefined, 'non si può chiedere');
    } catch (e) {
      reply(false, undefined, (e as Error).message);
    }
  }

  private attach(cid: number, c: Connected): void {
    if (c.attached || !this.up) return;
    c.attached = true;
    this.tell({ t: 'client', cid });
    // They were in the world that died: they say who they are again (with a fresh token), and get the world as it is.
    if (c.entered) c.link.send({ t: 'world', state: 'restarted', text: 'Il mondo è ripartito dall’ultimo stato salvato.' });
    for (const m of c.early.splice(0)) this.pass(cid, c, m);
  }

  private pass(cid: number, c: Connected, m: ClientMsg): void {
    if (m?.t === 'join') c.entered = true;
    // Until they say who they are nothing goes through: no limit holds yet in the world (ADR-0107), and the world would only drop it (V-028).
    if (!c.entered) return;
    const size = JSON.stringify(m).length;
    const child = this.child;
    if (this.backlog + size > MAX_BACKLOG || !child?.connected) {
      // Who waits for an answer has one; a step lost is made good by the next one.
      const seq = Number((m as { seq?: unknown }).seq);
      if (m?.t !== 'step' && seq) c.link.send({ t: 'result', seq, ok: false, reason: 'il mondo non risponde: riprova tra poco' });
      return;
    }
    this.backlog += size;
    child.send({ t: 'msg', cid, m } satisfies ToWorld, () => {
      if (this.child === child) this.backlog -= size;
    });
  }

  /** A client of this world. It stays connected across the world's restarts. */
  connect(link: HostLink): void {
    const cid = ++this.nextClient;
    const c: Connected = { link, attached: false, early: [], entered: false };
    this.clients.set(cid, c);
    link.onMessage((raw) => {
      const m = raw as ClientMsg;
      if (!m || typeof m !== 'object') return;
      if (c.attached && this.up) return this.pass(cid, c, m);
      // With the world down only who comes in waits for it: steps and actions belong to a world that is gone.
      if (m.t === 'join' && !c.entered) c.early = [m];
    });
    link.onClose(() => {
      this.clients.delete(cid);
      if (c.attached && this.up) this.tell({ t: 'chiuso', cid });
    });
    this.attach(cid, c);
  }

  get clientCount(): number {
    return this.clients.size;
  }

  private toClients(m: ServerMsg): void {
    for (const c of this.clients.values()) c.link.send(m);
  }

  /** Is it still turning? And has what it runs lived long enough to be called good? */
  private watch(): void {
    if (this.stopped || !this.child) return;
    const now = Date.now();
    if (!this.up) {
      if (now - this.startedAt > this.times.boot) this.child.kill('SIGKILL');
      return;
    }
    const silent = now - this.lastBeat;
    if (silent > this.times.kill) {
      this.child.kill('SIGKILL');
      return;
    }
    if (silent > this.times.notice) {
      if (!this.told) {
        this.told = true;
        this.toClients({ t: 'world', state: 'stopped', text: 'Il mondo si è fermato: aspetta, sta per riprendere.' });
      }
      return;
    }
    void this.markGood(now);
    // Only a world that is turning: one that is opening has who waits for it, one that is silent has the watcher above.
    if (this.clients.size) this.emptySince = now;
    else if (now - this.emptySince > this.times.idle) this.o.onIdle?.();
  }

  /** A commit seen `healthy` ago, with the world alive ever since, is good; and the deaths before are forgotten. */
  private async markGood(now: number): Promise<void> {
    if (now - this.openedAt > this.times.healthy) this.deaths = 0;
    if (!this.o.headOf || now - this.candidateAt < this.times.healthy) return;
    this.candidateAt = now;
    const seen = this.candidate;
    this.candidate = undefined;
    const born = this.openedAt;
    const head = await this.o.headOf().catch(() => undefined);
    if (seen && born === this.openedAt && now - born >= this.times.healthy) this.good = seen;
    if (born === this.openedAt) this.candidate = head;
  }

  private clear(): void {
    if (this.watchdog) clearInterval(this.watchdog);
    this.watchdog = undefined;
    this.failCalls('il mondo non risponde');
  }

  private failCalls(why: string): void {
    for (const w of this.waiting.values()) {
      clearTimeout(w.timer);
      w.fail(new Error(why));
    }
    this.waiting.clear();
  }

  private died(why: string): void {
    this.child = undefined;
    this.up = false;
    this.candidate = undefined;
    this.candidateAt = 0;
    for (const c of this.clients.values()) c.attached = false;
    this.failCalls('il mondo è ripartito');
    if (this.stopped) return;
    this.deaths++;
    console.warn(`[mondo ${this.o.name}] ${why}: ${this.deaths < this.times.deaths ? 'riparte' : 'non riparte'} (${this.deaths})`);
    if (this.deaths >= this.times.deaths) return this.giveUp(why);
    this.toClients({ t: 'world', state: 'stopped', text: 'Il mondo si è fermato: sta ripartendo.' });
    // The second death in a row: what the world runs now may be what kills it. Back to the last commit that lived.
    if (this.deaths >= 2 && this.good) this.restore = this.good;
    this.restarts++;
    this.spawn();
  }

  private giveUp(why: string): void {
    this.stopped = true;
    this.clear();
    this.stopForms();
    this.readyWaiters.splice(0).forEach((done) => done({ error: `il mondo non riesce a partire (${why})` }));
    for (const c of this.clients.values()) {
      c.link.send({ t: 'refusal', reason: 'il mondo non riesce a ripartire: riprova tra poco' });
      c.link.close();
    }
    this.clients.clear();
    this.o.onGiveUp?.(why);
  }

  /** What the routes ask of the running world; a world that is restarting is waited for, one that does not answer fails the route. */
  private async call<T>(op: WorldCallName, args: unknown[]): Promise<T> {
    const started = Date.now();
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const ready = await Promise.race([this.whenReady(), new Promise<{ error: string }>((r) => (timeout = setTimeout(() => r({ error: 'il mondo non risponde' }), this.times.call)))]);
    clearTimeout(timeout);
    if ('error' in ready) throw new Error(ready.error);
    const left = Math.max(1, this.times.call - (Date.now() - started));
    const id = ++this.asked;
    return new Promise<T>((done, fail) => {
      const timer = setTimeout(() => {
        this.waiting.delete(id);
        fail(new Error('il mondo non risponde'));
      }, left);
      this.waiting.set(id, { done: done as (v: unknown) => void, fail, timer });
      this.tell({ t: 'chiedi', id, op, args });
    });
  }

  readonly calls: WorldCalls = {
    creditRecharge: (payment) => this.call('creditRecharge', [payment]),
    isAnonymous: (id) => this.call('isAnonymous', [id]),
    wallet: (universo, id, account) => this.call('wallet', [universo, id, account]),
    view: (universo, id, account) => this.call('view', [universo, id, account]),
    keepProfile: (universo, id, account, profilo) => this.call('keepProfile', [universo, id, account, profilo]),
    setPrivate: (value) => this.call('setPrivate', [value]),
    setPace: (pace) => this.call('setPace', [pace]),
    setKeys: (keys) => this.call('setKeys', [keys]),
    campaign: (edit) => this.call('campaign', edit ? [edit] : []),
  };

  /** Stops the world, letting it save if it can, and waits for what git is still doing with that save. */
  async stop(): Promise<void> {
    this.stopped = true;
    this.clear();
    this.stopForms();
    await this.halted();
    await this.o.gits?.();
  }

  private halted(): Promise<void> {
    const c = this.child;
    if (!c || c.exitCode !== null) return Promise.resolve();
    return new Promise((done) => {
      const timer = setTimeout(() => c.kill('SIGKILL'), 3000);
      c.once('exit', () => {
        clearTimeout(timer);
        done();
      });
      if (c.connected) c.send({ t: 'ferma' } satisfies ToWorld, () => undefined);
      else c.kill('SIGKILL');
    });
  }
}

/** The programs left by servers that were killed: the folder is shared with the pipeline's other worktrees, so only those of processes that are gone. */
export function sweepPrograms(folder: string): void {
  for (const name of fs.existsSync(folder) ? fs.readdirSync(folder) : []) {
    const pid = Number(name);
    if (!Number.isInteger(pid) || pid <= 0) continue;
    try {
      process.kill(pid, 0);
    } catch {
      fs.rmSync(path.join(folder, name), { recursive: true, force: true });
    }
  }
}

/** wasmoon is CommonJS at heart: it asks for Node's modules with a `require` and looks at `__filename`. */
export const PROGRAM_HEAD = "import { createRequire as quineRequire } from 'node:module'; import { fileURLToPath as quinePath } from 'node:url'; const require = quineRequire(import.meta.url); const __filename = quinePath(import.meta.url); const __dirname = quinePath(new URL('.', import.meta.url));";

/** The world's program, built with Vite into a folder of its own, whole (dependencies and the wasm of Lua too): that folder is all a world reads. */
export async function buildWorld(root: string, opts: { outDir: string; preserveSymlinks?: boolean }): Promise<string> {
  const { build } = await import('vite');
  fs.mkdirSync(opts.outDir, { recursive: true });
  await build({
    configFile: false,
    envFile: false,
    root,
    logLevel: 'error',
    publicDir: false,
    resolve: { preserveSymlinks: !!opts.preserveSymlinks },
    ssr: { noExternal: true },
    // What makes a form (T658): the program names its folder of forms on disk by it, so that it never reads the forms of another engine.
    define: { __QUINE_FORMS_ENGINE__: JSON.stringify(engineVersion(root)) },
    build: {
      ssr: 'src/session/worldProcess.ts',
      outDir: opts.outDir,
      emptyOutDir: true,
      minify: false,
      reportCompressedSize: false,
      commonjsOptions: { ignoreDynamicRequires: true },
      rollupOptions: { output: { entryFileNames: 'mondo.mjs', banner: PROGRAM_HEAD } },
    },
  });
  fs.copyFileSync(path.join(path.dirname(createRequire(path.join(root, 'package.json')).resolve('wasmoon')), 'glue.wasm'), path.join(opts.outDir, 'glue.wasm'));
  return path.join(opts.outDir, 'mondo.mjs');
}
