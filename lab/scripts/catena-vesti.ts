// T724 (C2 of the chain of docs/design/catena-delle-scale.md; the set dresses the plan): the complexes of the seed woven on their plans as the
// game weaves them (`buildComplex`: the massing mended, the plan, the set that dresses it, the wave, the passes, the proof on every storey),
// measured on many seeds of every massing of the three settings. No calls to a model.
//
//   npx vite-node lab/scripts/catena-vesti.ts -- [--semi 8] [--blocchi 3] [--solo neapolis] [--massa lot] [--senza-sottosuolo] [--prima] [--json lab/catena/misure/vesti.json]
//     for every massing: how many complexes hold at the seed asked and at which try, what the proof finds (bays the body does not reach on
//     the ground and above, bays the graph alone reaches, open bays a person does not reach), the corridor cells, the units and the homes
//     with their rooms, the doors by type, the time. `--prima` weaves the same complexes as before the plan (the wave decides the inside)
//     and measures them the same way.
import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { buildComplex, complexModules, moduleFiles, type ComplexResult } from '../../src/kernel/complex';

const args = process.argv.filter((a) => a !== '--').slice(2);
const at = (flag: string) => args.indexOf(flag);
const num = (flag: string, d: number) => (at(flag) >= 0 ? Number(args[at(flag) + 1]) : d);
const only = at('--solo') >= 0 ? args[at('--solo') + 1] : undefined;
const onlyMassing = at('--massa') >= 0 ? args[at('--massa') + 1] : undefined;
const jsonOut = at('--json') >= 0 ? args[at('--json') + 1] : undefined;
const before = args.includes('--prima');
const under = !args.includes('--senza-sottosuolo');
const from = num('--da', 1);
const mods = complexModules(bundledFiles).filter((m) => !only || m.setting === only);
const pct = (n: number, d: number) => (d ? `${Math.round((1000 * n) / d) / 10} %` : '—');

const report: Record<string, unknown> = {};
for (const mod of mods) {
  const mf = moduleFiles(bundledFiles, mod.dir);
  const groups: Record<string, unknown> = {};
  for (const spec of mod.massings) {
    if (onlyMassing && spec.name !== onlyMassing) continue;
    const quarters = mod.quarters.filter((q) => q.band === undefined && (q.massings[spec.name] ?? 0) > 0).map((q) => q.name);
    const n = spec.ground === 'block' ? num('--blocchi', 3) : num('--semi', 8);
    const t = {
      asked: 0, woven: 0, atSeed: 0, failed: [] as string[], problems: [] as string[],
      bays: 0, cells: 0, rooms: 0, units: {} as Record<string, number>, uses: {} as Record<string, number>, doors: {} as Record<string, number>,
      dwellings: 0, whole: 0, groundOut: 0, storeysOut: 0, onlyGraph: 0, openOut: 0, personOut: 0, personAt: [] as string[], sealed: 0, lowered: 0, moved: 0,
      underDug: 0, underLost: [] as string[], ms: 0, most: 0, tries: 0, storeys: { program: 0, rule: 0 }, unitsBy: { program: 0, rule: 0 },
    };
    for (let s = from; s < from + n; s++) {
      t.asked++;
      let r: ComplexResult;
      const t0 = performance.now();
      try {
        r = buildComplex(mod, mf, spec.name, s, { ...(quarters.length ? { quarter: quarters[s % quarters.length] } : {}), ...(under ? {} : { under: false }), ...(before ? { plan: false } : {}) });
      } catch (e) {
        t.failed.push(`seme ${s}: ${(e as Error).message.slice(0, 200)}`);
        continue;
      }
      const ms = performance.now() - t0;
      t.woven++;
      t.ms += ms;
      t.most = Math.max(t.most, ms);
      t.tries += r.tries;
      if (r.info.seed === s && !r.info.problems?.length) t.atSeed++;
      if (r.info.problems?.length && t.problems.length < 6) t.problems.push(`seme ${s} → ${r.info.seed}: ${r.info.problems.slice(0, 2).join(' | ').slice(0, 260)}`);
      const p = r.info.proof;
      t.groundOut += p.groundOut.length;
      t.storeysOut += p.storeysOut?.length ?? 0;
      t.onlyGraph += p.onlyGraph.length;
      t.openOut += p.openOut?.length ?? 0;
      t.personOut += p.personOut?.length ?? 0;
      for (const b of p.personOut ?? []) if (t.personAt.length < 5) t.personAt.push(`seme ${s}: ${b}`);
      for (const b of r.info.record.bays) {
        if (b.building === undefined || b.at[2] < 0) continue;
        if (b.tags.includes('room') || b.tags.includes('corridor') || b.tags.includes('stair')) t.bays++;
        if (b.tags.includes('corridor')) t.cells++;
      }
      t.rooms += r.info.record.rooms.length;
      for (const room of r.info.record.rooms) t.uses[room.use ?? '(nessuna)'] = (t.uses[room.use ?? '(nessuna)'] ?? 0) + 1;
      const plan = r.info.plan;
      if (plan) {
        for (const u of plan.units) {
          t.units[u.kind] = (t.units[u.kind] ?? 0) + 1;
          if (u.kind !== 'dwelling') continue;
          t.dwellings++;
          const uses = u.rooms.map((k) => plan.rooms[k].use);
          if (uses.includes('kitchen') && uses.includes('bathroom') && uses.includes('bedroom')) t.whole++;
        }
        for (const d of plan.doors) t.doors[d.type] = (t.doors[d.type] ?? 0) + 1;
        t.lowered += plan.mended?.lowered ?? 0;
        t.moved += plan.mended?.moved ?? 0;
        t.storeys.program += plan.made.storeys.program;
        t.storeys.rule += plan.made.storeys.rule;
        t.unitsBy.program += plan.made.units.program;
        t.unitsBy.rule += plan.made.units.rule;
        if (plan.problems?.length && t.problems.length < 6) t.problems.push(`seme ${s}: ${plan.problems.join(' | ').slice(0, 200)}`);
      }
      if (r.info.under) t.underDug++;
      if (r.info.underProblem && t.underLost.length < 4) t.underLost.push(`seme ${s}: ${r.info.underProblem.slice(0, 160)}`);
    }
    const list = (o: Record<string, number>) => Object.keys(o).sort().map((k) => `${k} ${o[k]}`).join(', ');
    console.log(`\n${mod.setting}/${spec.name}: ${t.asked} complessi${before ? ', come prima della planimetria' : ''}${under ? '' : ', senza sottosuolo'}`);
    console.log(`  tessuti ${t.woven}, al seme chiesto e senza problemi ${t.atSeed}; tentativi dell'onda ${t.tries}; ${(t.ms / Math.max(1, t.woven) / 1000).toFixed(1)} s l'uno (il più lento ${(t.most / 1000).toFixed(1)} s)`);
    console.log(`  la prova: vani di stanza a terra dove il corpo non arriva ${t.groundOut}, ai piani ${t.storeysOut}; solo il grafo ${t.onlyGraph}; vani aperti dove una persona non arriva ${t.openOut}; vani di stanza dove una persona non arriva ${t.personOut}${t.personAt.length ? ` (${t.personAt.join(" | ")})` : ""}`);
    console.log(`  vani costruiti ${t.bays}, celle di corridoio ${t.cells} (${pct(t.cells, t.bays)}); stanze ${t.rooms}: ${list(t.uses)}`);
    if (!before) {
      console.log(`  unità ${list(t.units)}; abitazioni ${t.dwellings}, con cucina, bagno e camera ${t.whole} (${pct(t.whole, t.dwellings)}); porte ${list(t.doors)}`);
      console.log(`  piani dai programmi ${t.storeys.program}, dalla regola ${t.storeys.rule}; unità dai programmi ${t.unitsBy.program}, dalla regola ${t.unitsBy.rule}; la massa riparata: vani abbassati ${t.lowered}, colonne passate ${t.moved}`);
    }
    if (under && spec.under) console.log(`  sottosuolo: scavato in ${t.underDug} su ${t.woven}${t.underLost.length ? `; perso: ${t.underLost.join(' | ')}` : ''}`);
    if (t.failed.length) console.log(`  non tessuti: ${t.failed.join(' | ')}`);
    if (t.problems.length) console.log(`  problemi: ${t.problems.join('\n            ')}`);
    groups[spec.name] = t;
  }
  report[mod.setting] = groups;
}
if (jsonOut) {
  fs.mkdirSync(path.dirname(path.resolve(jsonOut)), { recursive: true });
  fs.writeFileSync(path.resolve(jsonOut), `${JSON.stringify(report, null, 1)}\n`);
  console.log(`misure in ${jsonOut}`);
}
process.exit(0);
