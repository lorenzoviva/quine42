// T820: three of the houses sent back for their cellar, in the library of a copy of a universe, to be looked at in the browser (`browser.js`).
//   node lab/banco/cantine-porta/prepara.mjs universes/<copia> lab/out/t820/rimandate.json [04ikut,2hwof2,2nvxtx]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [dir, from, which = '04ikut,2hwof2,2nvxtx'] = process.argv.slice(2);
const rows = JSON.parse(fs.readFileSync(from, 'utf8'));
const file = path.join(dir, 'models/index.json');
const index = JSON.parse(fs.readFileSync(file, 'utf8'));
for (const tail of which.split(',')) {
  const r = rows.find((x) => x.id.endsWith(tail));
  const id = `prova-${tail}`;
  fs.writeFileSync(path.join(dir, `models/${id}.xml`), `${r.xml.replace(/^\s*<!--[\s\S]*?-->\s*/, '').trim()}\n`);
  index[id] = { class: 'structure', name: r.name, author: 'banco', cellar: 1, seeds: 4 };
  console.log(id, r.name);
}
fs.writeFileSync(file, `${JSON.stringify(index, null, 2)}\n`);
execFileSync('git', ['-C', dir, 'add', '-A']);
execFileSync('git', ['-C', dir, '-c', 'user.name=lorenzoviva', '-c', 'user.email=lorenzo.vaccaro@hotmail.com', 'commit', '-qm', 'Prova di T820: tre case rimandate per la cantina']);
