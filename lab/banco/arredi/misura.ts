// The things of the complexes of a universe (T834): what stands where, in which measure, what it costs. Reads the universe, never writes it.
// `npx vite-node lab/banco/arredi/misura.ts -- <cartella dell'universo> [masse, es. lot,block] [semi]`
import fs from 'node:fs';
import path from 'node:path';
import { complexModules, complexModelId } from '../../../src/kernel/complex';
import { Forms, InlineRunner, runForm } from '../../../src/kernel/forms';
import type { FileMap } from '../../../src/kernel/types';
const args = process.argv.slice(2).filter((a) => a !== '--');
const root = args[0];
const read = (dir: string, out: FileMap = {}, base = ''): FileMap => {
  for (const e of fs.readdirSync(path.join(dir, base), { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const p = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) read(dir, out, p);
    else out[p] = fs.readFileSync(path.join(dir, p), 'utf8').replace(/\r\n/g, '\n');
  }
  return out;
};
const files = read(root);
const setting = JSON.parse(files['universe.json']).setting as string;
const forms = new Forms(new InlineRunner());
forms.load(files);
const mod = complexModules(files).find((m) => m.setting === setting)!;
const wanted = (args[1] ?? 'lot').split(',');
for (const m of mod.massings.filter((x) => wanted.includes(x.name)))
  for (let seed = 1; seed <= Number(args[2] ?? 2); seed++) {
    const q = forms.request(complexModelId(setting, m.name), seed, undefined, { bare: true })!;
    const t0 = performance.now();
    const r = runForm(q);
    const ms = performance.now() - t0;
    const c = r.complex!;
    const things = (r.furniture ?? []).filter((f) => (f as { prop?: string }).prop);
    const at = new Map<string, string[]>();
    for (const b of c.record.bays) for (const p of b.props ?? []) if (p.model) (at.get(b.tags.join('+')) ?? at.set(b.tags.join('+'), []).get(b.tags.join('+'))!).push(`${p.kind}(${(p.box[3] - p.box[0] + 1)}x${p.box[4] - p.box[1] + 1}x${p.box[5] - p.box[2] + 1})`);
    console.log(`== ${setting} ${m.name} seme ${seed} → ${c.seed}: ${Math.round(ms)} ms, lettere ${r.grid.alphabet.length}, props ${JSON.stringify(c.props)}, cose ${things.length}, voxel delle cose ${things.reduce((n, f) => n + f.cells!.length, 0)}, luci ${things.filter((f) => (f as { light?: unknown }).light).length}, aperti chiusi ${c.proof.openOut?.length}, problemi ${c.problems?.length ?? 0}`);
    for (const [k, l] of at) {
      const n = new Map<string, number>();
      for (const x of l) n.set(x, (n.get(x) ?? 0) + 1);
      console.log('   ', k, [...n].map(([a, b]) => `${a}${b > 1 ? ` ×${b}` : ''}`).join(', '));
    }
  }
