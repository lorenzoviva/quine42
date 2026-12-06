// T696 (docs/design/catena-delle-scale.md § 4): the units and their rooms as programs of the library, measured on the seed's three
// settings with the pieces of T680's laboratory (lab/strutture-modulari/planimetria). No calls to a model, nothing of the game changed.
//
//   npx vite-node lab/scripts/catena-unita.ts -- [--semi 24] [--json lab/catena/misure/unita.json]
//     the plans alone, on many seeds of every massing: how many dwellings have what the author asks of each (a kitchen, a bathroom and a
//     bedroom) with T680's rule, and with the least bays of a dwelling and the rooms laid out by the programs of programmi.ts (a flat, a
//     room to let, a shop, a clothes shop with its fitting rooms); what is left over (the parts too small for a dwelling), what the
//     programs could not lay out, how long they take.
//   npx vite-node lab/scripts/catena-unita.ts -- --tessuti 2 [--solo neapolis] [--foto]
//     a few complexes of every massing woven on those plans with the kernel's wave and proved by its walk, the doors dressed (T680's
//     pass): whether what the programs decide still stands as voxels.
import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import type { Fabric } from '../../src/kernel/bricks';
import { complexModules, complexSet, moduleFiles, quarterOf, runMassing, type ComplexMassing } from '../../src/kernel/complex';
import { png } from './png';
import { FLOOR, sections, type BayKind } from '../strutture-modulari/planimetria/disegno';
import { PLAN_PREMISES, checkPlan, planOf, type Plan, type PlanPremises } from '../strutture-modulari/planimetria/pianta';
import { dressDoors } from '../strutture-modulari/planimetria/porte';
import { floorWith, newFloorStats, newStats, trialPool, zoneWith, type FloorStats, type ZoneStats } from '../strutture-modulari/planimetria/programmi';
import { planSet, unwalkedBays, weavePlanned, type PlannedComplex } from '../strutture-modulari/planimetria/tessuto';

const args = process.argv.filter((a) => a !== '--').slice(2);
const at = (flag: string) => args.indexOf(flag);
const num = (flag: string, d: number) => (at(flag) >= 0 ? Number(args[at(flag) + 1]) : d);
const only = at('--solo') >= 0 ? args[at('--solo') + 1] : undefined;
const jsonOut = at('--json') >= 0 ? args[at('--json') + 1] : undefined;
const files = bundledFiles;
const mods = complexModules(files).filter((m) => !only || m.setting === only);
const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)} %` : '—');
(FLOOR as Record<string, [number, number, number]>).fitting = [250, 150, 150];

/** The fewest bays of a dwelling: a kitchen, a bathroom and a bedroom, a bay each. */
const LEAST = 3;
/** The premises of a setting with the least bays of a dwelling (a storey is cut in two, in three only where each share holds it) and the programs. */
const chained = (setting: string, stats: ZoneStats, floors: FloorStats = newFloorStats()): PlanPremises => {
  const p = PLAN_PREMISES[setting]!;
  return { ...p, two: Math.max(p.two, 2 * LEAST), three: Math.max(p.three, 3 * LEAST), least: LEAST, zone: zoneWith(trialPool, stats), floor: floorWith(floors) };
};

/** What a plan holds, by what the author asks of its units. */
function tell(plan: Plan) {
  const t = { dwellings: 0, whole: 0, dwellingBays: 0, lodgings: 0, lodgingsBath: 0, shops: 0, shopsFitting: 0, annexes: 0, annexBays: 0, unreached: 0, rooms: {} as Record<string, number>, sizes: {} as Record<string, number>, bays: 0 };
  for (const u of plan.units) {
    const uses = u.rooms.map((r) => plan.rooms[r]!.use);
    t.bays += u.bays.length;
    if (u.kind === 'dwelling') {
      t.dwellings++;
      t.dwellingBays += u.bays.length;
      const size = u.bays.length >= 7 ? '7+' : String(u.bays.length);
      t.sizes[size] = (t.sizes[size] ?? 0) + 1;
      if (uses.includes('kitchen') && uses.includes('bathroom') && uses.includes('bedroom')) t.whole++;
    } else if (u.kind === 'lodging') {
      t.lodgings++;
      if (uses.includes('bathroom')) t.lodgingsBath++;
    } else if (u.kind === 'shop') {
      t.shops++;
      if (uses.includes('fitting')) t.shopsFitting++;
    } else if (u.kind === 'annex') (t.annexes++, (t.annexBays += u.bays.length));
    else if (u.kind === 'unreached') t.unreached += u.bays.length;
  }
  for (const r of plan.rooms) t.rooms[r.use] = (t.rooms[r.use] ?? 0) + 1;
  return t;
}
type Tally = ReturnType<typeof tell>;
const add = (a: Tally, b: Tally): Tally => {
  for (const k of Object.keys(b) as Array<keyof Tally>) {
    if (typeof b[k] === 'number') (a[k] as number) += b[k] as number;
    else for (const [x, n] of Object.entries(b[k] as Record<string, number>)) (a[k] as Record<string, number>)[x] = ((a[k] as Record<string, number>)[x] ?? 0) + n;
  }
  return a;
};
const none = (): Tally => ({ dwellings: 0, whole: 0, dwellingBays: 0, lodgings: 0, lodgingsBath: 0, shops: 0, shopsFitting: 0, annexes: 0, annexBays: 0, unreached: 0, rooms: {}, sizes: {}, bays: 0 });

const report: Record<string, unknown> = {};

if (at('--tessuti') >= 0) {
  // A few complexes woven on the plans the programs make.
  const n = num('--tessuti', 2);
  const photos = args.includes('--foto');
  const here = path.resolve('lab/catena/foto');
  for (const mod of mods) {
    const mf = moduleFiles(files, mod.dir);
    const base = complexSet(mod, mf);
    for (const spec of mod.massings) {
      if (spec.body) continue;
      const quarters = mod.quarters.filter((q) => q.band === undefined && (q.massings[spec.name] ?? 0) > 0).map((q) => q.name);
      const count = spec.ground === 'block' ? Math.min(n, 1) : n;
      let wove = 0, failed = 0, both = 0, sealed = 0, doors = 0, ms = 0;
      const why: string[] = [];
      for (let s = 1; s <= count; s++) {
        const stats = newStats();
        let made: ReturnType<typeof runMassing>;
        try {
          made = runMassing(mod, spec, mf[mod.dir + spec.program]!, s, 10_000, quarterOf(mod, quarters.length ? quarters[s % quarters.length] : undefined));
        } catch {
          continue;
        }
        const plan = planOf(made.massing, made.buildings, s, chained(mod.setting, stats));
        const t0 = performance.now();
        let w: PlannedComplex;
        try {
          const { set } = planSet(base, [plan]);
          w = weavePlanned(mod, spec, set, made.massing, made.buildings, plan, s, (grid, fabric, code) => void (doors += dressDoors(grid, fabric, plan, made.buildings, made.massing, code, s).doors));
        } catch (e) {
          failed++;
          why.push(`seme ${s}: ${(e as Error).message.slice(0, 90)}`);
          continue;
        }
        ms += performance.now() - t0;
        wove++;
        if (w.proof.both) both++;
        sealed += unwalkedBays(w.fabric, w.grid, w.palette, w.storey).length;
        if (photos && s === 1) {
          fs.mkdirSync(here, { recursive: true });
          fs.writeFileSync(path.join(here, `unita-${mod.setting}-${spec.name}-${s}.png`), png(sections(w.grid, w.palette, builtLayers(w.fabric, made.massing), w.storey, kindOfPlan(w, made.massing), spec.ground === 'lot' ? 2 : 1)));
        }
      }
      console.log(`${mod.setting}/${spec.name}: tessuti ${wove} su ${wove + failed}${failed ? ` (${why.join('; ')})` : ''}; grafo e cammino concordi ${both}, vani dove il corpo non arriva ${sealed}, porte vestite ${doors}; ${(ms / Math.max(1, wove) / 1000).toFixed(1)} s a complesso`);
      report[`${mod.setting}/${spec.name}`] = { wove, failed, both, sealed, doors, why };
    }
  }
} else {
  const n = num('--semi', 24);
  for (const mod of mods) {
    const mf = moduleFiles(files, mod.dir);
    const groups: Record<string, unknown> = {};
    for (const spec of mod.massings) {
      if (spec.body) continue;
      const quarters = mod.quarters.filter((q) => q.band === undefined && (q.massings[spec.name] ?? 0) > 0).map((q) => q.name);
      const before = none(), after = none();
      const stats = newStats();
      const floors = newFloorStats();
      let plans = 0, unreachedBefore = 0, unreachedAfter = 0, twoDoors = 0, ms = 0;
      for (let s = 1; s <= n; s++) {
        let made: ReturnType<typeof runMassing>;
        try {
          made = runMassing(mod, spec, mf[mod.dir + spec.program]!, s, 10_000, quarterOf(mod, quarters.length ? quarters[s % quarters.length] : undefined));
        } catch {
          continue;
        }
        plans++;
        const old = planOf(made.massing, made.buildings, s, PLAN_PREMISES[mod.setting]!);
        add(before, tell(old));
        unreachedBefore += checkPlan(old, made.massing).unreached;
        const t0 = performance.now();
        const plan = planOf(made.massing, made.buildings, s, chained(mod.setting, stats, floors));
        ms += performance.now() - t0;
        add(after, tell(plan));
        const check = checkPlan(plan, made.massing);
        unreachedAfter += check.unreached;
        twoDoors += check.twoDoors;
      }
      const sizes = (t: Tally) => Object.entries(t.sizes).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}: ${v}`).join(', ');
      console.log(`\n${mod.setting}/${spec.name}: ${plans} planimetrie`);
      console.log(`  la regola di T680: abitazioni ${before.dwellings} (${(before.dwellingBays / Math.max(1, before.dwellings)).toFixed(1)} vani l'una; per vani ${sizes(before)}), con cucina, bagno e camera ${before.whole} (${pct(before.whole, before.dwellings)}); camere in affitto ${before.lodgings}, col bagno ${before.lodgingsBath}; botteghe ${before.shops}; stanze ${JSON.stringify(before.rooms)}`);
      console.log(`  coi programmi e almeno ${LEAST} vani: abitazioni ${after.dwellings} (${(after.dwellingBays / Math.max(1, after.dwellings)).toFixed(1)} vani l'una; per vani ${sizes(after)}), con cucina, bagno e camera ${after.whole} (${pct(after.whole, after.dwellings)}); parti troppo piccole ${after.annexes} (${after.annexBays} vani, ${pct(after.annexBays, after.bays)} dei vani delle unità); camere in affitto ${after.lodgings}, col bagno ${after.lodgingsBath}; botteghe ${after.shops}, coi camerini ${after.shopsFitting}; stanze ${JSON.stringify(after.rooms)}`);
      console.log(`  i programmi: chiesti ${stats.asked}, riusciti al primo seme ${stats.held[0] ?? 0}, al secondo ${stats.held[1] ?? 0}, dopo ${(stats.held[2] ?? 0) + (stats.held[3] ?? 0)}, lasciati alla regola ${stats.failed}${stats.failed ? ` (${Object.entries(stats.why).map(([w, c]) => `${c}× ${w}`).join('; ')})` : ''}, troppo piccoli ${stats.small}; per programma ${JSON.stringify(stats.byProgram)}; ${(stats.ms / Math.max(1, stats.asked)).toFixed(2)} ms a unità, ${(ms / Math.max(1, plans)).toFixed(1)} ms a planimetria; vani non raggiunti ${unreachedAfter} (prima ${unreachedBefore}), unità con due ingressi ${twoDoors}`);
      console.log(`  i programmi dei piani: parti chieste ${floors.asked}, divise dal programma ${Object.entries(floors.units).map(([u, c]) => `in ${u}: ${c}`).join(', ') || '—'} (al primo seme ${floors.held[0] ?? 0}, dopo ${floors.held.slice(1).reduce((a, b) => a + (b ?? 0), 0)}), lasciate alla regola ${floors.failed}; ${(floors.ms / Math.max(1, floors.asked)).toFixed(2)} ms a parte`);
      groups[spec.name] = { plans, before, after, programs: stats, floors, unreachedBefore, unreachedAfter, twoDoors, msPerPlan: ms / Math.max(1, plans) };
    }
    report[mod.setting] = groups;
  }
}
if (jsonOut) {
  fs.mkdirSync(path.dirname(path.resolve(jsonOut)), { recursive: true });
  fs.writeFileSync(path.resolve(jsonOut), `${JSON.stringify(report, null, 1)}\n`);
  console.log(`misure in ${jsonOut}`);
}
process.exit(0);

/** The layers of a complex where something of a building stands. */
function builtLayers(f: Fabric, m: ComplexMassing): number[] {
  const { X, Y, Z } = m;
  const out: number[] = [];
  for (let z = 0; z < Z; z++) {
    let any = false;
    for (let i = 0; i < X * Y && !any; i++) any = ['room', 'corridor', 'core', 'turret', 'stair', 'roof'].includes(f.set.patterns[f.at[i + z * X * Y]!]!.brick.family);
    if (any) out.push(z);
  }
  return out;
}

/** What a bay is, for the colour of its floor: the function the plan gives its room, the stair core, a terrace. */
function kindOfPlan(w: PlannedComplex, m: ComplexMassing): BayKind {
  const { X, Y, Z } = m;
  return (bx, by, layer) => {
    if (bx < 0 || by < 0 || bx >= X || by >= Y || layer >= Z) return undefined;
    const i = bx + by * X + layer * X * Y;
    const r = w.plan.roomOf[i]!;
    if (r >= 0) return w.plan.rooms[r]!.use;
    const fam = w.fabric.set.patterns[w.fabric.at[i]!]!.brick.family;
    return fam === 'core' || fam === 'turret' ? 'core' : fam === 'roof' ? 'terrace' : undefined;
  };
}
