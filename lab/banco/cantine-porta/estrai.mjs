// T820: the structures the kernel sent back to the Sculptor in the three universes of T743, out of the kept answers of the models (read only):
// for every request that says «It does not pass», the program it sent back, why, and what the request asked (size, cellar, dwelling, storeys).
//   node lab/banco/cantine-porta/estrai.mjs <mondi-t743> <out.json> [--tutte]
// Without `--tutte` only those sent back for «dalla porta non si scende in cantina» (51 of 132).
import fs from 'node:fs';
import path from 'node:path';

const [root, out] = process.argv.slice(2);
const all = process.argv.includes('--tutte');
const rows = [];
for (const universe of ['neapolis', 'orichalcum', 'aurora']) {
  const dir = path.join(root, `coda-${universe}`);
  const read = (f) => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { return undefined; } };
  const names = fs.readdirSync(dir).filter((f) => f.endsWith('.richiesta.json')).sort();
  const answers = [];
  for (const f of names) {
    const q = read(f);
    if (q?.task !== 'model.sculpt') continue;
    const a = read(f.replace('.richiesta.', '.risposta.'));
    const text = typeof a?.text === 'string' ? a.text : typeof a?.testo === 'string' ? a.testo : JSON.stringify(a ?? '');
    const p = q.prompt;
    const back = /\nIt does not pass: ([^\n]*)/.exec(p);
    if (back) {
      const at = p.indexOf('The program you wrote:\n') + 'The program you wrote:\n'.length;
      let xml = p.slice(at, back.index);
      // The request cuts a program at 24 000 characters: the whole one is in the answer it came from.
      if (xml.length >= 24_000) xml = answers.find((t) => t.includes(xml.slice(0, 20_000)))?.replace(/^[\s\S]*?(?=<!--|<[a-z])/, '') ?? xml;
      const why = back[1].split(' — ')[0];
      const cellar = Number(/the box goes (\d+) voxels/.exec(p)?.[1] ?? 0) / 20;
      const row = {
        id: f.split('.')[0], universe, name: /^Sculpt: (.*)$/m.exec(p)?.[1] ?? '', class: /^Class: ([a-z]+)/m.exec(p)?.[1] ?? '',
        size: /· size ([a-z]+)/.exec(p)?.[1], cellar, dwelling: /^It is a dwelling/m.test(p), storeys: Number(/never more than (\d+) storeys/.exec(p)?.[1] ?? 0) || undefined,
        revision: /The Artist gave it/.test(p), why, usage: a?.usage, seconds: a ? (Date.parse(a.at) - Date.parse(q.creata)) / 1000 : undefined, xml,
      };
      if (row.class === 'structure' && (all || /dalla porta non si scende in cantina/.test(why))) rows.push(row);
    }
    answers.push(text);
  }
}
fs.writeFileSync(out, JSON.stringify(rows, null, 1));
console.log(rows.length, 'programmi', Object.entries(rows.reduce((n, r) => ((n[r.universe] = (n[r.universe] ?? 0) + 1), n), {})).map(([k, v]) => `${k} ${v}`).join(', '), '· troncati', rows.filter((r) => !/<\/(sequence|markov)>/.test(r.xml.slice(-400))).length);
