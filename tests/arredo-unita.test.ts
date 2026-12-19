// The furniture by unit, the zones and the households in the homes (T727, C5; docs/design/catena-delle-scale.md §§ 4.6, 4.8): the functions
// the plan gives (the hall, the garage, the fitting rooms, the vending machines) reach the furnishing, the rules say a unit and a zone, the
// doors kept are the plan's, the kernel's rules furnish the bathroom, the living room and the fitting rooms when the library has their
// pieces, the director asks for those of a function used without furniture, every household of a complex has a dwelling with its own door,
// and a garage holds a vehicle.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { BAY } from '../src/kernel/bricks';
import { ROOM_USES } from '../src/kernel/brickfabric';
import { complexModelId, complexStoreyAt, type ComplexInfo, type PlanInfo } from '../src/kernel/complex';
import { doorColumns, planUnits, completeUseRules, complexSeedInterior, zoneColumns } from '../src/kernel/complexinterior';
import { KIND_ZONES, PLAN_USES, planZones, unitsErrors, zonesOf, type ComplexPlan } from '../src/kernel/complexplan';
import { Forms, InlineRunner } from '../src/kernel/forms';
import { FURNISHING, interiorRooms, NAMED_ONLY, readRules, ruleFor, type InteriorRule } from '../src/kernel/furnish';
import { furnitureLacking, usedFunctions, wantedFurniture } from '../src/kernel/furniture';
import { frontDoorOf, garageSpots, GARAGES_PARKED, homeUnitOf, homeUnits, inUnit } from '../src/kernel/homes';
import { interiorPlan } from '../src/kernel/interior';

/** A plan of one storey, three bays wide and two deep, as `planZones` reads it: a shop (two bays on the street), a garage, a dwelling. */
function smallPlan(): Pick<ComplexPlan, 'X' | 'Y' | 'units' | 'rooms' | 'doors' | 'roomOf'> {
  const X = 3, Y = 2;
  const roomOf = new Int32Array(X * Y).fill(-1);
  // Shop: bays 0 and 1 (row 0), the door on bay 0's side -y; garage: bay 2 (row 0), its door -y; dwelling: bays 3, 4, 5 (row 1).
  roomOf[0] = 0, roomOf[1] = 0, roomOf[2] = 1, roomOf[3] = 2, roomOf[4] = 3, roomOf[5] = 4;
  return {
    X, Y, roomOf,
    units: [
      { building: 0, storey: 0, top: 0, kind: 'shop', bays: [0, 1], rooms: [0], entrance: 0 },
      { building: 0, storey: 0, top: 0, kind: 'garage', bays: [2], rooms: [1], entrance: 2 },
      { building: 0, storey: 0, top: 0, kind: 'dwelling', bays: [3, 4, 5], rooms: [2, 3, 4], entrance: 3 },
    ],
    rooms: [
      { unit: 0, use: 'shop', storey: 0, bays: [0, 1], open: 2 },
      { unit: 1, use: 'garage', storey: 0, bays: [2], open: 1 },
      { unit: 2, use: 'kitchen', storey: 0, bays: [3], open: 1 },
      { unit: 2, use: 'bathroom', storey: 0, bays: [4], open: 0 },
      { unit: 2, use: 'bedroom', storey: 0, bays: [5], open: 1 },
    ],
    doors: [
      { at: [0, 0, 0], d: 3, type: 'shop', building: 0 },
      { at: [2, 0, 0], d: 3, type: 'garage', building: 0 },
      { at: [0, 1, 0], d: 2, type: 'front', building: 0 },
      { at: [0, 1, 0], d: 0, type: 'inner', building: 0 },
      { at: [1, 1, 0], d: 0, type: 'inner', building: 0 },
    ],
  };
}

/** The same plan as a form says it (`PlanInfo`). */
function smallInfo(): Pick<PlanInfo, 'units' | 'doors' | 'rooms'> {
  const p = smallPlan();
  const pos = (i: number): [number, number, number] => [i % p.X, Math.floor(i / p.X), 0];
  return {
    units: p.units.map((u) => ({ building: u.building, storey: u.storey, top: u.top, kind: u.kind, bays: u.bays.map(pos), rooms: u.rooms, ...(u.entrance >= 0 ? { entrance: pos(u.entrance) } : {}) })),
    rooms: p.rooms.map((r) => ({ unit: r.unit, use: r.use, storey: r.storey, bays: r.bays.map(pos) })),
    doors: p.doors.map((d) => ({ ...d, at: [...d.at] as [number, number, number] })),
  };
}

describe('l’arredo per unità, le zone e le famiglie nelle abitazioni (T727)', () => {
  it('le funzioni della planimetria sono funzioni delle stanze: l’androne, il box, i camerini, i distributori', () => {
    for (const use of ['hall', 'garage', 'fitting', 'vending']) expect(ROOM_USES).toContain(use);
    expect(PLAN_USES).toBe(ROOM_USES);
    expect(FURNISHING).toBe(8);
    // A rule of «every room» never takes them: a garage is the vehicle's, the hall a passage.
    const generic: InteriorRule = { furniture: ['letto'], count: 2 };
    for (const use of NAMED_ONLY) expect(ruleFor([generic], { storey: 0, kind: 'room', use })).toBeUndefined();
    expect(ruleFor([generic], { storey: 0, kind: 'room', use: 'bedroom' })).toBe(generic);
  });

  it('le regole dicono l’unità e la zona; una zona la arreda solo una regola che la nomina', () => {
    const { rules } = readRules({ rules: [{ use: 'bathroom', unit: 'lodging', furniture: ['vasca'], count: 1 }, { zone: 'till', furniture: ['banco'], count: 1 }, { zone: 'nonsense', unit: 'castle', furniture: ['banco'], count: 1 }, { room: 'cellar', zone: 'till', furniture: ['banco'], count: 1 }] }, () => true);
    expect(rules[0]).toEqual({ use: 'bathroom', unit: 'lodging', furniture: ['vasca'], count: 1 });
    expect(rules[1]).toEqual({ zone: 'till', furniture: ['banco'], count: 1 });
    // What is not on the axes is dropped (rule 7); a zone is never of the cellar.
    expect(rules[2]).toEqual({ furniture: ['banco'], count: 1 });
    expect(rules[3]).toEqual({ room: 'cellar', furniture: ['banco'], count: 1 });
    const home = { storey: 0, kind: 'room' as const, use: 'bathroom' as const, unit: 'dwelling' as const };
    expect(ruleFor(rules.slice(0, 2), home)).toBeUndefined();
    // The rule of «every room» (what was dropped of the third) takes it.
    expect(ruleFor(rules, home)).toBe(rules[2]);
    expect(ruleFor(rules, { ...home, unit: 'lodging' })).toBe(rules[0]);
    expect(ruleFor(rules, { storey: 0, kind: 'small', use: 'shop', zone: 'till' })).toBe(rules[1]);
    expect(ruleFor([rules[1]], { storey: 0, kind: 'room', use: 'shop' })).toBeUndefined();
  });

  it('i tipi di unità dicono le loro zone; il kernel dà la cassa a una bottega che non ne dice', () => {
    const unit = { id: 'bottega', name: 'una bottega', unit: 'shop', program: 'plans/bottega.xml', letters: { P: 'shop', M: 'storeroom' } };
    expect(unitsErrors([{ ...unit, zones: [{ zone: 'till', use: 'shop', at: 'door' }] }])).toEqual([]);
    expect(unitsErrors([{ ...unit, zones: [{ zone: 'till', use: 'bathroom' }] }]).join()).toMatch(/zones/);
    expect(unitsErrors([{ ...unit, zones: [{ zone: 'altare', use: 'shop' }] }]).join()).toMatch(/zones/);
    expect(zonesOf('shop')).toBe(KIND_ZONES.shop);
    expect(zonesOf('dwelling')).toEqual([]);
    expect(zonesOf('shop', { zones: [] })).toEqual([]);
    // Every kind of unit of the seed's three modules holds.
    for (const s of ['neapolis', 'aurora', 'steampunk']) expect(unitsErrors(JSON.parse(bundledFiles[`modules/bricks.${s}/manifest.json`]).units), s).toEqual([]);
  });

  it('la zona sta nella sua stanza: la cassa accanto alla porta, contro un muro che non è la porta né aperto sul resto della stanza', () => {
    const plan = smallPlan();
    const zones = planZones(plan);
    expect(zones).toHaveLength(1);
    const z = zones[0];
    expect(z).toMatchObject({ room: 0, zone: 'till', bay: 0 });
    // Bay 0's walls: +x is open onto bay 1 of the shop, -y is the door; the one opposite the door first (+y), never those two.
    expect(z.d).toBe(1);
    // At the back: the bay of the room farthest from its door.
    const back = planZones(plan, { units: new Map([['b', { zones: [{ zone: 'fitting', use: 'shop', at: 'back' }] } as never]]) });
    expect(back).toEqual([{ room: 0, zone: 'till', bay: 0, d: 1 }]);
    const typed = { ...plan, units: plan.units.map((u, k) => (k === 0 ? { ...u, type: 'b' } : u)) };
    expect(planZones(typed, { units: new Map([['b', { zones: [{ zone: 'fitting', use: 'shop', at: 'back' }] } as never]]) })).toEqual([{ room: 0, zone: 'fitting', bay: 1, d: 0 }]);
    // As columns: a strip half a bay deep against +y of bay 0, only of the kinds some rule names.
    const info = { plan: { zones: zones.map((x) => ({ room: x.room, zone: x.zone, bay: [0, 0, 0] as [number, number, number], d: x.d })) } } as Pick<ComplexInfo, 'plan'>;
    expect(zoneColumns(info, new Set()).size).toBe(0);
    const cols = zoneColumns(info, new Set(['till']));
    expect(cols.size).toBe(BAY * (BAY / 2));
    expect(cols.get(`5,${BAY - 1},0`)).toBe('till');
    expect(cols.get('5,0,0')).toBeUndefined();
  });

  it('le porte tenute libere sono quelle della planimetria: un riquadro sui due vani che la porta unisce', () => {
    const info = { plan: smallInfo() } as unknown as Pick<ComplexInfo, 'plan'>;
    const cols = doorColumns(info, 3 * BAY, 2 * BAY);
    const at = cols.get(0)!;
    // The inner door between the kitchen (bay 0,1) and the bathroom (bay 1,1), on +x: both sides of the wall, a tile deep each.
    const y = BAY + 15;
    expect(at.has(BAY - 1 + y * 3 * BAY)).toBe(true);
    expect(at.has(BAY + y * 3 * BAY)).toBe(true);
    // Past the door along its wall, the kitchen keeps its floor.
    expect(at.has(8 + (BAY + 1) * 3 * BAY)).toBe(false);
    // Nothing kept in the middle of the bedroom, far from every door.
    expect(at.has(2 * BAY + 28 + (BAY + 28) * 3 * BAY)).toBe(false);
  });

  it('le funzioni di una stanza: le zone di una stanza sono stanze a sé, piccole, della stessa funzione e unità', () => {
    // A room of one bay of a shop, its zone the strip of +y: the furnishing sees two rooms.
    const X = BAY + 8, Y = BAY + 8, vpt = 16;
    const plan = { X, Y, vpt, storeys: [{ z: 2, area: 4, cellar: false, centres: new Set<number>(), free: new Uint8Array(X * Y), kept: new Uint8Array(X * Y) }] } as unknown as ReturnType<typeof interiorPlan>;
    for (let y = 4; y < BAY - 4; y++) for (let x = 4; x < BAY - 4; x++) plan.storeys[0].centres.add(x + y * X);
    const rooms = interiorRooms(plan, {}, undefined, { useOf: () => 'shop', unitOf: () => 'shop', zoneOf: (_x, y) => (y >= BAY / 2 ? 'till' : undefined) });
    expect(rooms.map((r) => [r.use, r.unit, r.zone ?? '', r.kind])).toEqual([['shop', 'shop', '', 'hall'], ['shop', 'shop', 'till', 'small']]);
  });

  it('le regole del kernel arredano il bagno, il salone, i camerini, i distributori e le zone quando la libreria ha i mobili', () => {
    const lib = [{ id: 'letto', name: 'Letto' }, { id: 'credenza', name: 'Credenza' }, { id: 'banco', name: 'Banco da lavoro' }, { id: 'vasca', name: 'Vasca da bagno' }, { id: 'divano', name: 'Divano' }, { id: 'camerino', name: 'Camerino con la tenda' }, { id: 'distributore', name: 'Distributore automatico' }, { id: 'registratore', name: 'Registratore di cassa' }];
    const spec = complexSeedInterior(lib)!;
    const of = (use: string) => spec.rules.find((r) => r.use === use && !r.zone);
    expect(of('bathroom')?.furniture).toEqual(['vasca']);
    expect(of('fitting')?.furniture).toEqual(['camerino']);
    expect(of('vending')?.furniture).toEqual(['distributore']);
    // The sofa first in the living room: one bay holds one piece.
    expect(of('living')?.furniture[0]).toBe('divano');
    expect(of('garage')).toBeUndefined();
    expect(of('hall')).toBeUndefined();
    const zone = (z: string) => spec.rules.find((r) => r.zone === z);
    expect(zone('till')?.furniture).toEqual(['registratore', 'banco']);
    expect(zone('fitting')?.furniture).toEqual(['camerino']);
    expect(zone('kitchenette')?.furniture).toEqual(['credenza']);
    // Without the pieces the bathroom stays bare, as before.
    expect(complexSeedInterior([{ id: 'letto', name: 'Letto' }])!.rules.some((r) => r.use === 'bathroom')).toBe(false);
    // The Scenografo's «every room» does not take the bathroom before the kernel's rule for it.
    const rules: InteriorRule[] = [{ use: 'bedroom', furniture: ['letto'], count: 2 }, { room: 'room', furniture: ['credenza', 'letto'], count: 2 }];
    const done = completeUseRules(rules, lib, spec.rules);
    expect(done.findIndex((r) => r.use === 'bathroom')).toBeLessThan(done.findIndex((r) => r.room === 'room' && !r.use));
    // A rule of the Scenografo with a part of a model in the bathroom (the run 4's block of neapolis): the part goes, the bath comes first.
    const [bath, living] = completeUseRules([{ use: 'bathroom', furniture: ['part-leaf', 'credenza'], count: 1 }, { use: 'living', furniture: ['credenza'], count: 3 }], lib);
    expect(bath).toEqual({ use: 'bathroom', furniture: ['vasca', 'credenza'], count: 2 });
    expect(living.furniture[0]).toBe('divano');
  });

  it('il direttore della libreria chiede i mobili di una funzione usata senza mobili', () => {
    const units = JSON.parse(bundledFiles['modules/bricks.neapolis/manifest.json']).units;
    const used = usedFunctions(units, ROOM_USES);
    for (const u of ['bathroom', 'living', 'fitting', 'vending', 'garage', 'hall']) expect(used.has(u as never), u).toBe(true);
    const keys = wantedFurniture(true, used).map((k) => k.key);
    for (const k of ['bath', 'sofa', 'fitting', 'vending']) expect(keys).toContain(k);
    // Without complexes, or without the functions, as before (T711).
    expect(wantedFurniture(true).map((k) => k.key)).not.toContain('bath');
    expect(wantedFurniture(false, used).map((k) => k.key)).not.toContain('bath');
    expect(wantedFurniture(true, usedFunctions(JSON.parse(bundledFiles['modules/bricks.aurora/manifest.json']).units, ROOM_USES)).map((k) => k.key)).not.toContain('fitting');
    expect(furnitureLacking(wantedFurniture(true, used), [{ id: 'vasca', name: 'Vasca' }])).not.toContain('bath');
    expect(furnitureLacking(wantedFurniture(true, used), [])).toContain('bath');
  });

  it('ogni famiglia ha la sua abitazione con la sua porta di casa; il box ha il posto del mezzo verso la sua porta', () => {
    const plan = smallInfo();
    expect(homeUnits(plan)).toEqual([2]);
    expect(plan.doors[frontDoorOf(plan, 2)!].type).toBe('front');
    expect(homeUnitOf(plan, 0)).toBe(2);
    expect(homeUnitOf(plan, 3)).toBe(2);
    expect(homeUnitOf({ units: [], doors: [] }, 0)).toBeUndefined();
    expect(inUnit(plan, 2, BAY + 3, BAY + 3, 0)).toBe(true);
    expect(inUnit(plan, 2, 3, 3, 0)).toBe(false);
    const spots = garageSpots(plan);
    expect(spots).toEqual([{ unit: 1, x: 2.5 * BAY, y: 0.5 * BAY, heading: 1.5 * Math.PI, bays: 1 }]);
    expect(GARAGES_PARKED).toBeGreaterThanOrEqual(1);
  });

  it('in un complesso vero: bagni, saloni, camerini e casse arredati con i mobili della libreria; ogni famiglia del blocco ha la sua casa', async () => {
    const files: Record<string, string> = { ...bundledFiles };
    const index = JSON.parse(files['models/index.json']);
    for (const [id, name] of [['vasca', 'Vasca da bagno'], ['divano', 'Divano'], ['camerino', 'Camerino con la tenda'], ['registratore', 'Registratore di cassa']]) {
      // A basin, a booth and a small sofa are a tile (a barrel's size: a room of one bay with its doors kept holds no more); a till as a cupboard.
      files[`models/${id}.xml`] = id === 'registratore' ? files['models/credenza.xml'] : files['models/barile.xml'];
      index[id] = { ...index.credenza, name, author: 'test' };
    }
    files['models/index.json'] = JSON.stringify(index);
    const forms = new Forms(new InlineRunner());
    forms.load(files);
    const byUse: Record<string, Record<string, number>> = {};
    let cellarUnits = 0, garages = 0;
    for (const [massing, seed] of [['lot', 2], ['lot', 3], ['villa', 1]] as const) {
      const f = await forms.settled(complexModelId('neapolis', massing), seed);
      const r = f!.result!, info = r.complex as ComplexInfo;
      expect(info.plan, `seme ${seed}`).toBeDefined();
      const storeyAt = complexStoreyAt(info);
      const roomOf = new Map<string, string>();
      info.plan!.rooms.forEach((x) => x.bays.forEach((b) => roomOf.set(b.join(), x.use)));
      for (const it of r.furniture ?? []) {
        const use = roomOf.get(`${Math.floor((it.box[0] + it.box[3]) / 2 / BAY)},${Math.floor((it.box[1] + it.box[4]) / 2 / BAY)},${storeyAt(it.box[2])}`) ?? 'cantina';
        (byUse[use] ??= {})[it.id] = (byUse[use][it.id] ?? 0) + 1;
      }
      // The record says the plan's functions: no more `entrance` for the hall.
      for (const room of info.record.rooms) expect(room.use).not.toBe('entrance');
      // Every household of a block of four places in a dwelling of its own, with its door, while there are as many.
      const homes = homeUnits(info.plan!);
      const slots = [0, 1, 2, 3].slice(0, homes.length).map((s) => homeUnitOf(info.plan!, s));
      expect(new Set(slots).size).toBe(slots.length);
      for (const u of slots) expect(frontDoorOf(info.plan!, u!)).toBeDefined();
      cellarUnits += planUnits(info).cellar.size;
      garages += garageSpots(info.plan!).length;
    }
    // The villa's garage: a place for a vehicle on the ground, toward its door.
    expect(garages).toBeGreaterThanOrEqual(1);
    expect(byUse.bathroom?.vasca ?? 0).toBeGreaterThanOrEqual(1);
    expect(byUse.living?.divano ?? 0).toBeGreaterThanOrEqual(1);
    expect(byUse.fitting?.camerino ?? 0).toBeGreaterThanOrEqual(1);
    expect(byUse.shop?.registratore ?? 0).toBeGreaterThanOrEqual(1);
    // Nothing of the rule of «every room» in a garage or a hall.
    expect(Object.keys(byUse.garage ?? {})).toEqual([]);
    expect(Object.keys(byUse.hall ?? {})).toEqual([]);
    expect(cellarUnits).toBeGreaterThanOrEqual(0);
  }, 240_000);
});
