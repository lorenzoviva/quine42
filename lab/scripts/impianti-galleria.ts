// T742 (the precincts of docs/design/catena-delle-scale.md § 4.7): neapolis's shopping centre as the kernel weaves it, the massing `galleria`
// of the seed's module on the lot of a block. No calls to a model: the massing, the plan, the wave, the passes and the proof of the seed, then
// the walk of a person of the world (`PERSON_R`) on the final voxels from the street outside: the gallery's bays, the doors of its shops, the
// rooms behind them.
//
//   npx vite-node lab/scripts/impianti-galleria.ts -- [--semi 1,2,3] [--ante] [--pianta] [--prove] [--foto]
//     for every seed: the seed taken and the times, the proof, the units of the plan by kind, the shops whose door is on the gallery, the food
//     court and the toilets, what the person reaches; `--ante` with the leaves of the doors of the seed's pool (what the world's form brings),
//     the proof compared with the bare openings; `--pianta` the units of the plan one by one; `--prove` first the proofs of the entries:
//     the massing with the wave (`proveMassing`), the typology's facade (`proveTypology`), every new kind of unit and program of a storey
//     on the sheets of the module's massings (`provePlan`, seeds 1 and 2); `--foto` the complex of every seed from two sides, in
//     lab/catena/galleria/.
import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { BAY, BRICK_VPT } from '../../src/kernel/bricks';
import { buildComplex, complexModelId, complexModules, moduleFiles, proveTypology, type ComplexResult, type PlanInfo } from '../../src/kernel/complex';
import { complexOpenings, Forms, groundOfForm, InlineRunner, PERSON_R, walkIn } from '../../src/kernel/forms';
import { proveMassing } from '../../src/kernel/massing';
import { planMeasureText, provePlan } from '../../src/kernel/planproof';
import { DEFAULT_RENDER, render, sheet, shrink } from '../../src/mj/photo';
import { png } from './png';

const args = process.argv.filter((a) => a !== '--').slice(2);
const at = (flag: string) => args.indexOf(flag);
const seeds = at('--semi') >= 0 ? args[at('--semi') + 1].split(',').map(Number) : [1, 2, 3];
const mod = complexModules(bundledFiles).find((m) => m.setting === 'neapolis')!;
const files = moduleFiles(bundledFiles, mod.dir);
// The leaves of the doors as the world's form brings them (T725): the seed's pool of the setting.
const forms = new Forms(new InlineRunner());
forms.load(bundledFiles);
const pool = args.includes('--ante') ? complexOpenings(forms.request(complexModelId('neapolis', 'galleria'), 1, undefined, { bare: true })?.complex?.openings) : undefined;

/** The gallery kinds of unit (tools/bricks/plans.ts, `MALL`). */
const SHOPS = new Set(['negozio-galleria', 'negozio-vestiti-galleria']);
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

/** What a person of the world reaches of the shopping centre, walking from the street outside on the final voxels. */
export function galleriaWalk(r: ComplexResult): { gallery: number; doors: number; shops: string[]; reachedRooms: number; rooms: number } {
  const plan = r.info.plan as PlanInfo;
  const g = { X: r.grid.X, Y: r.grid.Y, Z: r.grid.Z, cells: r.grid.cells, alphabet: r.grid.alphabet };
  const base = r.info.under?.base ?? 0;
  const ground = groundOfForm(g, r.palette, BRICK_VPT, base);
  const walked = walkIn(g, r.palette, BRICK_VPT, base, [], 1, { jumps: false, radius: PERSON_R, ground });
  const storey = r.info.storey;
  // The bays where the person's feet are, a storey a layer.
  const feet = new Map<string, number>();
  for (const c of walked.celle) {
    const k = `${Math.floor(c.x / BAY)},${Math.floor(c.y / BAY)},${Math.max(0, Math.floor((c.z - base) / storey))}`;
    feet.set(k, (feet.get(k) ?? 0) + 1);
  }
  const stands = (b: readonly number[]) => (feet.get(b.join(',')) ?? 0) > 0;
  const galleries = plan.units.flatMap((u, k) => (u.type === 'galleria' ? [k] : []));
  const galleryBays = new Set(galleries.flatMap((k) => plan.units[k].bays.map((b) => b.join(','))));
  // Through a door: a cell of the walk on the line between the two bays (a body there stands in the opening, no wall beside it).
  const through = (d: PlanInfo['doors'][number]) => {
    const [bx, by, bz] = d.at;
    return walked.celle.some((c) => {
      if (Math.floor((c.z - base) / storey) !== bz) return false;
      if (d.d === 0 || d.d === 2) {
        const line = (bx + (d.d === 0 ? 1 : 0)) * BAY;
        return Math.abs(c.x - line) <= 1 && c.y >= by * BAY && c.y < (by + 1) * BAY;
      }
      const line = (by + (d.d === 1 ? 1 : 0)) * BAY;
      return Math.abs(c.y - line) <= 1 && c.x >= bx * BAY && c.x < (bx + 1) * BAY;
    });
  };
  const shops: string[] = [];
  let doors = 0;
  plan.units.forEach((u) => {
    if (!u.type || !SHOPS.has(u.type) || u.storey !== 0) return;
    const door = plan.doors.find((d) => d.type === 'shop' && [d.at.join(','), `${d.at[0] + DX[d.d]},${d.at[1] + DY[d.d]},${d.at[2]}`].some((b) => galleryBays.has(b)) && u.bays.some((b) => b.join(',') === d.at.join(',') || b.join(',') === `${d.at[0] + DX[d.d]},${d.at[1] + DY[d.d]},${d.at[2]}`));
    if (!door || !through(door)) return;
    doors++;
    if (u.rooms.some((rm) => plan.rooms[rm].bays.some(stands))) shops.push(`${u.type} ${u.bays.length}`);
  });
  const rooms = plan.rooms.filter((rm) => rm.storey === 0);
  return { gallery: [...galleryBays].filter((b) => (feet.get(b) ?? 0) > 0 && b.endsWith(',0')).length, doors, shops, reachedRooms: rooms.filter((rm) => rm.bays.some(stands)).length, rooms: rooms.length };
}

if (args.includes('--prove')) {
  const spec = mod.massings.find((m) => m.name === 'galleria')!;
  let t = performance.now();
  const pm = proveMassing(mod, files, spec, files[mod.dir + spec.program], { weave: true });
  console.log(`proveMassing galleria (con l'onda): ${pm.errors.length ? pm.errors.join(' | ') : 'regge'}; edifici ${pm.measures.map((m) => m.buildings).join(',')}, piani ${pm.measures.map((m) => m.storeys.max).join(',')}; ${(performance.now() - t).toFixed(0)} ms`);
  t = performance.now();
  const pt = proveTypology(mod, files, mod.typologies.find((x) => x.id === 'centro-commerciale')!, 1);
  console.log(`proveTypology centro-commerciale: ${pt.problems.length ? pt.problems.join(' | ') : 'regge'}; ${JSON.stringify(pt.coherence)}; ${(performance.now() - t).toFixed(0)} ms`);
  for (const unit of mod.units!.filter((u) => ['galleria', 'negozio-galleria', 'negozio-vestiti-galleria', 'sala-ristoro', 'bagni'].includes(u.id))) {
    const pp = provePlan(mod, files, { unit }, files[mod.dir + unit.program], { seeds: [1, 2] });
    console.log(`provePlan ${unit.id}: ${pp.errors.length ? pp.errors.join(' | ') : 'regge'}; ${planMeasureText(pp.measure)}`);
  }
  for (const plan of mod.plans!.filter((x) => x.name.endsWith('-galleria'))) {
    const pp = provePlan(mod, files, { plan }, files[mod.dir + plan.program], { seeds: [1, 2], levels: plan.name === 'terra-galleria' ? ['ground'] : ['upper', 'top'] });
    console.log(`provePlan ${plan.name}: ${pp.errors.length ? pp.errors.join(' | ') : 'regge'}; ${planMeasureText(pp.measure)}`);
  }
}

for (const seed of seeds) {
  const t0 = performance.now();
  const r = buildComplex(mod, files, 'galleria', seed, pool ? { openings: pool } : {});
  const ms = performance.now() - t0;
  const plan = r.info.plan!;
  const p = r.info.proof;
  const kinds: Record<string, number> = {};
  for (const u of plan.units) kinds[u.type ?? `(regola) ${u.kind}`] = (kinds[u.type ?? `(regola) ${u.kind}`] ?? 0) + 1;
  console.log(`\nseme ${seed} → ${r.info.seed}${r.info.problems ? ` (problemi: ${r.info.problems.join(' | ')})` : ''}: ${ms.toFixed(0)} ms (massa ${r.ms.massing.toFixed(0)}, onda ${r.ms.wave.toFixed(0)}, facciate ${r.ms.facades.toFixed(0)}, tetti ${r.ms.roofs.toFixed(0)}, prova ${r.ms.proof.toFixed(0)}), ${r.tries} tentativi dell'onda`);
  console.log(`  edifici ${r.info.buildings.map((b) => `${b.typology}, la cima allo strato ${b.storeys} [${b.box.join(',')}]`).join('; ')}`);
  if (r.info.openings) console.log(`  ante: ${r.info.openings.placed} porte col modello, ${r.info.openings.bare} vani nudi (${JSON.stringify(r.info.openings.models)})`);
  console.log(`  prova: entrambi ${p.both}, solo il grafo ${p.onlyGraph.length}, stanze a terra fuori ${p.groundOut.length}, ai piani ${p.storeysOut?.length ?? 0}, persona fuori ${p.personOut?.length ?? 0}, aperti chiusi ${p.openOut?.length ?? 0}`);
  console.log(`  unità ${Object.entries(kinds).map(([k, n]) => `${k} ${n}`).join(', ')}; porte ${JSON.stringify(plan.doors.reduce((o: Record<string, number>, d) => ((o[d.type] = (o[d.type] ?? 0) + 1), o), {}))}`);
  const w = galleriaWalk(r);
  console.log(`  la persona dalla strada: vani della galleria ${w.gallery}, porte di negozi attraversate ${w.doors}, negozi in cui entra ${w.shops.length} (${w.shops.join(', ')}), stanze a terra raggiunte ${w.reachedRooms} su ${w.rooms}`);
  if (args.includes('--foto')) {
    const dir = path.resolve('lab/catena/galleria');
    fs.mkdirSync(dir, { recursive: true });
    const view = (v: number) => shrink(render(r.grid, r.palette, v, DEFAULT_RENDER), 720);
    fs.writeFileSync(path.join(dir, `galleria-${seed}.png`), png(sheet([view(0), view(2)], 1, 10, [236, 233, 226])));
  }
  if (args.includes('--pianta'))
    for (const u of plan.units) console.log(`  ${u.kind} ${u.type ?? '(regola)'} piano ${u.storey}: ${u.bays.length} vani, ingresso ${u.entrance?.join(',') ?? '—'}, stanze ${u.rooms.map((k) => plan.rooms[k].use).join(' ')}`);
}
process.exit(0);
