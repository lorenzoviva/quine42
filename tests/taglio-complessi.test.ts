// The cut over the head in the buildings of a complex (T644): the renderer cuts what is over the floor one stands on in the structure
// `structureAt` finds (T53b). A complex is found only where something of it is over the head (a covered bay, a storey under the next, its
// underground), never on its streets and courts, whose grid has a floor too (the slab of its underground); and in a mirror, where a finished
// structure comes without its `structure` (T245e), by the model it wears. Offline: no model is called.

import { beforeAll, describe, expect, it } from 'vitest';
import { BAY } from '../src/kernel/bricks';
import type { Form } from '../src/kernel/forms';
import type { Kernel } from '../src/kernel/kernel';
import { boot, run } from './cliff';

const MODEL = 'complex-neapolis-lot';

describe('il taglio sopra la testa nei complessi (T644)', () => {
  let k: Kernel;
  let id: number;
  let f: Form;
  const at = { x: 30.5, y: 30.5 };
  /** The middle of a bay of the complex (yaw 0), in the simulation. */
  const bay = (bx: number, by: number) => {
    const g = f.result!.grid;
    return { x: at.x + (bx * BAY + BAY / 2 - g.X / 2) / f.vpt, y: at.y + (by * BAY + BAY / 2 - g.Y / 2) / f.vpt };
  };
  /** The bays of a storey whose brick is one of these, by their place. */
  const bays = (z: number, test: (b: { brick: string; building?: number; room?: number }) => boolean) =>
    f.result!.complex!.record.bays.filter((b) => b.at[2] === z && test(b)).map((b) => bay(b.at[0], b.at[1]));

  beforeAll(async () => {
    k = await boot(() => 0);
    for (const e of k.ecs.query('pos')) {
      const p = k.ecs.get(e, 'pos');
      if (e !== k.wandererEntity && Math.abs(p.x - at.x) < 18 && Math.abs(p.y - at.y) < 18) k.ecs.destroy(e);
    }
    f = (await k.forms.settled(MODEL, 1))!;
    id = k.ecs.spawn({ pos: { ...at }, glyph: { color: '#888' }, body: { r: 1, solid: true }, form: { model: MODEL, seed: 1, yaw: 0 }, structure: { concept: 'un isolato di palazzine', class: 'structure', size: 'huge' } });
    run(k, 0.1);
  }, 120_000);

  it('dentro un vano coperto a pianterreno sì, sulla strada e nei cortili accanto no', () => {
    const inside = bays(0, (b) => b.building !== undefined);
    const open = bays(0, (b) => b.building === undefined && /^(strada|cortile)/.test(b.brick));
    expect(inside.length).toBeGreaterThan(4);
    expect(open.length).toBeGreaterThan(4);
    for (const p of inside) expect(k.structureAt(p.x, p.y, k.floorAt(p.x, p.y)), `${p.x},${p.y}`).toBe(id);
    for (const p of open) expect(k.structureAt(p.x, p.y, k.floorAt(p.x, p.y)), `${p.x},${p.y}`).toBeUndefined();
    // Off the complex nothing, as before.
    expect(k.structureAt(at.x + 40, at.y)).toBeUndefined();
  });

  it('a un piano alto, sotto quello dopo; sopra il tetto, all’aperto, no', () => {
    const storey = f.result!.complex!.storey / f.vpt;
    // A room of the first storey up and one of the last, each with something over it: the floor of the next storey, the roof.
    const rooms = f.result!.complex!.record.rooms.filter((r) => r.storey > 0);
    expect(rooms.length).toBeGreaterThan(1);
    for (const r of rooms) {
      const [bx, by] = r.bays[0];
      const p = bay(bx, by);
      const feet = k.floorAt(p.x, p.y, k.floorAt(p.x, p.y) + r.storey * storey + 0.2);
      expect(feet, `piano ${r.storey}`).toBeGreaterThan(k.floorAt(p.x, p.y) + (r.storey - 0.5) * storey);
      expect(k.structureAt(p.x, p.y, feet), `piano ${r.storey}`).toBe(id);
    }
    // On the top of every column of a building nothing is over the head.
    for (const p of bays(0, (b) => b.building !== undefined)) expect(k.structureAt(p.x, p.y, k.floorAt(p.x, p.y, 1000))).toBeUndefined();
  });

  it('nel sottosuolo, sotto la strada: il taglio come sotto un tetto', () => {
    const hole = f.hole!;
    const g = f.result!.grid;
    let found = 0;
    for (let vy = 8; vy < g.Y && found < 6; vy += 16)
      for (let vx = 8; vx < g.X && found < 6; vx += 16) {
        if (!hole[vx + vy * g.X]) continue;
        const p = { x: at.x + (vx + 0.5 - g.X / 2) / f.vpt, y: at.y + (vy + 0.5 - g.Y / 2) / f.vpt };
        const deep = k.floorAt(p.x, p.y, k.groundAt(p.x, p.y) - 3);
        if (deep > k.groundAt(p.x, p.y) - 1) continue;
        found++;
        expect(k.structureAt(p.x, p.y, deep)).toBe(id);
      }
    expect(found).toBeGreaterThan(0);
  });

  it('in uno specchio, dove un edificio finito arriva senza `structure`, dal modello che indossa', () => {
    const structure = k.ecs.get(id, 'structure');
    k.ecs.remove(id, 'structure');
    try {
      const [p] = bays(0, (b) => b.building !== undefined);
      expect(k.structureAt(p.x, p.y, k.floorAt(p.x, p.y))).toBe(id);
      const [q] = bays(0, (b) => b.brick === 'strada');
      expect(k.structureAt(q.x, q.y, k.floorAt(q.x, q.y))).toBeUndefined();
    } finally {
      k.ecs.set(id, 'structure', structure);
    }
    // A house of the places' lots too, by the class of its model.
    const house = k.ecs.query('structure', 'form', 'pos').find((e) => e !== id && k.structureAt(k.ecs.get(e, 'pos').x, k.ecs.get(e, 'pos').y) === e);
    expect(house).toBeDefined();
    const p = k.ecs.get(house!, 'pos');
    const s = k.ecs.get(house!, 'structure');
    k.ecs.remove(house!, 'structure');
    try {
      expect(k.structureAt(p.x, p.y)).toBe(house);
    } finally {
      k.ecs.set(house!, 'structure', s);
    }
  });
});
