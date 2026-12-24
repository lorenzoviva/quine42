// T803: two headless Chromes, the master and Bea, look at the same race of the hippodrome: where each has every runner at the same time of the world, how
// long each step is against its time, and a photo of both. It wants the universe of prepara.ts, bound, and the development server up; the ordinary tabs closed.
//   node lab/banco/verifica-t803/corsa.mjs http://localhost:<port> <folder of the photos> [--universo aurora-molti] [--secondi 60]
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { checkLocal, launch, sleep } from '../../../tools/vesti/cdp.mjs';

const [base, out, ...rest] = process.argv.slice(2);
const opt = (name, unsaid) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : unsaid);
checkLocal(base);
mkdirSync(out, { recursive: true });
const universe = opt('--universo', 'aurora-molti'), seconds = Number(opt('--secondi', 60));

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

const two = [await open('me'), await open('bea')];
try {
  for (const t of two) {
    for (let i = 0; i < 240 && !(await t.js(`(window.session ?? window.rune)?.k?.time > 100`)); i++) await sleep(500);
    await t.js(`new Promise((r) => { const s = document.createElement('script'); s.src = '/lab/banco/verifica-t803/browser.js'; s.onload = r; document.head.append(s); })`);
    await t.js(`T803.k().daylight = () => 1; 1`);
    console.log(t.who, 'in the world at', await t.js('T803.k().time'));
  }
  // The race: at a change of the phase of the day (day 0, evening 180, night 276, morning 504 seconds of a day of 600).
  for (let i = 0; i < 600 && !(await two[0].js(`T803.runners().length > 0 && T803.runners().every((h) => h.act === 'run')`)); i++) await sleep(500);
  console.log('they run at', await two[0].js('T803.k().time'));
  for (const t of two) await t.js(`T803.record(${seconds})`);
  // The photos when the first of them is by the master, or after twenty seconds.
  for (let i = 0; i < 200 && !(await two[0].js('T803.runners().some((h) => Math.hypot(h.x - T803.k().wandererCarpet().x, h.y - T803.k().wandererCarpet().y) < 5)')); i++) await sleep(100);
  await Promise.all(two.map((t) => t.shot(`corsa-${t.who}`)));
  for (const t of two) for (let i = 0; i < 200 && !(await t.js('T803.done')); i++) await sleep(1000);
  const logs = await Promise.all(two.map((t) => t.js('JSON.stringify(T803.log)').then(JSON.parse)));
  two.forEach((t, n) => {
    const log = logs[n].filter((l) => l.r.length), gaps = log.slice(1).map((b, i) => b.t - log[i].t).sort((a, b) => a - b);
    const steps = [];
    let jumps = 0;
    for (let i = 1; i < log.length; i++) for (const [id, x, y] of log[i].r) {
      const p = log[i - 1].r.find((q) => q[0] === id);
      if (!p) continue;
      const d = Math.hypot(x - p[1], y - p[2]), dt = (log[i].t - log[i - 1].t) / 1000;
      steps.push(d);
      // A jump: over a third of a tile beyond what the fastest of them (5 tiles a second) runs in that time.
      if (d > 5.2 * dt + 0.33) jumps++;
    }
    console.log(t.who, JSON.stringify({ samples: log.length, runners: [...new Set(log.map((l) => l.r.length))], frame: { median: gaps[gaps.length >> 1], max: gaps.at(-1) }, longestStep: Math.max(...steps), jumps, errors: t.errors.slice(0, 5) }));
  });
  // The same runner in the two pages at the same moment of this machine (each page has a clock of the world of its own, a few tenths apart): the ids are of
  // each page, the order is the same.
  const apart = [];
  let j = 0;
  for (const a of logs[0]) {
    while (j < logs[1].length - 1 && logs[1][j].t < a.t) j++;
    const b = logs[1][j];
    if (Math.abs(b.t - a.t) > 40 || a.r.length !== b.r.length) continue;
    a.r.forEach((h, n) => apart.push(Math.hypot(h[1] - b.r[n][1], h[2] - b.r[n][2])));
  }
  apart.sort((a, b) => a - b);
  console.log('apart, at the same moment:', JSON.stringify({ compared: apart.length, median: apart[apart.length >> 1], p95: apart[Math.floor(apart.length * 0.95)], max: apart.at(-1) }));
  console.log('faults', JSON.stringify(await Promise.all(two.map((t) => t.js('T803.faults()')))));
  writeFileSync(path.join(out, 'corsa.json'), JSON.stringify(logs));
} finally {
  await Promise.all(two.map((t) => t.b.close?.()));
}
process.exit(0);
