// The castles of aurora's complexes photographed from Node (T837), at the light of the cartoon, beside the author's fort if asked: what a seed gives,
// without the game. The photos of the game are docs/catture/T837/.
//
//   npx vite-node lab/banco/castello/foto.ts -- [--massa castle-block] [--semi 1,2] [--lati 0,2] [--fuori lab/out/t837/foto] [--forte]

import fs from 'node:fs';
import path from 'node:path';
import { buildComplex, complexModules, moduleFiles } from '../../../src/kernel/complex';
import { compileMjx } from '../../../src/mj/model';
import { runMjx } from '../../../src/mj/run';
import { cartoonRender, render, sheet, shrink, type Picture } from '../../../src/mj/photo';
import { png } from '../../scripts/png';
import { referenceXmlPath } from '../riferimento/ottima';
import { seedModules } from './impronte';

const args = process.argv.slice(2);
const opt = (name: string, otherwise: string) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : otherwise);
const massing = opt('massa', 'castle-block');
const seeds = opt('semi', '1').split(',').map(Number);
const views = opt('lati', '0,2').split(',').map(Number);
const out = opt('fuori', 'lab/out/t837/foto');
const width = Number(opt('largo', '900'));
const look = { ...cartoonRender(1), crop: true };
const bg: [number, number, number] = [111, 154, 74];

fs.mkdirSync(out, { recursive: true });
const files = seedModules();
const mod = complexModules(files).find((m) => m.setting === 'aurora')!;
for (const seed of seeds) {
  const r = buildComplex(mod, moduleFiles(files, mod.dir), massing, seed, { quarter: 'castello' });
  const pics: Picture[] = views.map((v) => shrink(render(r.grid, r.palette, v, look), width));
  const file = path.join(out, `${massing}-${seed}.png`);
  fs.writeFileSync(file, png(sheet(pics, 1, 10, bg)));
  console.log(file, `${r.grid.X}×${r.grid.Y}×${r.grid.Z}`, `${Math.round(r.ms.total)} ms`);
}
if (args.includes('--forte')) {
  const m = compileMjx(fs.readFileSync(referenceXmlPath(), "utf8"), {});
  const r = runMjx(m, 1, { deadline: 60_000 });
  fs.writeFileSync(path.join(out, 'forte.png'), png(sheet(views.map((v) => shrink(render(r.grid, m.program.palette, v, look), width)), 1, 10, bg)));
}
