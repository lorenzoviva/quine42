// T743: the calls kept by archivia.mjs, counted: for every task how many, how long, the tokens, the cost at the list of Opus 5.5 (the CLI's own
// model: 4 $ a million in, 0.20 from the cache, 20 out, as T770 counted; the CLI writes its prompt in the cache of an hour, 8 $: the last figure), and the answers that came back: a call of the same task whose prompt
// is an earlier one's plus the reasons it was refused for (`--perche` prints the reasons).
//   node lab/banco/prova-nuovi/chiamate.mjs lab/out/t743/<universo> [--perche] [--solo physicist,engineer] [--json f]
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const dir = args[0];
const at = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const only = at('--solo')?.split(',');
const read = (f) => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { return undefined; } };
const calls = fs.readdirSync(dir).filter((f) => f.endsWith('.richiesta.json')).sort().map((f) => {
  const q = read(f);
  const a = read(f.replace('.richiesta.', '.risposta.'));
  return { id: f.split('.')[0], q, a };
}).filter((c) => c.q);
const usd = (u, input = 4) => u ? ((u.prompt ?? 0) * input + (u.cached ?? 0) * 0.2 + ((u.output ?? 0) + (u.thoughts ?? 0)) * 20) / 1e6 : 0;
/** How much of `a` the start of `b` shares. */
const shared = (a, b) => { let n = 0; const m = Math.min(a.length, b.length); while (n < m && a[n] === b[n]) n++; return n; };
const WHY = /objected|non (è |va |sono )?(valid|accett|pass)|rejected|refused|not valid|invalid|came back|previous answer|your answer|fix|correct/i;
const rows = {};
const back = [];
const before = {};
for (const { id, q, a } of calls) {
  const key = `${q.agent} ${q.task}`;
  if (only && !only.some((o) => key.includes(o))) continue;
  const r = (rows[key] ??= { calls: 0, back: 0, failed: 0, open: 0, s: 0, prompt: 0, cached: 0, output: 0, usd: 0, cli: 0 });
  r.calls++;
  if (!a) r.open++;
  else {
    r.s += (Date.parse(a.at) - Date.parse(q.creata)) / 1000;
    if (a.errore) r.failed++;
    r.prompt += a.usage?.prompt ?? 0;
    r.cached += a.usage?.cached ?? 0;
    r.output += (a.usage?.output ?? 0) + (a.usage?.thoughts ?? 0);
    r.usd += usd(a.usage);
    r.cli += usd(a.usage, 8);
  }
  // A call sent again: the same request, with something more (what was refused).
  const prev = (before[key] ??= []);
  const was = prev.findLast((p) => shared(p.q.prompt, q.prompt) > 0.9 * p.q.prompt.length && q.prompt.length > p.q.prompt.length && WHY.test(q.prompt.slice(shared(p.q.prompt, q.prompt))));
  if (was) {
    r.back++;
    back.push({ key, id, was: was.id, why: q.prompt.slice(shared(was.q.prompt, q.prompt)) });
  }
  prev.push({ id, q });
}
const pad = (x, n) => String(x).padStart(n);
console.log(`${'agente compito'.padEnd(40)} chiam. tornate errori  s/chiam.  prompt k  cache k  risp. k     $`);
const tot = { calls: 0, back: 0, failed: 0, s: 0, prompt: 0, cached: 0, output: 0, usd: 0, cli: 0 };
for (const [k, r] of Object.entries(rows).sort((a, b) => b[1].usd - a[1].usd)) {
  for (const f of Object.keys(tot)) tot[f] += r[f];
  console.log(`${k.padEnd(40)} ${pad(r.calls, 6)} ${pad(r.back, 7)} ${pad(r.failed, 6)} ${pad((r.s / Math.max(1, r.calls - r.open)).toFixed(0), 9)} ${pad((r.prompt / 1e3).toFixed(0), 9)} ${pad((r.cached / 1e3).toFixed(0), 8)} ${pad((r.output / 1e3).toFixed(0), 8)} ${pad(r.usd.toFixed(2), 6)}`);
}
console.log(`${'in tutto'.padEnd(40)} ${pad(tot.calls, 6)} ${pad(tot.back, 7)} ${pad(tot.failed, 6)} ${pad((tot.s / Math.max(1, tot.calls)).toFixed(0), 9)} ${pad((tot.prompt / 1e3).toFixed(0), 9)} ${pad((tot.cached / 1e3).toFixed(0), 8)} ${pad((tot.output / 1e3).toFixed(0), 8)} ${pad(tot.usd.toFixed(2), 6)} (come lo conta la CLI ${tot.cli.toFixed(2)})`);
if (args.includes('--perche')) for (const b of back) console.log(`\n--- ${b.key} (${b.was} → ${b.id})\n${b.why.trim().slice(0, 900)}`);
if (at('--json')) fs.writeFileSync(at('--json'), JSON.stringify({ tasks: rows, total: tot, back }, null, 1));
