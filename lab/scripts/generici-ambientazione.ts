// T712: the seed's generic houses of each setting (tools/generici/generici.ts) run at their first seeds, measured as the Sculptor's checks
// measure a house one enters (`habitableParts`: the storeys reached from the door, the largest square of floor under a ceiling a storey high,
// the door) and photographed beside the medieval generics, at the scale of the world:
//   npx vite-node lab/scripts/generici-ambientazione.ts -- [--foto lab/banco/generici] [--semi 2]
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { Forms, InlineRunner, habitableParts, runForm, vptOf } from '../../src/kernel/forms';
import { partVoxels } from '../../src/mj/classes';
import { cartoonRender, render, sheet, type Picture } from '../../src/mj/photo';
import type { Grid3, PaletteEntry } from '../../src/mj/engine';
import { GENERIC_SETTINGS, genericId } from '../../tools/generici/generici';
import { png } from './png';

const args = process.argv.slice(2).filter((a) => a !== '--');
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const PHOTOS = opt('--foto');
const SEEDS = Number(opt('--semi') ?? 2);
const forms = new Forms(new InlineRunner());
forms.load(bundledFiles);
const t = (v: number) => v.toFixed(2).replace('.', ',');
console.log('| modello | seme | scatola (caselle) | piani dalla porta | quadrato più grande (caselle) | porta (caselle) |');
console.log('|---|---|---|---|---|---|');
const sheets: Record<string, Picture[]> = { building: [], structure: [] };
for (const cls of ['building', 'structure'] as const)
  for (const id of [cls, ...GENERIC_SETTINGS.map((s) => genericId(cls, s))])
    for (let seed = 1; seed <= SEEDS; seed++) {
      const req = forms.request(id, seed, undefined, { bare: true })!;
      const r = runForm(req);
      const vpt = req.vpt ?? vptOf(forms.info(id));
      const m = habitableParts(r.grid, r.palette, vpt, partVoxels(vpt).storey.clear, req.base ?? 0, r.model.actions, req.seed);
      const side = Math.max(0, ...m.rooms.map((x) => x.room));
      const door = Math.max(0, ...m.doors.map((d) => d.height));
      console.log(`| \`${id}\` | ${seed} | ${[r.grid.X, r.grid.Y, r.grid.Z].map((v) => t(v / vpt)).join(' × ')} | ${m.storeys.length} | ${t(side / vpt)} | ${t(door / vpt)} |`);
      if (seed === 1 && PHOTOS) sheets[cls].push(render(r.grid as Grid3, r.palette as Record<string, PaletteEntry>, 0, cartoonRender(Math.max(1, Math.round(80 / vpt)))));
    }
if (PHOTOS) {
  await fs.mkdir(PHOTOS, { recursive: true });
  for (const [cls, pics] of Object.entries(sheets)) await fs.writeFile(path.join(PHOTOS, `generici-${cls}.png`), png(sheet(pics, 1, 12, [112, 150, 84])));
}
process.exit(0);
