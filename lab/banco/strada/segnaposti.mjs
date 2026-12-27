// T835: puts under the ids of some street things of the copy of a universe what stands for them, so that `npm run genera -- <copy> --rigenera modelli --tipi <ids>` sculpts them now
// (it makes again only what the library has). Never an original.
//   node lab/banco/strada/segnaposti.mjs universes/<copy> <setting> key=stand-in …
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [dir, setting, ...pairs] = process.argv.slice(2);
if (/mondi-t743/.test(path.resolve(dir))) throw new Error('mai gli originali');
const at = path.join(dir, 'models/index.json'), index = JSON.parse(fs.readFileSync(at, 'utf8'));
const list = JSON.parse(fs.readFileSync(path.join(dir, 'world/props.json'), 'utf8')).props;
const ids = [];
for (const p of pairs) {
  const [key, like] = p.split('='), id = `prop-${setting}-${key}`, t = list.find((x) => x.key === key);
  if (!t) throw new Error(`l’elenco non ha ${key}`);
  fs.copyFileSync(`universe/models/${like}.xml`, path.join(dir, `models/${id}.xml`));
  index[id] = { class: t.class, name: t.name };
  ids.push(id);
}
fs.writeFileSync(at, JSON.stringify(index, null, 1) + '\n');
const git = (...a) => execFileSync('git', ['-c', 'user.name=lorenzoviva', '-c', 'user.email=lorenzo.vaccaro@hotmail.com', ...a], { cwd: dir, stdio: 'ignore' });
git('add', '-A'), git('commit', '-m', 'segnaposti delle cose di strada');
console.log(ids.join(','));
