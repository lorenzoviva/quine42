// T723 (C1 of the chain of docs/design/catena-delle-scale.md; ADR-0386): the plans of the seed's complexes as the kernel lays them out
// (src/kernel/complexplan.ts, planproof.ts), measured on many seeds of every massing of the three settings. No calls to a model, no voxel:
// the massing, its mending, the plan and rule 10 on the plan.
//
//   npx vite-node lab/scripts/catena-piani.ts -- [--semi 24] [--solo neapolis] [--senza-programmi] [--json lab/catena/misure/piani.json]
//     criterion 9 of the study (§ 8.1): how many homes have a kitchen, a bathroom and a bedroom, the units with more or less than one door,
//     the bays with no way in; what the programs of the library laid out and what was left to the kernel's rule (and why), what the
//     mending of the massings lowered; `--senza-programmi` the same with the kernel's rule alone (criterion 10).
//   npx vite-node lab/scripts/catena-piani.ts -- --pianta neapolis lot 9 [periferia] [--senza-programmi]
//     a plan storey by storey, as letters: the units (a letter a unit, `#` the stair, `.` the open) and the rooms (the first letter of their
//     function), with its doors and what rule 10 finds.
import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { complexModules, moduleFiles } from '../../src/kernel/complex';
import { planText, type ComplexPlan, type PlanUse } from '../../src/kernel/complexplan';
import { complexPlan } from '../../src/kernel/planproof';

const args = process.argv.filter((a) => a !== '--').slice(2);
const at = (flag: string) => args.indexOf(flag);
const num = (flag: string, d: number) => (at(flag) >= 0 ? Number(args[at(flag) + 1]) : d);
const only = at('--solo') >= 0 ? args[at('--solo') + 1] : undefined;
const jsonOut = at('--json') >= 0 ? args[at('--json') + 1] : undefined;
const bare = args.includes('--senza-programmi');
const mods = complexModules(bundledFiles).filter((m) => !only || m.setting === only);
const pct = (n: number, d: number) => (d ? `${Math.round((1000 * n) / d) / 10} %` : '—');

/** The letter of a room on a printed plan. */
const USE_LETTER: Record<PlanUse, string> = {
  entrance: 'i', living: 'L', bedroom: 'D', kitchen: 'K', bathroom: 'W', storeroom: 'm', shop: 'P', tavern: 'T', saloon: 'T', bar: 'T', 'dining-hall': 'T', 'hotel-room': 'R', hall: 'h', garage: 'G', fitting: 'F', vending: 'V', worship: 'A', armoury: 'X', dormitory: 'z', 'great-hall': 'T',
};

function printPlan(plan: ComplexPlan, letter: (x: number, y: number, z: number) => string): void {
  const { X, Y, Z } = plan;
  const sym = (k: number) => 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[k % 62];
  for (let z = 0; z < Z; z++) {
    const rowsU: string[] = [], rowsR: string[] = [];
    let any = false;
    for (let y = Y - 1; y >= 0; y--) {
      let u = '', r = '';
      for (let x = 0; x < X; x++) {
        const i = x + y * X + z * X * Y;
        const L = letter(x, y, z);
        if (plan.unitOf[i] >= 0) {
          any = true;
          u += sym(plan.unitOf[i]);
          r += USE_LETTER[plan.rooms[plan.roomOf[i]]?.use] ?? '?';
        } else {
          const c = 'qkjT'.includes(L) ? '#' : 'QKJV'.includes(L) ? '=' : L === 'A' ? ' ' : '.';
          u += c;
          r += c;
        }
      }
      rowsU.push(u);
      rowsR.push(r);
    }
    if (!any) continue;
    console.log(`piano ${z}:`);
    rowsU.forEach((u, k) => console.log(`  ${u}   ${rowsR[k]}`));
  }
  for (const [k, u] of plan.units.entries()) console.log(`  ${'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[k % 62]} edificio ${u.building} piano ${u.storey}${u.top > u.storey ? `-${u.top}` : ''}: ${u.kind}${u.name ? ` (${u.name})` : ' (regola)'}${u.plan ? ` [${u.plan}]` : ''}, ${u.bays.length} vani, stanze ${u.rooms.map((r) => plan.rooms[r].use).join(' ')}`);
  const doors: Record<string, number> = {};
  for (const d of plan.doors) doors[d.type] = (doors[d.type] ?? 0) + 1;
  console.log(`  porte ${JSON.stringify(doors)}; terrazzi ${plan.terraces.map((t) => `${t.bays.length}:${t.owner}`).join(' ') || '—'}`);
  if (plan.problems.length) console.log(`  problemi: ${plan.problems.join(' | ')}`);
  if (Object.keys(plan.made.why).length) console.log(`  lasciato alla regola: ${Object.entries(plan.made.why).map(([w, n]) => `${n}× ${w}`).join(' | ')}`);
}

if (at('--pianta') >= 0) {
  const [setting, massingName, seedText, quarter] = args.slice(at('--pianta') + 1).filter((a) => !a.startsWith('--'));
  const mod = mods.find((m) => m.setting === setting);
  if (!mod) throw new Error(`nessun modulo ${setting}`);
  const got = complexPlan(mod, moduleFiles(bundledFiles, mod.dir), massingName, Number(seedText ?? 1), { ...(quarter ? { quarter } : {}), ...(bare ? { lib: null } : {}) });
  console.log(`${setting}/${massingName} seme ${seedText ?? 1}${quarter ? ` (${quarter})` : ''}: ${got.buildings.map((b) => `${b.index} ${b.typology.id}${b.annex ? ' (annesso)' : ''}`).join('; ')}`);
  console.log(`  riparata: vani abbassati ${got.mended.lowered}, colonne passate al vicino ${got.mended.moved}${got.mended.problems.length ? `; ${got.mended.problems.join(' | ')}` : ''}`);
  console.log(`  ${planText(got.plan)}`);
  printPlan(got.plan, got.massing.letter);
  console.log(`  regola 10: vani senza via ${got.check.unreached}, unità con due ingressi ${got.check.twoDoors}, senza porta ${got.check.noDoor}, senza le stanze di ciò che sono ${got.check.short}; ${got.ms.toFixed(1)} ms`);
  process.exit(0);
}

const n = num('--semi', 24);
const report: Record<string, unknown> = {};
for (const mod of mods) {
  const mf = moduleFiles(bundledFiles, mod.dir);
  const groups: Record<string, unknown> = {};
  for (const spec of mod.massings) {
    if (spec.body) continue;
    const quarters = mod.quarters.filter((q) => q.band === undefined && (q.massings[spec.name] ?? 0) > 0).map((q) => q.name);
    const t = { plans: 0, units: {} as Record<string, number>, rooms: {} as Record<string, number>, dwellings: 0, whole: 0, dwellingBays: 0, lodgings: 0, lodgingsBath: 0, shops: 0, shopsFitting: 0, unreached: 0, twoDoors: 0, noDoor: 0, short: 0, lowered: 0, moved: 0, bays: 0, storeys: { program: 0, rule: 0 }, byProgram: 0, byRule: 0, runs: 0, first: 0, why: {} as Record<string, number>, problems: [] as string[], ms: 0, types: {} as Record<string, number>, sizes: {} as Record<string, number>, largestFlat: 0, largestRoom: 0, wideRooms: 0 };
    for (let s = 1; s <= n; s++) {
      let got: ReturnType<typeof complexPlan>;
      try {
        got = complexPlan(mod, mf, spec.name, s, { ...(quarters.length ? { quarter: quarters[s % quarters.length] } : {}), ...(bare ? { lib: null } : {}) });
      } catch {
        continue;
      }
      const { plan, check } = got;
      t.plans++;
      t.ms += got.ms;
      t.lowered += got.mended.lowered;
      t.moved += got.mended.moved;
      t.unreached += check.unreached;
      t.twoDoors += check.twoDoors;
      t.noDoor += check.noDoor;
      t.short += check.short;
      t.storeys.program += plan.made.storeys.program;
      t.storeys.rule += plan.made.storeys.rule;
      t.byProgram += plan.made.units.program;
      t.byRule += plan.made.units.rule;
      t.runs += plan.made.runs;
      t.first += plan.made.first;
      for (const [w, c] of Object.entries(plan.made.why)) t.why[w] = (t.why[w] ?? 0) + c;
      for (const p of [...plan.problems, ...got.mended.problems]) if (t.problems.length < 8) t.problems.push(`seme ${s}: ${p}`);
      for (const u of plan.units) {
        const uses = u.rooms.map((r) => plan.rooms[r].use);
        t.units[u.kind] = (t.units[u.kind] ?? 0) + 1;
        t.types[u.type ?? `(regola) ${u.kind}`] = (t.types[u.type ?? `(regola) ${u.kind}`] ?? 0) + 1;
        t.bays += u.bays.length;
        if (u.kind === 'dwelling') {
          t.dwellings++;
          t.dwellingBays += u.bays.length;
          // By bays (T724: the large ones apart, a home of a storey and the rooms of more than four bays).
          const size = u.bays.length >= 17 ? '17+' : u.bays.length >= 13 ? '13-16' : u.bays.length >= 9 ? '9-12' : String(u.bays.length);
          t.sizes[size] = (t.sizes[size] ?? 0) + 1;
          if (u.top === u.storey) t.largestFlat = Math.max(t.largestFlat, u.bays.length);
          for (const r of u.rooms) {
            t.largestRoom = Math.max(t.largestRoom, plan.rooms[r].bays.length);
            if (plan.rooms[r].bays.length > 4) t.wideRooms++;
          }
          if (uses.includes('kitchen') && uses.includes('bathroom') && uses.includes('bedroom')) t.whole++;
        } else if (u.kind === 'lodging') {
          t.lodgings++;
          if (uses.includes('bathroom')) t.lodgingsBath++;
        } else if (u.kind === 'shop') {
          t.shops++;
          if (uses.includes('fitting')) t.shopsFitting++;
        }
      }
      for (const r of plan.rooms) t.rooms[r.use] = (t.rooms[r.use] ?? 0) + 1;
    }
    const list = (o: Record<string, number>) => Object.keys(o).sort().map((k) => `${k} ${o[k]}`).join(', ');
    console.log(`\n${mod.setting}/${spec.name}: ${t.plans} planimetrie${bare ? ', la sola regola del kernel' : ''}`);
    console.log(`  abitazioni ${t.dwellings} (${(t.dwellingBays / Math.max(1, t.dwellings)).toFixed(1)} vani l'una; per vani ${['3', '4', '5', '6', '7', '8', '9-12', '13-16', '17+'].filter((k) => t.sizes[k]).map((k) => `${k} ${t.sizes[k]}`).join(', ')}; l'appartamento più grande ${t.largestFlat}, la stanza più grande ${t.largestRoom}, stanze oltre 4 vani ${t.wideRooms}), con cucina, bagno e camera ${t.whole} (${pct(t.whole, t.dwellings)}); camere in affitto ${t.lodgings}, col bagno ${t.lodgingsBath}; botteghe ${t.shops}, coi camerini ${t.shopsFitting}`);
    console.log(`  unità ${list(t.units)}; per tipo ${list(t.types)}`);
    console.log(`  stanze ${list(t.rooms)}`);
    console.log(`  regola 10: vani senza via ${t.unreached}, unità con due ingressi ${t.twoDoors}, senza porta ${t.noDoor}, senza le stanze di ciò che sono ${t.short}; la massa riparata: vani abbassati ${t.lowered} (${pct(t.lowered, t.bays + t.lowered)}), colonne passate al vicino ${t.moved}`);
    console.log(`  piani dai programmi ${t.storeys.program}, dalla regola ${t.storeys.rule}; unità dai programmi ${t.byProgram}, dalla regola ${t.byRule}; esecuzioni ${t.runs}, riuscite al primo seme ${t.first}; ${(t.ms / Math.max(1, t.plans)).toFixed(1)} ms a planimetria`);
    if (Object.keys(t.why).length) console.log(`  lasciato alla regola: ${Object.entries(t.why).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([w, c]) => `${c}× ${w}`).join(' | ')}`);
    if (t.problems.length) console.log(`  problemi: ${t.problems.join(' | ')}`);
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
