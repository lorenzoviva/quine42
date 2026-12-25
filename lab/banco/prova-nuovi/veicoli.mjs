// T743: what each vehicle of a world cost: the calls of the archive (archivia.mjs) that are about it, by task, at the list of Opus 5.5.
//   node lab/banco/prova-nuovi/veicoli.mjs lab/out/t743/coda-<u> universes/<u> [--mostra]
import fs from 'node:fs';
import path from 'node:path';
const [dir, world] = process.argv.slice(2);
const json = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return undefined; } };
const calls = fs.readdirSync(dir).filter((f) => f.endsWith('.richiesta.json')).sort()
  .map((f) => ({ q: json(path.join(dir, f)), a: json(path.join(dir, f.replace('.richiesta.', '.risposta.'))) })).filter((c) => c.q && c.a?.usage);
const usd = (u) => ((u.prompt ?? 0) * 4 + (u.cached ?? 0) * 0.2 + ((u.output ?? 0) + (u.thoughts ?? 0)) * 20) / 1e6;
// The tasks that make one thing at a time: what a call is about is what its answer or the head of its request names.
const ONE = ['forge.concept', 'forge.physics', 'forge.code', 'forge.review', 'model.sculpt', 'model.judge'];
const first = (text, names) => { let at = Infinity; let who; for (const n of names) { const i = text.indexOf(n); if (i >= 0 && i < at) { at = i; who = n; } } return who; };
const things = fs.readdirSync(path.join(world, 'modules')).map((id) => json(path.join(world, 'modules', id, 'manifest.json'))).filter((m) => m && JSON.stringify(m).includes('"vehicle"')).map((m) => m.name);
const all = fs.readdirSync(path.join(world, 'modules')).map((id) => json(path.join(world, 'modules', id, 'manifest.json'))).filter((m) => m?.name).map((m) => m.name).sort((a, b) => b.length - a.length);
const rows = Object.fromEntries(things.map((t) => [t, {}]));
for (const { q, a } of calls) {
  if (!ONE.includes(q.task)) continue;
  const said = (q.task === 'forge.concept' ? a.text : q.task.startsWith('model.') ? q.prompt.split('What it looks like')[0] : q.prompt) ?? '';
  const who = first(said, all);
  if (process.argv.includes('--mostra')) console.log(q.task, '|', who, '|', said.slice(0, 200).replace(/\s+/g, ' '));
  if (!who || !rows[who]) continue;
  const r = (rows[who][q.task] ??= { n: 0, usd: 0 });
  r.n++; r.usd += usd(a.usage);
}
for (const [name, tasks] of Object.entries(rows)) {
  const n = Object.values(tasks).reduce((s, t) => s + t.n, 0);
  const $ = Object.values(tasks).reduce((s, t) => s + t.usd, 0);
  console.log(`${name}: ${n} chiamate, ${$.toFixed(2)} $ — ${Object.entries(tasks).map(([t, v]) => `${t} ${v.n} (${v.usd.toFixed(2)})`).join(', ')}`);
}
