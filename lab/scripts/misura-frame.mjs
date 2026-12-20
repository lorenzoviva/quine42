// Where a frame's time goes (T331, docs/design/gpu.md): the kernel's tick divided into its parts (Lua systems, society, water, places,
// solids…), the drawing divided into its parts (places built, entities, corona, lights, the bloom pass that submits the draw calls),
// the GPU's time (EXT_disjoint_timer_query_webgl2, when the browser gives it), draw calls and triangles, and the workers: how many
// programs they ran, how long each took, how much of the window they were busy. In headless Chrome on the real GPU (a tab of Claude in
// Chrome runs at about 1 Hz: `docs/architettura-dettagli.md#convalida-browser`). With a preview already serving the build:
//
//   node lab/scripts/misura-frame.mjs <port> [--secondi 8] [--chrome <chrome.exe>] [--json out.json] [--modello <file.xml> --scatola 400,400,160] [--universo <nome> --punto x,y]
//   node lab/scripts/misura-frame.mjs <port> --blocco <file.xml> [--vpt 10] [--luogo 20,24] [--json out.json]
//
// `--modello` (T356): after the cold load, the program of that file is put in the library at that box (as a structure at 20 voxels a tile,
// straight into the repository: the validator's quality checks are not the question here) and worn by an entity beside the wanderer; the
// frame is measured while the worker makes it and once it is drawn, from inside it.
//
// `--blocco` (T404, ADR-0208): after the cold load, the program of that file enters the library as a Gargantuan structure at its own box
// and at `--vpt` voxels a tile (the author's fort: 10, a block of 3 × 3 places; 20, the block of 2 × 2 of T370), the Cartographer of the
// offline models asks for it at `--luogo`, the block is taken, the wanderer goes three tiles south of its lot: how long until every place
// of the block is planned and the form is ready, the JS heap and the buffers (the meshes) before and after a garbage collection, the places
// loaded, the frames there.
// Only that: the other phases are not run.
//
// `--viaggio <universo>` (T449, ADR-0236): a universe of the void with planets (`nature.planets`); after the cold load the levels of detail
// of the planet 1 are precomputed with no cache (how long, how many cells), the wanderer takes the controls of the capsule at the start's
// landing and travels to the planet: the frames of the whole voyage, the JS heap and the buffers, what the levels hold on the GPU, then the
// frames on the planet's ground. Only that, as `--blocco`. `--rotte 1,3` (T684): the voyages in a row (to the first band, then from there to
// the next), each with its longest frame and longest time without one, its long tasks and worst frames counted from the jump, how much of it
// showed the globe and kept the wanderer aboard, then its landing until the places are made; `--foto <cartella>` a screenshot three quarters
// down and one at the arrival, `--profilo <file>` the V8 profile of the first voyage.
//
// `--terreno` (T459, docs/design/terreno-3d.md): the ways of the ground of lab/terreno-3d/ (bundled from `pagina.ts` with esbuild and
// evaluated in the page). After the cold load the wanderer goes to the place with the most relief near the start; the frames there with
// the ground of today, then with the loaded places in each way (columns with the true relief and the strata, voxels at 2 and at 4 a tile:
// how long each place took to make, the triangles, the buffers, the JS heap before and after), then today's ground with the automata
// on (the water as virtual pipes every tick, the wind at 10 Hz, the water's surface following them). Only that, as `--blocco`.
//
// `--sottobosco [--foto <cartella>]` (T509, docs/design/terreno-ricco.md): the undergrowth of lab/terreno-ricco/ (`pagina.ts`, its cover
// programs as text) as instances on the loaded places at the start: the frames with the ground of today, then one InstancedMesh per form
// and place, one per form for the window, one mesh baked per place, at 1, 2 and 4 instances a tile, with and without shadows, the ink of
// a thing or of the ground; with `--foto` the screenshots (far and near). Only that, as `--blocco`.
// `--sottobosco --gioco [--foto <cartella>]` (T545, ADR-0269): the game's own cover (the seed's terrains say it, `CoverLayer` draws it),
// not the lab's: at the start with the camera at its farthest, the frames with the layer hidden and shown, at the same hour, in the same
// session; the instances, forms and triangles the layer draws, how long it took to make; with `--foto` before and after, far and near.
// Then the opening with the world on: the instance nearest the wanderer made a thing of the world (`uncover`: the layer draws one less, the
// thing stands where it stood with its look), and the meadow made denser with a commit (`setCover`, four tufts a tile and more): the frame
// with it and, past the cap, how many the layer leaves to the farther places.
//
// `--vento [--universo <nome>] [--tetti 1000,2000,4000,8000] [--foto <cartella>]` (T551, ADR-0294): what the wind carries. Where the
// universe has no wind one is declared (a commit of the throwaway checkout); at the start with the camera at its farthest: the frames with the
// particles hidden, as the terrains around shed them, then filled to each cap; then `DRIFT.moving` tumbleweeds rolled around the wanderer.
//
// `--acqua [--universo <nome>] [--foto <cartella>]` (T483, ADR-0328): the world's water as an automaton (the first `flow`, at two cells a tile
// side). Beside the water nearest the start, the camera at its farthest: the frames with `water.ts` (no automaton), then with the water
// declared (a commit of the throwaway checkout) at rest (its blocks asleep), then while a rain on the land beside it runs down into it, then
// while a channel dug from it fills (only beside water above the sea: the land never goes below it), then with every block of the field awake
// at every step (the full case of D3, the load the budget counts). `kernel: automi` is the automata's tick. Beside the water nearest the start
// that is above the sea, else the nearest.
//
// `--onde [--universo <nome>] [--foto <cartella>]` (T485, ADR-0329): the water's ripples on the GPU. Beside the water nearest the start, the
// camera at its farthest: the frames with the field off, on at rest, on with every stir it reads each frame, and the same with the world's
// water as an automaton and a current in it.
//
// `--strade <universo> [--foto <cartella>]` (T509): roads, sidewalks and rails of a universe of `universes/` near its start, as drawn
// today and with the curb and the aligned rails of lab/terreno-ricco/strade.ts (photos only).
//
// `--mesh [--universo <nome>] [--foto <cartella>] [--zoom 15,6]` (T523, ADR-0287): the start of a universe (the seed's without a name)
// with the meshes of before the faces were fused (`?nonfuse`) and then fused, a cold load each in the same browser: the meshes of the scene
// by kind (the ground, the terrains' models, the cover, the things, the corona: objects, instances, triangles, vertices, geometries and
// their bytes), the buffers on the GPU, the frames; with `--foto` the world stopped at the same hour photographed at each distance, before,
// after and the pixels that differ (in red). Only that, as `--blocco`.
//
// The meshes of the places (T486): their worker's jobs are counted apart ('terreno', from a copy sent to the arrays back), and each part of
// the drawing says its worst frames too (p99, the worst, how many over 4 ms), where a place's mesh made on the page's thread shows.
//
// Nothing of the game changes: the probe wraps requestAnimationFrame, WebGL and Worker before the page, and the kernel's and the
// renderer's methods from the console (`window.quine`, `window.view`), as an instance property over the prototype's. The wanderer's
// saved position is removed from `universes/` before the load (T214): run it against a preview of a throwaway checkout.
// Phases: the cold load (no form cache: a profile of its own), a full place, the corona, an arrival three places away.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { WebSocket } from 'ws';

const argv = process.argv.slice(2);
const opt = (k, d) => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : d);
const port = argv[0] && !argv[0].startsWith('--') ? argv[0] : '4173';
const seconds = Number(opt('secondi', 8));
const chrome = opt('chrome', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe');
const out = opt('json');
// `--foto <cartella>` with `--viaggio` (T684): a screenshot of each arrival.
const shots = opt('viaggio') ? opt('foto') : undefined;
const debugPort = 9300 + Math.floor(Math.random() * 500);
const profile = path.resolve('.pipeline/misura/chrome-frame');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Before the page: frames, GPU time per frame, draw calls and triangles, workers and long tasks. */
const PROBE = `(() => {
  const m = (window.__misura = { frames: [], gl: null, timer: null, pending: [], gpu: [], calls: 0, tris: 0, jobs: [], long: [], open: new Map(), on: true });
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    const ctx = getContext.call(this, kind, ...rest);
    if (kind === 'webgl2' && ctx && (!m.gl || this.width >= m.gl.canvas.width)) {
      m.gl = ctx;
      m.timer = ctx.getExtension('EXT_disjoint_timer_query_webgl2');
    }
    return ctx;
  };
  const P = WebGL2RenderingContext.prototype;
  const tri = (mode, n, inst = 1) => { m.calls++; if (mode === 4) m.tris += (n / 3) * inst; };
  // The buffers on the GPU (T523): the bytes of every bufferData of the game's context, by buffer, until it is deleted (no textures).
  m.buffers = new Map();
  const bound = {};
  const bindBuffer = P.bindBuffer, bufferData = P.bufferData, deleteBuffer = P.deleteBuffer;
  P.bindBuffer = function (t, b) { if (this === m.gl) bound[t] = b; return bindBuffer.call(this, t, b); };
  P.bufferData = function (t, d, ...rest) { if (this === m.gl && bound[t]) m.buffers.set(bound[t], typeof d === 'number' ? d : (d?.byteLength ?? 0)); return bufferData.call(this, t, d, ...rest); };
  P.deleteBuffer = function (b) { if (this === m.gl) m.buffers.delete(b); return deleteBuffer.call(this, b); };
  m.bufferBytes = () => { let n = 0; for (const v of m.buffers.values()) n += v; return n; };
  for (const [name, count, inst] of [['drawElements', 1, -1], ['drawArrays', 2, -1], ['drawElementsInstanced', 1, 4], ['drawArraysInstanced', 2, 3]]) {
    const f = P[name];
    P[name] = function (...a) { if (this === m.gl) tri(a[0], a[count], inst < 0 ? 1 : a[inst]); return f.apply(this, a); };
  }
  // The GPU's time of a frame: a query around it, read when it is ready (a few frames later).
  const readGpu = () => {
    const g = m.gl, t = m.timer;
    if (!g || !t) return;
    const disjoint = g.getParameter(t.GPU_DISJOINT_EXT);
    while (m.pending.length) {
      const q = m.pending[0];
      if (!g.getQueryParameter(q.query, g.QUERY_RESULT_AVAILABLE)) break;
      m.pending.shift();
      const ns = g.getQueryParameter(q.query, g.QUERY_RESULT);
      if (!disjoint && m.on) m.gpu.push({ frame: q.frame, ms: ns / 1e6 });
      g.deleteQuery(q.query);
    }
  };
  const raf = window.requestAnimationFrame.bind(window);
  let frame = 0;
  window.requestAnimationFrame = (cb) => raf((now) => {
    const g = m.gl, t = m.timer;
    readGpu();
    let query = null;
    if (g && t && m.pending.length < 8) { query = g.createQuery(); g.beginQuery(t.TIME_ELAPSED_EXT, query); }
    const t0 = performance.now();
    m.calls = 0; m.tris = 0;
    m.cur = { tick: 0, ticks: 0, render: 0, parts: {} };
    cb(now);
    const js = performance.now() - t0;
    if (query) { g.endQuery(t.TIME_ELAPSED_EXT); m.pending.push({ query, frame }); }
    if (m.on) m.frames.push({ frame, at: t0, js, calls: m.calls, tris: m.tris, ...m.cur });
    frame++;
  });
  // The workers: when each message went and when its answer came.
  const W = window.Worker;
  let wid = 0;
  window.Worker = class extends W {
    constructor(url, opts) {
      super(url, opts);
      const me = ++wid;
      const src = String(url);
      this.addEventListener('message', (e) => {
        const id = e.data?.id;
        const key = me + ':' + (id ?? '?');
        const sent = m.open.get(key);
        m.open.delete(key);
        if (sent && m.on) m.jobs.push({ worker: me, src, kind: sent.kind, model: sent.model, sent: sent.at, back: performance.now(), ok: e.data?.ok !== false });
      });
      const post = this.postMessage.bind(this);
      this.postMessage = (msg, ...rest) => {
        const kind = msg?.req ? 'forma' : msg?.read ? 'lettura' : msg?.chunk ? 'terreno' : 'suono';
        m.open.set(me + ':' + (msg?.id ?? '?'), { at: performance.now(), kind, model: msg?.req?.model });
        return post(msg, ...rest);
      };
    }
  };
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (m.on) m.long.push({ at: e.startTime, ms: e.duration }); }).observe({ type: 'longtask', buffered: true });
  } catch {}
})();`;

/** After the kernel: its methods and the renderer's, timed with self time (what a part calls is counted in that part, not twice). */
const WRAP = `(() => {
  const m = window.__misura;
  const k = window.quine, v = window.view;
  const stack = [];
  const wrap = (obj, name, bucket, side) => {
    const f = obj && obj[name];
    if (typeof f !== 'function') return false;
    obj[name] = function (...a) {
      const top = { child: 0 };
      stack.push(top);
      const t0 = performance.now();
      try { return f.apply(this, a); } finally {
        const el = performance.now() - t0;
        stack.pop();
        if (stack.length) stack[stack.length - 1].child += el;
        const cur = m.cur;
        if (cur) {
          cur.parts[bucket] = (cur.parts[bucket] ?? 0) + el - top.child;
          if (side === 'tick') { cur.tick += el; cur.ticks++; }
          if (side === 'render') cur.render += el;
        }
      }
    };
    return true;
  };
  const got = {};
  got.tick = wrap(k, 'tick', 'kernel: resto del tick', 'tick');
  // A Lua system is a module's update run in the tick; the hooks and runes are other calls of the same function.
  got.lua = wrap(k, 'runModule', 'kernel: Lua (sistemi, hook)');
  got.npc = wrap(k.npc, 'tick', 'kernel: società (npc.tick)');
  got.water = wrap(k, 'waterTick', 'kernel: acqua');
  got.chunks = wrap(k, 'updateChunks', 'kernel: luoghi (updateChunks)');
  got.dev = wrap(k, 'pumpDevelopment', 'kernel: sviluppo dei luoghi');
  got.solids = wrap(k, 'rebuildSolids', 'kernel: solidi');
  got.runes = wrap(k, 'runRunes', 'kernel: rune');
  got.sync = wrap(k, 'syncRunes', 'kernel: syncRunes');
  got.heights = wrap(k, 'settleHeights', 'kernel: altezze');
  got.archive = wrap(k.archive, 'tick', 'kernel: studio (archive)');
  got.render = wrap(v, 'render', 'disegno: resto di render', 'render');
  got.syncChunks = wrap(v, 'syncChunks', 'disegno: luoghi (mesh del terreno)');
  got.entities = wrap(v.entities, 'update', 'disegno: entità');
  // What the wind carries (T551): the particles on the page, the things in the tick.
  got.windborne = wrap(v.windborne, 'update', 'disegno: ciò che il vento porta');
  // The water's ripples on the GPU (T485): the field's JS on the page (its inputs and the steps it submits).
  got.ripples = wrap(v.ripples, 'update', 'disegno: onde (campo sulla GPU)');
  got.drift = wrap(k, 'driftTick', 'kernel: deriva (ciò che il vento porta)');
  // The cellular automata (T482) and the current that carries who swims (T483).
  got.automata = wrap(k.automata, 'tick', 'kernel: automi');
  got.current = wrap(k, 'currentTick', 'kernel: corrente (chi nuota)');
  got.runesView = wrap(v.runes, 'update', 'disegno: rune');
  got.wanderer = wrap(v.wanderer, 'update', 'disegno: viandante');
  got.corona = wrap(v.corona, 'update', 'disegno: corona');
  got.lights = wrap(v.lights, 'update', 'disegno: luci');
  got.bloom = wrap(v.bloom, 'render', 'disegno: passate three.js (bloom.render)');
  got.ring = wrap(v, 'loadRing', 'disegno: carico dell anello');
  got.overlay = wrap(v, 'drawOverlay', 'disegno: testi 2D');
  return got;
})()`;

class Cdp {
  id = 0;
  waiting = new Map();
  constructor(ws) {
    this.ws = ws;
    ws.on('message', (raw) => {
      const msg = JSON.parse(raw);
      const done = this.waiting.get(msg.id);
      if (!done) return;
      this.waiting.delete(msg.id);
      if (msg.error) done.reject(new Error(msg.error.message));
      else done.resolve(msg.result);
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.waiting.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  }
}

async function json(url, method = 'GET') {
  for (let i = 0; ; i++) {
    try {
      return await (await fetch(url, { method })).json();
    } catch (e) {
      if (i > 60) throw e;
      await sleep(500);
    }
  }
}

const sorted = (xs) => [...xs].sort((a, b) => a - b);
const median = (xs) => sorted(xs)[Math.floor(xs.length / 2)] ?? 0;
const p95 = (xs) => sorted(xs)[Math.floor(xs.length * 0.95)] ?? 0;
const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const f1 = (n) => n.toFixed(2).padStart(7);

/** Starts collecting from now: what was gathered before goes. */
const RESET = `(() => { const m = window.__misura; m.frames.length = 0; m.gpu.length = 0; m.jobs.length = 0; m.long.length = 0; m.from = performance.now(); m.on = true; })()`;
const TAKE = `(() => { const m = window.__misura; return { frames: m.frames.slice(), gpu: m.gpu.slice(), jobs: m.jobs.slice(), long: m.long.slice(), from: m.from, to: performance.now(), open: m.open.size }; })()`;

/** The numbers of a window of time. */
function summary(label, d) {
  const span = d.to - d.from;
  const frames = d.frames;
  const tickFrames = frames.filter((f) => f.ticks > 0);
  const ticks = frames.reduce((a, f) => a + f.ticks, 0);
  const tickMs = frames.reduce((a, f) => a + f.tick, 0);
  const parts = {};
  for (const f of frames) for (const [k, v] of Object.entries(f.parts)) parts[k] = (parts[k] ?? 0) + v;
  const gpu = d.gpu.map((g) => g.ms);
  const forms = d.jobs.filter((j) => j.kind === 'forma');
  const busy = d.jobs.reduce((a, j) => a + (j.back - Math.max(j.sent, d.from)), 0);
  const workers = new Set(d.jobs.map((j) => j.worker)).size;
  const row = {
    label,
    seconds: span / 1000,
    fps: frames.length / (span / 1000),
    frameJs: { median: median(frames.map((f) => f.js)), p95: p95(frames.map((f) => f.js)), mean: mean(frames.map((f) => f.js)) },
    tickMs: ticks ? tickMs / ticks : 0,
    tickP95: p95(tickFrames.map((f) => f.tick / f.ticks)),
    ticksPerSecond: ticks / (span / 1000),
    renderMs: { median: median(frames.map((f) => f.render)), mean: mean(frames.map((f) => f.render)), p95: p95(frames.map((f) => f.render)) },
    otherMs: mean(frames.map((f) => f.js - f.tick - f.render)),
    gpuMs: gpu.length ? { median: median(gpu), mean: mean(gpu), p95: p95(gpu), n: gpu.length } : undefined,
    calls: median(frames.map((f) => f.calls)),
    triangles: median(frames.map((f) => f.tris)),
    // Per part: milliseconds per second of game (a 60 Hz kernel and the frames drawn in that second).
    parts: Object.fromEntries(Object.entries(parts).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, (v / span) * 1000])),
    perTick: Object.fromEntries(Object.entries(parts).filter(([k]) => k.startsWith('kernel')).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, ticks ? v / ticks : 0])),
    perFrame: Object.fromEntries(Object.entries(parts).filter(([k]) => k.startsWith('disegno')).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, frames.length ? v / frames.length : 0])),
    // The worst frames of each part of the drawing (T486): a place's mesh made on the page's thread is a frame of its own, the mean hides it.
    perFrameWorst: Object.fromEntries(Object.keys(parts).filter((k) => k.startsWith('disegno')).map((k) => {
      const xs = frames.map((f) => f.parts[k] ?? 0);
      return [k, { p99: sorted(xs)[Math.floor(xs.length * 0.99)] ?? 0, max: Math.max(0, ...xs), over4: xs.filter((x) => x > 4).length }];
    })),
    terrain: (() => { const t = d.jobs.filter((j) => j.kind === 'terreno').map((j) => j.back - j.sent); return { jobs: t.length, median: median(t), p95: p95(t), max: Math.max(0, ...t) }; })(),
    workers: { workers, jobs: d.jobs.length, forms: forms.length, formMs: { median: median(forms.map((j) => j.back - j.sent)), p95: p95(forms.map((j) => j.back - j.sent)), max: Math.max(0, ...forms.map((j) => j.back - j.sent)) }, busyShare: workers ? busy / (span * workers) : 0, stillOpen: d.open },
    long: { n: d.long.length, ms: d.long.reduce((a, l) => a + l.ms, 0), max: Math.max(0, ...d.long.map((l) => l.ms)) },
    // The longest the page went without a frame (T684): from the start of a frame to the start of the next, whatever held it.
    gapMax: frames.reduce((a, f, i) => (i ? Math.max(a, f.at - frames[i - 1].at) : a), 0),
    frameJsMax: Math.max(0, ...frames.map((f) => f.js)),
  };
  console.log(`\n## ${label} — ${row.seconds.toFixed(1)} s, ${row.fps.toFixed(0)} fps (senza vsync), ${row.ticksPerSecond.toFixed(0)} tick/s`);
  console.log(`frame JS   mediana ${f1(row.frameJs.median)} ms · media ${f1(row.frameJs.mean)} · p95 ${f1(row.frameJs.p95)}`);
  console.log(`  tick     ${f1(row.tickMs)} ms per tick (p95 ${row.tickP95.toFixed(2)})`);
  console.log(`  disegno  ${f1(row.renderMs.mean)} ms per frame (mediana ${row.renderMs.median.toFixed(2)}, p95 ${row.renderMs.p95.toFixed(2)})`);
  console.log(`  resto    ${f1(row.otherMs)} ms per frame (HUD, suono, input)`);
  console.log(`GPU        ${row.gpuMs ? `mediana ${f1(row.gpuMs.median)} ms · media ${f1(row.gpuMs.mean)} · p95 ${f1(row.gpuMs.p95)} (${row.gpuMs.n} frame)` : 'EXT_disjoint_timer_query_webgl2 non disponibile'}`);
  console.log(`draw call  ${row.calls} · triangoli ${Math.round(row.triangles / 1000)}k`);
  console.log(`per tick:`);
  for (const [k, v] of Object.entries(row.perTick)) console.log(`  ${f1(v)} ms  ${k}`);
  console.log(`per frame:`);
  for (const [k, v] of Object.entries(row.perFrame)) console.log(`  ${f1(v)} ms  ${k}${row.perFrameWorst[k]?.max > 1 ? ` (p99 ${row.perFrameWorst[k].p99.toFixed(2)}, il frame peggiore ${row.perFrameWorst[k].max.toFixed(2)}, ${row.perFrameWorst[k].over4} frame oltre 4 ms)` : ''}`);
  if (row.terrain.jobs) console.log(`terreno    ${row.terrain.jobs} mesh di luoghi nel worker del terreno · mediana ${row.terrain.median.toFixed(1)} ms, p95 ${row.terrain.p95.toFixed(1)}, max ${row.terrain.max.toFixed(1)} (dall'invio alla risposta)`);
  console.log(`worker     ${row.workers.workers} attivi · ${row.workers.jobs} lavori (${row.workers.forms} programmi) · un programma mediana ${row.workers.formMs.median.toFixed(0)} ms, p95 ${row.workers.formMs.p95.toFixed(0)}, max ${row.workers.formMs.max.toFixed(0)} · occupati ${(100 * row.workers.busyShare).toFixed(0)} % · in corso alla fine ${row.workers.stillOpen}`);
  const slow = forms.sort((a, b) => b.back - b.sent - (a.back - a.sent)).slice(0, 8);
  if (slow.length) console.log(`i più lenti: ${slow.map((j) => `${j.model ?? '?'} ${(j.back - j.sent).toFixed(0)} ms`).join(' · ')}`);
  row.slowest = slow.map((j) => ({ model: j.model, ms: j.back - j.sent }));
  console.log(`long task  ${row.long.n} · ${row.long.ms.toFixed(0)} ms in tutto · il più lungo ${row.long.max.toFixed(0)} ms · il frame più lungo ${row.frameJsMax.toFixed(0)} ms · senza frame al più ${row.gapMax.toFixed(0)} ms`);
  return row;
}

const SCENES = {
  'luogo pieno, tappeto fermo': `(() => { const k = window.quine; k.carpet().active = false; })()`,
  corona: `(() => { const k = window.quine; k.carpet().active = false; const d = k.corona.building('persone').door; Object.assign(k.wandererPos(), { x: d.x, y: d.y }); })()`,
};
// `--punto x,y` (T731): one scene more, the wanderer at that point of the world with the carpet still (a street with its spots).
const POINT = process.argv.includes('--punto') ? process.argv[process.argv.indexOf('--punto') + 1].split(',').map(Number) : undefined;
if (POINT?.length === 2 && POINT.every(Number.isFinite))
  SCENES[`al punto ${POINT.join(',')}, tappeto fermo`] = `(() => { const k = window.quine; const c = k.carpet(); c.active = false; Object.assign(k.wandererPos(), { x: 0, y: 0 }); Object.assign(c, { ox: ${POINT[0]}, oy: ${POINT[1]} }); })()`;
/**
 * Water that flows: in a planned place, the bed of a body of water dug deeper where it meets the land (`kernel.dig`, as a spade or a spell),
 * and the land beside it dug too: the water around runs into the hollow. Land is never dug below the sea, so the bed is what moves it.
 */
const WATER = `(() => {
  const k = window.quine; const S = k.config.chunkSize; const wet = (c) => k.palette[c]?.layer === 'liquid';
  for (const ch of k.chunks.values()) {
    if (ch.stage !== 'planned' || !ch.plan) continue;
    for (let t = 0; t < ch.tiles.length; t++) {
      if (!wet(ch.tiles[t])) continue;
      const x = t % S, y = Math.floor(t / S);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 1 || ny < 1 || nx >= S - 1 || ny >= S - 1 || wet(ch.tiles[ny * S + nx])) continue;
        let dug = 0;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (k.dig(ch.cx * S + x + a, ch.cy * S + y + b, -8)) dug++;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (k.dig(ch.cx * S + nx + a, ch.cy * S + ny + b, -8)) dug++;
        if (dug && k.water?.moving) return { place: ch.key, dug, moving: true };
      }
    }
  }
  return { dug: 0, moving: !!k.water?.moving };
})()`;
const ARRIVAL = `(() => { const k = window.quine; const c = k.carpet(); c.active = false; Object.assign(k.wandererPos(), { x: 0, y: 0 }); c.ox += 3 * k.config.chunkSize; c.oy += 1 * k.config.chunkSize; return [c.ox, c.oy]; })()`;

/**
 * The meshes of the scene by kind (T523): what is drawn and visible (before the frustum), its objects, instances, triangles, vertices
 * (counted once an instance), its geometries (how many fused: with the `voxel` attribute) and the bytes of their arrays (each geometry
 * once, the instances' matrices); and the buffers on the GPU (`bufferData` of the game's context, every buffer alive).
 */
const CENSUS = `(() => {
  const v = window.view, m = window.__misura;
  const scene = v.scene;
  const places = new Set([...v.chunks.values()].map((c) => c.group));
  const things = new Set([...v.entities.views.values()].map((e) => e.root));
  const cover = v.cover.group, corona = v.corona?.root, loader = v.loader?.group;
  const kindOf = (o) => {
    for (let p = o; p; p = p.parent) {
      if (places.has(p)) return o.isInstancedMesh ? 'modelli dei terreni' : 'terreno';
      if (p === cover) return 'copertura';
      if (p === corona) return 'corona';
      if (p === loader) return 'anello (precaricato)';
      if (things.has(p)) return 'entità (forme)';
    }
    return 'altro';
  };
  const kinds = {};
  const seen = new Set();
  scene.traverseVisible((o) => {
    if (!o.isMesh) return;
    const g = o.geometry, pos = g?.getAttribute?.('position');
    if (!pos) return;
    const r = (kinds[kindOf(o)] ??= { objects: 0, instances: 0, triangles: 0, vertices: 0, geometries: 0, fused: 0, bytes: 0 });
    const n = o.isInstancedMesh ? o.count : 1;
    const drawn = Math.min(g.index ? g.index.count : pos.count, g.drawRange.count);
    r.objects++;
    r.instances += n;
    r.triangles += (drawn / 3) * n;
    r.vertices += pos.count * n;
    if (o.isInstancedMesh) r.bytes += o.instanceMatrix.array.byteLength;
    if (seen.has(g)) return;
    seen.add(g);
    r.geometries++;
    if (g.getAttribute('voxel')) r.fused++;
    for (const a of Object.values(g.attributes)) r.bytes += a.array.byteLength;
    if (g.index) r.bytes += g.index.array.byteLength;
  });
  return { kinds, gpuBytes: m.bufferBytes(), gpuBuffers: m.buffers.size };
})()`;

/**
 * The world stopped for a photo (T523): the kernel does not tick (nobody moves, the hour stays), full day, the renderer's clock still
 * (the sway, the sea, the flicker), the world's wind off, what moves hidden, only the world's canvas on the page (no HUD, no labels).
 */
const FREEZE = `(async () => {
  const k = window.quine, v = window.view, m = window.__misura;
  // Who moves is not where they were in the other page: what has moved in a second and a half, or walks, or steers, is hidden.
  const where = () => new Map(k.ecs.query('pos').map((e) => { const p = k.ecs.get(e, 'pos'); return [e, p.x + ',' + p.y]; }));
  const before = where();
  await new Promise((r) => setTimeout(r, 1500));
  const after = where();
  k.tick = () => {};
  k.daylight = () => 1;
  // The world's wind is an automaton of the tick, not the same in two pages: the vegetation sways as without one, at a clock that stays.
  k.windView = () => undefined;
  const me = k.wanderer().id;
  const moving = new Set([...after.keys()].filter((e) => e !== me && (before.get(e) !== after.get(e) || ['goal', 'activity', 'vehicle'].some((c) => k.ecs.get(e, c) !== undefined))));
  const update = v.entities.update;
  v.entities.update = function (...a) {
    const r = update.apply(this, a);
    for (const id of moving) { const w = this.views.get(id); if (w) w.root.visible = false; }
    return r;
  };
  const render = v.render;
  v.render = function () { this.t = 1000; return render.call(this, 0); };
  document.body.style.visibility = 'hidden';
  m.gl.canvas.style.visibility = 'visible';
  return moving.size;
})()`;

/** Two photos (PNG in base64) compared pixel by pixel in the page: how many differ, by how much at most, and the picture of where (red). */
const DIFF = (a, b) => `(async () => {
  // Not with fetch: the page's CSP has no data: to connect to.
  const load = (b64) => createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/png' }));
  const [A, B] = await Promise.all([load(${JSON.stringify(a)}), load(${JSON.stringify(b)})]);
  const w = A.width, h = A.height;
  const c = new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(A, 0, 0);
  const da = g.getImageData(0, 0, w, h).data;
  g.drawImage(B, 0, 0);
  const db = g.getImageData(0, 0, w, h).data;
  const out = g.createImageData(w, h);
  let differ = 0, over8 = 0, over32 = 0, max = 0, sum = 0;
  for (let i = 0; i < da.length; i += 4) {
    const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
    if (d > 0) differ++;
    if (d > 8) over8++;
    if (d > 32) over32++;
    max = Math.max(max, d);
    sum += d;
    const grey = ((da[i] + da[i + 1] + da[i + 2]) / 3) * 0.35;
    out.data[i] = d > 0 ? Math.min(255, 96 + d * 6) : grey;
    out.data[i + 1] = d > 0 ? 0 : grey;
    out.data[i + 2] = d > 0 ? 0 : grey;
    out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const b64 = async (canvas) => {
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  // The places that differ most, each a square before, after and the difference side by side, six times larger.
  const R = 24, Z = 6, crops = [], taken = [];
  for (let n = 0; n < 6; n++) {
    let best = -1, at = -1;
    for (let i = 0; i < da.length; i += 4) {
      const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
      if (d <= 16 || d <= best) continue;
      const x = (i / 4) % w, y = Math.floor(i / 4 / w);
      if (taken.some(([tx, ty]) => Math.abs(tx - x) < 2 * R && Math.abs(ty - y) < 2 * R)) continue;
      best = d;
      at = i / 4;
    }
    if (at < 0) break;
    const x = at % w, y = Math.floor(at / w);
    taken.push([x, y]);
    const cc = new OffscreenCanvas(3 * 2 * R * Z + 2 * Z, 2 * R * Z), cg = cc.getContext('2d');
    cg.imageSmoothingEnabled = false;
    [A, B, c].forEach((img, k) => cg.drawImage(img, x - R, y - R, 2 * R, 2 * R, k * (2 * R * Z + Z), 0, 2 * R * Z, 2 * R * Z));
    crops.push({ x, y, d: best, png: await b64(cc) });
  }
  return { w, h, differ, over8, over32, max, mean: sum / (w * h), png: await b64(c), crops };
})()`;

/** Until what is on screen stops growing and the workers are idle: the models arrive from them. */
async function settle(page, most = 120) {
  let last = -1;
  let still = 0;
  for (let i = 0; i < most; i++) {
    await sleep(1000);
    const [now, open] = await page.eval('[Math.max(0, ...window.__misura.frames.slice(-10).map((f) => f.tris)), window.__misura.open.size]');
    still = Math.abs(now - last) <= now * 0.01 && open === 0 ? still + 1 : 0;
    last = now;
    if (i >= 10 && still >= 5) return i + 1;
  }
  return most;
}

fs.rmSync(profile, { recursive: true, force: true });
const universes = path.resolve('universes');
if (fs.existsSync(universes)) for (const name of fs.readdirSync(universes)) fs.rmSync(path.join(universes, name, 'world/players/me.json'), { force: true });
const browser = spawn(chrome, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--disable-gpu-vsync', '--disable-frame-rate-limit', '--enable-webgl-draft-extensions', '--force-device-scale-factor=1', '--window-size=1920,1080', `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const rows = [];
try {
  await json(`http://127.0.0.1:${debugPort}/json/version`);
  const target = await json(`http://127.0.0.1:${debugPort}/json/new?about:blank`, 'PUT');
  const ws = new WebSocket(target.webSocketDebuggerUrl, { perMessageDeflate: false });
  await new Promise((r, x) => (ws.once('open', r), ws.once('error', x)));
  const page = new Cdp(ws);
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: PROBE });
  const t0 = Date.now();
  const universe = opt('viaggio') ?? opt('strade') ?? opt('universo');
  // `--mesh` (T523): first the meshes of before (`?nonfuse`), then the fused ones, in the same browser.
  // `--varianti prima,prima` (or `dopo,dopo`): the same meshes twice, what two loads differ by without the faces fused (the control).
  const meshVariants = (opt('varianti') ?? 'prima,dopo').split(',').map((v) => v === 'dopo');
  const pageUrl = (fused = true) => `http://localhost:${port}/?skip&offline${universe ? `&universo=${universe}` : ''}${fused ? '' : '&nonfuse'}`;
  await page.send('Page.navigate', { url: pageUrl(argv.includes('--mesh') ? meshVariants[0] : true) });
  const KERNEL_READY = `(async () => { for (let i = 0; i < 240 && !(window.quine?.corona && window.view); i++) await new Promise((r) => setTimeout(r, 250)); if (!window.quine?.corona) throw new Error('niente kernel'); })()`;
  await page.eval(KERNEL_READY);
  const kernelAt = (Date.now() - t0) / 1000;
  const env = await page.eval(`(() => { const m = window.__misura, g = m.gl; const e = g.getExtension('WEBGL_debug_renderer_info'); return { gpu: e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?', size: [g.drawingBufferWidth, g.drawingBufferHeight], timer: !!m.timer, cores: navigator.hardwareConcurrency, ua: navigator.userAgent, webgpu: !!navigator.gpu }; })()`);
  const wrapped = await page.eval(WRAP);
  console.log(`# ${env.gpu} — ${env.size.join('×')} — ${env.cores} core logici — timer query ${env.timer ? 'sì' : 'no'} — navigator.gpu ${env.webgpu ? 'sì' : 'no'}`);
  console.log(`kernel pronto dopo ${kernelAt.toFixed(1)} s; metodi avvolti: ${Object.entries(wrapped).filter(([, v]) => !v).map(([k]) => k).join(', ') || 'tutti'} ${Object.values(wrapped).every(Boolean) ? '' : 'mancano'}`);
  // Before the kernel: what the workers did while the page loaded (frames are few, the loading screen).
  await page.eval('window.__misura.from = 0');
  rows.push({ ...summary(`avvio, fino al kernel pronto (${kernelAt.toFixed(1)} s)`, await page.eval(TAKE)), kernelAt });
  // The cold load: from the kernel ready until the workers are idle and the scene stops growing.
  await page.eval(RESET);
  const settled = await settle(page);
  rows.push({ ...summary(`caricamento a freddo (fino a ${settled} s dopo il kernel)`, await page.eval(TAKE)), settled, kernelAt });
  for (const [scene, go] of Object.entries(opt('blocco') || opt('viaggio') || opt('strade') || argv.includes('--terreno') || argv.includes('--sottobosco') || argv.includes('--mesh') || argv.includes('--vento') || argv.includes('--acqua') || argv.includes('--onde') ? {} : SCENES)) {
    await page.eval(go);
    await settle(page, 60);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    rows.push(summary(scene, await page.eval(TAKE)));
  }
  // A model of a given box beside the wanderer (T356): the frames while the worker makes it, then from inside it once drawn.
  const modelFile = opt('modello');
  if (modelFile) {
    const box = (opt('scatola') ?? '400,400,160').split(',').map(Number);
    // The box asked for, over the program's own if it says one (the author's fort, T370).
    const xml = fs.readFileSync(modelFile, 'utf8').replace(/(<sequence\b[^>]*?)\ssize="[^"]*"/, '$1').replace(/<sequence /, `<sequence size="${box.join(' ')}" `);
    await page.eval(RESET);
    const made = await page.eval(`(async () => {
      const k = window.quine; const xml = ${JSON.stringify(xml)};
      const index = JSON.parse(k.repo.working['models/index.json']);
      index['misura-modello'] = { class: 'structure', size: 'gargantuan', name: 'misura' };
      k.repo.write('models/misura-modello.xml', xml);
      k.repo.write('models/index.json', JSON.stringify(index, null, 1) + '\\n');
      k.applyFiles({ ...k.repo.working });
      const p = k.wandererPos(); const S = k.config.chunkSize; const x = p.x + ${box[0] / 40} + 2, y = p.y;
      const t0 = performance.now();
      k.ecs.spawn({ pos: { x, y }, glyph: { ch: '⌂', color: '#9a4632' }, body: { r: 0.5, solid: true }, form: { model: 'misura-modello', seed: 1, yaw: 0 }, structure: { concept: 'misura', class: 'structure', size: 'gargantuan' }, chunk: { key: Math.floor(x / S) + ',' + Math.floor(y / S) }, origin: { key: 'misura#s0' } });
      let f; for (let i = 0; i < 240; i++) { f = k.forms.get('misura-modello', 1); if (f && f.status !== 'pending') break; await new Promise((r) => setTimeout(r, 250)); }
      return { status: f && f.status, error: f && f.error, ms: Math.round(performance.now() - t0), x, y };
    })()`);
    console.log(`\nmodello ${modelFile} a ${box.join('×')}: ${made.status} in ${made.ms} ms${made.error ? ` (${made.error})` : ''}`);
    rows.push({ ...summary(`il modello di ${box.join('×')} che arriva dal worker (${(made.ms / 1000).toFixed(1)} s)`, await page.eval(TAKE)), made });
    // From inside it: the wanderer at its centre, the carpet still.
    await page.eval(`(() => { const k = window.quine; k.carpet().active = false; Object.assign(k.wandererPos(), { x: ${made.x} - 3, y: ${made.y} + 6 }); })()`);
    await settle(page, 60);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    rows.push(summary(`dentro il modello di ${box.join('×')}, disegnato`, await page.eval(TAKE)));
  }
  // A block of places (T404): the program at a density, the block it asks for, its places loaded together.
  const heapNow = async () => {
    await page.send('HeapProfiler.collectGarbage').catch(() => {});
    const m = await page.send('Performance.getMetrics');
    const get = (n) => m.metrics.find((x) => x.name === n)?.value ?? 0;
    const u = await page.send('Runtime.getHeapUsage').catch(() => ({}));
    return { heapMB: get('JSHeapUsedSize') / 2 ** 20, buffersMB: (u.backingStorageSize ?? NaN) / 2 ** 20 };
  };
  // A voyage to a planet (T449).
  if (opt('viaggio')) {
    await page.send('Performance.enable');
    const before = await heapNow();
    // The levels of the planet 1, with no cache (a profile of its own): in the pauses between frames, as in the game.
    const t1 = Date.now();
    // `--rotte 1,2` (T684): the voyages in a row, from the start's landing: to the first band, then from there to the next.
    const routes = (opt('rotte') ?? '1').split(',').map(Number).filter((n) => Number.isInteger(n) && n >= 0);
    const planetsOf = [...new Set(routes.filter((n) => n > 0))];
    const lod = await page.eval(`(async () => { const want = ${JSON.stringify(planetsOf)}; for (let i = 0; i < 1200; i++) { const s = window.view.planetStats(); if (want.every((b) => s?.ready?.[b] === 16)) return s; await new Promise((r) => setTimeout(r, 250)); } return window.view.planetStats(); })()`);
    console.log(`
livelli dei pianeti ${planetsOf.join(', ')}: ${planetsOf.map((b) => lod?.ready?.[b]).join(', ')} su 16 in ${((Date.now() - t1) / 1000).toFixed(1)} s (${lod?.sampled} celle campionate, ${lod?.ms} ms di lavoro nelle pause)`);
    // The globe's part of the frame (T684): the levels shown and their meshes made.
    await page.eval(`(() => { const m = window.__misura, v = window.view, p = v.planets; if (!p || p.__wrapped) return; p.__wrapped = true; const f = p.show; p.show = function (...a) { const t0 = performance.now(); try { return f.apply(this, a); } finally { const el = performance.now() - t0; if (m.cur) m.cur.parts['disegno: globo (livelli)'] = (m.cur.parts['disegno: globo (livelli)'] ?? 0) + el; } }; })()`);
    const aboard = await page.eval(`(async () => {
      const k = window.quine; k.carpet().active = false;
      const d = k.landingOf(0); const cp = k.carpet(); Object.assign(cp, { ox: Math.round(d.x), oy: Math.round(d.y) });
      let c; for (let i = 0; i < 120 && c === undefined; i++) { await new Promise((r) => setTimeout(r, 250)); c = k.ecs.query('vehicle').find((e) => { const p = k.ecs.get(e, 'pos'); return Math.hypot(p.x - d.x, p.y - d.y) < 1; }); }
      const p = k.wandererPos(); delete p.z; Object.assign(p, { x: d.x + Math.sin(d.heading) * 0.8 - cp.ox, y: d.y + Math.cos(d.heading) * 0.8 - cp.oy });
      await new Promise((r) => setTimeout(r, 1000));
      await k.perform(c, 'board'); await k.perform(c, 'helm');
      window.__c = c; return { c, aboard: k.aboard(), courses: k.actionsFor(c).filter((o) => o.id.startsWith('travel:')).length };
    })()`);
    if (aboard.aboard !== aboard.c || !aboard.courses) throw new Error(`niente capsula ai comandi: ${JSON.stringify(aboard)}`);
    await settle(page, 30);
    let went = { band: -1 };
    // `--profilo <file>` (T684): the V8 profile of the first voyage, to see what its long tasks are.
    const profileOut = opt('profilo');
    await page.eval(`(() => { const k = window.quine; window.__jumps = []; k.bus.on('vehicle:jumped', () => window.__jumps.push(performance.now())); k.bus.on('vehicle:arrived', () => window.__jumps.push(-performance.now())); })()`);
    for (const [n, to] of routes.entries()) {
      if (profileOut && n === 0) {
        await page.send('Profiler.enable');
        await page.send('Profiler.setSamplingInterval', { interval: 250 });
        await page.send('Profiler.start');
      }
      await page.eval('window.__jumps.length = 0');
      await page.eval(RESET);
      const going = page.eval(`(async () => { const k = window.quine, c = window.__c; const from = k.bandAt(k.wandererCarpet().x); const t0 = performance.now(); await k.perform(c, 'travel:${to}'); let most = 0, looks = 0, globe = 0, aboard = 0;
        for (let i = 0; i < 6000 && k.transitOf(c); i++) { most = Math.max(most, window.view.planetStats()?.bytes ?? 0); looks++; if (window.view.planets?.globe?.visible) globe++; if (k.aboard() === c) aboard++; await new Promise((r) => setTimeout(r, 100)); }
        return { from, ms: Math.round(performance.now() - t0), band: k.bandAt(k.wandererCarpet().x), levelsMB: most / 2 ** 20, globeShare: globe / Math.max(1, looks), aboardShare: aboard / Math.max(1, looks), zone: k.zone }; })()`);
      // The descent (T684): a screenshot at three quarters of the voyage, the globe of the destination under the vehicle.
      if (shots) {
        await sleep(12000);
        const shot = await page.send('Page.captureScreenshot', { format: 'png' });
        fs.mkdirSync(shots, { recursive: true });
        fs.writeFileSync(path.join(shots, `discesa-${n + 1}-fascia-${to}.png`), Buffer.from(shot.data, 'base64'));
      }
      went = await going;
      if (profileOut && n === 0) fs.writeFileSync(profileOut, JSON.stringify((await page.send('Profiler.stop')).profile));
      // When the long tasks were, from the jump halfway (the places of the destination come after it).
      const marks = await page.eval('window.__jumps.slice()');
      const taken = await page.eval(TAKE);
      const jumpAt = marks.find((m) => m > 0);
      const rel = (t) => (jumpAt === undefined ? '?' : `${t - jumpAt >= 0 ? '+' : ''}${((t - jumpAt) / 1000).toFixed(2)} s`);
      console.log(`viaggio ${n + 1}: i long task più lunghi dal salto: ${[...taken.long].sort((a, b) => b.ms - a.ms).slice(0, 6).map((l) => `${l.ms.toFixed(0)} ms a ${rel(l.at)}`).join(' · ')}`);
      console.log(`viaggio ${n + 1}: i frame più lunghi: ${[...taken.frames].sort((a, b) => b.js - a.js).slice(0, 4).map((f) => `${f.js.toFixed(0)} ms a ${rel(f.at)} (${Object.entries(f.parts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')})`).join(' · ')}`);
      console.log(`viaggio ${n + 1}: il globo visibile ${(100 * went.globeShare).toFixed(0)} % del viaggio, a bordo ${(100 * went.aboardShare).toFixed(0)} %, zona ${went.zone}`);
      rows.push({ ...summary(`viaggio ${n + 1}: dalla fascia ${went.from} alla ${to} (${(went.ms / 1000).toFixed(1)} s, i livelli fino a ${went.levelsMB.toFixed(1)} MB)`, await page.eval(TAKE)), went, lod });
      // The landing: until the places of the planet are made and the workers idle.
      await page.eval(RESET);
      const t2 = Date.now();
      const settledAt = await settle(page, 90);
      rows.push({ ...summary(`viaggio ${n + 1}: l'arrivo, fino ai luoghi fatti (${settledAt} s)`, await page.eval(TAKE)), settledAt, ms: Date.now() - t2 });
      if (shots) {
        const shot = await page.send('Page.captureScreenshot', { format: 'png' });
        fs.mkdirSync(shots, { recursive: true });
        fs.writeFileSync(path.join(shots, `arrivo-${n + 1}-fascia-${to}.png`), Buffer.from(shot.data, 'base64'));
      }
    }
    const after = { ...(await heapNow()), levels: await page.eval('window.view.planetStats()') };
    console.log(`memoria JS: prima ${before.heapMB.toFixed(0)} MB, buffer ${before.buffersMB.toFixed(0)} MB; dopo l'ultimo atterraggio ${after.heapMB.toFixed(0)} MB, buffer ${after.buffersMB.toFixed(0)} MB; livelli sulla GPU: ${after.levels?.meshes} mesh, ${Math.round((after.levels?.triangles ?? 0) / 1000)}k triangoli, ${((after.levels?.bytes ?? 0) / 2 ** 20).toFixed(1)} MB; luoghi caricati ${await page.eval('window.quine.chunks.size')}`);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    rows.push({ ...summary(`sul pianeta, atterrati`, await page.eval(TAKE)), before, after });
    await json(`http://127.0.0.1:${debugPort}/json/close/${target.id}`).catch(() => {});
    ws.close();
    if (out) fs.writeFileSync(out, JSON.stringify({ env, rows }, null, 2));
    process.exitCode = went.band === routes[routes.length - 1] ? 0 : 1;
  }
  const blockFile = opt('blocco');
  if (opt('viaggio')) {
    // Done above.
  } else if (argv.includes('--terreno')) {
    // The ways of the ground (T459): the prototype of lab/terreno-3d/ bundled for the page.
    const { build } = await import('esbuild');
    const bundle = await build({ entryPoints: ['lab/terreno-3d/pagina.ts'], bundle: true, format: 'iife', platform: 'browser', target: 'es2022', write: false, logLevel: 'error' });
    await page.eval(bundle.outputFiles[0].text + ';true');
    await page.send('Performance.enable');
    const heap = async () => {
      await page.send('HeapProfiler.collectGarbage').catch(() => {});
      const m = await page.send('Performance.getMetrics');
      const get = (n) => m.metrics.find((x) => x.name === n)?.value ?? 0;
      const u = await page.send('Runtime.getHeapUsage').catch(() => ({}));
      return { heapMB: get('JSHeapUsedSize') / 2 ** 20, buffersMB: (u.backingStorageSize ?? NaN) / 2 ** 20 };
    };
    // Where the relief is: the place with the most of it near the start; the wanderer there, the carpet still.
    const place = await page.eval('window.__t459.where(12)');
    await page.eval(`(() => { const k = window.quine, S = k.config.chunkSize, c = k.carpet(); c.active = false; Object.assign(k.wandererPos(), { x: 0, y: 0 }); c.ox = ${place.cx} * S + S / 2; c.oy = ${place.cy} * S + S / 2; })()`);
    const settled = await settle(page, 90);
    console.log(`
il luogo con più rilievo vicino alla partenza: (${place.cx}, ${place.cy}), ${place.span} livelli di dislivello; assestato in ${settled} s`);
    const before = await heap();
    await page.eval(RESET);
    await sleep(seconds * 1000);
    rows.push({ ...summary(`oggi, dove c'è più rilievo (${place.cx}, ${place.cy})`, await page.eval(TAKE)), place, heap: before });
    for (const mode of ['columns', 'voxels2', 'voxels4']) {
      const h0 = await heap();
      const t0 = Date.now();
      const made = await page.eval(`window.__t459.ground('${mode}')`);
      const ms = Date.now() - t0;
      await sleep(2000);
      const h1 = await heap();
      console.log(`
${mode}: ${made.places} luoghi in ${ms} ms (a luogo: fare ${made.makeMs.median.toFixed(1)} ms, max ${made.makeMs.max.toFixed(1)}; la mesh ${made.meshMs.median.toFixed(1)} ms, max ${made.meshMs.max.toFixed(1)}); ${Math.round(made.triangles / 1000)}k triangoli, ${(made.bytes / 2 ** 20).toFixed(1)} MB di buffer; heap JS ${h0.heapMB.toFixed(0)} → ${h1.heapMB.toFixed(0)} MB, buffer ${h0.buffersMB.toFixed(0)} → ${h1.buffersMB.toFixed(0)} MB`);
      await page.eval(RESET);
      await sleep(seconds * 1000);
      rows.push({ ...summary(`${mode} (${made.places} luoghi, ${Math.round(made.triangles / 1000)}k triangoli del terreno)`, await page.eval(TAKE)), made, installMs: ms, heap: { before: h0, after: h1 } });
    }
    await page.eval('window.__t459.restore()');
    await sleep(1000);
    const auto = await page.eval('window.__t459.automata(true)');
    console.log(`
automi: ${JSON.stringify(auto)}`);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    rows.push({ ...summary(`oggi con gli automi (acqua a tubi ${auto.cells} celle ogni tick, vento ${auto.windCells} celle a 10 Hz, la superficie)`, await page.eval(TAKE)), auto });
    await page.eval('window.__t459.restore()');
    await json(`http://127.0.0.1:${debugPort}/json/close/${target.id}`).catch(() => {});
    ws.close();
    if (out) fs.writeFileSync(out, JSON.stringify({ env, rows }, null, 2));
  } else if (argv.includes('--acqua')) {
    // The world's water as an automaton (T483, ADR-0328): beside the water nearest the start, the same hour, the camera at its farthest.
    const photos = opt('foto');
    if (photos) fs.mkdirSync(photos, { recursive: true });
    const shot = async (name, zoom) => {
      if (!photos) return;
      if (zoom) await page.eval(`window.view.zoomTo(${zoom})`);
      await sleep(1500);
      const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
      fs.writeFileSync(path.join(photos, `${name}.jpg`), Buffer.from(data, 'base64'));
      if (zoom) await page.eval('window.view.zoomTo(15)');
      await sleep(800);
    };
    // A universe that already has its water as an automaton (a measure before) loses it for the first row, a commit of the throwaway checkout.
    await page.eval(`(() => { const k = window.quine; if (k.waterId()) k.applyAutomata(k.automataSpecs().filter((s) => s.id !== k.waterId()), "senza l'acqua della misura (T483)"); })()`);
    const shore = await page.eval(`(() => {
      const k = window.quine;
      k.carpet().active = false;
      k.daylight = () => 1;
      const c = k.wandererCarpet();
      // Water above the sea (a dig beside it goes under its surface: the land never goes below the sea), else the nearest.
      const above = (x, y) => k.groundAt(x, y) / 0.25 >= k.seaLevel + 2;
      const swim = (x, y) => k.isClearWater(k.tileAt(x, y));
      const land = (x, y) => { const t = k.palette[k.tileAt(x, y) ?? '']; return !!t && t.layer !== 'liquid' && !t.solid && k.chunkAt(x, y)?.stage === 'planned'; };
      let best;
      for (const high of [true, false])
        for (let r = 2; r < 40 && !best; r++)
          for (let dy = -r; dy <= r && !best; dy++)
            for (let dx = -r; dx <= r && !best; dx++) {
              if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
              const x = Math.floor(c.x) + dx, y = Math.floor(c.y) + dy;
              if (!swim(x, y) || k.chunkAt(x, y)?.stage !== 'planned' || (high && !above(x, y))) continue;
              for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!best && land(x + ex, y + ey)) best = { x, y, ex, ey, surface: k.groundAt(x, y) / 0.25, sea: k.seaLevel };
            }
      if (!best) return { ok: false };
      // The wanderer on the land beside it.
      const p = k.wandererPos();
      Object.assign(k.carpet(), { ox: best.x + best.ex + 0.5 - p.x, oy: best.y + best.ey + 0.5 - p.y });
      delete p.z;
      window.__t483 = best;
      return { ok: true, ...best, code: k.tileAt(best.x, best.y), declared: k.waterId() ?? null };
    })()`);
    console.log(`
acqua: ${JSON.stringify(shore)}`);
    await page.eval('window.view.zoomTo(15)');
    await settle(page, 60);
    await shot('1-senza-automa', 0);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    rows.push({ ...summary(`l'acqua di water.ts, senza automa (${shore.code} a ${shore.x},${shore.y})`, await page.eval(TAKE)) });
    const declared = await page.eval(`(() => {
      const k = window.quine;
      if (k.waterId()) return { ok: true, water: k.waterId(), declared: false };
      const r = k.applyAutomata([...k.automataSpecs(), { id: 'water', family: 'flow' }], "l'acqua della misura (T483)");
      return { ok: !!r.ok, water: k.waterId(), flowing: k.flowing(), declared: true, reason: r.reason };
    })()`);
    console.log(`automa: ${JSON.stringify(declared)}`);
    const field = `(() => { const k = window.quine; const fs = k.automata.gridsOf(k.waterId()); return { windows: fs.length, cells: fs.reduce((a, f) => a + f.n, 0), blocks: fs.reduce((a, f) => a + f.awake.length, 0), awake: fs.reduce((a, f) => a + f.awake.reduce((x, y) => x + y, 0), 0) }; })()`;
    await sleep(3000);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    const rest = await page.eval(field);
    rows.push({ ...summary(`l'automa a riposo (${rest.cells} celle in ${rest.windows} finestre, ${rest.awake} blocchi svegli su ${rest.blocks})`, await page.eval(TAKE)), field: rest });
    // Rain on the land beside the shore: half a tile of water over 8 × 8 tiles, straight into the field (a measure, not Lua's caps): it runs
    // down into the water, wetting the land on its way.
    const rained = await page.eval(`(() => {
      const k = window.quine, b = window.__t483;
      const f = k.automata.gridsOf(k.waterId())[0];
      let n = 0;
      for (let j = 0; j < 8; j++) for (let i = 1; i <= 8; i++) {
        const x = b.x + b.ex * i + (b.ex ? 0 : j - 4), y = b.y + b.ey * i + (b.ey ? 0 : j - 4);
        for (let cy = 0; cy < 2; cy++) for (let cx = 0; cx < 2; cx++) if (f.add(2 * x + cx - f.ox, 2 * y + cy - f.oy, 0.5)) n++;
      }
      return n;
    })()`);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    const wet = await page.eval(field);
    rows.push({ ...summary(`la pioggia accanto alla riva scende nell'acqua (${rained} celle bagnate, ${wet.awake} blocchi svegli alla fine)`, await page.eval(TAKE)), field: wet, rained });
    await sleep(20_000);
    // A channel from the water, ten tiles inland, dug below its surface: the water runs into it. Not beside water at the sea's level: the land
    // never goes below the sea, the channel would stop at the water's surface and nothing would run.
    const dug = shore.surface < shore.sea + 2 ? 0 : await page.eval(`(() => {
      const k = window.quine, b = window.__t483;
      const down = -Math.max(4, Math.min(8, Math.round(k.groundAt(b.x + b.ex, b.y + b.ey) / 0.25 - b.surface + 3)));
      let n = 0;
      for (let i = 1; i <= 10; i++) for (const w of [0, 1]) {
        const x = b.x + b.ex * i + (b.ey ? w : 0), y = b.y + b.ey * i + (b.ex ? w : 0);
        if (k.dig(x, y, down)) n++;
      }
      return n;
    })()`);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    const flowing = await page.eval(field);
    await shot('2-il-canale-si-riempie', 6);
    rows.push({ ...summary(dug ? `il canale scavato si riempie (${dug} caselle scavate, ${flowing.awake} blocchi svegli alla fine)` : `nessun canale (l'acqua vicina è al livello del mare): la pioggia che si posa (${flowing.awake} blocchi svegli alla fine)`, await page.eval(TAKE)), field: flowing, dug });
    // Every block awake at every step: the full case the budget counts.
    await page.eval(`(() => {
      const k = window.quine, a = k.automata, tick = a.tick;
      window.__t483.tick = tick;
      a.tick = function (...x) { for (const f of this.gridsOf(k.waterId())) f.wakeAll(); return tick.apply(this, x); };
    })()`);
    await sleep(1000);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    const full = await page.eval(field);
    rows.push({ ...summary(`tutto sveglio a ogni passo (${full.cells} celle, il caso pieno di D3)`, await page.eval(TAKE)), field: full });
    await page.eval('(() => { window.quine.automata.tick = window.__t483.tick; })()');
    await json(`http://127.0.0.1:${debugPort}/json/close/${target.id}`).catch(() => {});
    ws.close();
    if (out) fs.writeFileSync(out, JSON.stringify({ env, shore, declared, rows }, null, 2));
  } else if (argv.includes('--onde')) {
    // The water's ripples on the GPU (T485, ADR-0329): beside the water nearest the start, the camera at its farthest, the same hour: the
    // frames with the field off, on at rest (nothing stirs it: it rests after `RIPPLE.idle`), on with every stir it reads (the full case:
    // `RIPPLE.sources` swimmers and hulls around the wanderer, a step every frame), and the same with the world's water as an automaton
    // and a current in it (the currents read again a few times a second). `disegno: onde` is the field's JS on the page; its GPU is in the
    // frame's GPU time (the steps and the water's fragments).
    const photos = opt('foto');
    if (photos) fs.mkdirSync(photos, { recursive: true });
    const shot = async (name) => {
      if (!photos) return;
      await sleep(1200);
      const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
      fs.writeFileSync(path.join(photos, `${name}.jpg`), Buffer.from(data, 'base64'));
    };
    const shore = await page.eval(`(() => {
      const k = window.quine;
      k.carpet().active = false;
      k.daylight = () => 1;
      const c = k.wandererCarpet();
      const wet = (x, y) => k.palette[k.tileAt(x, y) ?? '']?.layer === 'liquid' && k.chunkAt(x, y)?.stage === 'planned';
      const land = (x, y) => { const t = k.palette[k.tileAt(x, y) ?? '']; return !!t && t.layer !== 'liquid' && !t.solid && k.chunkAt(x, y)?.stage === 'planned'; };
      let best;
      for (let r = 2; r < 60 && !best; r++)
        for (let dy = -r; dy <= r && !best; dy++)
          for (let dx = -r; dx <= r && !best; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const x = Math.floor(c.x) + dx, y = Math.floor(c.y) + dy;
            if (!wet(x, y)) continue;
            for (const [ex, ey] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (!best && land(x + ex, y + ey)) best = { x, y, ex, ey };
          }
      if (!best) return { ok: false };
      const p = k.wandererPos();
      Object.assign(k.carpet(), { ox: best.x + best.ex + 0.5 - p.x, oy: best.y + best.ey + 0.5 - p.y });
      delete p.z;
      // The water tiles within 12 of it: where the stirs go.
      const tiles = [];
      for (let dy = -12; dy <= 12; dy++) for (let dx = -12; dx <= 12; dx++) if (wet(best.x + dx, best.y + dy)) tiles.push([best.x + dx, best.y + dy]);
      window.__t485 = { ...best, tiles };
      return { ok: true, ...best, water: tiles.length, code: k.tileAt(best.x, best.y) };
    })()`);
    console.log(`\nonde: ${JSON.stringify(shore)}`);
    await page.eval('window.view.zoomTo(15)');
    await settle(page, 60);
    const field = `(() => window.view.ripples.state)()`;
    await page.eval('window.view.ripples.enabled = false');
    await sleep(1000);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    rows.push({ ...summary(`il campo spento (l'acqua come prima di T485)`, await page.eval(TAKE)), field: await page.eval(field) });
    await page.eval('window.view.ripples.enabled = true');
    await sleep(8000);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    rows.push({ ...summary(`il campo a riposo (niente lo muove)`, await page.eval(TAKE)), field: await page.eval(field) });
    // Every stir the step reads, each frame: half swimmers treading, half hulls at way going round, on the water around.
    await page.eval(`(() => {
      const v = window.view, src = v.ripples.sources, pack = Object.getPrototypeOf(src).pack, b = window.__t485;
      src.pack = function (at, out) {
        const t = performance.now() / 1000;
        b.tiles.slice(0, 24).forEach(([x, y], i) => {
          const at = b.tiles[(i * 37) % b.tiles.length];
          if (i % 2) this.hull(at[0] + 0.5 + 0.4 * Math.sin(t + i), at[1] + 0.5 + 0.4 * Math.cos(t + i), t + i, 3, 0.5, 1, t, i);
          else this.swimmer(1000 + i, at[0] + 0.5, at[1] + 0.5, t, 1 / 60);
        });
        return pack.call(this, at, out);
      };
    })()`);
    await sleep(2000);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    const full = await page.eval(field);
    await shot('1-il-campo-pieno');
    rows.push({ ...summary(`il campo pieno (${full.steps} passi finora, tutte le sorgenti a ogni frame)`, await page.eval(TAKE)), field: full });
    // The step alone on the GPU: 120 steps between two frames (no query of the frame open), timed by the GPU, with no stir and with all.
    const step = await page.eval(`(async () => {
      const R = window.view.ripples, m = window.__misura, g = m.gl, t = m.timer;
      if (!t) return null;
      const time = async (sources) => {
        const out = [];
        for (let k = 0; k < 5; k++) {
          await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
          R.material.uniforms.uSrcN.value = sources;
          const q = g.createQuery();
          g.beginQuery(t.TIME_ELAPSED_EXT, q);
          for (let i = 0; i < 120; i++) R.step();
          g.endQuery(t.TIME_ELAPSED_EXT);
          for (let i = 0; i < 300 && !g.getQueryParameter(q, g.QUERY_RESULT_AVAILABLE); i++) await new Promise((r) => setTimeout(r, 5));
          if (!g.getParameter(t.GPU_DISJOINT_EXT)) out.push(g.getQueryParameter(q, g.QUERY_RESULT) / 1e6 / 120);
          g.deleteQuery(q);
        }
        out.sort((a, b) => a - b);
        return out[Math.floor(out.length / 2)];
      };
      return { cells: 512 * 512, none: await time(0), all: await time(24) };
    })()`);
    console.log(`il passo da solo sulla GPU (ms a passo, mediana di 5 × 120): ${JSON.stringify(step)}`);
    // The same frames with the field stepping but the water not reading it (`drawn` false): what the water's fragments cost.
    await page.eval('window.view.ripples.drawn = false');
    await sleep(1000);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    rows.push({ ...summary(`il campo pieno, l'acqua non lo legge (il passo senza il disegno)`, await page.eval(TAKE)), step });
    await page.eval('window.view.ripples.drawn = true');
    // The world's water as an automaton, and a current: water poured at one end of it (straight into the field, a measure).
    const declared = await page.eval(`(() => {
      const k = window.quine;
      if (k.waterId()) return { ok: true, water: k.waterId(), declared: false };
      const r = k.applyAutomata([...k.automataSpecs(), { id: 'water', family: 'flow' }], "l'acqua della misura delle onde (T485)");
      return { ok: !!r.ok, water: k.waterId(), flowing: k.flowing(), declared: true, reason: r.reason };
    })()`);
    console.log(`automa: ${JSON.stringify(declared)}`);
    await sleep(2000);
    await page.eval(`(() => {
      const k = window.quine, b = window.__t485;
      window.__t485.rain = setInterval(() => {
        const f = k.automata.gridsOf(k.waterId())[0];
        if (!f) return;
        for (const [x, y] of b.tiles.slice(0, 4)) for (let cy = 0; cy < 2; cy++) for (let cx = 0; cx < 2; cx++) f.add(2 * x + cx - f.ox, 2 * y + cy - f.oy, 0.4);
      }, 250);
    })()`);
    await sleep(3000);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    const current = await page.eval(field);
    await shot('2-la-corrente');
    rows.push({ ...summary(`il campo pieno con l'acqua del mondo e una corrente (${current.moving} celle di corrente)`, await page.eval(TAKE)), field: current });
    // The same rain without the water reading the field, then without the field: what the rain costs by itself (the tiles it floods).
    for (const [label, set] of [["la stessa pioggia, l'acqua non legge il campo", 'window.view.ripples.drawn = false'], ['la stessa pioggia, il campo spento', 'window.view.ripples.enabled = false']]) {
      await page.eval(set);
      await page.eval(RESET);
      await sleep(seconds * 1000);
      rows.push({ ...summary(label, await page.eval(TAKE)), field: await page.eval(field) });
    }
    await page.eval('clearInterval(window.__t485.rain); window.view.ripples.drawn = true; window.view.ripples.enabled = true');
    await json(`http://127.0.0.1:${debugPort}/json/close/${target.id}`).catch(() => {});
    ws.close();
    if (out) fs.writeFileSync(out, JSON.stringify({ env, shore, declared, rows }, null, 2));
  } else if (argv.includes('--vento')) {
    // What the wind carries (T551, ADR-0294): where the universe has no wind, the measure declares one (a commit of the throwaway checkout,
    // as `--sottobosco --gioco` does with the cover); at the start with the camera at its farthest, the same hour: the frames with the
    // particles hidden, as the world sheds them, then filled to each cap (`--tetti`, the births pushed until it is full); then the things
    // the wind rolls, `DRIFT.moving` tumbleweeds around the wanderer. With `--foto` the photos, far and near.
    const photos = opt('foto');
    if (photos) fs.mkdirSync(photos, { recursive: true });
    const shot = async (name, zoom) => {
      if (!photos) return;
      if (zoom) await page.eval(`window.view.zoomTo(${zoom})`);
      await sleep(1500);
      const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
      fs.writeFileSync(path.join(photos, `${name}.jpg`), Buffer.from(data, 'base64'));
      if (zoom) await page.eval('window.view.zoomTo(15)');
      await sleep(800);
    };
    const windy = await page.eval(`(() => {
      const k = window.quine;
      k.carpet().active = false;
      k.daylight = () => 1;
      if (k.windId()) return { ok: true, wind: k.windId(), declared: false };
      const r = k.applyAutomata([{ id: 'wind', family: 'wind', cell: 1, hz: 10, prevailing: [0.06, 0.03], layerHeight: 32 }], 'il vento della misura (T551)');
      return { ok: !!r.ok, wind: k.windId(), declared: true, reason: r.reason };
    })()`);
    console.log(`\nvento: ${JSON.stringify(windy)}`);
    await page.eval('window.view.zoomTo(15)');
    await settle(page, 60);
    const layer = (cap, boost, hidden) =>
      page.eval(`(() => { const w = window.view.windborne; w.cap = ${cap}; w.boost = ${boost}; w.hidden = ${hidden}; const k = window.quine, c = k.wandererCarpet(); const kinds = {}; for (let dy = -24; dy < 24; dy += 2) for (let dx = -24; dx < 24; dx += 2) { const code = k.tileAt(Math.floor(c.x) + dx, Math.floor(c.y) + dy); for (const p of code === undefined ? [] : k.shedding(code).particles) kinds[p.kind] = (kinds[p.kind] ?? 0) + 1; } return { drawn: w.drawn, ms: Math.round(w.ms * 100) / 100, cap: w.cap, room: w.room, kinds }; })()`);
    const off = await layer(0, 1, true);
    console.log(`ciò che le terre attorno perdono nel vento (caselle campionate a due a due): ${JSON.stringify(off.kinds)}`);
    await shot('1-senza-particelle', 0);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    rows.push({ ...summary('la partenza col vento, la camera più lontana, le particelle nascoste', await page.eval(TAKE)) });
    // As the world sheds them: the default cap, the births as the terrains say.
    const cap0 = (await layer(2000, 1, false)).cap;
    await sleep(10_000);
    const natural = await layer(cap0, 1, false);
    await shot('2-le-particelle', 0);
    await shot('2-le-particelle-vicino', 5);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    const naturalAfter = await layer(cap0, 1, false);
    rows.push({ ...summary(`come il mondo le perde (${naturalAfter.drawn} particelle, tetto ${cap0})`, await page.eval(TAKE)), particles: naturalAfter });
    console.log(`come il mondo le perde: ${natural.drawn} → ${naturalAfter.drawn} particelle, il passo dell'ultimo frame ${naturalAfter.ms} ms`);
    for (const cap of (opt('tetti') ?? '1000,2000,4000,8000').split(',').map(Number)) {
      let s = await layer(cap, 60, false);
      for (let i = 0; i < 40 && s.drawn < Math.min(cap, s.room) * 0.95; i++) {
        await sleep(500);
        s = await layer(cap, 60, false);
      }
      if (cap === 4000) await shot(`3-al-tetto-${cap}`, 0);
      await page.eval(RESET);
      await sleep(seconds * 1000);
      const after = await layer(cap, 60, false);
      rows.push({ ...summary(`al tetto ${cap} (${after.drawn} particelle, le nascite spinte)`, await page.eval(TAKE)), particles: after });
    }
    await layer(cap0, 1, false);
    // The things the wind rolls: as many as the kernel moves, around the wanderer, on what the wind blows over.
    const rolled = await page.eval(`(() => {
      const k = window.quine, c = k.wandererCarpet(), m = k.modules.get('object.tumbleweed');
      if (!m) return { ok: false };
      const ids = [];
      for (let i = 0; i < 32 && ids.length < 32; i++) {
        const a = (i / 32) * Math.PI * 2, r = 3 + (i % 4) * 2;
        const x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r;
        if (k.tileAt(Math.floor(x), Math.floor(y)) === undefined) continue;
        ids.push(k.spawnModuleEntity(m, x, y));
      }
      window.__t551 = { ids, from: ids.map((id) => ({ ...k.ecs.get(id, 'pos') })) };
      return { ok: true, n: ids.length };
    })()`);
    await settle(page, 30);
    await shot('4-i-cespugli-rotolanti-vicino', 6);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    const went = await page.eval(`(() => { const k = window.quine, t = window.__t551; return t.ids.map((id, i) => { const p = k.ecs.get(id, 'pos'); return p ? Math.hypot(p.x - t.from[i].x, p.y - t.from[i].y) : -1; }); })()`);
    const mean = went.filter((d) => d >= 0).reduce((a, d) => a + d, 0) / Math.max(1, went.filter((d) => d >= 0).length);
    rows.push({ ...summary(`i cespugli rotolanti (${rolled.n}, in media ${mean.toFixed(1)} caselle fatte) e le particelle`, await page.eval(TAKE)), rolled, went });
    await json(`http://127.0.0.1:${debugPort}/json/close/${target.id}`).catch(() => {});
    ws.close();
    if (out) fs.writeFileSync(out, JSON.stringify({ env, windy, rows }, null, 2));
  } else if (argv.includes('--sottobosco') && argv.includes('--gioco')) {
    // The game's cover (T545): the layer of the window hidden, then shown, at the start with the camera at its farthest.
    const photos = opt('foto');
    if (photos) fs.mkdirSync(photos, { recursive: true });
    const layer = (show) => page.eval(`(() => { const c = window.view.cover; c.hidden = !${show}; let tris = 0; for (const m of c.group.children) tris += m.count * (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3; return { drawn: c.drawn, dropped: c.dropped, forms: c.forms, ms: Math.round(c.ms * 10) / 10, tris: Math.round(tris), cap: c.cap }; })()`);
    const shot = async (name, zoom) => {
      if (!photos) return;
      if (zoom) await page.eval(`window.view.zoomTo(${zoom})`);
      await sleep(1500);
      const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
      fs.writeFileSync(path.join(photos, `${name}.jpg`), Buffer.from(data, 'base64'));
      if (zoom) await page.eval('window.view.zoomTo(15)');
      await sleep(800);
    };
    // The same hour for every photo and frame: the light does not turn between before and after.
    await page.eval(`(() => { const k = window.quine; k.carpet().active = false; k.daylight = () => 1; })()`);
    await page.eval('window.view.zoomTo(15)');
    await settle(page, 60);
    // Until the layer has drawn (the covers' programs come from the workers) and stopped growing.
    let made = await layer(true);
    for (let i = 0, last = -1; i < 120 && (made.drawn === 0 || made.drawn !== last); i++) {
      last = made.drawn;
      await sleep(1000);
      made = await layer(true);
    }
    console.log(`
copertura del gioco: ${made.drawn} istanze in ${made.forms} forme (${made.dropped} lasciate dal tetto di ${made.cap}), ${Math.round(made.tris / 1000)}k triangoli, lo strato fatto in ${made.ms} ms`);
    await layer(false);
    await shot('1-senza-copertura', 0);
    await shot('1-senza-copertura-vicino', 5);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    rows.push({ ...summary('la partenza, la camera più lontana, lo strato della copertura nascosto', await page.eval(TAKE)), made });
    await layer(true);
    await shot('2-con-la-copertura', 0);
    await shot('2-con-la-copertura-vicino', 5);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    rows.push({ ...summary(`la copertura del gioco (${made.drawn} istanze, ${made.forms} forme, ${Math.round(made.tris / 1000)}k triangoli)`, await page.eval(TAKE)), made });
    // Until the layer has been made again and stays (the places are made again in the worker, a few a frame).
    const steady = async (from) => {
      let now = await layer(true);
      for (let i = 0, last = -1; i < 90 && (now.drawn === from.drawn || now.drawn !== last); i++) {
        last = now.drawn;
        await sleep(1000);
        now = await layer(true);
      }
      return now;
    };
    // An instance becomes a thing of the world (the stone the key lies under): the one nearest the wanderer, as a crate of the seed.
    const promoted = await page.eval(`(() => {
      const k = window.quine, w = k.wandererCarpet();
      let best;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++)
        for (const i of k.coverAt(Math.floor(w.x) + dx, Math.floor(w.y) + dy)) {
          const d = Math.hypot(i.x - w.x, i.y - w.y);
          if (d > 0.8 && (!best || d < best.d)) best = { ...i, d };
        }
      if (!best) return { ok: false };
      const id = k.uncover(best.x, best.y, 'object.crate', { model: best.model, n: best.n });
      const f = id !== undefined ? k.ecs.get(id, 'form') : undefined, p = id !== undefined ? k.ecs.get(id, 'pos') : undefined;
      return { ok: id !== undefined, model: best.model, n: best.n, x: best.x, y: best.y, form: f && { model: f.model, seed: f.seed, yaw: f.yaw }, pos: p && { x: p.x, y: p.y }, still: k.coverAt(best.x, best.y).some((i) => i.model === best.model && i.n === best.n) };
    })()`);
    const afterUncover = await steady(made);
    console.log(`
un'istanza diventa una cosa: ${JSON.stringify(promoted)}; lo strato ${made.drawn} → ${afterUncover.drawn} istanze`);
    await shot('3-istanza-promossa-vicino', 4);
    // The meadow denser with the world on: a commit of the Council, the places made again with it.
    const denser = await page.eval(`(() => window.quine.setCover('g', [{ model: 'cover-tuft', density: 4 }, { model: 'cover-shrub', density: 0.5 }, { model: 'cover-stones', density: 0.5 }]))()`);
    const dense = await steady(afterUncover);
    console.log(`
il prato più fitto a mondo acceso: ${JSON.stringify(denser)}; ${dense.drawn} istanze in ${dense.forms} forme (${dense.dropped} lasciate dal tetto di ${dense.cap}), ${Math.round(dense.tris / 1000)}k triangoli, lo strato fatto in ${dense.ms} ms`);
    await shot('4-prato-fitto', 0);
    await shot('4-prato-fitto-vicino', 5);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    rows.push({ ...summary(`il prato più fitto a mondo acceso (${dense.drawn} istanze, ${dense.forms} forme, ${Math.round(dense.tris / 1000)}k triangoli, ${dense.dropped} oltre il tetto)`, await page.eval(TAKE)), made: dense, promoted, denser, afterUncover });
    await json(`http://127.0.0.1:${debugPort}/json/close/${target.id}`).catch(() => {});
    ws.close();
    if (out) fs.writeFileSync(out, JSON.stringify({ env, rows }, null, 2));
  } else if (argv.includes('--sottobosco')) {
    // The undergrowth (T509): the cover programs of lab/terreno-ricco/ as instances on the loaded places, in three ways and at densities.
    const { build } = await import('esbuild');
    const raw = { name: 'raw', setup(b) {
      b.onResolve({ filter: /\?raw$/ }, (a) => ({ path: path.resolve(a.resolveDir, a.path.replace(/\?raw$/, '')), namespace: 'raw' }));
      b.onLoad({ filter: /.*/, namespace: 'raw' }, (a) => ({ contents: fs.readFileSync(a.path, 'utf8'), loader: 'text' }));
    } };
    const bundle = await build({ entryPoints: ['lab/terreno-ricco/pagina.ts'], bundle: true, format: 'iife', platform: 'browser', target: 'es2022', write: false, logLevel: 'error', plugins: [raw] });
    await page.eval(bundle.outputFiles[0].text + ';true');
    await page.send('Performance.enable');
    const heap = async () => {
      await page.send('HeapProfiler.collectGarbage').catch(() => {});
      const m = await page.send('Performance.getMetrics');
      const get = (n) => m.metrics.find((x) => x.name === n)?.value ?? 0;
      const u = await page.send('Runtime.getHeapUsage').catch(() => ({}));
      return { heapMB: get('JSHeapUsedSize') / 2 ** 20, buffersMB: (u.backingStorageSize ?? NaN) / 2 ** 20 };
    };
    const photos = opt('foto');
    if (photos) fs.mkdirSync(photos, { recursive: true });
    const shot = async (name, zoom) => {
      if (!photos) return;
      if (zoom) await page.eval(`window.view.zoomTo(${zoom})`);
      await sleep(1500);
      const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
      fs.writeFileSync(path.join(photos, `${name}.jpg`), Buffer.from(data, 'base64'));
      if (zoom) await page.eval('window.view.zoomTo(15)');
      if (zoom) await settle(page, 10);
      await sleep(800);
    };
    await page.eval(`(() => { const k = window.quine; k.carpet().active = false; })()`);
    await settle(page, 60);
    await shot('00-oggi', 0);
    await shot('00-oggi-vicino', 5);
    // The farthest the simulation's camera goes (ZOOM.max): the most places on screen, the worst case.
    await page.eval('window.view.zoomTo(15)');
    await settle(page, 30);
    const prep = await page.eval('window.__t509.prepare()');
    console.log(`
sottobosco: ${prep.forms} forme fatte nella pagina in ${prep.ms} ms, ${prep.meanTris} triangoli in media`);
    // `--solo-foto`: the two inks side by side at the same hour of the world (the day turns in ten minutes), no measures.
    if (argv.includes('--solo-foto')) await page.eval('window.quine.daylight = () => 1');
    const configsOnly = argv.includes('--solo-foto') ? [
      ['10-inchiostro-degli-alberi', { way: 'window', perTile: 2 }],
      ['11-inchiostro-del-suolo', { way: 'window', perTile: 2, ink: 'ground' }],
    ] : [];
    for (const [name, c] of configsOnly) {
      await page.eval(`window.__t509.cover(${JSON.stringify(c)})`);
      await shot(`${name}-vicino`, 5);
    }
    if (configsOnly.length) await page.eval('window.__t509.restore()');
    const h0 = await heap();
    await page.eval(RESET);
    await sleep(seconds * 1000);
    rows.push({ ...summary('oggi, il luogo della partenza, la camera più lontana', await page.eval(TAKE)), heap: h0 });
    await shot('00-oggi-lontano', 0);
    const configs = argv.includes('--solo-foto') ? [] : [
      ['01-luogo-1-ombre', { way: 'chunk', perTile: 1, shadow: true }],
      ['02-finestra-1-ombre', { way: 'window', perTile: 1, shadow: true }],
      ['03-finestra-1', { way: 'window', perTile: 1 }],
      ['04-finestra-2', { way: 'window', perTile: 2 }],
      ['05-finestra-4', { way: 'window', perTile: 4 }],
      ['06-fusa-1', { way: 'merged', perTile: 1 }],
      ['07-finestra-2-inchiostro-del-suolo', { way: 'window', perTile: 2, ink: 'ground' }],
      ['08-luogo-2', { way: 'chunk', perTile: 2 }],
      ['09-finestra-8', { way: 'window', perTile: 8 }],
    ];
    for (const [name, c] of configs) {
      const made = await page.eval(`window.__t509.cover(${JSON.stringify(c)})`);
      await sleep(2000);
      const h1 = await heap();
      console.log(`
${name}: ${made.instances} istanze, ${Math.round(made.tris / 1000)}k triangoli, ${made.objects} oggetti, ${(made.bytes / 2 ** 20).toFixed(2)} MB, ${made.ms} ms; heap ${h1.heapMB.toFixed(0)} MB, buffer ${h1.buffersMB.toFixed(0)} MB`);
      await page.eval(RESET);
      await sleep(seconds * 1000);
      rows.push({ ...summary(`${name} (${made.instances} istanze, ${Math.round(made.tris / 1000)}k triangoli, ${made.objects} oggetti)`, await page.eval(TAKE)), made, heap: h1 });
      if (name.startsWith('05') || name.startsWith('07') || name.startsWith('04')) await shot(`${name}-vicino`, 5);
      if (name.startsWith('04')) await shot(`${name}-lontano`, 0);
      if (name.startsWith('04')) await shot(name, 10);
    }
    await page.eval('window.__t509.restore()');
    await json(`http://127.0.0.1:${debugPort}/json/close/${target.id}`).catch(() => {});
    ws.close();
    if (out) fs.writeFileSync(out, JSON.stringify({ env, rows }, null, 2));
  } else if (opt('strade')) {
    // Roads, sidewalks and rails (T509, docs/design/terreno-ricco.md § 3): the place of the universe with the most of them near the start,
    // a photo as the game draws it, then with the curb and the rails of lab/terreno-ricco/strade.ts.
    const { build } = await import('esbuild');
    const bundle = await build({ entryPoints: ['lab/terreno-ricco/strade.ts'], bundle: true, format: 'iife', platform: 'browser', target: 'es2022', write: false, logLevel: 'error' });
    await page.eval(bundle.outputFiles[0].text + ';true');
    const photos = opt('foto') ?? 'lab/terreno-ricco/foto';
    fs.mkdirSync(photos, { recursive: true });
    const name = opt('strade');
    const snap = async (file) => {
      await sleep(1500);
      const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
      fs.writeFileSync(path.join(photos, `${file}.jpg`), Buffer.from(data, 'base64'));
    };
    const start = await page.eval(`(() => { const k = window.quine; const S = k.config.chunkSize; const c = k.carpet(); c.active = false; const p = k.wandererCarpet(); return [Math.floor(p.x / S), Math.floor(p.y / S)]; })()`);
    let best;
    for (const [dx, dy] of [[0, 0], [3, 0], [0, 3], [-3, -3], [3, 3], [-3, 0]]) {
      await page.eval(`(() => { const k = window.quine, S = k.config.chunkSize, c = k.carpet(); Object.assign(k.wandererPos(), { x: 0, y: 0 }); c.ox = ${start[0] + dx} * S + S / 2; c.oy = ${start[1] + dy} * S + S / 2; })()`);
      await settle(page, 30);
      const top = (await page.eval('window.__t509s.score()'))[0];
      if (top && (!best || top.rails * 4 + top.edges > best.rails * 4 + best.edges)) best = top;
    }
    console.log(`
${name}: il luogo con più strade e binari ${JSON.stringify(best)}`);
    const [bx, by] = best.key.split(',').map(Number);
    // The middle of its rails (or of its curbs); the light of noon for the photos (the day turns in ten minutes).
    await page.eval(`(() => { const k = window.quine, S = k.config.chunkSize, c = k.carpet(); const f = window.__t509s.focus('${best.key}') ?? { x: ${bx} * S + S / 2, y: ${by} * S + S / 2 }; Object.assign(k.wandererPos(), { x: 0, y: 0 }); c.ox = Math.round(f.x) + 1.5; c.oy = Math.round(f.y) + 1.5; k.daylight = () => 1; window.view.zoomTo(9); })()`);
    await settle(page, 60);
    await snap(`strade-${name}-oggi`);
    const made = await page.eval('window.__t509s.street({ curb: 0.12 })');
    console.log(`${name}: ${made.slabs} caselle di marciapiede rialzate, ${made.rails} di binari, ${made.tris} triangoli`);
    await snap(`strade-${name}-proposta`);
    await page.eval('window.view.zoomTo(5)');
    await snap(`strade-${name}-proposta-vicino`);
    await page.eval('window.__t509s.restore()');
    await json(`http://127.0.0.1:${debugPort}/json/close/${target.id}`).catch(() => {});
    ws.close();
    if (out) fs.writeFileSync(out, JSON.stringify({ env, best, made }, null, 2));
  } else if (argv.includes('--mesh')) {
    // The meshes (T523, ADR-0287): the start of a universe with the faces of before (`?nonfuse`, the first load above), then with the faces
    // fused, from a cold load each, in the same browser: the meshes of the scene by kind, the buffers on the GPU, the frames, and with
    // `--foto` the photos of the world stopped at the same hour, compared pixel by pixel.
    const photos = opt('foto');
    if (photos) fs.mkdirSync(photos, { recursive: true });
    const zooms = (opt('zoom') ?? '15,6').split(',').map(Number);
    const mb = (n) => (n / 2 ** 20).toFixed(1);
    const shots = {};
    const variants = [];
    for (const [nth, fused] of meshVariants.entries()) {
      const label = `${nth + 1}. ${fused ? 'facce fuse' : 'facce di prima (?nonfuse)'}`;
      if (nth > 0) {
        const t1 = Date.now();
        await page.send('Page.navigate', { url: pageUrl(fused) });
        await page.eval(KERNEL_READY);
        await page.eval(WRAP);
        const at = (Date.now() - t1) / 1000;
        await page.eval(RESET);
        const cold = await settle(page);
        rows.push({ ...summary(`${label}: caricamento a freddo (fino a ${cold} s dopo il kernel, pronto dopo ${at.toFixed(1)} s)`, await page.eval(TAKE)), fused });
      }
      await page.eval(`(() => { const k = window.quine; k.carpet().active = false; k.daylight = () => 1; })()`);
      await settle(page, 60);
      const census = await page.eval(CENSUS);
      console.log(`\n## ${label}: le mesh della scena (visibili, prima del frustum)\n`);
      console.log('| tipo | oggetti | istanze | triangoli | vertici | geometrie (fuse) | MB di array |');
      console.log('|---|---:|---:|---:|---:|---:|---:|');
      for (const [k, r] of Object.entries(census.kinds).sort((a, b) => b[1].triangles - a[1].triangles))
        console.log(`| ${k} | ${r.objects} | ${r.instances} | ${Math.round(r.triangles / 1000)}k | ${Math.round(r.vertices / 1000)}k | ${r.geometries} (${r.fused}) | ${mb(r.bytes)} |`);
      console.log(`buffer sulla GPU: ${mb(census.gpuBytes)} MB in ${census.gpuBuffers} buffer`);
      await page.eval(RESET);
      await sleep(seconds * 1000);
      const row = { ...summary(`${label}: la partenza, il tappeto fermo`, await page.eval(TAKE)), census, fused };
      rows.push(row);
      variants.push(row);
      if (photos) {
        const hidden = await page.eval(FREEZE);
        console.log(`foto: ${hidden} cose che si muovono nascoste`);
        for (const z of zooms) {
          await page.eval(`window.view.zoomTo(${z})`);
          await sleep(2500);
          const { data } = await page.send('Page.captureScreenshot', { format: 'png' });
          (shots[z] ??= [])[nth] = data;
          fs.writeFileSync(path.join(photos, `${nth ? 'dopo' : 'prima'}-zoom${z}.png`), Buffer.from(data, 'base64'));
        }
      }
    }
    // Before and after, kind by kind.
    const [a, b] = variants.map((v) => v.census);
    console.log('\n## prima e dopo\n');
    console.log('| tipo | triangoli prima | dopo | vertici prima | dopo | MB prima | dopo |');
    console.log('|---|---:|---:|---:|---:|---:|---:|');
    const total = (c, f) => Object.values(c.kinds).reduce((n, r) => n + r[f], 0);
    for (const k of new Set([...Object.keys(a.kinds), ...Object.keys(b.kinds)])) {
      const x = a.kinds[k] ?? {}, y = b.kinds[k] ?? {};
      console.log(`| ${k} | ${Math.round((x.triangles ?? 0) / 1000)}k | ${Math.round((y.triangles ?? 0) / 1000)}k | ${Math.round((x.vertices ?? 0) / 1000)}k | ${Math.round((y.vertices ?? 0) / 1000)}k | ${mb(x.bytes ?? 0)} | ${mb(y.bytes ?? 0)} |`);
    }
    console.log(`| **tutto** | ${Math.round(total(a, 'triangles') / 1000)}k | ${Math.round(total(b, 'triangles') / 1000)}k | ${Math.round(total(a, 'vertices') / 1000)}k | ${Math.round(total(b, 'vertices') / 1000)}k | ${mb(total(a, 'bytes'))} | ${mb(total(b, 'bytes'))} |`);
    console.log(`buffer sulla GPU: ${mb(a.gpuBytes)} → ${mb(b.gpuBytes)} MB; per frame (tutte le passate): triangoli ${Math.round(variants[0].triangles / 1000)}k → ${Math.round(variants[1].triangles / 1000)}k, draw call ${variants[0].calls} → ${variants[1].calls}, GPU ${variants[0].gpuMs?.median.toFixed(2)} → ${variants[1].gpuMs?.median.toFixed(2)} ms, disegno CPU ${variants[0].renderMs.mean.toFixed(2)} → ${variants[1].renderMs.mean.toFixed(2)} ms`);
    const diffs = {};
    for (const [z, [x, y]] of Object.entries(shots)) {
      if (!x || !y) continue;
      const d = await page.eval(DIFF(x, y));
      fs.writeFileSync(path.join(photos, `differenza-zoom${z}.png`), Buffer.from(d.png, 'base64'));
      delete d.png;
      d.crops.forEach((cr, i) => fs.writeFileSync(path.join(photos, `ritaglio-zoom${z}-${i + 1}.png`), Buffer.from(cr.png, 'base64')));
      d.crops = d.crops.map(({ png: _png, ...cr }) => cr);
      diffs[z] = d;
      console.log(`foto a distanza ${z}: ${d.differ} pixel diversi su ${d.w * d.h} (${((100 * d.differ) / (d.w * d.h)).toFixed(3)} %), ${d.over8} oltre 8 livelli, ${d.over32} oltre 32, il più diverso ${d.max}, in media ${d.mean.toFixed(4)}`);
    }
    await json(`http://127.0.0.1:${debugPort}/json/close/${target.id}`).catch(() => {});
    ws.close();
    if (out) fs.writeFileSync(out, JSON.stringify({ env, rows, diffs }, null, 2));
  } else if (blockFile) {
    const vpt = Number(opt('vpt', '10'));
    const [bx, by] = (opt('luogo') ?? '20,24').split(',').map(Number);
    const xml = fs.readFileSync(blockFile, 'utf8');
    const heap = async () => {
      await page.send('HeapProfiler.collectGarbage').catch(() => {});
      const m = await page.send('Performance.getMetrics');
      const get = (n) => m.metrics.find((x) => x.name === n)?.value ?? 0;
      // The ArrayBuffers (the meshes the workers send) are outside the JS heap: `backingStorageSize` where the browser says it.
      const u = await page.send('Runtime.getHeapUsage').catch(() => ({}));
      return { heapMB: get('JSHeapUsedSize') / 2 ** 20, totalMB: get('JSHeapTotalSize') / 2 ** 20, buffersMB: (u.backingStorageSize ?? NaN) / 2 ** 20 };
    };
    await page.send('Performance.enable');
    const before = { ...(await heap()), ...(await page.eval('(() => { const k = window.quine; return { loaded: k.chunks.size, planned: [...k.chunks.values()].filter((c) => c.stage === "planned").length }; })()')) };
    await page.eval(RESET);
    const made = await page.eval(`(async () => {
      const k = window.quine; const xml = ${JSON.stringify(xml)};
      const id = 'struttura-il-forte-gargantuan';
      const index = JSON.parse(k.repo.working['models/index.json']);
      index[id] = { class: 'structure', size: 'gargantuan', vpt: ${vpt}, time: 30000, name: 'il forte' };
      k.repo.write('models/' + id + '.xml', xml);
      k.repo.write('models/index.json', JSON.stringify(index, null, 1) + '\\n');
      k.applyFiles({ ...k.repo.working });
      const text = k.ai.text.bind(k.ai);
      k.ai.text = async (call) => {
        const out = await text(call);
        const d = call.data;
        if (call.task !== 'chunk.plan' || !d || d.cx !== ${bx} || d.cy !== ${by}) return out;
        const a = JSON.parse(out);
        a.structures = [{ concept: 'il forte', size: 'gargantuan' }];
        return JSON.stringify(a);
      };
      const t0 = performance.now();
      const answer = await k.planAhead(${bx}, ${by});
      const block = k.blockOfPlace(${bx}, ${by});
      if (!block) return { answer, block: null, tiles: k.forms.entryTiles(id) };
      const n = block.side ?? 2, lot = block.lot ?? 25, S = k.config.chunkSize;
      const x0 = block.x * S + Math.floor((n * S - Math.min(lot, n * S - 4)) / 2), mid = x0 + Math.min(lot, n * S - 4) / 2;
      const y0 = block.y * S + Math.floor((n * S - Math.min(lot, n * S - 4)) / 2), midY = y0 + Math.min(lot, n * S - 4) / 2;
      const c = k.carpet(); c.active = false;
      c.ox = mid; c.oy = midY + Math.min(lot, n * S - 4) / 2 + 3; Object.assign(k.wandererPos(), { x: 0, y: 0 });
      const keys = []; for (let dy = 0; dy < n; dy++) for (let dx = 0; dx < n; dx++) keys.push((block.x + dx) + ',' + (block.y + dy));
      let planned = 0, f, plannedAt = 0;
      for (let i = 0; i < 480; i++) {
        planned = keys.filter((key) => k.chunks.get(key)?.stage === 'planned').length;
        if (planned === keys.length && !plannedAt) plannedAt = performance.now() - t0;
        const sid = k.ecs.query('structure', 'form').find((e) => k.ecs.get(e, 'structure').size === 'gargantuan');
        if (sid !== undefined) f = k.forms.get(k.ecs.get(sid, 'form').model, k.ecs.get(sid, 'form').seed);
        if (planned === keys.length && f && f.status !== 'pending') break;
        await new Promise((r) => setTimeout(r, 250));
      }
      return { answer, block, places: keys.length, planned, plannedMs: Math.round(plannedAt), formMs: Math.round(performance.now() - t0), status: f && f.status, error: f && f.error, tiles: k.forms.entryTiles(id), loaded: k.chunks.size };
    })()`);
    console.log(`\nblocco: ${JSON.stringify(made)}`);
    rows.push({ ...summary(`il blocco di ${made.block ? (made.block.side ?? 2) + ' × ' + (made.block.side ?? 2) : '—'} luoghi e il forte a ${vpt} voxel per casella che arrivano (${((made.formMs ?? 0) / 1000).toFixed(1)} s)`, await page.eval(TAKE)), made });
    await settle(page, 60);
    const after = { ...(await heap()), ...(await page.eval('(() => { const k = window.quine; return { loaded: k.chunks.size, planned: [...k.chunks.values()].filter((c) => c.stage === "planned").length }; })()')) };
    console.log(`memoria JS: prima ${before.heapMB.toFixed(0)} MB, buffer ${before.buffersMB.toFixed(0)} MB (${before.loaded} luoghi caricati, ${before.planned} pianificati), dopo ${after.heapMB.toFixed(0)} MB, buffer ${after.buffersMB.toFixed(0)} MB (${after.loaded} caricati, ${after.planned} pianificati)`);
    await page.eval(RESET);
    await sleep(seconds * 1000);
    rows.push({ ...summary(`accanto al forte, il blocco caricato e disegnato`, await page.eval(TAKE)), before, after });
    await json(`http://127.0.0.1:${debugPort}/json/close/${target.id}`).catch(() => {});
    ws.close();
    if (out) fs.writeFileSync(out, JSON.stringify({ env, rows }, null, 2));
    process.exitCode = made.block ? 0 : 1;
  } else {
  // Water: a hollow dug beside it, the flow measured while it moves.
  await page.eval(RESET);
  const dug = await page.eval(WATER);
  // How long it moves: sampled ten times a second.
  dug.movingMs = await page.eval(`(async () => { let n = 0; for (let i = 0; i < ${seconds * 10}; i++) { if (window.quine.water.moving) n++; await new Promise((r) => setTimeout(r, 100)); } return n * 100; })()`);
  rows.push({ ...summary(`acqua che scorre (scavo di ${dug.dug} caselle${dug.place ? ' in ' + dug.place : ', niente acqua che si muove'}, in moto per ${dug.movingMs} ms)`, await page.eval(TAKE)), dug });
  // An arrival: three places away, the places and their models made while one looks.
  await page.eval(ARRIVAL);
  await page.eval(RESET);
  await sleep(seconds * 2000);
  rows.push(summary(`arrivo tre luoghi più in là (${seconds * 2} s)`, await page.eval(TAKE)));
  const after = await settle(page, 60);
  console.log(`\n(l'arrivo si è assestato ${after} s dopo la finestra)`);
  await json(`http://127.0.0.1:${debugPort}/json/close/${target.id}`).catch(() => {});
  ws.close();
  if (out) fs.writeFileSync(out, JSON.stringify({ env, rows }, null, 2));
  }
} finally {
  browser.kill();
  await sleep(1000);
  fs.rmSync(profile, { recursive: true, force: true });
}
