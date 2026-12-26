// T830: what one reads over the people, where they sleep, and the two doors of the game, in a headless Chrome with the GPU of this machine. The development
// server up in its turn (`npx vite --port <n> --strictPort`), the universes copied in `universes/`.
//   node lab/banco/sonno/browser.mjs http://localhost:<port> gente <universe> <x,y> <folder> <name of the photos> [--chi "nome"] [--ore day,evening,night]
//   node lab/banco/sonno/browser.mjs http://localhost:<port> lobby <universe> <folder> [--minuti 10]      alone: the title, the lobby open, then in
//   node lab/banco/sonno/browser.mjs http://localhost:<port> molti <universe> <wanderer> <folder>          many (prepara.mjs of ../gente-cammina): lobby, then in
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { checkLocal, launch, sleep } from '../../../tools/vesti/cdp.mjs';

const argv = process.argv.slice(2);
const flag = (name, or) => {
  const i = argv.indexOf(name);
  return i < 0 ? or : argv.splice(i, 2)[1];
};
const who = flag('--chi'), hours = flag('--ore', 'day,evening,night').split(','), minutes = Number(flag('--minuti', 10));
const [base, what, universe, ...rest] = argv;
checkLocal(base);
const out = what === 'lobby' ? rest[0] : rest[1];
mkdirSync(out, { recursive: true });
const b = await launch({ width: 1600, height: 900, flags: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const { page } = b, errors = [];
const js = async (expression) => {
  const r = await page.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
const shot = async (file) => writeFileSync(path.join(out, `${file}.jpg`), Buffer.from((await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 })).data, 'base64'));
const until = async (expression, tries = 240) => {
  for (let i = 0; i < tries; i++) {
    if (await js(expression).catch(() => false)) return true;
    await sleep(500);
  }
  await shot('mai');
  throw new Error(`never: ${expression}; errors ${JSON.stringify(errors.slice(0, 6))}`);
};
/** The button of the lobby that goes in, by its words: the first one of its kind is OpenRouter's, which leads out of this machine. */
const enter = async () => {
  await js(`(() => { const b = [...document.querySelectorAll('#lobby button')].find((x) => x.textContent === 'Entra nel mondo' && !x.disabled); if (!b) throw new Error('no way in: ' + [...document.querySelectorAll('#lobby button')].map((x) => x.textContent + (x.disabled ? ' (off)' : '')).join(', ')); b.id = 'enter-now'; return 1; })()`);
  await click('#enter-now');
};
const click = async (selector) => {
  const at = await js(`(() => { const e = document.querySelector('${selector}'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: 1 });
};
/** The mouse over a point of the world (carpet space): the label of who is there. */
const hover = async (x, y) => {
  const m = await js(`(() => { const v = window.view, o = window.quine.offset(), rx = ${x} - o.ox, ry = ${y} - o.oy; let best = [0, 0, 1e9]; for (let step = 80, cx = 800, cy = 450, span = 800; step >= 1; step /= 4, span = step * 6) { const [bx, by] = best[2] < 1e9 ? best : [cx, cy]; for (let sy = by - span; sy <= by + span; sy += step) for (let sx = bx - span; sx <= bx + span; sx += step) { const q = v.toReal(sx, sy), d = Math.hypot(q.x - rx, q.y - ry); if (d < best[2]) best = [sx, sy, d]; } } return best; })()`);
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: m[0], y: m[1] });
  await sleep(400);
  return js(`(() => { const t = document.querySelector('#tooltip, .tooltip, #tip'); return t && !t.hidden ? t.innerText : ''; })()`);
};
try {
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  page.on('Runtime.exceptionThrown', (e) => errors.push(e.exceptionDetails.exception?.description ?? e.exceptionDetails.text));
  page.on('Runtime.consoleAPICalled', (e) => e.type === 'error' && errors.push(e.args.map((a) => a.value ?? a.description).join(' ')));
  if (what === 'lobby') {
    await page.send('Page.navigate', { url: `${base}/?offline&lobby&formecache&universo=${universe}` });
    await until('!!window.quine?.corona');
    const see = `(() => { const k = window.quine, n = k.needs(); return { title: !document.querySelector('#intro').hidden, lobby: !document.querySelector('#lobby').hidden, held: k.worldHeld, time: +k.time.toFixed(2), hunger: +n.hunger.toFixed(3), thirst: +n.thirst.toFixed(3), health: n.health, dead: !!k.dead, loaded: k.chunks.size, places: [...k.chunks.values()].filter((c) => c.stage === 'planned').length, forms: k.ecs.query('structure', 'form').filter((id) => { const f = k.ecs.get(id, 'form'); return k.forms.ready(f.model, f.seed, f.tint, f.stratum); }).length, people: k.ecs.query('mind', 'pos').map((id) => k.ecs.get(id, 'pos')).reduce((s, p) => +(s + p.x + p.y).toFixed(2), 0) }; })()`;
    console.log('title', JSON.stringify(await js(see)));
    await sleep(20000);
    console.log('title, 20 s', JSON.stringify(await js(see)));
    await shot('lobby-titolo');
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter' });
    await until(`!document.querySelector('#lobby').hidden && document.querySelector('#intro').hidden`);
    for (let m = 0; m <= minutes; m++) {
      console.log('lobby,', m, 'min', JSON.stringify(await js(see)));
      if (m === minutes) await shot('lobby-aperta');
      else await sleep(60000);
    }
    await enter();
    await until('!window.quine.worldHeld');
    console.log('in', JSON.stringify(await js(see)));
    await sleep(20000);
    console.log('in, 20 s', JSON.stringify(await js(see)));
    await shot('lobby-dentro');
  } else if (what === 'molti') {
    await page.send('Page.navigate', { url: `${base}/?offline&universo=${universe}&viandante=${rest[0]}` });
    await until(`!document.querySelector('#lobby').hidden && !!document.querySelector('#lobby button.primary')`);
    await shot(`molti-${rest[0]}-lobby`);
    const t0 = Date.now();
    await enter();
    await until(`!!(window.rune?.k ?? window.session?.k)?.needs?.()`);
    const see = `(() => { const t = window.session ?? window.rune, k = t.k, n = k.needs(); return { title: !document.querySelector('#intro').hidden, lobby: !document.querySelector('#lobby').hidden, loading: !document.querySelector('#loading').hidden, master: !!t.session?.master, time: +k.time.toFixed(1), needs: Object.fromEntries(Object.entries(n).filter(([, v]) => typeof v === 'number').map(([q, v]) => [q, +v.toFixed(2)])) }; })()`;
    for (const s of [0, 5, 20]) {
      await sleep(s * 1000);
      console.log(`${rest[0]}, ${((Date.now() - t0) / 1000).toFixed(1)} s after the click`, JSON.stringify(await js(see)));
      if (s === 0) await shot(`molti-${rest[0]}-subito`);
    }
    // Who is near, as the mirror says them.
    console.log(JSON.stringify(await js(`(() => { const k = (window.session ?? window.rune).k, o = k.offset(); return k.ecs.query('mind', 'pos').slice(0, 12).map((id) => { const p = k.ecs.get(id, 'pos'), h = k.hoverAt(p.x - o.ox, p.y - o.oy); return [h?.name, h?.extra, JSON.stringify(k.ecs.get(id, 'activity') ?? null)]; }); })()`)));
    await shot(`molti-${rest[0]}-dentro`);
  } else {
    const [x, y] = rest[0].split(',').map(Number), name = rest[2];
    await page.send('Page.navigate', { url: `${base}/?skip&offline&formecache&universo=${universe}` });
    await until('!!window.quine?.corona');
    await js(`(() => {
      const k = window.quine, e = (id, c) => k.ecs.get(id, c);
      window.S = {
        go(x, y) { const c = k.carpet(); c.active = false; Object.assign(k.wandererPos(), { x: 0, y: 0 }); delete k.wandererPos().z; Object.assign(c, { ox: x, oy: y }); },
        keep() { for (const id of k.ecs.query('needs')) for (const f of ['hunger', 'thirst', 'energy', 'health', 'oxygen']) if (typeof e(id, 'needs')[f] === 'number') e(id, 'needs')[f] = 100; },
        waiting: () => k.ecs.query('structure', 'form').filter((id) => { const f = e(id, 'form'); return !k.forms.ready(f.model, f.seed, f.tint, f.stratum); }).length + [...k.chunks.values()].filter((c) => c.stage !== 'planned').length,
        phase(when) { const day = k.daySeconds?.() ?? 600, n = Math.floor(k.time / day + 0.12) + 1; k.time = (n + { morning: 0, day: 0.12, evening: 0.42, night: 0.58 }[when] - 0.12) * day + 1; },
        people: () => k.ecs.query('mind', 'pos').filter((id) => !k.ecs.has(id, 'player')),
        rows: () => S.people().map((id) => { const p = e(id, 'pos'), a = e(id, 'activity'), d = k.npc.doing(id); return { id, name: e(id, 'identity')?.name ?? '?', x: +p.x.toFixed(2), y: +p.y.toFixed(2), away: +Math.hypot(p.x - ${x}, p.y - ${y}).toFixed(1), kind: e(id, 'module')?.id, act: (a?.kind ?? '-') + (a?.still ? ' still' : ''), door: +k.doorDistance(p.x, p.y).toFixed(2), text: d.text }; }).filter((r) => r.away < 40).sort((a, b) => a.away - b.away),
      };
      S.go(${x}, ${y}); setInterval(S.keep, 1000); k.daylight = () => 1; return 1;
    })()`);
    let t = 0;
    for (; t < 300 && ((await js('S.waiting()')) || t < 15); t++) await sleep(1000);
    console.log(universe, 'laid in', t, 's');
    await js(`(async () => { for (const id of S.people()) await window.quine.ensureIdentity(id); return 1; })()`);
    for (const when of hours) {
      await js(`S.phase('${when}'), 1`);
      await sleep(4000);
      const early = await js('S.rows()');
      console.log(`\n${when}, 4 s:`);
      for (const r of early.slice(0, 12)) console.log('  ', JSON.stringify(r));
      await sleep(66000);
      const rows = await js('S.rows()');
      console.log(`${when}, 70 s:`);
      for (const r of rows.slice(0, 16)) console.log('  ', JSON.stringify(r));
      // One of them, or the three nearest that are indoors asleep: the wanderer beside, the mouse over them.
      const look = who ? rows.filter((r) => r.name.includes(who)) : rows.filter((r) => /sleep still/.test(r.act)).slice(0, 4);
      for (const [n, r] of look.entries()) {
        const at = await js(`(() => { const k = window.quine; for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0, 0.6], [0.6, 0]]) if (k.free(${r.x} + dx, ${r.y} + dy, 0.2)) return [${r.x} + dx, ${r.y} + dy]; return [${r.x}, ${r.y} + 1]; })()`);
        await js(`S.go(${at[0]}, ${at[1]}), 1`);
        await sleep(2500);
        const now = await js(`(() => { const p = window.quine.ecs.get(${r.id}, 'pos'); return [p.x, p.y]; })()`);
        console.log(`   ${r.name}: «${(await hover(now[0], now[1])).replace(/\n/g, ' | ')}»`);
        if ((await js(`JSON.stringify(window.quine.hoverAt(${now[0]} - window.quine.offset().ox, ${now[1]} - window.quine.offset().oy))`)).includes('??' + '?')) console.log('      nameless:', await js(`JSON.stringify(window.quine.ecs.query('pos', 'glyph').filter((e) => Math.hypot(window.quine.ecs.get(e, 'pos').x - ${now[0]}, window.quine.ecs.get(e, 'pos').y - ${now[1]}) < 0.8).map((e) => Object.fromEntries([...window.quine.ecs.stores.entries()].filter(([, m]) => m.has(e)).map(([n, m]) => [n, m.get(e)]))))`));
        await shot(`${name}-${when}${look.length > 1 ? `-${n + 1}` : ''}`);
      }
      await js(`S.go(${x}, ${y}), 1`);
    }
    console.log('faults', JSON.stringify(await js('window.quine.faults.list().map((f) => f.key + ": " + f.message).slice(0, 8)')));
  }
  console.log('errors', JSON.stringify(errors.slice(0, 6)));
} finally {
  await b.close?.();
}
process.exit(0);
