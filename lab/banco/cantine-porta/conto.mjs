// T820: what the three Geneses of T743 would have cost less. A program sent back that passes now needs no other answer: the calls that corrected it,
// from that one to the last of the same writing (the first, or the revision after the Artist), would not have been made. The list of Opus 5.5 as
// `lab/banco/prova-nuovi/chiamate.mjs` counts it (4 $ a million in, 0.20 from the cache, 20 out; the CLI's own count, 8 $ in, in brackets).
//   node lab/banco/cantine-porta/conto.mjs <tutte.json di estrai --tutte> <misura.json di banco.ts> <mondi-t743>
import fs from 'node:fs';
import path from 'node:path';

const [allOf, measured, root] = process.argv.slice(2);
const all = JSON.parse(fs.readFileSync(allOf, 'utf8'));
const passes = new Set(JSON.parse(fs.readFileSync(measured, 'utf8')).filter((r) => r.passes).map((r) => r.id));
const usd = (u, input = 4) => (u ? ((u.prompt ?? 0) * input + (u.cached ?? 0) * 0.2 + ((u.output ?? 0) + (u.thoughts ?? 0)) * 20) / 1e6 : 0);
const writings = new Map();
for (const r of all) {
  const key = `${r.universe}|${r.name}|${r.revision}`;
  writings.set(key, [...(writings.get(key) ?? []), r]);
}
const n1 = (v) => v.toFixed(1).replace('.', ',');
const total = { calls: 0, usd: 0, cli: 0, s: 0 };
for (const universe of ['neapolis', 'orichalcum', 'aurora']) {
  const saved = { calls: 0, usd: 0, cli: 0, s: 0 };
  for (const [key, rows] of writings) {
    if (!key.startsWith(`${universe}|`)) continue;
    const first = rows.findIndex((r) => passes.has(r.id));
    if (first < 0) continue;
    for (const r of rows.slice(first)) (saved.calls++, (saved.usd += usd(r.usage)), (saved.cli += usd(r.usage, 8)), (saved.s += r.seconds ?? 0));
  }
  // What sculpting cost in all, for the share.
  const dir = path.join(root, `coda-${universe}`);
  let sculpt = 0, structures = 0, whole = 0;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.risposta.json'))) {
    let q, a;
    try {
      q = JSON.parse(fs.readFileSync(path.join(dir, f.replace('.risposta.', '.richiesta.')), 'utf8'));
      a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    } catch {
      continue;
    }
    const c = usd(a.usage);
    whole += c;
    if (q.task === 'model.sculpt') {
      sculpt += c;
      if (/^Class: structure/m.test(q.prompt)) structures += c;
    }
  }
  for (const k of Object.keys(total)) total[k] += saved[k];
  console.log(`${universe}: ${saved.calls} risposte in meno, ${n1(saved.usd)} $ (${n1(saved.cli)} come conta la CLI), ${n1(saved.s / 60)} minuti; le strutture sono costate ${n1(structures)} $, scolpire ${n1(sculpt)}, tutto ${n1(whole)}`);
}
console.log(`in tutto: ${total.calls} risposte, ${n1(total.usd)} $ (${n1(total.cli)}), ${n1(total.s / 60)} minuti di risposta`);
