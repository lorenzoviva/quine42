// The complexes of orichalcum (T616, D1 of T596; the author's of 29/11 and 30/11: the Victorian London with the steampunk details): the seed's
// massings of `bricks.steampunk` measured on many seeds with the kernel's measures (`measureMassing`, the premises) and what the author asked
// for counted on the woven complexes (the rows of houses touching, the iron bridges, the outdoor stairs, the domed towers, the clocks, the
// gears, the pipes, the iron stacks), then photographed as the typologies did (lab/strutture-modulari/tipologie/foto, T593). No calls to a
// model; what it writes is in lab/strutture-modulari/orichalcum/.
//
//   npx vite-node lab/scripts/strutture-orichalcum.ts -- [--foto dopo [--dettagli]] [--semi 12] [--tessuti 3] [--json lab/strutture-modulari/orichalcum/misure-dopo.json]
//   npx vite-node lab/scripts/strutture-orichalcum.ts -- --da a9097d45 --foto prima --json …/misure-prima.json   the module of a commit

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { buildComplex, complexModules, moduleFiles, runMassing, type ComplexResult } from '../../src/kernel/complex';
import { measureMassing, premisesBroken, premisesFor } from '../../src/kernel/massing';
import { DEFAULT_RENDER, render, sheet, shrink, type Picture } from '../../src/mj/photo';
import { png } from './png';

const args = process.argv.slice(2);
const at = (flag: string) => args.indexOf(flag);
const photos = at('--foto') >= 0 ? args[at('--foto') + 1] : undefined;
const seeds = Array.from({ length: at('--semi') >= 0 ? Number(args[at('--semi') + 1]) : 12 }, (_v, i) => i + 1);
const built = at('--tessuti') >= 0 ? Number(args[at('--tessuti') + 1]) : 3;
const jsonOut = at('--json') >= 0 ? args[at('--json') + 1] : undefined;
const only = at('--masse') >= 0 ? args[at('--masse') + 1].split(',') : undefined;
const here = path.resolve('lab/strutture-modulari/orichalcum');
const bg: [number, number, number] = [236, 233, 226];
const setting = 'steampunk';

// `--da <commit>`: the module of the steampunk as that commit had it (the photos before), the rest of the seed as it is.
const rev = at('--da') >= 0 ? args[at('--da') + 1] : undefined;
const all: Record<string, string> = { ...bundledFiles };
if (rev) {
  const dir = `universe/modules/bricks.${setting}/`;
  for (const k of Object.keys(all)) if (k.startsWith(`modules/bricks.${setting}/`)) delete all[k];
  const listed = execFileSync('git', ['ls-tree', '-r', '--name-only', rev, dir], { encoding: 'utf8' }).split('\n').filter(Boolean);
  for (const p of listed) all[p.slice('universe/'.length)] = execFileSync('git', ['show', `${rev}:${p}`], { encoding: 'utf8', maxBuffer: 1 << 26 }).replace(/\r\n/g, '\n');
}
const mod = complexModules(all).find((m) => m.setting === setting)!;
const files = moduleFiles(all, mod.dir);
const out: Record<string, unknown> = {};
const massings = mod.massings.filter((m) => m.body === undefined && (!only || only.includes(m.name)));

/** What the author asked for, counted on a woven complex: its bays by their tags, its voxels by the names of their colours. */
function counted(r: ComplexResult) {
  const bays = r.info.record.bays;
  const tag = (t: string) => bays.filter((b) => b.tags.includes(t)).length;
  const names: Record<string, number> = {};
  const byCode = new Map<number, string>();
  r.grid.alphabet.forEach((ch, i) => byCode.set(i, r.palette[ch]?.name ?? ''));
  for (const c of r.grid.cells) if (c) names[byCode.get(c)!] = (names[byCode.get(c)!] ?? 0) + 1;
  const voxels = (...ns: string[]) => ns.reduce((n, k) => n + (names[k] ?? 0), 0);
  const typologies: Record<string, number> = {};
  for (const b of r.info.buildings) typologies[b.typology] = (typologies[b.typology] ?? 0) + 1;
  return {
    buildings: r.info.buildings.length,
    typologies,
    bridges: tag('bridge'),
    outdoorStairs: tag('outdoor-stair') / 4,
    terraces: tag('terrace'),
    roofs: r.roofKinds.reduce<Record<string, number>>((o, k) => ((o[k] = (o[k] ?? 0) + 1), o), {}),
    chimneys: r.roofs.chimneys,
    dormers: r.roofs.dormers,
    balconies: r.facades.balconies,
    // The ornaments of the typologies (T616): what the passes laid out, and the voxels of their colours.
    ornaments: { ...(r.facades.ornaments ?? { clocks: 0, gears: 0, pipes: 0 }), stacks: r.roofs.stacks ?? 0, lanterns: r.roofs.lanterns ?? 0 },
    voxels: { dial: voxels('quadrante di vetro', 'quadrante'), brass: voxels('ingranaggio'), pipes: voxels('tubo'), stacks: voxels('ciminiera', 'cerchio della ciminiera'), dome: voxels('cupola'), lantern: voxels('lanterna'), timber: voxels('travi') },
    proof: { both: r.info.proof.both, onlyGraph: r.info.proof.onlyGraph.length, groundOut: r.info.proof.groundOut.length },
    seed: r.info.seed,
    problems: r.info.problems ?? [],
    ms: Math.round(r.ms.total),
  };
}

for (const spec of massings) {
  const xml = files[mod.dir + spec.program];
  const premises = premisesFor(mod, spec);
  const measures: ReturnType<typeof measureMassing>[] = [];
  const hist: Record<number, number> = {};
  for (const seed of seeds) {
    const r = runMassing(mod, spec, xml, seed);
    const m = measureMassing(r.massing, r.buildings, seed);
    measures.push(m);
    hist[m.buildings] = (hist[m.buildings] ?? 0) + 1;
  }
  const woven: Array<ReturnType<typeof counted>> = [];
  for (const seed of seeds.slice(0, built)) {
    try {
      woven.push(counted(buildComplex(mod, files, spec.name, seed)));
    } catch (e) {
      woven.push({ seed, error: (e as Error).message } as unknown as ReturnType<typeof counted>);
    }
  }
  const mean = (f: (m: ReturnType<typeof measureMassing>) => number) => Math.round((measures.reduce((a, m) => a + f(m), 0) / measures.length) * 100) / 100;
  out[spec.name] = {
    seeds: seeds.length,
    buildings: hist,
    single: measures.filter((m) => m.buildings < 2).length,
    touching: mean((m) => m.touching),
    storeys: { min: Math.min(...measures.map((m) => m.storeys.min)), max: Math.max(...measures.map((m) => m.storeys.max)) },
    footprint: { min: Math.min(...measures.map((m) => m.footprint.min)), max: Math.max(...measures.map((m) => m.footprint.max)) },
    premises,
    broken: premisesBroken(measures, premises),
    woven,
  };
  console.log(`${spec.name}: edifici ${JSON.stringify(hist)}, accostati ${mean((m) => m.touching)}, piani ${JSON.stringify((out[spec.name] as { storeys: unknown }).storeys)}; premesse ${JSON.stringify(premises)}${premisesBroken(measures, premises).length ? `; rotte: ${premisesBroken(measures, premises).join('; ')}` : ''}`);
  for (const w of woven) console.log(`  ${JSON.stringify(w)}`);
}

if (photos) {
  fs.mkdirSync(path.join(here, 'foto'), { recursive: true });
  const shot = (r: ComplexResult, view: number) => render(r.grid, r.palette, view, DEFAULT_RENDER);
  for (const spec of massings) {
    if (spec.ground === 'lot') {
      // The lot at four seeds, from the front and from the back.
      const rs = [1, 2, 3, 4].map((seed) => buildComplex(mod, files, spec.name, seed));
      const rows: Picture[] = [sheet(rs.map((r) => shot(r, 0)), 1, 10, bg), sheet(rs.map((r) => shot(r, 2)), 1, 10, bg)];
      const w = Math.max(...rows.map((p) => p.w)), h = rows.reduce((a, p) => a + p.h, 0);
      const data = new Uint8ClampedArray(w * h * 4);
      for (let i = 0; i < w * h; i++) data.set([...bg, 255], i * 4);
      let oy = 0;
      for (const p of rows) {
        for (let y = 0; y < p.h; y++) data.set(p.data.subarray(y * p.w * 4, (y + 1) * p.w * 4), (oy + y) * w * 4);
        oy += p.h;
      }
      fs.writeFileSync(path.join(here, 'foto', `${photos}-${spec.name}.png`), png({ w, h, data }));
    } else {
      // The block at its first seed, from the front and from the back, and a detail at full size.
      const r = buildComplex(mod, files, spec.name, 1);
      fs.writeFileSync(path.join(here, 'foto', `${photos}-${spec.name}.png`), png(sheet([shrink(shot(r, 0), 760), shrink(shot(r, 2), 760)], 1, 10, bg)));
      fs.writeFileSync(path.join(here, 'foto', `${photos}-${spec.name}-intero.png`), png(sheet([shot(r, 0)], 1, 10, bg)));
    }
  }
  // The details: the front of the lot at two seeds (three pixels a voxel) and of the block at its first (two).
  if (args.includes('--dettagli')) {
    const close = (r: ComplexResult, px: number) => render(r.grid, r.palette, 2, { ...DEFAULT_RENDER, px, top: px, front: px });
    for (const seed of [1, 3]) if (massings.some((m) => m.name === 'lot')) fs.writeFileSync(path.join(here, 'foto', `${photos}-dettaglio-lot-${seed}.png`), png(close(buildComplex(mod, files, 'lot', seed), 3)));
    if (massings.some((m) => m.name === 'block')) fs.writeFileSync(path.join(here, 'foto', `${photos}-dettaglio-block-1.png`), png(close(buildComplex(mod, files, 'block', 1), 2)));
  }
  console.log(`foto in ${path.join(here, 'foto')}`);
}

if (jsonOut) {
  fs.mkdirSync(path.dirname(path.resolve(jsonOut)), { recursive: true });
  fs.writeFileSync(path.resolve(jsonOut), JSON.stringify(out, null, 1) + '\n');
  console.log(`misure in ${jsonOut}`);
}
