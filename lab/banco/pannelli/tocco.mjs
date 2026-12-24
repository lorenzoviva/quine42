// T782 (ADR-0430): the panels with fingers, on the screen of a phone on its side (844 × 390), in a headless Chrome of its own with real touches
// (`Input.dispatchTouchEvent`). It wants the universe of prepara.mjs and a server of this worktree already up.
//
//   node lab/banco/pannelli/tocco.mjs http://localhost:<porta> <cartella delle schermate> [--alto 390] [--largo 844]
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { checkLocal, launch, sleep } from '../../../tools/vesti/cdp.mjs';

const [base, out, ...rest] = process.argv.slice(2);
const opt = (name, unsaid) => (rest.includes(name) ? Number(rest[rest.indexOf(name) + 1]) : unsaid);
const width = opt('--largo', 844), height = opt('--alto', 390);
checkLocal(base);
mkdirSync(out, { recursive: true });

const b = await launch({ width, height, flags: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const { page } = b;
const js = async (expression) => {
  const r = await page.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(`${expression.slice(0, 80)}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
  return r.result.value;
};
const shot = async (name) => {
  const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  writeFileSync(path.join(out, `${name}.jpg`), Buffer.from(data, 'base64'));
  console.log(`${name}.jpg`);
};
const finger = (type, x, y) => page.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
/** A finger on an element (the first of a selector, or its n-th), for `ms`. */
const tap = async (selector, ms = 60, n = 0) => {
  const at = await js(`(() => { const e = document.querySelectorAll(${JSON.stringify(selector)})[${n}]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, seen: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth, w: Math.round(r.width), h: Math.round(r.height) }; })()`);
  if (!at) throw new Error(`niente «${selector}» sulla pagina`);
  await finger('touchStart', at.x, at.y);
  await sleep(ms);
  await finger('touchEnd');
  await sleep(250);
  return at;
};
const failed = [];
const check = (what, ok, more = '') => {
  console.log(`${ok ? 'sì' : 'NO'}  ${what}${more ? ` (${more})` : ''}`);
  if (!ok) failed.push(what);
};

try {
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const errors = [];
  page.on('Runtime.exceptionThrown', (e) => errors.push(e.exceptionDetails.exception?.description ?? e.exceptionDetails.text));
  await page.send('Page.navigate', { url: `${base}/?skip&offline&universo=prova-pannelli` });
  for (let i = 0; i < 180 && !(await js('!!window.quine?.corona && window.quine.time > 0')); i++) await sleep(500);
  await sleep(4000);
  await js(`(() => { const k = window.quine; k.carpet().active = false; window.near = (module, dy) => { const id = k.ecs.query('module').find((e) => k.ecs.get(e, 'module').id === module); const p = k.ecs.get(id, 'pos'), w = k.wandererPos(); Object.assign(k.carpet(), { ox: p.x - w.x, oy: p.y + dy - w.y }); return id; }; window.near('obj.terminal', 1.1); })()`);
  await sleep(1500);
  // From the scene: the button E, the menu, «Usa».
  await tap('#touch .pad .key-keye');
  await sleep(600);
  await shot('tocco-1-menu');
  await js(`[...document.querySelectorAll('#actions button')].find((x) => x.textContent.includes('Usa'))?.setAttribute('data-usa', '')`);
  await tap('#actions button[data-usa]');
  await sleep(500);
  check('il terminale si apre dal pulsante E e dal menu', (await js('window.quine.panelOpen()?.panel')) === 'terminal');
  check('la pagina è quella di un dito', await js(`document.documentElement.classList.contains('touch')`));
  check('nessuna riga prende la tastiera da sé', await js(`!document.activeElement?.classList.contains('uiline')`));
  const line = await tap('#inventory .uiline');
  check('la riga si tocca', (await js(`document.activeElement?.classList.contains('uiline')`)) && line.h >= 47, `${line.w} × ${line.h}`);
  await page.send('Input.insertText', { text: 'elenco' });
  const send = await tap('#inventory .uisend');
  await sleep(200);
  check('la riga parte col suo pulsante', String(await js(`window.quine.panelFields()['terminal.screen']`)).includes('> elenco'), `${send.w} × ${send.h}`);
  await shot('tocco-2-terminale');
  await page.send('Input.insertText', { text: 'labirinto' });
  await tap('#inventory .uisend');
  await sleep(400);
  check('il labirinto si apre', (await js('window.quine.panelOpen()?.panel')) === 'maze');
  await shot('tocco-3-labirinto');
  const seen = await js(`(() => { const box = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) }; }; return { grid: box('#inventory .uigrid'), keys: box('#inventory .uikeys'), h: innerHeight, w: innerWidth }; })()`);
  check('la griglia e i suoi tasti stanno insieme sullo schermo', seen.grid.top >= 0 && seen.grid.bottom <= seen.h && seen.keys.top >= 0 && seen.keys.bottom <= seen.h && seen.keys.right <= seen.w, JSON.stringify(seen));
  const steps = () => js(`window.quine.panelFields()['maze.steps']`);
  const key = await tap('#inventory .key-right');
  check('un tasto muove il segno', (await steps()) === 1, `${key.w} × ${key.h}`);
  await tap('#inventory .key-down', 900);
  await sleep(100);
  const held = await steps();
  check('tenuto, lo ripete', held > 2, `${held} passi`);
  await shot('tocco-4-labirinto');
  // Off the button, the finger holds nothing any more.
  await sleep(600);
  check('lasciato, si ferma', (await steps()) === held);
  await tap('#inventory .cross');
  await sleep(300);
  check('la croce chiude', (await js('window.quine.panelOpen() ?? null')) === null);
  await js(`window.near('obj.chessboard', 1.1)`);
  await sleep(1200);
  await js(`(() => { const k = window.quine; const id = k.ecs.query('module').find((e) => k.ecs.get(e, 'module').id === 'obj.chessboard'); return k.perform(id, 'act:play').then(() => 1); })()`);
  await sleep(400);
  const e2 = await tap('#inventory .uigrid.pick > span', 60, 52);
  const e4 = await tap('#inventory .uigrid.pick > span', 60, 36);
  await sleep(200);
  check('un pedone si muove con due tocchi', String(await js(`window.quine.panelFields()['chess.pieces']`))[36] === '♟', `una casella è ${e2.w} × ${e2.h}, in vista: ${e2.seen && e4.seen}`);
  await shot('tocco-5-scacchiera');
  // A touch outside closes it: nothing is half written.
  await finger('touchStart', width - 40, 24);
  await finger('touchEnd');
  await sleep(400);
  check('un tocco fuori la chiude', (await js('window.quine.panelOpen() ?? null')) === null);
  check('nessun errore nella pagina', !errors.length, errors.slice(0, 2).join(' | '));
} finally {
  await b.close();
}
console.log(failed.length ? `${failed.length} NO` : 'tutto sì');
process.exitCode = failed.length ? 1 : 0;
