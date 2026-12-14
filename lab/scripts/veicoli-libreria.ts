// T678: the vehicles of a universe's library and how many the composer puts in its places, offline, without writing anything:
//   npx vite-node lab/scripts/veicoli-libreria.ts -- universes/<nome> [--raggio 6]
// The vehicles of the library (every module with `vehicle`: its medium, its origin, whether the plans may place it, the Council's), what the
// setting of the world asks of them (`settingRides`), then a kernel on the local models composes every place of a square around the start
// (`composeAt`, as the game would, the planned ones too) and says how many of them are settled, how many have a vehicle and how many.
// With --forgia (only on a copy: it commits in it) the local models first forge the vehicles of the setting the library lacks, as the director
// of the library would online (`growRides`), and the files they wrote go into the universe on disk in one commit: for the offline test in the
// browser. For a universe of the Council the director asks them online; for a universe on disk the generator (`--rigenera libreria`).
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MemoryChunks } from '../../src/kernel/chunks';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { vehicleSpecOf } from '../../src/kernel/vehicle';
import { COUNCIL_ORIGINS } from '../../src/kernel/vehicleclaim';
import { settles } from '../../src/kernel/complex';
import { readBible } from '../../src/kernel/agents/council';
import { ridesLacking } from '../../src/kernel/rides';
import { COMUNE } from '../../src/kernel/cards';

const args = process.argv.slice(2).filter((a) => a !== '--');
const dir = path.resolve(args.find((a) => !a.startsWith('--'))!);
const radius = Number(args[args.indexOf('--raggio') + 1]) || 6;
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
const files: Record<string, string> = {};
for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = await fs.readFile(path.join(dir, p), 'utf8');
const up = prepareUniverse(files, bundledFiles);
const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
const title = readBible(k.files)?.title ?? '';
const rides = [...k.modules.values()].filter((m) => vehicleSpecOf(m.manifest.vehicle));
const setting = k.settingRides();
console.log(`${path.basename(dir)} «${title}»: ${rides.length} veicoli nella libreria; l'ambientazione chiede ${setting.map((r) => `${r.key} (${r.medium})`).join(', ') || 'niente'}; mancano ${ridesLacking(setting, rides.filter((m) => COUNCIL_ORIGINS.has(m.manifest.origin ?? '')).map((m) => ({ name: m.manifest.name, medium: vehicleSpecOf(m.manifest.vehicle)!.medium }))).join(', ') || 'nessuno'}`);
for (const m of rides) {
  const spec = vehicleSpecOf(m.manifest.vehicle)!;
  console.log(`  ${m.manifest.id} «${m.manifest.name}» ${spec.medium}, ${m.manifest.origin ?? 'a mano'}${COUNCIL_ORIGINS.has(m.manifest.origin ?? '') ? '' : ' (i luoghi non lo mettono)'}`);
}
if (args.includes('--forgia')) {
  const before = { ...k.repo.working };
  // The local models as those of this world (ADR-0222: abroad they are inert).
  (k.ai as MockAiModels).world = title;
  const lacking = ridesLacking(setting, rides.filter((m) => COUNCIL_ORIGINS.has(m.manifest.origin ?? '')).map((m) => ({ name: m.manifest.name, medium: vehicleSpecOf(m.manifest.vehicle)!.medium })));
  for (const key of lacking) {
    const ride = setting.find((r) => r.key === key)!;
    const r = await k.forgeModule(ride.request, 'cartografo', 'object', false, COMUNE);
    const m = r.id ? k.modules.get(r.id)?.manifest : undefined;
    console.log(`  la Fucina (modelli locali) per ${key}: ${r.ok ? `${r.id} «${m?.name}» ${vehicleSpecOf(m?.vehicle)?.medium ?? 'non un veicolo'}` : r.summary}`);
  }
  const after = k.repo.working;
  let n = 0;
  for (const f of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (before[f] === after[f] || f.startsWith('maps/') || (f in after && !(f.startsWith('modules/') || f.startsWith('models/') || f.startsWith('world/')))) continue;
    const at = path.join(dir, f);
    if (after[f] === undefined) continue;
    await fs.mkdir(path.dirname(at), { recursive: true });
    await fs.writeFile(at, after[f]);
    n++;
  }
  if (n) {
    execFileSync('git', ['add', '-A'], { cwd: dir });
    execFileSync('git', ['-c', 'user.name=Kernel', '-c', 'user.email=kernel@rune.local', 'commit', '-q', '-m', 'prova T678: i mezzi della sua ambientazione dalla Fucina dei modelli locali'], { cwd: dir });
  }
  console.log(`  ${n} file scritti nella copia${n ? ', un commit' : ''}`);
}
let places = 0, settled = 0, withRide = 0, total = 0, onStreet = 0;
const byModule = new Map<string, number>();
for (let cy = -radius; cy <= radius; cy++)
  for (let cx = -radius; cx <= radius; cx++) {
    const plan = await k.composeAt(cx, cy);
    if (!plan) continue;
    places++;
    const lives = settles(k.content.layouts[plan.layout]);
    if (lives) settled++;
    const here = plan.objects.filter((o) => vehicleSpecOf(k.modules.get(o.module)?.manifest.vehicle));
    if (here.length) withRide++;
    total += here.length;
    if (here.length && k.content.layouts[plan.layout]?.street) onStreet++;
    for (const o of here) byModule.set(o.module, (byModule.get(o.module) ?? 0) + 1);
  }
console.log(`luoghi composti ${places} (raggio ${radius}), abitati ${settled}, con un veicolo ${withRide} (${onStreet} su strade larghe), veicoli ${total} (${(total / Math.max(1, settled)).toFixed(2)} per luogo abitato)`);
for (const [id, n] of [...byModule].sort((a, b) => b[1] - a[1])) console.log(`  ${id}: ${n}`);
process.exit(0);
