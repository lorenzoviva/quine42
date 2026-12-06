// The plan of a storey of the complexes (T680, docs/design/planimetria-complessi.md): what the complexes of the game have today, measured on
// the seed's three settings (neapolis, aurora, the steampunk): how many doors a storey has and what they join, how many bays are closed
// cells and why, how many apartments one can tell; and, beside it, the same complexes woven on a plan (lab/strutture-modulari/planimetria:
// the plan as data before the wave, the rooms by their walls, the doors by their kind), proved by the kernel's walk. No calls to a model,
// nothing of the game changed; what it writes is in lab/strutture-modulari/planimetria/.
//
//   npx vite-node lab/scripts/planimetria-complessi.ts -- [--semi 8] [--blocchi 3] [--solo neapolis] [--foto] [--senza-pianta] [--porte-nude] [--semi-chiesti] [--json lab/strutture-modulari/planimetria/misure.json]
//   npx vite-node lab/scripts/planimetria-complessi.ts -- --pianta neapolis lot 1 [centro] [--foto]    one complex, today and on its plan, in letters
//   npx vite-node lab/scripts/planimetria-complessi.ts -- --massa neapolis lot 1 [centro]              the letters of its massing
//   npx vite-node lab/scripts/planimetria-complessi.ts -- --piani 24 [--json …/misure-piani.json]     the plans alone on many seeds (no weaving)

import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import type { BrickSet, Fabric } from '../../src/kernel/bricks';
import { buildComplex, complexModules, complexSet, moduleFiles, quarterOf, runMassing, type ComplexBuilding, type ComplexMassing, type ComplexModule, type MassingSpec } from '../../src/kernel/complex';
import type { Grid3, PaletteEntry } from '../../src/mj/engine';
import { DEFAULT_RENDER, render, sheet, shrink } from '../../src/mj/photo';
import { png } from './png';
import { sections, stack, type BayKind } from '../strutture-modulari/planimetria/disegno';
import { DOOR_KINDS, asciiStorey, fabricOf, todayPlan, type DoorKind, type TodayPlan } from '../strutture-modulari/planimetria/misura';
import { DOOR_TYPES, PLAN_PREMISES, UNIT_KINDS, checkPlan, planOf, type DoorType, type Plan, type UnitKind } from '../strutture-modulari/planimetria/pianta';
import { dressDoors, type DoorsRun } from '../strutture-modulari/planimetria/porte';
import { planSet, unwalkedBays, weavePlanned, type PlannedComplex } from '../strutture-modulari/planimetria/tessuto';

const args = process.argv.slice(2);
const at = (flag: string) => args.indexOf(flag);
const num = (flag: string, d: number) => (at(flag) >= 0 ? Number(args[at(flag) + 1]) : d);
const jsonOut = at('--json') >= 0 ? args[at('--json') + 1] : undefined;
const photos = args.includes('--foto');
const noPlan = args.includes('--senza-pianta');
const here = path.resolve('lab/strutture-modulari/planimetria');
const bg: [number, number, number] = [246, 244, 238];

const files = bundledFiles;
const mods = complexModules(files);
const write = (name: string, data: Buffer) => {
  fs.mkdirSync(path.join(here, 'foto'), { recursive: true });
  fs.writeFileSync(path.join(here, 'foto', name), data);
};

/** A complex of the game at a seed, in a quarter of its module, without its underground (the plan over the ground is the same). */
function complexAt(mod: ComplexModule, spec: MassingSpec, seed: number, quarter: string | undefined) {
  const mf = moduleFiles(files, mod.dir);
  const t0 = performance.now();
  const r = buildComplex(mod, mf, spec.name, seed, { under: false, ...(quarter ? { quarter } : {}) });
  const ms = performance.now() - t0;
  // The massing of the seed the complex was made at (the one asked, or a later one), as the complex read it.
  const { massing, buildings } = runMassing(mod, spec, mf[mod.dir + spec.program], r.info.seed, 10_000, quarterOf(mod, quarter));
  const fabric = fabricOf(complexSet(mod, mf), massing, r);
  return { r, massing, buildings, fabric, plan: todayPlan(fabric, massing, buildings), ms };
}
type Built = ReturnType<typeof complexAt>;

/** What a bay is for the colour of its floor in the picture of today's plan: the function of its room, a cell of corridor, the core. */
function kindOf(c: Built): BayKind {
  const { X, Y } = c.massing;
  const useAt = new Map<number, string>();
  for (const room of c.r.info.record.rooms) for (const [x, y, z] of room.bays) useAt.set(x + y * X + z * X * Y, room.use ?? 'room');
  return (bx, by, layer) => {
    if (bx < 0 || by < 0 || bx >= X || by >= Y || layer >= c.massing.Z) return undefined;
    const i = bx + by * X + layer * X * Y;
    const fam = c.fabric.set.patterns[c.fabric.at[i]].brick.family;
    return useAt.get(i) ?? (fam === 'corridor' ? 'corridor' : fam === 'core' || fam === 'turret' ? 'core' : fam === 'stair' ? 'stair' : fam === 'roof' ? 'terrace' : undefined);
  };
}

/** The same for a complex woven on its plan: the function the plan gives the room, the common hall, whose a terrace is. */
function kindOfPlan(w: PlannedComplex, m: ComplexMassing): BayKind {
  const { X, Y, Z } = m;
  const own = new Map<number, string>();
  for (const t of w.plan.terraces) for (const i of t.bays) own.set(i, t.owner === 'common' ? 'common' : t.owner === 'none' ? 'terrace' : 'terrace-own');
  return (bx, by, layer) => {
    if (bx < 0 || by < 0 || bx >= X || by >= Y || layer >= Z) return undefined;
    const i = bx + by * X + layer * X * Y;
    const r = w.plan.roomOf[i];
    if (r >= 0) return w.plan.rooms[r].use;
    const fam = w.fabric.set.patterns[w.fabric.at[i]].brick.family;
    return fam === 'core' || fam === 'turret' ? 'core' : fam === 'roof' ? (own.get(i) ?? 'terrace') : undefined;
  };
}

/** The layers of a complex where something of a building stands (rooms, corridors, cores, terraces). */
function builtLayers(f: Fabric, m: ComplexMassing): number[] {
  const { X, Y, Z } = m;
  const out: number[] = [];
  for (let z = 0; z < Z; z++) {
    let any = false;
    for (let i = 0; i < X * Y && !any; i++) any = ['room', 'corridor', 'core', 'turret', 'stair', 'roof'].includes(f.set.patterns[f.at[i + z * X * Y]].brick.family);
    if (any) out.push(z);
  }
  return out;
}

/** What the pass of the doors did on the last complex woven. */
let lastDoors: DoorsRun | undefined;

/** The plan of a complex and the complex woven on it, with the doors dressed by their kind (not with `--porte-nude`). */
function plannedAt(mod: ComplexModule, spec: MassingSpec, set: BrickSet, massing: ComplexMassing, buildings: ComplexBuilding[], plan: Plan, seed: number): PlannedComplex {
  lastDoors = undefined;
  return weavePlanned(mod, spec, set, massing, buildings, plan, seed, args.includes('--porte-nude') ? undefined : (grid, fabric, code) => void (lastDoors = dressDoors(grid, fabric, plan, buildings, massing, code, seed)));
}

/** A complex seen from the street, from the front and from the back, at a width. */
const outside = (g: Grid3, palette: Record<string, PaletteEntry>, w = 760) => sheet([0, 2].map((v) => shrink(render(g, palette, v, DEFAULT_RENDER), w)), 1, 8, bg);

if (at('--massa') >= 0) {
  // The letters of a massing at a seed, layer by layer (the north at the top), and the building of every column.
  const [setting, massingName, seedText, quarter] = args.slice(at('--massa') + 1);
  const mod = mods.find((m) => m.setting === setting);
  const spec = mod?.massings.find((m) => m.name === massingName);
  if (!mod || !spec) throw new Error(`nessuna massa ${setting}/${massingName}`);
  const mf = moduleFiles(files, mod.dir);
  const { massing, buildings } = runMassing(mod, spec, mf[mod.dir + spec.program], Number(seedText ?? 1), 10_000, quarterOf(mod, quarter));
  console.log(`${setting}/${massingName} seme ${seedText ?? 1}: ${buildings.map((b) => `${b.index} ${b.typology.id} (${b.typology.use}, ${b.typology.ground}) ${b.storeys} piani, ${b.columns.length} colonne`).join('; ')}`);
  const rows: string[][] = [];
  for (let z = 0; z <= massing.Z; z++) {
    const layer: string[] = [];
    for (let y = massing.Y - 1; y >= 0; y--) {
      let row = '';
      for (let x = 0; x < massing.X; x++) row += z === massing.Z ? (massing.building(x, y) >= 0 ? String.fromCharCode(97 + (massing.building(x, y) % 26)) : '.') : massing.letter(x, y, z) === 'A' ? '.' : massing.letter(x, y, z);
      layer.push(row);
    }
    if (z === massing.Z || layer.some((r) => /[^.]/.test(r))) rows.push(layer);
  }
  for (let y = 0; y < massing.Y; y++) console.log(rows.map((l) => l[y]).join('   '));
  process.exit(0);
}

if (at('--piani') >= 0) {
  // The plans alone, on many seeds of every massing (the massing and the plan: no wave, no voxels): what a plan holds, the rooms with no
  // wall onto the open, the bays nobody reaches; and the same with the stair core of today (the front door of the landing only).
  const n = Number(args[at('--piani') + 1]) || 24;
  const outPlans: Record<string, unknown> = {};
  for (const mod of mods) {
    const mf = moduleFiles(files, mod.dir);
    const groups: Record<string, unknown> = {};
    for (const spec of mod.massings) {
      if (spec.body) continue;
      const quarters = mod.quarters.filter((q) => q.band === undefined && (q.massings[spec.name] ?? 0) > 0).map((q) => q.name);
      const units = Object.fromEntries(UNIT_KINDS.map((k) => [k, 0])) as Record<UnitKind, number>;
      const doors = Object.fromEntries(DOOR_TYPES.map((k) => [k, 0])) as Record<DoorType, number>;
      const rooms: Record<string, number> = {}, blind: Record<string, number> = {};
      const terraces = { common: 0, own: 0, none: 0 };
      const dwellingBays: Record<string, number> = {};
      let plans = 0, bays = 0, unreached = 0, unreachedFront = 0, twoDoors = 0, storeys = 0, buildings = 0, ms = 0;
      const doorsPerStorey: number[] = [], dwellingsPerStorey: number[] = [];
      const problems: string[] = [];
      for (let k = 0; k < n; k++) {
        const quarter = quarters.length ? quarters[k % quarters.length] : undefined;
        let made: ReturnType<typeof runMassing>;
        try {
          made = runMassing(mod, spec, mf[mod.dir + spec.program], k + 1, 10_000, quarterOf(mod, quarter));
        } catch {
          continue;
        }
        const t0 = performance.now();
        const plan = planOf(made.massing, made.buildings, k + 1, PLAN_PREMISES[mod.setting]);
        ms += performance.now() - t0;
        const front = planOf(made.massing, made.buildings, k + 1, { ...PLAN_PREMISES[mod.setting], flanks: false });
        plans++;
        buildings += made.buildings.length;
        for (const p of plan.problems) problems.push(`seme ${k + 1}: ${p}`);
        const check = checkPlan(plan, made.massing);
        unreached += check.unreached;
        unreachedFront += checkPlan(front, made.massing).unreached;
        twoDoors += check.twoDoors;
        const perStorey = new Map<string, { doors: number; dwellings: number }>();
        const of = (b: number, z: number) => {
          const key = `${b}|${z}`;
          if (!perStorey.has(key)) perStorey.set(key, { doors: 0, dwellings: 0 });
          return perStorey.get(key)!;
        };
        for (const u of plan.units) {
          units[u.kind]++;
          bays += u.bays.length;
          of(u.building, u.storey);
          if (u.kind === 'dwelling' || u.kind === 'lodging') {
            of(u.building, u.storey).dwellings++;
            const size = u.bays.length >= 9 ? '9+' : String(u.bays.length);
            dwellingBays[size] = (dwellingBays[size] ?? 0) + 1;
          }
        }
        for (const r of plan.rooms) {
          rooms[r.use] = (rooms[r.use] ?? 0) + 1;
          if (!r.open) blind[r.use] = (blind[r.use] ?? 0) + 1;
        }
        for (const d of plan.doors) (doors[d.type]++, of(d.building, d.at[2]).doors++);
        for (const t of plan.terraces) terraces[t.owner === 'common' ? 'common' : t.owner === 'none' ? 'none' : 'own']++;
        storeys += perStorey.size;
        for (const v of perStorey.values()) (doorsPerStorey.push(v.doors), v.dwellings && dwellingsPerStorey.push(v.dwellings));
      }
      const avg = (v: number[]) => (v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : 0);
      groups[spec.name] = { plans, buildings, storeys, bays, units, rooms, blind, doors, doorsPerStorey: { mean: avg(doorsPerStorey), max: Math.max(0, ...doorsPerStorey) }, dwellingsPerStorey: { mean: avg(dwellingsPerStorey), max: Math.max(0, ...dwellingsPerStorey) }, dwellingBays, terraces, unreached, unreachedFrontOnly: unreachedFront, twoDoors, problems: problems.slice(0, 12), msPerPlan: Math.round((ms / Math.max(1, plans)) * 10) / 10 };
      if (args.includes('--problemi')) for (const p of problems.slice(0, 8)) console.log(`  ${p}`);
      console.log(`${mod.setting}/${spec.name}: ${plans} planimetrie, ${buildings} edifici, ${storeys} piani, ${bays} vani; unità ${JSON.stringify(units)}; stanze ${JSON.stringify(rooms)}; senza un muro sull'aperto ${JSON.stringify(blind)}; porte ${JSON.stringify(doors)}, a piano ${avg(doorsPerStorey)} (max ${Math.max(0, ...doorsPerStorey)}); abitazioni a piano ${avg(dwellingsPerStorey)} (max ${Math.max(0, ...dwellingsPerStorey)}), per vani ${JSON.stringify(dwellingBays)}; terrazzi ${JSON.stringify(terraces)}; vani non raggiunti ${unreached}, col nucleo di oggi ${unreachedFront}; unità con due ingressi ${twoDoors}; ${Math.round((ms / Math.max(1, plans)) * 10) / 10} ms a planimetria`);
    }
    outPlans[mod.setting] = groups;
  }
  if (jsonOut) {
    fs.mkdirSync(path.dirname(path.resolve(jsonOut)), { recursive: true });
    fs.writeFileSync(path.resolve(jsonOut), `${JSON.stringify(outPlans, null, 1)}\n`);
    console.log(`misure in ${jsonOut}`);
  }
  process.exit(0);
}

if (at('--pianta') >= 0) {
  const [setting, massingName, seedText, quarterArg] = args.slice(at('--pianta') + 1);
  const quarter = quarterArg?.startsWith('--') ? undefined : quarterArg;
  const mod = mods.find((m) => m.setting === setting);
  const spec = mod?.massings.find((m) => m.name === massingName);
  if (!mod || !spec) throw new Error(`nessuna massa ${setting}/${massingName}`);
  const c = complexAt(mod, spec, Number(seedText ?? 1), quarter);
  const { X, Y } = c.massing;
  const useAt = new Map<number, string>();
  for (const room of c.r.info.record.rooms) for (const [x, y, z] of room.bays) useAt.set(x + y * X + z * X * Y, room.use ?? 'room');
  console.log(`${setting}/${massingName} seme ${c.r.info.seed}${quarter ? ` (${quarter})` : ''}: ${c.buildings.map((b) => `${b.index} ${b.typology.id} ${b.storeys} piani`).join('; ')}`);
  for (let z = 0; z < c.massing.Z; z++) {
    const rows = asciiStorey(c.fabric, c.massing, z, (i) => useAt.get(i));
    if (!rows.some((r) => /[A-Zrc=]/.test(r))) continue;
    console.log(`\n— oggi, strato ${z} —`);
    for (const r of rows) console.log(r);
  }
  const p: TodayPlan = c.plan;
  console.log('\npiani:');
  for (const s of p.storeys) console.log(` edificio ${s.building} piano ${s.storey} (${s.typology}): vani ${JSON.stringify(s.bays)}, porte ${JSON.stringify(Object.fromEntries(Object.entries(s.doors).filter(([, n]) => n)))}, portoni ${s.mainDoors}, perimetro ${s.perimeterDoors}/${s.perimeter}`);
  console.log('stanze:');
  for (const r of p.rooms) console.log(` edificio ${r.building} piano ${r.storey}: ${r.use ?? '—'}${r.why ? ` (${r.why})` : ''}, ${r.bays} vani ${r.w}×${r.h}, porte ${r.doors} (fuori ${r.doorsOut}), muri sull'aperto ${r.open}, sulla strada ${r.street}, unità ${r.unit}`);
  console.log('unità:');
  p.units.forEach((u, k) => console.log(` ${k}: edificio ${u.building} piano ${u.storey}: ${u.rooms} stanze, ${u.bays} vani, dal comune ${u.common}, da fuori ${u.outside}, scale ${u.stairs}`));
  console.log('terrazzi:');
  for (const t of p.terraces) console.log(` edificio ${t.building} strato ${t.layer}: ${t.bays} vani, torrino ${t.turret}, porte di stanze ${t.rooms}, scala esterna o ponte ${t.outdoor}`);
  const sealed = unwalkedBays(c.fabric, c.r.grid, c.r.palette, c.r.info.storey);
  console.log(`vani dove il cammino non arriva: ${sealed.length}${sealed.length ? ` (${sealed.join('; ')})` : ''}`);
  // The same complex on its plan.
  const plan = planOf(c.massing, c.buildings, c.r.info.seed, PLAN_PREMISES[mod.setting]);
  const { set, rooms } = planSet(c.fabric.set, [plan]);
  console.log(`\nla planimetria: ${plan.units.length} unità (${UNIT_KINDS.map((k) => `${k} ${plan.units.filter((u) => u.kind === k).length}`).join(', ')}), ${plan.rooms.length} stanze, ${plan.doors.length} porte (${DOOR_TYPES.map((k) => `${k} ${plan.doors.filter((d) => d.type === k).length}`).join(', ')}); il controllo: ${JSON.stringify(checkPlan(plan, c.massing))}; ${plan.problems.join('; ') || 'nessun problema'}`);
  console.log(`il set: ${rooms.length} stanze a pareti (${rooms.join(' ')}), ${set.patterns.length} motivi (oggi ${c.fabric.set.patterns.length})`);
  const w = plannedAt(mod, spec, set, c.massing, c.buildings, plan, c.r.info.seed);
  const usePlan = new Map<number, string>();
  plan.rooms.forEach((room) => room.bays.forEach((i) => usePlan.set(i, room.use === 'hall' ? 'ingresso' : room.use)));
  for (let z = 0; z < c.massing.Z; z++) {
    const rows = asciiStorey(w.fabric, c.massing, z, (i) => usePlan.get(i));
    if (!rows.some((r) => /[A-Zrc=]/.test(r))) continue;
    console.log(`\n— sulla planimetria, strato ${z} —`);
    for (const r of rows) console.log(r);
  }
  console.log(`\ncollaudo: grafo e cammino ${w.proof.both}, solo il grafo ${w.proof.onlyGraph.length}, stanze a terra fuori ${w.proof.groundOut.length}, vani che il grafo non raggiunge ${w.unreachedGraph}, ricuciti ${w.stitched}, tentativi dell'onda ${w.tries}; ${Math.round(w.ms.total)} ms (maschere ${Math.round(w.ms.masks)}, onda ${Math.round(w.ms.wave)}, passi ${Math.round(w.ms.passes)}, cammino ${Math.round(w.ms.proof)})`);
  if (w.proof.onlyGraph.length) console.log(`solo il grafo: ${w.proof.onlyGraph.join('; ')}`);
  if (w.unreachedBays.length) console.log(`il grafo non raggiunge: ${w.unreachedBays.join('; ')}`);
  const sealedPlan = unwalkedBays(w.fabric, w.grid, w.palette, w.storey);
  console.log(`vani dove il cammino non arriva, sulla planimetria: ${sealedPlan.length}${sealedPlan.length ? ` (${sealedPlan.join('; ')})` : ''}`);
  if (lastDoors) console.log(`le porte vestite: ${lastDoors.doors}, voxel scritti ${JSON.stringify(lastDoors.written)}, ${Math.round(lastDoors.ms)} ms${lastDoors.failed ? ', il programma non è finito' : ''}`);
  if (photos) {
    const scale = spec.ground === 'lot' ? 2 : 1;
    write(`oggi-${setting}-${massingName}-${c.r.info.seed}.png`, png(sections(c.r.grid, c.r.palette, builtLayers(c.fabric, c.massing), c.r.info.storey, kindOf(c), scale)));
    write(`pianta-${setting}-${massingName}-${c.r.info.seed}.png`, png(sections(w.grid, w.palette, builtLayers(w.fabric, c.massing), w.storey, kindOfPlan(w, c.massing), scale)));
    write(`fuori-oggi-${setting}-${massingName}-${c.r.info.seed}.png`, png(outside(c.r.grid, c.r.palette)));
    write(`fuori-pianta-${setting}-${massingName}-${c.r.info.seed}.png`, png(outside(w.grid, w.palette)));
    // Today over the plan, the same storeys one under the other: what the study shows.
    write(`confronto-${setting}-${massingName}-${c.r.info.seed}.png`, png(stack([sections(c.r.grid, c.r.palette, builtLayers(c.fabric, c.massing), c.r.info.storey, kindOf(c), scale), sections(w.grid, w.palette, builtLayers(w.fabric, c.massing), w.storey, kindOfPlan(w, c.massing), scale)])));
    write(`confronto-fuori-${setting}-${massingName}-${c.r.info.seed}.png`, png(stack([outside(c.r.grid, c.r.palette), outside(w.grid, w.palette)])));
    console.log(`foto in ${path.join(here, 'foto')}`);
  }
  process.exit(0);
}

// ---------------------------------------------------------------- the measures

/** What is summed over the complexes of a group (a setting and a massing). */
interface Sum {
  complexes: number;
  seeds: string[];
  buildings: number;
  storeys: number;
  bays: { room: number; corridor: number; core: number; stair: number };
  /** Storeys of a building with no bay of a room at all: cells of corridor and the stair. */
  storeysNoRoom: number;
  /** The bays of the roles of a room, those in no square of 2 × 2 (only a cell fits), the cells where a room would have fitted. */
  roomRoles: number;
  narrow: number;
  cellsWide: number;
  doors: Record<DoorKind, number>;
  mainDoors: number;
  doorsPerStorey: number[];
  /** The ground storeys: sides on the open, those with a door; the doors from outside a building. */
  groundPerimeter: number;
  groundDoors: number;
  outDoorsPerBuilding: number[];
  rooms: number;
  roomBays: Record<string, number>;
  roomSquare: number;
  roomUses: Record<string, number>;
  storeroomWhy: Record<string, number>;
  roomDoors: number[];
  roomBlind: number;
  cells: number;
  cellDoors: number[];
  cellsInGrid: number;
  units: number;
  apartments: number;
  unitsThrough: number;
  unitsNoDoor: number;
  storeysWithApartment: number;
  terraces: { turret: number; rooms: number; outdoor: number; none: number };
  unreached: number;
  ms: number[];
}

const newSum = (): Sum => ({
  complexes: 0, seeds: [], buildings: 0, storeys: 0, bays: { room: 0, corridor: 0, core: 0, stair: 0 }, storeysNoRoom: 0, roomRoles: 0, narrow: 0, cellsWide: 0,
  doors: Object.fromEntries(DOOR_KINDS.map((k) => [k, 0])) as Record<DoorKind, number>, mainDoors: 0, doorsPerStorey: [], groundPerimeter: 0, groundDoors: 0, outDoorsPerBuilding: [],
  rooms: 0, roomBays: {}, roomSquare: 0, roomUses: {}, storeroomWhy: {}, roomDoors: [], roomBlind: 0, cells: 0, cellDoors: [], cellsInGrid: 0,
  units: 0, apartments: 0, unitsThrough: 0, unitsNoDoor: 0, storeysWithApartment: 0, terraces: { turret: 0, rooms: 0, outdoor: 0, none: 0 }, unreached: 0, ms: [],
});

function add(s: Sum, p: TodayPlan, buildings: number, unreached: number, ms: number, label: string): void {
  s.complexes++;
  s.seeds.push(label);
  s.buildings += buildings;
  s.unreached += unreached;
  s.ms.push(Math.round(ms));
  for (const st of p.storeys) {
    s.storeys++;
    for (const k of ['room', 'corridor', 'core', 'stair'] as const) s.bays[k] += st.bays[k];
    if (!st.bays.room) s.storeysNoRoom++;
    s.roomRoles += st.roomRoles;
    s.narrow += st.narrow;
    s.cellsWide += st.cellsWide;
    let all = 0;
    for (const k of DOOR_KINDS) (s.doors[k] += st.doors[k]), (all += st.doors[k]);
    s.mainDoors += st.mainDoors;
    s.doorsPerStorey.push(all);
    if (st.storey === 0) {
      s.groundPerimeter += st.perimeter;
      s.groundDoors += st.perimeterDoors;
      s.outDoorsPerBuilding.push(st.doors.street + st.doors.yard + st.doors.portico);
    }
  }
  for (const r of p.rooms) {
    s.rooms++;
    const size = r.bays >= 7 ? '7+' : String(r.bays);
    s.roomBays[size] = (s.roomBays[size] ?? 0) + 1;
    if (r.bays === 4 && r.w === 2 && r.h === 2) s.roomSquare++;
    s.roomUses[r.use ?? '—'] = (s.roomUses[r.use ?? '—'] ?? 0) + 1;
    if (r.why) s.storeroomWhy[r.why] = (s.storeroomWhy[r.why] ?? 0) + 1;
    s.roomDoors.push(r.doors);
    if (!r.open) s.roomBlind++;
  }
  for (const cell of p.cells) {
    s.cells++;
    s.cellDoors.push(cell.doors);
    if (cell.cells >= 2) s.cellsInGrid++;
  }
  const withApartment = new Set<string>();
  for (const u of p.units) {
    s.units++;
    const ways = u.common + u.outside;
    if (ways === 1) (s.apartments++, withApartment.add(`${u.building}|${u.storey}`));
    else if (ways >= 2) s.unitsThrough++;
    else s.unitsNoDoor++;
  }
  s.storeysWithApartment += withApartment.size;
  for (const t of p.terraces) {
    if (t.turret) s.terraces.turret++;
    if (t.rooms) s.terraces.rooms++;
    if (t.outdoor) s.terraces.outdoor++;
    if (!t.turret && !t.rooms && !t.outdoor) s.terraces.none++;
  }
}

const mean = (v: number[]) => (v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : 0);
const median = (v: number[]) => (v.length ? [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] : 0);
const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)} %` : '—');

/** The numbers of a group as the study's tables say them. */
function digest(s: Sum) {
  const bays = s.bays.room + s.bays.corridor + s.bays.core + s.bays.stair;
  const doors = DOOR_KINDS.reduce((n, k) => n + s.doors[k], 0);
  return {
    complexes: s.complexes,
    seeds: s.seeds,
    buildings: s.buildings,
    storeys: s.storeys,
    baysPerStorey: mean([bays / Math.max(1, s.storeys)]),
    bays: s.bays,
    cellShare: pct(s.bays.corridor, bays),
    roomShare: pct(s.bays.room, bays),
    storeysNoRoom: `${s.storeysNoRoom} (${pct(s.storeysNoRoom, s.storeys)})`,
    narrow: `${s.narrow} di ${s.roomRoles} (${pct(s.narrow, s.roomRoles)})`,
    cellsWide: `${s.cellsWide} (${pct(s.cellsWide, s.bays.corridor)} delle celle)`,
    doors: s.doors,
    doorsAll: doors,
    mainDoors: s.mainDoors,
    doorsPerStorey: { mean: mean(s.doorsPerStorey), median: median(s.doorsPerStorey), max: Math.max(0, ...s.doorsPerStorey) },
    doorsPer10Bays: Math.round((100 * doors) / Math.max(1, bays)) / 10,
    ground: { perimeter: s.groundPerimeter, doors: s.groundDoors, share: pct(s.groundDoors, s.groundPerimeter), outDoorsPerBuilding: { mean: mean(s.outDoorsPerBuilding), max: Math.max(0, ...s.outDoorsPerBuilding) } },
    rooms: s.rooms,
    roomBays: s.roomBays,
    roomSquare: `${s.roomSquare} (${pct(s.roomSquare, s.rooms)})`,
    roomUses: s.roomUses,
    storerooms: `${s.roomUses.storeroom ?? 0} (${pct(s.roomUses.storeroom ?? 0, s.rooms)})`,
    storeroomWhy: s.storeroomWhy,
    roomDoors: { mean: mean(s.roomDoors), max: Math.max(0, ...s.roomDoors), three: s.roomDoors.filter((n) => n >= 3).length },
    roomBlind: `${s.roomBlind} (${pct(s.roomBlind, s.rooms)})`,
    cells: s.cells,
    cellDoors: { mean: mean(s.cellDoors), max: Math.max(0, ...s.cellDoors) },
    cellsInGrid: `${s.cellsInGrid} (${pct(s.cellsInGrid, s.cells)})`,
    units: s.units,
    apartments: s.apartments,
    unitsThrough: s.unitsThrough,
    unitsNoDoor: s.unitsNoDoor,
    storeysWithApartment: `${s.storeysWithApartment} (${pct(s.storeysWithApartment, s.storeys)})`,
    terraces: s.terraces,
    unreached: s.unreached,
    ms: { mean: mean(s.ms), max: Math.max(0, ...s.ms) },
  };
}

/** What the plans of a group say, and what their weaving proved. */
interface PlanSum {
  woven: number;
  failed: string[];
  units: Record<UnitKind, number>;
  rooms: Record<string, number>;
  doors: Record<DoorType, number>;
  unitBays: number[];
  dwellingRooms: number[];
  dwellingsPerStorey: number[];
  terraces: { common: number; own: number; none: number };
  planUnreached: number;
  twoDoors: number;
  onlyGraph: number;
  groundOut: number;
  unreachedGraph: number;
  stitched: number;
  /** The most tries the wave took to close on a plan. */
  waveTries: number;
  roomBricks: number;
  patterns: number;
  /** The pass of the doors: the doors dressed, the voxels written by what, its time, the runs that did not finish. */
  doorsDressed: number;
  doorVoxels: Record<string, number>;
  doorsMs: number[];
  doorsFailed: number;
  ms: number[];
  msProof: number[];
}
const newPlanSum = (): PlanSum => ({
  woven: 0, failed: [], units: Object.fromEntries(UNIT_KINDS.map((k) => [k, 0])) as Record<UnitKind, number>, rooms: {}, doors: Object.fromEntries(DOOR_TYPES.map((k) => [k, 0])) as Record<DoorType, number>,
  unitBays: [], dwellingRooms: [], dwellingsPerStorey: [], terraces: { common: 0, own: 0, none: 0 }, planUnreached: 0, twoDoors: 0, onlyGraph: 0, groundOut: 0, unreachedGraph: 0, stitched: 0, waveTries: 0, roomBricks: 0, patterns: 0, doorsDressed: 0, doorVoxels: {}, doorsMs: [], doorsFailed: 0, ms: [], msProof: [],
});
function addPlan(s: PlanSum, plan: Plan, m: ComplexMassing, w: PlannedComplex): void {
  s.woven++;
  if (lastDoors) {
    s.doorsDressed += lastDoors.doors;
    s.doorsFailed += lastDoors.failed;
    s.doorsMs.push(Math.round(lastDoors.ms));
    for (const [k, n] of Object.entries(lastDoors.written)) s.doorVoxels[k] = (s.doorVoxels[k] ?? 0) + n;
  }
  for (const u of plan.units) {
    s.units[u.kind]++;
    if (u.kind === 'dwelling') (s.unitBays.push(u.bays.length), s.dwellingRooms.push(u.rooms.length));
  }
  const perStorey = new Map<string, number>();
  for (const u of plan.units) if (u.kind === 'dwelling' || u.kind === 'lodging') perStorey.set(`${u.building}|${u.storey}`, (perStorey.get(`${u.building}|${u.storey}`) ?? 0) + 1);
  s.dwellingsPerStorey.push(...perStorey.values());
  for (const r of plan.rooms) s.rooms[r.use] = (s.rooms[r.use] ?? 0) + 1;
  for (const d of plan.doors) s.doors[d.type]++;
  for (const t of plan.terraces) s.terraces[t.owner === 'common' ? 'common' : t.owner === 'none' ? 'none' : 'own']++;
  const check = checkPlan(plan, m);
  s.planUnreached += check.unreached;
  s.twoDoors += check.twoDoors;
  s.onlyGraph += w.proof.onlyGraph.length;
  s.groundOut += w.proof.groundOut.length;
  s.unreachedGraph += w.unreachedGraph;
  s.stitched += w.stitched;
  s.waveTries = Math.max(s.waveTries, w.tries);
  s.ms.push(Math.round(w.ms.total));
  s.msProof.push(Math.round(w.ms.proof));
}
const digestPlan = (s: PlanSum) => ({
  woven: s.woven,
  failed: s.failed,
  units: s.units,
  rooms: s.rooms,
  doors: s.doors,
  doorsAll: DOOR_TYPES.reduce((n, k) => n + s.doors[k], 0),
  dwellingBays: { mean: mean(s.unitBays), max: Math.max(0, ...s.unitBays) },
  dwellingRooms: { mean: mean(s.dwellingRooms), max: Math.max(0, ...s.dwellingRooms) },
  dwellingsPerStorey: { mean: mean(s.dwellingsPerStorey), max: Math.max(0, ...s.dwellingsPerStorey) },
  terraces: s.terraces,
  planUnreached: s.planUnreached,
  twoDoors: s.twoDoors,
  proof: { onlyGraph: s.onlyGraph, groundOut: s.groundOut, unreachedGraph: s.unreachedGraph, stitched: s.stitched, waveTries: s.waveTries },
  roomBricks: s.roomBricks,
  patterns: s.patterns,
  doorsPass: { dressed: s.doorsDressed, voxels: s.doorVoxels, ms: mean(s.doorsMs), failed: s.doorsFailed },
  ms: { mean: mean(s.ms), max: Math.max(0, ...s.ms), proof: mean(s.msProof) },
});

const lots = num('--semi', 8), blocks = num('--blocchi', 3);
const out: Record<string, unknown> = {};
const only = at('--solo') >= 0 ? args[at('--solo') + 1] : undefined;
for (const mod of mods) {
  if (only && mod.setting !== only) continue;
  const mf = moduleFiles(files, mod.dir);
  const base = complexSet(mod, mf);
  const today = newSum(), after = newSum(), planned = newPlanSum();
  const groups: Record<string, { today: ReturnType<typeof digest>; planned?: ReturnType<typeof digest>; plan?: ReturnType<typeof digestPlan> }> = {};
  interface Job { spec: MassingSpec; seed: number; quarter: string | undefined; label: string; photo: boolean }
  const jobs: Job[] = [];
  const sums = new Map<string, { today: Sum; planned: Sum; plan: PlanSum }>();
  for (const spec of mod.massings) {
    // The halls of a station of the void are no town (T597): their plan is another one.
    if (spec.body) continue;
    const n = spec.ground === 'block' ? blocks : spec.landmark ? Math.min(2, lots) : lots;
    // The quarters of the land that weigh the massing, one a seed in turn: the complexes of the game are woven in the quarter of their region.
    const quarters = mod.quarters.filter((q) => q.band === undefined && (q.massings[spec.name] ?? 0) > 0).map((q) => q.name);
    const sum = { today: newSum(), planned: newSum(), plan: newPlanSum() };
    sums.set(spec.name, sum);
    for (let k = 0; k < n; k++) {
      const quarter = quarters.length ? quarters[k % quarters.length] : undefined;
      let c: Built;
      try {
        c = complexAt(mod, spec, k + 1, quarter);
      } catch (e) {
        console.log(`${mod.setting}/${spec.name} seme ${k + 1}: ${(e as Error).message}`);
        continue;
      }
      const label = `${c.r.info.seed}${quarter ? `:${quarter}` : ''}`;
      const unreached = unwalkedBays(c.fabric, c.r.grid, c.r.palette, c.r.info.storey).length;
      add(sum.today, c.plan, c.buildings.length, unreached, c.ms, label);
      add(today, c.plan, c.buildings.length, unreached, c.ms, `${spec.name}:${label}`);
      // The plan at the seed the game's complex was made at (the same massing, to compare); with `--semi-chiesti` at the seed asked, to see
      // whether a seed today's weaving gives up on holds on its plan.
      jobs.push({ spec, seed: args.includes('--semi-chiesti') ? k + 1 : c.r.info.seed, quarter, label, photo: photos && k < 2 });
      if (photos && k < 2) {
        write(`oggi-${mod.setting}-${spec.name}-${c.r.info.seed}.png`, png(sections(c.r.grid, c.r.palette, builtLayers(c.fabric, c.massing), c.r.info.storey, kindOf(c), spec.ground === 'lot' ? 2 : 1)));
        if (k < 1) write(`fuori-oggi-${mod.setting}-${spec.name}-${c.r.info.seed}.png`, png(outside(c.r.grid, c.r.palette)));
      }
    }
  }
  if (!noPlan) {
    // The plans of all the complexes of the setting first: the set is made once, with every room by its walls they ask.
    const made = jobs.map((j) => {
      const { massing, buildings } = runMassing(mod, j.spec, mf[mod.dir + j.spec.program], j.seed, 10_000, quarterOf(mod, j.quarter));
      return { j, massing, buildings, plan: planOf(massing, buildings, j.seed, PLAN_PREMISES[mod.setting]) };
    });
    const { set, rooms } = planSet(base, made.map((x) => x.plan));
    planned.roomBricks = rooms.length;
    planned.patterns = set.patterns.length;
    console.log(`${mod.setting}: il set con ${rooms.length} stanze a pareti (${rooms.join(' ')}), ${set.patterns.length} motivi (oggi ${base.patterns.length}); problemi del set ${set.problems.length}`);
    for (const { j, massing, buildings, plan } of made) {
      const sum = sums.get(j.spec.name)!;
      sum.plan.roomBricks = rooms.length;
      sum.plan.patterns = set.patterns.length;
      let w: PlannedComplex;
      try {
        w = plannedAt(mod, j.spec, set, massing, buildings, plan, j.seed);
      } catch (e) {
        const why = `${j.spec.name}:${j.label}: ${(e as Error).message}`;
        sum.plan.failed.push(why);
        planned.failed.push(why);
        console.log(`${mod.setting}/${why}`);
        continue;
      }
      if (w.proof.onlyGraph.length || w.proof.groundOut.length) console.log(`${mod.setting}/${j.spec.name}:${j.label} sulla planimetria, il cammino non arriva in: ${[...w.proof.onlyGraph, ...w.proof.groundOut].slice(0, 12).join('; ')}`);
      const tp = todayPlan(w.fabric, massing, buildings);
      const sealed = unwalkedBays(w.fabric, w.grid, w.palette, w.storey).length;
      add(sum.planned, tp, buildings.length, sealed, w.ms.total, j.label);
      add(after, tp, buildings.length, sealed, w.ms.total, `${j.spec.name}:${j.label}`);
      addPlan(sum.plan, plan, massing, w);
      addPlan(planned, plan, massing, w);
      if (j.photo) {
        write(`pianta-${mod.setting}-${j.spec.name}-${j.seed}.png`, png(sections(w.grid, w.palette, builtLayers(w.fabric, massing), w.storey, kindOfPlan(w, massing), j.spec.ground === 'lot' ? 2 : 1)));
        if (fs.existsSync(path.join(here, 'foto', `fuori-oggi-${mod.setting}-${j.spec.name}-${j.seed}.png`))) write(`fuori-pianta-${mod.setting}-${j.spec.name}-${j.seed}.png`, png(outside(w.grid, w.palette)));
      }
    }
  }
  for (const [name, sum] of sums) {
    if (!sum.today.complexes) continue;
    const d = digest(sum.today);
    groups[name] = { today: d, ...(sum.planned.complexes ? { planned: digest(sum.planned), plan: digestPlan(sum.plan) } : {}) };
    console.log(`${mod.setting}/${name} oggi: ${d.complexes} complessi, ${d.buildings} edifici, ${d.storeys} piani; vani stanza ${d.roomShare}, celle di corridoio ${d.cellShare}, piani senza stanze ${d.storeysNoRoom}; vani stretti ${d.narrow}, celle dove una stanza entrava ${d.cellsWide}; porte a piano ${d.doorsPerStorey.mean} (max ${d.doorsPerStorey.max}), ogni 10 vani ${d.doorsPer10Bays}; a terra ${d.ground.share} dei lati sull'aperto con una porta, da fuori ${d.ground.outDoorsPerBuilding.mean} a edificio (max ${d.ground.outDoorsPerBuilding.max}); stanze ${d.rooms}, ripostigli ${d.storerooms}, quadrate 2×2 ${d.roomSquare}; celle ${d.cells}, a maglia ${d.cellsInGrid}; unità ${d.units}, con un solo ingresso ${d.apartments}, di passaggio ${d.unitsThrough}; vani non raggiunti ${d.unreached}; ${d.ms.mean} ms`);
    if (sum.planned.complexes) {
      const a = digest(sum.planned), q = digestPlan(sum.plan);
      console.log(`${mod.setting}/${name} sulla planimetria: ${q.woven} tessuti${q.failed.length ? `, ${q.failed.length} no` : ''}; porte a piano ${a.doorsPerStorey.mean} (max ${a.doorsPerStorey.max}), ogni 10 vani ${a.doorsPer10Bays}; a terra ${a.ground.share} dei lati con una porta, da fuori ${a.ground.outDoorsPerBuilding.mean} a edificio (max ${a.ground.outDoorsPerBuilding.max}); unità ${JSON.stringify(q.units)}; stanze ${JSON.stringify(q.rooms)}; porte ${JSON.stringify(q.doors)}; abitazioni ${q.dwellingBays.mean} vani e ${q.dwellingRooms.mean} stanze, ${q.dwellingsPerStorey.mean} a piano (max ${q.dwellingsPerStorey.max}); terrazzi ${JSON.stringify(q.terraces)}; il controllo: non raggiunti ${q.planUnreached}, con due ingressi ${q.twoDoors}; il collaudo: solo il grafo ${q.proof.onlyGraph}, a terra fuori ${q.proof.groundOut}, non raggiunti ${q.proof.unreachedGraph}, ricuciti ${q.proof.stitched}; ${q.ms.mean} ms`);
    }
  }
  const all = digest(today);
  out[mod.setting] = { today: all, ...(after.complexes ? { planned: digest(after), plan: digestPlan(planned) } : {}), massings: groups };
  console.log(`${mod.setting}, tutto, oggi: porte ${JSON.stringify(all.doors)} (${all.doorsAll}, portoni ${all.mainDoors}), a piano ${all.doorsPerStorey.mean}; stanze per vani ${JSON.stringify(all.roomBays)}; funzioni ${JSON.stringify(all.roomUses)}; porte per stanza ${JSON.stringify(all.roomDoors)}; celle ${all.cells} (${all.cellShare}), porte ${JSON.stringify(all.cellDoors)}, a maglia ${all.cellsInGrid}; piani senza stanze ${all.storeysNoRoom}; terrazzi ${JSON.stringify(all.terraces)}; piani con un'unità a un solo ingresso ${all.storeysWithApartment}; vani non raggiunti ${all.unreached}`);
  if (after.complexes) {
    const a = digest(after), q = digestPlan(planned);
    console.log(`${mod.setting}, tutto, sulla planimetria: porte ${JSON.stringify(q.doors)} (${q.doorsAll}), a piano ${a.doorsPerStorey.mean} (max ${a.doorsPerStorey.max}); a terra ${a.ground.share}; unità ${JSON.stringify(q.units)}; stanze ${JSON.stringify(q.rooms)}; abitazioni ${q.dwellingBays.mean} vani, ${q.dwellingRooms.mean} stanze, ${q.dwellingsPerStorey.mean} a piano; piani con un'unità a un solo ingresso ${a.storeysWithApartment}; non raggiunti ${a.unreached}; collaudo ${JSON.stringify(q.proof)}; falliti ${q.failed.length}; le porte vestite ${q.doorsPass.dressed} ${JSON.stringify(q.doorsPass.voxels)} in ${q.doorsPass.ms} ms; ${q.ms.mean} ms (cammino ${q.ms.proof})`);
  }
  console.log('');
}

if (jsonOut) {
  fs.mkdirSync(path.dirname(path.resolve(jsonOut)), { recursive: true });
  fs.writeFileSync(path.resolve(jsonOut), JSON.stringify(out, null, 1) + '\n');
  console.log(`misure in ${jsonOut}`);
}
