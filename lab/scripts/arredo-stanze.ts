// T682: how many pieces of furniture a room of a complex has, by its function, against the buildings the Scenografo furnishes on their own.
// Every complex the plans of a universe on the disk wear (at its seeds, or `--semi`), woven bare and furnished as the world furnishes it
// (`furnishComplex` with the entry's interior: the Scenografo's, or the kernel's by function); each room of the record with a function gets
// the pieces whose foot stands in its bays. Then where the rooms without a piece are lost: the building past the ones furnished, no rule for
// the function, a rule and no piece kept. The other buildings with an interior of the plans, furnished as `runForm` does: their pieces a room.
//   npx vite-node lab/scripts/arredo-stanze.ts -- universes/<nome> [--semi 1,2,3] [--solo id,…] [--regole seme] [--case] [--prima]
// Since T724 also the bays of the rooms of the plan where the body no longer stands once the building is furnished (the walk of the
// furnished grid from the street, as the proof walks the bare one: a patch of `PATCH` places), and the most pieces a bay holds.
// `--regole seme`: the kernel's rules by function (`complexSeedInterior`) in place of the entry's. No calls, writes nothing in the universe.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { complexModelId, furnishingRooms, type ComplexInfo } from '../../src/kernel/complex';
import { complexSeedInterior, COMPLEX_FURNISHING, furnishComplex } from '../../src/kernel/complexinterior';
import { BAY } from '../../src/kernel/bricks';
import { FormCache, Forms, InlineRunner, runForm, walkIn } from '../../src/kernel/forms';
import { interiorRooms, ruleFor } from '../../src/kernel/furnish';
import { interiorPlan } from '../../src/kernel/interior';
import { furnitureKind, isKind } from '../../src/kernel/furniture';
import type { FileMap } from '../../src/kernel/types';

const args = process.argv.slice(2).filter((a) => a !== '--');
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const dir = path.resolve(args.find((a, k) => !a.startsWith('--') && !args[k - 1]?.startsWith('--')) ?? 'universe');
const only = opt('--solo')?.split(',');
const given = opt('--semi')?.split(',').map(Number);
const seedRules = opt('--regole') === 'seme';
const houses = args.includes('--case');
// T724: `--prima` weaves the complexes as before the plan of their storeys (the wave decides the inside), to compare.
const beforePlan = args.includes('--prima');

async function readTree(root: string, sub: string, out: Record<string, string>): Promise<void> {
  for (const e of await fs.readdir(path.join(root, sub), { withFileTypes: true }).catch(() => [])) {
    const rel = `${sub}/${e.name}`;
    if (e.isDirectory()) await readTree(root, rel, out);
    else out[rel] = await fs.readFile(path.join(root, rel), 'utf8');
  }
}
const files: Record<string, string> = {};
for (const sub of ['models', 'modules']) await readTree(dir, sub, files);
for (const f of ['universe.json', 'seed.json']) files[f] = await fs.readFile(path.join(dir, f), 'utf8').catch(() => '');
const forms = new Forms(new InlineRunner(new FormCache()));
forms.load(files as FileMap);
const index = JSON.parse(files['models/index.json'] ?? '{}') as Record<string, { interior?: unknown; name?: string; class?: string }>;

// The complexes and the buildings with an interior the plans wear, at their seeds.
const worn = new Map<string, Set<number>>();
for (const f of await fs.readdir(path.join(dir, 'maps')).catch(() => [] as string[])) {
  const j = JSON.parse(await fs.readFile(path.join(dir, 'maps', f), 'utf8'));
  for (const s of (j.plan ?? j).structures ?? []) {
    const id = s.complex ? complexModelId(JSON.parse(files['universe.json'] || '{}').setting ?? 'neapolis', s.complex) + (s.quarter ? `.${s.quarter}` : '') : s.model;
    if (!id || typeof s.seed !== 'number') continue;
    (worn.get(id) ?? worn.set(id, new Set()).get(id)!).add(s.seed);
  }
}
const complexes = Object.keys(index).filter((k) => k.startsWith('complex-'));
for (const id of complexes) if (!worn.has(id)) worn.set(id, new Set([1, 2]));

/** The functions a room is lived in: what it should hold. */
const LIVED = new Set(['living', 'bedroom', 'kitchen', 'shop', 'hotel-room', 'tavern', 'bar', 'saloon', 'dining-hall']);
const byUse = new Map<string, number[]>();
const withKind = new Map<string, { table: number; chair: number }>();
const lost = { past: 0, noRule: 0, empty: 0 };
let pieces = 0, rooms = 0;
/** A place to stand in a bay, not the rim of the bay beside: so many of the voxels where the middle of the body stands. */
const PATCH = 16;
const shut = { bays: 0, bare: 0, furnished: 0, most: 0, at: [] as string[] };
const standing = (grid: Parameters<typeof walkIn>[0], palette: Parameters<typeof walkIn>[1], vpt: number, base: number, storey: number): Map<string, number> => {
  const stood = new Map<string, number>();
  for (const c of walkIn(grid, palette, vpt, base, [], 1, { jumps: false }).celle) {
    if (c.z < base) continue;
    const k = `${Math.floor(c.x / BAY)},${Math.floor(c.y / BAY)},${Math.floor((c.z - base) / storey)}`;
    stood.set(k, (stood.get(k) ?? 0) + 1);
  }
  return stood;
};
for (const [id, seeds] of worn) {
  if (!id.startsWith('complex-') || (only && !only.includes(id))) continue;
  for (const seed of given ?? [...seeds]) {
    const q = forms.request(id, seed);
    if (!q?.complex) continue;
    if (beforePlan) q.complex = { ...q.complex, plan: false };
    const t0 = performance.now();
    const bare = runForm({ ...q, interior: undefined });
    const info = bare.complex as ComplexInfo;
    const spec = seedRules ? complexSeedInterior(Object.entries(index).filter(([, v]) => v.class === 'furniture').map(([k, v]) => ({ id: k, name: v.name ?? k }))) : undefined;
    const interior = q.interior && spec ? { ...q.interior, rules: spec.rules, furniture: Object.fromEntries(spec.rules.flatMap((r) => r.furniture).map((f) => [f, forms.request(f, 1)!])) } : q.interior;
    if (!interior) {
      console.log(`${id} ${seed}: nessun interno`);
      continue;
    }
    const t1 = performance.now();
    const f = furnishComplex(interior, { grid: bare.grid, palette: bare.palette }, q.vpt, info);
    const ms = Math.round(performance.now() - t1);
    const all = furnishingRooms(info);
    const base = info.under?.base ?? 0;
    const roomOf = new Map<string, number>();
    all.forEach((r, n) => r.bays.forEach(([x, y, z]) => roomOf.set(`${x},${y},${z}`, n)));
    const count = new Array(all.length).fill(0);
    const ids: string[][] = all.map(() => []);
    for (const it of f?.items ?? []) {
      const cx = (it.box[0] + it.box[3]) / 2, cy = (it.box[1] + it.box[4]) / 2;
      const n = roomOf.get(`${Math.floor(cx / BAY)},${Math.floor(cy / BAY)},${Math.floor((it.box[2] + 1 - base) / info.storey)}`);
      if (n !== undefined) {
        count[n]++;
        ids[n].push(it.id);
      }
    }
    // The buildings furnished: the first `COMPLEX_FURNISHING.buildings` with a room some rule takes.
    const any = interior.rules.some((r) => !r.use);
    const wanted = new Set(interior.rules.flatMap((r) => (r.use ? [r.use] : [])));
    const chosen = new Set(info.buildings.map((_, k) => k).filter((k) => all.some((r) => r.building === k && r.use && (any || wanted.has(r.use)))).slice(0, COMPLEX_FURNISHING.buildings));
    const line: string[] = [];
    all.forEach((r, n) => {
      if (!r.use || !LIVED.has(r.use)) return;
      rooms++;
      pieces += count[n];
      (byUse.get(r.use) ?? byUse.set(r.use, []).get(r.use)!).push(count[n]);
      // A table and a chair (T711, `FURNITURE_KINDS`): the room has a piece of the kind.
      const has = (key: string) => ids[n].some((x) => isKind(furnitureKind(key)!, { id: x, name: index[x]?.name ?? x }));
      const w = withKind.get(r.use) ?? withKind.set(r.use, { table: 0, chair: 0 }).get(r.use)!;
      if (has('table')) w.table++;
      if (has('chair')) w.chair++;
      if (count[n]) return;
      if (!chosen.has(r.building)) lost.past++;
      else if (!interior.rules.some((x) => (!x.use || x.use === r.use) && x.room !== 'cellar')) lost.noRule++;
      else lost.empty++;
    });
    // The bays of the plan's rooms where the body stands bare and no longer furnished (T724).
    if (info.plan && f) {
      const before = standing(bare.grid, bare.palette, q.vpt, base, info.storey), after = standing(f.grid, f.palette, q.vpt, base, info.storey);
      const inBay = new Map<string, number>();
      for (const it of f.items ?? []) {
        if (it.box[2] < base) continue;
        const k = `${Math.floor((it.box[0] + it.box[3]) / 2 / BAY)},${Math.floor((it.box[1] + it.box[4]) / 2 / BAY)},${Math.floor((it.box[2] + 1 - base) / info.storey)}`;
        inBay.set(k, (inBay.get(k) ?? 0) + 1);
      }
      let closed = 0;
      for (const room of info.plan.rooms)
        for (const b of room.bays) {
          shut.bays++;
          shut.most = Math.max(shut.most, inBay.get(b.join()) ?? 0);
          if ((before.get(b.join()) ?? 0) < PATCH) shut.bare++;
          else if ((after.get(b.join()) ?? 0) < PATCH) {
            closed++;
            shut.furnished++;
            if (shut.at.length < 12) shut.at.push(`${id} ${seed}: ${room.use} ${b.join()} (${inBay.get(b.join()) ?? 0} mobili nel vano, stanza di ${room.bays.length})`);
          }
        }
      line.push(`vani chiusi dai mobili ${closed};`);
    }
    line.push(`${info.buildings.length} edifici (${chosen.size} arredati), ${all.filter((r) => r.use && LIVED.has(r.use)).length} stanze abitate (${info.record.rooms.filter((r) => r.use && LIVED.has(r.use)).length} del registro), ${f?.pieces ?? 0} mobili, scartati ${JSON.stringify(f?.refused ?? {})}`);
    console.log(`${id} ${seed}: ${line.join(' ')} (arredo ${ms} ms, in tutto ${Math.round(performance.now() - t0)} ms)`);
  }
}
console.log(`\nstanze abitate ${rooms}, mobili ${pieces} (${(pieces / Math.max(1, rooms)).toFixed(2)} a stanza)`);
for (const [use, list] of [...byUse].sort()) {
  const zero = list.filter((n) => !n).length;
  const w = withKind.get(use);
  console.log(`  ${use.padEnd(11)} ${String(list.length).padStart(4)} stanze, ${(list.reduce((a, b) => a + b, 0) / list.length).toFixed(2)} a stanza, ${zero} vuote, col tavolo ${w?.table ?? 0}, con la sedia ${w?.chair ?? 0}`);
}
console.log(`vuote: edificio oltre i ${COMPLEX_FURNISHING.buildings} arredati ${lost.past}, nessuna regola per la funzione ${lost.noRule}, regola e nessun mobile ${lost.empty}`);
console.log(`vani di stanza delle planimetrie ${shut.bays}: dove il corpo non sta nemmeno senza mobili ${shut.bare}, dove non sta più coi mobili ${shut.furnished}; il vano più pieno ha ${shut.most} mobili`);
for (const line of shut.at) console.log(`  ${line}`);

if (houses) {
  console.log('\nle case arredate dallo Scenografo (fuori dai complessi):');
  let hp = 0, hr = 0;
  for (const id of Object.keys(index).filter((k) => index[k].interior && !k.startsWith('complex-'))) {
    if (only && !only.includes(id)) continue;
    for (const seed of given ?? [...(worn.get(id) ?? [1])].slice(0, 2)) {
      const q = forms.request(id, seed);
      if (!q?.interior) continue;
      const bare = runForm({ ...q, interior: undefined });
      const plan = interiorPlan({ grid: bare.grid, palette: bare.palette, vpt: q.vpt, base: q.base ?? 0, actions: forms.compiled(id)?.actions ?? [], seed: q.interior.seed });
      const ruled = interiorRooms(plan).filter((r) => r.kind !== 'cellar' && ruleFor(q.interior!.rules, r)).length;
      const r = runForm(q);
      const n = (r.furniture ?? []).filter((it) => it.box[2] >= (q.base ?? 0)).length;
      hp += n;
      hr += ruled;
      console.log(`  ${id} ${seed}: ${ruled} stanze con una regola, ${n} mobili fuori dalla cantina`);
    }
  }
  console.log(`  in tutto ${hr} stanze, ${hp} mobili (${(hp / Math.max(1, hr)).toFixed(2)} a stanza)`);
}
