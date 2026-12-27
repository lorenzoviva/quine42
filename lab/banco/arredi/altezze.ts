// How much air stands over the open places of the seed's complexes, by place (T834). `npx vite-node lab/banco/arredi/altezze.ts`
import { bundledFiles } from '../../../src/kernel/bundle';
import { buildComplex, complexModules, moduleFiles } from '../../../src/kernel/complex';
import { propPlace } from '../../../src/kernel/complexprops';
for (const m of complexModules(bundledFiles)) for (const ms of m.massings) {
  if (ms.name.includes('torre')) continue;
  const mf = moduleFiles(bundledFiles, m.dir);
  for (const seed of [1, 2]) {
    const t0 = performance.now();
    const r = buildComplex(m, mf, ms.name, seed);
    const g = r.grid, base = r.info.under?.base ?? 0, st = r.info.storey;
    const free: Record<string, number[]> = {};
    for (const b of r.info.record.bays) {
      const pl = propPlace(b as never); if (!pl) continue;
      const [x, y, z] = b.at; const cx = x * 32 + 16, cy = y * 32 + 16;
      let k = base + z * st + 3, n = 0; while (k < g.Z && !g.cells[cx + cy * g.X + k * g.X * g.Y]) { k++; n++; }
      (free[pl] ??= []).push(n);
    }
    console.log(m.setting, ms.name, seed, `${g.X}x${g.Y}x${g.Z}`, 'letters', g.alphabet.length, `${Math.round(performance.now() - t0)}ms`, JSON.stringify(r.info.props), Object.entries(free).map(([k, v]) => `${k} n${v.length} min ${Math.min(...v)} med ${v.sort((a, b) => a - b)[v.length >> 1]}`).join(' | '));
  }
}
