// T832: who sits and who lies down, in the game, in a headless Chrome with the GPU of this machine. The preview up in its turn (`npx vite preview --port <n>
// --strictPort`), the universes copied in `universes/`.
//   node lab/banco/pose/browser.mjs http://localhost:<port> <scene> <universe> <folder> [--a x,y] [--ora evening] [--secondi 70] [--nome foto] [--zoom 9] [--chi "nome"]
//     casa      the people of a home at an hour: who is on a bed, on a chair, on the floor; the wanderer among them (--a, a point of the home; --viste "x,y,quarter,zoom;…",
//               a photo from each). More hours one after the other (--ora night,morning --secondi 100,50): the photos are of the last
//     panchina  the wanderer on the nearest bench to a point, from its menu, with the mouse; then lying on it; then up with a key
//     mezzo     the wanderer drives the nearest vehicle of a kind (--cosa vespa)
//     treno     the wanderer waits for a run beside its stop (--a), sits in its last car by the effect the judge of «Altro…: mi siedo sulla panca» gives (offline nobody
//               judges), and goes with it, the carpet on as in the game
//     prato     the wanderer sits and lies on the ground
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { checkLocal, launch, sleep } from '../../../tools/vesti/cdp.mjs';

const argv = process.argv.slice(2);
const flag = (name, or) => {
  const i = argv.indexOf(name);
  return i < 0 ? or : argv.splice(i, 2)[1];
};
const at = flag('--a')?.split(',').map(Number), hours = flag('--ora', 'evening').split(','), seconds = flag('--secondi', '70').split(',').map(Number), name = flag('--nome'), zoom = Number(flag('--zoom', 9)), who = flag('--chi'), thing = flag('--cosa', 'panchina');
const piece = argv.includes('--mobile') && !!argv.splice(argv.indexOf('--mobile'), 1);
const turn = Number(flag('--giro', 0)), views = flag('--viste')?.split(';').map((v) => v.split(',').map(Number));
const [base, scene, universe, out] = argv;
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
/** Where a point of the world is on the screen. */
const screen = (x, y) =>
  js(`(() => { const v = window.view, o = window.quine.offset(), rx = ${x} - o.ox, ry = ${y} - o.oy; let best = [0, 0, 1e9]; for (let step = 80, cx = 800, cy = 450, span = 800; step >= 1; step /= 4, span = step * 6) { const [bx, by] = best[2] < 1e9 ? best : [cx, cy]; for (let sy = by - span; sy <= by + span; sy += step) for (let sx = bx - span; sx <= bx + span; sx += step) { const q = v.toReal(sx, sy), d = Math.hypot(q.x - rx, q.y - ry); if (d < best[2]) best = [sx, sy, d]; } } return best; })()`);
const mouse = async (x, y, button = 'left') => {
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await sleep(150);
  for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button, clickCount: 1 });
  await sleep(400);
};
const menu = () => js(`[...document.querySelectorAll('#actions button')].filter((b) => !document.querySelector('#actions').hidden).map((b) => b.textContent.trim())`);
/** The menu of a thing with the right button over it, then one of its lines with the left. */
const choose = async (id, label, photo) => {
  const p = await js(`(() => { const p = window.quine.ecs.get(${id}, 'pos'); return [p.x, p.y]; })()`);
  const s = await screen(p[0], p[1]);
  await mouse(s[0], s[1], 'right');
  const lines = await menu();
  console.log('   menu', JSON.stringify(lines));
  if (photo) await shot(photo);
  const box = await js(`(() => { const e = [...document.querySelectorAll('#actions button')].find((b) => b.textContent.includes('${label}') && !b.classList.contains('disabled')); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  if (!box) return console.log(`   no «${label}» in the menu`), false;
  await mouse(box[0], box[1]);
  return true;
};
const key = async (code, k, ms = 300) => {
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: k });
  await sleep(ms);
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k });
  await sleep(400);
};
const me = () => js(`(() => { const k = window.quine, c = k.wandererCarpet(), h = k.postureOf(k.wandererEntity); return { x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +(k.wandererPos().z ?? NaN).toFixed(2), ...h, by: P.name(k.ecs.get(k.wandererEntity, 'carrier')?.by), aboard: P.name(k.aboard()) }; })()`);
try {
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  page.on('Runtime.exceptionThrown', (e) => errors.push(e.exceptionDetails.exception?.description ?? e.exceptionDetails.text));
  page.on('Runtime.consoleAPICalled', (e) => e.type === 'error' && errors.push(e.args.map((a) => a.value ?? a.description).join(' ')));
  await page.send('Page.navigate', { url: `${base}/?skip&offline&formecache&universo=${universe}` });
  await until('!!window.quine?.corona');
  await js(`(() => {
    const k = window.quine, e = (id, c) => k.ecs.get(id, c), r2 = (n) => Math.round(n * 100) / 100;
    window.said = [];
    for (const n of ['ui:message', 'ui:dialog']) k.bus.on(n, (m) => said.push(m.text));
    window.P = {
      name: (id) => (id === undefined ? undefined : (e(id, 'fitted')?.name ?? e(id, 'module')?.id ?? String(id))),
      go(x, y) { const c = k.carpet(); c.active = false; Object.assign(k.wandererPos(), { x: 0, y: 0 }); delete k.wandererPos().z; Object.assign(c, { ox: x, oy: y }); },
      keep() { for (const id of k.ecs.query('needs')) for (const f of ['hunger', 'thirst', 'energy', 'health', 'oxygen']) if (typeof e(id, 'needs')[f] === 'number') e(id, 'needs')[f] = 100; },
      waiting: () => k.ecs.query('structure', 'form').filter((id) => { const f = e(id, 'form'); return !k.forms.ready(f.model, f.seed, f.tint, f.stratum); }).length + [...k.chunks.values()].filter((c) => c.stage !== 'planned').length,
      phase(when) { const day = k.daySeconds?.() ?? 600, n = Math.floor(k.time / day + 0.12) + 1; k.time = (n + { morning: 0, day: 0.12, evening: 0.42, night: 0.58 }[when] - 0.12) * day + 1; },
      people: () => k.ecs.query('mind', 'pos').filter((id) => !k.ecs.has(id, 'player')),
      rows: (x, y, r) => P.people().map((id) => { const p = e(id, 'pos'), a = e(id, 'activity'), h = k.postureOf(id); return { id, name: e(id, 'identity')?.name ?? '?', x: r2(p.x), y: r2(p.y), away: r2(Math.hypot(p.x - x, p.y - y)), act: (a?.kind ?? '-') + (a?.still ? ' still' : ''), how: h.kind, on: h.seated ? P.name(e(id, 'carrier').by) : undefined, up: r2(h.up) }; }).filter((q) => q.away < r).sort((a, b) => a.away - b.away),
      things: (re, x, y, r) => k.ecs.query('pos', 'form').filter((id) => re.test(P.name(id) + ' ' + e(id, 'form').model)).map((id) => { const p = e(id, 'pos'); return { id, name: P.name(id), ...(k.ecs.has(id, 'fitted') ? { of: 'a building' } : {}), x: r2(p.x), y: r2(p.y), away: r2(Math.hypot(p.x - x, p.y - y)), seats: k.seatsAt(id).map((s) => s.posture + (s.taken === undefined ? '' : '!')).join(' ') }; }).filter((q) => q.away < r).sort((a, b) => a.away - b.away),
      /** Where one gets on the first seat of a thing from, as the kernel says; else a free point near its front. */
      beside(id, d = 1.1) { const own = k.ecs.has(id, 'vehicle') ? undefined : k.standBy(k.wandererEntity, id, 1); if (own) return [own.x, own.y]; const p = e(id, 'pos'), s = k.seatsAt(id)[0], yaw = s?.yaw ?? 0, o = s ?? p; for (let r = d; r < 2; r += 0.2) for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.14]) { const x = o.x + Math.sin(yaw + a) * r, y = o.y + Math.cos(yaw + a) * r; if (k.bodyFree(x, y, 0.22, k.floorAt(x, y, p.z)) && Math.abs(k.floorAt(x, y, p.z) - k.floorAt(o.x, o.y, p.z - 0.2)) < 0.6) return [x, y]; } return [p.x, p.y + 1.2]; },
      free(x, y) { for (let r = 0; r < 3; r += 0.25) for (let a = 0; a < 6.28; a += 0.4) { const u = x + Math.cos(a) * r, v = y + Math.sin(a) * r; if (k.bodyFree(u, v, 0.22, k.floorAt(u, v))) return [u, v]; } return [x, y]; },
    };
    setInterval(P.keep, 1000); k.daylight = () => 1;
    // The photos show the world: the panels of the page aside, but for the menu one chooses from.
    document.head.append(Object.assign(document.createElement('style'), { textContent: '#hud, #feed, #council, #tooltip { visibility: hidden }' }));
    return 1;
  })()`);
  const go = async (x, y) => {
    await js(`P.go(${x}, ${y}), 1`);
    await sleep(600);
  };
  const laid = async (least = 12) => {
    let t = 0;
    for (; t < 400 && ((await js('P.waiting()')) || t < least); t++) await sleep(1000);
    return t;
  };
  const [x, y] = at ?? [0, 0];
  await go(x, y);
  console.log(universe, scene, 'laid in', await laid(), 's');
  await js(`view.zoomTo(${zoom}), quine.input.turn = ${turn}, quine.input.onTurn?.(), 1`);
  if (scene === 'casa') {
    await js(`(async () => { for (const id of P.people()) await window.quine.ensureIdentity(id); return 1; })()`);
    let rows = [];
    for (const [n, hour] of hours.entries()) {
      await js(`P.phase('${hour}'), 1`);
      await sleep((seconds[n] ?? seconds.at(-1)) * 1000);
      rows = await js(`P.rows(${x}, ${y}, 9)`);
      console.log(`${hour}, ${seconds[n] ?? seconds.at(-1)} s:`);
      for (const r of rows) console.log('  ', JSON.stringify(r));
    }
    const hour = hours.at(-1);
    const seen = who ? rows.filter((r) => r.name.includes(who)) : [];
    if (seen[0]) {
      const p = await js(`P.free(${seen[0].x}, ${seen[0].y} + 0.9)`);
      await go(p[0], p[1]);
    }
    for (const [n, v] of (views ?? [undefined]).entries()) {
      if (v) {
        const p = await js(`P.free(${v[0]}, ${v[1]})`);
        await go(p[0], p[1]);
        await js(`quine.input.turn = ${v[2] ?? 0}, quine.input.onTurn?.(), view.zoomTo(${v[3] ?? zoom}), 1`);
      }
      await sleep(2500);
      await shot(`${name ?? `casa-${hour}`}${views && views.length > 1 ? `-${n + 1}` : ''}`);
    }
  } else if (scene === 'panchina') {
    // --mobile: only the pieces of a building or of its courtyards (T834).
    const near = (await js(`P.things(/${thing}/i, ${x}, ${y}, 40)`)).filter((q) => q.seats && (!piece || q.of));
    console.log('   ', JSON.stringify(near.slice(0, 6)));
    const id = near[0].id, p = await js(`P.beside(${id})`);
    await go(p[0], p[1]);
    await laid(4);
    await choose(id, 'Siediti', `${name ?? 'panchina'}-menu`);
    await sleep(1500);
    console.log('   sat', JSON.stringify(await me()), JSON.stringify(await js('said.slice(-2)')));
    await shot(`${name ?? 'panchina'}-seduto`);
    if (await choose(id, 'Sdraiati')) {
      await sleep(1500);
      console.log('   lay', JSON.stringify(await me()));
      await shot(`${name ?? 'panchina'}-sdraiato`);
    } else await key('Escape', 'Escape');
    await key('KeyS', 's');
    console.log('   up', JSON.stringify(await me()));
    await sleep(600);
    await shot(`${name ?? 'panchina'}-in-piedi`);
  } else if (scene === 'mezzo') {
    const near = await js(`P.things(/${thing}/i, ${x}, ${y}, 60)`);
    console.log('   ', JSON.stringify(near.slice(0, 6)));
    const id = near[0].id, p = await js(`P.beside(${id}, 1.3)`);
    await go(p[0], p[1]);
    await laid(4);
    await choose(id, 'Sali');
    await sleep(1500);
    console.log('   at', JSON.stringify(await me()), JSON.stringify(await js('said.slice(-2)')));
    // The camera draws back at the helm: near again.
    await js(`view.zoomTo(${zoom}), 1`);
    await sleep(500);
    await shot(`${name ?? 'mezzo'}-alla-guida`);
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyD', key: 'd' });
    await sleep(1800);
    console.log('   going', JSON.stringify(await me()));
    await shot(`${name ?? 'mezzo'}-in-corsa`);
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyD', key: 'd' });
  } else if (scene === 'treno') {
    const runs = `quine.runsSeen().map((r) => ({ key: r.key, standing: r.now.standing, open: r.now.open, left: +r.now.left.toFixed(1), cars: r.cars.map((id) => id && [id, +quine.ecs.get(id, 'pos').x.toFixed(1), +quine.ecs.get(id, 'pos').y.toFixed(1)]), stops: r.stops.map((s) => [+s.x.toFixed(1), +s.y.toFixed(1), Math.round(s.wait)]) }))`;
    console.log('   ', JSON.stringify(await js(runs)));
    // A run standing open near the wanderer: by its last car.
    await until(`quine.runsSeen().some((r) => r.now.standing && r.now.open && r.cars.at(-1) && Math.hypot(quine.ecs.get(r.cars.at(-1), 'pos').x - quine.wandererCarpet().x, quine.ecs.get(r.cars.at(-1), 'pos').y - quine.wandererCarpet().y) < 26)`, 700);
    const coach = await js(`quine.runsSeen().find((r) => r.now.standing && r.now.open && r.cars.at(-1) && Math.hypot(quine.ecs.get(r.cars.at(-1), 'pos').x - quine.wandererCarpet().x, quine.ecs.get(r.cars.at(-1), 'pos').y - quine.wandererCarpet().y) < 26).cars.at(-1)`);
    const p = await js(`(() => { const p = quine.ecs.get(${coach}, 'pos'), h = quine.ecs.get(${coach}, 'vehicle').heading; for (const d of [1.7, -1.7, 2, -2, 2.3, -2.3]) { const x = p.x + Math.cos(h) * d, y = p.y - Math.sin(h) * d; if (quine.bodyFree(x, y, 0.22, quine.floorAt(x, y))) return [x, y]; } return [p.x + 2, p.y]; })()`);
    await go(p[0], p[1]);
    console.log('   carriage', coach, JSON.stringify(await js(`quine.actionsFor(${coach}).map((o) => o.label + (o.enabled ? '' : ' (' + o.reason + ')'))`)), JSON.stringify(await js(`quine.seatsAt(${coach}).map((s) => s.posture)`)));
    await js(`quine.applyEffects([{ type: 'posture', posture: 'sit' }], ${coach}), quine.carpet().active = true, 1`);
    await sleep(800);
    console.log('   «Altro…: mi siedo»', JSON.stringify(await me()), JSON.stringify(await js('said.slice(-2)')));
    await shot(`${name ?? 'treno'}-seduto-alla-fermata`);
    const from = await js(`(() => { const p = quine.ecs.get(${coach}, 'pos'); return [p.x, p.y]; })()`);
    const gone = `Math.hypot(quine.ecs.get(${coach}, 'pos').x - ${from[0]}, quine.ecs.get(${coach}, 'pos').y - ${from[1]})`;
    await until(`${gone} > 3`, 400);
    for (let i = 1; i <= 3; i++) {
      await sleep(3500);
      const q = await js(`(() => { const p = quine.ecs.get(${coach}, 'pos'), c = quine.wandererCarpet(), s = quine.seatsAt(${coach}).find((s) => s.taken === quine.wandererEntity); return [${gone}, s ? Math.hypot(c.x - s.x, c.y - s.y) : -1, quine.runsSeen().find((r) => r.cars.includes(${coach}))?.now.speed ?? 0]; })()`);
      console.log(`   on its way ${i}: ${q[0].toFixed(1)} tiles from the stop, speed ${q[2].toFixed(2)}, ${q[1] < 0 ? 'on no seat' : `${q[1].toFixed(3)} from their seat`}`, JSON.stringify(await me()));
      await shot(`${name ?? 'treno'}-in-corsa-${i}`);
    }
    await js(`quine.perform(${coach}, 'release').then(() => 1)`);
    await sleep(1200);
    console.log('   up, on its way', JSON.stringify(await me()));
    await shot(`${name ?? 'treno'}-in-piedi-sul-pianale`);
  } else if (scene === 'prato') {
    for (const [id, file] of [['t:sit', 'per-terra-seduto'], ['t:lie', 'per-terra-sdraiato']]) {
      await js(`(() => { const c = quine.wandererCarpet(); return quine.performMenu('${id}', -1, Math.floor(c.x), Math.floor(c.y)); })()`);
      await sleep(1500);
      console.log('  ', id, JSON.stringify(await me()));
      await shot(`${name ? `${name}-` : ''}${file}`);
    }
    await key('KeyD', 'd', 700);
    console.log('   walking', JSON.stringify(await me()));
  }
  console.log('faults', JSON.stringify(await js('window.quine.faults.list().map((f) => f.key + ": " + f.message).slice(0, 8)')));
  console.log('errors', JSON.stringify(errors.slice(0, 6)));
} finally {
  await b.close?.();
}
process.exit(0);
