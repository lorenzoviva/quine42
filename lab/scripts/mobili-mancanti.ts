// T711: which furniture the rooms of a universe need by their function and its library lacks. For every universe on the disk: whether it is a
// world of complexes, the furniture the library offers (`Forms.furniture`, as the kernel's rules read it), the kinds the world wants
// (`wantedFurniture`) and those it lacks (`furnitureLacking`), and for every function of a room which of its kinds the library has no piece of.
// With `--case` also the pieces the kernel's rules by function (`complexSeedInterior`) and the Scenografo's completed (`completeUseRules`) put
// in a kitchen and a living room of each complex the index has.
//   npx vite-node lab/scripts/mobili-mancanti.ts -- universes/neapolis [universes/aurora …] [--case] [--forgia [--chiavi sofa,fitting]]
// With --forgia (only on a copy: it commits in it) the local models first write what the library lacks, as the generator would
// (`--rigenera libreria --generi furniture`): the Forge the piece, the Sculptor its model; the files go into the copy in one commit, for the
// offline test in the browser. Without it no calls, and nothing is written in the universes.
import { promises as fs } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { readBible } from '../../src/kernel/agents/council';
import { bundledFiles } from '../../src/kernel/bundle';
import { MemoryChunks } from '../../src/kernel/chunks';
import { Kernel } from '../../src/kernel/kernel';
import { libraryRoundSteps } from '../../src/kernel/libraryround';
import { memoryStore } from '../../src/kernel/repo';
import { prepareUniverse } from '../../src/kernel/universes';
import path from 'node:path';
import { completeUseRules, complexSeedInterior } from '../../src/kernel/complexinterior';
import { FormCache, Forms, InlineRunner } from '../../src/kernel/forms';
import { FURNITURE_KINDS, furnitureLacking, isKind, usedFunctions, wantedFurniture } from '../../src/kernel/furniture';
import { ROOM_USES } from '../../src/kernel/brickfabric';
import type { InteriorRule } from '../../src/kernel/furnish';
import type { FileMap } from '../../src/kernel/types';

const args = process.argv.slice(2).filter((a) => a !== '--');
const dirs = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--chiavi').map((d) => path.resolve(d));
const rules = args.includes('--case');
const forge = args.includes('--forgia');
const keysAt = process.argv.indexOf('--chiavi');
const keys = keysAt > 0 ? (process.argv[keysAt + 1] ?? '').split(',').filter(Boolean) : [];

/** The local models as the generator's queue (the director asks only with models), as those of the world (ADR-0222). */
class Queue extends MockAiModels {
  readonly name = 'differita' as 'offline';
}

/** What the generator would write in a universe on disk (T711), with the local models; one commit in the copy. */
async function forgeInto(dir: string): Promise<void> {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const files: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = await fs.readFile(path.join(dir, p), 'utf8');
  const k = await Kernel.boot({ files: prepareUniverse(files, bundledFiles).files, store: memoryStore(), ai: new Queue(), chunks: new MemoryChunks() });
  (k.ai as MockAiModels).world = readBible(k.files)?.title ?? '';
  const before = { ...k.repo.working };
  // With --chiavi (T727) the kinds said, one by one, past the director's floor (`Kernel.growFurniture`): the bath, the sofa, the booth…
  if (keys.length) for (const key of keys) console.log(`  furniture:${key}: ${await k.growFurniture(key)}`);
  else for await (const step of libraryRoundSteps(k, { genres: ['furniture'] }, new Set())) console.log(`  ${step.id}: ${await step.run()}`);
  const after = k.repo.working;
  let n = 0;
  for (const f of Object.keys(after)) {
    if (before[f] === after[f] || !(f.startsWith('modules/') || f.startsWith('models/') || f.startsWith('world/'))) continue;
    await fs.mkdir(path.dirname(path.join(dir, f)), { recursive: true });
    await fs.writeFile(path.join(dir, f), after[f]);
    n++;
  }
  if (n) {
    execFileSync('git', ['add', '-A'], { cwd: dir });
    execFileSync('git', ['-c', 'user.name=Kernel', '-c', 'user.email=kernel@rune.local', 'commit', '-q', '-m', 'prova T711/T727: i mobili che mancano, dalla Fucina e dallo Scultore dei modelli locali'], { cwd: dir });
  }
  console.log(`  ${n} file scritti nella copia${n ? ', un commit' : ''}`);
}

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
  if (forge) await forgeInto(dir);
  const files: Record<string, string> = {};
  for (const sub of ['models', 'modules']) await readTree(dir, sub, files);
  for (const f of ['universe.json', 'seed.json']) files[f] = await fs.readFile(path.join(dir, f), 'utf8').catch(() => '');
  const config = JSON.parse(files['universe.json'] || '{}') as { complexes?: boolean; kernel?: string };
  const forms = new Forms(new InlineRunner(new FormCache()));
  forms.load(files as FileMap);
  const catalogue = forms.catalogue();
  // The functions the kinds of unit of its complexes use (T727): the bath, the sofa, the fitting booth, the vending machine where they do.
  const units = Object.entries(files).filter(([f]) => /^modules\/[^/]+\/manifest\.json$/.test(f)).flatMap(([, t]) => {
    try {
      const u = (JSON.parse(t) as { units?: unknown }).units;
      return Array.isArray(u) ? (u as Array<{ letters: Record<string, string>; zones?: Array<{ zone: string }> }>) : [];
    } catch {
      return [];
    }
  });
  const wanted = wantedFurniture(config.complexes === true, config.complexes === true ? usedFunctions(units, ROOM_USES) : undefined, forms.furnishing.kinds);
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
  const seed = complexSeedInterior(catalogue, forms.furnishing)?.rules ?? [];
  const index = JSON.parse(files['models/index.json'] ?? '{}') as Record<string, { interior?: { rules?: InteriorRule[]; author?: string } }>;
  for (const [id, e] of Object.entries(index)) {
    if (!id.startsWith('complex-')) continue;
    const own = e.interior?.rules ?? [];
    const done = completeUseRules(own, catalogue, seed, forms.furnishing);
    for (const use of ['kitchen', 'living'] as const) {
      // The first rule a room of the function takes: one of its function, or one without (`ruleFor`, a room of any kind), then the kernel's after.
      const first = done.find((r) => r.room !== 'cellar' && !r.storey && !r.area && (r.use === use || !r.use));
      const rule = first ?? seed.find((r) => r.use === use);
      const by = !first ? 'kernel dopo' : own.includes(first) ? `Scenografo${first.use ? '' : ' generica'}` : first.use && own.some((r) => r.use === use) ? 'Scenografo completato' : 'kernel davanti';
      console.log(`  ${id} ${use}: ${rule ? `${rule.furniture.join(', ')} ×${rule.count} (${by})` : 'nessuna regola'}`);
    }
  }
}
if (dirs.length > 1) console.log(`\nin ${dirs.length} universi mancano: ${[...total].map(([k, n]) => `${k} ${n}`).join(', ') || '-'}`);
