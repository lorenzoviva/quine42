// The plan of the storeys of a complex in the kernel (T723, C1 of the chain of docs/design/catena-delle-scale.md; ADR-0386): the sheet
// (src/kernel/sheet.ts), the two layers as programs of the library with the kernel's guarantees (complexplan.ts), the proof (planproof.ts),
// and the criteria of the study (§ 8.1) made tests:
//
//   9. the minimums, for ever: on 24 seeds of every massing of the seed every dwelling has a kitchen, a bathroom and a bedroom, every unit
//      one door of its own, no bay without a way in;
//  10. the fallback: with no programs (none in the module, programs that leave bays undecided, that never end, that do not compile) the
//      kernel's rule lays the same massings out, plainer and never broken;
//  11. an entry the module gains later changes nothing of what was composed: the same plans, the same voxels.
//
// Since T724 the complexes are woven on their plans (tests/vesti-planimetria.test.ts): the last test of criterion 11 is on their voxels. Offline.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { buildComplex, complexModules, moduleFiles, type ComplexBuilding, type ComplexMassing, type ComplexModule, type MassingSpec, type QuarterSpec } from '../src/kernel/complex';
import { KIND_NEEDS, PLAN_USES, UNIT_KINDS, checkPlan, leastBays, mendWays, needsOf, planErrors, planLibrary, planOf, plansErrors, typologyPlanErrors, unitsErrors, type ComplexPlan, type PlanLibrary, type StoreyPlanSpec, type UnitTypeSpec } from '../src/kernel/complexplan';
import { withChoice } from '../src/kernel/massing';
import { PLAN_PROOF_SEEDS, complexPlan, planMeasureText, provePlan, type PlannedComplex } from '../src/kernel/planproof';
import { SHEET_LIMITS, drawOrder, hint, letterAt, newSheet, put, runSheet, sheetParts, sheetProgramErrors, shortOf, stepDown } from '../src/kernel/sheet';
import { Validator } from '../src/kernel/validator';
import { playerFiles } from '../src/session/files';

const modules = complexModules(bundledFiles);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;
const filesOf = (m: ComplexModule) => moduleFiles(bundledFiles, m.dir);
/** The quarters that draw a massing, as the world weaves it: a seed takes them in turn. */
const quartersOf = (m: ComplexModule, spec: MassingSpec): Array<string | undefined> => {
  const names = m.quarters.filter((q) => q.band === undefined && (q.massings[spec.name] ?? 0) > 0).map((q) => q.name);
  return names.length ? names : [undefined];
};
const DEAD = new Set(['bathroom', 'storeroom', 'fitting']);

/** What must hold of every plan, whoever laid it out: the kernel's guarantees, read on the plan itself. */
function unsound(got: PlannedComplex): string[] {
  const { plan, massing, buildings, check } = got;
  const out: string[] = [];
  const plane = plan.X * plan.Y;
  if (check.unreached || check.twoDoors || check.noDoor || check.short) out.push(`regola 10: ${JSON.stringify(check)}`);
  if (plan.problems.length) out.push(`problemi: ${plan.problems.join(' | ')}`);
  // Every room bay of every building is of a unit, and of a room of that unit.
  for (const b of buildings)
    for (const c of b.columns)
      for (let z = 0; z < plan.Z; z++) {
        const L = massing.letter(c.x, c.y, z);
        const i = c.x + c.y * plan.X + z * plane;
        if ((L === 'H' || L === 'B') !== plan.unitOf[i] >= 0) out.push(`il vano ${c.x},${c.y},${z} (${L}) ${plan.unitOf[i] >= 0 ? 'ha' : 'non ha'} un'unità`);
        if (plan.unitOf[i] >= 0 && plan.rooms[plan.roomOf[i]]?.unit !== plan.unitOf[i]) out.push(`il vano ${c.x},${c.y},${z} non è di una stanza della sua unità`);
      }
  plan.units.forEach((u, k) => {
    const uses = u.rooms.map((r) => plan.rooms[r].use);
    const at = `unità ${k} (${u.kind}, edificio ${u.building}, piano ${u.storey})`;
    if (u.rooms.reduce((n, r) => n + plan.rooms[r].bays.length, 0) !== u.bays.length) out.push(`${at}: le stanze non coprono i suoi vani`);
    for (const use of Object.keys(KIND_NEEDS[u.kind])) if (!uses.includes(use as (typeof uses)[number])) out.push(`${at}: senza ${use}`);
    if (u.kind === 'dwelling' && u.bays.length < 3) out.push(`${at}: un'abitazione di ${u.bays.length} vani`);
    if (u.kind === 'common') return;
    if (!u.bays.includes(u.entrance)) out.push(`${at}: senza il vano della porta`);
    // Nobody enters through a bathroom, a storeroom, the fitting rooms.
    else if (u.rooms.length > 1 && DEAD.has(plan.rooms[plan.roomOf[u.entrance]].use)) out.push(`${at}: si entra da ${plan.rooms[plan.roomOf[u.entrance]].use}`);
  });
  // One door a room at least (the tree of the doors), but the room of the unit's door.
  const doored = new Set<number>();
  for (const d of plan.doors) {
    const i = d.at[0] + d.at[1] * plan.X + d.at[2] * plane;
    const [nx, ny] = [d.at[0] + [1, 0, -1, 0][d.d], d.at[1] + [0, 1, 0, -1][d.d]];
    for (const j of [i, nx >= 0 && ny >= 0 && nx < plan.X && ny < plan.Y ? nx + ny * plan.X + d.at[2] * plane : -1]) if (j >= 0 && plan.roomOf[j] >= 0) doored.add(plan.roomOf[j]);
  }
  plan.rooms.forEach((r, k) => {
    if (!doored.has(k)) out.push(`la stanza ${k} (${r.use}) non ha una porta`);
  });
  return out;
}

/** A plan as plain data (its sides are a function, its tables typed arrays): what two plans are compared by. */
const plain = (p: ComplexPlan) => ({ units: p.units, rooms: p.rooms, doors: p.doors, terraces: p.terraces, unitOf: [...p.unitOf], roomOf: [...p.roomOf], problems: p.problems });

describe('il foglio (sheet.ts)', () => {
  it('prepara le lettere con l\'anello di contesto, e una cella oltre più celle tiene la lettera che conta di più', () => {
    const s = newSheet('UEOSXN', { x0: 3, y0: 5, x1: 4, y1: 5 });
    expect([s.X, s.Y, s.Z, s.x0, s.y0]).toEqual([4, 3, 1, 2, 4]);
    put(s, 3, 5, 0, 'E');
    put(s, 4, 5, 0, 'U');
    hint(s, 3, 6, 0, 'X', 'NSOX');
    hint(s, 3, 6, 0, 'O', 'NSOX');
    hint(s, 3, 6, 0, 'X', 'NSOX');
    expect(letterAt(s, 3, 6, 0)).toBe('O');
    // A cell of the box is never a cell of context.
    hint(s, 4, 5, 0, 'N', 'NSOX');
    expect(letterAt(s, 4, 5, 0)).toBe('U');
    expect(letterAt(s, 99, 99, 0)).toBe('.');
    expect(() => newSheet('U', { x0: 0, y0: 0, x1: SHEET_LIMITS.side, y1: 0 })).toThrow(/oltre i tetti/);
  });

  it('esegue un programma col seme entro i tetti, e dice perché non regge', () => {
    const make = () => {
      const s = newSheet('UE', { x0: 0, y0: 0, x1: 2, y1: 0 });
      put(s, 0, 0, 0, 'E');
      put(s, 1, 0, 0, 'U');
      put(s, 2, 0, 0, 'U');
      return s;
    };
    const a = make(), b = make();
    const xml = '<sequence values="AUEab" symmetry="(xy)"><one steps="1" in="U" out="a"/><all in="U" out="b"/><all in="E" out="b"/></sequence>';
    expect(runSheet(a, xml, 7)).toBeUndefined();
    expect(runSheet(b, xml, 7)).toBeUndefined();
    // The same seed, the same sheet; the letters the program added are read by name.
    expect([...a.cells]).toEqual([...b.cells]);
    expect([0, 1, 2].map((x) => letterAt(a, x, 0, 0)).sort()).toEqual(['a', 'b', 'b']);
    expect(runSheet(make(), '<markov values="AUEz"><all in="U" out="z"/><all in="z" out="U"/></markov>', 1)).toMatch(/non finisce/);
    expect(runSheet(make(), '<sequence values="AUE"><nonce/></sequence>', 1)).toMatch(/non gira/);
    expect(runSheet(make(), `<sequence values="AUE">${'<all in="U" out="U"/>'.repeat(400)}</sequence>`, 1)).toMatch(/al più/);
  });

  it('legge a parti di una lettera, conta i minimi, scende a scalini, sorteggia col sale', () => {
    const s = newSheet('ab', { x0: 0, y0: 0, x1: 2, y1: 1 });
    const cells = [];
    for (const [x, y, l] of [[0, 0, 'a'], [1, 0, 'a'], [2, 0, 'b'], [0, 1, 'b'], [1, 1, 'a'], [2, 1, 'b']] as const) {
      put(s, x, y, 0, l);
      cells.push({ i: x + y * 3, x, y, z: 0 });
    }
    expect(sheetParts(s, cells).map((p) => `${p.letter}:${p.cells.map((c) => c.i).sort((x, y) => x - y)}`)).toEqual(['a:0,1,4', 'b:2,5', 'b:3']);
    expect(shortOf({ kitchen: 1, bedroom: 2 }, { kitchen: 1, bathroom: 1, bedroom: 1 })).toEqual(['bathroom']);
    // The first entry that holds, at the try it holds at; the reasons of those before it.
    const tried: string[] = [];
    const got = stepDown(['x', 'y', 'z'], 2, (e, k) => (tried.push(`${e}${k}`), e === 'y' && k === 1 ? 42 : `no ${e}`));
    expect([got.got, got.entry, got.at, got.runs, got.why]).toEqual([42, 'y', 1, 4, ['no x']]);
    expect(tried).toEqual(['x0', 'x1', 'y0', 'y1']);
    expect(stepDown(['x'], 2, () => 'mai').got).toBeUndefined();
    // The draw: by weight in the order of the ids, whatever order they were given in; an entry without a weight is never drawn.
    const pool = [{ id: 'b', weight: 1 }, { id: 'a', weight: 3 }, { id: 'c', weight: 0 }];
    for (const h of [0, 2 ** 30, 2 ** 31, 2 ** 32 - 1]) expect(drawOrder(pool, h).map((e) => e.id)).toEqual(drawOrder([...pool].reverse(), h).map((e) => e.id));
    expect(drawOrder(pool, 0).map((e) => e.id)).toEqual(['a', 'b']);
    expect(drawOrder(pool, 2 ** 32 - 1).map((e) => e.id)).toEqual(['b', 'a']);
  });

  it('controlla un programma come testo: i valori, le lettere sue, la compilazione', () => {
    expect(sheetProgramErrors('<sequence values="AUEab"><all in="U" out="a"/></sequence>', ['a', 'b'], 'UE')).toEqual([]);
    expect(sheetProgramErrors(undefined, ['a'], 'UE')[0]).toMatch(/manca/);
    expect(sheetProgramErrors('<sequence values="AUEa"><all in="U" out="a"/></sequence>', ['a', 'b'], 'UE')[0]).toMatch(/non hanno la lettera "b"/);
    expect(sheetProgramErrors('<sequence values="AUE"><all in="U" out="E"/></sequence>', ['E'], 'UE')[0]).toMatch(/prepara il kernel/);
    expect(sheetProgramErrors('<sequence values="AUEa"><nonce/></sequence>', ['a'], 'UE')[0]).toMatch(/non si compila/);
  });
});

describe('il formato: i tipi di unità e i programmi dei piani (rule 2)', () => {
  it('i tre moduli del seme dicono i loro tipi di unità e i loro programmi, e reggono al validatore', () => {
    for (const m of modules) {
      const manifest = JSON.parse(bundledFiles[`${m.dir}manifest.json`]);
      expect(planErrors(manifest, filesOf(m), m.dir), m.setting).toEqual([]);
      expect(new Validator({ check: () => undefined } as never).parseManifest(`${m.dir}manifest.json`, bundledFiles[`${m.dir}manifest.json`]).errors, m.setting).toEqual([]);
      expect(m.units!.length, m.setting).toBeGreaterThanOrEqual(8);
      expect(m.plans!.length, m.setting).toBeGreaterThanOrEqual(4);
      // The seed's kinds of unit of every setting (the study, § 4.2): the flat, the whole house, the room to let, the shop, the garage, the hall, the gallery.
      for (const id of ['appartamento', 'casa', 'camera', 'bottega', 'rimessa', 'ripostiglio', 'androne', 'ballatoio']) expect(m.units!.map((u) => u.id), m.setting).toContain(id);
      expect(m.units!.find((u) => u.id === 'casa')!.whole).toBe(true);
      // Every typology of the land names the programs of its storeys, all of the module.
      const names = new Set(m.plans!.map((p) => p.name));
      for (const t of m.typologies.filter((x) => !x.id.startsWith('stazione-'))) {
        expect(t.plan, `${m.setting}/${t.id}`).toBeDefined();
        for (const n of Object.values(t.plan!).flat()) expect(names.has(n as string), `${m.setting}/${t.id}: ${String(n)}`).toBe(true);
      }
      expect(planLibrary(m, filesOf(m))!.plans.size).toBe(m.plans!.length);
    }
    // The author's of 6/12: a dwelling a kitchen, a bathroom and a bedroom, so three bays; rooms to let a room, the bathroom as it comes.
    expect(needsOf({ unit: 'dwelling' })).toEqual({ kitchen: 1, bathroom: 1, bedroom: 1 });
    expect(leastBays({ unit: 'dwelling' })).toBe(3);
    expect(needsOf({ unit: 'lodging' })).toEqual({ 'hotel-room': 1 });
    expect(needsOf(mod('neapolis').units!.find((u) => u.id === 'negozio-vestiti')!)).toEqual({ shop: 1, fitting: 1 });
    expect(UNIT_KINDS).toContain('garage');
    expect(PLAN_USES).toEqual(expect.arrayContaining(['hall', 'garage', 'fitting', 'vending']));
  });

  it('rifiuta ciò che non ha la forma', () => {
    const flat: UnitTypeSpec = { id: 'x', name: 'un alloggio', unit: 'dwelling', program: 'plans/x.xml', letters: { K: 'kitchen', W: 'bathroom', D: 'bedroom' } };
    expect(unitsErrors([flat])).toEqual([]);
    expect(unitsErrors([{ ...flat, letters: { K: 'kitchen', D: 'bedroom' } }])[0]).toMatch(/ha bathroom, ma nessuna sua lettera lo è/);
    expect(unitsErrors([{ ...flat, letters: { ...flat.letters, U: 'living' } }])[0]).toMatch(/non è una lettera sua/);
    expect(unitsErrors([{ ...flat, unit: 'palace' }])[0]).toMatch(/unit uno tra/);
    expect(unitsErrors([{ ...flat, program: 'massings/x.xml' }])[0]).toMatch(/plans\/<nome>\.xml/);
    expect(unitsErrors([{ ...flat, needs: { living: 1 } }])[0]).toMatch(/nessuna sua lettera è living/);
    expect(unitsErrors([{ ...flat, bays: { min: 5, max: 3 } }])[0]).toMatch(/min oltre max/);
    expect(unitsErrors([{ ...flat, unit: 'shop', letters: { P: 'shop' }, whole: true }])[0]).toMatch(/whole vale per un'abitazione/);
    expect(unitsErrors([flat, flat])[0]).toMatch(/id ripetuto/);
    const units = [{ id: 'x', unit: 'dwelling' as const }, { id: 'g', unit: 'garage' as const }];
    const plan: StoreyPlanSpec = { name: 'p', concept: 'un piano', program: 'plans/p.xml', letters: { a: 'x' } };
    expect(plansErrors([plan], units)).toEqual([]);
    expect(plansErrors([{ ...plan, letters: { a: 'y' } }], units)[0]).toMatch(/tipi di unità che il modulo non ha: y/);
    expect(plansErrors([{ ...plan, letters: { T: 'x' } }], units)[0]).toMatch(/non è una lettera sua/);
    expect(plansErrors([{ ...plan, letters: { a: { x: 1, g: 1 } } }], units)[0]).toMatch(/della stessa specie/);
    expect(plansErrors([{ ...plan, small: { x: 1 } }], units)[0]).toMatch(/mai un'abitazione sotto il suo minimo/);
    expect(plansErrors([{ ...plan, split: [9, 6] }], units)[0]).toMatch(/interi crescenti/);
    expect(typologyPlanErrors({ ground: 'p', upper: ['p', 'q'] })).toEqual([]);
    expect(typologyPlanErrors({ cellar: 'p' })[0]).toMatch(/non è un piano/);
    expect(typologyPlanErrors({ ground: 'Un Piano' })[0]).toMatch(/il nome di un programma di piano/);
    // The programs a typology names are the module's, and a program is there with the letters its entry says.
    const manifest = { massings: [], typologies: [{ id: 't', plan: { ground: 'q' } }], units: [flat], plans: [plan] };
    expect(planErrors(manifest)[0]).toMatch(/plan nomina programmi di piano che il modulo non ha: q/);
    expect(planErrors({ ...manifest, typologies: [] }, { 'plans/x.xml': '<sequence values="AUEOSXNKWD"><all in="U" out="K"/></sequence>' })[0]).toMatch(/programma di piano p: manca/);
    expect(planErrors({ units: [flat] })[0]).toMatch(/accanto a massings/);
    // A manifest with neither `units` nor `plans` holds as it is, whatever its typologies name: it is what a universe that rewrote its
    // manifest has until it takes the seed's (`upgradeFromSeed`, T724); the kernel lays its storeys out by the rule.
    const m = mod('aurora');
    const stripped = JSON.parse(bundledFiles[`${m.dir}manifest.json`]);
    delete stripped.units;
    delete stripped.plans;
    const validator = new Validator({ check: () => undefined } as never);
    expect(validator.parseManifest(`${m.dir}manifest.json`, JSON.stringify(stripped)).errors).toEqual([]);
    const read = complexModules({ ...bundledFiles, [`${m.dir}manifest.json`]: JSON.stringify(stripped) }).find((x) => x.setting === 'aurora')!;
    expect(read.units).toBeUndefined();
    expect(complexPlan(read, filesOf(m), 'lot', 2).plan.made.units.program).toBe(0);
    // What leaves the server toward a player (T724, rule 8f: named in src/session/files.ts): the typologies with their `plan`, the kinds of
    // unit, the programs of the storeys and their files, as the set and the massings do: a client weaves the complexes it draws on their
    // plans, as the server does; and the client's validator takes the three modules as they are.
    const shown = playerFiles(bundledFiles);
    for (const mm of modules) {
      const manifest = JSON.parse(shown[`${mm.dir}manifest.json`]);
      expect([manifest.units, manifest.plans], mm.setting).toEqual([JSON.parse(bundledFiles[`${mm.dir}manifest.json`]).units, JSON.parse(bundledFiles[`${mm.dir}manifest.json`]).plans]);
      expect(manifest.typologies.some((t: { plan?: unknown }) => t.plan !== undefined), mm.setting).toBe(true);
      expect(Object.keys(shown).filter((p) => p.startsWith(`${mm.dir}plans/`)).sort(), mm.setting).toEqual(Object.keys(bundledFiles).filter((p) => p.startsWith(`${mm.dir}plans/`)).sort());
      expect(validator.parseManifest(`${mm.dir}manifest.json`, shown[`${mm.dir}manifest.json`]).errors, mm.setting).toEqual([]);
    }
  });

  it('un modulo coi tipi di unità sbagliati tiene i suoi complessi, e li lascia alla regola del kernel', () => {
    const m = mod('aurora');
    const manifest = JSON.parse(bundledFiles[`${m.dir}manifest.json`]);
    manifest.units[0].letters = { K: 'kitchen' };
    const got = complexModules({ ...bundledFiles, [`${m.dir}manifest.json`]: JSON.stringify(manifest) }).find((x) => x.setting === 'aurora')!;
    expect(got).toBeDefined();
    expect(got.units).toBeUndefined();
    expect(planLibrary(got, filesOf(m))).toBeUndefined();
    const plan = complexPlan(got, filesOf(m), 'lot', 3);
    expect(unsound(plan)).toEqual([]);
    expect(plan.plan.made.units.program).toBe(0);
    // The same where the `plan` of a typology has not the shape: the validator says it, the module stays, its storeys go to the rule.
    const odd = JSON.parse(bundledFiles[`${m.dir}manifest.json`]);
    odd.typologies[0].plan = { cellar: 'casa' };
    expect(new Validator({ check: () => undefined } as never).parseManifest(`${m.dir}manifest.json`, JSON.stringify(odd)).errors.join(' | ')).toMatch(/cellar non è un piano/);
    const kept = complexModules({ ...bundledFiles, [`${m.dir}manifest.json`]: JSON.stringify(odd) }).find((x) => x.setting === 'aurora')!;
    expect(kept).toBeDefined();
    expect(kept.units).toBeUndefined();
    expect(unsound(complexPlan(kept, filesOf(m), 'lot', 3))).toEqual([]);
  });
});

describe('la massa riparata: nessun vano senza via (mendWays)', () => {
  /** A massing by its layers, the south at the bottom of every layer; the building of every column from its letter on the map. */
  const massingOf = (layers: string[][], map: string[]): { massing: ComplexMassing; buildings: ComplexBuilding[] } => {
    const Y = map.length, X = map[0].length, Z = layers.length;
    const row = (rows: string[], y: number) => rows[Y - 1 - y];
    const typology = mod('neapolis').typologies[1];
    const letter = (x: number, y: number, z: number) => (x < 0 || y < 0 || x >= X || y >= Y || z < 0 || z >= Z ? (z === 0 ? 'S' : 'A') : row(layers[z], y)[x] === '.' ? 'A' : row(layers[z], y)[x]);
    const building = (x: number, y: number) => (x < 0 || y < 0 || x >= X || y >= Y || row(map, y)[x] === '.' ? -1 : row(map, y)[x].charCodeAt(0) - 97);
    const buildings: ComplexBuilding[] = [];
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const b = building(x, y);
        if (b < 0) continue;
        buildings[b] ??= { index: b, typology, columns: [], storeys: 0, box: { x0: x, y0: y, x1: x, y1: y } };
        let top = 0;
        for (let z = 0; z < Z; z++) if ('PHBRFqQkKTVjJ'.includes(letter(x, y, z))) top = z;
        buildings[b].columns.push({ x, y, top });
        buildings[b].storeys = Math.max(buildings[b].storeys, top);
      }
    return { massing: { X, Y, Z, letter, building }, buildings };
  };

  it('un\'ala ai piani alti oltre le rampe della scala scende a tetto, col tetto che aveva', () => {
    // The landing `q`/`j` opens toward the west; the bay east of the flights has a door on the street on the ground, none above.
    const { massing, buildings } = massingOf([['SSSSSS', 'SHqQHS', 'SSSSSS'], ['......', '.BjJB.', '......'], ['......', '.RRRR.', '......']], ['......', '.aaaa.', '......']);
    const before = planOf(massing, buildings, 1);
    expect(checkPlan(before, massing).noDoor).toBe(1);
    expect(before.problems.join(' ')).toMatch(/vani che nessuno raggiunge \(4,1\)/);
    const mended = mendWays(massing, buildings);
    expect([mended.lowered, mended.moved, mended.problems]).toEqual([1, 0, []]);
    expect([mended.massing.letter(4, 1, 0), mended.massing.letter(4, 1, 1), mended.massing.letter(4, 1, 2)]).toEqual(['H', 'R', 'A']);
    expect(mended.buildings[0].columns.find((c) => c.x === 4)!.top).toBe(1);
    // The massing given is not changed; the rest of the building is as it was.
    expect(massing.letter(4, 1, 1)).toBe('B');
    expect(mended.massing.letter(1, 1, 1)).toBe('B');
    const after = planOf(mended.massing, mended.buildings, 1);
    expect(checkPlan(after, mended.massing)).toEqual({ unreached: 0, twoDoors: 0, noDoor: 0, short: 0 });
    expect(after.problems).toEqual([]);
    // What has a way in is the massing given, the same objects.
    const fine = massingOf([['SSSSS', 'SHqQS', 'SSSSS'], ['.....', '.BjJ.', '.....'], ['.....', '.FFF.', '.....']], ['.....', '.aaa.', '.....']);
    expect(mendWays(fine.massing, fine.buildings).massing).toBe(fine.massing);
  });

  it('un vano a terra chiuso fra altri edifici passa a quello che incontra di più; una stanza dietro il suo portico ha la porta lì', () => {
    const shut = massingOf([['SSSSS', 'SHHHS', 'SHHHS', 'SHHHS', 'SSSSS'], ['.....', '.FFF.', '.FFF.', '.FFF.', '.....']], ['.....', '.aab.', '.acb.', '.abb.', '.....']);
    const mended = mendWays(shut.massing, shut.buildings);
    expect([mended.lowered, mended.moved]).toEqual([0, 1]);
    expect([0, 1]).toContain(mended.massing.building(2, 2));
    expect(mended.buildings[2].columns).toEqual([]);
    expect(checkPlan(planOf(mended.massing, mended.buildings, 1), mended.massing)).toEqual({ unreached: 0, twoDoors: 0, noDoor: 0, short: 0 });
    // The portico of a building is open ground for its own rooms (never for another building's: between two buildings a wall).
    const portico = massingOf([['SSSSS', 'SHHHS', 'SHPHS', 'SSSSS'], ['.....', '.FFF.', '.FFF.', '.....']], ['.....', '.aba.', '.aba.', '.....']);
    const same = mendWays(portico.massing, portico.buildings);
    expect([same.lowered, same.moved]).toEqual([0, 0]);
    const plan = planOf(same.massing, same.buildings, 1);
    expect(checkPlan(plan, same.massing).noDoor).toBe(0);
    expect(plan.doors.some((d) => d.at.join(',') === '2,2,0' && d.d === 3)).toBe(true);
  });

  it('due scale e una sola via alla strada: l\'androne della seconda si unisce a quello della prima, con la regola e coi programmi', () => {
    // Building `a` shut in by `b` but for one bay on a street; its two stairs open only on their flanks, toward the same row of rooms.
    const two = massingOf(
      [
        ['HHHHHHH', 'HqQHQqH', 'HHHHHHH', 'HHHSHHH', 'SSSSSSS'],
        ['FFFFFFF', 'FjJBJjF', 'FBBBBBF', 'FFF.FFF', '.......'],
        ['.......', '.FFFFF.', '.FFFFF.', '.......', '.......'],
      ],
      ['bbbbbbb', 'baaaaab', 'baaaaab', 'bbb.bbb', '.......'],
    );
    const mended = mendWays(two.massing, two.buildings);
    expect([mended.lowered, mended.moved, mended.problems]).toEqual([0, 0, []]);
    const m = mod('neapolis');
    for (const lib of [undefined, planLibrary(m, filesOf(m))]) {
      const plan = planOf(mended.massing, mended.buildings, 1, lib);
      const at = lib ? 'coi programmi' : 'con la regola';
      expect(plan.problems, at).toEqual([]);
      expect(checkPlan(plan, mended.massing), at).toEqual({ unreached: 0, twoDoors: 0, noDoor: 0, short: 0 });
      // One hall for both stairs: the row of bays under them, its street door on the one bay that has a street.
      const halls = plan.units.filter((u) => u.kind === 'common' && u.storey === 0 && u.building === 0);
      expect(halls.map((u) => u.bays.length), at).toEqual([5]);
      expect(plan.doors.filter((d) => d.type === 'main').map((d) => d.at.join(',')), at).toEqual(['3,2,0']);
      expect(plan.doors.filter((d) => d.type === 'stair' && d.at[2] === 0).length, at).toBe(2);
      // The homes above are reached from both stairs, nobody through another's.
      expect(plan.units.filter((u) => u.kind === 'dwelling' && u.storey === 1).length, at).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('criterio 9: i minimi su 24 semi di ogni massa del seme', () => {
  const SEEDS = Array.from({ length: 24 }, (_v, i) => i + 1);
  for (const setting of ['aurora', 'neapolis', 'steampunk'])
    it(`${setting}: ogni abitazione ha cucina, bagno e camera, ogni unità una porta sua, nessun vano senza via; i programmi del seme reggono`, { timeout: 300_000 }, () => {
      const m = mod(setting);
      const files = filesOf(m);
      const t = { plans: 0, dwellings: 0, whole: 0, units: 0, byProgram: 0, storeys: 0, storeysByProgram: 0, lowered: 0, bays: 0, shopsFitting: 0, houses: 0 };
      const bad: string[] = [];
      for (const spec of m.massings.filter((x) => !x.body)) {
        const quarters = quartersOf(m, spec);
        for (const seed of SEEDS) {
          const got = complexPlan(m, files, spec.name, seed, { quarter: quarters[seed % quarters.length] });
          t.plans++;
          for (const e of unsound(got)) if (bad.length < 6) bad.push(`${spec.name} seme ${seed}: ${e}`);
          t.lowered += got.mended.lowered;
          t.storeys += got.plan.made.storeys.program + got.plan.made.storeys.rule;
          t.storeysByProgram += got.plan.made.storeys.program;
          const annexes = new Set(got.buildings.filter((b) => b.annex).map((b) => b.index));
          for (const u of got.plan.units) {
            const uses = u.rooms.map((r) => got.plan.rooms[r].use);
            t.bays += u.bays.length;
            if (!annexes.has(u.building)) (t.units++, u.type && t.byProgram++);
            if (uses.includes('fitting')) t.shopsFitting++;
            if (u.kind !== 'dwelling') continue;
            t.dwellings++;
            if (u.top > u.storey) t.houses++;
            if (uses.includes('kitchen') && uses.includes('bathroom') && uses.includes('bedroom')) t.whole++;
          }
        }
      }
      expect(bad).toEqual([]);
      expect(t.plans).toBe(SEEDS.length * m.massings.filter((x) => !x.body).length);
      expect(t.dwellings).toBeGreaterThan(200);
      // The author's minimum, on every dwelling of every seed.
      expect(t.whole).toBe(t.dwellings);
      // The programs of the seed carry the plans: the kernel's rule is the fallback, not the way (an annex of one bay is the rule's).
      expect(t.byProgram / t.units).toBeGreaterThan(0.99);
      expect(t.storeysByProgram / t.storeys).toBeGreaterThan(0.9);
      // What the mending of the massings lowered: a few bays beyond the flights of a stair, only in neapolis's insulae.
      expect(t.lowered / (t.bays + t.lowered)).toBeLessThan(0.02);
      if (setting !== 'neapolis') expect(t.lowered).toBe(0);
      // The whole houses of aurora and of the steampunk, the clothes shops of neapolis with their fitting rooms.
      if (setting === 'neapolis') expect(t.shopsFitting).toBeGreaterThan(20);
      else expect(t.houses).toBeGreaterThan(40);
    });

  it('le masse che il Concilio ha scritto per i quartieri della run 4: gli stessi minimi', { timeout: 120_000 }, () => {
    interface Fixture { setting: string; spec: MassingSpec; quarters: QuarterSpec[] }
    const fixtures = JSON.parse(readFileSync(new URL('./fixtures/masse-del-concilio/masse.json', import.meta.url), 'utf8')) as Record<string, Fixture>;
    for (const [name, f] of Object.entries(fixtures)) {
      const base = mod(f.setting);
      const m: ComplexModule = { ...base, massings: [...base.massings.filter((x) => x.name !== f.spec.name), f.spec], quarters: [...base.quarters, ...f.quarters] };
      const xml = readFileSync(new URL(`./fixtures/masse-del-concilio/${name}.xml`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
      const weights = Object.fromEntries(base.typologies.map((t) => [t.id, 1]));
      const files = { ...filesOf(base), [base.dir + f.spec.program]: withChoice(xml, base.typologies, f.quarters[0]?.typologies ?? weights) };
      let dwellings = 0;
      for (let seed = 1; seed <= 8; seed++) {
        const got = complexPlan(m, files, f.spec.name, seed, { quarter: f.quarters[0]?.name });
        expect(unsound(got), `${name} seme ${seed}`).toEqual([]);
        dwellings += got.plan.units.filter((u) => u.kind === 'dwelling').length;
      }
      expect(dwellings, name).toBeGreaterThan(0);
    }
  });
});

describe('criterio 10: il ripiego, un mondo senza programmi è più spoglio, mai rotto', () => {
  const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
  const everyPlan = (lib: (m: ComplexModule) => PlanLibrary | null, seeds = SEEDS) => {
    const t = { plans: 0, dwellings: 0, whole: 0, byProgram: 0, byRule: 0, why: {} as Record<string, number>, bad: [] as string[] };
    for (const m of modules)
      for (const spec of m.massings.filter((x) => !x.body)) {
        const quarters = quartersOf(m, spec);
        for (const seed of seeds) {
          const got = complexPlan(m, filesOf(m), spec.name, seed, { quarter: quarters[seed % quarters.length], lib: lib(m) });
          t.plans++;
          for (const e of unsound(got)) if (t.bad.length < 6) t.bad.push(`${m.setting}/${spec.name} seme ${seed}: ${e}`);
          t.byProgram += got.plan.made.units.program;
          t.byRule += got.plan.made.units.rule;
          for (const [w, n] of Object.entries(got.plan.made.why)) t.why[w] = (t.why[w] ?? 0) + n;
          for (const u of got.plan.units) {
            if (u.kind !== 'dwelling') continue;
            t.dwellings++;
            const uses = u.rooms.map((r) => got.plan.rooms[r].use);
            if (uses.includes('kitchen') && uses.includes('bathroom') && uses.includes('bedroom')) t.whole++;
          }
        }
      }
    return t;
  };

  it('senza voci: la regola del kernel dispone le stesse masse, coi minimi', { timeout: 300_000 }, () => {
    const t = everyPlan(() => null);
    expect(t.bad).toEqual([]);
    expect(t.byProgram).toBe(0);
    expect(t.byRule).toBeGreaterThan(500);
    expect(t.dwellings).toBeGreaterThan(300);
    expect(t.whole).toBe(t.dwellings);
    expect(t.why).toEqual({});
  });

  it('coi programmi che non reggono (caselle indecise, mai finiti, non compilati): la regola, e il motivo', { timeout: 300_000 }, () => {
    /** The library of a module with every program replaced. */
    const broken = (xml: (sheet: string) => string) => (m: ComplexModule): PlanLibrary => {
      const lib = planLibrary(m, filesOf(m))!;
      const units = new Map([...lib.units].map(([id, u]) => [id, { ...u, xml: xml('UEOSXN') }]));
      const plans = new Map([...lib.plans].map(([name, p]) => [name, { ...p, xml: xml('UeTSOX'), pools: Object.fromEntries(Object.entries(p.pools).map(([l, pool]) => [l, pool.map((e) => ({ ...e, type: units.get(e.id)! }))])), smalls: p.smalls.map((e) => ({ ...e, type: units.get(e.id)! })) }]));
      return { units, plans };
    };
    // A program that decides nothing leaves every bay as the kernel prepared it.
    const idle = everyPlan(broken((sheet) => `<sequence values="A${sheet}z"><one steps="1" in="z" out="z"/></sequence>`), [1, 2, 3]);
    expect(idle.bad).toEqual([]);
    expect(idle.byProgram).toBe(0);
    expect(idle.whole).toBe(idle.dwellings);
    expect(Object.keys(idle.why).join(' ')).toMatch(/una casella resta "U"/);
    // A program that never ends is cut at its steps; one that does not compile never runs.
    const endless = everyPlan(broken((sheet) => `<markov values="A${sheet}z"><all in="U" out="z"/><all in="z" out="U"/></markov>`), [1]);
    expect(endless.bad).toEqual([]);
    expect(endless.byProgram).toBe(0);
    expect(Object.keys(endless.why).join(' ')).toMatch(/il programma non finisce/);
    const garbage = everyPlan(broken(() => '<sequence values="AU"><nonce/>'), [1]);
    expect(garbage.bad).toEqual([]);
    expect(garbage.byProgram).toBe(0);
    expect(Object.keys(garbage.why).join(' ')).toMatch(/il programma non gira/);
  });

  it('un tipo di unità che non fa il bagno lascia le abitazioni alla regola: mai un\'abitazione senza bagno', { timeout: 120_000 }, () => {
    const m = mod('neapolis');
    const lib = planLibrary(m, filesOf(m))!;
    // The flat without its bathroom: the kitchen at the door, the rest bedrooms.
    const flat = { ...lib.units.get('appartamento')!, xml: '<sequence values="AUEOSXNKDW" symmetry="(xy)"><all in="E" out="K"/><all in="U" out="D"/></sequence>' };
    const units = new Map(lib.units).set('appartamento', flat);
    const plans = new Map([...lib.plans].map(([name, p]) => [name, { ...p, pools: Object.fromEntries(Object.entries(p.pools).map(([l, pool]) => [l, pool.map((e) => ({ ...e, type: units.get(e.id)! }))])) }]));
    let dwellings = 0;
    for (const seed of [1, 2, 3, 4]) {
      const got = complexPlan(m, filesOf(m), 'lot', seed, { quarter: 'centro', lib: { units, plans } });
      expect(unsound(got)).toEqual([]);
      for (const u of got.plan.units.filter((x) => x.kind === 'dwelling')) {
        dwellings++;
        // Asked of the kind of unit, laid out by the rule: with its bathroom.
        expect(u.asked).toEqual(['appartamento']);
        expect(u.type).toBeUndefined();
        expect(u.rooms.map((r) => got.plan.rooms[r].use)).toContain('bathroom');
      }
      expect(Object.keys(got.plan.made.why).join(' ')).toMatch(/appartamento: manca bathroom/);
    }
    expect(dwellings).toBeGreaterThan(8);
  });
});

describe('criterio 11: una voce nuova non cambia il composto', () => {
  /** The files of a universe whose module of a setting gained a kind of unit and a program of a storey no typology names. */
  const grown = (setting: string) => {
    const m = mod(setting);
    const manifest = JSON.parse(bundledFiles[`${m.dir}manifest.json`]);
    manifest.units.push({ id: 'monolocale', name: 'un monolocale', unit: 'dwelling', program: 'plans/monolocale.xml', letters: { K: 'kitchen', W: 'bathroom', D: 'bedroom' }, needs: { kitchen: 1, bathroom: 1, bedroom: 1 }, bays: { min: 3, max: 3 } });
    manifest.plans.push({ name: 'piano-monolocali', concept: 'un piano di monolocali', program: 'plans/piano-monolocali.xml', letters: { a: 'monolocale', b: 'monolocale', x: 'monolocale' }, split: [3, 6] });
    // The weights of what is drawn stand in who names it: an entry of the same kind as others, with a weight, is still no one's.
    manifest.units.push({ ...manifest.units.find((u: UnitTypeSpec) => u.id === 'bottega'), id: 'bottega-nuova', name: 'una bottega nuova' });
    return {
      ...bundledFiles,
      [`${m.dir}manifest.json`]: JSON.stringify(manifest, null, 2) + '\n',
      [`${m.dir}plans/monolocale.xml`]: '<sequence values="AUEOSXNKWD" symmetry="(xy)"><all in="E" out="K"/><one steps="1" in="U" out="W"/><all in="U" out="D"/></sequence>',
      [`${m.dir}plans/piano-monolocali.xml`]: '<sequence values="AUeTSOXabx" symmetry="(xy)"><one steps="1" in="e" out="a"/><one steps="1" in="e" out="b"/><all in="e" out="U"/><all><rule in="aU" out="aa"/><rule in="bU" out="bb"/></all><all in="U" out="x"/></sequence>',
    };
  };

  it('le stesse planimetrie, con un tipo di unità e un programma di piano in più nel modulo', { timeout: 300_000 }, () => {
    for (const setting of ['aurora', 'neapolis', 'steampunk']) {
      const before = mod(setting);
      const files = grown(setting);
      const after = complexModules(files).find((x) => x.setting === setting)!;
      // The entries came in and hold; the form of every complex of the module has another key (the print of its files), not another shape.
      expect(after.units!.length).toBe(before.units!.length + 2);
      expect(after.plans!.length).toBe(before.plans!.length + 1);
      expect(planErrors(JSON.parse(files[`${after.dir}manifest.json`]), moduleFiles(files, after.dir), after.dir)).toEqual([]);
      for (const spec of before.massings.filter((x) => !x.body)) {
        const quarters = quartersOf(before, spec);
        for (const seed of [1, 2, 3, 4, 5, 6]) {
          const o = { quarter: quarters[seed % quarters.length] };
          expect(plain(complexPlan(after, moduleFiles(files, after.dir), spec.name, seed, o).plan), `${setting}/${spec.name} seme ${seed}`).toEqual(plain(complexPlan(before, filesOf(before), spec.name, seed, o).plan));
        }
      }
    }
  });

  it('la voce nuova vale per chi la nomina: una tipologia che dice il suo piano ha i suoi monolocali', { timeout: 60_000 }, () => {
    const files = grown('neapolis');
    const after = complexModules(files).find((x) => x.setting === 'neapolis')!;
    const named: ComplexModule = { ...after, typologies: after.typologies.map((t) => ({ ...t, plan: { ...t.plan, upper: 'piano-monolocali' } })) };
    const got = complexPlan(named, moduleFiles(files, after.dir), 'tower', 1);
    expect(unsound(got)).toEqual([]);
    expect(got.plan.units.filter((u) => u.type === 'monolocale').length).toBeGreaterThan(5);
    expect(got.plan.units.some((u) => u.plan === 'piano-monolocali')).toBe(true);
  });

  it('gli stessi voxel: un complesso tessuto è quello di prima col modulo cresciuto; senza le planimetrie lo dispone la regola del kernel', { timeout: 300_000 }, () => {
    const m = mod('aurora');
    const base = buildComplex(m, filesOf(m), 'lot', 5, { quarter: 'borgo' });
    const files = grown('aurora');
    const more = complexModules(files).find((x) => x.setting === 'aurora')!;
    const again = buildComplex(more, moduleFiles(files, more.dir), 'lot', 5, { quarter: 'borgo' });
    // Since T724 the complex is woven on its plan: the module of before the plans (no `units`, no `plans`, no `plan` in its typologies) is laid
    // out by the kernel's rule alone, plainer and never broken (criterion 10 on the voxels).
    const manifest = JSON.parse(bundledFiles[`${m.dir}manifest.json`]);
    delete manifest.units;
    delete manifest.plans;
    for (const t of manifest.typologies) delete t.plan;
    const bare = Object.fromEntries(Object.entries({ ...bundledFiles, [`${m.dir}manifest.json`]: JSON.stringify(manifest, null, 2) + '\n' }).filter(([p]) => !p.startsWith(`${m.dir}plans/`)));
    const old = complexModules(bare).find((x) => x.setting === 'aurora')!;
    expect(old.units).toBeUndefined();
    const before = buildComplex(old, moduleFiles(bare, old.dir), 'lot', 5, { quarter: 'borgo' });
    expect(again.info.seed).toBe(base.info.seed);
    expect([again.grid.X, again.grid.Y, again.grid.Z]).toEqual([base.grid.X, base.grid.Y, base.grid.Z]);
    expect(Buffer.from(again.grid.cells).equals(Buffer.from(base.grid.cells))).toBe(true);
    expect(again.info.record).toEqual(base.info.record);
    expect(again.info.plan).toEqual(base.info.plan);
    expect(base.info.plan!.made.units.program).toBeGreaterThan(0);
    // The rule alone: every storey and every unit its own, the same massing, the proof of every storey clean.
    expect(before.info.seed).toBe(base.info.seed);
    expect(before.info.plan!.made).toEqual({ storeys: { program: 0, rule: before.info.plan!.made.storeys.rule }, units: { program: 0, rule: before.info.plan!.units.length } });
    expect(before.info.buildings).toEqual(base.info.buildings);
    expect([before.info.proof.groundOut, before.info.proof.storeysOut, before.info.proof.onlyGraph]).toEqual([[], [], []]);
    for (const u of before.info.plan!.units.filter((x) => x.kind === 'dwelling')) expect(u.rooms.map((k) => before.info.plan!.rooms[k].use)).toEqual(expect.arrayContaining(['kitchen', 'bathroom', 'bedroom']));
  });
});

describe('la prova di una voce (provePlan, rule 2)', () => {
  it('le voci del seme reggono sui fogli delle masse del loro modulo e sulle forme di prova', { timeout: 600_000 }, () => {
    expect(PLAN_PROOF_SEEDS.length).toBe(6);
    for (const m of modules) {
      const files = filesOf(m);
      for (const unit of m.units!) {
        const proof = provePlan(m, files, { unit }, files[m.dir + unit.program], { seeds: [1, 2] });
        expect(proof.errors, `${m.setting}/${unit.id}: ${planMeasureText(proof.measure)}`).toEqual([]);
        expect(proof.measure.asked + (proof.measure.probed ?? 0), `${m.setting}/${unit.id}`).toBeGreaterThan(0);
      }
      for (const plan of m.plans!) {
        // On the levels its typologies name it for (the top storey is the upper's where a typology says none).
        const levels = new Set<'ground' | 'upper' | 'top'>();
        for (const t of m.typologies)
          for (const l of ['ground', 'upper', 'top'] as const) {
            if (![t.plan?.[l]].flat().includes(plan.name)) continue;
            levels.add(l);
            if (l === 'upper' && t.plan?.top === undefined) levels.add('top');
          }
        // No typology of the seed names those the great works of the Council lay their rooms with (T846): proved with the works (grandi-opere.test.ts).
        if (!levels.size) {
          expect(['stanze', 'recinto'], `${m.setting}/${plan.name}`).toContain(plan.name);
          continue;
        }
        const proof = provePlan(m, files, { plan }, files[m.dir + plan.program], { seeds: [1, 2], levels: [...levels] });
        expect(proof.errors, `${m.setting}/${plan.name}: ${planMeasureText(proof.measure)}`).toEqual([]);
        expect(proof.measure.asked, `${m.setting}/${plan.name}`).toBeGreaterThan(0);
      }
    }
  });

  it('una voce che non regge torna a chi l\'ha scritta col motivo e le misure', { timeout: 120_000 }, () => {
    const m = mod('neapolis');
    const files = filesOf(m);
    // A flat with no bathroom in its program.
    const flat: UnitTypeSpec = { id: 'alloggio', name: 'un alloggio', unit: 'dwelling', program: 'plans/alloggio.xml', letters: { K: 'kitchen', W: 'bathroom', D: 'bedroom' }, bays: { min: 3 } };
    const noBath = provePlan(m, files, { unit: flat }, '<sequence values="AUEOSXNKWD" symmetry="(xy)"><all in="E" out="K"/><all in="U" out="D"/></sequence>', { seeds: [1] });
    expect(noBath.errors.join(' | ')).toMatch(/regge su 0 fogli su \d+.*manca bathroom/);
    expect(noBath.measure.asked).toBeGreaterThan(10);
    expect(noBath.measure.held).toBe(0);
    // The same with its bathroom at the far end holds.
    const withBath = provePlan(m, files, { unit: flat }, '<sequence values="AUEOSXNKWDV" symmetry="(xy)"><union symbol="~" values="AOSXN"/><union symbol="?" values="UEKWDV"/><one steps="1" in="*~*/~U?/*~*" out="***/*W*/***"/><one steps="1" in="UU/U?" out="W*/**"/><one steps="1" in="U" out="V"/><all in="E" out="K"/><all in="U" out="D"/><all in="V" out="D"/></sequence>', { seeds: [1] });
    expect(withBath.errors.filter((e) => !/regge su/.test(e) && !/seme \d+/.test(e))).toEqual([]);
    expect(withBath.measure.held).toBeGreaterThan(noBath.measure.held);
    // A program of a storey that leaves the bays as it found them; one whose shape does not hold; one that does not compile.
    const storey: StoreyPlanSpec = { name: 'piano-vuoto', concept: 'un piano vuoto', program: 'plans/piano-vuoto.xml', letters: { a: 'appartamento' } };
    const idle = provePlan(m, files, { plan: storey }, '<sequence values="AUeTSOXa"><one steps="1" in="a" out="a"/></sequence>', { seeds: [1], levels: ['upper'] });
    expect(idle.errors.join(' | ')).toMatch(/regge su 0 fogli su \d+.*una casella resta/);
    expect(provePlan(m, files, { plan: { ...storey, letters: { a: 'palazzo' } } }, '<sequence values="AUeTSOXa"><all in="U" out="a"/></sequence>').errors[0]).toMatch(/tipi di unità che il modulo non ha: palazzo/);
    expect(provePlan(m, files, { plan: storey }, '<sequence values="AUeTSOXa"><nonce/></sequence>').errors[0]).toMatch(/non si compila/);
    expect(provePlan(m, files, { plan: storey }, '<sequence values="AUeTSOX"><all in="U" out="e"/></sequence>').errors[0]).toMatch(/non hanno la lettera "a"/);
    // A program written is not rewritten: an entry that names a file the module has brings the same program, or a file of its own.
    expect(provePlan(m, files, { plan: { ...storey, program: 'plans/piano-terra.xml' } }, '<sequence values="AUeTSOXa"><all in="U" out="a"/></sequence>').errors[0]).toMatch(/c'è già ed è un altro programma/);
  });
});
