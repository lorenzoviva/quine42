// La tabella della prova: dalle misure in misure/<T>-<v>.json, con il tempo attivo corretto (i comandi lunghi sono lavoro,
// le pause del limite no) e l'indice di costo (in + 1,25 cw + 0,1 cr + 5 out) tarato sui costi detti dalla CLI per le tre esecuzioni originali.
import fs from 'node:fs';

const ROOT = 'H:/projects/rune-graphify-t583/misure';
const ORIGINALS = { T426: { usd: 5.7, cw: 323e3, cr: 11748e3, out: 38e3 }, T600: { usd: 5.45, cw: 317e3, cr: 11117e3, out: 34e3 }, T433: { usd: 4.63, cw: 184e3, cr: 11360e3, out: 44e3 } };
// Minuti di comandi lunghi esclusi a torto dal tempo attivo (una pausa sopra i 5 minuti che era un test): T433-con, 10 min di vitest.
const LONG_TOOLS = { 'T433-con': 10 };
const index = (t) => t.input + 1.25 * t.cacheWrite + 0.1 * t.cacheRead + 5 * t.output;
const idxOrig = (o) => 1.25 * o.cw + 0.1 * o.cr + 5 * o.out;
const usdPerToken = Object.values(ORIGINALS).reduce((a, o) => a + o.usd, 0) / Object.values(ORIGINALS).reduce((a, o) => a + idxOrig(o), 0);
console.log(`taratura: ${(usdPerToken * 1e6).toFixed(2)} $ per milione di token equivalenti`);
const rows = [];
for (const t of ['T426', 'T600', 'T433']) {
  for (const v of ['senza', 'con']) {
    const m = JSON.parse(fs.readFileSync(`${ROOT}/${t}-${v}.json`, 'utf8')).main;
    const active = m.activeMinutes + (LONG_TOOLS[`${t}-${v}`] ?? 0);
    rows.push({ t, v, active, turns: m.turns, calls: m.calls, graph: m.bash.graph, cr: m.tokens.cacheRead, cw: m.tokens.cacheWrite, out: m.tokens.output, idx: index(m.tokens), usd: index(m.tokens) * usdPerToken, orient: m.orientation });
  }
}
const M = (n) => (n / 1e6).toFixed(1).replace('.', ',');
const K = (n) => Math.round(n / 1000);
for (const r of rows) {
  console.log(`${r.t}-${r.v}: ${String(r.active).replace('.', ',')} min, ${r.turns} turni, ${r.calls} chiamate, grafo ${r.graph}, cr ${M(r.cr)}M, cw ${K(r.cw)}k, out ${K(r.out)}k, indice ${M(r.idx)}M ≈ ${r.usd.toFixed(1)} $, orientamento ${r.orient.minutes} min/${r.orient.calls}`);
}
for (const t of ['T426', 'T600', 'T433']) {
  const [s, c] = rows.filter((r) => r.t === t);
  const d = (a, b) => `${b >= a ? '+' : ''}${Math.round(((b - a) / a) * 100)} %`;
  console.log(`${t}: tempo ${d(s.active, c.active)}, cr ${d(s.cr, c.cr)}, out ${d(s.out, c.out)}, indice ${d(s.idx, c.idx)}, chiamate ${d(s.calls, c.calls)}, orientamento ${d(s.orient.minutes, c.orient.minutes)}`);
}
const sum = (v, k) => rows.filter((r) => r.v === v).reduce((a, r) => a + r[k], 0);
const d = (a, b) => `${b >= a ? '+' : ''}${Math.round(((b - a) / a) * 100)} %`;
console.log(`totale: tempo ${sum('senza', 'active').toFixed(1)} → ${sum('con', 'active').toFixed(1)} (${d(sum('senza', 'active'), sum('con', 'active'))}), indice ${M(sum('senza', 'idx'))}M → ${M(sum('con', 'idx'))}M (${d(sum('senza', 'idx'), sum('con', 'idx'))}), ≈ ${sum('senza', 'usd').toFixed(1)} $ → ${sum('con', 'usd').toFixed(1)} $`);
for (const [t, o] of Object.entries(ORIGINALS)) console.log(`originale ${t}: indice ${M(idxOrig(o))}M = ${o.usd} $`);
