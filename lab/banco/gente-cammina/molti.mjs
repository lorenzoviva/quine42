// T807: two headless Chromes, the master and Bea, look at the same people going home (or at the same race): where each page has everybody at the same moment of
// this machine, how long each step is against its time, a photo of both. The universe is one of prepara.mjs, the development server up.
//   node lab/banco/gente-cammina/molti.mjs http://localhost:<port> <universe> <folder of the photos> [--secondi 90] [--corsa]
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { checkLocal, launch, sleep } from '../../../tools/vesti/cdp.mjs';

const [base, universe, out, ...rest] = process.argv.slice(2);
checkLocal(base);
mkdirSync(out, { recursive: true });
const seconds = rest.includes('--secondi') ? Number(rest[rest.indexOf('--secondi') + 1]) : 90, race = rest.includes('--corsa');
/** The fastest of what is looked at (tiles a second): a person in a hurry, a horse. */
const FAST = race ? 5.2 : 4.5;
const open = async (who) => {
  const b = await launch({ width: 1280, height: 720, flags: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  const { page } = b, errors = [];
  const js = async (expression) => {
    const r = await page.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`${who}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  page.on('Runtime.exceptionThrown', (e) => errors.push(e.exceptionDetails.exception?.description ?? e.exceptionDetails.text));
  page.on('Runtime.consoleAPICalled', (e) => e.type === 'error' && errors.push(e.args.map((a) => a.value ?? a.description).join(' ')));
  await page.send('Page.navigate', { url: `${base}/?skip&offline&universo=${universe}&viandante=${who}` });
  const shot = async (name) => writeFileSync(path.join(out, `${name}.jpg`), Buffer.from((await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 })).data, 'base64'));
  return { b, js, shot, errors, who };
};
const load = (src) => `new Promise((r) => { const s = document.createElement('script'); s.src = '${src}'; s.onload = r; document.head.append(s); })`;

const two = [await open('me'), await open('bea')];
try {
  for (const t of two) {
    for (let i = 0; i < 240 && !(await t.js(`(window.session ?? window.rune)?.k?.time > 100`)); i++) await sleep(500);
    await t.js(load('/lab/banco/verifica-t803/browser.js'));
    await t.js(`T803.k().daylight = () => 1; 1`);
    // Everybody one sees, by the name the server says (the ids are of each page), a frame at a time.
    await t.js(`window.seen = () => { const k = T803.k(); return ${race} ? T803.runners().map((h) => [h.tint, h.x, h.y, h.act, h.id]) : k.ecs.query('mind', 'pos').map((id) => { const p = k.ecs.get(id, 'pos'), a = k.ecs.get(id, 'activity'); return [k.ecs.get(id, 'identity')?.name ?? '?' + k.ecs.get(id, 'module')?.id, p.x, p.y, (a?.kind ?? '') + (a?.still ? ' still' : ''), id]; }); };
      window.record = (s) => { window.log = []; window.done = false; const t0 = performance.now(); const step = () => { log.push({ t: Date.now(), r: seen() }); if (performance.now() - t0 < s * 1000) requestAnimationFrame(step); else window.done = true; }; step(); }; 1`);
    console.log(t.who, 'in the world at', await t.js('T803.k().time'), 'sees', JSON.stringify(await t.js('seen().map((s) => s[0])')));
  }
  if (race) for (let i = 0; i < 400 && !(await two[0].js(`seen().length > 0 && seen().every((h) => h[3] === 'run')`)); i++) await sleep(500);
  for (const t of two) await t.js(`record(${seconds})`);
  // The photos when somebody walks close to the master, at least three seconds one from the other.
  let shots = 0, last = 0;
  for (let i = 0; i < seconds * 4 && shots < 3; i++) {
    await sleep(250);
    if (Date.now() - last < 3000 || !(await two[0].js(`seen().some((s) => !/still|stand/.test(s[3]) && Math.hypot(s[1] - T803.k().wandererCarpet().x, s[2] - T803.k().wandererCarpet().y) < 4)`))) continue;
    last = Date.now();
    shots++;
    await Promise.all(two.map((t) => t.shot(`${race ? 'corsa' : 'gente'}-${shots}-${t.who}`)));
  }
  for (const t of two) for (let i = 0; i < 300 && !(await t.js('window.done')); i++) await sleep(1000);
  const logs = await Promise.all(two.map((t) => t.js('JSON.stringify(log)').then(JSON.parse)));
  two.forEach((t, n) => {
    const log = logs[n], gaps = log.slice(1).map((b, i) => b.t - log[i].t).sort((a, b) => a - b);
    const path = {}, last = {};
    let jumps = 0, longest = 0;
    const where = [];
    for (const l of log) for (const [name, x, y, , id] of l.r) {
      const p = last[id];
      if (p) {
        const d = Math.hypot(x - p.x, y - p.y), dt = (l.t - p.t) / 1000;
        path[name] = (path[name] ?? 0) + d;
        longest = Math.max(longest, d);
        // A jump: over a third of a tile beyond what the fastest walks in that time.
        if (dt < 1 && d > FAST * dt + 0.33) jumps++, where.push(`${((l.t - log[0].t) / 1000).toFixed(2)} s ${name} ${p.x.toFixed(2)},${p.y.toFixed(2)} → ${x.toFixed(2)},${y.toFixed(2)} in ${Math.round(dt * 1000)} ms`);
      }
      last[id] = { x, y, t: l.t };
    }
    console.log(t.who, JSON.stringify({ frames: log.length, frame: { median: gaps[gaps.length >> 1], max: gaps.at(-1) }, longest: +longest.toFixed(2), jumps, path: Object.fromEntries(Object.entries(path).map(([k, v]) => [k, +v.toFixed(1)])), errors: t.errors.slice(0, 5) }));
    for (const w of where.slice(0, 12)) console.log('   jump', w);
  });
  const apart = [];
  let j = 0, onlyOne = 0;
  for (const a of logs[0]) {
    while (j < logs[1].length - 1 && logs[1][j].t < a.t) j++;
    const b = logs[1][j];
    if (Math.abs(b.t - a.t) > 40) continue;
    for (const [name, x, y] of a.r) {
      // Two of the same trade nobody has met yet have the same name: the nearest.
      const d = Math.min(...b.r.filter((s) => s[0] === name).map((q) => Math.hypot(x - q[1], y - q[2])));
      if (Number.isFinite(d)) apart.push(d);
      else onlyOne++;
    }
  }
  apart.sort((a, b) => a - b);
  console.log('apart, at the same moment:', JSON.stringify({ compared: apart.length, onlyInOne: onlyOne, median: apart[apart.length >> 1], p95: apart[Math.floor(apart.length * 0.95)], max: apart.at(-1) }));
  console.log('faults', JSON.stringify(await Promise.all(two.map((t) => t.js('T803.faults()')))));
} finally {
  await Promise.all(two.map((t) => t.b.close?.()));
}
process.exit(0);
