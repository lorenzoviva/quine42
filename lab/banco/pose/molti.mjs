// T832, in many: two wanderers of a copy made a game of many (`node lab/banco/gente-cammina/prepara.mjs universes/<copy> <x,y> day`), each in a headless Chrome of their
// own: `me` sits on the nearest bench, then lies on the ground; what `bea` sees of them, and what each menu says.
//   node lab/banco/pose/molti.mjs http://localhost:<port> <copy> <folder>
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { checkLocal, launch, sleep } from '../../../tools/vesti/cdp.mjs';

const [base, universe, out] = process.argv.slice(2);
checkLocal(base);
mkdirSync(out, { recursive: true });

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
  const press = async (code, key, ms) => {
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key });
    await sleep(ms);
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key });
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
    const name = (id) => (id === undefined ? undefined : (e(id, 'fitted')?.name ?? e(id, 'module')?.id ?? String(id)));
    window.M = {
      k,
      mine: () => { const c = k.wandererCarpet(), h = k.postureOf(k.wandererEntity); return { x: r2(c.x), y: r2(c.y), kind: h.kind, seated: h.seated, up: r2(h.up), on: name(e(k.wandererEntity, 'carrier')?.by) }; },
      others: () => k.ecs.query('remote').map((id) => { const p = e(id, 'pos'), h = k.postureOf(id); return { who: e(id, 'remote').id, x: r2(p.x), y: r2(p.y), kind: h.kind, seated: h.seated, up: r2(h.up), on: name(e(id, 'carrier')?.by) }; }),
      benches: () => { const c = k.wandererCarpet(); return k.ecs.query('pos', 'form').filter((id) => /panch/i.test(name(id) + e(id, 'form').model)).map((id) => { const p = e(id, 'pos'); return { id, x: r2(p.x), y: r2(p.y), away: r2(Math.hypot(p.x - c.x, p.y - c.y)), menu: k.actionsFor(id).map((o) => o.label + (o.enabled ? '' : ' (' + o.reason + ')')) }; }).sort((a, b) => a.away - b.away).slice(0, 2); },
      people: () => { const c = k.wandererCarpet(); return k.ecs.query('mind', 'pos').filter((id) => !k.ecs.has(id, 'remote')).map((id) => { const p = e(id, 'pos'), h = k.postureOf(id); return { name: k.nameOf(id), kind: h.kind, on: name(e(id, 'carrier')?.by), away: r2(Math.hypot(p.x - c.x, p.y - c.y)) }; }).sort((a, b) => a.away - b.away).slice(0, 6); },
    };
    return 1;
  })()`);
  return { id, js, shot, until, press, errors, close: () => b.close?.() };
}

const [me, bea] = await Promise.all([player('me'), player('bea')]);
try {
  await bea.until('M.others().length > 0');
  await me.until('M.benches().length > 0 && M.benches()[0].menu.length > 1');
  await sleep(4000);
  for (const p of [me, bea]) {
    await p.js('(window.view ?? window.renderer)?.zoomTo?.(7), 1');
    console.log(p.id, JSON.stringify(await p.js('[M.mine(), M.others(), M.benches(), M.people()]')));
  }
  const bench = await me.js('M.benches()[0].id');
  await me.js(`M.k.perform(${bench}, 'sit').then(() => 1)`);
  await sleep(2500);
  console.log('\nafter «Siediti» of me');
  console.log('me ', JSON.stringify(await me.js('[M.mine(), M.benches()[0].menu]')));
  console.log('bea', JSON.stringify(await bea.js('[M.others(), M.benches()[0].menu]')));
  await me.shot('molti-me-seduto');
  await bea.shot('molti-bea-vede');
  await bea.js(`M.k.perform(M.benches()[0].id, 'sit').then(() => 1)`);
  await sleep(1500);
  console.log('bea asks for the same seat', JSON.stringify(await bea.js('M.mine()')));
  await me.press('KeyS', 's', 600);
  await sleep(1500);
  console.log('\nme pressed a way', JSON.stringify(await me.js('M.mine()')), 'bea sees', JSON.stringify(await bea.js('M.others()')));
  await me.js(`(() => { const c = M.k.wandererCarpet(); return M.k.performMenu('t:lie', -1, Math.floor(c.x), Math.floor(c.y)).then?.(() => 1) ?? 1; })()`);
  await sleep(2500);
  console.log('me lies down', JSON.stringify(await me.js('M.mine()')), 'bea sees', JSON.stringify(await bea.js('M.others()')));
  await bea.shot('molti-bea-vede-sdraiato');
  await me.press('KeyD', 'd', 600);
  await sleep(1500);
  console.log('me walks', JSON.stringify(await me.js('M.mine()')), 'bea sees', JSON.stringify(await bea.js('M.others()')));
  for (const p of [me, bea]) console.log('errors of', p.id, JSON.stringify(p.errors.slice(0, 6)));
} finally {
  await me.close();
  await bea.close();
}
process.exit(0);
