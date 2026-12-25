// The process of a multiplayer world (T127, ADR-0110): started by server/worldHost.ts, built into one file with Vite. It has no secret in its
// environment and only reads what the server lets it (the permission model of Node); what needs a secret (Gemini, verifying a
// token) it asks over the channel. If the server goes away, so does it. The same program, started for one check and nothing else, tries the program
// of a handmade card (`check`, server/programCheck.ts, ADR-0161): it opens no universe then, and is killed past its time. Started as the process of
// forms of a world (`forms`, T658, ADR-0340) it makes the forms that world asks for, one after another, and writes them in the universe's folder of
// forms: the world only reads them, and its ticks never wait for a program.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FileLedger, platformFeeOf } from '../../server/ledger';
import { handmadeProgramErrors } from '../kernel/handmade';
import { worldOf, type WorldCalls } from '../../server/worldCalls';
import { openUniverse, type UniverseHost } from './host';
import type { Account, Verifier } from './account';
import type { ClientMsg, ServerLink, ServerMsg } from './protocol';
import { WORLD_CALLS, type FromWorld, type GeminiAnswer, type GeminiCall, type ToWorld, type WorldOpen } from './worldwire';
import { PAID_BY_HEADER, PAYERS_HEADER } from '../kernel/ai/openrouter';
import { TASK_HEADER, TASK_ROUTE_RE } from '../kernel/ai/compatible';
import { validWandererId } from '../kernel/wandererIds';
import { MAX_DEATHS, readMade, RemoteForms, serveForms, type FormAnswer, type FormAsk, type FormsLink } from './formsProcess';
import { diskForms, pruneForms, type DiskForms } from './formsDisk';

/**
 * What makes a form, as `buildWorld` read it from the sources (`server/formsEngine.ts`): the folder of the forms on disk is named by it, so that a
 * program of another engine never reads the forms of this one. Undefined where the program was not built so: no forms on disk then.
 */
declare const __QUINE_FORMS_ENGINE__: string | undefined;
const FORMS_ENGINE = typeof __QUINE_FORMS_ENGINE__ === 'string' && /^[0-9a-f]{8,64}$/.test(__QUINE_FORMS_ENGINE__) ? __QUINE_FORMS_ENGINE__ : undefined;
/** The folder of a universe's forms for this engine, if the server gave one and the program knows its engine. */
const formsFolder = (dir: unknown): string | undefined => (typeof dir === 'string' && dir && FORMS_ENGINE ? path.join(dir, FORMS_ENGINE) : undefined);

/** A client's link at this end of the channel. */
interface Linked {
  fns: Array<(m: ClientMsg) => void>;
  closes: Array<() => void>;
  early: ClientMsg[];
}

const send = (m: FromWorld) => void process.send?.(m);
const linked = new Map<number, Linked>();
const waiting = new Map<number, { done: (v: unknown) => void; fail: (e: Error) => void }>();
let asked = 0;
let host: UniverseHost | undefined;
let calls: WorldCalls | undefined;
/** The world's end of its process of forms (T658): who hears its answers now, and the folder they are read from. */
let formsHere: { answer: Array<(m: FormAnswer) => void>; stop: Array<(why: string) => void> } | undefined;
let formsRead: DiskForms | undefined;
/** In a process of forms: what makes them. */
let making: ((m: FormAsk) => void) | undefined;

function ask<T>(op: 'gemini' | 'verify' | 'typesafe' | 'openrouter' | 'anthropic', args: unknown[]): Promise<T> {
  const id = ++asked;
  return new Promise<T>((done, fail) => {
    waiting.set(id, { done: done as (v: unknown) => void, fail });
    send({ t: 'chiedi', id, op, args });
  });
}

/**
 * `fetch` for Gemini (or for TypeSafe, ADR-0157; or for OpenRouter, T363): over the channel, to the only one who has the keys and their limits. To
 * OpenRouter the call names whose key may pay (the header the adapter writes) and hears whose key answered (the header it reads).
 */
const overChannel = (op: 'gemini' | 'typesafe' | 'openrouter' | 'anthropic') => (async (input: RequestInfo | URL, init?: RequestInit) => {
  const headers = init?.headers as Record<string, string> | undefined;
  const payers = op === 'openrouter' ? payersIn(headers?.[PAYERS_HEADER]) : [];
  const task = op === 'openrouter' || op === 'gemini' || op === 'anthropic' ? headers?.[TASK_HEADER] : undefined;
  const call: GeminiCall = { url: String(input), method: init?.method, body: typeof init?.body === 'string' ? init.body : undefined, ...(payers.length ? { payers } : {}), ...(typeof task === 'string' && TASK_ROUTE_RE.test(task) ? { task } : {}) };
  const answer = ask<GeminiAnswer>(op, [call]);
  const signal = init?.signal;
  // Who gave up does not wait; what was already sent may be paid, as with any request.
  const r = await (signal
    ? Promise.race([answer, new Promise<never>((_, fail) => (signal.aborted ? fail(signal.reason) : signal.addEventListener('abort', () => fail(signal.reason), { once: true })))])
    : answer);
  return new Response(r.text, { status: r.status, headers: { 'Content-Type': 'application/json', ...(typeof r.paidBy === 'string' ? { [PAID_BY_HEADER]: r.paidBy } : {}) } });
}) as typeof fetch;
const gemini = overChannel('gemini');
const typesafe = overChannel('typesafe');
const openrouter = overChannel('openrouter');
const anthropic = overChannel('anthropic');

/** The ids a header names, as the server will read them again (`payersIn` of the gate): only ids, at most a few dozen. */
function payersIn(header: unknown): string[] {
  if (typeof header !== 'string' || !header) return [];
  return header.split(',').map((s) => s.trim()).filter(validWandererId).slice(0, 64);
}

const verify: Verifier = (token) => ask<Account | undefined>('verify', [token]);

function linkOf(cid: number): ServerLink {
  const l: Linked = { fns: [], closes: [], early: [] };
  linked.set(cid, l);
  return {
    send: (m: ServerMsg) => send({ t: 'invia', cid, json: JSON.stringify(m) }),
    onMessage(fn) {
      l.fns.push(fn);
      l.early.splice(0).forEach(fn);
    },
    onClose: (fn) => void l.closes.push(fn),
    close: () => send({ t: 'chiudi', cid }),
  };
}

/** The channel to the process of forms the server keeps beside this world (T658): a new end after each one that stopped. */
function formsLink(): FormsLink {
  const here = { answer: [] as Array<(m: FormAnswer) => void>, stop: [] as Array<(why: string) => void> };
  formsHere = here;
  return {
    ask: (m) => send({ t: 'make', id: m.id, q: m.q }),
    onAnswer: (fn) => void here.answer.push(fn),
    onStop: (fn) => void here.stop.push(fn),
  };
}

async function open(o: WorldOpen): Promise<void> {
  const dir = formsFolder(o.forms?.dir);
  formsRead = dir ? diskForms(dir) : undefined;
  const opened = await openUniverse({
    name: o.name,
    base: o.base,
    token: o.token,
    offline: o.offline,
    gemini: o.gemini ? gemini : undefined,
    typesafe: o.typesafe ? typesafe : undefined,
    // OpenRouter (T363): the policy and who holds a key, by value; the keys stay in the server.
    openrouter: o.openrouter ? { fetch: openrouter, policy: o.openrouter, keys: o.keys } : undefined,
    // Claude on the direct route (T585): the key stays in the server.
    anthropic: o.anthropic ? { fetch: anthropic, fable: o.anthropic.fable === true, preferred: o.anthropic.preferred === true } : undefined,
    verify: o.verify ? verify : undefined,
    masterUid: o.masterUid,
    private: o.private === true,
    pace: o.pace,
    restore: o.restore,
    places: o.places,
    grantCap: o.grantCap,
    server: o.server,
    // Its environment holds only what the server put there (`worldEnv`).
    platformFee: platformFeeOf(process.env),
    // The server made the folder: this process may write only this file and those beside it (its lock, its temporary one).
    ledger: o.ledgerFile ? new FileLedger(o.ledgerFile, { folderReady: true }) : undefined,
    onBeat: (tick, places) => send({ t: 'vivo', tick, places }),
    // Beside the program: the only folder this process reads.
    wasmUri: fileURLToPath(new URL('./glue.wasm', import.meta.url)),
    // Its forms from the process of forms the server keeps beside it (T658), if it keeps one; its own turns after `MAX_DEATHS`.
    forms: o.forms
      ? (turns) =>
          new RemoteForms(formsLink, turns, (why, n) => console.warn(`[mondo ${o.name}] il processo delle forme si è fermato (${why})${n >= MAX_DEATHS ? ': da ora le forme si fanno nel mondo, un turno ciascuna' : ': si richiede ciò che aspettava'}`))
      : undefined,
  });
  if ('error' in opened) return send({ t: 'errore', motivo: opened.error });
  host = opened;
  calls = worldOf(opened.session.kernel);
  // The pace the master set (T373): the server keeps it (`.campaign`, never written here, rule 8g).
  opened.session.kernel.bus.on('pace', (pace) => send({ t: 'pace', pace }));
  send({ t: 'pronto' });
}

async function answer(id: number, op: string, args: unknown[]): Promise<void> {
  try {
    if (!calls || !(WORLD_CALLS as readonly string[]).includes(op)) throw new Error('il mondo non sa rispondere');
    const fn = calls[op as keyof WorldCalls] as (...a: unknown[]) => unknown;
    send({ t: 'risposta', id, ok: true, value: await fn(...args) });
  } catch (e) {
    send({ t: 'risposta', id, ok: false, error: (e as Error).message });
  }
}

async function stop(): Promise<void> {
  try {
    await host?.stop();
  } finally {
    process.exit(0);
  }
}

process.on('message', (m: ToWorld) => {
  switch (m.t) {
    case 'apri':
      return void open(m.open).catch((e: Error) => send({ t: 'errore', motivo: e.message }));
    case 'client':
      host?.session.connect(linkOf(m.cid));
      return;
    case 'msg': {
      const l = linked.get(m.cid);
      if (!l) return;
      if (l.fns.length) {
        try {
          l.fns.forEach((f) => f(m.m));
        } catch (e) {
          // The floor (rule 7): what a client says does not end the world's process.
          console.warn(`[mondo] messaggio non capito: ${(e as Error).message}`);
        }
      } else l.early.push(m.m);
      return;
    }
    case 'chiuso': {
      const l = linked.get(m.cid);
      linked.delete(m.cid);
      l?.closes.forEach((f) => f());
      return;
    }
    case 'chiedi':
      return void answer(m.id, m.op, m.args);
    case 'risposta': {
      const w = waiting.get(m.id);
      waiting.delete(m.id);
      if (m.ok) w?.done(m.value);
      else w?.fail(new Error(m.error ?? 'nessuna risposta'));
      return;
    }
    case 'ferma':
      return void stop();
    case 'forms': {
      // A process of forms (T658): it makes what the world asks, in the universe's folder of forms, kept within bounds once now.
      if (making) return;
      const base = typeof m.dir === 'string' && m.dir ? m.dir : undefined;
      const dir = formsFolder(base);
      if (base && dir) pruneForms(base, FORMS_ENGINE!);
      making = serveForms((made) => send({ t: 'made', ...made }), dir ? diskForms(dir) : undefined);
      send({ t: 'forms-ready' });
      return;
    }
    case 'make':
      return making?.({ id: m.id, q: m.q });
    case 'made': {
      // In the world: a form its process of forms made, read from the folder (or from its bytes).
      const result = readMade(m, formsRead);
      const answer: FormAnswer = result ? { id: m.id, result } : { id: m.id, error: m.error ?? 'la forma fatta non si legge' };
      formsHere?.answer.forEach((f) => f(answer));
      return;
    }
    case 'forms-stopped': {
      const here = formsHere;
      formsHere = undefined;
      here?.stop.forEach((f) => f(String(m.why ?? 'fermo')));
      return;
    }
    case 'check': {
      // The program of a handmade card (ADR-0161): the whole check here, in a process that has nothing else and is killed past its time.
      let errors: string[];
      try {
        errors = handmadeProgramErrors(m.program);
      } catch (e) {
        errors = [`il programma non si può controllare: ${(e as Error)?.message ?? e}`];
      }
      return void send({ t: 'checked', id: m.id, errors });
    }
  }
});
process.on('disconnect', () => process.exit(0));
// A promise nobody waits for fails: it is logged. By default Node would end the process, and every player in it would lose what was not saved.
process.on('unhandledRejection', (e) => console.warn(`[mondo] promessa fallita: ${(e as Error)?.message ?? e}`));
