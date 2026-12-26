// T819: a street of a copy of a universe in a headless Chrome with the GPU of this machine (the tab of Claude in Chrome draws once a second): who is there at
// noon, who comes home in the evening, the frames a second and what a tick costs, two photos. The preview of the build is up in its turn.
//   node lab/banco/abitanti/browser.mjs http://localhost:<port> <universe> <x,y> <folder> <name of the photos> [--foto] [--telefono]
// `--foto`: without what is written on the screen, from farther and higher, and one more where most of them are together. The comparison with before: the same command on the build of the base commit.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { checkLocal, launch, sleep } from '../../../tools/vesti/cdp.mjs';

const [base, universe, at, out, name, ...rest] = process.argv.slice(2);
checkLocal(base);
mkdirSync(out, { recursive: true });
const [x, y] = at.split(',').map(Number);
const b = await launch({ width: 1600, height: 900, flags: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const { page } = b, errors = [];
const js = async (expression) => {
  const r = await page.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
const shot = async (file) => writeFileSync(path.join(out, `${file}.jpg`), Buffer.from((await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 })).data, 'base64'));
try {
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  page.on('Runtime.exceptionThrown', (e) => errors.push(e.exceptionDetails.exception?.description ?? e.exceptionDetails.text));
  page.on('Runtime.consoleAPICalled', (e) => e.type === 'error' && errors.push(e.args.map((a) => a.value ?? a.description).join(' ')));
  await page.send('Page.navigate', { url: `${base}/?skip&offline&formecache&universo=${universe}` });
  for (let i = 0; i < 240 && !(await js('!!window.quine?.corona')); i++) await sleep(500);
  console.log(universe, 'gpu', await js(`(() => { const g = document.createElement('canvas').getContext('webgl2'); return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); })()`));
  await js(`(() => {
    const k = window.quine, e = (id, c) => k.ecs.get(id, c);
    const G = (window.G = {
      go() { const c = k.carpet(); c.active = false; Object.assign(k.wandererPos(), { x: 0, y: 0 }); Object.assign(c, { ox: ${x}, oy: ${y} }); },
      keep() { for (const id of k.ecs.query('needs')) for (const f of ['hunger', 'thirst', 'energy', 'health', 'oxygen']) if (typeof e(id, 'needs')[f] === 'number') e(id, 'needs')[f] = 100; },
      waiting: () => k.ecs.query('structure', 'form').filter((id) => { const f = e(id, 'form'); return !k.forms.ready(f.model, f.seed, f.tint, f.stratum); }).length + [...k.chunks.values()].filter((c) => c.stage !== 'planned').length,
      phase(when) { const day = k.daySeconds?.() ?? 600, n = Math.floor(k.time / day + 0.12) + 1; k.time = (n + { day: 0.12, evening: 0.42, night: 0.58 }[when] - 0.12) * day + 1; },
      people: () => k.ecs.query('mind', 'pos').filter((id) => !k.ecs.has(id, 'player')),
      far: (id) => Math.hypot(e(id, 'pos').x - ${x}, e(id, 'pos').y - ${y}),
      /** Indoors: under the roof of a structure, within its walls. */
      inside: (id) => { const p = e(id, 'pos'); return !!k.structureAt?.(p.x, p.y, p.z); },
      count() { const all = G.people(), near = all.filter((id) => G.far(id) <= 42); return { loaded: all.length, circle: near.length, near: near.filter((id) => G.far(id) <= 18).length, inside: near.filter(G.inside).length, walking: near.filter((id) => e(id, 'activity') && !e(id, 'activity').still).length, names: near.sort((a, b) => G.far(a) - G.far(b)).slice(0, 12).map((id) => e(id, 'identity')?.name ?? '?') }; },
      /** The camera far and high, as the master has it. */
      wide(on) { Object.assign(window.view, { godMode: on, pitch: on ? 1.12 : 0.95 }); window.view.zoomTo(on ? 34 : 15); window.view.fitView?.(); },
      /** The wanderer among as many of them as there are together out of doors. */
      crowd() { const out = G.people().filter((id) => G.far(id) <= 60 && !G.inside(id)); let best, n = 0; for (const a of out) { const p = e(a, 'pos'), m = out.filter((b) => Math.hypot(e(b, 'pos').x - p.x, e(b, 'pos').y - p.y) < 8).length; if (m > n) (n = m), (best = p); } if (best) { const c = k.carpet(); c.active = false; Object.assign(k.wandererPos(), { x: 0, y: 0 }); Object.assign(c, { ox: best.x + 0.5, oy: best.y + 2 }); } return { n, at: best && [Math.round(best.x), Math.round(best.y)] }; },
      /** The frames and the ticks of \`s\` seconds. */
      async frames(s) {
        const gaps = [], ticks = []; const tick = k.tick; let last = performance.now();
        k.tick = function (...a) { const t = performance.now(); const r = tick.apply(this, a); ticks.push(performance.now() - t); return r; };
        const end = last + s * 1000;
        await new Promise((done) => { const f = (t) => { gaps.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
        delete k.tick; if (k.tick !== tick) k.tick = tick;
        const mid = (l, q = 0.5) => { l.sort((a, b) => a - b); return Math.round(100 * (l[Math.floor(l.length * q)] ?? 0)) / 100; };
        return { fps: Math.round((10 * gaps.length) / s) / 10, frame: mid(gaps), frame95: mid(gaps, 0.95), tick: mid(ticks), tick95: mid(ticks, 0.95), ticks: Math.round(ticks.length / s) };
      },
    });
    G.go(); setInterval(G.keep, 2000); return 1;
  })()`);
  if (rest.includes('--foto')) await js(`(() => { document.head.append(Object.assign(document.createElement('style'), { textContent: 'body > *:not(canvas):not(#world) { visibility: hidden !important }' })); return 1; })()`);
  let t = 0;
  for (; t < 400 && ((await js('G.waiting()')) || t < 20); t++) await sleep(1000);
  console.log('laid in', t, 's; places', await js('window.quine.chunks.size'));
  await js(`(async () => { for (const id of G.people()) await window.quine.ensureIdentity(id); return 1; })()`);
  // A phone, as the tools have one: its screen, and a processor four times slower than this one's.
  if (rest.includes('--telefono')) await page.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true }), await page.send('Emulation.setCPUThrottlingRate', { rate: 4 }), await sleep(8000);
  for (const [when, wait] of [['day', 45], ['evening', 70]]) {
    await js(`G.phase('${when}'), 1`);
    if (rest.includes('--foto')) await js('G.wide(true), 1');
    if (when === 'evening') await sleep(6000), await shot(`${name}-sera-rientra`), console.log('evening, 6 s', JSON.stringify(await js('G.count()')));
    await sleep(wait * 1000);
    // For the photo where most of them are, out of doors at noon.
    if (rest.includes('--foto')) console.log('together', JSON.stringify(await js(`G.crowd()`))), await sleep(4000), await shot(`${name}-${when === 'day' ? 'mezzogiorno' : 'sera'}-folla`), await js('G.go(), 1');
    console.log(when, JSON.stringify(await js('G.count()')), JSON.stringify(await js('G.frames(10)')));
    await shot(`${name}-${when === 'day' ? 'mezzogiorno' : 'sera'}`);
  }
  console.log('faults', JSON.stringify(await js('window.quine.faults.list().map((f) => f.key + ": " + f.message).slice(0, 8)')), 'errors', errors.slice(0, 6));
} finally {
  await b.close?.();
}
process.exit(0);
