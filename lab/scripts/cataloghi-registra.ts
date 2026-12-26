// T778 (ADR-0443): what the catalogues of the settings answer on real universes, to compare a kernel with another. For every universe: the
// vehicles of its setting and those its library lacks, the furniture it wants and lacks (`libraryState`), the interior of every complex as its form
// carries it (the rules, the pieces, the seeds: `Forms.request`), its kernel's rules by function. It reads the universes and writes nothing in them;
// it imports only what the kernel had before T778 too, so the same file runs in a copy of an older commit.
//   npx vite-node lab/scripts/cataloghi-registra.ts -- <universi…> --registra lab/out/prima.json
//   npx vite-node lab/scripts/cataloghi-registra.ts -- <universi…> --confronta lab/out/prima.json
// With `--nomi <file>` the names of their libraries (models and modules; no text but the names), once each: the fixture of
// tests/world-settings.test.ts, where the lists of words answer as the expressions they took the place of.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { MemoryChunks } from '../../src/kernel/chunks';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { complexModelId, complexModules } from '../../src/kernel/complex';
import { complexSeedInterior } from '../../src/kernel/complexinterior';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { prepareUniverse } from '../../src/kernel/universes';

const args = process.argv.slice(2).filter((a) => a !== '--');
const valueOf = (flag: string) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
const flags = ['--registra', '--confronta', '--nomi'];
const dirs = args.filter((a, i) => !a.startsWith('--') && !flags.includes(args[i - 1])).map((d) => path.resolve(d));

async function readTree(root: string, sub: string, out: Record<string, string>): Promise<void> {
  for (const e of await fs.readdir(path.join(root, sub), { withFileTypes: true }).catch(() => [])) {
    const rel = sub ? `${sub}/${e.name}` : e.name;
    if (e.name.startsWith('.') || rel === 'maps') continue;
    if (e.isDirectory()) await readTree(root, rel, out);
    else out[rel] = await fs.readFile(path.join(root, rel), 'utf8');
  }
}

const names = new Map<string, Set<string>>();
const note = (kind: string, id: string, name: unknown) => {
  if (typeof name !== 'string' || !name) return;
  if (!names.has(kind)) names.set(kind, new Set());
  names.get(kind)!.add(`${id}|${name}`);
};

const seen: Record<string, unknown> = {};
for (const dir of dirs) {
  const files: Record<string, string> = {};
  await readTree(dir, '', files);
  const up = prepareUniverse(files, bundledFiles);
  const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
  const s = k.libraryState();
  const catalogue = k.forms.catalogue();
  const ids = complexModules(k.files).flatMap((mod) => mod.massings.flatMap((m) => [undefined, ...mod.quarters].map((q) => complexModelId(mod.setting, m.name, q?.name))));
  const complexes = Object.fromEntries(ids.sort().map((id) => [id, k.forms.request(id, 1)?.interior ?? null]));
  const at = path.relative(path.resolve('.'), dir).replace(/\\/g, '/').split('/').slice(-3).join('/');
  seen[at] = {
    rides: k.settingRides().map((r) => [r.key, r.medium, r.request]),
    ridesWanted: s.ridesWanted,
    ridesLacking: s.ridesLacking,
    furnitureKinds: s.furnitureKinds,
    furnitureKindsWanted: s.furnitureKindsWanted,
    furnitureLacking: s.furnitureLacking,
    seedInterior: complexSeedInterior(catalogue) ?? null,
    complexes,
  };
  console.log(`${at}: ${catalogue.length} mobili, mezzi che mancano ${(s.ridesLacking ?? []).join(', ') || '-'}, mobili che mancano ${(s.furnitureLacking ?? []).join(', ') || '-'}, ${Object.keys(complexes).length} complessi (${Object.values(complexes).filter(Boolean).length} arredati)`);
  for (const [id, e] of Object.entries(JSON.parse(files['models/index.json'] ?? '{}') as Record<string, { name?: string }>)) note('models', id, e?.name ?? id);
  for (const m of k.modules.values()) note('modules', m.manifest.id, m.manifest.name);
}

const nomi = valueOf('--nomi');
if (nomi) {
  const out = Object.fromEntries([...names].map(([kind, set]) => [kind, [...set].sort().map((x) => x.split('|'))]));
  await fs.writeFile(nomi, `{\n${Object.entries(out).map(([kind, list]) => `"${kind}": [\n${list.map((x) => JSON.stringify(x)).join(',\n')}\n]`).join(',\n')}\n}\n`);
  console.log(`${nomi}: ${Object.entries(out).map(([kind, l]) => `${kind} ${l.length}`).join(', ')}`);
}
const registra = valueOf('--registra');
if (registra) await fs.writeFile(registra, JSON.stringify(seen, null, 1));
const confronta = valueOf('--confronta');
if (confronta) {
  const before = JSON.parse(await fs.readFile(confronta, 'utf8')) as Record<string, Record<string, unknown>>;
  let different = 0;
  for (const [at, now] of Object.entries(JSON.parse(JSON.stringify(seen)) as Record<string, Record<string, unknown>>))
    for (const [field, v] of Object.entries(now))
      if (JSON.stringify(v) !== JSON.stringify(before[at]?.[field])) {
        different++;
        console.log(`DIVERSO ${at} ${field}\n  prima ${JSON.stringify(before[at]?.[field])?.slice(0, 400)}\n  dopo  ${JSON.stringify(v)?.slice(0, 400)}`);
      }
  console.log(different ? `${different} differenze` : `nessuna differenza su ${Object.keys(seen).length} universi`);
  process.exit(different ? 1 : 0);
}
process.exit(0);
