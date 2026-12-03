// T658: the silences of a world's process and what the wanderer's client sees of them, offline, on a copy of a universe:
//   npx vite-node lab/scripts/fermi-mondo.ts -- universes/<nome> [secondi=90] [--forme <cartella>] [--fermo <s>]
// The universe as the world's process opens it (`prepareUniverse`, the local models, a `TurnRunner` that gives every step of a form a turn of
// its own, its places from `maps/` and never written), the 60 Hz timer of src/session/host.ts with its catch-up and `stalled`, the master `me`
// on a thin client whose frames go on through the silences (as the browser's do: the steps of a silence come in a burst, through a
// `MessageChannel` as the channel of the world's process brings them, after the timer). The wanderer walks the centre on a route found on the
// server's world, stops `--fermo` seconds (default 8) every 30, then walks on. Printed: every turn of a form over 100 ms (model, seed, ms,
// whether its key was already run), every silence, every tick over 200 ms with what took it, every correction and every move of the
// wanderer while the player stands still. `--forme` makes the forms as the server does from T658 (ADR-0340): in a process of forms of their
// own (this same script, started again), written in that folder and read from there; a second run finds them. Without it, as before T658.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync, fork } from 'node:child_process';
import { MessageChannel } from 'node:worker_threads';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { FormCache, formKey, InlineRunner, type FormRequest, type FormResult, type FormRunner } from '../../src/kernel/forms';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';
import type { Steps } from '../../src/kernel/steps';
import { Slices, TurnRunner } from '../../src/session/host';
import { SessionServer } from '../../src/session/server';
import { SessionClient } from '../../src/session/client';
import { ThinClient } from '../../src/session/thin';
import type { ClientLink, ServerLink } from '../../src/session/protocol';
import { readMade, RemoteForms, serveForms, type FormAnswer, type FormMade } from '../../src/session/formsProcess';
import { diskForms } from '../../src/session/formsDisk';

const argv = process.argv.filter((a) => a !== '--');
const flag = (name: string) => {
  const i = argv.indexOf(name);
  if (i < 0) return undefined;
  const v = argv[i + 1];
  argv.splice(i, 2);
  return v;
};
const formsDir = flag('--forme');
const making = flag('--processo-forme');
// Started again as the process of forms: it makes what it is asked, in the folder, and says so.
if (making) {
  const answer = serveForms((m) => process.send!({ t: 'made', ...m }), diskForms(path.resolve(making)));
  process.on('message', (m: { t: string; id: number; q: FormRequest }) => m?.t === 'make' && answer({ id: m.id, q: m.q }));
  process.on('disconnect', () => process.exit(0));
  process.send!({ t: 'forms-ready' });
  await new Promise(() => undefined);
}
const pauseS = Number(flag('--fermo') ?? 8);
const dir = path.resolve(argv[2]);
const SECONDS = Number(argv[3] ?? 90);
const DT = 1 / 60;
const CATCH_UP = 5;
const T0 = performance.now();
const at = () => ((performance.now() - T0) / 1000).toFixed(1).padStart(6);
const say = (s: string) => console.log(`${at()} ${s}`);

// The universe's tracked files, as the store gives them to the world.
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
const raw: Record<string, string> = {};
for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) raw[p] = await fs.readFile(path.join(dir, p), 'utf8');
const up = prepareUniverse(raw, bundledFiles);
const store: ChunkStore = {
  async load(key) {
    const t = await fs.readFile(path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`), 'utf8').catch(() => undefined);
    return t ? (JSON.parse(t) as ChunkRecord) : undefined;
  },
  async save() {},
  async clear() {},
};

/** Every step of every form timed, with its model, its seed and whether its key had already run in this process. */
const seen = new Map<string, number>();
const formLog: Array<{ model: string; seed: number; ms: number; again: number }> = [];
class Spy implements FormRunner {
  constructor(private inner: InlineRunner) {}
  run(q: FormRequest): Promise<FormResult> {
    return this.inner.run(q);
  }
  steps(q: FormRequest): Steps<FormResult> {
    const it = this.inner.steps(q);
    const key = formKey(q);
    const again = seen.get(key) ?? 0;
    seen.set(key, again + 1);
    let total = 0;
    let longest = 0;
    const model = q.model ?? '?';
    const wrap: Steps<FormResult> = {
      next(w?: number) {
        const t0 = performance.now();
        const r = it.next(w as number);
        const ms = performance.now() - t0;
        total += ms;
        longest = Math.max(longest, ms);
        if (ms >= 100) say(`  forma ${model} seme ${q.seed}: passo ${Math.round(ms)} ms${again ? ` (chiave già vista ${again} volte)` : ''}`);
        if (r.done) formLog.push({ model, seed: Number(q.seed), ms: total, again });
        return r;
      },
      return: (v) => it.return(v),
      throw: (e) => it.throw(e),
      [Symbol.iterator]() {
        return this;
      },
    } as Steps<FormResult>;
    return wrap;
  }
}

const cache = new FormCache();
const slices = new Slices();
const turns = new TurnRunner(new Spy(new InlineRunner(cache)), slices);
/** The forms as from T658: asked of a process of forms, read from the folder; each one's wait said. */
function remote(folder: string): RemoteForms {
  const disk = diskForms(folder);
  const child = fork(path.resolve('node_modules/vite-node/dist/cli.mjs'), [path.resolve('lab/scripts/fermi-mondo.ts'), '--', '--processo-forme', folder], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
  const answers: Array<(m: FormAnswer) => void> = [];
  const asked = new Map<number, { model: string; at: number }>();
  let ready = false;
  const early: Array<{ t: 'make'; id: number; q: FormRequest }> = [];
  child.on('message', (m: { t: string } & FormMade) => {
    if (m.t === 'forms-ready') {
      ready = true;
      early.splice(0).forEach((x) => child.send(x));
      return;
    }
    if (m.t !== 'made') return;
    const t0 = performance.now();
    const result = readMade(m, disk);
    const read = performance.now() - t0;
    const a = asked.get(m.id);
    asked.delete(m.id);
    const waited = a ? performance.now() - a.at : 0;
    formLog.push({ model: a?.model ?? '?', seed: 0, ms: waited, again: m.file && waited < 50 ? 1 : 0 });
    if (read >= 20 || waited >= 1000) say(`  forma ${a?.model} dal processo delle forme: attesa ${(waited / 1000).toFixed(1)} s, letta in ${Math.round(read)} ms`);
    answers.forEach((f) => f(result ? { id: m.id, result } : { id: m.id, error: m.error ?? 'illeggibile' }));
  });
  return new RemoteForms(
    () => ({
      ask: (m) => {
        asked.set(m.id, { model: m.q.model ?? '?', at: performance.now() });
        const msg = { t: 'make' as const, id: m.id, q: m.q };
        if (ready) child.send(msg);
        else early.push(msg);
      },
      onAnswer: (fn) => void answers.push(fn),
      onStop: () => undefined,
    }),
    turns,
  );
}
const runner = formsDir ? remote(path.resolve(formsDir)) : turns;
const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), forms: runner, chunks: store, past: [] });
await runner.idle();
say(`avvio: ${formLog.length} forme, ${Math.round(formLog.reduce((s, f) => s + f.ms, 0))} ms di programmi`);
const bootForms = formLog.length;

// Every tick over 200 ms says what took it: the kernel's own phases, timed on this kernel only.
const phases: Record<string, number> = {};
const timed = (obj: any, name: string, label = name) => {
  const fn = obj[name];
  if (typeof fn !== 'function') return;
  obj[name] = function (this: unknown, ...a: unknown[]) {
    const t0 = performance.now();
    try {
      return fn.apply(this, a);
    } finally {
      phases[label] = (phases[label] ?? 0) + performance.now() - t0;
    }
  };
};
const K = k as any;
for (const m of ['updateChunks', 'syncFitted', 'waterTick', 'pumpDevelopment', 'vehicleTick', 'wreckTick', 'driftTick', 'rebuildSolids', 'syncRunes', 'runRunes', 'carryTick', 'keepGods', 'sanitize', 'settleHeights', 'updateZone', 'councilStock', 'placeCampus', 'paceTick', 'saveState'])
  timed(K, m);
timed(K.npc, 'tick', 'npc.tick');
timed(K.automata, 'tick', 'automata.tick');
timed(K.archive, 'tick', 'archive.tick');
timed(K.sculpting, 'pump', 'sculpting.pump');
timed(K.composing, 'pump', 'composing.pump');
timed(K.furnishing, 'pump', 'furnishing.pump');
// The ways of the people (world.path): how many in a tick, and how long.
const routeStep = K.npc.routeStep;
K.npc.routeStep = function (...a: unknown[]) {
  const t0 = performance.now();
  try {
    return routeStep.apply(this, a);
  } finally {
    const ms = performance.now() - t0;
    phases['world.path'] = (phases['world.path'] ?? 0) + ms;
    phases['world.path (n)'] = (phases['world.path (n)'] ?? 0) + 1;
    if (ms >= 20) phases['world.path >20ms (n)'] = (phases['world.path >20ms (n)'] ?? 0) + 1;
  }
};
// A search of a way over 50 ms: how many tiles it tried (`free`), how many steps it tested anew, where from and where to.
let frees = 0;
let stepTests = 0;
const freeFn = K.free;
K.free = function (...a: unknown[]) {
  frees++;
  return freeFn.apply(this, a);
};
const routes = K.npc.places.routes;
const getWay = routes.get;
routes.get = function (from: [number, number], to: [number, number], now: number, find: () => unknown, body?: string) {
  let found = false;
  const [f0, s0] = [frees, stepTests];
  const t0 = performance.now();
  const r = getWay.call(this, from, to, now, () => ((found = true), find()), body);
  const ms = performance.now() - t0;
  if (found && ms >= 50) say(`  via di ${Math.round(ms)} ms da ${from} a ${to}: free ${frees - f0}, passi provati ${stepTests - s0}, ${Array.isArray(r) ? `${r.length} caselle` : 'nessuna'}`);
  return r;
};
const stepWay = routes.step;
routes.step = function (c: number, r: number, nc: number, nr: number, body: string, now: number, test: () => boolean) {
  return stepWay.call(this, c, r, nc, nr, body, now, () => (stepTests++, test()));
};
// The modules: each call by its module and function.
const runModule = K.runModule;
K.runModule = function (id: string, fn: string, ...a: unknown[]) {
  const t0 = performance.now();
  try {
    return runModule.call(this, id, fn, ...a);
  } finally {
    const l = `lua ${id}.${fn}`;
    phases[l] = (phases[l] ?? 0) + performance.now() - t0;
  }
};

// The server and the master's thin client, the client's messages through a MessageChannel (delivered in the poll phase, after the timers).
const server = new SessionServer(k);
const toServer = new MessageChannel();
const sEnd: { fns: Array<(m: any) => void>; closes: Array<() => void> } = { fns: [], closes: [] };
const cEnd: { fns: Array<(m: any) => void>; closes: Array<() => void> } = { fns: [], closes: [] };
toServer.port2.on('message', (m) => sEnd.fns.forEach((f) => f(m)));
const serverLink: ServerLink = {
  send: (m) => {
    const wire = JSON.parse(JSON.stringify(m));
    cEnd.fns.forEach((f) => f(wire));
  },
  onMessage: (fn) => void sEnd.fns.push(fn),
  onClose: (fn) => void sEnd.closes.push(fn),
  close: () => undefined,
};
const clientLink: ClientLink = {
  send: (m) => toServer.port1.postMessage(JSON.parse(JSON.stringify(m))),
  onMessage: (fn) => void cEnd.fns.push(fn),
  onClose: (fn) => void cEnd.closes.push(fn),
  close: () => undefined,
};
server.connect(serverLink);
const session = new SessionClient(clientLink, { id: 'me' });
await session.ready;
say(`dentro come ${session.id} a ${session.me?.x.toFixed(1)},${session.me?.y.toFixed(1)}${session.refused ? `, rifiutato: ${session.refused}` : ''}`);
// The mirror runs no program (the browser's workers do, on other cores): it blocks by radius, as the browser's before its forms come.
const never: FormRunner = { run: () => new Promise<FormResult>(() => undefined) };
const mirror = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true, forms: never });
const thin = new ThinClient(mirror, session);

// What the client hears: corrections and the server putting the wanderer elsewhere, with where it was here.
let standing = false;
/** A correction came: the route goes through what the server has and the walker did not see (a form arrived), so a new one. */
let replan = false;
let lastHeard = { corrections: 0, carried: 0, still: 0, stillMax: 0 };
const onMsg = session.onMessage!;
session.onMessage = (m) => {
  const before = mirror.wandererCarpet();
  onMsg(m);
  const after = mirror.wandererCarpet();
  const d = Math.hypot(after.x - before.x, after.y - before.y);
  if (d < 1e-3) return;
  if (m.t === 'correction') {
    lastHeard.corrections++;
    replan = true;
  }
  else lastHeard.carried++;
  if (standing) {
    lastHeard.still++;
    lastHeard.stillMax = Math.max(lastHeard.stillMax, d);
  }
  say(`  client: ${m.t === 'correction' ? `correzione (passo ${m.seq})` : 'aggiornamento'} lo sposta di ${d.toFixed(2)} da ${before.x.toFixed(1)},${before.y.toFixed(1)} a ${after.x.toFixed(1)},${after.y.toFixed(1)}${standing ? ' MENTRE È FERMO' : ''}`);
};

// A route on the server's world: from where the master stands, breadth first on 1/4 of a tile with the floor carried, to the farthest cells.
function route(from: { x: number; y: number }, avoid: Set<string>): Array<{ x: number; y: number }> {
  const S = 4;
  const r = 0.3;
  const key = (i: number, j: number) => `${i},${j}`;
  const i0 = Math.round(from.x * S), j0 = Math.round(from.y * S);
  const z0 = k.as('me', () => k.wandererPos().z);
  const prev = new Map<string, string | undefined>([[key(i0, j0), undefined as string | undefined]]);
  const zs = new Map<string, number>([[key(i0, j0), z0 ?? 0]]);
  const queue: Array<[number, number]> = [[i0, j0]];
  let last = key(i0, j0);
  for (let h = 0; h < queue.length && queue.length < 20000; h++) {
    const [i, j] = queue[h]!;
    const z = zs.get(key(i, j))!;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const ni = i + di, nj = j + dj, nk = key(ni, nj);
      if (prev.has(nk) || Math.hypot(ni / S, nj / S) > 40) continue;
      if (!k.as('me', () => k.bodyFree(ni / S, nj / S, r, z))) continue;
      const nz = k.as('me', () => k.floorAt(ni / S, nj / S, z));
      if (Math.abs(nz - z) > 0.5) continue;
      prev.set(nk, key(i, j));
      zs.set(nk, nz);
      queue.push([ni, nj]);
      if (!avoid.has(`${Math.floor(ni / S / 6)},${Math.floor(nj / S / 6)}`)) last = nk;
    }
  }
  const out: Array<{ x: number; y: number }> = [];
  for (let c: string | undefined = last; c; c = prev.get(c)) {
    const [i, j] = c.split(',').map(Number);
    out.push({ x: i! / S, y: j! / S });
  }
  return out.reverse();
}

// The world's timer, as src/session/host.ts runs it.
let last = performance.now();
let owed = 0;
let stalls = 0;
const stallList: number[] = [];
const ticks: number[] = [];
/** What the ticks took, all of them together. */
const total: Record<string, number> = {};
const timer = setInterval(() => {
  const now = performance.now();
  if (now - last >= 1000) {
    const top = slices.take();
    stalls++;
    stallList.push((now - last) / 1000);
    say(`FERMO ${((now - last) / 1000).toFixed(1)} s${top && top.ms >= 100 ? `: ${top.what}, ${(top.ms / 1000).toFixed(1)} s` : ''}`);
  }
  const due = owed + (now - last) / 1000;
  owed = Math.min(due, CATCH_UP * DT);
  last = now;
  if (due > owed) server.stalled(due - owed);
  while (owed >= DT) {
    owed -= DT;
    for (const p of Object.keys(phases)) delete phases[p];
    const t0 = performance.now();
    server.tick(DT);
    const ms = performance.now() - t0;
    ticks.push(ms);
    for (const [p, v] of Object.entries(phases)) total[p] = (total[p] ?? 0) + v;
    slices.note('un tick del mondo', ms);
    if (ms >= 200) {
      const top = Object.entries(phases).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([p, v]) => `${p} ${Math.round(v)}`).join(', ');
      say(`TICK ${Math.round(ms)} ms: ${top}`);
    }
  }
}, 1000 * DT);

// The player: walks the route at 90 % of the pace, frame by frame of 1/60 s, also the frames of a silence (the browser does not stop).
let path_: Array<{ x: number; y: number }> = [];
let leg = 0;
let clientLast = performance.now();
const visited = new Set<string>();
let walkedFor = 0;
let pauseUntil = 0;
/** No route found: the next try not before this (a search is up to a second of this thread). */
let routeWait = 0;
const clientTimer = setInterval(() => {
  const now = performance.now();
  let frames = Math.min(Math.round((now - clientLast) / (1000 * DT)), 60 * 60);
  clientLast = now;
  while (frames-- > 0) {
    const t = (performance.now() - T0) / 1000;
    if (t < pauseUntil) {
      standing = true;
      thin.frame(DT);
      continue;
    }
    if (standing) {
      standing = false;
      say(`  il giocatore riparte (fermo: ${lastHeard.still} spostamenti, il più lungo ${lastHeard.stillMax.toFixed(2)})`);
    }
    if (replan) {
      replan = false;
      leg = path_.length;
    }
    const here = mirror.wandererCarpet();
    visited.add(`${Math.floor(here.x / 6)},${Math.floor(here.y / 6)}`);
    if (leg >= path_.length) {
      if (t < routeWait) {
        thin.frame(DT);
        continue;
      }
      const r0 = performance.now();
      path_ = route(k.wandererAt('me')!, visited);
      // At most two searches a second: one is up to a few hundred milliseconds of this thread.
      routeWait = t + 0.5;
      // The harness's own work, in the same thread as the world: said, so that a silence it makes is not taken for the world's.
      if (performance.now() - r0 >= 100) say(`  (percorso dell'harness: ${Math.round(performance.now() - r0)} ms)`);
      leg = 0;
      if (path_.length < 2) {
        routeWait = t + 2;
        thin.frame(DT);
        continue;
      }
    }
    const to = path_[leg]!;
    const v = k.paceOf('me') * 0.9 * DT;
    const d = Math.hypot(to.x - here.x, to.y - here.y);
    // Put back far from the route: a new one from where the server has them.
    if (d > 3) {
      leg = path_.length;
      thin.frame(DT);
      continue;
    }
    const f = d <= v ? 1 : v / d;
    const nx = here.x + (to.x - here.x) * f, ny = here.y + (to.y - here.y) * f;
    if (d <= v) leg++;
    const c = mirror.carpet(), p = mirror.wandererPos();
    if (c && p) Object.assign(c, { ox: nx - p.x, oy: ny - p.y });
    thin.frame(DT);
    walkedFor += DT;
    if (walkedFor >= 30) {
      walkedFor = 0;
      pauseUntil = t + pauseS;
      lastHeard = { ...lastHeard, still: 0, stillMax: 0 };
      say(`  il giocatore si ferma a ${nx.toFixed(1)},${ny.toFixed(1)} per ${pauseS} s`);
    }
  }
}, 1000 * DT);

await new Promise((r) => setTimeout(r, SECONDS * 1000));
clearInterval(timer);
clearInterval(clientTimer);
const sorted = [...ticks].sort((a, b) => a - b);
const pct = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]!.toFixed(1);
const after = formLog.slice(bootForms);
const byModel = new Map<string, { n: number; ms: number; again: number }>();
for (const f of after) {
  const m = f.model.replace(/~.*$/, '~…');
  const e = byModel.get(m) ?? { n: 0, ms: 0, again: 0 };
  e.n++;
  e.ms += f.ms;
  if (f.again) e.again++;
  byModel.set(m, e);
}
console.log(`\n=== ${path.basename(dir)}: ${SECONDS} s, fermi ${stalls} (${stallList.map((s) => s.toFixed(1)).join(' ')}), ticks ${ticks.length} (mediana ${pct(0.5)} ms, 95° ${pct(0.95)}, max ${pct(1)})`);
console.log(`forme dopo l'avvio: ${after.length}, ${Math.round(after.reduce((s, f) => s + f.ms, 0))} ms; già viste: ${after.filter((f) => f.again).length}`);
for (const [m, e] of [...byModel].sort((a, b) => b[1].ms - a[1].ms).slice(0, 15)) console.log(`  ${m}: ${e.n} × ${Math.round(e.ms / e.n)} ms (già viste ${e.again})`);
console.log(`il tick medio: ${Object.entries(total).filter(([p]) => !p.includes('(n)')).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([p, v]) => `${p} ${(v / ticks.length).toFixed(2)}`).join(', ')} ms; vie per tick ${((total['world.path (n)'] ?? 0) / ticks.length).toFixed(2)}`);
console.log(`client: correzioni ${lastHeard.corrections}, spostamenti dagli aggiornamenti ${lastHeard.carried}, correzioni contate dal client ${session.corrections}`);
process.exit(0);
