// Un generatore finto per guardare la scheda «Generatore» della pagina della pipeline (T815): il `Generator` vero della pipeline, con uno
// stato suo e una generazione che non chiama nessuno e finisce un passo ogni pochi secondi. Non tocca `.pipeline/` né `universes/`.
//
//   node lab/banco/generatore/finto.mjs <cartella> [--passato <.pipeline di un'altra cartella> --diario <orchestrazione.md>]
//   PIPELINE_STATE=<cartella> PIPELINE_CONFIG=<cartella>/config.json node tools/pipeline/pipeline.mjs web --porta <n>
//
// La scena la dice il file `<cartella>/scena`, letto ogni secondo: `corso`, `finestra` (le 5 ore finite: si ferma; di nuovo `corso`: riprende),
// `rete` (la connessione cade), `errore` (il passo in corso fallisce: la voce aspetta 6 ore e si passa alla prossima), `niente` (tutto finito),
// `fine` (il finto si spegne). `--passato` copia i registri veri: la storia si ricostruisce da lì, come la prima volta.
import fs from 'node:fs';
import path from 'node:path';
import { Generator, entryKey, kindOf } from '../../../tools/pipeline/generatore.mjs';

const [dirArg, ...rest] = process.argv.slice(2);
if (!dirArg) { console.error('Uso: finto.mjs <cartella> [--passato <.pipeline>] [--diario <file>] [--passo <secondi>]'); process.exit(2); }
const flag = (n) => { const i = rest.indexOf(`--${n}`); return i < 0 ? undefined : rest[i + 1]; };
const dir = path.resolve(dirArg);
const STEP_MS = Number(flag('passo') ?? 8) * 1000;
const H = 3_600_000;
const iso = (ms) => new Date(ms).toISOString();
const inDir = (...p) => path.join(dir, ...p);
const write = (file, data) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, typeof data === 'string' ? data : `${JSON.stringify(data, null, 2)}\n`); };
const stamp = (l) => `${l} [${iso(Date.now()).replace(/\.\d{3}Z$/, 'Z')}]\n`;

fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(inDir('log'), { recursive: true });
const past = flag('passato');
if (past) for (const n of fs.readdirSync(path.join(past, 'log'))) if (/^generatore-.*\.log$/.test(n)) {
  fs.copyFileSync(path.join(past, 'log', n), inDir('log', n));
  const st = fs.statSync(path.join(past, 'log', n));
  fs.utimesSync(inDir('log', n), st.atime, st.mtime);
}
if (flag('diario')) fs.copyFileSync(flag('diario'), inDir('diario.md'));

const universi = inDir('universes');
const t0 = Date.now();
const reset = iso(t0 + 5 * 24 * H);
const reset5h = iso(Math.ceil((t0 + 1.2 * H) / 600_000) * 600_000);
const generazione = [
  { universo: 'thalassa', script: 'taglia-minima' },
  { universo: 'neapolis', rigenera: 'modelli', tettoSettimana: 10, argomenti: ['--tipi', 'casa-comune-medium-db3e2a36,struttura-la-palazzina-del-forno--medium', '--giro', 'taglia-minima'] },
  { universo: 'astra', rigenera: 'libreria', tettoSettimana: 5, argomenti: ['--generi', 'rides', '--giro', 'mezzi'] },
  { universo: 'orichalcum', ambientazione: 'steampunk', partita: 'multigiocatore', tettoSettimana: 25 },
  { universo: 'sidera', rigenera: 'libreria', tettoSettimana: 10, argomenti: ['--generi', 'structure', '--giro', 'voci-sole'] },
  { universo: 'aurora', ambientazione: 'medievale', partita: 'multigiocatore', tettoSettimana: 25 },
];
const config = {
  riserva: 3, giorniPrevisione: 3, limiti: { provider: { claude: 2 } },
  providers: { claude: { cmd: 'claude' } }, orchestra: { porta: 4242 }, browser: ['claude'], predefinito: 'claude', ordine: ['claude'],
  generatore: { acceso: true, provider: 'claude', sessioneMinima: 30, sessioneArresto: 15, cartellaUniversi: universi, coda: ['coda-finta'] },
  generazione,
};
write(inDir('config.json'), config);

const progFile = (u) => path.join(universi, '.generation', `${u.universo}${kindOf(u) ? `.${kindOf(u)}` : ''}.json`);
const [, neapolis, astra, orichalcum] = generazione;
write(progFile(neapolis), { passi: ['rigenera:casa-comune-medium-db3e2a36'], tetto: 10, consumo: { reset, speso: 2 }, tries: { 'rigenera:struttura-la-palazzina-del-forno--medium': 1 } });
write(progFile(astra), { passi: ['libreria:rides:boat', 'libreria:rides:rail'], tetto: 5, consumo: { reset, speso: 5 } });
const places = ['0,0', '1,0', '1,1', '0,1', '-1,1', '-1,0', '-1,-1', '0,-1', '1,-1', '2,-1', '2,0', '2,1', '2,2'];
write(progFile(orichalcum), {
  passi: ['genesi', 'libreria:structure:dwelling', 'libreria:structure:inn', 'libreria:furniture:kitchen', ...places.map((p) => `luogo:${p}`)],
  tetto: 25, consumo: { reset, speso: 6 }, tries: { 'luogo:1,2': 2, 'libreria:creature:swamp': 3 },
});
write(inDir('generatore.json'), {
  universi: {
    'thalassa:script-taglia-minima': { stato: 'finito', t: iso(t0 - 9 * H) },
    [entryKey(neapolis)]: { stato: 'errore', t: iso(t0 - 1.7 * H), motivo: 'rigenera:struttura-la-palazzina-del-forno--medium: claude: risposta vuota dalla CLI (non ripetuta)', fino: iso(t0 + 4.3 * H) },
  },
});

/** Ciò che viene dopo nel mondo in corso: i luoghi che mancano, poi i modelli e i brani. */
const NEXT = ['luogo:1,2', 'luogo:0,2', 'luogo:-1,2', 'luogo:-2,2', 'luogo:-2,1', 'luogo:-2,0', 'luogo:-2,-1', 'luogo:-2,-2', 'luogo:-1,-2', 'luogo:0,-2', 'luogo:1,-2', 'luogo:2,-2',
  'modello:casa-comune-medium-fc3c5f5a', 'modello:obj-torchio-della-stamperia', 'modello:struttura-il-capannone-dei-telai-a-vapor', 'brano:sound-officina', 'interno:struttura-il-capannone-dei-telai-a-vapor'];

let alive = false;
const kill = () => { alive = false; };
/** Il pid di questo processo vale per tutti: la pagina guarda se è vivo. */
const spawnFn = () => ({ pid: process.pid, on() {}, unref() {} });
let netUp = true;
const gen = new Generator({
  config, repo: dir, logs: inDir('log'), stateFile: inDir('generatore.json'), switchFile: inDir('generatore-spento.json'),
  historyFile: inDir('generatore-storia.jsonl'), reportFile: inDir('diario.md'), netStateFile: inDir('rete.json'),
  spawnFn, kill, isAlive: () => alive, say: (l) => { fs.appendFileSync(inDir('diario.md'), `- [${iso(Date.now())}] ${l}\n`); console.log(l); },
  tagFn: () => 'finto', styleFn: () => 'finto',
  probe: async () => (netUp ? { ok: true } : { ok: false, motivo: 'rete (ENOTFOUND)' }),
});
gen.running = () => alive;

const budgetOf = (scena) => {
  const sessione = scena === 'finestra' ? 9 : 72;
  return { claude: { residuo: 64, sessione, slot: 1, tetto: 2, aggiornato: iso(Date.now()), letto: iso(Date.now()), resetSettimana: reset,
    contatori: [{ nome: 'session', finestra: '5h', residuo: sessione, reset: reset5h }, { nome: 'week (all models)', finestra: 'settimana', residuo: 64, reset }] } };
};
const queue = path.join(universi, '.queue');
let step; let nReq = 0; let reqs = [];
const clearQueue = () => { for (const f of reqs) fs.rmSync(f, { force: true }); reqs = []; };
const ask = (agent, task, taken) => {
  const file = path.join(queue, `finta-${String(++nReq).padStart(4, '0')}.${taken ? 'presa' : 'richiesta'}.json`);
  write(file, { provider: 'claude', agent, task, creata: iso(Date.now()), prompt: 'QUESTO TESTO NON DEVE USCIRE', system: 'NEMMENO QUESTO' });
  reqs.push(file);
};
const coda = (l) => { const c = gen.load().corrente; if (c?.logCoda) fs.appendFileSync(inDir('log', c.logCoda), stamp(l)); };
const say = (l) => fs.appendFileSync(gen.load().corrente.log, stamp(l));
const entryOf = (run) => generazione.find((u) => entryKey(u) === (run.chiave ?? run.universo));

const beginStep = (run) => {
  const u = entryOf(run);
  const p = JSON.parse(fs.existsSync(progFile(u)) ? fs.readFileSync(progFile(u), 'utf8') : JSON.stringify({ passi: [], tetto: run.tetto, consumo: { reset, speso: 0 } }));
  const list = u === orichalcum ? NEXT : ['libreria:structure:farm', 'libreria:structure:shop', 'libreria:structure:civic', 'libreria:structure:nature'];
  const id = list.find((x) => !p.passi.includes(x));
  if (!id) { say(`finito — ${run.finti ?? list.length} passi in questa esecuzione`); alive = false; step = undefined; return; }
  step = { id, end: Date.now() + STEP_MS, u, p };
  say(`passo ${id}`);
  clearQueue();
  if (id.startsWith('luogo:')) { ask('narratore', 'place.people', true); ask('scultore', 'model.write', true); ask('artista', 'model.judge', false); } else { ask('scultore', 'model.write', true); ask('scenografo', 'building.furnish', false); }
};
const endStep = () => {
  const { id, u, p } = step;
  p.passi.push(id);
  if (p.tries) { delete p.tries[id]; }
  p.consumo.speso = Math.round((p.consumo.speso + 0.2) * 10) / 10;
  write(progFile(u), p);
  for (let i = 0; i < 2; i++) coda(`[servi] Richiesta finta-${String(++nReq).padStart(4, '0')}: ok`);
  step = undefined;
};
const failStep = (why) => {
  const { id, u, p } = step;
  p.tries = { ...(p.tries ?? {}), [id]: (p.tries?.[id] ?? 0) + 1 };
  write(progFile(u), p);
  say(`errore: ${id}: ${why} — 0 passi in questa esecuzione`);
  alive = false; step = undefined;
};

const scenaOf = () => { try { return fs.readFileSync(inDir('scena'), 'utf8').trim(); } catch { return 'corso'; } };
let done = '';
const tick = async () => {
  const scena = scenaOf();
  if (scena === 'fine') process.exit(0);
  const budget = budgetOf(scena);
  write(inDir('budget.json'), budget);
  if (scena !== done) {
    if (scena === 'finestra' && alive) {
      coda(`[servi] Richiesta finta-${String(++nReq).padStart(4, '0')}: limit (limite abbonamento claude raggiunto, reset alle ${reset5h})`);
      coda(`[servi] Limite raggiunto per claude. Pausa fino al reset: ${reset5h} (~${Math.round((Date.parse(reset5h) - Date.now()) / 1000)}s)...`);
    }
    if (scena === 'errore' && step) failStep('claude: tempo scaduto (non ripetuta)');
    if (scena === 'rete' && alive) { netUp = false; say('errore: connect ENOTFOUND api.anthropic.com — 0 passi in questa esecuzione'); alive = false; step = undefined; }
    if (scena === 'niente') {
      if (alive) { say('finito — 1 passi in questa esecuzione'); alive = false; step = undefined; gen.tick({ budget: { claude: { ...budget.claude, sessione: 1 } } }); }
      const s = gen.load();
      s.universi = Object.fromEntries(generazione.map((u) => [entryKey(u), { stato: 'finito', t: iso(Date.now()) }]));
      gen.save(s);
      for (const u of generazione) if (fs.existsSync(progFile(u))) { const p = JSON.parse(fs.readFileSync(progFile(u), 'utf8')); delete p.tries; write(progFile(u), p); }
    }
    if (scena === 'corso') netUp = true;
    done = scena;
  }
  const was = alive;
  const d = await gen.tickAsync({ budget });
  if (d.azione === 'avvia' && !was) { alive = true; step = undefined; coda('[servi] Avvio servitore per «claude» (finto)...'); }
  const run = gen.load().corrente;
  if (!run) { alive = false; step = undefined; clearQueue(); return; }
  write(path.join(queue, 'servitore-claude.json'), { pid: process.pid, tempo: iso(Date.now()) });
  if (step && Date.now() >= step.end) endStep();
  if (!step) beginStep(run);
};
const loop = async () => { try { await tick(); } catch (e) { console.error(e); } setTimeout(loop, 1000); };
void loop();
