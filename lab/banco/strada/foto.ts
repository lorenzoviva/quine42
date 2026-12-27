// T835: the street things of a library photographed without a browser, at rest and with their actions shown; with the checks the kernel makes of them.
//   npx vite-node lab/banco/strada/foto.ts -- <root of a universe> <out.png> [--viste 0,1] <model>[:action+action] …
import fs from 'node:fs';
import path from 'node:path';
import { cartoonRender, render, sheet, type Picture } from '../../../src/mj/photo';
import { compileMjx } from '../../../src/mj/model';
import { act, runMjx } from '../../../src/mj/run';
import { instanceSeed } from '../../../src/kernel/rng';
import { png } from '../../scripts/png';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string, or: string) => ((i) => (i < 0 ? or : argv.splice(i, 2)[1]))(argv.indexOf(n));
const views = flag('--viste', '0,1').split(',').map(Number), px = Number(flag('--px', '3')), seed = Number(flag('--seme', '1'));
const [root, out, ...asks] = argv;
const files: Record<string, string> = {};
for (const f of fs.readdirSync(path.join(root, 'models'))) files[f] = fs.readFileSync(path.join(root, 'models', f), 'utf8');
const shots: Picture[] = [];
for (const ask of asks) {
  const [id, acts] = ask.split(':');
  const m = compileMjx(files[`${id}.xml`], { files, self: id } as never);
  const r = runMjx(m, instanceSeed(seed));
  for (const a of acts?.split('+') ?? []) {
    const clip = m.actions.find((x) => x.name === a);
    if (!clip) throw new Error(`${id}: no action ${a}`);
    act(r.grid, clip, 1);
  }
  let n = 0;
  for (const c of r.grid.cells) if (c && m.program.palette[r.grid.alphabet[c]]?.color && !m.program.palette[r.grid.alphabet[c]]?.hidden) n++;
  console.log(`${ask}: ${r.grid.X} × ${r.grid.Y} × ${r.grid.Z}, finished ${r.finished}, ${n} voxels`);
  for (const v of views) shots.push(render(r.grid, m.program.palette, v, cartoonRender(px)));
}
const pic = sheet(shots, 1, views.length * 4, [120, 150, 90]);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, png(pic));
console.log(out, `${pic.w} × ${pic.h}`);
