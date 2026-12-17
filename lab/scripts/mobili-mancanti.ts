// T711: which furniture the rooms of a universe need by their function and its library lacks. For every universe on the disk: whether it is a
// world of complexes, the furniture the library offers (`Forms.furniture`, as the kernel's rules read it), the kinds the world wants
// (`wantedFurniture`) and those it lacks (`furnitureLacking`), and for every function of a room which of its kinds the library has no piece of.
// With `--case` also the pieces the kernel's rules by function (`complexSeedInterior`) and the Scenografo's completed (`completeUseRules`) put
// in a kitchen and a living room of each complex the index has.
//   npx vite-node lab/scripts/mobili-mancanti.ts -- universes/neapolis [universes/aurora …] [--case]
// No calls, writes nothing in the universes.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { completeUseRules, complexSeedInterior } from '../../src/kernel/complexinterior';
import { FormCache, Forms, InlineRunner } from '../../src/kernel/forms';
import { FURNITURE_KINDS, furnitureLacking, isKind, wantedFurniture } from '../../src/kernel/furniture';
import type { InteriorRule } from '../../src/kernel/furnish';
import type { FileMap } from '../../src/kernel/types';

const args = process.argv.slice(2).filter((a) => a !== '--');
const dirs = args.filter((a) => !a.startsWith('--')).map((d) => path.resolve(d));
const rules = args.includes('--case');

async function readTree(root: string, sub: string, out: Record<string, string>): Promise<void> {
  for (const e of await fs.readdir(path.join(root, sub), { withFileTypes: true }).catch(() => [])) {
    const rel = `${sub}/${e.name}`;
    if (e.isDirectory()) await readTree(root, rel, out);
    else out[rel] = await fs.readFile(path.join(root, rel), 'utf8');
  }
}

const USES = [...new Set(FURNITURE_KINDS.flatMap((k) => k.uses))];
const total = new Map<string, number>();
for (const dir of dirs) {
  const files: Record<string, string> = {};
  for (const sub of ['models', 'modules']) await readTree(dir, sub, files);
  for (const f of ['universe.json', 'seed.json']) files[f] = await fs.readFile(path.join(dir, f), 'utf8').catch(() => '');
  const config = JSON.parse(files['universe.json'] || '{}') as { complexes?: boolean; kernel?: string };
  const forms = new Forms(new InlineRunner(new FormCache()));
  forms.load(files as FileMap);
  const catalogue = forms.catalogue();
  const wanted = wantedFurniture(config.complexes === true);
  const lacking = furnitureLacking(wanted, catalogue);
  for (const key of lacking) total.set(key, (total.get(key) ?? 0) + 1);
  console.log(`\n${path.basename(dir)} (kernel ${config.kernel ?? '?'}${config.complexes ? ', complessi' : ''}): ${catalogue.length} mobili offerti, vuole ${wanted.length} cose, ne mancano ${lacking.length}: ${lacking.join(', ') || '-'}`);
  for (const k of wanted) {
    const has = catalogue.filter((p) => isKind(k, p)).map((p) => p.name);
    console.log(`  ${k.key.padEnd(9)} ${has.length ? has.join(', ') : 'NESSUNO'}`);
  }
  const byUse = USES.map((use) => [use, wanted.filter((k) => k.uses.includes(use) && lacking.includes(k.key)).map((k) => k.key)] as const).filter(([, l]) => l.length);
  if (byUse.length) console.log(`  per funzione, manca: ${byUse.map(([u, l]) => `${u} ${l.join('+')}`).join(' · ')}`);
  if (!rules) continue;
  const seed = complexSeedInterior(catalogue)?.rules ?? [];
  const index = JSON.parse(files['models/index.json'] ?? '{}') as Record<string, { interior?: { rules?: InteriorRule[]; author?: string } }>;
  for (const [id, e] of Object.entries(index)) {
    if (!id.startsWith('complex-')) continue;
    const own = e.interior?.rules ?? [];
    const done = completeUseRules(own, catalogue);
    for (const use of ['kitchen', 'living'] as const) {
      const rule = done.find((r) => r.use === use) ?? seed.find((r) => r.use === use);
      const by = own.some((r) => r.use === use) ? `Scenografo${done.find((r) => r.use === use) !== own.find((r) => r.use === use) ? ' completato' : ''}` : 'kernel';
      console.log(`  ${id} ${use}: ${rule ? `${rule.furniture.join(', ')} ×${rule.count} (${by})` : 'nessuna regola'}`);
    }
  }
}
if (dirs.length > 1) console.log(`\nin ${dirs.length} universi mancano: ${[...total].map(([k, n]) => `${k} ${n}`).join(', ') || '-'}`);
