// T820: the structures already in the worlds do not change. For every structure with a cellar of the universes given, at every seed the world shows
// (1-4), the house as the kernel made it before (`widenCellar`) and as it makes it now (`houseCellar`), voxel by voxel. No model is called.
//   npx vite-node lab/banco/cantine-porta/uguali.ts -- <cartella universo> [<altra>…]
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../../src/kernel/bundle';
import { houseCellar, widenCellar } from '../../../src/kernel/cellar';
import { cellarOf, cellarStoreys, Forms, InlineRunner, walkIn, type ModelInfo } from '../../../src/kernel/forms';
import { prepareUniverse } from '../../../src/kernel/universes';
import { compileMjx } from '../../../src/mj/model';
import { runMjx } from '../../../src/mj/run';

const dirs = process.argv.slice(2).filter((a) => a !== '--');
let models = 0, same = 0;
const other: string[] = [];
for (const dir of ['', ...dirs]) {
  let files: Record<string, string> = { ...bundledFiles };
  if (dir) {
    const own: Record<string, string> = {};
    const take = (d: string) => {
      if (existsSync(path.join(dir, d))) for (const f of readdirSync(path.join(dir, d), { withFileTypes: true, recursive: true })) if (f.isFile()) own[path.relative(dir, path.join(f.parentPath, f.name)).split(path.sep).join('/')] = readFileSync(path.join(f.parentPath, f.name), 'utf8');
    };
    for (const d of ['models', 'modules', 'world', 'prompts']) take(d);
    for (const f of ['universe.json', 'seed.json']) if (existsSync(path.join(dir, f))) own[f] = readFileSync(path.join(dir, f), 'utf8');
    files = prepareUniverse(own, bundledFiles).files as Record<string, string>;
  }
  const forms = new Forms(new InlineRunner());
  forms.load(files);
  const index = JSON.parse(files['models/index.json']!) as Record<string, ModelInfo>;
  for (const [id, info] of Object.entries(index)) {
    const xml = files[`models/${id}.xml`];
    if (!xml || !cellarOf(info, xml)) continue;
    models++;
    const said: string[] = [];
    for (const seed of [1, 2, 3, 4]) {
      const q = forms.request(id, seed, undefined, { bare: true });
      if (!q || !q.base) continue;
      const m = compileMjx(q.xml, { ...(q.size ? { size: q.size } : {}), base: q.base, ...(q.files ? { files: q.files, self: id } : {}) });
      const r = runMjx(m, q.seed, { deadline: 60_000 });
      if (!r.finished) continue;
      const pal = m.program.palette;
      const before = widenCellar(r.grid, pal, q.vpt, q.base, m.actions, q.seed)?.grid ?? r.grid;
      const now = houseCellar(r.grid, pal, q.vpt, q.base, m.actions, q.seed);
      const cells = now?.grid.cells ?? r.grid.cells;
      if (cells.every((c, i) => c === before.cells[i])) {
        same++;
        continue;
      }
      said.push(`seme ${seed}: ${now?.way} (prima si scendeva: ${cellarStoreys(walkIn(before, pal, q.vpt, q.base, m.actions, q.seed), q.base, q.vpt).length > 0})`);
    }
    if (said.length) other.push(`${path.basename(dir) || 'seme'} ${id}: ${said.join(' · ')}`);
  }
  console.log(`${path.basename(dir) || 'il seme'}: fin qui ${models} strutture con la cantina, ${same} semi uguali, ${other.length} strutture cambiate`);
}
console.log(other.join('\n'));
