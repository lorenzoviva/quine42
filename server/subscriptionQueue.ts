// The queue of the subscriptions (T68, ADR-0077): /api/coda keeps the Council's slow requests on disk until a process
// using the CLI of a subscription (Claude Code) serves them. Local only: the dev server and the preview of whoever plays;
// the multiplayer server never uses it (src/kernel/ai/subscription.ts).
//
// The route (ADR-0106): off unless `.env` says QUINE_CODA=1; from this machine and the page this server serves only, with a
// secret that lives in this process and that only that page can read. The serving process needs none: it works on the disk.
//
// One folder (`universes/.coda/`, ignored by git), one file per state of a request:
//   <id>.richiesta.json   waiting (what QueueAiModels sent: provider, agent, task, system, prompt, schema…)
//   <id>.presa.json       taken by the process (copied where nothing is, so two processes never take the same)
//   <id>.risposta.json    answered: { text } or { errore }, with `usage` and the `model` that answered when the CLI says them
//   servitore-<provider>.json   the heartbeat of the process that serves that provider ({ tempo, pid })
// Ids sort by time: the oldest request is served first.

import type { Connect, Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { constants, promises as fs } from 'node:fs';
import path from 'node:path';
import { answeringModelOf, CLI_EFFORTS, CLI_MODELS, QUEUE_SECRET_HEADER, SUBSCRIPTIONS, type Provider, type QueuedAnswer } from '../src/kernel/ai/subscription';
import { clampMaxOutputTokens } from '../src/kernel/ai/models';
import { maxOutputTokensFor } from '../src/kernel/coefficients';
import { accessRefusal } from './geminiProxy';

const MAX_BODY = 24 * 1024 * 1024;
/** A process whose heartbeat is older than this does not serve any more. */
export const HEARTBEAT_S = 30;

export interface QueuedRequest {
  id: string;
  provider: Exclude<Provider, 'api'>;
  agent: string;
  task: string;
  system: string;
  prompt: string;
  schema?: unknown;
  images?: string[];
  temperature?: number;
  thinking?: string;
  chi?: string;
  /** The model of the CLI (T411, ADR-0216): one of `CLI_MODELS`, else the request is refused; absent, the CLI's own. */
  model?: string;
  /** The effort of the CLI (`--effort`): one of `CLI_EFFORTS`; absent, the CLI's own. */
  effort?: string;
  /** Output token ceiling for this task, clamped server-side on enqueue and again by the serving CLI process. */
  maxOutputTokens?: number;
  /** ISO time it entered the queue. */
  creata: string;
}

const file = (dir: string, id: string, kind: 'richiesta' | 'presa' | 'risposta') => path.join(dir, `${id}.${kind}.json`);
const safeId = (id: string) => /^[a-z0-9-]{1,40}$/.test(id);
let counter = 0;

async function exists(p: string): Promise<boolean> {
  return fs.access(p).then(
    () => true,
    () => false,
  );
}

/** Written whole or not at all: the other side never reads half a file. */
async function writeAtomic(p: string, body: unknown): Promise<void> {
  const tmp = `${p}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(body), 'utf8');
  await fs.rename(tmp, p);
}

/** Checks what a client sent; gives the reason when it is not a request. */
export function checkRequest(raw: unknown): string | undefined {
  const r = raw as Partial<QueuedRequest> | undefined;
  if (!r || typeof r !== 'object') return 'richiesta non valida';
  if (!SUBSCRIPTIONS.includes(r.provider as Exclude<Provider, 'api'>)) return `provider sconosciuto: ${String(r.provider)}`;
  for (const k of ['agent', 'task', 'system', 'prompt'] as const) if (typeof r[k] !== 'string') return `manca ${k}`;
  if (r.images !== undefined && (!Array.isArray(r.images) || r.images.some((i) => typeof i !== 'string'))) return 'immagini non valide';
  // What the CLI runs with (T411): a model and an effort of the lists only, never a word that the CLI could read as something else.
  if (r.model !== undefined && !CLI_MODELS.includes(r.model as string)) return `modello della CLI non ammesso: ${String(r.model).slice(0, 40)}`;
  if (r.effort !== undefined && !CLI_EFFORTS.includes(r.effort as string)) return `sforzo della CLI non ammesso: ${String(r.effort).slice(0, 20)}`;
  return undefined;
}

export async function enqueue(dir: string, raw: Omit<QueuedRequest, 'id' | 'creata'>, now = new Date()): Promise<string> {
  await fs.mkdir(dir, { recursive: true });
  const id = `${now.getTime().toString(36).padStart(10, '0')}-${(counter++ % 1296).toString(36).padStart(2, '0')}${Math.random().toString(36).slice(2, 6)}`;
  const { provider, agent, task, system, prompt, schema, images, temperature, thinking, chi, model, effort } = raw;
  const maxOutputTokens = clampMaxOutputTokens(raw.maxOutputTokens, maxOutputTokensFor(task));
  const req: QueuedRequest = { id, provider, agent, task, system, prompt, schema, images, temperature, thinking, chi, model, effort, maxOutputTokens, creata: now.toISOString() };
  await writeAtomic(file(dir, id, 'richiesta'), req);
  return id;
}

/**
 * Where a request is; once answered, the answer is given once and its files go away.
 *
 * The files are looked at in the order a request lives them (richiesta → presa → risposta), never backwards (T267):
 * `take` makes presa before removing richiesta and `answer` writes risposta before removing presa, so a file missing here means
 * the next one already exists. Looking backwards (risposta, presa, richiesta) a `take` between the last two checks
 * read as «richiesta sconosciuta» and the call failed, more often the busier the disk.
 */
export async function look(dir: string, id: string): Promise<QueuedAnswer> {
  if (!safeId(id)) return { stato: 'fallita', errore: 'id non valido' };
  if (await exists(file(dir, id, 'richiesta'))) return { stato: 'in coda' };
  if (await exists(file(dir, id, 'presa'))) return { stato: 'in corso' };
  const answer = file(dir, id, 'risposta');
  if (await exists(answer)) {
    let a: { text?: unknown; errore?: unknown; truncated?: unknown; model?: unknown; usage?: QueuedAnswer['usage'] } = {};
    try {
      a = JSON.parse(await fs.readFile(answer, 'utf8'));
    } catch {
      a = { errore: 'risposta illeggibile' };
    }
    await withdraw(dir, id);
    if (a.truncated === true) return { stato: 'fallita', truncated: true, errore: typeof a.errore === 'string' ? a.errore : 'risposta tagliata dal tetto', ...(a.usage ? { usage: a.usage } : {}) };
    if (typeof a.text === 'string' && a.text) return { stato: 'fatta', text: a.text, ...(answeringModelOf(a.model) ? { model: answeringModelOf(a.model) } : {}), ...(a.usage ? { usage: a.usage } : {}) };
    return { stato: 'fallita', errore: typeof a.errore === 'string' ? a.errore : 'risposta vuota', ...(a.usage ? { usage: a.usage } : {}) };
  }
  return { stato: 'fallita', errore: 'richiesta sconosciuta' };
}

/** Every file of a request (the game stopped waiting, or it read the answer). */
export async function withdraw(dir: string, id: string): Promise<void> {
  if (!safeId(id)) return;
  await Promise.all((['richiesta', 'presa', 'risposta'] as const).map((k) => fs.rm(file(dir, id, k), { force: true })));
}

/** The serving process: the oldest waiting request of its provider, now taken; undefined when there is none. */
export async function take(dir: string, provider: Exclude<Provider, 'api'>): Promise<QueuedRequest | undefined> {
  const names = await fs.readdir(dir).catch(() => [] as string[]);
  for (const name of names.filter((n) => n.endsWith('.richiesta.json')).sort()) {
    const id = name.slice(0, -'.richiesta.json'.length);
    let req: QueuedRequest;
    try {
      req = JSON.parse(await fs.readFile(path.join(dir, name), 'utf8'));
    } catch {
      continue;
    }
    if (req.provider !== provider) continue;
    // Copied where nothing is, then removed: only one of two processes makes the copy. A rename does not say it on Windows, where both may have
    // the file open and both succeed: the same request went to two CLIs and was paid twice (T743).
    try {
      await fs.copyFile(path.join(dir, name), file(dir, id, 'presa'), constants.COPYFILE_EXCL);
    } catch {
      continue; // another process took it
    }
    await fs.rm(path.join(dir, name), { force: true });
    return req;
  }
  return undefined;
}

/** The serving process: the answer of a taken request (dropped if the game withdrew it meanwhile). */
export async function answer(dir: string, id: string, a: { text?: string; errore?: string; truncated?: boolean; model?: string; usage?: QueuedAnswer['usage'] }): Promise<boolean> {
  if (!safeId(id) || !(await exists(file(dir, id, 'presa')))) return false;
  await writeAtomic(file(dir, id, 'risposta'), a);
  await fs.rm(file(dir, id, 'presa'), { force: true });
  return true;
}

/** The serving process says it is alive. */
export async function beat(dir: string, provider: Exclude<Provider, 'api'>, now = new Date()): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
  // One beat missed is nothing (whoever looks allows three): on Windows the file does not give way while another reads it, or another process that
  // serves the same queue writes it, and a server died of it in the middle of a generation (T743).
  await writeAtomic(path.join(dir, `servitore-${provider}.json`), { tempo: now.toISOString(), pid: process.pid }).catch((e: NodeJS.ErrnoException) => {
    if (e.code !== 'EPERM' && e.code !== 'EBUSY' && e.code !== 'EACCES') throw e;
  });
}

/** The providers a live process serves. */
export async function served(dir: string, now = new Date()): Promise<Array<Exclude<Provider, 'api'>>> {
  const out: Array<Exclude<Provider, 'api'>> = [];
  for (const p of SUBSCRIPTIONS) {
    try {
      const h = JSON.parse(await fs.readFile(path.join(dir, `servitore-${p}.json`), 'utf8'));
      if (now.getTime() - Date.parse(h.tempo) < HEARTBEAT_S * 1000) out.push(p);
    } catch {
      /* nobody serves it */
    }
  }
  return out;
}

/** Requests waiting, of every provider (the status of the queue). */
export async function waiting(dir: string): Promise<number> {
  const names = await fs.readdir(dir).catch(() => [] as string[]);
  return names.filter((n) => n.endsWith('.richiesta.json')).length;
}

export interface QueuedItemInfo {
  id: string;
  provider: Exclude<Provider, 'api'>;
  agent: string;
  task: string;
}

/** Lists the waiting requests with their agent and task. */
export async function listWaiting(dir: string): Promise<QueuedItemInfo[]> {
  const names = await fs.readdir(dir).catch(() => [] as string[]);
  const items: QueuedItemInfo[] = [];
  for (const name of names.filter((n) => n.endsWith('.richiesta.json')).sort()) {
    const id = name.slice(0, -'.richiesta.json'.length);
    try {
      const req = JSON.parse(await fs.readFile(path.join(dir, name), 'utf8'));
      if (req && typeof req.provider === 'string') {
        items.push({ id, provider: req.provider, agent: req.agent ?? '', task: req.task ?? '' });
      }
    } catch {
      /* ignore broken file */
    }
  }
  return items;
}

/** Lists the requests currently taken by a CLI process. */
export async function listInProgress(dir: string): Promise<QueuedItemInfo[]> {
  const names = await fs.readdir(dir).catch(() => [] as string[]);
  const items: QueuedItemInfo[] = [];
  for (const name of names.filter((n) => n.endsWith('.presa.json')).sort()) {
    const id = name.slice(0, -'.presa.json'.length);
    try {
      const req = JSON.parse(await fs.readFile(path.join(dir, name), 'utf8'));
      if (req && typeof req.provider === 'string') {
        items.push({ id, provider: req.provider, agent: req.agent ?? '', task: req.task ?? '' });
      }
    } catch {
      /* ignore broken file */
    }
  }
  return items;
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > MAX_BODY) reject(new Error('richiesta troppo grande'));
      else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

/** The explicit request for the route: anything else in `.env` leaves it off. */
export const queueWanted = (env: Record<string, string | undefined>): boolean => env.QUINE_CODA === '1';

function sameSecret(given: unknown, secret: string): boolean {
  if (typeof given !== 'string') return false;
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * `POST /api/coda` → { id }; `GET /api/coda/<id>` → QueuedAnswer; `DELETE /api/coda/<id>`; `GET /api/coda/stato`, all with the
 * secret; `GET /api/coda/segreto` → { segreto }, only to the page this server serves. Off, it answers 404 and nothing else
 * (not the page that Vite gives to an unknown path).
 */
export function subscriptionQueue(dir: string, opts: { enabled?: boolean } = {}): Plugin {
  const secret = randomBytes(32).toString('hex');
  const handler: Connect.NextHandleFunction = (req, res, next) => {
    const url = req.url?.split('?')[0] ?? '';
    if (url !== '/api/coda' && !url.startsWith('/api/coda/')) return next();
    if (!opts.enabled) return send(res, 404, { errore: 'la coda non è accesa' });
    const refused = accessRefusal(req);
    if (refused) return send(res, 403, { errore: refused });
    const route = url.slice('/api/coda'.length).replace(/^\//, '');
    if (route === 'segreto') {
      // A browser says who is asking and a page cannot lie about it; without a browser, only who can already reach the disk.
      if (req.method !== 'GET' || req.headers['sec-fetch-site'] !== 'same-origin') return send(res, 403, { errore: 'solo la pagina di questo server' });
      res.setHeader('Cache-Control', 'no-store');
      return send(res, 200, { segreto: secret });
    }
    if (!sameSecret(req.headers[QUEUE_SECRET_HEADER], secret)) return send(res, 403, { errore: 'segreto locale mancante o sbagliato' });
    (async () => {
      if (!route && req.method === 'POST') {
        let raw: unknown;
        try {
          raw = JSON.parse(await readBody(req));
        } catch (e) {
          return send(res, 400, { errore: (e as Error).message });
        }
        const why = checkRequest(raw);
        if (why) return send(res, 400, { errore: why });
        return send(res, 200, { id: await enqueue(dir, raw as QueuedRequest) });
      }
      if (route === 'stato' && req.method === 'GET') {
        const [serviti, inCoda, richieste, inEsecuzione] = await Promise.all([
          served(dir),
          waiting(dir),
          listWaiting(dir),
          listInProgress(dir),
        ]);
        return send(res, 200, { serviti, inCoda, richieste, inEsecuzione });
      }
      if (route && req.method === 'GET') return send(res, 200, await look(dir, decodeURIComponent(route)));
      if (route && req.method === 'DELETE') {
        await withdraw(dir, decodeURIComponent(route));
        return send(res, 200, { ok: true });
      }
      send(res, 404, { errore: 'endpoint sconosciuto' });
    })().catch((e: Error) => send(res, 500, { errore: e.message }));
  };
  return {
    name: 'rune-subscription-queue',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

/**
 * The queue on disk as QueueAiModels sees it through /api/coda, without a server (T207): a local command enqueues straight into the folder
 * the serving process reads. No route and no secret: it is a process of this machine, as the serving one is (ADR-0106).
 */
export function diskQueueFetch(dir: string, endpoint = '/api/coda'): typeof fetch {
  return (async (url: string | URL | Request, init?: RequestInit) => {
    const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    const route = String(url).slice(endpoint.length).replace(/^\//, '');
    if (!route && init?.method === 'POST') {
      const raw = JSON.parse(String(init.body));
      const why = checkRequest(raw);
      return why ? json(400, { errore: why }) : json(200, { id: await enqueue(dir, raw) });
    }
    if (route === 'segreto') return json(404, {});
    if (route === 'stato') return json(200, { serviti: await served(dir), inCoda: await waiting(dir) });
    if (init?.method === 'DELETE') return (await withdraw(dir, decodeURIComponent(route)), json(200, { ok: true }));
    return json(200, await look(dir, decodeURIComponent(route)));
  }) as typeof fetch;
}
