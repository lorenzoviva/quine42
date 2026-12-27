// T833: a vehicle of a copy driven round a whole block in the game, in a headless Chrome with the GPU of this machine, with real keys and a real mouse. The preview up in its turn
// (`npx vite preview --port <n> --strictPort`), the universes copied in `universes/`. `isolato.ts` finds the block and prints this line.
//   node lab/banco/mezzi/browser.mjs http://localhost:<port> <universe> <folder> --cosa <word of its name> --a x,y --giro x0,y0,x1,y1 [--giri 1] [--sinistra] [--zoom 13] [--nome auto] [--solo-foto]
// One stands beside it, chooses «Sali» from its menu with the right button of the mouse, turns the camera so many quarters with the key `,`, holds the key of each street and at the corners
// the next one; a photo parked, one at the wheel, one on every side; then «Scendi». Printed: how long each side took, what the world said, how many frames a second, the errors.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { checkLocal, launch, sleep } from '../../../tools/vesti/cdp.mjs';

const argv = process.argv.slice(2);
const flag = (name, or) => {
  const i = argv.indexOf(name);
  return i < 0 ? or : argv.splice(i, 2)[1];
};
const has = (name) => argv.includes(name) && !!argv.splice(argv.indexOf(name), 1);
const word = flag('--cosa'), [ax, ay] = flag('--a').split(',').map(Number), round = flag('--giro')?.split(',').map(Number), turns = Number(flag('--giri', 0)), zoom = Number(flag('--zoom', 13));
const left = has('--sinistra'), photosOnly = has('--solo-foto'), name = flag('--nome', word.toLowerCase().replace(/[^a-z]+/g, '-'));
const [base, universe, out] = argv;
checkLocal(base);
mkdirSync(out, { recursive: true });
const b = await launch({ width: 1600, height: 900, flags: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const { page } = b, errors = [];
const js = async (expression) => {
  const r = await page.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
const shot = async (file) => {
  writeFileSync(path.join(out, `${file}.jpg`), Buffer.from((await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 84 })).data, 'base64'));
  console.log('   photo', `${file}.jpg`);
};
const until = async (expression, tries = 240) => {
  for (let i = 0; i < tries; i++) {
    if (await js(expression).catch(() => false)) return true;
    await sleep(500);
  }
  await shot('mai');
  throw new Error(`never: ${expression}; errors ${JSON.stringify(errors.slice(0, 6))}`);
};
const KEYS = { up: ['KeyW', 'w'], down: ['KeyS', 's'], left: ['KeyA', 'a'], right: ['KeyD', 'd'] };
const down = (way) => page.send('Input.dispatchKeyEvent', { type: 'keyDown', code: KEYS[way][0], key: KEYS[way][1] });
const up = (way) => page.send('Input.dispatchKeyEvent', { type: 'keyUp', code: KEYS[way][0], key: KEYS[way][1] });
const mouse = async (x, y, button = 'left') => {
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await sleep(150);
  for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button, clickCount: 1 });
  await sleep(500);
};
/** Where a point of the world is on the screen: looked for on the ground, coarser to finer. */
const screen = (x, y) =>
  js(`(() => { const v = window.view, o = window.quine.offset(), rx = ${x} - o.ox, ry = ${y} - o.oy; let best = [800, 450, 1e9]; for (let step = 80, span = 800; step >= 1; step /= 4, span = step * 6) { const [bx, by] = best; for (let sy = Math.max(0, by - span); sy <= Math.min(899, by + span); sy += step) for (let sx = Math.max(0, bx - span); sx <= Math.min(1599, bx + span); sx += step) { const q = v.toReal(sx, sy), d = Math.hypot(q.x - rx, q.y - ry); if (d < best[2]) best = [sx, sy, d]; } } return best; })()`);
/** The menu of the vehicle with the right button on a point of it, then one of its lines. */
const choose = async (label, photo) => {
  const at = await js(`M.near(${label === 'Sali' ? 0.5 : 0})`), s = await screen(at[0], at[1]);
  await mouse(s[0], s[1], 'right');
  const lines = await js(`[...document.querySelectorAll('#actions button')].filter(() => !document.querySelector('#actions').hidden).map((b) => b.textContent.trim())`);
  console.log(`   menu at ${s[0]},${s[1]} (${s[2].toFixed(2)} away): ${JSON.stringify(lines)}`);
  if (photo) await shot(photo);
  const box = await js(`(() => { const e = [...document.querySelectorAll('#actions button')].find((b) => b.textContent.includes('${label}') && !b.classList.contains('disabled')); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  if (!box) return console.log(`   no «${label}» in the menu`), false;
  await mouse(box[0], box[1]);
  return true;
};
try {
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  page.on('Runtime.exceptionThrown', (e) => errors.push(e.exceptionDetails.exception?.description ?? e.exceptionDetails.text));
  page.on('Runtime.consoleAPICalled', (e) => e.type === 'error' && errors.push(e.args.map((a) => a.value ?? a.description).join(' ')));
  await page.send('Page.navigate', { url: `${base}/?skip&offline&formecache&universo=${universe}` });
  await until('!!window.quine?.corona');
  await js(`(() => {
    const k = window.quine, e = (id, c) => k.ecs.get(id, c);
    window.said = []; window.bumps = 0; window.frames = 0;
    for (const n of ['ui:message', 'ui:dialog']) k.bus.on(n, (m) => said.push(m.text));
    k.bus.on('vehicle:bumped', () => bumps++);
    const count = () => (frames++, requestAnimationFrame(count)); count();
    window.M = {
      go(x, y) { const c = k.carpet(); c.active = false; Object.assign(k.wandererPos(), { x: 0, y: 0 }); delete k.wandererPos().z; Object.assign(c, { ox: x, oy: y }); },
      keep() { for (const id of k.ecs.query('needs')) for (const f of ['hunger', 'thirst', 'energy', 'health', 'oxygen']) if (typeof e(id, 'needs')[f] === 'number') e(id, 'needs')[f] = 100; },
      waiting: () => k.ecs.query('structure', 'form').filter((id) => { const f = e(id, 'form'); return !k.forms.ready(f.model, f.seed, f.tint, f.stratum); }).length + [...k.chunks.values()].filter((c) => c.stage !== 'planned').length,
      title: (id) => k.modules.get(e(id, 'module')?.id)?.manifest.name ?? '',
      find(re, x, y) { return k.ecs.query('vehicle', 'pos').filter((id) => re.test(M.title(id))).sort((a, b) => Math.hypot(e(a, 'pos').x - x, e(a, 'pos').y - y) - Math.hypot(e(b, 'pos').x - x, e(b, 'pos').y - y))[0]; },
      /** A point of it near the one who looks, so far along it: where one clicks. */
      near(t) { const p = e(M.id, 'pos'), h = e(M.id, 'vehicle').heading, l = k.hullOf(M.id).length * t * 0.6; return [p.x - Math.sin(h) * l, p.y - Math.cos(h) * l]; },
      free(x, y, r0 = 0) { for (let r = r0; r < 4; r += 0.25) for (let a = 0; a < 6.28; a += 0.4) { const u = x + Math.cos(a) * r, v = y + Math.sin(a) * r; if (k.bodyFree(u, v, 0.22, k.floorAt(u, v))) return [u, v]; } return [x, y]; },
      see() { const p = e(M.id, 'pos'), v = e(M.id, 'vehicle'), h = k.postureOf(k.wandererEntity); return { x: +p.x.toFixed(2), y: +p.y.toFixed(2), heading: Math.round(v.heading * 180 / Math.PI), speed: +v.speed.toFixed(1), helm: v.helm, sits: h.kind, up: h.up && +h.up.toFixed(2), bumps, model: e(M.id, 'form').model }; },
    };
    setInterval(M.keep, 1000); k.daylight = () => 1;
    document.head.append(Object.assign(document.createElement('style'), { textContent: '#hud, #feed, #council, #tooltip { visibility: hidden }' }));
    return 1;
  })()`);
  const go = async (x, y) => (await js(`M.go(${x}, ${y}), 1`), await sleep(600));
  await go(ax, ay);
  for (let t = 0; t < 300 && ((await js('M.waiting()')) || t < 10); t++) await sleep(1000);
  await until(`(M.id = M.find(/${word}/i, ${ax}, ${ay})) !== undefined`);
  await js(`(async () => { const f = window.quine.ecs.get(M.id, 'form'); await window.quine.forms.wait(f.model, f.seed, f.tint); return 1; })()`);
  const spot = await js(`(() => { const p = window.quine.ecs.get(M.id, 'pos'); return M.free(p.x, p.y, 1); })()`);
  await go(spot[0], spot[1]);
  await js(`view.zoomTo(${zoom}), 1`);
  await sleep(2500);
  console.log(universe, await js('M.title(M.id)'), JSON.stringify(await js('M.see()')));
  await shot(`${name}-parcheggiato`);
  if (!(await choose('Sali', `${name}-menu`))) throw new Error('not boarded');
  await sleep(1500);
  console.log('   aboard', JSON.stringify(await js('M.see()')), JSON.stringify(await js('said')));
  await js(`view.zoomTo(${zoom}), 1`);
  await sleep(1200);
  await shot(`${name}-alla-guida`);
  for (let i = 0; i < turns; i++) {
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'Comma', key: ',' });
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'Comma', key: ',' });
    await sleep(900);
  }
  if (turns) await shot(`${name}-camera-girata`);
  if (round && !photosOnly) {
    const [X0, Y0, X1, Y1] = round, p = await js('M.see()');
    const sides = left ? [['down', Y1], ['right', X1], ['up', Y0], ['left', X0]] : [['right', X1], ['down', Y1], ['left', X0], ['up', Y0]];
    const line = (w) => ({ right: left ? Y1 : Y0, left: left ? Y0 : Y1, down: left ? X0 : X1, up: left ? X1 : X0 })[w];
    const flat = (w) => w === 'right' || w === 'left';
    const first = sides.findIndex(([w]) => Math.abs((flat(w) ? p.y : p.x) - line(w)) <= 3 && (flat(w) ? p.x >= X0 - 1 && p.x <= X1 + 1 : p.y >= Y0 - 1 && p.y <= Y1 + 1));
    const route = [0, 1, 2, 3, 4].map((i) => sides[(Math.max(0, first) + i) % 4]);
    // The key of the screen that is a way of the world, the camera turned as it is now.
    const keyOf = (way) =>
      js(`(() => { const i = window.quine.input, was = new Set(i.held); for (const key of ['up', 'right', 'down', 'left']) { i.held.clear(); i.held.add(key); const only = ['up', 'right', 'down', 'left'].filter((a) => i.isHeld(a)); if (only.length === 1 && only[0] === '${way}') { i.held.clear(); for (const w of was) i.held.add(w); return key; } } i.held.clear(); return null; })()`);
    const EARLY = [0.8, 0, 1.6, -0.5, 0], t0 = Date.now(), f0 = await js('frames');
    await js('bumps = 0, said.length = 0, 1');
    let held;
    for (const [i, [way, to]] of route.entries()) {
      const key = await keyOf(way), sign = way === 'right' || way === 'down' ? 1 : -1, t = Date.now();
      if (held) await up(held);
      await down((held = key));
      const end = i === 4 ? (flat(way) ? (X0 + X1) / 2 : (Y0 + Y1) / 2) : to;
      let at, seen = false;
      do {
        await sleep(40);
        at = await js('M.see()');
        const go = ((flat(way) ? at.x : at.y) - end) * sign;
        if (!seen && i < 4 && go > -(flat(way) ? X1 - X0 : Y1 - Y0) / 2 && Date.now() - t > 700) (seen = true), await shot(`${name}-${i + 1}-${way}`);
        if (go >= -EARLY[i]) break;
      } while (Date.now() - t < 45_000);
      console.log(`   ${way} with «${key}»: ${((Date.now() - t) / 1000).toFixed(1)} s, ${JSON.stringify(at)}`);
    }
    await up(held);
    const s = (Date.now() - t0) / 1000;
    console.log(`   round in ${s.toFixed(0)} s, ${await js('bumps')} bumps, ${(((await js('frames')) - f0) / s).toFixed(0)} frames a second, said ${JSON.stringify(await js('said'))}`);
    await sleep(1500);
    await shot(`${name}-arrivato`);
  }
  await choose('Scendi');
  await sleep(1500);
  await js(`view.zoomTo(${zoom}), 1`);
  await sleep(1200);
  console.log('   off', JSON.stringify(await js(`(() => { const k = window.quine, c = k.wandererCarpet(); return { helm: k.atHelm(), sits: k.postureOf(k.wandererEntity).kind, away: +k.hullAway(M.id, c.x, c.y).toFixed(2) }; })()`)), JSON.stringify(await js('said')));
  await shot(`${name}-sceso`);
  console.log('   errors', JSON.stringify(errors.slice(0, 5)));
} finally {
  await b.close();
}
