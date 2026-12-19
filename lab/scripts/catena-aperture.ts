// T725 (C3 of the chain of docs/design/catena-delle-scale.md; the openings from the pool of the library): the complexes of the seed woven as
// the game weaves them, with the pool of the openings its forms bring (offline: the six of the seed of every setting), measured on many seeds
// of every massing of the three settings: the doors by type, those that wear a leaf and of which voice, why the others stay bare, the proof
// with and without the leaves (the walk passes as before), the windows by the plan. No calls to a model.
//
//   npx vite-node lab/scripts/catena-aperture.ts -- [--semi 6] [--blocchi 2] [--solo neapolis] [--massa lot] [--json lab/catena/misure/aperture.json]
import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { buildComplex, complexModelId, complexModules, moduleFiles, type ComplexResult } from '../../src/kernel/complex';
import { complexOpenings, Forms, InlineRunner } from '../../src/kernel/forms';

const args = process.argv.filter((a) => a !== '--').slice(2);
const at = (flag: string) => args.indexOf(flag);
const num = (flag: string, d: number) => (at(flag) >= 0 ? Number(args[at(flag) + 1]) : d);
const only = at('--solo') >= 0 ? args[at('--solo') + 1] : undefined;
const onlyMassing = at('--massa') >= 0 ? args[at('--massa') + 1] : undefined;
const jsonOut = at('--json') >= 0 ? args[at('--json') + 1] : undefined;
const forms = new Forms(new InlineRunner());
forms.load(bundledFiles);
const pct = (n: number, d: number) => (d ? `${Math.round((1000 * n) / d) / 10} %` : '—');
const score = (r: ComplexResult) => {
  const p = r.info.proof;
  return { ground: p.groundOut.length, storeys: p.storeysOut?.length ?? 0, graph: p.onlyGraph.length, open: p.openOut?.length ?? 0, person: p.personOut?.length ?? 0 };
};

const report: Record<string, unknown> = {};
for (const mod of complexModules(bundledFiles).filter((m) => !only || m.setting === only)) {
  const mf = moduleFiles(bundledFiles, mod.dir);
  for (const spec of mod.massings) {
    if (onlyMassing && spec.name !== onlyMassing) continue;
    const req = forms.request(complexModelId(mod.setting, spec.name), 1, undefined, { bare: true });
    const pool = complexOpenings(req?.complex?.openings);
    const n = spec.ground === 'block' ? num('--blocchi', 2) : num('--semi', 6);
    const t = { asked: 0, woven: 0, doors: {} as Record<string, number>, placed: 0, bare: {} as Record<string, number>, voices: {} as Record<string, number>, sameProof: 0, worse: [] as string[], windows: 0, ms: 0, msBare: 0, failed: [] as string[] };
    for (let s = 1; s <= n; s++) {
      t.asked++;
      let r: ComplexResult, b: ComplexResult;
      try {
        const t0 = performance.now();
        r = buildComplex(mod, mf, spec.name, s, { openings: pool });
        t.ms += performance.now() - t0;
        const t1 = performance.now();
        b = buildComplex(mod, mf, spec.name, s);
        t.msBare += performance.now() - t1;
      } catch (e) {
        t.failed.push(`seme ${s}: ${(e as Error).message.slice(0, 160)}`);
        continue;
      }
      t.woven++;
      t.windows += r.facades.windows;
      for (const d of r.info.plan?.doors ?? []) {
        t.doors[d.type] = (t.doors[d.type] ?? 0) + 1;
        if (d.opening?.model) (t.placed++, (t.voices[d.opening.model] = (t.voices[d.opening.model] ?? 0) + 1));
        else t.bare[`${d.type}:${d.opening?.bare ?? '-'}`] = (t.bare[`${d.type}:${d.opening?.bare ?? '-'}`] ?? 0) + 1;
      }
      const a = score(r), z = score(b);
      if (r.info.seed === b.info.seed && JSON.stringify(a) === JSON.stringify(z)) t.sameProof++;
      else if (t.worse.length < 4) t.worse.push(`seme ${s}: ${JSON.stringify(z)} → ${JSON.stringify(a)} (seme ${b.info.seed} → ${r.info.seed})`);
    }
    const doors = Object.values(t.doors).reduce((x, y) => x + y, 0);
    console.log(`${mod.setting}/${spec.name}: ${t.woven}/${t.asked} tessuti, ${doors} porte, con l'anta ${t.placed} (${pct(t.placed, doors)}), prova uguale a senza ${t.sameProof}/${t.woven}, ${Math.round(t.ms / Math.max(1, t.woven))} ms (senza ${Math.round(t.msBare / Math.max(1, t.woven))})`);
    console.log(`  porte: ${JSON.stringify(t.doors)}`);
    console.log(`  nude: ${JSON.stringify(t.bare)}`);
    console.log(`  voci: ${JSON.stringify(t.voices)}`);
    for (const w of t.worse) console.log(`  prova diversa: ${w}`);
    for (const f of t.failed) console.log(`  non si tesse: ${f}`);
    report[`${mod.setting}/${spec.name}`] = t;
  }
}
if (jsonOut) {
  fs.mkdirSync(path.dirname(jsonOut), { recursive: true });
  fs.writeFileSync(jsonOut, JSON.stringify(report, null, 1));
}
