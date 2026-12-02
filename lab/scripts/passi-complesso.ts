// T656: how long each step of a complex's form holds the world, offline (the world process gives each step a turn of its own, ADR-0335):
//   npx vite-node lab/scripts/passi-complesso.ts -- universes/<nome> [massa] [semi]
// The universe's tracked files as the browser takes them, its module of complexes, each massing (or the one named) woven `semi` times with the
// seeds 1…n; for every step its milliseconds, then the phases of the seed kept (`ms`). A step over a second is a silence of the world.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { buildComplexSteps, complexModules, moduleFiles } from '../../src/kernel/complex';

const args = process.argv.filter((a) => a !== '--');
const dir = path.resolve(args[2]);
const only = args[3];
const seeds = Number(args[4] ?? 2);
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
const raw: Record<string, string> = {};
for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) raw[p] = await fs.readFile(path.join(dir, p), 'utf8');
const files = prepareUniverse(raw, bundledFiles).files;
for (const mod of complexModules(files)) {
  const own = moduleFiles(files, mod.dir);
  for (const m of mod.massings) {
    if (only && m.name !== only) continue;
    for (let seed = 1; seed <= seeds; seed++) {
      const steps = buildComplexSteps(mod, own, m.name, seed);
      const times: number[] = [];
      let r: IteratorResult<void, unknown>;
      for (;;) {
        const t0 = performance.now();
        r = steps.next(0);
        times.push(Math.round(performance.now() - t0));
        if (r.done) break;
      }
      const res = r.value as { ms: Record<string, number>; info: { late?: boolean; problems?: string[] } };
      const ms = Object.fromEntries(Object.entries(res.ms).map(([k, v]) => [k, Math.round(v)]));
      console.log(`${mod.id} ${m.name} seme ${seed}: passi ${times.join(' ')} ms; il più lungo ${Math.max(...times)} ms; fasi ${JSON.stringify(ms)}${res.info.late ? ' (fuori tempo)' : ''}`);
    }
  }
}
process.exit(0);
