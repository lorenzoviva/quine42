// The households and the garages of a complex in the world (T727, C5): the household of a place lives in its dwelling of the plan
// (`Kernel.homePoints`, where the people go home), and a garage of the plan on the ground gets a land vehicle of the library at its berth,
// once (`parkGarages`). Offline, on a complex of aurora far from the start (as the real doors of T726 are proved).

import { afterEach, describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { BAY } from '../src/kernel/bricks';
import type { ComplexInfo } from '../src/kernel/complex';
import { MemoryChunks } from '../src/kernel/chunks';
import { garageSpots, homeUnitOf, homeUnits, inUnit, wayHome } from '../src/kernel/homes';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';
import { asVillage, bootComposing, DT } from './world';

const CART = 'vehicle.carretto';

/** The seed with complexes and a cart of the library that a garage holds. */
const files = (): FileMap => {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const cart = { id: CART, name: 'Carretto', kind: 'entity', description: 'Un carretto a mano.', appearance: { glyph: 'C', color: '#886644' }, physics: { solid: false, radius: 0.6 }, vehicle: { medium: 'land', speed: 3, accel: 2, turn: 1 } };
  return { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, complexes: true, ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n', [`modules/${CART}/manifest.json`]: JSON.stringify(cart, null, 2) + '\n' };
};

describe('nel mondo: le famiglie nelle loro case e il mezzo nel box (T727)', () => {
  const chance = Kernel.COMPLEX_CHANCE, blocks = Kernel.COMPLEX_BLOCKS;
  afterEach(() => {
    Kernel.COMPLEX_CHANCE = chance;
    Kernel.COMPLEX_BLOCKS = blocks;
  });

  it('chi abita il luogo ha la sua abitazione della planimetria; un box ha il suo mezzo, una volta sola', async () => {
    Kernel.COMPLEX_CHANCE = 1;
    Kernel.COMPLEX_BLOCKS = 0;
    const at = { x: 20, y: 24 };
    const key = `${at.x},${at.y}`;
    const k = await bootComposing({ files: files(), store: memoryStore(), chunks: new MemoryChunks() }, [key], asVillage);
    expect(await k.planAhead(at.x, at.y)).toBe('nuovo');
    const sid = k.ecs.query('structure', 'form').find((id) => k.ecs.get(id, 'chunk').key === key)!;
    const fc = k.ecs.get(sid, 'form');
    const f = (await k.forms.settled(fc.model, fc.seed, fc.tint, 600_000))!;
    expect(f.status).toBe('ready');
    for (let i = 0; i < 3; i++) k.tick(DT);
    const info = f.result!.complex as ComplexInfo;
    const plan = info.plan!;
    expect(homeUnits(plan).length).toBeGreaterThan(0);

    // The household of the place: points of its home (on the ground its own bays, upstairs the hall of its building).
    const home = k.homePoints({ cx: at.x, cy: at.y, key });
    expect(home?.length).toBeGreaterThan(0);
    const unit = plan.units[homeUnitOf(plan, 0)!];
    const p = k.ecs.get(sid, 'pos');
    const g = f.result!.grid;
    const c = Math.cos(fc.yaw), s = Math.sin(fc.yaw);
    // Back to the complex's grid (the inverse of the turn of `interiorPoints`): every point in the home's bays, or in its building's hall.
    for (const q of home!) {
      const dx = q.x - p.x, dy = q.y - p.y;
      const lx = dx * c - dy * s, lz = dx * s + dy * c;
      const vx = Math.round(lx * f.vpt + g.X / 2 - 0.5), vy = Math.round(lz * f.vpt + g.Y / 2 - 0.5);
      const k0 = homeUnitOf(plan, 0)!;
      const inHome = unit.storey === 0 ? inUnit(plan, k0, vx, vy, 0) : wayHome(plan, k0).some((n) => inUnit(plan, n, vx, vy, 0));
      expect(inHome, `${vx},${vy}`).toBe(true);
    }
    // Another place of no complex has none: the people go home as before.
    expect(k.homePoints({ cx: 0, cy: 0, key: '0,0' })).toBeUndefined();

    // A garage on a bay of the ground (the plan of this lot with one more unit): the cart parks in its middle, its bow toward its door.
    const ground = plan.units.find((u) => u.storey === 0 && u.kind !== 'common')!;
    const bay = ground.bays[0];
    const garage = { building: ground.building, storey: 0, top: 0, kind: 'garage' as const, bays: [bay], rooms: [], entrance: bay };
    const withGarage = { ...f, result: { ...f.result!, complex: { ...info, plan: { ...plan, units: [...plan.units, garage], doors: [...plan.doors, { at: bay, d: 3, type: 'garage' as const, building: ground.building }] } } } };
    const spots = garageSpots(withGarage.result.complex.plan);
    expect(spots.length).toBeGreaterThan(0);
    const building = k.ecs.get(sid, 'origin').key as string;
    const park = (k as unknown as { parkGarages(sid: number, f: unknown, building: string): void }).parkGarages.bind(k);
    park(sid, withGarage, building);
    const origin = `${building}#garage${plan.units.length}`;
    const carts = () => k.ecs.query('vehicle', 'origin').filter((e) => k.ecs.get(e, 'origin').key === origin);
    expect(carts()).toHaveLength(1);
    const cart = carts()[0];
    expect(k.ecs.get(cart, 'module').id).toBe(CART);
    // In the middle of its bay, turned as the complex is.
    const mx = (bay[0] + 0.5) * BAY, my = (bay[1] + 0.5) * BAY;
    const lx = (mx - g.X / 2) / f.vpt, lz = (my - g.Y / 2) / f.vpt;
    const cp = k.ecs.get(cart, 'pos');
    expect(Math.hypot(cp.x - (p.x + lx * c + lz * s), cp.y - (p.y - lx * s + lz * c))).toBeLessThan(0.01);
    // Toward its door (-y of the grid), turned as the complex.
    const v = k.ecs.get(cart, 'vehicle');
    const want = Math.atan2(0 * c + -1 * s, -0 * s + -1 * c);
    expect(Math.abs(Math.atan2(Math.sin(v.heading - want), Math.cos(v.heading - want)))).toBeLessThan(1e-6);
    // Once: the same garage parks nothing more.
    park(sid, withGarage, building);
    expect(carts()).toHaveLength(1);
  }, 600_000);
});
