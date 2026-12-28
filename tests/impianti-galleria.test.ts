// T742 (the precincts of docs/design/catena-delle-scale.md § 4.7): neapolis's shopping centre, the massing `galleria` of the seed's module
// on the lot of a block, its typology `centro-commerciale` kept by id (`MassingSpec.typology`), the plan of its storeys (`terra-galleria`,
// `piano-galleria`: the covered gallery from end to end, the shops along it, the food court, the toilets) whose shops open on the gallery
// (`UnitTypeSpec.opens`). Woven at seeds the world may ask, proved by the kernel's walk on the final voxels, and walked by a person of the
// world (`PERSON_R`) from the street outside into the gallery and through the doors of its shops. Offline.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { BAY, BRICK_VPT } from '../src/kernel/bricks';
import { buildComplex, complexErrors, complexModules, massingFor, massingsErrors, moduleFiles, runMassing, type ComplexResult, type PlanInfo } from '../src/kernel/complex';
import { planLibrary, unitsErrors, type ComplexPlan } from '../src/kernel/complexplan';
import { groundOfForm, PERSON_R, walkIn } from '../src/kernel/forms';
import { complexPlan } from '../src/kernel/planproof';

const mod = complexModules(bundledFiles).find((m) => m.setting === 'neapolis')!;
const files = moduleFiles(bundledFiles, mod.dir);
const spec = mod.massings.find((m) => m.name === 'galleria')!;
const xml = files[mod.dir + spec.program];
const manifest = JSON.parse(bundledFiles[`${mod.dir}manifest.json`]);

/** The kinds of unit of a gallery's shops (tools/bricks/plans.ts, `MALL`). */
const SHOPS = new Set(['negozio-galleria', 'negozio-vestiti-galleria']);
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
const key = (b: readonly number[]) => b.join(',');
const beyond = (d: { at: readonly number[]; d: number }) => [d.at[0] + DX[d.d], d.at[1] + DY[d.d], d.at[2]];

/** Every door of a plan as plain data with the units on its two sides (-1 none: the open ground, the stair). */
function doorsOf(units: ReadonlyArray<{ bays: ReadonlyArray<readonly number[]> }>, doors: ReadonlyArray<{ at: readonly number[]; d: number; type: string }>) {
  const unitAt = new Map<string, number>();
  units.forEach((u, k) => u.bays.forEach((b) => unitAt.set(key(b), k)));
  return doors.map((d) => ({ ...d, a: unitAt.get(key(d.at)) ?? -1, b: unitAt.get(key(beyond(d))) ?? -1 }));
}

/** A `ComplexPlan` as `PlanInfo`'s bays (the doors and the units, what `doorsOf` reads). */
const asInfo = (p: ComplexPlan) => {
  const pos = (i: number) => [i % p.X, Math.floor(i / p.X) % p.Y, Math.floor(i / (p.X * p.Y))];
  return { units: p.units.map((u) => ({ ...u, bays: u.bays.map(pos) })), doors: p.doors };
};

describe('la massa e la tipologia del centro commerciale (T742)', () => {
  it('una massa di un blocco che il mondo non tira mai da sé, a sé, con la sua tipologia per id; la tipologia veste solo lei', () => {
    expect(spec).toMatchObject({ ground: 'block', weight: 0, landmark: true, typology: 'centro-commerciale' });
    expect(spec.under).toBeUndefined();
    // Never drawn for a place by the module's weights (the precinct asks it).
    for (let pick = 0; pick < 1_000_000; pick += 9_973) expect(massingFor(mod, 'block', pick)?.name).not.toBe('galleria');
    const t = mod.typologies.find((x) => x.id === 'centro-commerciale')!;
    expect(t).toMatchObject({ use: 'shop', ground: 'shops', window: 'glazing', signs: true, massings: ['galleria'], plan: { ground: 'terra-galleria', upper: 'piano-galleria' } });
    // Last of the module's list: no program of before moves its indices.
    expect(mod.typologies[mod.typologies.length - 1].id).toBe('centro-commerciale');
    for (const seed of [1, 2, 3, 4]) {
      const r = runMassing(mod, spec, xml, seed);
      expect(r.buildings.map((b) => b.typology.id), `seme ${seed}`).toEqual(['centro-commerciale']);
      expect(r.buildings[0].columns.length).toBe(77);
    }
  });

  it('la tipologia della massa per id (aggiunta A): un universo con un altro elenco, un quartiere, un elenco più corto', () => {
    const reversed = { ...mod, typologies: [...mod.typologies].reverse() };
    const bare = { ...spec, typology: undefined };
    // The program's choice says the index of the seed's list: in another list it is another typology, without the massing's own.
    expect(runMassing(reversed, bare, xml, 1).buildings[0].typology.id).not.toBe('centro-commerciale');
    expect(runMassing(reversed, spec, xml, 1).buildings[0].typology.id).toBe('centro-commerciale');
    // A list shorter than the index: without it no building is read at all, with it the building stands.
    const short = { ...mod, typologies: mod.typologies.filter((x) => !x.id.startsWith('stazione-')) };
    expect(runMassing(short, bare, xml, 1).buildings).toEqual([]);
    expect(runMassing(short, spec, xml, 1).buildings.map((b) => b.typology.id)).toEqual(['centro-commerciale']);
    // No quarter draws another.
    expect(runMassing(mod, spec, xml, 1, 10_000, { typologies: { 'palazzina-ocra': 1, popolare: 1 } }).buildings.map((b) => b.typology.id)).toEqual(['centro-commerciale']);
    // The validator: a simple name, of the module's typologies.
    expect(complexErrors(manifest)).toEqual([]);
    const other = (typology: unknown) => ({ ...manifest, massings: manifest.massings.map((m: { name: string }) => (m.name === 'galleria' ? { ...m, typology } : m)) });
    expect(complexErrors(other('nessuna')).join()).toMatch(/massa galleria: typology nessuna, una tipologia che il modulo non ha/);
    expect(massingsErrors(other('Non Valida!').massings).join()).toMatch(/massa galleria: typology/);
  });
});

describe('le botteghe che aprono sulla galleria (aggiunta B)', () => {
  it('il validatore: opens "common" o "stair", mai su una parte comune né su una rimessa', () => {
    const shop = mod.units!.find((u) => u.id === 'negozio-galleria')!;
    expect(unitsErrors([shop])).toEqual([]);
    expect(unitsErrors([{ ...shop, opens: 'street' as never }]).join()).toMatch(/opens, "common" .* o "stair"/);
    expect(unitsErrors([{ ...mod.units!.find((u) => u.id === 'galleria')!, opens: 'common' }]).join()).toMatch(/mai una parte comune né una rimessa/);
    expect(unitsErrors([{ ...mod.units!.find((u) => u.id === 'rimessa')!, opens: 'common' }]).join()).toMatch(/mai una parte comune né una rimessa/);
    // Only the gallery's kinds say it.
    expect(mod.units!.filter((u) => u.opens).map((u) => u.id).sort()).toEqual(['bagni', 'negozio-galleria', 'negozio-vestiti-galleria', 'sala-ristoro']);
  });

  it('un negozio della galleria ha la porta sulla galleria anche dove tocca la strada; senza opens la avrebbe sulla strada', () => {
    const units = (lib: ReturnType<typeof planLibrary>, seed: number) => {
      const got = complexPlan(mod, files, 'galleria', seed, { lib: lib ?? null });
      const info = asInfo(got.plan);
      const gallery = new Set(info.units.flatMap((u, k) => (u.type === 'galleria' && u.storey === 0 ? [k] : [])));
      const doors = doorsOf(info.units, info.doors);
      const shops = info.units.flatMap((u, k) => (u.type && SHOPS.has(u.type) && u.storey === 0 ? [k] : []));
      const doorOf = (k: number) => doors.find((d) => d.type === 'shop' && (d.a === k) !== (d.b === k));
      return { onGallery: shops.filter((k) => { const d = doorOf(k)!; return gallery.has(d.a === k ? d.b : d.a); }).length, onStreet: shops.filter((k) => { const d = doorOf(k)!; return (d.a === k ? d.b : d.a) < 0; }).length, shops: shops.length, check: got.check };
    };
    const seed = planLibrary(mod, files)!;
    const without = planLibrary({ ...mod, units: mod.units!.map((u) => ({ ...u, opens: undefined })) }, files)!;
    let street = 0;
    for (const s of [1, 2, 3]) {
      const a = units(seed, s);
      expect(a.check, `seme ${s}`).toEqual({ unreached: 0, twoDoors: 0, noDoor: 0, short: 0 });
      expect([a.onGallery, a.onStreet], `seme ${s}`).toEqual([a.shops, 0]);
      const b = units(without, s);
      expect(b.check, `seme ${s}`).toEqual({ unreached: 0, twoDoors: 0, noDoor: 0, short: 0 });
      street += b.onStreet;
    }
    expect(street).toBeGreaterThan(5);
  });
});

/** What a person of the world reaches of a woven shopping centre from the street outside: the bays its feet stand in, the doors it crosses. */
function walkOf(r: ComplexResult) {
  const g = { X: r.grid.X, Y: r.grid.Y, Z: r.grid.Z, cells: r.grid.cells, alphabet: r.grid.alphabet };
  const base = r.info.under?.base ?? 0;
  const storey = r.info.storey;
  // The walk the proof of a complex makes on the final voxels, with the body of a person of the world.
  const walked = walkIn(g, r.palette, BRICK_VPT, base, [], 1, { jumps: false, radius: PERSON_R, ground: groundOfForm(g, r.palette, BRICK_VPT, base) });
  const feet = new Set<string>();
  for (const c of walked.celle) feet.add(`${Math.floor(c.x / BAY)},${Math.floor(c.y / BAY)},${Math.max(0, Math.floor((c.z - base) / storey))}`);
  /** A body stands on the line between the two bays of a door, inside the bay's span: in the opening, where no wall is. */
  const crosses = (d: { at: readonly number[]; d: number }) =>
    walked.celle.some((c) => {
      if (Math.max(0, Math.floor((c.z - base) / storey)) !== d.at[2]) return false;
      const [u, v, line, lo] = d.d % 2 === 0 ? [c.x, c.y, (d.at[0] + (d.d === 0 ? 1 : 0)) * BAY, d.at[1] * BAY] : [c.y, c.x, (d.at[1] + (d.d === 1 ? 1 : 0)) * BAY, d.at[0] * BAY];
      return Math.abs(u - line) <= 1 && v >= lo && v < lo + BAY;
    });
  return { stands: (b: readonly number[]) => feet.has(key(b)), crosses };
}

describe('il centro commerciale tessuto e camminato (T742)', () => {
  // Seeds the world may ask (`complexSeed` draws one of 2²⁴): the first, and two of a place.
  for (const seed of [1, 4_861_207, 13_002_419])
    it(`al seme ${seed}: la galleria dalla strada alla scala, i negozi sulla galleria, la sala ristoro, i bagni; la persona entra in tre negozi`, { timeout: 60_000 }, () => {
      const r = buildComplex(mod, files, 'galleria', seed);
      // The seed asked, its proof clean: every room of every storey walked, every open bay of the ground reached by a person.
      expect(r.info.problems).toBeUndefined();
      expect(r.info.seed).toBe(seed);
      const p = r.info.proof;
      expect([p.onlyGraph, p.groundOut, p.storeysOut, p.openOut]).toEqual([[], [], [], []]);
      expect(r.info.buildings.map((b) => b.typology)).toEqual(['centro-commerciale']);
      const plan = r.info.plan as PlanInfo;
      expect(plan.made.units.rule).toBe(0);
      expect(plan.problems).toBeUndefined();
      const doors = doorsOf(plan.units, plan.doors);
      const walk = walkOf(r);
      // One gallery a storey, from end to end of the building: on the ground its street door and the stair's door.
      const galleries = plan.units.flatMap((u, k) => (u.type === 'galleria' ? [k] : []));
      expect(galleries.map((k) => plan.units[k].storey).sort()).toEqual([0, 1]);
      const ground = galleries.find((k) => plan.units[k].storey === 0)!;
      expect(plan.units[ground]).toMatchObject({ kind: 'common', bays: expect.any(Array) });
      expect(plan.units[ground].bays.length).toBe(11);
      expect(plan.units[ground].rooms.map((k) => plan.rooms[k].use)).toEqual(['hall']);
      const main = doors.filter((d) => d.type === 'main' && (d.a === ground || d.b === ground));
      expect(main.length).toBe(1);
      expect(main[0].a === ground ? main[0].b : main[0].a).toBe(-1);
      expect(doors.some((d) => d.type === 'stair' && d.at[2] === 0 && (d.a === ground || d.b === ground))).toBe(true);
      // The person comes from the street through its door into the gallery.
      expect(walk.crosses(main[0])).toBe(true);
      expect(plan.units[ground].bays.every((b) => walk.stands(b))).toBe(true);
      // The shops of the ground: every one its door on the gallery, four at least.
      const onGallery = (k: number) => doors.find((d) => d.type === 'shop' && ((d.a === k && d.b === ground) || (d.b === k && d.a === ground)));
      const shops = plan.units.flatMap((u, k) => (u.type && SHOPS.has(u.type) && u.storey === 0 ? [k] : []));
      expect(shops.length).toBeGreaterThanOrEqual(4);
      for (const k of shops) expect(onGallery(k), `negozio ${k}`).toBeDefined();
      // The food court with its kitchen, the toilets entered from their entrance, both from the gallery.
      const court = plan.units.findIndex((u) => u.type === 'sala-ristoro');
      expect(court).toBeGreaterThanOrEqual(0);
      expect(plan.units[court]).toMatchObject({ kind: 'hall', storey: 0 });
      expect(plan.units[court].rooms.map((k) => plan.rooms[k].use)).toEqual(expect.arrayContaining(['dining-hall', 'kitchen']));
      expect(onGallery(court)).toBeDefined();
      const toilets = plan.units.findIndex((u) => u.type === 'bagni');
      expect(toilets).toBeGreaterThanOrEqual(0);
      const uses = plan.units[toilets].rooms.map((k) => plan.rooms[k].use);
      expect(uses).toContain('entrance');
      expect(uses).toContain('bathroom');
      const entrance = plan.units[toilets].entrance!;
      expect(plan.rooms[plan.units[toilets].rooms.find((k) => plan.rooms[k].bays.some((b) => key(b) === key(entrance)))!].use).toBe('entrance');
      expect(onGallery(toilets)).toBeDefined();
      // On through the door of a shop into a room of it: at least three different shops.
      const entered = shops.filter((k) => walk.crosses(onGallery(k)!) && plan.units[k].rooms.some((rm) => plan.rooms[rm].bays.some((b) => walk.stands(b))));
      expect(entered.length).toBeGreaterThanOrEqual(3);
      // The shops above along their gallery too.
      const upper = galleries.find((k) => plan.units[k].storey === 1)!;
      const above = plan.units.flatMap((u, k) => (u.type && SHOPS.has(u.type) && u.storey === 1 ? [k] : []));
      expect(above.length).toBeGreaterThanOrEqual(4);
      for (const k of above) expect(doors.some((d) => d.type === 'shop' && ((d.a === k && d.b === upper) || (d.b === k && d.a === upper))), `negozio ${k} di sopra`).toBe(true);
    });
});
