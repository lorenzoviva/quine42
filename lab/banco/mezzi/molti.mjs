// T833, in many: two wanderers of a copy made a game of many (`node lab/banco/gente-cammina/prepara.mjs universes/<copy> <x,y> day`, x,y beside a parked vehicle), each in a headless Chrome
// of their own: `me` gets on the vehicle from its menu and drives it with real keys, `bea` stands there and looks. What `bea` sees of it frame by frame: where it is against where `me` has
// it, how far it leaps from a frame to the next, how who drives sits. The development server up in its turn (`npx vite --port <n> --strictPort`: the preview hosts no world of many).
//   node lab/banco/mezzi/molti.mjs http://localhost:<port> <copy> <folder> --cosa <word> [--tasti right:2.5,down:2,left:2.5,up:2]
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { checkLocal, launch, sleep } from '../../../tools/vesti/cdp.mjs';

const argv = process.argv.slice(2);
const flag = (name, or) => {
  const i = argv.indexOf(name);
  return i < 0 ? or : argv.splice(i, 2)[1];
};
const word = flag('--cosa', 'Utilitaria'), keys = flag('--tasti', 'left:2.5,down:2,right:2.5,up:2').split(',').map((k) => k.split(':'));
const [base, universe, out] = argv;
checkLocal(base);
mkdirSync(out, { recursive: true });
const KEYS = { up: ['KeyW', 'w'], down: ['KeyS', 's'], left: ['KeyA', 'a'], right: ['KeyD', 'd'] };

async function player(id) {
  const b = await launch({ width: 1280, height: 720, flags: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  const { page } = b, errors = [];
  const js = async (expression) => {
    const r = await page.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`${id}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
  const shot = async (file) => {
    writeFileSync(path.join(out, `${file}.jpg`), Buffer.from((await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 84 })).data, 'base64'));
    console.log('   photo', `${file}.jpg`);
  };
  const until = async (expression, tries = 360) => {
    for (let i = 0; i < tries; i++) {
      if (await js(expression).catch(() => false)) return;
      await sleep(500);
    }
    await shot(`mai-${id}`);
    throw new Error(`${id}, never: ${expression}; errors ${JSON.stringify(errors.slice(0, 6))}`);
  };
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  page.on('Runtime.exceptionThrown', (e) => errors.push(e.exceptionDetails.exception?.description ?? e.exceptionDetails.text));
  page.on('Runtime.consoleAPICalled', (e) => e.type === 'error' && errors.push(e.args.map((a) => a.value ?? a.description).join(' ')));
  await page.send('Page.navigate', { url: `${base}/?offline&universo=${universe}&viandante=${id}` });
  await until(`!document.querySelector('#lobby').hidden && [...document.querySelectorAll('#lobby button')].some((x) => x.textContent === 'Entra nel mondo' && !x.disabled)`);
  await js(`[...document.querySelectorAll('#lobby button')].find((x) => x.textContent === 'Entra nel mondo' && !x.disabled).click(), 1`);
  await until(`!!(window.session ?? window.rune)?.k?.needs?.() && document.querySelector('#lobby').hidden && document.querySelector('#loading').hidden`);
  await js(`(() => {
    const k = (window.session ?? window.rune).k, e = (id, c) => k.ecs.get(id, c), r2 = (n) => Math.round(n * 100) / 100;
    k.daylight = () => 1;
    document.head.append(Object.assign(document.createElement('style'), { textContent: '#hud, #feed, #council, #tooltip { visibility: hidden }' }));
    const title = (id) => k.modules.get(e(id, 'module')?.id)?.manifest.name ?? '';
    window.M = {
      k, track: [],
      ride: () => { const c = k.wandererCarpet(); return k.ecs.query('vehicle', 'pos').filter((id) => /${word}/i.test(title(id))).sort((a, b) => Math.hypot(e(a, 'pos').x - c.x, e(a, 'pos').y - c.y) - Math.hypot(e(b, 'pos').x - c.x, e(b, 'pos').y - c.y))[0]; },
      pose: () => { const p = k.vehiclePose(M.id); return p && { x: r2(p.x), y: r2(p.y), heading: Math.round(p.heading * 180 / Math.PI) }; },
      menu: () => k.actionsFor(M.id).map((o) => o.label),
      mine: () => { const c = k.wandererCarpet(), h = k.postureOf(k.wandererEntity); return { x: r2(c.x), y: r2(c.y), kind: h.kind, seated: h.seated, helm: k.atHelm() === M.id }; },
      others: () => k.ecs.query('remote').map((id) => { const p = e(id, 'pos'), h = k.postureOf(id); return { who: e(id, 'remote').id, x: r2(p.x), y: r2(p.y), kind: h.kind, seated: h.seated, off: M.id === undefined ? null : r2(k.hullAway(M.id, p.x, p.y)) }; }),
      /** Every frame drawn: when, where it is there, how fast it goes. */
      watch() { const f = () => { if (!M.on) return; const p = k.vehiclePose(M.id), v = e(M.id, 'vehicle'); if (p) M.track.push([performance.now(), p.x, p.y, p.heading, v?.speed ?? 0]); requestAnimationFrame(f); }; M.on = true; f(); },
    };
    return 1;
  })()`);
  const press = async (way, ms) => {
    const [code, key] = KEYS[way];
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key });
    await sleep(ms);
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key });
  };
  return { id, js, shot, until, press, errors, close: () => b.close?.() };
}

const [me, bea] = await Promise.all([player('me'), player('bea')]);
try {
  await bea.until('M.others().length > 0');
  for (const p of [me, bea]) {
    await p.until(`(M.id = M.ride()) !== undefined && !!M.pose()`);
    await p.js('(window.view ?? window.renderer)?.zoomTo?.(12), 1');
  }
  await sleep(6000);
  for (const p of [me, bea]) console.log(p.id, JSON.stringify(await p.js('[M.pose(), M.mine(), M.others(), M.menu()]')));
  await me.until(`M.menu().includes('Sali')`, 60);
  await me.js(`M.k.perform(M.id, 'board').then(() => 1)`);
  await sleep(2500);
  console.log('aboard: me', JSON.stringify(await me.js('M.mine()')), 'bea sees', JSON.stringify(await bea.js('[M.pose(), M.others(), M.menu()]')));
  await bea.shot('molti-bea-vede-chi-guida');
  for (const p of [me, bea]) await p.js('M.watch(), 1');
  for (const [i, [way, s]] of keys.entries()) {
    const going = me.press(way, Number(s) * 1000);
    await sleep(Number(s) * 700);
    if (i === 1) await bea.shot('molti-bea-vede-in-corsa');
    await going;
    const [a, b] = await Promise.all([me.js('M.pose()'), bea.js('M.pose()')]);
    console.log(`  «${way}» ${s} s: me ${JSON.stringify(a)}, bea ${JSON.stringify(b)}, apart ${Math.hypot(a.x - b.x, a.y - b.y).toFixed(2)}`);
  }
  await sleep(2500);
  for (const p of [me, bea]) {
    const t = await p.js('M.on = false, M.track');
    let leap = 0, worst = 0, way = 0, back = 0;
    for (let i = 1; i < t.length; i++) {
      const d = Math.hypot(t[i][1] - t[i - 1][1], t[i][2] - t[i - 1][2]), dt = (t[i][0] - t[i - 1][0]) / 1000, over = d - Math.max(Math.abs(t[i][4]), Math.abs(t[i - 1][4])) * dt;
      way += d;
      worst = Math.max(worst, over);
      if (over > 0.3) leap++;
      if (dt > 0.1) back++;
    }
    console.log(`${p.id}: ${t.length} frames, ${way.toFixed(1)} tiles, ${leap} leaps over 0.3, the farthest ${worst.toFixed(2)} over its own way, ${back} frames longer than a tenth of a second; errors ${JSON.stringify(p.errors.slice(0, 3))}`);
  }
  console.log('at the end: me', JSON.stringify(await me.js('[M.pose(), M.mine()]')), 'bea', JSON.stringify(await bea.js('[M.pose(), M.others()]')));
  await bea.shot('molti-bea-vede-arrivato');
} finally {
  await me.close();
  await bea.close();
}
