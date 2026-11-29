// The typologies as data (T593, M3 of docs/design/strutture-modulari.md § 11; ADR-0299): the seed's typologies of every setting held to
// the kernel's checks (`typologyErrors`, `proveTypology`: the probe of a typology, one building of 4 × 3 bays and three storeys dressed by
// the kernel's passes and measured), then the complexes of the seed measured and photographed (the lot and the block of every setting, and
// neapolis's villa and tower). No calls to a model; what it writes is in lab/strutture-modulari/tipologie/.
//
//   npx vite-node lab/scripts/strutture-tipologie.ts -- [--foto] [--semi 2] [--json lab/strutture-modulari/tipologie/misure.json]

import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { buildComplex, complexModules, moduleFiles, PROBE_MASSING, probeXml, proveTypology, type ComplexResult } from '../../src/kernel/complex';
import { DEFAULT_RENDER, render, sheet, shrink, type Picture } from '../../src/mj/photo';
import type { Grid3, PaletteEntry } from '../../src/mj/engine';
import { png } from './png';

const args = process.argv.slice(2);
const photos = args.includes('--foto');
const seedsAt = args.indexOf('--semi');
const seeds = Array.from({ length: seedsAt >= 0 ? Number(args[seedsAt + 1]) : 2 }, (_v, i) => i + 1);
const jsonAt = args.indexOf('--json');
const jsonOut = jsonAt >= 0 ? args[jsonAt + 1] : undefined;
const here = path.resolve('lab/strutture-modulari/tipologie');

const files = bundledFiles;
const mods = complexModules(files);
const out: Record<string, unknown> = {};
const bg: [number, number, number] = [236, 233, 226];
const shot = (g: Grid3, palette: Record<string, PaletteEntry>, view = 0, px = 1) => render(g, palette, view, px === 1 ? DEFAULT_RENDER : { ...DEFAULT_RENDER, px, top: px, front: px });
const stack = (rows: Picture[]): Picture => {
  const w = Math.max(...rows.map((r) => r.w)), h = rows.reduce((a, r) => a + r.h, 0);
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([...bg, 255], i * 4);
  let oy = 0;
  for (const r of rows) {
    for (let y = 0; y < r.h; y++) data.set(r.data.subarray(y * r.w * 4, (y + 1) * r.w * 4), (oy + y) * w * 4);
    oy += r.h;
  }
  return { w, h, data };
};
const write = (pic: Picture, name: string) => {
  fs.mkdirSync(path.join(here, 'foto'), { recursive: true });
  fs.writeFileSync(path.join(here, 'foto', name), png(pic));
};

for (const mod of mods) {
  const mf = moduleFiles(files, mod.dir);
  const probes: Record<string, unknown> = {};
  const probePics: Picture[] = [];
  // The probe of every typology: its measures, and its building (with the program the kernel proves it on).
  for (const t of mod.typologies) {
    const p = proveTypology(mod, mf, t, 1);
    probes[t.id] = { ms: Math.round(p.ms), coherence: p.coherence, problems: p.problems };
    console.log(`${mod.setting} ${t.id}: ${p.problems.length ? `NO ${p.problems.join('; ')}` : 'regge'} ${JSON.stringify(p.coherence)} ${Math.round(p.ms)} ms`);
    if (photos) {
      const program = `massings/${PROBE_MASSING}.xml`;
      const r = buildComplex({ ...mod, massings: [{ name: PROBE_MASSING, concept: 'prova', ground: 'lot', program, layers: 4 }], typologies: [t] }, { ...mf, [mod.dir + program]: probeXml(t) }, PROBE_MASSING, 1, { retries: 1 });
      probePics.push(sheet([shot(r.grid, r.palette, 0), shot(r.grid, r.palette, 2)], 1, 6, bg));
    }
  }
  // The complexes of the seed: every massing at the seeds, with the coherence of their facades and the typologies drawn.
  const complexes: Record<string, unknown> = {};
  const kept: ComplexResult[] = [];
  for (const m of mod.massings)
    for (const seed of seeds) {
      const r = buildComplex(mod, mf, m.name, seed, { measure: true });
      const drawn: Record<string, number> = {};
      for (const b of r.info.buildings) drawn[b.typology] = (drawn[b.typology] ?? 0) + 1;
      const outdoor = r.info.record.bays.filter((b) => b.tags.includes('outdoor-stair')).length;
      const mezzanines = r.info.record.bays.filter((b) => b.tags.includes('mezzanine')).length / 4;
      const uses: Record<string, number> = {};
      for (const room of r.info.record.rooms) if (room.use) uses[room.use] = (uses[room.use] ?? 0) + 1;
      complexes[`${m.name}|${seed}`] = { ms: Math.round(r.ms.total), seed: r.info.seed, buildings: r.info.buildings.length, drawn, coherence: r.coherence, outdoorStairBays: outdoor, mezzanines, rooms: uses, problems: r.info.problems ?? [] };
      console.log(`${mod.setting} ${m.name} seme ${seed}: ${r.info.buildings.length} edifici ${JSON.stringify(drawn)}; scale esterne ${outdoor} vani, soppalchi ${mezzanines}; ${JSON.stringify(r.coherence)} ${Math.round(r.ms.total)} ms`);
      if (seed === seeds[0]) kept.push(r);
    }
  out[mod.setting] = { probes, complexes };
  if (photos) {
    if (probePics.length) {
      const rows: Picture[] = [];
      for (let i = 0; i < probePics.length; i += 3) rows.push(sheet(probePics.slice(i, i + 3), 1, 8, bg));
      write(stack(rows), `${mod.setting}-tipologie.png`);
    }
    const lots = kept.filter((r) => r.grid.X <= 224).map((r) => shot(r.grid, r.palette));
    if (lots.length) write(sheet(lots, 1, 10, bg), `${mod.setting}-lotti.png`);
    const block = kept.find((r) => r.grid.X > 224);
    if (block) write(sheet([shrink(shot(block.grid, block.palette, 0), 620), shrink(shot(block.grid, block.palette, 2), 620)], 1, 10, bg), `${mod.setting}-blocco.png`);
  }
}

if (jsonOut) {
  fs.mkdirSync(path.dirname(path.resolve(jsonOut)), { recursive: true });
  fs.writeFileSync(path.resolve(jsonOut), JSON.stringify(out, null, 1) + '\n');
  console.log(`misure in ${jsonOut}`);
}
