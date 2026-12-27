// A hundred castles walked (T837): every storey and the way on the walls reached on foot from the gate, seed by seed, with the kernel's walk on the
// voxels; how many seeds needed another seed, what each castle has inside, how long it takes.
//
//   npx vite-node lab/banco/castello/semi.ts -- [--massa castle-block] [--da 1] [--semi 100] [--intero]   (--intero with the facades and the roofs)

import { buildComplex, complexModules, moduleFiles } from '../../../src/kernel/complex';
import { castleWalk } from '../../../tests/castello-criteri';
import { seedModules } from './impronte';

const args = process.argv.slice(2);
const opt = (name: string, otherwise: string) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : otherwise);
const files = seedModules();
const mod = complexModules(files).find((m) => m.setting === 'aurora')!;
const mf = moduleFiles(files, mod.dir);
for (const massing of opt('massa', 'castle-block,castle-lot').split(',')) {
  const from = Number(opt('da', '1')), n = Number(opt('semi', '100'));
  let bad = 0, again = 0, ms = 0;
  const has: Record<string, number> = {};
  const why: string[] = [];
  for (let seed = from; seed < from + n; seed++) {
    const t0 = performance.now();
    try {
      const r = buildComplex(mod, mf, massing, seed, { quarter: 'castello', ...(args.includes('--intero') ? {} : { bare: true }) });
      ms += performance.now() - t0;
      if (r.info.seed !== seed) again++, why.push(`seme ${seed}: preso ${r.info.seed}`);
      const lost = castleWalk(r);
      if (lost.length) bad++, why.push(`seme ${seed}: ${lost.slice(0, 3).join('; ')}`);
      for (const t of new Set(r.info.plan!.units.map((u) => u.type ?? `${u.kind}!`))) has[t] = (has[t] ?? 0) + 1;
      if (r.info.underProblem) why.push(`seme ${seed}: ${r.info.underProblem}`);
      if (r.info.plan!.made.storeys.rule || r.info.plan!.made.units.rule) why.push(`seme ${seed}: dalla regola ${JSON.stringify(r.info.plan!.made)}`);
    } catch (e) {
      bad++;
      why.push(`seme ${seed}: ${(e as Error).message.slice(0, 300)}`);
    }
  }
  console.log(`${massing}: ${n - bad} su ${n} raggiunti a piedi per intero, ${again} con un altro seme, ${Math.round(ms / n)} ms l'uno`);
  console.log(`  ciò che hanno: ${Object.entries(has).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  for (const w of why.slice(0, 20)) console.log(`  ${w}`);
}
